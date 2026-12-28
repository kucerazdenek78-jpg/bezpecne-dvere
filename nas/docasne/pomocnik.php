<?php
// DOČASNÉ (28. 12. 2026, blokace ceny): připraví soubory do /data/blok-nasazeni/, do app nezapisuje. Po nasazení smazat.
if (!hash_equals('a8a925c99beedcc0ab938d5a1767c7982b46369d16e805ba95437750aec183c0', hash('sha256', (string)($_POST['t'] ?? '')))) { http_response_code(404); exit; }
header('Content-Type: text/plain; charset=utf-8'); $D = '/data/blok-nasazeni'; $A = __DIR__;
$krok = $_POST['krok'] ?? '';
if ($krok === 'pripravit') {
  @mkdir("$D/lib", 0777, true);
  $u = 'https://raw.githubusercontent.com/kucerazdenek78-jpg/bezpecne-dvere/69ff9c7c927e0b999206b43a03a23c04e6de061f/nas/';
  foreach (['blokace-api.php' => '601949b5ce09f1bf9d2a88ff7493788d43868644b5134d6e1f7e9e7709d9a99b', 'blokace.php' => '4f530caf16d1ccaa9e2ed06daa68adec03147dc86c97d87e716cc4b9ecaa7abf', 'lib/blokace.php' => '9e965260127a04447f3adb3e8b512465b9e38379f34fc7e37b93e20a5b1717cf'] as $f => $h) {
    $o = (string)@file_get_contents($u . $f); if (hash('sha256', $o) !== $h) exit("CHYBA otisk $f"); token_get_all($o, TOKEN_PARSE); file_put_contents("$D/$f", $o); echo "stazeno $f " . strlen($o) . "\n";
  }
  $zap = [
    'lib/overeni.php' => [
      ["'kolo-api.php' => ['tocit'], ", "'kolo-api.php' => ['tocit'], 'blokace-api.php' => ['blokovat'], "],
      ["'poukaz-api.php', 'kolo-api.php', ", "'poukaz-api.php', 'kolo-api.php', 'blokace-api.php', "]],
    'poukaz-objednavka.php' => [
      ["if (\$KOLO) require_once __DIR__ . '/lib/kolo.php';\n", "if (\$KOLO) require_once __DIR__ . '/lib/kolo.php';\n// 28. 12. 2026: i blokace ceny (lib/blokace.php, čísla „BC N/RRRR“): rozdíl do blokované ceny + kupon 500 Kč. Záloha: /docker/formulare/zaloha-20261228-blokace/.\n\$BLOK = is_file(__DIR__ . '/lib/blokace.php'); if (\$BLOK) require_once __DIR__ . '/lib/blokace.php';\n"],
      ["error_log('kolo: ' . \$e->getMessage()); } }\n", "error_log('kolo: ' . \$e->getMessage()); } }\nif (\$BLOK) { try { blok_init(\$pdo); blok_udrzba(\$pdo); } catch (Throwable \$e) { \$BLOK = false; error_log('blokace: ' . \$e->getMessage()); } }\n"],
      ["    if (!\$p) po_odpoved(404, ['ok' => false, 'chyba' => 'Poukaz ani kupon s tímto", "    if (!\$p && \$BLOK && (\$r = blok_nacti(\$pdo, 'kod', \$kod))) po_odpoved(200, ['ok' => true, 'poukaz' => blok_po_info(\$r, true, \$email, \$tel)]);\n    if (!\$p) po_odpoved(404, ['ok' => false, 'chyba' => 'Poukaz ani kupon s tímto"],
      ["  po_odpoved(200, ['ok' => true, 'kupony' => \$out]);", "  if (\$BLOK) foreach (blok_po_kontakt(\$pdo, \$email, \$tel) as \$i) \$out[] = \$i;   // blokace ceny (e-mail nebo telefon)\n  po_odpoved(200, ['ok' => true, 'kupony' => \$out]);"],
      ["  if (!\$p) po_odpoved(404, ['ok' => false, 'chyba' => 'poukaz nenalezen']);", "  if (!\$p && \$BLOK) { \$r = \$kod !== '' ? blok_nacti(\$pdo, 'kod', \$kod) : (\$cislo !== '' ? blok_nacti(\$pdo, 'cislo', \$cislo) : null); if (\$r) { [\$h, \$j] = blok_po_uplatnit(\$pdo, \$r, \$obj, \$kod); po_odpoved(\$h, \$j); } }\n  if (!\$p) po_odpoved(404, ['ok' => false, 'chyba' => 'poukaz nenalezen']);"]],
    'lib/menu-pred-zam-20261215.php' => [
      ["if (\$__kod !== '' && \$__kod !== \$__puv) {\n", "// 28. 12. 2026: do 🛠 Požadavky přidat 🔒 Blokace ceny (blokace.php) – zájemci o cenu před zdražením (lib/blokace.php)\n\$__kotva = \"      ['poukazy.php', 'Poukazy', 'poukazy', '🎁'],\";\nif (\$__kod !== '' && strpos(\$__kod, 'blokace.php') === false && substr_count(\$__kod, \$__kotva) === 1) {\n  \$__kod = str_replace(\$__kotva, \$__kotva . \"\\n      ['blokace.php', 'Blokace ceny', 'blokace', '🔒'],\", \$__kod);\n}\nif (\$__kod !== '' && \$__kod !== \$__puv) {\n"]],
    'terminy-pripominky.php' => [
      ["} catch (Throwable \$e) { \$log('PF okna: chyba – ' . \$e->getMessage()); }\n", "} catch (Throwable \$e) { \$log('PF okna: chyba – ' . \$e->getMessage()); }\n\n// 16) (28. 12. 2026, schválil Zdeněk) blokace ceny před zdražením: jedno připomenutí od 24. 1. 2027 potvrzeným zájemcům, kteří ještě neobjednali (lib/blokace.php).\n//     Původní verze tohoto souboru bez bodu 16: /docker/formulare/zaloha-20261228-blokace/terminy-pripominky.php\ntry {\n  if (is_file(__DIR__ . '/lib/blokace.php')) { require_once __DIR__ . '/lib/blokace.php'; blok_pripomen(\$pdo, \$cfg, \$DATA, (bool)\$suchy, \$log); }\n} catch (Throwable \$e) { \$log('blokace ceny: chyba – ' . \$e->getMessage()); }\n"]],
  ];
  foreach ($zap as $f => $zz) {
    $s = (string)file_get_contents("$A/$f"); $p = strlen($s);
    foreach ($zz as $i => [$a, $b]) { $n = substr_count($s, $a); if ($n !== 1) exit("CHYBA $f kotva $i: $n"); $s = str_replace($a, $b, $s); }
    token_get_all($s, TOKEN_PARSE); file_put_contents("$D/$f", $s); echo "zaplata $f $p -> " . strlen($s) . "\n";
  }
  $k = (string)($_POST['klic'] ?? ''); if (strlen($k) < 20) exit('CHYBA klic');
  if (!is_file('/data/blokace-nastaveni.json')) file_put_contents('/data/blokace-nastaveni.json', json_encode(['test_klic' => $k]));
  echo "HOTOVO\n";
}
if ($krok === 'kontrola') { foreach (['blokace-api.php', 'blokace.php', 'lib/blokace.php', 'lib/overeni.php', 'poukaz-objednavka.php', 'lib/menu-pred-zam-20261215.php', 'terminy-pripominky.php'] as $f) echo $f . ' ' . (@hash_file('sha256', "$A/$f") === @hash_file('sha256', "$D/$f") ? 'OK' : 'JINÉ') . "\n"; }
if ($krok === 'suchy') { require $A . '/lib/start.php'; require_once $A . '/lib/blokace.php'; $pdo = db(); blok_init($pdo); blok_pripomen($pdo, $cfg, $DATA, true, function ($m) { echo $m . "\n"; }); echo "suchy ok\n"; }
if ($krok === 'uklid') { foreach (glob("$D/lib/*") as $f) unlink($f); @rmdir("$D/lib"); foreach (glob("$D/*") as $f) unlink($f); @rmdir($D); echo is_dir($D) ? 'zustalo' : 'uklizeno'; }
