/**
 * Tablero de turnos WTS: servidor (Apps Script vinculado a la planilla).
 * @OnlyCurrentDoc
 */
const T = {per:'app_Personal', ops:'app_Operaciones', pue:'app_Puestos', nov:'app_Novedades', tur:'app_Turnos', usr:'app_Usuarios', log:'app_Log'};
const COLS = {
  per:['id','nombre','funcion','legajo','diagrama','inicio_diagrama','venc_licencia','venc_telescopico','venc_hidrogrua','cursos','observaciones','activo','pendiente'],
  ops:['id','nombre','tipo','cliente','ubicacion','supervisor','movil_supervisor','estado','turnos','inicio','fin_estimado','fin_real','observaciones','cierre'],
  pue:['id','op_id','orden','puesto','movil','requisito','turno'],
  nov:['id','nombre','tipo','desde','hasta'],
  tur:['fecha','puesto_id','turno','persona','usuario','hora'],
  usr:['email','nombre','rol'],
  log:['hora','usuario','accion','detalle']
};

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Turnos WTS')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/* ---------- utilidades de hoja ---------- */
function tz_() { return Session.getScriptTimeZone() || 'America/Argentina/Buenos_Aires'; }
function hoy_() { return Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd'); }
function ahora_() { return Utilities.formatDate(new Date(), tz_(), 'yyyy-MM-dd HH:mm'); }
function sh_(k) {
  const ss = SpreadsheetApp.getActive();
  let s = ss.getSheetByName(T[k]);
  if (!s) {
    s = ss.insertSheet(T[k]);
    s.getRange(1, 1, s.getMaxRows(), COLS[k].length).setNumberFormat('@');
    s.getRange(1, 1, 1, COLS[k].length).setValues([COLS[k]]).setFontWeight('bold');
    s.setFrozenRows(1);
  }
  return s;
}
function norm_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, tz_(), 'yyyy-MM-dd');
  if (v === true) return 'SI';
  if (v === false) return 'NO';
  return v === null || v === undefined ? '' : String(v).trim();
}
function rows_(k) {
  const s = sh_(k), n = s.getLastRow(), c = COLS[k].length;
  if (n < 2) return [];
  return s.getRange(2, 1, n - 1, c).getValues().map(function (r, i) {
    const o = {_r: i + 2};
    COLS[k].forEach(function (h, j) { o[h] = norm_(r[j]); });
    return o;
  }).filter(function (o) { return o[COLS[k][0]] !== ''; });
}
function line_(k, o) { return COLS[k].map(function (h) { return o[h] === undefined || o[h] === null ? '' : String(o[h]); }); }
function room_(s, last) {
  const m = s.getMaxRows();
  if (last > m) s.insertRowsAfter(m, Math.max(last - m, 500));
}
function put_(k, o, r) {
  const s = sh_(k), v = line_(k, o);
  if (r) s.getRange(r, 1, 1, v.length).setValues([v]);
  else { const n = s.getLastRow() + 1; room_(s, n); s.getRange(n, 1, 1, v.length).setNumberFormat('@').setValues([v]); }
}
function delRows_(k, list) {
  const s = sh_(k);
  list.map(function (o) { return o._r; }).sort(function (a, b) { return b - a; }).forEach(function (r) { s.deleteRow(r); });
}
function lock_(f) {
  const l = LockService.getDocumentLock();
  l.waitLock(20000);
  try { return f(); } finally { l.releaseLock(); }
}

/* ---------- usuarios ---------- */
function me_() {
  const e = (Session.getActiveUser().getEmail() || '').toLowerCase();
  const u = rows_('usr').filter(function (x) { return x.email.toLowerCase() === e; })[0];
  if (!u) throw new Error('Tu cuenta ' + (e || '(sin email)') + ' no tiene acceso. Pedile al coordinador que te agregue en la hoja app_Usuarios.');
  return {email: e, nombre: u.nombre, rol: u.rol === 'Editor' ? 'Editor' : 'Lectura'};
}
function ed_() {
  const u = me_();
  if (u.rol !== 'Editor') throw new Error('Tu usuario es de solo lectura.');
  return u;
}
function log_(u, a, d) { put_('log', {hora: ahora_(), usuario: u.email, accion: a, detalle: d}); }

