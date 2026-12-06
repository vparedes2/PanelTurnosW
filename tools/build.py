"""Genera dist/Codigo_completo.gs: Code.gs con la pantalla (Index.html) embebida.
Uso: python3 tools/build.py"""
import json, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
code = (root / 'src/Code.gs').read_text(encoding='utf-8')
html = (root / 'src/Index.html').read_text(encoding='utf-8')
a = "  return HtmlService.createHtmlOutputFromFile('Index')"
assert a in code
code = code.replace(a, "  return HtmlService.createHtmlOutput(PAGINA_HTML)")
code += "\n\n/* ---------- pantalla del tablero (no editar) ---------- */\nconst PAGINA_HTML = " + json.dumps(html, ensure_ascii=False) + ";\n"
(root / 'dist/Codigo_completo.gs').write_text(code, encoding='utf-8')
print('dist/Codigo_completo.gs generado')
