/* Poptávka dveří – vlastní formulář (náhrada Jotform 253084834051050)
   Ceny a volby: dvere-do-bytu.html (ceny) + Jotform poptávka (volby), stav 11. 10. 2026.
   Odeslání: vlastní server formulare.dvere.app (formulare-klient.js, přílohy PDF + fotky jako skutečné soubory); adresáty určuje server (kucerazd@kksystem.cz + kopie).
   Pole „data_json“ nese strojově čitelná data pro pozdější import do systému na NAS. */
(function () {
  'use strict';
  var TO = 'kucerazd@kksystem.cz';
  var CC = 'chci@bezpecne-dvere.cz';
  var CC_OBJ = 'kucerovadn@kksystem.cz,obchod@bezpecne-dvere.cz';   // objednávky: oba prodavači + vždy kopie obchod@
  var PRODAVACI = ['Kučerová', 'Kučera Zd.'];
  var C = 'userFiles/barva-dveri/';
  /* Mapy.com REST API (adresy + trasa). Klíč je veřejný v prohlížeči – omezit v developer.mapy.com
     („Security by HTTP referers“) na kucerazdenek78-jpg.github.io a bezpecne-dvere.cz. */
  var MAPY_KEY = '2J4qFfalnxab9uD2PnIQrF57PRw2Qnmel9a5Vt4x6-k';
  var MAPY = 'https://api.mapy.com/v1/';
  var SHOWROOM = 'Obchodní 36, Most';      // odkud se měří doprava
  var DOPRAVA = [[40, 0], [80, 1200]];     // do 40 km zdarma, do 80 km 1 200 Kč, nad 80 km upřesníme
  var SCHODY = 250;                        // Kč za patro bez výtahu

  /* ── barvy kování pro kreslené obrázky ── */
  var COL = { inox: '#b9c0c6', chrom: '#cfd4d8', cerna: '#26292b', bronz: '#8a6a43' };

  /* ── kování PREMIUM 60 (Zdeněk 19. 12. 2026) ──
     Od 1. 1. 2027 už jen HRANATÉ INOX; zaoblené INOX z nabídky zmizí samo (P60_BEZ_ZAOBLENE_INOX_OD).
     Zaoblené černé se nabízí, dokud nedorazí zásilka hranatého černého. Až dorazí, nastavit P60_HRANATE_CERNE_OD
     na datum (RRRR-MM-DD): od toho dne se místo zaobleného černého nabízí hranaté černé. Prázdné = ještě ne.
     Datum je podle hodin v počítači/tabletu prodejce. Stejný kód je v poptavka-dvere.js i poptavka-dvere-nova.js. */
  var P60_BEZ_ZAOBLENE_INOX_OD = '2027-01-01';
  var P60_HRANATE_CERNE_OD = '';
  function p60Kovani() {
    var t = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
    var dnes = t.getFullYear() + '-' + p(t.getMonth() + 1) + '-' + p(t.getDate());
    var l = [];
    if (P60_HRANATE_CERNE_OD && dnes >= P60_HRANATE_CERNE_OD) l.push({ n: 'Hranaté černé kování, černé krytky a černé kukátko', d: ['square', 'cerna'] });
    else l.push({ n: 'Zaoblené černé kování, černé krytky a černé kukátko', d: ['round', 'cerna'] });
    if (dnes < P60_BEZ_ZAOBLENE_INOX_OD) l.push({ n: 'Zaoblené INOX kování, inox krytky a stříbrné kukátko', d: ['round', 'inox'] });
    l.push({ n: 'Hranaté INOX kování, inox krytky a stříbrné kukátko', d: ['square', 'inox'] });
    return l;
  }

  /* Chytrý zámek tedee GO2 = levnější varianta vedle tedee PRO, na webu od 1. 1. 2027 (Zdeněk 22. 12. 2026).
     Do té doby se nenabízí; ukázka předem ?go2=ukazka. Stejné datum je v tedee-go2/go2.js. */
  var P60_GO2_OD = '2027-01-01', P60_GO2_CENA = 4990;
  var P60_GO2 = (function () {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2) >= P60_GO2_OD || /[?&]go2=ukazka(&|$)/.test(location.search);
  })();

  var MODELS = {
    premium60: {
      name: 'PREMIUM 60', spec: 'RC3 · EI 60 · 42 dB', tag: 'TOP',
      img: 'poptavka-imgs/premium60.jpg', price: 38890, regular: 42500,
      baseWarranty: '2 roky + až 12 měsíců bonus (registrace a recenze v aplikaci Moje dveře, při pravidelné údržbě)',
      shades: [
        ['Černá perleť', C + 'premium60/ctverce/premium-60-cerna-perlet.png', 1],
        ['Dub', C + 'premium60/ctverce/premium-60-dub.png', 1],
        ['Ořech', C + 'premium60/ctverce/premium-60-brazilsky-orech.png', 1],
        ['Světlé wenge', C + 'premium60/ctverce/premium-60-svetla-wenge.png', 1],
        ['Bílá', C + 'premium60/ctverce/premium-60-bila.png', 1],
        ['Antracit', C + 'premium60/ctverce/premium-60-antracit.png', 1],
        ['Bílá wenge', C + 'premium60/ctverce/premium-60-bila-wenge.png', 0, 4000],
        ['Ocelově šedá', C + 'premium60/ctverce/premium-60-ocelove-seda.png', 0, 4000]
      ],
      shadeHint: 'skladem = montáž do 14 dnů · příplatkové odstíny 8–12 týdnů',
      hwLegend: 'Kování a kukátko',
      hardware: p60Kovani(),
      widths: [['80'], ['90'], ['Nevím']],
      widthHint: 'Standardní šířka je 80 cm. Šířku 90 cm s vámi ověříme.',
      warranty: [['Základní záruka 2 roky', 0]],
      smart: [['Bez chytrého zámku', 0], ['tedee PRO – stříbrná', 9799], ['tedee PRO – černá', 9799]].concat(P60_GO2 ? [['tedee GO2 – stříbrná', P60_GO2_CENA]] : []),
      smartHint: 'Chytrý zámek tedee PRO (ovládání mobilem) za 9 799 Kč s DPH, montáž zdarma. Dveře PREMIUM 60 jsou na něj připravené z výroby. Dodává se bez routeru (tedee Bridge), funguje lokálně přes Bluetooth v telefonu. Bez Bridge jde přidat i do Apple Home (HomeKit) – s Apple TV, HomePodem nebo iPadem v dosahu zámku ho ovládáte i na dálku – a napojit na Home Assistant přes Bluetooth. Připojení k internetu jako službu nenabízíme, nastavení je na zákazníkovi.'
        + (P60_GO2 ? ' Levnější varianta je tedee GO2 za 4 990 Kč s DPH, montáž zdarma. Dodáváme ho s redukcí na zámek, který je součástí dveří, takže se nic nemusí měnit. Taky se ovládá mobilem přes Bluetooth a je bez Bridge, napájí ho 3 vyměnitelné baterie CR123 (podle výrobce vydrží 6 až 8 měsíců).' : ''),
      included: 'Nová zárubeň a práh v dekoru dveří, kování, 5 klíčů s kartou, kukátko, montáž na klíč, odvoz starých dveří a hrubý úklid.'
    },
    extreme54: {
      name: 'EXTREME 54', spec: 'RC3 · EI 30 · 40 dB', tag: 'Výhodná cena',
      img: 'poptavka-imgs/extreme54.jpg', price: 31890, regular: 32890,
      baseWarranty: '2 roky + až 12 měsíců bonus (registrace a recenze v aplikaci Moje dveře, při pravidelné údržbě)',
      shades: [
        ['Ořech natura', C + 'extreme50/extreme-rc3-orech-naturalny.png.tn.jpg', 1],
        ['Dub natura', C + 'extreme50/extreme-rc3-dub-naturalny.png.tn.jpg', 1],
        ['Ořech bělený', C + 'extreme50/extreme-rc3-orech-beleny.png.tn.jpg', 0],
        ['Bílá', C + 'extreme50/extreme-rc3-bila.png.tn.jpg', 0],
        ['Antracit', C + 'extreme50/extreme-rc3-antracit.png.tn.jpg', 0],
        ['Beton tmavý', 'color:#5d5f60', 0, 5000],
        ['Dub Milano 4', 'color:#a07a52', 0, 5000]
      ],
      shadeHint: 'skladem = montáž do 14 dnů',
      frames: [
        ['Hnědá matná', '#5a3b26', 1], ['Béžová matná', '#d8c7a8', 0], ['Bílá matná', '#f4f4f1', 0],
        ['Šedá', '#8f9396', 0], ['Antracit', '#3b3f42', 0], ['Černá', '#151515', 0]
      ],
      hwLegend: 'Kování a kukátko',
      hardware: [
        { n: 'INOX kování, stříbrné kukátko', d: ['round', 'inox'], p: 0 },
        { n: 'Černé kování, černé kukátko', d: ['round', 'cerna'], p: 500 },
        { n: 'Bronzové kování, bronzové kukátko', d: ['round', 'bronz'], p: 500 }
      ],
      widths: [['80'], ['90'], ['Nevím']],
      widthHint: 'Standardní šířka je 80 cm. Šířku 90 cm s vámi ověříme.',
      warranty: [['Základní záruka 2 roky', 0]],
      locks: [
        { n: 'Standardní vložka (bez vrtulky)', d: 2, p: 0, def: 1 },
        { n: 'Vložka s vrtulkou a 5 klíči', d: 1, p: 1000 }
      ],
      included: 'Nová lakovaná zárubeň, nerezový práh, kování, 3 klíče s kartou, kukátko, montáž na klíč, odvoz starých dveří a hrubý úklid.'
    },
    magnum56: {
      name: 'MAGNUM 56', spec: 'RC3 · EI 30 · 44 dB',
      img: 'poptavka-imgs/magnum56.jpg', price: 36990,
      baseWarranty: '2 roky + až 12 měsíců bonus (registrace a recenze v aplikaci Moje dveře, při pravidelné údržbě)',
      shades: [
        ['Dub sonoma', C + 'magnum56/magnum56_dub_sonoma.png.tn.jpg', 0],
        ['Bílá', C + 'magnum56/magnum56_bila.png.tn.jpg', 0],
        ['Světlý ořech', C + 'magnum56/magnum56_svetly_orech.png.tn.jpg', 0],
        ['Zlatý dub', C + 'magnum56/magnum56_zlaty_dub.png.tn.jpg', 0],
        ['Antracit', C + 'magnum56/magnum56_antracit.png.tn.jpg', 0, 1000],
        ['Tmavý ořech', C + 'magnum56/magnum56_tmavy_orech.png.tn.jpg', 0],
        ['Venge', C + 'magnum56/magnum56_venge.png.tn.jpg', 0],
        ['Dub přírodní', C + 'magnum56/magnum56_dub_prirodni.png.tn.jpg', 0],
        ['Beton', C + 'magnum56/magnum56_beton.png.tn.jpg', 0, 1000]
      ],
      shadeHint: 'všechny odstíny na objednávku',
      hwLegend: 'Kování',
      hardware: [
        { n: 'Klika – koule', d: ['knob', 'inox'], p: 0 },
        { n: 'Klika – koule černá', d: ['knob', 'cerna'], p: 1500 },
        { n: 'Klika – klika', d: ['lever2', 'inox'], p: 500 },
        { n: 'Klika – klika černá', d: ['lever2', 'cerna'], p: 2000 }
      ],
      peep: [
        { n: 'Delta', d: ['delta', 'inox'], p: 0 },
        { n: 'Delta černá', d: ['delta', 'cerna'], p: 150 },
        { n: 'Kyklop', d: ['kyklop', 'inox'], p: 600 },
        { n: 'Kyklop černá', d: ['kyklop', 'cerna'], p: 750 }
      ],
      locks: [
        { n: 'Nesjednocené zámky, ke každé vložce vlastní klíče', d: 2, p: 0 },
        { n: 'Sjednocené zámky s vrtulkou nahoře, 5 klíčů', d: 1, p: 1500 },
        { n: 'Sjednocené zámky s vrtulkami dole i nahoře, 7 klíčů', d: 0, p: 2000 }
      ],
      widths: [['80'], ['90'], ['Nevím']],
      widthHint: 'Šířku 90 cm s vámi ověříme.',
      warranty: [['Základní záruka 2 roky', 0]],
      masonry: true,
      included: 'Nová zárubeň v dekoru dveří, integrovaný nerezový práh, kování, 2× 5 klíčů, kukátko, montáž na klíč, odvoz starých dveří a hrubý úklid.'
    },
    securido65: {
      name: 'SECURIDO 65', spec: 'RC3 · EI 30 · 39 dB',
      img: 'poptavka-imgs/securido65.jpg', price: 35890, regular: 37890,
      baseWarranty: '2 roky + až 12 měsíců bonus (registrace a recenze v aplikaci Moje dveře, při pravidelné údržbě)',
      shades: [
        ['Kombi (bílá, černá zárubeň a kování)', C + 'securido/kombi.jpg', 0, 2000],
        ['Bílá', C + 'securido/bile-hladke.png.tn.jpg', 0],
        ['Šedá', C + 'securido/seda.jpg', 0],
        ['Mocca', C + 'securido/mocca.jpg', 0],
        ['Antracit', C + 'securido/antracit-hladke.png.tn.jpg', 0],
        ['Dub Artisan hladký', C + 'securido/dub-artison-hladke.png.tn.jpg', 0],
        ['Dub Artisan elegant', C + 'securido/dub-artison-elegance.png.tn.jpg', 0],
        ['Ořech hladký', C + 'securido/orech-hladke.png.tn.jpg', 0],
        ['Ořech elegant', C + 'securido/orech-elegant.png.tn.jpg', 0],
        ['Mahagon hladký', C + 'securido/mahagon-hladke.jpg', 0],
        ['Mahagon elegant', C + 'securido/mahagon-elegant.jpg', 0]
      ],
      shadeHint: 'všechny odstíny na objednávku',
      hwLegend: 'Kování (vše v ceně)',
      hardware: [
        { n: 'Hranaté kování, chrom matný', d: ['square', 'chrom'], p: 0 },
        { n: 'Oblé kování, chrom matný', d: ['round', 'chrom'], p: 0 },
        { n: 'Hranaté kování, černé', d: ['square', 'cerna'], p: 0 },
        { n: 'Oblé kování, černé', d: ['round', 'cerna'], p: 0 }
      ],
      widths: [['80'], ['90', 1500], ['Nevím']],
      widthHint: '',
      warranty: [['Základní záruka 2 roky', 0]],
      masonry: true,
      included: 'Nová zárubeň v dekoru dveří, integrovaný nerezový práh, bezpečnostní kování, 6 klíčů + 2 montážní, kukátko, montáž na klíč, odvoz starých dveří a hrubý úklid.'
    }
  };
  /* údaje jen pro objednávku (podle papírových vzorů prodejce/objednavka-*.pdf, revize 10/2026) */
  MODELS.premium60.order = { frame: ['11,5 cm'], zaloha: 10000, zalohaLabel: 'Rezervace', extras: [
    { id: 'klice', n: 'Klíče navíc', p: 400, type: 'qty' },
    // 11. 12. 2026 (Zdeněk): expresní (odpolední) montáž dveří z volného skladu na centrále, 3 000 Kč, jen když zákazník chce termín mimo pořadí (když odpoledne montujeme kvůli našemu vytížení, neúčtuje se); ne v pátek. Skryté – ukáže ji sklad-centrala.js, když se zaškrtne „Vzít z volného skladu“.
    { id: 'expres', n: 'Expresní montáž ze skladu (odpoledne, ne v pátek)', p: 3000, type: 'check', skryte: true }] };
  MODELS.extreme54.order = { frame: ['15 cm', '10 cm'], zaloha: 'sklad', zalohaLabel: 'Záloha', extras: [
    { id: 'klice', n: 'Klíče navíc', p: 400, type: 'qty' }] };
  MODELS.magnum56.order = { frame: ['15 cm', '9 cm'], zaloha: null, zalohaLabel: 'Záloha', openOut: true, extras: [
    { id: 'klice', n: 'Klíče navíc', p: 400, type: 'qty' },
    { id: 'omezovac', n: 'Omezovač otevírání (jen pro 15 cm zárubeň)', p: 800, type: 'check' },
    { id: 'venecek', n: 'Držák věnečku', p: 299, type: 'check' },
    { id: 'zednicke', n: 'Zednické práce', type: 'amount' }] };
  MODELS.securido65.order = { frame: ['10 cm', '15 cm'], zaloha: 10000, zalohaLabel: 'Rezervace', extras: [
    { id: 'klice', n: 'Klíče navíc', p: 400, type: 'qty' },
    { id: 'zednicke', n: 'Zednické práce', type: 'choice', opts: [['Panel 11 cm pouzdro', 0], ['Zapuštěné pouzdro', 2000], ['Cihla do 16 cm', 2000], ['Cihla 17 cm a víc', 3000]] }] };

  var ORDER = ['premium60', 'extreme54', 'magnum56', 'securido65'];
  var OPENING = ['Levé dovnitř (klika na pravé straně)', 'Pravé dovnitř (klika na levé straně)'];
  var OPENING_OUT = ['Levé ven (klika na pravé straně)', 'Pravé ven (klika na levé straně)'];
  var BILLING = ['Stejná jako instalační', 'Jiná adresa – soukromá osoba', 'Jiná adresa – firma nebo OSVČ'];
  var WALL = ['Beton / panel', 'Cihla', 'Nevím'];

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var kc = function (n) { return n.toLocaleString('cs-CZ').replace(/ /g, ' ') + ' Kč'; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var form = $('#pq');
  var MODE = form.getAttribute('data-mode') === 'vyber' ? 'vyber' : form.getAttribute('data-mode') === 'objednavka' ? 'objednavka' : 'poptavka';
  var VYBER = MODE === 'vyber';   // výběr dveří pro nabídku (nabidka-vyber.html v okně): kroky 1 a 3, výsledek jde zpět stránce nabídky přes postMessage
  var OBJ = MODE !== 'poptavka';
  function fv(n) { var el = form.elements[n]; return el && el.value != null ? String(el.value).trim() : ''; }
  function num(n) { var x = parseInt(fv(n).replace(/\s/g, ''), 10); return isNaN(x) ? 0 : x; }
  var state = { model: null, step: 1, photos: {}, thumbs: {}, addr: null, trip: null, zam: null };

  /* ── kreslené obrázky (SVG) ── */
  function svgHardware(shape, col) {
    var c = COL[col], o = col === 'cerna' ? '#000' : 'rgba(0,0,0,.25)';
    var plate = '<rect x="58" y="6" width="22" height="72" rx="' + (shape === 'square' ? 2 : 11) + '" fill="' + c + '" stroke="' + o + '"/>';
    var cyl = '<rect x="65" y="52" width="8" height="14" rx="' + (shape === 'square' ? 1 : 4) + '" fill="#555"/>';
    var lever = shape === 'square'
      ? '<rect x="22" y="22" width="52" height="11" rx="1.5" fill="' + c + '" stroke="' + o + '"/>'
      : '<rect x="22" y="22" width="52" height="11" rx="5.5" fill="' + c + '" stroke="' + o + '"/>';
    var bg = '<rect x="0" y="0" width="140" height="84" fill="#f2f5f3" rx="8"/>';
    if (shape === 'knob') {
      return svg(bg + '<rect x="28" y="6" width="22" height="72" rx="11" fill="' + c + '" stroke="' + o + '"/><circle cx="39" cy="28" r="12" fill="' + c + '" stroke="' + o + '"/><rect x="35" y="52" width="8" height="14" rx="4" fill="#555"/>' +
        '<rect x="88" y="6" width="22" height="72" rx="11" fill="' + c + '" stroke="' + o + '"/><rect x="62" y="22" width="44" height="11" rx="5.5" fill="' + c + '" stroke="' + o + '"/>');
    }
    if (shape === 'lever2') {
      return svg(bg + '<rect x="40" y="6" width="22" height="72" rx="11" fill="' + c + '" stroke="' + o + '"/><rect x="8" y="22" width="48" height="11" rx="5.5" fill="' + c + '" stroke="' + o + '"/><rect x="47" y="52" width="8" height="14" rx="4" fill="#555"/>' +
        '<rect x="100" y="6" width="22" height="72" rx="11" fill="' + c + '" stroke="' + o + '"/><rect x="74" y="22" width="44" height="11" rx="5.5" fill="' + c + '" stroke="' + o + '"/>');
    }
    return svg(bg + plate + lever + cyl + '<circle cx="112" cy="26" r="7" fill="' + c + '" stroke="' + o + '"/><circle cx="112" cy="26" r="3" fill="#2a3a44"/>');
  }
  function svgPeep(kind, col) {
    var c = COL[col], o = col === 'cerna' ? '#000' : 'rgba(0,0,0,.3)';
    var r = kind === 'kyklop' ? 26 : 16;
    return svg('<rect x="0" y="0" width="140" height="84" fill="#f2f5f3" rx="8"/><circle cx="70" cy="42" r="' + r + '" fill="' + c + '" stroke="' + o + '" stroke-width="1.5"/><circle cx="70" cy="42" r="' + (r * 0.55) + '" fill="#1c2b36"/><circle cx="' + (70 - r * 0.2) + '" cy="' + (42 - r * 0.2) + '" r="' + (r * 0.15) + '" fill="rgba(255,255,255,.6)"/>');
  }
  function svgLocks(unified) {
    // 2 vložky na dveřích; čísla klíčů
    var keyCol = ['#c2410c', '#15803d'];
    var cyl = function (y, k) { return '<rect x="52" y="' + y + '" width="14" height="22" rx="7" fill="#c8cdd1" stroke="rgba(0,0,0,.3)"/><rect x="57" y="' + (y + 4) + '" width="4" height="14" rx="1" fill="' + keyCol[k] + '"/>'; };
    var keyIco = function (x, y, k) { return '<g transform="translate(' + x + ' ' + y + ')"><circle cx="0" cy="0" r="7" fill="none" stroke="' + keyCol[k] + '" stroke-width="3"/><rect x="6" y="-1.5" width="22" height="3" fill="' + keyCol[k] + '"/><rect x="22" y="1" width="3" height="5" fill="' + keyCol[k] + '"/></g>'; };
    var k2 = unified ? 0 : 1;
    return svg('<rect x="0" y="0" width="140" height="84" fill="#f2f5f3" rx="8"/><rect x="30" y="4" width="58" height="76" rx="3" fill="#fff" stroke="#c9d6ce"/>' +
      cyl(10, 0) + cyl(50, k2) + keyIco(104, 22, 0) + keyIco(104, 60, k2) + (unified ? '<text x="98" y="45" font-size="11" font-weight="700" fill="#123d27">=</text>' : ''));
  }
  function svgOpening(left) {
    // pohled zevnitř (z bytu/domu): pantem na jedné straně, klika na druhé, šipka dovnitř
    var hx = left ? 34 : 106, kx = left ? 96 : 44;
    return svg('<rect x="0" y="0" width="140" height="84" fill="#f2f5f3" rx="8"/><rect x="28" y="6" width="84" height="74" fill="#fff" stroke="#123d27" stroke-width="2.5"/>' +
      '<rect x="' + (hx - 3) + '" y="16" width="6" height="10" fill="#123d27"/><rect x="' + (hx - 3) + '" y="58" width="6" height="10" fill="#123d27"/>' +
      '<rect x="' + (kx - (left ? 0 : 18)) + '" y="40" width="18" height="5" rx="2.5" fill="#c2410c"/><circle cx="' + kx + '" cy="42.5" r="4" fill="#c2410c"/>' +
      '<path d="M70 30v22m-6-6 6 6 6-6" fill="none" stroke="#1f6b43" stroke-width="2.5" stroke-linecap="round" transform="rotate(0)"/>');
  }
  function svgWall(kind) {
    var bg = '<rect x="0" y="0" width="140" height="84" fill="#f2f5f3" rx="8"/>';
    if (kind === 0) {
      var dots = ''; for (var i = 0; i < 26; i++) dots += '<circle cx="' + (22 + (i * 37) % 96) + '" cy="' + (14 + (i * 23) % 58) + '" r="' + (1 + i % 3) + '" fill="#8d9296"/>';
      return svg(bg + '<rect x="16" y="8" width="108" height="68" rx="3" fill="#c4c8cb"/>' + dots);
    }
    if (kind === 1) {
      var b = ''; for (var r = 0; r < 5; r++) for (var c = -1; c < 5; c++) { var x = 16 + c * 26 + (r % 2 ? 13 : 0); if (x + 24 < 16 || x > 124) continue; var x1 = Math.max(16, x), x2 = Math.min(124, x + 24); b += '<rect x="' + x1 + '" y="' + (8 + r * 13.6) + '" width="' + (x2 - x1) + '" height="11.6" fill="#b5532f"/>'; }
      return svg(bg + '<rect x="16" y="8" width="108" height="68" rx="3" fill="#e9dccf"/>' + b);
    }
    return svg(bg + '<text x="70" y="58" text-anchor="middle" font-size="44" font-weight="700" fill="#5f7568">?</text>');
  }
  function svg(inner) { return '<svg viewBox="0 0 140 84" aria-hidden="true">' + inner + '</svg>'; }

  /* ── stavění voleb ── */
  function radio(name, value, html, cls, extra) {
    return '<label class="pq-opt ' + cls + '"><input type="radio" name="' + name + '" value="' + esc(value) + '"' + (extra || '') + '>' + html + '</label>';
  }
  /* obrázek samotného zámku u voleb tedee: u myši po najetí, na dotyku malý přímo ve volbě (22. 12. 2026) */
  function zamekNahled(n) {
    if (!/^tedee/.test(n)) return '';
    if (!document.getElementById('pqZamekCss')) {
      var st = document.createElement('style'); st.id = 'pqZamekCss';
      st.textContent = '.pq-zamek{display:inline-flex;align-items:center;order:-1}.pq-zamek img{width:52px;height:52px;object-fit:contain;display:block}.pq-zamek small{display:none}#pqSmart .pq-opt em{white-space:nowrap}' +
        '@media not all and (hover:hover) and (pointer:fine){.pq-zamek{flex-direction:column}.pq-zamek.jina::after{content:"foto: stříbrná";font-size:.68rem;font-weight:500;color:#555;white-space:nowrap}}' +
        '@media (hover:hover) and (pointer:fine){#pqSmart .pq-opt{position:relative;overflow:visible}' +
        '.pq-zamek{position:absolute;left:50%;bottom:calc(100% + 10px);width:200px;flex-direction:column;gap:.4rem;padding:14px;background:#fff;border:1px solid rgba(0,0,0,.12);border-radius:14px;box-shadow:0 14px 34px rgba(0,0,0,.22);opacity:0;visibility:hidden;transform:translate(-50%,8px);transition:opacity .18s,transform .18s,visibility .18s;pointer-events:none;z-index:30}' +
        '.pq-zamek img{width:160px;height:150px}.pq-zamek small{display:block;text-align:center;line-height:1.35;color:#444}' +
        '.pq-opt:hover .pq-zamek,.pq-opt:has(input:focus-visible) .pq-zamek{opacity:1;visibility:visible;transform:translate(-50%,0)}}';
      document.head.appendChild(st);
    }
    var go2 = /GO2/.test(n);
    return '<span class="pq-zamek' + (/černá/.test(n) ? ' jina' : '') + '" aria-hidden="true"><img src="tedee-go2/' + (go2 ? 'tedee-go2-zamek' : 'tedee-pro-zamek') + '.webp?v=1" alt="">' +
      '<small>' + (/černá/.test(n) ? 'Na obrázku je stříbrná barva. ' : '') + 'Zvenku jde vždy otevřít i klíčem.</small></span>';
  }
  function plus(p) { return p ? '<em>+ ' + kc(p) + '</em>' : '<em class="free">v ceně</em>'; }

  function buildModels() {
    $('#pqModels').innerHTML = ORDER.map(function (k) {
      var m = MODELS[k];
      return radio('model', k,
        (m.tag ? '<span class="pq-tag">' + m.tag + '</span>' : '') +
        '<img src="' + m.img + '" alt="' + m.name + '" loading="lazy"><b>' + m.name + '</b><span class="pq-spec">' + m.spec + '</span>' +
        '<span class="pq-price">' + (m.regular ? '<s>' + kc(m.regular) + '</s>' : '') + kc(m.price) + '</span>', 'pq-model');
    }).join('');
  }

  function buildOptions(k) {
    var m = MODELS[k];
    $('#pqShadeHint').textContent = m.shadeHint ? '(' + m.shadeHint + ')' : '';
    $('#pqShades').innerHTML = m.shades.map(function (s) {
      var bg = s[1].indexOf('color:') === 0 ? 'background-color:' + s[1].slice(6) : 'background-image:url(\'' + s[1] + '\')';
      var note = s[3] ? '<small class="pl">na objednávku + ' + kc(s[3]) + '</small>' : (s[2] ? '<small class="sk">skladem</small>' : '<small class="ob">na objednávku</small>');
      return radio('odstin', s[0], '<div class="pq-swimg" style="' + bg + '"></div><span>' + esc(s[0]) + '</span>' + note, 'pq-sw', ' data-p="' + (s[3] || 0) + '"');
    }).join('');

    $('#pqFrameBlock').hidden = !m.frames;
    $('#pqFrames').innerHTML = (m.frames || []).map(function (f) {
      return radio('zarubne', f[0], '<i style="background:' + f[1] + '"></i>' + esc(f[0]) + ' <small>' + (f[2] ? 'skladem' : 'na objednávku') + '</small>', 'pq-chip');
    }).join('');

    $('#pqHwLegend').textContent = m.hwLegend;
    $('#pqHardware').innerHTML = m.hardware.map(function (h) {
      return radio('kovani', h.n, svgHardware(h.d[0], h.d[1]) + '<span>' + esc(h.n) + '</span>' + (h.p === undefined ? '' : plus(h.p)), 'pq-tile', ' data-p="' + (h.p || 0) + '"');
    }).join('');

    $('#pqPeepBlock').hidden = !m.peep;
    $('#pqPeep').innerHTML = (m.peep || []).map(function (h) {
      return radio('kukatko', h.n, svgPeep(h.d[0], h.d[1]) + '<span>' + esc(h.n) + '</span>' + plus(h.p), 'pq-tile', ' data-p="' + h.p + '"');
    }).join('');

    $('#pqLockBlock').hidden = !m.locks;
    $('#pqLocks').innerHTML = (m.locks || []).map(function (h) {
      return radio('vlozky', h.n, svgLocks(h.d < 2) + '<span>' + esc(h.n) + '</span>' + plus(h.p), 'pq-tile', ' data-p="' + h.p + '"' + (h.def ? ' checked' : ''));
    }).join('');

    $('#pqSmartBlock').hidden = !m.smart;
    $('#pqSmartHint').textContent = m.smartHint ? m.smartHint + ' Z venkovní strany jdou dveře vždy otevřít i klíčem.' : '';
    if (P60_GO2) { var lg = $('#pqSmartBlock legend'); if (lg) lg.textContent = 'Chytrý zámek tedee'; }
    $('#pqSmart').innerHTML = (m.smart || []).map(function (w, i) {
      return radio('tedee', w[0], esc(w[0]) + (w[1] ? ' <em>+ ' + kc(w[1]) + '</em>' : ' <em>0 Kč</em>') + zamekNahled(w[0]), 'pq-chip', ' data-p="' + w[1] + '"' + (i === 0 ? ' checked' : ''));
    }).join('');

    var opens = OPENING.slice(); if (OBJ && m.order && m.order.openOut) opens = opens.concat(OPENING_OUT);
    $('#pqOpening').innerHTML = opens.map(function (o, i) {
      return radio('otevirani', o, svgOpening(i % 2 === 0) + '<span>' + esc(o) + '</span>', 'pq-tile');
    }).join('');
    if (OBJ) buildOrderOptions(k);

    $('#pqWidth').innerHTML = m.widths.map(function (w) {
      var lbl = w[0] === 'Nevím' ? 'Nevím' : w[0] + ' cm';
      return radio('sire', w[0], lbl + (w[1] ? ' <em>+ ' + kc(w[1]) + '</em>' : ''), 'pq-chip', ' data-p="' + (w[1] || 0) + '"');
    }).join('');
    $('#pqWidthHint').textContent = m.widthHint || '';
    $('#pqWidthHint').hidden = !m.widthHint;

    $('#pqWarranty').innerHTML = m.warranty.map(function (w, i) {
      return radio('zaruka', w[0], esc(w[0]) + (w[1] ? ' <em>+ ' + kc(w[1]) + '</em>' : ''), 'pq-chip', ' data-p="' + w[1] + '"' + (i === 0 ? ' checked' : ''));
    }).join('');

    $('#pqModelOptions').hidden = false;
  }

  function buildStatic() {
    $('#pqBilling').innerHTML = BILLING.map(function (b, i) { return radio('fakturace', b, esc(b), 'pq-chip', i === 0 ? ' checked' : ''); }).join('');
    $('#pqWall').innerHTML = WALL.map(function (w, i) { return radio('zed', w, svgWall(i) + '<span>' + w + '</span>', 'pq-tile'); }).join('');
  }

  /* ── objednávka: volby navíc ── */
  function buildOrderOptions(k) {
    var m = MODELS[k], o = m.order;
    var fr = $('#poFrame');
    fr.innerHTML = o.frame.map(function (f) { return radio('tl_zarubne', f, esc(f), 'pq-chip', o.frame.length === 1 ? ' checked' : ''); }).join('');
    $('#poExtras').innerHTML = (o.extras || []).map(function (x) {
      if (x.type === 'check') return '<label class="pq-check"' + (x.skryte ? ' hidden data-skryte="1"' : '') + '><input type="checkbox" name="x_' + x.id + '"> ' + esc(x.n) + ' <em class="po-p">+ ' + kc(x.p) + '</em></label>';
      if (x.type === 'qty') return '<label class="pq-f pq-f-short">' + esc(x.n) + ' (' + kc(x.p) + '/ks)<input name="x_' + x.id + '" inputmode="numeric" placeholder="0"></label>';
      if (x.type === 'amount') return '<div class="pq-grid2"><label class="pq-f">' + esc(x.n) + ' – popis<input name="x_' + x.id + '_text" placeholder="např. vybourání, zednické začištění"></label><label class="pq-f">Cena (Kč)<input name="x_' + x.id + '" inputmode="numeric" placeholder="0"></label></div>';
      if (x.type === 'choice') return '<div class="pq-block-in"><p class="pq-help" style="margin:0 0 .6rem">' + esc(x.n) + ' *</p><div class="pq-chips">' + x.opts.map(function (op) {
        return radio('x_' + x.id, op[0], esc(op[0]) + ' <em>' + (op[1] ? '+ ' + kc(op[1]) : '0 Kč') + '</em>', 'pq-chip', ' data-p="' + op[1] + '"');
      }).join('') + '</div></div>';
      return '';
    }).join('') || '<p class="pq-help" style="margin:0">K tomuto modelu není žádná příplatková výbava navíc.</p>';
    if (!state.zalohaTouched) setZaloha();
  }
  /* objednávka na IČO (fakturace na firmu / OSVČ / SVJ; Zdeněk 14. 12. 2026): záloha 70 % z ceny místo rezervace 10 000 Kč, doplatek hotově při předání, jinak na účtu den před montáží */
  /* 15. 12. 2026 (Zdeněk): u objednávky na IČO rozhodne prodejce – záloha 70 % (výchozí, pravidla výše), nebo jen rezervační poplatek 10 000 Kč a doplatek hotově na místě.
     Při rezervaci se objednávka chová jako běžná (bez ico_odber), v datech je ico_platba = 'rezervace'. */
  function firmaFak() { return val('fakturace') === BILLING[2]; }
  function icoRez() { return OBJ && firmaFak() && val('ico_platba') === 'rezervace'; }
  function icoOdber() { return firmaFak() && !icoRez(); }
  function icoProc() { return (window.BDPlatba && window.BDPlatba.icoProc) || 70; }
  function doplatekTxt(d) { return window.BDPlatba && window.BDPlatba.doplatekText ? window.BDPlatba.doplatekText(d) : 'po montáži hotově'; }
  function icoInfo() {   /* upozornění u fakturace na firmu (poptávka i objednávka) */
    var c = $('#pqCompany'); if (!c) return;
    var el = $('#pqIcoInfo');
    if (!el) { el = document.createElement('p'); el.id = 'pqIcoInfo'; el.className = 'pq-help'; el.style.cssText = 'margin:.8rem 0 0;padding:.6rem .8rem;border-radius:10px;background:#fff4e8;border:1px solid #f3c99c;color:#7c2d0c'; c.parentNode.insertBefore(el, c.nextSibling); }
    el.textContent = window.BDPlatba && window.BDPlatba.icoPodminky ? window.BDPlatba.icoPodminky() : 'Objednávka na IČO (firma, OSVČ, SVJ): záloha 70 % z ceny zakázky po potvrzení objednávky. Doplatek hotově při předání, nebo převodem tak, aby byl připsán na účet zhotovitele nejpozději den před termínem montáže. Bez zaplaceného doplatku klíče od dveří nepředáváme.';
    el.hidden = !icoOdber();
    if (!OBJ) return;
    var vb = $('#pqIcoPlatba');
    if (!vb) {
      vb = document.createElement('div'); vb.id = 'pqIcoPlatba'; vb.className = 'pq-block-in'; vb.style.marginTop = '.8rem';
      vb.innerHTML = '<p class="pq-help" style="margin:0 0 .5rem"><b>Platba u objednávky na IČO *</b> – rozhodněte podle zákazníka.</p><div class="pq-chips">' +
        '<label class="pq-opt pq-chip"><input type="radio" name="ico_platba" value="70" checked>Záloha ' + icoProc() + ' % + doplatek (hotově při předání, nebo na účet den před montáží)</label>' +
        '<label class="pq-opt pq-chip"><input type="radio" name="ico_platba" value="rezervace">Rezervační poplatek 10 000 Kč + doplatek hotově na místě</label></div>' +
        '<p class="pq-help" id="pqIcoRezInfo" style="margin:.5rem 0 0" hidden>Zvolen rezervační poplatek 10 000 Kč, zbytek zákazník doplatí hotově na místě po montáži (jako u soukromé osoby). Podmínky 70 % a „bez doplatku nejsou klíče“ se do objednávky nepíšou.</p>';
      el.parentNode.insertBefore(vb, el.nextSibling);
    }
    vb.hidden = !firmaFak();
    var ri = $('#pqIcoRezInfo'); if (ri) ri.hidden = !icoRez();
  }
  function zalohaLabel() { if (OBJ && icoOdber()) return 'Záloha'; if (icoRez()) return 'Rezervace'; var m = MODELS[state.model]; return m && m.order ? m.order.zalohaLabel : 'Záloha'; }
  function defaultZaloha() {
    var m = MODELS[state.model]; if (!m) return 0; var z = m.order.zaloha;
    if (icoRez()) return 10000;   /* IČO s rezervačním poplatkem */
    if (z === 'sklad') { var sk = false; m.shades.forEach(function (sh) { if (sh[0] === val('odstin') && sh[2]) sk = true; }); return val('odstin') ? (sk ? 0 : 10000) : 0; }
    return z == null ? 0 : z;
  }
  function setZaloha() { var el = form.elements.zaloha_kc; if (el) el.value = defaultZaloha(); }
  function zaloha() { return form.elements.zaloha_kc ? num('zaloha_kc') : 0; }

  /* ── objednávka: načtení poptávky z odkazu ── */
  function setRadio(name, value) {
    if (value == null || value === '') return;
    var el = $$('input[name="' + name + '"]').filter(function (i) { return i.value === String(value); })[0];
    if (el) el.checked = true; else state.missing.push(name + ': ' + value);
  }
  function prefill() {
    var h = (location.hash.match(/[#&]d=([A-Za-z0-9_-]+)/) || [])[1];
    if (!h) return false;
    var d; try { d = JSON.parse(unb64u(h)); } catch (e) { $('#poLoaded').hidden = false; $('#poLoaded').className = 'pq-note pq-note-warn'; $('#poLoaded').textContent = 'Odkaz z poptávky se nepodařilo přečíst – vyplňte objednávku ručně.'; return false; }
    state.missing = [];
    var hasM = !!MODELS[d.model_kod];   /* bez modelu (např. z nabídky na dům / interiér) se načtou aspoň údaje zákazníka */
    if (!hasM && !d.jmeno && !d.prijmeni && !d.email && !d.telefon) return false;
    if (hasM) {
      var mr = form.querySelector('input[name="model"][value="' + d.model_kod + '"]'); mr.checked = true; state.model = d.model_kod; buildOptions(d.model_kod);
    }
    ['odstin', 'zarubne', 'kovani', 'kukatko', 'vlozky', 'otevirani', 'sire', 'zaruka', 'tedee', 'zaloha_platba', 'fakturace', 'zed', 'vytah'].forEach(function (n) { setRadio(n, d[n]); });
    ['jmeno', 'prijmeni', 'telefon', 'email', 'ulice', 'mesto', 'psc', 'fak_jmeno', 'fak_adresa', 'ic', 'dic', 'poznamka'].forEach(function (n) { if (form.elements[n] && d[n] != null) form.elements[n].value = d[n]; });
    if (d.platce_dph && form.platce_dph) form.platce_dph.checked = true;
    if (d.dph_rezim) setRadio('dph_rezim', d.dph_rezim);
    if (d.patro != null) { form.patro.value = String(d.patro); $('#pqLift').hidden = !(+d.patro > 0); }
    if (d.tl_zdi && form.elements.tl_zdi) form.elements.tl_zdi.value = d.tl_zdi;   /* tloušťka zdi (cm) z nabídky */
    $('#pqBillingFields').hidden = val('fakturace') === BILLING[0] || !val('fakturace');
    $('#pqCompany').hidden = val('fakturace') !== BILLING[2];
    if (d.souradnice) state.addr = { lon: d.souradnice[0], lat: d.souradnice[1], picked: true, key: addrKey() };
    if (d.doprava_km != null) { state.trip = { km: d.doprava_km, fee: d.doprava_cena == null ? null : d.doprava_cena, forKey: addrKey() }; showTrip(); }
    state.fromRef = d.cislo || '';
    /* zaměření z kartotéky (lib/zamereni-odkaz.php přes bd_odkazy, 15. 12. 2026): objekt = co se zaměřilo, 0 = kartotéka zaměření nemá, chybí = nevíme (starší odkaz z e-mailu) */
    state.zam = d.zam === 0 ? 0 : (d.zam && typeof d.zam === 'object' ? d.zam : null);
    var fm = location.hash.match(/&f=([A-Za-z0-9_.~-]+)/), nPh = 0;
    if (fm) fm[1].split('~').forEach(function (part) {
      var i = part.indexOf('.'), name = part.slice(0, i), data = part.slice(i + 1);
      var box = $('.pq-photo[data-photo="' + name + '"]'); if (!box || !data) return;
      try {
        var b = data.replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '=';
        var bin = atob(b), u = new Uint8Array(bin.length); for (var j = 0; j < bin.length; j++) u[j] = bin.charCodeAt(j);
        var blob = new Blob([u], { type: 'image/jpeg' }); state.photos[name] = blob; showPhoto(box, blob); nPh++;
      } catch (e) {}
    });
    state.photosFromLink = nPh;
    setZaloha();
    buildKontrola(d, nPh);
    return true;
  }
  /* Kontrola objednávky proti nabídce: ukáže převzaté volby (✓/⚠) a varuje, když měla nabídka víc dveří (přenese se jen první). Při červeném nálezu je potřeba zaškrtnout potvrzení. */
  function buildKontrola(d, nPh) {
    var info = $('#poLoaded'); if (!info) return;
    var SPEC = [['odstin', 'Barva'], ['zarubne', 'Zárubeň'], ['kovani', 'Kování'], ['kukatko', 'Kukátko'], ['vlozky', 'Vložky'], ['otevirani', 'Otevírání'], ['sire', 'Šířka'], ['zaruka', 'Záruka'], ['tedee', 'Chytrý zámek (montáž zdarma)']];
    var radky = [], chybi = [];
    SPEC.forEach(function (s) {
      var rv = d[s[0]]; if (rv == null || rv === '') return;
      var ok = val(s[0]) === String(rv);
      if (!ok) chybi.push(s[1]);
      radky.push('<tr><td style="padding:3px 6px;border-bottom:1px solid rgba(0,0,0,.08)">' + s[1] + '</td><td style="padding:3px 6px;border-bottom:1px solid rgba(0,0,0,.08)">' + esc(String(rv)) + (s[0] === 'sire' && /^\d+$/.test(String(rv)) ? ' cm' : '') + '</td><td style="padding:3px 6px;border-bottom:1px solid rgba(0,0,0,.08);text-align:center">' + (ok ? '✓' : '⚠') + '</td></tr>');
    });
    var vice = +d.pol_count > 1, warn = chybi.length > 0 || vice, W = 'margin:.5rem 0 0;color:#8a4b00';
    var html = '<div style="font-weight:600">' + (warn ? '⚠ Zkontroluj objednávku proti nabídce ' : '✓ Načteno z nabídky ') + '<b>' + esc(d.cislo || '') + '</b> – ' + esc((d.jmeno || '') + ' ' + (d.prijmeni || '')) + '. Vše můžeš upravit.</div>';
    if (vice) {
      html += '<p style="' + W + '">Nabídka obsahovala <b>' + (+d.pol_count) + ' ks dveří</b>, ale objednávka přenese <b>jen první</b>. Ověř, že volby níže patří ke správným dveřím; ostatní dveře zadej jako samostatné objednávky.';
      if (d.pol_prehled && d.pol_prehled.length) html += '<br><small>Dveře v nabídce: ' + d.pol_prehled.map(function (x, i) { return (i + 1) + ') ' + esc(String(x)); }).join(' · ') + '</small>';
      html += '</p>';
    }
    if (radky.length) html += '<table style="width:100%;border-collapse:collapse;margin:.5rem 0;font-size:14px"><tr><th style="text-align:left;padding:3px 6px">Volba</th><th style="text-align:left;padding:3px 6px">Z nabídky</th><th style="padding:3px 6px"></th></tr>' + radky.join('') + '</table>';
    if (chybi.length) html += '<p style="' + W + '">Tyhle volby se z nabídky nenačetly (text se mezitím mohl změnit): <b>' + chybi.map(esc).join(', ') + '</b> – vyber je prosím ručně.</p>';
    if (nPh) html += '<p style="margin:.4rem 0 0"><small>Načteny i fotky z nabídky (' + nPh + ').</small></p>';
    if (warn) html += '<label id="poAckLab" style="display:block;margin:.6rem 0 0;font-weight:600"><input type="checkbox" id="poAck"> Zkontroloval(a) jsem volby proti nabídce a souhlasí.</label>';
    info.hidden = false;
    info.className = 'pq-note' + (warn ? ' pq-note-warn' : '');
    info.innerHTML = html;
    state.ackNeeded = !!warn;
  }
  function orderNumber() {
    var t = new Date(), p = function (n) { return String(n).padStart(2, '0'); };
    return 'OBJ-' + t.getFullYear() + '-' + p(t.getMonth() + 1) + p(t.getDate()) + '-' + p(t.getHours()) + p(t.getMinutes());
  }

  /* ── cena a souhrn ── */
  function val(name) { var el = form.querySelector('input[name="' + name + '"]:checked'); return el ? el.value : ''; }
  function price(name) { var el = form.querySelector('input[name="' + name + '"]:checked'); return el ? +(el.getAttribute('data-p') || 0) : 0; }
  var PRICED = [['odstin', 'Barva'], ['zarubne', 'Zárubeň'], ['kovani', 'Kování'], ['kukatko', 'Kukátko'], ['vlozky', 'Vložky'], ['sire', 'Šířka'], ['zaruka', 'Záruka'], ['tedee', 'Chytrý zámek (montáž zdarma)']];

  function calc() {
    var m = MODELS[state.model]; if (!m) return null;
    var total = m.price, lines = [];
    PRICED.forEach(function (p) {
      var v = val(p[0]); if (!v) return;
      if (p[0] === 'tedee' && !price('tedee')) return;   // bez chytrého zámku = žádný řádek
      var x = price(p[0]); total += x;
      lines.push([p[1], p[0] === 'sire' && v !== 'Nevím' ? v + ' cm' : v, x]);
    });
    var t = state.trip;
    if (t && t.km != null) {
      if (t.fee == null) lines.push(['Doprava', String(t.km).replace('.', ',') + ' km', 0, 'upřesníme']);
      else { total += t.fee; lines.push(['Doprava', String(t.km).replace('.', ',') + ' km', t.fee, t.fee ? '' : 'zdarma']); }
    } else if (t && t.failed) lines.push(['Doprava', 'podle adresy', 0, 'upřesníme']);
    var st = stairs();
    if (st.fee) { total += st.fee; lines.push(['Schody', st.patro + '. patro bez výtahu', st.fee]); }
    if (OBJ) {
      // doprava: ruční cena přepíše vypočtenou
      if (fv('doprava_kc') !== '') {
        lines = lines.filter(function (l) { return l[0] !== 'Doprava'; });
        if (t && t.fee) total -= t.fee;
        var dk = num('doprava_kc'); total += dk;
        lines.push(['Doprava', (t && t.km != null ? String(t.km).replace('.', ',') + ' km' : 'dle dohody'), dk, dk ? '' : 'zdarma']);
      }
      (m.order.extras || []).forEach(function (x) {
        var el = form.elements['x_' + x.id]; if (!el) return;
        if (x.type === 'check' && el.checked) { total += x.p; lines.push([x.n, 'ano', x.p]); }
        if (x.type === 'qty' && num('x_' + x.id) > 0) { var q = num('x_' + x.id); total += q * x.p; lines.push([x.n, q + ' ks × ' + kc(x.p), q * x.p]); }
        if (x.type === 'amount' && num('x_' + x.id) > 0) { total += num('x_' + x.id); lines.push([x.n, fv('x_' + x.id + '_text') || 'dle zaměření', num('x_' + x.id)]); }
        if (x.type === 'choice' && val('x_' + x.id)) { var cp = price('x_' + x.id); total += cp; lines.push([x.n, val('x_' + x.id), cp, cp ? '' : '0 Kč']); }
      });
      if (num('vybava_kc') || fv('vybava_text')) { total += num('vybava_kc'); lines.push(['Další výbava', fv('vybava_text') || '–', num('vybava_kc')]); }
      if (num('sleva_kc') > 0) { total -= num('sleva_kc'); lines.push(['Sleva', fv('sleva_text') || '', -num('sleva_kc')]); }
    }
    // sazba DPH: ceník je s 12 % DPH; u firmy jde zvolit 21 % nebo přenesenou daňovou povinnost (stejný základ bez DPH)
    var rez = dphRezim(), s12 = total, bez = Math.round(s12 / 1.12);
    if (rez === '21') { total = Math.round(bez * 1.21); lines.push(['DPH 21 % místo 12 %', 'nebytové prostory', total - s12]); }
    if (rez === 'pdp') { total = bez; lines.push(['Přenesená daňová povinnost', 'cena bez DPH (daň odvede zákazník)', bez - s12]); }
    var sazba = rez === '21' ? 21 : rez === 'pdp' ? 0 : 12;
    var zaklad = rez === 'pdp' ? total : Math.round(total / (1 + sazba / 100));
    return { total: total, lines: lines, rezim: rez, sazba: sazba, bez_dph: zaklad, dph: total - zaklad };
  }

  /* Kolo slev (15. 12. 2026): základ pro slevu v % = cena dveří PREMIUM 60 v zvoleném provedení (model + barva, zárubeň, kování, kukátko, vložky, šířka),
     tj. vč. montáže a odvozu; bez dopravy, chytrého zámku, záruky, expresu a výbavy. Jiný model = 0 (poukaz z kola platí jen na PREMIUM 60). Používá poukaz/kupon-objednavka.js. */
  window.BDKoloZaklad = function () {
    if (state.model !== 'premium60' || !MODELS.premium60) return 0;
    var z = MODELS.premium60.price;
    ['odstin', 'zarubne', 'kovani', 'kukatko', 'vlozky', 'sire'].forEach(function (n) { if (val(n)) z += price(n); });
    return z;
  };

  function dphRezim() {
    if (!OBJ || val('fakturace') !== BILLING[2] || !$('#pqDph')) return '12';
    var v = val('dph_rezim'); return v === '21' || v === 'pdp' ? v : '12';
  }
  function dphText(r) { return r === '21' ? 'vč. 21 % DPH' : r === 'pdp' ? 'bez DPH (přenesená daňová povinnost)' : 'vč. 12 % DPH'; }
  function showDph() {
    var box = $('#pqDph'); if (!box) return;
    box.hidden = val('fakturace') !== BILLING[2];
    var inf = $('#pqDphInfo'); if (!inf) return;
    var r = calc(), rz = dphRezim();
    inf.textContent = !r ? '' : rz === 'pdp' ? 'Fakturuje se bez DPH s textem o přenesení daňové povinnosti. Jen pro plátce DPH a stavební práce – rozhodnutí potvrďte s účetní.'
      : 'Základ ' + kc(r.bez_dph) + ' + DPH ' + r.sazba + ' % ' + kc(r.dph) + ' = ' + kc(r.total) + '.';
  }
  function updateSummary() {
    var m = MODELS[state.model], r = calc();
    if (!m) return;
    var img = $('#sumImg'); img.src = m.img; img.alt = m.name; img.hidden = false;
    $('#sumModel').textContent = m.name;
    $('#sumLines').innerHTML = '<li>Základní cena<b>' + kc(m.price) + '</b></li>' + r.lines.map(function (l) {
      return '<li><span>' + esc(l[0]) + ': ' + esc(l[1]) + '</span><b>' + (l[2] > 0 ? '+ ' + kc(l[2]) : l[2] < 0 ? '− ' + kc(-l[2]) : esc(l[3] || '')) + '</b></li>';
    }).join('');
    $('#sumPrice').textContent = kc(r.total);
    if (OBJ && icoOdber() && !state.zalohaTouched && form.elements.zaloha_kc) form.elements.zaloha_kc.value = Math.round(r.total * icoProc() / 100);
    if (OBJ) { var z = zaloha(); $('#sumPay').innerHTML = icoOdber()
      ? 'Záloha ' + icoProc() + ' %: <b>' + kc(z) + '</b> · doplatek: <b>' + kc(Math.max(0, r.total - z)) + '</b> <small>(hotově při předání, nebo na účtu den před montáží)</small>'
      : (zalohaLabel() + ': <b>' + kc(z) + '</b> · doplatek po montáži: <b>' + kc(Math.max(0, r.total - z)) + '</b>'); }
    icoInfo();
    showDph();
    $('#sumNote').textContent = (dphRezim() === 'pdp' ? 'Bez DPH (přenesená daňová povinnost), vč. ' : dphRezim() === '21' ? 'Vč. 21 % DPH, ' : 'Vč. 12 % DPH, ') + 'montáže na klíč a odvozu starých dveří. ' +
      (state.trip && state.trip.km != null ? '' : 'Doprava do 40 km zdarma, přesně ji spočítáme podle adresy montáže.') +
      (m.masonry ? ' Případné zednické práce upřesníme podle stavu zdi.' : ' Bez příplatku za cihlu a zapuštěnou zárubeň.');
    sumExtra();
  }
  /* Souhrn vpravo (jen objednavka-nova.html, 15. 12. 2026 – přání Zdeňka): výrazně strana (podle pantů, 1. slovo otevírání) a šířka 80 / 90,
     co se zaměřilo (z kartotéky) a malé fotky od zákazníka z boxu Fotky z poptávky. Nic se tím netiskne ani neposílá. */
  function stranaOt(v) { v = String(v || ''); var s = /^\s*lev/i.test(v) ? 'L' : /^\s*prav/i.test(v) ? 'P' : ''; return s ? s + (/\bven\b/i.test(v) ? 'ven' : 'dovnitř') : ''; }
  function sumExtra() {
    var kb = $('#sumKey'); if (!kb) return;
    var m = MODELS[state.model]; if (!m) { kb.hidden = true; $('#sumZam').hidden = true; $('#sumFoto').hidden = true; return; }
    var ot = val('otevirani'), si = val('sire'), st = stranaOt(ot);
    var smer = ot ? ot.replace(/^\s*(levé|pravé)\s*/i, '').replace(/[()]/g, '').replace(/\s+klika/, ' · klika') : '';
    kb.hidden = false;
    kb.innerHTML = '<div class="pq-key-row"><span class="pq-key' + (st ? '' : ' pq-key-chybi') + '"><small>Strana</small>' + (st ? (st[0] === 'L' ? 'LEVÉ' : 'PRAVÉ') : 'nevybráno') + '</span>' +
      '<span class="pq-key' + (si && si !== 'Nevím' ? '' : ' pq-key-chybi') + '"><small>Šířka</small>' + (si ? (si === 'Nevím' ? 'nevím' : esc(si) + ' cm') : 'nevybráno') + '</span></div>' +
      (smer ? '<div class="pq-key-smer">' + esc(smer) + '</div>' : '');
    var zb = $('#sumZam'), z = state.zam;
    if (z && typeof z === 'object') {
      var o = Array.isArray(z.o) ? z.o : [], h = '<div class="pq-zam-h">📐 Zaměřeno' + (z.k ? ' <small>' + esc(z.k) + '</small>' : '') + '</div>';
      o.forEach(function (x) { h += '<div class="pq-zam-l">' + esc(x && x.t || '') + '</div>'; });
      if (z.x) h += '<div class="pq-zam-m">' + esc(z.x) + '</div>';
      if (z.p) h += '<div class="pq-zam-m"><i>' + esc(z.p) + '</i></div>';
      var zo = o.map(function (x) { return stranaOt(x && x.ot); }).filter(Boolean);
      if (st && zo.length && zo.indexOf(st) < 0) h += '<div class="pq-zam-w">⚠ Otevírání v objednávce nesedí se zaměřením – zkontroluj stranu.</div>';
      zb.className = 'pq-sum-zam'; zb.innerHTML = h; zb.hidden = false;
    } else if (z === 0) { zb.className = 'pq-sum-zam pq-zam-ne'; zb.innerHTML = '📐 Zaměření: <b>nezaměřeno</b> <small>(v kartotéce není zapsané)</small>'; zb.hidden = false; }
    else { zb.hidden = true; zb.innerHTML = ''; }
    var fb = $('#sumFoto'), fh = '';
    [['fotka_dveri', 'Dveře od zákazníka'], ['fotka_zarubne', 'Zárubeň']].forEach(function (p) {
      var img = state.photos[p[0]] && $('.pq-photo[data-photo="' + p[0] + '"] img');
      if (img && img.src) fh += '<button type="button" class="pq-sum-foto" data-src="' + esc(img.src) + '" title="' + p[1] + ' – zvětšit"><img src="' + esc(img.src) + '" alt="' + p[1] + '"><span>' + p[1] + '</span></button>';
    });
    fb.innerHTML = fh; fb.hidden = !fh;
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.pq-sum-foto'); if (!b) return;
    var ov = document.createElement('div'); ov.className = 'pq-foto-ov'; ov.innerHTML = '<img src="' + esc(b.getAttribute('data-src')) + '" alt=""><span>✕</span>';
    var zav = function () { ov.remove(); document.removeEventListener('keydown', klav); }, klav = function (k) { if (k.key === 'Escape') zav(); };
    ov.addEventListener('click', zav); document.addEventListener('keydown', klav); document.body.appendChild(ov);
  });

  /* ── kroky a validace ── */
  function required1() {
    var m = MODELS[state.model]; var need = ['model'];
    if (m) { need.push('odstin', 'kovani', 'otevirani', 'sire', 'zaruka'); if (m.frames) need.push('zarubne'); if (m.peep) need.push('kukatko'); if (m.locks) need.push('vlozky'); }
    return need;
  }
  function markBlock(name, bad) {
    var input = form.querySelector('input[name="' + name + '"]') || $('#pqModels');
    var block = input.closest('.pq-block'); if (!block) return;
    block.classList.toggle('pq-err', bad);
    var t = $('.pq-errtxt', block);
    if (bad && !t) { t = document.createElement('div'); t.className = 'pq-errtxt'; t.textContent = 'Vyberte prosím jednu možnost.'; block.appendChild(t); }
    if (!bad && t) t.remove();
  }
  function validate(step) {
    var first = null;
    if (step === 1) {
      required1().forEach(function (n) { var bad = !val(n); markBlock(n, bad); if (bad && !first) first = (form.querySelector('input[name="' + n + '"]') || $('#pqModels')).closest('.pq-block'); });
      if (state.ackNeeded) { var ack = $('#poAck'), lab = $('#poAckLab'), bad = !ack || !ack.checked; if (lab) lab.style.color = bad ? '#c0392b' : ''; if (bad && !first) first = $('#poLoaded'); }
    }
    if (step === 2) {
      var bill = val('fakturace');
      $$('[data-step="2"] input').forEach(function (i) {
        var req = i.required || (i.hasAttribute('data-req') && bill !== BILLING[0]) || (i.hasAttribute('data-req-firma') && bill === BILLING[2]);
        var bad = (req && !i.value.trim()) || (i.value.trim() && !i.checkValidity());
        if (i.type === 'radio' || i.type === 'checkbox') bad = false;
        i.classList.toggle('bad', bad);
        if (bad && !first) first = i;
      });
      if (form.patro.value === '') { form.patro.classList.add('bad'); first = first || form.patro; }
      if (+form.patro.value > 0) { var bv = !val('vytah'); markBlock('vytah', bv); if (bv && !first) first = $('#pqLift'); }
      var tel = form.telefon.value.replace(/\D/g, '');
      if (form.telefon.value && tel.length < 9) { form.telefon.classList.add('bad'); first = first || form.telefon; }
    }
    if (step === 3 && OBJ) {
      ['obj_cislo'].forEach(function (n) { var i = form.elements[n]; var bad = !i.value.trim(); i.classList.toggle('bad', bad); if (bad && !first) first = i; });
      var bp = !VYBER && !val('prodavac'); markBlock('prodavac', bp); if (bp && !first) first = $('#poSeller');
      var m3 = MODELS[state.model];
      if (m3.order.frame.length > 1) { var bf = !val('tl_zarubne'); markBlock('tl_zarubne', bf); if (bf && !first) first = $('#poFrame'); }
      (m3.order.extras || []).forEach(function (x) { if (x.type === 'choice') { var bc = !val('x_' + x.id); markBlock('x_' + x.id, bc); if (bc && !first) first = $('#poExtras'); } });
    }
    if (first) { first.scrollIntoView({ behavior: 'smooth', block: 'center' }); if (first.focus && first.tagName === 'INPUT') setTimeout(function () { first.focus({ preventScroll: true }); }, 350); }
    return !first;
  }
  /* výběr dveří pro nabídku: pošle zvolenou konfiguraci (název, popis s příplatky, cenu) stránce nabídky */
  function pickToParent() {
    var d = collect(), r = calc();
    var popis = r.lines.filter(function (l) { return l[0] !== 'Barva'; }).map(function (l) { return l[0] + ': ' + l[1] + (l[2] ? ' (+' + kc(l[2]) + ')' : (l[3] ? ' (' + l[3] + ')' : '')); });
    popis = popis.filter(function (x) { return !/^Záruka: Ne/.test(x); });
    if (d.otevirani) popis.push('Otevírání: ' + d.otevirani);
    if (d.tl_zarubne) popis.push('Tloušťka zárubně: ' + d.tl_zarubne);
    var cfg = {}; ['model_kod', 'odstin', 'zarubne', 'kovani', 'kukatko', 'vlozky', 'otevirani', 'sire', 'zaruka', 'tedee', 'tl_zarubne'].forEach(function (k) { if (d[k]) cfg[k] = d[k]; });
    var mm = MODELS[state.model], shi = '';
    mm.shades.forEach(function (s0) { if (s0[0] === d.odstin) shi = s0[1]; });
    var spec = r.lines.map(function (l) { return [l[0], l[1], l[2] || 0, l[3] || '']; });
    if (d.otevirani) spec.push(['Otevírání', d.otevirani, 0, '']);
    if (d.tl_zarubne) spec.push(['Tloušťka zárubně', d.tl_zarubne, 0, '']);
    (window.parent || window).postMessage({ bdPick: { model_kod: d.model_kod, odstin: d.odstin, nazev: d.model + (d.odstin ? ' – ' + d.odstin : ''), popis: popis.join('; '), cena: r.total, cfg: cfg, img: mm.img, shadeImg: shi, spec: spec } }, location.origin);
  }
  function go(step) {
    state.step = step;
    $$('.pq-step').forEach(function (s) { s.hidden = +s.getAttribute('data-step') !== step; });
    $$('[data-step-ind]').forEach(function (li) { var n = +li.getAttribute('data-step-ind'); li.classList.toggle('on', n === step); li.classList.toggle('done', n < step); });
    if (step === 4) { buildReview(); if (window.PoptavkaPDF) { window.PoptavkaPDF.prepare(); if (OBJ && window.PoptavkaPDF.preparePL) window.PoptavkaPDF.preparePL(); } }
    var top = $('.pq-steps').getBoundingClientRect().top + window.scrollY - 90;
    window.scrollTo({ top: top, behavior: 'smooth' });
  }

  function collect() {
    var m = MODELS[state.model], r = calc(), f = form;
    var d = {
      verze: 1, cislo: state.ref, odeslano: new Date().toISOString(), zdroj: 'web-poptavka-dvere',
      model: m.name, model_kod: state.model,
      odstin: val('odstin'), zarubne: val('zarubne'), kovani: val('kovani'), kukatko: val('kukatko'), vlozky: val('vlozky'),
      otevirani: val('otevirani'), sire: val('sire'), zaruka: val('zaruka'), tedee: val('tedee'), zaloha_platba: val('zaloha_platba'),
      cena_zaklad: m.price, cena_celkem: r.total, polozky: r.lines.map(function (l) { return { co: l[0], volba: l[1], priplatek: l[2], info: l[3] || '' }; }),
      jmeno: fv('jmeno'), prijmeni: fv('prijmeni'), telefon: fv('telefon'), email: fv('email'),
      ulice: fv('ulice'), mesto: fv('mesto'), psc: fv('psc'),
      patro: f.patro.value === '' ? null : +f.patro.value, vytah: +f.patro.value > 0 ? val('vytah') : '',
      doprava_km: state.trip ? state.trip.km : null, doprava_cena: state.trip && state.trip.km != null ? state.trip.fee : null,
      souradnice: state.addr ? [state.addr.lon, state.addr.lat] : null, adresa_overena: !!(state.addr && state.addr.picked),
      fakturace: val('fakturace'), fak_jmeno: fv('fak_jmeno'), fak_adresa: fv('fak_adresa'), ic: fv('ic'), dic: fv('dic'), platce_dph: !!(f.platce_dph && f.platce_dph.checked),
      dph_rezim: r.rezim, dph_sazba: r.sazba, cena_bez_dph: r.bez_dph, dph_kc: r.dph, ares_overeno: ($('#pqBillingFields') && $('#pqBillingFields').getAttribute('data-ares-overeno')) || '',
      zed: val('zed'), vyska_cm: fv('vyska_cm'), poznamka: fv('poznamka'),
      fotky: Object.keys(state.photos)
    };
    if (OBJ) {
      d.zdroj = 'web-objednavka'; d.typ = 'objednavka';
      d.z_poptavky = state.fromRef || '';
      d.predani_token = (function () { var b = new Uint8Array(12); (window.crypto || window.msCrypto).getRandomValues(b); return Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); })(); d.zakaznik_token = (function () { var b = new Uint8Array(12); (window.crypto || window.msCrypto).getRandomValues(b); return Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); })(); /* tajný kód pro QR „Moje dveře“ (záruka, servis) pro zákazníka */
      /* tajný kód pro QR „předání díla“ na předávacím listu (vpravo dole) */
      d.obj_cislo = fv('obj_cislo'); d.obj_datum = fv('obj_datum'); d.prodavac = val('prodavac');
      d.op = fv('op'); d.zvonek = fv('zvonek'); d.tl_zarubne = val('tl_zarubne') || (m.order.frame.length === 1 ? m.order.frame[0] : '');
      d.tl_zdi = fv('tl_zdi'); d.termin = fv('termin'); d.termin_datum = fv('termin_datum'); d.interni = fv('interni');
      d.zaloha_label = zalohaLabel(); d.zaloha = zaloha(); d.doplatek = Math.max(0, r.total - d.zaloha);
      if (icoOdber()) { d.ico_odber = true; d.zaloha_proc = icoProc(); }
      else if (icoRez()) d.ico_platba = 'rezervace';   /* IČO, ale jen rezervace 10 000 Kč + doplatek hotově (15. 12. 2026) */
      d.zaloha_platba = val('zaloha_platba') === 'hotove' ? 'hotove' : 'prevod';   /* jak zákazník zaplatí – NE že už zaplatil */
      d.cena_zakladni_bezna = m.regular || m.price;
      if (window.BDKupon) { var kup = window.BDKupon.data(); if (kup) d.kupon = kup; }   /* slevový kupon / dárkový poukaz (poukaz/kupon-objednavka.js), sleva je v řádku Sleva */
    }
    return d;
  }

  function reviewRows(d) {
    var rows = [
      ['Dveře', d.model, 1], ['Barva', d.odstin, 1], ['Zárubeň', d.zarubne, 1], ['Kování', d.kovani, 1], ['Kukátko', d.kukatko, 1], ['Vložky', d.vlozky, 1],
      ['Otevírání', d.otevirani, 1], ['Šířka', d.sire && d.sire !== 'Nevím' ? d.sire + ' cm' : d.sire, 1], ['Záruka', d.zaruka, 1], ['Platba zálohy', d.zaloha_platba === 'hotove' ? 'hotově na prodejně' : (d.zaloha_platba === 'prevod' ? 'převodem / QR kódem' : ''), 1],
      ['Orientační cena', kc(d.cena_celkem) + ' vč. DPH a montáže', 1],
      ['Jméno', d.jmeno + ' ' + d.prijmeni, 2], ['Telefon', d.telefon, 2], ['E-mail', d.email, 2],
      ['Adresa montáže', [d.ulice, d.psc, d.mesto].filter(Boolean).join(', '), 2],
      ['Patro', d.patro == null ? '' : (d.patro === 0 ? 'přízemí' : d.patro + '. patro, ' + (d.vytah === 'Ano' ? 's výtahem' : 'bez výtahu')), 2],
      ['Doprava', d.doprava_km != null ? String(d.doprava_km).replace('.', ',') + ' km – ' + (d.doprava_cena == null ? 'upřesníme' : d.doprava_cena ? kc(d.doprava_cena) : 'zdarma') : 'upřesníme', 2],
      ['Fakturace', d.fakturace, 2]
    ];
    if (d.fakturace !== BILLING[0]) { rows.push(['Objednatel', d.fak_jmeno, 2], ['Fakturační adresa', d.fak_adresa, 2]); if (d.ic) rows.push(['IČ', d.ic + (d.dic ? ', DIČ ' + d.dic : '') + (d.platce_dph ? ', plátce DPH' : ''), 2]); }
    if (OBJ) {
      rows[10] = ['Cena celkem', kc(d.cena_celkem) + ' ' + dphText(d.dph_rezim) + ' a montáže' + (d.dph_rezim === 'pdp' ? '' : ' (základ ' + kc(d.cena_bez_dph) + ', DPH ' + kc(d.dph_kc) + ')'), 1];
      rows.splice(11, 0, ['Záloha / doplatek', kc(d.zaloha) + (d.ico_odber ? ' (' + (d.zaloha_proc || 70) + ' %)' : '') + ' / ' + kc(d.doplatek) + ' ' + doplatekTxt(d), 1]);
      (d.polozky || []).forEach(function (p) { if (p.co === 'Sleva' && p.priplatek < 0) rows.splice(12, 0, ['Sleva', (p.volba ? p.volba + ': ' : '') + '− ' + kc(-p.priplatek) + ' (už odečteno z ceny)', 1]); });   /* i sleva z kuponu / poukazu – vidí ji zákazník v e-mailu i prodejce v rekapitulaci */
      rows.push(['Číslo OP', d.op, 2], ['Zvonek', d.zvonek, 2]);
      rows.push(['Číslo objednávky', d.obj_cislo, 3], ['Datum', d.obj_datum ? new Date(d.obj_datum).toLocaleDateString('cs-CZ') : '', 3], ['Prodavač', d.prodavac, 3],
        ['Tloušťka zárubně', d.tl_zarubne, 3], ['Zeď', [d.zed, d.tl_zdi ? d.tl_zdi + ' cm' : ''].filter(Boolean).join(', '), 3],
        ['Termín montáže', [d.termin_datum ? new Date(d.termin_datum).toLocaleDateString('cs-CZ') : '', d.termin].filter(Boolean).join(' · '), 3], ['Poznámka pro zákazníka', d.poznamka, 3], ['Interní poznámka', d.interni, 3], ['Z poptávky', d.z_poptavky, 3]);
    } else
    rows.push(['Zeď', d.zed, 3], ['Výška k nadpraží', d.vyska_cm ? d.vyska_cm + ' cm' : '', 3], ['Fotky', d.fotky.length ? d.fotky.length + ' ks' : '', 3], ['Poznámka', d.poznamka, 3]);
    if (!OBJ && d.fakturace === BILLING[2]) rows.push(['Platební podmínky (IČO)', window.BDPlatba && window.BDPlatba.icoPodminky ? window.BDPlatba.icoPodminky() : 'Objednávka na IČO: záloha 70 % z ceny zakázky, doplatek hotově při předání, nebo na účtu nejpozději den před montáží.', 2]);
    return rows.filter(function (r) { return r[1]; });
  }

  function buildReview() {
    var d = collect(), html = '', last = 0;
    reviewRows(d).forEach(function (r) {
      if (r[2] !== last && last) html += '<button type="button" class="edit" data-goto="' + last + '">Upravit ✎</button>';
      last = r[2];
      html += '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd>';
    });
    html += '<button type="button" class="edit" data-goto="' + last + '">Upravit ✎</button>';
    $('#pqReview').innerHTML = html;
  }

  /* ── fotky: zmenšení v prohlížeči (max 1600 px, JPEG) ── */
  function shrink(file) {
    return new Promise(function (resolve) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var s = Math.min(1, 1600 / Math.max(img.width, img.height));
        var cv = document.createElement('canvas'); cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        cv.toBlob(function (b) { resolve(b && b.size < file.size ? b : file); }, 'image/jpeg', 0.82);
      };
      img.onerror = function () { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    });
  }
  /* malý náhled (max 200 px) do odkazu „Vytvořit objednávku“ */
  function thumb(blob) {
    return new Promise(function (resolve) {
      var img = new Image(), url = URL.createObjectURL(blob);
      img.onload = function () {
        var sc = Math.min(1, 200 / Math.max(img.width, img.height));
        var cv = document.createElement('canvas'); cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
        try { resolve(cv.toDataURL('image/jpeg', 0.55).split(',')[1].replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')); } catch (e) { resolve(''); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); resolve(''); };
      img.src = url;
    });
  }
  function showPhoto(box, blob) { var pv = $('img', box); pv.src = URL.createObjectURL(blob); pv.hidden = false; box.classList.add('has'); sumExtra(); }
  $$('.pq-photo').forEach(function (box) {
    var input = $('input', box), name = box.getAttribute('data-photo');
    input.addEventListener('change', function () {
      var f = input.files && input.files[0]; if (!f) return;
      shrink(f).then(function (b) {
        state.photos[name] = b; showPhoto(box, b);
        if (!OBJ) thumb(b).then(function (t) { if (t) state.thumbs[name] = t; });
      });
    });
  });

  /* ── odeslání ── */
  function makeRef() {
    var t = new Date(), p = function (n) { return String(n).padStart(2, '0'); };
    return 'W' + t.getFullYear() + p(t.getMonth() + 1) + p(t.getDate()) + '-' + p(t.getHours()) + p(t.getMinutes()) + '-' + Math.random().toString(36).slice(2, 5).toUpperCase();
  }
  function fields(d) {
    var f = [
      ['_subject', 'Poptávka dveří ' + d.cislo + ' – ' + d.model + ' – ' + d.prijmeni + ', ' + d.mesto],
      ['_template', 'table'], ['_captcha', 'false'], ['_cc', CC], ['_honey', form._honey.value]
    ];
    if (d.email) f.push(['_replyto', d.email]);
    f.push(['Číslo poptávky', d.cislo]);
    reviewRows(d).forEach(function (r) { f.push([r[0], r[1]]); });
    if (!OBJ) f.push(['Vytvořit objednávku', orderLink(d)]);
    f.push(['Odesláno', new Date(d.odeslano).toLocaleString('cs-CZ')], ['data_json', JSON.stringify(d)]);
    return f;
  }
  /* data poptávky v odkazu (za #, na server se neposílají) → objednavka-nova.html si je načte */
  var LINK_KEYS = ['cislo', 'model_kod', 'odstin', 'zarubne', 'kovani', 'kukatko', 'vlozky', 'otevirani', 'sire', 'zaruka', 'tedee', 'zaloha_platba', 'jmeno', 'prijmeni', 'telefon', 'email',
    'ulice', 'mesto', 'psc', 'patro', 'vytah', 'doprava_km', 'doprava_cena', 'souradnice', 'fakturace', 'fak_jmeno', 'fak_adresa', 'ic', 'platce_dph', 'zed', 'vyska_cm', 'poznamka'];
  function b64u(str) { var b = new TextEncoder().encode(str), s2 = ''; for (var i = 0; i < b.length; i++) s2 += String.fromCharCode(b[i]); return btoa(s2).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64u(t) { t = t.replace(/-/g, '+').replace(/_/g, '/'); while (t.length % 4) t += '='; var bin = atob(t), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new TextDecoder().decode(u); }
  function orderLink(d) {
    var o = {}; LINK_KEYS.forEach(function (k) { if (d[k] !== '' && d[k] != null && d[k] !== false) o[k] = d[k]; });
    var url = new URL('objednavka-nova.html', location.href).href + '#d=' + b64u(JSON.stringify(o));
    // náhledy fotek až za daty – kdyby e-mail dlouhý odkaz zkrátil, data poptávky zůstanou celá
    var th = Object.keys(state.thumbs).map(function (k) { return k + '.' + state.thumbs[k]; });
    if (th.length && (url.length + th.join('~').length) < 24000) url += '&f=' + th.join('~');
    return url;
  }
  /* odeslání na vlastní server (formulare.dvere.app) – přílohy jdou jako skutečné soubory.
     typ určuje adresáty na serveru: poptavka | objednavka_interni | objednavka_zakaznik */
  var canFiles = true;
  function pickField(list, key) { var r = ''; list.forEach(function (x) { if (x[0] === key) r = x[1]; }); return r; }
  function sendFields(typ, fieldList, files, ref, extra) {
    var o = { typ: typ, predmet: pickField(fieldList, '_subject'), telo: BDForm.bodyFromFields(fieldList), reply_to: pickField(fieldList, '_replyto'),
      cislo: ref, data_json: pickField(fieldList, 'data_json'), honey: pickField(fieldList, '_honey'), files: files || [] };
    for (var k in (extra || {})) o[k] = extra[k];
    return BDForm.send(o);
  }
  function sendAjax(d) { return sendFields('poptavka', fields(d), [], d.cislo); }
  function sendClassic(d, files) { return sendFields('poptavka', fields(d), files, d.cislo); }
  function pdfExtra(d) {
    var m = MODELS[state.model], sh = null;
    m.shades.forEach(function (s) { if (s[0] === d.odstin) sh = s[1]; });
    return { modelImg: m.img, shadeImg: sh, photos: state.photos,
      priceNote: m.masonry ? 'Případné zednické práce podle stavu zdi nejsou v ceně.' : 'Bez příplatku za cihlu a zapuštěnou zárubeň.' };
  }

  /* objednávka: 1) interní e-mail nám (data_json, interní poznámka), 2) e-mail s PDF nám + kopie zákazníkovi */
  function customerFields(d) {
    var f = [
      ['_subject', 'Objednávka ' + d.obj_cislo + ' – bezpečnostní dveře ' + d.model + ' – Bezpečné dveře'],
      ['_template', 'table'], ['_captcha', 'false'],
      ['_cc', [CC_OBJ, d.email].filter(Boolean).join(',')], ['_replyto', CC]
    ];
    f.push(['Dobrý den', 'děkujeme za objednávku. V příloze posíláme objednávku v PDF. S dotazy se obracejte na ' + CC + ' nebo +420 725 559 235.']);
    f.push(['Příjmení', d.prijmeni || '']);   /* jen pro oslovení ve vtipu v HTML e-mailu (NAS lib/mail-html.php), v e-mailu se nezobrazuje */
    if (d.zaloha > 0 && window.BDPlatba && window.BDPlatba.hotove && window.BDPlatba.hotove(d)) { f.push(['Platba ' + (d.zaloha_label || 'zálohy').toLowerCase(), kc(d.zaloha) + ' – ' + window.BDPlatba.hotoveText(d)]); f.push(['Důležité', window.BDPlatba.podminkaHotove(d.zaloha_label)]); }
    else if (d.zaloha > 0 && window.BDPlatba) { var pi = window.BDPlatba.info(d.obj_cislo, d.zaloha); f.push(['Platba ' + (d.zaloha_label || 'zálohy').toLowerCase(), kc(d.zaloha) + ' – účet ' + pi.ucet + (pi.vs ? ', variabilní symbol ' + pi.vs : '') + '. QR kód a údaje k platbě: ' + pi.odkaz]); f.push(['Důležité', window.BDPlatba.podminka(d.zaloha_label)]); }
    if (d.zakaznik_token && window.BDPlatba && window.BDPlatba.mojeUrl) f.push(['Moje dveře – záruka a servis', window.BDPlatba.mojeUrl(d.zakaznik_token)]);
    /* bonus: aplikace Moje dveře v ceně (od 1. 11. 2026; náhled: localStorage bd-bonus = 1) */
    (function () { var on = Date.now() >= new Date('2026-10-25T00:00:00+01:00').getTime(); try { if (localStorage.getItem('bd-bonus') === '1') on = true; } catch (e) {} if (on) f.push(['Aplikace Moje dveře v ceně', 'K Vašim dveřím patří zdarma aplikace Moje dveře: přehled dveří a záruky, návod na údržbu a vlastní servis, hlášení závady a připomínka roční kontroly. Podrobnosti: ' + new URL('moje-dvere.html', location.href).href]); })();
    reviewRows(d).forEach(function (r) { if (['Interní poznámka', 'Z poptávky', 'Číslo OP'].indexOf(r[0]) < 0 && r[2] !== 'x') f.push([r[0], r[1]]); });
    return f;
  }
  function submitOrder() {
    var msg = $('#pqMsg'), btn = $('#pqSubmit');
    btn.disabled = true; btn.textContent = 'Připravuji PDF…';
    var d = collect(), pdf = null, plist = null, voucher = null, custOk = true;
    d.odeslano = new Date().toISOString(); d.cislo = d.obj_cislo;
    var px = pdfExtra(d);
    if (podpisUI && podpisUI.rezim() === 'displej') {   /* podpis na displeji: obrázek jen do PDF, do dat režim a čas */
      px.podpisZak = podpisUI.zakaznik(); px.podpisZhot = podpisUI.zhotovitel(); px.podpisCas = new Date().toLocaleString('cs-CZ');
      d.podpis_rezim = 'displej'; d.podpis_cas = px.podpisCas;
    } else if (podpisUI) d.podpis_rezim = 'papir';
    var P = window.PoptavkaPDF;
    var pdfP = P ? P.buildOrder(d, px).catch(function () { return null; }) : Promise.resolve(null);
    var plP = P && P.buildHandover ? P.buildHandover(d).catch(function () { return null; }) : Promise.resolve(null);
    var vP = P && P.buildVoucher ? P.buildVoucher(d).catch(function () { return null; }) : Promise.resolve(null);
    Promise.all([pdfP, plP, vP]).then(function (res) {
      pdf = res[0]; plist = res[1]; voucher = res[2]; btn.textContent = 'Odesílám…';
      var internal = [['_subject', 'Objednávka ' + d.obj_cislo + ' (interní) – ' + d.model + ' – ' + d.prijmeni + ', ' + d.mesto], ['_template', 'table'], ['_captcha', 'false'], ['_cc', CC_OBJ],
        ['Číslo objednávky', d.obj_cislo], ['Prodavač', d.prodavac], ['Z poptávky', d.z_poptavky || '–'], ['Číslo OP', d.op || '–'], ['Interní poznámka', d.interni || '–'],
        ['Cena celkem', kc(d.cena_celkem) + ' ' + dphText(d.dph_rezim)], ['DPH (pro účetnictví)', d.dph_rezim === 'pdp' ? 'přenesená daňová povinnost, základ ' + kc(d.cena_bez_dph) : d.dph_sazba + ' %, základ ' + kc(d.cena_bez_dph) + ', DPH ' + kc(d.dph_kc)], ['Záloha / doplatek', kc(d.zaloha) + ' / ' + kc(d.doplatek)],
        ['Předávací list', plist ? 'v příloze – předvyplněný, jen pro prodejce' : 'nepodařilo se vytvořit – použijte prázdný z panelu'],
        ['Voucher Doporuč a získej', voucher ? 'poslán zákazníkovi s objednávkou' + (P.voucherSkrtnout && P.voucherSkrtnout(d) ? ' (3. voucher přeškrtnutý – čerpán slevový kupon)' : '') : '–'], ['data_json', JSON.stringify(d)]];
      // předávací list jen prodejcům (interní e-mail), zákazník ho nedostane; voucher jde jen zákazníkovi
      var intFiles = []; if (pdf) intFiles.push({ name: 'objednavka_pdf', file: 'Objednavka-' + d.obj_cislo + '.pdf', blob: pdf }); /* PDF objednávky se uloží i do kartotéky */ if (plist) intFiles.push({ name: 'predavaci_list_pdf', file: 'Predavaci-list-' + d.obj_cislo + '.pdf', blob: plist });
      var ix = d.email ? { reply_to: d.email } : {};
      if (intFiles.length) return sendFields('objednavka_interni', internal, intFiles, d.obj_cislo, ix)
        .catch(function () { return sendFields('objednavka_interni', internal, [], d.obj_cislo, ix); });
      return sendFields('objednavka_interni', internal, [], d.obj_cislo, ix);
    }).then(function () {
      var files = pdf ? [{ name: 'objednavka_pdf', file: 'Objednavka-' + d.obj_cislo + '.pdf', blob: pdf }] : [];
      if (voucher) files.push({ name: 'voucher_doporuc_a_ziskej_pdf', file: 'Voucher-Doporuc-a-ziskej.pdf', blob: voucher });
      var cf = customerFields(d);
      var vSkrt = !!(voucher && P.voucherSkrtnout && P.voucherSkrtnout(d));
      if (voucher) cf.push(['Doporuč a získej', (vSkrt ? 'V příloze posíláme 2 platné vouchery na slevu 1 000 Kč pro vaše známé na dveře PREMIUM 60 (třetí je přeškrtnutý, protože v této objednávce už byla čerpána sleva ze slevového kuponu).' : 'V příloze posíláme vouchery na slevu 1 000 Kč pro vaše známé na dveře PREMIUM 60.') + ' Za každé úspěšné doporučení dostanete po montáži 1 500 Kč (nejvýše za 3 doporučení). Pravidla: www.bezpecne-dvere.cz']);
      // zákazníkovi jde e-mail jen s jeho adresou; bez e-mailu dostane objednávku s PDF jen obchod
      var ctyp = d.email ? 'objednavka_zakaznik' : 'objednavka_interni', cx = d.email ? { email_zakaznik: d.email, prodavac: d.prodavac } : {};
      if (!files.length) { custOk = true; return sendFields(ctyp, cf, [], d.obj_cislo, cx); }
      return sendFields(ctyp, cf, files, d.obj_cislo, cx).catch(function () { custOk = false; return sendFields(ctyp, cf, [], d.obj_cislo, cx); });
    }).then(function () {
      kHotovo(d.obj_cislo);
      $('#doneRef').textContent = d.obj_cislo;
      if (d.kupon && window.BDKupon) window.BDKupon.uplatnit(d);   /* označí kupon jako uplatněný na NAS */
      var w = $('#doneWarn');
      if (!d.email) { w.innerHTML = 'Zákazník nemá vyplněný e-mail – objednávka odešla jen vám. PDF si stáhněte a předejte mu ho.'; w.hidden = false; }
      else if (!custOk) { w.innerHTML = 'E-mail odešel, ale bez přiloženého PDF. Stáhněte si PDF a pošlete ho zákazníkovi tlačítkem „Poslat zákazníkovi“.'; w.hidden = false; }
      if (pdf) {
        var url = URL.createObjectURL(pdf), a = $('#donePdf'); a.href = url; a.download = 'Objednavka-' + d.obj_cislo + '.pdf'; a.hidden = false;
        var pr = $('#donePrint'); if (pr) { pr.hidden = false; pr.onclick = function () { var wnd = window.open(url, '_blank'); if (wnd) wnd.focus(); }; }
        var sh = $('#doneShare'); if (sh) { sh.hidden = false; sh.onclick = function () { shareToCustomer(d, pdf); }; }
      }
      if (voucher) { var vl = $('#doneVoucher'); if (vl) { vl.href = URL.createObjectURL(voucher); vl.download = 'Voucher-Doporuc-a-ziskej-' + d.obj_cislo + '.pdf'; vl.hidden = false; } }
      if (plist) { var hl = $('#doneHandover'); if (hl) { hl.href = URL.createObjectURL(plist); hl.download = 'Predavaci-list-' + d.obj_cislo + '.pdf'; hl.hidden = false; } }
      if (d.zaloha > 0 && window.BDPlatba && $('#donePay') && window.BDPlatba.hotove && window.BDPlatba.hotove(d)) {
        var zlh = (d.zaloha_label || 'zálohy').toLowerCase(); $('#donePayLabel').textContent = zlh === 'záloha' ? 'zálohy' : zlh;
        $('#donePayQr').innerHTML = ''; $('#donePayCopy').hidden = true;
        $('#donePayTxt').innerHTML = '<b>' + kc(d.zaloha) + '</b> · ' + esc(window.BDPlatba.hotoveText(d)) + '<br><small style="display:block;margin-top:.5rem;color:#7c2d0c">Přijetí peněz zaevidujte v kartotéce až ve chvíli, kdy je zákazník opravdu zaplatí.</small>';
        $('#donePay').hidden = false;
      } else if (d.zaloha > 0 && window.BDPlatba && $('#donePay')) {
        try {
          var pi2 = window.BDPlatba.info(d.obj_cislo, d.zaloha), box = $('#donePayQr'); box.innerHTML = '';
          var cv = window.BDPlatba.canvas(pi2.spd, 360); cv.style.cssText = 'display:block;margin:0 auto;width:min(300px,100%);max-width:100%;height:auto;image-rendering:pixelated'; box.appendChild(cv);
          var zl = (d.zaloha_label || 'zálohy').toLowerCase(); $('#donePayLabel').textContent = zl === 'záloha' ? 'zálohy' : zl;
          $('#donePayTxt').innerHTML = '<b>' + kc(d.zaloha) + '</b> · účet ' + pi2.ucet + (pi2.vs ? ' · VS ' + pi2.vs : '') + '<br><small style="display:block;margin-top:.5rem;color:#7c2d0c">' + window.BDPlatba.podminka(d.zaloha_label) + '</small>';
          $('#donePayCopy').onclick = function () { var b = this, t = pi2.odkaz; (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { b.textContent = 'Zkopírováno'; }, function () { window.prompt('Odkaz na platbu:', t); }); };
          $('#donePay').hidden = false;
        } catch (e) {}
      }
      $('.pq-layout').hidden = true; $('.pq-steps').hidden = true; $('#pqDone').hidden = false;
      window.scrollTo({ top: $('.pq-wrap').offsetTop - 80, behavior: 'smooth' });
    }).catch(function () {
      msg.innerHTML = 'Odeslání se nepodařilo – zkontrolujte připojení a zkuste to znovu. PDF si můžete stáhnout tlačítkem níže.'; msg.hidden = false;
      btn.disabled = false; btn.textContent = 'Potvrdit a odeslat objednávku';
    });
  }
  function shareToCustomer(d, pdf) {
    var file = new File([pdf], 'Objednavka-' + d.obj_cislo + '.pdf', { type: 'application/pdf' });
    var text = 'Dobrý den, v příloze posíláme objednávku ' + d.obj_cislo + ' (bezpečnostní dveře ' + d.model + '). S pozdravem, Bezpečné dveře, +420 725 559 235';
    if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: 'Objednávka ' + d.obj_cislo, text: text }).catch(function () {}); return; }
    var a = document.createElement('a'); a.href = URL.createObjectURL(pdf); a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
    location.href = 'mailto:' + encodeURIComponent(d.email || '') + '?subject=' + encodeURIComponent('Objednávka ' + d.obj_cislo + ' – Bezpečné dveře') + '&body=' + encodeURIComponent(text + '\n\n(PDF se stáhlo do počítače – přiložte ho prosím k e-mailu.)');
  }

  /* podpis objednávky: na papíře (tisk) nebo na displeji (BDPodpis, podpis se vloží do PDF) */
  var podpisUI = (OBJ && window.BDPodpis && $('#pqConsent')) ? window.BDPodpis.volba($('#pqConsent').closest('label') || $('#pqConsent'), { nadpis: 'Podpis objednávky',
    papirText: 'Objednávka odejde e-mailem, PDF vytisknete a zákazník ji podepíše na papíře.',
    displejText: 'Zákazník se podepíše prstem do pole níže. Podpis se vloží do PDF objednávky, které odejde jemu i vám.',
    zakaznik: 'Podpis zákazníka (objednatel)', zhotovitel: 'Podpis za zhotovitele (nepovinné)' }) : null;
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var msg = $('#pqMsg'); msg.hidden = true;
    if (OBJ) { if (!$('#pqConsent').checked) { msg.innerHTML = 'Potvrďte prosím, že objednávka je zkontrolovaná.'; msg.hidden = false; return; }
      var pe = podpisUI ? podpisUI.chyba() : ''; if (pe) { msg.textContent = pe; msg.hidden = false; return; }
      submitOrder(); return; }
    if (!$('#pqConsent').checked) { msg.innerHTML = 'Pro odeslání prosím potvrďte souhlas se zpracováním osobních údajů.'; msg.hidden = false; return; }
    if (form._honey.value) return;
    var btn = $('#pqSubmit'); btn.disabled = true; btn.textContent = 'Připravuji…';
    var refP = state.ref ? Promise.resolve(state.ref) : (window.BDForm && window.BDForm.nextNumber ? window.BDForm.nextNumber('poptavka') : Promise.resolve('')).then(function (c) { return c || makeRef(); });
    refP.then(function (r) { state.ref = r; sendInquiry(btn); });
  });
  function sendInquiry(btn) {
    var msg = $('#pqMsg');
    var d = collect(), pdf = null, filesLost = false;
    var pdfP = window.PoptavkaPDF ? window.PoptavkaPDF.build(d, pdfExtra(d)).catch(function () { return null; }) : Promise.resolve(null);
    pdfP.then(function (blob) {
      pdf = blob; btn.textContent = 'Odesílám…';
      var files = [];
      if (pdf) files.push({ name: 'poptavka_pdf', file: 'Poptavka-' + d.cislo + '.pdf', blob: pdf });
      Object.keys(state.photos).forEach(function (k) { files.push({ name: k, file: k + '-' + d.cislo + '.jpg', blob: state.photos[k] }); });
      d.pdf = !!pdf;
      if (!canFiles) { filesLost = files.length > 0; return sendAjax(d); }
      return sendClassic(d, files).catch(function () { filesLost = files.length > 0; d.poznamka_system = 'Přílohy se nepodařilo odeslat'; return sendAjax(d); });
    }).then(function () {
      $('#doneRef').textContent = d.cislo;
      if (window.bdTrack) window.bdTrack('Lead', { content_name: 'Poptávka ' + d.model, value: d.cena_celkem || 0, currency: 'CZK' });
      if (filesLost && d.fotky.length) { var w = $('#doneWarn'); w.innerHTML = 'Poptávka dorazila, ale fotky se nepodařilo přiložit. Pošlete nám je prosím přes <a href="https://wa.me/420725559235">WhatsApp</a> nebo na <a href="mailto:' + CC + '">' + CC + '</a> s číslem poptávky.'; w.hidden = false; }
      if (pdf) { var a = $('#donePdf'); a.href = URL.createObjectURL(pdf); a.download = 'Poptavka-' + d.cislo + '.pdf'; a.hidden = false; }
      $('.pq-layout').hidden = true; $('.pq-steps').hidden = true; $('#pqDone').hidden = false;
      window.scrollTo({ top: $('.pq-wrap').offsetTop - 80, behavior: 'smooth' });
    }).catch(function () {
      msg.innerHTML = 'Odeslání se nepodařilo. Zkuste to prosím znovu, nebo nám zavolejte na <a href="tel:+420725559235">+420 725 559 235</a> či napište na <a href="mailto:' + CC + '">' + CC + '</a>.';
      msg.hidden = false;
      btn.disabled = false; btn.textContent = 'Odeslat poptávku';
    });
  }

  /* ── doprava (Mapy.com) a schody ── */
  function stairs() {
    var p = form.patro ? form.patro.value : '';
    var n = p === '' ? 0 : +p;
    return { patro: n, fee: n > 0 && val('vytah') === 'Ne' ? n * SCHODY : 0 };
  }
  function addrKey() { return [form.ulice.value, form.mesto.value, form.psc.value].join('|').toLowerCase().replace(/\s+/g, ' ').trim(); }
  function mapy(path, params) {
    var q = Object.keys(params).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]); }).join('&');
    var ctrl = window.AbortController ? new AbortController() : null;
    var to = setTimeout(function () { if (ctrl) ctrl.abort(); }, 7000);
    return fetch(MAPY + path + '?' + q + '&apikey=' + MAPY_KEY, ctrl ? { signal: ctrl.signal } : {})
      .then(function (r) { clearTimeout(to); if (!r.ok) throw new Error('mapy ' + r.status); return r.json(); });
  }
  var showroomP = null;
  function showroom() {
    if (!showroomP) showroomP = mapy('geocode', { query: SHOWROOM, lang: 'cs', limit: 1, type: 'regional.address' })
      .then(function (j) { var it = j.items && j.items[0]; if (!it) throw new Error('showroom'); return it.position; })
      .catch(function (e) { showroomP = null; throw e; });
    return showroomP;
  }
  function geocodeTyped() {
    var q = [form.ulice.value, form.psc.value, form.mesto.value].map(function (x) { return x.trim(); }).filter(Boolean).join(', ');
    return mapy('geocode', { query: q, lang: 'cs', limit: 1, type: 'regional.address', locality: 'cz' }).then(function (j) {
      var it = j.items && j.items[0];
      if (it) return { lon: it.position.lon, lat: it.position.lat, picked: false };
      // adresa nenalezena → aspoň obec (na pásma 40/80 km stačí)
      return mapy('geocode', { query: form.mesto.value.trim(), lang: 'cs', limit: 1, type: 'regional.municipality', locality: 'cz' }).then(function (j2) {
        var m = j2.items && j2.items[0]; if (!m) throw new Error('nenalezeno');
        return { lon: m.position.lon, lat: m.position.lat, picked: false, approx: true };
      });
    });
  }
  function computeTrip() {
    var key = addrKey();
    var addrP = state.addr && state.addr.key === key ? Promise.resolve(state.addr) : geocodeTyped().then(function (a) { a.key = key; state.addr = a; return a; });
    return Promise.all([showroom(), addrP]).then(function (r) {
      return mapy('routing/route', { start: r[0].lon + ',' + r[0].lat, end: r[1].lon + ',' + r[1].lat, routeType: 'car_fast', format: 'polyline' });
    }).then(function (j) {
      if (typeof j.length !== 'number') throw new Error('route');
      var km = Math.round(j.length / 100) / 10, fee = null;
      for (var i = 0; i < DOPRAVA.length; i++) if (km <= DOPRAVA[i][0]) { fee = DOPRAVA[i][1]; break; }
      state.trip = { km: km, fee: fee, forKey: key, approx: !!(state.addr && state.addr.approx) };
    }).catch(function () {
      state.trip = { km: null, fee: null, failed: true, forKey: key };
    }).then(showTrip);
  }
  function showTrip() {
    showTrip2();
    var po = $('#poTripInfo'); if (po) { po.hidden = $('#pqTrip').hidden; po.className = $('#pqTrip').className; po.innerHTML = $('#pqTrip').innerHTML; }
  }
  function showTrip2() {
    var el = $('#pqTrip'), t = state.trip;
    if (!t) { el.hidden = true; return; }
    el.hidden = false;
    if (t.km == null) { el.className = 'pq-trip'; el.innerHTML = '🚚 Vzdálenost se nepodařilo spočítat – cenu dopravy vám potvrdíme.'; return; }
    el.className = 'pq-trip ' + (t.fee === 0 ? 'ok' : '');
    el.innerHTML = '🚚 Vzdálenost od vzorkovny: <b>' + String(t.km).replace('.', ',') + ' km</b> – doprava ' +
      (t.fee == null ? '<b>upřesníme</b>' : t.fee ? '<b>' + kc(t.fee) + '</b>' : '<b>zdarma</b>') + (t.approx ? ' <small>(podle obce)</small>' : '');
  }

  /* našeptávač adres */
  (function () {
    var input = form.ulice, box = $('#pqSuggest'), items = [], active = -1, timer = null, cache = {}, seq = 0;
    function close() { box.hidden = true; active = -1; }
    function render() {
      if (!items.length) { close(); return; }
      box.innerHTML = items.map(function (it, i) {
        return '<li role="option" data-i="' + i + '"' + (i === active ? ' class="on"' : '') + '><b>' + esc(it.name) + '</b><span>' + esc(it.location || '') + '</span></li>';
      }).join('') + '<li class="pq-sg-logo" aria-hidden="true">Adresy: <img src="https://api.mapy.com/img/api/logo-small.svg" alt="Mapy.com" width="60" height="15"></li>';
      box.hidden = false;
    }
    function pick(it) {
      var reg = it.regionalStructure || [], muni = '';
      reg.forEach(function (r) { if (!muni && r.type === 'regional.municipality') muni = r.name; });
      input.value = it.name;
      if (muni) form.mesto.value = muni;
      if (it.zip) form.psc.value = it.zip;
      [input, form.mesto, form.psc].forEach(function (x) { x.classList.remove('bad'); });
      state.addr = { lon: it.position.lon, lat: it.position.lat, picked: true, key: addrKey() };
      close();
      computeTrip().then(updateSummary);
    }
    input.setAttribute('autocomplete', 'off');
    input.addEventListener('input', function () {
      clearTimeout(timer);
      var q = input.value.trim();
      if (q.length < 3) { items = []; close(); return; }
      timer = setTimeout(function () {
        if (cache[q]) { items = cache[q]; active = -1; render(); return; }
        var my = ++seq;
        mapy('suggest', { query: q.slice(0, 150), lang: 'cs', limit: 5, type: 'regional.address', locality: 'cz' }).then(function (j) {
          cache[q] = (j.items || []).filter(function (it) { return it.position; });
          if (my !== seq) return;
          items = cache[q]; active = -1; render();
        }).catch(function () { items = []; close(); });
      }, 280);
    });
    input.addEventListener('keydown', function (e) {
      if (box.hidden) return;
      if (e.key === 'ArrowDown') { active = Math.min(items.length - 1, active + 1); render(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { active = Math.max(0, active - 1); render(); e.preventDefault(); }
      else if (e.key === 'Enter' && active > -1) { pick(items[active]); e.preventDefault(); }
      else if (e.key === 'Escape') close();
    });
    box.addEventListener('mousedown', function (e) { var li = e.target.closest('li[data-i]'); if (li) { e.preventDefault(); pick(items[+li.getAttribute('data-i')]); } });
    input.addEventListener('blur', function () { setTimeout(close, 150); });
    // ruční změna adresy → doprava se přepočítá při pokračování
    ['ulice', 'mesto', 'psc'].forEach(function (n) {
      form[n].addEventListener('input', function () { if (state.trip && state.trip.forKey !== addrKey()) { state.trip = null; showTrip(); updateSummary(); } });
    });
  })();

  /* ── události ── */
  form.addEventListener('change', function (e) {
    var t = e.target;
    if (t.name === 'model') {
      state.model = t.value; buildOptions(t.value);
      markBlock('model', false);
      setTimeout(function () { $('#pqModelOptions').scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 120);
    } else if (t.type === 'radio') markBlock(t.name, false);
    if (t.name === 'zaloha_kc') state.zalohaTouched = true;
    if (OBJ && t.name === 'odstin' && !state.zalohaTouched) setZaloha();
    if (t.name === 'patro') { $('#pqLift').hidden = !(+t.value > 0); t.classList.remove('bad'); }
    if (t.name === 'fakturace') {
      $('#pqBillingFields').hidden = t.value === BILLING[0];
      $('#pqCompany').hidden = t.value !== BILLING[2];
      if ($('#pqDph')) $('#pqDph').hidden = t.value !== BILLING[2];
      if (OBJ) { state.zalohaTouched = false; setZaloha(); }
      icoInfo();   /* IČO ↔ soukromá osoba: záloha se přepočítá (70 % / rezervace podle modelu) */
    }
    if (OBJ && t.name === 'ico_platba') { state.zalohaTouched = false; setZaloha(); icoInfo(); }   /* IČO: 70 % ↔ rezervace 10 000 Kč */
    if (t.classList && t.classList.contains('bad')) t.classList.remove('bad');
    updateSummary();
  });
  form.addEventListener('input', function (e) {
    if (e.target.classList.contains('bad') && e.target.value.trim()) e.target.classList.remove('bad');
    if (OBJ && /^(x_|vybava_|sleva_|doprava_|zaloha_)/.test(e.target.name || '')) { if (e.target.name === 'zaloha_kc') state.zalohaTouched = true; updateSummary(); }
  });
  form.addEventListener('click', function (e) {
    var t = e.target.closest('[data-next],[data-prev],[data-goto]'); if (!t) return;
    if (t.hasAttribute('data-next')) {
      if (!validate(state.step)) return;
      if (VYBER && state.step === 3) { pickToParent(); return; }
      if (VYBER && state.step === 1) { go(3); return; }
      if (state.step === 2 && !(state.trip && state.trip.forKey === addrKey())) {
        var lbl = t.textContent; t.disabled = true; t.textContent = 'Počítám dopravu…';
        computeTrip().then(function () { t.disabled = false; t.textContent = lbl; updateSummary(); go(3); });
      } else go(state.step + 1);
    }
    else if (t.hasAttribute('data-prev')) go(VYBER && state.step === 3 ? 1 : state.step - 1);
    else go(+t.getAttribute('data-goto'));
  });

  buildModels(); buildStatic();
  if (OBJ && window.BDAres && $('#pqCompany')) window.BDAres.attach($('#pqBillingFields'), { onChange: updateSummary });
  if (OBJ) {
    $('#poSeller').innerHTML = PRODAVACI.map(function (p) { return radio('prodavac', p, esc(p), 'pq-chip'); }).join('');
    form.obj_cislo.value = '';
    form.obj_cislo.placeholder = 'načítám další číslo…';
    (window.BDForm && window.BDForm.nextNumber ? window.BDForm.nextNumber('objednavka') : Promise.resolve('')).then(function (c) {
      if (!form.obj_cislo.value) form.obj_cislo.value = c;
      form.obj_cislo.placeholder = c ? '' : 'např. 83/2026 (podle papírové objednávky)';
    });
    form.obj_datum.value = new Date().toISOString().slice(0, 10);
    if (prefill()) updateSummary();
  }

  /* ── rozpracovaná objednávka: uložení bez odeslání (formulare.dvere.app/koncept.php, seznam v kartotéce → 📝 Rozpracované) ── */
  var KONC_URL = ((window.BDForm && window.BDForm.ENDPOINT) || 'https://formulare.dvere.app/odeslat.php').replace(/odeslat\.php.*$/, 'koncept.php');
  var KONC_DRUH = 'objednavka-vice';   /* stejný druh jako objednávky dům/interiér – kartotéka ho zná; kartotéka otevře objednavka-vice.html, ta podle tvaru dat přesměruje sem */
  state.konc = null;
  function kMsg(t, err) { var m = $('#pqSaveMsg'); if (!m) return; m.textContent = t; m.style.color = err ? '#b91c1c' : '#15803d'; m.hidden = !t; }
  function blobB64(b) { return new Promise(function (res) { var r = new FileReader(); r.onload = function () { res(String(r.result).split(',')[1] || ''); }; r.onerror = function () { res(''); }; r.readAsDataURL(b); }); }
  function snapshot() {
    var sn = { verze: 1, model_kod: state.model, step: state.step, radios: {}, fields: {}, checks: {}, photos: {} };
    $$('input,textarea,select', form).forEach(function (el) {
      if (!el.name || el.type === 'file' || el.name === '_honey') return;
      if (el.type === 'radio') { if (el.checked) sn.radios[el.name] = el.value; }
      else if (el.type === 'checkbox') sn.checks[el.name] = el.checked;
      else sn.fields[el.name] = el.value;
    });
    if (state.addr) sn.addr = { lon: state.addr.lon, lat: state.addr.lat, picked: !!state.addr.picked };
    if (state.trip) sn.trip = { km: state.trip.km, fee: state.trip.fee };
    if (state.zam != null) sn.zam = state.zam;   /* zaměření z kartotéky zůstane i v rozpracované objednávce */
    var names = Object.keys(state.photos), total = 0;
    return Promise.all(names.map(function (n) { return blobB64(state.photos[n]).then(function (b) { return [n, b]; }); })).then(function (list) {
      list.forEach(function (x) { if (x[1] && total + x[1].length < 4300000) { sn.photos[x[0]] = x[1]; total += x[1].length; } else if (x[1]) sn.fotekVynechano = true; });
      return sn;
    });
  }
  function kUlozit(ev) {
    var b = ev.currentTarget; b.disabled = true; b.textContent = 'Ukládám…'; kMsg('');
    snapshot().then(function (sn) {
      var m = state.model && MODELS[state.model];
      var body = { akce: 'ulozit', id: state.konc ? state.konc.id : 0, t: state.konc ? state.konc.t : '', druh: KONC_DRUH, cislo: form.obj_cislo.value,
        zakaznik: ((sn.fields.jmeno || '') + ' ' + (sn.fields.prijmeni || '')).trim(), kategorie: m ? m.name : '', cena: null, prodavac: sn.radios.prodavac || '', data: sn };
      return fetch(KONC_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(body) }).then(function (r) { return r.json(); }).then(function (j) {
        if (!j || !j.ok) throw new Error('uloz');
        state.konc = { id: j.id, t: j.t };
        try { history.replaceState(null, '', location.pathname + location.search + '#k=' + j.id + '.' + j.t); } catch (e) {}
        kMsg('✓ Uloženo ' + new Date().toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' }) + ' – najdete v kartotéce v „📝 Rozpracované“. Zákazníkovi nic neodešlo.' + (sn.fotekVynechano ? ' Některé fotky byly příliš velké a neuložily se.' : ''));
      });
    }).catch(function () { kMsg('Uložení se nepodařilo (server nedostupný nebo moc velká data). Zkuste to znovu.', true); })
      .then(function () { b.disabled = false; b.textContent = '💾 Uložit rozpracovanou objednávku'; });
  }
  function kHotovo(cislo) {
    if (!state.konc) return;
    try { fetch(KONC_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ akce: 'hotovo', id: state.konc.id, t: state.konc.t, cislo: cislo }) }); } catch (e) {}
  }
  function b64Blob(b64) { var bin = atob(b64), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: 'image/jpeg' }); }
  function kObnov(sn) {
    state.missing = [];
    icoInfo();   /* volba platby u IČO musí existovat dřív, než se obnoví zaškrtnutí */
    if (sn.zam !== undefined) state.zam = sn.zam;
    if (sn.model_kod && MODELS[sn.model_kod]) {
      var mr = form.querySelector('input[name="model"][value="' + sn.model_kod + '"]'); if (mr) mr.checked = true; state.model = sn.model_kod; buildOptions(sn.model_kod);
    }
    Object.keys(sn.radios || {}).forEach(function (n) { if (n !== 'model') setRadio(n, sn.radios[n]); });
    Object.keys(sn.fields || {}).forEach(function (n) { if (form.elements[n] && form.elements[n].type !== 'radio') form.elements[n].value = sn.fields[n]; });
    Object.keys(sn.checks || {}).forEach(function (n) { if (form.elements[n] && form.elements[n].type === 'checkbox') form.elements[n].checked = !!sn.checks[n]; });
    if (form.patro && form.patro.value !== '' && $('#pqLift')) $('#pqLift').hidden = !(+form.patro.value > 0);
    if ($('#pqBillingFields')) $('#pqBillingFields').hidden = val('fakturace') === BILLING[0] || !val('fakturace');
    if ($('#pqCompany')) $('#pqCompany').hidden = val('fakturace') !== BILLING[2];
    if (sn.addr) state.addr = { lon: sn.addr.lon, lat: sn.addr.lat, picked: !!sn.addr.picked, key: addrKey() };
    if (sn.trip) { state.trip = { km: sn.trip.km, fee: sn.trip.fee == null ? null : sn.trip.fee, forKey: addrKey() }; showTrip(); }
    Object.keys(sn.photos || {}).forEach(function (n) { var box = $('.pq-photo[data-photo="' + n + '"]'); if (!box || !sn.photos[n]) return; try { var bl = b64Blob(sn.photos[n]); state.photos[n] = bl; showPhoto(box, bl); } catch (e) {} });
    updateSummary();
    if (sn.step > 1 && sn.step < 4) go(sn.step);
  }
  (function () {
    if (MODE !== 'objednavka') return;
    var sb = $('#pqSubmit'); if (!sb) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'pqSave'; b.className = 'btn btn-outline'; b.textContent = '💾 Uložit rozpracovanou objednávku'; b.style.marginLeft = '.5rem';
    b.title = 'Uloží objednávku bez odeslání – dokončíte ji později (kartotéka → Rozpracované)'; b.addEventListener('click', kUlozit);
    sb.parentNode.appendChild(b);
    var m = document.createElement('div'); m.id = 'pqSaveMsg'; m.hidden = true; m.setAttribute('role', 'status'); m.style.cssText = 'margin-top:.6rem;font-weight:600;flex-basis:100%'; sb.parentNode.parentNode.insertBefore(m, sb.parentNode.nextSibling);
    var h = (location.hash.match(/[#&]k=(\d+)\.([0-9a-f]{24})/) || []);
    if (h[1]) {
      var info = $('#poLoaded'); info.hidden = false; info.textContent = 'Načítám rozpracovanou objednávku…';
      fetch(KONC_URL + '?id=' + h[1] + '&t=' + h[2]).then(function (r) { return r.json(); }).then(function (j) {
        if (!j || !j.ok || !j.data) throw new Error('nenalezeno');
        state.konc = { id: +h[1], t: h[2] };
        var go1 = function () { kObnov(j.data); info.innerHTML = '📝 <b>Rozpracovaná objednávka</b> uložená ' + esc(j.upraveno || '') + (j.stav === 'odeslano' ? ' – <b>už byla odeslána</b>, nové odeslání vytvoří další záznam.' : '. Pokračujte a odešlete, nebo uložte znovu tlačítkem dole.'); };
        // číslo objednávky se do formuláře doplňuje asynchronně – po načtení koncept přepíše
        setTimeout(go1, 700);
      }).catch(function () { info.className = 'pq-note pq-note-warn'; info.textContent = 'Rozpracovanou objednávku se nepodařilo načíst (server nedostupný nebo odkaz neplatí).'; });
    }
  })();
  // předvolba modelu z odkazu: poptavka-dvere.html?model=premium60
  var pre = (location.search.match(/[?&]model=([a-z0-9]+)/) || [])[1];
  if (pre && MODELS[pre]) { var r = form.querySelector('input[name="model"][value="' + pre + '"]'); r.checked = true; state.model = pre; buildOptions(pre);
    var od = (location.search.match(/[?&]odstin=([^&]+)/) || [])[1];
    if (od) { od = decodeURIComponent(od); var ro = $$('input[name="odstin"]').filter(function (i) { return i.value === od; })[0]; if (ro) { ro.checked = true; } }
    updateSummary(); }
})();
