# ProfessorDF 2027

Calendário Escolar Inteligente da Rede Pública de Ensino do Distrito Federal.
É um único arquivo HTML que funciona offline e pode ser distribuído pelo WhatsApp.

**Entrega:** [`dist/ProfessorDF_2027.html`](dist/ProfessorDF_2027.html). Não usa CDN, biblioteca externa, API ou servidor.

## Estrutura

| Arquivo | Função |
|---|---|
| `build_data.py` | Transcrição do calendário oficial: gera `src/data.json`, com uma entrada por data, e confere as contagens mensais de dias letivos do PDF |
| `src/index.html`, `src/styles.css`, `src/app.js` | Código-fonte da aplicação |
| `build.py` | Compila tudo em `dist/ProfessorDF_2027.html` |
| `tests/check_pdf_colors.py` | Compara a cor de cada uma das 365 células do PDF renderizado com a classificação nos dados |
| `tests/e2e.js` | Testes ponta a ponta (Playwright), com a rede bloqueada |

```bash
python3 build.py
pdftoppm -r 200 -png Calendario_ANUAL_2027.pdf /tmp/cal && python3 tests/check_pdf_colors.py /tmp/cal-1.png
node tests/e2e.js
```

## Fonte

*Calendário Escolar Anual 2027*, Rede Pública de Ensino do DF, Portaria nº 436, de 19 de outubro de 2026.

## Relatório de inconsistências e pendências

**Conferências feitas**
- As contagens de dias letivos impressas em cada mês batem com a classificação de cada data: fev 10, mar 23, abr 22, mai 19, jun 22, jul 4+4, ago 22, set 22, out 18, nov 19, dez 15. Total: **200**. Cada bimestre tem 50 dias letivos.
- As cores das 365 células conferem com os dados (0 divergências).

**Pendentes de confirmação**
1. **Nota 1 do PDF:** feriados, recessos e pontos facultativos dependem dos atos normativos de 2027.
2. **Nota 2 do PDF:** a aplicação do calendário depende da tramitação do PL nº 3.481/2026.
3. **Nomes dos feriados e pontos facultativos:** o PDF usa só cores. Os nomes (Tiradentes, Corpus Christi, Carnaval etc.) vêm do calendário civil e estão sinalizados no app.
4. **DLM (28/10):** não entra nos 18 dias letivos de outubro, por isso não é contado como letivo. Mantém classificação própria e, conforme o requisito do projeto, recebe a borda de coordenação.
5. **Dia do Professor (15/10):** marcado só com borda preta. Como não entra na contagem de outubro, foi classificado como não letivo.
6. **Avaliação Final (22/12):** não entra na contagem de dezembro, por isso não é contada como letivo.
7. **23/12 a 31/12:** sem cor no PDF (não há marcação de férias nem de recesso).
8. **Reposições:** o PDF não indica qual jogo da Copa cada sábado repõe.
9. **Abono de aniversário:** é só uma previsão. Se a data cair em sábado, domingo ou feriado, o app indica o próximo dia útil. Férias, recesso, ponto facultativo e encontro pedagógico não transferem a data. A regra normativa deve ser confirmada.
10. O arquivo `calendario_2027.png` citado no briefing não foi fornecido. A transcrição usa apenas o PDF.
