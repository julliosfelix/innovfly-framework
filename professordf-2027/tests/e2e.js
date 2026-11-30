// Testes ponta a ponta do ProfessorDF_2027.html (Playwright, sem rede).
// Uso: node tests/e2e.js [pasta_de_screenshots]
const { chromium, devices } = require('playwright');
const path = require('path');
const fs = require('fs');
const FILE = 'file://' + path.resolve(__dirname, '../dist/ProfessorDF_2027.html');
const SHOTS = process.argv[2];
let falhas = 0, ok = 0;
const check = (cond, msg) => { if (cond) { ok++; } else { falhas++; console.log('FALHOU:', msg); } };

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 }, acceptDownloads: true });
  // Offline: qualquer requisição que não seja file:// ou data:/blob: falha o teste.
  const externas = [];
  await ctx.route('**/*', (r) => { const u = r.request().url(); if (/^(file|data|blob):/.test(u)) return r.continue(); externas.push(u); return r.abort(); });
  await ctx.setOffline(true);
  const page = await ctx.newPage();
  const erros = [];
  page.on('pageerror', (e) => erros.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });
  await page.goto(FILE);

  // 1-4: dados e calendário
  const r = await page.evaluate(() => {
    const D = window.ProfessorDF.dados.dias;
    const ks = Object.keys(D);
    const porMes = {};
    ks.forEach((k) => { if (D[k].letivo) porMes[+k.slice(5, 7)] = (porMes[+k.slice(5, 7)] || 0) + 1; });
    // posição dos dias da semana: coluna da célula == getDay()
    let posOk = true;
    document.querySelectorAll('.mes').forEach((mes) => {
      const filhos = Array.from(mes.querySelector('.dias').children);
      filhos.forEach((el, i) => {
        if (!el.dataset.k) return;
        const [y, m, d] = el.dataset.k.split('-').map(Number);
        if (new Date(y, m - 1, d).getDay() !== i % 7) posOk = false;
      });
    });
    return { n: ks.length, meses: document.querySelectorAll('.mes').length, celulas: document.querySelectorAll('#meses .dia').length, porMes, total: window.ProfessorDF.totalLetivos, posOk };
  });
  check(r.n === 365 && r.celulas === 365, '365 datas');
  check(r.meses === 12, '12 meses');
  check(r.posOk, 'posição dos dias da semana');
  check(r.total === 200, '200 dias letivos');
  check(JSON.stringify(r.porMes) === JSON.stringify({ 2: 10, 3: 23, 4: 22, 5: 19, 6: 22, 7: 8, 8: 22, 9: 22, 10: 18, 11: 19, 12: 15 }), 'contagem mensal ' + JSON.stringify(r.porMes));
  const cls = (k) => page.$eval(`.dia[data-k="${k}"]`, (b) => b.className);
  check((await cls('2027-01-01')).includes('c-feriado'), '01/01 feriado');
  check((await cls('2027-02-08')).includes('c-ponto_facultativo'), '08/02 ponto facultativo');
  check((await cls('2027-02-11')).includes('c-encontro_pedagogico'), '11/02 encontro pedagógico');
  check((await cls('2027-03-13')).includes('c-reposicao'), '13/03 reposição');
  check((await cls('2027-06-25')).includes('c-copa'), '25/06 copa');
  check((await cls('2027-10-28')).includes('c-dlm'), '28/10 DLM');
  check((await cls('2027-02-15')).includes('m-inicio'), '15/02 início');
  check((await cls('2027-04-23')).includes('m-termino_bim'), '23/04 término bim');

  // 5: modal inicial com três perguntas
  check(await page.isVisible('#modal'), 'modal inicial aparece');
  check(await page.isHidden('#modal-fechar'), 'modal inicial não pode ser fechado');
  check((await page.$$('#modal fieldset')).length === 3, 'três perguntas');
  // aniversário inválido
  await page.fill('#f-aniv', '3102');
  await page.click('#f-ind label:nth-child(3)'); // quarta
  await page.click('#f-col label:nth-child(3)'); // quarta (conflito)
  await page.click('#btn-salvar');
  check((await page.textContent('#e-aniv')).includes('Dia inválido'), 'valida 31/02');
  // 6: coordenações coincidentes
  check((await page.textContent('#e-coord')).includes('não podem ser no mesmo dia'), 'bloqueia coordenações iguais');
  check(await page.isVisible('#modal'), 'modal continua aberto com erro');
  await page.fill('#f-aniv', '');
  await page.type('#f-aniv', '2512'); // máscara -> 25/12 (sábado + feriado)
  check((await page.inputValue('#f-aniv')) === '25/12', 'máscara DD/MM');
  await page.click('#f-col label:nth-child(4)'); // quinta
  check((await page.textContent('#e-coord')) === '', 'erro some ao corrigir');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, '01_modal.png') });
  await page.click('#btn-salvar');
  check(await page.isHidden('#modal'), 'modal fecha ao salvar');

  // 7: coordenação somente em dias letivos (quarta = individual, quinta = coletiva)
  const cc = await page.evaluate(() => {
    const D = window.ProfessorDF.dados.dias;
    let ruim = [], qtdInd = 0, qtdCol = 0;
    document.querySelectorAll('#meses .dia').forEach((b) => {
      const k = b.dataset.k; const e = D[k];
      const ind = b.classList.contains('co-ind'), col = b.classList.contains('co-col');
      if (ind) qtdInd++; if (col) qtdCol++;
      if ((ind || col) && !(e.letivo || e.cls === 'dlm')) ruim.push(k);
      const wd = new Date(k + 'T12:00').getDay();
      if ((e.letivo || e.cls === 'dlm') && wd === 3 && !ind) ruim.push('faltou ind ' + k);
      if ((e.letivo || e.cls === 'dlm') && wd === 4 && !col) ruim.push('faltou col ' + k);
      if (ind && col) ruim.push('dupla ' + k);
    });
    return { ruim, qtdInd, qtdCol };
  });
  check(cc.ruim.length === 0, 'coordenações só em letivos: ' + cc.ruim.join(','));
  check(!(await cls('2027-02-10')).includes('co-ind'), '10/02 (quarta, ponto facultativo) sem coordenação');
  check(!(await cls('2027-05-27')).includes('co-col'), '27/05 (quinta, feriado) sem coordenação');
  check(!(await cls('2027-07-14')).includes('co-ind'), '14/07 (quarta, recesso) sem coordenação');
  check(!(await cls('2027-07-01')).includes('co-col'), '01/07 (quinta, copa) sem coordenação');
  // 8: sobreposição — classe oficial preservada + borda
  const dlm = await cls('2027-10-28');
  check(dlm.includes('c-dlm') && dlm.includes('co-col'), 'DLM + coordenação preserva cor');
  const bg = await page.$eval('.dia[data-k="2027-10-28"]', (b) => getComputedStyle(b).backgroundColor);
  check(bg === 'rgb(174, 75, 86)', 'cor do DLM intacta: ' + bg);
  const after = await page.$eval('.dia[data-k="2027-10-28"]', (b) => getComputedStyle(b, '::after').borderTopStyle);
  check(after === 'dashed', 'borda coletiva tracejada: ' + after);
  const afterI = await page.$eval('.dia[data-k="2027-02-17"]', (b) => getComputedStyle(b, '::after').borderTopStyle + '|' + getComputedStyle(b, '::after').backgroundColor);
  check(afterI === 'dotted|rgba(0, 0, 0, 0)', 'borda individual pontilhada sem preenchimento: ' + afterI);
  const inicio = await cls('2027-07-27'); // terça: sem coord
  check(inicio.includes('m-inicio'), 'marca início preservada');

  // Aniversário 25/12 (sábado + feriado) -> abono previsto 27/12 (segunda)
  const ab = await page.evaluate(() => window.ProfessorDF.previsaoAbono());
  check(ab.k0 === '2027-12-25' && ab.k === '2027-12-27' && ab.transferido, 'abono previsto 27/12: ' + JSON.stringify(ab));
  check(await page.$('.dia[data-k="2027-12-25"] .bd') !== null, 'estrela de aniversário');
  check(await page.$('.dia[data-k="2027-12-27"] .ab') !== null, 'marca do abono');
  check((await cls('2027-12-25')).includes('c-feriado'), 'aniversário não altera classificação');

  // Tooltip e detalhe
  await page.hover('.dia[data-k="2027-10-28"]');
  const tt = await page.textContent('#tooltip');
  check(tt.includes('Quinta-feira, 28 de outubro de 2027') && tt.includes('DLM') && tt.includes('Coordenação Coletiva'), 'tooltip: ' + tt);
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, '02_desktop_tooltip.png') });
  await page.click('.dia[data-k="2027-12-25"]');
  const det = await page.textContent('#detalhe-corpo');
  check(det.includes('ANIVERSÁRIO') && det.includes('27/12') && det.includes('Feriado'), 'detalhe aniversário');
  await page.click('.dia[data-k="2027-02-10"]');
  check((await page.textContent('#detalhe-corpo')).includes('não é letiva'), 'detalhe explica sem coordenação');

  // Painel com data simulada
  await page.evaluate(() => localStorage.setItem('professordf2027.dataReferencia', '2027-04-20'));
  await page.reload();
  const painel = await page.textContent('#cards');
  check(painel.includes('1º bimestre'), 'bimestre atual');
  check(painel.includes('Tiradentes'), 'próximo feriado = Tiradentes: ' + painel.slice(0, 400));
  check(painel.includes('28/05'), 'próximo recesso 28/05');
  check(painel.includes('21/04 · quarta-feira') || painel.includes('Próxima Coordenação Individual21/04'), 'próxima coord ind');
  check(painel.includes('22/04 · quinta-feira'), 'próxima coord coletiva 22/04');
  check(/\d+ de 200 dias letivos/.test(painel), 'progresso');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, '03_painel_simulado.png'), fullPage: false });

  // 9: persistência
  check(await page.isHidden('#modal'), 'config recuperada após recarregar');
  const salvo = await page.evaluate(() => JSON.parse(localStorage.getItem('professordf2027.config.v1')));
  check(salvo.aniversario === '25/12' && salvo.coordIndividual === 3 && salvo.coordColetiva === 4, 'localStorage');

  // Pesquisa
  const busca = async (q) => { await page.fill('#busca', q); await page.waitForTimeout(250); return page.textContent('#resultados'); };
  check((await busca('15/02')).includes('1 data'), 'busca por data');
  check((await busca('feriado')).includes('12 data'), 'busca feriado (12)');
  check((await busca('recesso')).includes('20 data'), 'busca recesso (20)');
  check((await busca('reposição')).includes('4 data'), 'busca reposição (4)');
  check((await busca('aniversário')).includes('1 data'), 'busca aniversário');
  check((await busca('2º bimestre')).includes('data'), 'busca bimestre');
  const nCol = await page.evaluate(() => window.ProfessorDF.buscar('coordenação coletiva').length);
  check(nCol === cc.qtdCol, `busca coord coletiva ${nCol} vs ${cc.qtdCol}`);
  const nInd = await page.evaluate(() => window.ProfessorDF.buscar('coordenação individual').length);
  check(nInd === cc.qtdInd, `busca coord individual ${nInd} vs ${cc.qtdInd}`);
  check((await busca('férias')).includes('30 data'), 'busca férias (30)');
  await page.fill('#busca', ''); await page.waitForTimeout(200);
  // Filtros
  await page.click('.chip[data-f="feriado"]');
  const vis = await page.$$eval('#meses .dia:not(.dim)', (els) => els.length);
  check(vis === 12, 'filtro feriados mostra 12: ' + vis);
  await page.click('#filtros-limpar');
  check((await page.$$eval('#meses .dia.dim', (e) => e.length)) === 0, 'limpar filtros');

  // 10: exportar / importar
  await page.click('#btn-config');
  await page.click('text=Exportar ou importar configurações');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#btn-exportar')]);
  const p = await dl.path();
  const exp = JSON.parse(fs.readFileSync(p, 'utf8'));
  check(exp.configuracoes.aniversario === '25/12' && exp.configuracoes.coordenacaoIndividual === 'quarta-feira', 'exportação');
  const imp = { configuracoes: { aniversario: '07/03', coordenacaoIndividual: 'segunda-feira', coordenacaoColetiva: 'sexta-feira' } };
  const tmp = path.join(path.dirname(p), 'imp.json'); fs.writeFileSync(tmp, JSON.stringify(imp));
  await page.setInputFiles('#f-arquivo', tmp);
  await page.waitForTimeout(200);
  check((await page.textContent('#msg-io')).includes('importadas'), 'importação por arquivo');
  const s2 = await page.evaluate(() => JSON.parse(localStorage.getItem('professordf2027.config.v1')));
  check(s2.aniversario === '07/03' && s2.coordIndividual === 1 && s2.coordColetiva === 5, 'import salvo');
  await page.fill('#f-json', '{"configuracoes":{"aniversario":"01/01","coordenacaoIndividual":"terça-feira","coordenacaoColetiva":"terça-feira"}}');
  await page.click('#btn-importar-texto');
  check((await page.textContent('#msg-io')).includes('não podem'), 'import rejeita coordenações iguais');
  // 07/03/2027 é domingo -> abono 08/03
  const ab2 = await page.evaluate(() => window.ProfessorDF.previsaoAbono());
  check(ab2.k === '2027-03-08', 'abono domingo -> segunda');
  await page.keyboard.press('Escape');

  // Validação extra
  const v = await page.evaluate(() => [window.ProfessorDF.validarConfig({ aniversario: '29/02', coordIndividual: 1, coordColetiva: 2 }).ok, window.ProfessorDF.validarConfig({ aniversario: '32/01', coordIndividual: 1, coordColetiva: 2 }).ok]);
  check(v[0] === true && v[1] === false, 'validação 29/02 e 32/01');

  check(externas.length === 0, 'nenhuma requisição externa: ' + externas.join(','));
  check(erros.length === 0, 'sem erros de JS: ' + erros.join(' | '));

  // 12: "outro computador" — contexto novo, sem storage: volta a perguntar
  const ctx2 = await browser.newContext(); const p2 = await ctx2.newPage();
  await p2.goto(FILE);
  check(await p2.isVisible('#modal'), 'novo navegador mostra perguntas');
  await ctx2.close();

  // Mobile
  const mob = await browser.newContext({ ...devices['iPhone 13'] });
  await mob.setOffline(true);
  const m = await mob.newPage();
  const mErr = []; m.on('pageerror', (e) => mErr.push(e.message));
  await m.goto(FILE);
  if (SHOTS) await m.screenshot({ path: path.join(SHOTS, '04_mobile_modal.png') });
  await m.fill('#f-aniv', '15/03');
  await m.click('#f-ind label:nth-child(2)');
  await m.click('#f-col label:nth-child(4)');
  await m.click('#btn-salvar');
  const sw = await m.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(sw <= 0, 'sem rolagem horizontal no celular: ' + sw);
  if (SHOTS) await m.screenshot({ path: path.join(SHOTS, '05_mobile_painel.png') });
  await m.locator('.dia[data-k="2027-02-16"]').scrollIntoViewIfNeeded();
  await m.tap('.dia[data-k="2027-02-16"]');
  await m.waitForTimeout(400);
  check(await m.$eval('#detalhe', (d) => d.classList.contains('aberto')), 'toque abre detalhes no celular');
  check((await m.textContent('#detalhe-corpo')).includes('Coordenação Individual'), 'detalhe mobile mostra coordenação');
  if (SHOTS) await m.screenshot({ path: path.join(SHOTS, '06_mobile_detalhe.png') });
  check(mErr.length === 0, 'sem erros mobile');
  await mob.close();

  if (SHOTS) {
    await page.evaluate(() => localStorage.removeItem('professordf2027.dataReferencia'));
    await page.reload();
    await page.screenshot({ path: path.join(SHOTS, '07_desktop_completo.png'), fullPage: true });
  }
  await browser.close();
  console.log(`\n${ok} verificações OK, ${falhas} falha(s).`);
  process.exit(falhas ? 1 : 0);
})();
