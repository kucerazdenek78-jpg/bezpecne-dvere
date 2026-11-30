<?php
// Úprava údajů zákazníka přímo v záznamu (poptávka / nabídka / objednávka) – 23. 11. 2026, přání Zdeňka.
// Dřív šlo opravit jen kartu zákazníka (zakaznici.php), ale do záznamu se to nepropsalo a musela by se dělat nová poptávka.
// Teď se píše rovnou do data_json záznamu, takže se oprava objeví i v poptávce/nabídce a karta zákazníka se z toho sama poskládá.
// Zamčeno stejně jako zbytek záznamu: po přijaté záloze (objednávka) jde upravit až po odemčení správcem (lib/zamek.php, zamceno()).
// Patří na NAS do /docker/formulare/app/lib/uprav-udaje.php. Volá ji kartoteka.php (uu_obsluz v POST, uu_box v detailu).
// 30. 11. 2026: uu_obsluz běží v kartoteka.php před zpracováním ruční evidence zálohy – zapojuje se tu lib/zaloha-ucetni.php
//               (po uložení zálohy hotově / převodem e-mail s XML pro POHODU prodejci, obchodu a účetní; při zrušení evidence upozornění).

function uu_pole(): array {
  return ['jmeno' => 'Jméno', 'prijmeni' => 'Příjmení', 'telefon' => 'Telefon', 'email' => 'E-mail',
    'ulice' => 'Ulice a číslo', 'psc' => 'PSČ', 'mesto' => 'Obec',
    'fak_jmeno' => 'Objednatel (fakturace)', 'fak_adresa' => 'Fakturační adresa', 'ic' => 'IČ'];
}

// POST handler (akce=uprav_udaje) – zapíše změněná pole do data_json záznamu. Volat před obecným uložením stavu/poznámky.
function uu_obsluz(PDO $pdo): void {
  if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST' && ($_POST['akce'] ?? '') === 'zaloha' && isset($_POST['id']) && is_file(__DIR__ . '/zaloha-ucetni.php')) {
    try { require_once __DIR__ . '/zaloha-ucetni.php'; zamek_zaloha_sleduj($pdo, (array)($GLOBALS['cfg'] ?? []), (int)$_POST['id']); } catch (Throwable $e) { error_log('zaloha-ucetni: ' . $e->getMessage()); }
  }
  if ($_SERVER['REQUEST_METHOD'] !== 'POST' || ($_POST['akce'] ?? '') !== 'uprav_udaje' || !isset($_POST['id'])) return;
  $id = (int)$_POST['id'];
  $st = $pdo->prepare('SELECT * FROM zadosti WHERE id=?'); $st->execute([$id]); $r = $st->fetch(PDO::FETCH_ASSOC);
  if (!$r) { header('Location: kartoteka.php'); exit; }
  if (function_exists('zamceno') && zamceno($pdo, $id)) { header('Location: kartoteka.php?id=' . $id . '&zprava=zamceno#zamek'); exit; }
  $d = json_decode((string)$r['data_json'], true) ?: [];
  $zmeny = [];
  foreach (uu_pole() as $f => $nazev) {
    if (!array_key_exists($f, $_POST)) continue;
    $nova = mb_substr(trim(preg_replace('/\s+/u', ' ', (string)$_POST[$f])), 0, 150);
    if ($nova !== (string)($d[$f] ?? '')) { $d[$f] = $nova; $zmeny[] = $nazev; }
  }
  if ($zmeny) {
    $pdo->prepare('UPDATE zadosti SET data_json=? WHERE id=?')->execute([json_encode($d, JSON_UNESCAPED_UNICODE), $id]);
    if (function_exists('hist_pis')) hist_pis($pdo, $id, 'údaje zákazníka upraveny', implode(', ', $zmeny));
  }
  header('Location: kartoteka.php?id=' . $id . '&ulozeno=1'); exit;
}

// Formulář „Upravit údaje zákazníka" do boxu Zákazník v detailu. Zamčený záznam (přijatá záloha) místo formuláře ukáže upozornění.
function uu_box(PDO $pdo, array $r, array $d): void {
  if (!in_array((string)($r['typ'] ?? ''), ['poptavka', 'nabidka', 'objednavka_interni'], true)) return;
  $e = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8');
  $id = (int)$r['id'];
  if (function_exists('zamceno') && zamceno($pdo, $id)) {
    echo '<p class="mut" style="margin:10px 0 0">🔒 Údaje jsou zamčené po přijetí zálohy. Upravit je lze až po odemčení správcem (dole v „Zámek a historie").</p>';
    return;
  }
  ?><details style="margin-top:10px"><summary style="cursor:pointer;font-weight:600">✏️ Upravit údaje zákazníka</summary>
    <form method="post" style="margin-top:10px"><input type="hidden" name="akce" value="uprav_udaje"><input type="hidden" name="id" value="<?= $id ?>">
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px">
        <?php foreach (uu_pole() as $f => $nazev): ?><label style="display:flex;flex-direction:column;gap:3px;font-size:13px;color:#64708a"><?= $e($nazev) ?><input name="<?= $e($f) ?>" value="<?= $e($d[$f] ?? '') ?>"<?= $f === 'email' ? ' type="email"' : ($f === 'telefon' ? ' type="tel"' : '') ?> style="padding:7px 9px;border:1px solid #c9d1de;border-radius:7px"></label><?php endforeach; ?>
      </div>
      <p class="mut" style="margin:8px 0">Zapíše se přímo do tohoto záznamu. Karta zákazníka se tím srovná sama. Doprava ani cena se nepřepočítávají.</p>
      <button class="btn">Uložit údaje</button></form></details><?php
}
