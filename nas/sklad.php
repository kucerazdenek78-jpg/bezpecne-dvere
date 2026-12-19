<?php
// Sklad dveří PREMIUM 60: seznam objednaných dveří se slíbeným termínem montáže, výběr dveří k objednání ve skladu,
// list pro sklad (obrázek / text / WhatsApp) a evidence vyzvednutí. Stejná ochrana jako kartoteka.php.
// 10. 11. 2026: na listu pro sklad (stránka, obrázek i tisk) je QR kód. Kdo dveře vyzvedává, naskenuje ho mobilem (přihlášený do kartotéky)
//   → sklad.php?prevzit=<číslo listu>: dveře z listu, které ještě nejsou převzaté, jsou předvybrané a tlačítkem se zapíšou jako vyzvednuté (= skladem u nás).
// 10. 11. 2026: zárubeň se strana určuje podle dveří (pravé dveře = pravá zárubeň, levé = levá); když objednávka zárubeň nemá vyplněnou, ukáže se jen strana,
//   když je vyplněná bez strany, strana se k ní připíše (kromě „bez zárubně“). Týká se Kontroly skladu (souhrn i po kusech).
// 11. 12. 2026: do „K objednání“ jde přidat dveře NA NÁŠ SKLAD bez objednávky zákazníka (lib/sklad-volne-obj.php, tabulka sklad_volne_obj): jdou na list pro sklad
//   jako „NA SKLAD“ a po vyzvednutí se zapíšou do Volného skladu (sklad-volne.php) jako křídlo, zárubeň, práh a kování.
// 23. 11. 2026: převzetí přes QR je navíc chráněné PINem (výchozí 9767, přepis v config.php jako 'sklad_pin'), aby se dveře neodepsaly omylem.
// 19. 12. 2026 (Zdeněk): sklad rozdělený na DVA SKLADY – 🏠 Most (náš sklad) a 🏭 Karlovy Vary (KV Doors). Nahoře box „📍 Co máme skladem a kde“:
//   Most = volné kusy s misto='most' + dveře zákazníků vyzvednuté a čekající na montáž; Karlovy Vary = dveře objednané v KV Doors (na listu, k vyzvednutí)
//   + volné kusy s misto='kv'. Volný sklad (sklad_volne) má nový sloupec misto (lib/sklad-volne-zaklad.php).
require __DIR__ . '/lib/start.php';
if (pres_tunel()) {
  $host = strtolower(explode(':', $_SERVER['HTTP_HOST'] ?? '')[0]);
  $povolenyHost = strtolower((string)($cfg['kartoteka_host'] ?? 'kartoteka.dvere.app'));
  if ($host !== $povolenyHost || empty($_SERVER['HTTP_CF_ACCESS_JWT_ASSERTION'])) { http_response_code(404); exit('Not found'); }
}
require_once __DIR__ . '/lib/uzivatele.php'; $u = $_SERVER['PHP_AUTH_USER'] ?? ''; $pw = $_SERVER['PHP_AUTH_PW'] ?? '';
if (!($UZ = uziv_overit($u, $pw))) {
  header('WWW-Authenticate: Basic realm="Kartotéka"'); http_response_code(401); echo 'Přihlášení vyžadováno'; exit;
}
header('X-Robots-Tag: noindex'); header('Cache-Control: no-store');
$pdo = db(); require_once __DIR__ . '/lib/stav.php'; bd_stavy_sync($pdo);
$e = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8');
require_once __DIR__ . '/lib/sklad-volne-obj.php'; svo_init($pdo);   // 11. 12. 2026: dveře na náš sklad bez zákazníka
$kdo = (function_exists('uziv_jmeno') ? uziv_jmeno() : '') ?: (string)($UZ['login'] ?? '');
// Archiv Listů pro sklad: každý list se ukládá jako obrázek + text do /data/sklad-listy (projít i ve File Station) a je v „Historii listů" na stránce Sklad.
$LISTY_DIR = ($DATA ?: '/data') . '/sklad-listy';
function listy_soubor(string $dir, int $n, string $typ): string { return $dir . '/list-' . $n . '.' . ($typ === 'txt' ? 'txt' : 'png'); }

function sk_datum($d) { $t = strtotime((string)$d); return $t ? date('j. n. Y', $t) : ''; }
// Celý popis dveří pro list KV DOORS: šířka + strana + směr, např. „80 Levé dovnitř" (ze sire + otevirani; směr je za stranou, bez závorky s klikou).
function sk_cele_dvere(array $d): string {
  $s = trim((string)($d['sire'] ?? '')); $o = trim((string)($d['otevirani'] ?? ''));
  if ($o !== '') { $o = trim(explode('(', $o)[0]); if ($o !== '') $o = mb_strtoupper(mb_substr($o, 0, 1)) . mb_substr($o, 1); }
  if ($s === '' || mb_strtolower($s) === 'nevím') $s = '';
  return trim($s . ' ' . $o);
}
// 11. 12. 2026: obrázek odstínu PREMIUM 60 (z webu) podle názvu odstínu v objednávce
function sk_vzorek(string $odstin): string {
  static $m = ['perle' => 'cerna-perlet', 'bílá wenge' => 'bila-wenge', 'bila wenge' => 'bila-wenge', 'světlé wenge' => 'svetla-wenge', 'svetle wenge' => 'svetla-wenge', 'světlá wenge' => 'svetla-wenge',
    'ořech' => 'brazilsky-orech', 'orech' => 'brazilsky-orech', 'antracit' => 'antracit', 'ocel' => 'ocelove-seda', 'šed' => 'ocelove-seda', 'dub' => 'dub', 'bílá' => 'bila', 'bila' => 'bila'];
  $o = mb_strtolower($odstin); $sl = '';
  foreach ($m as $k => $v) if ($o !== '' && mb_strpos($o, $k) !== false) { $sl = $v; break; }
  if ($sl === '') return '<span class="ik">🚪</span>';
  return '<img class="vz" src="https://bezpecne-dvere.cz/userFiles/barva-dveri/premium60/ctverce/premium-60-' . $sl . '.png" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'">';
}
function sk_radek(array $z): array {
  $d = json_decode((string)$z['data_json'], true) ?: [];
  $ot = (string)($d['otevirani'] ?? '');
  $dvere = preg_match('/^\s*prav/iu', $ot) ? 'Pravé' : (preg_match('/^\s*lev/iu', $ot) ? 'Levé' : $ot);
  $k = (string)($d['kovani'] ?? '');
  $tvar = preg_match('/hranat/iu', $k) ? 'Hranaté ' : (preg_match('/zaoblen/iu', $k) ? 'Zaoblené ' : '');
  $bar = preg_match('/inox/iu', $k) ? 'INOX' : (preg_match('/černé|cerne/iu', $k) ? ($tvar ? 'černé' : 'Černé') : $k);
  $mont = trim(sk_datum($d['termin_datum'] ?? '') . (!empty($d['termin']) ? (!empty($d['termin_datum']) ? ' · ' : '') . $d['termin'] : ''));
  // zárubeň: strana jako u dveří (pravé dveře = pravá zárubeň)
  $zar = trim((string)($d['zarubne'] ?? ''));
  $strana = $dvere === 'Pravé' ? 'pravá' : ($dvere === 'Levé' ? 'levá' : '');
  if ($strana !== '' && !preg_match('/prav|lev|bez/iu', $zar)) $zar = $zar === '' ? ucfirst($strana) : $zar . ' ' . $strana;
  return ['id' => (int)$z['id'], 'dvere' => $dvere, 'popis' => (sk_cele_dvere($d) ?: $dvere), 'odstin' => (string)($d['odstin'] ?? ''), 'kovani' => $tvar . $bar, 'cislo' => (string)($d['obj_cislo'] ?? $z['cislo']),
    'montaz' => $mont, 'razeni' => (string)($d['termin_datum'] ?? '9999-12-31'), 'zakaznik' => trim(($d['jmeno'] ?? '') . ' ' . ($d['prijmeni'] ?? '')), 'mesto' => (string)($d['mesto'] ?? ''), 'sirka' => (string)($d['sire'] ?? ''), 'zarubne' => $zar,
    'stav' => (string)$z['stav'], 'sklad_stav' => (string)($z['sklad_stav'] ?? ''), 'davka' => (int)($z['sklad_davka'] ?? 0)];
}
function sk_nacti($pdo): array {
  $out = [];
  foreach ($pdo->query("SELECT * FROM zadosti WHERE typ='objednavka_interni' AND stav NOT IN ('storno')") as $z) {
    $d = json_decode((string)$z['data_json'], true) ?: [];
    if (($d['model_kod'] ?? '') !== 'premium60' && stripos((string)($d['model'] ?? ''), 'premium 60') === false) continue;
    $out[] = sk_radek($z);
  }
  usort($out, fn($a, $b) => [$a['razeni'], $a['cislo']] <=> [$b['razeni'], $b['cislo']]);
  return $out;
}

