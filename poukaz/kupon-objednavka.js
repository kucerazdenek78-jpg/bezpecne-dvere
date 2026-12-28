/* Slevový kupon (pobídka) a dárkový poukaz v objednávce dveří do bytu (objednavka-nova.html) – 15. 12. 2026.
 * – Podle e-mailu / telefonu zákazníka sám najde jeho slevový kupon a nabídne ho („Odečíst v objednávce“).
 *   Propadlý kupon (do 90 dní) taky ukáže – rozhodne prodejce („Přesto poskytnout slevu“).
 * – Kód z kuponu / dárkového poukazu jde zadat ručně (pole „Kód kuponu / poukazu“ v oddílu Doprava a sleva).
 * – Použitý kupon vyplní pole Sleva (Kč) a Důvod slevy → v souhrnu, PDF objednávky a e-mailu je řádek „Sleva: Slevový kupon DP …“.
 * – Po odeslání objednávky ho NAS (poukaz-objednavka.php) označí jako uplatněný a zapíše do historie objednávky i poukazu.
 * Kolo slev (15. 12. 2026): poukaz z kola má slevu v % (p.procento) – částka = % z ceny dveří PREMIUM 60 (window.BDKoloZaklad v poptavka-dvere-nova.js),
 *   při změně provedení se přepočítá; jiný model = nelze; s jinou slevou se nesčítá (prodejce potvrdí nahrazení).
 * Blokace ceny (28. 12. 2026): p.blok = {model, cena, kupon}; sleva = (cena zvoleného modelu − blokovaná cena, nejmíň 0) + kupon 500 Kč, na jiný model jen kupon.
 *   Stejně jako kolo se přepočítá při změně modelu a s jinou slevou se nesčítá.
 * Napojení: poptavka-dvere-nova.js volá BDKupon.data() (do dat objednávky jako d.kupon) a po odeslání BDKupon.uplatnit(d). */
