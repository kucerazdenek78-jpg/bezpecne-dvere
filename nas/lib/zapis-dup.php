<?php
// Rychlý zápis na kartě zákazníka (zakaznici.php) se při dvojím odeslání (dvojklik, opakované odeslání při pomalém připojení)
// neuloží dvakrát (30. 11. 2026). Načítá se z zk_tabulka() v lib/zakaznici.php, protože zakaznici.php (44 kB) se přes MCP nepřepisuje.
// 1) POST akce=zk_zapis: když je nejvrchnější řádek poznámky stejný zápis (stejný druh a text) z posledních 10 minut, nic se neuloží.
// 2) Stránka: tlačítko „Zapsat“ se po prvním kliknutí zablokuje (úprava výstupu přes ob_start).
function zk_zapis_hlidac(PDO $pdo): void {
  static $hotovo = false; if ($hotovo) return; $hotovo = true;
  if (basename((string)($_SERVER['SCRIPT_NAME'] ?? '')) !== 'zakaznici.php') return;
  if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST' && ($_POST['akce'] ?? '') === 'zk_zapis') {
    $k = (string)($_POST['klic'] ?? ''); $t = trim((string)($_POST['zapis'] ?? ''));
    if ($k === '' || $t === '') return;
    $druh = in_array($_POST['druh'] ?? '', ['Telefonát', 'Servis', 'Schůzka', 'Poznámka'], true) ? $_POST['druh'] : 'Poznámka';
    $telo = ' – ' . $druh . ': ' . mb_substr(preg_replace('/\s+/u', ' ', $t), 0, 1000);
    try { $q = $pdo->prepare('SELECT poznamka FROM zakaznik_info WHERE klic=?'); $q->execute([$k]); $stara = (string)$q->fetchColumn(); } catch (Throwable $e) { return; }
    $prvni = strtok($stara, "\n");
    if ($prvni === false || substr($prvni, -strlen($telo)) !== $telo) return;
    if (!preg_match('/^(\d{1,2}\. \d{1,2}\. \d{4} \d{1,2}:\d{2})/', $prvni, $m)) return;
    $dt = DateTime::createFromFormat('j. n. Y H:i', $m[1]);
    if (!$dt || abs(time() - $dt->getTimestamp()) > 600) return;
    header('Location: zakaznici.php?k=' . urlencode($k) . '&ulozeno=1#zapis'); exit;   // stejný zápis už je uložený
  }
  if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET' && isset($_GET['k'])) {
    ob_start(function ($h) {
      return str_replace('<form method="post"><input type="hidden" name="akce" value="zk_zapis">',
        '<form method="post" onsubmit="var b=this.querySelector(\'button\');if(b.disabled)return false;b.disabled=true;b.textContent=\'Ukládám…\'"><input type="hidden" name="akce" value="zk_zapis">', $h);
    });
  }
}
