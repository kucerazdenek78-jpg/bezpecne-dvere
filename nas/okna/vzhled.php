<?php
// Servis oken – jednotný vzhled a orientace (9. 12. 2026, Zdeněk: „pořádek, ať je to graficky oddělené a srozumitelné“).
// 12. 12. 2026 (Zdeněk: „nasaď ten nový vzhled i na servis oken“): stejný styl jako kartotéka dveří (lib/vzhled-kartoteka.php) –
//   tmavě modrá lišta, modrá hlavička stránky s dlaždicemi „rychlý skok“ na oddíly, nadpisy karet s ikonou v kroužku a barevnou linkou,
//   modrá tlačítka. Předchozí verze: data/zaloha-20261212-vzhled-oken/vzhled.php.
// Načítá se z ok_bar() v lib.php (jen obrazovka, tiskové stránky ok_bar nevolají). Mění jen vzhled: žádná funkce ani formulář se nemění.
// Vypnutí = přejmenovat tento soubor. Porovnání s původním vzhledem stránky: ?vzhled=puvodni
function ok_vzhled(): void {
  static $hotovo = false; if ($hotovo) return; $hotovo = true;
  if (($_GET['vzhled'] ?? '') === 'puvodni') return;
  echo '<style id="okVzhledCss">' . OK_VZHLED_CSS . '</style><script>' . OK_VZHLED_JS . '</script>';
}

