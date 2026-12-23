/* tedee GO2 k PREMIUM 60 (22. 12. 2026, Zdeněk: levnější varianta vedle tedee PRO, 4 990 Kč, na webu od nového roku).
   Do GO2_OD je vše skryté. Ukázka předem: ?go2=ukazka v adrese. Stejné datum a cena jsou v poptavka-dvere.js
   a poptavka-dvere-nova.js (P60_GO2_OD, P60_GO2_CENA).
   Prvky [data-go2] se od data ukážou, [data-go2-pred] naopak skryjí. 3D prohlížeč se stáhne, až je model blízko obrazovky. */
(function () {
  var GO2_OD = '2027-01-01';
  var d = new Date();
  var dnes = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  if (dnes < GO2_OD && !/[?&]go2=ukazka(&|$)/.test(location.search)) return;
  document.querySelectorAll('[data-go2]').forEach(function (e) { e.hidden = false; });
  document.querySelectorAll('[data-go2-pred]').forEach(function (e) { e.hidden = true; });
  if (dnes < GO2_OD) document.querySelectorAll('a[href^="tedee.html"]').forEach(function (a) {   // ukázka: zůstat v ukázce i po kliknutí
    var h = a.getAttribute('href').split('#'); a.setAttribute('href', h[0] + (h[0].indexOf('?') < 0 ? '?' : '&') + 'go2=ukazka' + (h[1] ? '#' + h[1] : ''));
  });
  var box = document.getElementById('go2Model');
  if (!box) return;
  function nacti() {
    if (box.dataset.nacteno) return; box.dataset.nacteno = '1';
    var s = document.createElement('script'); s.type = 'module'; s.src = 'tedee-go2/model-viewer.min.js?v=4.4.0'; document.head.appendChild(s);
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (z) { if (z.some(function (x) { return x.isIntersecting; })) { io.disconnect(); nacti(); } }, { rootMargin: '400px' });
    io.observe(box);
  } else nacti();
})();
