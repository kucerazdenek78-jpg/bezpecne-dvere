/* Kolo slev – odkazy na webu (Zdeněk 1. 1. 2027: „Určitě i ke dveřím premium 60“).
   1) pruh hned pod menu (na stránkách, které tenhle skript načítají: index.html, dvere-do-bytu.html),
   2) karta v místech s <div data-kolo-slev></div> (u PREMIUM 60 na úvodu a na Dveřích do bytu).
   Zobrazuje se jen během akce (KONEC = konec akce v kolo-slev-pravidla.html a NAS lib/kolo.php), pak se sám vypne.
   Tyká se jako na kolo-slev.html. Sleva se nesčítá s jinými slevami (pravidla čl. 9). */
(function () {
  'use strict';
  var OD = new Date(2027, 0, 1, 0, 0, 0), KONEC = new Date(2027, 1, 28, 23, 59, 59);
  var t = new Date();
  if (/[?&]kolo=ukazka/.test(location.search)) t = new Date(2027, 0, 15);
  if (t < OD || t > KONEC) return;

  var URL = 'kolo-slev.html';
  var css =
    '.ks-band{background:#f97316;color:#fff;text-align:center;padding:11px 16px;font-size:16px;line-height:1.45;position:relative;z-index:5;border-bottom:3px solid #c2410c}' +
    '.ks-band a{color:#fff;font-weight:800;text-decoration:underline;white-space:nowrap}' +
    '.ks-band strong{font-weight:800}' +
    '.ks-karta{display:flex;align-items:center;gap:14px;margin:18px 0 4px;padding:14px 16px;border-radius:14px;background:#fff7ed;border:2px solid #f97316;color:#1f2937;text-decoration:none;max-width:620px}' +
    '.ks-karta .ks-ico{font-size:34px;line-height:1;flex:0 0 auto}' +
    '.ks-karta .ks-txt{flex:1 1 auto;font-size:15px;line-height:1.4}' +
    '.ks-karta .ks-txt strong{display:block;font-size:17px;color:#9a3412}' +
    '.ks-karta .ks-txt small{display:block;color:#6b7280;font-size:12.5px;margin-top:3px}' +
    '.ks-karta .ks-btn{flex:0 0 auto;background:#15803d;color:#fff;font-weight:800;border-radius:10px;padding:10px 14px;white-space:nowrap;font-size:15px}' +
    '@media(hover:hover){.ks-karta:hover{box-shadow:0 6px 18px rgba(249,115,22,.25)}.ks-karta:hover .ks-btn{background:#166534}}' +
    '@media(max-width:700px){.ks-band{font-size:14.5px;padding:10px 14px}.ks-karta{flex-wrap:wrap}.ks-karta .ks-btn{width:100%;text-align:center}}';

  var BAND = '🎡 <strong>Kolo slev:</strong> zatoč si o slevu <strong>3 až 10 %</strong> na dveře PREMIUM 60. Vyhrává každý, do 28. 2. 2027. ' +
    '<a href="' + URL + '">Zatočit kolem →</a>';
  var KARTA = '<span class="ks-ico" aria-hidden="true">🎡</span>' +
    '<span class="ks-txt"><strong>Zatoč si o slevu 3 až 10 %</strong>Na PREMIUM 60 z Kola slev. Vyhrává každý, poukaz přijde e-mailem.' +
    '<small>1× na osobu, do 28. 2. 2027, nesčítá se s jinými slevami. Pravidla na stránce kola.</small></span>' +
    '<span class="ks-btn">Zatočit kolem →</span>';

  function pruh() {
    if (document.querySelector('.ks-band')) return;
    var nav = document.querySelector('.navbar') || document.querySelector('nav');
    var s = document.createElement('div'); s.className = 'ks-band'; s.id = 'kolo-slev-pruh'; s.innerHTML = BAND;
    var sv = document.querySelector('.sv-band');   // vánoční pruh (do 3. 1. 2027) už odsazení pod menu řeší
    if (sv && sv.parentNode) { sv.parentNode.insertBefore(s, sv.nextSibling); return; }
    if (!nav || !nav.parentNode) { document.body.insertBefore(s, document.body.firstChild); return; }
    nav.parentNode.insertBefore(s, nav.nextSibling);
    // stejně jako akce/svatky-oznameni.js: menu je fixed, logo a štítek „Moje dveře“ přesahují pod menu
    var dolad = function () {
      if (document.querySelector('.sv-band')) { s.style.marginTop = ''; s.style.paddingLeft = ''; s.style.paddingTop = ''; return; }
      var fixed = getComputedStyle(nav).position === 'fixed';
      s.style.marginTop = fixed ? Math.round(nav.getBoundingClientRect().height) + 'px' : '';
      s.style.paddingLeft = ''; s.style.paddingTop = '';
      var lst = document.querySelector('.md-logo-st');
      if (lst && lst.style.position !== 'fixed') lst.style.display = window.innerWidth < 700 ? 'none' : '';
      var b = s.getBoundingClientRect(), padL = 0, padT = 0;
      [document.querySelector('.nav-logo-img'), lst].forEach(function (el) {
        if (!el || el.style.display === 'none') return;
        var r = el.getBoundingClientRect();
        if (r.width && r.bottom > b.top + 4 && r.top < b.bottom) { padL = Math.max(padL, Math.round(r.right)); padT = Math.max(padT, Math.round(r.bottom - b.top)); }
      });
      if (window.innerWidth < 700) { if (padT > 0) s.style.paddingTop = (padT + 8) + 'px'; }
      else if (padL > 0) s.style.paddingLeft = (padL + 16) + 'px';
    };
    dolad(); window.addEventListener('resize', dolad); setTimeout(dolad, 1500);
  }

  function karty() {
    [].forEach.call(document.querySelectorAll('[data-kolo-slev]'), function (m) {
      if (m.firstChild) return;
      var a = document.createElement('a'); a.className = 'ks-karta'; a.href = URL; a.innerHTML = KARTA;
      m.appendChild(a);
    });
  }

  function start() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    karty();
    // počkat na vánoční pruh (vkládá se taky při DOMContentLoaded), ať jsou pod menu ve správném pořadí
    setTimeout(pruh, 0);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