/* ---------- lectura ---------- */
function getState(f) {
  const u = me_();
  f = f || hoy_();
  let tur = rows_('tur'), dia = tur.filter(function (t) { return t.fecha === f; }), copiado = '';
  if (!dia.length && u.rol === 'Editor' && f >= hoy_()) {
    const prev = tur.map(function (t) { return t.fecha; }).filter(function (x) { return x < f; }).sort().pop();
    if (prev) {
      lock_(function () {
        if (rows_('tur').some(function (t) { return t.fecha === f; })) return;
        const src = tur.filter(function (t) { return t.fecha === prev && t.persona; });
        if (!src.length) return;
        const s = sh_('tur'), n = s.getLastRow() + 1, h = ahora_();
        room_(s, n + src.length);
        s.getRange(n, 1, src.length, COLS.tur.length).setNumberFormat('@')
          .setValues(src.map(function (t) { return [f, t.puesto_id, t.turno, t.persona, u.email, h]; }));
        log_(u, 'Copiar designación', prev + ' → ' + f);
      });
      copiado = prev;
      dia = rows_('tur').filter(function (t) { return t.fecha === f; });
    }
  }
  const pue = rows_('pue');
  const ops = rows_('ops').map(function (o) {
    let cierre = [];
    try { cierre = o.cierre ? JSON.parse(o.cierre) : []; } catch (e) {}
    return {
      id: o.id, n: o.nombre, tipo: o.tipo, cli: o.cliente, ubi: o.ubicacion, sup: o.supervisor, smov: o.movil_supervisor,
      est: o.estado || 'Activa', reg: o.turnos || 'Día y noche', ini: o.inicio, fin: o.fin_estimado, finr: o.fin_real,
      obs: o.observaciones, cierre: cierre,
      p: pue.filter(function (p) { return p.op_id === o.id; })
        .sort(function (a, b) { return Number(a.orden) - Number(b.orden); })
        .map(function (p) { return {id: p.id, n: p.puesto, mov: p.movil, req: p.requisito, reg: p.turno, d: '', nn: ''}; })
    };
  });
  const idx = {};
  ops.forEach(function (o) { o.p.forEach(function (p) { idx[p.id] = p; }); });
  dia.forEach(function (t) { const p = idx[t.puesto_id]; if (p) p[t.turno === 'noche' ? 'nn' : 'd'] = t.persona; });
  const per = rows_('per').map(function (p) {
    return {id: p.id, n: p.nombre, f: p.funcion, leg: p.legajo, dg: p.diagrama, di: p.inicio_diagrama, lic: p.venc_licencia,
      tel: p.venc_telescopico, hid: p.venc_hidrogrua, cur: p.cursos, obs: p.observaciones, act: p.activo !== 'NO', pend: p.pendiente === 'SI'};
  });
  const nov = rows_('nov').map(function (x) { return {id: x.id, n: x.nombre, t: x.tipo, de: x.desde, ha: x.hasta}; });
  return {f: f, user: u, ops: ops, per: per, nov: nov, copiado: copiado};
}

