(() => {
(function (A) {
  const de = d3.formatLocale({ decimal: ',', thousands: '.', grouping: [3], currency: ['', ' €'] });
  A.f0 = de.format(',.0f');
  A.f1 = de.format(',.1f');
  A.fn = (v) => (v == null ? '—' : Number.isInteger(v) ? A.f0(v) : A.f1(v));
  A.eur = (v) => de.format(',.2f')(v) + '\u00a0€';
  A.col = { Kraft: '#6cb8ff', Ausdauer: '#6fe3c4', Ballsport: '#ffd166', Ski: '#c4a8ff', Klettern: '#ff9f6e', Mobility: '#9fb2d8' };
  A.catName = { Kraft: 'Kraft', Ausdauer: 'Ausdauer', Ballsport: 'Volleyball', Ski: 'Ski/Board', Klettern: 'Klettern', Mobility: 'Mobility' };
  A.reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Text-Zeichnung: setzt den Wert oder einen Strich
  A.text = (name, src, pick) => dash.draw(name, (el) => {
    const d = dash.data(src);
    el.textContent = d.status === 'ok' && d.data && d.data.length ? pick(d.data[0], d.data) : '—';
  });
  A.ready = (el, d) => { if (d.status !== 'loading') el.classList.remove('dash-skeleton'); };
  A.fail = (el, d) => {
    if (d.status === 'error') { const p = document.createElement('p'); p.className = 'ac-note'; p.textContent = 'Konnte nicht geladen werden.'; el.replaceChildren(p); return true; }
    if (d.status !== 'ok') { el.replaceChildren(); return true; }
    return false;
  };
  A.tip = (el) => {
    let t = el.querySelector(':scope > .ac-tip');
    if (!t) { t = document.createElement('div'); t.className = 'ac-tip'; el.appendChild(t); }
    return {
      show(x, y, lines) {
        t.replaceChildren(...lines.map((l, i) => { const s = document.createElement(i ? 'span' : 'b'); s.textContent = l; const w = document.createElement('div'); w.appendChild(s); return w; }));
        const w = el.clientWidth, tw = t.offsetWidth || 140;
        t.style.left = Math.max(0, Math.min(w - tw, x - tw / 2)) + 'px';
        t.style.top = Math.max(0, y - (t.offsetHeight || 50) - 10) + 'px';
        t.style.opacity = 1;
      },
      hide() { t.style.opacity = 0; },
    };
  };
  A.axisStyle = (g) => g.attr('class', 'ac-axis');
})(window.AC);

const A = window.AC;

// Kopfzeile
A.text('stand', 'einheiten', (_, rows) => { const d = A.day(rows[rows.length - 1].date); return d.getUTCDate() + '.' + (d.getUTCMonth() + 1) + '.' + d.getUTCFullYear(); });
dash.draw('topLine', (el) => {
  const d = dash.data('muskeltop');
  if (d.status !== 'ok' || !d.data.length) { el.textContent = '—'; return; }
  const m = d.data[0].muscle;
  const leg = ['Quadrizeps', 'Beinbeuger', 'Gesäß', 'Waden', 'Adduktoren', 'Abduktoren'];
  const back = ['Latissimus', 'Oberer Rücken', 'Unterer Rücken', 'Schulter hinten'];
  el.textContent = leg.includes(m) ? 'Die Beine tragen die Last.' : back.includes(m) ? 'Der Rücken trägt die Last.' : m === 'Brust' ? 'Die Brust trägt die Last.' : m.includes('Bauch') ? 'Der Rumpf trägt die Last.' : 'Oben herum wird gearbeitet.';
});
A.text('topSets', 'muskeltop', (r) => A.fn(r.sets));
A.text('topMuscle', 'muskeltop', (r) => (r.muscle === 'Gesäß' ? 'das Gesäß' : r.muscle === 'Bauch' ? 'den Bauch' : r.muscle === 'Latissimus' ? 'den Latissimus' : r.muscle === 'Quadrizeps' ? 'den Quadrizeps' : r.muscle));
A.text('subWeek', 'woche', (r) => A.f0(r.total));
A.text('subWeekLabel', 'woche', (r) => r.label);
A.text('subStronger', 'kraft', (r) => A.f0(r.stronger));
A.text('subTotal', 'kraft', (r) => A.f0(r.total));
A.text('subSki', 'skisumme', (r) => A.f0(r.pct));

// Kennzahlen
A.text('kpiWeekLabel', 'woche', (r) => r.label);
A.text('kpiWeek', 'woche', (r) => A.f0(r.total));
A.text('kpiKraft', 'woche', (r) => A.f0(r.kraft));
dash.draw('kpiDiff', (el) => {
  const d = dash.data('woche');
  if (d.status !== 'ok' || !d.data.length) { el.textContent = '—'; return; }
  const v = d.data[0].diff;
  el.textContent = (v > 0 ? '+' : v < 0 ? '−' : '±') + A.f0(Math.abs(v));
  el.className = v > 0 ? 'is-good' : v < 0 ? 'is-bad' : '';
});
A.text('kpiStronger', 'kraft', (r) => A.f0(r.stronger));
A.text('kpiTotal', 'kraft', (r) => A.f0(r.total));
A.text('kpiAvg', 'kraft', (r) => '+' + A.f0(r.avgChange) + ' %');
A.text('kpiSets', 'muskeltop', (r) => A.f0(r.total));
A.text('kpiRange', 'muskeltop', (r) => r.range);
A.text('kpiSkiDays', 'skisumme', (r) => r.days + ' Skitage');
A.text('kpiSaved', 'skisumme', (r) => A.eur(r.saved));
A.text('kpiLeft', 'skisumme', (r) => A.eur(r.left));
A.text('skiSaved', 'skisumme', (r) => A.eur(r.saved));
A.text('skiDaysLeft', 'skisumme', (r) => A.f0(r.daysLeft));

function ring(el, pct, color) {
  const s = 86, r = 36, c = 2 * Math.PI * r, p = Math.max(0, Math.min(100, pct));
  const svg = d3.select(el).selectAll('svg').data([0]).join('svg').attr('viewBox', `0 0 ${s} ${s}`).attr('width', s).attr('height', s)
    .attr('role', 'img').attr('aria-label', `${p} Prozent`);
  svg.selectAll('circle.bg').data([0]).join('circle').attr('class', 'bg').attr('cx', s / 2).attr('cy', s / 2).attr('r', r)
    .attr('fill', 'none').attr('stroke', 'rgba(255,255,255,0.10)').attr('stroke-width', 8);
  svg.selectAll('circle.fg').data([0]).join('circle').attr('class', 'fg').attr('cx', s / 2).attr('cy', s / 2).attr('r', r)
    .attr('fill', 'none').attr('stroke', color).attr('stroke-width', 8).attr('stroke-linecap', 'round')
    .attr('transform', `rotate(-90 ${s / 2} ${s / 2})`).attr('stroke-dasharray', `${(c * p) / 100} ${c}`);
  svg.selectAll('text').data([0]).join('text').attr('x', s / 2).attr('y', s / 2 + 6).attr('text-anchor', 'middle')
    .attr('fill', '#eef3ff').attr('font-size', 18).attr('font-weight', 300).text(p + ' %');
}
dash.draw('skiRing', (el) => {
  const d = dash.data('skisumme');
  if (d.status !== 'ok' || !d.data.length) { el.replaceChildren(); return; }
  ring(el, d.data[0].pct, '#c4a8ff');
});
dash.draw('skiBar', (el) => {
  const d = dash.data('skisumme');
  if (d.status !== 'ok' || !d.data.length) { el.replaceChildren(); return; }
  const f = document.createElement('div'); f.className = 'fl'; f.style.width = Math.min(100, d.data[0].pct) + '%';
  el.replaceChildren(f);
  el.setAttribute('role', 'img'); el.setAttribute('aria-label', d.data[0].pct + ' Prozent der Karte drin');
});

// Trainings pro Woche, gestapelte Balken
dash.draw('wochenChart', (el) => {
  const d = dash.data('wochen');
  A.ready(el, d);
  if (A.fail(el, d)) return;
  if (!d.data.length) { el.replaceChildren(); return; }
  const rows = d.data, W = el.clientWidth, H = 220, m = { t: 8, r: 4, b: 24, l: 22 };
  const x = d3.scaleBand().domain(rows.map((r) => r.week)).range([m.l, W - m.r]).padding(0.22);
  const y = d3.scaleLinear().domain([0, Math.max(4, d3.max(rows, (r) => r.total))]).nice().range([H - m.b, m.t]);
  const stack = d3.stack().keys(A.CATS)(rows);
  const svg = d3.select(el).selectAll('svg').data([0]).join('svg').attr('width', W).attr('height', H)
    .attr('role', 'img').attr('aria-label', 'Einheiten pro Woche seit September, gestapelt nach Sportart');
  svg.selectAll('g.yg').data([0]).join('g').attr('class', 'yg ac-grid-line').attr('transform', `translate(${m.l},0)`)
    .call(d3.axisLeft(y).ticks(4).tickSize(-(W - m.l - m.r)).tickFormat(''));
  svg.selectAll('g.ya').data([0]).join('g').attr('class', 'ya ac-axis').attr('transform', `translate(${m.l},0)`)
    .call(d3.axisLeft(y).ticks(4).tickSize(0).tickPadding(6).tickFormat(d3.format('d'))).call((g) => g.select('.domain').remove());
  const every = Math.ceil(rows.length / Math.max(2, Math.floor(W / 56)));
  svg.selectAll('g.xa').data([0]).join('g').attr('class', 'xa ac-axis').attr('transform', `translate(0,${H - m.b})`)
    .call(d3.axisBottom(x).tickSize(0).tickPadding(8).tickValues(rows.filter((_, i) => (rows.length - 1 - i) % every === 0).map((r) => r.week)).tickFormat((w) => A.dm(w)))
    .call((g) => g.select('.domain').remove());
  svg.selectAll('g.layer').data(stack, (s) => s.key).join('g').attr('class', 'layer').attr('fill', (s) => A.col[s.key])
    .selectAll('rect').data((s) => s.map((v) => ({ v, key: s.key })), (p) => p.v.data.week).join('rect')
    .attr('x', (p) => x(p.v.data.week)).attr('width', x.bandwidth())
    .attr('y', (p) => y(p.v[1])).attr('height', (p) => Math.max(0, y(p.v[0]) - y(p.v[1]))).attr('rx', 2);
  const tip = A.tip(el);
  svg.selectAll('rect.hit').data(rows, (r) => r.week).join('rect').attr('class', 'hit').attr('fill', 'transparent')
    .attr('x', (r) => x(r.week) - (x.step() - x.bandwidth()) / 2).attr('width', x.step()).attr('y', m.t).attr('height', H - m.t - m.b)
    .on('pointerenter pointermove', function (ev, r) {
      const [px] = d3.pointer(ev, el);
      const parts = A.CATS.filter((k) => r[k]).map((k) => A.catName[k] + ': ' + r[k]);
      tip.show(px, y(r.total), ['Woche ab ' + r.label + ' · ' + r.total + (r.total === 1 ? ' Einheit' : ' Einheiten'), ...(parts.length ? parts : ['kein Training'])]);
    })
    .on('pointerleave', () => tip.hide());
});

// Sportarten der letzten 90 Tage als Ring
dash.draw('splitChart', (el) => {
  const d = dash.data('split');
  A.ready(el, d);
  if (A.fail(el, d)) return;
  if (!d.data.length) { el.replaceChildren(); return; }
  const rows = d.data, total = d3.sum(rows, (r) => r.n), W = el.clientWidth, H = 220, R = Math.min(H, W * 0.5) / 2 - 6;
  const svg = d3.select(el).selectAll('svg').data([0]).join('svg').attr('width', W).attr('height', H)
    .attr('role', 'img').attr('aria-label', 'Anteil der Sportarten an allen Einheiten der letzten 90 Tage');
  const g = svg.selectAll('g.pie').data([0]).join('g').attr('class', 'pie').attr('transform', `translate(${R + 6},${H / 2})`);
  const arcs = d3.pie().sort(null).value((r) => r.n)(rows);
  const arc = d3.arc().innerRadius(R * 0.68).outerRadius(R).cornerRadius(3).padAngle(0.02);
  const tip = A.tip(el);
  g.selectAll('path').data(arcs, (a) => a.data.category).join('path').attr('d', arc).attr('fill', (a) => A.col[a.data.category])
    .on('pointerenter pointermove', (ev, a) => { const [px, py] = d3.pointer(ev, el); tip.show(px, py, [A.catName[a.data.category], a.data.n + ' von ' + total + ' Einheiten']); })
    .on('pointerleave', () => tip.hide());
  g.selectAll('text.c1').data([0]).join('text').attr('class', 'c1').attr('text-anchor', 'middle').attr('y', 4).attr('fill', '#eef3ff').attr('font-size', 26).attr('font-weight', 300).text(total);
  g.selectAll('text.c2').data([0]).join('text').attr('class', 'c2').attr('text-anchor', 'middle').attr('y', 22).attr('fill', 'rgba(220,230,255,0.6)').attr('font-size', 11).text('Einheiten');
  const lx = R * 2 + 22, lh = 22, ly = H / 2 - (rows.length * lh) / 2 + 11;
  const lg = svg.selectAll('g.lg').data(rows, (r) => r.category).join('g').attr('class', 'lg').attr('transform', (_, i) => `translate(${lx},${ly + i * lh})`);
  lg.selectAll('rect').data((r) => [r]).join('rect').attr('y', -9).attr('width', 10).attr('height', 10).attr('rx', 3).attr('fill', (r) => A.col[r.category]);
  lg.selectAll('text.n').data((r) => [r]).join('text').attr('class', 'n').attr('x', 16).attr('fill', 'rgba(220,230,255,0.75)').attr('font-size', 12).text((r) => A.catName[r.category]);
  lg.selectAll('text.v').data((r) => [r]).join('text').attr('class', 'v').attr('x', W - lx - 2).attr('text-anchor', 'end').attr('fill', '#eef3ff').attr('font-size', 12)
    .text((r) => Math.round((r.n / total) * 100) + ' %');
});

})();
