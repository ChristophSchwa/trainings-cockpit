// Monat im Kalender wechseln
document.querySelectorAll('[data-cal]').forEach((b) => {
  b.addEventListener('click', () => {
    const A = window.AC;
    if (!A.month) return;
    const y = +A.month.slice(0, 4), m = +A.month.slice(5, 7) - 1 + Number(b.getAttribute('data-cal'));
    const d = new Date(Date.UTC(y, m, 1));
    A.month = d.toISOString().slice(0, 7);
    dash.draw('kalTitel');
    dash.draw('kalender');
  });
});
// Leiste unten: sanft zum Bereich scrollen und den Link merken
document.querySelectorAll('.ac-dock-btn').forEach((a) => {
  a.addEventListener('click', (ev) => {
    const id = (a.getAttribute('href') || '').slice(1), t = document.getElementById(id);
    if (!t) return;
    ev.preventDefault();
    const smooth = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    t.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    dash.setLink(id);
  });
});
if (location.hash) {
  const t = document.getElementById(location.hash.slice(1));
  if (t) setTimeout(() => t.scrollIntoView({ block: 'start' }), 300);
}
