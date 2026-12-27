// Seiten: immer nur eine sichtbar, Adresse merkt sich die Seite (#kraft …)
(() => {
  const pages = [...document.querySelectorAll('[data-page]')];
  const tabs = [...document.querySelectorAll('[data-tab]')];
  const ids = pages.map((p) => p.id);
  const show = (id, push) => {
    if (!ids.includes(id)) id = 'ueberblick';
    pages.forEach((p) => { p.hidden = p.id !== id; });
    tabs.forEach((t) => {
      const on = t.getAttribute('data-tab') === id;
      t.classList.toggle('is-active', on);
      if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
    });
    if (push) { try { history.pushState(null, '', '#' + id); } catch (e) {} }
    window.scrollTo({ top: 0 });
    requestAnimationFrame(() => dash.redraw());
  };
  tabs.forEach((t) => t.addEventListener('click', (ev) => { ev.preventDefault(); show(t.getAttribute('data-tab'), true); }));
  document.querySelectorAll('.ac-brand').forEach((b) => b.addEventListener('click', (ev) => { ev.preventDefault(); show('ueberblick', true); }));
  window.addEventListener('popstate', () => show(location.hash.slice(1), false));
  show(location.hash.slice(1), false);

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
