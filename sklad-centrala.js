/* Upozornění „📦 Tyhle dveře máme skladem na centrále“ (11. 12. 2026, přání Zdeňka).
   Ve formuláři objednávky / poptávky / výběru dveří do nabídky (poptavka-dvere-nova.js) hlídá zvolený model, barvu, otevírání, šířku a kování
   a zeptá se kartotéky (formulare.dvere.app/sklad-shoda.php – jen počty kusů na volném skladu, žádná data zákazníků), jestli to nemáme u nás.
   Nic nevybírá ani neblokuje: jen nabídne možnost. V objednávce jde zaškrtnout „Vzít z volného skladu“ → připíše se řádek do interní poznámky;
   kus se pak vydá k objednávce v kartotéce (Sklad → 🏬 Volný sklad na centrále), kde je u objednávky i odkaz. */
(function () {
  var URL_SHODA = 'https://formulare.dvere.app/sklad-shoda.php';
  var POZN = '📦 Vzít z volného skladu na centrále (neobjednávat u dodavatele)';
  var form = document.querySelector('form input[name="model"]') ? document.querySelector('form input[name="model"]').form : null;
  if (!form || !window.fetch) return;
  var POLE = ['model', 'odstin', 'otevirani', 'sire', 'kovani'], tm = null, posl = '', zavreno = '';
  function val(n) { var el = form.querySelector('input[name="' + n + '"]:checked'); return el ? el.value : ''; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var st = document.createElement('style');
  st.textContent = '.bdsk{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:2147482000;width:min(620px,calc(100vw - 24px));box-sizing:border-box;background:#ecfdf5;color:#064e3b;border:2px solid #16a34a;border-radius:14px;box-shadow:0 6px 24px rgba(0,0,0,.18);padding:12px 44px 12px 14px;font:15px/1.4 system-ui,Arial,sans-serif}' +
    '.bdsk [hidden]{display:none!important}.bdsk b{font-size:16px}.bdsk .x{position:absolute;right:8px;top:6px;border:0;background:none;font-size:22px;line-height:1;cursor:pointer;color:#064e3b;padding:4px 8px}.bdsk label{display:flex;gap:8px;align-items:flex-start;margin-top:8px;font-weight:600;cursor:pointer}.bdsk label input{width:20px;height:20px;flex:none;margin:0}.bdsk .m{color:#3f6f5c;font-size:13px;margin-top:4px}';
  document.head.appendChild(st);
  var box = document.createElement('div'); box.className = 'bdsk'; box.setAttribute('role', 'status'); box.hidden = true;
  document.body.appendChild(box);
  function interni() { return form.elements.interni && form.elements.interni.tagName ? form.elements.interni : null; }
  function ukaz(r, klic) {
    var kov = (r.kovani || []).map(function (k) { return esc(k.popis) + ' ' + k.ks + ' ks'; }).join(', ');
    var it = interni(), zaskrtnuto = !!(it && it.value.indexOf(POZN) >= 0);
    box.innerHTML = '<button type="button" class="x" aria-label="Zavřít">×</button><b>📦 Tyhle dveře máme skladem na centrále</b><br>' + esc(r.popis) +
      ' – <b>' + r.dvere + ' ks</b>' + (r.zarubne ? ', zárubeň ' + r.zarubne + ' ks' : ', <span style="color:#9a3412">zárubeň na skladu není</span>') + (kov ? ', kování: ' + kov : '') + '.' +
      (it ? '<label><input type="checkbox"' + (zaskrtnuto ? ' checked' : '') + '> Vzít z volného skladu (připíše se do interní poznámky)</label>' : '') +
      (it && form.elements.x_expres ? '<label class="bdsk-exl"' + (zaskrtnuto ? '' : ' hidden') + '><input type="checkbox" class="bdsk-ex"' + (form.elements.x_expres.checked ? ' checked' : '') + '> ⚡ Expresní montáž ze skladu (odpoledne, ne v pátek) +3 000 Kč – jen když si zákazník přeje termín mimo pořadí</label>' : '') +
      '<div class="m">Nic se tím nevybírá – klidně je dál objednej u dodavatele. Kus ze skladu se vydá k objednávce v kartotéce (Sklad → Volný sklad na centrále).</div>';
    box.hidden = false;
    box.querySelector('.x').onclick = function () { box.hidden = true; zavreno = klic; };
    var cb = box.querySelector('input[type=checkbox]');
    if (cb) cb.onchange = function () {
      var t = it.value.split('\n').filter(function (l) { return l.trim() !== POZN; }).join('\n').replace(/\s+$/, '');
      it.value = cb.checked ? (t ? t + '\n' : '') + POZN : t;
      it.dispatchEvent(new Event('input', { bubbles: true }));
      expres(cb.checked);
    };
    var ce = box.querySelector('input.bdsk-ex');
    if (ce) ce.onchange = function () { var x = form.elements.x_expres; if (x) { x.checked = ce.checked; x.dispatchEvent(new Event('change', { bubbles: true })); } };
  }
  /* 11. 12. 2026 (Zdeněk): příplatek 3 000 Kč za expresní (odpolední) montáž ze skladu – položka x_expres v objednávce (poptavka-dvere-nova.js) je skrytá,
     ukáže se jen u „Vzít z volného skladu“; po odškrtnutí skladu se zruší i příplatek. */
  function expres(zap) {
    var x = form.elements.x_expres; if (!x) return;
    var l = x.closest('label'); if (l) l.hidden = !zap;
    var bl = box.querySelector('.bdsk-exl'); if (bl) bl.hidden = !zap;
    if (!zap && x.checked) { x.checked = false; var be = box.querySelector('input.bdsk-ex'); if (be) be.checked = false; x.dispatchEvent(new Event('change', { bubbles: true })); }
  }
  // expresní montáž ne v pátek (Zdeněk 11. 12. 2026) – varování u slíbeného termínu montáže
  function patek() {
    var x = form.elements.x_expres, td = form.elements.termin_datum; if (!x || !td || !td.closest) return;
    var w = document.getElementById('bdskPatek'), d = td.value ? new Date(td.value + 'T12:00:00') : null, je = !!(x.checked && d && d.getDay() === 5);
    if (!w) { w = document.createElement('div'); w.id = 'bdskPatek'; w.style.cssText = 'color:#9b1c1c;font-weight:600;font-size:.9rem;margin:.3rem 0'; td.closest('label').appendChild(w); }
    w.textContent = je ? '⛔ Expresní montáž ze skladu se v pátek neplánuje – vyber jiný den.' : '';
    td.setCustomValidity(je ? 'Expresní montáž ze skladu se v pátek neplánuje.' : '');
  }
  form.addEventListener('change', function (e) { if (e.target && e.target.name === 'x_expres') { var be = box.querySelector('input.bdsk-ex'); if (be) be.checked = e.target.checked; } if (e.target && (e.target.name === 'x_expres' || e.target.name === 'termin_datum')) patek(); });
  function over() {
    var q = {}; POLE.forEach(function (n) { q[n === 'model' ? 'model_kod' : n] = val(n); });
    if (!q.model_kod || !q.odstin || !q.otevirani || !q.sire) { box.hidden = true; posl = ''; return; }
    var klic = JSON.stringify(q); if (klic === posl) return; posl = klic;
    var u = URL_SHODA + '?' + Object.keys(q).map(function (k) { return k + '=' + encodeURIComponent(q[k]); }).join('&');
    fetch(u, { headers: { 'Accept': 'application/json' } }).then(function (r) { return r.json(); }).then(function (r) {
      if (klic !== posl) return;
      if (r && r.ok && r.dvere > 0 && zavreno !== klic) ukaz(r, klic); else box.hidden = true;
    }).catch(function () { box.hidden = true; });
  }
  form.addEventListener('change', function (e) { if (e.target && POLE.indexOf(e.target.name) >= 0) { clearTimeout(tm); tm = setTimeout(over, 300); } });
  setTimeout(over, 1200);   /* předvyplněný formulář (z poptávky / nabídky / rozpracovaný) */
})();