const OK_VZHLED_CSS = <<<'CSS'
:root{--ac:#1f5fbf;--acbg:#e3ecfb}
body{background:#f3f5f8}
main{max-width:1080px;padding:16px 16px 40px}
a{color:#1f5fbf}
/* horní lišta – stejné barvy jako lišta kartotéky dveří */
nav.okbar{background:#0f2747!important;box-shadow:0 2px 10px rgba(15,39,71,.25);padding:8px 14px}
nav.okbar a{color:#dbe6f7;transition:background .15s}
nav.okbar a:hover{background:#1d3f6e}
nav.okbar a.on{background:#2563eb;color:#fff}
nav.okbar .oksw{background:#0a1d38}
nav.okbar .oksw a.on,nav.okbar .oksw a.on:hover{background:#fff;color:#0f2747}
nav.okbar>span:not(.oksw){color:#9fb6d8!important}
/* mobil a tablet (do 1100 px): menu sbalené do jednoho řádku „☰ stránka ▾“, rozbalí se klepnutím – stejně jako u dveří */
.okbar-t{display:none;width:100%;align-items:center;justify-content:space-between;gap:10px;background:transparent!important;border:0;box-shadow:none!important;color:#fff;font:600 16px/1.2 system-ui,Arial,sans-serif;padding:10px 4px;cursor:pointer;text-align:left;border-radius:0}
.okbar-t i.n{font-style:normal;background:#e11d48;color:#fff;border-radius:999px;padding:1px 7px;margin-left:6px;font-size:12px}
.okbar-s{transition:transform .15s}nav.okbar.otevreno .okbar-s{transform:rotate(180deg)}
@media (max-width:1100px){nav.okbar{padding:4px 12px;gap:2px}nav.okbar .okbar-t{display:flex}
nav.okbar>a,nav.okbar>.oksw,nav.okbar>span:not(.oksw){display:none!important}
nav.okbar.otevreno{position:fixed!important;top:0;left:0;right:0;bottom:0;box-sizing:border-box;overflow-y:auto;align-content:flex-start;overscroll-behavior:contain;z-index:200;padding-bottom:16px}
nav.okbar.otevreno>.oksw{display:flex!important;width:100%;box-sizing:border-box;margin:4px 0 6px}nav.okbar.otevreno>.oksw a{flex:1;text-align:center;padding:11px 0}
nav.okbar.otevreno>a{display:block!important;width:calc(50% - 1px);box-sizing:border-box;padding:13px 8px;font-size:15px;line-height:1.25}
nav.okbar.otevreno>span:not(.oksw){display:block!important;width:100%;margin:8px 0 0!important;padding:8px!important}}
/* zkušební pruh – nenápadně */
main>.zk{background:transparent;border:0;border-left:3px solid #e0b64a;border-radius:0;padding:2px 10px;color:#7a6020;font-size:12.5px;margin:0 0 10px}
/* karty */
.box{border:1px solid #e1e6ee;border-radius:12px;box-shadow:0 1px 3px #0000001f;padding:16px 20px}
.box>h2:first-child,.box>h3:first-child,.box>h2.okh,.box>h3.okh{margin:0 0 14px!important;padding:0 0 8px;border-bottom:3px solid var(--ac);color:#1b2430;font-size:19px;line-height:1.3;background:none}
.box>h3:first-child,.box>h3.okh{font-size:17px}
.okik{font-style:normal;width:34px;height:34px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:17px;background:var(--acbg);vertical-align:middle;margin:0 9px 2px 0}
/* barvy sekcí (paleta kartotéky) */
#kovani,#udaje{--ac:#1f5fbf;--acbg:#e3ecfb}
#smlouvy{--ac:#7c3aed;--acbg:#efe7fd}
#servisy,#vchody,#online{--ac:#0f766e;--acbg:#dcf5f1}
#byty,#poslat,#navrh{--ac:#ea580c;--acbg:#fdeadf}
#navrhy{--ac:#ea580c;--acbg:#fdeadf}
#historie{--ac:#64748b;--acbg:#eef1f5}
#fotky,#protokol{--ac:#1f5fbf;--acbg:#e3ecfb}
#interni{--ac:#db2777;--acbg:#fde7f1}
/* modrá hlavička stránky (jako v kartotéce) */
.okhero{background:linear-gradient(135deg,#17305a 0%,#1f5fbf 100%)!important;color:#fff;border:0!important;border-radius:12px;padding:16px 18px;margin:0 0 16px;box-shadow:0 2px 8px #17305a40}
.okhero h1{margin:0 0 6px!important;font-size:24px;color:#fff;line-height:1.25}
.okhero h1 .mut,.okhero h1 small{color:#dbe6f7!important}
.okhero .st:not([class*=" st-"]){color:#1b2430}
.okhero>.mut,.okhero>p,.okhero>div:not(.oktiles){color:#dbe6f7}
.okhero>.mut{margin:0 0 10px!important;line-height:1.6}
.okhero a:not(.btn):not(.okt):not(.st){color:#fff}
.okhero>p.noprint:first-child{margin:0 0 6px;font-size:14px}
.okhero>div.noprint,.okhero>p:last-child{margin-bottom:0!important}
.okhero .btn,.okhero button{box-shadow:0 0 0 2px #ffffff40}
.okhero .btn.sec,.okhero button.sec{box-shadow:none}
/* dlaždice „rychlý skok“ */
.oktiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px;margin:14px 0 0}
.okt{border-radius:12px;padding:9px 12px;font-size:13.5px;line-height:1.3;color:#1b2430!important;text-decoration:none;background:#fff;display:block;box-shadow:0 2px 6px #0003;border-top:4px solid var(--g,#1f5fbf);font-weight:600}
.okt i{font-style:normal;float:right;margin-left:6px;min-width:22px;height:22px;line-height:22px;border-radius:50%;text-align:center;font-size:13px;background:var(--g,#1f5fbf);color:#fff}
.okt i.e{background:none;font-size:17px;color:inherit}
.okt small{display:block;font-weight:400;color:#5f6b7a;font-size:12px;margin-top:2px}
.okt b.n{background:#e11d48;color:#fff;border-radius:999px;padding:1px 7px;font-size:11.5px;margin-left:4px}
@media (hover:hover){.okt:hover{background:#f5f9ff}}
/* oddíly (skupiny sekcí na detailu SVJ) */
.okgrp{margin:0 0 22px;scroll-margin-top:70px}
.okgrp-h{display:flex;align-items:center;gap:10px;margin:6px 2px 12px;padding-bottom:8px;border-bottom:3px solid var(--g)}
.okgrp-n{flex:0 0 34px;height:34px;border-radius:50%;background:var(--gbg);color:var(--g);font:700 16px/34px system-ui,Arial,sans-serif;text-align:center}
.okgrp-h b{display:block;font-size:20px;color:#1b2430;line-height:1.15}
.okgrp-h small{display:block;font-size:13px;color:#5f6b7a;margin-top:2px}
.okgrp>.box{margin-bottom:14px}
.okgrp>p.noprint{margin:0 0 14px}
#g1{--g:#1f5fbf;--gbg:#e3ecfb}
#g2{--g:#0f766e;--gbg:#dcf5f1}
#g3{--g:#ea580c;--gbg:#fdeadf}
#g4{--g:#64748b;--gbg:#eef1f5}
/* tabulky */
th{background:#eef2f8!important;color:#4a5668!important}
@media (hover:hover){.box table tr:not(.h-edit):hover>td{background:#f7faff}}
/* historie – úpravy u záznamu jako malá tlačítka, ne velké pruhy */
.hist-tab tr.h-prehled>td{padding-top:11px}
.hist-tab tr.h-edit>td{background:transparent!important;padding:0 8px 10px!important;border-bottom:1px solid #e3e8ef}
.hist-tab tr.h-edit details{display:inline-block;margin:0 6px 0 0!important;vertical-align:top}
.hist-tab tr.h-edit details[open]{display:block;background:#f8fafc;border:1px solid #e3e8ef;border-radius:10px;padding:4px 12px 10px;margin:4px 0!important}
.hist-tab tr.h-edit details>summary{font-size:13px!important;padding:5px 12px!important;border-radius:999px!important;background:#eef2f7!important;margin:0!important;font-weight:600}
.hist-tab tr.h-edit details[id^=vyuct]>summary{background:#e6f6ea!important;color:#15803d!important}
/* tlačítka a pole – modrá jako v kartotéce (zelená „ok“, šedá „sec“ a červená „del“ zůstávají) */
button,.btn{border-radius:8px;box-shadow:0 1px 2px rgba(15,23,42,.12);transition:filter .15s,transform .05s}
button:not(.sec):not(.del):not(.ok):not(.okbar-t):not([style*="background"]),.btn:not(.sec):not(.ok):not([style*="background"]){background:#1f5fbf}
@media (hover:hover){button:hover,.btn:hover{filter:brightness(1.07)}}
button:active,.btn:active{transform:translateY(1px)}
button.sec,.btn.sec{box-shadow:none;border:1px solid #d5dde7}
input:focus,select:focus,textarea:focus{outline:2px solid #93c5fd;outline-offset:0;border-color:#1f5fbf}
details>summary{color:#1f5fbf}
.stavy label:has(input:checked){border-color:#1f5fbf;background:#e3ecfb}
.box>details>summary{padding:2px 0}
.st{font-weight:600}
@media(max-width:700px){main{padding:10px 8px 30px}.box{padding:14px 14px}.okhero{padding:14px}.okhero h1{font-size:21px}
.oktiles{display:flex;overflow-x:auto;gap:6px;padding-bottom:4px;-webkit-overflow-scrolling:touch}.okt{flex:none;white-space:nowrap;padding:6px 10px;border-top-width:3px;font-size:13px}.okt i{float:none;display:inline-block;margin:0 5px 0 0}.okt small{display:none}}
@media print{.oktiles,.okgrp-h,.okik{display:none!important}.okgrp{margin:0}.okhero{background:#fff!important;color:#000!important;box-shadow:none;padding:0}.okhero h1,.okhero>*{color:#000!important}.box{border:0!important}.box>h2:first-child,.box>h3:first-child{margin:0 0 6px!important;padding:0;border:0}}
CSS;

const OK_VZHLED_JS = <<<'JS'
(function(){
  // sbalovací menu na mobilu (jako u dveří): tlačítko „☰ název stránky ▾“ jako první v liště
  (function(){ var b=document.querySelector('nav.okbar'); if(!b||b.querySelector('.okbar-t')) return;
    var a=b.querySelector(':scope>a.on'), t=document.createElement('button'); t.type='button'; t.className='okbar-t'; t.setAttribute('aria-expanded','false');
    var s=document.createElement('span'); s.textContent='☰ '+(a?a.childNodes[0].textContent.trim():'Menu');
    b.querySelectorAll(':scope>a i.n').forEach(function(n){ s.appendChild(n.cloneNode(true)); });
    var z=document.createElement('span'); z.className='okbar-s'; z.textContent='▾'; t.appendChild(s); t.appendChild(z);
    t.addEventListener('click',function(){ b.classList.toggle('otevreno'); t.setAttribute('aria-expanded',b.classList.contains('otevreno')); });
    document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&b.classList.contains('otevreno')){ b.classList.remove('otevreno'); t.setAttribute('aria-expanded','false'); } });
    b.insertBefore(t,b.firstChild); })();
  function el(t,c,h){var e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e;}
  var EMO=/^\s*((?:\p{Extended_Pictographic}|[←-⇿☀-➿])(?:️|‍(?:\p{Extended_Pictographic}|[☀-➿]))*)\s*/u;
  function esc(s){return String(s).replace(/[<>&"]/g,function(c){return{'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c];});}
  function stav(){
    var m=document.querySelector('main'); if(!m||m.dataset.okVzhled) return; m.dataset.okVzhled='1';
    // 1) modrá hlavička: H1 + řádky pod ním + tlačítka (vše před první kartou) do jednoho bloku
    var hero=null, h1=m.querySelector(':scope>h1'), h1b=m.querySelector(':scope>.box>h1:first-child');
    if(!h1&&h1b){ var bx=h1b.parentElement;
      if(!bx.querySelector('input,select,textarea,details,form,button,table')){ hero=bx; hero.classList.add('okhero'); }
      else { hero=el('div','okhero'); bx.parentNode.insertBefore(hero,bx); var q=h1b;
        while(q){ var dq=q.nextElementSibling; hero.appendChild(q); q=dq;
          if(!q||q.matches('details,form,table,.btn,button')||q.querySelector('input,select,textarea,details,form,button,table,.btn')) break; } } }
    if(h1){
      hero=el('div','okhero'); var prvni=h1, p=h1.previousElementSibling;
      if(p&&p.tagName==='P'&&p.classList.contains('noprint')&&p.querySelector('a[href]')&&/^←/.test(p.textContent.trim())) prvni=p;
      m.insertBefore(hero,prvni); var n=hero.nextSibling;
      while(n&&!(n.nodeType===1&&(n.classList.contains('box')||n.tagName==='FORM'||n.tagName==='TABLE'||n.tagName==='H2'||n.tagName==='DETAILS'||n.classList.contains('msg')))){var d=n.nextSibling;hero.appendChild(n);n=d;}
    }
    // 2) nadpisy karet: ikona ze začátku nadpisu do kroužku
    function hdr(b){ var c=b.firstElementChild; while(c&&c.tagName==='INPUT'&&c.type==='hidden') c=c.nextElementSibling; return c&&(c.tagName==='H2'||c.tagName==='H3')?c:null; }
    var H=[]; m.querySelectorAll('.box').forEach(function(b){ var h=hdr(b); if(h){ h.classList.add('okh'); H.push(h);} });
    H.forEach(function(h){
      if(h.closest('.okhero')||h.querySelector('.okik')) return; var f=h.firstChild; if(!f||f.nodeType!==3) return;
      var x=f.nodeValue.match(EMO); if(!x) return; f.nodeValue=f.nodeValue.slice(x[0].length);
      var i=el('i','okik'); i.textContent=x[1]; h.insertBefore(i,h.firstChild); });
    // 3) detail SVJ / firmy: sekce do 4 oddílů
    var G=[]; var id=function(x){return document.getElementById(x);};
    if(id('servisy')&&id('historie')){
      var udaje=null; Array.prototype.forEach.call(m.children,function(c){ if(!udaje&&c.classList.contains('box')&&/Údaje zákazníka/.test(c.textContent.slice(0,80))) udaje=c; });
      if(udaje) udaje.id=udaje.id||'udaje';
      var nab=udaje&&udaje.nextElementSibling&&udaje.nextElementSibling.tagName==='P'&&udaje.nextElementSibling.querySelector('a[href*="nabidky.php"]')?udaje.nextElementSibling:null;
      G=[['g1','Zákazník a smlouva','kontakty, kování, smlouvy',[udaje,nab,id('kovani'),id('smlouvy')]],
         ['g2','Servis domu','servisy, vchody a byty',[id('servisy'),id('vchody')]],
         ['g3','Opravy bytů a schvalování','opravy bytů, schválení SVJ',[id('byty'),id('poslat'),id('navrhy')]],
         ['g4','Historie a dokumenty','servisy, zápisy, vyúčtování',[id('historie')]]];
      var kotva=udaje||id('kovani');
      G=G.filter(function(g){return g[3].some(function(x){return x;});});
      G.forEach(function(g,i){
        var s=el('section','okgrp'); s.id=g[0];
        s.appendChild(el('div','okgrp-h','<span class="okgrp-n">'+(i+1)+'</span><div><b>'+g[1]+'</b><small>'+g[2]+'</small></div>'));
        m.insertBefore(s,kotva); g[3].forEach(function(x){ if(x) s.appendChild(x); });
        kotva=s.nextSibling;
      });
    }
    // 4) dlaždice „rychlý skok“: oddíly, nebo (jinde) nadpisy karet, pokud jich je aspoň 3
    var cile=[];
    if(G.length){ G.forEach(function(g,i){ var s=id(g[0]); cile.push({el:s,t:g[1],sub:g[2],cis:i+1,g:getComputedStyle(s).getPropertyValue('--g').trim()}); }); }
    else {
      var k=0; H.forEach(function(h){
        var b=h.parentElement; if(b.offsetParent===null||b.closest('.okhero')) return;
        var c=h.cloneNode(true); c.querySelectorAll('small,a,button,form,.st,.okik').forEach(function(x){x.remove();});
        var t=c.textContent.replace(/\s+/g,' ').trim(), poc=''; var mm=t.match(/\((\d+)\)\s*$/); if(mm){poc=mm[1]; t=t.replace(/\s*\(\d+\)\s*$/,'');}
        t=t.replace(/[:–-]\s*$/,'').trim(); if(!t) return; var ik=h.querySelector('.okik');
        if(!b.id) b.id='sekce-'+(++k); cile.push({el:b,t:t.length>34?t.slice(0,32)+'…':t,ik:ik?ik.textContent:'',poc:poc,g:getComputedStyle(b).getPropertyValue('--ac').trim()}); });
      if(cile.length<3) cile=[];
    }
    if(cile.length){
      var dl=el('div','oktiles noprint'); dl.setAttribute('aria-label','Rychlý skok');
      cile.forEach(function(c){
        var a=el('a','okt'); a.href='#'+c.el.id; if(c.g) a.style.setProperty('--g',c.g);
        a.innerHTML=(c.cis?'<i>'+c.cis+'</i>':(c.ik?'<i class="e">'+esc(c.ik)+'</i>':''))+esc(c.t)+(c.poc?' <b class="n" style="background:#64748b">'+c.poc+'</b>':'')+(c.sub?'<small>'+esc(c.sub)+'</small>':'');
        if(c.el.id==='g3'){ var n=0; (id('navrhy')||document.createElement('x')).querySelectorAll('.st').forEach(function(s){ if(/čeká/.test(s.textContent)) n++; }); if(n) a.querySelector('small').insertAdjacentHTML('beforebegin',' <b class="n" title="čeká na odpověď">'+n+'</b>'); }
        dl.appendChild(a);
      });
      if(hero) hero.appendChild(dl); else m.insertBefore(dl,m.firstChild);
      var bar=document.querySelector('nav.okbar'), top=bar?bar.offsetHeight:0;
      cile.forEach(function(c){ c.el.style.scrollMarginTop=(top+14)+'px'; });
      if(location.hash){ var t=document.getElementById(location.hash.slice(1)); if(t) setTimeout(function(){ t.scrollIntoView(); },0); }
    }
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',stav); else stav();
})();
JS;
