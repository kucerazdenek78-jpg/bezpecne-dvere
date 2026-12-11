<?php
// Objednávky dveří, které se NEobjednávají přes náš sklad PREMIUM 60, ale u dodavatele (EXTREME 54 přes B2B Svět dveří, ERKADO, interiérové dveře od Světa dveří nebo ERKADO…).
// Evidence: k objednání → objednáno u dodavatele (dodavatel, číslo, datum objednání, termín dodání) → dodáno k nám (datum). Samotné objednání se dělá ručně u dodavatele.
// Jedna zakázka = jedna objednávka u dodavatele (rozhodl Zdeněk 24. 10. 2026). Stejná ochrana jako kartoteka.php / sklad.php.
// 2. 11. 2026: nahoře odkazy na objednávkové systémy dodavatelů (Tral = objednávkový systém ERKADO, https://tral.cz/login).
// 4. 11. 2026: akceptace objednávky = zaplacená záloha → zakázky bez přijaté zálohy (zadosti.zaloha_prijata_dne) jsou ve všech seznamech
//   výrazně označené „ZÁLOHA NEZAPLACENA“ a před označením za objednané se zobrazí potvrzení.
// 11. 12. 2026 (Zdeněk): nový vzhled jako Sklad a Volný sklad – modrá hlavička s kroky a počty, oddíly s barevnými kartami místo tabulek. Logika beze změny.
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
require_once __DIR__ . '/lib/menu.php';
require_once __DIR__ . '/lib/dodavatel-ceniky.php';   // 1. 12. 2026: poplatky dodavatelů (doprava EXTREME 54 – Svět dveří), box nahoře
$e = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8');
$sl = array_column($pdo->query('PRAGMA table_info(zadosti)')->fetchAll(PDO::FETCH_ASSOC), 'name');
foreach (['dodavatel_ref', 'dodavatel', 'dod_objednano', 'dod_termin', 'dod_dodano'] as $sloupec)
  if (!in_array($sloupec, $sl, true)) $pdo->exec('ALTER TABLE zadosti ADD COLUMN ' . $sloupec . ' TEXT');

