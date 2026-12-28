/* Stará cena pro zákazníky s poptávkou / nabídkou z roku 2026 (slevy na dveře do bytu vypnuté od 1. 1. 2027, slíbeno Zdeňkem 28. 12. 2026).
 * Objednávka nebo nabídka otevřená z kartotéky (#d=…) s číslem z roku 2026 (W2026… / N 15/2026) ukáže prodejci, o kolik je dnešní cena vyšší.
 * V objednávce jde rozdíl odečíst tlačítkem, v nabídce se zapíše ručně (může mít víc dveří). Po 31. 1. 2027 se nic neukazuje.
 * S blokací ceny (kupon-objednavka.js) se nesčítá: ta slevu nahradí, a když už je použitá, tady se nic nenabízí. */
(function () {
  var STARE = { premium60: ['PREMIUM 60', 38890], extreme54: ['EXTREME 54', 31890], securido65: ['SECURIDO 65', 35890] };
  if (new Date() >= new Date(2027, 1, 1)) return;
  var h = (location.hash.match(/[#&]d=([A-Za-z0-9_-]+)/) || [])[1]; if (!h) return;
  var d; try { var t = h.replace(/-/g, '+').replace(/_/g, '/'); while (t.length % 4) t += '='; d = JSON.parse(decodeURIComponent(escape(atob(t)))); } catch (e) { return; }
  var ref = String(d.cislo || ''); if (!/^W2026\d{4}|\/2026$/.test(ref)) return;
  var form = document.getElementById('pq') || document.querySelector('form'); if (!form) return;
  var info = document.getElementById('poLoaded') || document.getElementById('nbLoaded'); if (!info) return;
  var obj = !!window.BDModelCena && !!document.getElementById('poLoaded'), sk = form.elements.sleva_kc, st = form.elements.sleva_text, POPIS = 'Cena z roku 2026 (' + ref + ')';
  function kc(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + '\u00a0Kč'; }
  function num(v) { return parseInt(String(v || '').replace(/[^\d]/g, ''), 10) || 0; }
  function dnes(k) { if (obj) { var m = window.BDModelCena(); return m && m.model === k ? m.cena : 0; } var r = (window.NB_KATALOG || []).filter(function (x) { return x.k === k; })[0]; return r ? r.price : 0; }
  var box = document.createElement('div'); box.className = 'pq-note'; box.id = 'cena2026'; box.style.cssText = 'background:#fff7e6;border:1px solid #d97706;color:#5b3500'; box.hidden = true;
  info.parentNode.insertBefore(box, info.nextSibling);
  function kresli() {
    var k = obj ? ((window.BDModelCena() || {}).model || '') : d.model_kod, s = STARE[k], roz = s ? dnes(k) - s[1] : 0;
    var kup = window.BDKupon && BDKupon.data && BDKupon.data();
    if (roz <= 0 || (kup && kup.blok)) { box.hidden = true; return; }
    var hotovo = st && st.value.indexOf(POPIS) >= 0;
    var html = 'Zákazník se ozval ještě v roce 2026 (' + ref.replace(/[<>&]/g, '') + '). ' + s[0] + ' tehdy stály ' + kc(s[1]) + ', dnes ' + kc(dnes(k)) + '.';
    box.innerHTML = html + (obj ? (hotovo ? ' <b>Rozdíl je odečtený v řádku Sleva.</b>' : ' <button type="button" style="margin-left:.4rem;background:#c2410c;color:#fff;border:0;border-radius:8px;padding:.45rem .8rem;font:inherit;cursor:pointer">Odečíst ' + kc(roz) + '</button>')
      : ' Jestli starou cenu držíme, zapište u každých takových dveří slevu ' + kc(roz) + '.');
    box.hidden = false;
    var b = box.querySelector('button');
    if (b) b.onclick = function () {
      sk.value = String(num(sk.value) + roz); st.value = (st.value.trim() ? st.value.trim() + ' + ' : '') + POPIS;
      [sk, st].forEach(function (e) { e.dispatchEvent(new Event('input', { bubbles: true })); }); kresli();
    };
  }
  form.addEventListener('change', function (e) {
    if (e.target.name === 'model' && st && st.value.indexOf(POPIS) >= 0) { alert('Změnil se model dveří. Zkontrolujte řádek Sleva, je v něm rozdíl do ceny z roku 2026 pro původní model.'); }
    setTimeout(kresli, 50);
  });
  form.addEventListener('input', function (e) { if (e.target === sk || e.target === st) setTimeout(kresli, 50); });
  setTimeout(kresli, 300);
})();
