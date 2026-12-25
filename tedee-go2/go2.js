/* tedee GO2 k PREMIUM 60 (22. 12. 2026, Zdeněk: levnější varianta vedle tedee PRO, 4 990 Kč, na webu od nového roku).
   Do GO2_OD je vše skryté. Ukázka předem: ?go2=ukazka v adrese. Stejné datum a cena jsou v poptavka-dvere.js
   a poptavka-dvere-nova.js (P60_GO2_OD, P60_GO2_CENA).
   Prvky [data-go2] se od data ukážou, [data-go2-pred] naopak skryjí. 3D prohlížeč se stáhne až po klepnutí na tlačítko. */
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
  /* 3D krabice jen po klepnutí (25. 12. 2026: na skládacím telefonu Honor zčernala celá stránka). Výchozí je obyčejný
     obrázek; když 3D nejde načíst nebo telefon ztratí grafiku, obrázek se vrátí. */
  var box = document.getElementById('go2Model'), popis = document.getElementById('go2Popis');
  var tl = box && box.querySelector('button');
  if (!tl) return;
  var mv = null, cas = 0;
  function zpet(text) {
    clearTimeout(cas); box.classList.remove('hotovo');
    if (mv) { mv.remove(); mv = null; }
    tl.disabled = false; tl.hidden = false; popis.textContent = text;
  }
  function chyba() { zpet('3D náhled se na tomto zařízení nepodařilo zobrazit.'); }
  tl.addEventListener('click', function () {
    if (mv) return;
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
    });
    mv.addEventListener('error', chyba);   // i ztráta grafiky (webglcontextlost)
    box.appendChild(mv);
    cas = setTimeout(chyba, 30000);
    if (!window.customElements || !customElements.get('model-viewer')) {
      var s = document.createElement('script'); s.type = 'module'; s.src = 'tedee-go2/model-viewer.min.js?v=4.4.0'; s.onerror = chyba; document.head.appendChild(s);
    }
  });
  tl.hidden = false;
})();
