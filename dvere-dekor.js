/* Přepínač dekoru pod fotkou dveří (index.html, dvere-do-bytu.html).
   <div data-dekor="model"> stojí hned za obalem s <img data-dekor-foto>; první dekor = fotka přímo v HTML. */
(function () {
  'use strict';
  var F = 'userFiles/dvere/', B = 'userFiles/barva-dveri/';
  var SKLADEM = 'skladem', OBJ = 'na objednávku, dodání cca 6–8 týdnů';
  var MODELY = {
    premium60: { nazev: 'PREMIUM 60', dekory: [
      { nazev: 'Světlé wenge', foto: F + 'premium-60-hero.webp', vzorek: B + 'premium60/kolecko-svetla-wenge.webp', stav: SKLADEM },
      { nazev: 'Černá perleť', foto: F + 'premium-60-cerna-perlet.webp?v=2', vzorek: B + 'premium60/kolecko-cerna-perlet.webp', stav: SKLADEM }
    ] },
    extreme54: { nazev: 'EXTREME 54', dekory: [
      { nazev: 'Ořech naturální', foto: F + 'extreme-54-hero.webp', vzorek: B + 'extreme50/extreme-rc3-orech-naturalny.png.tn.jpg', stav: SKLADEM },
      { nazev: 'Antracit', foto: F + 'extreme-54-antracit.webp', vzorek: B + 'extreme50/extreme-rc3-antracit.png.tn.jpg', stav: OBJ }
    ] }
  };
  var boxy = document.querySelectorAll('[data-dekor]');
  if (!boxy.length) return;

  var st = document.createElement('style');
  st.textContent =
    '.dekor-p{margin:1.1rem auto 1.5rem;text-align:center}' +
    '.dekor-p-v{display:flex;justify-content:center;flex-wrap:wrap;gap:.6rem}' +
    '.dekor-p button{display:flex;align-items:center;gap:.5rem;min-height:44px;padding:.3rem .9rem .3rem .35rem;border:2px solid var(--gray-200,#ddd);border-radius:999px;background:#fff;color:#222;font:inherit;font-size:.88rem;font-weight:700;cursor:pointer}' +
    '.dekor-p button img{width:32px;height:32px;border-radius:50%;object-fit:cover}' +
    '.dekor-p button[aria-pressed=true]{border-color:var(--orange,#e8641b)}' +
    '.dekor-p-s{display:inline-block;margin:.6rem 0 0;padding:.2rem .8rem;border-radius:999px;font-size:.82rem;font-weight:700;background:#fdecd2;color:#8a5200}' +
    '.dekor-p-s.sk{background:#d9f2e0;color:#14653a}';
  document.head.appendChild(st);

  Array.prototype.forEach.call(boxy, function (box) {
    var model = MODELY[box.getAttribute('data-dekor')];
    var foto = box.parentNode.querySelector('[data-dekor-foto]');
    if (!model || !foto) return;
    box.className = 'dekor-p';
    var vyber = document.createElement('div');
    vyber.className = 'dekor-p-v';
    vyber.setAttribute('role', 'group');
    vyber.setAttribute('aria-label', 'Dekor dveří ' + model.nazev);
    var stav = document.createElement('p');
    stav.setAttribute('aria-live', 'polite');

    function ukaz(i) {
      var d = model.dekory[i];
      if (foto.getAttribute('src') !== d.foto) foto.src = d.foto;
      foto.alt = 'Bezpečnostní dveře ' + model.nazev + ' v dekoru ' + d.nazev.toLowerCase();
      stav.className = 'dekor-p-s' + (d.stav === SKLADEM ? ' sk' : '');
      stav.textContent = d.nazev + ': ' + d.stav;
      Array.prototype.forEach.call(vyber.children, function (b, k) { b.setAttribute('aria-pressed', String(k === i)); });
    }
    model.dekory.forEach(function (d, i) {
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
