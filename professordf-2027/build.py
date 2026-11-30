"""Compila src/ em um único arquivo independente: dist/ProfessorDF_2027.html"""
import json, subprocess, sys
from pathlib import Path
R = Path(__file__).parent
subprocess.run([sys.executable, str(R / "build_data.py")], check=True)
html = (R / "src/index.html").read_text(encoding="utf-8")
css = (R / "src/styles.css").read_text(encoding="utf-8")
js = (R / "src/app.js").read_text(encoding="utf-8")
data = json.dumps(json.loads((R / "src/data.json").read_text(encoding="utf-8")), ensure_ascii=False, separators=(",", ":"))
data = data.replace("</", "<\\/")
assert "</script" not in js.lower() and "</style" not in css.lower()
for marker, content in (("/*CSS*/", css), ("/*DATA*/", data), ("/*JS*/", js)):
    assert html.count(marker) == 1, marker
    html = html.replace(marker, content)
out = R / "dist/ProfessorDF_2027.html"
out.parent.mkdir(exist_ok=True)
out.write_text(html, encoding="utf-8")
for bad in ("http://", "https://"):
    if bad in html.replace("http://www.w3.org/2000/svg", ""):
        print("AVISO: referência externa encontrada:", bad)
print(out, f"{out.stat().st_size/1024:.0f} KB")
