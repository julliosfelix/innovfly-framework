"""Confere cada data de src/data.json com a cor da célula no PDF renderizado.
Uso: python3 tests/check_pdf_colors.py <pagina_renderizada.png>"""
import sys, json, calendar
from pathlib import Path
from PIL import Image
im = Image.open(sys.argv[1]).convert("RGB"); s = im.size[0] / 1169
data = json.loads((Path(__file__).parent.parent / "src/data.json").read_text())
REF = {"feriado": (0xf7,0xbd,0x99), "recesso": (0xc6,0xc5,0xc5), "ferias": (0xfd,0xf0,0xba),
       "ponto_facultativo": (0xd3,0xdb,0xf1), "encontro_pedagogico": (0xeb,0xa9,0xd9),
       "copa": (0xe7,0xeb,0x13), "reposicao": (0x3d,0x4f,0xaa), "dlm": (0xae,0x4b,0x56),
       "avaliacao_final": (0x7b,0xd3,0xca), "triangulo": (0x83,0xc7,0x64)}
X=[78,427,776]; Y=[408,638,868,1097]; cw=316.5/7; rh=28.8
def classify(c):
    best = min(REF, key=lambda k: sum((a-b)**2 for a,b in zip(c, REF[k])))
    return best if sum((a-b)**2 for a,b in zip(c, REF[best])) < 300 else "neutro"
erros = 0
for m in range(1, 13):
    first = (calendar.weekday(2027, m, 1) + 1) % 7
    for d in range(1, calendar.monthrange(2027, m)[1] + 1):
        i = first + d - 1; r = min(i // 7, 4); c = i % 7
        cx = X[(m-1)%3] + c*cw; cy = Y[(m-1)//3] + r*rh
        px = [im.getpixel((int((cx+dx)*s), int((cy+dy)*s))) for dx in range(3,9) for dy in range(-11,-6)]
        col = tuple(sorted(p[k] for p in px)[len(px)//2] for k in range(3))
        got = classify(col)
        e = data["dias"][f"2027-{m:02d}-{d:02d}"]
        exp = e["cls"] if e["cls"] in REF else "neutro"
        if got == "triangulo" and set(e["marcas"]) & {"termino_bim", "inicio_bim"}: continue
        if got != exp:
            erros += 1; print("DIVERGE", m, d, "pdf:", got, "dados:", e["cls"])
print("divergencias:", erros)
sys.exit(1 if erros else 0)
