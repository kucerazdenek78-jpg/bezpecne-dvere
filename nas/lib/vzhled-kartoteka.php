<?php
// Jednotný vzhled stránek kartotéky (12. 12. 2026, přání Zdeňka): stejný styl jako Sklad, Volný sklad a Dodavatel z 11. 12. 2026 –
// modrá hlavička s názvem stránky, popisem, kroky a dlaždicemi s rychlým skokem na oddíly, oddíly s barevným proužkem a kulatou ikonou,
// karty s jemným stínem, přehlednější tabulky. MĚNÍ SE JEN VZHLED: tlačítka, formuláře a odkazy zůstávají stejné (skript jen přidává třídy
// a přesune nadpis stránky s popisem do modré hlavičky).
// Zapojení: lib/menu.php (zavaděč) vloží do bd_bar() volání bdv_vzhled($skut, $akL) – platí pro všechny stránky s horní lištou.
// Vypnutí: přejmenovat tento soubor (např. na vzhled-kartoteka.php.vyp). Porovnání bez nového vzhledu: do adresy přidat ?vzhled=puvodni
// Stránky s vlastním novým vzhledem (Sklad, Volný sklad, Dodavatel, Čtečka kódů) a Servis oken (/okna, vlastní vzhled.php) se nemění.
const BDV_VYNECHAT = ['sklad.php', 'sklad-volne.php', 'dodavatel.php', 'sklad-kody.php'];
// kroky v modré hlavičce: jen tam, kde je postup na stránce opravdu takový (klíč = položka menu z bd_bar)
const BDV_KROKY = [
  'kartoteka' => [['Poptávka', 'z webu nebo od prodejce, číslo P …/rok'], ['Nabídka', 'z poptávky, číslo N …/rok'], ['Objednávka', 'z poptávky nebo nabídky, číslo pořadí/rok']],
  'koncepty' => [['Ulož rozpracovanou', 'tlačítkem „💾 Uložit rozpracovanou“ ve formuláři na webu'], ['Pokračuj', '„Pokračovat“ otevře formulář s uloženými údaji'], ['Odešli', 'po odeslání nabídka ze seznamu sama zmizí']],
];

function bdv_vzhled(string $akt, string $nazev = ''): void {
  if (($_GET['vzhled'] ?? '') === 'puvodni') return;
  $skript = basename((string)($_SERVER['SCRIPT_NAME'] ?? ''));
  if (in_array($skript, BDV_VYNECHAT, true) || strpos((string)($_SERVER['SCRIPT_NAME'] ?? ''), '/okna/') !== false) return;
  $cfgJs = ['nazev' => $nazev === 'Menu' ? '' : $nazev, 'kroky' => isset($_GET['id']) ? [] : (BDV_KROKY[$akt] ?? [])];
  echo '<style>/*bdv-vzhled*/' . bdv_css() . '</style>';
  echo '<script>window.BDV=' . json_encode($cfgJs, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP) . ';' . bdv_js() . '</script>';
}