// ── akce ──
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $ids = array_values(array_filter(array_map('intval', (array)($_POST['ids'] ?? []))));
  $akce = $_POST['akce'] ?? '';
  $vids = array_values(array_filter(array_map('intval', (array)($_POST['vids'] ?? []))));   // dveře na náš sklad (sklad_volne_obj)
  if (isset($_POST['svo_smazat'])) { svo_smazat($pdo, (int)$_POST['svo_smazat']); header('Location: sklad.php'); exit; }
  if ($akce === 'svo_pridat') { $n = svo_pridat($pdo, $_POST, $kdo); header('Location: sklad.php?' . ($n ? 'svo_pridano=' . $n : 'svo_chyba=1&svo=1')); exit; }
  if ($akce === 'ulozit_png') {   // archiv: obrázek listu vygenerovaný v prohlížeči se uloží na server (bez přesměrování)
    header('Content-Type: application/json');
    $dv = (int)($_POST['davka'] ?? 0); $png = (string)($_POST['png'] ?? '');
    if ($dv > 0 && strncmp($png, 'data:image/png;base64,', 22) === 0) {
      $bin = base64_decode(substr($png, 22), true);
      if ($bin !== false && strlen($bin) > 100) {
        if (!is_dir($LISTY_DIR)) @mkdir($LISTY_DIR, 0775, true);
        @file_put_contents(listy_soubor($LISTY_DIR, $dv, 'png'), $bin);
        echo json_encode(['ok' => true]); exit;
      }
    }
    echo json_encode(['ok' => false]); exit;
  }
  if ($akce === 'davka' && ($ids || $vids)) {
    $pdo->prepare('INSERT INTO sklad_davky (vytvoreno, poznamka) VALUES (?,?)')->execute([date('Y-m-d H:i:s'), mb_substr(trim((string)($_POST['poznamka'] ?? '')), 0, 500)]);
    $did = (int)$pdo->lastInsertId();
    $up = $pdo->prepare("UPDATE zadosti SET sklad_stav='objednano', sklad_davka=? WHERE id=? AND typ='objednavka_interni'");
    foreach ($ids as $i) $up->execute([$did, $i]);
    svo_do_listu($pdo, $vids, $did);
    header('Location: sklad.php?davka=' . $did); exit;
  }
  if ($akce === 'vyzvednuto' && ($ids || $vids)) {
    if (!empty($_POST['qr'])) {   // převzetí přes naskenovaný QR z listu pro sklad – chráněno PINem (aby se dveře neodepsaly omylem)
      $ipk = klient_ip(); $listId = (int)($_POST['list'] ?? 0);
      $q = $pdo->prepare("SELECT COUNT(*) FROM pokusy WHERE ip=? AND typ='skladpin' AND cas>?"); $q->execute([$ipk, time() - 600]);
      if ((int)$q->fetchColumn() >= 12) { header('Location: sklad.php?prevzit=' . $listId . '&pinblok=1'); exit; }
      $pin = preg_replace('/\D+/', '', (string)($_POST['pin'] ?? ''));
      if ($pin === '' || !hash_equals((string)($cfg['sklad_pin'] ?? '9767'), $pin)) {
        $pdo->prepare("INSERT INTO pokusy (ip, typ, cas) VALUES (?, 'skladpin', ?)")->execute([$ipk, time()]);
        header('Location: sklad.php?prevzit=' . $listId . '&pinchyba=1'); exit;
      }
      $pdo->prepare("DELETE FROM pokusy WHERE ip=? AND typ='skladpin'")->execute([$ipk]);
    }
    $up = $pdo->prepare("UPDATE zadosti SET sklad_stav='vyzvednuto' WHERE id=?"); foreach ($ids as $i) $up->execute([$i]);
    $nv = $vids ? svo_prevzit($pdo, $vids, $kdo) : 0;   // dveře na náš sklad → díly do Volného skladu
    if (!empty($_POST['qr'])) { header('Location: sklad.php?prevzato=' . count($ids) . ($nv ? '&navolne=' . $nv : '')); exit; }
    if ($nv) { header('Location: sklad.php?navolne=' . $nv); exit; }
  }
  if ($akce === 'zpet' && ($ids || $vids)) { $up = $pdo->prepare("UPDATE zadosti SET sklad_stav=NULL, sklad_davka=NULL WHERE id=?"); foreach ($ids as $i) $up->execute([$i]); svo_zpet($pdo, $vids); }
  header('Location: sklad.php'); exit;
}

if (isset($_GET['stahni'])) {   // stažení uloženého listu z archivu (obrázek / text)
  $n = (int)$_GET['stahni']; $typ = (($_GET['typ'] ?? '') === 'txt') ? 'txt' : 'png';
  $f = listy_soubor($LISTY_DIR, $n, $typ);
  if ($n > 0 && is_file($f)) {
    header('Content-Type: ' . ($typ === 'txt' ? 'text/plain; charset=utf-8' : 'image/png'));
    header('Content-Disposition: attachment; filename="List-pro-sklad-' . $n . '.' . $typ . '"');
    header('Content-Length: ' . filesize($f)); readfile($f); exit;
  }
  http_response_code(404); exit('Soubor nenalezen');
}

