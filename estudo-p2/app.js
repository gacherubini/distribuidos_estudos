/* Estudo P2 SD — interações (sem dependências) */
(function () {
  'use strict';

  // ---------- storage seguro ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem('p2sd.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('p2sd.' + k, JSON.stringify(v)); } catch (e) { /* sem storage */ } }
  };
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const h = (tag, attrs, html) => { const e = document.createElement(tag); if (attrs) for (const k in attrs) { if (k === 'class') e.className = attrs[k]; else if (k.startsWith('on')) e.addEventListener(k.slice(2), attrs[k]); else e.setAttribute(k, attrs[k]); } if (html != null) e.innerHTML = html; return e; };
  const SVGNS = 'http://www.w3.org/2000/svg';
  const s = (tag, attrs, text) => { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; };

  // ---------- tema ----------
  const savedTheme = store.get('theme', null);
  if (savedTheme) document.documentElement.setAttribute('data-theme', savedTheme);
  $('#themeBtn').addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-theme');
    const isDark = cur ? cur === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    const next = isDark ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    store.set('theme', next);
  });
  $('#menuBtn').addEventListener('click', () => $('#side').classList.toggle('open'));

  // ---------- navegação e progresso ----------
  const sections = $$('section.unit');
  const done = store.get('done', {});
  const nav = $('#nav');
  sections.forEach((sec, i) => {
    const a = h('a', { href: '#' + sec.id }, `<span class="n">${done[sec.id] ? '✓' : i}</span><span>${sec.dataset.title}</span>`);
    a.addEventListener('click', () => $('#side').classList.remove('open'));
    nav.appendChild(a);
    const lab = h('label', { class: 'check' }, `<input type="checkbox"> Entendi esta etapa`);
    const cb = lab.querySelector('input');
    cb.checked = !!done[sec.id];
    cb.addEventListener('change', () => { done[sec.id] = cb.checked; store.set('done', done); refreshProgress(); });
    sec.appendChild(lab);
  });
  function refreshProgress() {
    const n = sections.filter(x => done[x.id]).length;
    $$('.pfill').forEach(p => p.style.transform = `scaleX(${n / sections.length})`);
    $('#plabel').textContent = `${n} de ${sections.length} etapas marcadas`;
    $$('#nav a').forEach((a, i) => { const ok = !!done[sections[i].id]; a.classList.toggle('done', ok); a.querySelector('.n').textContent = ok ? '✓' : i; });
  }
  refreshProgress();
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { const idx = sections.indexOf(e.target); $$('#nav a').forEach((a, i) => a.classList.toggle('active', i === idx)); }
    }), { rootMargin: '-35% 0px -60% 0px' });
    sections.forEach(x => io.observe(x));
  }

  // ---------- escada de consistência ----------
  const models = [
    ['Strict', 'tempo real global, instantâneo', '<p><b>Definição:</b> toda leitura retorna a escrita mais recente em tempo real, em qualquer ponto do sistema. Pressupõe relógio global e escrita visível instantaneamente.</p><p><b>Status:</b> inalcançável em sistema distribuído, porque mensagens levam tempo e relógios derivam. Serve de referência ideal.</p><p><b>Vida real:</b> um quadro-negro que o mundo inteiro vê no mesmo instante. Não existe.</p>'],
    ['Linearizável', 'ordem única + respeita tempo real', '<p><b>Definição:</b> existe uma ordem total das operações, a mesma para todos, e ela respeita o tempo real: se A termina antes de B começar, A vem antes de B. Cada operação parece acontecer num ponto entre a chamada e o retorno.</p><p><b>Como se obtém:</b> consenso (Raft no etcd, Paxos no Spanner e no DynamoDB com leitura forte).</p><p><b>Vida real:</b> saldo bancário. Depois que o app disse "depósito confirmado", qualquer consulta, de qualquer lugar, já mostra o saldo novo.</p>'],
    ['Sequencial', 'ordem única + ordem de cada processo', '<p><b>Definição:</b> existe um entrelaçamento das operações de todos os processos que é coerente com os dados (cada leitura vê a última escrita anterior no entrelaçamento) e respeita a <b>ordem do programa de cada processo</b>. Não precisa respeitar o tempo real entre processos diferentes.</p><p><b>Vida real:</b> todos veem os mesmos posts na mesma ordem, mas um amigo pode ver o seu post alguns segundos depois de outro amigo.</p>'],
    ['Causal', 'causa antes de efeito', '<p><b>Definição:</b> escritas relacionadas causalmente (happened-before) são vistas na mesma ordem por todos. Escritas concorrentes podem aparecer em ordens diferentes para processos diferentes.</p><p><b>Vida real:</b> num grupo de WhatsApp, a resposta "kkk" nunca aparece antes da piada que ela responde. Duas mensagens independentes podem aparecer em ordens diferentes em celulares diferentes.</p>'],
    ['FIFO', 'ordem de cada remetente', '<p><b>Definição:</b> as escritas de <b>um</b> processo são vistas na ordem em que ele fez. Escritas de processos diferentes podem ser vistas em qualquer ordem.</p><p><b>Vida real:</b> as mensagens de cada pessoa chegam em ordem, mas a conversa intercalada entre duas pessoas pode aparecer embaralhada.</p>'],
    ['Fraca', 'consistente só nos pontos de sincronização', '<p><b>Definição:</b> limita <i>quando</i> se chega à consistência, não a forma. Usa uma variável de sincronização: uma operação nela força que todas as escritas pendentes sejam aplicadas antes. Vale para grupos de operações, não para operações individuais.</p><p><b>Vida real:</b> um documento que só é sincronizado quando você aperta "salvar".</p>'],
    ['Eventual', 'se pararem as escritas, converge', '<p><b>Definição:</b> se nenhuma nova atualização for feita, eventualmente todas as réplicas convergem para o mesmo valor. Não diz quando, não garante ordem, não garante ler a escrita mais recente nem a sua própria escrita.</p><p><b>Vida real:</b> DNS (muda o registro e em algumas horas todo mundo vê), contador de curtidas, Cassandra com CL=ONE, Redis lendo da réplica assíncrona.</p>']
  ];
  const ladder = $('#ladder');
  models.forEach((m, i) => {
    const b = h('button', null, `<b>${m[0]}</b><span>${m[1]}</span>`);
    b.addEventListener('click', () => { $$('#ladder button').forEach(x => x.classList.remove('on')); b.classList.add('on'); $('#ladderDetail').innerHTML = `<h4 style="margin-top:0">${m[0]}</h4>` + m[2]; });
    ladder.appendChild(b);
    if (i === 1) setTimeout(() => b.click(), 0);
  });

  // ---------- demo forte x eventual ----------
  (function replDemo() {
    const root = $('#replDemo');
    root.innerHTML = `
      <p class="demo-title">Saldo replicado em 3 nós</p>
      <div class="row">
        <button data-mode="eventual" class="on">Eventual (réplica assíncrona)</button>
        <button data-mode="forte">Forte (quórum, estilo Raft)</button>
        <label id="serialWrap" style="display:none;font-size:.85rem"><input type="checkbox" id="serialChk"> leitura local no N3 (serializable)</label>
      </div>
      <div class="repl">
        <div class="rnode lead"><b>N1 (líder/primário)</b><div class="val" id="rv0">R$ 0</div><div class="inflight" id="rf0"></div></div>
        <div class="rnode"><b>N2</b><div class="val" id="rv1">R$ 0</div><div class="inflight" id="rf1"></div></div>
        <div class="rnode"><b>N3 (lento)</b><div class="val" id="rv2">R$ 0</div><div class="inflight" id="rf2"></div></div>
      </div>
      <div class="row">
        <button class="primary" id="putBtn">Depositar R$ 100 (PUT em N1)</button>
        <button id="getBtn">Ler saldo em N3 (GET)</button>
        <span class="stat"><b id="lastOk">R$ 0</b><span>último confirmado</span></span>
        <span class="stat"><b id="staleCnt">0 / 0</b><span>stale reads / leituras</span></span>
      </div>
      <div class="log" id="replLog"></div>`;
    let mode = 'eventual', vals = [0, 0, 0], confirmed = 0, pending = 0, reads = 0, stale = 0, t0 = performance.now();
    const log = (m) => { const d = h('div', null, `[${((performance.now() - t0) / 1000).toFixed(1)}s] ${m}`); $('#replLog').prepend(d); };
    const paint = () => {
      vals.forEach((v, i) => $('#rv' + i).textContent = 'R$ ' + v);
      $('#lastOk').textContent = 'R$ ' + confirmed;
      $('#staleCnt').textContent = stale + ' / ' + reads;
    };
    const fly = (i, txt, ms) => { const el = $('#rf' + i); el.textContent = txt; setTimeout(() => { if (el.textContent === txt) el.textContent = ''; }, ms); };
    $$('#replDemo [data-mode]').forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.mode; $$('#replDemo [data-mode]').forEach(x => x.classList.toggle('on', x === b));
      $('#serialWrap').style.display = mode === 'forte' ? '' : 'none';
      log(mode === 'forte' ? 'Modo FORTE: N1 só confirma depois que a maioria (2 de 3) gravou.' : 'Modo EVENTUAL: N1 confirma na hora e replica em segundo plano.');
    }));
    $('#putBtn').addEventListener('click', () => {
      const v = Math.max(vals[0], confirmed) + 100; const start = performance.now();
      pending++;
      if (mode === 'eventual') {
        vals[0] = v; paint();
        setTimeout(() => { confirmed = Math.max(confirmed, v); pending--; paint(); log(`PUT saldo=${v} confirmado em ~${Math.round(performance.now() - start)} ms (só N1 tem o valor!)`); }, 120);
        fly(1, 'replicando…', 1800); fly(2, 'replicando…', 3800);
        setTimeout(() => { vals[1] = Math.max(vals[1], v); paint(); }, 1800);
        setTimeout(() => { vals[2] = Math.max(vals[2], v); paint(); }, 3800);
      } else {
        vals[0] = v; paint(); log(`N1 anexou saldo=${v} no log e mandou AppendEntries para N2 e N3`);
        fly(1, 'AppendEntries…', 900); fly(2, 'AppendEntries…', 3800);
        setTimeout(() => { vals[1] = Math.max(vals[1], v); paint(); log('N2 gravou e respondeu ACK → maioria (N1+N2) → commit'); }, 900);
        setTimeout(() => { confirmed = Math.max(confirmed, v); pending--; paint(); log(`PUT saldo=${v} confirmado em ~${Math.round(performance.now() - start)} ms (esperou a maioria)`); }, 1150);
        setTimeout(() => { vals[2] = Math.max(vals[2], v); paint(); }, 3800);
      }
    });
    $('#getBtn').addEventListener('click', () => {
      const lastAtStart = confirmed;
      const finish = (val, how) => {
        reads++; const isStale = val < lastAtStart; if (isStale) stale++;
        log(`GET em N3 ${how} → R$ ${val} ${isStale ? '<span class="flag bad">STALE READ</span> (último confirmado era R$ ' + lastAtStart + ')' : '<span class="flag ok">ok</span>'}`);
        paint();
      };
      if (mode === 'forte' && !$('#serialChk').checked) {
        fly(2, 'ReadIndex no líder…', 600);
        setTimeout(() => finish(confirmed, 'via líder (leitura linearizável)'), 600);
      } else {
        setTimeout(() => finish(vals[2], 'lendo cópia local'), 60);
      }
    });
    log('Dica: deposite e, logo em seguida, leia em N3. Depois troque o modo e repita.');
    paint();
  })();

  // ---------- linhas do tempo (linearizabilidade) ----------
  (function linDemo() {
    const scen = [
      { ops: [[0, 0, 3, 'write(x=1)'], [1, 4, 7, 'read(x) → 1']], q: 'Linearizável?', a: true,
        why: 'A escrita terminou (t=3) antes de a leitura começar (t=4), e a leitura viu o 1. Ordem: write, read.' },
      { ops: [[0, 0, 3, 'write(x=1)'], [1, 4, 7, 'read(x) → 0']], q: 'Linearizável?', a: false,
        why: 'A escrita já tinha terminado quando a leitura começou, então a leitura tinha que ver 1. É exatamente o <b>stale read</b> do E3 do T2. Observe que é <b>sequencial</b>: a ordem read(0) → write(1) respeita a ordem de cada processo.' },
      { ops: [[0, 0, 8, 'write(x=1)'], [1, 1, 3, 'read(x) → 0'], [1, 5, 7, 'read(x) → 1']], q: 'Linearizável?', a: true,
        why: 'A escrita é longa (0 a 8) e se sobrepõe às duas leituras. Ponto de linearização da escrita em t≈4: a primeira leitura (antes) vê 0, a segunda (depois) vê 1.' },
      { ops: [[0, 0, 9, 'write(x=1)'], [1, 1, 3, 'read(x) → 1'], [2, 4, 6, 'read(x) → 0']], q: 'Linearizável?', a: false,
        why: 'P2 já leu 1 e terminou em t=3. P3 começou depois (t=4), então a escrita já "aconteceu" e P3 não pode ler 0. Mas é <b>sequencial</b>: read(0) de P3 → write → read(1) de P2 respeita a ordem de cada processo.' },
      { ops: [[0, 0, 2, 'q.enq(x)'], [1, 3, 5, 'q.enq(y)'], [0, 6, 8, 'q.deq() → y']], q: 'Linearizável?', a: false,
        why: 'Exemplo de Herlihy e Shavit nos slides: enq(x) terminou antes de enq(y) começar, então x entrou primeiro na fila. O primeiro deq tem que devolver x.' },
      { ops: [[0, 0, 4, 'q.enq(x)'], [1, 1, 5, 'q.enq(y)'], [0, 6, 8, 'q.deq() → y'], [1, 6.5, 9, 'q.deq() → x']], q: 'Linearizável?', a: true,
        why: 'enq(x) e enq(y) se sobrepõem, então podem ser ordenados enq(y), enq(x). Daí deq → y e depois deq → x. Correto.' },
      { ops: [[0, 0, 2, 'write(0)'], [0, 3, 5, 'read → 1'], [0, 6, 8, 'write(2)'], [1, 1, 4, 'write(1)'], [1, 5.5, 7.5, 'read → 1']], q: 'Linearizável?', a: true,
        why: 'Registrador dos slides: write(1) (1 a 4) pode ser linearizado depois de write(0) e antes do read → 1 de P1. O read de P2 (5,5 a 7,5) se sobrepõe a write(2), então pode vir antes dele e ainda ler 1.' }
    ];
    const root = $('#linDemo');
    let i = 0, score = 0, answered = {};
    root.innerHTML = `<p class="demo-title">Histórias</p><div id="linSvg"></div>
      <div class="tl-q"><b id="linQ"></b><button id="linYes">Sim</button><button id="linNo">Não</button>
      <span style="flex:1"></span><button id="linPrev">◀</button><span id="linN" class="pill"></span><button id="linNext">▶</button></div>
      <div class="caption" id="linWhy">Responda para ver a explicação.</div>`;
    function draw() {
      const sc = scen[i]; const lanes = Math.max(...sc.ops.map(o => o[0])) + 1;
      const W = 640, left = 50, right = 20, top = 16, rowH = 50, H = top + lanes * rowH + 26;
      const X = t => left + (W - left - right) * t / 10;
      const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'linha do tempo de operações' });
      for (let p = 0; p < lanes; p++) {
        const y = top + p * rowH + rowH / 2;
        svg.appendChild(s('line', { x1: left, x2: W - right, y1: y, y2: y, class: 'lane-line' }));
        svg.appendChild(s('text', { x: 8, y: y + 4, class: 'lane-label' }, 'P' + (p + 1)));
      }
      sc.ops.forEach(o => {
        const y = top + o[0] * rowH + rowH / 2;
        const g = s('g', {});
        g.appendChild(s('rect', { x: X(o[1]), y: y - 13, width: X(o[2]) - X(o[1]), height: 26, rx: 6, fill: 'var(--accent-soft)', stroke: 'var(--accent)' }));
        g.appendChild(s('text', { x: (X(o[1]) + X(o[2])) / 2, y: y + 4, 'text-anchor': 'middle', class: 'msg-label' }, o[3]));
        svg.appendChild(g);
      });
      const yA = H - 12;
      svg.appendChild(s('line', { x1: left, x2: W - right, y1: yA - 8, y2: yA - 8, stroke: 'var(--muted)', 'stroke-width': 1 }));
      for (let t = 0; t <= 10; t += 2) svg.appendChild(s('text', { x: X(t), y: yA + 2, 'text-anchor': 'middle', fill: 'var(--muted)', 'font-size': 10 }, 't=' + t));
      const box = $('#linSvg'); box.innerHTML = ''; box.appendChild(svg);
      $('#linQ').textContent = `História ${i + 1}: ${sc.q}`;
      $('#linN').textContent = `${i + 1}/${scen.length} · acertos ${score}`;
      $('#linWhy').innerHTML = answered[i] ? answered[i] : 'Responda para ver a explicação.';
    }
    function answer(v) {
      if (answered[i]) return;
      const sc = scen[i]; const ok = v === sc.a; if (ok) score++;
      answered[i] = `<span class="flag ${ok ? 'ok' : 'bad'}">${ok ? 'Acertou' : 'Errou'}: ${sc.a ? 'é' : 'não é'} linearizável</span> ${sc.why}`;
      draw();
    }
    $('#linYes').onclick = () => answer(true); $('#linNo').onclick = () => answer(false);
    $('#linPrev').onclick = () => { i = (i - 1 + scen.length) % scen.length; draw(); };
    $('#linNext').onclick = () => { i = (i + 1) % scen.length; draw(); };
    draw();
  })();

  // ---------- playground de quórum ----------
  (function quorum() {
    const root = $('#quorumDemo');
    root.innerHTML = `<p class="demo-title">Clique nos nós</p>
      <div class="row"><button data-tab="fail" class="on">1. Falhas e tolerância</button><button data-tab="inter">2. Interseção (lock-in / fase 1)</button></div>
      <div id="qBody"></div>`;
    let tab = 'fail';
    $$('#quorumDemo [data-tab]').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab; $$('#quorumDemo [data-tab]').forEach(x => x.classList.toggle('on', x === b)); render(); }));
    let N = 5, kind = 'crash', dead = new Set();
    let NI = 5, qsize = 'maj', W = new Set([0, 1, 2]), R = new Set();
    function render() { tab === 'fail' ? renderFail() : renderInter(); }
    function renderFail() {
      const b = $('#qBody');
      const fmax = kind === 'crash' ? Math.floor((N - 1) / 2) : Math.floor((N - 1) / 3);
      const quorum = kind === 'crash' ? Math.floor(N / 2) + 1 : Math.ceil((N + fmax + 1) / 2);
      const bad = dead.size, alive = N - bad;
      let status;
      if (kind === 'crash') status = alive >= quorum ? `<span class="flag ok">Decide</span> ${alive} vivos ≥ maioria ${quorum}.` : `<span class="flag bad">Travado</span> só ${alive} vivos &lt; maioria ${quorum}. Safety continua garantida (nada errado é decidido), mas não há progresso.`;
      else status = bad <= fmax ? `<span class="flag ok">Seguro</span> ${bad} bizantino(s) ≤ f = ${fmax}. Quórum ${quorum}: dois quóruns se cruzam em ${2 * quorum - N}, com pelo menos ${2 * quorum - N - bad} honesto(s).` : `<span class="flag bad">Quebrou</span> ${bad} bizantinos &gt; f = ${fmax}. Dois quóruns podem se cruzar só em mentirosos, e decisões divergentes ficam possíveis.`;
      b.innerHTML = `<div class="row">
          <label>N = <b id="qN">${N}</b> <input type="range" min="3" max="10" value="${N}" id="qRange"></label>
          <select id="qKind"><option value="crash"${kind === 'crash' ? ' selected' : ''}>Falha por crash (Paxos, Raft)</option><option value="byz"${kind === 'byz' ? ' selected' : ''}>Falha bizantina (PBFT)</option></select>
        </div>
        <div class="row"><span class="stat"><b>${fmax}</b><span>f máximo</span></span><span class="stat"><b>${quorum}</b><span>tamanho do quórum</span></span><span class="stat"><b>${kind === 'crash' ? '2f+1' : '3f+1'}</b><span>N mínimo</span></span></div>
        <p style="font-size:.88rem;color:var(--muted)">Clique num nó para ${kind === 'crash' ? 'derrubá-lo (crash)' : 'torná-lo bizantino'}.</p>
        <div class="qnodes" id="qNodes"></div>
        <div class="caption">${status}${kind === 'crash' && N % 2 === 0 ? `<br><b>N par:</b> com N = ${N} você tolera o mesmo f que com N = ${N - 1}. Por isso clusters reais usam 3, 5 ou 7 nós.` : ''}</div>`;
      for (let k = 0; k < N; k++) {
        const d = h('div', { class: 'qnode' + (dead.has(k) ? ' dead' : '') }, (dead.has(k) && kind === 'byz') ? 'B' + (k + 1) : 'p' + (k + 1));
        d.addEventListener('click', () => { dead.has(k) ? dead.delete(k) : dead.add(k); renderFail(); });
        $('#qNodes').appendChild(d);
      }
      $('#qRange').addEventListener('input', e => { N = +e.target.value; dead = new Set([...dead].filter(x => x < N)); renderFail(); });
      $('#qKind').addEventListener('change', e => { kind = e.target.value; dead.clear(); renderFail(); });
    }
    function renderInter() {
      const b = $('#qBody');
      const maj = Math.floor(NI / 2) + 1, size = qsize === 'maj' ? maj : Math.floor(NI / 2);
      const inter = [...R].filter(x => W.has(x));
      let msg;
      if (R.size < size) msg = `Uma época (ou ballot) antiga gravou <b>(ts=1, X)</b> nos nós marcados em laranja e decidiu X. Agora você é o <b>novo líder</b>: escolha ${size} nós para o READ / fase 1 (faltam ${size - R.size}). Tente escapar da interseção.`;
      else if (inter.length) msg = `<span class="flag ok">Interseção: ${inter.map(x => 'p' + (x + 1)).join(', ')}</span> O READ devolveu (1, X). O líder adota o valor de <b>maior timestamp</b>, então é obrigado a propor X. É o lock-in (EP4), a fase 1 do Paxos (Q7) e o leader completeness do Raft. Clique em "Limpar" e tente de novo: com maioria, nunca dá para escapar.`;
      else msg = `<span class="flag bad">Sem interseção!</span> Com quórum de ${size} em ${NI}, você achou um grupo que nunca viu X. O novo líder propõe Y, e o mesmo slot fica com dois valores decididos. Por isso <b>f &lt; N/2</b> e quórum de maioria (Q13).`;
      b.innerHTML = `<div class="row">
          <label>N = <b>${NI}</b> <input type="range" min="3" max="9" value="${NI}" id="qiRange"></label>
          <select id="qiSize"><option value="maj"${qsize === 'maj' ? ' selected' : ''}>quórum = maioria (${maj})</option><option value="half"${qsize === 'half' ? ' selected' : ''}>quórum = metade (${Math.floor(NI / 2)}) — errado</option></select>
          <button id="qiClear">Limpar</button><button id="qiNew">Nova escrita antiga</button>
        </div>
        <div class="qnodes" id="qiNodes"></div><div class="caption">${msg}</div>`;
      for (let k = 0; k < NI; k++) {
        const cls = ['qnode']; if (W.has(k)) cls.push('w'); if (R.has(k)) cls.push(R.size >= size && W.has(k) ? 'x' : 'r');
        const d = h('div', { class: cls.join(' ') }, `p${k + 1}<small>${W.has(k) ? '(1, X)' : '—'}</small>`);
        d.addEventListener('click', () => { if (R.has(k)) R.delete(k); else if (R.size < size) R.add(k); renderInter(); });
        $('#qiNodes').appendChild(d);
      }
      $('#qiRange').addEventListener('input', e => { NI = +e.target.value; newWrite(); renderInter(); });
      $('#qiSize').addEventListener('change', e => { qsize = e.target.value; newWrite(); renderInter(); });
      $('#qiClear').addEventListener('click', () => { R.clear(); renderInter(); });
      $('#qiNew').addEventListener('click', () => { newWrite(); renderInter(); });
    }
    function newWrite() {
      const size = qsize === 'maj' ? Math.floor(NI / 2) + 1 : Math.floor(NI / 2);
      const idx = [...Array(NI).keys()].sort(() => Math.random() - .5).slice(0, size);
      W = new Set(idx); R = new Set();
    }
    render();
  })();

  // ---------- motor de diagrama de sequência ----------
  function seqDemo(root, cfg) {
    // cfg: {title, scenarios:[{name, lanes, intro, steps}] } ou {toggle:{label, build(on)}}
    let si = 0, cur = -1, timer = null, toggleOn = false;
    const scenarios = () => cfg.toggle ? [cfg.toggle.build(toggleOn)] : cfg.scenarios;
    root.innerHTML = `<p class="demo-title">${cfg.title}</p>
      <div class="row sc-row"></div>
      <div class="sq-svg"></div>
      <div class="row"><button class="b-prev">◀ Voltar</button><button class="primary b-next">Próximo ▶</button><button class="b-auto">Auto</button><button class="b-reset ghost">Reiniciar</button><span class="pill b-n"></span></div>
      <div class="caption"></div><div class="statebox"></div>`;
    const scRow = $('.sc-row', root);
    if (cfg.scenarios && cfg.scenarios.length > 1) cfg.scenarios.forEach((sc, k) => {
      const b = h('button', { class: k === 0 ? 'on' : '' }, sc.name);
      b.addEventListener('click', () => { si = k; cur = -1; stop(); $$('button', scRow).forEach(x => x.classList.toggle('on', x === b)); draw(); });
      scRow.appendChild(b);
    });
    if (cfg.toggle) {
      const lab = h('label', { style: 'font-size:.9rem' }, `<input type="checkbox"> ${cfg.toggle.label}`);
      lab.querySelector('input').addEventListener('change', e => { toggleOn = e.target.checked; draw(); });
      scRow.appendChild(lab);
    }
    if (!scRow.children.length) scRow.remove();
    function stop() { if (timer) { clearInterval(timer); timer = null; $('.b-auto', root).textContent = 'Auto'; } }
    function draw() {
      const sc = scenarios()[cfg.toggle ? 0 : si];
      const L = sc.lanes.length, gap = L > 5 ? 108 : 128, pad = 62, top = 34, rowH = 48;
      const W = pad * 2 + (L - 1) * gap, H = top + sc.steps.length * rowH + 22;
      const X = name => pad + sc.lanes.indexOf(name) * gap;
      const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': cfg.title });
      sc.lanes.forEach(l => {
        svg.appendChild(s('line', { x1: X(l), x2: X(l), y1: top - 6, y2: H - 8, class: 'lane-line' }));
        svg.appendChild(s('text', { x: X(l), y: 18, 'text-anchor': 'middle', class: 'lane-label' }, l));
      });
      sc.steps.forEach((st, i) => {
        if (i > cur) return;
        const g = s('g', { class: i < cur ? 'past' : '' });
        const y0 = top + i * rowH + 6, y1 = y0 + rowH - 14;
        (st.msgs || []).forEach(m => {
          const tos = Array.isArray(m.t) ? m.t : [m.t];
          const lost = new Set(m.lost || []);
          tos.forEach((t, j) => {
            const x0 = X(m.f), x1 = X(t);
            const isLost = lost.has(t);
            const ex = isLost ? x0 + (x1 - x0) * .55 : x1, ey = isLost ? y0 + (y1 - y0) * .55 : y1;
            const cls = 'msg k-' + (m.k || 'a');
            g.appendChild(s('line', { x1: x0, y1: y0, x2: ex, y2: ey, class: cls, 'stroke-dasharray': isLost || m.dash ? '5 4' : '' }));
            if (isLost) {
              g.appendChild(s('text', { x: ex, y: ey + 4, 'text-anchor': 'middle', class: 'mark-text k-x', fill: 'currentColor', stroke: 'none' }, '✗'));
            } else {
              const ang = Math.atan2(ey - y0, ex - x0), a = 8;
              const p1 = [ex - a * Math.cos(ang - .4), ey - a * Math.sin(ang - .4)], p2 = [ex - a * Math.cos(ang + .4), ey - a * Math.sin(ang + .4)];
              g.appendChild(s('polygon', { points: `${ex},${ey} ${p1[0]},${p1[1]} ${p2[0]},${p2[1]}`, class: 'k-' + (m.k || 'a'), fill: 'currentColor', stroke: 'none' }));
            }
            if (j === 0 && m.l) {
              const right = x1 > x0;
              g.appendChild(s('text', { x: x0 + (right ? 7 : -7), y: y0 - 4, 'text-anchor': right ? 'start' : 'end', class: 'msg-label' }, m.l));
            }
          });
        });
        (st.marks || []).forEach(mk => {
          const li = sc.lanes.indexOf(mk.at), first = li === 0, lastL = li === L - 1;
          g.appendChild(s('text', { x: X(mk.at) + (first ? 6 : lastL ? -6 : 0), y: y0 + rowH / 2 - 2, 'text-anchor': first ? 'start' : lastL ? 'end' : 'middle', class: 'mark-text msg-label k-' + (mk.k || 'b'), fill: 'currentColor' }, mk.txt));
        });
        svg.appendChild(g);
      });
      const box = $('.sq-svg', root); box.innerHTML = ''; box.appendChild(svg);
      const st = sc.steps[cur];
      $('.caption', root).innerHTML = cur < 0 ? (sc.intro || 'Clique em Próximo.') : `<span class="stepn">Passo ${cur + 1} de ${sc.steps.length}</span>${st.cap}`;
      $('.statebox', root).innerHTML = cur >= 0 && st.table ? st.table : (cur < 0 && sc.table0 ? sc.table0 : '');
      $('.b-n', root).textContent = `${cur + 1}/${sc.steps.length}`;
      $('.b-prev', root).disabled = cur < 0; $('.b-next', root).disabled = cur >= sc.steps.length - 1;
    }
    $('.b-next', root).onclick = () => { const n = scenarios()[cfg.toggle ? 0 : si].steps.length; if (cur < n - 1) { cur++; draw(); } };
    $('.b-prev', root).onclick = () => { if (cur >= 0) { cur--; draw(); } };
    $('.b-reset', root).onclick = () => { stop(); cur = -1; draw(); };
    $('.b-auto', root).onclick = () => {
      if (timer) return stop();
      $('.b-auto', root).textContent = 'Pausar';
      timer = setInterval(() => { const n = scenarios()[cfg.toggle ? 0 : si].steps.length; if (cur >= n - 1) return stop(); cur++; draw(); }, 1800);
    };
    draw();
  }

  // tabela de acceptors
  const acc = (rows) => `<table><tr><th></th><th>prometeu ballot</th><th>aceitou (ballot, valor)</th></tr>${rows.map((r, i) => `<tr><td>A${i + 1}</td><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table>`;
  const A = ['A1', 'A2', 'A3'];

  // ---------- Paxos ----------
  seqDemo($('#paxosDemo'), {
    title: 'Paxos de decreto único: 2 proposers, 3 acceptors',
    scenarios: [
      { name: '1. Caminho feliz', lanes: ['P1', 'P2', ...A], intro: 'P1 quer que o valor X seja decidido. Ninguém mais está propondo.',
        table0: acc([['—', '—'], ['—', '—'], ['—', '—']]),
        steps: [
          { cap: '<b>Fase 1a.</b> P1 escolhe o ballot 1 e manda <code>prepare(1)</code> para os acceptors: "prometam não aceitar nada com ballot menor que 1".', msgs: [{ f: 'P1', t: A, l: 'prepare(1)', k: 'a' }], table: acc([['1', '—'], ['1', '—'], ['1', '—']]) },
          { cap: '<b>Fase 1b.</b> Cada acceptor promete e conta o que já aceitou. Ninguém aceitou nada ainda, então vem <code>promise(1, –)</code>.', msgs: A.map(a => ({ f: a, t: 'P1', l: a === 'A1' ? 'promise(1, –)' : '', k: 'c' })), table: acc([['1', '—'], ['1', '—'], ['1', '—']]) },
          { cap: '<b>Fase 2a.</b> Nenhuma promessa trouxe valor, então P1 pode escolher livremente: manda <code>accept(1, X)</code>.', msgs: [{ f: 'P1', t: A, l: 'accept(1, X)', k: 'b' }], table: acc([['1', '(1, X)'], ['1', '(1, X)'], ['1', '(1, X)']]) },
          { cap: '<b>Fase 2b.</b> Os acceptors aceitam (gravam em disco) e respondem <code>accepted</code>. Quando uma <b>maioria</b> aceitou (1, X), X está <b>escolhido</b>, mesmo antes de alguém saber.', msgs: A.map(a => ({ f: a, t: 'P1', l: a === 'A1' ? 'accepted(1, X)' : '', k: 'c' })), marks: [{ at: 'P1', txt: 'X decidido', k: 'c' }], table: acc([['1', '(1, X)'], ['1', '(1, X)'], ['1', '(1, X)']]) }
        ] },
      { name: '2. A fase 1 salva o valor (Q7)', lanes: ['P1', 'P2', ...A], intro: 'P1 consegue fazer X ser aceito pela maioria e cai antes de avisar alguém. Depois P2 tenta propor Y. Veja o que impede dois valores.',
        table0: acc([['—', '—'], ['—', '—'], ['—', '—']]),
        steps: [
          { cap: 'P1 manda <code>prepare(1)</code>.', msgs: [{ f: 'P1', t: A, l: 'prepare(1)', k: 'a' }], table: acc([['1', '—'], ['1', '—'], ['1', '—']]) },
          { cap: 'Todos prometem, sem valor anterior.', msgs: A.map(a => ({ f: a, t: 'P1', l: a === 'A1' ? 'promise(1, –)' : '', k: 'c' })), table: acc([['1', '—'], ['1', '—'], ['1', '—']]) },
          { cap: 'P1 manda <code>accept(1, X)</code>. Chega em A1 e A2; a mensagem para A3 se perde.', msgs: [{ f: 'P1', t: A, l: 'accept(1, X)', k: 'b', lost: ['A3'] }], table: acc([['1', '(1, X)'], ['1', '(1, X)'], ['1', '—']]) },
          { cap: 'A1 e A2 aceitam: <b>X está escolhido</b> (2 de 3). Mas P1 cai antes de receber as respostas. Ninguém mais sabe que X foi escolhido.', msgs: [{ f: 'A1', t: 'P1', l: 'accepted', k: 'c', lost: ['P1'] }, { f: 'A2', t: 'P1', k: 'c', lost: ['P1'] }], marks: [{ at: 'P1', txt: '✗ caiu', k: 'x' }], table: acc([['1', '(1, X)'], ['1', '(1, X)'], ['1', '—']]) },
          { cap: 'P2 quer propor <b>Y</b>. Ele não pode ir direto para a fase 2. Começa com <code>prepare(2)</code> e alcança A2 e A3 (uma maioria).', msgs: [{ f: 'P2', t: ['A2', 'A3'], l: 'prepare(2)', k: 'a' }], table: acc([['1', '(1, X)'], ['2', '(1, X)'], ['2', '—']]) },
          { cap: 'A2 responde <code>promise(2, (1, X))</code>: "já aceitei X no ballot 1". A3 responde sem valor. A maioria de P2 <b>cruza</b> a maioria que aceitou X, no nó A2.', msgs: [{ f: 'A2', t: 'P2', l: 'promise(2, (1,X))', k: 'c' }, { f: 'A3', t: 'P2', l: 'promise(2, –)', k: 'c' }], table: acc([['1', '(1, X)'], ['2', '(1, X)'], ['2', '—']]) },
          { cap: '<b>Regra de ouro:</b> P2 é obrigado a propor o valor de maior ballot entre as promessas, que é X. Ele manda <code>accept(2, X)</code>, e não Y.', msgs: [{ f: 'P2', t: ['A2', 'A3'], l: 'accept(2, X)', k: 'b' }], table: acc([['1', '(1, X)'], ['2', '(2, X)'], ['2', '(2, X)']]) },
          { cap: 'X continua sendo o único valor escolhido. <b>Se P2 tivesse pulado a fase 1</b> e mandado <code>accept(2, Y)</code>, A2 e A3 aceitariam Y (maioria) e o decreto teria dois valores. A fase 1 serve para descobrir o que pode já ter sido escolhido e trancar ballots antigos.', msgs: [{ f: 'A2', t: 'P2', l: 'accepted(2, X)', k: 'c' }, { f: 'A3', t: 'P2', k: 'c' }], marks: [{ at: 'P2', txt: 'X (não Y)', k: 'c' }], table: acc([['1', '(1, X)'], ['2', '(2, X)'], ['2', '(2, X)']]) }
        ] },
      { name: '3. Duelo de proposers', lanes: ['P1', 'P2', ...A], intro: 'Dois proposers ficam furando o ballot um do outro. É o FLP na prática: safety intacta, mas pode não terminar nunca.',
        steps: [
          { cap: 'P1: <code>prepare(1)</code> e recebe as promessas.', msgs: [{ f: 'P1', t: A, l: 'prepare(1)', k: 'a' }], table: acc([['1', '—'], ['1', '—'], ['1', '—']]) },
          { cap: 'Antes do accept de P1, P2 faz <code>prepare(2)</code>. Os acceptors agora prometeram 2.', msgs: [{ f: 'P2', t: A, l: 'prepare(2)', k: 'd' }], table: acc([['2', '—'], ['2', '—'], ['2', '—']]) },
          { cap: 'P1 manda <code>accept(1, X)</code>: <b>recusado</b>, porque os acceptors prometeram ballot 2 (preempted).', msgs: [{ f: 'P1', t: A, l: 'accept(1, X)', k: 'b' }, { f: 'A1', t: 'P1', l: 'nack(2)', k: 'x', dash: true }], table: acc([['2', '—'], ['2', '—'], ['2', '—']]) },
          { cap: 'P1 tenta de novo com <code>prepare(3)</code>, furando P2.', msgs: [{ f: 'P1', t: A, l: 'prepare(3)', k: 'a' }], table: acc([['3', '—'], ['3', '—'], ['3', '—']]) },
          { cap: 'P2 manda <code>accept(2, Y)</code>: recusado. Ele faz prepare(4)… e isso pode repetir para sempre (livelock).', msgs: [{ f: 'P2', t: A, l: 'accept(2, Y)', k: 'd' }, { f: 'A3', t: 'P2', l: 'nack(3)', k: 'x', dash: true }], table: acc([['3', '—'], ['3', '—'], ['3', '—']]) },
          { cap: '<b>Solução:</b> eleger um único líder (Ω) que propõe por todos, e usar recuo aleatório antes de tentar de novo. Note que <b>nada foi decidido errado</b>: só não houve progresso.', marks: [{ at: 'A2', txt: 'nada escolhido', k: 'g' }] }
        ] },
      { name: '4. Multi-Paxos (líder estável)', lanes: ['Líder', ...A], intro: 'Um líder estável faz a fase 1 uma vez para todos os slots e depois só roda a fase 2.',
        steps: [
          { cap: 'Fase 1 <b>uma vez</b>: <code>prepare(5)</code> vale para todos os slots a partir daqui.', msgs: [{ f: 'Líder', t: A, l: 'prepare(5, slots ≥ 1)', k: 'a' }] },
          { cap: 'Promessas, com o que cada acceptor já tinha aceito em qualquer slot. O líder preenche buracos com no-op.', msgs: A.map(a => ({ f: a, t: 'Líder', l: a === 'A1' ? 'promise(5, …)' : '', k: 'c' })) },
          { cap: 'Comando a → slot 1: só fase 2.', msgs: [{ f: 'Líder', t: A, l: 'accept(5, s1, a)', k: 'b' }] },
          { cap: 'Maioria aceitou: slot 1 = a.', msgs: A.map(a => ({ f: a, t: 'Líder', l: a === 'A1' ? 'accepted' : '', k: 'c' })) },
          { cap: 'Comando b → slot 2: de novo só fase 2. Cada comando custa um round trip líder ↔ maioria.', msgs: [{ f: 'Líder', t: A, l: 'accept(5, s2, b)', k: 'b' }] },
          { cap: 'Slot 2 = b. Se o líder cair, o próximo roda a fase 1 com ballot maior e aprende tudo que estava aceito.', msgs: A.map(a => ({ f: a, t: 'Líder', l: a === 'A1' ? 'accepted' : '', k: 'c' })) }
        ] }
    ]
  });

  // ---------- MMC ----------
  seqDemo($('#mmcDemo'), {
    title: 'MMC: cliente → resposta com líder estável',
    scenarios: [{ name: 'MMC', lanes: ['Cliente', 'Réplica', 'Líder', ...A], intro: 'O ballot já foi adotado (fase 1 feita pelo scout), então só a fase 2 roda.',
      steps: [
        { cap: '<b>1. request:</b> o cliente difunde <code>⟨request, (κ, cid, op)⟩</code> para as réplicas.', msgs: [{ f: 'Cliente', t: 'Réplica', l: 'request', k: 'a' }] },
        { cap: '<b>2. propose:</b> a réplica propõe o comando no seu menor slot livre s.', msgs: [{ f: 'Réplica', t: 'Líder', l: 'propose(s, c)', k: 'a' }] },
        { cap: '<b>3. p2a:</b> o líder cria um commander que manda accept aos acceptors.', msgs: [{ f: 'Líder', t: A, l: 'p2a(b, s, c)', k: 'b' }] },
        { cap: '<b>4. p2b:</b> os acceptors respondem; uma maioria basta.', msgs: A.map(a => ({ f: a, t: 'Líder', l: a === 'A1' ? 'p2b(b)' : '', k: 'c' })) },
        { cap: '<b>5. decision:</b> o commander avisa as réplicas que o slot s = c.', msgs: [{ f: 'Líder', t: 'Réplica', l: 'decision(s, c)', k: 'c' }] },
        { cap: '<b>6. response:</b> a réplica aplica em ordem de slot (deduplicando por (κ, cid)) e responde. <b>Total: 6 passos.</b> Mensagens: N + 1 + (N−1) + (f+1) + (N−1) + 1 = <b>3N + f + 1</b>, O(N). Com líder e réplica no mesmo processo, os passos 2 e 5 ficam locais e sobram 4.', msgs: [{ f: 'Réplica', t: 'Cliente', l: 'response(cid, r)', k: 'c' }] }
      ] }]
  });

  // ---------- Raft caminho ----------
  const F = ['F1', 'F2', 'F3', 'F4'];
  seqDemo($('#raftPathDemo'), {
    title: 'Raft: cliente → resposta com líder estável (N = 5)',
    scenarios: [{ name: 'Raft', lanes: ['Cliente', 'Líder', ...F], intro: 'Líder estável, 4 followers. Maioria = 3 (o líder conta).',
      steps: [
        { cap: '<b>1.</b> O cliente manda o comando ao líder. O líder anexa ao seu log (ainda não commitado).', msgs: [{ f: 'Cliente', t: 'Líder', l: 'comando', k: 'a' }] },
        { cap: '<b>2.</b> O líder manda <code>AppendEntries(term, prevLogIndex, prevLogTerm, [entrada], leaderCommit)</code> para os N−1 followers, em paralelo.', msgs: [{ f: 'Líder', t: F, l: 'AppendEntries', k: 'b' }] },
        { cap: '<b>3.</b> F1 e F2 gravam e respondem. Líder + F1 + F2 = 3 de 5: maioria, e a entrada é do termo atual → <b>commit</b>. O líder aplica na máquina de estados.', msgs: [{ f: 'F1', t: 'Líder', l: 'ok', k: 'c' }, { f: 'F2', t: 'Líder', k: 'c' }], marks: [{ at: 'Líder', txt: 'commit', k: 'c' }] },
        { cap: '<b>4.</b> O líder responde ao cliente. <b>Total: 4 passos</b> (2 idas e voltas). Mensagens no caminho crítico: 1 + (N−1) + f + 1 = <b>N + f + 1</b>; se esperar todos, 2N. F3 e F4 respondem depois.', msgs: [{ f: 'Líder', t: 'Cliente', l: 'resposta', k: 'c' }, { f: 'F3', t: 'Líder', k: 'g', dash: true }, { f: 'F4', t: 'Líder', k: 'g', dash: true }] },
        { cap: 'No próximo AppendEntries (ou heartbeat), <code>leaderCommit</code> avisa os followers, e eles aplicam a entrada.', msgs: [{ f: 'Líder', t: F, l: 'heartbeat (leaderCommit)', k: 'g', dash: true }] }
      ] }]
  });

  // ---------- PBFT ----------
  seqDemo($('#pbftDemo'), {
    title: 'PBFT caso normal: N = 4, f = 1',
    toggle: { label: 'R3 é bizantina', build(byz) {
      const R = ['R0', 'R1', 'R2', 'R3'];
      const kb = byz ? 'x' : 'c';
      return { lanes: ['Cliente', ...R], intro: byz ? 'R3 é bizantina: manda prepare e commit com digest errado. Quórum = 2f+1 = 3 continua possível com R0, R1, R2.' : 'Primário = R0 (visão 0). Todas honestas.',
        steps: [
          { cap: '<b>request:</b> o cliente manda a operação (assinada, com timestamp t) ao primário.', msgs: [{ f: 'Cliente', t: 'R0', l: 'REQUEST(o, t, c)', k: 'a' }] },
          { cap: '<b>pre-prepare:</b> o primário atribui visão v e número de sequência n e manda <code>PRE-PREPARE(v, n, d)</code> com a requisição. É a <b>proposta de ordem</b>.', msgs: [{ f: 'R0', t: ['R1', 'R2', 'R3'], l: 'PRE-PREPARE(v,n,d)', k: 'b' }] },
          { cap: '<b>prepare:</b> cada backup manda <code>PREPARE(v, n, d, i)</code> para todos. Uma réplica fica <i>prepared</i> com o pre-prepare + 2f = 2 prepares iguais. ' + (byz ? 'R3 manda d\' (errado): R1 e R2 ignoram, porque têm o próprio prepare e o do outro, 2 iguais.' : 'Garante que nenhum primário consegue dar a mesma posição n para duas requisições.'),
            msgs: [{ f: 'R1', t: ['R0', 'R2', 'R3'], l: 'PREPARE', k: 'a' }, { f: 'R2', t: ['R0', 'R1', 'R3'], k: 'a' }, { f: 'R3', t: ['R0', 'R1', 'R2'], l: byz ? "PREPARE d' ✗" : '', k: byz ? 'x' : 'a' }] },
          { cap: '<b>commit:</b> cada réplica prepared manda <code>COMMIT(v, n, d, i)</code> para todas. Com 2f+1 = 3 commits iguais, fica <i>committed-local</i> e executa n. ' + (byz ? 'R0, R1 e R2 são 3: basta.' : '') + ' O commit garante que a ordem sobrevive a uma troca de visão.',
            msgs: [{ f: 'R0', t: ['R1', 'R2', 'R3'], l: 'COMMIT', k: 'd' }, { f: 'R1', t: ['R0', 'R2', 'R3'], k: 'd' }, { f: 'R2', t: ['R0', 'R1', 'R3'], k: 'd' }, { f: 'R3', t: ['R0', 'R1', 'R2'], l: byz ? 'COMMIT ✗' : '', k: byz ? 'x' : 'd' }] },
          { cap: '<b>reply:</b> todas respondem ao cliente. O cliente aceita o resultado com <b>f+1 = 2 respostas iguais</b>: pelo menos uma é honesta. ' + (byz ? 'A resposta de R3 é diferente e é ignorada.' : ''),
            msgs: [{ f: 'R0', t: 'Cliente', l: 'REPLY', k: 'c' }, { f: 'R1', t: 'Cliente', k: 'c' }, { f: 'R2', t: 'Cliente', k: 'c' }, { f: 'R3', t: 'Cliente', k: kb }], marks: [{ at: 'Cliente', txt: '✓ f+1 iguais', k: 'c' }] }
        ] };
    } }
  });

  // ---------- 2PC x NBAC ----------
  seqDemo($('#nbacDemo'), {
    title: '2PC bloqueia, NBAC não',
    scenarios: [
      { name: '2PC: coordenador cai', lanes: ['Coord.', 'P1', 'P2'], intro: 'Two-phase commit clássico, com coordenador.',
        steps: [
          { cap: 'O coordenador pergunta se podem efetivar.', msgs: [{ f: 'Coord.', t: ['P1', 'P2'], l: 'prepare?', k: 'a' }] },
          { cap: 'Os dois votam SIM e ficam "preparados": não podem mais abortar sozinhos.', msgs: [{ f: 'P1', t: 'Coord.', l: 'SIM', k: 'c' }, { f: 'P2', t: 'Coord.', k: 'c' }] },
          { cap: 'O coordenador decide COMMIT, mas cai antes de avisar.', msgs: [{ f: 'Coord.', t: ['P1', 'P2'], l: 'COMMIT', k: 'b', lost: ['P1', 'P2'] }], marks: [{ at: 'Coord.', txt: '✗ caiu', k: 'x' }] },
          { cap: '<b>Bloqueio:</b> P1 e P2 votaram SIM e não sabem se é commit ou abort. Não podem decidir sozinhos e ficam segurando locks até o coordenador voltar. Violaria a terminação (NBAC1).', marks: [{ at: 'P1', txt: '⏳ bloqueado', k: 'b' }, { at: 'P2', txt: '⏳ bloqueado', k: 'b' }] }
        ] },
      { name: 'NBAC do livro', lanes: ['P1', 'P2', 'P3'], intro: 'Sem coordenador: todos difundem o voto (best-effort broadcast), usam detector P e decidem por consenso uniforme.',
        steps: [
          { cap: 'Cada um difunde seu voto. P3 manda COMMIT, mas só chega em P1, e P3 cai.', msgs: [{ f: 'P1', t: ['P2', 'P3'], l: 'COMMIT', k: 'c' }, { f: 'P2', t: ['P1', 'P3'], l: 'COMMIT', k: 'c' }, { f: 'P3', t: ['P1', 'P2'], l: 'COMMIT', k: 'c', lost: ['P2'] }], marks: [{ at: 'P3', txt: '✗ caiu', k: 'x' }] },
          { cap: 'P1 tem os 3 votos COMMIT e propõe COMMIT. P2 não tem o voto de P3, e o detector P avisa que P3 caiu, então P2 propõe ABORT.', msgs: [{ f: 'P1', t: 'P2', l: 'uc.Propose(COMMIT)', k: 'd' }, { f: 'P2', t: 'P1', l: 'uc.Propose(ABORT)', k: 'd' }] },
          { cap: 'O <b>consenso uniforme</b> escolhe um dos dois, aqui ABORT, e todos decidem o mesmo. ABORT é válido porque um processo falhou (NBAC2). <b>Ninguém fica bloqueado</b>: o consenso termina mesmo com P3 morto.', marks: [{ at: 'P1', txt: 'ABORT', k: 'b' }, { at: 'P2', txt: 'ABORT', k: 'b' }] }
        ] }
    ]
  });

  // ---------- questões ----------
  const QS = [
    { n: 1, t: 'Defina de forma escrita, da forma mais precisa possível, o problema do consenso.', tags: ['consenso'], a: '<p>Processos propõem valores (<code>Propose(v)</code>) e cada um decide um (<code>Decide(v)</code>). Propriedades: <b>C1 Terminação</b> (todo correto eventualmente decide), <b>C2 Validade</b> (o decidido foi proposto por alguém), <b>C3 Integridade</b> (ninguém decide duas vezes), <b>C4 Acordo</b> (dois corretos não decidem diferente). No <b>uniforme</b>, UC4: dois processos <i>quaisquer</i> não decidem diferente, inclusive os que caem depois de decidir. Exemplo: três servidores decidindo qual transação ocupa a posição 1.042 do log.</p>' },
    { n: 2, t: 'O que afirma (prova), exatamente, o resultado da impossibilidade de Fischer, Lynch e Paterson?', tags: ['consenso'], a: '<p>Não existe algoritmo <b>determinístico</b> que resolva consenso num sistema <b>assíncrono</b> (sem limite de tempo, canais confiáveis, sem detector) tolerando <b>uma</b> falha de crash. Sempre existe uma execução admissível que nunca decide.</p><p>Prova: existe configuração inicial <b>bivalente</b> (pode terminar em 0 ou em 1); de toda bivalente, um escalonador adversário consegue ir para outra bivalente entregando qualquer mensagem pendente (lema do "pumping", via comutatividade). Logo há uma execução infinita sem decisão. O que cai é a <b>terminação</b>; safety continua possível. Saídas: sincronia parcial, detectores (Ω) ou aleatoriedade.</p>' },
    { n: 3, t: 'Que pressupostos diferem entre consenso fail-stop e fail-noisy? Que implicações para os algoritmos?', tags: ['consenso'], a: '<p><b>Fail-stop:</b> síncrono, detector <b>P</b> (nunca erra), tolera <b>f &lt; N</b>. Pode esperar por "todos os corretos" porque o conjunto é exato: flooding e hierarchical.</p><p><b>Fail-noisy:</b> sincronia parcial, <b>◇P/Ω</b> (pode suspeitar de vivos), tolera <b>f &lt; N/2</b>. Implicações: (1) não dá para esperar todos, então usa <b>quórum de maioria</b>; (2) a decisão precisa sobreviver à troca de líder, daí as <b>épocas com lock-in</b>; (3) terminação só quando o líder estabiliza (EC3); (4) todo algoritmo é automaticamente <b>uniforme</b>.</p>' },
    { n: 4, t: 'Argumente que a propriedade EP4 Lock-in do consenso de época é garantida pelo algoritmo.', tags: ['consenso'], a: '<ol><li>Para ep-decidir v na época ts\', o líder recebeu ACCEPT de uma maioria M, e cada um gravou (ts\', v) <b>antes</b> de responder.</li><li>Na época ts &gt; ts\', o líder faz READ numa maioria M\'. M ∩ M\' ≠ ∅, então algum STATE traz (ts\', v).</li><li>O líder adota <code>highest(states)</code>, o par de <b>maior timestamp</b>, e não sua proposta.</li><li>Por indução, épocas intermediárias também só gravaram v (seus líderes também leram maiorias que cruzam M).</li><li>Logo o WRITE da época ts grava (ts, v), e nenhuma época posterior decide valor diferente.</li></ol>' },
    { n: 5, t: 'Como a terminação é garantida pelo "Leader Driven Consensus", que usa épocas?', tags: ['consenso'], a: '<p>Duas propriedades encadeadas. <b>EC3 Eventual leadership</b>: como Ω (de ◇P) estabiliza num líder correto ℓ, a partir de algum momento todos os corretos estão na mesma última época (ts, ℓ) e não começam outra. Os ts são particionados por rank, e o NACK da errata faz ℓ insistir até ter o maior ts. <b>EP5 Termination</b>: se o líder da época é correto, propõe e ninguém aborta, todo correto ep-decide. Antes de estabilizar, épocas podem abortar, o que atrasa mas não gera decisões diferentes (EP4).</p>' },
    { n: 6, star: true, t: 'Paxos usa tipos diferentes de processos (réplica, líder, acceptors). Que vantagens tem essa organização em papéis?', tags: ['paxos'], a: '<p><b>Réplica</b> (f+1): estado da aplicação, fala com o cliente. <b>Líder</b> (f+1): serializa e coordena (scouts = fase 1, commanders = fase 2). <b>Acceptor</b> (2f+1): memória tolerante a falhas.</p><ol><li><b>Falha do líder não perde nada:</b> a memória está no quórum de acceptors. O líder serve à liveness, não à safety. O novo faz a fase 1 e continua.</li><li><b>Desempenho:</b> com líder estável a fase 1 some (Multi-Paxos); vários slots em paralelo (um commander por slot); um ballot decide vários slots.</li><li><b>Só os acceptors precisam de disco estável</b> no caminho da escrita; réplicas e líderes são mais leves.</li><li><b>Desacoplamento:</b> a configuração do consenso tem líderes e acceptors, não réplicas; dá para trocar um conjunto sem mexer no outro.</li><li><b>Cliente fala com qualquer réplica</b>; se ela cai, outra já tem o log.</li><li>Um processo pode acumular papéis quando convém.</li></ol><p>Preço: mais complexidade e mais mensagens (6 passos contra 4 do Raft). Analogia: atendente, tabelião e livro oficial do cartório.</p>' },
    { n: 7, star: true, t: 'Qual a utilidade da primeira fase (primeiros 2 passos) do Paxos?', tags: ['paxos'], a: '<p>Fase 1 = <code>prepare(b)</code> + <code>promise(b, último aceito)</code>.</p><ol><li><b>Descobrir valores possivelmente já escolhidos:</b> as promessas trazem o que cada acceptor aceitou, e o proposer é <b>obrigado</b> a propor o valor de maior ballot. Isso impede sobrescrever uma decisão.</li><li><b>Reservar o ballot e trancar os antigos:</b> o acceptor promete recusar ballots menores, então tentativas velhas não se misturam com a nova.</li><li><b>Interseção:</b> a maioria da fase 1 cruza qualquer maioria que já aceitou um valor. É isso que garante que o proposer fica sabendo.</li></ol><p>Sem ela, um segundo proposer mandaria accept(2, Y) e o slot teria X e Y escolhidos. Com líder estável (Multi-Paxos) ela é feita uma vez e pulada; volta quando o líder muda. Veja o cenário 2 do simulador.</p>' },
    { n: 8, t: 'Paxos Made Moderately Complex: (a) réplicas diferentes podem propor o mesmo comando em slots diferentes? (b) pode ser aceito duplicado? (c) como não executa duas vezes? (d) como comandos diferentes não ficam no mesmo slot? (e) quantos passos com líder estável?', tags: ['paxos'], a: '<p><b>(a) Sim.</b> O cliente difunde para todas as réplicas, e cada uma propõe no seu menor slot livre (controle local). Uma réplica que perde um slot repropõe o comando em outro.</p><p><b>(b) Sim.</b> O consenso garante um comando por slot, não um slot por comando.</p><p><b>(c)</b> Deduplicação por <code>(κ, cid)</code>: antes de aplicar, a réplica verifica se esse par já foi decidido num slot menor; se sim, só avança <code>slot_out</code>.</p><p><b>(d)</b> Um acceptor aceita no máximo um valor por (ballot, slot); decidir exige maioria; duas maiorias se cruzam; e um ballot maior herda o valor pela fase 1 (invariante R1: não há dois comandos decididos no mesmo slot).</p><p><b>(e) 6 passos:</b> request → propose → p2a → p2b → decision → response. Mensagens: 3N + f + 1, O(N).</p>' },
    { n: 9, t: 'Segundo os autores, em que pontos o Raft é mais claro que outros protocolos de consenso?', tags: ['raft'], a: '<ol><li>Compreensibilidade como objetivo explícito de projeto.</li><li><b>Decomposição</b> em eleição, replicação do log e safety.</li><li><b>Líder forte:</b> entradas só fluem do líder para os followers; o líder nunca apaga o próprio log.</li><li><b>Poucos estados e RPCs:</b> 3 estados, 2 RPCs (RequestVote, AppendEntries).</li><li><b>Mecanismos uniformes:</b> o termo valida tudo; prevLogIndex/prevLogTerm consertam qualquer divergência; commit por maioria.</li><li><b>Especificação implementável:</b> diz o que é persistente (currentTerm, votedFor, log) e o que é volátil.</li><li>Log sem buracos, commit sequencial.</li></ol>' },
    { n: 10, t: 'Como o Raft garante safety e progresso ao mudar o líder?', tags: ['raft'], a: '<p><b>Safety:</b> (1) um voto por termo, persistido, mais maioria ⇒ no máximo um líder por termo; (2) <b>election restriction</b>: só vota em candidato com log pelo menos tão atualizado (último termo, depois índice), então o eleito tem todas as entradas commitadas (leader completeness, por interseção de maiorias); (3) commit só de entrada <b>do termo atual</b> (as antigas commitam junto); (4) log matching via prevLogIndex/prevLogTerm.</p><p><b>Progresso:</b> follower sem heartbeat dentro do timeout vira candidato; timeouts <b>aleatórios</b> (150 a 300 ms) evitam empate eterno; termo maior encerra disputas; o eleito manda heartbeat na hora. Depende de sincronia parcial (timeout &gt; RTT). Safety não depende de tempo.</p>' },
    { n: 11, t: 'No Raft, quantos passos de comunicação do cliente à resposta? E o número total de mensagens em função de N?', tags: ['raft'], a: '<p><b>4 passos:</b> cliente → líder; AppendEntries → followers; ACKs → líder; resposta → cliente (2 idas e voltas).</p><p>Mensagens no caminho crítico: 1 + (N−1) + f + 1 = <b>N + f + 1</b> (o líder conta o próprio log; com N = 2f+1 isso dá 3f+2). Se esperar todos: 1 + (N−1) + (N−1) + 1 = <b>2N</b>. O commit chega aos followers no próximo AppendEntries ou heartbeat (+N−1 amortizado). Contra 6 passos do MMC.</p>' },
    { n: 12, t: 'Compare época (Leader Driven Consensus), ballot (Paxos) e termo (Raft).', tags: ['raft', 'paxos', 'consenso'], a: '<p>Os três são números monotônicos que ordenam tentativas e descartam mensagens velhas.</p><ul><li><b>Época:</b> (ts, líder); ts = rank + kN; o novo líder lê uma maioria e adota o valor de maior ts; valores carregam a época em que foram gravados.</li><li><b>Ballot:</b> rodada de uma instância (ou do conjunto de slots do líder); (rodada, id) lexicográfico; acceptor recusa ballot menor; a fase 1 faz o novo proposer herdar o valor.</li><li><b>Termo:</b> era de liderança do protocolo inteiro; +1 por eleição; RPC de termo menor recusada; o novo líder <b>não herda</b>: só é eleito se já tiver o log atualizado.</li></ul><p>Ponto comum: um líder antigo não consegue impor decisões depois que outro assumiu. Ver tabela da etapa 8.</p>' },
    { n: 13, star: true, t: 'Explique a razão de algoritmos tolerantes a crash limitarem os faltosos a f < N/2.', tags: ['quorum'], a: '<p><b>Interseção de quóruns.</b> Com quóruns de maioria, |Q1 ∩ Q2| = |Q1| + |Q2| − |Q1 ∪ Q2| &gt; N/2 + N/2 − N = 0. Quem decide grava numa maioria; quem decide depois lê outra maioria; a interseção carrega o valor.</p><p><b>Progresso:</b> com f falhas só posso esperar N − f respostas, e isso precisa ser maioria: N − f &gt; N/2 ⇒ <b>f &lt; N/2</b>.</p><p><b>Se f ≥ N/2:</b> divida em duas metades A e B. Cada uma pode achar que a outra caiu (num sistema assíncrono, lento = morto) e decidir sozinha: A decide v, B decide w. <b>Split brain.</b> Exemplo: N = 4, f = 2: {p1, p2} e {p3, p4} decidem diferente. Com N = 5, f = 2, maioria 3, quaisquer duas maiorias se cruzam.</p><p>Contraste: no fail-stop com P, f &lt; N basta, porque o detector não erra. O limite aparece quando a suspeita pode ser falsa (◇P, Ω). Teste no playground de quórum.</p>' },
    { n: 14, t: 'Explique a razão de algoritmos BFT limitarem os desonestos a f < N/3.', tags: ['pbft', 'quorum'], a: '<ol><li>Para progredir, só posso esperar N − f respostas (f podem estar caladas).</li><li>As f que não responderam podem ser só lentas; então, entre as N − f que responderam, até f podem ser bizantinas.</li><li>As honestas precisam superar as mentirosas: N − 2f &gt; f ⇒ <b>N &gt; 3f</b>, mínimo N = 3f + 1.</li></ol><p>Por interseção: quórum 2f + 1; dois quóruns se cruzam em 2(2f+1) − (3f+1) = <b>f + 1</b>, com pelo menos 1 honesto. Com N = 3f, a interseção teria f nós, possivelmente todos bizantinos. Por isso o cliente espera f + 1 respostas iguais.</p>' },
    { n: 15, t: 'Explique a razão de cada fase de comunicação do PBFT.', tags: ['pbft'], a: '<ul><li><b>Pre-prepare:</b> o primário atribui (v, n) e propaga a requisição: <b>ordenação</b>.</li><li><b>Prepare:</b> as réplicas confirmam entre si que viram o mesmo (v, n, d); com 2f+1, <i>prepared</i>. Impede o primário bizantino de <b>equivocar</b> (dois digests para o mesmo n), porque dois quóruns se cruzam numa honesta.</li><li><b>Commit:</b> com 2f+1 commits, <i>committed-local</i>, executa. Garante que a ordem <b>sobrevive à troca de visão</b> (o certificado cruza o quórum do view change).</li><li><b>Reply:</b> o cliente espera f+1 respostas iguais, garantindo uma honesta.</li></ul>' },
    { n: 16, t: 'Por que o PBFT tem complexidade de bits O(N³) no view change?', tags: ['pbft'], a: '<ol><li>Cada VIEW-CHANGE carrega o checkpoint (2f+1 provas) e, para cada uma das O(N) requisições preparadas depois dele, um certificado com 2f+1 PREPAREs: <b>O(N²) bits</b> por mensagem.</li><li>O novo primário coleta 2f+1 VIEW-CHANGEs: O(N) × O(N²) = <b>O(N³)</b>.</li><li>A NEW-VIEW leva esses conjuntos (V e O) para N réplicas: O(N) × O(N²) = O(N³).</li></ol><p>O número de mensagens soltas continua O(N²); o que pesa são os certificados embutidos. HotStuff criou o view change linear para resolver isso.</p>' }
  ];
  (function questions() {
    const box = $('#questions'); const notes = store.get('notes', {}); const mastered = store.get('mastered', {});
    let filter = 'all';
    const filters = [['all', 'Todas'], ['star', '⭐ Importantes'], ['consenso', 'Consenso/épocas'], ['paxos', 'Paxos'], ['raft', 'Raft'], ['quorum', 'Quórum'], ['pbft', 'PBFT'], ['todo', 'Não dominadas']];
    filters.forEach(([k, l]) => {
      const b = h('button', { class: k === 'all' ? 'on' : '' }, l);
      b.addEventListener('click', () => { filter = k; $$('#qFilters button').forEach(x => x.classList.toggle('on', x === b)); render(); });
      $('#qFilters').appendChild(b);
    });
    function render() {
      box.innerHTML = '';
      QS.filter(q => filter === 'all' || (filter === 'star' && q.star) || (filter === 'todo' && !mastered[q.n]) || q.tags.includes(filter)).forEach(q => {
        const el = h('div', { class: 'q' + (q.star ? ' starred' : '') });
        el.innerHTML = `<h4><span class="pill${q.star ? ' star' : ''}">${q.star ? '⭐ ' : ''}Q${q.n}</span> ${q.t}</h4>
          <textarea placeholder="Sua resposta (fica salva neste navegador)…"></textarea>
          <div class="row"><button class="show">Mostrar gabarito</button><label style="font-size:.88rem"><input type="checkbox" class="mst"${mastered[q.n] ? ' checked' : ''}> dominei esta</label></div>
          <div class="ans">${q.a}</div>`;
        const ta = $('textarea', el); ta.value = notes[q.n] || '';
        ta.addEventListener('input', () => { notes[q.n] = ta.value; store.set('notes', notes); });
        $('.show', el).addEventListener('click', e => { const a = $('.ans', el); a.classList.toggle('open'); e.target.textContent = a.classList.contains('open') ? 'Esconder gabarito' : 'Mostrar gabarito'; });
        $('.mst', el).addEventListener('change', e => { mastered[q.n] = e.target.checked; store.set('mastered', mastered); });
        box.appendChild(el);
      });
    }
    render();
  })();

  // ---------- quiz ----------
  const QUIZ = [
    ['Num cluster Raft com 5 nós, quantos podem cair e o sistema ainda commitar?', ['1', '2', '3', '4'], 1, 'Maioria = 3, então f = 2. N = 2f + 1.'],
    ['Quantas réplicas o PBFT precisa para tolerar 2 bizantinas?', ['5', '6', '7', '9'], 2, 'N = 3f + 1 = 7.'],
    ['O FLP diz que, em sistema assíncrono com 1 crash, é impossível garantir…', ['acordo', 'validade', 'terminação', 'integridade'], 2, 'Safety é possível; o que não dá para garantir é que sempre termine.'],
    ['No Paxos, o proposer recebe promise(5, (3, B)) e promise(5, (4, D)). Ele quer propor Z. O que manda no accept?', ['Z', 'B', 'D', 'qualquer um'], 2, 'Valor do maior ballot aceito entre as promessas: (4, D).'],
    ['No Raft, um follower vota no candidato se…', ['o candidato tem id maior', 'ainda não votou neste termo e o log do candidato é pelo menos tão atualizado', 'o candidato pediu primeiro, sempre', 'o candidato era líder antes'], 1, 'Um voto por termo + election restriction.'],
    ['O líder Raft do termo 4 tem no índice 2 uma entrada do termo 2 que está numa maioria. Ela já está commitada?', ['Sim, maioria basta', 'Não; só commita junto com uma entrada do termo 4', 'Só se todos tiverem', 'Depende do cliente'], 1, 'Regra do commit: o líder só conta réplicas para entradas do termo atual (contra-exemplo da figura 8 do paper).'],
    ['Depois de um PUT confirmado, um GET em outro nó devolve o valor antigo. Que modelo foi violado com certeza?', ['eventual', 'linearizabilidade', 'FIFO', 'nenhum'], 1, 'É um stale read: a escrita terminou antes de a leitura começar.'],
    ['Por que clusters usam 3 ou 5 nós e não 4?', ['4 é mais lento na rede', '4 tolera o mesmo f que 3 e precisa de quórum maior', 'Raft não aceita N par', 'Por causa do PBFT'], 1, 'N = 4: maioria 3, f = 1, igual ao N = 3.'],
    ['Qual fase do PBFT impede o primário de dar o mesmo número n para duas requisições diferentes?', ['pre-prepare', 'prepare', 'commit', 'reply'], 1, 'Prepare: 2f+1 testemunhas do mesmo (v, n, d), e quóruns se cruzam numa honesta.'],
    ['O cliente PBFT aceita o resultado com quantas respostas iguais?', ['1', 'f + 1', '2f + 1', 'N'], 1, 'f+1 garante pelo menos uma honesta.'],
    ['No NBAC, quando é permitido decidir ABORT?', ['sempre', 'se alguém propôs ABORT ou se algum processo falhou', 'só se todos propuseram ABORT', 'nunca depois de um COMMIT'], 1, 'NBAC2 Abort-Validity.'],
    ['Por que o 2PC é bloqueante?', ['Usa muitas mensagens', 'Se o coordenador cai depois dos votos SIM, os participantes não sabem o resultado', 'Não tem fase de prepare', 'Exige N = 3f + 1'], 1, 'Os participantes preparados não podem decidir sozinhos.'],
    ['Paxos MMC com líder estável: quantos passos do cliente à resposta?', ['2', '4', '6', '8'], 2, 'request, propose, p2a, p2b, decision, response.'],
    ['No modelo fail-stop (detector P), o consenso tolera…', ['f < N/3', 'f < N/2', 'f < N', 'nenhuma falha'], 2, 'P não erra, então basta um processo correto.'],
    ['Consistência causal garante que…', ['todos veem todas as escritas na mesma ordem', 'escritas relacionadas por happened-before são vistas na mesma ordem', 'a leitura vê a última escrita em tempo real', 'nada'], 1, 'Escritas concorrentes podem aparecer em ordens diferentes.'],
    ['O que é EP4 Lock-in?', ['Um líder por época', 'Se algum correto decidiu v numa época anterior, nenhum correto decide outro valor depois', 'Toda época termina', 'Épocas têm ts únicos'], 1, 'Vem da interseção de maiorias + adotar o maior timestamp.'],
    ['View synchrony garante que uma mensagem…', ['é entregue em todas as visões', 'é entregue na mesma visão em que foi enviada', 'nunca é perdida', 'tem ordem total'], 1, 'VS1 View Inclusion.'],
    ['Bitcoin (PoW) tem acordo…', ['determinístico', 'probabilístico', 'bizantino com 3f+1', 'por quórum de maioria fixo'], 1, 'A confirmação fica mais certa a cada bloco em cima; forks temporários são possíveis.']
  ];
  (function quiz() {
    const box = $('#quiz'); let right = 0, answered = 0;
    function render() {
      box.innerHTML = ''; right = 0; answered = 0; $('#quizScore').textContent = `0 / ${QUIZ.length}`;
      QUIZ.forEach((q) => {
        const el = h('div', { class: 'quiz-q' }, `<p>${q[0]}</p><div class="opts"></div><div class="why">${q[3]}</div>`);
        q[1].forEach((o, k) => {
          const b = h('button', null, o);
          b.addEventListener('click', () => {
            if (el.classList.contains('answered')) return;
            el.classList.add('answered'); answered++;
            if (k === q[2]) { right++; b.classList.add('right'); } else { b.classList.add('wrong'); $$('.opts button', el)[q[2]].classList.add('right'); }
            $('#quizScore').textContent = `${right} / ${QUIZ.length}` + (answered === QUIZ.length ? ' ✓' : '');
          });
          $('.opts', el).appendChild(b);
        });
        box.appendChild(el);
      });
    }
    $('#quizReset').addEventListener('click', render);
    render();
  })();

  // ---------- flashcards ----------
  const FLASH = [
    ['C1–C4 do consenso', 'Terminação, Validade, Integridade, Acordo. Uniforme: UC4, nenhum par de processos (mesmo falhos) decide diferente.'],
    ['f &lt; N/2 por quê?', 'Duas maiorias sempre se cruzam; com f ≥ N/2, duas metades decidem diferente (split brain).'],
    ['N = 3f + 1 por quê?', 'Das N−f respostas, f podem mentir: N−2f &gt; f. Dois quóruns 2f+1 se cruzam em f+1 (≥ 1 honesto).'],
    ['Fase 1 do Paxos', 'prepare/promise: aprende o que pode ter sido escolhido, tranca ballots antigos, garante interseção.'],
    ['Regra de ouro do Paxos', 'No accept, propor o valor de maior ballot entre as promessas; livre só se nenhuma trouxe valor.'],
    ['Election restriction', 'Só vota em candidato com log pelo menos tão atualizado: compara termo da última entrada, depois índice.'],
    ['Commit no Raft', 'Entrada numa maioria E do termo atual do líder. Commitar uma commita todas as anteriores.'],
    ['Passos até a resposta', 'Raft: 4. Paxos MMC: 6. Mensagens: Raft N+f+1, MMC 3N+f+1.'],
    ['PBFT: prepare', 'Garante que não há duas requisições com o mesmo (v, n): impede equivocação do primário.'],
    ['PBFT: commit', 'Garante que a ordem sobrevive ao view change; executa com 2f+1 commits.'],
    ['Linearizável x sequencial', 'Ambas têm ordem total única; linearizável também respeita tempo real entre processos.'],
    ['NBAC x consenso', 'NBAC é consenso com veto: um ABORT (ou crash) permite/obriga abort; COMMIT só se ninguém votou ABORT.'],
    ['Época x ballot x termo', 'Época e ballot: o novo líder herda o valor de maior número. Termo: o novo líder já tem que ter o log (não herda).'],
    ['FLP', 'Assíncrono + 1 crash + determinístico ⇒ não dá para garantir terminação. Safety ok.']
  ];
  FLASH.forEach(f => {
    const c = h('div', { class: 'flash' }, `<div class="inner"><div class="face">${f[0]}</div><div class="face back">${f[1]}</div></div>`);
    c.addEventListener('click', () => c.classList.toggle('flip'));
    $('#flash').appendChild(c);
  });
})();
