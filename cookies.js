/* Cookie lišta se souhlasem + TOPlist (jednoduché počítadlo návštěv, spouští se vždy)
   + Meta Pixel a Google tag / Google Analytics 4 (jen po souhlasu „Přijmout vše“).
   Volba se ukládá do localStorage: cookiesConsent = 'necessary' | 'all', cookiesV = '2' (verze lišty se souhlasem).
   + vlastní měření, odkud návštěvník přišel (26. 12. 2026, viz zdroj() níže; přehled je v kartotéce: Správa → Využití aplikace).
   Měření událostí z formulářů: window.bdTrack('Lead', {content_name: '…'}) – bez souhlasu nic neodešle. */
(function () {
  var K = 'cookiesConsent', V = 'cookiesV', TL_ID = '1834438', PIXEL_ID = '1054926990916638', GA_ID = 'G-9QM2FDY78P';
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(K, v); localStorage.setItem(V, '2'); localStorage.setItem('cookiesOk', '1'); } catch (e) {} }
  function toplist() {
    if (window.__toplistLoaded) return; window.__toplistLoaded = true;
    var i = new Image(1, 1); i.alt = 'TOPlist';
    i.src = 'https://toplist.cz/dot.asp?id=' + TL_ID + '&http=' + encodeURIComponent(document.referrer || '') +
      '&wi=' + screen.width + '&he=' + screen.height + '&cd=' + screen.colorDepth + '&t=' + encodeURIComponent(document.title);
  }
  /* Meta Pixel – standardní kód od Mety, načte se až po souhlasu */
  function pixel() {
    if (window.fbq) return;
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0;
      t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', PIXEL_ID);
    window.fbq('track', 'PageView');
  }
  /* Google tag (GA4 G-9QM2FDY78P, propojené s Google Ads – konverze se do Ads přenášejí z GA4), načte se až po souhlasu */
  function gtagLoad() {
    if (window.__gtagLoaded) return; window.__gtagLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', { ad_storage: 'granted', analytics_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted' });
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);
    var t = document.createElement('script'); t.async = true; t.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(t);
  }
  /* Odkud návštěvník přišel → náš server (formulare.dvere.app/navsteva.php). Posílá se jen doména odkazujícího webu, označení reklamy z adresy (utm, druh
     reklamního kódu, ne jeho hodnota) a stránka. Bez souhlasu se do prohlížeče nic neukládá; po „Přijmout vše“ si prohlížeč zdroj pamatuje 30 dní (bd-zdroj),
     aby šla poptávka přiřadit reklamě i při pozdějším návratu. Otevření webu s ?nemerit=1 měření v tomto prohlížeči vypne, ?nemerit=0 zapne. */
  var ZDROJ_URL = 'https://formulare.dvere.app/navsteva.php', prichod = null;
  function pamatujZdroj() {
    if (!prichod || get(K) !== 'all' || get(V) !== '2') return;
    try { localStorage.setItem('bd-zdroj', JSON.stringify(prichod)); } catch (e) {}
  }
  function zdroj() {
    var q; try { q = new URLSearchParams(location.search); } catch (e) { return; }
    if (q.has('nemerit')) {
      try { if (q.get('nemerit') === '0') localStorage.removeItem('bd-nemerit'); else localStorage.setItem('bd-nemerit', '1'); } catch (e) {}
      alert(q.get('nemerit') === '0' ? 'Měření návštěv je v tomto prohlížeči zapnuté.' : 'Hotovo. Návštěvy z tohoto prohlížeče se nebudou počítat.');
    }
    if (get('bd-nemerit') || navigator.webdriver || !/(^|\.)bezpecne-dvere\.cz$/.test(location.hostname) || /\/poptavka-nova/.test(location.pathname)) return;
    function posli(a, o) {
      var b = new URLSearchParams(); b.set('a', a); for (var k in o || {}) if (o[k]) b.set(k, o[k]);
      try { if (navigator.sendBeacon && navigator.sendBeacon(ZDROJ_URL, b)) return; } catch (e) {}
      try { fetch(ZDROJ_URL, { method: 'POST', body: b, keepalive: true, credentials: 'omit' }).catch(function () {}); } catch (e) {}
    }
    var ref = ''; try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) {}
    var kod = q.has('gclid') || q.has('gbraid') || q.has('wbraid') || q.has('gad_source') ? 'g' : q.has('sznclid') ? 's' : q.has('fbclid') ? 'f' : '';
    var v = { r: ref, us: q.get('utm_source'), um: q.get('utm_medium'), uc: q.get('utm_campaign') || (q.get('gad_campaignid') ? 'kampaň č. ' + q.get('gad_campaignid') : ''), k: kod };
    var nav = window.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
    if (!nav || (nav.type !== 'reload' && nav.type !== 'back_forward')) {
      var z = { u: location.pathname }; for (var k in v) z[k] = v[k];
      if (v.us || kod || (ref && !/(^|\.)(bezpecne-dvere\.cz|dvere\.app)$/.test(ref))) { v.t = Date.now(); prichod = v; pamatujZdroj(); }
      else if (!ref && get(K) === 'all' && get(V) === '2') {
        try { var d = JSON.parse(localStorage.getItem('bd-zdroj') || 'null'); if (d && Date.now() - d.t < 30 * 864e5) z.p = JSON.stringify(d); else localStorage.removeItem('bd-zdroj'); } catch (e) {}
      }
      posli('navsteva', z);
    }
    var s = 0, h = setInterval(function () { if (document.visibilityState === 'visible' && ++s >= 30) { clearInterval(h); posli('zajem'); } }, 1000);
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href^="tel:"],a[href*="wa.me/"]') : null; if (a) posli('volani');
    }, true);
  }
  function marketing() { pixel(); gtagLoad(); pamatujZdroj(); }
  window.bdTrack = function (ev, params) {
    try {
      if (get(K) === 'all' && get(V) === '2') {
        marketing(); window.fbq('track', ev, params || {});
        if (ev === 'Lead') {
          var src = (params && params.content_name) || '';
          window.gtag('event', 'generate_lead', { lead_source: src });
          // konverze „Žádost o nabídku“ v Google Ads = událost GA4 ads_conversion__dost_o_nab_dku_1 (původně načtení stránky /poptavka na starém webu)
          window.gtag('event', 'ads_conversion__dost_o_nab_dku_1', { lead_source: src });
        }
      }
    } catch (e) {}
  };
  function bar() {
    var b = document.getElementById('cookieBar');
    if (!b) { b = document.createElement('div'); b.className = 'cookie-bar'; b.id = 'cookieBar'; document.body.appendChild(b); }
    b.classList.remove('hidden');
    b.innerHTML = '<span>Používáme nezbytné cookies, počítadlo návštěv TOPlist a vlastní měření, odkud návštěvníci přišli. S vaším souhlasem i Meta Pixel (Facebook) a Google Analytics / Google Ads, ' +
      'abychom věděli, které naše reklamy fungují. <a href="/cookies.html" style="color:inherit;text-decoration:underline">Více informací</a></span>' +
      '<span style="display:flex;gap:.5rem;flex-wrap:wrap">' +
      '<button type="button" class="btn" id="ckNec" style="padding:0.5rem 1.2rem;font-size:0.82rem;background:transparent;color:#fff;border-color:rgba(255,255,255,.55);">Jen nezbytné</button>' +
      '<button type="button" class="btn btn-primary" id="ckAll" style="padding:0.5rem 1.2rem;font-size:0.82rem;">Přijmout vše</button></span>';
    document.getElementById('ckNec').onclick = function () { set('necessary'); try { localStorage.removeItem('bd-zdroj'); } catch (e) {} b.classList.add('hidden'); };
    document.getElementById('ckAll').onclick = function () { set('all'); b.classList.add('hidden'); marketing(); };
  }
  window.bdCookies = { reset: function () { try { localStorage.removeItem(K); localStorage.removeItem(V); localStorage.removeItem('cookiesOk'); localStorage.removeItem('bd-zdroj'); } catch (e) {} bar(); } };
  function init() {
    toplist();
    try { zdroj(); } catch (e) {}
    if (get(V) !== '2' || get(K) === null) bar();   // starší „informační“ potvrzení se nepočítá jako souhlas
    else if (get(K) === 'all') marketing();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
