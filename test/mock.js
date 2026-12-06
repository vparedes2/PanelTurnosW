window.MOCK_EMAIL='vparedes2@gmail.com';
const DB=window.SEED_TABLES;
function mkSheet(name){const s={name,data:DB[name],
 getLastRow(){return this.data.length},getMaxRows(){return 1000},insertRowsAfter(){},setFrozenRows(){},
 deleteRow(r){this.data.splice(r-1,1)},
 getRange(r,c,nr,nc){nr=nr||1;nc=nc||1;const sh=this;return{getValues(){const out=[];for(let i=0;i<nr;i++){const row=sh.data[r-1+i]||[];out.push(Array.from({length:nc},(_,j)=>row[c-1+j]??''))}return out},
  setValues(v){v.forEach((row,i)=>{while(sh.data.length<r+i)sh.data.push([]);const tr=sh.data[r-1+i];row.forEach((x,j)=>tr[c-1+j]=x)});return this},setNumberFormat(){return this},setFontWeight(){return this}}}};return s}
window.SpreadsheetApp={getActive(){return{getSheetByName(n){return DB[n]?mkSheet(n):null},insertSheet(n){DB[n]=[];return mkSheet(n)}}}};
window.Session={getActiveUser(){return{getEmail(){return window.MOCK_EMAIL}}},getScriptTimeZone(){return'x'}};
window.Utilities={formatDate(d,tz,f){const p=n=>String(n).padStart(2,'0');const s=d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());return f.includes('HH')?s+' '+p(d.getHours())+':'+p(d.getMinutes()):s}};
window.LockService={getDocumentLock(){return{waitLock(){},releaseLock(){}}}};
window.HtmlService={};
const mkRun=(ok,ko)=>new Proxy({},{get(_,k){if(k=='withSuccessHandler')return f=>mkRun(f,ko);if(k=='withFailureHandler')return f=>mkRun(ok,f);return(...a)=>setTimeout(()=>{try{const r=window[k](...JSON.parse(JSON.stringify(a)));ok&&ok(JSON.parse(JSON.stringify(r===undefined?null:r)))}catch(e){ko&&ko({message:e.message})}},30)}});
window.google={script:{run:mkRun(null,null)}};
