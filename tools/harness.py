"""Arma test/harness.html: la app con una planilla simulada en el navegador (sin Google).
Uso: python3 tools/harness.py test/datos.json  (JSON {nombre_hoja: [[fila], ...]})"""
import sys, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
h = (root / 'src/Index.html').read_text(encoding='utf-8')
i = h.index('<script>', h.index('<textarea id="txt"'))
datos = pathlib.Path(sys.argv[1]).read_text(encoding='utf-8')
inj = ('<script>window.SEED_TABLES=' + datos + ';</script><script>' + (root / 'test/mock.js').read_text(encoding='utf-8')
       + '</script><script>' + (root / 'src/Code.gs').read_text(encoding='utf-8') + '</script>\n')
(root / 'test/harness.html').write_text(h[:i] + inj + h[i:], encoding='utf-8')
print('test/harness.html generado')
