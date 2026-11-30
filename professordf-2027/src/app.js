'use strict';
/* ProfessorDF 2027 — Calendário Escolar Inteligente.
 * Os dados oficiais ficam no <script id="dados-oficiais">. A camada pessoal
 * (coordenações, aniversário) é apenas visual e nunca altera a classificação. */
(function () {
  const DATA = JSON.parse(document.getElementById('dados-oficiais').textContent);
  const DIAS = DATA.dias;
  const CLASSES = DATA.classes;
  const ANO = DATA.meta.ano;
  const CHAVES = Object.keys(DIAS).sort();

  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const SEMANA = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  const SEMANA_CURTA = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex'];
  const DOW = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
  const LS_CFG = 'professordf2027.config.v1';
  const LS_REF = 'professordf2027.dataReferencia';

  /* Regra de previsão do abono de aniversário: se a data cair em sábado,
   * domingo ou feriado, a previsão indica o próximo dia útil. Férias, recesso,
   * ponto facultativo e encontro pedagógico NÃO transferem a data. */
  const ABONO_NOTA = 'Previsão apenas. Se o aniversário cair em sábado, domingo ou feriado, a previsão indica o próximo dia útil. Férias, recesso, ponto facultativo e encontro pedagógico não transferem a data. Confirme a regra normativa vigente e a concessão junto à sua unidade.';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const pad = (n) => String(n).padStart(2, '0');
  const chave = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const deChave = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const ddmm = (k) => `${k.slice(8, 10)}/${k.slice(5, 7)}`;
  const ddmmaaaa = (k) => `${ddmm(k)}/${k.slice(0, 4)}`;
  const semana = (k) => SEMANA[deChave(k).getDay()];
  const dataExtenso = (k) => { const d = deChave(k); return `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`; };
  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const diasEntre = (a, b) => Math.round((deChave(b) - deChave(a)) / 86400000);
  const rotulo = (cls) => CLASSES[cls].rotulo;
  const corVar = { letivo: '--c-letivo', nao_letivo: '--c-nao-letivo', feriado: '--c-feriado', recesso: '--c-recesso', ferias: '--c-ferias', ponto_facultativo: '--c-pf', encontro_pedagogico: '--c-ep', copa: '--c-copa', reposicao: '--c-repos', dlm: '--c-dlm', avaliacao_final: '--c-aval', dia_professor: '--c-letivo' };
  const dotHtml = (cls) => `<span class="dot" style="background:var(${corVar[cls]})"></span>`;

  /* ---------- Numeração dos dias letivos ---------- */
  const ordemLetivo = {};
  let totalLetivos = 0;
  for (const k of CHAVES) if (DIAS[k].letivo) ordemLetivo[k] = ++totalLetivos;

  /* ---------- Armazenamento ---------- */
  const armazenamento = {
    ok: true,
    ler(k) { try { return localStorage.getItem(k); } catch (e) { this.ok = false; return null; } },
    gravar(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { this.ok = false; return false; } },
    apagar(k) { try { localStorage.removeItem(k); } catch (e) { /* ignora */ } },
  };
  try { const t = '__pdf_t'; localStorage.setItem(t, '1'); localStorage.removeItem(t); } catch (e) { armazenamento.ok = false; }

  /* ---------- Configuração ---------- */
  function parseAniversario(txt) {
    const m = /^\s*(\d{1,2})\s*\/\s*(\d{1,2})\s*$/.exec(txt || '');
    if (!m) return { erro: 'Informe a data no formato DD/MM, por exemplo 07/03.' };
    const d = +m[1], mes = +m[2];
    if (mes < 1 || mes > 12) return { erro: 'Mês inválido. Use um número de 01 a 12.' };
    const max = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mes - 1];
    if (d < 1 || d > max) return { erro: `Dia inválido para ${MESES[mes - 1]} (máximo ${max}).` };
    return { valor: `${pad(d)}/${pad(mes)}` };
  }
  function parseDiaSemana(v) {
    if (typeof v === 'number') return v >= 1 && v <= 5 ? v : null;
    if (typeof v === 'string') {
      if (/^[1-5]$/.test(v.trim())) return +v;
      const i = SEMANA.findIndex((s) => norm(s) === norm(v.trim()) || norm(s).startsWith(norm(v.trim()) + '-'));
      return i >= 1 && i <= 5 ? i : null;
    }
    return null;
  }
  function validarConfig(c) {
    const erros = {};
    const a = parseAniversario(c && c.aniversario);
    if (a.erro) erros.aniversario = a.erro;
    const ind = parseDiaSemana(c && c.coordIndividual);
    const col = parseDiaSemana(c && c.coordColetiva);
    if (!ind || !col) erros.coord = 'Escolha um dia (segunda a sexta) para cada coordenação.';
    else if (ind === col) erros.coord = 'A Coordenação Individual e a Coordenação Coletiva não podem ser no mesmo dia. Escolha dias diferentes.';
    if (Object.keys(erros).length) return { ok: false, erros };
    return { ok: true, valor: { aniversario: a.valor, coordIndividual: ind, coordColetiva: col } };
  }
  function carregarConfig() {
    const raw = armazenamento.ler(LS_CFG);
    if (!raw) return null;
    try { const v = validarConfig(JSON.parse(raw)); return v.ok ? v.valor : null; } catch (e) { return null; }
  }
  let cfg = carregarConfig();
  function salvarConfig(v) { cfg = v; armazenamento.gravar(LS_CFG, JSON.stringify({ versao: 1, ...v })); }

  /* ---------- Data de referência ---------- */
  function hojeChave() { return chave(new Date()); }
  function refChave() {
    const r = armazenamento.ler(LS_REF);
    return r && DIAS[r] ? r : hojeChave();
  }
  const refSimulada = () => { const r = armazenamento.ler(LS_REF); return !!(r && DIAS[r]); };

  /* ---------- Camada pessoal ---------- */
  function coordDoDia(k) {
    if (!cfg) return null;
    const wd = deChave(k).getDay();
    const tipo = wd === cfg.coordIndividual ? 'individual' : wd === cfg.coordColetiva ? 'coletiva' : null;
    if (!tipo) return null;
    const e = DIAS[k];
    // Só em dias letivos. O DLM mantém sua classificação própria e recebe a borda (requisito do projeto).
    const elegivel = e.letivo || e.cls === 'dlm';
    return { tipo, elegivel, nome: tipo === 'individual' ? 'Coordenação Individual' : 'Coordenação Coletiva' };
  }
  function aniversarioChave() {
    if (!cfg) return null;
    const [d, m] = cfg.aniversario.split('/');
    const k = `${ANO}-${m}-${d}`;
    return DIAS[k] ? k : null;
  }
  function previsaoAbono() {
    if (!cfg) return null;
    const k0 = aniversarioChave();
    if (!k0) return { semData: true };
    const motivos = [];
    let d = deChave(k0);
    for (;;) {
      const k = chave(d);
      const e = DIAS[k];
      if (!e) return { k0, k: null, motivos };
      const wd = d.getDay();
      if (wd === 0 || wd === 6) motivos.push(`${ddmm(k)} é ${SEMANA[wd]}`);
      else if (e.cls === 'feriado') motivos.push(`${ddmm(k)} é feriado`);
      else break;
      d.setDate(d.getDate() + 1);
    }
    const k = chave(d);
    return { k0, k, transferido: k !== k0, motivos };
  }

  /* ---------- Eventos e períodos ---------- */
  const periodos = [];
  (function montarPeriodos() {
    let atual = null, ant = null;
    for (const k of CHAVES) {
      const e = DIAS[k];
      if (e.cls === 'letivo' || e.cls === 'nao_letivo') { atual = null; ant = k; continue; }
      const nome = e.eventos[0] ? e.eventos[0].nome : rotulo(e.cls);
      if (atual && atual.cls === e.cls && atual.nome === nome && diasEntre(ant, k) === 1) { atual.fim = k; atual.dias++; }
      else { atual = { cls: e.cls, nome, inicio: k, fim: k, dias: 1 }; periodos.push(atual); }
      ant = k;
    }
  })();
  const NOMES_MARCA = { inicio: 1, termino_sem: 1, termino_bim: 1, inicio_bim: 1 };
  const eventosEscolares = periodos.slice();
  for (const k of CHAVES) {
    for (const ev of DIAS[k].eventos) {
      if (/^(Início|Término)/.test(ev.nome) && DIAS[k].marcas.some((m) => NOMES_MARCA[m])) {
        eventosEscolares.push({ cls: DIAS[k].cls, nome: ev.nome, inicio: k, fim: k, dias: 1, marca: true });
      }
    }
  }
  eventosEscolares.sort((a, b) => (a.inicio < b.inicio ? -1 : a.inicio > b.inicio ? 1 : 0));

  function proximo(lista, ref) { return lista.find((p) => p.inicio >= ref) || null; }
  function emAndamento(lista, ref) { return lista.find((p) => p.inicio < ref && p.fim >= ref) || null; }
  function proximaCoord(tipo, ref) {
    if (!cfg) return null;
    return CHAVES.find((k) => k >= ref && (() => { const c = coordDoDia(k); return c && c.elegivel && c.tipo === tipo; })()) || null;
  }
  function bimestreDe(k) {
    const b = DATA.meta.bimestres;
    const atual = b.find((x) => k >= x.inicio && k <= x.fim);
    if (atual) return { tipo: 'em', b: atual };
    if (k < b[0].inicio) return { tipo: 'antes', b: b[0] };
    if (k > b[b.length - 1].fim) return { tipo: 'depois' };
    return { tipo: 'entre', b: b.find((x) => x.inicio > k) };
  }

  /* ---------- Textos ---------- */
  function periodoTxt(p) {
    return p.dias > 1 ? `${ddmm(p.inicio)} a ${ddmm(p.fim)} · ${p.dias} dias` : `${ddmm(p.inicio)} · ${semana(p.inicio)}`;
  }
  function quandoTxt(ref, k) {
    const n = diasEntre(ref, k);
    if (n === 0) return 'hoje';
    if (n === 1) return 'amanhã';
    return `em ${n} dias`;
  }

  /* ---------- Painel ---------- */
  function card(rot, val, sub, alvo, extraCls = '', dot = '') {
    const tag = alvo ? 'button' : 'div';
    const attr = alvo ? ` type="button" data-ir="${alvo}"` : '';
    return `<${tag} class="card ${extraCls}"${attr}><div class="card-rot">${dot}${esc(rot)}</div><div class="card-val">${val}</div>${sub ? `<div class="card-sub">${sub}</div>` : ''}</${tag}>`;
  }
  function renderPainel() {
    const ref = refChave();
    const anoIni = `${ANO}-01-01`, anoFim = `${ANO}-12-31`;
    const refNoAno = ref >= anoIni && ref <= anoFim;
    const html = [];

    // Bimestre + progresso
    const concluidos = CHAVES.filter((k) => DIAS[k].letivo && k < ref).length;
    const pct = Math.round((concluidos / totalLetivos) * 100);
    const bim = bimestreDe(ref);
    let bimTxt;
    if (ref < anoIni) bimTxt = `O ano letivo de ${ANO} começa em ${ddmmaaaa(DATA.meta.bimestres[0].inicio)}`;
    else if (bim.tipo === 'em') bimTxt = `${bim.b.n}º bimestre <small>(${ddmm(bim.b.inicio)} a ${ddmm(bim.b.fim)})</small>`;
    else if (bim.tipo === 'antes') bimTxt = `Antes do início do ano letivo <small>(começa em ${ddmm(bim.b.inicio)})</small>`;
    else if (bim.tipo === 'entre') bimTxt = `Intervalo entre bimestres <small>(${bim.b.n}º começa em ${ddmm(bim.b.inicio)})</small>`;
    else bimTxt = 'Ano letivo encerrado';
    const hojeE = DIAS[ref];
    let hojeSub = '';
    if (hojeE) {
      hojeSub = `${refSimulada() ? 'Data simulada' : 'Hoje'}: ${cap(semana(ref))}, ${ddmmaaaa(ref)} — ${esc(rotulo(hojeE.cls))}`;
      if (ordemLetivo[ref]) hojeSub += ` · dia letivo nº ${ordemLetivo[ref]}`;
    } else {
      hojeSub = `Hoje: ${ddmmaaaa(ref)} · faltam ${diasEntre(ref, DATA.meta.bimestres[0].inicio)} dias para o início do ano letivo`;
    }
    html.push(`<div class="card card-dest"><div class="card-rot">Bimestre atual e progresso do ano letivo</div>
      <div class="card-val">${bimTxt}</div>
      <div class="barra" role="progressbar" aria-valuemin="0" aria-valuemax="${totalLetivos}" aria-valuenow="${concluidos}" aria-label="Dias letivos concluídos"><span style="width:${pct}%"></span></div>
      <div class="card-sub"><strong>${concluidos}</strong> de ${totalLetivos} dias letivos concluídos (${pct}%) · faltam ${totalLetivos - concluidos}</div>
      <div class="card-sub">${hojeSub}</div></div>`);

    // Próximo evento escolar
    const ev = proximo(eventosEscolares, ref);
    const andamento = emAndamento(periodos, ref);
    html.push(ev
      ? card('Próximo evento escolar', esc(ev.nome), `${periodoTxt(ev)} · ${quandoTxt(ref, ev.inicio)}${andamento ? `<br>Em andamento: ${esc(andamento.nome)} até ${ddmm(andamento.fim)}` : ''}`, ev.inicio, '', dotHtml(ev.cls))
      : card('Próximo evento escolar', 'Nenhum', 'Não há mais eventos em 2027.'));

    for (const [cls, titulo] of [['feriado', 'Próximo feriado'], ['recesso', 'Próximo recesso'], ['encontro_pedagogico', 'Próximo encontro pedagógico']]) {
      const lista = periodos.filter((p) => p.cls === cls);
      const p = proximo(lista, ref);
      const em = emAndamento(lista, ref);
      if (em) html.push(card(titulo, `${esc(em.nome)} (em andamento)`, `${periodoTxt(em)}`, em.inicio, '', dotHtml(cls)));
      else if (p) html.push(card(titulo, cls === 'feriado' ? esc(p.nome) : periodoTxt(p).split(' · ')[0], `${cls === 'feriado' ? `${ddmm(p.inicio)} · ${semana(p.inicio)}` : (p.dias > 1 ? `${p.dias} dias` : semana(p.inicio))} · ${quandoTxt(ref, p.inicio)}`, p.inicio, '', dotHtml(cls)));
      else html.push(card(titulo, 'Nenhum', 'Não há mais em 2027.', null, '', dotHtml(cls)));
    }

    if (cfg) {
      for (const [tipo, titulo, ring] of [['individual', 'Próxima Coordenação Individual', 'ring-ind'], ['coletiva', 'Próxima Coordenação Coletiva', 'ring-col']]) {
        const k = proximaCoord(tipo, ref);
        const dia = SEMANA[tipo === 'individual' ? cfg.coordIndividual : cfg.coordColetiva];
        html.push(k
          ? card(titulo, `${ddmm(k)} · ${semana(k)}`, `${quandoTxt(ref, k)} · toda ${dia} letiva`, k, '', `<span class="dot ${ring}"></span>`)
          : card(titulo, 'Nenhuma', `Não há mais ${dia}s letivas em 2027.`, null, '', `<span class="dot ${ring}"></span>`));
      }
      const ab = previsaoAbono();
      if (ab.semData) {
        html.push(card('Seu aniversário', '29/02', `Em ${ANO} não existe 29 de fevereiro. Previsão de abono pendente de confirmação.`, null, '', '<span class="dot" style="background:var(--bday)"></span>'));
      } else {
        const k0 = ab.k0;
        const prox = k0 >= ref ? quandoTxt(ref, k0) : 'já passou';
        const abTxt = ab.k ? (ab.transferido ? `Abono (previsão): ${ddmm(ab.k)} · ${semana(ab.k)}` : 'Abono (previsão): na própria data') : 'Abono: previsão indisponível';
        html.push(card('Seu aniversário', `${ddmm(k0)} · ${semana(k0)}`, `${prox}<br>${abTxt}`, k0, '', '<span class="dot" style="background:var(--bday)"></span>'));
      }
    } else {
      html.push(card('Personalize', 'Configure suas coordenações', 'Toque em “Minhas configurações”.'));
    }
    $('#cards').innerHTML = html.join('');

    const aviso = $('#aviso-ref');
    if (refSimulada()) {
      aviso.hidden = false;
      aviso.innerHTML = `Painel calculado para a data simulada <strong>${ddmmaaaa(ref)}</strong>. <button type="button" class="btn btn-link" id="aviso-ref-limpar">Voltar para hoje</button>`;
    } else if (!refNoAno) {
      aviso.hidden = false;
      aviso.textContent = ref < anoIni
        ? `Hoje é ${ddmmaaaa(ref)}. O painel mostra os primeiros eventos de ${ANO}. Para planejar a partir de outra data, use “Minhas configurações → Simular outra data”.`
        : `O ano de ${ANO} terminou. O calendário segue disponível para consulta.`;
    } else aviso.hidden = true;
  }

  /* ---------- Calendário ---------- */
  function renderCalendario() {
    const out = [];
    const contMes = {};
    for (const k of CHAVES) if (DIAS[k].letivo) contMes[+k.slice(5, 7)] = (contMes[+k.slice(5, 7)] || 0) + 1;
    for (let m = 1; m <= 12; m++) {
      const ofic = DATA.meta.letivosPorMes[String(m)];
      let cont = '';
      if (ofic) cont = m === 7 ? '4 + 4 dias letivos' : `${ofic} dias letivos`;
      if (ofic && contMes[m] !== ofic) cont += ' ⚠';
      const primeiro = new Date(ANO, m - 1, 1).getDay();
      const nd = new Date(ANO, m, 0).getDate();
      let cel = '';
      for (let i = 0; i < primeiro; i++) cel += '<span class="vaga" aria-hidden="true"></span>';
      for (let d = 1; d <= nd; d++) {
        const k = `${ANO}-${pad(m)}-${pad(d)}`;
        const e = DIAS[k];
        const cls = ['dia', `c-${e.cls}`].concat(e.marcas.map((x) => `m-${x}`));
        if (new Date(ANO, m - 1, d).getDay() === 0) cls.push('dom');
        cel += `<button type="button" class="${cls.join(' ')}" data-k="${k}"><span class="n">${d}</span></button>`;
      }
      out.push(`<article class="mes" id="mes-${m}" aria-labelledby="mes-t-${m}"><header class="mes-cab"><h3 id="mes-t-${m}">${MESES[m - 1]}</h3>${cont ? `<span class="mes-cont">${cont}</span>` : ''}</header><div class="dow" aria-hidden="true">${DOW.map((x) => `<span>${x}</span>`).join('')}</div><div class="dias">${cel}</div></article>`);
    }
    $('#meses').innerHTML = out.join('');
  }

  function aplicarCamadaPessoal() {
    const kAniv = aniversarioChave();
    const ab = previsaoAbono();
    const ref = refChave();
    for (const b of $$('#meses .dia')) {
      const k = b.dataset.k;
      const c = coordDoDia(k);
      b.classList.toggle('co-ind', !!(c && c.elegivel && c.tipo === 'individual'));
      b.classList.toggle('co-col', !!(c && c.elegivel && c.tipo === 'coletiva'));
      b.classList.toggle('ref', k === ref);
      $$('.bd, .ab', b).forEach((x) => x.remove());
      if (k === kAniv) b.insertAdjacentHTML('beforeend', '<span class="bd" aria-hidden="true">★</span>');
      if (ab && ab.transferido && ab.k === k) b.insertAdjacentHTML('beforeend', '<span class="ab" aria-hidden="true">A</span>');
      b.setAttribute('aria-label', resumoAria(k));
    }
  }

  /* ---------- Informações de uma data ---------- */
  function infoDia(k) {
    const e = DIAS[k];
    const c = coordDoDia(k);
    const kAniv = aniversarioChave();
    const ab = previsaoAbono();
    let coordTxt = null;
    if (c) coordTxt = c.elegivel ? `${c.nome} (${semana(k)})` : `Sem ${c.nome.toLowerCase()}: a data não é letiva.`;
    return {
      e, c, coordTxt,
      aniv: k === kAniv,
      abono: !!(ab && ab.k === k),
      abonoTransf: !!(ab && ab.transferido && ab.k === k),
      abonoInfo: ab,
    };
  }
  function resumoAria(k) {
    const i = infoDia(k);
    const partes = [`${cap(semana(k))}, ${dataExtenso(k)}`, rotulo(i.e.cls)];
    const evs = i.e.eventos.map((x) => x.nome).filter((n) => n !== 'Dia letivo' && n !== 'Fim de semana' && n !== rotulo(i.e.cls));
    if (evs.length) partes.push(evs.join('; '));
    if (i.c && i.c.elegivel) partes.push(i.c.nome);
    if (i.aniv) partes.push('Aniversário');
    if (i.abonoTransf) partes.push('Previsão de abono do aniversário');
    return partes.join('. ');
  }
  function tooltipHtml(k) {
    const i = infoDia(k);
    const evs = i.e.eventos.filter((x) => x.nome !== 'Dia letivo');
    let h = `<b>${cap(semana(k))}, ${dataExtenso(k)}</b>`;
    h += `<span class="tt-cls">${esc(rotulo(i.e.cls))}${i.e.letivo ? '' : ''}</span>`;
    h += `<span class="tt-l">${i.e.letivo ? `Dia letivo nº ${ordemLetivo[k]}` : 'Não letivo'}${i.e.bim ? ` · ${i.e.bim}º bimestre` : ''}</span>`;
    for (const ev of evs) h += `<span class="tt-l">• ${esc(ev.nome)}${ev.desc && ev.fonte !== 'civil' ? ` — ${esc(ev.desc)}` : ''}</span>`;
    if (i.coordTxt) h += `<span class="tt-co">${esc(i.coordTxt)}</span>`;
    if (i.aniv) h += '<span class="tt-bd">★ ANIVERSÁRIO</span>';
    if (i.abonoTransf) h += '<span class="tt-bd">A · Previsão do abono do aniversário</span>';
    if (i.e.pendencias.length) h += '<span class="tt-l">⚠ Há observações — clique para ver.</span>';
    return h;
  }
  function detalheHtml(k) {
    const i = infoDia(k);
    const e = i.e;
    let h = `<div class="det-data">${cap(semana(k))}</div><div class="det-sem">${dataExtenso(k)}</div>`;
    h += `<span class="badge" style="background:var(${corVar[e.cls]});${e.cls === 'reposicao' || e.cls === 'dlm' ? 'color:#fff' : ''}">${esc(rotulo(e.cls))}</span>`;
    h += e.letivo ? `<span class="badge letivo">Dia letivo nº ${ordemLetivo[k]} de ${totalLetivos}</span>` : '<span class="badge naoletivo">Não letivo</span>';
    h += `<div class="det-sec"><h4>Bimestre</h4><p>${e.bim ? `${e.bim}º bimestre` : 'Fora dos bimestres'}</p></div>`;
    const evs = e.eventos;
    h += '<div class="det-sec"><h4>Eventos do calendário</h4>';
    for (const ev of evs) {
      h += `<p class="det-ev"><strong>${esc(ev.nome)}</strong>${ev.desc ? `<small>${esc(ev.desc)}</small>` : ''}</p>`;
    }
    h += '</div>';
    h += '<div class="det-sec"><h4>Coordenação</h4>';
    if (!cfg) h += '<p>Configure suas coordenações em “Minhas configurações”.</p>';
    else if (!i.c) h += '<p>Nenhuma coordenação neste dia da semana.</p>';
    else if (i.c.elegivel) h += `<p><span class="dot ${i.c.tipo === 'individual' ? 'ring-ind' : 'ring-col'}"></span> <strong>${i.c.nome}</strong> — sua coordenação de ${semana(k)}.</p>`;
    else h += `<p>Sua ${i.c.nome} seria às ${semana(k)}s, mas esta data <strong>não é letiva</strong>. Não há marcação de coordenação.</p>`;
    h += '</div>';
    if (i.aniv || i.abono) {
      const ab = i.abonoInfo;
      h += '<div class="det-sec"><h4>Aniversário</h4>';
      if (i.aniv) h += '<p><strong style="color:var(--bday)">★ ANIVERSÁRIO</strong></p>';
      if (ab && ab.k) {
        if (i.aniv && !ab.transferido) h += '<p>Previsão do abono: na própria data.</p>';
        if (i.aniv && ab.transferido) h += `<p>Previsão do abono: <strong>${ddmm(ab.k)} (${semana(ab.k)})</strong>, porque ${ab.motivos.join(' e ')}.</p>`;
        if (i.abonoTransf) h += `<p><strong>A · Previsão do abono</strong> do aniversário de ${ddmm(ab.k0)} (${ab.motivos.join(' e ')}).</p>`;
      }
      h += `<p class="pend">${esc(ABONO_NOTA)}</p></div>`;
    }
    if (e.pendencias.length) {
      h += '<div class="det-sec"><h4>Observações e pendências</h4>';
      for (const p of e.pendencias) h += `<p class="pend">${esc(p)}</p>`;
      h += '</div>';
    }
    if (e.eventos.some((x) => x.fonte === 'civil')) {
      h += '<div class="det-sec"><p class="dica">O PDF oficial indica este dia apenas pela cor. O nome do evento vem do calendário civil.</p></div>';
    }
    return h;
  }

  /* ---------- Seleção e tooltip ---------- */
  let selecionado = null;
  const tooltip = $('#tooltip');
  const detalhe = $('#detalhe');
  const estreito = window.matchMedia('(max-width: 900px)');
  const temHover = window.matchMedia('(hover: hover) and (pointer: fine)');

  function selecionar(k, opts = {}) {
    if (!DIAS[k]) return;
    selecionado = k;
    $$('#meses .dia.sel').forEach((b) => b.classList.remove('sel'));
    const b = $(`#meses .dia[data-k="${k}"]`);
    if (b) {
      b.classList.add('sel');
      if (opts.rolar) {
        b.scrollIntoView({ behavior: 'smooth', block: 'center' });
        b.classList.remove('flash'); void b.offsetWidth; b.classList.add('flash');
      }
    }
    $('#detalhe-corpo').innerHTML = detalheHtml(k);
    if (estreito.matches) { detalhe.classList.add('aberto'); $('#veu').hidden = false; }
  }
  function fecharDetalhe() { detalhe.classList.remove('aberto'); $('#veu').hidden = true; }

  function mostrarTooltip(b) {
    tooltip.innerHTML = tooltipHtml(b.dataset.k);
    tooltip.hidden = false;
    const r = b.getBoundingClientRect();
    const t = tooltip.getBoundingClientRect();
    let x = r.left + r.width / 2 - t.width / 2;
    x = Math.max(8, Math.min(x, window.innerWidth - t.width - 8));
    let y = r.top - t.height - 8;
    if (y < 8) y = r.bottom + 8;
    tooltip.style.left = `${x}px`;
    tooltip.style.top = `${y}px`;
  }
  function esconderTooltip() { tooltip.hidden = true; }

  /* ---------- Pesquisa e filtros ---------- */
  const FILTROS = [
    { id: 'letivo', rot: 'Dias letivos', fn: (k) => DIAS[k].letivo, dot: 'letivo' },
    { id: 'feriado', rot: 'Feriados', fn: (k) => DIAS[k].cls === 'feriado', dot: 'feriado' },
    { id: 'recesso', rot: 'Recessos', fn: (k) => DIAS[k].cls === 'recesso', dot: 'recesso' },
    { id: 'ferias', rot: 'Férias', fn: (k) => DIAS[k].cls === 'ferias', dot: 'ferias' },
    { id: 'ponto_facultativo', rot: 'Pontos facultativos', fn: (k) => DIAS[k].cls === 'ponto_facultativo', dot: 'ponto_facultativo' },
    { id: 'encontro_pedagogico', rot: 'Encontros pedagógicos', fn: (k) => DIAS[k].cls === 'encontro_pedagogico', dot: 'encontro_pedagogico' },
    { id: 'copa', rot: 'Jogos da Copa', fn: (k) => DIAS[k].cls === 'copa', dot: 'copa' },
    { id: 'reposicao', rot: 'Reposições', fn: (k) => DIAS[k].cls === 'reposicao', dot: 'reposicao' },
    { id: 'dlm', rot: 'DLM', fn: (k) => DIAS[k].cls === 'dlm', dot: 'dlm' },
    { id: 'marcos', rot: 'Início/término', fn: (k) => DIAS[k].marcas.some((m) => NOMES_MARCA[m]), dot: null },
    { id: 'coord_ind', rot: 'Coord. Individual', fn: (k) => { const c = coordDoDia(k); return !!(c && c.elegivel && c.tipo === 'individual'); }, ring: 'ring-ind' },
    { id: 'coord_col', rot: 'Coord. Coletiva', fn: (k) => { const c = coordDoDia(k); return !!(c && c.elegivel && c.tipo === 'coletiva'); }, ring: 'ring-col' },
    { id: 'aniversario', rot: 'Aniversário', fn: (k) => { const i = infoDia(k); return i.aniv || i.abonoTransf; }, bday: true },
  ];
  const ativos = new Set();
  let resultadoBusca = null; // Set de chaves ou null

  function textoBusca(k) {
    const e = DIAS[k];
    const c = coordDoDia(k);
    const i = infoDia(k);
    const partes = [semana(k), MESES[+k.slice(5, 7) - 1], rotulo(e.cls), e.letivo ? 'letivo' : 'nao letivo']
      .concat(e.eventos.map((x) => `${x.nome} ${x.desc}`));
    if (e.cls === 'copa') partes.push('copa jogo');
    if (c && c.elegivel) partes.push(c.nome, 'coordenacao');
    if (i.aniv) partes.push('aniversario');
    if (i.abonoTransf || (i.aniv && i.abono)) partes.push('abono');
    return norm(partes.join(' '));
  }
  function buscar(q) {
    const t = norm(q.trim());
    if (!t) return null;
    // Data: 15/02, 15/2, 15/02/2027, 2027-02-15
    let m = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/.exec(t) || null;
    if (m) { const k = `${ANO}-${pad(+m[2])}-${pad(+m[1])}`; return DIAS[k] ? [k] : []; }
    m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
    if (m) return DIAS[t] ? [t] : [];
    // Bimestre
    m = /(?:^|\s)([1-4])\s*(?:o|º|°)?\s*bimestre|bimestre\s*([1-4])/.exec(t.replace(/º|°/g, 'o'));
    let resto = t;
    let bim = null;
    if (m) { bim = +(m[1] || m[2]); resto = t.replace(m[0], ' '); }
    // Mês sozinho
    const mesIdx = MESES.findIndex((x) => norm(x) === resto.trim());
    if (mesIdx >= 0 && !bim) return CHAVES.filter((k) => +k.slice(5, 7) === mesIdx + 1);
    const tokens = resto.split(/\s+/).filter((x) => x && !['de', 'do', 'da', 'dos', 'das', 'e'].includes(x));
    return CHAVES.filter((k) => {
      if (bim && DIAS[k].bim !== bim) return false;
      if (!tokens.length) return true;
      const tx = textoBusca(k);
      // Plural simples ("feriados" → "feriado") só como palavra inteira, para "ferias" não casar com "feriado".
      return tokens.every((tk) => tx.includes(tk) || (/s$/.test(tk) && new RegExp(`\\b${tk.slice(0, -1).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(tx)));
    });
  }
  function filtroPassa(k) {
    if (ativos.size && !FILTROS.some((f) => ativos.has(f.id) && f.fn(k))) return false;
    const bim = $('#filtro-bim').value;
    if (bim && DIAS[k].bim !== +bim) return false;
    if (resultadoBusca && !resultadoBusca.has(k)) return false;
    return true;
  }
  function aplicarFiltros() {
    const algum = ativos.size || $('#filtro-bim').value || resultadoBusca;
    for (const b of $$('#meses .dia')) b.classList.toggle('dim', !!algum && !filtroPassa(b.dataset.k));
    $('#filtros-limpar').hidden = !(ativos.size || $('#filtro-bim').value);
  }
  function renderChips() {
    $('#chips').innerHTML = FILTROS.map((f) => {
      const d = f.ring ? `<span class="dot ${f.ring}"></span>` : f.bday ? '<span class="dot" style="background:var(--bday)"></span>' : f.dot ? dotHtml(f.dot) : '<span class="dot" style="background:var(--c-tri)"></span>';
      return `<button type="button" class="chip" data-f="${f.id}" aria-pressed="${ativos.has(f.id)}">${d}${f.rot}</button>`;
    }).join('');
  }
  function renderResultados(lista, q) {
    const box = $('#resultados');
    if (!lista) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    if (!lista.length) { box.innerHTML = `<div class="res-cab">Nenhuma data encontrada para “${esc(q)}”.</div>`; return; }
    const MAX = 80;
    const itens = lista.slice(0, MAX).map((k) => {
      const e = DIAS[k];
      const i = infoDia(k);
      const nomes = e.eventos.map((x) => x.nome).filter((n) => n !== 'Dia letivo' && n !== 'Fim de semana');
      const extra = [];
      if (i.c && i.c.elegivel) extra.push(i.c.nome);
      if (i.aniv) extra.push('Aniversário');
      if (i.abonoTransf) extra.push('Previsão do abono');
      const txt = [rotulo(e.cls)].concat(nomes.filter((n) => n !== rotulo(e.cls))).concat(extra).join(' · ');
      return `<li><button type="button" data-ir="${k}">${dotHtml(e.cls)}<span><span class="res-data">${ddmm(k)} ${SEMANA[deChave(k).getDay()].slice(0, 3)}</span> <span class="res-txt">${esc(txt)}</span></span></button></li>`;
    });
    box.innerHTML = `<div class="res-cab">${lista.length} data(s) encontrada(s)${lista.length > MAX ? ` — mostrando as ${MAX} primeiras` : ''}. As demais datas ficam esmaecidas no calendário.</div><ul class="res-lista">${itens.join('')}</ul>`;
  }
  let buscaTimer = null;
  function executarBusca() {
    const q = $('#busca').value;
    const lista = buscar(q);
    resultadoBusca = lista ? new Set(lista) : null;
    $('#busca-limpar').hidden = !q;
    renderResultados(lista, q);
    aplicarFiltros();
  }

  /* ---------- Legenda ---------- */
  function renderLegenda() {
    const cel = (cls, extra = '', txt = '', style = '') => `<span class="dia c-${cls} ${extra}" style="${style}" aria-hidden="true"><span class="n">${txt}</span></span>`;
    const ofic = [
      [cel('letivo', '', '8'), 'Dia letivo'],
      [cel('nao_letivo', '', '9'), 'Não letivo (fim de semana / sem marcação)'],
      [cel('recesso'), 'Recesso'],
      [cel('feriado'), 'Feriado'],
      [cel('ferias'), 'Férias'],
      [cel('ponto_facultativo'), 'Ponto facultativo'],
      [cel('encontro_pedagogico'), 'Encontro pedagógico'],
      [cel('letivo', 'm-inicio', '', '--bc:var(--b-inicio)'), 'Início do ano letivo / 2º semestre'],
      [cel('copa'), 'Jogos da Copa em Brasília — dias não letivos'],
      [cel('reposicao'), 'Reposição de jogo da Copa (letivo)'],
      [cel('dlm'), 'Dia Letivo Móvel (DLM)'],
      [cel('letivo', 'm-termino_sem', '', '--bc:var(--b-termino)'), 'Término do 1º e do 2º semestre'],
      [cel('avaliacao_final'), 'Avaliação final'],
      [cel('letivo', 'm-professor', '', '--bc:var(--b-prof)'), 'Dia do Professor'],
      [cel('letivo', 'm-termino_bim'), 'Término do 1º e do 3º bimestre'],
      [cel('letivo', 'm-inicio_bim'), 'Início do 2º e do 4º bimestre'],
    ];
    $('#leg-oficial').innerHTML = ofic.map(([s, t]) => `<li>${s}<span>${t}</span></li>`).join('');
    const pess = [
      [cel('letivo', 'co-ind', '6'), 'Coordenação Individual (pontilhado)'],
      [cel('letivo', 'co-col', '6'), 'Coordenação Coletiva (tracejado)'],
      [cel('dlm', 'co-ind', '6'), 'Exemplo: DLM + coordenação (cor preservada)'],
      [`<span class="dia c-letivo" aria-hidden="true" style="position:relative"><span class="n">6</span><span class="bd">★</span></span>`, 'Aniversário'],
      [`<span class="dia c-letivo" aria-hidden="true" style="position:relative"><span class="n">6</span><span class="ab">A</span></span>`, 'Previsão do abono (se transferido)'],
    ];
    $('#leg-pessoal').innerHTML = pess.map(([s, t]) => `<li>${s}<span>${t}</span></li>`).join('');
    $('#leg-bim').innerHTML = DATA.meta.bimestres.map((b) => {
      const n = CHAVES.filter((k) => DIAS[k].letivo && DIAS[k].bim === b.n).length;
      return `<li><strong>${b.n}º bimestre</strong>&nbsp;${ddmm(b.inicio)} a ${ddmm(b.fim)} · ${n} dias letivos</li>`;
    }).join('');
  }

  function renderSobre() {
    const pend = [];
    for (const k of CHAVES) for (const p of DIAS[k].pendencias) pend.push([k, p]);
    // Agrupa pendências iguais
    const grupos = new Map();
    for (const [k, p] of pend) { if (!grupos.has(p)) grupos.set(p, []); grupos.get(p).push(k); }
    const m = DATA.meta;
    let h = `<h4>Fonte</h4><ul><li>${esc(m.titulo)}</li><li>${esc(m.ato)}</li><li>Total de dias letivos: ${m.totalLetivos} (conferido: ${totalLetivos}). ${esc(m.letivosPorMesObs)}</li></ul>`;
    h += `<h4>Notas do calendário oficial</h4><ul>${m.notas.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>`;
    h += '<h4>Pendentes de confirmação</h4><ul>';
    for (const [p, ks] of grupos) {
      const datas = ks.length > 6 ? `${ks.length} datas (${ddmm(ks[0])} … ${ddmm(ks[ks.length - 1])})` : ks.map(ddmm).join(', ');
      h += `<li><strong>${datas}:</strong> ${esc(p)}</li>`;
    }
    h += `<li><strong>Nomes dos feriados e pontos facultativos:</strong> o PDF identifica essas datas apenas pela cor. Os nomes exibidos vêm do calendário civil.</li>`;
    h += `<li><strong>Abono de aniversário:</strong> ${esc(ABONO_NOTA)}</li>`;
    h += '</ul><h4>Regras do ProfessorDF</h4><ul><li>A classificação de cada data vem do calendário oficial, e não do dia da semana.</li><li>As coordenações aparecem só em dias letivos. O DLM mantém sua cor e também recebe a borda da coordenação.</li><li>Dias letivos, conforme as contagens mensais do PDF: fevereiro 10, março 23, abril 22, maio 19, junho 22, julho 4 + 4, agosto 22, setembro 22, outubro 18, novembro 19 e dezembro 15.</li></ul>';
    $('#sobre-corpo').innerHTML = h;
  }

  /* ---------- Modal de configuração ---------- */
  const modal = $('#modal');
  let modoModal = 'inicial';
  let focoAnterior = null;
  function montarSeg(id, nome) {
    $(id).innerHTML = [1, 2, 3, 4, 5].map((d) => `<label><input type="radio" name="${nome}" value="${d}"><span title="${cap(SEMANA[d])}">${SEMANA_CURTA[d - 1]}</span></label>`).join('');
  }
  function lerForm() {
    const ind = $('input[name="ind"]:checked');
    const col = $('input[name="col"]:checked');
    return { aniversario: $('#f-aniv').value, coordIndividual: ind ? +ind.value : null, coordColetiva: col ? +col.value : null };
  }
  function preencherForm(c) {
    $('#f-aniv').value = c ? c.aniversario : '';
    $$('input[name="ind"]').forEach((r) => { r.checked = !!c && +r.value === c.coordIndividual; });
    $$('input[name="col"]').forEach((r) => { r.checked = !!c && +r.value === c.coordColetiva; });
    $('#f-ref').value = refSimulada() ? refChave() : '';
    validarAoVivo(false);
  }
  function validarAoVivo(mostrarAniv) {
    const f = lerForm();
    const v = validarConfig(f);
    const conflito = f.coordIndividual && f.coordIndividual === f.coordColetiva;
    $('#e-coord').textContent = conflito ? v.erros.coord : '';
    $('#f-ind').classList.toggle('conflito', !!conflito);
    $('#f-col').classList.toggle('conflito', !!conflito);
    if (mostrarAniv) {
      const a = parseAniversario(f.aniversario);
      $('#e-aniv').textContent = f.aniversario && a.erro ? a.erro : '';
      $('#f-aniv').setAttribute('aria-invalid', f.aniversario && a.erro ? 'true' : 'false');
    } else { $('#e-aniv').textContent = ''; $('#f-aniv').setAttribute('aria-invalid', 'false'); }
    return v;
  }
  function abrirModal(modo) {
    modoModal = modo;
    focoAnterior = document.activeElement;
    modal.classList.toggle('inicial', modo === 'inicial');
    $('#modal-titulo').textContent = modo === 'inicial' ? 'Bem-vindo(a) ao ProfessorDF 2027' : 'Minhas configurações';
    $('#modal-intro').textContent = modo === 'inicial'
      ? 'Responda às três perguntas para personalizar seu calendário. Você pode alterar as respostas depois.'
      : 'Altere suas respostas. Elas são salvas automaticamente neste navegador.';
    $('#btn-salvar').textContent = modo === 'inicial' ? 'Salvar e ver meu calendário' : 'Salvar alterações';
    $('#msg-io').textContent = ''; $('#msg-io').className = 'msg';
    $('#f-json').value = cfg ? exportarTexto() : '';
    preencherForm(cfg);
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    setTimeout(() => $('#f-aniv').focus(), 30);
  }
  function fecharModal() {
    if (modoModal === 'inicial' && !cfg) return;
    modal.hidden = true;
    document.body.style.overflow = '';
    if (focoAnterior && focoAnterior.focus) focoAnterior.focus();
  }
  function aposMudarConfig() {
    aplicarCamadaPessoal();
    renderPainel();
    aplicarFiltros();
    if ($('#busca').value) executarBusca();
    if (selecionado) $('#detalhe-corpo').innerHTML = detalheHtml(selecionado);
    $('#aviso-storage').hidden = armazenamento.ok;
  }

  /* Exportar / importar */
  function exportarObjeto() {
    return {
      aplicativo: 'ProfessorDF 2027',
      versao: 1,
      exportadoEm: new Date().toISOString(),
      configuracoes: {
        aniversario: cfg.aniversario,
        coordenacaoIndividual: SEMANA[cfg.coordIndividual],
        coordenacaoColetiva: SEMANA[cfg.coordColetiva],
      },
    };
  }
  function exportarTexto() { return JSON.stringify(exportarObjeto(), null, 2); }
  function importarTexto(txt) {
    let o;
    try { o = JSON.parse(txt); } catch (e) { return { ok: false, msg: 'O conteúdo não é um JSON válido.' }; }
    const c = (o && o.configuracoes) || o || {};
    const v = validarConfig({
      aniversario: c.aniversario,
      coordIndividual: c.coordenacaoIndividual ?? c.coordIndividual,
      coordColetiva: c.coordenacaoColetiva ?? c.coordColetiva,
    });
    if (!v.ok) return { ok: false, msg: 'Arquivo inválido: ' + Object.values(v.erros).join(' ') };
    salvarConfig(v.valor);
    preencherForm(cfg);
    aposMudarConfig();
    return { ok: true, msg: 'Configurações importadas e salvas.' };
  }
  function msgIO(r) { const el = $('#msg-io'); el.textContent = r.msg; el.className = 'msg ' + (r.ok ? 'ok' : 'falha'); }

  /* ---------- Eventos ---------- */
  function ligarEventos() {
    const meses = $('#meses');
    meses.addEventListener('click', (ev) => {
      const b = ev.target.closest('.dia');
      if (!b) return;
      esconderTooltip();
      selecionar(b.dataset.k);
    });
    meses.addEventListener('mouseover', (ev) => {
      if (!temHover.matches) return;
      const b = ev.target.closest('.dia');
      if (b) mostrarTooltip(b);
    });
    meses.addEventListener('mouseout', (ev) => {
      const b = ev.target.closest('.dia');
      if (b && !b.contains(ev.relatedTarget)) esconderTooltip();
    });
    meses.addEventListener('focusin', (ev) => { const b = ev.target.closest('.dia'); if (b && temHover.matches) mostrarTooltip(b); });
    meses.addEventListener('focusout', esconderTooltip);
    meses.addEventListener('keydown', (ev) => {
      const b = ev.target.closest('.dia');
      if (!b) return;
      const passo = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[ev.key];
      if (!passo) return;
      ev.preventDefault();
      const d = deChave(b.dataset.k); d.setDate(d.getDate() + passo);
      const alvo = $(`#meses .dia[data-k="${chave(d)}"]`);
      if (alvo) alvo.focus();
    });
    window.addEventListener('scroll', esconderTooltip, { passive: true });

    document.addEventListener('click', (ev) => {
      const ir = ev.target.closest('[data-ir]');
      if (ir) selecionar(ir.dataset.ir, { rolar: true });
      if (ev.target.closest('#aviso-ref-limpar')) { armazenamento.apagar(LS_REF); aposMudarConfig(); }
    });
    $('#detalhe-fechar').addEventListener('click', fecharDetalhe);
    $('#veu').addEventListener('click', fecharDetalhe);
    estreito.addEventListener && estreito.addEventListener('change', () => { if (!estreito.matches) fecharDetalhe(); });

    $('#btn-hoje').addEventListener('click', () => {
      const r = refChave();
      selecionar(DIAS[r] ? r : CHAVES.find((k) => DIAS[k].letivo), { rolar: true });
    });
    $('#btn-config').addEventListener('click', () => abrirModal('editar'));

    // Pesquisa
    $('#busca').addEventListener('input', () => { clearTimeout(buscaTimer); buscaTimer = setTimeout(executarBusca, 120); });
    $('#busca').addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') { ev.preventDefault(); executarBusca(); const first = $('#resultados [data-ir]'); if (first) selecionar(first.dataset.ir, { rolar: true }); }
      if (ev.key === 'Escape') { $('#busca').value = ''; executarBusca(); }
    });
    $('#busca-limpar').addEventListener('click', () => { $('#busca').value = ''; executarBusca(); $('#busca').focus(); });
    $('#chips').addEventListener('click', (ev) => {
      const c = ev.target.closest('.chip');
      if (!c) return;
      const id = c.dataset.f;
      if (ativos.has(id)) ativos.delete(id); else ativos.add(id);
      c.setAttribute('aria-pressed', ativos.has(id));
      aplicarFiltros();
    });
    $('#filtro-bim').addEventListener('change', aplicarFiltros);
    $('#filtros-limpar').addEventListener('click', () => { ativos.clear(); $('#filtro-bim').value = ''; renderChips(); aplicarFiltros(); });

    // Modal
    $('#f-aniv').addEventListener('input', (ev) => {
      let v = ev.target.value.replace(/[^\d]/g, '').slice(0, 4);
      if (v.length > 2) v = v.slice(0, 2) + '/' + v.slice(2);
      ev.target.value = v;
      validarAoVivo(v.length === 5);
    });
    $('#f-aniv').addEventListener('blur', () => validarAoVivo(true));
    $('#form-config').addEventListener('change', (ev) => { if (ev.target.name === 'ind' || ev.target.name === 'col') validarAoVivo(!!$('#f-aniv').value); });
    $('#form-config').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const f = lerForm();
      const v = validarConfig(f);
      if (!v.ok) {
        $('#e-aniv').textContent = v.erros.aniversario || '';
        $('#f-aniv').setAttribute('aria-invalid', v.erros.aniversario ? 'true' : 'false');
        $('#e-coord').textContent = v.erros.coord || '';
        if (v.erros.aniversario) $('#f-aniv').focus();
        return;
      }
      salvarConfig(v.valor);
      aposMudarConfig();
      modal.hidden = true;
      document.body.style.overflow = '';
    });
    $('#modal-fechar').addEventListener('click', fecharModal);
    modal.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') fecharModal();
      if (ev.key === 'Tab') {
        const foc = $$('button, input, select, textarea, summary, label.btn', modal).filter((x) => x.offsetParent !== null && !x.disabled);
        if (!foc.length) return;
        const i = foc.indexOf(document.activeElement);
        if (ev.shiftKey && i <= 0) { ev.preventDefault(); foc[foc.length - 1].focus(); }
        else if (!ev.shiftKey && i === foc.length - 1) { ev.preventDefault(); foc[0].focus(); }
      }
    });

    $('#btn-exportar').addEventListener('click', () => {
      if (!cfg) { msgIO({ ok: false, msg: 'Salve suas configurações antes de exportar.' }); return; }
      const blob = new Blob([exportarTexto()], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'ProfessorDF_2027_configuracoes.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      msgIO({ ok: true, msg: 'Arquivo gerado. Se o download não começar, use “Copiar texto”.' });
    });
    $('#btn-copiar').addEventListener('click', async () => {
      if (!cfg) { msgIO({ ok: false, msg: 'Salve suas configurações antes de exportar.' }); return; }
      const t = exportarTexto();
      $('#f-json').value = t;
      try { await navigator.clipboard.writeText(t); msgIO({ ok: true, msg: 'Texto copiado.' }); }
      catch (e) { $('#f-json').select(); msgIO({ ok: true, msg: 'Texto selecionado abaixo. Copie manualmente (Ctrl+C).' }); }
    });
    $('#f-arquivo').addEventListener('change', (ev) => {
      const f = ev.target.files && ev.target.files[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = () => { msgIO(importarTexto(String(rd.result))); ev.target.value = ''; };
      rd.onerror = () => msgIO({ ok: false, msg: 'Não foi possível ler o arquivo.' });
      rd.readAsText(f);
    });
    $('#btn-importar-texto').addEventListener('click', () => msgIO(importarTexto($('#f-json').value)));
    $('#f-ref').addEventListener('change', (ev) => {
      const v = ev.target.value;
      if (v && DIAS[v]) armazenamento.gravar(LS_REF, v); else armazenamento.apagar(LS_REF);
      aposMudarConfig();
    });
    $('#btn-ref-limpar').addEventListener('click', () => { armazenamento.apagar(LS_REF); $('#f-ref').value = ''; aposMudarConfig(); });
    $('#btn-apagar').addEventListener('click', () => {
      if (!window.confirm('Apagar suas configurações deste navegador? O calendário oficial continua disponível.')) return;
      armazenamento.apagar(LS_CFG); armazenamento.apagar(LS_REF);
      cfg = null;
      aposMudarConfig();
      abrirModal('inicial');
    });
  }

  /* ---------- Início ---------- */
  montarSeg('#f-ind', 'ind');
  montarSeg('#f-col', 'col');
  renderCalendario();
  renderChips();
  renderLegenda();
  renderSobre();
  ligarEventos();
  aposMudarConfig();
  if (!cfg) abrirModal('inicial');

  // Ganchos para testes automatizados (somente leitura).
  window.ProfessorDF = Object.freeze({ dados: DATA, validarConfig, buscar, previsaoAbono: () => previsaoAbono(), coordDoDia, totalLetivos });
})();