// známí dodavatelé (nabídka v políčku; jde napsat i jiný). Výchozí dodavatel podle modelu / druhu dveří – doplnit, až budou známé (MAGNUM 56, SECURIDO 65).
$DODAVATELE = ['ERKADO', 'Svět dveří (B2B)'];
$VYCHOZI_MODEL = ['extreme54' => 'Svět dveří (B2B)'];
// odkazy na objednávkové systémy dodavatelů (otevírají se v novém okně)
$ODKAZY_DOD = [['https://tral.cz/login', '🔗 Tral – objednávkový systém ERKADO'], ['https://konfigurator.svetdveri.sk/', '🔗 Konfigurátor Svět dveří']];
function dd_vychozi(array $d, array $VYCHOZI_MODEL): string {
  $kod = (string)($d['model_kod'] ?? '');
  if (isset($VYCHOZI_MODEL[$kod])) return $VYCHOZI_MODEL[$kod];
  if (($d['kategorie'] ?? '') === 'dum' || stripos((string)($d['model'] ?? ''), 'erkado') !== false) return 'ERKADO';
  return '';   // interiérové dveře: Svět dveří nebo ERKADO – vybere se při objednání
}
function dd_datum($d) { $t = strtotime((string)$d); return ($d && $t) ? date('j. n. Y', $t) : ''; }
function dd_iso($d) { return preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)$d) ? (string)$d : ''; }
// Celý popis dveří: šířka + strana + směr, např. „80 Pravé dovnitř" (ze sire + otevirani; bez závorky s klikou).
function dd_cele_dvere(array $d): string {
  $s = trim((string)($d['sire'] ?? '')); $o = trim((string)($d['otevirani'] ?? ''));
  if ($o !== '') { $o = trim(explode('(', $o)[0]); if ($o !== '') $o = mb_strtoupper(mb_substr($o, 0, 1)) . mb_substr($o, 1); }
  if ($s === '' || mb_strtolower($s) === 'nevím') $s = '';
  return trim($s . ' ' . $o);
}
function dd_radek(array $z, array $VYCHOZI_MODEL): array {
  $d = json_decode((string)$z['data_json'], true) ?: [];
  $kod = (string)($d['model_kod'] ?? '');
  $ot = (string)($d['otevirani'] ?? '');
  $montazIso = dd_iso($d['montaz_dne'] ?? '') ?: dd_iso($d['termin_datum'] ?? '');
  $dod = trim((string)($z['dodavatel'] ?? ''));
  $dvere = preg_match('/^\s*prav/iu', $ot) ? 'Pravé' : (preg_match('/^\s*lev/iu', $ot) ? 'Levé' : $ot);
  return ['id' => (int)$z['id'], 'kod' => $kod, 'model' => (string)($d['model'] ?? $kod),
    'dodavatel' => $dod !== '' ? $dod : dd_vychozi($d, $VYCHOZI_MODEL), 'dod_ulozen' => $dod !== '',
    'dvere' => $dvere, 'popis' => (dd_cele_dvere($d) ?: $dvere),
    'odstin' => (string)($d['odstin'] ?? ''), 'zarubne' => (string)($d['zarubne'] ?? ''), 'kovani' => (string)($d['kovani'] ?? ''), 'sirka' => (string)($d['sire'] ?? ''),
    'rozpocet' => is_array($d['rozpocet'] ?? null) ? trim('rozpočet ' . ($d['rozpocet']['cislo'] ?? '')) : '',
    'cislo' => (string)($d['obj_cislo'] ?? $z['cislo']), 'zakaznik' => trim(($d['jmeno'] ?? '') . ' ' . ($d['prijmeni'] ?? '')), 'mesto' => (string)($d['mesto'] ?? ''),
    'montaz_iso' => $montazIso, 'montaz' => dd_datum($montazIso), 'zaloha' => !empty($z['zaloha_prijata_dne']) ? 'ano' : 'ne',
    'zaloha_dne' => (string)($z['zaloha_prijata_dne'] ?? ''),
    'stav' => (string)$z['stav'], 'sklad_stav' => (string)($z['sklad_stav'] ?? ''), 'ref' => (string)($z['dodavatel_ref'] ?? ''),
    'objednano' => (string)($z['dod_objednano'] ?? ''), 'termin' => (string)($z['dod_termin'] ?? ''), 'dodano' => (string)($z['dod_dodano'] ?? '')];
}
function dd_nacti($pdo, array $VYCHOZI_MODEL): array {
  $out = [];
  foreach ($pdo->query("SELECT * FROM zadosti WHERE typ='objednavka_interni' AND stav NOT IN ('storno','namontovano','vyrizeno') ORDER BY id") as $z) {
    $d = json_decode((string)$z['data_json'], true) ?: [];
    if (($d['model_kod'] ?? '') === 'premium60' || stripos((string)($d['model'] ?? ''), 'premium 60') !== false) continue;   // PREMIUM 60 má vlastní sklad
    if (preg_match('/test/i', (string)($d['obj_cislo'] ?? $z['cislo'])) && empty($_GET['testy'])) continue;            // zkušební záznamy jen s ?testy=1
    $out[] = dd_radek($z, $VYCHOZI_MODEL);
  }
  usort($out, fn($a, $b) => [$a['dodavatel'], $a['montaz_iso'] ?: '9999', $a['cislo']] <=> [$b['dodavatel'], $b['montaz_iso'] ?: '9999', $b['cislo']]);
  return $out;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $ids = array_values(array_filter(array_map('intval', (array)($_POST['ids'] ?? []))));
  $akce = $_POST['akce'] ?? '';
  $txt = fn($k, $n) => mb_substr(trim((string)($_POST[$k] ?? '')), 0, $n);
  $dat = fn($k) => dd_iso($_POST[$k] ?? '');
  if ($akce === 'objednano' && $ids) {
    $dod = $txt('dodavatel', 80);
    $sel = $pdo->prepare("SELECT dodavatel, data_json FROM zadosti WHERE id=?");
    $up = $pdo->prepare("UPDATE zadosti SET sklad_stav='objednano', dodavatel_ref=?, dod_objednano=?, dod_termin=?, dodavatel=? WHERE id=? AND typ='objednavka_interni'");
    foreach ($ids as $i) {
      $sel->execute([$i]); $z = $sel->fetch(PDO::FETCH_ASSOC); if (!$z) continue;
      $efekt = $dod !== '' ? $dod : (trim((string)$z['dodavatel']) !== '' ? (string)$z['dodavatel'] : dd_vychozi(json_decode((string)$z['data_json'], true) ?: [], $VYCHOZI_MODEL));   // uloží se i výchozí dodavatel
      $up->execute([$txt('ref', 120), $dat('objednano') ?: date('Y-m-d'), $dat('termin') ?: null, $efekt !== '' ? $efekt : null, $i]);
    }
  } elseif ($akce === 'termin' && $ids) {
    $up = $pdo->prepare("UPDATE zadosti SET dod_termin=? WHERE id=? AND typ='objednavka_interni'");
    foreach ($ids as $i) $up->execute([$dat('termin') ?: null, $i]);
  } elseif ($akce === 'dodano' && $ids) {
    $up = $pdo->prepare("UPDATE zadosti SET sklad_stav='vyzvednuto', dod_dodano=? WHERE id=? AND typ='objednavka_interni'");
    foreach ($ids as $i) $up->execute([$dat('dodano') ?: date('Y-m-d'), $i]);
  } elseif ($akce === 'zpet' && $ids) {
    $up = $pdo->prepare("UPDATE zadosti SET sklad_stav='', dodavatel_ref=NULL, dod_objednano=NULL, dod_termin=NULL, dod_dodano=NULL WHERE id=? AND typ='objednavka_interni'");
    foreach ($ids as $i) $up->execute([$i]);
  } elseif ($akce === 'zpet_objednano' && $ids) {
    $up = $pdo->prepare("UPDATE zadosti SET sklad_stav='objednano', dod_dodano=NULL WHERE id=? AND typ='objednavka_interni'");
    foreach ($ids as $i) $up->execute([$i]);
  }
  header('Location: dodavatel.php' . (!empty($_POST['f']) ? '?dod=' . urlencode((string)$_POST['f']) : '')); exit;
}
$vse = dd_nacti($pdo, $VYCHOZI_MODEL);
$fDod = (string)($_GET['dod'] ?? '');
$vsichniDod = array_values(array_unique(array_merge($DODAVATELE, array_filter(array_column($vse, 'dodavatel')))));
if ($fDod !== '') $vse = array_values(array_filter($vse, fn($r) => ($fDod === '-' ? $r['dodavatel'] === '' : $r['dodavatel'] === $fDod)));
$k_obj = array_values(array_filter($vse, fn($r) => $r['sklad_stav'] === ''));
$objednano = array_values(array_filter($vse, fn($r) => $r['sklad_stav'] === 'objednano'));
$dodano = array_values(array_filter($vse, fn($r) => $r['sklad_stav'] === 'vyzvednuto'));
$dnes = date('Y-m-d');
$za = fn($dny) => date('Y-m-d', strtotime("+$dny days"));
// upozornění u řádku: [třída, text]
function dd_varovani(array $r, string $dnes, callable $za): array {
  if ($r['sklad_stav'] === '') {
    if ($r['montaz_iso'] && $r['montaz_iso'] <= $za(14)) return ['cer', 'montáž ' . $r['montaz'] . ' – ještě neobjednáno!'];
    if ($r['montaz_iso'] && $r['montaz_iso'] <= $za(35)) return ['ora', 'objednat brzy (montáž ' . $r['montaz'] . ')'];
    return ['', ''];
  }
  if ($r['sklad_stav'] === 'objednano') {
    if ($r['termin'] && $r['termin'] < $dnes) return ['cer', 'po termínu dodání (' . dd_datum($r['termin']) . ')'];
    if ($r['termin'] && $r['montaz_iso'] && $r['montaz_iso'] < $r['termin']) return ['cer', 'montáž je dřív než termín dodání'];
    if (!$r['termin']) return ['ora', 'chybí termín dodání od dodavatele'];
    if ($r['montaz_iso'] && $r['montaz_iso'] <= $za(3) ) return ['ora', 'montáž do 3 dnů'];
    return ['', ''];
  }
  if ($r['montaz_iso'] === '') return ['ora', 'dodáno – domluvit termín montáže'];
  return ['', ''];
}
$pocetCer = 0; foreach ($vse as $r) if (dd_varovani($r, $dnes, $za)[0] === 'cer') $pocetCer++;
// zakázky, u kterých ještě není přijatá záloha (akceptace objednávky = zaplacená záloha); relevantní, dokud nejsou dodané
$bezZalohy = fn(array $rows) => count(array_filter($rows, fn($r) => $r['zaloha'] !== 'ano'));
$pocetBezZalohyK = $bezZalohy($k_obj);
$pocetBezZalohyO = $bezZalohy($objednano);

