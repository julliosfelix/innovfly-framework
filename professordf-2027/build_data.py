"""Gera src/data.json: uma entrada por data de 2027, transcrita do
Calendário Escolar Anual 2027 da SEEDF (Portaria nº 436, de 19/10/2026).

Cada data recebe sua própria classificação. Os nomes civis de feriados não
aparecem no PDF (que só usa cores); eles são marcados com nomeFonte="civil".
"""
import json, datetime as dt
from pathlib import Path

Y = 2027
D = lambda m, d: dt.date(Y, m, d)
def rng(a, b):
    while a <= b:
        yield a; a += dt.timedelta(days=1)

CIVIL = "Nome atribuído pelo calendário civil — o PDF indica apenas a cor."

# classe -> (rótulo, letivo?)
CLASSES = {
    "letivo": ("Dia letivo", True),
    "nao_letivo": ("Dia não letivo", False),
    "feriado": ("Feriado", False),
    "recesso": ("Recesso", False),
    "ferias": ("Férias", False),
    "ponto_facultativo": ("Ponto facultativo", False),
    "encontro_pedagogico": ("Encontro pedagógico", False),
    "copa": ("Jogo da Copa em Brasília — dia não letivo", False),
    "reposicao": ("Reposição de jogo da Copa (dia letivo)", True),
    "dlm": ("Dia Letivo Móvel (DLM)", False),
    "avaliacao_final": ("Avaliação final", False),
    "dia_professor": ("Dia do Professor", False),
}

days = {}
def setc(d, cls, name=None, desc=None, fonte="pdf", pend=None):
    e = days[d]
    e["cls"] = cls
    if name:
        e["eventos"].append({"nome": name, "desc": desc or "", "fonte": fonte})
    if pend:
        e["pendencias"].append(pend)

def add_mark(d, mark, name, desc=""):
    days[d]["marcas"].append(mark)
    days[d]["eventos"].append({"nome": name, "desc": desc, "fonte": "pdf"})

BIM = [(1, D(2, 15), D(4, 23)), (2, D(4, 26), D(7, 9)),
       (3, D(7, 27), D(10, 4)), (4, D(10, 5), D(12, 21))]

for d in rng(D(1, 1), D(12, 31)):
    days[d] = {"cls": None, "eventos": [], "marcas": [], "pendencias": [], "bim": None}
    for n, a, b in BIM:
        if a <= d <= b:
            days[d]["bim"] = n

# --- Base: dentro do ano letivo, seg-sex é letivo; fim de semana não letivo.
inicio, fim = D(2, 15), D(12, 21)
for d, e in days.items():
    if inicio <= d <= fim and d.weekday() < 5:
        e["cls"] = "letivo"
    else:
        e["cls"] = "nao_letivo"
        if d.weekday() >= 5:
            e["eventos"].append({"nome": "Fim de semana", "desc": "Sábado ou domingo sem marcação no calendário.", "fonte": "pdf"})

# Fora do ano letivo, dias úteis sem cor
for d in list(rng(D(2, 1), D(2, 14))) + list(rng(D(12, 22), D(12, 31))):
    if d.weekday() < 5 and not days[d]["eventos"]:
        days[d]["eventos"].append({"nome": "Sem marcação", "desc": "Dia útil sem cor no calendário, fora do período letivo.", "fonte": "pdf"})
for d in rng(D(12, 23), D(12, 31)):
    days[d]["pendencias"].append("Período após a Avaliação Final sem cor no PDF (não há marcação de férias ou recesso). Situação funcional pendente de confirmação.")

# --- Feriados (cor salmão no PDF)
FER = {
    D(1, 1): "Confraternização Universal",
    D(3, 26): "Paixão de Cristo (Sexta-feira Santa)",
    D(4, 21): "Tiradentes e Fundação de Brasília",
    D(5, 1): "Dia do Trabalho",
    D(5, 27): "Corpus Christi",
    D(9, 7): "Independência do Brasil",
    D(10, 12): "Nossa Senhora Aparecida",
    D(11, 2): "Finados",
    D(11, 15): "Proclamação da República",
    D(11, 20): "Dia Nacional de Zumbi e da Consciência Negra",
    D(11, 30): "Dia do Evangélico (Distrito Federal)",
    D(12, 25): "Natal",
}
for d, n in FER.items():
    days[d]["eventos"] = [e for e in days[d]["eventos"] if e["nome"] != "Fim de semana"]
    setc(d, "feriado", n, CIVIL, fonte="civil",
         pend="Nota 1 do PDF: feriados dependem da confirmação nos atos normativos de 2027.")

# --- Recessos (cinza)
for d in list(rng(D(1, 4), D(1, 7))) + [D(5, 28)] + list(rng(D(7, 12), D(7, 26))):
    days[d]["eventos"] = [e for e in days[d]["eventos"] if e["nome"] != "Fim de semana"]
    setc(d, "recesso", "Recesso", "Recesso escolar.",
         pend="Nota 1 do PDF: recessos dependem da confirmação nos atos normativos de 2027.")

# --- Férias (creme)
for d in list(rng(D(1, 8), D(1, 31))) + list(rng(D(2, 1), D(2, 6))):
    days[d]["eventos"] = [e for e in days[d]["eventos"] if e["nome"] != "Fim de semana"]
    setc(d, "ferias", "Férias", "Férias escolares.")

