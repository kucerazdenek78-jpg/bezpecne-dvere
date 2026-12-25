/* Odstoupení od smlouvy (odstoupeni.html): 1. krok údaje, 2. krok „Potvrdit odstoupení od smlouvy“ → NAS odstoupeni-api.php, potvrzení e-mailem.
   Odkaz může předvyplnit druh a číslo: odstoupeni.html?druh=poukaz|zaruka|dvere&c=DP 1/2026 */
(function () {
  'use strict';
  var API = 'https://formulare.dvere.app/odstoupeni-api.php', MAIL = 'chci@bezpecne-dvere.cz';
  var DRUH = {
    poukaz: { nazev: 'Dárkový poukaz', popis: 'Číslo poukazu', napoveda: 'Najdete ho na poukazu a v e-mailu, například DP 1/2026.' },
    zaruka: { nazev: 'Prodloužení záruky', popis: 'Číslo objednávky dveří', napoveda: 'Najdete ho na předávacím listu a v aplikaci Moje dveře, například 83/2026.' },
    dvere: { nazev: 'Objednávka dveří', popis: 'Číslo objednávky dveří', napoveda: 'Najdete ho na objednávce a v e-mailu, například 83/2026.' }
  };
  var $ = function (id) { return document.getElementById(id); };
  var f = $('odForm'), q = new URLSearchParams(location.search), data = null;

  function druh() { var d = DRUH[f.druh.value]; $('odCisloL').textContent = d.popis; $('odCisloN').textContent = d.napoveda; }
  function text(d) { return 'Oznamuji, že odstupuji od smlouvy: ' + DRUH[d.druh].nazev + ', číslo ' + d.cislo + '.\nJméno a příjmení: ' + d.jmeno + '\nE-mail: ' + d.email; }
  function chyba(id, zprava, mail) {
    var el = $(id); el.textContent = zprava || '';
    if (mail) {
      var a = document.createElement('a');
      a.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent('Odstoupení od smlouvy – ' + data.cislo) + '&body=' + encodeURIComponent(text(data));
      a.textContent = 'Poslat odstoupení e-mailem'; el.appendChild(document.createTextNode(' ')); el.appendChild(a);
    }
    el.hidden = !zprava;
  }
  function ukaz(id) {
    ['odForm', 'odKontrola', 'odHotovo'].forEach(function (x) { $(x).hidden = x !== id; });
    var h = $(id).querySelector('h2'); if (h) { if (h.tabIndex === -1) h.focus({ preventScroll: true }); $(id).scrollIntoView({ block: 'center' }); }
  }

  if (DRUH[q.get('druh')]) f.druh.value = q.get('druh');
  if (q.get('c')) f.cislo.value = q.get('c').slice(0, 60);
  druh(); f.druh.addEventListener('change', druh);

  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = { druh: f.druh.value, jmeno: f.jmeno.value.trim(), cislo: f.cislo.value.trim(), email: f.email.value.trim() };
    var z = d.jmeno.length < 3 ? ['Vyplňte prosím jméno a příjmení.', f.jmeno] : !d.cislo ? ['Vyplňte prosím číslo.', f.cislo]
      : !d.email || !f.email.checkValidity() ? ['Vyplňte prosím platný e-mail.', f.email] : null;
    chyba('odChyba', z && z[0]); if (z) { z[1].focus(); return; }
    data = d; $('odText').textContent = text(d); chyba('odChyba2', ''); ukaz('odKontrola');
  });
  $('odZpet').addEventListener('click', function () { ukaz('odForm'); });
  $('odPotvrdit').addEventListener('click', function () {
    var b = this, fd = new FormData(), puvodni = b.textContent;
    Object.keys(data).forEach(function (k) { fd.append(k, data[k]); }); fd.append('_honey', f._honey.value);
    b.disabled = $('odZpet').disabled = true; b.textContent = 'Odesílám…'; chyba('odChyba2', '');
    (window.BDOvereni ? BDOvereni.fetch : fetch)(API, { method: 'POST', headers: { Accept: 'application/json' }, body: fd })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j.ok) { chyba('odChyba2', j.chyba || 'Odeslání se nepodařilo.', true); return; }
        $('odKdy').textContent = j.kdy; $('odId').textContent = j.id; $('odText2').textContent = j.obsah;
        $('odMail').textContent = j.mail ? 'Potvrzení jsme poslali na ' + data.email + '.' : 'Potvrzení se nepodařilo poslat e-mailem hned, pošleme ho ručně. Tuto stránku si prosím uložte nebo vyfoťte.';
        $('odUvod').hidden = true; ukaz('odHotovo');
      })
      .catch(function () { chyba('odChyba2', 'Nepodařilo se spojit se serverem, odstoupení zatím neodešlo. Zkuste to znovu, nebo ho pošlete e-mailem.', true); })
      .then(function () { b.disabled = $('odZpet').disabled = false; b.textContent = puvodni; });
  });
})();
