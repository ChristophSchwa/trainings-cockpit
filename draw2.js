(() => {
const A = window.AC;
A.whereVal = (s) => String(s).replace(/%/g, '%25').replace(/&/g, '%26').replace(/=/g, '%3D');

// ---------- Muskelkarte ----------
const FIG = {
  silhouette: 'M100,58 L108,58 L110,66 C122,68 134,70 146,74 C160,78 168,90 168,106 C168,120 166,134 166,148 C170,168 174,192 176,214 C178,226 180,238 178,250 C176,262 168,262 166,252 C162,236 158,218 154,200 C150,186 148,170 148,156 L144,140 C142,158 140,178 140,196 C146,210 150,232 150,256 C150,286 146,312 142,332 C142,356 140,384 136,410 C138,420 140,428 136,432 L116,432 C114,424 116,416 118,408 C114,384 112,356 114,334 C110,310 106,282 106,256 L103,238 L100,238 Z',
  front: [
    ['Schulter vorne', 'M126,74 C140,72 154,80 158,96 C152,100 144,98 138,94 C132,88 128,82 126,74 Z'],
    ['Schulter seitlich', 'M150,78 C162,82 168,94 166,110 C162,106 159,100 157,94 Z'],
    ['Brust', 'M102,80 C118,76 134,80 140,94 C142,106 136,116 124,119 C112,121 104,117 102,109 Z'],
    ['Bizeps', 'M147,112 C157,115 162,128 162,145 C160,156 153,158 149,149 C145,137 143,124 147,112 Z'],
    ['Unterarme', 'M151,166 C162,171 168,188 170,208 C171,222 165,227 160,218 C154,204 150,185 151,166 Z'],
    ['Seitliche Bauchmuskeln', 'M117,128 C129,132 135,148 135,167 C133,184 126,195 118,199 Z'],
    ['Abduktoren', 'M134,204 C143,209 147,222 145,238 C141,243 136,240 134,230 Z'],
    ['Quadrizeps', 'M109,214 C123,207 140,215 144,241 C148,270 144,300 136,318 C128,326 117,324 113,314 C107,290 105,250 109,214 Z'],
    ['Adduktoren', 'M101,216 C106,218 108,228 108,242 C108,262 106,280 103,290 C101,270 101,242 101,216 Z'],
    ['Waden', 'M119,342 C128,340 134,356 134,380 C134,400 128,412 123,412 C119,398 117,370 119,342 Z'],
  ],
  frontCenter: [['Bauch', 'M88,124 L112,124 L114,192 C110,204 90,204 86,192 Z']],
  back: [
    ['Schulter hinten', 'M138,78 C152,78 164,88 166,104 C158,104 148,100 140,94 Z'],
    ['Latissimus', 'M106,116 C122,106 138,98 144,104 C146,124 142,150 132,170 C122,178 112,180 104,176 Z'],
    ['Trizeps', 'M147,108 C158,111 166,126 166,145 C164,156 156,158 150,150 C146,136 144,122 147,108 Z'],
    ['Unterarme', 'M151,166 C162,171 168,188 170,208 C171,222 165,227 160,218 C154,204 150,185 151,166 Z'],
    ['Gesäß', 'M101,208 C115,202 136,204 142,220 C146,236 140,250 126,252 C112,254 102,246 101,236 Z'],
    ['Beinbeuger', 'M108,258 C122,252 140,258 144,276 C146,298 142,318 134,330 C126,334 116,330 112,320 C106,300 104,276 108,258 Z'],
    ['Waden', 'M116,340 C128,336 138,350 138,372 C138,392 130,404 124,404 C116,404 112,388 112,370 C112,354 112,344 116,340 Z'],
  ],
  backCenter: [
    ['Oberer Rücken', 'M100,62 L110,64 C120,68 130,72 136,78 C132,92 120,104 108,112 L100,115 L92,112 C80,104 68,92 64,78 C70,72 80,68 90,64 Z'],
    ['Unterer Rücken', 'M86,178 C94,180 106,180 114,178 C118,190 116,200 110,206 L90,206 C84,200 82,190 86,178 Z'],
  ],
};
dash.draw('koerper', (el) => {
  const d = dash.data('muskeln28');
  A.ready(el, d);
  if (A.fail(el, d)) return;
  const val = new Map(d.data.map((r) => [r.muscle, r.sets]));
  const max = Math.max(1, d3.max(d.data, (r) => r.sets));
  const scale = d3.scaleLinear().domain([0.5, max / 2, max]).range(['#2c4683', '#f3c969', '#ff5f8f']).interpolate(d3.interpolateRgb).clamp(true);
  const fill = (m) => ((val.get(m) || 0) > 0 ? scale(val.get(m)) : 'rgba(120,150,230,0.20)');
  const tip = A.tip(el);
  const figs = d3.select(el).selectAll('div.ac-fig').data(['front', 'back']).join('div').attr('class', 'ac-fig');
  figs.each(function (side) {
    const svg = d3.select(this).selectAll('svg').data([0]).join('svg').attr('viewBox', '0 0 200 440').attr('width', '100%')
      .attr('role', 'img').attr('aria-label', side === 'front' ? 'Körper von vorne, eingefärbt nach harten Sätzen je Muskel' : 'Körper von hinten, eingefärbt nach harten Sätzen je Muskel');
    const base = svg.selectAll('g.base').data([0]).join('g').attr('class', 'base');
    base.selectAll('ellipse').data([0]).join('ellipse').attr('class', 'ac-skin').attr('cx', 100).attr('cy', 32).attr('rx', 19).attr('ry', 24);
    base.selectAll('path.r').data([0]).join('path').attr('class', 'ac-skin r').attr('d', FIG.silhouette);
    base.selectAll('path.l').data([0]).join('path').attr('class', 'ac-skin l').attr('d', FIG.silhouette).attr('transform', 'translate(200,0) scale(-1,1)');
    const parts = [];
    for (const [m, p] of FIG[side]) { parts.push({ m, p, k: m + 'r', t: null }); parts.push({ m, p, k: m + 'l', t: 'translate(200,0) scale(-1,1)' }); }
    for (const [m, p] of FIG[side + 'Center']) parts.push({ m, p, k: m + 'c', t: null });
    svg.selectAll('path.ac-muscle').data(parts, (x) => x.k).join('path').attr('class', 'ac-muscle').attr('d', (x) => x.p)
      .attr('transform', (x) => x.t).attr('fill', (x) => fill(x.m))
      .on('pointerenter pointermove', (ev, x) => { const [px, py] = d3.pointer(ev, el); tip.show(px, py, [x.m, A.fn(val.get(x.m) || 0) + ' harte Sätze']); })
      .on('pointerleave', () => tip.hide());
    if (side === 'front') {
      svg.selectAll('path.abs').data([0]).join('path').attr('class', 'abs').attr('fill', 'none').attr('stroke', 'rgba(10,16,40,0.55)').attr('stroke-width', 1.2)
        .attr('d', 'M100,126 L100,198 M88,148 L112,148 M88,170 L113,170');
    }
  });
});

dash.draw('muskelListe', (el) => {
  const d = dash.data('muskeln28');
  A.ready(el, d);
  if (A.fail(el, d)) return;
  const max = Math.max(1, d3.max(d.data, (r) => r.sets));
  const scale = d3.scaleLinear().domain([0.5, max / 2, max]).range(['#2c4683', '#f3c969', '#ff5f8f']).interpolate(d3.interpolateRgb).clamp(true);
  d3.select(el).selectAll('li').data(d.data, (r) => r.muscle).join((enter) => {
    const li = enter.append('li');
    li.append('span').attr('class', 'nm');
    li.append('span').attr('class', 'tr').append('span').attr('class', 'fl').style('display', 'block');
    li.append('span').attr('class', 'vl');
    return li;
  }).attr('class', (r) => (r.sets ? '' : 'is-zero'))
    .call((li) => li.select('.nm').text((r) => r.muscle))
    .call((li) => li.select('.fl').style('width', (r) => (r.sets / max) * 100 + '%').style('background', (r) => (r.sets ? scale(r.sets) : 'transparent')))
    .call((li) => li.select('.vl').text((r) => A.fn(r.sets))
      .attr('data-source', 'muskeln28').attr('data-field', 'sets').attr('data-where', (r) => 'muscle=' + A.whereVal(r.muscle)));
});

// ---------- Geschätztes Maximum ----------
A.lift = A.lift || null;
const liftRows = () => { const d = dash.data('bestwerte'); return d.status === 'ok' ? d.data : []; };
const currentLift = () => {
  const rows = liftRows();
  if (!rows.length) return null;
  if (!A.lift || !rows.some((r) => r.exercise === A.lift)) A.lift = rows.some((r) => r.exercise === 'Beinpresse') ? 'Beinpresse' : rows[0].exercise;
  return rows.find((r) => r.exercise === A.lift);
};
dash.draw('liftSelect', (sel) => {
  const rows = [...liftRows()].sort((a, b) => (a.exercise < b.exercise ? -1 : 1));
  const cur = currentLift();
  sel.replaceChildren(...rows.map((r) => new Option(r.exercise, r.exercise)));
  if (cur) sel.value = cur.exercise;
  sel.onchange = () => { A.lift = sel.value; ['liftBest', 'liftChange', 'liftChart'].forEach((n) => dash.draw(n)); };
});
dash.draw('liftBest', (el) => {
  const r = currentLift();
  if (!r) { el.textContent = '—'; return; }
  el.textContent = A.fn(r.best);
  el.setAttribute('data-where', 'exercise=' + A.whereVal(r.exercise));
});
dash.draw('liftChange', (el) => {
  const r = currentLift();
  if (!r) { el.textContent = '—'; return; }
  el.textContent = (r.change >= 0 ? '+' : '−') + A.f0(Math.abs(r.change)) + ' % seit ' + A.dm(r.firstDate);
  el.className = 'ac-chg' + (r.change < 0 ? ' is-down' : '');
  el.setAttribute('data-where', 'exercise=' + A.whereVal(r.exercise));
});
dash.draw('liftChart', (el) => {
  const d = dash.data('maxima');
  A.ready(el, d);
  if (A.fail(el, d)) return;
  if (!d.data.length) { el.replaceChildren(); return; }
  const cur = currentLift();
  const rows = cur ? d.data.filter((r) => r.exercise === cur.exercise) : [];
  if (!rows.length) { el.replaceChildren(); return; }
  const W = el.clientWidth, H = 240, m = { t: 14, r: 12, b: 24, l: 36 };
  const x = d3.scaleUtc().domain(d3.extent(rows, (r) => A.day(r.date))).range([m.l, W - m.r]);
  if (rows.length === 1) x.domain([A.day(A.addDays(rows[0].date, -3)), A.day(A.addDays(rows[0].date, 3))]);
  const [lo, hi] = d3.extent(rows, (r) => r.e1rm), pad = Math.max(2, (hi - lo) * 0.2);
  const y = d3.scaleLinear().domain([lo - pad, hi + pad]).nice().range([H - m.b, m.t]);
  const svg = d3.select(el).selectAll('svg').data([0]).join('svg').attr('width', W).attr('height', H)
    .attr('role', 'img').attr('aria-label', 'Verlauf des geschätzten Maximums für ' + cur.exercise);
  svg.selectAll('g.yg').data([0]).join('g').attr('class', 'yg ac-grid-line').attr('transform', `translate(${m.l},0)`)
    .call(d3.axisLeft(y).ticks(4).tickSize(-(W - m.l - m.r)).tickFormat(''));
  svg.selectAll('g.ya').data([0]).join('g').attr('class', 'ya ac-axis').attr('transform', `translate(${m.l},0)`)
    .call(d3.axisLeft(y).ticks(4).tickSize(0).tickPadding(6).tickFormat((v) => A.f0(v))).call((g) => g.select('.domain').remove());
  svg.selectAll('g.xa').data([0]).join('g').attr('class', 'xa ac-axis').attr('transform', `translate(0,${H - m.b})`)
    .call(d3.axisBottom(x).tickValues((() => { const n = Math.max(2, Math.min(rows.length, Math.floor(W / 70))), t = rows.map((r) => A.day(r.date)); return d3.range(n).map((i) => t[Math.round((i * (t.length - 1)) / (n - 1))]); })()).tickSize(0).tickPadding(8).tickFormat((t) => t.getUTCDate() + '.' + (t.getUTCMonth() + 1) + '.'))
    .call((g) => g.select('.domain').remove());
  const area = d3.area().x((r) => x(A.day(r.date))).y0(H - m.b).y1((r) => y(r.e1rm));
  const line = d3.line().x((r) => x(A.day(r.date))).y((r) => y(r.e1rm));
  let defs = svg.selectAll('defs').data([0]).join('defs');
  const gr = defs.selectAll('linearGradient').data([0]).join('linearGradient').attr('id', 'acLiftFill').attr('x1', 0).attr('x2', 0).attr('y1', 0).attr('y2', 1);
  gr.selectAll('stop').data([['0%', 0.35], ['100%', 0]]).join('stop').attr('offset', (s) => s[0]).attr('stop-color', '#7cc4ff').attr('stop-opacity', (s) => s[1]);
  svg.selectAll('path.area').data([rows]).join('path').attr('class', 'area').attr('fill', 'url(#acLiftFill)').attr('d', area);
  svg.selectAll('path.line').data([rows]).join('path').attr('class', 'line').attr('fill', 'none').attr('stroke', '#7cc4ff').attr('stroke-width', 2.2).attr('d', line);
  const tip = A.tip(el);
  svg.selectAll('circle.pt').data(rows, (r) => r.date).join('circle').attr('class', 'pt').attr('r', 4.5)
    .attr('cx', (r) => x(A.day(r.date))).attr('cy', (r) => y(r.e1rm))
    .attr('fill', (r) => (r.e1rm === hi ? '#ffffff' : '#0b1430')).attr('stroke', '#7cc4ff').attr('stroke-width', 2);
  svg.selectAll('rect.hit').data([0]).join('rect').attr('class', 'hit').attr('fill', 'transparent').attr('x', m.l).attr('y', m.t).attr('width', W - m.l - m.r).attr('height', H - m.t - m.b)
    .on('pointerenter pointermove', (ev) => {
      const [px] = d3.pointer(ev, el), t = x.invert(px);
      const r = rows.reduce((a, b) => (Math.abs(A.day(b.date) - t) < Math.abs(A.day(a.date) - t) ? b : a));
      tip.show(x(A.day(r.date)), y(r.e1rm), [A.dm(r.date) + ': ' + A.f1(r.e1rm) + ' kg', 'bester Satz ' + r.reps + ' × ' + A.fn(r.kg) + ' kg']);
    })
    .on('pointerleave', () => tip.hide());
});

dash.draw('bestTable', (tb) => {
  const d = dash.data('bestwerte');
  if (d.status !== 'ok') { tb.replaceChildren(); return; }
  tb.replaceChildren(...d.data.map((r) => {
    const tr = document.createElement('tr');
    tr.setAttribute('data-key', A.whereVal(r.exercise));
    const cells = [r.exercise, A.f1(r.first), A.f1(r.best), (r.change > 0 ? '+' : r.change < 0 ? '−' : '±') + A.f0(Math.abs(r.change)) + ' %'];
    cells.forEach((c, i) => { const td = document.createElement('td'); td.textContent = c; if (i === 3) td.className = r.change > 0 ? 'is-good' : r.change < 0 ? 'is-bad' : ''; tr.appendChild(td); });
    return tr;
  }));
});

// ---------- Kalender ----------
const MONATE = ['Jänner', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const calMonth = () => {
  const d = dash.data('einheiten');
  if (!A.month && d.status === 'ok') { const n = new Date(); A.month = n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0'); }
  return A.month;
};
dash.draw('kalTitel', (el) => {
  const mo = calMonth();
  el.textContent = mo ? MONATE[+mo.slice(5, 7) - 1] + ' ' + mo.slice(0, 4) : '—';
});
dash.draw('kalender', (el) => {
  const d = dash.data('einheiten');
  A.ready(el, d);
  if (A.fail(el, d)) return;
  const mo = calMonth(), first = mo + '-01', start = A.monday(first);
  const by = d3.group(d.data, (e) => e.date);
  const last = A.iso(new Date(Date.UTC(+mo.slice(0, 4), +mo.slice(5, 7), 0)));
  const end = A.addDays(A.monday(last), 6), days = [];
  for (let s = start; s <= end; s = A.addDays(s, 1)) days.push(s);
  const today = A.iso(new Date(Date.now() - new Date().getTimezoneOffset() * 60000));
  el.replaceChildren(...days.map((s) => {
    const c = document.createElement('div');
    c.className = 'day' + (s.slice(0, 7) !== mo ? ' is-out' : '') + (s === today ? ' is-today' : '');
    if (s.slice(0, 7) === mo) {
      const n = document.createElement('span'); n.className = 'num'; n.textContent = +s.slice(8, 10); c.appendChild(n);
      for (const e of by.get(s) || []) {
        const ch = document.createElement('a'); ch.className = 'chip'; ch.style.background = A.col[e.category];
        if (e.id) ch.href = '#trainings/' + e.id;
        ch.textContent = e.category === 'Ski' ? e.label.replace('Ski · ', '') : e.label;
        ch.setAttribute('data-source', 'einheiten'); ch.setAttribute('data-field', 'label');
        c.appendChild(ch);
      }
      // Termine aus dem Planer (ohne Feiertage; die stehen klein neben dem Datum)
      const P = window.PL ? window.PL.items().filter((it) => window.PL.onDay(it, s)) : [];
      const hol = P.find((it) => it.kind === 'feiertag');
      if (hol) { c.classList.add('is-hol'); const h = document.createElement('span'); h.className = 'hol'; h.textContent = hol.title; c.appendChild(h); }
      const ev = P.filter((it) => it.kind !== 'feiertag' && !(it.group === 'todo' && it.done));
      const box = document.createElement('div'); box.className = 'pl-calitems';
      ev.slice(0, 3).forEach((it) => {
        const t = document.createElement('a'); t.className = 'pl-calitem'; t.href = '#planer';
        t.style.setProperty('--c', (window.PL.KIND[it.kind] || window.PL.KIND.termin).c);
        t.textContent = (it.start && it.date === s ? it.start + ' ' : '') + (it.lv ? it.lv + ' ' : '') + it.title;
        t.title = it.title;
        box.appendChild(t);
      });
      if (ev.length > 3) { const m = document.createElement('a'); m.className = 'pl-calmore'; m.href = '#planer'; m.textContent = '+' + (ev.length - 3); m.title = (ev.length - 3) + ' weitere'; box.appendChild(m); }
      if (box.children.length) c.appendChild(box);
    }
    return c;
  }));
});

// ---------- Nächstes Training ----------
A.text('planDay', 'naechstes', (r) => (r.day === 'Beine' ? 'Leg Day' : r.day + '-Day'));
A.text('planAfter', 'naechstes', (r) => r.after);
dash.draw('plan', (el) => {
  const d = dash.data('naechstes');
  A.ready(el, d);
  if (A.fail(el, d)) return;
  el.replaceChildren(...d.data.map((r) => {
    const li = document.createElement('li');
    const w = document.createElement('span'); w.className = 'wt'; w.textContent = r.weight;
    w.setAttribute('data-source', 'naechstes'); w.setAttribute('data-field', 'weight'); w.setAttribute('data-where', 'exercise=' + A.whereVal(r.exercise));
    const t = document.createElement('span'); t.className = 'ex'; t.textContent = r.exercise;
    const g = document.createElement('span'); g.className = 'gl'; g.textContent = 'Ziel ' + r.goal + (r.note ? ' · ' + r.note : '');
    t.appendChild(g); li.append(w, t);
    return li;
  }));
});

// ---------- Erholung ----------
A.text('recHrvDate', 'erholung', (r) => r.hrvDate);
A.text('recSleepDate', 'erholung', (r) => r.sleepDate);
A.text('recHrv', 'erholung', (r) => A.f0(r.hrvWeekly));
A.text('recBand', 'erholung', (r) => r.band);
A.text('recRhr', 'erholung', (r) => A.f0(r.rhrAvg));
A.text('recRhrSep', 'erholung', (r) => A.f0(r.rhrSep));
A.text('recSleep', 'erholung', (r) => A.f1(r.sleepAvg));
A.text('recScore', 'erholung', (r) => A.f0(r.scoreAvg));

function timeAxes(svg, x, y, W, H, m, yfmt) {
  svg.selectAll('g.yg').data([0]).join('g').attr('class', 'yg ac-grid-line').attr('transform', `translate(${m.l},0)`)
    .call(d3.axisLeft(y).ticks(4).tickSize(-(W - m.l - m.r)).tickFormat(''));
  svg.selectAll('g.ya').data([0]).join('g').attr('class', 'ya ac-axis').attr('transform', `translate(${m.l},0)`)
    .call(d3.axisLeft(y).ticks(4).tickSize(0).tickPadding(6).tickFormat(yfmt)).call((g) => g.select('.domain').remove());
  svg.selectAll('g.xa').data([0]).join('g').attr('class', 'xa ac-axis').attr('transform', `translate(0,${H - m.b})`)
    .call(d3.axisBottom(x).ticks(Math.max(2, Math.floor(W / 80))).tickSize(0).tickPadding(8).tickFormat((t) => t.getUTCDate() + '.' + (t.getUTCMonth() + 1) + '.'))
    .call((g) => g.select('.domain').remove());
}
function nearest(rows, x, px) { const t = x.invert(px); return rows.reduce((a, b) => (Math.abs(A.day(b.date) - t) < Math.abs(A.day(a.date) - t) ? b : a)); }

dash.draw('hrvChart', (el) => {
  const d = dash.data('hrvAlle');
  A.ready(el, d);
  if (A.fail(el, d)) return;
  if (!d.data.length) { el.replaceChildren(); return; }
  const rows = d.data, W = el.clientWidth, H = 220, m = { t: 10, r: 8, b: 24, l: 30 };
  const x = d3.scaleUtc().domain(d3.extent(rows, (r) => A.day(r.date))).range([m.l, W - m.r]);
  const y = d3.scaleLinear().domain([0, 100]).range([H - m.b, m.t]);
  const svg = d3.select(el).selectAll('svg').data([0]).join('svg').attr('width', W).attr('height', H)
    .attr('role', 'img').attr('aria-label', 'HRV pro Nacht mit 7-Tage-Schnitt und Normalbereich, September bis Dezember');
  timeAxes(svg, x, y, W, H, m, (v) => v);
  const band = rows.filter((r) => r.balancedLow != null);
  svg.selectAll('path.band').data([band]).join('path').attr('class', 'band').attr('fill', 'rgba(111,227,161,0.16)')
    .attr('d', d3.area().x((r) => x(A.day(r.date))).y0((r) => y(r.balancedLow)).y1((r) => y(r.balancedHigh)));
  const wk = rows.filter((r) => r.hrvWeekly != null);
  svg.selectAll('path.wk').data([wk]).join('path').attr('class', 'wk').attr('fill', 'none').attr('stroke', '#ffffff').attr('stroke-width', 2)
    .attr('d', d3.line().x((r) => x(A.day(r.date))).y((r) => y(r.hrvWeekly)));
  const nt = rows.filter((r) => r.hrv != null);
  svg.selectAll('circle.n').data(nt, (r) => r.date).join('circle').attr('class', 'n').attr('r', 2.6)
    .attr('cx', (r) => x(A.day(r.date))).attr('cy', (r) => y(r.hrv)).attr('fill', (r) => (r.hrv < r.balancedLow ? '#ff8a8a' : '#8fd3ff'));
  const tip = A.tip(el);
  svg.selectAll('rect.hit').data([0]).join('rect').attr('class', 'hit').attr('fill', 'transparent').attr('x', m.l).attr('y', m.t).attr('width', W - m.l - m.r).attr('height', H - m.t - m.b)
    .on('pointerenter pointermove', (ev) => {
      const r = nearest(rows, x, d3.pointer(ev, el)[0]);
      tip.show(x(A.day(r.date)), y(r.hrv ?? r.hrvWeekly ?? 50), [A.dm(r.date) + ': ' + (r.hrv != null ? r.hrv + ' ms' : 'keine Messung'), '7-Tage-Schnitt ' + (r.hrvWeekly ?? '—') + ' ms', 'normal ' + r.balancedLow + '–' + r.balancedHigh + ' ms']);
    })
    .on('pointerleave', () => tip.hide());
});

dash.draw('rhrChart', (el) => {
  const d = dash.data('rhr');
  A.ready(el, d);
  if (A.fail(el, d)) return;
  if (!d.data.length) { el.replaceChildren(); return; }
  const rows = d.data, W = el.clientWidth, H = 220, m = { t: 10, r: 8, b: 24, l: 30 };
  const x = d3.scaleUtc().domain(d3.extent(rows, (r) => A.day(r.date))).range([m.l, W - m.r]);
  const y = d3.scaleLinear().domain([d3.min(rows, (r) => r.restingHr) - 4, d3.max(rows, (r) => r.restingHr) + 4]).nice().range([H - m.b, m.t]);
  const svg = d3.select(el).selectAll('svg').data([0]).join('svg').attr('width', W).attr('height', H)
    .attr('role', 'img').attr('aria-label', 'Ruhepuls pro Tag, September bis November');
  timeAxes(svg, x, y, W, H, m, (v) => v);
  svg.selectAll('path.l').data([rows]).join('path').attr('class', 'l').attr('fill', 'none').attr('stroke', '#ff9fb8').attr('stroke-width', 1.8)
    .attr('d', d3.line().x((r) => x(A.day(r.date))).y((r) => y(r.restingHr)));
  const tip = A.tip(el);
  svg.selectAll('rect.hit').data([0]).join('rect').attr('class', 'hit').attr('fill', 'transparent').attr('x', m.l).attr('y', m.t).attr('width', W - m.l - m.r).attr('height', H - m.t - m.b)
    .on('pointerenter pointermove', (ev) => { const r = nearest(rows, x, d3.pointer(ev, el)[0]); tip.show(x(A.day(r.date)), y(r.restingHr), [A.dm(r.date), r.restingHr + ' bpm']); })
    .on('pointerleave', () => tip.hide());
});

dash.draw('schlafChart', (el) => {
  const d = dash.data('sleep');
  A.ready(el, d);
  if (A.fail(el, d)) return;
  if (!d.data.length) { el.replaceChildren(); return; }
  const rows = d.data, W = el.clientWidth, H = 200, m = { t: 10, r: 8, b: 24, l: 30 };
  const t0 = A.day(rows[0].date), t1 = A.day(A.addDays(rows[rows.length - 1].date, 1));
  const x = d3.scaleUtc().domain([t0, t1]).range([m.l, W - m.r]);
  const y = d3.scaleLinear().domain([0, Math.max(10, d3.max(rows, (r) => r.sleepHours))]).nice().range([H - m.b, m.t]);
  const c = d3.scaleLinear().domain([30, 65, 90]).range(['#ff8a8a', '#ffd166', '#6fe3a1']).clamp(true);
  const svg = d3.select(el).selectAll('svg').data([0]).join('svg').attr('width', W).attr('height', H)
    .attr('role', 'img').attr('aria-label', 'Schlafdauer pro Nacht, eingefärbt nach Schlafscore');
  timeAxes(svg, x, y, W, H, m, (v) => v + ' h');
  const bw = Math.max(1.5, (W - m.l - m.r) / ((t1 - t0) / 864e5) - 1.5);
  svg.selectAll('rect.b').data(rows, (r) => r.date).join('rect').attr('class', 'b').attr('rx', 1.5)
    .attr('x', (r) => x(A.day(r.date))).attr('width', bw).attr('y', (r) => y(r.sleepHours)).attr('height', (r) => y(0) - y(r.sleepHours)).attr('fill', (r) => c(r.score));
  svg.selectAll('line.g8').data([8]).join('line').attr('class', 'g8').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(8)).attr('y2', y(8))
    .attr('stroke', 'rgba(255,255,255,0.35)').attr('stroke-dasharray', '4 4');
  const tip = A.tip(el);
  svg.selectAll('rect.hit').data([0]).join('rect').attr('class', 'hit').attr('fill', 'transparent').attr('x', m.l).attr('y', m.t).attr('width', W - m.l - m.r).attr('height', H - m.t - m.b)
    .on('pointerenter pointermove', (ev) => { const r = nearest(rows, x, d3.pointer(ev, el)[0]); tip.show(x(A.day(r.date)), y(r.sleepHours), [A.dm(r.date) + ': ' + A.f1(r.sleepHours) + ' h', 'Score ' + r.score + ' · ' + r.bedtime + '–' + r.wake]); })
    .on('pointerleave', () => tip.hide());
});

// ---------- Skitage ----------
dash.draw('skiTable', (tb) => {
  const d = dash.data('ski');
  if (d.status !== 'ok') { tb.replaceChildren(); return; }
  tb.replaceChildren(...d.data.map((r) => {
    const tr = document.createElement('tr');
    tr.setAttribute('data-key', r.date);
    [A.dm(r.date), r.resort, r.hoursOnMountain != null ? A.fn(r.hoursOnMountain) : '—', A.eur(r.ticketEur)].forEach((v) => { const td = document.createElement('td'); td.textContent = v; tr.appendChild(td); });
    return tr;
  }));
});

})();
