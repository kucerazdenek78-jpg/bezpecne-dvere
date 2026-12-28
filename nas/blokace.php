<?php
// Blokace ceny – zájemci v kartotéce (28. 12. 2026): kdo si zablokoval cenu, kdy dveře plánuje, co s ním dál. Viz lib/blokace.php. Ochrana stejná jako kolo.php.
require __DIR__ . '/lib/start.php';
if (pres_tunel()) {
  $host = strtolower(explode(':', $_SERVER['HTTP_HOST'] ?? '')[0]);
  if ($host !== strtolower((string)($cfg['kartoteka_host'] ?? 'kartoteka.dvere.app')) || empty($_SERVER['HTTP_CF_ACCESS_JWT_ASSERTION'])) { http_response_code(404); exit('Not found'); }
}
require_once __DIR__ . '/lib/uzivatele.php'; $u = $_SERVER['PHP_AUTH_USER'] ?? ''; $pw = $_SERVER['PHP_AUTH_PW'] ?? '';
if (!($UZ = uziv_overit($u, $pw))) { header('WWW-Authenticate: Basic realm="Kartotéka"'); http_response_code(401); echo 'Přihlášení vyžadováno'; exit; }
header('X-Robots-Tag: noindex'); header('Cache-Control: no-store');
require_once __DIR__ . '/lib/posta.php'; require_once __DIR__ . '/lib/poukazy.php'; require_once __DIR__ . '/lib/blokace.php';
$pdo = db(); blok_init($pdo); blok_udrzba($pdo); $N = blok_nast($cfg, $DATA);
$e = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8');
$kdo = is_array($UZ) ? (string)($UZ['jmeno'] ?? $UZ['login'] ?? $u) : $u;
$sTesty = !empty($_GET['test']);

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') {
  $o = (string)($_SERVER['HTTP_ORIGIN'] ?? ''); if ($o !== '' && strtolower((string)parse_url($o, PHP_URL_HOST)) !== strtolower(explode(':', $_SERVER['HTTP_HOST'] ?? '')[0])) { http_response_code(403); exit; }
  $z = ''; $a = (string)($_POST['akce'] ?? ''); $r = blok_nacti($pdo, 'id', (int)($_POST['id'] ?? 0));
  if ($r) {
    $id = (int)$r['id']; $ziva = in_array($r['stav'], ['neovereno', 'platny'], true);
    if ($a === 'kontakt') { $pdo->prepare('UPDATE blokace_ceny SET kontakt_dne=? WHERE id=?')->execute([$r['kontakt_dne'] ? null : date('Y-m-d H:i:s'), $id]); blok_hist($pdo, $id, ($r['kontakt_dne'] ? 'vráceno mezi neozvané' : 'ozvali jsme se') . " [$kdo]"); $z = 'Uloženo.'; }
    if ($a === 'potvrdit' && $r['stav'] === 'neovereno') {
      $pdo->prepare("UPDATE blokace_ceny SET stav='platny', potvrzeno_dne=? WHERE id=?")->execute([date('Y-m-d H:i:s'), $id]); blok_hist($pdo, $id, "e-mail potvrzen ručně [$kdo]");
      $z = blok_mail_kupon($pdo, $cfg, $DATA, $N, blok_nacti($pdo, 'id', $id)) ? 'Potvrzeno, kupon odeslán e-mailem.' : 'Potvrzeno, ale e-mail se NEPODAŘILO odeslat.';
    }
    if ($a === 'poslat' && $ziva) { $ok = $r['stav'] === 'neovereno' ? blok_mail_potvrzeni($pdo, $cfg, $DATA, $N, $r) : blok_mail_kupon($pdo, $cfg, $DATA, $N, $r); $z = $ok ? 'E-mail poslán znovu.' : 'E-mail se NEPODAŘILO odeslat.'; }
    if ($a === 'model' && $ziva) { $m = $r['model'] === 'premium60' ? 'extreme54' : 'premium60'; $pdo->prepare('UPDATE blokace_ceny SET model=?, cena=? WHERE id=?')->execute([$m, BLOK_MODELY[$m][1], $id]); blok_hist($pdo, $id, 'dveře změněny na ' . BLOK_MODELY[$m][0] . " [$kdo]"); $z = 'Dveře změněny na ' . BLOK_MODELY[$m][0] . '.'; }
    if ($a === 'zrusit' && $ziva) { $pdo->prepare("UPDATE blokace_ceny SET stav='zruseno' WHERE id=?")->execute([$id]); blok_hist($pdo, $id, "zrušeno v kartotéce [$kdo]"); $z = $r['cislo'] . ' zrušena.'; }
    if ($a === 'poznamka') { $pdo->prepare('UPDATE blokace_ceny SET poznamka=? WHERE id=?')->execute([mb_substr(trim((string)($_POST['poznamka'] ?? '')), 0, 500), $id]); $z = 'Poznámka uložena.'; }
  }
  header('Location: blokace.php?' . http_build_query(array_filter(['z' => $z, 'test' => $sTesty ? 1 : '']))); exit;
}
$rows = $pdo->query('SELECT * FROM blokace_ceny' . ($sTesty ? '' : ' WHERE test=0'))->fetchAll(PDO::FETCH_ASSOC);
$skup = ['platny' => 0, 'neovereno' => 1, 'uplatneno' => 2, 'propadly' => 3, 'zruseno' => 4];
usort($rows, fn($a, $b) => [$skup[$a['stav']] ?? 9, $a['kontakt_dne'] ? 1 : 0, blok_poradi($a), $a['id']] <=> [$skup[$b['stav']] ?? 9, $b['kontakt_dne'] ? 1 : 0, blok_poradi($b), $b['id']]);
if (($_GET['export'] ?? '') === 'csv') {
  header('Content-Type: text/csv; charset=utf-8'); header('Content-Disposition: attachment; filename="blokace-ceny-' . date('Y-m-d') . '.csv"');
  $f = fopen('php://output', 'w'); fwrite($f, "\xEF\xBB\xBF"); $bunka = fn($s) => preg_match('/^[=+\-@]/', (string)$s) ? "'" . $s : $s;
  fputcsv($f, ['Číslo', 'Přihlášeno', 'Jméno', 'Příjmení', 'Město', 'E-mail', 'Telefon', 'Dveře', 'Cena', 'Kdy', 'Stav', 'Ozvali jsme se', 'Objednávka', 'Novinky'], ';', '"', '');
  foreach ($rows as $r) fputcsv($f, array_map($bunka, [$r['cislo'], $r['vytvoreno'], $r['jmeno'], $r['prijmeni'], $r['mesto'], $r['email'], $r['telefon'], blok_nazev($r), $r['cena'], BLOK_KDY[$r['kdy']] ?? '', BLOK_STAVY[$r['stav']] ?? '', $r['kontakt_dne'], $r['uplatneno_obj'], $r['souhlas_novinky'] ? 'ano' : 'ne']), ';', '"', '');
  exit;
}
$ostre = array_filter($rows, fn($r) => !$r['test'] && $r['stav'] !== 'zruseno'); $poc = fn($f) => count(array_filter($ostre, $f));
$barva = ['neovereno' => '#b45309', 'platny' => '#15803d', 'uplatneno' => '#1f5fbf', 'propadly' => '#6b7787', 'zruseno' => '#b91c1c'];
?><!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Blokace ceny – Bezpečné dveře</title><style>
body{font:15px/1.45 system-ui,Arial,sans-serif;margin:0;background:#f3f5f8;color:#1b2430}main{max-width:1150px;margin:0 auto;padding:16px}
.box{background:#fff;border-radius:10px;padding:14px 16px;margin-bottom:14px;box-shadow:0 1px 3px #0002}h1{font-size:22px;margin:4px 0 12px}.mut{color:#5c6878;font-size:13px}
.st{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin-top:10px}.st div{background:#f3f7f4;border-radius:10px;padding:10px 12px}.st b{display:block;font-size:24px;color:#123d27}
.btn{background:#e6ebf3;color:#1b2430;border-radius:8px;padding:7px 12px;text-decoration:none;display:inline-block;margin:0 6px 6px 0;border:0;font:inherit;cursor:pointer}
.karta{background:#fff;border-radius:10px;box-shadow:0 1px 3px #0002;padding:11px 14px;margin-bottom:9px;display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) auto;gap:6px 16px;align-items:start}.karta.hot{opacity:.7}
.karta>*{min-width:0;overflow-wrap:anywhere}.karta form{display:inline}.karta details{grid-column:1/-1;font-size:13px}.karta pre{white-space:pre-wrap;margin:4px 0;font:12px/1.4 ui-monospace,monospace;background:#f6f7f9;padding:6px;border-radius:6px}
.stav{display:inline-block;color:#fff;border-radius:20px;padding:1px 9px;font-size:12px;font-weight:600}.krok{font-weight:700;color:#9a3412}
.zpr{background:#effaf2;border:1px solid #15803d;border-radius:8px;padding:8px 12px;margin-bottom:12px}@media(max-width:700px){.karta{grid-template-columns:minmax(0,1fr)}}
</style></head><body><?php require_once __DIR__ . '/lib/menu.php'; if (function_exists('bd_bar')) bd_bar('blokace'); ?><main>
<h1>🔒 Blokace ceny</h1>
<?php if (($_GET['z'] ?? '') !== '') echo '<div class="zpr">' . $e($_GET['z']) . '</div>'; ?>
<div class="box"><div class="mut">Přihlášení do <?= $e(blok_datum($N['do'])) ?> · <?= blok_bezi($N) ? '<b style="color:#15803d">běží</b>' : '<b>neběží</b>' ?> · cena a kupon 500 Kč platí pro objednávky do <?= $e(blok_datum($N['plati_do'])) ?> · stránka <a href="<?= $e($N['web']) ?>/zablokuj-cenu.html" target="_blank" rel="noopener">zablokuj-cenu.html</a></div>
<div class="st"><div><b><?= count($ostre) ?></b>zájemců</div><div><b><?= $poc(fn($r) => $r['kdy'] === 'leden') ?></b>chce dveře v lednu</div><div><b><?= $poc(fn($r) => $r['telefon'] !== '') ?></b>nechalo telefon</div><div><b><?= $poc(fn($r) => $r['stav'] === 'neovereno') ?></b>nepotvrdilo e-mail</div><div><b><?= $poc(fn($r) => $r['stav'] === 'uplatneno') ?></b>objednalo</div></div>
<p class="mut" style="margin:10px 0">V objednávce se blokace nabídne sama podle e-mailu nebo telefonu, nebo zadej kód. Odečte rozdíl do blokované ceny a 500 Kč. Do nabídky ji zapiš ručně. Reklamní e-maily smí dostat jen lidé se souhlasem s novinkami.</p>
<a class="btn" href="?<?= $e(http_build_query(['export' => 'csv'] + ($sTesty ? ['test' => 1] : []))) ?>">⬇ CSV</a><a class="btn" href="<?= $sTesty ? 'blokace.php' : '?test=1' ?>"><?= $sTesty ? 'Skrýt testovací' : 'Ukázat i testovací' ?></a></div>
<?php if (!$rows) echo '<div class="box mut">Zatím se nikdo nepřihlásil.</div>';
foreach ($rows as $r) { $ziva = in_array($r['stav'], ['neovereno', 'platny'], true);
  $tl = fn($a, $t, $q = '') => '<form method="post"' . ($q !== '' ? ' onsubmit="return confirm(' . $e(json_encode($q, JSON_UNESCAPED_UNICODE)) . ')"' : '') . '><input type="hidden" name="id" value="' . (int)$r['id'] . '"><button class="btn" name="akce" value="' . $a . '">' . $e($t) . '</button></form>'; ?>
<div class="karta<?= $r['kontakt_dne'] || !$ziva ? ' hot' : '' ?>">
<div><b><?= $e($r['jmeno'] . ' ' . $r['prijmeni']) ?></b> · <?= $e($r['mesto']) ?><br><?= $r['telefon'] !== '' ? '📞 <a href="tel:' . $e(preg_replace('/[^\d+]/', '', $r['telefon'])) . '">' . $e($r['telefon']) . '</a> · ' : '' ?><a href="mailto:<?= $e($r['email']) ?>"><?= $e($r['email']) ?></a>
<br><span class="stav" style="background:<?= $barva[$r['stav']] ?? '#6b7787' ?>"><?= $e(BLOK_STAVY[$r['stav']] ?? $r['stav']) ?></span><?= $r['test'] ? ' <span class="stav" style="background:#7c3aed">TEST</span>' : '' ?> <span class="mut"><?= $e($r['cislo']) ?> · kód <?= $e($r['kod']) ?></span><?= $r['poznamka'] ? '<br>📝 ' . $e($r['poznamka']) : '' ?></div>
<div><b><?= $e(blok_nazev($r)) ?></b> za <?= $e(blok_kc($r['cena'])) ?><br><?= $e(BLOK_KDY[$r['kdy']] ?? '') ?><br><?php if ($r['stav'] === 'uplatneno') echo 'objednávka ' . $e($r['uplatneno_obj']) . ' (−' . $e(blok_kc($r['uplatneno_kc'])) . ')'; elseif ($r['kontakt_dne']) echo '✓ ozvali jsme se ' . $e(blok_datum($r['kontakt_dne'])); elseif ($ziva) echo '<span class="krok">' . $e(blok_dalsi_krok($r)) . '</span>'; ?></div>
<div><?php if ($ziva) { echo $tl('kontakt', $r['kontakt_dne'] ? '↩ Vrátit' : '✓ Ozvali jsme se'); if ($r['stav'] === 'neovereno') echo $tl('potvrdit', 'Potvrdit ručně', 'Potvrdit e-mail ručně? Zákazníkovi se pošle cena a kód kuponu.'); } ?></div>
<details><summary class="mut">Další možnosti a historie</summary><?php if ($ziva) echo '<p>' . $tl('poslat', '✉ Poslat e-mail znovu') . $tl('model', 'Změnit dveře na ' . ($r['model'] === 'premium60' ? 'EXTREME 54' : 'PREMIUM 60'), 'Opravdu změnit dveře?') . $tl('zrusit', '✕ Zrušit', 'Zrušit blokaci ' . $r['cislo'] . '?') . '</p>'; ?>
<pre><?= $e($r['historie']) ?></pre><div class="mut">Souhlas s podmínkami: <?= $e($r['souhlas_podminky']) ?><br>Novinky: <?= $e($r['souhlas_text'] ?: 'ne') ?><br>Odkud: <?= $e($r['zdroj'] ?: 'neznámo') ?></div>
<form method="post" style="display:flex;gap:6px;margin-top:6px"><input type="hidden" name="id" value="<?= (int)$r['id'] ?>"><input name="poznamka" aria-label="Poznámka" placeholder="Poznámka" value="<?= $e($r['poznamka']) ?>" style="flex:1;padding:6px;border:1px solid #cdd5e0;border-radius:6px"><button class="btn" name="akce" value="poznamka">Uložit</button></form></details>
</div>
<?php } ?>
</main></body></html>
