<?php
// Fotky při předání dveří (30. 11. 2026, přání Zdeňka): technik u zákazníka vyfotí 1) štítek s QR kódem na dveřích a 2) hotové dveře
// (pro reklamu, se souhlasem zákazníka). Fotky se ukládají ke stejnému záznamu jako ostatní fotky v kartotéce (lib/foto.php,
// $DATA/fotky/<id>/ – v kartotéce je uvidíte v okně Fotky u objednávky). Nahrává se přes predani-foto-nahraj.php (jde i u zamčené
// objednávky – po záloze je záznam zamčený a kartoteka.php by fotku odmítla). Popisky (druh stitek / dvere, souhlas s reklamou,
// kdo a kdy) jsou v $DATA/fotky/<id>/predani-fotky.json.
// Box se vkládá do stránky dveří predani.php (načítá se z lib/menu.php, protože predani.php se přes MCP nepřepisuje).
// Přehled všech fotek dveří pro reklamu: fotky-reklama.php.

function pf_popisky(int $id): array { $f = foto_dir($id) . '/predani-fotky.json'; $x = is_file($f) ? json_decode((string)file_get_contents($f), true) : null; return is_array($x) ? $x : []; }
function pf_popisky_uloz(int $id, array $p): bool { return @file_put_contents(foto_dir($id) . '/predani-fotky.json', json_encode($p, JSON_UNESCAPED_UNICODE), LOCK_EX) !== false; }