function bdv_css(): string {
  return <<<'CSS'
html.bdv body{background:#f3f5f8}
html.bdv main .box,html.bdv main>details.box{border-radius:12px;border:1px solid #e1e6ee;box-shadow:0 1px 3px #0000001f}
html.bdv .bdv-hero{background:linear-gradient(135deg,#17305a 0%,#1f5fbf 100%)!important;color:#fff!important;border:0!important;border-radius:12px;padding:16px 18px;margin:0 0 14px;box-shadow:0 2px 8px #17305a40}
html.bdv .bdv-hero h1,html.bdv .bdv-hero h2{color:#fff!important;margin:0 0 6px!important;font-size:23px!important;line-height:1.25;border:0!important;padding:0!important;background:none!important}
html.bdv .bdv-hero>p,html.bdv .bdv-hero>.mut{color:#dbe6f7!important;margin:4px 0 0}
html.bdv .bdv-hero>p>a:not([class]):not([style]),html.bdv .bdv-hero>.mut>a:not([class]):not([style]){color:#fff;text-decoration:underline}
html.bdv .bdv-hero h1 span:not(.chip):not(.bdn),html.bdv .bdv-hero h2 span:not(.chip):not(.bdn),html.bdv .bdv-hero h1 small,html.bdv .bdv-hero h2 small{color:#dbe6f7!important}
html.bdv .bdv-hero .chip{box-shadow:0 0 0 1px #ffffff55}
html.bdv .bdv-kroky{list-style:none;counter-reset:bk;display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;padding:0;margin:12px 0 0}
html.bdv .bdv-kroky li{counter-increment:bk;background:#ffffff1f;color:#fff;border-radius:10px;padding:8px 10px 8px 42px;position:relative;font-size:14px;line-height:1.35}
html.bdv .bdv-kroky li::before{content:counter(bk);position:absolute;left:10px;top:9px;width:22px;height:22px;border-radius:50%;background:#fff;color:#1f5fbf;font-weight:700;font-size:13px;display:flex;align-items:center;justify-content:center}
html.bdv .bdv-kroky span{display:block;color:#d6e2f7;font-size:12.5px}
html.bdv .bdv-kpi{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin:12px 0 0}
html.bdv .bdv-kpi a.bdv-k{border-radius:12px;padding:9px 12px;font-size:13.5px;line-height:1.3;color:#1b2430;text-decoration:none;background:#fff;display:block;box-shadow:0 2px 6px #0003;border-top:4px solid #1f5fbf;font-weight:600}
html.bdv .bdv-kpi a.bdv-k i{font-style:normal;font-size:17px;float:right;opacity:.85;margin-left:6px}
html.bdv .bdv-kpi a.bdv-k b{display:block;font-size:24px;line-height:1.1}
@media (hover:hover){html.bdv .bdv-kpi a.bdv-k:hover{background:#f5f9ff}}
@media (max-width:700px){html.bdv .bdv-kpi{display:flex;overflow-x:auto;gap:6px;padding-bottom:4px;-webkit-overflow-scrolling:touch}html.bdv .bdv-kpi a.bdv-k{flex:none;white-space:nowrap;padding:6px 10px;border-top-width:3px;font-size:13px}html.bdv .bdv-kpi a.bdv-k i{float:none;margin:0 4px 0 0;font-size:14px}html.bdv .bdv-kpi a.bdv-k b{display:inline;font-size:15px;margin-right:4px}html.bdv .bdv-hero h1,html.bdv .bdv-hero h2{font-size:20px!important}}
html.bdv .bdv-c1{border-color:#1f5fbf!important}html.bdv .bdv-c2{border-color:#7c3aed!important}html.bdv .bdv-c3{border-color:#ea580c!important}html.bdv .bdv-c4{border-color:#0f766e!important}html.bdv .bdv-c5{border-color:#64748b!important}html.bdv .bdv-c6{border-color:#db2777!important}
html.bdv h2.bdv-odd,html.bdv h3.bdv-odd{padding-bottom:8px;border-bottom:3px solid #1f5fbf;line-height:1.3}
html.bdv .bdv-odd>i.bdv-ik{font-style:normal;width:34px;height:34px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:17px;background:#e3ecfb;vertical-align:middle;margin:0 9px 2px 0}html.bdv .bdv-odd>i.bdv-ik.bdv-cis{font-size:15px;font-weight:700;color:#1f5fbf}
html.bdv .bdv-odd.bdv-c2>i.bdv-ik{background:#efe7fd}html.bdv .bdv-odd.bdv-c3>i.bdv-ik{background:#fdeadf}html.bdv .bdv-odd.bdv-c4>i.bdv-ik{background:#dcf5f1}html.bdv .bdv-odd.bdv-c5>i.bdv-ik{background:#eef1f5}html.bdv .bdv-odd.bdv-c6>i.bdv-ik{background:#fde7f1}
html.bdv body>header.bdv-hdr{background:linear-gradient(135deg,#17305a 0%,#1f5fbf 100%)!important}
html.bdv body>header.bdv-hdr .bdv-kpi{margin-bottom:4px}
html.bdv .btn,html.bdv main button{border-radius:8px}
@media (min-width:701px){
  html.bdv main table{border-collapse:separate;border-spacing:0;border:1px solid #e1e6ee;border-radius:10px;overflow:hidden;background:#fff}
  html.bdv main table th{background:#eef2f8;color:#4a5668}
  html.bdv main table tr:last-child>td{border-bottom:0}
}
@media (hover:hover) and (min-width:701px){html.bdv main table tr:hover>td{background-color:#f7faff}}
@media print{html.bdv .bdv-hero{background:#fff!important;color:#000!important;box-shadow:none;padding:0}html.bdv .bdv-hero h1,html.bdv .bdv-hero h2,html.bdv .bdv-hero p,html.bdv .bdv-hero .mut{color:#000!important}html.bdv .bdv-kpi,html.bdv .bdv-kroky{display:none}html.bdv .bdv-odd>i.bdv-ik{display:none}}
CSS;
}

function bdv_js(): string {
  return <<<'JS'
(function(){
var C=window.BDV||{};document.documentElement.classList.add('bdv');
function hotovo(){
  var m=document.querySelector('main');if(!m||m.querySelector('.bdv-hero')||m.querySelector('.hero'))return;
  var EM=/^\s*((?:\p{Extended_Pictographic}|\p{Regional_Indicator})(?:️|‍|\p{Extended_Pictographic}|[\u{1F3FB}-\u{1F3FF}])*)\s*/u;
  function vlastni(el){var p=el.parentNode;while(p&&p!==m){if(p.tagName==='TABLE'||p.tagName==='FORM'&&p.closest('table')||p.tagName==='DIALOG'||p.tagName==='SUMMARY')return false;var s=getComputedStyle(p);if(s.position==='fixed')return false;p=p.parentNode}return p===m}
  function viditelny(el){return el.offsetParent!==null||getComputedStyle(el).position==='fixed'}
  // 1) nadpis stránky → modrá hlavička
  var t=null,hs=m.querySelectorAll('h1');for(var i=0;i<hs.length;i++){if(vlastni(hs[i])&&viditelny(hs[i])){t=hs[i];break}}
  if(!t){var b0=null,ch=m.children;for(var j=0;j<ch.length&&j<6;j++){var c=ch[j];if(c.classList.contains('box')){b0=c;break}if(/^(TABLE|FORM|DETAILS)$/.test(c.tagName))break}
    if(b0){var f=b0.firstElementChild;if(f&&f.tagName==='H2'&&viditelny(f))t=f}}
  var hero=document.createElement('div');hero.className='box bdv-hero';
  if(t){var box=t.parentNode;
    if(box!==m&&box.classList.contains('box')&&box.parentNode===m&&box.firstElementChild===t&&box.querySelectorAll('input,select,textarea,button,table,img,canvas,video,iframe,form').length===0&&box.textContent.length<1500){box.classList.add('bdv-hero');hero=box}
    else{box.insertBefore(hero,t);hero.appendChild(t);var n=hero.nextElementSibling,k=0;
      while(n&&k<2&&(n.tagName==='P'||n.tagName==='DIV'&&n.classList.contains('mut'))&&!n.querySelector('input,select,textarea,button,table,form,img,.btn')&&n.textContent.trim()!==''&&n.textContent.length<700){var x=n.nextElementSibling;hero.appendChild(n);n=x;k++}
      if(box!==m&&box.classList.contains('box')&&box.firstElementChild===hero&&box.parentNode===m){box.parentNode.insertBefore(hero,box)}}
  }else if((t=document.querySelector('body>header h1'))&&t.parentNode){var hd=t.closest('header');hd.classList.add('bdv-hdr');hero=t.parentNode===hd?hd:t.parentNode;t=null}
  else if(C.nazev){var h=document.createElement('h1');h.textContent=C.nazev;hero.appendChild(h);m.insertBefore(hero,m.firstChild)}
  else return;
  if(C.kroky&&C.kroky.length){var ol=document.createElement('ol');ol.className='bdv-kroky';C.kroky.forEach(function(s){var li=document.createElement('li');li.textContent=s[0];if(s[1]){var sp=document.createElement('span');sp.textContent=s[1];li.appendChild(sp)}ol.appendChild(li)});hero.appendChild(ol)}
  // 2) oddíly: nadpisy h2 (případně h3, když h2 není) s barevným proužkem a kulatou ikonou + dlaždice v hlavičce
  var sel=[].filter.call(m.querySelectorAll('h2'),function(h){return !hero.contains(h)&&vlastni(h)&&viditelny(h)});
  if(!sel.length)sel=[].filter.call(m.querySelectorAll('h3'),function(h){return !hero.contains(h)&&vlastni(h)&&viditelny(h)&&!h.closest('.bdv-hero')});
  var dl=[];
  sel.forEach(function(h,i){var c='bdv-c'+(i%6+1);h.classList.add('bdv-odd',c);
    var ik='',fn=h.firstChild;
    if(fn&&fn.nodeType===3){var r=fn.nodeValue.match(EM);if(r){ik=r[1];fn.nodeValue=fn.nodeValue.slice(r[0].length)}}
    var ie=document.createElement('i');ie.className='bdv-ik'+(ik?'':' bdv-cis');ie.setAttribute('aria-hidden','true');ie.textContent=ik||String(i+1);h.insertBefore(ie,h.firstChild);
    if(!h.id)h.id='bdv-o'+(i+1);
    var kl=h.cloneNode(true);[].forEach.call(kl.querySelectorAll('i.bdv-ik,small,a,.chip,button,form,input,select'),function(x){x.remove()});var txt=(kl.textContent||'').replace(EM,'').replace(/\s+/g,' ').trim();
    var poc=txt.match(/\((\d+)\)\s*$/);if(poc)txt=txt.replace(/\s*\(\d+\)\s*$/,'');
    if(txt)dl.push({id:h.id,t:txt.length>60?txt.slice(0,58)+'…':txt,ik:ik,n:poc?poc[1]:'',c:c});
  });
  if(dl.length>=2&&dl.length<=12&&!hero.closest('header')){var g=document.createElement('div');g.className='bdv-kpi';
    dl.forEach(function(d){var a=document.createElement('a');a.className='bdv-k '+d.c;a.href='#'+d.id;if(d.ik){var i2=document.createElement('i');i2.textContent=d.ik;a.appendChild(i2)}if(d.n){var b=document.createElement('b');b.textContent=d.n;a.appendChild(b)}a.appendChild(document.createTextNode(d.t));g.appendChild(a)});
    hero.appendChild(g)}
}
function spust(){setTimeout(function(){try{hotovo()}catch(e){}},0)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',spust);else spust();
})();
JS;
}