$vse = array_merge(sk_nacti($pdo), svo_nacti($pdo));   // + dveře na náš sklad (id < 0, vid = id v sklad_volne_obj)
$chk = fn($r) => $r['id'] > 0 ? 'name="ids[]" value="' . $r['id'] . '"' : 'name="vids[]" value="' . $r['vid'] . '"';
$cisloHtml = fn($r) => $r['id'] > 0 ? '<a href="kartoteka.php?id=' . $r['id'] . '">' . htmlspecialchars($r['cislo'], ENT_QUOTES, 'UTF-8') . '</a>' : '<span class="chip svo">🏬 NA SKLAD</span>';
$davka = isset($_GET['davka']) ? (int)$_GET['davka'] : 0;
$prevzit = isset($_GET['prevzit']) ? (int)$_GET['prevzit'] : 0;
$qrUrl = 'https://' . (string)($cfg['kartoteka_host'] ?? 'kartoteka.dvere.app') . '/sklad.php?prevzit=' . $davka;   // QR na listu pro sklad
?><!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<link rel="manifest" href="kartoteka-manifest.php" crossorigin="use-credentials"><link rel="icon" href="kartoteka-192.png"><link rel="apple-touch-icon" href="kartoteka-192.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Kartotéka"><title>Sklad dveří – Bezpečné dveře</title><style>
body{font:15px/1.45 system-ui,Arial,sans-serif;margin:0;background:#f3f5f8;color:#1b2430}
header{background:#14233b;color:#fff;padding:10px 16px;display:flex;gap:16px;align-items:center;flex-wrap:wrap}header a{color:#cfe0ff}
main{max-width:1100px;margin:0 auto;padding:16px}
.box{background:#fff;border-radius:10px;padding:14px 16px;margin-bottom:14px;box-shadow:0 1px 3px #0002}
table{border-collapse:collapse;width:100%}th,td{padding:7px 8px;border-bottom:1px solid #e4e8ee;text-align:left;vertical-align:top}th{font-size:13px;color:#5a6676}
.btn,button{background:#1f5fbf;color:#fff;border:0;border-radius:8px;padding:9px 14px;font:inherit;cursor:pointer;text-decoration:none;display:inline-block}
.btn.sec,button.sec{background:#e6ebf3;color:#1b2430}.mut{color:#6b7787;font-size:13px}.chip{border-radius:999px;padding:2px 9px;font-size:12px;background:#e6ebf3}
.chip.ok{background:#d9f2e0;color:#14653a}.chip.warn{background:#fff0cc;color:#7a5200}
textarea{width:100%;box-sizing:border-box;font:inherit;padding:8px;border:1px solid #c9d1dc;border-radius:8px}
.list{background:#d9ead3;border-radius:6px;padding:14px 18px;max-width:760px}.list table td,.list table th{border:0;font-size:18px;padding:3px 10px 3px 0;color:#2d4a1f}.list th{background:#f3e0d0;color:#442;font-size:17px;padding:5px 10px 5px 4px}
.pinbox{margin:14px 0 4px}.pinbox input{font-size:22px;letter-spacing:6px;padding:10px 12px;border:1px solid #c9d1dc;border-radius:8px;width:180px}
.hero{background:linear-gradient(135deg,#17305a 0%,#1f5fbf 100%);color:#fff}.hero h2{color:#fff;margin:0 0 10px;font-size:22px}
.kroky{list-style:none;counter-reset:k;display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;padding:0;margin:0 0 12px}
.kroky li{counter-increment:k;background:#ffffff1f;color:#fff;border-radius:10px;padding:8px 10px 8px 42px;position:relative;font-size:14px}
.kroky li::before{content:counter(k);position:absolute;left:10px;top:9px;width:22px;height:22px;border-radius:50%;background:#fff;color:#1f5fbf;font-weight:700;font-size:13px;display:flex;align-items:center;justify-content:center}
.kroky span{display:block;color:#d6e2f7;font-size:12.5px}
.kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px}
.kpi>*{border-radius:12px;padding:10px 12px;font-size:13px;color:#35414f;text-decoration:none;background:#fff;display:block;box-shadow:0 2px 6px #0003}
.kpi i{font-style:normal;font-size:18px;float:right;opacity:.8}.kpi b{display:block;font-size:26px;line-height:1.1;color:#1b2430}.kpi small{color:#0f766e;font-weight:600}
.kpi .k1{border-top:4px solid #1f5fbf}.kpi .k2{border-top:4px solid #7c3aed}.kpi .k3{border-top:4px solid #ea580c}.kpi .k4{border-top:4px solid #64748b}.kpi .k5{border-top:4px solid #0f766e}.kpi .kc{border-top:4px solid #dc2626}.kpi .kc b{color:#b42318}
h3.odd{display:flex;align-items:center;gap:8px;font-size:18px;margin:0 0 10px;padding-bottom:8px;border-bottom:3px solid #e4e8ee}h3.odd span{margin-left:auto;font-size:13px;font-weight:400;color:#6b7787}
h3.odd i{font-style:normal;width:36px;height:36px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:18px;background:#eef1f5}
h3.o-1{border-color:#1f5fbf}h3.o-1 i{background:#e3ecfb}h3.o-2{border-color:#7c3aed}h3.o-2 i{background:#efe7fd}h3.o-3{border-color:#ea580c}h3.o-3 i{background:#fdeadf}h3.o-4{border-color:#64748b}
h4{margin:12px 0 6px;font-size:15px;color:#35414f}
.mrizka{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(330px,100%),1fr));gap:10px;align-items:start;margin:8px 0}
.dk{display:flex;gap:10px;align-items:flex-start;border:1px solid #e1e6ee;border-left:5px solid #1f5fbf;border-radius:12px;padding:10px 12px;background:#fff}
#k-vyz .dk{border-left-color:#7c3aed}#k-mont .dk{border-left-color:#ea580c}.dk.na{border-left-color:#0f766e;background:#f0fdfa}
.dk:has(.dch input:checked){border-color:#1f5fbf;box-shadow:0 0 0 3px #1f5fbf33;background:#f5f9ff}
.dch{display:flex;align-items:center;align-self:stretch;padding-right:2px;cursor:pointer}.dch input{width:24px;height:24px;margin:0;cursor:pointer}
.vz{width:56px;height:56px;border-radius:10px;object-fit:cover;background:#eef1f5;flex:none;box-shadow:0 0 0 1px #0001}.ik{width:56px;height:56px;border-radius:10px;background:#f3f6fb;display:flex;align-items:center;justify-content:center;font-size:26px;flex:none}
.dt{min-width:0;flex:1}.dn{font-weight:700;font-size:16px;line-height:1.3}.dz{margin-top:4px;font-size:14px}
.tagy{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}.tg{background:#eef1f5;border-radius:6px;padding:1px 8px;font-size:13px;color:#35414f}
.dm{flex:none;text-align:center;font-weight:700;font-size:14px;background:#fff4e5;color:#9a3412;border-radius:10px;padding:6px 8px;min-width:74px}.dm small{display:block;font-weight:400;font-size:11px;color:#8a5a2b}.dm.bez{background:#f3f6fb;color:#6b7787}
.dk.na .dm{background:#ccfbf1;color:#0f5f58;font-size:20px}.dk.na .dm small{color:#0f5f58}
.lista{display:flex;gap:10px;align-items:center;flex-wrap:wrap}button.mini,.btn.mini{padding:5px 10px;font-size:13px}button.velke{padding:12px 18px;font-size:16px}
.prazdno{color:#6b7787;background:#f7f9fc;border-radius:8px;padding:10px 12px}
.souhrn{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(320px,100%),1fr));gap:8px}.sh{display:flex;gap:10px;align-items:center;border:1px solid #e4e8ee;border-radius:12px;padding:8px 10px}.sh .n{font-size:22px;color:#1f5fbf}
.tw{overflow-x:auto}
h3.o-5{border-color:#0f766e}h3.o-5 i{background:#ccfbf1}
.kde{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(360px,100%),1fr));gap:12px}
.kde-s{border:1px solid #e1e6ee;border-top:6px solid #16a34a;border-radius:12px;padding:10px 12px;background:#fbfdfb}.kde-s.s-kv{border-top-color:#9333ea;background:#fcfaff}
.kde-h{font-size:19px;display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.kde-h span{color:#6b7787;font-size:13px}.kde-h em{margin-left:auto;font-style:normal;font-weight:700;font-size:15px;background:#dcfce7;color:#14653a;border-radius:999px;padding:2px 10px}.s-kv .kde-h em{background:#f3e8ff;color:#6b21a8}
.kde h4{margin:12px 0 4px;font-size:14px}
.kde-l{list-style:none;margin:0;padding:0}.kde-l li{display:flex;gap:8px;align-items:center;padding:5px 0;border-bottom:1px dashed #e4e8ee;font-size:14px}.kde-l li:last-child{border-bottom:0}
.kde-l .vz,.kde-l .ik{width:34px;height:34px;border-radius:8px;font-size:18px}.kde-rez{color:#9a3412;font-size:12.5px;font-weight:600}
@media(max-width:700px){main{padding:10px}.box{padding:12px}.tabm tr:first-child{display:none}.tabm tr{display:block;border-bottom:1px solid #e4e8ee;padding:6px 0}.tabm td{display:inline-block;border:0;padding:2px 8px 2px 0}.dm{min-width:62px;font-size:13px}.vz,.ik{width:46px;height:46px}}
@media(max-width:700px){.hide-m{display:none}}@media print{header,.nop{display:none}body{background:#fff}.box{box-shadow:none}}
</style></head><body><?php require_once __DIR__ . '/lib/menu.php'; bd_bar('sklad'); ?><main>
<?php if (!empty($_GET['prevzato'])): ?><div class="box" style="background:#d9f2e0;color:#14653a;font-size:17px">✅ Zapsáno: <?= (int)$_GET['prevzato'] ?> ks dveří je u nás (vyzvednuto, skladem).</div><?php endif; ?>
<?php if (isset($_GET['navolne'])): ?><div class="box" style="background:#ccfbf1;color:#0f5f58;font-size:17px">🏬 <?= (int)$_GET['navolne'] ?> ks dveří na náš sklad je zapsáno ve <a href="sklad-volne.php">Volném skladu</a> (křídlo, zárubeň, práh a kování zvlášť). Štítky k nim můžeš načíst v ✏️ Upravit.</div><?php endif; ?>
<?php if (isset($_GET['svo_pridano'])): ?><div class="box nop" style="background:#ccfbf1;color:#0f5f58">➕ Přidáno <?= (int)$_GET['svo_pridano'] ?> ks dveří na náš sklad do „K objednání“. Zaškrtni je a vytvoř list pro sklad.</div><?php endif; ?>
<?php if (isset($_GET['svo_chyba'])): ?><div class="box nop" style="background:#fde2e2;color:#9b1c1c">Dveře na sklad se nepřidaly – vyber barvu, stranu, šířku a kování.</div><?php endif; ?>
<?php if ($prevzit):
  $rad = array_values(array_filter($vse, fn($r) => $r['davka'] === $prevzit));
  $zbyva = array_values(array_filter($rad, fn($r) => $r['sklad_stav'] === 'objednano')); ?>
  <div class="box"><h2 style="margin-top:0">📦 Převzetí dveří ze skladu – list č. <?= $prevzit ?></h2>
  <?php if (isset($_GET['pinchyba'])): ?><div style="background:#fde2e2;color:#9b1c1c;border-radius:8px;padding:10px 14px;margin:0 0 10px;font-size:16px">Špatný PIN. Zkuste to prosím znovu.</div><?php endif; ?>
  <?php if (isset($_GET['pinblok'])): ?><div style="background:#fde2e2;color:#9b1c1c;border-radius:8px;padding:10px 14px;margin:0 0 10px;font-size:16px">Příliš mnoho pokusů. Zkuste to prosím za 10 minut.</div><?php endif; ?>
  <?php if (!$rad): ?><p>List č. <?= $prevzit ?> nenalezen (nebo už v něm nic není). <a href="sklad.php">Sklad</a></p>
  <?php elseif (!$zbyva): ?><p>Všechny dveře z tohoto listu už jsou zapsané jako vyzvednuté (u nás). <a href="sklad.php">Sklad</a></p>
  <?php else: ?><p>Zkontroluj, které dveře opravdu bereš, a potvrď. Zapíšou se jako <b>vyzvednuté – skladem u nás</b>.</p>
    <form method="post"><input type="hidden" name="akce" value="vyzvednuto"><input type="hidden" name="qr" value="1"><input type="hidden" name="list" value="<?= $prevzit ?>">
    <?php foreach ($zbyva as $r): ?><label style="display:flex;gap:12px;align-items:flex-start;padding:12px 4px;border-bottom:1px solid #e4e8ee;font-size:17px<?= $r['id'] < 0 ? ';background:#f0fdfa' : '' ?>"><input type="checkbox" <?= $chk($r) ?> checked style="width:26px;height:26px;flex:none">
      <span><b><?= $e($r['dvere'] . ' · ' . $r['odstin'] . ' · ' . $r['kovani']) ?></b><?= $r['sirka'] ? ' · šířka ' . $e($r['sirka']) : '' ?><br><span class="mut"><?php if ($r['id'] < 0): ?>🏬 NA NÁŠ SKLAD – zapíše se do Volného skladu<?= !empty($r['sada']) ? ' (křídlo, zárubeň, práh, kování)' : ' (jen křídlo)' ?><?php else: ?>obj. <?= $e($r['cislo']) ?><?= $r['zakaznik'] ? ' · ' . $e($r['zakaznik']) : '' ?><?= $r['montaz'] ? ' · montáž ' . $e($r['montaz']) : '' ?><?php endif; ?></span></span></label><?php endforeach; ?>
    <p class="pinbox"><label><b>PIN pro převzetí</b><br><input name="pin" inputmode="numeric" pattern="[0-9]*" autocomplete="off" required placeholder="PIN"></label></p>
    <p><button style="width:100%;padding:16px;font-size:18px;background:#16a34a">✅ Převzato – dveře jsou u nás</button></p></form>
    <?php if (count($zbyva) < count($rad)): ?><p class="mut"><?= count($rad) - count($zbyva) ?> ks z listu už bylo zapsáno dřív.</p><?php endif; ?>
  <?php endif; ?></div>
<?php elseif ($davka):
  $st = $pdo->prepare('SELECT * FROM sklad_davky WHERE id=?'); $st->execute([$davka]); $dv = $st->fetch(PDO::FETCH_ASSOC);
  $rad = array_values(array_filter($vse, fn($r) => $r['davka'] === $davka));
  if (!$dv || !$rad): ?><p>Dávka nenalezena. <a href="sklad.php">Zpět</a></p><?php else:
  $datum = sk_datum($dv['vytvoreno']); $pozn = (string)$dv['poznamka'];
  $text = "Objednávka dveří PREMIUM 60 – $datum\n\n" . implode("\n", array_map(fn($r) => '• ' . trim($r['popis'] . ' – ' . $r['odstin'] . ' – ' . $r['kovani'] . ' – č. obj. ' . $r['cislo']), $rad)) . ($pozn !== '' ? "\n\n$pozn" : '');
  if (!is_file(listy_soubor($LISTY_DIR, $davka, 'txt'))) { if (!is_dir($LISTY_DIR)) @mkdir($LISTY_DIR, 0775, true); @file_put_contents(listy_soubor($LISTY_DIR, $davka, 'txt'), $text); }   // archiv: text listu
  $pngJeUlozen = is_file(listy_soubor($LISTY_DIR, $davka, 'png')); ?>
  <div class="box nop"><a href="sklad.php" style="float:right">← Sklad (historie listů)</a><b>List pro sklad č. <?= (int)$davka ?></b> – vytvořeno <?= $e($datum) ?>. Dveře jsou označeny jako „objednáno ve skladu".
    <p><button id="bShare">Sdílet obrázek (WhatsApp…)</button> <button class="sec" id="bPng">Stáhnout obrázek</button> <button class="sec" id="bCopy">Kopírovat text</button>
    <a class="btn sec" target="_blank" rel="noopener" href="https://wa.me/?text=<?= rawurlencode($text) ?>">Poslat textem přes WhatsApp</a> <button class="sec" onclick="print()">Tisk</button></p>
    <div class="mut" id="msg"></div></div>
  <div class="list"><table><tr><th>Dveře</th><th>Odstín</th><th>Kování</th><th>Číslo obj.</th></tr>
    <?php foreach ($rad as $r): ?><tr><td><?= $e($r['popis']) ?></td><td><?= $e($r['odstin']) ?></td><td><?= $e($r['kovani']) ?></td><td><?= $e($r['cislo']) ?></td></tr><?php endforeach; ?></table>
    <?php if ($pozn !== ''): ?><p style="font-size:19px;margin:16px 0 4px"><?= nl2br($e($pozn)) ?></p><?php endif; ?><p class="mut" style="margin:8px 0 0">Ze dne <?= $e($datum) ?></p>
    <div style="display:flex;gap:14px;align-items:center;margin-top:12px;background:#fff;border-radius:6px;padding:10px"><img id="qrImg" alt="QR kód pro převzetí" width="132" height="132">
      <div style="font-size:15px;color:#2d4a1f"><b>Při vyzvednutí naskenujte mobilem</b><br>dveře se zapíšou jako převzaté – skladem u nás (list č. <?= $davka ?>).</div></div></div>
  <script src="qrcode.js"></script>
  <script>
  var QRURL = <?= json_encode($qrUrl) ?>, QR = null;
  try { QR = qrcode(0, 'M'); QR.addData(QRURL); QR.make(); document.getElementById('qrImg').src = QR.createDataURL(4, 2); } catch (e) { QR = null; }
  var ROWS = <?= json_encode(array_map(fn($r) => [$r['popis'], $r['odstin'], $r['kovani'], $r['cislo']], $rad), JSON_UNESCAPED_UNICODE) ?>, POZN = <?= json_encode($pozn, JSON_UNESCAPED_UNICODE) ?>, DATUM = <?= json_encode($datum) ?>, TEXT = <?= json_encode($text, JSON_UNESCAPED_UNICODE) ?>;
  function kresli() {
    var f = '34px Arial,Helvetica,sans-serif', pad = 28, rh = 56, cols = [0, 330, 690, 1030], W = 1320, notes = POZN ? POZN.split('\n') : [];
    var H = pad + rh * (ROWS.length + 1) + (notes.length ? 40 + notes.length * 50 : 0) + 90 + (QR ? 250 : 0);
    var c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = '#d9ead3'; x.fillRect(40, 20, W - 80, H - (QR ? 40 : 90)); x.fillStyle = '#f3e0d0'; x.fillRect(40, 20, W - 80, rh);
    x.font = f; x.fillStyle = '#3b3b3b'; var ox = 70, y = 20 + 40;
    ['Dveře', 'Odstín', 'Kování', 'Číslo obj.'].forEach(function (t, i) { x.fillText(t, ox + cols[i], y); });
    ROWS.forEach(function (r, k) { y += rh; r.forEach(function (t, i) { x.fillText(t, ox + cols[i], y); }); });
    if (notes.length) { y += 70; notes.forEach(function (t) { x.fillText(t, ox, y); y += 50; }); }
    x.font = '28px Arial'; x.fillStyle = '#555'; x.fillText('Ze dne ' + DATUM, 70, H - 40 - (QR ? 250 : 0));
    if (QR) { var n = QR.getModuleCount(), s = Math.floor(210 / (n + 4)), qx = 70, qy = H - 265, z = s * (n + 4);
      x.fillStyle = '#fff'; x.fillRect(qx, qy, z, z); x.fillStyle = '#000';
      for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) if (QR.isDark(i, j)) x.fillRect(qx + (j + 2) * s, qy + (i + 2) * s, s, s);
      x.fillStyle = '#2d4a1f'; x.font = 'bold 30px Arial'; x.fillText('Při vyzvednutí naskenujte mobilem', qx + z + 30, qy + 80);
      x.font = '26px Arial'; x.fillText('dveře se zapíšou jako převzaté – skladem u nás', qx + z + 30, qy + 125); x.fillText('(list č. ' + <?= (int)$davka ?> + ')', qx + z + 30, qy + 165); }
    return c;
  }
  function blob() { return new Promise(function (ok) { kresli().toBlob(ok, 'image/png'); }); }
  var m = document.getElementById('msg');
  document.getElementById('bPng').onclick = function () { blob().then(function (b) { var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'Objednavka-dveri-' + DATUM.replace(/\D+/g, '-') + '.png'; a.click(); }); };
  document.getElementById('bCopy').onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(TEXT) : Promise.reject()).then(function () { m.textContent = 'Text zkopírován.'; }, function () { m.textContent = 'Kopírování se nepovedlo – použijte tlačítko WhatsApp.'; }); };
  document.getElementById('bShare').onclick = function () { blob().then(function (b) {
    var file = new File([b], 'objednavka-dveri.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file], text: 'Objednávka dveří ' + DATUM }).catch(function () {});
    else { m.textContent = 'Sdílení obrázku tenhle prohlížeč neumí – obrázek se stáhl, pošlete ho z galerie.'; document.getElementById('bPng').click(); } }); };
  <?php if (!$pngJeUlozen): ?>
  // archiv: obrázek listu ještě není uložený na serveru → vygeneruj a tiše ulož (do složky sklad-listy)
  try { var du = kresli().toDataURL('image/png'); var fd = new FormData(); fd.append('akce', 'ulozit_png'); fd.append('davka', '<?= (int)$davka ?>'); fd.append('png', du); fetch('sklad.php', { method: 'POST', body: fd, credentials: 'same-origin' }); } catch (e) {}
  <?php endif; ?>
  </script>
<?php endif; else:
  // 11. 12. 2026 (Zdeněk): nový vzhled jako Volný sklad – modrá hlavička s kroky a počty, oddíly s kartami a obrázky odstínů
  $k_obj = array_values(array_filter($vse, fn($r) => $r['sklad_stav'] === '' && !in_array($r['stav'], ['namontovano', 'vyrizeno'], true)));
  $ve_skladu = array_values(array_filter($vse, fn($r) => $r['sklad_stav'] === 'objednano'));
  $vyz = array_values(array_filter($vse, fn($r) => $r['id'] > 0 && $r['sklad_stav'] === 'vyzvednuto' && !in_array($r['stav'], ['namontovano', 'vyrizeno'], true)));
  $davky = $pdo->query('SELECT d.id, d.vytvoreno, d.poznamka, ((SELECT COUNT(*) FROM zadosti z WHERE z.sklad_davka = d.id) + (SELECT COUNT(*) FROM sklad_volne_obj o WHERE o.davka = d.id)) AS n FROM sklad_davky d ORDER BY d.id DESC')->fetchAll(PDO::FETCH_ASSOC);
  $naSklad = count(array_filter(array_merge($k_obj, $ve_skladu), fn($r) => $r['id'] < 0));
  $pocVolne = (int)$pdo->query("SELECT COUNT(*) FROM sklad_volne WHERE stav='skladem' AND druh='dvere'")->fetchColumn();
  // 19. 12. 2026: dva sklady – volné kusy podle místa (Most / Karlovy Vary) + rezervace k objednávkám
  $svKusy = []; $svRez = [];
  try {
    require_once __DIR__ . '/lib/sklad-volne.php'; sv_init($pdo);
    $svKusy = $pdo->query("SELECT * FROM sklad_volne WHERE stav='skladem' ORDER BY druh, dekor, strana, sirka, popis, id")->fetchAll(PDO::FETCH_ASSOC);
    if (function_exists('sv_rezervace')) $svRez = sv_rezervace($pdo);
  } catch (Throwable $__e) { error_log('sklad.php misto: ' . $__e->getMessage()); }
  $svMisto = fn(array $r) => (($r['misto'] ?? 'most') === 'kv') ? 'kv' : 'most';
  // volné kusy jednoho skladu seskupené podle provedení: [[ikona, popis, počet, [rezervováno pro…]]]
  $svSkupiny = function (string $m) use ($svKusy, $svRez, $svMisto): array {
    $ik = ['dvere' => '🚪', 'zarubne' => '🔲', 'prah' => '➖', 'kovani' => '🔩', 'zamek' => '🔐', 'jine' => '📦'];
    $poradi = ['dvere' => 0, 'zarubne' => 1, 'prah' => 2, 'kovani' => 3, 'zamek' => 4, 'jine' => 5];
    $g = [];
    foreach ($svKusy as $r) {
      if ($svMisto($r) !== $m) continue;
      $txt = function_exists('sv_popis') ? sv_popis($r) : trim($r['druh'] . ' ' . $r['dekor'] . ' ' . $r['popis']);
      $k = ($poradi[$r['druh']] ?? 9) . '|' . $txt;
      $g[$k] = $g[$k] ?? ['ik' => $ik[$r['druh']] ?? '📦', 'txt' => $txt, 'dekor' => (string)$r['dekor'], 'n' => 0, 'rez' => []];
      $g[$k]['n']++;
      if (isset($svRez[(int)$r['id']])) $g[$k]['rez'][] = $svRez[(int)$r['id']]['cislo'];
    }
    ksort($g); return array_values($g);
  };
  $mostVolne = $svSkupiny('most'); $kvVolne = $svSkupiny('kv');
  $nMost = count(array_filter($svKusy, fn($r) => $svMisto($r) === 'most')); $nKv = count($svKusy) - $nMost;
  // karta jedněch dveří (s volitelným zaškrtávátkem)
  $karta = function (array $r, bool $s_chk, string $extra = '') use ($e, $chk, $cisloHtml): string {
    $na = $r['id'] < 0;
    $h = '<div class="dk' . ($na ? ' na' : '') . '">' . ($s_chk ? '<label class="dch"><input type="checkbox" ' . $chk($r) . '></label>' : '')
      . sk_vzorek($r['odstin']) . '<div class="dt"><div class="dn">' . $e($na ? $r['popis'] : ($r['popis'] ?: $r['dvere'])) . '</div>'
      . '<div class="tagy">' . ($r['odstin'] !== '' ? '<span class="tg">' . $e($r['odstin']) . '</span>' : '') . ($r['kovani'] !== '' && $r['kovani'] !== '–' ? '<span class="tg">🔩 ' . $e($r['kovani']) . '</span>' : '')
      . ($na && empty($r['sada']) ? '<span class="tg">jen křídlo</span>' : ($na ? '<span class="tg">+ zárubeň, práh</span>' : '')) . '</div>'
      . '<div class="dz">' . $cisloHtml($r) . ($na ? '' : ($r['zakaznik'] !== '' ? ' · ' . $e(trim($r['zakaznik'] . ($r['mesto'] ? ', ' . $r['mesto'] : ''))) : '')) . '</div>'
      . ($na && $r['poznamka'] !== '' ? '<div class="mut">' . $e($r['poznamka']) . '</div>' : '') . $extra . '</div>'
      . '<div class="dm' . ($r['montaz'] ? '' : ' bez') . '">' . ($na ? '🏬<small>na sklad</small>' : ($r['montaz'] ? '<small>montáž</small>' . $e($r['montaz']) : '<small>montáž</small>neurčena')) . '</div></div>';
    return $h;
  };
  $vyberVse = '<button type="button" class="sec mini" onclick="var c=this.closest(\'form\').querySelectorAll(\'.dch input\'),z=[].some.call(c,function(x){return !x.checked});c.forEach(function(x){x.checked=z})">☑ Vybrat vše / nic</button>'; ?>
  <div class="box hero"><h2>📦 Sklad dveří PREMIUM 60 (KV Doors)</h2>
    <ol class="kroky"><li>Vyber dveře k objednání<span>objednávky zákazníků nebo ➕ dveře na náš sklad</span></li><li>Vytvoř list pro sklad<span>pošli ho do skladu (WhatsApp, obrázek, tisk)</span></li><li>Při vyzvednutí naskenuj QR z listu<span>dveře se zapíšou jako „u nás“, na sklad do Volného skladu</span></li></ol>
    <div class="kpi"><a class="k1" href="#k-obj"><i>🛒</i><b><?= count($k_obj) ?></b>k objednání</a><a class="k2" href="#k-vyz"><i>🚚</i><b><?= count($ve_skladu) ?></b>v KV Doors, k vyzvednutí</a><a class="k3" href="#k-mont"><i>🔧</i><b><?= count($vyz) ?></b>v Mostě, čeká na montáž</a><a class="k5" href="sklad-volne.php"><i>🏬</i><b><?= $pocVolne ?></b>volných křídel<?= $pocVolne ? '<br><small>Most ' . count(array_filter($svKusy, fn($r) => $r['druh'] === 'dvere' && $svMisto($r) === 'most')) . ' · KV ' . count(array_filter($svKusy, fn($r) => $r['druh'] === 'dvere' && $svMisto($r) === 'kv')) . '</small>' : '' ?><?= $naSklad ? '<br><small>+ ' . $naSklad . ' objednáváme</small>' : '' ?></a></div></div>

  <?php
    // řádek dveří zákazníka / dveří na náš sklad v boxu „Co máme skladem a kde“
    $kdeRadek = function (array $r, string $extra = '') use ($e): string {
      $na = $r['id'] < 0;
      return '<li>' . sk_vzorek($r['odstin']) . '<div><b>' . $e($r['popis'] ?: $r['dvere']) . '</b> · ' . $e($r['odstin']) . ($r['kovani'] !== '' && $r['kovani'] !== '–' ? ' · 🔩 ' . $e($r['kovani']) : '')
        . '<div class="mut">' . ($na ? '🏬 na náš sklad (bez zákazníka)' : '<a href="kartoteka.php?id=' . $r['id'] . '">' . $e($r['cislo']) . '</a>' . ($r['zakaznik'] !== '' ? ' · ' . $e(trim($r['zakaznik'] . ($r['mesto'] ? ', ' . $r['mesto'] : ''))) : '') . ($r['montaz'] ? ' · montáž ' . $e($r['montaz']) : '')) . $extra . '</div></div></li>';
    };
    $kdeVolne = function (array $sk) use ($e): string {
      if (!$sk) return '<p class="prazdno">Žádné volné kusy.</p>';
      $h = '<ul class="kde-l">';
      foreach ($sk as $g) $h .= '<li>' . ($g['dekor'] !== '' ? sk_vzorek($g['dekor']) : '<span class="ik">' . $g['ik'] . '</span>') . '<div><b>' . (int)$g['n'] . '×</b> ' . $e($g['ik'] . ' ' . $g['txt'])
        . ($g['rez'] ? '<div class="kde-rez">🔒 rezervováno pro ' . $e(implode(', ', array_map(fn($c) => 'obj. ' . $c, $g['rez']))) . ($g['n'] > count($g['rez']) ? ' · volných ' . ($g['n'] - count($g['rez'])) : '') . '</div>' : '') . '</div></li>';
      return $h . '</ul>';
    };
  ?>
  <div class="box" id="k-kde"><h3 class="odd o-5"><i>📍</i>Co máme skladem a kde<span><a href="sklad-volne.php">volný sklad →</a></span></h3>
    <div class="kde">
      <div class="kde-s s-most"><div class="kde-h">🏠 <b>MOST</b> <span>náš sklad</span><em><?= count($vyz) + $nMost ?> ks</em></div>
        <h4>🔧 Dveře zákazníků – vyzvednuté, čekají na montáž (<?= count($vyz) ?>)</h4>
        <?php if (!$vyz): ?><p class="prazdno">Žádné.</p><?php else: ?><ul class="kde-l"><?php foreach ($vyz as $r) echo $kdeRadek($r); ?></ul><?php endif; ?>
        <h4>🏬 Volné kusy bez zákazníka (<?= $nMost ?>)</h4><?= $kdeVolne($mostVolne) ?>
      </div>
      <div class="kde-s s-kv"><div class="kde-h">🏭 <b>KARLOVY VARY</b> <span>KV Doors</span><em><?= count($ve_skladu) + $nKv ?> ks</em></div>
        <h4>🚚 Objednáno v KV Doors – k vyzvednutí (<?= count($ve_skladu) ?>)</h4>
        <?php if (!$ve_skladu): ?><p class="prazdno">Nic nečeká na vyzvednutí.</p><?php else: ?><ul class="kde-l"><?php foreach ($ve_skladu as $r) echo $kdeRadek($r, ' · <a href="sklad.php?davka=' . $r['davka'] . '">📋 list č. ' . $r['davka'] . '</a>'); ?></ul><?php endif; ?>
        <h4>🏬 Volné kusy uložené v KV (<?= $nKv ?>)</h4><?= $kdeVolne($kvVolne) ?>
      </div>
    </div>
    <p class="mut" style="margin:8px 0 0">„K objednání“ níž ještě nikde neleží – to jsou dveře, které teprve objednáš v KV Doors. Kde leží volný kus, změníš ve <a href="sklad-volne.php">Volném skladu</a> (🚚 Přesunout).</p>
  </div>

  <div class="box" id="k-obj"><h3 class="odd o-1"><i>🛒</i>K objednání v KV Doors (ještě neobjednáno)<span><?= count($k_obj) ?> ks</span></h3>
    <p class="mut" style="margin-top:0">Objednávky dveří PREMIUM 60 od zákazníků, seřazené podle slíbeného termínu montáže. Zaškrtni, co chceš objednat, a vytvoř list pro sklad.</p>
    <?= svo_formular_html() ?>
    <?php if (!$k_obj): ?><p class="prazdno">Nic k objednání.</p><?php else: ?>
    <form method="post"><input type="hidden" name="akce" value="davka">
      <div class="lista"><?= $vyberVse ?></div>
      <div class="mrizka"><?php foreach ($k_obj as $r) echo $karta($r, true, $r['id'] < 0 ? '<button type="submit" name="svo_smazat" value="' . $r['vid'] . '" class="sec mini" style="margin-top:6px" onclick="return confirm(\'Odebrat tyhle dveře na sklad ze seznamu „K objednání“?\')">🗑 Odebrat</button>' : ''); ?></div>
      <p><textarea name="poznamka" rows="2" placeholder="Poznámka pro sklad (např. Všechny nové kování hranaté INOX)"></textarea></p>
      <button class="velke">📋 Vytvořit list pro sklad ze zaškrtnutých</button></form><?php endif; ?></div>

  <div class="box" id="k-vyz"><h3 class="odd o-2"><i>🚚</i>🏭 Karlovy Vary (KV Doors) – objednáno, k vyzvednutí<span><?= count($ve_skladu) ?> ks</span></h3>
    <?php if (!$ve_skladu): ?><p class="prazdno">Nic nečeká na vyzvednutí.</p><?php else: ?>
    <form method="post"><input type="hidden" name="akce" value="vyzvednuto">
      <div class="lista"><?= $vyberVse ?> <span class="mut">Nejjednodušší je naskenovat QR kód z listu. Tady jde zapsat i ručně.</span></div>
      <div class="mrizka"><?php foreach ($ve_skladu as $r) echo $karta($r, true, '<div class="mut" style="margin-top:4px"><a href="sklad.php?davka=' . $r['davka'] . '">📋 list č. ' . $r['davka'] . '</a></div>'); ?></div>
      <p><button class="velke" style="background:#16a34a">✅ Zaškrtnuté vyzvednuto – jsou u nás</button> <button class="sec" name="akce" value="zpet" onclick="return confirm('Vrátit označené zpět do „K objednání“?')">↩ Vrátit zpět do „K objednání“</button></p></form><?php endif; ?></div>

  <div class="box" id="k-mont"><h3 class="odd o-3"><i>🔧</i>🏠 Most – vyzvednuto, u nás, čeká na montáž<span><?= count($vyz) ?> ks</span></h3>
    <?php if (!$vyz): ?><p class="prazdno">Žádné vyzvednuté dveře nečekají na montáž.</p><?php else: ?>
    <div class="mrizka"><?php foreach ($vyz as $r) echo $karta($r, false); ?></div><?php endif; ?></div>
  <?php
    $kontrola = array_values(array_filter($vse, fn($r) => $r['id'] > 0 && $r['sklad_stav'] === 'vyzvednuto' && !in_array($r['stav'], ['namontovano', 'vyrizeno', 'storno'], true)));
    usort($kontrola, fn($a, $b) => [$a['dvere'], $a['zarubne'], $a['odstin'], $a['kovani'], $a['sirka']] <=> [$b['dvere'], $b['zarubne'], $b['odstin'], $b['kovani'], $b['sirka']]);
    $souhrn = [];
    foreach ($kontrola as $r) { $k = implode(' | ', [$r['dvere'] ?: '?', $r['zarubne'] ?: '?', $r['odstin'] ?: '?', $r['kovani'] ?: '?', $r['sirka'] ?: '?']); $souhrn[$k] = ($souhrn[$k] ?? 0) + 1; }
  ?>
  <div class="box" id="k-kontrola"><h3 class="odd o-4"><i>🔍</i>Kontrola skladu Most – co má být u nás<span><?= count($kontrola) ?> ks</span></h3>
    <p class="mut" style="margin-top:0">Dveře zákazníků označené jako vyzvednuté, které ještě nejsou namontované ani vyřízené. Podle tohoto seznamu zkontroluj, co fyzicky leží u nás. (Dveře na náš sklad jsou ve <a href="sklad-volne.php">Volném skladu</a>.)</p>
    <?php if (!$kontrola): ?><p class="prazdno">Nic – žádné vyzvednuté a dosud nepředané dveře.</p><?php else: ?>
    <h4>Souhrn podle provedení</h4>
    <div class="souhrn"><?php foreach ($souhrn as $k => $n): $c = explode(' | ', $k); ?><div class="sh"><?= sk_vzorek($c[2]) ?><b class="n"><?= (int)$n ?>×</b><div><b><?= $e($c[0] . ' · ' . $c[2]) ?></b><div class="tagy"><span class="tg">zárubeň <?= $e($c[1]) ?></span><span class="tg">🔩 <?= $e($c[3]) ?></span><span class="tg">šířka <?= $e($c[4]) ?></span></div></div></div><?php endforeach; ?></div>
    <h4>Po kusech</h4>
    <div class="tw"><table class="tabm"><tr><th>Dveře</th><th>Zárubeň</th><th>Barva</th><th>Kování</th><th>Šířka</th><th>Č. obj.</th><th class="hide-m">Zákazník</th><th>Montáž</th></tr>
      <?php foreach ($kontrola as $r): ?><tr><td><b><?= $e($r['dvere']) ?></b></td><td><?= $e($r['zarubne']) ?></td><td><?= $e($r['odstin']) ?></td><td><?= $e($r['kovani']) ?></td><td><?= $e($r['sirka']) ?></td>
        <td><a href="kartoteka.php?id=<?= $r['id'] ?>"><?= $e($r['cislo']) ?></a></td><td class="hide-m"><?= $e(trim($r['zakaznik'] . ($r['mesto'] ? ', ' . $r['mesto'] : ''))) ?></td><td><?= $e($r['montaz'] ?: '–') ?></td></tr><?php endforeach; ?></table></div>
    <?php endif; ?></div>
  <?php if ($davky): ?><details class="box" style="padding:0"><summary style="padding:14px 16px;cursor:pointer;font-weight:600;font-size:18px">📋 Historie listů pro sklad (<?= count($davky) ?>)</summary>
    <div style="padding:0 16px 16px">
    <p class="mut" style="margin-top:0">Všechny vytvořené listy pro sklad. Každý jde znovu otevřít, vytisknout, stáhnout jako obrázek nebo text. Soubory se ukládají i bokem na NAS (složka <b>sklad-listy</b>, projdeš i ve File Station).</p>
    <div class="tw"><table><tr><th>List</th><th>Datum</th><th>Ks</th><th class="hide-m">Poznámka</th><th>Akce</th></tr>
    <?php foreach ($davky as $dd): $dn = (int)$dd['id']; $maPng = is_file(listy_soubor($LISTY_DIR, $dn, 'png')); $maTxt = is_file(listy_soubor($LISTY_DIR, $dn, 'txt')); ?>
      <tr><td><b>č. <?= $dn ?></b></td><td><?= $e(sk_datum($dd['vytvoreno'])) ?></td><td><?= (int)$dd['n'] ?></td><td class="hide-m"><?= $e((string)$dd['poznamka']) ?></td>
      <td><a class="btn sec mini" href="sklad.php?davka=<?= $dn ?>">Otevřít</a> <?= $maPng ? '<a class="btn sec mini" href="sklad.php?stahni=' . $dn . '&amp;typ=png">Obrázek</a> ' : '' ?><?= $maTxt ? '<a class="btn sec mini" href="sklad.php?stahni=' . $dn . '&amp;typ=txt">Text</a>' : '' ?></td></tr>
    <?php endforeach; ?></table></div></div></details><?php endif; ?>
<?php endif; ?></main></body></html>
