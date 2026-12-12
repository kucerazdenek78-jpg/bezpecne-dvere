<?php
// Zavaděč menu (12. 11. 2026, rozšířeno 15. 11. a 19. 11. 2026, 24. 11. a 26. 11. 2026): vezme původní menu.php ze zálohy ../zaloha-20261112-menu/ a doplní:
//   do skupiny ⚙️ Správa: ✉️ E-maily a příjemci (nastaveni-email.php), 🚪 Konfigurátor ERKADO – zkouška (erkado-test.php)
//   hned za Kartotéku: 📷 Předání dveří (servis.php?sken=1 – rovnou spustí skener QR z předávacího listu; 19. 11. 2026)
//   do stylu lišty: posouvání rozbaleného menu na telefonu (bd-menu-posun; 19. 11. 2026)
//   24. 11. 2026: objednávka z nabídky na byt přenáší patro, zeď, tloušťku zdi a fakturační údaje (bd_odkazy)
//   30. 11. 2026: ⚙️ Správa → 📷 Fotky dveří (reklama); na stránce dveří predani.php box „📷 Fotky z předání“ (lib/predani-foto.php)
//   26. 11. 2026: objednávka z nabídky na byt – do kontroly přidat počet dveří v nabídce a jejich přehled (pol_count / pol_prehled)
//   1. 12. 2026: „📷 Předání dveří (QR)“ jen v mobilní aplikaci (bd-qr-app)
//   1. 12. 2026: ⚙️ Správa → 🔑 Objednávky klíčů (klice.php); na stránce dveří predani.php box „🔑 Klíče navíc“, na úvodu box „🔑 Klíče navíc k objednání“ (lib/predani-klice.php)
//   1. 12. 2026: 🛠 Požadavky → ✅ Předané dveře (predane.php) – seznam předaných dveří se zárukou
// Když se cokoli nepovede, načte původní menu beze změny.
$__src = __DIR__ . '/../zaloha-20261112-menu/menu.php';
$__kod = (string)@file_get_contents($__src);
$__puv = $__kod;
$__kotva = "      ['uzivatele.php', ";
if ($__kod !== '' && strpos($__kod, 'nastaveni-email.php') === false && substr_count($__kod, $__kotva) === 1) {
  $__kod = str_replace($__kotva, "      ['nastaveni-email.php', 'E-maily a příjemci', 'nastaveni', '✉️'],\n"
    . "      ['erkado-test.php', 'Konfigurátor ERKADO (zkouška)', 'erkadotest', '🚪'],\n" . $__kotva, $__kod);
}
// 26. 11. 2026: do ⚙️ Správa přidat 📊 Přehledy prodejů (jen admin; prehledy.php)
$__kotva = "      ['uzivatele.php', ";
if ($__kod !== '' && strpos($__kod, 'prehledy.php') === false && substr_count($__kod, $__kotva) === 1) {
  $__kod = str_replace($__kotva, "      ['prehledy.php', 'Přehledy prodejů', 'prehledy', '📊'],\n" . $__kotva, $__kod);
}
// 26. 11. 2026: do ⚙️ Správa přidat 🏷️ Akce a slevy (jen admin; akce.php)
$__kotva = "      ['uzivatele.php', ";
if ($__kod !== '' && strpos($__kod, 'akce.php') === false && substr_count($__kod, $__kotva) === 1) {
  $__kod = str_replace($__kotva, "      ['akce.php', 'Akce a slevy', 'akce', '🏷️'],\n" . $__kotva, $__kod);
}
$__kotva = "  \$pol[] = ['zamereni-nove.php', ";
if ($__kod !== '' && strpos($__kod, 'servis.php?sken=1') === false && substr_count($__kod, $__kotva) === 1) {
  $__kod = str_replace($__kotva, "  \$pol[] = ['servis.php?sken=1', 'Předání dveří (QR)', 'predani', '📷'];\n" . $__kotva, $__kod);
}
// 19. 11. 2026: rozbalené menu na telefonu bylo vyšší než displej a spodní položky nešly zmáčknout (lišta je přilepená nahoře) → rozbalené menu se posouvá uvnitř; ikona pomocníka se přitom schová.
$__kotva = "  echo '<style>.bdbar{position:sticky;";
if ($__kod !== '' && strpos($__kod, 'bd-menu-posun') === false && substr_count($__kod, $__kotva) === 1) {
  $__kod = str_replace($__kotva, "  echo '<style>/*bd-menu-posun*/@media (max-width:1100px){.bdbar.otevreno{position:fixed!important;top:0;left:0;right:0;bottom:0;box-sizing:border-box;max-height:none!important;overflow-x:hidden!important;overflow-y:auto!important;align-content:flex-start;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y}.bdbar.otevreno>a{width:calc(50% - 1px);padding:11px 8px;font-size:15px}.bdbar.otevreno .bdsp summary{padding:11px 8px}.bdbar.otevreno .bdsp-m{flex-direction:row;flex-wrap:wrap;gap:0;padding-left:8px}.bdbar.otevreno .bdsp-m a{width:50%;padding:9px 6px;font-size:14px;line-height:1.2}.bdbar.otevreno~.bdpom-btn{display:none}}.bdbar{position:sticky;", $__kod);
}
// 24. 11. 2026: nabídka na byt → objednávka: přenést patro, výtah, zeď, tloušťku zdi a fakturační údaje (původní výběr přenášel jen konfiguraci a jméno)
$__kotva = '        foreach [\'jmeno\', \'prijmeni\', \'telefon\', \'email\', \'ulice\', \'mesto\', \'psc\', \'poznamka\'] as $k) { if (!empty($d[$k])) $o[$k] = $d[$k]; }';
$__kotva = str_replace('foreach [', 'foreach ([', $__kotva);
$__kotva = str_replace('] as $k) { if (!empty', '] as $k) { if (!empty', $__kotva);
if ($__kod !== '' && strpos($__kod, "'tl_zdi'") === false && substr_count($__kod, "foreach (['jmeno', 'prijmeni', 'telefon', 'email', 'ulice', 'mesto', 'psc', 'poznamka'] as \$k) { if (!empty(\$d[\$k])) \$o[\$k] = \$d[\$k]; }") === 1) {
  $__kod = str_replace("foreach (['jmeno', 'prijmeni', 'telefon', 'email', 'ulice', 'mesto', 'psc', 'poznamka'] as \$k) { if (!empty(\$d[\$k])) \$o[\$k] = \$d[\$k]; }",
    "foreach (['jmeno', 'prijmeni', 'telefon', 'email', 'ulice', 'mesto', 'psc', 'poznamka', 'vytah', 'zed', 'tl_zdi', 'vyska_cm', 'souradnice', 'doprava_km', 'doprava_cena', 'fakturace', 'fak_jmeno', 'fak_adresa', 'ic', 'platce_dph'] as \$k) { if (isset(\$d[\$k]) && \$d[\$k] !== '' && \$d[\$k] !== null && \$d[\$k] !== false) \$o[\$k] = \$d[\$k]; }\n"
    . "        if (isset(\$d['patro']) && \$d['patro'] !== '' && \$d['patro'] !== null) \$o['patro'] = \$d['patro'];", $__kod);
}
// 26. 11. 2026: objednávka z nabídky na byt – do kontroly přidat počet dveří v nabídce (objednávka bere jen první položku) a jejich krátký přehled (kontrola proti nabídce v poptavka-dvere-nova.js)
$__kotva = "        foreach (['model_kod', 'odstin', 'zarubne', 'kovani', 'kukatko', 'vlozky', 'otevirani', 'sire', 'zaruka', 'tl_zarubne'] as \$k) { \$v = \$d['polozky'][0]['cfg'][\$k] ?? ''; if (\$v !== '' && \$v !== null) \$o[\$k] = \$v; }";
if ($__kod !== '' && strpos($__kod, "'pol_count'") === false && substr_count($__kod, $__kotva) === 1) {
  $__kod = str_replace($__kotva, $__kotva . "\n"
    . "        \$o['pol_count'] = count(\$d['polozky']);\n"
    . "        if (\$o['pol_count'] > 1) { \$o['pol_prehled'] = array_values(array_map(function (\$p) { \$c = is_array(\$p['cfg'] ?? null) ? \$p['cfg'] : []; return trim(implode(' / ', array_filter([(string)(\$c['odstin'] ?? ''), (string)(\$c['kovani'] ?? ''), (\$c['sire'] ?? '') !== '' ? \$c['sire'] . ' cm' : '']))); }, \$d['polozky'])); }", $__kod);
}
// 30. 11. 2026: do ⚙️ Správa přidat 📷 Fotky dveří z předání (fotky-reklama.php)
$__kotva = "      ['uzivatele.php', ";
if ($__kod !== '' && strpos($__kod, 'fotky-reklama.php') === false && substr_count($__kod, $__kotva) === 1) {
  $__kod = str_replace($__kotva, "      ['fotky-reklama.php', 'Fotky dveří (reklama)', 'fotkyreklama', '📷'],\n" . $__kotva, $__kod);
}
// 1. 12. 2026: do ⚙️ Správa přidat 🔑 Objednávky klíčů (klice.php) – klíče navíc zapsané při předání dveří
$__kotva = "      ['uzivatele.php', ";
if ($__kod !== '' && strpos($__kod, 'klice.php') === false && substr_count($__kod, $__kotva) === 1) {
  $__kod = str_replace($__kotva, "      ['klice.php', 'Objednávky klíčů', 'klice', '🔑'],\n" . $__kotva, $__kod);
}
// 1. 12. 2026: položka „📷 Předání dveří (QR)“ jen v nainstalované aplikaci na telefonu / tabletu (Zdeněk); na počítači a v běžném prohlížeči se schová.
// Řeší se stylem a třídou bd-qr na <html> (nastaví ji skript, když je stránka v režimu aplikace a zařízení má dotykovou obrazovku). Vkládá se před styl lišty (kotva bd-menu-posun).
$__kotva = "  echo '<style>/*bd-menu-posun*/";
if ($__kod !== '' && strpos($__kod, 'bd-qr-app') === false && substr_count($__kod, $__kotva) === 1) {
  $__kod = str_replace($__kotva, <<<'BDQR'
  echo '<style>/*bd-qr-app*/html:not(.bd-qr) .bdbar a[href="servis.php?sken=1"]{display:none!important}</style><script>(function(){try{var m=function(q){return !!(window.matchMedia&&matchMedia(q).matches)};if((m("(display-mode: standalone)")||m("(display-mode: fullscreen)")||navigator.standalone===true)&&m("(pointer: coarse)"))document.documentElement.classList.add("bd-qr")}catch(e){}})();</script>';

BDQR . $__kotva, $__kod);
}
// 1. 12. 2026: do 🛠 Požadavky přidat ✅ Předané dveře (predane.php) – seznam předaných dveří se zárukou a číslem objednávky (vidí všichni přihlášení)
$__kotva = "      ['poukazy.php', 'Poukazy', 'poukazy', '🎁'],";
if ($__kod !== '' && strpos($__kod, 'predane.php') === false && substr_count($__kod, $__kotva) === 1) {
  $__kod = str_replace($__kotva, $__kotva . "\n      ['predane.php', 'Předané dveře', 'predane', '✅'],", $__kod);
}
// 1. 12. 2026: do ⚙️ Správa přidat ✉️ Hromadné e-maily (rozesilky.php) – rozesílky zákazníkům s filtrem, šablony, odhlášení (lib/rozesilky.php)
$__kotva = "      ['uzivatele.php', ";
if ($__kod !== '' && strpos($__kod, 'rozesilky.php') === false && substr_count($__kod, $__kotva) === 1) {
  $__kod = str_replace($__kotva, "      ['rozesilky.php', 'Hromadné e-maily', 'rozesilky', '✉️'],\n" . $__kotva, $__kod);
}
// 12. 12. 2026: jednotný vzhled stránek kartotéky (modrá hlavička, oddíly s ikonami, karty) jako Sklad / Volný sklad / Dodavatel – lib/vzhled-kartoteka.php.
//   Jen vzhled (CSS + skript, který přidá třídy a přesune nadpis s popisem do hlavičky). Vypnutí: přejmenovat lib/vzhled-kartoteka.php; porovnání: ?vzhled=puvodni
$__kotva = "  if (\$jeAdmin) bd_instalace_tlacitko();";
if ($__kod !== '' && strpos($__kod, 'bdv_vzhled') === false && substr_count($__kod, $__kotva) === 1) {
  $__kod = str_replace($__kotva, "  if (is_file(__DIR__ . '/vzhled-kartoteka.php')) { try { require_once __DIR__ . '/vzhled-kartoteka.php'; bdv_vzhled((string)\$skut, (string)\$akL); } catch (Throwable \$__e) {} }\n" . $__kotva, $__kod);
}
if ($__kod !== '' && $__kod !== $__puv) {
  $__tmp = __DIR__ . '/menu-' . getmypid() . '.tmp';
  if (@file_put_contents($__tmp, $__kod) === strlen($__kod)) { require $__tmp; @unlink($__tmp); }
  else { @unlink($__tmp); eval('?>' . $__kod); }
} else {
  require $__src;
}
unset($__src, $__kod, $__puv, $__kotva, $__tmp);
// Položka „Předání dveří“ otevírá Servis s ?sken=1: po načtení stránky se sám spustí skener QR.
if (basename((string)($_SERVER['SCRIPT_NAME'] ?? '')) === 'servis.php' && isset($_GET['sken'])) {
  echo '<script>window.addEventListener("load",function(){var b=document.getElementById("skenovat");if(b)b.click()});</script>';
}
// 30. 11. 2026: na stránce dveří (predani.php) box „📷 Fotky z předání“ – štítek s QR kódem a hotové dveře (lib/predani-foto.php)
if (basename((string)($_SERVER['SCRIPT_NAME'] ?? '')) === 'predani.php' && is_file(__DIR__ . '/predani-foto.php')) {
  try { require_once __DIR__ . '/predani-foto.php'; pf_hook(); } catch (Throwable $__e) {}
}
// 1. 12. 2026: na stránce dveří (predani.php) box „🔑 Klíče navíc“ pod Fotkami z předání – zápis klíče k objednání + fotka karty od vložky (lib/predani-klice.php)
if (basename((string)($_SERVER['SCRIPT_NAME'] ?? '')) === 'predani.php' && is_file(__DIR__ . '/predani-klice.php')) {
  try { require_once __DIR__ . '/predani-klice.php'; pk_hook(); } catch (Throwable $__e) {}
}
// 1. 12. 2026: na úvodní stránce (index.php) box „🔑 Klíče navíc k objednání“, dokud nějaký klíč čeká na objednání (lib/predani-klice.php)
if (basename((string)($_SERVER['SCRIPT_NAME'] ?? '')) === 'index.php' && is_file(__DIR__ . '/predani-klice.php')) {
  try { require_once __DIR__ . '/predani-klice.php'; pk_uvod_hook(); } catch (Throwable $__e) {}
}
// 11. 12. 2026: na stránce Sklad (sklad.php) nahoře tlačítko „📷 Čtečka kódů ze štítků“ (sklad-kody.php) – kontrola vyzvedávaných dílů podle čárových kódů; u převzetí přes QR rovnou pro daný list
if (basename((string)($_SERVER['SCRIPT_NAME'] ?? '')) === 'sklad.php' && !isset($_GET['davka']) && is_file(__DIR__ . '/../sklad-kody.php')) {
  $__l = isset($_GET['prevzit']) ? 'sklad-kody.php?list=' . (int)$_GET['prevzit'] : 'sklad-kody.php';
  echo '<script>document.addEventListener("DOMContentLoaded",function(){var m=document.querySelector("main");if(m)m.insertAdjacentHTML("afterbegin",' . json_encode('<div class="box nop" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><a class="btn" style="background:#7c3aed" href="' . $__l . '">📷 Čtečka kódů ze štítků</a><span class="mut">Kontrola vyzvedávaných dveří, zárubní, prahů a kování podle čárových kódů.</span></div>', JSON_UNESCAPED_UNICODE) . ')});</script>';
  unset($__l);
}
// 11. 12. 2026: 🏬 Volný sklad na centrále (sklad-volne.php, lib/sklad-volne.php) – na sklad.php box pod čtečkou kódů + štítek „📦 máme na centrále“ u objednávek,
//   na detailu objednávky / nabídky (kartoteka.php?id=) box, co k ní šlo z volného skladu, nebo upozornění „Tyhle dveře máme skladem na centrále“
if (basename((string)($_SERVER['SCRIPT_NAME'] ?? '')) === 'sklad.php' && !isset($_GET['davka']) && !isset($_GET['prevzit']) && is_file(__DIR__ . '/sklad-volne.php')) {
  try { require_once __DIR__ . '/sklad-volne.php'; sv_sklad_hook(); } catch (Throwable $__e) {}
}
if (basename((string)($_SERVER['SCRIPT_NAME'] ?? '')) === 'kartoteka.php' && isset($_GET['id']) && ctype_digit((string)$_GET['id']) && is_file(__DIR__ . '/sklad-volne.php')) {
  try { require_once __DIR__ . '/sklad-volne.php'; sv_obj_hook((int)$_GET['id']); } catch (Throwable $__e) {}
}
// 11. 12. 2026: expresní montáž ze skladu (+3 000 Kč) – na stránce dveří predani.php varování, když se termín montáže dá na pátek (lib/sklad-volne.php)
if (basename((string)($_SERVER['SCRIPT_NAME'] ?? '')) === 'predani.php' && is_file(__DIR__ . '/sklad-volne.php')) {
  try { require_once __DIR__ . '/sklad-volne.php'; sv_predani_hook(); } catch (Throwable $__e) {}
}
