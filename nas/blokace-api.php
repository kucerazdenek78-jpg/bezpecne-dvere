<?php
// Blokace ceny – veřejné API pro web (zablokuj-cenu.html), viz lib/blokace.php. 28. 12. 2026.
//   GET akce=info · POST akce=blokovat (hlídá lib/overeni.php) · GET akce=potvrdit&p=… (odkaz z e-mailu) · GET akce=stav&t=…
require __DIR__ . '/lib/start.php'; require __DIR__ . '/lib/posta.php'; require __DIR__ . '/lib/poukazy.php'; require __DIR__ . '/lib/blokace.php';
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, $cfg['povolene_origin'], true)) { header('Access-Control-Allow-Origin: ' . $origin); header('Vary: Origin'); header('Access-Control-Allow-Methods: GET, POST, OPTIONS'); header('Access-Control-Allow-Headers: Content-Type'); }
header('Cache-Control: no-store'); header('X-Robots-Tag: noindex');
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') { http_response_code(204); exit; }
function bl_odpoved(int $kod, array $j) { http_response_code($kod); header('Content-Type: application/json; charset=utf-8'); echo json_encode($j, JSON_UNESCAPED_UNICODE); exit; }
if ($origin !== '' && !in_array($origin, $cfg['povolene_origin'], true)) bl_odpoved(403, ['ok' => false, 'chyba' => 'origin']);

$pdo = db(); blok_init($pdo); $ip = klient_ip(); $N = blok_nast($cfg, $DATA);
$vstup = fn($k) => is_scalar($_POST[$k] ?? $_GET[$k] ?? '') ? (string)($_POST[$k] ?? $_GET[$k] ?? '') : '';
$akce = $vstup('akce'); $test = $N['test_klic'] !== '' && $vstup('klic') !== '' && hash_equals((string)$N['test_klic'], $vstup('klic'));

function bl_limit(PDO $pdo, string $ip, string $typ, int $max, int $za): void {
  $st = $pdo->prepare('SELECT COUNT(*) FROM pokusy WHERE ip=? AND typ=? AND cas>?'); $st->execute([$ip, $typ, time() - $za]);
  if ((int)$st->fetchColumn() >= $max) bl_odpoved(429, ['ok' => false, 'chyba' => 'Z tohohle připojení přišlo moc žádostí. Zkus to prosím později, nebo nám napiš na chci@bezpecne-dvere.cz.']);
  $pdo->prepare('INSERT INTO pokusy (ip, typ, cas) VALUES (?,?,?)')->execute([$ip, $typ, time()]);
}

if ($akce === 'info') bl_odpoved(200, ['ok' => true, 'bezi' => blok_bezi($N), 'test' => $test, 'do' => $N['do']]);

if ($akce === 'blokovat' && ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
  if ($vstup('_honey') !== '') bl_odpoved(200, ['ok' => false, 'chyba' => 'spam']);
  if (!blok_bezi($N) && !$test) bl_odpoved(403, ['ok' => false, 'chyba' => 'Přihlášení skončilo ' . blok_datum($N['do']) . '.']);
  if ($vstup('souhlas') === '') bl_odpoved(400, ['ok' => false, 'chyba' => 'Zaškrtni prosím souhlas s podmínkami.']);
  [$d, $chyba] = blok_validuj($_POST); if (!$d) bl_odpoved(400, ['ok' => false, 'chyba' => $chyba]);
  bl_limit($pdo, $ip, 'blokace', $test ? 50 : (int)$N['limit_ip_den'], 86400);
  // stejný e-mail podruhé = nic nového, jen znovu poslat e-mail (nejvýš jednou za 10 minut); údaje cizí blokace se neprozrazují
  if (!$test && ($r = blok_nacti($pdo, 'email_norm', blok_email_norm($d['email'])))) {
    if (in_array($r['stav'], ['neovereno', 'platny'], true) && strtotime((string)$r['mail_dne']) < time() - 600) {
      try { $r['stav'] === 'neovereno' ? blok_mail_potvrzeni($pdo, $cfg, $DATA, $N, $r) : blok_mail_kupon($pdo, $cfg, $DATA, $N, $r); } catch (Throwable $e) { error_log('blokace mail: ' . $e->getMessage()); }
    }
    blok_hist($pdo, (int)$r['id'], 'další přihlášení se stejným e-mailem (' . BLOK_MODELY[$d['model']][0] . ')');
    bl_odpoved(200, ['ok' => true, 'uz' => true]);
  }
  $st = $pdo->prepare('SELECT COUNT(*) FROM blokace_ceny WHERE vytvoreno > ?'); $st->execute([date('Y-m-d H:i:s', time() - 86400)]);
  if ((int)$st->fetchColumn() >= (int)$N['limit_den']) bl_odpoved(429, ['ok' => false, 'chyba' => 'Dnes je zájem větší, než zvládáme. Napiš nám prosím na chci@bezpecne-dvere.cz a cenu ti zablokujeme.']);
  $r = blok_vytvor($pdo, $N, $d, ['podminky' => $vstup('souhlas_text'), 'novinky' => $vstup('novinky') !== '', 'novinky_text' => $vstup('novinky_text'), 'zdroj' => $vstup('zdroj')], $test, $ip);
  $mail = false; try { $mail = blok_mail_potvrzeni($pdo, $cfg, $DATA, $N, $r); } catch (Throwable $e) { error_log('blokace mail: ' . $e->getMessage()); }
  bl_odpoved(200, ['ok' => true, 'mail' => $mail, 'test' => $test]);
}

if ($akce === 'potvrdit') {
  $p = preg_replace('/[^a-f0-9]/', '', $vstup('p')); blok_udrzba($pdo);
  $r = $p !== '' ? blok_nacti($pdo, 'token_potvrzeni', $p) : null;
  if (!$r) { http_response_code(404); header('Content-Type: text/html; charset=utf-8'); exit('<meta charset="utf-8"><p style="font:18px Arial;padding:30px">Odkaz neplatí. Zkontroluj prosím, že je z e-mailu zkopírovaný celý, nebo nám napiš na chci@bezpecne-dvere.cz.</p>'); }
  if ($r['stav'] === 'neovereno') {
    $u = $pdo->prepare("UPDATE blokace_ceny SET stav='platny', potvrzeno_dne=? WHERE id=? AND stav='neovereno'"); $u->execute([date('Y-m-d H:i:s'), $r['id']]);
    if ($u->rowCount() === 1) {   // dva rychlé kliky = jen jeden e-mail
      blok_hist($pdo, (int)$r['id'], 'e-mail potvrzen, blokace platí'); $r = blok_nacti($pdo, 'id', (int)$r['id']);
      try { blok_mail_kupon($pdo, $cfg, $DATA, $N, $r); } catch (Throwable $e) { error_log('blokace mail: ' . $e->getMessage()); }
    }
  }
  header('Location: ' . blok_url($N, $r) . '&potvrzeno=1', true, 302); exit;
}

if ($akce === 'stav') {
  bl_limit($pdo, $ip, 'blokace_stav', 120, 3600); blok_udrzba($pdo);
  $t = preg_replace('/[^a-f0-9]/', '', $vstup('t')); $r = $t !== '' ? blok_nacti($pdo, 'token', $t) : null;
  if (!$r) bl_odpoved(404, ['ok' => false, 'chyba' => 'Blokaci jsme nenašli. Zkontroluj prosím odkaz z e-mailu.']);
  bl_odpoved(200, ['ok' => true, 'blokace' => blok_verejne($r)]);
}
bl_odpoved(400, ['ok' => false, 'chyba' => 'akce']);
