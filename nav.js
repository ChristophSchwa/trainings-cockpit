// Seiten: immer nur eine sichtbar, Adresse merkt sich die Seite (#kraft …)
(() => {
  const pages = [...document.querySelectorAll('[data-page]')];
  const tabs = [...document.querySelectorAll('[data-tab]')];
  const ids = pages.map((p) => p.getAttribute('data-page')); // eigene IDs (seite-…), damit der Browser nicht zur Sektion springt
  let last = null;
  const show = (hash, push) => {
    let [id, sub] = String(hash || '').split('/');
    if (!ids.includes(id)) { id = 'ueberblick'; sub = null; }
    window.AC.trainingId = id === 'trainings' && sub ? sub : null;
    last = id + (sub ? '/' + sub : '');
    document.querySelectorAll('[data-view]').forEach((v) => { v.hidden = (v.getAttribute('data-view') === 'detail') !== Boolean(window.AC.trainingId); });
    pages.forEach((p) => { p.hidden = p.getAttribute('data-page') !== id; });
    tabs.forEach((t) => {
      const on = t.getAttribute('data-tab') === id;
      t.classList.toggle('is-active', on);
      if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
    });
    if (push) { try { history.pushState(null, '', '#' + id + (sub ? '/' + sub : '')); } catch (e) {} }
    window.scrollTo({ top: 0 });
    requestAnimationFrame(() => dash.redraw());
  };
  tabs.forEach((t) => t.addEventListener('click', (ev) => { ev.preventDefault(); show(t.getAttribute('data-tab'), true); }));
  document.querySelectorAll('.ac-brand').forEach((b) => b.addEventListener('click', (ev) => { ev.preventDefault(); show('ueberblick', true); }));
  const fromUrl = () => { const h = location.hash.slice(1); if (h === last) return; last = h; show(h, false); };
  window.addEventListener('popstate', fromUrl);
  window.addEventListener('hashchange', fromUrl);
  fromUrl();

  // Monat im Kalender wechseln
  document.querySelectorAll('[data-cal]').forEach((b) => {
    b.addEventListener('click', () => {
      const A = window.AC;
      if (!A.month) return;
      const y = +A.month.slice(0, 4), m = +A.month.slice(5, 7) - 1 + Number(b.getAttribute('data-cal'));
      A.month = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 7);
      dash.draw('kalTitel');
      dash.draw('kalender');
    });
  });
  window.addEventListener('beforeprint', () => { pages.forEach((p) => { p.hidden = false; }); dash.redraw(); });
  window.addEventListener('afterprint', () => show(location.hash.slice(1), false));
})();
