<?php
// 11. 12. 2026: dveře na náš sklad objednané přes List pro sklad (sklad.php) – funkce svo_*; potřebuje lib/sklad-volne.php (sv_init)
require_once __DIR__ . '/sklad-volne.php';

// ── 11. 12. 2026 večer: dveře na volný sklad objednané přes List pro sklad (KV Doors) BEZ zákaznické objednávky ──
// sklad.php: v „K objednání ve skladu“ jde přidat dveře „na náš sklad“ (barva, strana, šířka, kování, celá sada). Jdou na list pro sklad spolu s objednávkami
// (místo čísla objednávky „NA SKLAD“). Po vyzvednutí (QR z listu nebo „Označené vyzvednuto“) se zapíšou do volného skladu jako jednotlivé díly
// (křídlo + zárubeň + práh + kování), štítky se k nim dají načíst potom v ✏️ Upravit. Tabulka sklad_volne_obj: jeden řádek = jedny dveře.
const SVO_DEKORY = ['Černá perleť', 'Dub', 'Ořech', 'Světlé wenge', 'Bílá', 'Antracit', 'Bílá wenge', 'Ocelově šedá'];
const SVO_KOVANI = ['Zaoblené černé kování, černé krytky a černé kukátko', 'Zaoblené INOX kování, inox krytky a stříbrné kukátko', 'Hranaté INOX kování, inox krytky a stříbrné kukátko'];
// 19. 12. 2026 (Zdeněk): od 1. 1. 2027 už jen hranaté INOX (zaoblené INOX se nenabízí). Zaoblené černé se nabízí, dokud nedorazí zásilka
// hranatého černého; pak nastavit SVO_HRANATE_CERNE_OD na datum 'RRRR-MM-DD' (stejně jako P60_HRANATE_CERNE_OD v poptavka-dvere-nova.js na webu).
const SVO_BEZ_ZAOBLENE_INOX_OD = '2027-01-01';
const SVO_HRANATE_CERNE_OD = '';
const SVO_HRANATE_CERNE = 'Hranaté černé kování, černé krytky a černé kukátko';
function svo_kovani_nabidka(): array {
  $dnes = date('Y-m-d'); $l = [];
  $l[] = (SVO_HRANATE_CERNE_OD !== '' && $dnes >= SVO_HRANATE_CERNE_OD) ? SVO_HRANATE_CERNE : SVO_KOVANI[0];
  if ($dnes < SVO_BEZ_ZAOBLENE_INOX_OD) $l[] = SVO_KOVANI[1];
  $l[] = SVO_KOVANI[2];
  return $l;
}
function svo_init(PDO $pdo): void {
  static $hotovo = false; if ($hotovo) return; $hotovo = true;
  sv_init($pdo);
  $pdo->exec("CREATE TABLE IF NOT EXISTS sklad_volne_obj (id INTEGER PRIMARY KEY AUTOINCREMENT, dekor TEXT NOT NULL DEFAULT '', strana TEXT NOT NULL DEFAULT '', sirka TEXT NOT NULL DEFAULT '',
    kovani TEXT NOT NULL DEFAULT '', sada INTEGER NOT NULL DEFAULT 1, poznamka TEXT NOT NULL DEFAULT '', stav TEXT NOT NULL DEFAULT '', davka INTEGER,
    pridano TEXT, pridal TEXT, prevzato TEXT, prevzal TEXT, kusy TEXT)");
}
// Kování krátce jako na listu pro sklad: „Hranaté INOX“, „Zaoblené černé“
function svo_kovani_kratce(string $k): string {
  $tvar = preg_match('/hranat/iu', $k) ? 'Hranaté ' : (preg_match('/zaoblen/iu', $k) ? 'Zaoblené ' : '');
  $bar = preg_match('/inox/iu', $k) ? 'INOX' : (preg_match('/černé|cerne/iu', $k) ? ($tvar ? 'černé' : 'Černé') : $k);
  return $tvar . $bar;
}
// Řádek ve stejném tvaru jako sk_radek() v sklad.php (id = záporné, aby se nepletlo s objednávkami)
function svo_radek(array $o): array {
  $dv = $o['strana'] === 'levé' ? 'Levé' : 'Pravé';
  $popis = trim($o['sirka'] . ' ' . $dv . ' dovnitř') . ((int)$o['sada'] ? '' : ' (jen křídlo)');
  return ['id' => -(int)$o['id'], 'vid' => (int)$o['id'], 'dvere' => $dv, 'popis' => $popis, 'odstin' => (string)$o['dekor'], 'kovani' => (int)$o['sada'] ? svo_kovani_kratce((string)$o['kovani']) : '–',
    'cislo' => 'NA SKLAD', 'montaz' => '', 'razeni' => '9999-12-31', 'zakaznik' => '🏬 na náš sklad (bez zákazníka)', 'mesto' => '', 'sirka' => (string)$o['sirka'],
    'zarubne' => (int)$o['sada'] ? ($o['strana'] === 'levé' ? 'Levá' : 'Pravá') : 'bez', 'stav' => '', 'sklad_stav' => (string)$o['stav'], 'davka' => (int)($o['davka'] ?? 0),
    'poznamka' => (string)$o['poznamka'], 'sada' => (int)$o['sada']];
}
function svo_nacti(PDO $pdo): array {
  svo_init($pdo);
  return array_map('svo_radek', $pdo->query("SELECT * FROM sklad_volne_obj WHERE stav IN ('', 'objednano') OR (stav='vyzvednuto' AND davka IS NOT NULL) ORDER BY id")->fetchAll(PDO::FETCH_ASSOC));
}
// POST z formuláře na sklad.php → přidá N řádků; vrací počet
function svo_pridat(PDO $pdo, array $p, string $kdo): int {
  svo_init($pdo);
  $dekor = (string)($p['svo_dekor'] ?? ''); $strana = (string)($p['svo_strana'] ?? ''); $sirka = (string)($p['svo_sirka'] ?? '');
  $sada = empty($p['svo_jen_kridlo']) ? 1 : 0; $kov = (string)($p['svo_kovani'] ?? '');
  if (!in_array($dekor, SVO_DEKORY, true) || !in_array($strana, ['levé', 'pravé'], true) || !in_array($sirka, ['80', '90'], true)) return 0;
  if ($sada && !in_array($kov, svo_kovani_nabidka(), true)) return 0;
  if (!$sada) $kov = '';
  $n = max(1, min(20, (int)($p['svo_pocet'] ?? 1)));
  $poz = mb_substr(trim((string)($p['svo_poznamka'] ?? '')), 0, 300);
  $ins = $pdo->prepare('INSERT INTO sklad_volne_obj (dekor, strana, sirka, kovani, sada, poznamka, stav, pridano, pridal) VALUES (?,?,?,?,?,?,?,?,?)');
  for ($i = 0; $i < $n; $i++) $ins->execute([$dekor, $strana, $sirka, $kov, $sada, $poz, '', date('Y-m-d H:i:s'), $kdo]);
  return $n;
}
function svo_smazat(PDO $pdo, int $vid): void { svo_init($pdo); $pdo->prepare("DELETE FROM sklad_volne_obj WHERE id=? AND stav=''")->execute([$vid]); }
function svo_do_listu(PDO $pdo, array $vids, int $davka): void {
  svo_init($pdo); $up = $pdo->prepare("UPDATE sklad_volne_obj SET stav='objednano', davka=? WHERE id=? AND stav=''");
  foreach ($vids as $v) $up->execute([$davka, (int)$v]);
}
function svo_zpet(PDO $pdo, array $vids): void {
  svo_init($pdo); $up = $pdo->prepare("UPDATE sklad_volne_obj SET stav='', davka=NULL WHERE id=? AND stav='objednano'");
  foreach ($vids as $v) $up->execute([(int)$v]);
}
// Vyzvednuto → díly do volného skladu (křídlo, zárubeň, práh, kování jako samostatné kusy, nespárované). Vrací počet dveří.
function svo_prevzit(PDO $pdo, array $vids, string $kdo): int {
  svo_init($pdo);
  $sel = $pdo->prepare("SELECT * FROM sklad_volne_obj WHERE id=? AND stav='objednano'");
  $ins = $pdo->prepare("INSERT INTO sklad_volne (druh, model, dekor, strana, smer, sirka, popis, poznamka, sada, stav, pridano, pridal) VALUES (?,?,?,?,?,?,?,?,NULL,'skladem',?,?)");
  $up = $pdo->prepare("UPDATE sklad_volne_obj SET stav='vyzvednuto', prevzato=?, prevzal=?, kusy=? WHERE id=?");
  $n = 0; $ted = date('Y-m-d H:i:s');
  $pdo->beginTransaction();
  try {
    foreach ($vids as $v) {
      $sel->execute([(int)$v]); $o = $sel->fetch(PDO::FETCH_ASSOC); if (!$o) continue;
      $poz = trim('Z listu pro sklad č. ' . (int)$o['davka'] . ' (objednáno na náš sklad). Štítek načti v ✏️ Upravit.' . ($o['poznamka'] !== '' ? ' ' . $o['poznamka'] : ''));
      $kusy = [];
      $ins->execute(['dvere', 'PREMIUM 60', $o['dekor'], $o['strana'], 'dovnitř', $o['sirka'], '', $poz, $ted, $kdo]); $kusy[] = (int)$pdo->lastInsertId();
      if ((int)$o['sada']) {
        $ins->execute(['zarubne', 'PREMIUM 60', $o['dekor'], $o['strana'], '', $o['sirka'], '', $poz, $ted, $kdo]); $kusy[] = (int)$pdo->lastInsertId();
        $ins->execute(['prah', 'PREMIUM 60', $o['dekor'], '', '', $o['sirka'], '', $poz, $ted, $kdo]); $kusy[] = (int)$pdo->lastInsertId();
        if ($o['kovani'] !== '') { $ins->execute(['kovani', '', '', '', '', '', $o['kovani'], $poz, $ted, $kdo]); $kusy[] = (int)$pdo->lastInsertId(); }
      }
      $up->execute([$ted, $kdo, implode(',', $kusy), (int)$o['id']]); $n++;
    }
    $pdo->commit();
  } catch (Throwable $e) { $pdo->rollBack(); error_log('svo_prevzit: ' . $e->getMessage()); return 0; }
  return $n;
}
// Formulář „➕ Dveře na náš sklad“ (sklad.php, box K objednání)
function svo_formular_html(): string {
  $h = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8');
  $o = '<details class="svo-pridat"' . (isset($_GET['svo']) ? ' open' : '') . '><summary>➕ Přidat dveře na náš sklad (bez objednávky zákazníka)</summary>'
    . '<form method="post" class="svo-f"><input type="hidden" name="akce" value="svo_pridat">'
    . '<p class="mut" style="margin:6px 0 10px">PREMIUM 60 od KV Doors, které bereš na volný sklad na centrále. Půjdou na list pro sklad spolu s objednávkami (místo čísla objednávky „NA SKLAD“). Po vyzvednutí se samy zapíšou do 🏬 Volného skladu jako křídlo, zárubeň, práh a kování.</p>'
    . '<div class="svo-r"><b>Barva</b><div class="svo-dl">';
  foreach (SVO_DEKORY as $i => $d) $o .= '<label><input type="radio" name="svo_dekor" value="' . $h($d) . '"' . ($i === 1 ? ' checked' : '') . '><span>' . $h($d) . '</span></label>';
  $o .= '</div></div><div class="svo-r"><b>Strana (dovnitř)</b><div class="svo-dl"><label><input type="radio" name="svo_strana" value="levé" checked><span>Levé</span></label><label><input type="radio" name="svo_strana" value="pravé"><span>Pravé</span></label></div></div>'
    . '<div class="svo-r"><b>Šířka</b><div class="svo-dl"><label><input type="radio" name="svo_sirka" value="80" checked><span>80 cm</span></label><label><input type="radio" name="svo_sirka" value="90"><span>90 cm</span></label></div></div>'
    . '<div class="svo-r"><b>Kování</b><div class="svo-dl">';
  foreach (svo_kovani_nabidka() as $k) $o .= '<label><input type="radio" name="svo_kovani" value="' . $h($k) . '"' . ($k === SVO_KOVANI[2] ? ' checked' : '') . '><span>' . $h(svo_kovani_kratce($k)) . '</span></label>';
  $o .= '</div></div><div class="svo-r"><label class="svo-ch"><input type="checkbox" name="svo_jen_kridlo" value="1"> jen křídlo (bez zárubně, prahu a kování)</label></div>'
    . '<div class="svo-r" style="display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end"><label><b>Počet</b><br><input type="number" name="svo_pocet" value="1" min="1" max="20" style="width:80px;padding:8px;border:1px solid #c9d1dc;border-radius:8px;font:inherit"></label>'
    . '<label style="flex:1;min-width:200px"><b>Poznámka</b> <span class="mut">(nepovinné)</span><br><input name="svo_poznamka" maxlength="300" style="width:100%;box-sizing:border-box;padding:8px;border:1px solid #c9d1dc;border-radius:8px;font:inherit"></label>'
    . '<button style="background:#0f766e">➕ Přidat do „K objednání“</button></div></form></details>'
    . '<style>.svo-pridat{border:2px dashed #0f766e;border-radius:10px;padding:10px 14px;margin:0 0 12px;background:#f0fdfa}.svo-pridat summary{cursor:pointer;font-weight:700;color:#0f766e;font-size:16px}'
    . '.svo-r{margin:0 0 10px}.svo-dl{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}.svo-dl label{cursor:pointer}.svo-dl input{position:absolute;opacity:0;pointer-events:none}'
    . '.svo-dl span{display:inline-block;padding:7px 12px;border:1px solid #c9d1dc;border-radius:999px;background:#fff}.svo-dl input:checked+span{background:#0f766e;color:#fff;border-color:#0f766e}'
    . '.svo-dl input:focus-visible+span{outline:2px solid #1f5fbf}.svo-ch{cursor:pointer}tr.svo td{background:#f0fdfa}.chip.svo{background:#ccfbf1;color:#0f5f58;font-weight:600}</style>';
  return $o;
}