# --- Pontos facultativos (lilás claro)
PF = {D(2, 8): "Carnaval", D(2, 9): "Carnaval", D(2, 10): "Quarta-feira de Cinzas"}
for d, n in PF.items():
    days[d]["eventos"] = []
    setc(d, "ponto_facultativo", "Ponto facultativo — " + n, CIVIL, fonte="civil",
         pend="Nota 1 do PDF: pontos facultativos dependem da confirmação nos atos normativos de 2027.")

# --- Encontro pedagógico (rosa)
for d in (D(2, 11), D(2, 12)):
    days[d]["eventos"] = []
    setc(d, "encontro_pedagogico", "Encontro Pedagógico", "Atividade pedagógica com os profissionais da escola; não computada como dia letivo na contagem do PDF.")

# --- Jogos da Copa em Brasília (amarelo-limão) — dias não letivos
for d in (D(6, 25), D(7, 1), D(7, 6), D(7, 8)):
    setc(d, "copa", "Jogo da Copa em Brasília", "Dia não letivo, conforme a legenda do calendário.")

# --- Reposições (azul escuro) — sábados letivos
for d in (D(3, 13), D(4, 10), D(6, 19), D(9, 11)):
    days[d]["eventos"] = []
    setc(d, "reposicao", "Reposição de Jogo da Copa", "Sábado letivo de reposição. O PDF não indica qual jogo cada sábado repõe.")

# --- DLM (vinho)
setc(D(10, 28), "dlm", "Dia Letivo Móvel (DLM)",
     "Classificação específica do calendário.",
     pend="O DLM não entra na contagem de 18 dias letivos de outubro informada no PDF. A forma de uso do DLM depende de regulamentação/decisão da unidade escolar — pendente de confirmação.")

# --- Avaliação Final (verde-água)
setc(D(12, 22), "avaliacao_final", "Avaliação Final",
     "Data de Avaliação Final.",
     pend="A Avaliação Final não entra na contagem de 15 dias letivos de dezembro informada no PDF.")

# --- Dia do Professor (borda preta)
setc(D(10, 15), "dia_professor", "Dia do Professor", "",
     pend="Marcado só com borda preta no PDF. Não entra na contagem de 18 dias letivos de outubro, por isso foi classificado como não letivo — pendente de confirmação.")

# --- Marcas sobrepostas (bordas/triângulos)
add_mark(D(2, 15), "inicio", "Início do ano letivo", "Início do 1º bimestre (15/02 a 23/04).")
add_mark(D(7, 27), "inicio", "Início do 2º semestre", "Início do 3º bimestre (27/07 a 04/10).")
add_mark(D(7, 9), "termino_sem", "Término do 1º semestre", "Término do 2º bimestre (26/04 a 09/07).")
add_mark(D(12, 21), "termino_sem", "Término do 2º semestre", "Término do 4º bimestre e do ano letivo.")
add_mark(D(4, 23), "termino_bim", "Término do 1º bimestre")
add_mark(D(10, 4), "termino_bim", "Término do 3º bimestre")
add_mark(D(4, 26), "inicio_bim", "Início do 2º bimestre")
add_mark(D(10, 5), "inicio_bim", "Início do 4º bimestre")
days[D(10, 15)]["marcas"].append("professor")

# Dias letivos comuns sem evento
for d, e in days.items():
    if e["cls"] == "letivo" and not e["eventos"]:
        e["eventos"].append({"nome": "Dia letivo", "desc": "", "fonte": "pdf"})

# --- Validação contra as contagens mensais do PDF
ESPERADO = {2: 10, 3: 23, 4: 22, 5: 19, 6: 22, 7: 8, 8: 22, 9: 22, 10: 18, 11: 19, 12: 15}
cont = {}
for d, e in days.items():
    if CLASSES[e["cls"]][1]:
        cont[d.month] = cont.get(d.month, 0) + 1
assert cont == ESPERADO, cont
assert sum(cont.values()) == 200
jul1 = sum(1 for d in rng(D(7, 1), D(7, 9)) if CLASSES[days[d]["cls"]][1])
jul2 = sum(1 for d in rng(D(7, 27), D(7, 31)) if CLASSES[days[d]["cls"]][1])
assert (jul1, jul2) == (4, 4)

out = {
    "meta": {
        "titulo": "Calendário Escolar Anual 2027 — Rede Pública de Ensino do Distrito Federal",
        "ato": "Portaria nº 436, de 19 de outubro de 2026",
        "ano": Y,
        "totalLetivos": 200,
        "letivosPorMes": {str(k): v for k, v in ESPERADO.items()},
        "letivosPorMesObs": "Julho: (4) no 1º semestre e (4) no 2º semestre.",
        "notas": [
            "Nota 1: Feriados, recessos e pontos facultativos dependem da confirmação nos atos normativos de 2027.",
            "Nota 2: A aplicação deste calendário depende da tramitação do PL nº 3.481/2026.",
        ],
        "bimestres": [{"n": n, "inicio": a.isoformat(), "fim": b.isoformat()} for n, a, b in BIM],
    },
    "classes": {k: {"rotulo": v[0], "letivo": v[1]} for k, v in CLASSES.items()},
    "dias": {d.isoformat(): {**e, "letivo": CLASSES[e["cls"]][1]} for d, e in days.items()},
}
Path(__file__).with_name("src").joinpath("data.json").write_text(
    json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print("OK", cont, sum(cont.values()))
