/* Simulador de Raft simplificado: eleição, replicação, commit, crash/religar */
(function () {
  'use strict';
  const root = document.getElementById('raftDemo');
  if (!root) return;
  root.innerHTML = `
    <p class="demo-title">Cluster Raft com 5 servidores</p>
    <div class="row">
      <button class="primary" id="rfReq">Requisição do cliente</button>
      <button id="rfPause">Pausar</button>
      <label style="font-size:.88rem">Velocidade <select id="rfSpeed"><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select></label>
      <button id="rfReset" class="ghost">Reiniciar</button>
      <span class="pill" id="rfInfo"></span>
    </div>
    <svg id="rfSvg" viewBox="0 0 600 330" role="img" aria-label="Cinco servidores Raft trocando mensagens"></svg>
    <div class="legend">
      <span><i style="background:var(--muted)"></i>follower</span>
      <span><i style="background:var(--warn)"></i>candidate / RequestVote</span>
      <span><i style="background:var(--accent)"></i>leader / AppendEntries</span>
      <span><i style="background:var(--ok)"></i>voto concedido / ACK</span>
      <span><i style="background:var(--bad)"></i>recusa / servidor fora</span>
    </div>
    <p style="font-size:.85rem;color:var(--muted);margin:10px 0 4px">Logs (cor = termo da entrada; opaca = commitada no servidor):</p>
    <div class="raft-logs" id="rfLogs"></div>
    <div class="log" id="rfLog"></div>`;

  const N = 5, MAJ = 3;
  const EL_MIN = 2600, EL_MAX = 5000, HB = 1100, MSG_MIN = 450, MSG_MAX = 800;
  const svg = document.getElementById('rfSvg');
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const pos = i => { const a = -Math.PI / 2 + i * 2 * Math.PI / N; return [300 + 118 * Math.cos(a), 158 + 118 * Math.sin(a)]; };
  const termColor = t => `var(--t${t % 6})`;

  let nodes, msgs, now, running = true, speed = 1, cmd = 0, lastSig = '';
  const rnd = () => now + EL_MIN + Math.random() * (EL_MAX - EL_MIN);
  const name = i => 'S' + (i + 1);
  const lastTerm = n => n.log.length ? n.log[n.log.length - 1].term : 0;
  function ev(t) {
    const box = document.getElementById('rfLog');
    const d = document.createElement('div'); d.innerHTML = `[${(now / 1000).toFixed(1)}s] ${t}`;
    box.prepend(d); while (box.children.length > 80) box.lastChild.remove();
  }
  function send(from, to, type, p) { msgs.push({ from, to, type, p, t0: now, t1: now + MSG_MIN + Math.random() * (MSG_MAX - MSG_MIN) }); }

  function reset() {
    now = 0; msgs = []; cmd = 0;
    nodes = Array.from({ length: N }, (_, i) => ({ id: i, state: 'follower', term: 0, votedFor: null, log: [], commit: 0, alive: true, deadline: 0, votes: new Set(), next: [], match: [], hbAt: 0 }));
    nodes.forEach(n => n.deadline = rnd());
    document.getElementById('rfLog').innerHTML = '';
    ev('Cluster iniciado: todos follower no termo 0. Quem estourar o timeout primeiro vira candidato.');
    lastSig = '';
  }

  function startElection(n) {
    n.term++; n.state = 'candidate'; n.votedFor = n.id; n.votes = new Set([n.id]); n.deadline = rnd();
    ev(`<b>${name(n.id)}</b> estourou o timeout → candidato no termo ${n.term}, vota em si e pede votos.`);
    nodes.forEach(o => { if (o.id !== n.id) send(n.id, o.id, 'RV', { term: n.term, lastIndex: n.log.length, lastTerm: lastTerm(n) }); });
  }
  function becomeLeader(n) {
    n.state = 'leader';
    nodes.forEach(o => { n.next[o.id] = n.log.length + 1; n.match[o.id] = 0; });
    n.match[n.id] = n.log.length;
    ev(`<b>${name(n.id)}</b> recebeu ${n.votes.size} votos (maioria) → <b>líder do termo ${n.term}</b>.`);
    broadcastAE(n); n.hbAt = now + HB;
  }
  function sendAE(n, to) {
    const prevIndex = Math.max(0, n.next[to] - 1);
    const prevTerm = prevIndex > 0 ? n.log[prevIndex - 1].term : 0;
    const entries = n.log.slice(prevIndex).map(e => ({ term: e.term, cmd: e.cmd }));
    send(n.id, to, 'AE', { term: n.term, prevIndex, prevTerm, entries, leaderCommit: n.commit });
  }
  function broadcastAE(n) { nodes.forEach(o => { if (o.id !== n.id) sendAE(n, o.id); }); }
  function advanceCommit(n) {
    n.match[n.id] = n.log.length;
    for (let i = n.log.length; i > n.commit; i--) {
      const cnt = nodes.filter(o => (o.id === n.id ? n.log.length : (n.match[o.id] || 0)) >= i).length;
      if (cnt >= MAJ) {
        if (n.log[i - 1].term === n.term) { const old = n.commit; n.commit = i; ev(`<b>${name(n.id)}</b> commitou até o índice ${i} (${cnt} de 5 têm a entrada)${i - old > 1 ? '; as anteriores commitam junto' : ''}.`); }
        break;
      }
    }
  }

  function handle(m) {
    const n = nodes[m.to], p = m.p;
    if (p.term > n.term) {
      if (n.state !== 'follower') ev(`${name(n.id)} viu termo ${p.term} &gt; ${n.term} → volta a follower.`);
      n.term = p.term; n.votedFor = null; n.state = 'follower';
    }
    if (m.type === 'RV') {
      let grant = false;
      if (p.term === n.term && (n.votedFor === null || n.votedFor === m.from)) {
        const lt = lastTerm(n);
        const upToDate = p.lastTerm > lt || (p.lastTerm === lt && p.lastIndex >= n.log.length);
        if (upToDate) { grant = true; n.votedFor = m.from; n.deadline = rnd(); }
        else ev(`${name(n.id)} <b>recusa</b> voto a ${name(m.from)}: log do candidato está desatualizado (election restriction).`);
      }
      send(n.id, m.from, 'RVR', { term: n.term, grant });
    } else if (m.type === 'RVR') {
      if (n.state === 'candidate' && p.term === n.term && p.grant) {
        n.votes.add(m.from);
        if (n.votes.size >= MAJ) becomeLeader(n);
      }
    } else if (m.type === 'AE') {
      if (p.term < n.term) { send(n.id, m.from, 'AER', { term: n.term, success: false, match: 0 }); return; }
      if (n.state !== 'follower') n.state = 'follower';
      n.deadline = rnd();
      if (p.prevIndex > n.log.length || (p.prevIndex > 0 && n.log[p.prevIndex - 1].term !== p.prevTerm)) {
        if (p.entries.length) ev(`${name(n.id)} recusa AppendEntries: não tem a entrada ${p.prevIndex} do termo ${p.prevTerm} (log matching). Líder vai recuar.`);
        send(n.id, m.from, 'AER', { term: n.term, success: false, match: 0 }); return;
      }
      let changed = false;
      p.entries.forEach((e, k) => {
        const idx = p.prevIndex + k;
        if (n.log[idx] && n.log[idx].term !== e.term) { n.log.length = idx; ev(`${name(n.id)} apaga entradas conflitantes a partir do índice ${idx + 1}.`); }
        if (!n.log[idx]) { n.log.push({ term: e.term, cmd: e.cmd }); changed = true; }
      });
      const lastNew = p.prevIndex + p.entries.length;
      if (p.leaderCommit > n.commit) n.commit = Math.min(p.leaderCommit, lastNew);
      send(n.id, m.from, 'AER', { term: n.term, success: true, match: lastNew, changed });
    } else if (m.type === 'AER') {
      if (n.state !== 'leader' || p.term !== n.term) return;
      if (p.success) { n.match[m.from] = Math.max(n.match[m.from] || 0, p.match); n.next[m.from] = n.match[m.from] + 1; advanceCommit(n); }
      else { n.next[m.from] = Math.max(1, n.next[m.from] - 1); sendAE(n, m.from); }
    }
  }

  function step(dt) {
    now += dt;
    const due = msgs.filter(m => m.t1 <= now);
    msgs = msgs.filter(m => m.t1 > now);
    due.forEach(m => { if (nodes[m.to].alive) handle(m); });
    nodes.forEach(n => {
      if (!n.alive) return;
      if (n.state !== 'leader' && now >= n.deadline) startElection(n);
      else if (n.state === 'leader' && now >= n.hbAt) { broadcastAE(n); n.hbAt = now + HB; }
    });
  }

  // ---------- desenho ----------
  const gMsgs = mk('g', {}), gNodes = mk('g', {});
  svg.appendChild(gNodes); svg.appendChild(gMsgs);
  const nodeEls = [];
  for (let i = 0; i < N; i++) {
    const [x, y] = pos(i);
    const g = mk('g', { style: 'cursor:pointer' });
    const ringBg = mk('circle', { cx: x, cy: y, r: 37, fill: 'none', stroke: 'var(--line)', 'stroke-width': 4 });
    const ring = mk('circle', { cx: x, cy: y, r: 37, fill: 'none', stroke: 'var(--warn)', 'stroke-width': 4, transform: `rotate(-90 ${x} ${y})`, 'stroke-linecap': 'round' });
    const body = mk('circle', { cx: x, cy: y, r: 30, 'stroke-width': 2.5 });
    const t1 = mk('text', { x, y: y - 3, 'text-anchor': 'middle', 'font-weight': 700, 'font-size': 14, fill: 'var(--ink)' });
    const t2 = mk('text', { x, y: y + 13, 'text-anchor': 'middle', 'font-size': 10.5, fill: 'var(--muted)' });
    const t3 = mk('text', { x, y: y + 54, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 600 });
    [ringBg, ring, body, t1, t2, t3].forEach(e => g.appendChild(e));
    const title = mk('title', {}); title.textContent = 'Clique para derrubar ou religar'; g.appendChild(title);
    g.addEventListener('click', () => toggle(i));
    gNodes.appendChild(g);
    nodeEls.push({ ring, body, t1, t2, t3 });
  }
  const CIRC = 2 * Math.PI * 37;

  function toggle(i) {
    const n = nodes[i];
    if (n.alive) { n.alive = false; ev(`<b>${name(i)} caiu</b>${n.state === 'leader' ? ' (era o líder!)' : ''}.`); }
    else { n.alive = true; n.state = 'follower'; n.commit = 0; n.deadline = rnd(); ev(`<b>${name(i)} religou</b> como follower (termo ${n.term}, log com ${n.log.length} entradas em disco).`); }
  }

  function render() {
    nodes.forEach((n, i) => {
      const e = nodeEls[i];
      let fill = 'var(--surface-2)', stroke = 'var(--muted)', label = 'follower', lc = 'var(--muted)';
      if (!n.alive) { fill = 'var(--bad-soft)'; stroke = 'var(--bad)'; label = 'fora do ar'; lc = 'var(--bad)'; }
      else if (n.state === 'candidate') { fill = 'var(--warn-soft)'; stroke = 'var(--warn)'; label = 'candidate'; lc = 'var(--warn)'; }
      else if (n.state === 'leader') { fill = 'var(--accent-soft)'; stroke = 'var(--accent)'; label = 'LEADER'; lc = 'var(--accent)'; }
      e.body.setAttribute('fill', fill); e.body.setAttribute('stroke', stroke);
      e.body.setAttribute('stroke-width', n.state === 'leader' && n.alive ? 4 : 2.5);
      e.t1.textContent = name(i) + (n.alive ? '' : ' ✗');
      e.t2.textContent = 'termo ' + n.term;
      e.t3.textContent = label; e.t3.setAttribute('fill', lc);
      let frac = 0;
      if (n.alive && n.state !== 'leader') frac = Math.max(0, Math.min(1, (n.deadline - now) / EL_MAX));
      e.ring.setAttribute('stroke-dasharray', `${frac * CIRC} ${CIRC}`);
    });
    while (gMsgs.firstChild) gMsgs.firstChild.remove();
    msgs.forEach(m => {
      const [x0, y0] = pos(m.from), [x1, y1] = pos(m.to);
      const f = Math.max(0, Math.min(1, (now - m.t0) / (m.t1 - m.t0)));
      const x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f;
      let color = 'var(--accent)', r = 6;
      if (m.type === 'RV') color = 'var(--warn)';
      else if (m.type === 'RVR') color = m.p.grant ? 'var(--ok)' : 'var(--bad)';
      else if (m.type === 'AE') { color = 'var(--accent)'; r = m.p.entries.length ? 7 : 4; }
      else if (m.type === 'AER') { color = m.p.success ? 'var(--ok)' : 'var(--bad)'; r = 4; }
      gMsgs.appendChild(mk('circle', { cx: x, cy: y, r, fill: color, opacity: nodes[m.to].alive ? 1 : .35 }));
    });
    const leaders = nodes.filter(n => n.alive && n.state === 'leader').sort((a, b) => b.term - a.term);
    document.getElementById('rfInfo').textContent = leaders.length ? `líder: ${name(leaders[0].id)} · termo ${leaders[0].term}` : 'sem líder';
    const sig = nodes.map(n => n.log.map(e => e.term + e.cmd).join(',') + '|' + n.commit + '|' + n.alive).join(';');
    if (sig !== lastSig) {
      lastSig = sig;
      const maxLen = Math.max(8, ...nodes.map(n => n.log.length));
      document.getElementById('rfLogs').innerHTML = nodes.map((n, i) => {
        let cells = '';
        for (let k = 0; k < Math.min(maxLen, 16); k++) {
          const e = n.log[k];
          cells += e ? `<span class="e${k < n.commit ? ' c' : ''}" style="background:${termColor(e.term)}" title="índice ${k + 1}, termo ${e.term}, ${e.cmd}">${e.cmd}</span>` : `<span class="e empty">${k + 1}</span>`;
        }
        return `<div class="lrow"><b style="color:${n.alive ? 'var(--ink)' : 'var(--bad)'}">${name(i)}</b>${cells}</div>`;
      }).join('');
    }
  }

  // ---------- controles ----------
  document.getElementById('rfReq').addEventListener('click', () => {
    const leaders = nodes.filter(n => n.alive && n.state === 'leader').sort((a, b) => b.term - a.term);
    if (!leaders.length) { ev('Cliente: <b>nenhum líder agora</b>. A requisição precisa esperar a eleição terminar.'); return; }
    const L = leaders[0];
    L.log.push({ term: L.term, cmd: 'x' + (++cmd) });
    L.match[L.id] = L.log.length;
    ev(`Cliente → ${name(L.id)}: comando x${cmd}. Líder anexa no índice ${L.log.length} (termo ${L.term}) e manda AppendEntries.`);
    broadcastAE(L); L.hbAt = now + HB;
  });
  document.getElementById('rfPause').addEventListener('click', e => { running = !running; e.target.textContent = running ? 'Pausar' : 'Continuar'; });
  document.getElementById('rfSpeed').addEventListener('change', e => { speed = +e.target.value; });
  document.getElementById('rfReset').addEventListener('click', () => { reset(); render(); });

  reset(); render();
  let visible = true, last = null;
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(root);
  function loop(ts) {
    if (last == null) last = ts;
    const dt = Math.min(100, ts - last); last = ts;
    if (running && visible && !document.hidden) { step(dt * speed); render(); }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
