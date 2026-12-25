/* Plovoucí pomocník AI pro výběr vchodových dveří (nasazeno 5. 11. 2026).
   Ikona dveří vpravo dole → po vyplnění telefonu, e-mailu a souhlasu se zpracováním se otevře chat. Pomocník se ptá, nabízí barvy, dekory, rozměry
   a dveře za zákazníka nastaví v konfigurátoru (window.KF). Na stránkách bez konfigurátoru ikona odkáže na konfigurátor (#pomocnik).
   Server: https://formulare.dvere.app/pomocnik-web.php (NAS, Claude API; telefon ani e-mail se do Claude neposílají). */
(function () {
  var hasKF = !!window.KF;
  var kontext = window.BD_POM_KONTEXT || (hasKF ? 'dum' : '');
  var byt = kontext === 'byt';   // režim pro dveře do bytu: inline chat, bez konfigurátoru (jiný server)
  var URL = byt ? 'https://formulare.dvere.app/pomocnik-web-byt.php' : 'https://formulare.dvere.app/pomocnik-web.php';
  var KEY = byt ? 'bd-pom-byt' : 'bd-pom-web', HIST = byt ? 'bd-pom-byt-hist' : 'bd-pom-web-hist';
  if (document.getElementById('pomWebBtn')) return;
  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) {} return null; }
  function zamQ() { try { var z = (location.search.match(/[?&]zam=([^&]+)/) || [])[1] || (JSON.parse(localStorage.getItem('bd-zam') || 'null') || {}).t; return z ? '?zam=' + encodeURIComponent(z) : ''; } catch (e) { return ''; } }

  /* maskot Falko (šedý buldoček v přilbě, skutečný pes Zdeňka) jako tvář pomocníka; obrázky v userFiles/maskot/ */
  var MASKOT = (((document.currentScript || {}).src || '').replace(/konfigurator-erkado\/pomocnik\.js.*$/, '')) + 'userFiles/maskot/';
  var HLAVA = '<img src="' + MASKOT + 'buldok-hlava-96.png" width="34" height="34" alt="" decoding="async">';

  var css = document.createElement('style');
  css.textContent = '#pomWebBtn{position:fixed;right:max(16px,env(safe-area-inset-right,0px));bottom:max(16px,env(safe-area-inset-bottom,0px));z-index:70;display:flex;align-items:center;gap:8px;border:0;border-radius:999px;background:#123d27;color:#fff;font:600 14px/1 system-ui,Arial,sans-serif;padding:10px 16px 10px 10px;box-shadow:0 6px 20px rgba(0,0,0,.28);cursor:pointer}'
    + '#pomWebBtn img{width:38px;height:38px;border-radius:50%;background:#e8f0ea;display:block}#pomWebBtn small{display:block;font-weight:400;font-size:11px;opacity:.85;margin-top:2px}'
    + '@media (max-width:980px){#pomWebBtn{bottom:calc(76px + env(safe-area-inset-bottom,0px))}#pomWebBtn small{display:none}}'
    /* konfigurátor na telefonu: tlačítko v pravém horním rohu (v liště vedle loga), ať nepřekáží dole u ceny a tlačítka Vyzkoušet na fotce (17. 11. 2026) */
    + '@media (max-width:980px){#pomWebBtn.pw-top{top:calc(10px + env(safe-area-inset-top,0px));bottom:auto;z-index:1200;padding:6px 13px 6px 6px;font-size:13px;box-shadow:0 3px 10px rgba(0,0,0,.22)}#pomWebBtn.pw-top img{width:32px;height:32px}}'
    + '@media (hover:hover){#pomWebBtn:hover{background:#1b5a39}}'
    + '#pomWeb{position:fixed;right:max(16px,env(safe-area-inset-right,0px));bottom:max(16px,env(safe-area-inset-bottom,0px));z-index:80;width:min(400px,calc(100vw - 32px));height:min(600px,calc(100vh - 32px));display:flex;flex-direction:column;background:#fff;color:#1b2430;border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.35);overflow:hidden;font:15px/1.45 system-ui,Arial,sans-serif}'
    + '#pomWeb[hidden]{display:none}'
    + '@media (max-width:980px){#pomWeb{right:8px;left:8px;width:auto;bottom:8px;height:min(78vh,620px)}}'
    + '.pw-h{display:flex;align-items:center;gap:10px;background:#123d27;color:#fff;padding:12px 14px}.pw-h b{flex:1;font-size:15px}.pw-h img{width:40px;height:40px;border-radius:50%;background:#e8f0ea;flex:none}.pw-r{display:flex;align-items:flex-end;gap:7px;align-self:flex-start;max-width:94%}.pw-r img{width:28px;height:28px;border-radius:50%;background:#e8f0ea;flex:none}.pw-r .pw-m{max-width:none}.pw-h small{display:block;font-weight:400;font-size:12px;opacity:.85}'
    + '.pw-x{background:none;border:0;color:#fff;font-size:24px;line-height:1;cursor:pointer;padding:0 4px}'
    + '.pw-b{flex:1;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:10px;background:#f4f7f5}'
    + '.pw-m{max-width:88%;padding:9px 12px;border-radius:12px;white-space:pre-wrap;word-wrap:break-word}.pw-m.a{background:#fff;border:1px solid #dbe5df;align-self:flex-start}.pw-m.u{background:#123d27;color:#fff;align-self:flex-end}'
    + '.pw-m.s{align-self:center;background:#e8f3ec;color:#123d27;font-size:13px;max-width:96%}'
    + '.pw-chips{display:flex;flex-wrap:wrap;gap:6px}.pw-chips button{border:1px solid #123d27;background:#fff;color:#123d27;border-radius:999px;padding:6px 11px;font:inherit;font-size:13px;cursor:pointer}'
    + '.pw-f{display:flex;gap:8px;padding:10px;border-top:1px solid #dbe5df;background:#fff}.pw-f textarea{flex:1;resize:none;font:inherit;padding:9px;border:1px solid #c9d1dc;border-radius:10px;height:42px;max-height:100px}'
    + '.pw-f button{border:0;border-radius:10px;background:#123d27;color:#fff;font:inherit;font-weight:600;padding:0 16px;cursor:pointer}.pw-f button:disabled{opacity:.5}'
    + '.pw-g{flex:1;overflow:auto;padding:16px}.pw-g p{margin:0 0 12px;color:#475569}.pw-g label{display:block;font-size:13px;color:#475569;margin:0 0 10px}'
    + '.pw-g input[type=text],.pw-g input[type=tel],.pw-g input[type=email]{display:block;width:100%;box-sizing:border-box;font:inherit;padding:10px;border:1px solid #c9d1dc;border-radius:8px;margin-top:3px}'
    + '.pw-g .pw-chk{display:flex;gap:8px;align-items:flex-start;color:#1b2430}.pw-g .pw-chk input{margin-top:4px}.pw-err{color:#b42318;font-size:13px;min-height:1.2em;margin:0 0 8px}'
    + '.pw-g .pw-go{border:0;border-radius:10px;background:#123d27;color:#fff;font:inherit;font-weight:600;padding:11px 18px;cursor:pointer}'
    + '.pw-dots{align-self:flex-start;color:#64748b;font-size:13px}';
  document.head.appendChild(css);

  var btn = document.createElement('button');
  btn.id = 'pomWebBtn'; btn.type = 'button'; btn.setAttribute('aria-label', 'Otevřít pomocníka AI pro výběr dveří');
  btn.innerHTML = HLAVA + '<span>Poradí s výběrem<small>Falko, pomocník AI</small></span>';
  if (hasKF) btn.className = 'pw-top';
  document.body.appendChild(btn);

  var box = null, token = ss(KEY), hist = [];
  try { hist = JSON.parse(ss(HIST) || '[]') || []; } catch (e) { hist = []; }
  var lastNote = '';

  function ulozHist() { ss(HIST, JSON.stringify(hist.slice(-24))); }
  function build() {
    box = document.createElement('div'); box.id = 'pomWeb'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Pomocník AI pro výběr dveří'); box.hidden = true;
    box.innerHTML = '<div class="pw-h">' + HLAVA + '<b>Falko · pomocník AI<small>' + (byt ? 'Poradí s výběrem dveří do bytu' : 'Poradí a dveře za vás nastaví') + '</small></b><button type="button" class="pw-x" aria-label="Zavřít">×</button></div><div id="pwBody" style="display:flex;flex-direction:column;flex:1;min-height:0"></div>';
    document.body.appendChild(box);
    $('.pw-x', box).addEventListener('click', function () { box.hidden = true; btn.hidden = false; });
    return box;
  }
  function open() {
    if (!hasKF && !byt) { location.href = 'konfigurator-erkado.html' + zamQ() + (zamQ() ? '&' : '?') + 'pomocnik=1'; return; }
    if (!box) build();
    box.hidden = false; btn.hidden = true;
    if (token) chat(); else gate();
  }
  btn.addEventListener('click', open);

  /* ── brána: telefon + e-mail + souhlas ── */
  function gate() {
    var b = $('#pwBody', box);
    var uvodT = byt ? 'Pomocník vám poradí s výběrem bezpečnostních dveří do bytu. Než začneme, nechte nám prosím na sebe kontakt, ať se vám můžeme ozvat s nabídkou.' : 'Pomocník vám poradí s barvou, dekorem, rozměry i kováním a dveře za vás rovnou nastaví v konfigurátoru. Než začneme, nechte nám prosím na sebe kontakt, ať se vám můžeme ozvat s nabídkou.';
    b.innerHTML = '<div class="pw-g"><p>' + uvodT + '</p>'
      + '<label>Telefon *<input type="tel" id="pwTel" inputmode="tel" autocomplete="tel" placeholder="777 123 456"></label>'
      + '<label>E-mail *<input type="email" id="pwEm" autocomplete="email"></label>'
      + '<label>Jméno (nepovinné)<input type="text" id="pwJm" autocomplete="name"></label>'
      + '<label class="pw-chk"><input type="checkbox" id="pwGd"><span>Souhlasím se zpracováním osobních údajů k vyřízení poptávky. Moje zprávy v rozhovoru zpracovává umělá inteligence (Claude od společnosti Anthropic). <a href="zasady-osobnich-udaju.html" target="_blank" rel="noopener">Zásady</a></span></label>'
      + '<div class="pw-err" id="pwErr" role="alert"></div><button type="button" class="pw-go" id="pwGo">Začít s pomocníkem</button></div>';
    var tel = $('#pwTel', b); tel.focus();
    $('#pwGo', b).addEventListener('click', function () {
      var t = tel.value.trim(), m = $('#pwEm', b).value.trim(), j = $('#pwJm', b).value.trim(), err = $('#pwErr', b);
      var tOk = /^\+?\d{9,14}$/.test(t.replace(/[\s\/-]/g, '')), mOk = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m);
      if (!tOk) { err.textContent = 'Vyplňte platný telefon.'; return; }
      if (!mOk) { err.textContent = 'Vyplňte platný e-mail.'; return; }
      if (!$('#pwGd', b).checked) { err.textContent = 'Potvrďte prosím souhlas se zpracováním údajů.'; return; }
      var go = $('#pwGo', b); go.disabled = true; err.textContent = '';
      post({ akce: 'start', tel: t, email: m, souhlas: true }).then(function (r) {
        if (!r.ok) { err.textContent = r.chyba || 'Nepodařilo se spustit pomocníka.'; go.disabled = false; return; }
        token = r.token; ss(KEY, token); fillLead({ tel: t, email: m, jmeno: j }); chat();
      }).catch(function () { err.textContent = 'Spojení se nepovedlo. Zkuste to prosím znovu.'; go.disabled = false; });
    });
  }
  function setVal(id, v) { var el = document.getElementById(id); if (el && v) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); } }
  function fillLead(c) {
    setVal('kfTel', c.tel); setVal('kfEmail', c.email);
    if (c.jmeno) { var p = c.jmeno.split(/\s+/); setVal('kfJmeno', p[0]); setVal('kfPrijmeni', p.slice(1).join(' ')); }
    var g = document.getElementById('kfGdpr'); if (g) g.checked = true;
    try { sessionStorage.setItem('bd-kf-gate', '1'); } catch (e) {}
    try {
      if (window.BDForm && window.BDForm.send) {
        var r = ['Telefon: ' + c.tel, 'E-mail: ' + c.email, c.jmeno && 'Jméno: ' + c.jmeno].filter(Boolean).join('\n');
        window.BDForm.send({ typ: 'poptavka', predmet: (byt ? 'Dveře do bytu – pomocník AI (kontakt před poptávkou)' : 'Konfigurátor ERKADO – pomocník AI (kontakt před odesláním poptávky)'), reply_to: c.email,
          telo: r + '\n\nZákazník spustil pomocníka AI' + (byt ? ' na stránce Dveře do bytu' : ' v konfigurátoru') + ' a nechal kontakt. Zavolat / napsat a nabídnout cenu a termín.\nSouhlas se zpracováním údajů: ano (včetně zpracování rozhovoru umělou inteligencí).' }).catch(function () {});
      }
    } catch (e) {}
  }

  /* ── chat ── */
  function post(obj) {
    return (window.BDOvereni && obj.akce === 'start' ? BDOvereni.fetch : fetch)(URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(obj) }).then(function (r) { return r.json(); });
  }
  function bubble(role, text) {
    var l = $('#pwList', box); var d = document.createElement('div'); d.className = 'pw-m ' + role; d.textContent = text;
    if (role === 'a') { var r = document.createElement('div'); r.className = 'pw-r'; r.innerHTML = HLAVA; r.appendChild(d); l.appendChild(r); }   // odpověď pomocníka s tváří maskota
    else l.appendChild(d);
    l.scrollTop = l.scrollHeight; return d;
  }
  function chat() {
    var b = $('#pwBody', box);
    b.innerHTML = '<div class="pw-b" id="pwList" aria-live="polite"></div><form class="pw-f" id="pwForm"><textarea id="pwIn" rows="1" maxlength="1000" placeholder="Napište, co hledáte…" aria-label="Vaše zpráva"></textarea><button type="submit" id="pwSend">Odeslat</button></form>';
    if (!hist.length) {
      bubble('a', byt ? 'Dobrý den, jsem Falko, pomocník AI Bezpečných dveří. Pomohu vám vybrat bezpečnostní dveře do bytu. Řekněte mi, co od dveří hlavně čekáte (bezpečnost, požární odolnost, odhlučnění) a jaký máte rozpočet.' : 'Dobrý den, jsem Falko, pomocník AI Bezpečných dveří. Pomohu vám vybrat vchodové dveře a rovnou je nastavím v konfigurátoru. Řekněte mi, jaký máte dům a jaké dveře si představujete (barva, styl, zasklení, rozpočet).');
      var ch = document.createElement('div'); ch.className = 'pw-chips';
      (byt ? ['Nejvyšší bezpečnost (PREMIUM 60)', 'Spíš levnější varianta', 'Nevím, poraďte mi'] : ['Moderní dům, tmavé dveře', 'Chci dřevodekor a co nejvíc světla', 'Nevím, poraďte mi']).forEach(function (t) {
        var x = document.createElement('button'); x.type = 'button'; x.textContent = t; x.addEventListener('click', function () { ch.remove(); poslat(t); }); ch.appendChild(x);
      });
      $('#pwList', box).appendChild(ch);
    } else hist.forEach(function (h) { bubble(h.role === 'user' ? 'u' : 'a', h.text); });
    var inp = $('#pwIn', box);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#pwForm', box).requestSubmit(); } });
    $('#pwForm', box).addEventListener('submit', function (e) { e.preventDefault(); var t = inp.value.trim(); if (t) { inp.value = ''; poslat(t); } });
    inp.focus();
  }

  /* ── stav konfigurátoru ↔ návrh pomocníka ── */
  function stavTxt() {
    var KF = window.KF, s = KF.state, r = KF.calc(), o = {
      rada: s.model, vzor: s.typ, provedeni: s.prov, konstrukce: s.kon, zarubne: s.zar, otevirani: (s.strana === 'P' ? 'levé' : 'pravé') + ', ' + (s.smer === 'ven' ? 'ven' : 'dovnitř') + ' (pohled zevnitř)',
      sirka: s.sirka, dekor: s.dekor, dvoubarevne: s.dvou, dekor_zevnitr: s.dvou === 'ne' ? undefined : s.dekor2, sklo: s.sklo, rc2: s.rc2, kovani: s.kov, kovani_povrch: s.kovB, madlo: s.madlo, madlo_delka: s.madloD, madlo_povrch: s.madloB,
      vyska_mm: s.vyska === 'miru' ? s.hc : 'standardní', sirka_mm: s.sirka === 'miru' ? s.sc : undefined,
      svetlik_horni_mm: s.sv.h ? s.sv.hv : 0, svetlik_vlevo_mm: s.sv.p ? s.sv.pw : 0, svetlik_vpravo_mm: s.sv.l ? s.sv.lw : 0,
      montaz: s.montaz, odber: s.odber, cena_s_dph: r && r.sDph, cena_celkem_s_dopravou_a_montazi: r && r.total
    };
    if (lastNote) o.upraveno_konfiguratorem = lastNote;
    if (r && r.warn && r.warn.length) o.upozorneni = r.warn.map(function (w) { return String(w).replace(/<[^>]+>/g, ''); }).slice(0, 4);
    return JSON.stringify(o);
  }
  function pouzit(n) {
    var KF = window.KF, s = KF.state, chtene = {}, mapa = { model: 'model', typ: 'typ', prov: 'prov', kon: 'kon', zar: 'zar', smer: 'smer', sirka: 'sirka', dekor: 'dekor', dvou: 'dvou', dekor2: 'dekor2', sklo: 'sklo', rc2: 'rc2', kov: 'kov', kovB: 'kovB', madlo: 'madlo', madloD: 'madloD', madloB: 'madloB', montaz: 'montaz', odber: 'odber' };
    if (!n || typeof n !== 'object') return;
    var klice = Object.keys(n); if (!klice.length) return;
    if (n.strana) n.strana = n.strana === 'leve' ? 'P' : 'L';   // v konfigurátoru je 'P' = „levé“ (pohled zevnitř)
    ['model', 'typ', 'prov', 'kon', 'zar', 'smer', 'strana', 'sirka', 'dekor', 'dvou', 'dekor2', 'sklo', 'rc2', 'kov', 'kovB', 'madlo', 'madloD', 'madloB', 'montaz', 'odber'].forEach(function (k) {
      if (!(k in n)) return;
      if (k === 'model' && n.model !== s.model) { s.typ = 1; s.prov = ''; }   // normalize() doplní platný vzor a provedení
      s[k] = k === 'typ' ? +n[k] : n[k]; chtene[k] = s[k];
    });
    // rozměry na míru a světlíky (mm); u světlíků 0 = zrušit
    var rozm = [];
    if ('vyska_mm' in n) { s.vyska = 'miru'; s.hc = String(n.vyska_mm); chtene.vyska = 'miru'; rozm.push(['hc', String(n.vyska_mm)]); }
    if ('sirka_mm' in n) { s.sirka = 'miru'; s.sc = String(n.sirka_mm); chtene.sirka = 'miru'; rozm.push(['sc', String(n.sirka_mm)]); }
    [['sv_h', 'h', 'hv'], ['sv_p', 'p', 'pw'], ['sv_l', 'l', 'lw']].forEach(function (x) {
      if (!(x[0] in n)) return;
      if (n[x[0]] > 0) { s.sv[x[1]] = true; s.sv[x[2]] = String(n[x[0]]); chtene['sv.' + x[1]] = true; } else { s.sv[x[1]] = false; }
    });
    if (n.dvou && n.dvou !== 'ne' && !n.dekor2) { s.dekor2 = s.dekor2 === s.dekor ? 'bily-mat' : s.dekor2; }
    s.step = Math.min(s.step, 2);
    KF.render();
    var zm = [];
    rozm.forEach(function (r) { if (String(s[r[0]]) !== r[1]) zm.push(r[0] + ': chtěl jsem ' + r[1] + ', konfigurátor má ' + s[r[0]]); });
    Object.keys(chtene).forEach(function (k) { if (k.indexOf('sv.') === 0) { if (!s.sv[k.slice(3)]) zm.push(k + ': světlík se nepodařilo zapnout'); return; } if (String(s[k]) !== String(chtene[k])) zm.push(k + ': chtěl jsem ' + chtene[k] + ', konfigurátor nastavil ' + s[k]); });
    lastNote = zm.join('; ');
    try { var kf = document.querySelector('.kf-prev, #kfPrev'); if (kf && kf.scrollIntoView && window.innerWidth > 980) kf.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {}
  }

  var busy = false;
  function poslat(text) {
    if (busy) return; busy = true;
    var send = $('#pwSend', box); send.disabled = true;
    hist.push({ role: 'user', text: text }); bubble('u', text); ulozHist();
    var dots = document.createElement('div'); dots.className = 'pw-dots'; dots.textContent = 'Falko píše…'; $('#pwList', box).appendChild(dots);
    post({ akce: 'chat', token: token, zpravy: hist.slice(-16), stav: hasKF ? stavTxt() : undefined }).then(function (r) {
      dots.remove(); busy = false; send.disabled = false;
      if (!r.ok) {
        if (r.znovu) { token = null; ss(KEY, null); bubble('s', r.chyba); gate(); return; }
        bubble('s', r.chyba || 'Pomocník se teď nemůže ozvat.'); return;
      }
      var hasN = r.nastaveni && Object.keys(r.nastaveni).length;
      if (hasN) pouzit(r.nastaveni); else lastNote = '';
      hist.push({ role: 'assistant', text: r.text }); bubble('a', r.text); ulozHist();
      if (hasN) bubble('s', 'Dveře v konfigurátoru jsou nastavené. Cenu a náhled vidíte na stránce' + (window.innerWidth <= 980 ? ' (zavřete okno křížkem)' : ' vedle') + '.');
    }).catch(function () { dots.remove(); busy = false; send.disabled = false; bubble('s', 'Spojení se nepovedlo. Zkuste to prosím znovu.'); });
  }

  if ((hasKF || byt) && /[?&]pomocnik=1/.test(location.search)) setTimeout(open, 400);
})();
