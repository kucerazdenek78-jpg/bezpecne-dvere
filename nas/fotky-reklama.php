<?php
// Fotky dveří z předání pro reklamu (30. 11. 2026): přehled fotek, které technik nafotil při předání (lib/predani-foto.php,
// popisky v $DATA/fotky/<id>/predani-fotky.json). Výchozí jsou jen fotky se souhlasem zákazníka s reklamou. Stejná ochrana jako kartoteka.php.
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
require_once __DIR__ . '/lib/foto.php'; require_once __DIR__ . '/lib/predani-foto.php';
$pdo = db();
$e = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8');
$vse = isset($_GET['vse']); $druh = ($_GET['druh'] ?? 'dvere') === 'stitek' ? 'stitek' : 'dvere';
$polozky = [];
foreach (glob($DATA . '/fotky/*/predani-fotky.json') ?: [] as $pf) {
  $id = (int)basename(dirname($pf)); if ($id <= 0) continue;
  foreach (pf_popisky($id) as $n => $p) {
    if (!preg_match('/^[0-9a-f]{16}\.jpg$/', (string)$n) || ($p['druh'] ?? '') !== $druh || !is_file(foto_dir($id) . '/' . $n)) continue;
    if ($druh === 'dvere' && !$vse && empty($p['reklama'])) continue;
    $polozky[] = ['id' => $id, 'n' => $n] + $p;
  }
}
usort($polozky, fn($a, $b) => strcmp((string)($b['cas'] ?? ''), (string)($a['cas'] ?? '')));
$info = [];
if ($polozky) {
  $ids = array_values(array_unique(array_column($polozky, 'id')));
  $q = $pdo->prepare('SELECT id, cislo, data_json FROM zadosti WHERE id IN (' . implode(',', array_fill(0, count($ids), '?')) . ')'); $q->execute($ids);
  foreach ($q->fetchAll(PDO::FETCH_ASSOC) as $r) { $d = json_decode((string)$r['data_json'], true) ?: []; $info[(int)$r['id']] = ['cislo' => (string)($d['obj_cislo'] ?? $r['cislo']), 'mesto' => (string)($d['mesto'] ?? ''), 'dvere' => implode(' · ', array_filter([$d['model'] ?? '', $d['odstin'] ?? '']))]; }
}
?><!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Fotky dveří pro reklamu – Bezpečné dveře</title><style>
body{font:15px/1.45 system-ui,Arial,sans-serif;margin:0;background:#f3f5f8;color:#1b2430}main{max-width:1100px;margin:0 auto;padding:16px}
.box{background:#fff;border-radius:10px;padding:14px 16px;margin-bottom:14px;box-shadow:0 1px 3px #0002}h1{font-size:22px;margin:4px 0 12px}.mut{color:#6b7787;font-size:13px}
.mrizka{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:12px}.karta{background:#fff;border-radius:10px;box-shadow:0 1px 3px #0002;overflow:hidden}
.karta img{width:100%;aspect-ratio:3/4;object-fit:cover;display:block;background:#e6ebf3}.karta div{padding:6px 8px;font-size:13px}
.btn{background:#e6ebf3;color:#1b2430;border-radius:8px;padding:7px 12px;text-decoration:none;display:inline-block;margin:0 6px 6px 0}.btn.on{background:#1f5fbf;color:#fff}a{color:#1f5fbf}
</style></head><body><?php require_once __DIR__ . '/lib/menu.php'; bd_bar('fotkyreklama'); ?><main>
<h1>📷 Fotky dveří z předání <span class="mut">(<?= count($polozky) ?>)</span></h1>
<div class="box"><a class="btn<?= $druh === 'dvere' && !$vse ? ' on' : '' ?>" href="fotky-reklama.php">Dveře – smí do reklamy</a><a class="btn<?= $druh === 'dvere' && $vse ? ' on' : '' ?>" href="fotky-reklama.php?vse=1">Dveře – všechny</a><a class="btn<?= $druh === 'stitek' ? ' on' : '' ?>" href="fotky-reklama.php?druh=stitek">Štítky s QR kódem</a>
  <p class="mut" style="margin:4px 0 0">Fotky nafotí technik při předání (stránka dveří z QR kódu na předávacím listu → „📷 Fotky z předání“). Do reklamy jen fotky se souhlasem zákazníka; před zveřejněním zkontrolujte, že na fotce není číslo bytu, jmenovka ani lidé. Klepnutím se otevře fotka v plné velikosti (podržením ji uložíte).</p></div>
<?php if (!$polozky): ?><div class="box"><p>Zatím žádné fotky<?= $druh === 'dvere' && !$vse ? ' se souhlasem s reklamou' : '' ?>.</p></div><?php else: ?>
<div class="mrizka"><?php foreach ($polozky as $p): $i = $info[$p['id']] ?? ['cislo' => '#' . $p['id'], 'mesto' => '', 'dvere' => '']; $url = 'kartoteka.php?foto=' . $p['id'] . '&f=' . $p['n']; ?>
  <div class="karta"><a href="<?= $e($url) ?>" target="_blank"><img src="<?= $e($url . '&nahled=1') ?>" alt="Dveře <?= $e($i['dvere']) ?>" loading="lazy"></a>
    <div><b><?= $e($i['dvere'] ?: 'dveře') ?></b><br><?= $e(trim($i['mesto'])) ?> · <a href="kartoteka.php?id=<?= (int)$p['id'] ?>#fotky"><?= $e($i['cislo']) ?></a><br><span class="mut"><?= !empty($p['cas']) ? $e(date('j. n. Y', strtotime((string)$p['cas']))) : '' ?><?= $druh === 'dvere' ? (!empty($p['reklama']) ? ' · smí do reklamy' : ' · bez souhlasu') : '' ?></span></div></div>
<?php endforeach; ?></div><?php endif; ?>
</main></body></html>