/* ---------- escritura ---------- */
function setTurno(f, pid, t, persona) {
  const u = ed_(), turno = t === 'n' ? 'noche' : 'dia';
  return lock_(function () {
    const r = rows_('tur').filter(function (x) { return x.fecha === f && x.puesto_id === pid && x.turno === turno; });
    const o = {fecha: f, puesto_id: pid, turno: turno, persona: persona || '', usuario: u.email, hora: ahora_()};
    put_('tur', o, r.length ? r[0]._r : 0);
    if (r.length > 1) delRows_('tur', r.slice(1));
    log_(u, 'Asignar', f + ' ' + pid + ' ' + turno + ': ' + (persona || '(vacío)'));
    return true;
  });
}
function renombrar_(k, col, viejo, nuevo) {
  const s = sh_(k), n = s.getLastRow();
  if (n < 2) return;
  const c = COLS[k].indexOf(col) + 1, rg = s.getRange(2, c, n - 1, 1), v = rg.getValues();
  let cambio = false;
  v.forEach(function (r) { if (norm_(r[0]) === viejo) { r[0] = nuevo; cambio = true; } });
  if (cambio) rg.setValues(v);
}
function savePersona(p, viejo) {
  const u = ed_();
  return lock_(function () {
    const r = rows_('per').filter(function (x) { return x.id === p.id; })[0];
    put_('per', {id: p.id, nombre: p.n, funcion: p.f, legajo: p.leg, diagrama: p.dg, inicio_diagrama: p.di, venc_licencia: p.lic,
      venc_telescopico: p.tel, venc_hidrogrua: p.hid, cursos: p.cur, observaciones: p.obs, activo: p.act ? 'SI' : 'NO', pendiente: p.pend ? 'SI' : 'NO'}, r ? r._r : 0);
    if (viejo && viejo !== p.n) {
      renombrar_('tur', 'persona', viejo, p.n);
      renombrar_('nov', 'nombre', viejo, p.n);
      renombrar_('ops', 'supervisor', viejo, p.n);
    }
    log_(u, r ? 'Editar persona' : 'Alta persona', p.n + (p.act ? '' : ' (baja)'));
    return true;
  });
}
function saveNovedad(x) {
  const u = ed_();
  return lock_(function () {
    const r = rows_('nov').filter(function (y) { return y.id === x.id; })[0];
    put_('nov', {id: x.id, nombre: x.n, tipo: x.t, desde: x.de, hasta: x.ha}, r ? r._r : 0);
    log_(u, 'Novedad', x.n + ': ' + x.t + ' ' + x.de + ' a ' + (x.ha || 'abierta'));
    return true;
  });
}
function delNovedad(id) {
  const u = ed_();
  return lock_(function () {
    const r = rows_('nov').filter(function (y) { return y.id === id; });
    delRows_('nov', r);
    log_(u, 'Borrar novedad', id);
    return true;
  });
}
function saveOperacion(o) {
  const u = ed_();
  return lock_(function () {
    const r = rows_('ops').filter(function (x) { return x.id === o.id; })[0];
    put_('ops', {id: o.id, nombre: o.n, tipo: o.tipo, cliente: o.cli, ubicacion: o.ubi, supervisor: o.sup, movil_supervisor: o.smov,
      estado: o.est, turnos: o.reg, inicio: o.ini, fin_estimado: o.fin, fin_real: o.finr || '', observaciones: o.obs,
      cierre: r ? r.cierre : ''}, r ? r._r : 0);
    const ids = o.p.map(function (p) { return p.id; });
    delRows_('pue', rows_('pue').filter(function (p) { return p.op_id === o.id && ids.indexOf(p.id) < 0; }));
    const pue = rows_('pue');
    o.p.forEach(function (p, i) {
      const e = pue.filter(function (x) { return x.id === p.id; })[0];
      put_('pue', {id: p.id, op_id: o.id, orden: i + 1, puesto: p.n, movil: p.mov, requisito: p.req, turno: p.reg}, e ? e._r : 0);
    });
    log_(u, r ? 'Editar operación' : 'Alta operación', o.n);
    return true;
  });
}
function terminarOp(id, f, cierre) {
  const u = ed_();
  return lock_(function () {
    const r = rows_('ops').filter(function (x) { return x.id === id; })[0];
    if (!r) throw new Error('No encuentro la operación');
    r.estado = 'Finalizada'; r.fin_real = f; r.cierre = JSON.stringify(cierre || []);
    put_('ops', r, r._r);
    const pids = rows_('pue').filter(function (p) { return p.op_id === id; }).map(function (p) { return p.id; });
    delRows_('tur', rows_('tur').filter(function (t) { return t.fecha > f && pids.indexOf(t.puesto_id) >= 0; }));
    log_(u, 'Terminar operación', r.nombre + ' el ' + f);
    return true;
  });
}
function reabrirOp(id) {
  const u = ed_();
  return lock_(function () {
    const r = rows_('ops').filter(function (x) { return x.id === id; })[0];
    if (!r) throw new Error('No encuentro la operación');
    r.estado = 'Activa'; r.fin_real = '';
    put_('ops', r, r._r);
    log_(u, 'Reabrir operación', r.nombre);
    return true;
  });
}
