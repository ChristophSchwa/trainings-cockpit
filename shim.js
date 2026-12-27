// Kleiner Ersatz für die Dashboard-Laufzeit: Daten, Berechnungen und Zeichnungen
window.dash = (() => {
  const raw = {}, calcs = {}, cache = {}, draws = new Map();
  let ready = false, failed = false;
  const data = (id) => {
    if (failed) return { status: 'error', data: [] };
    if (!ready) return { status: 'loading', data: [] };
    if (id in raw) return { status: 'ok', data: raw[id] };
    if (calcs[id]) {
      if (!(id in cache)) {
        try { cache[id] = calcs[id].fn(...calcs[id].inputs.map((i) => data(i).data)); }
        catch (e) { console.error('Berechnung', id, e); return { status: 'error', data: [] }; }
      }
      return { status: 'ok', data: cache[id] };
    }
    return { status: 'missing', data: [] };
  };
  const run = (name) => {
    const fn = draws.get(name);
    if (!fn) return;
    document.querySelectorAll('[data-draw="' + name + '"]').forEach((el) => {
      if (!el.getClientRects().length) return; // unsichtbare Seite: beim Anzeigen zeichnen
      try { fn(el); } catch (e) { console.error('Zeichnung', name, e); }
    });
  };
  const runAll = () => draws.forEach((_, n) => run(n));
  let t = null, lastW = window.innerWidth;
  window.addEventListener('resize', () => {
    if (Math.abs(window.innerWidth - lastW) < 2) return;
    lastW = window.innerWidth; clearTimeout(t); t = setTimeout(runAll, 150);
  });
  return {
    calc: (id, o) => { calcs[id] = o; },
    data,
    draw: (name, fn) => { if (fn) { draws.set(name, fn); run(name); } else run(name); },
    onData: (fn) => fn(),
    setLink: (id) => { try { history.replaceState(null, '', '#' + id); } catch (e) {} },
    params: () => ({}), setParams: () => {}, resetParams: () => {},
    colors: ['#6cb8ff', '#6fe3c4', '#ffd166', '#c4a8ff', '#ff9f6e', '#9fb2d8'],
    load: (obj) => { Object.keys(cache).forEach((k) => delete cache[k]); Object.assign(raw, obj); ready = true; failed = false; runAll(); },
    fail: () => { failed = true; runAll(); },
    redraw: () => runAll(),
  };
})();
