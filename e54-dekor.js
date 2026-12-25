/* EXTREME 54: přepínač dekoru pod fotkou dveří (index.html, dvere-do-bytu.html).
   <div data-e54-dekor> stojí hned za obalem s <img data-e54-foto>; bez skriptu zůstane ořech naturální. */
(function () {
  'use strict';
  var N = 'userFiles/barva-dveri/extreme50/', F = 'userFiles/dvere/';
  var DEKORY = [
    { nazev: 'Ořech naturální', foto: F + 'extreme-54-hero.webp', vzorek: N + 'extreme-rc3-orech-naturalny.png.tn.jpg', sklad: true, stav: 'skladem' },
    { nazev: 'Antracit', foto: F + 'extreme-54-antracit.webp', vzorek: N + 'extreme-rc3-antracit.png.tn.jpg', sklad: false, stav: 'na objednávku, dodání cca 6–8 týdnů' }
  ];
  var boxy = document.querySelectorAll('[data-e54-dekor]');
  if (!boxy.length) return;

  var st = document.createElement('style');
  st.textContent =
    '.e54-d{margin:1.1rem auto 1.5rem;text-align:center}' +
    '.e54-d-v{display:flex;justify-content:center;flex-wrap:wrap;gap:.6rem}' +
    '.e54-d button{display:flex;align-items:center;gap:.5rem;min-height:44px;padding:.3rem .9rem .3rem .35rem;border:2px solid var(--gray-200,#ddd);border-radius:999px;background:#fff;color:#222;font:inherit;font-size:.88rem;font-weight:700;cursor:pointer}' +
    '.e54-d button img{width:32px;height:32px;border-radius:50%;object-fit:cover}' +
    '.e54-d button[aria-pressed=true]{border-color:var(--orange,#e8641b)}' +
    '.e54-d-s{display:inline-block;margin:.6rem 0 0;padding:.2rem .8rem;border-radius:999px;font-size:.82rem;font-weight:700;background:#fdecd2;color:#8a5200}' +
    '.e54-d-s.sk{background:#d9f2e0;color:#14653a}';
  document.head.appendChild(st);

  Array.prototype.forEach.call(boxy, function (box) {
    var foto = box.parentNode.querySelector('[data-e54-foto]');
    if (!foto) return;
    box.className = 'e54-d';
    var vyber = document.createElement('div');
    vyber.className = 'e54-d-v';
    vyber.setAttribute('role', 'group');
    vyber.setAttribute('aria-label', 'Dekor dveří EXTREME 54');
    var stav = document.createElement('p');
    stav.setAttribute('aria-live', 'polite');

    function ukaz(i) {
      var d = DEKORY[i];
      if (foto.getAttribute('src') !== d.foto) foto.src = d.foto;
      foto.alt = 'Bezpečnostní dveře EXTREME 54 v dekoru ' + d.nazev.toLowerCase();
      stav.className = 'e54-d-s' + (d.sklad ? ' sk' : '');
      stav.textContent = d.nazev + ': ' + d.stav;
      Array.prototype.forEach.call(vyber.children, function (b, k) { b.setAttribute('aria-pressed', String(k === i)); });
    }
    DEKORY.forEach(function (d, i) {
      var b = document.createElement('button');
      b.type = 'button';
      var v = document.createElement('img');
      v.src = d.vzorek; v.alt = ''; v.loading = 'lazy';
      b.appendChild(v);
      b.appendChild(document.createTextNode(d.nazev));
      b.addEventListener('click', function () { ukaz(i); });
      vyber.appendChild(b);
    });
    box.appendChild(vyber);
    box.appendChild(stav);
    ukaz(0);
  });
})();
