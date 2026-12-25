/* tedee GO2 k PREMIUM 60 (22. 12. 2026, Zdeněk: levnější varianta vedle tedee PRO, 4 990 Kč, na webu od nového roku).
   Do GO2_OD je vše skryté. Ukázka předem: ?go2=ukazka v adrese. Stejné datum a cena jsou v poptavka-dvere.js
   a poptavka-dvere-nova.js (P60_GO2_OD, P60_GO2_CENA).
   Prvky [data-go2] se od data ukážou, [data-go2-pred] naopak skryjí. 3D prohlížeč se stáhne, až je krabice blízko obrazovky. */
(function () {
  var GO2_OD = '2027-01-01';
  var d = new Date();
  var dnes = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  if (dnes < GO2_OD && !/[?&]go2=ukazka(&|$)/.test(location.search)) return;
  document.querySelectorAll('[data-go2]').forEach(function (e) { e.hidden = false; });
  document.querySelectorAll('[data-go2-pred]').forEach(function (e) { e.hidden = true; });
  if (dnes < GO2_OD) document.querySelectorAll('a[href^="tedee.html"]').forEach(function (a) {   // ukázka: zůstat v ukázce i po kliknutí
    var h = a.getAttribute('href').split('#'); a.setAttribute('href', h[0] + (h[0].indexOf('?') < 0 ? '?' : '&') + 'go2=ukazka' + (h[1] ? '#' + h[1] : ''));
  });
  /* 3D krabice se spustí sama, až je blízko obrazovky (Zdeněk 25. 12. 2026: „od 1. ledna tam dej rovnou 3d“). Pod ní je
     obyčejný obrázek: ukazuje se, než se 3D načte, a vrátí se, když 3D selže. Na skládacím telefonu Honor stránka jednou celá
     zčernala, proto si prohlížeč pamatuje nedokončený nebo nepovedený pokus a příště nechá obrázek s tlačítkem. */
  var box = document.getElementById('go2Model'), popis = document.getElementById('go2Popis');
  var tl = box && box.querySelector('button');
  if (!tl) return;
  var mv = null, cas = 0, KLIC = 'bd-go2-3d';
  function pamet(v) {   // bez parametru čte, null maže
    try {
      if (v === undefined) return localStorage.getItem(KLIC);
      if (v === null) localStorage.removeItem(KLIC); else localStorage.setItem(KLIC, v);
    } catch (e) { /* úložiště vypnuté: 3D se jen zkusí pokaždé */ }
    return null;
  }
  function zpet(text) {
    clearTimeout(cas); box.classList.remove('hotovo');
    if (mv) { mv.remove(); mv = null; }
    tl.disabled = false; tl.hidden = false; popis.textContent = text;
  }
  function chyba() { pamet('nejde'); zpet('3D náhled se na tomto zařízení nepodařilo zobrazit.'); }
  function spust() {
    if (mv) return;
    pamet('zkousim');
    tl.disabled = true; popis.textContent = 'Načítám 3D náhled…';
    mv = document.createElement('model-viewer');
    var vlastnosti = {
      src: 'tedee-go2/tedee-go2-krabice.glb?v=1', alt: '3D model krabice chytrého zámku tedee GO2', loading: 'eager',
      'camera-controls': '', 'touch-action': 'pan-y', 'interaction-prompt': 'none', exposure: '0.92',
      'camera-orbit': '-32deg 76deg 0.46m', 'min-camera-orbit': 'auto 20deg 0.24m', 'max-camera-orbit': 'auto 110deg 0.6m'
    };
    Object.keys(vlastnosti).forEach(function (k) { mv.setAttribute(k, vlastnosti[k]); });
    mv.innerHTML = '<div slot="progress-bar"></div>';
    mv.addEventListener('load', function () {
      clearTimeout(cas); box.classList.add('hotovo'); tl.hidden = true; popis.textContent = 'Krabici otočíte prstem nebo myší.';
      cas = setTimeout(function () { pamet(null); }, 4000);   // vydrželo to, příště zase rovnou
    });
    mv.addEventListener('error', chyba);   // i ztráta grafiky (webglcontextlost)
    box.appendChild(mv);
    cas = setTimeout(chyba, 30000);
    if (!window.customElements || !customElements.get('model-viewer')) {
      var s = document.createElement('script'); s.type = 'module'; s.src = 'tedee-go2/model-viewer.min.js?v=4.4.0'; s.onerror = chyba; document.head.appendChild(s);
    }
  }
  tl.addEventListener('click', spust);
  window.addEventListener('pagehide', function () { if (pamet() === 'zkousim') pamet(null); });   // běžný odchod není pád
  if (pamet() || !('IntersectionObserver' in window)) { tl.hidden = false; return; }
  var io = new IntersectionObserver(function (z) {
    if (z.some(function (x) { return x.isIntersecting; })) { io.disconnect(); spust(); }
  }, { rootMargin: '300px' });
  io.observe(box);
})();