function pf_box(PDO $pdo, string $t): string {
  if (!preg_match('/^[a-f0-9]{24}$/', $t)) return '';
  try {
    $st = $pdo->prepare("SELECT id, predano_dne FROM zadosti WHERE typ='objednavka_interni' AND data_json LIKE ?");
    $st->execute(['%"predani_token":"' . $t . '"%']); $z = $st->fetch(PDO::FETCH_ASSOC);
  } catch (Throwable $e) { return ''; }
  if (!$z) return '';
  require_once __DIR__ . '/foto.php';
  $id = (int)$z['id']; $h = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8');
  $pop = pf_popisky($id); $ma = ['stitek' => [], 'dvere' => []];
  foreach (foto_seznam($id) as $f) { $p = $pop[$f['n']] ?? null; if ($p && isset($ma[$p['druh'] ?? ''])) $ma[$p['druh']][] = $f['n']; }
  $nahl = function (array $sez) use ($id, $h) {
    $o = '';
    foreach ($sez as $n) $o .= '<a href="kartoteka.php?foto=' . $id . '&amp;f=' . $h($n) . '" target="_blank"><img src="kartoteka.php?foto=' . $id . '&amp;f=' . $h($n) . '&amp;nahled=1" alt="" loading="lazy" style="width:96px;height:72px;object-fit:cover;border-radius:6px;border:1px solid #d8dde6"></a>';
    return $o ? '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0">' . $o . '</div>' : '';
  };
  $ok = fn($n) => $n ? '<span style="color:#14653a;font-weight:600">✓ ' . $n . '×</span>' : '<span style="color:#9b6a00">zatím ne</span>';
  $bs = 'display:block;width:100%;box-sizing:border-box;text-align:center;background:#1d6fb8;color:#fff;border:0;border-radius:10px;padding:14px;font:600 17px system-ui,Arial,sans-serif;cursor:pointer;margin-top:6px';
  $o = '<div class="box" id="foto-predani"><h2 style="font-size:18px;margin:0 0 4px">📷 Fotky z předání</h2>'
    . '<p class="mut" style="margin:0 0 10px">Vyfoťte u zákazníka štítek s QR kódem na dveřích a potom hotové dveře. Fotky se uloží k objednávce v kartotéce.</p>'
    . '<div style="border-top:1px solid #e4e8ee;padding-top:10px"><b>1. Štítek s QR kódem</b> ' . $ok(count($ma['stitek']))
    . '<div class="mut">Ostře a zblízka, ať jde přečíst QR kód i výrobní číslo.</div>' . $nahl($ma['stitek'])
    . '<input type="file" accept="image/*" capture="environment" id="pfStitek" hidden><button type="button" class="pfBtn" data-druh="stitek" data-vstup="pfStitek" style="' . $bs . '">📷 Vyfotit štítek s QR kódem</button></div>'
    . '<div style="border-top:1px solid #e4e8ee;padding-top:10px;margin-top:12px"><b>2. Hotové dveře</b> ' . $ok(count($ma['dvere']))
    . '<div class="mut">Celé dveře na výšku, rovně, uklizené okolí, bez lidí a bez čísla bytu / jmenovky na zvonku.</div>' . $nahl($ma['dvere'])
    . '<label style="display:flex;gap:8px;align-items:flex-start;margin:8px 0 0;font-size:15px"><input type="checkbox" id="pfReklama" style="width:20px;height:20px;flex:none;margin-top:2px"><span>Zákazník souhlasí, že fotku dveří můžeme použít v reklamě (web, Facebook, Instagram) – bez jména a adresy.</span></label>'
    . '<input type="file" accept="image/*" capture="environment" id="pfDvere" hidden multiple><button type="button" class="pfBtn" data-druh="dvere" data-vstup="pfDvere" style="' . $bs . '">📷 Vyfotit dveře</button></div>'
    . '<p id="pfStav" class="mut" style="margin:8px 0 0"></p></div>';
  $o .= '<script>(function(){var T=' . json_encode($t) . ',st=document.getElementById("pfStav");'
    . 'function zm(s,max,q){return createImageBitmap(s,{imageOrientation:"from-image"}).then(function(b){var k=Math.min(1,max/Math.max(b.width,b.height)),c=document.createElement("canvas");c.width=Math.max(1,Math.round(b.width*k));c.height=Math.max(1,Math.round(b.height*k));c.getContext("2d").drawImage(b,0,0,c.width,c.height);return new Promise(function(ok,ne){c.toBlob(function(x){x?ok(x):ne(new Error("převod"))},"image/jpeg",q)})})}'
    . 'document.querySelectorAll(".pfBtn").forEach(function(btn){var inp=document.getElementById(btn.dataset.vstup);btn.addEventListener("click",function(){inp.click()});'
    . 'inp.addEventListener("change",function(){var fs=[].slice.call(inp.files||[]);if(!fs.length)return;var druh=btn.dataset.druh,rek=druh==="dvere"&&document.getElementById("pfReklama").checked?"1":"",max=druh==="dvere"?2560:1800,hot=0,chyby=[];'
    . 'document.querySelectorAll(".pfBtn").forEach(function(b){b.disabled=true});'
    . 'function dalsi(i){if(i>=fs.length){if(hot){st.textContent="Uloženo "+hot+(chyby.length?", chyby: "+chyby.join("; "):"")+".";setTimeout(function(){location.href="predani.php?t="+T+"&foto="+Date.now()+"#foto-predani"},500)}else{st.textContent="Nepodařilo se: "+chyby.join("; ");document.querySelectorAll(".pfBtn").forEach(function(b){b.disabled=false})}return}'
    . 'st.textContent="Ukládám fotku "+(i+1)+" z "+fs.length+"…";'
    . 'Promise.all([zm(fs[i],max,0.88),zm(fs[i],320,0.75)]).then(function(b){var fd=new FormData();fd.append("t",T);fd.append("druh",druh);fd.append("reklama",rek);fd.append("foto",b[0],"foto.jpg");fd.append("nahled",b[1],"nahled.jpg");'
    . 'return fetch("predani-foto-nahraj.php",{method:"POST",body:fd,credentials:"same-origin"}).then(function(r){return r.json()})}).then(function(j){if(j.ok)hot++;else chyby.push(j.zprava||"chyba")}).catch(function(){chyby.push("fotku nelze zpracovat nebo odeslat")}).then(function(){dalsi(i+1)})}'
    . 'dalsi(0)})})})();</script>';
  return $o;
}

// Vložení boxu do predani.php (za první box s údaji o objednávce). Volá se z lib/menu.php.
function pf_hook(): void {
  static $hotovo = false; if ($hotovo) return; $hotovo = true;
  if (basename((string)($_SERVER['SCRIPT_NAME'] ?? '')) !== 'predani.php' || ($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') return;
  $t = (string)($_GET['t'] ?? ''); if (!preg_match('/^[a-f0-9]{24}$/', $t)) return;
  try { $box = pf_box(db(), $t); } catch (Throwable $e) { $box = ''; }   // spočítat hned (databáze), do stránky vložit až na konci
  if ($box === '') return;
  ob_start(function ($html) use ($box) {
    $kotva = '<dt>Záruka</dt>'; $i = strpos($html, $kotva);
    $j = $i === false ? false : strpos($html, '</dl></div>', $i);
    if ($j !== false) return substr($html, 0, $j + 11) . $box . substr($html, $j + 11);
    $k = strrpos($html, '</main>');
    return $k === false ? $html . $box : substr($html, 0, $k) . $box . substr($html, $k);
  });
}