// Karty zakázek (dřív tabulka). Checkbox name="ids[]" + data-zaloha / data-cislo zůstávají kvůli bdZalohaOk().
function dd_karty(array $rows, string $sekce, $e, string $dnes, callable $za, string $fDod): void { ?>
  <form method="post"><input type="hidden" name="f" value="<?= $e($fDod) ?>">
    <div class="lista"><button type="button" class="sec mini" onclick="var c=this.closest('form').querySelectorAll('.dch input'),z=[].some.call(c,function(x){return !x.checked});c.forEach(function(x){x.checked=z})">☑ Vybrat vše / nic</button></div>
    <div class="mrizka">
    <?php foreach ($rows as $r): [$tr, $tt] = dd_varovani($r, $dnes, $za);
      $bezZ = $r['zaloha'] !== 'ano' && $sekce !== 'd';   // u již dodaných dveří záloha nevadí pro objednání, jen se zobrazí
      $prov = implode(' · ', array_filter([$r['popis'], $r['odstin'], $r['zarubne'], $r['kovani']])); ?>
      <div class="dk <?= $e(trim($tr . ($bezZ ? ' bezz' : ''))) ?>">
        <label class="dch"><input type="checkbox" name="ids[]" value="<?= $r['id'] ?>" data-zaloha="<?= $e($r['zaloha']) ?>" data-cislo="<?= $e($r['cislo']) ?>"></label>
        <div class="dt">
          <div class="dn"><a href="kartoteka.php?id=<?= $r['id'] ?>"><?= $e($r['cislo']) ?></a> <span class="dzak"><?= $e($r['zakaznik']) ?><?= $r['mesto'] ? ', ' . $e($r['mesto']) : '' ?></span></div>
          <div class="dmod"><?= $e($r['model']) ?><?= $r['rozpocet'] ? ' <span class="mut">' . $e($r['rozpocet']) . '</span>' : '' ?></div>
          <?php if ($prov !== ''): ?><div class="mut"><?= $e($prov) ?></div><?php endif; ?>
          <div class="tagy">
            <span class="tg dod"><?= $r['dodavatel'] !== '' ? '🏭 ' . $e($r['dodavatel']) . (!$r['dod_ulozen'] && $sekce === 'k' ? ' <i>(výchozí)</i>' : '') : '🏭 <i>dodavatel vybrat</i>' ?></span>
            <?php if ($sekce !== 'k'): ?><span class="tg">č. <?= $e($r['ref'] ?: '–') ?></span><span class="tg">objednáno <?= $e(dd_datum($r['objednano']) ?: '–') ?></span><?php endif; ?>
            <?php if ($sekce !== 'd'): ?><span class="tg">dodání <?= $e(dd_datum($r['termin']) ?: '–') ?></span><?php else: ?><span class="tg">dodáno <?= $e(dd_datum($r['dodano']) ?: '–') ?></span><?php endif; ?>
            <?php if ($r['zaloha'] === 'ano'): ?><span class="tg zok">✔ záloha<?= $r['zaloha_dne'] ? ' ' . $e(dd_datum($r['zaloha_dne'])) : '' ?></span><?php elseif (!($bezZ && $sekce === 'k')): ?><span class="zal-badge">ZÁLOHA NEZAPLACENA</span><?php endif; ?>
          </div>
          <?php if ($bezZ && $sekce === 'k'): ?><div class="zal-ne">⛔ ZÁLOHA NEZAPLACENA – zatím neobjednávat</div><?php endif; ?>
          <?php if ($tt): ?><div class="var <?= $e($tr) ?>">⚠ <?= $e($tt) ?></div><?php endif; ?>
        </div>
        <div class="dm<?= $r['montaz'] ? '' : ' bez' ?>"><small>montáž</small><?= $e($r['montaz'] ?: 'neurčena') ?></div>
      </div>
    <?php endforeach; ?></div>
    <div class="akce">
    <?php if ($sekce === 'k'): ?>
      <label>Dodavatel<input name="dodavatel" list="dodlist" placeholder="ponechat u každé výchozí"></label>
      <label>Č. objednávky u dodavatele<input name="ref" placeholder="volitelné"></label>
      <label>Objednáno dne<input type="date" name="objednano" value="<?= $e($dnes) ?>"></label>
      <label>Termín dodání<input type="date" name="termin"></label>
      <button name="akce" value="objednano" class="velke" onclick="return bdZalohaOk(this.form)">🛒 Zaškrtnuté jsou objednané</button>
    <?php elseif ($sekce === 'o'): ?>
      <label>Dodáno dne<input type="date" name="dodano" value="<?= $e($dnes) ?>"></label><button name="akce" value="dodano" class="velke" style="background:#16a34a">✅ Dodáno k nám</button>
      <label>Nový termín dodání<input type="date" name="termin"></label><button name="akce" value="termin" class="sec">Uložit termín</button>
      <button name="akce" value="zpet" class="sec" onclick="return confirm('Vrátit vybrané mezi „k objednání“? Smaže se číslo objednávky a termíny u dodavatele.')">↩ Vrátit mezi „k objednání“</button>
    <?php else: ?>
      <button name="akce" value="zpet_objednano" class="sec">↩ Vrátit mezi „objednáno“</button>
    <?php endif; ?>
    </div></form>
<?php }
?><!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<link rel="manifest" href="kartoteka-manifest.php" crossorigin="use-credentials"><link rel="icon" href="kartoteka-192.png"><title>Objednávky u dodavatele – Bezpečné dveře</title><style>
body{font:15px/1.45 system-ui,Arial,sans-serif;margin:0;background:#f3f5f8;color:#1b2430}
main{max-width:1250px;margin:0 auto;padding:16px}
.box{background:#fff;border-radius:10px;padding:14px 16px;margin-bottom:14px;box-shadow:0 1px 3px #0002}
table{border-collapse:collapse;width:100%}th,td{padding:7px 8px;border-bottom:1px solid #e3e8f0;text-align:left;vertical-align:top}th{font-size:13px;color:#556}
.var{font-size:13px;font-weight:600;margin-top:4px;border-radius:8px;padding:4px 8px}.var.cer{color:#b42318;background:#fff1f1}.var.ora{color:#a15c00;background:#fff4e0}
.zal-ne{display:inline-block;margin-top:5px;background:#b42318;color:#fff;font-size:12px;font-weight:700;letter-spacing:.2px;padding:2px 8px;border-radius:6px}
.zal-badge{display:inline-block;background:#fde8e6;color:#b42318;border:1px solid #f1a9a3;font-size:12px;font-weight:700;padding:1px 8px;border-radius:6px;white-space:nowrap}
.mut{color:#667;font-size:13px}
button,.btn{background:#1f5fbf;color:#fff;border:0;border-radius:8px;padding:9px 14px;font:inherit;cursor:pointer;text-decoration:none;display:inline-block}button.sec{background:#e6ebf3;color:#1b2430}
button.mini{padding:5px 10px;font-size:13px}button.velke{padding:12px 18px;font-size:16px}
.akce{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:flex-end;margin-top:12px;background:#f7f9fc;border-radius:10px;padding:10px 12px}.akce label{display:flex;flex-direction:column;font-size:13px;color:#556}
.akce input{padding:8px;border:1px solid #c6cfdd;border-radius:8px;font:inherit;min-width:150px;background:#fff}
.filtr{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}.filtr a{padding:7px 13px;border-radius:999px;background:#fff;color:#1b2430;text-decoration:none;font-size:14px;box-shadow:0 1px 3px #0002}.filtr a.on{background:#1f5fbf;color:#fff}
.odkazy{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 0}.odkazy a{background:#16a34a;color:#fff;text-decoration:none;font-weight:600;padding:10px 16px;border-radius:8px;box-shadow:0 2px 6px #0003}
a{color:#1f5fbf}
.zal-hint{background:#fff1f1;border:1px solid #f1a9a3;color:#7a1a12;border-radius:10px;padding:10px 14px;margin:0 0 10px;font-weight:600}
details.napoveda{margin:0 0 14px}details.napoveda summary{cursor:pointer;font-weight:600;color:#35414f}
.hero{background:linear-gradient(135deg,#17305a 0%,#1f5fbf 100%);color:#fff}.hero h2{color:#fff;margin:0 0 10px;font-size:22px}
.kroky{list-style:none;counter-reset:k;display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;padding:0;margin:0 0 12px}
.kroky li{counter-increment:k;background:#ffffff1f;color:#fff;border-radius:10px;padding:8px 10px 8px 42px;position:relative;font-size:14px}
.kroky li::before{content:counter(k);position:absolute;left:10px;top:9px;width:22px;height:22px;border-radius:50%;background:#fff;color:#1f5fbf;font-weight:700;font-size:13px;display:flex;align-items:center;justify-content:center}
.kroky span{display:block;color:#d6e2f7;font-size:12.5px}
.kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px}
.kpi>*{border-radius:12px;padding:10px 12px;font-size:13px;color:#35414f;text-decoration:none;background:#fff;display:block;box-shadow:0 2px 6px #0003}
.kpi i{font-style:normal;font-size:18px;float:right;opacity:.8}.kpi b{display:block;font-size:26px;line-height:1.1;color:#1b2430}
.kpi .k1{border-top:4px solid #1f5fbf}.kpi .k2{border-top:4px solid #7c3aed}.kpi .k3{border-top:4px solid #ea580c}.kpi .kc{border-top:4px solid #dc2626}.kpi .kc b{color:#b42318}
h3.odd{display:flex;align-items:center;gap:8px;font-size:18px;margin:0 0 10px;padding-bottom:8px;border-bottom:3px solid #e4e8ee}h3.odd span{margin-left:auto;font-size:13px;font-weight:400;color:#6b7787}
h3.odd i{font-style:normal;width:36px;height:36px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:18px;background:#eef1f5}
h3.o-1{border-color:#1f5fbf}h3.o-1 i{background:#e3ecfb}h3.o-2{border-color:#7c3aed}h3.o-2 i{background:#efe7fd}h3.o-3{border-color:#ea580c}h3.o-3 i{background:#fdeadf}
.mrizka{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(360px,100%),1fr));gap:10px;align-items:start;margin:8px 0}
.dk{display:flex;gap:10px;align-items:flex-start;border:1px solid #e1e6ee;border-left:5px solid #1f5fbf;border-radius:12px;padding:10px 12px;background:#fff}
#k-obj2 .dk{border-left-color:#7c3aed}#k-dod .dk{border-left-color:#ea580c}
.dk.cer{background:#fff6f6;border-color:#f3b4ae}.dk.ora{background:#fffaf1}.dk.bezz{box-shadow:inset 4px 0 0 #b42318}
.dk:has(.dch input:checked){border-color:#1f5fbf;box-shadow:0 0 0 3px #1f5fbf33;background:#f5f9ff}
.dch{display:flex;align-items:center;align-self:stretch;padding-right:2px;cursor:pointer}.dch input{width:24px;height:24px;margin:0;cursor:pointer}
.dt{min-width:0;flex:1}.dn{font-weight:700;font-size:16px;line-height:1.3}.dn .dzak{font-weight:600;color:#1b2430}.dmod{margin-top:2px;font-weight:600;color:#35414f}
.tagy{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}.tg{background:#eef1f5;border-radius:6px;padding:1px 8px;font-size:13px;color:#35414f}.tg i{color:#6b7787}.tg.dod{background:#e3ecfb;color:#1b3f7a;font-weight:600}.tg.zok{background:#d9f2e0;color:#14653a;font-weight:600}
.dm{flex:none;text-align:center;font-weight:700;font-size:14px;background:#fff4e5;color:#9a3412;border-radius:10px;padding:6px 8px;min-width:78px}.dm small{display:block;font-weight:400;font-size:11px;color:#8a5a2b}.dm.bez{background:#f3f6fb;color:#6b7787}
.lista{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.prazdno{color:#6b7787;background:#f7f9fc;border-radius:8px;padding:10px 12px;margin:0}
@media(max-width:700px){main{padding:10px}.box{padding:12px}.dm{min-width:64px;font-size:13px}.akce input{min-width:0;width:100%;box-sizing:border-box}.akce label{flex:1 1 140px}}
</style></head><body><?php bd_bar('dodavatel'); ?>
<main>
<div class="box hero"><h2>🏭 Objednávky u dodavatele</h2>
  <ol class="kroky"><li>Počkej na zálohu a objednej u dodavatele<span>Tral (ERKADO) nebo B2B Svět dveří – tlačítka dole</span></li><li>Zaškrtni a označ jako objednané<span>dodavatel, číslo objednávky, termín dodání</span></li><li>Když dveře dorazí: Dodáno k nám<span>pak domluv termín montáže</span></li></ol>
  <div class="kpi"><a class="k1" href="#k-obj"><i>🛒</i><b><?= count($k_obj) ?></b>k objednání</a><a class="k2" href="#k-obj2"><i>🚚</i><b><?= count($objednano) ?></b>objednáno, čeká na dodání</a><a class="k3" href="#k-dod"><i>📦</i><b><?= count($dodano) ?></b>dodáno, čeká na montáž</a><?php if ($pocetCer): ?><a class="kc" href="#k-obj"><i>⚠️</i><b><?= $pocetCer ?></b>vyžaduje pozornost</a><?php endif; ?><?php if ($pocetBezZalohyK + $pocetBezZalohyO): ?><a class="kc" href="#k-obj"><i>⛔</i><b><?= $pocetBezZalohyK + $pocetBezZalohyO ?></b>bez zaplacené zálohy</a><?php endif; ?></div>
  <div class="odkazy"><?php foreach ($ODKAZY_DOD as [$ou, $ot]): ?><a href="<?= $e($ou) ?>" target="_blank" rel="noopener"><?= $e($ot) ?></a><?php endforeach; ?></div></div>
<?= dodavatel_ceniky_html() ?>
<datalist id="dodlist"><?php foreach ($DODAVATELE as $dn): ?><option value="<?= $e($dn) ?>"><?php endforeach; ?></datalist>
<div class="filtr"><a class="<?= $fDod === '' ? 'on' : '' ?>" href="dodavatel.php">Všichni dodavatelé</a><?php foreach ($vsichniDod as $dn): ?><a class="<?= $fDod === $dn ? 'on' : '' ?>" href="?dod=<?= urlencode($dn) ?>"><?= $e($dn) ?></a><?php endforeach; ?><a class="<?= $fDod === '-' ? 'on' : '' ?>" href="?dod=-">Dodavatel neurčen</a></div>
<details class="box napoveda"><summary>ℹ️ Co tu je a co znamenají barvy</summary><p class="mut" style="font-size:14px;margin:8px 0 0">Zakázky mimo náš sklad PREMIUM 60 (EXTREME 54 přes B2B Svět dveří, ERKADO, interiérové dveře od Světa dveří nebo ERKADO…). Samotná objednávka se zadává u dodavatele, tady se eviduje: dodavatel, číslo objednávky, datum objednání, termín dodání a datum dodání. Stav se propisuje do kartotéky (objednáno u výrobce → skladem). <b style="color:#b42318">Červeně:</b> neobjednáno a montáž do 14 dnů, po termínu dodání, nebo montáž dřív než dodání. <b style="color:#a15c00">Oranžově:</b> objednat brzy, chybí termín dodání, dodáno bez termínu montáže. Akceptací objednávky je zaplacená záloha: zakázky bez přijaté zálohy mají červený štítek „ZÁLOHA NEZAPLACENA“ (záloha se eviduje v kartotéce u zakázky, nebo se spáruje z platby).</p></details>
<div class="box" id="k-obj"><h3 class="odd o-1"><i>🛒</i>K objednání u dodavatele<span><?= count($k_obj) ?> ks</span></h3>
  <?php if ($pocetBezZalohyK): ?><div class="zal-hint">⛔ U <?= $pocetBezZalohyK ?> zakázek ještě není zaplacená záloha – zatím je neobjednávejte (štítek u zakázky).</div><?php endif; ?>
  <?php if (!$k_obj): ?><p class="prazdno">Nic k objednání.</p><?php else: dd_karty($k_obj, 'k', $e, $dnes, $za, $fDod); endif; ?></div>
<div class="box" id="k-obj2"><h3 class="odd o-2"><i>🚚</i>Objednáno u dodavatele – čeká na dodání<span><?= count($objednano) ?> ks</span></h3>
  <?php if ($pocetBezZalohyO): ?><div class="zal-hint">⛔ U <?= $pocetBezZalohyO ?> už objednaných zakázek stále není zaplacená záloha.</div><?php endif; ?>
  <?php if (!$objednano): ?><p class="prazdno">Nic nečeká na dodání.</p><?php else: dd_karty($objednano, 'o', $e, $dnes, $za, $fDod); endif; ?></div>
<div class="box" id="k-dod"><h3 class="odd o-3"><i>📦</i>Dodáno k nám – skladem, čeká na montáž<span><?= count($dodano) ?> ks</span></h3>
  <?php if (!$dodano): ?><p class="prazdno">Nic.</p><?php else: dd_karty($dodano, 'd', $e, $dnes, $za, $fDod); endif; ?></div>
</main>
<script>
// před označením za objednané: když je mezi vybranými zakázka bez zaplacené zálohy, vyžádá si potvrzení
function bdZalohaOk(f) {
  var bez = [].filter.call(f.querySelectorAll('input[name="ids[]"]:checked'), function (c) { return c.dataset.zaloha !== 'ano'; })
    .map(function (c) { return c.dataset.cislo; });
  if (!bez.length) return true;
  return confirm('Pozor: u zakázek ' + bez.join(', ') + ' není zaplacená záloha (akceptace objednávky).\n\nOpravdu je označit jako objednané?');
}
</script>
</body></html>
