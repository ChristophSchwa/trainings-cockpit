// Seite „Trainings“: Liste aller Einheiten und Detailansicht mit allen Sätzen
(() => {
  const A = window.AC;
  const WT = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  const MON = ['Jänner', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const kg = (v) => (v == null ? '—' : A.fn(v) + '\u00a0kg');
  const dur = (m) => (m == null ? null : m >= 60 ? Math.floor(m / 60) + '\u00a0h' + (m % 60 ? ' ' + (m % 60) + '\u00a0min' : '') : m + '\u00a0min');
  const longDate = (s) => { const d = A.day(s); return WT[d.getUTCDay()] + ', ' + d.getUTCDate() + '. ' + MON[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); };
  const shortDay = (s) => WT[A.day(s).getUTCDay()].slice(0, 2);
  const catName = (c) => A.catName[c] || c;
  // Filter- und Sortierzustand, im Browser gemerkt
  const DEF = { cat: 'alle', split: '', tags: [], ex: '', range: 'all', sort: 'date', dir: 'desc' };
  const load = () => { try { return { ...DEF, ...JSON.parse(localStorage.getItem('tc-trfilter') || '{}') }; } catch (e) { return { ...DEF }; } };
  const F = (A.trf = A.trf || load());
  const save = () => { try { localStorage.setItem('tc-trfilter', JSON.stringify(F)); } catch (e) { /* egal */ } };
  const rows = () => { const d = dash.data('trainings'); return d.status === 'ok' ? d.data : []; };

  // Extras: Name, Farbe und Filtergruppe
  const TAG = { Core: '#ff9a85', Plyo: '#ffc94d', Handstand: '#cdb0ff', Mobility: '#5fe3b9', Cardio: '#6fd6ff' };
  const kind = (g) => (g.startsWith('Mobility') ? 'Mobility' : g.startsWith('Laufband') ? 'Cardio' : g);
  const tagEl = (g) => { const s = el('span', 'ac-tag', g); s.style.setProperty('--c', TAG[kind(g)] || '#d5ddef'); return s; };
  A.tagEl = tagEl;

  const METRIC = {
    sets: { name: 'Sätzen', fmt: (v) => A.f0(v), unit: 'Sätze' },
    volumeKg: { name: 'Volumen', fmt: (v) => A.f0(v), unit: 'kg' },
    reps: { name: 'Wiederholungen', fmt: (v) => A.f0(v), unit: 'Wdh.' },
    exercises: { name: 'Übungen', fmt: (v) => A.f0(v), unit: 'Übungen' },
    durationMin: { name: 'Dauer', fmt: (v) => (v >= 60 ? Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0') : String(v)), unit: (v) => (v >= 60 ? 'h' : 'min') },
  };
  const metricOf = (t, k) => { const v = t[k]; return k === 'durationMin' ? (v || null) : (t.sets ? v : null); };

  const today = () => { const n = new Date(); return n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0'); };
  const daysAgo = (n) => { const d = A.day(today()); d.setUTCDate(d.getUTCDate() - n + 1); return d.toISOString().slice(0, 10); };
  const inRange = (t) => {
    if (F.range === 'all') return true;
    if (F.range.startsWith('m:')) return t.date.startsWith(F.range.slice(2));
    return t.date >= daysAgo(Number(F.range));
  };
  const matches = (t) => (F.cat === 'alle' || t.category === F.cat)
    && (!F.split || t.split === F.split)
    && (!F.tags.length || F.tags.some((k) => (t.tags || []).some((g) => kind(g) === k)))
    && (!F.ex || (t.exList || []).includes(F.ex))
    && inRange(t);
  const active = () => F.cat !== 'alle' || F.split || F.tags.length || F.ex || F.range !== 'all' || F.sort !== 'date' || F.dir !== 'desc';

  const setText = (sel, s) => { const e = document.querySelector(sel); if (e) e.textContent = s; };
  const syncBar = () => {
    const press = (attr, on) => document.querySelectorAll('[' + attr + ']').forEach((b) => b.setAttribute('aria-pressed', String(on(b.getAttribute(attr)))));
    press('data-trcat', (v) => v === F.cat);
    press('data-trsplit', (v) => v === F.split);
    press('data-trtag', (v) => F.tags.includes(v));
    const r = rows();
    // Übungen und Monate aus den Daten
    const exSel = document.querySelector('[data-trsel="ex"]');
    if (exSel && r.length && exSel.options.length < 2) {
      const n = new Map();
      for (const t of r) for (const x of t.exList || []) n.set(x, (n.get(x) || 0) + 1);
      for (const x of [...n.keys()].sort((p, q) => p.localeCompare(q, 'de'))) exSel.append(new Option(x + ' (' + n.get(x) + ')', x));
    }
    const rgSel = document.querySelector('[data-trsel="range"]');
    if (rgSel && r.length && !rgSel.querySelector('[value^="m:"]')) {
      const g = document.createElement('optgroup'); g.label = 'Monat';
      for (const m of [...new Set(r.map((t) => t.date.slice(0, 7)))]) g.append(new Option(MON[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4), 'm:' + m));
      rgSel.append(g);
    }
    for (const [k, s] of [['ex', exSel], ['range', rgSel], ['sort', document.querySelector('[data-trsel="sort"]')]]) {
      if (!s) continue;
      if ([...s.options].some((o) => o.value === F[k])) s.value = F[k]; else { F[k] = DEF[k]; s.value = DEF[k]; }
    }
    setText('[data-trdir]', F.sort === 'date' ? (F.dir === 'desc' ? 'Neueste zuerst' : 'Älteste zuerst') : (F.dir === 'desc' ? 'Meiste zuerst' : 'Wenigste zuerst'));
    const rb = document.querySelector('[data-trreset]'); if (rb) rb.hidden = !active();
    const n = (F.cat !== 'alle') + !!F.split + F.tags.length + !!F.ex + (F.range !== 'all') + (F.sort !== 'date' || F.dir !== 'desc');
    setText('[data-trcount]', n ? ' · ' + n + ' aktiv' : '');
  };

  const metaLine = (t) => {
    if (F.ex && t.top && t.top[F.ex]) { const [r, kg] = t.top[F.ex]; return F.ex + ': bester Satz ' + r + (kg > 0 ? ' × ' + A.fn(kg) + '\u00a0kg' : ' Wdh.'); }
    if (t.sets) return t.exercises + ' Übungen · ' + t.sets + ' Sätze · ' + A.f0(t.volumeKg) + '\u00a0kg' + (t.durationMin ? ' · ' + dur(t.durationMin) : '');
    const parts = [dur(t.durationMin), t.category === 'Kraft' ? 'ohne Einzelsätze' : null, t.note].filter(Boolean);
    return parts.join(' · ') || catName(t.category);
  };

  dash.draw('trCount', (e) => { e.textContent = rows().length ? A.f0(rows().length) : '—'; });
  dash.draw('trKraft', (e) => { e.textContent = rows().length ? A.f0(rows().filter((t) => t.sets).length) : '—'; });
  dash.draw('trResult', (e) => {
    const r = rows(); if (!r.length) { e.textContent = '—'; return; }
    const n = r.filter(matches).length;
    e.textContent = n === r.length ? r.length + ' Einheiten' : n + ' von ' + r.length + ' Einheiten';
  });

  const rowEl = (t, metric) => {
    const li = el('li'), a = el('a', 'ac-trrow' + (metric ? ' has-metric' : ''));
    a.href = '#trainings/' + t.id;
    const dd = A.day(t.date);
    const day = el('span', 'ac-trday' + (metric ? ' is-full' : ''));
    day.append(el('b', null, metric ? dd.getUTCDate() + '.' + (dd.getUTCMonth() + 1) + '.' : String(dd.getUTCDate())), el('small', null, shortDay(t.date)));
    const main = el('span', 'ac-trmain'), top = el('span', 'ac-trtop');
    const chip = el('span', 'ac-trchip', t.category === 'Ski' ? t.label.replace('Ski · ', '') : t.label); chip.style.background = A.col[t.category];
    top.append(chip, el('span', 'ac-trcat', catName(t.category)));
    for (const g of t.tags || []) top.append(tagEl(g));
    main.append(top, el('span', 'ac-trmeta', metaLine(t)));
    a.append(day, main);
    if (metric) {
      const v = metricOf(t, F.sort), m = METRIC[F.sort], box = el('span', 'ac-trval');
      if (v != null) box.append(el('b', null, m.fmt(v)), el('small', null, typeof m.unit === 'function' ? m.unit(v) : m.unit));
      else box.append(el('small', null, '—'));
      a.append(box);
    }
    a.append(el('span', 'ac-trgo', '›'));
    li.appendChild(a); return li;
  };

  dash.draw('trainingsListe', (box) => {
    const d = dash.data('trainings');
    A.ready(box, d);
    if (A.fail(box, d)) return;
    syncBar();
    const list = d.data.filter(matches);
    const out = [];
    if (F.sort === 'date') {
      const ordered = F.dir === 'desc' ? list : [...list].reverse();
      let month = null, ul = null;
      for (const t of ordered) {
        const m = t.date.slice(0, 7);
        if (m !== month) { month = m; out.push(el('h3', 'ac-trmonth', MON[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4))); ul = el('ul', 'ac-trrows'); out.push(ul); }
        ul.appendChild(rowEl(t, false));
      }
    } else {
      const k = F.sort, sgn = F.dir === 'desc' ? -1 : 1;
      const has = list.filter((t) => metricOf(t, k) != null).sort((p, q) => sgn * (metricOf(p, k) - metricOf(q, k)) || (p.date < q.date ? 1 : -1));
      const rest = list.filter((t) => metricOf(t, k) == null);
      if (has.length) { const ul = el('ul', 'ac-trrows'); has.forEach((t) => ul.appendChild(rowEl(t, true))); out.push(el('h3', 'ac-trmonth', 'Nach ' + METRIC[k].name), ul); }
      if (rest.length) {
        const ul = el('ul', 'ac-trrows is-dim'); rest.forEach((t) => ul.appendChild(rowEl(t, true)));
        out.push(el('h3', 'ac-trmonth', k === 'durationMin' ? 'Ohne Dauer' : 'Ohne Einzelsätze'), ul);
      }
    }
    if (!list.length) out.push(el('p', 'ac-note', 'Keine Einheiten in dieser Auswahl.'));
    box.replaceChildren(...out);
  });

  const current = () => { const r = rows(); return r.find((t) => t.id === A.trainingId) || null; };

  dash.draw('trainingKopf', (box) => {
    const t = current();
    if (!t) { box.replaceChildren(el('p', 'ac-meta', rows().length ? 'Dieses Training gibt es nicht.' : '—')); return; }
    const chip = el('span', 'ac-trchip', t.label); chip.style.background = A.col[t.category];
    const head = el('div', 'ac-card-head'); head.append(el('h2', null, longDate(t.date)), chip);
    const tagRow = el('div', 'ac-trtags'); for (const g of t.tags || []) tagRow.append(tagEl(g));
    const stats = el('div', 'ac-trstats');
    const stat = (v, l) => { const s = el('div', 'ac-trstat'); s.append(el('b', null, v), el('small', null, l)); stats.appendChild(s); };
    if (t.sets) { stat(String(t.exercises), 'Übungen'); stat(String(t.sets), 'Arbeitssätze'); stat(A.f0(t.reps), 'Wiederholungen'); stat(A.f0(t.volumeKg) + '\u00a0kg', 'Volumen'); }
    if (t.durationMin != null) stat(dur(t.durationMin), 'Dauer');
    let sk = null;
    if (t.category === 'Ski') {
      sk = (dash.data('ski').data || []).find((s) => s.date === t.date);
      if (sk) {
        if (sk.runs != null) stat(String(sk.runs), 'Abfahrten');
        if (sk.descentM != null) stat(A.f0(sk.descentM) + '\u00a0m', 'Höhenmeter bergab');
        if (sk.slopeKm != null) stat(A.f1(sk.slopeKm) + '\u00a0km', 'auf der Piste');
        else if (sk.distanceKm != null) stat(A.f1(sk.distanceKm) + '\u00a0km', 'Strecke');
        if (sk.maxKmh != null) stat(A.f1(sk.maxKmh) + '\u00a0km/h', 'Höchsttempo');
        if (sk.avgHr != null) stat(sk.avgHr + ' / ' + sk.maxHr, 'Puls Ø / max');
        if (sk.load != null) stat(String(sk.load), 'Trainingsbelastung');
        stat(A.eur(sk.ticketEur), 'Tageskarte');
      }
    }
    const parts = [head];
    if (tagRow.children.length) parts.push(tagRow);
    if (stats.children.length) parts.push(stats);
    const notes = [sk ? sk.note : t.note, sk && sk.priceNote ? 'Karte: ' + sk.priceNote : null, t.source === 'Chat' ? 'aus dem Chat' : 'aufgezeichnet mit Garmin'].filter(Boolean).join(' · ');
    parts.push(el('p', 'ac-meta', notes));
    box.replaceChildren(...parts);
  });

  dash.draw('trainingDetail', (box) => {
    const t = current();
    const sd = dash.data('saetze'), md = dash.data('maxima');
    if (!t || sd.status !== 'ok') { box.replaceChildren(); return; }
    const sets = sd.data.filter((s) => s.date === t.date);
    if (t.category !== 'Kraft' || !sets.length) {
      const c = el('article', 'ac-card');
      c.append(el('p', 'ac-meta', t.category === 'Kraft' ? 'Für dieses Training gibt es keine Einzelsätze, nur die Garmin-Zusammenfassung. Einzelsätze sind ab 3.11. erfasst.' : 'Bei dieser Einheit gibt es keine Sätze.'));
      box.replaceChildren(c); return;
    }
    const best = new Map();
    for (const m of md.data || []) if (!best.has(m.exercise) || m.e1rm > best.get(m.exercise)) best.set(m.exercise, m.e1rm);
    const ex = d3.groups(sets, (s) => s.exercise).sort((a, b) => a[1][0].position - b[1][0].position);
    box.replaceChildren(...ex.map(([name, list], i) => {
      const c = el('article', 'ac-card ac-excard');
      const head = el('div', 'ac-card-head');
      const title = el('h2'); title.append(el('span', 'ac-exnum', String(i + 1)), document.createTextNode(name));
      head.append(title, el('span', 'ac-pill', list[0].muscle));
      const tbl = el('table', 'ac-table ac-settable');
      const thead = el('thead'), trh = el('tr');
      ['Satz', 'Wdh.', 'Gewicht', 'gesch. Max.'].forEach((h) => trh.appendChild(el('th', null, h)));
      thead.appendChild(trh);
      const tb = el('tbody');
      let n = 0, top = null;
      for (const s of list) {
        const tr = el('tr');
        const e1 = s.comparable && !s.warmup && s.kg > 0 && s.reps >= 1 && s.reps <= 20 ? s.kg * (1 + s.reps / 30) : null;
        if (e1 != null && (!top || e1 > top.e1)) top = { e1, s };
        tr.append(el('td', null, s.warmup ? 'Aufw.' : String(++n)), el('td', null, s.reps == null ? '—' : String(s.reps)),
          el('td', null, s.kgLabel && !(s.kg > 0) ? s.kgLabel : s.kg > 0 ? kg(s.kg) : 'ohne'), el('td', null, e1 == null ? '—' : A.f1(e1)));
        if (s.warmup) tr.className = 'is-warm';
        tb.appendChild(tr);
      }
      tbl.append(thead, tb);
      const parts = [head, tbl];
      const vol = list.filter((s) => !s.warmup && s.kg > 0 && s.reps >= 1).reduce((a, s) => a + s.kg * s.reps, 0);
      const foot = el('div', 'ac-exfoot');
      if (top) {
        const allBest = best.get(name), isBest = allBest != null && Math.abs(top.e1 - allBest) < 0.06;
        foot.append(el('span', null, 'Bester Satz ' + top.s.reps + ' × ' + kg(top.s.kg)));
        if (isBest) foot.append(el('span', 'ac-badge', 'Bestwert'));
      }
      if (vol) foot.append(el('span', 'ac-exvol', 'Volumen ' + A.f0(Math.round(vol)) + '\u00a0kg'));
      if (foot.children.length) parts.push(foot);
      const notes = [...new Set(list.map((s) => s.note).filter(Boolean))];
      if (notes.length) parts.push(el('p', 'ac-note', notes.join(' · ')));
      c.append(...parts);
      return c;
    }));
  });

  // Beweglichkeit (GOWOD-Test)
  dash.draw('gowod', (box) => {
    const d = dash.data('mobility');
    A.ready(box, d);
    if (d.status !== 'ok' || !d.data.length) { box.replaceChildren(); return; }
    const t = d.data[d.data.length - 1];
    const big = el('div', 'ac-big'); big.append(document.createTextNode(String(t.gesamt)), el('small', null, '% gesamt · Test vom ' + A.dm(t.date)));
    const ol = el('ol', 'ac-bars ac-bars-mob');
    const col = d3.scaleLinear().domain([15, 50, 85]).range(['#ff8a8a', '#ffd166', '#6fe3a1']).clamp(true);
    for (const r of t.bereiche) {
      const li = el('li'), tr = el('span', 'tr'), fl = el('span', 'fl');
      fl.style.display = 'block'; fl.style.width = r.wert + '%'; fl.style.background = col(r.wert); tr.appendChild(fl);
      li.append(el('span', 'nm', r.name), tr, el('span', 'vl', r.wert + ' %'));
      ol.appendChild(li);
    }
    const weakest = [...t.bereiche].sort((a, b) => a.wert - b.wert)[0];
    box.replaceChildren(big, ol, el('p', 'ac-meta', 'Engpass: ' + weakest.name + ' (' + weakest.wert + ' %). Nächster Test um den ' + A.dm(t.retest)));
  });

  // Filter und Blättern
  document.querySelectorAll('[data-trtoggle]').forEach((b) => b.addEventListener('click', () => {
    const open = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', String(open)); b.closest('.ac-trbar').classList.toggle('is-open', open);
  }));
  const redraw = () => { save(); dash.draw('trainingsListe'); dash.draw('trResult'); };
  const on = (sel, fn) => document.querySelectorAll(sel).forEach((b) => b.addEventListener('click', () => { fn(b); redraw(); }));
  const KRAFT_ONLY = () => { F.split = ''; F.tags = []; F.ex = ''; };
  on('[data-trcat]', (b) => { F.cat = b.getAttribute('data-trcat'); if (F.cat !== 'Kraft' && F.cat !== 'alle') KRAFT_ONLY(); });
  on('[data-trsplit]', (b) => { const v = b.getAttribute('data-trsplit'); F.split = F.split === v ? '' : v; if (F.split) F.cat = 'Kraft'; });
  on('[data-trtag]', (b) => { const v = b.getAttribute('data-trtag'); F.tags = F.tags.includes(v) ? F.tags.filter((x) => x !== v) : [...F.tags, v]; if (F.tags.length) F.cat = 'Kraft'; });
  on('[data-trdir]', () => { F.dir = F.dir === 'desc' ? 'asc' : 'desc'; });
  on('[data-trreset]', () => { Object.assign(F, DEF, { tags: [] }); });
  document.querySelectorAll('[data-trsel]').forEach((s) => s.addEventListener('change', () => {
    const k = s.getAttribute('data-trsel'); F[k] = s.value;
    if (k === 'ex' && F.ex) F.cat = 'Kraft';
    if (k === 'sort') F.dir = 'desc';
    redraw();
  }));
  document.querySelectorAll('[data-trstep]').forEach((b) => b.addEventListener('click', () => {
    const r = rows(), i = r.findIndex((t) => t.id === A.trainingId), j = i + Number(b.getAttribute('data-trstep'));
    if (i < 0 || j < 0 || j >= r.length) return;
    location.hash = '#trainings/' + r[j].id;
  }));
})();
