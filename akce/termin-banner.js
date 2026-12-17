/* Pruh „Letošní montážní termíny docházejí“ + přepnutí slibu montáže „do 14 dnů“ → „od ledna“.
   Datově řízené: aktivní do 31. 12. 2026, od 1. 1. 2027 se skript sám vypne a web se vrátí do původního stavu
   (včetně slibu montáže do 14 dnů). Náhled kdykoli: ?termin=1 (uloží se v prohlížeči), vypnutí náhledu: ?termin=0.
   Prvky, které se mají po dobu akce přepsat, mají atribut data-akce="<nový text/HTML>"; mimo akci zůstane jejich původní text.
   Cenu/akci řeší samostatný akční pruh (#akceBar) – tady schválně NEopakujeme cenu, jen dostupnost termínů. */
(function () {
  'use strict';
  // VYPÍNAČ: true = pruh i přepsané texty jsou vypnuté všude (i náhled ?termin=1). Znovu zapnout: false (+ případně posunout KONEC).
  var VYPNUTO = true;                              // vypnuto na přání Zdeňka 17. 12. 2026
  if (VYPNUTO) return;
  var KONEC = new Date(2027, 0, 1);               // 1. 1. 2027 00:00 (po tomto datu neaktivní)
  var KEY = 'bd-termin-nahled';
  try { var q = /[?&]termin=([01])/.exec(location.search); if (q) { if (q[1] === '1') localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } } catch (e) {}
  var nahled = false; try { nahled = localStorage.getItem(KEY) === '1'; } catch (e) {}
  var aktivni = new Date() < KONEC;
  if (!aktivni && !nahled) return;

  var css = '.tm-band{background:linear-gradient(110deg,#0f2b3d,#153f58 60%,#1d5a78);color:#fff;border-bottom:3px solid #e8650a;box-shadow:0 2px 12px rgba(0,0,0,.28);position:relative;z-index:5}' +
    '.tm-in{display:flex;align-items:center;justify-content:center;gap:1rem;padding:.65rem 0;flex-wrap:wrap;text-align:center}' +
    '.tm-ic{font-size:1.35rem;flex:none}.tm-txt{flex:1 1 260px;min-width:220px;line-height:1.35;font-size:.98rem}' +
    '.tm-txt strong{font-weight:800}.tm-txt span{opacity:.92}' +
    '.tm-band .btn{flex:none;background:#e8650a;border-color:#e8650a;color:#fff;font-weight:700}' +
    '@media(max-width:700px){.tm-in{padding:.7rem 16px}.tm-txt{font-size:.92rem}.tm-band .btn{width:100%;text-align:center}}';

  function naPoptavce() { return /poptavka|kontakt/.test(location.pathname); }

  function vloz() {
    // 1) Přepnutí označených prvků (slib montáže) na text po dobu akce
    try {
      var prvky = document.querySelectorAll('[data-akce]');
      for (var i = 0; i < prvky.length; i++) { prvky[i].innerHTML = prvky[i].getAttribute('data-akce'); }
    } catch (e) {}

    // 2) Pruh hned pod menu (jen jednou)
    if (document.querySelector('.tm-band')) return;
    var nav = document.querySelector('.navbar') || document.querySelector('nav');
    if (!nav || !nav.parentNode) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var btn = naPoptavce()
      ? '<a class="btn" href="tel:+420725559235">📞 Zavolat</a>'
      : '<a class="btn" href="poptavka.html">Chci termín →</a>';
    var s = document.createElement('section'); s.className = 'tm-band';
    s.innerHTML = '<div class="container tm-in"><span class="tm-ic">🗓️</span>' +
      '<span class="tm-txt"><strong>Poslední volná místa na montáž ještě letos.</strong> ' +
      '<span>Objednejte teď – akční cenu vám držíme, i když montáž vyjde až na leden.</span></span>' + btn + '</div>';
    nav.parentNode.insertBefore(s, nav.nextSibling);

    // 3) Posunutí pod fixní menu: pruh je první v toku, takže si vždy odsadí výšku menu.
    //    Samostatný akční pruh (#akceBar) si svou výšku řeší sám přes padding-top těla – ty se sečtou,
    //    takže náš pruh skončí pod menu i pod akčním pruhem (žádné překrývání).
    try {
      var dolad = function () {
        var fixed = getComputedStyle(nav).position === 'fixed';
        s.style.marginTop = fixed ? Math.round(nav.getBoundingClientRect().height) + 'px' : '';
      };
      dolad();
      window.addEventListener('resize', dolad);
      setTimeout(dolad, 1500); // menu/akční pruh se dopočítá až po načtení – přeměřit
    } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', vloz); else vloz();
})();
