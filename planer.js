// Planer: Termine, To-dos, Uni-Abgaben mit Countdown und Dienste.
// Vom iPhone kommen "termine" und "todos_iphone" (über Nachträge von Claude, nur lesen).
// Eigene Einträge liegen verschlüsselt in data/planer.enc.json und werden hier über die GitHub-API gespeichert.
(() => {
  const A = window.AC;
  const MON = ['Jänner', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  const WDL = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  const KIND = {
    pruefung: { name: 'Prüfung', c: '#ff8fa3' }, frist: { name: 'Frist', c: '#ffc94d' }, abgabe: { name: 'Abgabe', c: '#ff9a62' },
    uni: { name: 'Uni', c: '#ff8fa3' }, dienst: { name: 'Dienst', c: '#ff6161' }, arbeit: { name: 'Arbeit', c: '#f0b45e' },
    sport: { name: 'Sport', c: '#6fe3c4' }, privat: { name: 'Privat', c: '#8fbcff' }, termin: { name: 'Termin', c: '#cdb0ff' },
    todo: { name: 'To-do', c: '#d5ddef' }, feiertag: { name: 'Feiertag', c: '#ffffff' },
  };
  const FILTER = { alle: null, uni: ['pruefung', 'frist', 'uni', 'abgabe'], dienste: ['dienst', 'arbeit'], sport: ['sport'], privat: ['privat', 'termin'] };

  // ---------- Hilfen ----------
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const pad = (n) => String(n).padStart(2, '0');
  const today = () => { const n = new Date(); return n.getFullYear() + '-' + pad(n.getMonth() + 1) + '-' + pad(n.getDate()); };
  const dUTC = (s) => new Date(s + 'T00:00:00Z');
  const addDays = (s, n) => { const d = dUTC(s); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const diffDays = (a, b) => Math.round((dUTC(a) - dUTC(b)) / 86400000);
  const dm = (s) => { const d = dUTC(s); return d.getUTCDate() + '.' + (d.getUTCMonth() + 1) + '.'; };
  const wd = (s) => WD[dUTC(s).getUTCDay()];
  const longDay = (s) => { const d = dUTC(s); return WDL[d.getUTCDay()] + ', ' + d.getUTCDate() + '. ' + MON[d.getUTCMonth()]; };
  const mins = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const timeText = (it) => (it.start ? it.start + (it.end ? '–' + it.end : '') : 'ganztägig');
  const kindEl = (k) => { const s = el('span', 'pl-kind', (KIND[k] || KIND.termin).name); s.style.setProperty('--c', (KIND[k] || KIND.termin).c); return s; };
  const countdown = (date) => {
    const n = diffDays(date, today());
    if (n < 0) return { big: String(-n), small: -n === 1 ? 'Tag drüber' : 'Tage drüber', cls: 'is-late' };
    if (n === 0) return { big: 'Heute', small: '', cls: 'is-now' };
    if (n === 1) return { big: 'Morgen', small: '', cls: 'is-soon' };
    return { big: String(n), small: 'Tage', cls: n <= 3 ? 'is-soon' : n <= 7 ? 'is-week' : '' };
  };
  const skel = (box) => box.classList.remove('dash-skeleton');
  const GH = { token: null, sha: null, own: [] }; // GitHub-Verbindung und eigene Einträge

  // ---------- Daten zusammenführen ----------
  dash.calc('planer', {
    title: 'Planer',
    description: 'Termine und Erinnerungen vom iPhone (Stand beim letzten Abgleich) und deine eigenen Einträge aus dem Cockpit, in einer Liste.',
    inputs: ['termine', 'todos_iphone', 'planer_eigen'],
    fn: (termine, todos, eigen) => {
      const out = [];
      for (const t of termine || []) out.push({ uid: 'i:' + t.id, src: 'iphone', group: 'termin', kind: t.kind || 'termin', title: t.title, date: t.date, endDate: t.endDate || t.date, start: t.start || null, end: t.end || null, location: t.location || null, note: t.note || null, cal: t.cal, done: false });
      for (const r of todos || []) out.push({ uid: 'r:' + r.id, src: 'iphone', group: 'todo', kind: r.kind || 'todo', title: r.title, lv: r.lv || null, date: r.date || null, endDate: r.date || null, start: r.time || null, end: null, note: r.note || null, cal: r.list, done: false });
      for (const e of eigen || []) {
        const group = e.type === 'todo' || e.type === 'abgabe' ? 'todo' : 'termin';
        out.push({ uid: 'e:' + e.id, id: e.id, src: 'eigen', group, kind: e.type, title: e.title, lv: e.lv || null, date: e.date || null, endDate: e.date || null, start: e.start || null, end: e.end || null, location: e.location || null, note: e.note || null, done: Boolean(e.done) });
      }
      return out.sort((p, q) => ((p.date || '9999') + (p.start || '') < (q.date || '9999') + (q.start || '') ? -1 : 1));
    },
  });
  const items = () => { const d = dash.data('planer'); return d.status === 'ok' ? d.data : []; };
  const onDay = (it, s) => it.date && it.date <= s && (it.endDate || it.date) >= s;
  window.PL = { items, onDay, KIND };

  // ---------- Zustand ----------
  const ST = (A.pl = A.pl || (() => { try { return { filter: 'alle', range: 14, uniAll: false, ...JSON.parse(localStorage.getItem('tc-planer') || '{}') }; } catch (e) { return { filter: 'alle', range: 14, uniAll: false }; } })());
  const saveST = () => { try { localStorage.setItem('tc-planer', JSON.stringify({ filter: ST.filter, range: ST.range })); } catch (e) { /* egal */ } };

  // ---------- Kopfzeile ----------
  dash.draw('plSub', (e) => {
    const m = dash.data('planer_meta').data || {};
    const imp = m.importiert ? 'iPhone-Stand ' + dm(m.importiert.slice(0, 10)) + ', ' + m.importiert.slice(11, 16) + ' Uhr' : 'Noch kein Abgleich mit dem iPhone';
    e.textContent = imp + ' · eigene Einträge ' + (GH.token ? 'bearbeitbar auf diesem Gerät' : 'nur ansehen auf diesem Gerät');
  });

  // ---------- Uni: Abgaben, Prüfungen, Fristen ----------
  const uniItems = () => items().filter((it) => ['abgabe', 'pruefung', 'frist'].includes(it.kind) && !it.done && it.date && (it.date >= today() || it.kind === 'abgabe'));
  dash.draw('plUniPill', (e) => { const n = uniItems().filter((it) => diffDays(it.date, today()) <= 14).length; e.textContent = n ? n + ' in 14 Tagen' : 'nichts in 14 Tagen'; });
  dash.draw('plUni', (box) => {
    skel(box);
    const list = uniItems();
    if (!list.length) { box.replaceChildren(el('p', 'pl-empty', 'Keine offenen Abgaben, Prüfungen oder Fristen.')); return; }
    const shown = ST.uniAll ? list : list.slice(0, 6);
    const ul = el('ul', 'pl-uni');
    for (const it of shown) {
      const c = countdown(it.date), li = el('li', 'pl-unirow ' + c.cls);
      const cd = el('span', 'pl-cd'); cd.append(el('b', null, c.big)); if (c.small) cd.append(el('small', null, c.small));
      const main = el('span', 'pl-main'), top = el('span', 'pl-top');
      top.append(kindEl(it.kind)); if (it.lv) top.append(el('span', 'pl-lv', it.lv)); if (it.src === 'iphone') top.append(el('span', 'pl-src', 'iPhone'));
      main.append(top, el('span', 'pl-title', it.title));
      const meta = [wd(it.date) + ', ' + dm(it.date), it.start ? it.start + ' Uhr' : null, it.location, it.kind === 'frist' ? it.note : null].filter(Boolean).join(' · ');
      main.append(el('span', 'pl-meta', meta));
      li.append(cd, main);
      if (it.src === 'eigen') li.append(ownButtons(it));
      ul.appendChild(li);
    }
    const out = [ul];
    if (list.length > 6) {
      const b = el('button', 'pl-more', ST.uniAll ? 'Weniger anzeigen' : 'Alle ' + list.length + ' anzeigen'); b.type = 'button';
      b.addEventListener('click', () => { ST.uniAll = !ST.uniAll; dash.draw('plUni'); });
      out.push(b);
    }
    box.replaceChildren(...out);
  });

  // ---------- To-dos ----------
  const todoItems = () => items().filter((it) => it.group === 'todo');
  dash.draw('plTodoPill', (e) => { const open = todoItems().filter((t) => !t.done), late = open.filter((t) => t.date && t.date < today()).length; e.textContent = open.length + ' offen' + (late ? ' · ' + late + ' überfällig' : ''); });
  dash.draw('plTodos', (box) => {
    skel(box);
    const all = todoItems(), t0 = today(), wk = addDays(t0, 7);
    const groups = [
      ['Überfällig', all.filter((t) => !t.done && t.date && t.date < t0)],
      ['Heute', all.filter((t) => !t.done && t.date === t0)],
      ['Nächste 7 Tage', all.filter((t) => !t.done && t.date && t.date > t0 && t.date <= wk)],
      ['Später', all.filter((t) => !t.done && t.date && t.date > wk)],
      ['Ohne Datum', all.filter((t) => !t.done && !t.date)],
      ['Erledigt', all.filter((t) => t.done).slice(-5)],
    ].filter(([, l]) => l.length);
    if (!groups.length) { box.replaceChildren(el('p', 'pl-empty', 'Keine To-dos. Mit „Neu“ legst du eines an.')); return; }
    const out = [];
    for (const [name, list] of groups) {
      out.push(el('h3', 'pl-group' + (name === 'Überfällig' ? ' is-late' : ''), name));
      const ul = el('ul', 'pl-todos');
      for (const it of list) {
        const li = el('li', 'pl-todo' + (it.done ? ' is-done' : ''));
        if (it.src === 'eigen') {
          const cb = el('button', 'pl-check'); cb.type = 'button'; cb.setAttribute('role', 'checkbox'); cb.setAttribute('aria-checked', String(it.done));
          cb.setAttribute('aria-label', (it.done ? 'Erledigt: ' : 'Offen: ') + it.title);
          cb.addEventListener('click', () => ownToggle(it.id));
          li.appendChild(cb);
        } else {
          const ph = el('span', 'pl-phone'); ph.title = 'Vom iPhone: dort abhaken'; ph.setAttribute('aria-label', 'Vom iPhone, dort abhaken');
          ph.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm0 3v13h8V5zm3 14.5a1 1 0 1 0 2 0 1 1 0 0 0-2 0z"/></svg>';
          li.appendChild(ph);
        }
        const main = el('span', 'pl-main'), top = el('span', 'pl-top');
        if (it.kind === 'abgabe') top.append(kindEl('abgabe'));
        if (it.lv) top.append(el('span', 'pl-lv', it.lv));
        main.append(el('span', 'pl-title', it.title));
        const meta = [it.date ? wd(it.date) + ', ' + dm(it.date) + (it.start ? ' · ' + it.start : '') : null, it.note].filter(Boolean).join(' · ');
        if (top.children.length) main.prepend(top);
        if (meta) main.append(el('span', 'pl-meta', meta));
        li.appendChild(main);
        if (it.src === 'eigen') li.append(ownButtons(it));
        ul.appendChild(li);
      }
      out.push(ul);
    }
    box.replaceChildren(...out);
  });

  // ---------- Termine ----------
  dash.draw('plTermine', (box) => {
    skel(box);
    document.querySelectorAll('[data-plfilter]').forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-plfilter') === ST.filter)));
    const rs = document.querySelector('[data-plrange]'); if (rs) rs.value = String(ST.range);
    const t0 = today(), t1 = addDays(t0, ST.range - 1), kinds = FILTER[ST.filter];
    const list = items().filter((it) => it.group === 'termin' && it.kind !== 'feiertag' && it.date && (it.endDate || it.date) >= t0 && it.date <= t1 && (!kinds || kinds.includes(it.kind)));
    const hol = items().filter((it) => it.kind === 'feiertag');
    const days = new Map();
    for (const it of list) { const d = it.date < t0 ? t0 : it.date; if (!days.has(d)) days.set(d, []); days.get(d).push(it); }
    for (const h of hol) if (h.date >= t0 && h.date <= t1 && !days.has(h.date) && !kinds) days.set(h.date, []);
    const keys = [...days.keys()].sort();
    if (!keys.length) { box.replaceChildren(el('p', 'pl-empty', 'Keine Termine in diesem Zeitraum.')); return; }
    const out = [];
    for (const d of keys) {
      const n = diffDays(d, t0), head = el('h3', 'pl-day');
      head.append(el('span', null, (n === 0 ? 'Heute · ' : n === 1 ? 'Morgen · ' : '') + longDay(d)));
      const h = hol.find((x) => x.date === d); if (h) head.append(el('span', 'pl-hol', h.title));
      out.push(head);
      const ul = el('ul', 'pl-events');
      for (const it of days.get(d).sort((p, q) => (p.start || '') < (q.start || '') ? -1 : 1)) {
        const li = el('li', 'pl-event'); li.style.setProperty('--c', (KIND[it.kind] || KIND.termin).c);
        const tm = el('span', 'pl-time', it.date < d ? 'läuft' : timeText(it));
        const main = el('span', 'pl-main');
        main.append(el('span', 'pl-title', it.title));
        const meta = [(KIND[it.kind] || KIND.termin).name, it.endDate && it.endDate !== it.date ? 'bis ' + dm(it.endDate) : null, it.location, it.kind !== 'frist' ? null : it.note, it.src === 'eigen' ? 'eigener Eintrag' : null].filter(Boolean).join(' · ');
        main.append(el('span', 'pl-meta', meta));
        li.append(tm, main);
        if (it.src === 'eigen') li.append(ownButtons(it));
        ul.appendChild(li);
      }
      if (ul.children.length) out.push(ul);
    }
    box.replaceChildren(...out);
  });

  // ---------- Dienste & Arbeit ----------
  const dienstItems = () => items().filter((it) => it.kind === 'dienst' || it.kind === 'arbeit');
  dash.draw('plDienstPill', (e) => {
    const mo = today().slice(0, 7), l = dienstItems().filter((it) => it.date && it.date.startsWith(mo));
    const h = l.reduce((s, it) => s + (it.start && it.end ? (mins(it.end) - mins(it.start) + 1440) % 1440 / 60 : 0), 0);
    e.textContent = MON[+mo.slice(5, 7) - 1] + ': ' + l.length + (h ? ' · ' + String(Math.round(h * 10) / 10).replace('.', ',') + ' h' : '');
  });
  dash.draw('plDienste', (box) => {
    skel(box);
    const t0 = today(), list = dienstItems().filter((it) => it.date && it.date >= t0).slice(0, 6);
    if (!list.length) { box.replaceChildren(el('p', 'pl-empty', 'Keine Dienste oder Arbeitstermine eingetragen.')); return; }
    const ul = el('ul', 'pl-events');
    for (const it of list) {
      const li = el('li', 'pl-event'); li.style.setProperty('--c', KIND[it.kind].c);
      const tm = el('span', 'pl-time pl-time-date'); tm.append(el('b', null, wd(it.date) + ' ' + dm(it.date)), el('small', null, timeText(it)));
      const main = el('span', 'pl-main'); main.append(el('span', 'pl-title', it.title), el('span', 'pl-meta', [KIND[it.kind].name, it.location].filter(Boolean).join(' · ')));
      li.append(tm, main);
      if (it.src === 'eigen') li.append(ownButtons(it));
      ul.appendChild(li);
    }
    box.replaceChildren(ul);
  });

  // ---------- Überblick: Als Nächstes ----------
  dash.draw('plNext', (box) => {
    skel(box);
    const t0 = today(), all = items();
    const now = new Date(), nowMin = now.getHours() * 60 + now.getMinutes();
    const next = all.filter((it) => it.group === 'termin' && !['feiertag'].includes(it.kind) && it.date && (it.date > t0 || (it.date === t0 && (!it.start || mins(it.end || it.start) >= nowMin))))[0];
    const uni = uniItems()[0];
    const open = todoItems().filter((t) => !t.done), late = open.filter((t) => t.date && t.date < t0).length;
    const block = (label, big, small, href) => { const a = el('a', 'pl-nextblock'); a.href = href; a.append(el('span', 'pl-nextlabel', label), el('b', 'pl-nextbig', big), el('span', 'pl-nextsmall', small)); return a; };
    const blocks = [];
    blocks.push(next ? block('Nächster Termin', next.date === t0 ? (next.start || 'Heute') : next.date === addDays(t0, 1) ? 'Morgen' + (next.start ? ' ' + next.start : '') : wd(next.date) + ' ' + dm(next.date), next.title, '#planer')
      : block('Nächster Termin', '—', 'nichts eingetragen', '#planer'));
    if (uni) { const c = countdown(uni.date); blocks.push(block('Uni · ' + KIND[uni.kind].name, c.small ? c.big + ' ' + c.small : c.big, (uni.lv ? uni.lv + ' · ' : '') + uni.title, '#planer')); }
    else blocks.push(block('Uni', '—', 'keine offenen Fristen', '#planer'));
    blocks.push(block('To-dos', String(open.length) + ' offen', late ? late + ' davon überfällig' : 'nichts überfällig', '#planer'));
    box.replaceChildren(...blocks);
    const lateBlock = box.children[1]; if (uni && diffDays(uni.date, t0) < 0) lateBlock.classList.add('is-late');
  });

  // ---------- Filter ----------
  document.querySelectorAll('[data-plfilter]').forEach((b) => b.addEventListener('click', () => { ST.filter = b.getAttribute('data-plfilter'); saveST(); dash.draw('plTermine'); }));
  document.querySelectorAll('[data-plrange]').forEach((s) => s.addEventListener('change', () => { ST.range = Number(s.value); saveST(); dash.draw('plTermine'); }));

  // =================================================================
  // Eigene Einträge: laden, speichern (GitHub), Formular
  // =================================================================
  const FILE = 'data/planer.enc.json';
  const repo = () => {
    const h = location.hostname;
    if (h.endsWith('.github.io')) return { owner: h.split('.')[0], name: location.pathname.split('/').filter(Boolean)[0] || '' };
    return { owner: 'ChristophSchwa', name: 'trainings-cockpit' };
  };
  const API = () => { const r = repo(); return 'https://api.github.com/repos/' + r.owner + '/' + r.name; };
  const status = (t, cls) => document.querySelectorAll('[data-plstatus]').forEach((e) => { e.textContent = t || ''; e.className = 'pl-status' + (cls ? ' ' + cls : ''); });
  const redrawAll = () => ['plSub', 'plUni', 'plUniPill', 'plTodos', 'plTodoPill', 'plTermine', 'plDienste', 'plDienstPill', 'plNext', 'kalender'].forEach((n) => dash.draw(n));
  const publish = () => { dash.load({ planer_eigen: GH.own.slice() }); syncSetup(); };

  // Schlüssel (GitHub-Token) nur verschlüsselt auf diesem Gerät
  const TOKEN_KEY = 'tc-gh-token';
  async function loadToken() {
    let stored = null; try { stored = localStorage.getItem(TOKEN_KEY); } catch (e) { stored = null; }
    if (!stored || !window.TC.priv) return null;
    try { const env = JSON.parse(stored); const o = await window.TC.openEnvelope(env); return o.token || null; } catch (e) { return null; }
  }
  async function storeToken(token) { const env = await window.TC.sealEnvelope({ token }); localStorage.setItem(TOKEN_KEY, JSON.stringify(env)); }
  const ghFetch = (path, opt = {}) => fetch(API() + path, { ...opt, cache: 'no-store', headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', Authorization: 'Bearer ' + GH.token, ...(opt.headers || {}) } });
  const fromB64 = (s) => decodeURIComponent(escape(atob(s.replace(/\n/g, ''))));
  const toB64 = (s) => btoa(unescape(encodeURIComponent(s)));

  async function readOwn() {
    if (GH.token) {
      const r = await ghFetch('/contents/' + FILE + '?ref=main');
      if (r.status === 404) { GH.sha = null; return []; }
      if (!r.ok) throw new Error('GitHub ' + r.status);
      const j = await r.json(); GH.sha = j.sha;
      return (await window.TC.openEnvelope(JSON.parse(fromB64(j.content)))).items || [];
    }
    const r = await fetch(FILE, { cache: 'no-cache' });
    if (!r.ok) return [];
    return (await window.TC.openEnvelope(await r.json())).items || [];
  }
  async function writeOwn(list, label) {
    const env = await window.TC.sealEnvelope({ v: 1, items: list });
    const body = { message: 'Planer: ' + label, content: toB64(JSON.stringify(env)), branch: 'main' };
    if (GH.sha) body.sha = GH.sha;
    const r = await ghFetch('/contents/' + FILE, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (r.status === 409 || r.status === 422) return false;
    if (!r.ok) throw new Error('GitHub ' + r.status);
    GH.sha = (await r.json()).content.sha; return true;
  }
  // Änderung anwenden und speichern; bei einem Konflikt neu laden und noch einmal
  async function change(fn, label) {
    if (!GH.token) { showSetup(true); return; }
    const before = GH.own.slice();
    GH.own = fn(GH.own.slice()); publish(); redrawAll(); status('Speichere …');
    try {
      let ok = await writeOwn(GH.own, label);
      if (!ok) { GH.own = fn(await readOwn()); publish(); redrawAll(); ok = await writeOwn(GH.own, label); }
      if (!ok) throw new Error('Konflikt');
      status('Gespeichert', 'is-ok'); setTimeout(() => status(''), 2500);
    } catch (e) {
      console.warn(e); GH.own = before; publish(); redrawAll();
      status(String(e.message).includes('401') ? 'GitHub lehnt den Schlüssel ab. Bitte neu verbinden.' : 'Speichern hat nicht geklappt. Bitte noch einmal versuchen.', 'is-err');
    }
  }
  const nowIso = () => new Date().toISOString();
  const ownToggle = (id) => change((l) => l.map((x) => (x.id === id ? { ...x, done: !x.done, updated: nowIso() } : x)), 'abgehakt');
  const ownDelete = (id) => change((l) => l.filter((x) => x.id !== id), 'gelöscht');

  function ownButtons(it) {
    const w = el('span', 'pl-own');
    if (!GH.token) return w;
    const ed = el('button', 'pl-iconbtn'); ed.type = 'button'; ed.setAttribute('aria-label', 'Bearbeiten: ' + it.title);
    ed.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 17.2V20h2.8l8.3-8.3-2.8-2.8zm13.7-7.5a1 1 0 0 0 0-1.4l-2-2a1 1 0 0 0-1.4 0l-1.5 1.5 2.8 2.8z"/></svg>';
    ed.addEventListener('click', () => openForm(GH.own.find((x) => x.id === it.id)));
    w.append(ed); return w;
  }

  // ---------- Formular ----------
  const form = () => document.querySelector('[data-plform]');
  function setType(t) {
    const f = form(); if (!f) return;
    f.querySelectorAll('[data-pltype]').forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-pltype') === t)));
    f.dataset.type = t;
    f.querySelector('[name="date"]').required = t !== 'todo';
    f.querySelector('[data-lbl-start]').textContent = t === 'termin' || t === 'dienst' ? 'Von' : 'Uhrzeit (optional)';
    f.querySelectorAll('[data-only]').forEach((x) => { x.hidden = !x.getAttribute('data-only').split(' ').includes(t); });
    f.querySelectorAll('.pl-opt').forEach((x) => { x.hidden = x.getAttribute('data-for') !== t; });
  }
  function openForm(item) {
    const f = form(); if (!f) return;
    if (!GH.token) { showSetup(true); return; }
    f.hidden = false; f.reset();
    f.dataset.id = item ? item.id : '';
    f.querySelector('[data-plformtitle]').textContent = item ? 'Eintrag bearbeiten' : 'Neuer Eintrag';
    f.querySelector('[data-pldelete]').hidden = !item;
    setType(item ? item.type : 'termin');
    if (item) for (const k of ['title', 'date', 'start', 'end', 'lv', 'location', 'note']) { const inp = f.querySelector('[name="' + k + '"]'); if (inp) inp.value = item[k] || ''; }
    else f.querySelector('[name="date"]').value = today();
    f.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => f.querySelector('[name="title"]').focus(), 250);
  }
  function closeForm() { const f = form(); if (f) { f.hidden = true; f.dataset.id = ''; } }
  function wireForm() {
    const f = form(); if (!f || f.dataset.wired) return; f.dataset.wired = '1';
    f.querySelectorAll('[data-pltype]').forEach((b) => b.addEventListener('click', () => setType(b.getAttribute('data-pltype'))));
    f.querySelector('[data-plcancel]').addEventListener('click', closeForm);
    f.querySelector('[data-pldelete]').addEventListener('click', () => { const id = f.dataset.id; closeForm(); if (id) ownDelete(id); });
    f.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const v = (k) => (f.querySelector('[name="' + k + '"]').value || '').trim() || null;
      const t = f.dataset.type || 'termin', id = f.dataset.id;
      const entry = { type: t, title: v('title'), date: v('date'), start: v('start'), end: t === 'termin' || t === 'dienst' ? v('end') : null,
        lv: t === 'abgabe' ? v('lv') : null, location: t === 'termin' || t === 'dienst' ? v('location') : null, note: v('note') };
      if (!entry.title) return;
      if (t === 'termin' && entry.start && entry.end && entry.end <= entry.start) entry.end = null; // Ende vor Beginn: nur bei Diensten über Nacht sinnvoll
      closeForm();
      if (id) change((l) => l.map((x) => (x.id === id ? { ...x, ...entry, updated: nowIso() } : x)), 'geändert');
      else change((l) => [...l, { id: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())), ...entry, done: false, created: nowIso(), updated: nowIso() }], 'neu');
    });
  }
  document.querySelectorAll('[data-pladd]').forEach((b) => b.addEventListener('click', () => openForm(null)));

  // ---------- Verbinden ----------
  function showSetup(flash) {
    const c = document.querySelector('[data-plsetup]'); if (!c) return;
    if (location.hash.slice(1).split('/')[0] !== 'planer') location.hash = '#planer';
    setTimeout(() => { c.scrollIntoView({ behavior: 'smooth', block: 'center' }); if (flash) { c.classList.remove('is-flash'); void c.offsetWidth; c.classList.add('is-flash'); } }, 80);
  }
  function syncSetup() {
    document.querySelectorAll('[data-plconnected]').forEach((e) => { e.hidden = !GH.token; });
    document.querySelectorAll('[data-pldisconnected]').forEach((e) => { e.hidden = Boolean(GH.token); });
    document.querySelectorAll('[data-pladd]').forEach((b) => b.setAttribute('aria-describedby', GH.token ? '' : 'pl-setup-hint'));
  }
  document.querySelectorAll('[data-plconnect]').forEach((f) => f.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const inp = f.querySelector('input'), token = inp.value.trim(), msg = f.querySelector('[data-plconnectmsg]');
    if (!token) return;
    msg.textContent = 'Prüfe den Schlüssel …'; msg.className = 'pl-status';
    const old = GH.token; GH.token = token;
    try {
      const r = await ghFetch('');
      if (r.status === 401) throw new Error('Der Schlüssel wird von GitHub nicht angenommen.');
      if (!r.ok) throw new Error('GitHub findet das Repo nicht (' + r.status + '). Hat der Schlüssel Zugriff auf trainings-cockpit?');
      const j = await r.json();
      if (!j.permissions || !j.permissions.push) throw new Error('Der Schlüssel darf nicht schreiben. Bei „Contents“ braucht er „Read and write“.');
      await storeToken(token); inp.value = ''; msg.textContent = '';
    } catch (e) {
      GH.token = old; msg.textContent = e.message || 'Das hat nicht geklappt.'; msg.className = 'pl-status is-err'; return;
    }
    try { GH.own = await readOwn(); status('Verbunden. Du kannst jetzt Einträge anlegen.', 'is-ok'); }
    catch (e) { console.warn(e); status('Verbunden, aber die eigenen Einträge ließen sich nicht laden.', 'is-err'); }
    publish(); redrawAll();
  }));
  document.querySelectorAll('[data-pldisconnect]').forEach((b) => b.addEventListener('click', () => {
    try { localStorage.removeItem(TOKEN_KEY); } catch (e) { /* egal */ }
    GH.token = null; GH.sha = null; closeForm(); syncSetup(); redrawAll(); status('Getrennt. Auf diesem Gerät nur noch ansehen.');
  }));

  // ---------- Start nach dem Entsperren ----------
  async function start() {
    wireForm();
    GH.token = await loadToken();
    syncSetup();
    try { GH.own = await readOwn(); } catch (e) { console.warn(e); GH.own = []; status('Eigene Einträge konnten nicht geladen werden.', 'is-err'); }
    publish(); redrawAll();
  }
  document.addEventListener('tc-unlocked', start);
})();