(function () {
  var form = document.getElementById('pq');
  var sk = form && form.elements.sleva_kc, st = form && form.elements.sleva_text;
  if (!sk || !st) return;
  var API = (window.BDForm && BDForm.ENDPOINT ? BDForm.ENDPOINT : 'https://formulare.dvere.app/odeslat.php').replace('odeslat.php', 'poukaz-objednavka.php');
  var vybrany = null, puvodni = null, posledniKontakt = '', casovac = null;
  function kc(n) { return Math.round(n).toLocaleString('cs-CZ').replace(/ /g, ' ') + ' Kč'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function num(v) { return parseInt(String(v || '').replace(/[^\d]/g, ''), 10) || 0; }
  function fire(el) { el.dispatchEvent(new Event('input', { bubbles: true })); }

  var css = document.createElement('style');
  css.textContent = '.kp-box{margin:0 0 .9rem;padding:.8rem 1rem;border-radius:var(--radius,10px);background:#eef4ff;border:1px solid #c7d7f5}' +
    '.kp-box h4{margin:0 0 .5rem;font-size:.98rem}.kp-row{display:flex;gap:.5rem;flex-wrap:wrap;align-items:flex-end}.kp-row input{max-width:12rem;text-transform:uppercase}' +
    '.kp-card{margin-top:.6rem;padding:.6rem .8rem;border-radius:8px;background:#fff;border:1px solid #d7e0ee;font-size:.92rem}.kp-card.ok{border-color:#15803d;background:#effaf2}' +
    '.kp-card.warn{border-color:#d97706;background:#fff7e6}.kp-card.err{border-color:#b91c1c;background:#fdecec}.kp-card button{margin:.4rem .4rem 0 0}' +
    '.kp-btn{background:#15803d;color:#fff;border:0;border-radius:8px;padding:.45rem .8rem;font:inherit;cursor:pointer}.kp-btn.sec{background:#e6ebf3;color:#1b2430}.kp-btn.or{background:#c2410c}' +
    '.kp-done{margin-top:.8rem;padding:.6rem .9rem;border-radius:8px;font-size:.92rem}.kp-done.ok{background:#effaf2;color:#14532d}.kp-done.err{background:#fdecec;color:#7f1d1d}';
  document.head.appendChild(css);

  var box = document.createElement('div'); box.className = 'kp-box';
  box.innerHTML = '<h4>🏷️ Slevový kupon / dárkový poukaz</h4>' +
    '<div class="kp-row"><label class="pq-f" style="margin:0">Kód kuponu / poukazu<input id="kpKod" placeholder="ABCD-EF23" maxlength="12" autocomplete="off"></label>' +
    '<button type="button" class="kp-btn sec" id="kpNacti">Načíst kód</button></div>' +
    '<div id="kpNabidka"></div><div id="kpStav"></div>' +
    '<p class="pq-help" style="margin:.5rem 0 0;font-size:.85rem">Kupon z e-mailové pobídky najdeme sami podle e-mailu nebo telefonu zákazníka. Dárkový poukaz zadejte kódem z poukazu.</p>';
  var fs = sk.closest('fieldset'), grid = sk.closest('.pq-grid2');
  (grid && grid.parentNode === fs ? fs.insertBefore(box, grid) : fs.appendChild(box));
  var $kod = box.querySelector('#kpKod'), $nab = box.querySelector('#kpNabidka'), $stav = box.querySelector('#kpStav');

  function get(params) {
    var u = API + '?' + Object.keys(params).map(function (k) { return k + '=' + encodeURIComponent(params[k]); }).join('&');
    return fetch(u, { credentials: 'omit' }).then(function (r) { return r.json(); });
  }
  function popis(p) { return p.nazev + ' ' + p.cislo + (p.procento ? ' (' + p.procento + ' %)' : p.blok ? ' vč. kuponu ' + p.blok.kupon + ' Kč' : ''); }
  function koloKc(proc) { var z = window.BDKoloZaklad ? window.BDKoloZaklad() : 0; return z > 0 ? Math.round(z * proc / 100) : 0; }

  function blokKc(b) { var m = window.BDModelCena ? window.BDModelCena() : null; return m ? (m.model === b.model ? Math.max(0, m.cena - b.cena) : 0) + b.kupon : 0; }
  function dyn(p) { return !!(p.procento || p.blok); }   // částka závisí na zvolených dveřích
  function dynKc(p) { return p.procento ? koloKc(p.procento) : blokKc(p.blok); }
  function dynPopis(p) { return p.procento ? p.procento + ' % z ceny dveří, při změně provedení se přepočítá' : 'blokovaná cena ' + p.blok.nazev + ' ' + kc(p.blok.cena) + ' + kupon ' + kc(p.blok.kupon) + ', na jiné dveře jen kupon'; }

  // Je tento kupon / poukaz už ve slevě? (např. po načtení rozpracované objednávky nebo druhým kliknutím) – 15. 12. 2026
  function uzVeSleve(p) { return new RegExp('(^|[^0-9])' + p.cislo.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') + '([^0-9]|$)').test(st.value); }
  function pouzij(p, volby) {
    volby = volby || {};
    if (vybrany && vybrany.cislo === p.cislo) return;   // stejný kupon podruhé nikdy
    if (vybrany) odeber(true);
    var uz = uzVeSleve(p);   // sleva z tohoto kuponu už v polích je → jen převzít, nic nepřičítat
    var prev = num(sk.value), prevT = st.value.trim();
    puvodni = uz ? { kc: String(Math.max(0, prev - p.hodnota) || ''), text: prevT.replace(new RegExp('\\s*\\+?\\s*' + popis(p).replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') + '( \\(po platnosti\\))?'), '').replace(/^\s*\+\s*/, '') } : { kc: sk.value, text: st.value };
    if (!uz && volby.nahradit) {   // Kolo slev se s jinou slevou nesčítá → prodejce potvrdil nahrazení
      sk.value = String(p.hodnota);
      st.value = popis(p) + (volby.po_platnosti ? ' (po platnosti)' : '');
    } else if (!uz) {
      sk.value = String(prev + p.hodnota);
      st.value = (prevT ? prevT + ' + ' : '') + popis(p) + (volby.po_platnosti ? ' (po platnosti)' : '');
    } else { if (/\(po platnosti\)/.test(st.value)) volby.po_platnosti = true; if (p.blok) sk.value = String(p.hodnota); }   // blokace: po zdražení je rozdíl jiný než v rozpracované objednávce
    vybrany = { cislo: p.cislo, kod: p.kod || '', druh: p.druh, hodnota: p.hodnota, procento: p.procento || 0, blok: p.blok || null, platnost_do: p.platnost_do, po_platnosti: !!volby.po_platnosti, potvrzeno: !!volby.potvrzeno };
    fire(sk); fire(st);
    $nab.innerHTML = '';
    $stav.innerHTML = '<div class="kp-card ok">✅ <b>' + esc(popis(p)) + '</b> – odečteno <b><span id="kpKc">' + kc(p.hodnota) + '</span></b>' + (dyn(p) ? ' (' + esc(dynPopis(p)) + ')' : '') + (volby.po_platnosti ? ' <b>(po platnosti, rozhodl prodejce)</b>' : '') +
      '. V souhrnu vpravo, v PDF objednávky i v e-mailu zákazníkovi je řádek „Sleva“. Po odeslání objednávky se kupon označí jako uplatněný.' +
      '<br><button type="button" class="kp-btn sec" id="kpOdeber">Odebrat slevu z kuponu</button></div>';
    $stav.querySelector('#kpOdeber').onclick = function () { odeber(false); };
  }
  function odeber(tiche) {
    if (puvodni) { sk.value = puvodni.kc; st.value = puvodni.text; fire(sk); fire(st); }
    vybrany = null; puvodni = null; if (!tiche) { $stav.innerHTML = ''; hledejKontakt(true); }
  }

  function karta(p, zKodu) {
    if (dyn(p)) {   // Kolo slev / blokace ceny: částka z aktuální ceny zvolených dveří
      p.hodnota = dynKc(p);
      if (!p.hodnota && p.platny) {
        if (vybrany && vybrany.cislo === p.cislo) return document.createTextNode('');
        var e0 = document.createElement('div'); e0.className = 'kp-card err';
        e0.innerHTML = p.blok ? '🔒 Zákazník má blokovanou cenu a kupon 500 Kč: <b>' + esc(p.cislo) + '</b>, ' + esc(p.blok.nazev) + ' za ' + kc(p.blok.cena) + ', platí do ' + esc(p.platnost_text) + '. Vyberte model dveří, částka se spočítá sama.' : '🎡 Zákazník má <b>' + esc(popis(p)) + '</b>, platí do ' + esc(p.platnost_text) + ', ale <b>jen na dveře PREMIUM 60</b>. Vyberte model PREMIUM 60 a načtěte kód znovu.';
        return e0;
      }
    }
    if (!vybrany && uzVeSleve(p) && (p.platny || p.druh === 'kupon')) { pouzij(p, { potvrzeno: zKodu && p.kontakt_sedi === false }); return document.createTextNode(''); }
    if (vybrany && vybrany.cislo === p.cislo) return document.createTextNode('');
    var div = document.createElement('div'), lze = p.platny, poPl = !p.platny && p.druh === 'kupon' && /propadl/.test(p.duvod || '');
    div.className = 'kp-card ' + (lze ? 'ok' : poPl ? 'warn' : 'err');
    div.innerHTML = (lze ? '🏷️ Zákazník má <b>' : poPl ? '⚠️ Zákazník měl <b>' : '⛔ <b>') + esc(p.blok ? 'blokovanou cenu a kupon ' + p.cislo : popis(p)) + '</b> na <b>' + kc(p.hodnota) + '</b>' +
      (p.jmeno ? ' (na jméno ' + esc(p.jmeno) + ')' : '') +
      (lze ? ', platí do <b>' + esc(p.platnost_text) + '</b>.' : ' – ' + esc(p.duvod) + '.') +
      (lze && p.blok ? '<br>' + esc(dynPopis(p).charAt(0).toUpperCase() + dynPopis(p).slice(1)) + '.' : '') +
      (poPl ? '<br>Kupon už neplatí. Je na vás, jestli slevu přesto dáte.' : '') +
      (lze && p.druh !== 'darkovy' && zKodu && p.kontakt_sedi === false ? '<br><b>Pozor:</b> kupon je nepřenosný a e-mail ani telefon v objednávce s ním nesedí.' : '') + '<br>';
    if (lze || poPl) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'kp-btn' + (poPl ? ' or' : '');
      b.textContent = lze ? 'Odečíst ' + (p.procento ? p.procento + ' % = ' : '') + kc(p.hodnota) + ' v objednávce' : 'Přesto poskytnout slevu ' + kc(p.hodnota);
      b.onclick = function () {
        if (vybrany && vybrany.cislo === p.cislo) return;
        var v = { po_platnosti: poPl };
        if (poPl && !confirm('Kupon ' + p.cislo + ' ' + p.duvod + '.\nOpravdu dát zákazníkovi slevu ' + kc(p.hodnota) + '?')) return;
        if (p.druh !== 'darkovy' && zKodu && p.kontakt_sedi === false) {
          if (!confirm('Kupon je na jméno ' + (p.jmeno || '?') + ' a je nepřenosný.\nJe to stejný zákazník (jen jiný e-mail / telefon)?')) return;
          v.potvrzeno = true;
        }
        if (dyn(p) && num(sk.value) > 0 && !uzVeSleve(p)) {
          if (!confirm('V objednávce už je sleva ' + kc(num(sk.value)) + (st.value ? ' (' + st.value + ')' : '') + '.\n' + (p.blok ? 'Blokace ceny' : 'Sleva z Kola slev') + ' se s jinou slevou nesčítá – platí ta výhodnější.\n\nNahradit ji: ' + popis(p) + ' = ' + kc(p.hodnota) + '?')) return;
          v.nahradit = true;
        }
        pouzij(p, v);
      };
      div.appendChild(b);
    }
    return div;
  }

  function nactiKod() {
    var k = $kod.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    if (k.length !== 8) { $nab.innerHTML = '<div class="kp-card err">Kód má 8 znaků (např. ABCD-EF23), najdete ho v e-mailu s kuponem nebo na poukazu.</div>'; return; }
    $nab.innerHTML = '<div class="kp-card">Hledám…</div>';
    get({ akce: 'najdi', kod: k, email: (form.elements.email || {}).value || '', telefon: (form.elements.telefon || {}).value || '' }).then(function (j) {
      $nab.innerHTML = '';
      if (!j.ok) { $nab.innerHTML = '<div class="kp-card err">' + esc(j.chyba || 'Nenalezeno.') + '</div>'; return; }
      if (vybrany && vybrany.cislo === j.poukaz.cislo) { $nab.innerHTML = '<div class="kp-card">Tento kupon už je v objednávce odečtený.</div>'; return; }
      $nab.appendChild(karta(j.poukaz, true));
    }).catch(function () { $nab.innerHTML = '<div class="kp-card err">Nepodařilo se spojit se serverem kartotéky. Slevu můžete zapsat ručně do pole Sleva (Kč).</div>'; });
  }
  box.querySelector('#kpNacti').onclick = nactiKod;
  $kod.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); nactiKod(); } });

  function hledejKontakt(vynutit) {
    var em = ((form.elements.email || {}).value || '').trim(), tel = ((form.elements.telefon || {}).value || '').replace(/\D/g, '');
    var klic = em.toLowerCase() + '|' + tel.slice(-9);
    if (!em && tel.length < 9) return;
    if (!vynutit && klic === posledniKontakt) return;
    posledniKontakt = klic;
    get({ akce: 'najdi', email: em, telefon: tel }).then(function (j) {
      if (!j.ok || !j.kupony) return;
      var k = j.kupony.filter(function (p) { return !vybrany || p.cislo !== vybrany.cislo; });
      $nab.innerHTML = '';
      k.forEach(function (p) { $nab.appendChild(karta(p, false)); });
    }).catch(function () {});
  }
  ['email', 'telefon'].forEach(function (n) {
    var el = form.elements[n]; if (!el) return;
    el.addEventListener('change', function () { hledejKontakt(false); });
    el.addEventListener('input', function () { clearTimeout(casovac); casovac = setTimeout(function () { hledejKontakt(false); }, 900); });
  });
  setTimeout(function () { hledejKontakt(false); }, 1500);   // údaje předvyplněné z nabídky (#d=…)
  setInterval(function () { hledejKontakt(false); }, 4000);   // rozpracovaná objednávka plní pole bez událostí; dotaz jde jen při změně kontaktu
  document.addEventListener('visibilitychange', function () { if (!document.hidden) hledejKontakt(false); });

  // jiný model → znovu nabídnout blokaci / kolo se správnou částkou
  form.addEventListener('change', function (e) {
    if (vybrany || e.target.name !== 'model') return;
    setTimeout(function () { if ($kod.value.trim()) nactiKod(); else hledejKontakt(true); }, 0);
  });
  // Kolo slev: při změně barvy, zárubně, kování… přepočítat částku slevy v %
  form.addEventListener('change', function (e) {
    if (!vybrany || !dyn(vybrany) || e.target === sk || e.target === st) return;
    setTimeout(function () {
      if (!vybrany) return; var nh = dynKc(vybrany); if (nh === vybrany.hodnota) return;
      if (!nh) { odeber(false); $stav.innerHTML = '<div class="kp-card err">Poukaz z Kola slev platí jen na PREMIUM 60 – sleva byla odebrána.</div>'; return; }
      sk.value = String(Math.max(0, num(sk.value) - vybrany.hodnota + nh)); vybrany.hodnota = nh; fire(sk);
      var el = document.getElementById('kpKc'); if (el) el.textContent = kc(nh);
    }, 0);
  });

  window.BDKupon = {
    data: function () {
      if (!vybrany) return null;
      if (num(sk.value) < vybrany.hodnota) return null;   // prodavač slevu ručně smazal / snížil → kupon se neuplatní
      return vybrany;
    },
    uplatnit: function (d) {
      var k = d && d.kupon; if (!k) return Promise.resolve(null);
      var fd = new FormData(); fd.append('akce', 'uplatnit'); fd.append('obj', d.obj_cislo || d.cislo || ''); fd.append('cislo', k.cislo); if (k.kod) fd.append('kod', k.kod);
      var cil = document.getElementById('doneWarn'), msg = document.createElement('div');
      function ukaz(ok, t) { msg.className = 'kp-done ' + (ok ? 'ok' : 'err'); msg.textContent = t; if (cil && cil.parentNode) cil.parentNode.insertBefore(msg, cil.nextSibling); }
      return fetch(API, { method: 'POST', body: fd, credentials: 'omit' }).then(function (r) { return r.json(); }).then(function (j) {
        if (j.ok) ukaz(true, '🏷️ ' + k.cislo + ' je uplatněný na objednávku ' + (d.obj_cislo || '') + ' (odečteno ' + kc(k.hodnota) + ').');
        else ukaz(false, '⚠️ Sleva je v objednávce, ale ' + k.cislo + ' se nepodařilo označit jako uplatněný (' + (j.chyba || 'chyba') + '). Označte ho v kartotéce 🎁 Poukazy.');
        return j;
      }).catch(function () { ukaz(false, '⚠️ Sleva je v objednávce, ale ' + k.cislo + ' se nepodařilo označit jako uplatněný (spojení). Označte ho v kartotéce 🎁 Poukazy.'); return null; });
    }
  };
})();
