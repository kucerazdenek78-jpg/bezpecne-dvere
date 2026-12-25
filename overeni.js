/* Kontrola na pozadí proti robotům (25. 12. 2026). Zákazník nic neopisuje ani nevidí.
   Při první práci se stránkou (dotyk, klávesa, vstup do políčka) si prohlížeč vyzvedne podepsanou značku z formulare.dvere.app/overeni.php
   a k odeslanému formuláři ji přidá v poli _ov. Server ji ověří v lib/overeni.php. Použití: BDOvereni.fetch(url, opts) místo fetch(url, opts).
   Když se značku nepodaří získat, formulář se odešle i bez ní. Když ji server nepřijme (vypršela), vezme se nová a odešle se ještě jednou. */
(function (w) {
  'use strict';
  if (w.BDOvereni) return;
  var URL_OV = 'https://formulare.dvere.app/overeni.php', MIN = 3200, MAX = 12 * 3600 * 1000;   // server chce značku starou nejméně 2 s a nejvíc 24 h
  var znacka = null, slib = null;

  function vezmi() {
    if (znacka && Date.now() - znacka.cas < MAX) return Promise.resolve(znacka);
    if (slib) return slib;
    var ctl = typeof AbortController === 'function' ? new AbortController() : null, t = setTimeout(function () { if (ctl) ctl.abort(); }, 6000);
    slib = w.fetch(URL_OV, { cache: 'no-store', credentials: 'omit', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.json(); })
      .then(function (j) { znacka = j && j.ov ? { ov: j.ov, cas: Date.now() } : null; return znacka; })
      .catch(function () { return null; })
      .then(function (z) { clearTimeout(t); slib = null; return z; });
    return slib;
  }
  function pripravena() {   // značka, která už je dost stará
    return vezmi().then(function (z) {
      var zbyva = z ? MIN - (Date.now() - z.cas) : 0;
      return zbyva > 0 ? new Promise(function (ok) { setTimeout(function () { ok(z); }, zbyva); }) : z;
    });
  }
  function pridej(o, z) {
    if (!z) return o;
    if (typeof FormData !== 'undefined' && o.body instanceof FormData) { o.body.delete('_ov'); o.body.append('_ov', z.ov); return o; }
    var n = {}, d; for (var k in o) n[k] = o[k];
    try { d = JSON.parse(o.body); d._ov = z.ov; n.body = JSON.stringify(d); } catch (e) {}
    return n;
  }
  function posli(url, o) {
    return pripravena().then(function (z) { return w.fetch(url, pridej(o, z)); }).then(function (r) {
      if (r.status !== 403) return r;
      return r.clone().json().catch(function () { return null; }).then(function (j) {
        if (!j || j.kod !== 'overeni') return r;
        znacka = null;
        return pripravena().then(function (z) { return z ? w.fetch(url, pridej(o, z)) : r; });
      });
    });
  }
  ['pointerdown', 'touchstart', 'keydown', 'focusin'].forEach(function (u) {
    w.addEventListener(u, function f() { w.removeEventListener(u, f, true); vezmi(); }, true);
  });
  w.BDOvereni = { fetch: posli };
})(window);
