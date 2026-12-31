/* Blokace ceny před zdražením – stránka zablokuj-cenu.html (28. 12. 2026). API: formulare.dvere.app/blokace-api.php, lib/blokace.php na NAS.
 * ?t=… = blokace s kódem kuponu (odkaz z e-mailu), ?potvrzeno=1 po potvrzení adresy, ?klic=… = zkouška (uloží se jako TEST). */
(function () {
  var API = 'https://formulare.dvere.app/blokace-api.php', q = new URLSearchParams(location.search), klic = q.get('klic') || '', token = (q.get('t') || '').replace(/[^a-f0-9]/g, '');
  var $ = function (i) { return document.getElementById(i); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function kc(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0') + '\u00a0Kč'; }
  if (klic) $('testPruh').hidden = false;

  if (token) {
    $('formular').hidden = true; $('blokace').hidden = false;
    var bt = $('blokText'); bt.innerHTML = '<p>Načítám…</p>';
    fetch(API + '?akce=stav&t=' + token).then(function (r) { return r.json(); }).then(function (j) {
      if (!j.ok) { bt.innerHTML = '<h1>Něco nesedí</h1><p>' + esc(j.chyba) + '</p>'; return; }
      var b = j.blokace;
      if (b.stav === 'neovereno') { bt.innerHTML = '<h1>Ještě potvrď e-mail</h1><p class="lead">Klikni na odkaz v e-mailu, který jsme ti poslali. Nepřišel? Mrkni do spamu nebo hromadné pošty.</p>'; return; }
      if (b.stav !== 'platny') { bt.innerHTML = '<h1>Blokace ceny ' + esc(b.cislo) + '</h1><p class="lead">Stav: ' + esc(b.stav_text) + '. Platnost do ' + esc(b.platnost_text) + '.</p>'; return; }
      bt.innerHTML = '<h1>' + (q.get('potvrzeno') ? 'Hotovo, cena je tvoje' : 'Tvoje zablokovaná cena') + '</h1>' + (b.test ? '<p><b>Testovací blokace, nejde uplatnit.</b></p>' : '') +
        '<p class="lead">Cenu dveří ' + esc(b.nazev) + ' ti držíme na ' + kc(b.cena) + ' do ' + esc(b.platnost_text) + '. Totéž máš i v e-mailu.</p>' +
        '<div class="kup"><div>Kupon<b>' + kc(b.kupon) + '</b></div><div>Tvoje cena s kuponem<b>' + kc(b.cena - b.kupon) + '</b></div><div>Kód kuponu<b>' + esc(b.kod) + '</b></div><div>Na jméno<b>' + esc(b.jmeno) + '</b></div></div>' +
        '<p>Do ' + esc(b.platnost_text) + ' nám potvrď objednávku, montáž může být i později. Kód řekni v prodejně, do telefonu, nebo ho napiš do poznámky v poptávce.</p>' +
        '<p><a class="b" href="poptavka-dvere.html?model=' + encodeURIComponent(b.model) + '">Poptat ' + esc(b.nazev) + '</a></p>';
    }).catch(function () { bt.innerHTML = '<h1>Nepodařilo se spojit se serverem</h1><p>Zkus to prosím za chvíli. Kód kuponu máš i v e-mailu.</p>'; });
    return;
  }

  var f = $('f'), go = $('go'), er = $('er'), napis = go.textContent;
  fetch(API + '?akce=info' + (klic ? '&klic=' + encodeURIComponent(klic) : '')).then(function (r) { return r.json(); }).then(function (j) {
    if (!j.ok || j.bezi || j.test) return;
    /* po konci přihlášek (řídí server) i úvod vlevo, ať nevyzývá k přihlášení */
    $('uvod').innerHTML = '<h1>Blokace ceny už skončila</h1><p class="lead">Zablokovaná cena platí těm, kdo se přihlásili do 31. prosince 2026.</p><p>Máš blokaci? Do 31. ledna 2027 nám stačí potvrdit objednávku. Montáž může být i později. Kód kuponu najdeš v e-mailu od nás.</p><p class="sub"><a href="#podminky">Podmínky</a></p>';
    f.hidden = true; $('hotovo').hidden = false;
    $('hotovo').innerHTML = '<h2>Přihlášení skončilo 31. prosince 2026</h2><p>Kdo se přihlásil, má cenu i kupon do 31. ledna 2027. Aktuální nabídku najdeš na stránce <a href="dvere-do-bytu.html">Dveře do bytu</a>.</p>';
  }).catch(function () {});

  f.addEventListener('submit', function (e) {
    e.preventDefault(); if (go.disabled) return;
    var x = f.elements, em = x.email.value.trim(), m = '', kam = null;
    function chyba(t, el) { if (!m) { m = t; kam = el; } }
    if (!x.jmeno.value.trim()) chyba('Vyplň prosím jméno, kupon je na jméno.', x.jmeno);
    if (!x.prijmeni.value.trim()) chyba('Vyplň prosím příjmení, kupon je na jméno.', x.prijmeni);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) chyba('Zkontroluj prosím e-mail, kupon přijde tam.', x.email);
    if (!x.mesto.value.trim()) chyba('Vyplň prosím město.', x.mesto);
    if (x.telefon.value.trim() && x.telefon.value.replace(/\D/g, '').length < 9) chyba('Zkontroluj prosím telefon, nebo ho nech prázdný.', x.telefon);
    if (!x.kdy.value) chyba('Vyber prosím, kdy dveře plánuješ.', x.kdy);
    if (!x.souhlas.checked) chyba('Zaškrtni prosím souhlas s podmínkami.', x.souhlas);
    er.textContent = m; if (m) { kam.focus(); return; }
    var fd = new FormData(f); fd.append('akce', 'blokovat'); fd.append('souhlas_text', $('txSouhlas').textContent.trim());
    if (x.novinky.checked) fd.append('novinky_text', $('txNovinky').textContent.trim());
    fd.append('zdroj', q.get('utm_source') ? [q.get('utm_source'), q.get('utm_campaign') || ''].join(' ').trim() : q.get('fbclid') ? 'facebook' : ''); if (klic) fd.append('klic', klic);
    go.disabled = true; go.textContent = 'Posílám…';
    function zpet(t) { er.textContent = t; go.disabled = false; go.textContent = napis; }
    (window.BDOvereni ? BDOvereni.fetch : fetch)(API, { method: 'POST', body: fd }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j.ok) { zpet(j.chyba || 'Něco se nepovedlo, zkus to prosím znovu.'); return; }
      var h = $('hotovo'); f.hidden = true; h.hidden = false;
      h.innerHTML = j.uz ? '<h2>S tímhle e-mailem už blokace je</h2><p>Podrobnosti najdeš v e-mailu od nás na <b>' + esc(em) + '</b>. Chceš změnit dveře? Napiš nám na <a href="mailto:chci@bezpecne-dvere.cz">chci@bezpecne-dvere.cz</a>.</p>'
        : j.mail ? '<h2>Ještě jeden klik</h2><p>Na <b>' + esc(em) + '</b> jsme ti poslali e-mail. Klikni v něm na „Potvrdit e-mail“ a cena je zablokovaná. Kupon ti přijde hned potom.</p><p>Nepřišel? Mrkni do spamu nebo hromadné pošty.</p>'
        : '<h2>Přihlášení máme uložené</h2><p>E-mail se nám teď ale nepodařilo odeslat. Napiš nám prosím na <a href="mailto:chci@bezpecne-dvere.cz">chci@bezpecne-dvere.cz</a>, blokaci ti potvrdíme.</p>';
      h.focus(); h.scrollIntoView({ block: 'center' });
    }).catch(function () { zpet('Nepodařilo se spojit se serverem. Zkus to prosím za chvíli.'); });
  });
})();
