/* Kontrola překlepů v e-mailové adrese (16. 12. 2026, přání Zdeňka: prodavačka napsala „@seznanm.cz“ a objednávka odešla na špatnou adresu).
   Hlídá všechna pole pro e-mail na stránce (type="email" nebo name/id obsahuje „email“): když doména vypadá jako překlep známé
   domény (seznam.cz, gmail.com, email.cz, centrum.cz …), ukáže pod polem „Nemysleli jste …@seznam.cz?“ s tlačítky Opravit / Je to správně.
   Při odeslání formuláře se u neopravené podezřelé adresy ještě jednou zeptá (OK = opravit, Zrušit = nechat). Odeslání nikdy neblokuje.
   Stejný soubor je na webu (/email-preklep.js, načítá ho formulare-klient.js) i v kartotéce na NAS (app/email-preklep.js, vkládá ho eo_skript z lib/email-oprava-hook.php do kartoteka.php a zakaznici.php).
   Stejný seznam domén a pravidla má NAS lib/email-oprava.php (kontrola uložených e-mailů) – při změně upravit obojí. */
(function (w, d) {
  'use strict';
  if (w.BDEmailPreklep) return;
  var ZNAME = ['seznam.cz', 'email.cz', 'post.cz', 'centrum.cz', 'atlas.cz', 'volny.cz', 'tiscali.cz', 'quick.cz', 'iol.cz', 'o2active.cz',
    'gmail.com', 'googlemail.com', 'outlook.com', 'outlook.cz', 'hotmail.com', 'hotmail.cz', 'live.com', 'live.cz', 'msn.com',
    'icloud.com', 'me.com', 'yahoo.com', 'centrum.sk', 'azet.sk', 'zoznam.sk', 'gmx.com', 'gmx.net', 'gmx.de',
    'kksystem.cz', 'bezpecne-dvere.cz'];
  /* skutečné domény, které se jen podobají známým – nic nenavrhovat */
  var JINE_OK = ['email.com', 'mail.com', 'gmx.at', 'post.sk', 'atlas.sk', 'centrum.eu', 'live.de', 'yahoo.de', 'yahoo.co.uk', 'hotmail.de', 'hotmail.co.uk', 'outlook.de', 'outlook.sk'];

  /* Damerau–Levenshtein (prohození dvou sousedních znaků = 1 chyba) */
  function vzdal(a, b) {
    var m = a.length, n = b.length, i, j, D = [];
    for (i = 0; i <= m; i++) { D[i] = [i]; }
    for (j = 0; j <= n; j++) D[0][j] = j;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) {
      var c = a[i - 1] === b[j - 1] ? 0 : 1;
      D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) D[i][j] = Math.min(D[i][j], D[i - 2][j - 2] + 1);
    }
    return D[m][n];
  }

  /* vrátí opravenou adresu, nebo '' když je adresa v pořádku / nejde nic rozumně navrhnout */
  function navrh(email) {
    var s = String(email || '').trim();
    if (s === '' || s.indexOf('@') < 1) return '';
    var t = s.replace(/\s+/g, '').replace(/@+/g, '@');
    var at = t.lastIndexOf('@');
    var loc = t.slice(0, at).replace(/@/g, ''), dom = t.slice(at + 1).toLowerCase().replace(/,/g, '.').replace(/\.{2,}/g, '.').replace(/^\.+|\.+$/g, '');
    if (loc === '' || dom === '') return '';
    var nejl = '', min = 99, remiza = false;
    var jmeno = dom.replace(/\.[^.]*$/, '');
    var stejneJmeno = dom.indexOf('.') > 0 ? ZNAME.filter(function (z) { return z.replace(/\.[^.]*$/, '') === jmeno; }) : [];
    if (ZNAME.indexOf(dom) >= 0 || JINE_OK.indexOf(dom) >= 0) { nejl = dom; min = 0; }
    else if (stejneJmeno.length) { nejl = stejneJmeno[0]; }   /* správné jméno, špatná koncovka: gmail.cz → gmail.com, seznam.com → seznam.cz */
    else {
      ZNAME.forEach(function (z) {
        var v = vzdal(dom, z);
        if (v < min) { min = v; nejl = z; remiza = false; } else if (v === min && z !== nejl) remiza = true;
      });
      var limit = dom.length >= 8 ? 2 : (dom.length >= 5 ? 1 : 0);
      if (remiza || min > limit) nejl = '';
    }
    var nove = loc + '@' + (nejl || dom);
    return nove !== s ? nove : '';
  }

  function jeEmail(el) {
    if (!el || el.tagName !== 'INPUT') return false;
    var typ = (el.getAttribute('type') || 'text').toLowerCase();
    if (typ === 'email') return true;
    if (['text', ''].indexOf(typ) < 0) return false;
    return /e-?mail/i.test((el.name || '') + ' ' + (el.id || ''));
  }

  var STYL = 'display:block;margin:4px 0 2px;padding:6px 9px;border-radius:7px;background:#fff4d6;border:1px solid #f0c36d;color:#5c4100;font:14px/1.35 system-ui,Arial,sans-serif;text-align:left';
  var TL = 'font:600 13px system-ui,Arial,sans-serif;border:0;border-radius:6px;padding:4px 10px;margin:4px 6px 0 0;cursor:pointer';

  function bublina(el) { return el._bdepB || null; }
  function schovej(el) { var b = bublina(el); if (b) b.style.display = 'none'; el._bdepN = ''; }
  function oprav(el, nove) {
    el.value = nove; schovej(el);
    ['input', 'change'].forEach(function (t) { try { el.dispatchEvent(new Event(t, { bubbles: true })); } catch (e) {} });
  }
  function zkontroluj(el) {
    var v = String(el.value || '').trim(), n = navrh(v);
    if (!n || el._bdepOk === v) { schovej(el); return ''; }
    var b = bublina(el);
    if (!b) {
      b = d.createElement('span'); b.className = 'bd-email-preklep'; b.setAttribute('role', 'alert'); b.style.cssText = STYL;
      el.insertAdjacentElement('afterend', b); el._bdepB = b;
      b.addEventListener('click', function (e) {
        var a = e.target.getAttribute && e.target.getAttribute('data-a'); if (!a) return;
        e.preventDefault();
        if (a === 'oprav') oprav(el, el._bdepN); else { el._bdepOk = String(el.value || '').trim(); schovej(el); }
      });
    }
    el._bdepN = n;
    b.innerHTML = '⚠️ Není v e-mailu překlep? Nemysleli jste <b></b>?<br><button type="button" data-a="oprav" style="' + TL + ';background:#e8650a;color:#fff">Opravit</button>'
      + '<button type="button" data-a="ok" style="' + TL + ';background:#e6ebf3;color:#1b2430">Ne, je to správně</button>';
    b.querySelector('b').textContent = n;
    b.style.display = 'block';
    return n;
  }

  d.addEventListener('focusout', function (e) { if (jeEmail(e.target)) zkontroluj(e.target); }, true);
  d.addEventListener('change', function (e) { if (jeEmail(e.target)) zkontroluj(e.target); }, true);
  d.addEventListener('input', function (e) { if (jeEmail(e.target) && bublina(e.target) && bublina(e.target).style.display !== 'none') zkontroluj(e.target); }, true);
  /* před odesláním (capture → běží dřív než vlastní obsluha formuláře, ta už si přečte opravenou adresu) */
  d.addEventListener('submit', function (e) {
    var f = e.target; if (!f || !f.querySelectorAll) return;
    [].forEach.call(f.querySelectorAll('input'), function (el) {
      if (!jeEmail(el)) return;
      var v = String(el.value || '').trim(), n = zkontroluj(el);
      if (!n) return;
      if (w.confirm('E-mail „' + v + '“ vypadá jako překlep.\n\nOpravit na „' + n + '“?\n\nOK = opravit, Zrušit = nechat, jak je napsáno.')) oprav(el, n);
      else el._bdepOk = v;
    });
  }, true);

  w.BDEmailPreklep = { navrh: navrh, zkontroluj: zkontroluj, domeny: ZNAME };
})(window, document);
