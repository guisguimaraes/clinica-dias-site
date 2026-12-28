#!/usr/bin/env python3
"""Confere se as páginas do celular (site/app/) continuam combinando com as do computador (site/).

Como usar, na pasta do projeto:  python3 ferramentas/confere-celular.py

Olha três coisas:
1. a política de privacidade tem que ter o mesmo texto nas duas versões;
2. o mesmo arquivo de estilo ou de código tem que ter o mesmo ?v em todas as páginas;
3. a barra de baixo tem que ser igual em todas as páginas do celular.
"""
import re, sys
from collections import defaultdict
from html import unescape
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent / "site"
APP = ["index", "agendamentos", "a-clinica", "atendimento", "privacidade", "404"]
erros = []


def texto(html):
    html = re.sub(r"<(svg|script|style)\b.*?</\1>", " ", html, flags=re.S)
    return re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", " ", html))).strip()


def secoes(html, padrao):
    return {texto(m.group(1)): texto(m.group(2)) for m in re.finditer(padrao, html, flags=re.S)}


# 1. política: cada parte (título e texto) do computador tem que existir igual no celular
pc = (SITE / "privacidade.html").read_text(encoding="utf-8")
cel = (SITE / "app/privacidade.html").read_text(encoding="utf-8")
no_celular = texto(cel)
partes = 0
for bloco in re.split(r"(?=<h2)", pc[pc.index('class="atualizado"') - 40: pc.index("<footer")])[1:]:
    titulo = texto(re.match(r"<h2.*?</h2>", bloco, flags=re.S).group(0))
    for trecho in re.findall(r"<(?:p|li)\b.*?</(?:p|li)>", bloco, flags=re.S):
        partes += 1
        if texto(trecho) not in no_celular:
            erros.append(f'política, "{titulo}": falta ou mudou no celular: {texto(trecho)[:110]}')
data = re.search(r"Última atualização: [^<]+", pc).group(0)
if data not in cel:
    erros.append(f"política: a data do celular não é a mesma ({data})")

# 2. versões
versoes = defaultdict(lambda: defaultdict(list))
for p in sorted(SITE.glob("*.html")) + [SITE / f"app/{n}.html" for n in APP]:
    for arq, v in re.findall(r'(?:src|href)="/?((?:js|css|app)/[\w.-]+\.(?:js|css))(?:\?v=(\d+))?"', p.read_text(encoding="utf-8")):
        versoes[arq][v or "sem v"].append(str(p.relative_to(SITE)))
for arq, vs in versoes.items():
    if len(vs) > 1:
        erros.append(f"{arq} com versões diferentes: " + "; ".join(f"v={v} em {', '.join(ps)}" for v, ps in vs.items()))

# 3. barra de baixo
barras = {}
for n in APP:
    h = (SITE / f"app/{n}.html").read_text(encoding="utf-8")
    m = re.search(r'<nav class="barra".*?</nav>', h, flags=re.S)
    barras[n] = re.findall(r'class="b-t">([^<]+)', m.group(0)) if m else None
for n, b in barras.items():
    if b != barras["index"]:
        erros.append(f"barra de baixo diferente em app/{n}.html: {b}")

print(f"política: {partes} trechos · versões: {len(versoes)} arquivos · barra: {len(barras)} páginas")
print("\n".join("ERRO  " + e for e in erros) or "tudo combinando")
sys.exit(1 if erros else 0)
