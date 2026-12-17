/* Vánoční oznámení „máme zavřeno“ – pruh hned pod fixním menu (dřív byl nad menu v index.html a menu ho překrylo).
   Zobrazuje se do 3. 1. 2027 včetně, pak se sám vypne. Text a termín se mění jen tady. */
(function () {
  'use strict';
  var KONEC = new Date(2027, 0, 4);               // 4. 1. 2027 00:00 – od té chvíle se pruh nezobrazí
  if (new Date() >= KONEC) return;

  var TEXT = '🎄 Vážení zákazníci, od <strong>21. 12. 2026 do 3. 1. 2027</strong> máme zavřeno. ' +
    'Poptávky přijímáme dál přes web, ozveme se vám hned po svátcích. Děkujeme za přízeň a přejeme klidné Vánoce.';

  var css = '.sv-band{background:#14532d;color:#fff;text-align:center;padding:12px 16px;font-size:16px;line-height:1.45;' +
    'border-bottom:3px solid #b91c1c;position:relative;z-index:5}' +
    '.sv-band strong{font-weight:800;white-space:nowrap}' +
    '@media(max-width:700px){.sv-band{font-size:14.5px;padding:10px 14px}}';

  function vloz() {
    if (document.querySelector('.sv-band')) return;
    var nav = document.querySelector('.navbar') || document.querySelector('nav');
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var s = document.createElement('div'); s.className = 'sv-band'; s.id = 'vanocni-oznameni';
    s.setAttribute('role', 'status'); s.innerHTML = TEXT;
    if (nav && nav.parentNode) nav.parentNode.insertBefore(s, nav.nextSibling);
    else { document.body.insertBefore(s, document.body.firstChild); return; }
    // Menu je position:fixed – pruh odsadíme o jeho výšku, aby byl vidět hned pod ním.
    // Logo firmy a štítek „Moje dveře“ záměrně přesahují spodní hranu menu – text pruhu posuneme za ně,
    // na mobilu štítek schováme (stejně to dělá akční pruh na stránce Dveře do bytu).
    var dolad = function () {
      var fixed = getComputedStyle(nav).position === 'fixed';
      s.style.marginTop = fixed ? Math.round(nav.getBoundingClientRect().height) + 'px' : '';
      s.style.paddingLeft = ''; s.style.paddingTop = '';
      var lst = document.querySelector('.md-logo-st');
      if (lst && lst.style.position !== 'fixed') lst.style.display = window.innerWidth < 700 ? 'none' : '';
      var b = s.getBoundingClientRect(), padL = 0, padT = 0, mobil = window.innerWidth < 700;
      [document.querySelector('.nav-logo-img'), lst].forEach(function (el) {
        if (!el || el.style.display === 'none') return;
        var r = el.getBoundingClientRect();
        if (r.width && r.bottom > b.top + 4 && r.top < b.bottom) {
          padL = Math.max(padL, Math.round(r.right));
          padT = Math.max(padT, Math.round(r.bottom - b.top));
        }
      });
      // úzký displej: text na celou šířku, jen ho posuneme pod přesah loga; širší: text vedle loga
      if (mobil) { if (padT > 0) s.style.paddingTop = (padT + 8) + 'px'; }
      else if (padL > 0) s.style.paddingLeft = (padL + 16) + 'px';
    };
    dolad();
    window.addEventListener('resize', dolad);
    window.addEventListener('load', dolad);
    setTimeout(dolad, 1500);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', vloz); else vloz();
})();
