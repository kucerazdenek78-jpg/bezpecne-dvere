<?php
// Nahrání fotky z předání dveří (30. 11. 2026, box „📷 Fotky z předání“ na predani.php – lib/predani-foto.php).
// POST t (token předání), druh (stitek / dvere), reklama (1 = zákazník souhlasí s reklamou), foto + nahled (JPEG zmenšené v prohlížeči).
// Ukládá k objednávce do $DATA/fotky/<id>/ (stejně jako fotky v kartotéce) a popisek do predani-fotky.json. Jde i u zamčené objednávky
// (zámek po záloze hlídá úpravy objednávky, fotky z předání ji nemění). Stejná ochrana jako predani.php. Odpověď JSON.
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
require_once __DIR__ . '/lib/foto.php'; require_once __DIR__ . '/lib/predani-foto.php'; require_once __DIR__ . '/lib/zamek.php';   // zamek.php: uziv_jmeno, hist_pis
if ($_SERVER['REQUEST_METHOD'] !== 'POST') foto_json(false, 'Jen odeslání fotky.');
$pdo = db();
$t = (string)($_POST['t'] ?? ''); $druh = (string)($_POST['druh'] ?? '');
if (!preg_match('/^[a-f0-9]{24}$/', $t) || !in_array($druh, ['stitek', 'dvere'], true)) foto_json(false, 'Neplatný požadavek.');
$st = $pdo->prepare("SELECT id FROM zadosti WHERE typ='objednavka_interni' AND data_json LIKE ?");
$st->execute(['%"predani_token":"' . $t . '"%']); $id = (int)$st->fetchColumn();
if ($id <= 0) foto_json(false, 'Objednávka nenalezena.');
if (count(foto_seznam($id)) >= FOTO_MAX_KUSU) foto_json(false, 'U objednávky je už maximum ' . FOTO_MAX_KUSU . ' fotek.');
$f = $_FILES['foto'] ?? null; $nh = $_FILES['nahled'] ?? null;
if (!$f || $f['error'] !== UPLOAD_ERR_OK || !foto_jpeg_ok($f['tmp_name'])) foto_json(false, 'Soubor není platná fotka JPEG nebo je příliš velký.');
if (!$nh || $nh['error'] !== UPLOAD_ERR_OK || !foto_jpeg_ok($nh['tmp_name'])) foto_json(false, 'Chybí náhled fotky.');
$dir = foto_dir($id);
if (!is_dir($dir) && !@mkdir($dir, 0775, true)) foto_json(false, 'Nelze vytvořit složku pro fotky.');
$jm = bin2hex(random_bytes(8));
if (!move_uploaded_file($f['tmp_name'], $dir . '/' . $jm . '.jpg') || !move_uploaded_file($nh['tmp_name'], $dir . '/' . $jm . '_n.jpg')) foto_json(false, 'Fotku se nepodařilo uložit.');
$kdo = function_exists('uziv_jmeno') ? (string)uziv_jmeno() : '';
$pp = pf_popisky($id);
$pp[$jm . '.jpg'] = ['druh' => $druh, 'reklama' => $druh === 'dvere' && !empty($_POST['reklama']), 'cas' => date('Y-m-d H:i:s'), 'kdo' => $kdo];
pf_popisky_uloz($id, $pp);
try {   // záznam do historie objednávky (jméno doplní hist_pis)
  if (function_exists('hist_pis')) hist_pis($pdo, $id, 'fotka z předání nahrána (' . ($druh === 'stitek' ? 'štítek s QR kódem' : 'dveře' . (!empty($_POST['reklama']) ? ', souhlas s reklamou' : '')) . ')');
} catch (Throwable $e) {}
foto_json(true);
