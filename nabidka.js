/* Cenová nabídka (prodejce): jedna kategorie dveří, libovolně položek, sleva na položku i celková.
   Odeslání: server formulare.dvere.app – typ 'nabidka' (interně, kartotéka) + 'objednavka_zakaznik' (e-mail zákazníkovi s PDF). */
(function () {
  'use strict';
  var KAT = { byt: 'Dveře do bytu', dum: 'Dveře do domu', interier: 'Interiérové dveře' };
  var PRODAVACI = ['Kučerová', 'Kučera Zd.'];
  var CC = 'chci@bezpecne-dvere.cz';
  var KATALOG = window.NB_KATALOG || [];          // dveře do bytu: modely a odstíny z formuláře poptávky
  var form = document.getElementById('nb');
  var OBJ = form.getAttribute('data-mode') === 'objednavka';   // objednávka (interiér / dům) × cenová nabídka
  var KATS = OBJ ? ['dum', 'interier'] : ['byt', 'dum', 'interier'];
  var ZALOHA_PROC = 70;   // záloha u dveří na míru a interiérových dveří: 70 % z ceny zakázky
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var kc = function (n) { return Math.round(n).toLocaleString('cs-CZ').replace(/\s/g, ' ') + ' Kč'; };
  var int = function (v) { var x = parseInt(String(v == null ? '' : v).replace(/\s/g, ''), 10); return isNaN(x) ? 0 : x; };
  var st = { kat: '', rows: [], rozp: false, rozpBuf: null, rozpName: '', rozpPages: 0 };   // rows: {model, odstin, nazev, popis, ks, cena, sleva}; rozp = rozpočet z jiného programu (PDF) místo položek
  var fv = function (n) { return form.elements[n] ? String(form.elements[n].value).trim() : ''; };

  /* dveře do bytu i do domu: jedny dveře na adresu (víc kusů jen u interiérových) */
  function limited() { return st.kat === 'byt' || st.kat === 'dum'; }
  function katMod(k) { var r = null; KATALOG.forEach(function (m) { if (m.k === k) r = m; }); return r; }
  function nextNumber() { var t = new Date(), p = function (n) { return String(n).padStart(2, '0'); }; return 'NAB-' + t.getFullYear() + '-' + p(t.getMonth() + 1) + p(t.getDate()) + '-' + p(t.getHours()) + p(t.getMinutes()); }

  var VIZ = window.VIZ_DATA || { domovni: [], interier: [] };
  var DEF_ZAHRNUJE = 'Montáž na klíč, odvoz starých dveří a hrubý úklid. Doprava do 40 km zdarma, 41–80 km 1 200 Kč, dál dle dohody.';
  /* interiérové dveře: akční ceník 10/2026 (akciovy-katalog.pdf, str. 4, 7–10), komplet dveře + zárubeň, Kč BEZ DPH; rozsahy = tloušťka zdi (zárubně). Cena platí pro šířky 60–90 cm. */
  var INT_MONTAZ = 1800, INT_BOURANI = 2000, INT_DPH_MONT = 12, INT_DPH_BEZ = 21;   /* vybourání stávající zárubně + příprava otvoru vč. odvozu materiálu: 2 000 Kč bez DPH / ks (Zdeněk 29. 10.) */
  var R1 = ['80–180 mm', '180–300 mm'], R2 = ['75–179 mm', '180–299 mm'];
  var LF = { r: R2, v: { 'Dub evropský': [5650, 6250], 'Bílá': [5650, 6250], 'Dub popelavý': [5650, 6250], 'Kašmír matný': [6400, 7150], 'Světle šedá matná': [4900, 5550] } };
  var INT_CENIK = {
    'PATRAS': { r: R1, c: [5450, 6020] }, 'KAVALA': { r: R1, c: [5450, 6020] }, 'LARISA': { r: R1, c: [4300, 4850] },
    'FRÉZIA 1': { r: R1, c: [7000, 7550] }, 'FRÉZIA 9': { r: R1, c: [8800, 9200] }, 'NEMÉZIA 14': { r: R1, c: [7050, 7600] },
    'LAURENCIA 1': { r: R1, c: [6850, 7400] }, 'ALTAMURA 1': { r: ['80–195 mm', '195–315 mm'], c: [8050, 8400] }, 'ALTAMURA 1 – falcové': { r: R1, c: [4900, 5450] },
    'LINEA FORTE 5': LF, 'AVERSA 1': LF,
    'NORMA DECOR 1': { r: R2, v: { 'Dub evropský': [3850, 4450], 'Dub popelavý': [3850, 4450], 'Bílá': [4650, 5300], 'Světle šedá matná': [3900, 4450] } },
    'CPL 1.1': { r: ['75–180 mm', '180–300 mm'], c: [5650, 6000] }, 'DECOR P': { r: ['75–180 mm', '180–300 mm'], c: [4750, 5200] }, 'VERTE HOME G.4': { r: ['75–180 mm', '180–300 mm'], c: [6300, 6800] }
  };
  /* dekory ERKADO (konfigurátor: konfigurator-erkado/erkado-data.js) – vzorky pro výběr u dveří do domu */
  var ERK_DEKORY = [["bily-mat","Bílý mat"],["dub-turner","Dub turner"],["hedvabny-antracit","Hedvábný antracit"],["hladky-antracit","Hladký antracit"],["strukturovany-antracit","Strukturovaný antracit"],["cerna","Černá"],["dub-antracit","Dub antracit"],["seda","Šedá"],["bahenni-dub","Bahenní dub"],["dub-stredne-hnedy","Dub středně hnědý"],["orech","Ořech"],["dub-zlaty","Dub zlatý"],["winchester","Winchester"],["borovice-horska","Borovice horská"],["borovice-bila","Borovice bílá"],["dub-prirodni","Dub přírodní"],["dub-prirodni-pricny","Dub přírodní příčný"],["dub-surovy","Dub surový"]];
  (function () { var c = document.createElement('style'); c.textContent =
    '.nb-cur{display:flex;gap:.8rem;align-items:center;margin:.3rem 0 .7rem}.nb-cur img{width:54px;height:100px;object-fit:contain;background:#f2f4f3;border-radius:8px;border:1px solid #e3e8e5}' +
    '.nb-sw{display:flex;flex-wrap:wrap;gap:.5rem;margin:.3rem 0 .8rem}.nb-sw button{border:2px solid #dde3df;background:#fff;border-radius:10px;padding:.3rem;cursor:pointer;width:92px;font:inherit;font-size:.78rem;line-height:1.2;color:#222;text-align:center}' +
    '.nb-sw button img{display:block;width:100%;height:110px;object-fit:contain;background:#f2f4f3;border-radius:6px;margin-bottom:.25rem}.nb-sw.tex button img{height:64px;object-fit:cover}.nb-sw button.on{border-color:#1d8f4e;box-shadow:0 0 0 2px #1d8f4e33}' +
    '.nb-sk{display:inline-block;background:#1d8f4e;color:#fff;font-size:.68rem;font-weight:700;border-radius:99px;padding:.05rem .45rem;margin-top:.15rem}.nb-ob{display:inline-block;background:#e9ecea;color:#555;font-size:.68rem;font-weight:700;border-radius:99px;padding:.05rem .45rem}' +
    '.nb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:.7rem;padding:1rem;overflow:auto}.nb-card{border:1.5px solid #dde3df;border-radius:12px;background:#fff;padding:.5rem;cursor:pointer;text-align:left;font:inherit;color:#222}' +
    '.nb-card img{display:block;width:100%;height:190px;object-fit:contain;background:#f2f4f3;border-radius:8px;margin-bottom:.4rem}.nb-card b{display:block;font-size:.95rem}.nb-card small{display:block;color:#666;font-size:.78rem;margin:.15rem 0}' +
    '@media (hover:hover){.nb-card:hover,.nb-sw button:hover{border-color:#1d8f4e}}';
    document.head.appendChild(c); })();
  var INT_ZAHRNUJE = 'Montáž zárubně, osazení dveřního křídla a montáž kování do připraveného otvoru: ' + '1 800 Kč bez DPH za dveře, platí jen když dveře, zárubně i kování kupujete u nás. Vše ostatní se určí až po prohlídce a zaměření technikem. Vybourání stávající zárubně a příprava otvoru včetně odvozu materiálu (na přání): 2 000 Kč bez DPH za kus. Doprava do 40 km zdarma, 41–80 km 1 200 Kč, dál dle dohody.';
  var DEF_PLATBA = 'Záloha se hradí po potvrzení objednávky, doplatek po montáži hotově.';
  /* objednávka na IČO – firma, OSVČ, SVJ (Zdeněk 14. 12. 2026): záloha 70 %, doplatek hotově při předání, jinak připsaný na účet den před montáží */
  var ICO_DOPL = 'hotově při předání, nebo převodem tak, aby byl připsán na účet zhotovitele nejpozději den před termínem montáže';
  function icoDopl() { return (window.BDPlatba && window.BDPlatba.ICO_DOPLATEK) || ICO_DOPL; }
  function icoNab() { return !OBJ && !!(form.elements.ico_odber && form.elements.ico_odber.checked); }   /* nabídka: zaškrtnuto „odebírá na IČO“ */
  function icoPlatba() { return 'Odběr na IČO (firma, OSVČ, SVJ): záloha 70 % z ceny zakázky se hradí po potvrzení objednávky, doplatek ' + icoDopl() + '. Bez zaplaceného doplatku klíče od dveří nepředáváme.'; }
  var lastDef = { zahrnuje: '', platba: '' };

  /* ── kategorie ── */
  function setDefaults() {
    var z = form.elements.zahrnuje, p = form.elements.platba;
    var nz = st.kat === 'byt' ? DEF_ZAHRNUJE : st.kat === 'interier' ? INT_ZAHRNUJE : '', np = icoNab() ? icoPlatba() : st.kat === 'byt' ? DEF_PLATBA : '';
    if (z && (z.value === '' || z.value === lastDef.zahrnuje)) z.value = nz;
    if (p && (p.value === '' || p.value === lastDef.platba)) p.value = np;
    lastDef.zahrnuje = nz; lastDef.platba = np;
  }
  function renderKat() {
    $('#nbKat').innerHTML = KATS.map(function (k) {
      return '<label class="pq-opt pq-chip"><input type="radio" name="kat" value="' + k + '"' + (st.kat === k ? ' checked' : '') + '>' + KAT[k] + '</label>';
    }).join('');
    var katHelp = st.kat === 'byt' ? 'Dveře do bytu: výběr jako v poptávce (obrázky, barvy, kování, příplatky); cena se spočítá sama. Do PDF jde karta dveří s obrázkem, barvou a všemi parametry.' :
      st.kat ? (st.kat === 'dum' ? 'Vyberte model ERKADO a dekor, pak „🧮 Spočítat cenu v konfigurátoru“: vzor, konstrukce, rozměr, kování a montáž se nastaví v konfigurátoru a cena (podle katalogu ERKADO 2026) se doplní sama. Jiné dveře zadáte ručně.' : 'Vyberte model z katalogu (obrázek a odstíny se doplní sami) nebo zadejte vlastní dveře. Rozměr, zárubeň a kování doplňte u položky; cenu vč. DPH zadáváte ručně.') : 'Nejdřív vyberte kategorii.';
    $('#nbKatHint').textContent = (limited() ? 'Na jednu adresu lze ' + (OBJ ? 'objednat' : 'nabídnout') + ' jedny dveře (' + (st.kat === 'byt' ? 'do bytu' : 'do domu') + '). Další dveře patří do samostatné ' + (OBJ ? 'objednávky' : 'nabídky') + '. ' : '') + (st.rows.length ? 'Při změně kategorie se zadané položky odstraní. ' : '') + katHelp;
    $('#nbAdd').disabled = !st.kat || (limited() && st.rows.length >= 1);
    var kb = $('#nbAddKov');
    if (!kb && KOV.length) { kb = document.createElement('button'); kb.type = 'button'; kb.id = 'nbAddKov'; kb.className = 'btn btn-outline'; kb.style.marginLeft = '.5rem'; kb.textContent = '+ Přidat kování (kliky)'; $('#nbAdd').parentNode.appendChild(kb); }
    if (kb) kb.hidden = st.kat !== 'interier';
    renderMode();
  }

  /* ── rozpočet z jiného programu (PDF): jen dveře do domu a interiérové; místo položek se nahraje PDF ── */
  function rozpOk() { return st.kat === 'dum' || st.kat === 'interier'; }
  function defUvod(k) {
    return 'Dobrý den,\nděkujeme za Váš zájem. Na základě Vašeho požadavku jsme pro Vás připravili cenovou nabídku na ' + (k === 'interier' ? 'interiérové dveře' : 'vchodové dveře do domu') +
      '. Podrobný rozpis položek, rozměrů, provedení a cen najdete v přiloženém rozpočtu za touto stranou.\n' +
      'Jsme rodinná firma z Mostu a působíme od roku 1996. Dveře si můžete prohlédnout naživo v naší vzorkovně KK SYSTEM, Obchodní 36, Most. Nabídku Vám rádi vysvětlíme nebo upravíme podle Vašich přání.';
  }
  var lastUvod = '';
  function ensureRozpUI() {
    if ($('#nbRozpVolba')) return;
    var fs = $('#nbRows').parentNode, box = document.createElement('div');
    box.innerHTML = '<div id="nbRozpVolba" class="pq-chips" style="margin-bottom:1rem" hidden>' +
      '<label class="pq-opt pq-chip"><input type="radio" name="zadani" value="polozky" checked>Položky ručně</label>' +
      '<button type="button" class="pq-opt pq-chip" id="nbTral" style="font:inherit;cursor:pointer" hidden>🚪 Detailní konfigurátor ERKADO</button>' +
      '<label class="pq-opt pq-chip"><input type="radio" name="zadani" value="rozpocet">Rozpočet z jiného programu (PDF)</label></div>' +
      '<div id="nbRozp" hidden>' +
      '<p class="pq-help" style="margin:0 0 .8rem">Nahrajte rozpočet z programu jako PDF. Zákazník dostane jedno PDF: naše úvodní strana (zákazník, předmět, cena, ' + (OBJ ? 'platba, smluvní ujednání a podpisy' : 'podmínky nabídky') + ') a za ní celý rozpočet.</p>' +
      '<label class="pq-f">Rozpočet (PDF) *<input type="file" id="nbRozpFile" accept="application/pdf,.pdf"></label>' +
      '<p class="pq-help" id="nbRozpInfo" style="margin:.3rem 0 .8rem"></p>' +
      '<div class="pq-grid2">' +
      '<label class="pq-f">Předmět ' + (OBJ ? 'objednávky' : 'nabídky') + ' (krátce, jde do PDF a kartotéky) *<input name="rozp_popis" placeholder="např. Interiérové dveře 5 ks vč. zárubní a kování"></label>' +
      '<label class="pq-f">Číslo rozpočtu v programu (volitelné)<input name="rozp_cislo"></label>' +
      '<label class="pq-f">Cena celkem vč. DPH (Kč) *<input name="rozp_cena" inputmode="numeric" placeholder="0"></label></div>' +
      (OBJ ? '' : '<label class="pq-f" style="margin-top:.8rem">Úvodní text nabídky (jde do PDF, lze upravit)<textarea name="uvod" rows="6"></textarea></label>') +
      '</div>';
    while (box.firstChild) fs.insertBefore(box.firstChild, fs.children[1] || null);
  }
  function renderMode() {
    ensureRozpUI();
    if (!rozpOk()) st.rozp = false;
    $('#nbRozpVolba').hidden = !rozpOk() || st.rows.length > 0;
    var tb = $('#nbTral'); if (tb) tb.hidden = st.kat !== 'dum';   /* detailní konfigurátor ERKADO podle TRALu (kartotéka) – jen dveře do domu */
    var r = document.querySelector('input[name="zadani"][value="' + (st.rozp ? 'rozpocet' : 'polozky') + '"]'); if (r) r.checked = true;
    $('#nbRozp').hidden = !st.rozp;
    $('#nbRows').hidden = st.rozp;
    $('#nbAdd').parentNode.hidden = st.rozp;
    var sl = form.elements.sleva_kc; if (sl) sl.closest('.pq-grid2').hidden = st.rozp;
    var db = $('#nbDopr'); if (db) { db.hidden = st.rozp; doprInfo(); }
    var u = form.elements.uvod;
    if (u && st.rozp && (u.value === '' || u.value === lastUvod)) { u.value = defUvod(st.kat); lastUvod = u.value; }
  }
  function rozpFile(f) {
    var info = $('#nbRozpInfo');
    st.rozpBuf = null; st.rozpName = ''; st.rozpPages = 0; info.textContent = '';
    if (!f) return;
    var fr = new FileReader();
    fr.onload = function () {
      var buf = fr.result, head = new Uint8Array(buf.slice(0, 5));
      if (String.fromCharCode.apply(null, head) !== '%PDF-') { info.textContent = '⚠ Soubor není PDF. Uložte rozpočet z programu jako PDF a nahrajte ho znovu.'; return; }
      st.rozpBuf = buf; st.rozpName = f.name;
      var mb = (f.size / 1048576).toFixed(1).replace('.', ','), warn = f.size > 8 * 1048576 ? ' ⚠ Soubor je velký – e-mail s přílohou nemusí odejít; zkuste rozpočet uložit menší (bez fotek / v nižší kvalitě).' : '';
      info.textContent = '✓ ' + f.name + ' · ' + mb + ' MB' + warn;
      var P = window.PoptavkaPDF;
      if (P && P.preparePL) P.preparePL().then(function () { return window.PDFLib.PDFDocument.load(buf, { ignoreEncryption: true }); })
        .then(function (doc) { st.rozpPages = doc.getPageCount(); info.textContent = '✓ ' + f.name + ' · ' + st.rozpPages + ' str. · ' + mb + ' MB' + warn; })
        .catch(function () { info.textContent = '✓ ' + f.name + ' · ' + mb + ' MB (počet stran se nepodařilo zjistit – PDF se přiloží jako samostatný soubor)' + warn; });
    };
    fr.readAsArrayBuffer(f);
  }

  /* ── doprava a schody (stejná pravidla jako poptávka na webu): od vzorkovny Obchodní 36, Most po silnici (Mapy.com); do 40 km zdarma, 41–80 km 1 200 Kč, dál dle dohody; schody 250 Kč za patro bez výtahu. Kč vč. DPH ── */
  var SHOWROOM = 'Obchodní 36, Most', DOPRAVA = [[40, 0], [80, 1200]], SCHODY = 250;
  var MAPY = 'https://api.mapy.com/v1/', MAPY_KEY = '2J4qFfalnxab9uD2PnIQrF57PRw2Qnmel9a5Vt4x6-k';
  function doprFee(km) { for (var i = 0; i < DOPRAVA.length; i++) if (km <= DOPRAVA[i][0]) return DOPRAVA[i][1]; return null; }
  function dopr() {
    var kmT = fv('dopr_km').replace(',', '.'), km = kmT === '' || isNaN(+kmT) ? null : +kmT, ov = fv('dopr_kc');
    var fee = ov !== '' ? Math.max(0, int(ov)) : (km == null ? null : doprFee(km));
    var pat = Math.max(0, int(fv('dopr_patro'))), sov = fv('dopr_schody_kc'), sch = sov !== '' ? Math.max(0, int(sov)) : (pat > 0 && fv('dopr_vytah') === 'Ne' ? pat * SCHODY : 0);
    return { km: km, fee: fee, override: ov !== '', patro: pat, vytah: pat > 0 ? fv('dopr_vytah') : '', schody: sch, schodyRucne: sov !== '', total: (fee || 0) + sch };
  }
  function doprInfo() {
    var el = $('#nbDoprInfo'); if (!el) return; var x = dopr();
    if (x.km == null && !x.override) { el.className = 'pq-trip'; el.innerHTML = '🚚 Vzdálenost zatím není spočítaná – doprava se do ceny nepřičítá. Doplňte adresu a klikněte na „Spočítat z adresy“, nebo zadejte km / cenu ručně.'; return; }
    el.className = 'pq-trip ' + (x.fee === 0 ? 'ok' : '');
    el.innerHTML = '🚚 ' + (x.km != null ? 'Vzdálenost od vzorkovny: <b>' + String(x.km).replace('.', ',') + ' km</b> – ' : '') + 'doprava ' + (x.fee == null ? '<b>nad 80 km – cenu doplňte ručně</b>' : x.fee ? '<b>' + kc(x.fee) + '</b>' + (x.override ? ' (ručně)' : '') : '<b>zdarma</b>') + (x.schody ? ' · schody <b>' + kc(x.schody) + '</b>' + (x.schodyRucne ? ' (ručně)' : '') : '');
  }
  function mapyCall(path, params) {
    var q = Object.keys(params).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]); }).join('&'), ctrl = window.AbortController ? new AbortController() : null;
    var to = setTimeout(function () { if (ctrl) ctrl.abort(); }, 8000);
    return fetch(MAPY + path + '?' + q + '&apikey=' + MAPY_KEY, ctrl ? { signal: ctrl.signal } : {}).then(function (r) { clearTimeout(to); if (!r.ok) throw new Error('mapy ' + r.status); return r.json(); });
  }
  function doprNastav(km, rucne, patro, vytah, schRucne) {
    var E = form.elements;
    if (km != null && km !== '' && E.dopr_km) E.dopr_km.value = String(km).replace('.', ',');
    if (rucne != null && rucne !== '' && E.dopr_kc) E.dopr_kc.value = rucne;
    if (patro != null && patro !== '' && E.dopr_patro) E.dopr_patro.value = patro;
    if (vytah && E.dopr_vytah) E.dopr_vytah.value = vytah;
    if (schRucne != null && schRucne !== '' && E.dopr_schody_kc) E.dopr_schody_kc.value = schRucne;
  }
  function doprSpocitat(tiche) {
    var q = [fv('ulice'), fv('psc'), fv('mesto')].filter(Boolean).join(', '), el = $('#nbDoprInfo');
    if (!fv('ulice') && !fv('mesto')) { if (!tiche && el) { el.className = 'pq-trip'; el.innerHTML = '🚚 Nejdřív doplňte adresu zákazníka (ulice a město).'; } return; }
    if (el) { el.className = 'pq-trip'; el.innerHTML = '🚚 Počítám vzdálenost…'; }
    Promise.all([mapyCall('geocode', { query: SHOWROOM, lang: 'cs', limit: 1, type: 'regional.address' }), mapyCall('geocode', { query: q, lang: 'cs', limit: 1, type: 'regional.address', locality: 'cz' })]).then(function (r) {
      var a = r[0].items && r[0].items[0], b = r[1].items && r[1].items[0];
      if (!a) throw new Error('showroom');
      if (b) return [a, b];
      return mapyCall('geocode', { query: fv('mesto'), lang: 'cs', limit: 1, type: 'regional.municipality', locality: 'cz' }).then(function (j) { var m = j.items && j.items[0]; if (!m) throw new Error('adresa'); return [a, m]; });
    }).then(function (ab) {
      return mapyCall('routing/route', { start: ab[0].position.lon + ',' + ab[0].position.lat, end: ab[1].position.lon + ',' + ab[1].position.lat, routeType: 'car_fast', format: 'polyline' });
    }).then(function (j) {
      if (typeof j.length !== 'number') throw new Error('route');
      form.elements.dopr_km.value = String(Math.round(j.length / 100) / 10).replace('.', ','); doprInfo(); sums();
    }).catch(function () { if (el) { el.className = 'pq-trip'; el.innerHTML = '🚚 Vzdálenost se nepodařilo spočítat (adresa nenalezena nebo Mapy.com nedostupné) – zadejte km nebo cenu dopravy ručně.'; } });
  }

  /* ── položky ── */
  function newRow() { return { model: '', odstin: '', cfg: null, nazev: '', popis: '', ks: 1, cena: 0, sleva: 0, img: '', shadeImg: '', spec: [], cat: '', prov: '', hint: '', sirka: '', otev: '', zarub: '', tl: '', montaz: true, bourani: false, cenaRuc: false, calc: '', kov: '', imgData: '' }; }
  function modelPrice(r) {
    var m = katMod(r.model); if (!m) return 0; var pl = 0; m.shades.forEach(function (s) { if (s.n === r.odstin) pl = s.pl; }); return m.price + pl;
  }
  function catList() { return st.kat === 'interier' ? VIZ.interier : st.kat === 'dum' ? VIZ.domovni : []; }
  function catFind(name) { var r = null; catList().forEach(function (c) { if (c[0] === name) r = c; }); return r; }
  /* cena z akčního ceníku: komplet bez DPH + montáž 1 800 Kč bez DPH (volitelně) → cena za kus vč. DPH (s montáží 12 %, bez montáže 21 %) */
  function intZ(r) { return st.kat === 'interier' ? INT_CENIK[r.cat] : null; }
  function autoPrice(r) {
    r.calc = ''; var e = intZ(r); if (!e) return;
    var arr = e.v ? e.v[r.odstin] : e.c, ix = e.r.indexOf(r.tl);
    if (!arr || ix < 0) { r.calc = e.v && !r.odstin ? 'Vyberte odstín a tloušťku zárubně, cena se doplní z ceníku.' : 'Vyberte tloušťku zárubně, cena se doplní z ceníku.'; return; }
    var base = arr[ix], bez = base + (r.montaz ? INT_MONTAZ : 0) + (r.bourani ? INT_BOURANI : 0), sz = r.montaz ? INT_DPH_MONT : INT_DPH_BEZ, vc = Math.round(bez * (1 + sz / 100));
    r.calc = 'Ceník: dveře se zárubní ' + kc(base) + ' bez DPH' + (r.montaz ? ' + montáž ' + kc(INT_MONTAZ) : '') + (r.bourani ? ' + vybourání zárubně ' + kc(INT_BOURANI) : '') + ' = ' + kc(bez) + ' bez DPH → ' + kc(vc) + ' vč. ' + sz + ' % DPH za kus.';
    if (!r.cenaRuc) r.cena = vc;
  }
  function sirkaHtml(r, i) {
    if (st.kat !== 'interier') return '<label class="pq-f">' + (erkCfg(r) ? 'Rozměr' : 'Šířka křídla (cm)') + '<input data-i="' + i + '" data-f="sirka" value="' + esc(r.sirka) + '" placeholder="např. 80"></label>';
    var o = ['60', '70', '80', '90']; if (r.sirka && o.indexOf(r.sirka) < 0) o.push(r.sirka);
    return '<label class="pq-f">Šířka křídla (cm)<select data-i="' + i + '" data-f="sirka"><option value="">– vybrat –</option>' + o.map(function (x) { return '<option' + (x === r.sirka ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></label>';
  }
  function tlHtml(r, i) {
    if (st.kat !== 'interier') return '';
    var e = intZ(r);
    if (e) return '<label class="pq-f">Tloušťka zárubně (zdi)<select data-i="' + i + '" data-f="tl"><option value="">– vybrat –</option>' + e.r.map(function (x) { return '<option' + (x === r.tl ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('') + '</select></label>';
    return '<label class="pq-f">Tloušťka zárubně (mm)<input data-i="' + i + '" data-f="tl" value="' + esc(r.tl) + '" placeholder="např. 100–125"></label>';
  }
  function montHtml(r, i) {
    if (st.kat !== 'interier') return '';
    return '<p style="margin:.7rem 0 0"><label style="display:flex;gap:.5rem;align-items:flex-start"><input type="checkbox" data-i="' + i + '" data-f="montaz"' + (r.montaz ? ' checked' : '') + '> <span>Montáž zárubně, osazení křídla a montáž kování (+' + kc(INT_MONTAZ) + ' bez DPH za kus, do připraveného otvoru; jen když vše kupuje u nás)</span></label></p>' +
      '<p style="margin:.4rem 0 0"><label style="display:flex;gap:.5rem;align-items:flex-start"><input type="checkbox" data-i="' + i + '" data-f="bourani"' + (r.bourani ? ' checked' : '') + '> <span>Vybourání stávající zárubně a příprava otvoru vč. odvozu materiálu (+' + kc(INT_BOURANI) + ' bez DPH za kus)' + (intZ(r) ? '' : ' – u ručně zadané ceny připočítejte') + '</span></label></p>' +
      (r.calc ? '<p class="pq-help" style="margin:.4rem 0 0">' + esc(r.calc) + (r.cenaRuc ? ' <button type="button" class="btn btn-outline" data-reprice="' + i + '" style="padding:.15rem .6rem">Použít cenu z ceníku</button>' : '') + '</p>' : '');
  }
  function applyCat(r, name) {
    r.cat = name; r.odstin = ''; r.shadeImg = ''; r.prov = ''; r.hint = ''; r.img = ''; r.tl = ''; r.cenaRuc = false; r.calc = '';
    if (!name || name === '__jiny') { r.prov = ''; return; }
    var c = catFind(name); if (!c) return;
    r.img = 'aplikace/' + c[1];
    if (st.kat === 'interier') { r.nazev = 'Interiérové dveře ' + c[0]; r.prov = c[2]; r.hint = 'Orientační cena z webu: ' + c[3] + ' (komplet se zárubní, bez kování, bez DPH).'; autoPrice(r); }
    else { r.nazev = c[2] || ('Vchodové dveře ' + c[0]); r.cfg = null; r.hint = 'Orientační cena z webu: ' + c[3] + '. Přesnou cenu spočítáte tlačítkem „Spočítat cenu v konfigurátoru“ níže (nebo ji zadejte ručně).'; }
  }
  /* ── dveře do domu ERKADO: cena z konfigurátoru (konfigurator-erkado.html?nabidka=1, most konfigurator-erkado/nabidka-most.js; 6. 11. 2026)
       Konfigurátor se otevře v okně nad nabídkou s předvybranou řadou a dekorem, prodejce doladí vzor, konstrukci, rozměr, kování a montáž
       a tlačítkem „Převzít do nabídky“ se do položky doplní název, parametry a cena vč. DPH (stejný výpočet jako konfigurátor pro zákazníky). ── */
  function erkCfg(r) { return st.kat === 'dum' && r.cfg && r.cfg.erkado ? r.cfg.erkado : null; }
  function erkDekId(n) { var x = ''; ERK_DEKORY.forEach(function (d) { if (d[1] === n || d[0] === n) x = d[0]; }); return x; }
  function erkSpec(r) {
    var e = erkCfg(r), k = e.konfigurace || {};
    return [['Řada a vzor', e.model + (e.provedeni ? ', provedení ' + e.provedeni : '')], ['Dekor', r.odstin + (k.dekor_zevnitr ? ' (zevnitř ' + k.dekor_zevnitr + ')' : '')],
      ['Konstrukce', k.konstrukce], ['Zárubeň', r.zarub || k.zarubne], ['Rozměr', r.sirka || k.rozmer], ['Otevírání', r.otev || k.otevirani],
      ['Zasklení', k.zaskleni && k.zaskleni !== 'std' ? k.zaskleni : (k.odstin_skla && k.odstin_skla !== 'Dle vzoru v katalogu' ? 'odstín skla ' + k.odstin_skla : '')],
      ['Kování', r.kov || [k.kovani, k.madlo && k.madlo !== 'bez madla' ? k.madlo : ''].filter(Boolean).join('; ')], ['Světlíky', k.svetliky && k.svetliky !== 'bez světlíků' ? k.svetliky : ''],
      ['Montáž', e.montaz ? 'na klíč (' + kc(((e.polozky || []).filter(function (l) { return /^Montáž/.test(l[0]); })[0] || [0, 9450])[1]) + ' bez DPH, v ceně)' : '']]
      .filter(function (x) { return x[1]; }).map(function (x) { return [x[0], x[1], 0, '']; });
  }
  function erkHtml(r, i) {
    if (st.kat !== 'dum' || !r.cat || r.cat === '__jiny') return '';
    var e = erkCfg(r);
    if (!e) return '<p style="margin:.3rem 0 .7rem"><button type="button" class="btn btn-primary" data-erk="' + i + '">🧮 Spočítat cenu v konfigurátoru</button> <small>vzor, konstrukce, rozměr, kování a montáž – cena podle katalogu ERKADO 2026</small></p>';
    var bez = (e.polozky || []).map(function (l) { return l[0] + ' ' + kc(l[1]); }).join(' + ');
    return '<div style="margin:.3rem 0 .8rem;padding:.6rem .8rem;background:#eef7f1;border:1px solid #b7dcc4;border-radius:10px;font-size:.9rem">' +
      '<b>Cena z konfigurátoru: ' + kc(e.cena_s_dph) + ' vč. ' + e.dph_sazba + ' % DPH</b> (' + kc(e.cena_bez_dph) + ' bez DPH' + (e.montaz ? ', s montáží' : ', bez montáže') + ')' +
      '<br><small>' + esc(bez) + '</small>' +
      (r.cena !== e.cena_s_dph ? '<br><small style="color:#9a3412">Cena položky je upravená ručně (' + kc(r.cena) + '). <button type="button" class="btn btn-outline" data-erkcena="' + i + '" style="padding:.1rem .5rem">Použít cenu z konfigurátoru</button></small>' : '') +
      (e.info && e.info.length ? '<br><small>' + e.info.map(esc).join(' ') + '</small>' : '') +
      '<br><button type="button" class="btn btn-outline" data-erk="' + i + '" style="padding:.2rem .7rem;margin-top:.35rem">✏️ Upravit výpočet v konfigurátoru</button></div>';
  }
  function b64enc(o) { return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function openErk(i) {
    var r = st.rows[i], e = erkCfg(r), u = 'konfigurator-erkado.html?nabidka=1&i=' + i;
    if (e && e.stav) { var s0 = JSON.parse(JSON.stringify(e.stav)), dk = erkDekId(r.odstin); if (dk) s0.dekor = dk; u += '&s=' + b64enc(s0); }
    else u += (r.cat && r.cat !== '__jiny' ? '&m=' + encodeURIComponent(String(r.cat).toLowerCase()) : '') + (erkDekId(r.odstin) ? '&d=' + erkDekId(r.odstin) : '');
    var ov = document.createElement('div'); ov.id = 'nbErk';
    ov.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(15,39,71,.6);display:flex;flex-direction:column;padding:10px';
    ov.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;color:#fff;padding:0 4px 8px;font:600 15px system-ui,Arial,sans-serif"><span>🧮 Výpočet ceny ERKADO – po nastavení klikněte dole na „Převzít výpočet“</span>' +
      '<button type="button" id="nbErkX" class="btn btn-outline" style="background:#fff;padding:.3rem .9rem">✕ Zavřít</button></div>' +
      '<iframe src="' + esc(u) + '" title="Konfigurátor ERKADO" style="flex:1;width:100%;border:0;border-radius:12px;background:#fff"></iframe>';
    document.body.appendChild(ov); document.body.style.overflow = 'hidden';
    ov.querySelector('#nbErkX').addEventListener('click', closeErk);
  }
  function closeErk() { var ov = document.getElementById('nbErk'); if (ov) ov.remove(); document.body.style.overflow = ''; }
  function applyErk(r, d) {
    var k = d.konfigurace || {};
    r.cfg = { erkado: d }; r.cenaRuc = false; r.cena = d.cena_s_dph; r.ks = 1;
    r.nazev = 'Vchodové dveře ' + d.model; r.odstin = d.odstin || r.odstin; r.prov = d.provedeni || '';
    r.sirka = k.rozmer || ''; r.otev = k.otevirani || ''; r.zarub = k.zarubne ? k.zarubne + ' zárubeň' : ''; r.kov = [k.kovani, k.madlo && k.madlo !== 'bez madla' ? k.madlo : ''].filter(Boolean).join('; ');
    r.img = d.obrazek || r.img; r.hint = ''; r.ai = null;
    [1, 2].forEach(function (sl) { if (r[vzF(sl, 'imgLib')] === 'lib') r[vzF(sl, 'imgData')] = ''; r[vzF(sl, 'imgLib')] = ''; r[vzF(sl, 'vzP')] = ''; });   /* knihovní obrázky patří ke staré konfiguraci; vlastní zůstávají */
  }
  window.addEventListener('message', function (ev) {
    if (ev.origin !== location.origin || !ev.data || ev.data.typ !== 'bd-erkado-nabidka') return;
    var i = +ev.data.idx, r = st.rows[i]; if (!r || st.kat !== 'dum') return;
    if (!r.cat || r.cat === '__jiny') { var rk9 = String((ev.data.data.konfigurace || {}).rada || '').toUpperCase(); if (rk9 && catFind(rk9)) applyCat(r, rk9); else r.cat = '__jiny'; }   /* položka přidaná rovnou přes průvodce: řada z konfigurátoru */
    applyErk(r, ev.data.data); closeErk();
    /* objednávka: sazba DPH podle výpočtu (s montáží 12 %, bez montáže 21 %), pokud není přenesená daňová povinnost */
    if (hasFak() && dphRezim() !== 'pdp') { var rb = form.querySelector('input[name="dph_rezim"][value="' + ev.data.data.dph_sazba + '"]'); if (rb) { rb.checked = true; fakToggle(); } }
    renderRows();
  });
  /* detailní konfigurátor ERKADO podle TRALu (15. 11. 2026): běží v kartotéce (kartoteka.dvere.app/erkado-test.php) v novém okně;
     po „Vytvořit nabídku“ pošle konfiguraci zpět (postMessage) ve stejném tvaru jako poptávka z konfigurátoru ERKADO → položka se doplní sem.
     Obrázky zvenčí / zevnitř si položka dotáhne z knihovny vzhledu (vzHledej). */
  var TRAL_ORIGIN = 'https://kartoteka.dvere.app';
  window.addEventListener('message', function (ev) {
    if (ev.origin !== TRAL_ORIGIN || !ev.data || ev.data.typ !== 'bd-erkado-tral') return;
    var o = ev.data.data; if (!o || !o.konfigurace || !isFinite(+o.cena_s_dph) || st.kat !== 'dum') return;
    st.rozp = false;
    var r = st.rows.length ? st.rows[0] : null; if (!r) { r = newRow(); st.rows.push(r); }
    var rk = String(o.konfigurace.rada || '').toUpperCase(); if (rk && catFind(rk)) applyCat(r, rk); else r.cat = '__jiny';
    applyErk(r, { model: o.model, model_kod: o.model_kod, odstin: o.odstin, provedeni: o.provedeni, konfigurace: o.konfigurace,
      polozky: (o.polozky || []).map(function (p3) { return [p3.co, int(p3.priplatek)]; }), cena_bez_dph: int(o.cena_bez_dph), dph_sazba: int(o.dph_sazba), cena_s_dph: int(o.cena_s_dph),
      montaz: !!o.montaz, info: ['Spočítáno v detailním konfigurátoru ERKADO (TRAL) – úpravy dělejte znovu tam.'], obrazek: 'konfigurator-erkado/img/typy/' + String(o.model_kod || '').replace(/^erkado-/, '') + '.jpg', stav: o.kf_stav || null });
    if (hasFak() && dphRezim() !== 'pdp') { var rb = form.querySelector('input[name="dph_rezim"][value="' + int(o.dph_sazba) + '"]'); if (rb) { rb.checked = true; fakToggle(); } }
    try { ev.source.postMessage({ typ: 'bd-erkado-tral-ok' }, ev.origin); } catch (x) {}
    renderKat(); renderRows(); try { window.focus(); } catch (x) {}
  });
  document.addEventListener('click', function (e) {
    if (e.target.closest('#nbTral')) { window.open(TRAL_ORIGIN + '/erkado-test.php?nab=1', 'bdErkadoTral'); return; }
    var b = e.target.closest('[data-erk]'); if (b) { openErk(+b.getAttribute('data-erk')); return; }
    var c = e.target.closest('[data-erkcena]'); if (c) { var r = st.rows[+c.getAttribute('data-erkcena')], x = erkCfg(r); if (x) { r.cena = x.cena_s_dph; r.cenaRuc = false; renderRows(); } }
  });
  function rowSpec(r) {
    if (r.typ === 'kovani') { var kk = kovNajdi(r.kid); return [['Klika', kk ? kk.nazev + ' – ' + kk.povrch : r.nazev], ['Rozeta', r.rozeta], ['Cena bez DPH', kk && kk.ceny[r.rozeta] ? kc(kk.ceny[r.rozeta]) + ' za kus' : '']].filter(function (x) { return x[1]; }).map(function (x) { return [x[0], x[1], 0, '']; }); }
    if (st.kat === 'byt') return r.spec || [];
    if (erkCfg(r)) return erkSpec(r);
    return [['Provedení', r.prov], ['Odstín / dekor', r.odstin], ['Šířka křídla', r.sirka ? r.sirka + (/^\d+([.,]\d+)?$/.test(r.sirka) ? ' cm' : '') : ''], ['Otevírání', r.otev], ['Zárubeň', r.zarub], ['Tloušťka zárubně', st.kat === 'interier' && r.tl ? r.tl : ''], ['Kování', r.kov], ['Montáž', st.kat === 'interier' && r.montaz ? 'zárubně, osazení křídla a kování do připraveného otvoru – ' + kc(INT_MONTAZ) + ' bez DPH za kus' : ''], ['Vybourání zárubně', st.kat === 'interier' && r.bourani ? 'stávající zárubeň, příprava otvoru a odvoz materiálu – ' + kc(INT_BOURANI) + ' bez DPH za kus' : '']]
      .filter(function (x) { return x[1]; }).map(function (x) { return [x[0], x[1], 0, '']; });
  }
  function fixSpec(sp) { return (sp || []).map(function (x) { var v = String(x[1] || ''); if (x[0] === 'Záruka') v = v.replace(/^Ne,\s*stačí\s*/i, 'základní ').replace(/^Ano,\s*/i, 'prodloužená: '); return [x[0], v, x[2] || 0, x[3] || '']; }); }
  function specTxt(sp) { return sp.map(function (x) { return x[0] + ': ' + x[1] + (x[2] > 0 ? ' (+' + kc(x[2]) + ')' : (x[3] ? ' (' + x[3] + ')' : '')); }).join('; '); }
  /* ── kování (kliky) jako samostatná položka – jen interiérové dveře; data v kovani-data.js (stejné jako na webu #kovani) ── */
  var KOV = window.BD_KOVANI || [];
  function kovNajdi(id) { var x = null; KOV.forEach(function (k) { if (k.id === id) x = k; }); return x; }
  function kovDph() { return st.rows.some(function (r) { return r.typ !== 'kovani' && r.montaz; }) ? INT_DPH_MONT : INT_DPH_BEZ; }   // s montáží dveří 12 %, jinak 21 %
  function kovCena(r) {
    var k = kovNajdi(r.kid); r.calc = ''; if (!k) return;
    if (!k.ceny[r.rozeta]) r.rozeta = Object.keys(k.ceny)[0];
    r.nazev = 'Klika ' + k.nazev + ' – ' + k.povrch + ' (rozeta ' + r.rozeta + ')'; r.img = k.img;
    var bez = k.ceny[r.rozeta], sz = kovDph(), vc = Math.round(bez * (1 + sz / 100));
    r.calc = 'Ceník: ' + kc(bez) + ' bez DPH → ' + kc(vc) + ' vč. ' + sz + ' % DPH za kus' + (sz === INT_DPH_MONT ? ' (s montáží dveří)' : '') + '.';
    if (!r.cenaRuc) r.cena = vc;
  }
  function kovRow(kid, rozeta, ks) { var r = newRow(); r.typ = 'kovani'; r.kid = kid || ''; r.rozeta = rozeta || 'BB / PZ'; r.ks = ks || 1; r.montaz = false; kovCena(r); return r; }
  function kovHtml(r, i) {
    var k = kovNajdi(r.kid), tot = r.ks * r.cena - r.sleva;
    return '<div class="pq-block-in" style="border:1.5px solid var(--gray-200);border-radius:12px;padding:1rem;margin-bottom:.8rem;overflow:hidden"><strong>Položka ' + (i + 1) + ' – kování (kliky)</strong>' +
      '<button type="button" class="btn btn-outline" data-del="' + i + '" style="float:right;padding:.3rem .8rem">Odebrat</button>' +
      '<div class="nb-sw" style="margin-top:.6rem">' + KOV.map(function (x) { return '<button type="button" data-kpick="' + i + '" data-kid="' + esc(x.id) + '" class="' + (r.kid === x.id ? 'on' : '') + '" title="' + esc(x.pozn || '') + '"><img src="' + esc(x.img) + '" alt="" loading="lazy" style="height:70px">' + esc(x.nazev) + '<br><small>' + esc(x.povrch) + '</small></button>'; }).join('') + '</div>' +
      (k ? '<div class="pq-grid2"><label class="pq-f">Rozeta<select data-i="' + i + '" data-f="kroz">' + Object.keys(k.ceny).map(function (z) { return '<option' + (z === r.rozeta ? ' selected' : '') + ' value="' + esc(z) + '">' + esc(z) + ' – ' + kc(k.ceny[z]) + ' bez DPH</option>'; }).join('') + '</select></label>' +
        '<label class="pq-f">Počet kusů<input data-i="' + i + '" data-f="ks" inputmode="numeric" value="' + r.ks + '"></label>' +
        '<label class="pq-f">Cena za kus vč. DPH (Kč)<input data-i="' + i + '" data-f="cena" inputmode="numeric" value="' + (r.cena || '') + '"></label>' +
        '<label class="pq-f">Sleva na položku (Kč)<input data-i="' + i + '" data-f="sleva" inputmode="numeric" value="' + (r.sleva || '') + '"></label></div>' +
        (k.pozn ? '<p class="pq-help" style="margin:.2rem 0 0">' + esc(k.pozn) + '</p>' : '') + '<p class="pq-help" style="margin:.3rem 0 0">' + esc(window.BD_ROZETY && window.BD_ROZETY[r.rozeta] || '') + '. ' + esc(r.calc) +
        (r.cenaRuc ? ' <button type="button" class="btn btn-outline" data-kreprice="' + i + '" style="padding:.15rem .6rem">Použít cenu z ceníku</button>' : '') + '</p>' : '<p class="pq-help">Vyberte kliku.</p>') +
      '<p style="margin:.4rem 0 0" data-tot="' + i + '">Za položku: <b>' + kc(tot) + '</b></p></div>';
  }
  /* skutečný vzhled dveří: vlastní obrázky položky – zvenku (imgData) a zevnitř (imgData2); nahrát nebo vložit Ctrl+V (např. snímky z konfigurátoru ERKADO); v PDF nahradí ilustrační obrázek */
  var imgRow = -1, imgSlot = 0;
  function vzF(slot, zaklad) { return zaklad + (slot === 2 ? '2' : ''); }
  function vlastniImgHtml(r, i) {
    function slotHtml(slot, nadpis) {
      var d = r[vzF(slot, 'imgData')], lib = r[vzF(slot, 'imgLib')];
      return '<div data-imgslot="' + slot + '" style="flex:1 1 220px;min-width:0;padding:.5rem .6rem;border:1px solid var(--gray-200);border-radius:8px;background:#fff"><b>' + nadpis + '</b>' +
        (d ? '<div style="display:flex;gap:.6rem;align-items:center;margin-top:.4rem"><img src="' + esc(d) + '" alt="" style="max-height:120px;max-width:80px;border:1px solid var(--gray-200);border-radius:8px;background:#fff;object-fit:contain">' +
          '<span><small>' + (lib === 'lib' ? '✓ Z knihovny (stejná konfigurace už byla vložena dřív).' : lib === 'ulozeno' ? '✓ Vloženo a uloženo do knihovny – příště se doplní samo.' : '✓ Obrázek je vložený.') + '</small><br><button type="button" class="btn btn-outline" data-imgdel="' + i + '" data-s="' + slot + '" style="padding:.2rem .7rem;margin-top:.3rem">✕ Odebrat</button></span></div>' : '') +
        '<input type="file" accept="image/*" data-i="' + i + '" data-f="imgfile" data-s="' + slot + '" style="display:block;margin-top:.45rem;max-width:100%"></div>';
    }
    return '<div class="pq-f" data-imgbox="' + i + '" style="margin-top:.5rem;padding:.6rem .7rem;border:1.5px dashed var(--gray-200);border-radius:10px">' +
      '<b>Skutečný vzhled dveří (volitelné)</b><br><small>Nahrajte nebo vložte (Ctrl+V) snímky dveří, např. z konfigurátoru ERKADO – pohled zvenku a zevnitř. Před vložením klikněte do příslušného okénka. V nabídce nahradí ilustrační obrázek.</small>' +
      '<div style="display:flex;flex-wrap:wrap;gap:.6rem;margin-top:.5rem">' + slotHtml(1, 'Pohled zvenku') + slotHtml(2, 'Pohled zevnitř') + '</div></div>';
  }
  function vlastniImgSet(i, blob, slot) {
    var r = st.rows[i]; if (!r || !blob) return;
    slot = slot === 2 ? 2 : 1;
    var fr = new FileReader();
    fr.onload = function () { toJpeg(fr.result, 900).then(function (j) { r[vzF(slot, 'imgData')] = j ? j.data : ''; r[vzF(slot, 'imgLib')] = ''; renderRows(); if (j) vzUloz(r, slot); }); };
    fr.readAsDataURL(blob);
  }
  /* knihovna skutečných vzhledů ERKADO (formulare.dvere.app/vzhled.php): klíč = otisk konfigurace, která je na dveřích vidět (+ pohled) */
  var VZ_URL = ((window.BDForm && window.BDForm.ENDPOINT) || 'https://formulare.dvere.app/odeslat.php').replace(/odeslat\.php.*$/, 'vzhled.php');
  function vzPopis(r, slot) {
    var e = erkCfg(r); if (!e || !e.stav) return '';
    var s = e.stav, sv = s.sv || {};
    return [e.model_kod || '', e.provedeni || s.prov || '', 'dekor ' + s.dekor, s.dvou && s.dvou !== 'ne' ? 'dvoubarevné ' + s.dvou + ' ' + s.dekor2 : '', 'zárubeň ' + s.zar,
      'strana ' + s.strana + ' ' + s.smer, 'sklo ' + (s.sklo || '') + ' / ' + (s.odstin || ''), 'kování ' + s.kov + (s.kov !== 'X' ? ' ' + s.kovB : ''),
      s.madlo && s.madlo !== 'none' ? 'madlo ' + s.madlo + ' ' + s.madloD + ' ' + s.madloB : 'bez madla',
      'světlíky ' + (sv.h ? 'H' : '') + (sv.l ? 'L' : '') + (sv.p ? 'P' : '') + (sv.h || sv.l || sv.p ? ' ' + (sv.sklo || '') : '-'),
      slot === 2 ? 'pohled zevnitř' : ''].filter(Boolean).join(' | ').toLowerCase();   /* pohled zvenku bez přípony (klíče z 13. 11. ráno zůstávají platné) */
  }
  function vzKlic(popis) {
    if (!popis || !window.crypto || !crypto.subtle || !window.TextEncoder) return Promise.resolve('');
    return crypto.subtle.digest('SHA-1', new TextEncoder().encode(popis)).then(function (b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }, function () { return ''; });
  }
  function vzUloz(r, slot) {
    if (!erkCfg(r) || !window.fetch) return;
    var fD = vzF(slot, 'imgData'), obr = r[fD], popis = vzPopis(r, slot);
    vzKlic(popis).then(function (k) {
      if (!k) return;
      return fetch(VZ_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ k: k, popis: popis, b64: obr }) })
        .then(function (x) { return x.json(); }).then(function (j) { if (j && j.ok && r[fD] === obr) { r[vzF(slot, 'imgLib')] = 'ulozeno'; renderRows(); } });
    }).catch(function () {});
  }
  /* u položek z konfigurátoru bez vlastního obrázku zkusit knihovnu (jednou pro danou konfiguraci a pohled) */
  function vzHledej() {
    if (!window.fetch) return;
    st.rows.forEach(function (r) {
      if (!erkCfg(r)) return;
      [1, 2].forEach(function (slot) {
        var fD = vzF(slot, 'imgData'), fP = vzF(slot, 'vzP');
        if (r[fD]) return;
        var p = vzPopis(r, slot); if (!p || r[fP] === p) return; r[fP] = p;
        vzKlic(p).then(function (k) {
          if (!k) return;
          return fetch(VZ_URL + '?k=' + k).then(function (x) { return x.ok ? x.json() : null; }).then(function (j) {
            if (j && j.ok && /^data:image\/jpeg;base64,/.test(j.obr || '') && !r[fD] && vzPopis(r, slot) === p) { r[fD] = j.obr; r[vzF(slot, 'imgLib')] = 'lib'; renderRows(); }
          });
        }).catch(function () {});
      });
    });
  }
  document.addEventListener('focusin', function (e) { var b = e.target.closest && e.target.closest('[data-i]'); if (b && b.dataset.i !== undefined) { imgRow = +b.dataset.i; var sl = e.target.closest('[data-imgslot]'); imgSlot = sl ? +sl.dataset.imgslot : 0; } });
  document.addEventListener('click', function (e) {
    var d = e.target.closest && e.target.closest('[data-imgdel]');
    if (d) { var r = st.rows[+d.dataset.imgdel], s2 = +d.dataset.s === 2 ? 2 : 1; if (r) { r[vzF(s2, 'imgData')] = ''; r[vzF(s2, 'imgLib')] = ''; renderRows(); } return; }
    var b = e.target.closest && e.target.closest('[data-imgbox]'); if (b) { imgRow = +b.dataset.imgbox; var sl = e.target.closest('[data-imgslot]'); imgSlot = sl ? +sl.dataset.imgslot : 0; }
  });
  document.addEventListener('paste', function (e) {
    var it = (e.clipboardData && e.clipboardData.items) || [], blob = null;
    for (var x = 0; x < it.length; x++) if (it[x].kind === 'file' && /^image\//.test(it[x].type)) { blob = it[x].getAsFile(); break; }
    if (!blob) return;
    if (fotoCil) { e.preventDefault(); fotoPridej([blob]); return; }   /* kliknuto do boxu Fotky a obrázky k nabídce */
    var dvere = []; st.rows.forEach(function (r, i) { if (r.typ !== 'kovani') dvere.push(i); });
    var i = dvere.indexOf(imgRow) >= 0 ? imgRow : (dvere.length === 1 ? dvere[0] : -1);
    if (i < 0) return;                       /* víc položek a žádná vybraná – nehádat */
    var r = st.rows[i], slot = imgSlot || (!r.imgData ? 1 : !r.imgData2 ? 2 : 1);   /* bez vybraného okénka: první volné (zvenku, pak zevnitř) */
    e.preventDefault(); vlastniImgSet(i, blob, slot); imgSlot = 0;
  });
  function renderRows() {
    st.rows.forEach(function (r) { if (r.typ === 'kovani') kovCena(r); });
    $('#nbRows').innerHTML = st.rows.map(function (r, i) {
      if (r.typ === 'kovani') return kovHtml(r, i);
      var byt = st.kat === 'byt', tot = r.ks * r.cena - r.sleva, im = r.imgData || r.img;
      var thumb = im && (byt || !catFind(r.cat)) ? '<img src="' + esc(im) + '" alt="" style="float:right;max-height:110px;max-width:70px;margin:0 0 .5rem .8rem;border:1px solid var(--gray-200);border-radius:8px;background:#fff;object-fit:contain">' : '';
      var sel = '';
      if (byt) {
        sel = '<p style="margin:.6rem 0"><button type="button" class="btn btn-primary" data-pick="' + i + '">' + (r.model ? 'Změnit výběr dveří' : '🚪 Vybrat dveře (jako v poptávce)') + '</button> ' +
          (r.model ? '<small>Výběr: <b>' + esc(r.nazev) + '</b>. Název, popis i cenu můžete níže upravit.</small>' : '<small>Otevře se výběr s obrázky, barvami, kováním a příplatky. Cena se spočítá sama.</small>') + '</p>' +
          (r.spec && r.spec.length ? '<p style="margin:.3rem 0 .8rem;font-size:.88rem;color:var(--text-muted)">' + esc(specTxt(r.spec)) + '</p>' : '');
      } else {
        var groups = catList().map(function (c) { return '<option value="' + esc(c[0]) + '"' + (r.cat === c[0] ? ' selected' : '') + '>' + esc(st.kat === 'interier' ? c[0] + ' – ' + c[2] + ' · ' + c[3] : c[0] + ' · ' + c[3]) + '</option>'; }).join('');
        var cobj = catFind(r.cat), dek = cobj && cobj[5] && cobj[5].length ? '' : '<label class="pq-f">Odstín / dekor<input data-i="' + i + '" data-f="odstin" value="' + esc(r.odstin) + '" placeholder="' + (st.kat === 'dum' ? 'vyberte vzorek níže nebo napište' : 'např. Dub Halifax') + '"></label>';
        /* odstíny jako obrázky (jako v poptávce): skladové interiéry – celé dveře v dekoru; dveře do domu – vzorky dekorů ERKADO */
        var swHtml = cobj && cobj[5] && cobj[5].length ? '<div class="pq-f" style="margin-top:.2rem">Odstín / dekor – vyberte</div><div class="nb-sw">' + cobj[5].map(function (d) { return '<button type="button" data-sw="' + i + '" data-v="' + esc(d[0]) + '" class="' + (r.odstin === d[0] ? 'on' : '') + '"><img src="aplikace/' + esc(d[1]) + '" alt="" loading="lazy">' + esc(d[0]) + '<br><span class="nb-sk">skladem</span></button>'; }).join('') + '</div>'
          : st.kat === 'dum' && r.cat && r.cat !== '__jiny' ? '<div class="pq-f" style="margin-top:.2rem">Dekory ERKADO (orientačně – dostupnost podle modelu ověřte v konfigurátoru)</div><div class="nb-sw tex">' + ERK_DEKORY.map(function (d) { return '<button type="button" data-sw="' + i + '" data-v="' + esc(d[1]) + '" class="' + (r.odstin === d[1] ? 'on' : '') + '"><img src="konfigurator-erkado/img/dekory/' + esc(d[0]) + '.jpg" alt="" loading="lazy">' + esc(d[1]) + '</button>'; }).join('') + '</div>' : '';
        var curHtml = cobj ? '<div class="nb-cur"><img src="' + esc(r.imgData || r.img || ('aplikace/' + cobj[1])) + '" alt=""><div><b>' + esc(cobj[0]) + '</b>' + (st.kat === 'interier' ? ' ' + (cobj[4] ? '<span class="nb-sk">SKLADEM</span>' : '<span class="nb-ob">na objednávku</span>') : '') + '<br><small>' + esc(st.kat === 'interier' ? cobj[2] + ' · ' + cobj[3] : cobj[3]) + '</small><br><button type="button" class="btn btn-outline" data-catpick="' + i + '" style="padding:.25rem .8rem;margin-top:.3rem">🖼 Změnit model</button></div></div>'
          : '<p style="margin:.4rem 0 .6rem"><button type="button" class="btn btn-primary" data-catpick="' + i + '">🖼 Vybrat model podle obrázků</button> <small>nebo ze seznamu:</small></p>';
        sel = curHtml + '<label class="pq-f">' + (cobj ? 'Model (seznam)' : 'Model z katalogu') + '<select data-i="' + i + '" data-f="cat"><option value="">– vybrat model –</option>' + groups + '<option value="__jiny"' + (r.cat === '__jiny' ? ' selected' : '') + '>Jiné dveře (vyplním ručně)</option></select></label>' +
          (r.hint && !erkCfg(r) ? '<p class="pq-help" style="margin:.2rem 0 .6rem">' + esc(r.hint) + '</p>' : '') + erkHtml(r, i) +
          swHtml + '<div class="pq-grid2">' + dek +
          sirkaHtml(r, i) +
          '<label class="pq-f">Otevírání<input data-i="' + i + '" data-f="otev" value="' + esc(r.otev) + '" placeholder="např. levé"></label>' +
          '<label class="pq-f">Zárubeň<input data-i="' + i + '" data-f="zarub" value="' + esc(r.zarub) + '" placeholder="např. obložková, dekor shodný s dveřmi"></label>' + tlHtml(r, i) +
          '<label class="pq-f">Kování<input data-i="' + i + '" data-f="kov" value="' + esc(r.kov) + '" placeholder="např. klika Hera nerez"></label>' +
          '</div>' + vlastniImgHtml(r, i) + montHtml(r, i);
      }
      return '<div class="pq-block-in" style="border:1.5px solid var(--gray-200);border-radius:12px;padding:1rem;margin-bottom:.8rem;overflow:hidden"><strong>Položka ' + (i + 1) + '</strong> ' + thumb +
        '<button type="button" class="btn btn-outline" data-del="' + i + '" style="float:right;padding:.3rem .8rem">Odebrat</button>' +
        (r.ai && r.ai.length ? '<p style="clear:none;margin:.5rem 0;padding:.45rem .7rem;background:#fff7d6;border:1px solid #e0b100;border-radius:8px;font-size:.9rem">🤖 Ověřte: ' + r.ai.map(esc).join(' · ') + '</p>' : '') + sel +
        '<label class="pq-f">Název *<input data-i="' + i + '" data-f="nazev" value="' + esc(r.nazev) + '" placeholder="' + (byt ? 'doplní se z modelu a odstínu' : 'např. název dveří / modelu') + '"></label>' +
        '<label class="pq-f">Doplňující popis (volitelné, jde do PDF)<input data-i="' + i + '" data-f="popis" value="' + esc(r.popis) + '"></label>' +
        '<div class="pq-grid2"><label class="pq-f">Počet kusů<input data-i="' + i + '" data-f="ks" inputmode="numeric" value="' + r.ks + '"' + (limited() ? ' readonly' : '') + '></label>' +
        '<label class="pq-f">Cena za kus vč. DPH (Kč)<input data-i="' + i + '" data-f="cena" inputmode="numeric" value="' + (r.cena || '') + '"></label>' +
        '<label class="pq-f">Sleva na položku (Kč)<input data-i="' + i + '" data-f="sleva" inputmode="numeric" value="' + (r.sleva || '') + '"></label></div>' +
        '<p style="margin:.4rem 0 0" data-tot="' + i + '">Za položku: <b>' + kc(tot) + '</b></p></div>';
    }).join('');
    sums(); vzHledej();
  }
  function totals() {
    if (st.rozp) { var c = Math.max(0, int(fv('rozp_cena'))); return { sub: c, sleva: 0, total: c }; }
    var sub = 0; st.rows.forEach(function (r) { sub += r.ks * r.cena - r.sleva; });
    var sl = int(fv('sleva_kc')), dp = dopr().total; return { sub: sub, sleva: sl, dopr: dp, total: Math.max(0, sub - sl) + dp };
  }
  /* fakturace a DPH (jen objednávka dům/interiér – blok #nbFak) */
  function hasFak() { return !!(form.elements.dph_rezim); }
  function radioVal(n) { var el = form.querySelector('input[name="' + n + '"]:checked'); return el ? el.value : ''; }
  function firma() { return hasFak() && radioVal('fakturace') === 'Firma nebo OSVČ'; }
  function dphRezim() { if (!hasFak()) return ''; var v = radioVal('dph_rezim'); return v === '21' || (v === 'pdp' && firma()) ? v : '12'; }
  function dphTxt() { var r = dphRezim(); return r === 'pdp' ? 'bez DPH (přenesená daňová povinnost)' : r ? 'vč. ' + r + ' % DPH' : 'vč. DPH'; }
  function fakToggle() {
    if (!hasFak()) return;
    var f = firma(); $('#nbFirma').hidden = !f; $('#nbPdp').hidden = !f;
    var ib = $('#nbIcoInfo');
    if (!ib && $('#nbFirma')) { ib = document.createElement('p'); ib.id = 'nbIcoInfo'; ib.className = 'pq-help'; ib.style.cssText = 'margin:.8rem 0 0;padding:.6rem .8rem;border-radius:10px;background:#fff4e8;border:1px solid #f3c99c;color:#7c2d0c'; ib.textContent = 'Objednávka na IČO: záloha 70 % z ceny zakázky, doplatek ' + icoDopl() + '. Bez zaplaceného doplatku klíče od dveří nepředáváme.'; $('#nbFirma').parentNode.insertBefore(ib, $('#nbFirma').nextSibling); }
    if (ib) ib.hidden = !f;
    $('#nbFirma').style.display = f ? '' : 'none'; $('#nbPdp').style.display = f ? '' : 'none';   // pq-grid2 / pq-opt mají vlastní display, samotné hidden nestačí
    if (!f && radioVal('dph_rezim') === 'pdp') form.querySelector('input[name="dph_rezim"][value="12"]').checked = true;
  }
  function sums() {
    var t = totals();
    if (st.rozp) { $('#nbSum').innerHTML = t.total ? '<b>Celkem ' + kc(t.total) + '</b> ' + dphTxt() + ' (dle rozpočtu)' : ''; return; }
    $('#nbSum').innerHTML = st.rows.length ? 'Mezisoučet ' + kc(t.sub) + (t.sleva ? ' – celková sleva ' + kc(t.sleva) : '') + (t.dopr ? ' + doprava a schody ' + kc(t.dopr) : '') + ' → <b>celkem ' + kc(t.total) + '</b> ' + dphTxt() : '';
    st.rows.forEach(function (r, i) { var e = document.querySelector('[data-tot="' + i + '"]'); if (e) e.innerHTML = 'Za položku: <b>' + kc(r.ks * r.cena - r.sleva) + '</b>'; });
  }
  function toJpeg(src, maxPx) {
    return new Promise(function (ok) {
      if (!src) return ok(null);
      var img = new Image(); img.onload = function () {
        var s = Math.min(1, maxPx / Math.max(img.naturalWidth, img.naturalHeight)), cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(img.naturalWidth * s)); cv.height = Math.max(1, Math.round(img.naturalHeight * s));
        var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(img, 0, 0, cv.width, cv.height);
        try { ok({ data: cv.toDataURL('image/jpeg', .85), w: cv.width, h: cv.height }); } catch (e) { ok(null); }
      }; img.onerror = function () { ok(null); }; img.src = src;
    });
  }
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset && t.dataset.f === 'kroz') { var rz = st.rows[+t.dataset.i]; rz.rozeta = t.value; rz.cenaRuc = false; renderRows(); return; }
    if (t.name === 'kat') { if (t.value !== st.kat && st.rows.length && !confirm('Změnit kategorii dveří? Zadané položky v nabídce se odstraní.')) { renderKat(); return; } if (t.value !== st.kat) st.rows = []; st.kat = t.value; setDefaults(); renderKat(); renderRows(); return; }
    if (t.name === 'zadani') { st.rozp = t.value === 'rozpocet'; renderKat(); sums(); return; }
    if (t.name === 'ico_odber') { setDefaults(); return; }
    if (t.id === 'nbRozpFile') { rozpFile(t.files && t.files[0]); return; }
    if (t.dataset && t.dataset.f === 'cat') { var r = st.rows[+t.dataset.i]; applyCat(r, t.value); renderRows(); return; }
    if (t.dataset && t.dataset.f === 'dekor') {
      var r2 = st.rows[+t.dataset.i], c = catFind(r2.cat); r2.odstin = t.value; r2.shadeImg = '';
      if (c && c[5]) c[5].forEach(function (d) { if (d[0] === t.value) { r2.shadeImg = 'aplikace/' + d[1]; r2.img = r2.shadeImg; } });
      autoPrice(r2); renderRows(); return;
    }
    if (t.dataset && (t.dataset.f === 'tl' || t.dataset.f === 'montaz' || t.dataset.f === 'bourani') && st.kat === 'interier') {
      var r4 = st.rows[+t.dataset.i]; if (t.dataset.f === 'montaz') r4.montaz = t.checked; else if (t.dataset.f === 'bourani') r4.bourani = t.checked; else r4.tl = t.value;
      autoPrice(r4); renderRows(); return;
    }
    if (t.dataset && t.dataset.f === 'imgfile' && t.files && t.files[0]) {
      vlastniImgSet(+t.dataset.i, t.files[0], +t.dataset.s);
    }
  });
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.dataset && t.dataset.f && ['model', 'cat', 'dekor', 'imgfile', 'montaz', 'bourani', 'kroz'].indexOf(t.dataset.f) < 0 && !(t.dataset.f === 'tl' && st.kat === 'interier')) {
      var r = st.rows[+t.dataset.i], f = t.dataset.f; r[f] = (f === 'ks' || f === 'cena' || f === 'sleva') ? int(t.value) : t.value; if (f === 'cena' && intZ(r)) { r.cenaRuc = true; autoPrice(r); } if (f === 'cena' && r.typ === 'kovani') r.cenaRuc = true; sums();
    } else if (t.name === 'sleva_kc' || t.name === 'rozp_cena') sums();
    else if (t.name && t.name.indexOf('dopr_') === 0) { doprInfo(); sums(); }
  });
  document.addEventListener('change', function (e) { if (e.target.name && e.target.name.indexOf('dopr_') === 0) { doprInfo(); sums(); } });
  document.addEventListener('click', function (e) { if (e.target.id === 'nbDoprCalc') doprSpocitat(false); });
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t.id === 'nbAddKov') { st.rows.push(kovRow('', 'BB / PZ', 1)); renderKat(); renderRows(); return; }
    var kp = t.closest && t.closest('[data-kpick]'); if (kp) { var rk = st.rows[+kp.getAttribute('data-kpick')]; rk.kid = kp.getAttribute('data-kid'); rk.cenaRuc = false; renderRows(); return; }
    var krp = t.closest && t.closest('[data-kreprice]'); if (krp) { st.rows[+krp.getAttribute('data-kreprice')].cenaRuc = false; renderRows(); return; }
    if (t.id === 'nbAdd') { if (limited() && st.rows.length >= 1) return; st.rows.push(newRow()); renderKat(); renderRows(); if (st.kat === 'byt') openPick(st.rows.length - 1); else if (st.kat === 'dum') openErk(st.rows.length - 1); }
    if (t.dataset && t.dataset.reprice != null && t.dataset.reprice !== '') { var rr = st.rows[+t.dataset.reprice]; rr.cenaRuc = false; autoPrice(rr); renderRows(); return; }
    if (t.dataset && t.dataset.pick != null && t.dataset.pick !== '') openPick(+t.dataset.pick);
    if (t.dataset && t.dataset.del != null && t.dataset.del !== '') { st.rows.splice(+t.dataset.del, 1); renderKat(); renderRows(); }
  });

  /* ── výběr dveří v okně (stejné obrázky a volby jako v poptávce; nabidka-vyber.html vrací výsledek přes postMessage) ── */
  function b64u(str) { var b = new TextEncoder().encode(str), s2 = ''; for (var i = 0; i < b.length; i++) s2 += String.fromCharCode(b[i]); return btoa(s2).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  var pickIdx = -1;
  function openPick(i) {
    pickIdx = i; var r = st.rows[i], cfg = r.cfg || (r.model ? { model_kod: r.model, odstin: r.odstin } : null);
    var ov = document.createElement('div'); ov.id = 'nbPick'; ov.style.cssText = 'position:fixed;inset:0;z-index:1000;background:rgba(10,30,20,.6);display:flex;flex-direction:column;padding:max(10px,env(safe-area-inset-top,0px)) max(10px,env(safe-area-inset-right,0px)) max(10px,env(safe-area-inset-bottom,0px)) max(10px,env(safe-area-inset-left,0px))';
    ov.innerHTML = '<div style="background:#fff;border-radius:12px;flex:1;display:flex;flex-direction:column;overflow:hidden;max-width:1200px;width:100%;margin:0 auto"><div style="display:flex;justify-content:space-between;align-items:center;padding:.6rem 1rem;border-bottom:1px solid #e3e8e5"><strong>Výběr dveří</strong><button type="button" id="nbPickX" class="btn btn-outline" style="padding:.3rem .9rem">Zavřít</button></div>' +
      '<iframe title="Výběr dveří" style="flex:1;border:0;width:100%" src="nabidka-vyber.html' + (cfg ? '#d=' + b64u(JSON.stringify(cfg)) : '') + '"></iframe></div>';
    document.body.appendChild(ov); document.body.style.overflow = 'hidden';
    $('#nbPickX').onclick = closePick;
  }
  function closePick() { var o = $('#nbPick'); if (o) o.remove(); document.body.style.overflow = ''; pickIdx = -1; }
  window.addEventListener('message', function (e) {
    if (e.origin !== location.origin || !e.data || !e.data.bdPick || pickIdx < 0) return;
    var p = e.data.bdPick, r = st.rows[pickIdx]; if (!r) return;
    r.model = p.model_kod; r.odstin = p.odstin || ''; r.nazev = p.nazev; r.popis = ''; r.cena = p.cena; r.cfg = p.cfg; r.img = p.img || ''; r.shadeImg = p.shadeImg || ''; r.spec = fixSpec(p.spec);
    closePick(); renderKat(); renderRows();
  });

  /* ── výběr modelu interiérových / vchodových dveří podle obrázků (jako v poptávce a v aplikaci) ── */
  function openCatPick(i) {
    var list = catList(), interier = st.kat === 'interier', filtr = interier ? 'sklad' : 'vse';
    var ov = document.createElement('div'); ov.id = 'nbCatPick'; ov.style.cssText = 'position:fixed;inset:0;z-index:1000;background:rgba(10,30,20,.6);display:flex;flex-direction:column;padding:10px';
    ov.innerHTML = '<div style="background:#fff;border-radius:12px;flex:1;display:flex;flex-direction:column;overflow:hidden;max-width:1200px;width:100%;margin:0 auto"><div style="display:flex;flex-wrap:wrap;gap:.5rem;justify-content:space-between;align-items:center;padding:.6rem 1rem;border-bottom:1px solid #e3e8e5"><strong>' + (interier ? 'Interiérové dveře' : 'Dveře do domu') + ' – vyberte model</strong>' +
      (interier ? '<span class="pq-chips" style="margin:0"><label class="pq-opt pq-chip"><input type="radio" name="nbcf" value="sklad" checked>Skladem</label><label class="pq-opt pq-chip"><input type="radio" name="nbcf" value="obj">Na objednávku</label><label class="pq-opt pq-chip"><input type="radio" name="nbcf" value="vse">Vše</label></span>' : '') +
      '<button type="button" id="nbCatX" class="btn btn-outline" style="padding:.3rem .9rem">Zavřít</button></div><div class="nb-grid" id="nbCatGrid"></div></div>';
    document.body.appendChild(ov); document.body.style.overflow = 'hidden';
    function draw() {
      $('#nbCatGrid').innerHTML = list.filter(function (c) { return filtr === 'vse' || (filtr === 'sklad' ? c[4] : !c[4]); }).map(function (c) {
        return '<button type="button" class="nb-card" data-cv="' + esc(c[0]) + '"><img src="aplikace/' + esc(c[1]) + '" alt="" loading="lazy"><b>' + esc(c[0]) + '</b>' +
          (interier ? (c[4] ? '<span class="nb-sk">SKLADEM</span>' : '<span class="nb-ob">na objednávku</span>') + '<small>' + esc(c[2]) + '</small>' : '') + '<small>' + esc(c[3]) + (interier ? ' (bez DPH)' : '') + '</small>' +
          (c[5] && c[5].length ? '<small>' + c[5].length + ' dekory skladem</small>' : '') + '</button>';
      }).join('') + '<button type="button" class="nb-card" data-cv="__jiny" style="display:flex;align-items:center;justify-content:center;min-height:120px"><b>Jiné dveře – vyplním ručně</b></button>';
    }
    draw();
    ov.addEventListener('change', function (e) { if (e.target.name === 'nbcf') { filtr = e.target.value; draw(); } });
    ov.addEventListener('click', function (e) {
      if (e.target.id === 'nbCatX' || e.target === ov) { ov.remove(); document.body.style.overflow = ''; return; }
      var b = e.target.closest('[data-cv]'); if (!b) return;
      var r = st.rows[i]; applyCat(r, b.getAttribute('data-cv') === '__jiny' ? '__jiny' : b.getAttribute('data-cv'));
      ov.remove(); document.body.style.overflow = ''; renderRows();
    });
  }
  document.addEventListener('click', function (e) {
    var cp = e.target.closest('[data-catpick]'); if (cp) { openCatPick(+cp.getAttribute('data-catpick')); return; }
    var sw = e.target.closest('[data-sw]'); if (!sw) return;
    var r = st.rows[+sw.getAttribute('data-sw')], v = sw.getAttribute('data-v'), c = catFind(r.cat);
    r.odstin = r.odstin === v && !(c && c[5]) ? '' : v; r.shadeImg = '';
    if (c && c[5]) c[5].forEach(function (d) { if (d[0] === v) { r.shadeImg = 'aplikace/' + d[1]; r.img = r.shadeImg; } });
    autoPrice(r); renderRows();
  });

  /* ── data ── */
  function collect() {
    var t = totals(), d = {
      verze: 3, zdroj: OBJ ? 'web-objednavka-vice' : 'web-nabidka', typ: OBJ ? 'objednavka' : 'nabidka', kategorie: st.kat, kategorie_nazev: KAT[st.kat],
      obj_cislo: fv('obj_cislo'), cislo: fv('obj_cislo'), obj_datum: fv('obj_datum'), nabidka_do: fv('nabidka_do'),
      prodavac: (document.querySelector('input[name="prodavac"]:checked') || {}).value || '',
      jmeno: fv('jmeno'), prijmeni: fv('prijmeni'), telefon: fv('telefon'), email: fv('email'), ulice: fv('ulice'), mesto: fv('mesto'), psc: fv('psc'),
      poznamka: fv('poznamka'), interni: fv('interni'), odeslano: new Date().toISOString(),
      zahrnuje: fv('zahrnuje'), platba: fv('platba'), termin_text: fv('termin_text'), ico_odber: icoNab() || undefined,
      sleva_celkem: t.sleva, sleva_text: fv('sleva_text'), mezisoucet: t.sub, cena_celkem: t.total,
      z_poptavky: st.fromRef || '', ai_navrh: st.aiNavrh || ''
    };
    if (!st.rozp) { var dx = dopr(); d.doprava_km = dx.km; d.doprava_cena = dx.fee; d.doprava_rucne = dx.override ? dx.fee : ''; d.patro = dx.patro || null; d.vytah = dx.vytah; d.schody_kc = dx.schody; d.schody_rucne = dx.schodyRucne ? dx.schody : ''; d.doprava_schody_kc = dx.total; }
    if (hasFak()) {
      var rz = dphRezim(), sz = rz === 'pdp' ? 0 : +rz, bez = rz === 'pdp' ? t.total : Math.round(t.total / (1 + sz / 100));
      d.dph_rezim = rz; d.dph_sazba = sz; d.cena_bez_dph = bez; d.dph_kc = t.total - bez;
      d.fakturace = firma() ? 'Jiná adresa – firma nebo OSVČ' : 'Stejná jako instalační';
      if (firma()) d.ico_odber = true;   /* objednávka na IČO (14. 12. 2026): doplatek hotově při předání, jinak na účtu den před montáží */
      if (firma()) {
        d.fak_jmeno = fv('fak_jmeno'); d.fak_adresa = fv('fak_adresa'); d.ic = fv('ic').replace(/\s+/g, ''); d.dic = fv('dic').replace(/\s+/g, '').toUpperCase();
        d.platce_dph = !!(form.platce_dph && form.platce_dph.checked); d.ares_overeno = $('#nbFirma').getAttribute('data-ares-overeno') || '';
      }
    }
    if (st.rozp) {
      var rp = fv('rozp_popis'), rc = fv('rozp_cislo');
      d.rozpocet = { popis: rp, cislo: rc, soubor: st.rozpName, strany: st.rozpPages || null };
      d.model = rp.toLowerCase().indexOf(KAT[st.kat].split(' ')[0].toLowerCase()) === 0 ? rp : KAT[st.kat] + ': ' + rp;
      d.polozky = [{ co: rp, volba: 'dle přiloženého rozpočtu' + (rc ? ' č. ' + rc : ''), priplatek: t.total, nazev: rp }];
      if (!OBJ) d.uvod = fv('uvod');
    } else {
    d.pocet_kusu = st.rows.reduce(function (a, r) { return a + r.ks; }, 0);
    d.model = KAT[st.kat] + ': ' + st.rows.map(function (r) { return (r.ks > 1 ? r.ks + '× ' : '') + r.nazev; }).join(', ');
    d.polozky = st.rows.map(function (r) {
      var sp = rowSpec(r);
      return { co: r.nazev + ' (' + r.ks + ' ks × ' + kc(r.cena) + ')', volba: [specTxt(sp), r.popis, r.sleva ? 'sleva ' + kc(r.sleva) : ''].filter(Boolean).join(' · '), priplatek: r.ks * r.cena - r.sleva,
        model_kod: r.model, odstin: r.odstin, cfg: r.cfg || null, popis: r.popis, nazev: r.nazev, ks: r.ks, cena_ks: r.cena, sleva: r.sleva, spec: sp, obrazek: r.img || '', kovani_id: r.typ === 'kovani' ? r.kid : undefined, rozeta: r.typ === 'kovani' ? r.rozeta : undefined };
    });
    }
    if (OBJ) {
      var pr = fv('zaloha_proc') === '' ? ZALOHA_PROC : int(fv('zaloha_proc'));
      d.zaloha_proc = pr; d.zaloha_label = 'Záloha'; var zpf = form.querySelector('input[name="zaloha_platba"]:checked'); d.zaloha_platba = zpf && zpf.value === 'hotove' ? 'hotove' : 'prevod';   /* jak zákazník zaplatí – NE že už zaplatil */ d.zaloha = Math.round(t.total * pr / 100); d.doplatek = Math.max(0, t.total - d.zaloha);
      d.termin = fv('termin_text'); d.z_nabidky = st.fromRef || '';
      var hex = function () { var b = new Uint8Array(12); (window.crypto || window.msCrypto).getRandomValues(b); return Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); };
      d.predani_token = hex(); d.zakaznik_token = hex();
      /* délka záruky pro předání v kartotéce (predani.php počítá „záruka do“ z čísla let); základní záruka 2 roky jako u dveří do bytu (reklamační řád: 24 měsíců) */
      d.zaruka = 'Základní záruka 2 roky';
    }
    if (d.doprava_schody_kc != null) {
      if (d.doprava_km != null || d.doprava_rucne !== '') d.polozky.push({ co: 'Doprava', volba: d.doprava_km != null ? String(d.doprava_km).replace('.', ',') + ' km od vzorkovny' + (d.doprava_cena ? '' : ' – zdarma') : 'dle dohody', priplatek: d.doprava_cena || 0 });
      if (d.schody_kc) d.polozky.push({ co: 'Schody', volba: d.patro ? d.patro + '. patro bez výtahu' : 'dle dohody', priplatek: d.schody_kc });
    }
    if (t.sleva) d.polozky.push({ co: 'Celková sleva' + (d.sleva_text ? ': ' + d.sleva_text : ''), volba: '', priplatek: -t.sleva });
    if (!OBJ) d.objednavka_odkaz = orderLink(d);
    return d;
  }
  /* odkaz „Vytvořit objednávku“: dveře do bytu → objednavka-nova.html (jedny dveře, záloha jako u bytu);
     dveře do domu (ERKADO) a interiérové → vždy objednavka-vice.html (záloha 70 %), i u koncového zákazníka (Zdeněk 9. 11. 2026) */
  function orderLink(d) {
    var o;
    if (d.kategorie === 'byt' && d.polozky[0] && d.polozky[0].cfg) {
      var c = d.polozky[0].cfg; o = { cislo: d.obj_cislo, jmeno: d.jmeno, prijmeni: d.prijmeni, telefon: d.telefon, email: d.email, ulice: d.ulice, mesto: d.mesto, psc: d.psc, poznamka: d.poznamka };
      ['model_kod', 'odstin', 'zarubne', 'kovani', 'kukatko', 'vlozky', 'otevirani', 'sire', 'zaruka', 'tl_zarubne'].forEach(function (k) { if (c[k]) o[k] = c[k]; });
      if (d.ico_odber) o.fakturace = 'Jiná adresa – firma nebo OSVČ';
      return new URL('objednavka-nova.html', location.href).href + '#d=' + b64u(JSON.stringify(o));
    }
    if (d.kategorie !== 'dum' && d.kategorie !== 'interier') {   /* byt bez konfigurace / neznámá kategorie → objednávka jedněch dveří */
      o = { cislo: d.obj_cislo, jmeno: d.jmeno, prijmeni: d.prijmeni, telefon: d.telefon, email: d.email, ulice: d.ulice, mesto: d.mesto, psc: d.psc, poznamka: d.poznamka };
      Object.keys(o).forEach(function (k) { if (!o[k]) delete o[k]; });
      if (d.ico_odber) o.fakturace = 'Jiná adresa – firma nebo OSVČ';
      return new URL('objednavka-nova.html', location.href).href + '#d=' + b64u(JSON.stringify(o));
    }
    o = JSON.parse(JSON.stringify(d)); delete o.objednavka_odkaz;
    return new URL('objednavka-vice.html', location.href).href + '#d=' + b64u(JSON.stringify(o));
  }
  function validate(d) {
    if (!st.kat) return 'Vyberte kategorii dveří.';
    if (st.rozp) {
      if (!st.rozpBuf) return 'Nahrajte rozpočet z programu (PDF).';
      if (!fv('rozp_popis')) return 'Doplňte krátce předmět ' + (OBJ ? 'objednávky' : 'nabídky') + '.';
      if (!(int(fv('rozp_cena')) > 0)) return 'Doplňte cenu celkem vč. DPH podle rozpočtu.';
    } else {
    if (!st.rows.length) return 'Přidejte aspoň jednu položku.';
    for (var i = 0; i < st.rows.length; i++) { var r = st.rows[i]; if (!r.nazev.trim()) return 'Položka ' + (i + 1) + ': doplňte název.'; if (r.ks < 1) return 'Položka ' + (i + 1) + ': počet kusů musí být aspoň 1.'; if (r.cena <= 0) return 'Položka ' + (i + 1) + ': doplňte cenu za kus.'; }
    if (limited() && (st.rows.length > 1 || st.rows[0].ks !== 1)) return 'Na jednu adresu lze ' + (OBJ ? 'objednat' : 'nabídnout') + ' jen jedny dveře (' + (st.kat === 'byt' ? 'do bytu' : 'do domu') + '). Další dveře dejte do samostatné ' + (OBJ ? 'objednávky' : 'nabídky') + '.';
    }
    if (!d.jmeno || !d.prijmeni) return 'Doplňte jméno a příjmení zákazníka.';
    if (hasFak() && firma()) {
      if (!d.ic || (window.BDAres && !window.BDAres.icoOk(d.ic))) return 'Doplňte platné IČ firmy.';
      if (!d.fak_jmeno || !d.fak_adresa) return 'Doplňte název firmy a fakturační adresu (tlačítko Ověřit v ARES je doplní samo).';
      if (d.dph_rezim === 'pdp' && !d.platce_dph) return 'Přenesená daňová povinnost jde jen u odběratele, který je plátce DPH.';
    }
    if (OBJ && (!d.ulice || !d.mesto)) return 'Doplňte adresu montáže (ulice a město).';
    if (OBJ && !(int(fv('zaloha_proc')) >= 0 && int(fv('zaloha_proc')) <= 100)) return 'Záloha v procentech musí být 0 až 100.';
    if (d.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) return 'E-mail zákazníka nevypadá správně.';
    if (!d.obj_cislo) return 'Doplňte číslo ' + (OBJ ? 'objednávky' : 'nabídky') + '.';
    if (!d.prodavac) return 'Vyberte prodavače.';
    if (!$('#nbConsent').checked) return 'Potvrďte, že je ' + (OBJ ? 'objednávka' : 'nabídka') + ' zkontrolovaná.';
    return '';
  }

  /* ── PDF ── */
  function bonusOn() {
    var on = Date.now() >= new Date('2026-10-25T00:00:00+01:00').getTime();
    try { if (localStorage.getItem('bd-bonus') === '1') on = true; } catch (e) {}
    return on;
  }
  /* výsledné PDF: naše strany + za nimi celý rozpočet z jiného programu (pdf-lib). Když PDF rozpočtu nejde připojit (zaheslované apod.), vrátí merged: false a rozpočet se pošle jako samostatná příloha. */
  function buildPdf(d) {
    return buildOwn(d).then(function (b) {
      if (!d.rozpocet || !st.rozpBuf) return b;
      var P = window.PoptavkaPDF;
      return P.preparePL().then(function () { return b.blob.arrayBuffer(); }).then(function (own) {
        var L = window.PDFLib;
        return Promise.all([L.PDFDocument.load(own), L.PDFDocument.load(st.rozpBuf.slice(0), { ignoreEncryption: true })]).then(function (x) {
          return x[0].copyPages(x[1], x[1].getPageIndices()).then(function (ps) {
            ps.forEach(function (pg) { x[0].addPage(pg); });
            return x[0].save().then(function (bytes) { return { blob: new Blob([bytes], { type: 'application/pdf' }), pages: x[0].getPageCount(), merged: true }; });
          });
        });
      }).catch(function (er) { try { console.error(er); } catch (e) {} b.merged = false; return b; });
    });
  }
  function buildOwn(d) {
    var P = window.PoptavkaPDF; if (!P || !P.prepare) return Promise.reject(new Error('pdf'));
    var imgJobs = st.rows.map(function (r) { return Promise.all([toJpeg(r.imgData || r.img, 600), (r.shadeImg && r.shadeImg.indexOf('color:') !== 0) ? toJpeg(r.shadeImg, 120) : Promise.resolve(null), toJpeg(r.imgData2, 600)]); });
    return Promise.all([P.prepare(), toJpeg('logo.jpg', 600), Promise.all(imgJobs), Promise.all((st.foto || []).map(function (f) { return toJpeg(f.data, 1200).then(function (j) { if (j) j.popis = f.popis || ''; return j; }); }))]).then(function (res) {
      var fonts = res[0], lg = res[1], ims = res[2]; ims.foto = res[3].filter(Boolean);
      var doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true });
      doc.addFileToVFS('Inter-Regular.ttf', fonts[0]); doc.addFont('Inter-Regular.ttf', 'Inter', 'normal');
      doc.addFileToVFS('Inter-Bold.ttf', fonts[1]); doc.addFont('Inter-Bold.ttf', 'Inter', 'bold');
      var W = 210, M = 14, CW = W - 2 * M, GREEN = [18, 61, 39], ORANGE = [194, 65, 12], MUTED = [79, 106, 91], PALE = [246, 250, 247], LINE = [208, 224, 213], page = 1, y;
      var font = function (s, z, c) { doc.setFont('Inter', s); doc.setFontSize(z); doc.setTextColor.apply(doc, c || [15, 42, 28]); };
      var money = function (n) { return Math.round(n).toLocaleString('cs-CZ').replace(/\s/g, ' ') + ' Kč'; };
      var dt = function (v) { return v ? new Date(v).toLocaleDateString('cs-CZ') : ''; };
      var hexc = function (c) { c = c.replace('#', ''); return [parseInt(c.substr(0, 2), 16), parseInt(c.substr(2, 2), 16), parseInt(c.substr(4, 2), 16)]; };
      function footer() { font('normal', 7.5, MUTED); doc.text((OBJ ? 'Objednávka č. ' : 'Nabídka č. ') + d.obj_cislo + ' · strana ' + page, M, 289); doc.text('Dotazy: ' + CC + ' · +420 725 559 235 · www.bezpecne-dvere.cz', W - M, 289, { align: 'right' }); }
      function ensure(h) { if (y + h > 280) { footer(); doc.addPage(); page++; y = 18; } }
      function section(t) { y += 2.5; ensure(16); font('bold', 9, ORANGE); doc.text(t.toUpperCase(), M, y); doc.setDrawColor.apply(doc, LINE); doc.setLineWidth(0.2); doc.line(M, y + 1.6, W - M, y + 1.6); y += 6.2; }
      function para(text, size, color, lh) { font('normal', size, color); var ls = doc.splitTextToSize(text, CW); ls.forEach(function (l) { ensure(lh + .2); doc.text(l, M, y); y += lh; }); y += 1.2; }

      /* hlavička */
      doc.setFillColor.apply(doc, GREEN); doc.rect(0, 0, W, 30, 'F');
      if (lg) { var lh = 16; doc.addImage(lg.data, 'JPEG', M, 7, lh * lg.w / lg.h, lh); }
      font('bold', 16, [255, 255, 255]); doc.text(OBJ ? 'Objednávka' : 'Cenová nabídka', W - M, 13, { align: 'right' });
      font('normal', 9.5, [210, 230, 218]); doc.text(KAT[d.kategorie] + '  ·  č. ' + d.obj_cislo + '  ·  ' + dt(d.obj_datum || d.odeslano), W - M, 19.5, { align: 'right' });
      doc.text('Prodavač: ' + d.prodavac, W - M, 24.5, { align: 'right' });
      font('normal', 7.5, MUTED);
      var zl = doc.splitTextToSize('Zhotovitel: Zdeněk Kučera, Zd. Štěpánka 2764/1, Most. IČO: 64682676, DIČ: CZ7801242768. Vzorkovna: KK SYSTEM, Obchodní 36, Most, www.bezpecne-dvere.cz', CW);
      doc.text(zl, M, 36); y = 36 + zl.length * 3.2 + 5;

      /* zákazník + platnost */
      var top0 = y;
      font('bold', 9, ORANGE); doc.text('ZÁKAZNÍK', M, y); y += 5;
      font('bold', 10.5); doc.text((d.jmeno + ' ' + d.prijmeni).trim(), M, y); y += 4.8;
      font('normal', 9.5); [[d.ulice, d.psc, d.mesto].filter(Boolean).join(', '), [d.telefon, d.email].filter(Boolean).join(' · ')].filter(Boolean).forEach(function (l) { doc.text(l, M, y); y += 4.4; });
      if (d.ic) { font('normal', 8.5, MUTED); doc.splitTextToSize('Fakturace: ' + d.fak_jmeno + ', ' + d.fak_adresa + ', IČ ' + d.ic + (d.dic ? ', DIČ ' + d.dic : ''), W - 2 * M - 70).forEach(function (l) { doc.text(l, M, y); y += 3.9; }); }
      doc.setFillColor.apply(doc, PALE); doc.setDrawColor.apply(doc, LINE); doc.roundedRect(W - M - 62, top0 - 4, 62, 19, 2, 2, 'FD');
      font('bold', 7.5, MUTED); doc.text(OBJ ? 'ZÁLOHA ' + d.zaloha_proc + ' %' : 'PLATNOST NABÍDKY', W - M - 58, top0 + 0.5);
      font('bold', 13, ORANGE); doc.text(OBJ ? money(d.zaloha) : (d.nabidka_do ? 'do ' + dt(d.nabidka_do) : 'do odvolání'), W - M - 58, top0 + 7);
      font('normal', 7.5, MUTED); doc.text(OBJ ? (d.ico_odber ? 'doplatek ' + money(d.doplatek) + ' nejpozději při předání' : 'doplatek po montáži ' + money(d.doplatek)) : 'vystaveno ' + dt(d.obj_datum || d.odeslano), W - M - 58, top0 + 11.8);
      y = Math.max(y, top0 + 17) + 4;

      /* rozpočet z jiného programu: úvodní text (nabídka) a předmět místo karet položek */
      if (d.rozpocet) {
        if (!OBJ && d.uvod) { y += 1; para(d.uvod, 9.6, [15, 42, 28], 4.6); y += 1; }
        section(OBJ ? 'Předmět objednávky' : 'Předmět nabídky');
        var rz = d.rozpocet, rTxt = (OBJ && d.z_nabidky ? 'Dle nabídky č. ' + d.z_nabidky + ' a přiloženého rozpočtu' : 'Dle přiloženého rozpočtu') + (rz.cislo ? ' č. ' + rz.cislo : '') + (rz.strany ? ' (' + rz.strany + ' ' + (rz.strany === 1 ? 'strana' : rz.strany < 5 ? 'strany' : 'stran') + ')' : '') +
          '. Rozpočet obsahuje rozpis položek, rozměrů, provedení a cen a je nedílnou součástí této ' + (OBJ ? 'objednávky' : 'nabídky') + ' – je připojen za ' + (OBJ ? 'smluvním ujednáním a podpisy.' : 'touto stranou.');
        font('bold', 11.5); var rtl = doc.splitTextToSize(rz.popis, CW - 10); font('normal', 9); var rdl = doc.splitTextToSize(rTxt, CW - 10);
        var rh = rtl.length * 5.2 + rdl.length * 4.3 + 9; ensure(rh + 4);
        doc.setFillColor(255, 255, 255); doc.setDrawColor.apply(doc, LINE); doc.setLineWidth(0.3); doc.roundedRect(M, y - 2, CW, rh, 2.5, 2.5, 'FD');
        var ry = y + 5; font('bold', 11.5, GREEN); doc.text(rtl, M + 5, ry); ry += rtl.length * 5.2 + 1;
        font('normal', 9, [40, 60, 50]); doc.text(rdl, M + 5, ry); y += rh + 4;
      }

      /* karty položek */
      if (!d.rozpocet) section(OBJ ? 'Objednané dveře' : 'Nabízené dveře');
      d.polozky.forEach(function (p, i) {
        if (p.ks == null) return;
        var r = st.rows[i], im = ims[i] || [null, null];
        var two = !!(im[0] && im[2]), SW = two ? 31 : 36, capH = two ? 4 : 0;   /* dva pohledy (zvenku + zevnitř) vedle sebe s popisky */
        var hasImg = !!im[0], IW = hasImg ? (two ? SW * 2 + 2 : 36) : 0, IH = hasImg ? 52 : 0, x0 = M + (hasImg ? IW + 6 : 5), wTxt = W - M - x0 - 2, wLab = 30;
        var sp = [['Počet', p.ks + ' ks']].concat(p.spec || []);   /* počet kusů vždy viditelně v parametrech */
        font('bold', 11.5); var tl = doc.splitTextToSize(p.nazev, wTxt);
        var h = tl.length * 5.2 + 2;
        var rows = sp.map(function (s) {
          font('bold', 9); var v = s[1] + (s[2] > 0 ? '  (+ ' + money(s[2]) + ')' : (s[3] ? '  (' + s[3] + ')' : '')), ls = doc.splitTextToSize(v, wTxt - wLab);
          h += Math.max(1, ls.length) * 4.3 + 1.1; return [s[0], ls];
        });
        var pl = []; if (p.popis) { font('normal', 8.8); pl = doc.splitTextToSize(p.popis, wTxt); h += pl.length * 4 + 2; }
        h += 16 + (p.sleva ? 4.5 : 0);   /* místo na cenu položky dole (2 řádky) – dřív 11 mm a dlouhý popis / poslední parametr se s cenou překrýval */
        /* poznámka pod obrázkem: katalogový obrázek je jen ilustrační (vlastní fotka z nabídky se nepoznamenává) */
        var ilu = hasImg && !(r && r.imgData); font('normal', 6.4); var iluL = ilu ? doc.splitTextToSize('Obrázek je ilustrační – kování, barva a strana otevírání mohou být jiné.', IW) : [], iluH = iluL.length ? iluL.length * 2.7 + 2 : 0;
        var imgCol = hasImg ? IH + capH + (im[1] || (r && r.shadeImg) ? 14 : 2) + iluH : 0, cardH = Math.max(h, imgCol) + 3;
        ensure(cardH + 4);
        var top = y - 2;
        doc.setFillColor(255, 255, 255); doc.setDrawColor.apply(doc, LINE); doc.setLineWidth(0.3); doc.roundedRect(M, top, CW, cardH, 2.5, 2.5, 'FD');
        /* obrázek */
        [im[0], two ? im[2] : null].forEach(function (o, n) {
          if (!o) return;
          var sx = M + 3 + n * (SW + 2);
          doc.setFillColor.apply(doc, PALE); doc.roundedRect(sx, top + 3, SW, IH, 2, 2, 'F');
          var rr = Math.min((SW - 4) / o.w, (IH - 4) / o.h), iw = o.w * rr, ih = o.h * rr; doc.addImage(o.data, 'JPEG', sx + (SW - iw) / 2, top + 3 + (IH - ih) / 2, iw, ih);
          if (two) { font('normal', 6.8, MUTED); doc.text(n ? 'Pohled zevnitř' : (r && r.imgData ? 'Pohled zvenku' : 'Ilustrační obrázek'), sx + SW / 2, top + 3 + IH + 3, { align: 'center' }); }
        });
        if (hasImg && (im[1] || (r && r.shadeImg && r.shadeImg.indexOf('color:') === 0))) {
          var sy = top + 3 + IH + capH + 2.5;
          if (im[1]) doc.addImage(im[1].data, 'JPEG', M + 3, sy, 9, 9); else { doc.setFillColor.apply(doc, hexc(r.shadeImg.slice(6))); doc.roundedRect(M + 3, sy, 9, 9, 1, 1, 'F'); }
          font('normal', 7, MUTED); doc.text('Barva', M + 14, sy + 3.2); font('bold', 8.5); doc.text(doc.splitTextToSize(p.odstin || '', IW - 12), M + 14, sy + 7.2);
        }
        if (iluL.length) { font('normal', 6.4, MUTED); doc.text(iluL, M + 3, top + 3 + IH + capH + (im[1] || (r && r.shadeImg) ? 14 : 2) + 3); }
        /* text */
        var yy = top + 8;
        font('bold', 11.5, GREEN); doc.text(tl, x0, yy); yy += tl.length * 5.2 + 1.2;
        rows.forEach(function (rw) { font('normal', 8.5, MUTED); doc.text(rw[0], x0, yy); font('bold', 9); doc.text(rw[1], x0 + wLab, yy); yy += Math.max(1, rw[1].length) * 4.3 + 1.1; });
        if (pl.length) { font('normal', 8.8, [40, 60, 50]); doc.text(pl, x0, yy + 1); yy += pl.length * 4 + 2; }
        /* cena položky – dole vpravo v kartě */
        var by = top + cardH - 6;
        if (p.sleva) { font('normal', 8.5, ORANGE); doc.text('sleva na položku -' + money(p.sleva), W - M - 4, by - 9, { align: 'right' }); }
        font('bold', 9.5, [40, 60, 50]); doc.text(p.ks + ' ks × ' + money(p.cena_ks) + ' vč. DPH', W - M - 4, by - 4.3, { align: 'right' });
        font('bold', 12.5, ORANGE); doc.text('Celkem ' + money(p.ks * p.cena_ks - p.sleva), W - M - 4, by + 1.2, { align: 'right' });
        y = top + cardH + 4;
      });

      /* celkem */
      ensure(34); y += 4;
      if (d.doprava_schody_kc != null && !d.rozpocet && (d.doprava_km != null || d.doprava_rucne !== '' || d.schody_kc)) {
        font('normal', 9.5);
        if (d.doprava_km != null || d.doprava_rucne !== '') { doc.text('Doprava' + (d.doprava_km != null ? ' (' + String(d.doprava_km).replace('.', ',') + ' km od vzorkovny)' : ''), W - M - 90, y); doc.text(d.doprava_cena ? money(d.doprava_cena) : 'zdarma', W - M - 1, y, { align: 'right' }); y += 5; }
        if (d.schody_kc) { doc.text('Schody' + (d.patro ? ' (' + d.patro + '. patro bez výtahu)' : ''), W - M - 90, y); doc.text(money(d.schody_kc), W - M - 1, y, { align: 'right' }); y += 5; }
        y += 1;
      }
      if (d.sleva_celkem) {
        font('normal', 9.5); doc.text('Mezisoučet', W - M - 70, y); doc.text(money(d.mezisoucet), W - M - 1, y, { align: 'right' }); y += 5;
        font('normal', 9.5, ORANGE); doc.text('Celková sleva' + (d.sleva_text ? ' (' + d.sleva_text + ')' : ''), W - M - 70, y); doc.text('-' + money(d.sleva_celkem), W - M - 1, y, { align: 'right' }); y += 6;
      }
      doc.setFillColor.apply(doc, GREEN); doc.roundedRect(M, y - 5, CW, 11, 2, 2, 'F');
      font('bold', 11, [255, 255, 255]); doc.text(d.dph_rezim === 'pdp' ? 'CENA CELKEM bez DPH' : d.dph_rezim ? 'CENA CELKEM vč. ' + d.dph_sazba + ' % DPH' : 'CENA CELKEM vč. DPH', M + 4, y + 1.6); doc.text(money(d.cena_celkem), W - M - 4, y + 1.6, { align: 'right' }); y += 14;
      if (d.dph_rezim) { font('normal', 8.5, MUTED); doc.text(d.dph_rezim === 'pdp' ? 'Režim přenesení daňové povinnosti – daň odvede zákazník.' : 'Základ ' + money(d.cena_bez_dph) + ' + DPH ' + d.dph_sazba + ' % ' + money(d.dph_kc) + '.', M, y - 2); y += 4; }

      /* co cena zahrnuje, platba, termín */
      if (!OBJ && d.zahrnuje) { section('Co cena zahrnuje'); para(d.zahrnuje, 9.2, [15, 42, 28], 4.2); }
      if (!OBJ && (d.platba || d.termin_text)) {
        section('Platba a termín');
        if (d.platba) para(d.platba, 9.2, [15, 42, 28], 4.2);
        if (d.termin_text) para('Termín dodání / montáže: ' + d.termin_text, 9.2, [15, 42, 28], 4.2);
      }
      if (d.poznamka) { section('Poznámka'); para(d.poznamka, 9.5, [15, 42, 28], 4.4); }
      fotoPdf(doc, ims.foto || [], { section: section, ensure: ensure, font: font, M: M, W: W, CW: CW, PALE: PALE, MUTED: MUTED, gy: function () { return y; }, sy: function (v) { y = v; } });

      /* bonus Moje dveře */
      if ((d.kategorie === 'byt' || d.kategorie === 'dum') && bonusOn()) {   /* od 17. 11. 2026 i dveře do domu (Zdeněk: stejně jako u dveří do bytu) */
        ensure(15);
        doc.setFillColor.apply(doc, PALE); doc.setDrawColor.apply(doc, LINE); doc.roundedRect(M, y - 3.5, CW, 11, 2, 2, 'FD');
        font('bold', 9.5, GREEN); doc.text('V ceně: aplikace Moje dveře', M + 4, y + 0.6);
        font('normal', 8, MUTED); doc.text('Přehled dveří a záruky, návod na údržbu a vlastní servis, hlášení závady, roční kontrola.', M + 4, y + 4.9); y += 13;
      }

      /* objednávka: platba, smluvní ujednání, podpisy (text vychází z ujednání objednávek bezpečnostních dveří, upravený pro dveře do domu a interiérové) */
      if (OBJ) {
        var LG = P.LEGAL || [];
        var cutTo = function (t, m) { var i = t.indexOf(m); return i < 0 ? t : t.slice(0, i); };
        var legal = [];
        if (LG[0]) legal.push(LG[0].replace('dodávku a montáž bezpečnostních bytových dveří dle výše uvedených parametrů', d.rozpocet ? 'dodávku a montáž dveří dle přiloženého rozpočtu' : 'dodávku a montáž dveří dle výše uvedených položek'));
        if (LG[1]) legal.push(d.kategorie === 'interier' ? LG[1].replace(/; podmínky bonusu a prodloužení záruky na 5 nebo 10 let jsou na [^ ]+\./, '.') : LG[1]);
        if (LG[2]) legal.push(LG[2]);
        if (LG[3]) legal.push(LG[3]);
        if (LG[4]) { var gd = LG[4].indexOf('Osobní údaje objednatele'), gz = LG[4].indexOf(' číslo občanského průkazu'); legal.push(cutTo(LG[4], ' Objednatel bere na vědomí, že čistý průchod') + (gd >= 0 ? ' ' + LG[4].slice(gd, gz > gd ? gz : undefined).replace(/;\s*$/, '.') : '')); }
        if (LG[5]) legal.push(LG[5]);   /* výslovná žádost o montáž, přímo nad podpisem */
        var hotZ = !!(window.BDPlatba && window.BDPlatba.hotove && window.BDPlatba.hotove(d));
        var pi = window.BDPlatba && d.zaloha > 0 && !hotZ ? window.BDPlatba.info(d.obj_cislo, d.zaloha) : null;
        /* QR platba zálohy přímo v PDF objednávky (17. 11. 2026 – dřív byl QR jen na stránce a v e-mailu odkaz; objednávka jedněch dveří ho v PDF měla) */
        var qrPng = null; if (OBJ && pi) { try { qrPng = window.BDPlatba.png(pi.spd, 300); } catch (e) { qrPng = null; } }
        if (qrPng) ensure(46);                      /* nadpis + QR pohromadě na jedné straně */
        section('Platba');
        var qrY = y - 3, CWplna = CW; if (qrPng) CW = CW - 33;   /* text vedle QR užší */
        para('Záloha ' + d.zaloha_proc + ' % z ceny zakázky: ' + money(d.zaloha) + (hotZ ? ' – ' + window.BDPlatba.hotoveText(d) : '') + (pi ? ' – účet ' + pi.ucet + (pi.vs ? ', variabilní symbol ' + pi.vs : '') + (qrPng ? ' (nebo QR kód vpravo)' : '') : '') + '. Doplatek ' + money(d.doplatek) + (d.ico_odber ? ' ' + icoDopl() + '. Bez zaplaceného doplatku klíče od dveří nepředáváme.' : ' hotově po montáži.'), 9.2, [15, 42, 28], 4.2);
        if (OBJ && d.zaloha > 0 && window.BDPlatba) para(hotZ ? window.BDPlatba.podminkaHotove(d.zaloha_label) : window.BDPlatba.podminka(d.zaloha_label), 9.2, [124, 45, 12], 4.2);
        if (qrPng) {
          CW = CWplna;
          try { doc.addImage(qrPng, 'PNG', W - M - 28, qrY, 28, 28); font('normal', 6.5, MUTED); doc.text('QR platba zálohy', W - M - 14, qrY + 31, { align: 'center' }); } catch (e) {}
          y = Math.max(y, qrY + 34);
        }
        if (d.zahrnuje) { section('Co cena zahrnuje'); para(d.zahrnuje, 9.2, [15, 42, 28], 4.2); }
        if (d.termin_text) para('Termín dodání / montáže: ' + d.termin_text, 9.2, [15, 42, 28], 4.2);
        section('Smluvní ujednání');
        legal.forEach(function (par) { font(/^Výslovná žádost/.test(par) ? 'bold' : 'normal', 7.2, [40, 60, 50]); doc.splitTextToSize(par, CW).forEach(function (line) { ensure(3.2); doc.text(line, M, y); y += 3.0; }); y += 1.3; });
        ensure(30); y += 3;
        font('normal', 9, MUTED); doc.text('Dne ' + dt(d.obj_datum || d.odeslano), M, y); y += 12;
        doc.setDrawColor(120, 140, 130); doc.setLineWidth(0.3);
        if (OBJ && st.podpis && window.BDPodpisPng) {   // podpis na displeji (BDPodpis)
          window.BDPodpisPng(doc, st.podpis.zak, M, y, 75); window.BDPodpisPng(doc, st.podpis.zhot, W - M - 75, y, 75);
          if (st.podpis.zak) { font('normal', 6.5, MUTED); doc.text('Podepsáno na displeji ' + st.podpis.cas, M, y + 13.6); }
        }
        doc.line(M, y, M + 75, y); doc.line(W - M - 75, y, W - M, y); y += 4.5;
        font('bold', 9); doc.text('Závazně objednávám – objednatel', M, y); doc.text('Zhotovitel', W - M - 75, y); y += 4.2;
        font('normal', 8.5, MUTED); doc.text((d.jmeno + ' ' + d.prijmeni).trim(), M, y);
        doc.text([OBJ ? 'akceptace po připsání zálohy' : null, 'Zdeněk Kučera, KK SYSTEM', 'Zd. Štěpánka 2764/1, 434 01 Most', '+420 725 559 235'].filter(Boolean), W - M - 75, y);
        footer();
        return { blob: doc.output('blob'), pages: doc.getNumberOfPages() };
      }

      /* podmínky */
      ensure(48);
      section('Podmínky nabídky');
      var cond = [
        'Nabídka platí ' + (d.nabidka_do ? 'do ' + dt(d.nabidka_do) : 'do odvolání') + '. Po tomto datu se může změnit cena i dostupnost.',
        'Ceny jsou uvedeny včetně DPH.',
        'Nabídka je informativní. Závazně se dveře objednávají podpisem objednávky; po Vašem odsouhlasení nabídku na objednávku převedeme.',
        'Záruka a reklamace se řídí občanským zákoníkem a Reklamačním řádem zhotovitele. Obchodní podmínky najdete na www.bezpecne-dvere.cz a na naší vzorkovně.'
      ];
      cond.forEach(function (c) { font('normal', 8.8, [40, 60, 50]); var ls = doc.splitTextToSize(c, CW - 5); ensure(ls.length * 4 + 1); doc.text('•', M + 1, y); doc.text(ls, M + 5, y); y += ls.length * 4 + 1.2; });
      ensure(17); y += 2;
      font('bold', 9.5, GREEN); doc.text('Nabídka Vám vyhovuje?', M, y); y += 4.6;
      font('normal', 9, [15, 42, 28]); doc.text('Zavolejte +420 725 559 235 nebo napište na ' + CC + '. Převedeme ji na objednávku a domluvíme termín.', M, y); y += 4.4;
      doc.text('Prodavač: ' + d.prodavac + ' · KK SYSTEM, Obchodní 36, Most', M, y);
      footer();
      return { blob: doc.output('blob'), pages: doc.getNumberOfPages() };
    });
  }

  /* ── odeslání ── */
  function fieldsTelo(list) { return window.BDForm.bodyFromFields(list); }
  function dec(b) { return String(b); }
  function customerList(d) {
    if (OBJ) {
      var hotZ = !!(window.BDPlatba && window.BDPlatba.hotove && window.BDPlatba.hotove(d));
      var pi = window.BDPlatba && d.zaloha > 0 && !hotZ ? window.BDPlatba.info(d.obj_cislo, d.zaloha) : null;
      var lo = [['_subject', 'Objednávka ' + d.obj_cislo + ' – ' + KAT[d.kategorie].toLowerCase() + ' – Bezpečné dveře'],
        ['Dobrý den', 'děkujeme za objednávku. V příloze posíláme objednávku v PDF. S dotazy se obracejte na ' + CC + ' nebo +420 725 559 235.'],
        ['Příjmení', d.prijmeni || ''],   /* jen pro oslovení ve vtipu v HTML e-mailu (NAS lib/mail-html.php), v e-mailu se nezobrazuje */
        ['Objednávka', d.obj_cislo], ['Celkem ' + dphTxt(), kc(d.cena_celkem)], ['Záloha ' + d.zaloha_proc + ' %', kc(d.zaloha) + (hotZ ? ' – ' + window.BDPlatba.hotoveText(d) : '') + (pi ? ' – účet ' + pi.ucet + (pi.vs ? ', variabilní symbol ' + pi.vs : '') + '. QR kód a údaje k platbě: ' + pi.odkaz : '')],
        d.ico_odber ? ['Doplatek', kc(d.doplatek) + ' ' + icoDopl() + '. Bez zaplaceného doplatku klíče od dveří nepředáváme.'] : ['Doplatek po montáži', kc(d.doplatek) + ' hotově']].concat(OBJ && d.zaloha > 0 && window.BDPlatba ? [['Důležité', hotZ ? window.BDPlatba.podminkaHotove(d.zaloha_label) : window.BDPlatba.podminka(d.zaloha_label)]] : []);
      /* dveře do domu: odkaz do aplikace Moje dveře (záruka, servis) a bonus – stejně jako u objednávky dveří do bytu (poptavka-dvere-nova.js) */
      if (d.kategorie === 'dum') {
        if (d.zakaznik_token && window.BDPlatba && window.BDPlatba.mojeUrl) lo.push(['Moje dveře – záruka a servis', window.BDPlatba.mojeUrl(d.zakaznik_token)]);
        if (bonusOn()) lo.push(['Aplikace Moje dveře v ceně', 'K Vašim dveřím patří zdarma aplikace Moje dveře: přehled dveří a záruky, návod na údržbu a vlastní servis, hlášení závady a připomínka roční kontroly. Podrobnosti: ' + new URL('moje-dvere.html', location.href).href]);
      }
      return lo.concat(d.polozky.map(function (p, i) { return ['Položka ' + (i + 1), p.co + (p.volba ? ' – ' + p.volba : '') + ': ' + kc(p.priplatek)]; }));
    }
    return [['_subject', 'Cenová nabídka ' + d.obj_cislo + ' – ' + KAT[d.kategorie].toLowerCase() + ' – Bezpečné dveře'],
      ['Dobrý den', 'děkujeme za zájem. V příloze posíláme cenovou nabídku v PDF' + (d.nabidka_do ? ' (platí do ' + new Date(d.nabidka_do).toLocaleDateString('cs-CZ') + ')' : '') + '. Pokud Vám vyhovuje, ozvěte se nám a převedeme ji na objednávku. Dotazy: ' + CC + ' nebo +420 725 559 235.'],
      ['Nabídka', d.obj_cislo], ['Celkem vč. DPH', kc(d.cena_celkem)]].concat((d.kategorie === 'byt' || d.kategorie === 'dum') && bonusOn() ? [['Aplikace Moje dveře v ceně', 'K novým dveřím od nás dostanete zdarma aplikaci Moje dveře: přehled dveří a záruky, návod na údržbu a vlastní servis, hlášení závady a připomínka roční kontroly. Podrobnosti: ' + new URL('moje-dvere.html', location.href).href]] : []).concat(d.polozky.map(function (p, i) { return ['Položka ' + (i + 1), p.co + (p.volba ? ' – ' + p.volba : '') + ': ' + kc(p.priplatek)]; }));
  }
  function internalList(d) {
    return [['_subject', (OBJ ? 'Objednávka ' : 'Nabídka ') + d.obj_cislo + ' (interní) – ' + KAT[d.kategorie] + ' – ' + d.prijmeni + (d.mesto ? ', ' + d.mesto : '')],
      [OBJ ? 'Číslo objednávky' : 'Číslo nabídky', d.obj_cislo], ['Kategorie', KAT[d.kategorie]], ['Prodavač', d.prodavac], [OBJ ? 'Z nabídky / poptávky' : 'Z poptávky', (OBJ ? d.z_nabidky : d.z_poptavky) || '–'], ['Interní poznámka', d.interni || '–'],
      ['Cena celkem', kc(d.cena_celkem) + (d.dph_rezim ? ' ' + dphTxt() : '')]].concat(d.dph_rezim ? [['DPH (pro účetnictví)', d.dph_rezim === 'pdp' ? 'přenesená daňová povinnost, základ ' + kc(d.cena_bez_dph) : d.dph_sazba + ' %, základ ' + kc(d.cena_bez_dph) + ', DPH ' + kc(d.dph_kc)]] : []).concat(d.ic ? [['Fakturace', d.fak_jmeno + ', ' + d.fak_adresa + ', IČ ' + d.ic + (d.dic ? ', DIČ ' + d.dic : '') + (d.platce_dph ? ', plátce DPH' : '')]] : []).concat(OBJ ? [['Záloha / doplatek', kc(d.zaloha) + ' (' + d.zaloha_proc + ' %) / ' + kc(d.doplatek)]] : [['Vytvořit objednávku', d.objednavka_odkaz]]).concat([['data_json', JSON.stringify(d)]]).concat(d.polozky.map(function (p, i) { return ['Položka ' + (i + 1), p.co + (p.volba ? ' – ' + p.volba : '') + ': ' + kc(p.priplatek)]; }));
  }
  /* obrázky dveří do e-mailu s cenovou nabídkou (NAS odeslat.php je vloží do karet položek; „i“ v názvu = ilustrační obrázek) */
  function emailImgs(d) {
    if (OBJ || d.rozpocet) return Promise.resolve([]);
    return Promise.all(st.rows.slice(0, 6).map(function (r, i) {
      return toJpeg(r.imgData || r.img, 420).then(function (j) {
        if (!j) return null;
        try { var b = atob(j.data.split(',')[1]), u = new Uint8Array(b.length); for (var k = 0; k < b.length; k++) u[k] = b.charCodeAt(k);
          return { name: 'nahled_' + (i + 1), file: 'nahled-' + (i + 1) + (r.imgData ? '' : 'i') + '.jpg', blob: new Blob([u], { type: 'image/jpeg' }) }; } catch (e) { return null; }
      }).catch(function () { return null; });
    })).then(function (a) { return a.filter(Boolean); }).catch(function () { return []; });
  }
  function pick(list, k) { var r = ''; list.forEach(function (x) { if (x[0] === k) r = x[1]; }); return r; }
  function send(typ, list, files, ref, extra) {
    var o = { typ: typ, predmet: pick(list, '_subject'), telo: fieldsTelo(list), reply_to: pick(list, '_replyto'), cislo: ref, data_json: pick(list, 'data_json'), honey: form._honey.value, files: files || [] };
    for (var k in (extra || {})) o[k] = extra[k];
    return window.BDForm.send(o);
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var msg = $('#nbMsg'); msg.hidden = true;
    var d = collect(), err = validate(d);
    if (!err && OBJ && st.podpisUI) err = st.podpisUI.chyba();
    if (err) { msg.textContent = err; msg.hidden = false; return; }
    if (form._honey.value) return;
    st.podpis = OBJ && st.podpisUI ? { zak: st.podpisUI.zakaznik(), zhot: st.podpisUI.zhotovitel(), cas: new Date().toLocaleString('cs-CZ') } : null;
    d = podpisDo(d);
    var btn = $('#nbSubmit'); btn.disabled = true; btn.textContent = 'Připravuji PDF…';
    var pdf = null, plist = null, extraFiles = [], custOk = true, fn = (OBJ ? 'Objednavka-' : 'Nabidka-') + d.obj_cislo + '.pdf';
    var TYP = OBJ ? 'objednavka_interni' : 'nabidka';
    var cisloZmena = '';
    kOverCislo(d.obj_cislo).then(function (nove) {   /* číslo nesmí mít jiná odeslaná ani rozpracovaná nabídka – jinak přidělit další volné */
      if (nove) { cisloZmena = d.obj_cislo + ' → ' + nove; form.obj_cislo.value = nove; d = podpisDo(collect()); fn = (OBJ ? 'Objednavka-' : 'Nabidka-') + d.obj_cislo + '.pdf'; }
      btn.textContent = 'Připravuji PDF…';
      var P = window.PoptavkaPDF;   /* objednávka: předvyplněný předávací a záruční list (s QR předání a Moje dveře) jako u dveří do bytu – jen pro prodejce */
      var plP = OBJ && P && P.buildHandover ? P.buildHandover(d).then(function (b) { plist = b; }).catch(function (er) { try { console.error(er); } catch (e2) {} plist = null; }) : Promise.resolve();
      return plP.then(function () { return buildPdf(d); });
    }).catch(function (er) { try { console.error(er); } catch (e2) {} return null; }).then(function (b) {
      pdf = b ? b.blob : null; window.__nbPages = b ? b.pages : 0; btn.textContent = 'Odesílám…';
      if (d.rozpocet && st.rozpBuf && !(b && b.merged)) extraFiles = [{ name: 'rozpocet_pdf', file: 'Rozpocet-' + d.obj_cislo + '.pdf', blob: new Blob([st.rozpBuf], { type: 'application/pdf' }) }];
      var files = (pdf ? [{ name: 'objednavka_pdf', file: fn, blob: pdf }] : []).concat(extraFiles);
      if (plist) files.push({ name: 'predavaci_list_pdf', file: 'Predavaci-list-' + d.obj_cislo + '.pdf', blob: plist });   /* jen do interního e-mailu a kartotéky, zákazník ho nedostane */
      var il = internalList(d); if (OBJ) il.push(['Předávací list', plist ? 'v příloze – předvyplněný, jen pro prodejce' : 'nepodařilo se vytvořit – v kartotéce: Záznam dveří → Předávací list']);
      var ix = d.email ? { reply_to: d.email } : {};
      return send(TYP, il, files, d.obj_cislo, ix).catch(function () { return send(TYP, il, [], d.obj_cislo, ix); });
    }).then(function () {
      if (!d.email) return;
      var files = (pdf ? [{ name: 'objednavka_pdf', file: fn, blob: pdf }] : []).concat(extraFiles);
      return emailImgs(d).then(function (im) { return send('objednavka_zakaznik', customerList(d), files.concat(im), d.obj_cislo, { email_zakaznik: d.email, prodavac: d.prodavac }); })
        .catch(function () { custOk = false; return send('objednavka_zakaznik', customerList(d), [], d.obj_cislo, { email_zakaznik: d.email, prodavac: d.prodavac }); });
    }).then(function () {
      kHotovo(d.obj_cislo);
      $('#nbRef').textContent = d.obj_cislo; var w = $('#nbWarn');
      var to = $('#nbToOrder'); if (to && !OBJ && d.objednavka_odkaz) { to.href = d.objednavka_odkaz; to.hidden = false; }
      if (OBJ && d.zaloha > 0 && window.BDPlatba && $('#nbPay') && window.BDPlatba.hotove && window.BDPlatba.hotove(d)) {
        $('#nbPayQr').innerHTML = '';
        $('#nbPayTxt').innerHTML = '<b>' + kc(d.zaloha) + '</b> (' + d.zaloha_proc + ' %) · ' + window.BDPlatba.hotoveText(d) + '<br><small style="display:block;margin-top:.5rem;color:#7c2d0c">Přijetí peněz zaevidujte v kartotéce až ve chvíli, kdy je zákazník opravdu zaplatí.</small>'; $('#nbPay').hidden = false;
      } else if (OBJ && d.zaloha > 0 && window.BDPlatba && $('#nbPay')) {
        try {
          var pi2 = window.BDPlatba.info(d.obj_cislo, d.zaloha), bx = $('#nbPayQr'); bx.innerHTML = ''; var cv = window.BDPlatba.canvas(pi2.spd, 360); cv.style.cssText = 'display:block;margin:0 auto;width:min(300px,100%);max-width:100%;height:auto;image-rendering:pixelated'; bx.appendChild(cv);
          $('#nbPayTxt').innerHTML = '<b>' + kc(d.zaloha) + '</b> (' + d.zaloha_proc + ' %) · účet ' + pi2.ucet + (pi2.vs ? ' · VS ' + pi2.vs : '') + '<br><small style="display:block;margin-top:.5rem;color:#7c2d0c">' + window.BDPlatba.podminka(d.zaloha_label) + '</small>'; $('#nbPay').hidden = false;
        } catch (e) {}
      }
      if (!d.email) { w.textContent = 'Zákazník nemá vyplněný e-mail – nabídka odešla jen vám. PDF si vytiskněte a předejte mu ho.'; w.hidden = false; }
      if (cisloZmena) { w.textContent = (w.hidden ? '' : w.textContent + ' ') + 'Číslo bylo mezitím obsazené jinou ' + (OBJ ? 'objednávkou' : 'nabídkou') + ', proto se změnilo: ' + cisloZmena + '.'; w.hidden = false; }
      else if (!custOk) { w.textContent = 'E-mail zákazníkovi odešel bez přiloženého PDF. Stáhněte si PDF a pošlete mu ho ručně.'; w.hidden = false; }
      if (plist) { var hl = $('#nbHandover'); if (hl) { hl.href = URL.createObjectURL(plist); hl.download = 'Predavaci-list-' + d.obj_cislo + '.pdf'; hl.hidden = false; } }
      if (pdf) { var u = URL.createObjectURL(pdf), a = $('#nbPdf'); a.href = u; a.download = fn; a.hidden = false; var pr = $('#nbPrint'); pr.hidden = false; pr.onclick = function () { var wn = window.open(u, '_blank'); if (wn) wn.focus(); }; }
      form.hidden = true; $('.pq-hero').hidden = true; $('#nbDone').hidden = false; window.scrollTo(0, 0);
      kAutoDalsi(d);
    }).catch(function () {
      if (st.auto) kAutoStav('Odeslání se nepodařilo – automatické odesílání se zastavilo. Zkuste „Odeslat nabídku zákazníkovi“ ručně.' + kAutoZbyva(), true);
      msg.textContent = 'Odeslání se nepodařilo – zkontrolujte připojení a zkuste to znovu.'; msg.hidden = false; btn.disabled = false; btn.textContent = 'Odeslat nabídku zákazníkovi';
    });
  });

  /* ── fotky a obrázky k nabídce / objednávce (Zdeněk 14. 12. 2026): libovolná fotka nebo obrázek (např. foto vchodu, vzor, nákres)
     – nahrát (i víc najednou) nebo vložit Ctrl+V po kliknutí do boxu; zmenší se na 1600 px JPEG; v PDF oddíl „Fotky a obrázky“ s popiskem;
     ukládá se i do rozpracované nabídky (st.foto → kSnap). Box se vkládá za pole Poznámka (nabidka-nova.html i objednavka-vice.html). */
  var FOTO_MAX = 6, fotoCil = false;
  st.foto = [];
  function fotoBox() {
    var b = $('#nbFoto'); if (b) return b;
    var poz = form.querySelector('textarea[name="poznamka"]'), lab = poz && poz.closest('label'); if (!lab) return null;
    b = document.createElement('div'); b.id = 'nbFoto'; b.className = 'pq-f'; b.tabIndex = 0;
    b.style.cssText = 'margin:.2rem 0 1rem;padding:.7rem .8rem;border:1.5px dashed var(--gray-200,#d6ddd9);border-radius:10px;outline:none';
    lab.parentNode.insertBefore(b, lab.nextSibling); return b;
  }
  function fotoRender() {
    var b = fotoBox(); if (!b) return;
    var plno = st.foto.length >= FOTO_MAX;
    b.innerHTML = '<b>📷 Fotky a obrázky ' + (OBJ ? 'k objednávce' : 'k nabídce') + ' (volitelné, jdou do PDF)</b><br><small>Nahrajte fotku nebo obrázek, nebo klikněte sem a vložte ho Ctrl+V (např. foto vchodu, vzor dveří, nákres). Nejvýš ' + FOTO_MAX + ' obrázků; popisek se ukáže pod obrázkem.</small>' +
      (st.foto.length ? '<div style="display:flex;flex-wrap:wrap;gap:.6rem;margin-top:.6rem">' + st.foto.map(function (f, i) {
        return '<div style="flex:0 1 190px;min-width:150px;padding:.45rem;border:1px solid var(--gray-200,#d6ddd9);border-radius:8px;background:#fff">' +
          '<img src="' + esc(f.data) + '" alt="" style="display:block;width:100%;height:120px;object-fit:contain;background:#f2f4f3;border-radius:6px">' +
          '<input data-fpopis="' + i + '" value="' + esc(f.popis || '') + '" maxlength="140" placeholder="popisek (nepovinné)" style="width:100%;margin-top:.35rem;font-size:.85rem;padding:.3rem .4rem;box-sizing:border-box">' +
          '<button type="button" class="btn btn-outline" data-fdel="' + i + '" style="padding:.15rem .6rem;margin-top:.3rem">✕ Odebrat</button></div>';
      }).join('') + '</div>' : '') +
      (plno ? '<p class="pq-help" style="margin:.5rem 0 0">Víc obrázků už nejde – nějaký odeberte.</p>' : '<input type="file" accept="image/*" multiple data-ffile="1" style="display:block;margin-top:.55rem;max-width:100%">') +
      '<p data-fmsg style="margin:.3rem 0 0;font-size:.85rem;color:#c0392b" hidden></p>';
  }
  function fotoPridej(list) {
    var a = [].slice.call(list || []).filter(function (f) { return f && /^image\//.test(f.type || ''); });
    var volno = FOTO_MAX - st.foto.length, msg = '';
    if (a.length > volno) { msg = 'Přidáno jen ' + Math.max(0, volno) + ' – víc než ' + FOTO_MAX + ' obrázků nejde.'; a = a.slice(0, Math.max(0, volno)); }
    Promise.all(a.map(function (f) {
      return new Promise(function (ok) { var fr = new FileReader(); fr.onload = function () { toJpeg(fr.result, 1600).then(ok); }; fr.onerror = function () { ok(null); }; fr.readAsDataURL(f); });
    })).then(function (js) {
      var bad = 0; js.forEach(function (j) { if (j) st.foto.push({ data: j.data, w: j.w, h: j.h, popis: '' }); else bad++; });
      if (bad) msg = (msg ? msg + ' ' : '') + bad + ' soubor(y) se nepodařilo načíst jako obrázek (HEIC z iPhonu převeďte na JPG).';
      fotoRender(); if (msg) { var m = document.querySelector('#nbFoto [data-fmsg]'); if (m) { m.textContent = msg; m.hidden = false; } }
    });
  }
  /* PDF: 2 obrázky vedle sebe, popisek pod obrázkem */
  function fotoPdf(doc, fotos, o) {
    if (!fotos.length) return;
    o.section('Fotky a obrázky');
    var G = 5, CWi = (o.CW - G) / 2, MAXH = 72;
    for (var i = 0; i < fotos.length; i += 2) {
      var par = fotos.slice(i, i + 2), rowH = 0, cell = par.map(function (f) {
        var r = Math.min(CWi / f.w, MAXH / f.h), w = f.w * r, h = f.h * r;
        o.font('normal', 8.3); var cap = f.popis ? doc.splitTextToSize(f.popis, CWi).slice(0, 3) : [];
        rowH = Math.max(rowH, h + (cap.length ? cap.length * 3.6 + 1.5 : 0)); return { f: f, w: w, h: h, cap: cap };
      });
      o.ensure(rowH + 4); var y = o.gy() - 1;
      cell.forEach(function (c, n) {
        var x = o.M + n * (CWi + G);
        doc.setFillColor.apply(doc, o.PALE); doc.roundedRect(x, y, CWi, c.h, 2, 2, 'F');
        doc.addImage(c.f.data, 'JPEG', x + (CWi - c.w) / 2, y, c.w, c.h);
        if (c.cap.length) { o.font('normal', 8.3, o.MUTED); doc.text(c.cap, x, y + c.h + 3.6); }
      });
      o.sy(y + rowH + 5);
    }
  }
  fotoRender();
  document.addEventListener('focusin', function (e) { fotoCil = !!(e.target.closest && e.target.closest('#nbFoto')); });
  document.addEventListener('click', function (e) {
    fotoCil = !!(e.target.closest && e.target.closest('#nbFoto'));
    var d = e.target.closest && e.target.closest('[data-fdel]');
    if (d) { st.foto.splice(+d.dataset.fdel, 1); fotoRender(); }
  });
  document.addEventListener('change', function (e) { var t = e.target; if (t.dataset && t.dataset.ffile && t.files && t.files.length) fotoPridej(t.files); });
  document.addEventListener('input', function (e) { var t = e.target; if (t.dataset && t.dataset.fpopis != null) { var f = st.foto[+t.dataset.fpopis]; if (f) f.popis = t.value.slice(0, 140); } });
  /* ── rozpracované: uložení bez odeslání (formulare.dvere.app/koncept.php, seznam v kartotéce → 📝 Rozpracované) ── */
  var KONC_URL = ((window.BDForm && window.BDForm.ENDPOINT) || 'https://formulare.dvere.app/odeslat.php').replace(/odeslat\.php.*$/, 'koncept.php');
  /* Kontrola čísla před odesláním (cislo.php?over=…): vrátí nové volné číslo, když je to zadané obsazené; jinak '' (i když server neodpoví – odeslání se nezdrží). */
  function kOverCislo(c) {
    if (!c) return Promise.resolve('');
    var u = KONC_URL.replace('koncept.php', 'cislo.php') + '?typ=' + (OBJ ? 'objednavka' : 'nabidka') + '&over=' + encodeURIComponent(c) + (st.konc ? '&konc=' + st.konc.id : '');
    return fetch(u, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) { return j && j.volne === false && j.cislo ? j.cislo : ''; }).catch(function () { return ''; });
  }
  st.konc = null;
  function kSnap() {
    var f = {};
    [].forEach.call(form.elements, function (el) {
      if (!el.name || el.type === 'file' || el.name === '_honey' || el.type === 'button' || el.type === 'submit') return;
      if (el.type === 'radio') { if (el.checked) f[el.name] = el.value; } else if (el.type === 'checkbox') f[el.name] = el.checked; else f[el.name] = el.value;
    });
    return { v: 1, kat: st.kat, rows: st.rows.map(function (r) { var c = {}; for (var k in r) c[k] = r[k]; return c; }),   /* i vlastní obrázky (imgData) */
      rozp: st.rozp, rozpName: st.rozpName || '', fromRef: st.fromRef || '', aiNavrh: st.aiNavrh || '', foto: st.foto || [], f: f };
  }
  function kRestore(sn) {
    st.kat = sn.kat || ''; st.rozp = !!sn.rozp; st.fromRef = sn.fromRef || ''; st.aiNavrh = sn.aiNavrh || '';
    st.rows = (sn.rows || []).map(function (r) { var n = newRow(); for (var k in r) n[k] = r[k]; return n; });
    renderKat(); ensureRozpUI();
    var f = sn.f || {};
    Object.keys(f).forEach(function (n) {
      [].forEach.call(form.querySelectorAll('[name="' + n.replace(/"/g, '') + '"]'), function (el) {
        if (el.type === 'file') return; if (el.type === 'radio') el.checked = el.value === f[n]; else if (el.type === 'checkbox') el.checked = !!f[n]; else el.value = f[n];
      });
    });
    st.foto = (sn.foto || []).filter(function (x) { return x && /^data:image\/jpeg;base64,/.test(x.data || ''); }).slice(0, FOTO_MAX); fotoRender();
    renderKat(); renderRows();
    if (hasFak()) fakToggle(); sums();
  }
  function kMsg(t, chyba) { var m = $('#nbSaveMsg'); if (m) { m.textContent = t; m.style.color = chyba ? '#c0392b' : '#1d8f4e'; } }
  function kUlozit() {
    var b = $('#nbSave'); b.disabled = true; b.textContent = 'Ukládám…';
    var d = {}; try { d = collect(); } catch (e) {}
    var body = { akce: 'ulozit', id: st.konc ? st.konc.id : 0, t: st.konc ? st.konc.t : '', druh: OBJ ? 'objednavka-vice' : 'nabidka', cislo: fv('obj_cislo'),
      zakaznik: (fv('jmeno') + ' ' + fv('prijmeni')).trim() + (fv('mesto') ? ', ' + fv('mesto') : ''), kategorie: KAT[st.kat] || '', cena: d.cena_celkem || 0,
      prodavac: (document.querySelector('input[name="prodavac"]:checked') || {}).value || '', data: kSnap() };
    fetch(KONC_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); }).then(function (j) {
        if (!j.ok) throw new Error(j.chyba || 'chyba');
        st.konc = { id: j.id, t: j.t };
        try { history.replaceState(null, '', location.pathname + location.search + '#k=' + j.id + '.' + j.t); } catch (e) {}
        return kPdf(b);
      }).then(function () {
        kMsg('✓ Uloženo ' + new Date().toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' }) + ' – najdete v kartotéce v „📝 Rozpracované“. Zákazníkovi nic neodešlo.');
      }).catch(function () {
        try { localStorage.setItem('bd-koncept-zaloha', JSON.stringify(body)); } catch (e) {}
        kMsg('Server se nepodařilo zastihnout – rozpracovaná nabídka je uložená jen v tomto prohlížeči. Zkuste uložit znovu později.', true);
      }).then(function () { b.disabled = false; b.textContent = '💾 Uložit rozpracovanou'; });
  }
  /* PDF rozpočtu z jiného programu: po částech ~1,5 MB (base64), jen když se od posledního uložení změnilo */
  function kPost(o) { return fetch(KONC_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(o) }).then(function (r) { return r.json(); }).then(function (j) { if (!j.ok) throw new Error(j.chyba || 'chyba'); return j; }); }
  function kPdf(b) {
    if (!st.konc) return Promise.resolve();
    if (!st.rozpBuf) { if (!st.rozpUlozeno) return Promise.resolve(); return kPost({ akce: 'bez_souboru', id: st.konc.id, t: st.konc.t }).then(function () { st.rozpUlozeno = null; }); }
    if (st.rozpUlozeno === st.rozpBuf) return Promise.resolve();
    var u8 = new Uint8Array(st.rozpBuf), CH = 1536 * 1024, n = Math.max(1, Math.ceil(u8.length / CH)), i = 0;
    function b64(a) { var s2 = '', k = 0; for (; k < a.length; k += 32768) s2 += String.fromCharCode.apply(null, a.subarray(k, k + 32768)); return btoa(s2); }
    function dalsi() {
      if (i >= n) { st.rozpUlozeno = st.rozpBuf; return Promise.resolve(); }
      if (b) b.textContent = 'Ukládám PDF rozpočtu… ' + (i + 1) + '/' + n;
      return kPost({ akce: 'soubor', id: st.konc.id, t: st.konc.t, i: i, n: n, b64: b64(u8.subarray(i * CH, (i + 1) * CH)) }).then(function () { i++; return dalsi(); });
    }
    return dalsi();
  }
  function kNactiPdf(sn) {
    return fetch(KONC_URL + '?id=' + st.konc.id + '&t=' + st.konc.t + '&soubor=rozpocet', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('x'); return r.arrayBuffer(); }).then(function (buf) {
      st.rozpBuf = buf; st.rozpUlozeno = buf; st.rozpName = sn.rozpName || 'rozpocet.pdf'; st.rozpPages = 0;
      var info = $('#nbRozpInfo'), mb = (buf.byteLength / 1048576).toFixed(1).replace('.', ',');
      if (info) info.textContent = '✓ ' + st.rozpName + ' · ' + mb + ' MB (uložený u rozpracované nabídky; jiný nahrajete tlačítkem výše)';
      var P = window.PoptavkaPDF;
      if (P && P.preparePL) P.preparePL().then(function () { return window.PDFLib.PDFDocument.load(buf, { ignoreEncryption: true }); })
        .then(function (doc) { st.rozpPages = doc.getPageCount(); if (info) info.textContent = '✓ ' + st.rozpName + ' · ' + st.rozpPages + ' str. · ' + mb + ' MB (uložený u rozpracované nabídky)'; }).catch(function () {});
    });
  }
  function kHotovo(cislo) {
    if (!st.konc) return;
    try { fetch(KONC_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ akce: 'hotovo', id: st.konc.id, t: st.konc.t, cislo: cislo }) }); } catch (e) {}
  }
  /* ── podpis objednávky: na papíře (tisk) nebo na displeji (BDPodpis, podpis se vloží do PDF) ── */
  if (OBJ && window.BDPodpis && $('#nbConsent')) {
    st.podpisUI = window.BDPodpis.volba($('#nbConsent').closest('label') || $('#nbConsent'), { nadpis: 'Podpis objednávky',
      papirText: 'Objednávka odejde e-mailem, PDF vytisknete a zákazník ji podepíše na papíře.',
      displejText: 'Zákazník se podepíše prstem do pole níže. Podpis se vloží do PDF objednávky, které odejde jemu i vám.',
      zakaznik: 'Podpis zákazníka (objednatel)', zhotovitel: 'Podpis za zhotovitele (nepovinné)' });
  }
  function podpisDo(d) {   /* do dat objednávky jen režim a čas (obrázek podpisu je jen v PDF) */
    if (!st.podpis) return d;
    d.podpis_rezim = st.podpis.zak ? 'displej' : 'papir'; if (st.podpis.zak) d.podpis_cas = st.podpis.cas;
    return d;
  }
  /* ── hromadné odeslání vybraných rozpracovaných nabídek z kartotéky: #k=id.token&auto=1&q=id.token,id.token ── */
  st.auto = /[#&]auto=1(&|$)/.test(location.hash) && !OBJ;
  st.autoQ = ((location.hash.match(/[#&]q=([0-9a-f.,]*)/) || [])[1] || '').split(',').filter(function (x) { return /^\d+\.[0-9a-f]{24}$/.test(x); });
  function kAutoBox() {
    var b = $('#nbAuto'); if (b) return b;
    b = document.createElement('div'); b.id = 'nbAuto'; b.style.cssText = 'position:relative;z-index:5;margin:0 0 1rem;padding:.8rem 1rem;border-radius:10px;background:#e8f0fb;border:2px solid #1d5fb8;font-weight:600';
    var h = $('.pq-hero') || form; h.parentNode.insertBefore(b, h); try { b.scrollIntoView({ block: 'center' }); } catch (e) {} return b;
  }
  function kAutoZbyva() { return st.autoQ.length ? ' Ve frontě zbývá ještě ' + st.autoQ.length + ' – otevřete je z kartotéky.' : ''; }
  function kAutoStav(t, chyba) { var b = kAutoBox(); b.textContent = t; b.style.background = chyba ? '#fde2e2' : '#e8f0fb'; b.style.borderColor = chyba ? '#c0392b' : '#1d5fb8'; }
  function kAutoStart() {
    var d = null, err = '', cs = $('#nbConsent');
    if (cs) cs.checked = true;   /* kontrolu potvrdil prodavač v kartotéce při hromadném odeslání */
    try { d = collect(); err = validate(d); } catch (e) { err = 'Nabídku se nepodařilo připravit.'; }
    if (err) { kAutoStav('Nabídku nelze odeslat automaticky: ' + err + ' Doplňte to a odešlete ručně.' + kAutoZbyva(), true); return; }
    var n = 5, b = kAutoBox(), stop = false;
    b.innerHTML = ''; var t = document.createElement('span'); b.appendChild(t);
    var x = document.createElement('button'); x.type = 'button'; x.className = 'btn btn-outline'; x.textContent = 'Zastavit'; x.style.marginLeft = '.8rem';
    x.onclick = function () { stop = true; st.auto = false; kAutoStav('Automatické odeslání zastaveno – nabídku můžete upravit a odeslat ručně.'); };
    b.appendChild(x);
    (function tik() {
      if (stop) return;
      t.textContent = '📤 Nabídka ' + (d.obj_cislo || '') + ' pro ' + ((d.jmeno || '') + ' ' + (d.prijmeni || '')).trim() + (d.email ? ' (' + d.email + ')' : ' – BEZ e-mailu, odejde jen vám') + ' se odešle za ' + n + ' s…';
      if (n-- > 0) return setTimeout(tik, 1000);
      x.remove(); t.textContent = '📤 Odesílám nabídku ' + (d.obj_cislo || '') + '…';
      if (form.requestSubmit) form.requestSubmit($('#nbSubmit')); else $('#nbSubmit').click();
    })();
  }
  /* náhled PDF rozpracované nabídky z kartotéky (#k=…&pdf=1): přesně to PDF, které by šlo zákazníkovi; nic se neodesílá */
  st.pdfNahled = /[#&]pdf=1(&|$)/.test(location.hash);
  function kNahledPdf() {
    var d = null; try { d = collect(); } catch (e) {}
    if (!d) { kAutoStav('PDF se nepodařilo připravit – otevřete nabídku a zkontrolujte ji.', true); return; }
    kAutoStav('📄 Připravuji PDF nabídky ' + (d.obj_cislo || '') + ' (náhled – nic se neodesílá)…');
    buildPdf(d).then(function (b) {
      if (!b || !b.blob) throw new Error('x');
      var u = URL.createObjectURL(b.blob), box = kAutoBox();
      box.innerHTML = '📄 PDF nabídky ' + esc(d.obj_cislo || '') + ' je připravené – přesně tak, jak by odešlo zákazníkovi' + (d.rozpocet && !b.merged && st.rozpBuf ? ' (rozpočet z jiného programu by šel jako samostatná příloha)' : '') + '. Nic se neodeslalo. ';
      var a = document.createElement('a'); a.href = u; a.className = 'btn btn-primary'; a.textContent = 'Otevřít PDF'; a.target = '_blank'; a.rel = 'noopener'; box.appendChild(a);
      var dl = document.createElement('a'); dl.href = u; dl.download = 'Nabidka-' + (d.obj_cislo || 'nahled') + '.pdf'; dl.className = 'btn btn-outline'; dl.textContent = 'Stáhnout'; dl.style.marginLeft = '.5rem'; box.appendChild(dl);
      location.href = u;   /* rovnou ukázat PDF v prohlížeči */
    }).catch(function () { kAutoStav('PDF se nepodařilo vytvořit – otevřete nabídku a zkuste „Odeslat“ až po kontrole.', true); });
  }
  /* zkušební odeslání (#k=…&test=email&q=…): přesně e-mail a PDF jako pro zákazníka, ale na zadanou adresu, předmět „[ZKOUŠKA]“.
     Interní záznam se nevytváří a nabídka zůstává rozpracovaná. */
  st.test = (function () { var m = location.hash.match(/[#&]test=([^&]+)/); if (!m) return ''; try { var e = decodeURIComponent(m[1]).trim(); return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) ? e : ''; } catch (x) { return ''; } })();
  function kTestPoslat() {
    var d = null, cs = $('#nbConsent'), cs0 = cs ? cs.checked : false, err = '';
    if (cs) cs.checked = true;
    try { d = collect(); err = validate(d); } catch (e) { err = 'Nabídku se nepodařilo připravit.'; }
    if (cs) cs.checked = cs0;
    if (err) { kAutoStav('Zkušební e-mail neodešel: ' + err + kAutoZbyva(), true); return; }
    kAutoStav('✉ Připravuji zkušební e-mail nabídky ' + (d.obj_cislo || '') + ' na ' + st.test + '…');
    var fn = 'Nabidka-' + d.obj_cislo + '.pdf', files = [];
    buildPdf(d).catch(function () { return null; }).then(function (b) {
      if (b && b.blob) files.push({ name: 'objednavka_pdf', file: fn, blob: b.blob });
      if (d.rozpocet && st.rozpBuf && !(b && b.merged)) files.push({ name: 'rozpocet_pdf', file: 'Rozpocet-' + d.obj_cislo + '.pdf', blob: new Blob([st.rozpBuf], { type: 'application/pdf' }) });
      var list = customerList(d).map(function (x) { return x[0] === '_subject' ? ['_subject', '[ZKOUŠKA] ' + x[1]] : x; });
      return emailImgs(d).then(function (im) { return send('objednavka_zakaznik', list, files.concat(im), d.obj_cislo, { email_zakaznik: st.test, prodavac: d.prodavac }); });
    }).then(function () {
      var hl = '✓ Zkušební e-mail nabídky ' + (d.obj_cislo || '') + ' odeslán na ' + st.test + (d.email ? ' (zákazníkovi ' + d.email + ' nic neodešlo)' : '') + '. Nabídka zůstává rozpracovaná.';
      if (!st.autoQ.length) { kAutoStav(hl + ' Hotovo.'); return; }
      var dalsi = st.autoQ[0], zbytek = st.autoQ.slice(1);
      kAutoStav(hl + ' Za 3 s další (' + st.autoQ.length + ' zbývá)…');
      setTimeout(function () { location.href = location.pathname + location.search + '#k=' + dalsi + '&test=' + encodeURIComponent(st.test) + (zbytek.length ? '&q=' + zbytek.join(',') : ''); location.reload(); }, 3000);
    }).catch(function (er) { var m = String((er && er.message) || ''); kAutoStav('Zkušební e-mail se nepodařilo odeslat – ' + (m === 'limit' ? 'server hlásí překročený limit odeslání, zkuste to za hodinu.' : m === 'email' ? 'neplatná adresa.' : m === 'velke' ? 'přílohy jsou moc velké.' : 'server neodpověděl (' + (m || 'neznámá chyba') + ').') + kAutoZbyva(), true); });
  }
  function kAutoDalsi(d) {
    if (!st.auto) return;
    var odesl = 'Nabídka ' + (d.obj_cislo || '') + ' odeslána' + (d.email ? ' zákazníkovi (' + d.email + ').' : ' (zákazník nemá e-mail – odešla jen vám).');
    if (!st.autoQ.length) { kAutoStav('✓ ' + odesl + ' Všechny vybrané nabídky jsou odeslané.'); return; }
    var dalsi = st.autoQ[0], zbytek = st.autoQ.slice(1);
    kAutoStav('✓ ' + odesl + ' Za 3 s otevírám další (' + st.autoQ.length + ' zbývá)…');
    setTimeout(function () {
      location.href = location.pathname + location.search + '#k=' + dalsi + '&auto=1' + (zbytek.length ? '&q=' + zbytek.join(',') : '');
      location.reload();
    }, 3000);
  }
  (function () {
    var sb = $('#nbSubmit'); if (!sb) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'nbSave'; b.className = 'btn btn-outline'; b.textContent = '💾 Uložit rozpracovanou'; b.style.marginLeft = '.5rem';
    b.title = 'Uloží nabídku bez odeslání – dokončíte ji později (kartotéka → Rozpracované)'; b.addEventListener('click', kUlozit);
    sb.parentNode.insertBefore(b, sb.nextSibling);
    var m = document.createElement('span'); m.id = 'nbSaveMsg'; m.style.cssText = 'display:block;margin-top:.5rem;font-weight:600'; sb.parentNode.appendChild(m);
  })();

  /* ── start ── */
  if (hasFak()) {
    form.addEventListener('change', function (e) { if (e.target.name === 'fakturace' || e.target.name === 'dph_rezim') { fakToggle(); sums(); } });
    if (window.BDAres) window.BDAres.attach($('#nbFirma'));
    fakToggle();
  }
  $('#nbSeller').innerHTML = PRODAVACI.map(function (p) { return '<label class="pq-opt pq-chip"><input type="radio" name="prodavac" value="' + esc(p) + '">' + esc(p) + '</label>'; }).join('');
  form.obj_cislo.placeholder = 'načítám další číslo…';
  (window.BDForm && window.BDForm.nextNumber ? window.BDForm.nextNumber(OBJ ? 'objednavka' : 'nabidka') : Promise.resolve('')).then(function (c) { if (!form.obj_cislo.value) form.obj_cislo.value = c; form.obj_cislo.placeholder = c ? '' : 'např. N 12/2026'; });
  form.obj_datum.value = new Date().toISOString().slice(0, 10);
  var nd = new Date(); nd.setDate(nd.getDate() + 14); if (form.nabidka_do) form.nabidka_do.value = nd.toISOString().slice(0, 10);   // výchozí platnost 14 dní – lze změnit
  /* z poptávky: odkaz #d=<base64url JSON> (stejný jako pro objednávku) */
  (function () {
    var h = (location.hash.match(/[#&]d=([A-Za-z0-9_-]+)/) || [])[1]; if (!h) return;
    try {
      var t = h.replace(/-/g, '+').replace(/_/g, '/'); while (t.length % 4) t += '=';
      var bin = atob(t), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      var o = JSON.parse(new TextDecoder().decode(u));
      if (OBJ && o.kategorie !== 'dum' && o.kategorie !== 'interier') {   /* dveře do bytu (nebo neznámá kategorie) → objednávka jedněch dveří; dům a interiér zůstávají tady (záloha 70 %, Zdeněk 9. 11. 2026) */
        var o1 = { cislo: o.obj_cislo || o.cislo };
        ['jmeno', 'prijmeni', 'telefon', 'email', 'ulice', 'mesto', 'psc', 'poznamka'].forEach(function (n) { if (o[n]) o1[n] = o[n]; });
        location.replace(new URL('objednavka-nova.html', location.href).href + location.search + '#d=' + b64u(JSON.stringify(o1)));
        return;
      }
      ['jmeno', 'prijmeni', 'telefon', 'email', 'ulice', 'mesto', 'psc', 'poznamka'].forEach(function (n) { if (o[n] && form.elements[n]) form.elements[n].value = o[n]; });
      st.fromRef = o.cislo || '';
      if (o.ico_odber || /firma/i.test(String(o.fakturace || ''))) {   /* odběr na IČO (14. 12. 2026): nabídka zaškrtne volbu, objednávka předvybere fakturaci na firmu */
        if (form.elements.ico_odber) form.elements.ico_odber.checked = true;
        var frm = form.querySelector('input[name="fakturace"][value="Firma nebo OSVČ"]'); if (frm) frm.checked = true;
        ['ic', 'dic', 'fak_jmeno', 'fak_adresa'].forEach(function (n) { if (o[n] && form.elements[n]) form.elements[n].value = o[n]; });
      }
      var m = katMod(o.model_kod);
      if (o.typ === 'nabidka' && Array.isArray(o.polozky) && KATS.indexOf(o.kategorie) >= 0) {
        st.kat = o.kategorie;
        o.polozky.filter(function (p0) { return p0 && p0.ks != null; }).forEach(function (p0) {
          if (p0.kovani_id) { var rk0 = kovRow(p0.kovani_id, p0.rozeta, int(p0.ks) || 1); rk0.cena = int(p0.cena_ks); rk0.sleva = int(p0.sleva); rk0.cenaRuc = true; st.rows.push(rk0); return; }
          var r0 = newRow(); r0.nazev = p0.nazev || ''; r0.ks = int(p0.ks) || 1; r0.cena = int(p0.cena_ks); r0.sleva = int(p0.sleva); r0.popis = p0.popis || ''; r0.img = p0.obrazek || ''; r0.model = p0.model_kod || ''; r0.odstin = p0.odstin || ''; r0.cfg = p0.cfg || null;
          (p0.spec || []).forEach(function (x) { var v = String(x[1] || ''); if (x[0] === 'Provedení') r0.prov = v; else if (x[0] === 'Odstín / dekor') r0.odstin = v; else if (x[0] === 'Šířka křídla') r0.sirka = v.replace(/\s*cm$/i, ''); else if (x[0] === 'Otevírání') r0.otev = v; else if (x[0] === 'Zárubeň') r0.zarub = v; else if (x[0] === 'Tloušťka zárubně') r0.tl = v; else if (x[0] === 'Kování') r0.kov = v; });
          r0.montaz = (p0.spec || []).some(function (x) { return x[0] === 'Montáž'; }); r0.bourani = (p0.spec || []).some(function (x) { return x[0] === 'Vybourání zárubně'; });
          var hit = ''; catList().forEach(function (c) { if (!hit && r0.nazev.toUpperCase().indexOf(String(c[0]).toUpperCase()) >= 0) hit = c[0]; }); r0.cat = hit || '__jiny'; r0.cenaRuc = true; autoPrice(r0);
          st.rows.push(r0);
        });
        if (o.sleva_celkem) { form.sleva_kc.value = o.sleva_celkem; form.sleva_text.value = o.sleva_text || ''; }
        doprNastav(o.doprava_km, o.doprava_rucne, o.patro, o.vytah, o.schody_rucne);
        if (o.zahrnuje && form.zahrnuje) form.zahrnuje.value = o.zahrnuje;
        if (o.termin_text && form.termin_text) form.termin_text.value = o.termin_text;
        if (o.prodavac) { var pr0 = document.querySelector('input[name="prodavac"][value="' + o.prodavac + '"]'); if (pr0) pr0.checked = true; }
        if (o.rozpocet && (o.kategorie === 'dum' || o.kategorie === 'interier')) {   // nabídka s rozpočtem z jiného programu → stejný režim, PDF rozpočtu se nahraje znovu
          ensureRozpUI(); st.rozp = true;
          form.elements.rozp_popis.value = o.rozpocet.popis || ''; form.elements.rozp_cislo.value = o.rozpocet.cislo || ''; form.elements.rozp_cena.value = o.cena_celkem || '';
          st.rozpNote = ' Nahrajte k objednávce znovu rozpočet v PDF' + (o.rozpocet.soubor ? ' (v nabídce byl „' + esc(o.rozpocet.soubor) + '“)' : '') + ' – stejný, nebo upravený podle domluvy.';
        }
      } else if (o.ai && (o.kategorie === 'interier' || o.kategorie === 'dum') && Array.isArray(o.polozky) && o.polozky.length) {
        /* návrh nabídky od pomocníka v kartotéce (navrh-nabidky.php): model a odstín z katalogu, cena z akčního ceníku (u interiérů), nejistoty žlutě */
        st.kat = o.kategorie;
        o.polozky.forEach(function (p2) {
          var rw = newRow(), nm = String(p2.model || '');
          if (nm && catFind(nm)) applyCat(rw, nm); else { rw.cat = '__jiny'; rw.nazev = String(p2.nazev || nm || ''); }
          if (p2.nazev && rw.cat === '__jiny') rw.nazev = String(p2.nazev);
          var cx = catFind(rw.cat);
          if (p2.odstin) { rw.odstin = String(p2.odstin); if (cx && cx[5]) cx[5].forEach(function (d2) { if (d2[0] === rw.odstin) { rw.shadeImg = 'aplikace/' + d2[1]; rw.img = rw.shadeImg; } }); }
          rw.ks = limited() ? 1 : (int(p2.ks) || 1);
          if (p2.sirka) rw.sirka = String(p2.sirka).replace(/\s*cm$/i, '');
          if (p2.otev) rw.otev = String(p2.otev); if (p2.zarub) rw.zarub = String(p2.zarub); if (p2.kov) rw.kov = String(p2.kov); if (p2.popis) rw.popis = String(p2.popis);
          if (p2.tl) rw.tl = String(p2.tl);
          if (st.kat === 'interier') { rw.montaz = p2.montaz !== false; rw.bourani = !!p2.bourani; }
          rw.cenaRuc = false; autoPrice(rw);
          rw.ai = (p2.nejiste || []).map(String).filter(Boolean);
          if (!rw.cena) rw.ai.push(st.kat === 'dum' ? 'Cenu doplňte ručně (rozpočet ERKADO z jiného programu).' : 'Cena se z ceníku nedoplnila – zadejte ji ručně.');
          st.rows.push(rw);
        });
        if (st.kat === 'interier') (o.kovani || []).forEach(function (k2) { if (kovNajdi(k2.id)) { var rk2 = kovRow(k2.id, k2.rozeta, int(k2.ks) || 1); rk2.ai = (k2.nejiste || []).map(String).filter(Boolean); st.rows.push(rk2); } });
      } else if (m) {
        st.kat = 'byt'; var r = newRow(); r.model = m.k; r.odstin = o.odstin || ''; r.nazev = m.name + (r.odstin ? ' – ' + r.odstin : '');
        var schPol = 0, doprPol = 0; (o.polozky || []).forEach(function (p9) { if (p9 && p9.co === 'Schody') schPol = int(p9.priplatek); if (p9 && p9.co === 'Doprava') doprPol = int(p9.priplatek); });
        if (o.doprava_cena != null) doprPol = int(o.doprava_cena);
        r.cena = int(o.cena_celkem) ? Math.max(0, int(o.cena_celkem) - doprPol - schPol) : (modelPrice(r) || m.price); r.img = m.img || '';
        doprNastav(o.doprava_km, '', o.patro, o.vytah);
        m.shades.forEach(function (s0) { if (s0.n === r.odstin) r.shadeImg = s0.img || ''; });
        r.cfg = {}; ['model_kod', 'odstin', 'zarubne', 'kovani', 'kukatko', 'vlozky', 'otevirani', 'sire', 'zaruka', 'tl_zarubne'].forEach(function (k) { if (o[k]) r.cfg[k] = o[k]; });
        r.spec = fixSpec((o.polozky || []).filter(function (p0) { return p0 && p0.co && p0.co !== 'Doprava' && p0.co !== 'Schody'; }).map(function (p0) { return [p0.co, p0.volba || '', p0.priplatek || 0, p0.info || '']; }));
        if (o.otevirani && !r.spec.some(function (x) { return x[0] === 'Otevírání'; })) r.spec.push(['Otevírání', o.otevirani, 0, '']);
        if (o.tl_zarubne && !r.spec.some(function (x) { return /zárubn/i.test(x[0]) && /Tlou/i.test(x[0]); })) r.spec.push(['Tloušťka zárubně', o.tl_zarubne, 0, '']);
        if (!r.spec.length) ['zarubne:Zárubeň', 'kovani:Kování', 'kukatko:Kukátko', 'vlozky:Vložky', 'sire:Šířka', 'zaruka:Záruka'].forEach(function (q) { var k = q.split(':'); if (o[k[0]]) r.spec.push([k[1], o[k[0]] + (k[0] === 'sire' && /^\d+$/.test(o[k[0]]) ? ' cm' : ''), 0, '']); });
        st.rows.push(r);
      } else if ((o.kategorie === 'interier' || o.kategorie === 'dum') && /^web-poptavka-/.test(o.zdroj || '') && Array.isArray(o.polozky) && o.polozky.length) {
        /* poptávka z webu (poptavka-kat.js): každá položka = model + odstín + počet kusů */
        st.kat = o.kategorie;
        o.polozky.forEach(function (p1) {
          var rw = newRow(), tx = String(p1.co || '').toUpperCase(), ht = '', best = 0;
          catList().forEach(function (c) { var n = String(c[0]).toUpperCase(); if (tx === n || (tx.indexOf(n) >= 0 && n.length > best && !ht)) { ht = c[0]; best = n.length; } });
          if (ht) applyCat(rw, ht); else { rw.cat = '__jiny'; rw.nazev = String(p1.co || ''); }
          var cx = catFind(ht); if (p1.odstin) { rw.odstin = p1.odstin; if (cx && cx[5]) cx[5].forEach(function (d1) { if (d1[0] === p1.odstin) { rw.shadeImg = 'aplikace/' + d1[1]; rw.img = rw.shadeImg; } }); }
          rw.ks = int(p1.ks) || 1; rw.bourani = !!o.bourani; autoPrice(rw); st.rows.push(rw);
        });
        if (o.kategorie === 'interier') (o.kovani || []).forEach(function (k1) { if (kovNajdi(k1.id)) st.rows.push(kovRow(k1.id, k1.rozeta, int(k1.ks) || 1)); });
      } else if (o.zdroj === 'web-konfigurator-erkado' && o.konfigurace && KATS.indexOf('dum') >= 0 && isFinite(+o.cena_s_dph)) {
        /* poptávka z konfigurátoru ERKADO: převezme konfiguraci i cenu (bez dopravy – ta se počítá v nabídce) */
        st.kat = 'dum'; var re = newRow(), rk = String(o.konfigurace.rada || '').toUpperCase();
        if (catFind(rk)) applyCat(re, rk); else re.cat = '__jiny';
        applyErk(re, { model: o.model, model_kod: o.model_kod, odstin: o.odstin, provedeni: o.provedeni, konfigurace: o.konfigurace,
          polozky: (o.polozky || []).map(function (p3) { return [p3.co, int(p3.priplatek)]; }), cena_bez_dph: int(o.cena_bez_dph), dph_sazba: int(o.dph_sazba), cena_s_dph: int(o.cena_s_dph),
          montaz: !!o.montaz, info: [], obrazek: 'konfigurator-erkado/img/typy/' + String(o.model_kod || '').replace(/^erkado-/, '') + '.jpg', stav: o.kf_stav || null });
        st.rows.push(re);
        if (o.doprava_km != null) doprNastav(o.doprava_km, '');
      } else if (/interi/i.test(o.model || o.typ_dveri || '') || /dom|erkado/i.test((o.model || '') + ' ' + (o.typ_dveri || ''))) {
        st.kat = /interi/i.test((o.model || '') + ' ' + (o.typ_dveri || '')) ? 'interier' : 'dum';
        var r2 = newRow(), txt = String(o.model || '').toUpperCase(), hit = '';
        catList().forEach(function (c) { if (!hit && txt.indexOf(c[0].toUpperCase()) >= 0) hit = c[0]; });
        if (hit) applyCat(r2, hit); else { r2.cat = '__jiny'; r2.nazev = String(o.model || '').replace(/^.*?[–-]\s*/, '') || String(o.model || ''); }
        var c2 = catFind(hit); if (o.odstin) { r2.odstin = o.odstin; if (c2 && c2[5]) c2[5].forEach(function (d0) { if (d0[0] === o.odstin) { r2.shadeImg = 'aplikace/' + d0[1]; r2.img = r2.shadeImg; } }); }
        if (o.provedeni && !r2.prov) r2.prov = o.provedeni;
        r2.ks = int(o.pocet_ks) || 1; st.rows.push(r2);
      }
      if (o.patro != null && o.patro !== '' && !form.elements.dopr_patro.value) doprNastav('', '', o.patro, o.vytah);
      setDefaults();
      /* poptávka na dveře do domu bez přenesené konfigurace z konfigurátoru → po načtení se rovnou otevře kompletní průvodce (rozměr, nadsvětlíky, kování, montáž) */
      if (!st.kat && o.kategorie === 'dum' && !o.ai && o.typ !== 'nabidka') { st.kat = 'dum'; st.rows.push(newRow()); }   /* poptávka na dům bez rozpoznaného modelu / položek → prázdná položka a rovnou průvodce */
      if (st.kat === 'dum' && !o.ai && o.typ !== 'nabidka' && st.rows.length && !erkCfg(st.rows[0])) st.autoErk = true;
      if (o.ai) {
        st.aiNavrh = o.ai_navrh || ''; if (!st.kat && KATS.indexOf(o.kategorie) >= 0) { st.kat = o.kategorie; setDefaults(); }
        if (o.interni && form.elements.interni) form.elements.interni.value = o.interni;
        var inf = $('#nbLoaded'), pzn = (o.ai_poznamky || []).map(String).filter(Boolean);
        st.rows.forEach(function (rw, i) { (rw.ai || []).forEach(function (t) { pzn.push('Položka ' + (i + 1) + ': ' + t); }); });
        inf.hidden = false; inf.style.background = '#fff7d6'; inf.style.borderColor = '#e0b100';
        inf.innerHTML = '🤖 <b>Návrh nabídky připravil pomocník</b> z poptávky <b>' + esc(o.cislo || '') + '</b>. Nic se neodeslalo – vše zkontrolujte, doplňte a teprve pak odešlete.' +
          (pzn.length ? '<br><b>Ověřte / doplňte:</b><ul style="margin:.3rem 0 0 1.2rem;padding:0">' + pzn.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '');
        return;
      }
      var info = $('#nbLoaded'); info.hidden = false; info.innerHTML = '✓ Načteno z ' + (o.typ === 'nabidka' ? 'nabídky' : 'poptávky') + ' <b>' + esc(o.cislo || '') + '</b>. ' + (st.rozp ? 'Předmět a cena jsou přenesené.' + (st.rozpNote || '') : 'Položky a ceny jsou přenesené; zkontrolujte je a doplňte, co chybí.');
    } catch (e) {}
  })();
  renderKat(); renderRows(); if (hasFak()) fakToggle();
  if (st.autoErk) { st.autoErk = false; setTimeout(function () { openErk(0); }, 400); }
  if (!fv('dopr_km') && !fv('dopr_kc') && (fv('ulice') || fv('mesto')) && st.fromRef) doprSpocitat(true);   /* poptávka bez dopravy (dům, interiér) → spočítat z adresy */
  doprInfo(); sums();
  /* otevření rozpracované nabídky z kartotéky: #k=id.token */
  (function () {
    var m = location.hash.match(/[#&]k=(\d+)\.([0-9a-f]{24})/); if (!m) return;
    kMsg('Načítám rozpracovanou nabídku…');
    fetch(KONC_URL + '?id=' + m[1] + '&t=' + m[2], { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j.ok || !j.data) throw new Error('x');
      if (j.data.radios && j.data.fields) { location.replace(new URL('objednavka-nova.html', location.href).href + location.search + location.hash); return; }   /* rozpracovaná objednávka jedněch dveří (objednavka-nova.html) uložená do stejného seznamu */
      st.konc = { id: +m[1], t: m[2] }; kRestore(j.data);
      var pdfOk = j.rozpocet_pdf > 0 ? kNactiPdf(j.data).then(function () { return true; }).catch(function () { return false; }) : Promise.resolve(null);
      pdfOk.then(function (ok) {
        if (ok === false) kMsg('PDF rozpočtu se nepodařilo načíst – nahrajte ho prosím znovu.', true); else if (ok) kMsg('');
        if (st.pdfNahled && !st.auto) { setTimeout(kNahledPdf, 600); return; }
        if (st.test && !st.auto) { if (ok === false) kAutoStav('PDF rozpočtu se nenačetlo – zkušební e-mail neodešel.' + kAutoZbyva(), true); else setTimeout(kTestPoslat, 800); return; }
        if (st.auto) { if (ok === false) kAutoStav('Automatické odeslání zastaveno: PDF rozpočtu se nenačetlo.' + kAutoZbyva(), true); else if (j.stav === 'odeslano') kAutoStav('Tahle nabídka už byla odeslána – automaticky ji znovu neposílám.' + kAutoZbyva(), true); else setTimeout(kAutoStart, 800); }
      });
      var info = $('#nbLoaded'); info.hidden = false; info.style.background = '#fff7d6'; info.style.borderColor = '#e0b100';
      info.innerHTML = '📝 <b>Rozpracovaná ' + (OBJ ? 'objednávka' : 'nabídka') + '</b> uložená ' + esc(j.upraveno || '') + (j.stav === 'odeslano' ? ' – <b>už byla odeslána</b>, nové odeslání vytvoří další záznam.' : '. Dokončete ji a odešlete, nebo znovu uložte.') +
        (j.data.rozp && !(j.rozpocet_pdf > 0) ? ' PDF rozpočtu u ní uložené není – nahrajte ho' + (j.data.rozpName ? ' (' + esc(j.data.rozpName) + ')' : '') + '.' : '');
      if (!(j.rozpocet_pdf > 0)) kMsg('');
    }).catch(function () { kMsg('Rozpracovanou nabídku se nepodařilo načíst (server nedostupný nebo odkaz neplatí).', true); if (st.auto) kAutoStav('Rozpracovanou nabídku se nepodařilo načíst – automatické odeslání zastaveno.' + kAutoZbyva(), true); });
  })();
})();
