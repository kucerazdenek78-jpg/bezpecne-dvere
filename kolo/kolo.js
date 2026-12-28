/* Kolo slev (akce 16. 1. – 28. 2. 2027) – stránka kolo-slev.html. 15. 12. 2026.
 * Losuje NAS (formulare.dvere.app/kolo-api.php, lib/kolo.php); kolo se tu jen dotočí na vylosované pole.
 * kolo-slev.html?t=…           → poukaz (kód až po potvrzení e-mailu), ?potvrzeno=1 po kliknutí v e-mailu
 * kolo-slev.html?klic=…        → testovací zatočení mimo dobu akce (uloží se jako TEST). */
(function () {
  var API = 'https://formulare.dvere.app/kolo-api.php';
  var q = new URLSearchParams(location.search), klic = q.get('klic') || '', token = (q.get('t') || '').replace(/[^a-f0-9]/g, '');
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* kolo: 8 polí (pořadí jako na reklamních obrázcích); velikost polí šance nevyjadřuje (šance jsou v pravidlech) */
  var SEG = [['3 %', '#fff', '#15803d', 3], ['7 %', '#15803d', '#fff', 7], ['5 %', '#f06e1e', '#fff', 5], ['10 %', '#e8b028', '#111', 10], ['3 %', '#fff', '#15803d', 3], ['7 %', '#15803d', '#fff', 7], ['5 %', '#f06e1e', '#fff', 5], ['10 %', '#e8b028', '#111', 10]];
  var n = SEG.length, st = 360 / n, R = 230;
  function pt(a, r) { var t = (a - 90) * Math.PI / 180; return [250 + r * Math.cos(t), 270 + r * Math.sin(t)]; }
  var s = '<circle cx="250" cy="270" r="240" fill="#111"/><g id="rot" style="transform-origin:250px 270px">';
  SEG.forEach(function (g, i) {
    var a0 = i * st - st / 2, a1 = a0 + st, p0 = pt(a0, R), p1 = pt(a1, R), tp = pt(i * st, R * 0.66), pc = pt(a0, R * 0.955);
    s += '<path d="M250 270L' + p0[0] + ' ' + p0[1] + 'A' + R + ' ' + R + ' 0 0 1 ' + p1[0] + ' ' + p1[1] + 'Z" fill="' + g[1] + '" stroke="#111" stroke-width="2"/>';
    s += '<text x="' + tp[0] + '" y="' + tp[1] + '" fill="' + g[2] + '" font-family="system-ui,Arial" font-weight="900" font-size="' + (g[3] === 10 ? 40 : 36) + '" text-anchor="middle" dominant-baseline="middle" transform="rotate(' + (i * st) + ' ' + tp[0] + ' ' + tp[1] + ')">' + g[0] + '</text>';
    s += '<circle cx="' + pc[0] + '" cy="' + pc[1] + '" r="6" fill="#fff" stroke="#111" stroke-width="2"/>';
  });
  s += '</g><circle cx="250" cy="270" r="62" fill="#111"/><circle cx="250" cy="270" r="54" fill="#fff"/><text x="250" y="262" text-anchor="middle" font-family="system-ui,Arial" font-weight="900" font-size="17" fill="#15803d">ZATOČ</text><text x="250" y="290" text-anchor="middle" font-family="system-ui,Arial" font-weight="900" font-size="20" fill="#111">1×</text><path d="M222 6L278 6L250 58Z" fill="#111"/><path d="M230 12L270 12L250 48Z" fill="#dc2626"/>';
  $('sv').innerHTML = s;
  var rot = $('rot');
  function tocNa(proc) {   // dotočí kolo na (náhodné) pole s vylosovanou slevou
    var idx = []; SEG.forEach(function (g, i) { if (g[3] === proc) idx.push(i); });
    var i = idx.length ? idx[Math.floor(Math.random() * idx.length)] : 0;
    rot.style.transform = 'rotate(' + (360 * 6 - i * st + (Math.random() - 0.5) * st * 0.6) + 'deg)';
    return new Promise(function (ok) { setTimeout(ok, reduced ? 50 : 5400); });
  }
  function ukazVysledek(proc, html) {
    $('pct').textContent = proc + ' %'; $('resText').innerHTML = html;
    $('res').style.display = 'block'; if (!token) $('res').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }
  if (klic) $('testPruh').hidden = false;

  /* ── stránka poukazu (odkaz z e-mailu) ── */
  if (token) {
    $('hero').style.display = 'none';
    fetch(API + '?akce=stav&t=' + token).then(function (r) { return r.json(); }).then(function (j) {
      if (!j.ok) { ukazVysledek('?', '<p class="pozor">' + esc(j.chyba || 'Poukaz jsme nenašli.') + '</p>'); $('pct').textContent = ''; return; }
      var p = j.poukaz, h = '';
      if (q.get('potvrzeno') && p.stav === 'platny') h += '<p class="okb">✅ Díky, e-mail je potvrzený a poukaz platí. Poslali jsme ti ho i e-mailem.</p>';
      if (p.test) h += '<p class="pozor">Testovací poukaz – nejde uplatnit.</p>';
      h += '<p class="meta">Na jméno <b>' + esc(p.jmeno) + '</b> · číslo <b>' + esc(p.cislo) + '</b></p>';
      if (p.stav === 'neovereno') h += '<p class="pozor">Poukaz ještě neplatí. Potvrď prosím e-mail odkazem, který jsme ti poslali. Nepřišel? Mrkni do spamu nebo hromadné pošty.</p>';
      else if (p.stav === 'platny') h += '<div>Kód poukazu:<br><span class="kod">' + esc(p.kod) + '</span></div><p class="meta">Platí do <b>' + esc(p.platnost_text) + '</b>. Při poptávce nebo objednávce PREMIUM 60 nám řekni kód (prodejna Obchodní 36, Most, Po–Čt 9:00–16:30, telefon +420 725 559 235, nebo ho napiš do poznámky v poptávce).</p><a class="cta" href="poptavka-dvere.html?model=premium60">Poptat PREMIUM 60 →</a>';
      else if (p.stav === 'uplatneno') h += '<p class="okb">Poukaz je uplatněný na objednávku ' + esc(p.uplatneno_obj || '') + ' (' + esc(p.uplatneno_dne || '') + '). Děkujeme!</p>';
      else if (p.stav === 'propadly') h += '<p class="pozor">Platnost poukazu skončila ' + esc(p.platnost_text) + '.</p>';
      else h += '<p class="pozor">' + esc(p.stav_text) + '.</p>';
      ukazVysledek(p.procento, h);
    }).catch(function () { ukazVysledek('?', '<p class="pozor">Nepodařilo se spojit se serverem. Zkus to prosím za chvíli.</p>'); $('pct').textContent = ''; });
    return;
  }

  /* ── formulář a zatočení ── */
  var f = $('f'), go = $('go'), er = $('er'), hotovo = false;
  fetch(API + '?akce=info' + (klic ? '&klic=' + encodeURIComponent(klic) : '')).then(function (r) { return r.json(); }).then(function (j) {
    if (!j.ok || j.bezi || j.test) return;
    var od = new Date(j.od.replace(' ', 'T')), konec = new Date(j.do.replace(' ', 'T'));
    go.disabled = true;
    go.textContent = new Date() < od ? 'Kolo se roztočí ' + od.getDate() + '. ' + (od.getMonth() + 1) + '. ' + od.getFullYear() : 'Akce skončila ' + konec.getDate() + '. ' + (konec.getMonth() + 1) + '. ' + konec.getFullYear();
  }).catch(function () {});

  f.addEventListener('submit', function (e) {
    e.preventDefault(); if (hotovo || go.disabled) return;
    var el = f.elements, em = el.email.value.trim(), m = '';
    if (!el.jmeno.value.trim() || !el.prijmeni.value.trim()) m = 'Vyplň prosím jméno a příjmení – poukaz je na jméno.';
    else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) m = 'Zkontroluj prosím e-mail, poukaz přijde právě tam.';
    else if (!el.mesto.value.trim()) m = 'Vyplň prosím město.';
    else if (!el.souhlas.checked) m = 'Bez souhlasu s pravidly akce poukaz vystavit nemůžeme.';
    er.textContent = m; if (m) return;
    var fd = new FormData(f); fd.append('akce', 'tocit');
    fd.append('souhlas_text', $('txSouhlas').textContent.trim()); if (el.novinky.checked) fd.append('novinky_text', $('txNovinky').textContent.trim());
    if (klic) fd.append('klic', klic);
    go.disabled = true; go.textContent = 'Točí se…';
    (window.BDOvereni ? BDOvereni.fetch : fetch)(API, { method: 'POST', body: fd }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j.ok) { er.textContent = j.chyba || 'Něco se nepovedlo, zkus to prosím znovu.'; go.disabled = false; go.textContent = 'ZATOČIT KOLEM'; return; }
      hotovo = true;
      if (j.uz) {
        go.textContent = 'S tímhle e-mailem už se točilo';
        ukazVysledek(j.procento, '<p class="meta">S tímhle e-mailem už se točilo. Tvoje sleva je <b>' + j.procento + ' %</b> a platí do <b>' + esc(j.platnost_text) + '</b>.</p>' +
          (j.stav === 'neovereno' ? '<p class="pozor">Poukaz ještě neplatí – potvrď prosím e-mail odkazem z naší zprávy' + (j.znovu ? ' (právě jsme ti ho poslali znovu)' : '') + '.</p>' : '<p class="meta">Poukaz s kódem najdeš v e-mailu od nás.</p>'));
        return;
      }
      return tocNa(j.procento).then(function () {
        go.textContent = 'Vytočeno: ' + j.procento + ' %';
        ukazVysledek(j.procento, '<p class="meta"><b>Máš to!</b> Vytočil(a) sis slevu <b>' + j.procento + ' %</b> na dveře PREMIUM 60.</p>' +
          (j.mail ? '<p class="pozor">Poslali jsme ti e-mail na <b>' + esc(em) + '</b>. Klikni v něm na odkaz a poukaz začne platit. Platí do ' + esc(j.platnost_text) + '.</p>'
                  : '<p class="pozor">E-mail se nám teď nepodařilo odeslat. Ozvi se nám prosím na chci@bezpecne-dvere.cz nebo +420 725 559 235, slevu ti potvrdíme.</p>'));
      });
    }).catch(function () { er.textContent = 'Nepodařilo se spojit se serverem. Zkus to prosím za chvíli.'; go.disabled = false; go.textContent = 'ZATOČIT KOLEM'; });
  });
})();
