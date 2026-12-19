<?php
// 11. 12. 2026: Volný sklad (sklad-volne.php; od 19. 12. 2026 dva sklady: Most a Karlovy Vary – sloupec misto) – společné funkce a háky (volá je lib/menu.php):
//   sv_sklad_hook()  – na sklad.php box „🏬 Volný sklad na centrále“ + u objednávek v „K objednání“ štítek „📦 máme na centrále“
//   sv_obj_hook()    – na detailu objednávky (kartoteka.php?id=) box s kusy vydanými k ní z volného skladu
//   sv_shoda_json()  – sklad-volne.php?shoda=1&model=&odstin=&otevirani=&sire=&kovani= → JSON, co z volného skladu sedí na konfiguraci
//   sv_formular_hook() – při tvorbě nabídky / objednávky upozornění „máme skladem na centrále“ (podle vyplněné konfigurace)
// Tabulka sklad_volne: jeden řádek = jeden kus. druh: dvere / zarubne / prah / kovani / zamek / jine (práh od 11. 12. 2026 večer); stav: skladem / vydano / odepsano.
// Od 11. 12. 2026 večer se každý díl přijímá zvlášť (křídlo, zárubeň, práh, kování – každý má svůj štítek) a do sestavy se páruje až při vydání:
//   zárubeň, práh a kování vydané spolu s dveřmi mají sada = id dveří (vrací se s nimi). Dřív přidaná zárubeň „se zárubní“ má sada už od příjmu. zapsano_obj = 1 → při vydání se u objednávky zapsalo sklad_stav='vyzvednuto'.

const SV_DRUHY = ['dvere' => ['🚪', 'Dveře'], 'zarubne' => ['🔲', 'Zárubeň'], 'prah' => ['➖', 'Práh'], 'kovani' => ['🔩', 'Kování'], 'zamek' => ['🔐', 'Zámek / vložka'], 'jine' => ['📦', 'Jiné']];

function sv_init(PDO $pdo): void {
  static $hotovo = false; if ($hotovo) return; $hotovo = true;
  $pdo->exec("CREATE TABLE IF NOT EXISTS sklad_volne (id INTEGER PRIMARY KEY AUTOINCREMENT, druh TEXT NOT NULL, model TEXT NOT NULL DEFAULT '', dekor TEXT NOT NULL DEFAULT '',
    strana TEXT NOT NULL DEFAULT '', smer TEXT NOT NULL DEFAULT '', sirka TEXT NOT NULL DEFAULT '', popis TEXT NOT NULL DEFAULT '', poznamka TEXT NOT NULL DEFAULT '',
    sada INTEGER, stav TEXT NOT NULL DEFAULT 'skladem', zadost_id INTEGER, pridano TEXT, pridal TEXT, vydano TEXT, vydal TEXT, zapsano_obj INTEGER NOT NULL DEFAULT 0, pozn_vydani TEXT)");
  $pdo->exec('CREATE INDEX IF NOT EXISTS sklad_volne_stav ON sklad_volne(stav)');
  $pdo->exec('CREATE INDEX IF NOT EXISTS sklad_volne_zadost ON sklad_volne(zadost_id)');
  // 19. 12. 2026 (Zdeněk): dva sklady – kde kus fyzicky leží: 'most' = náš sklad v Mostě, 'kv' = Karlovy Vary (KV Doors). Dřívější kusy = Most.
  try { $sl = array_column($pdo->query('PRAGMA table_info(sklad_volne)')->fetchAll(PDO::FETCH_ASSOC), 'name');
    if (!in_array('misto', $sl, true)) $pdo->exec("ALTER TABLE sklad_volne ADD COLUMN misto TEXT NOT NULL DEFAULT 'most'"); } catch (Throwable $e) { error_log('sklad_volne misto: ' . $e->getMessage()); }
}
// 19. 12. 2026: názvy skladů (sloupec misto)
const SV_MISTA = ['most' => ['🏠', 'Most', 'náš sklad'], 'kv' => ['🏭', 'Karlovy Vary', 'KV Doors']];
function sv_misto(?array $r): string { $m = (string)($r['misto'] ?? 'most'); return isset(SV_MISTA[$m]) ? $m : 'most'; }
function sv_misto_txt(?array $r, bool $kratce = false): string { $m = SV_MISTA[sv_misto($r)]; return $m[0] . ' ' . ($kratce ? ($m[1] === 'Karlovy Vary' ? 'KV' : $m[1]) : $m[1] . ' (' . $m[2] . ')'); }

// Lidský popis kusu. $sDruhem = s názvem druhu na začátku.
function sv_popis(?array $r, bool $sDruhem = true): string {
  if (!$r) return '';
  $d = $r['druh'];
  if ($d === 'dvere') $t = trim(implode(' · ', array_filter([$r['model'], $r['dekor'], trim(ucfirst($r['strana']) . ' ' . $r['smer']), $r['sirka'] !== '' ? $r['sirka'] . ' cm' : ''])));
  elseif ($d === 'zarubne') $t = trim(implode(' · ', array_filter([$r['dekor'], ($r['strana'] === 'levé' ? 'levá' : ($r['strana'] === 'pravé' ? 'pravá' : '')), $r['sirka'] !== '' ? $r['sirka'] . ' cm' : '', $r['model'] !== '' ? 'k ' . $r['model'] : ''])));
  elseif ($d === 'prah') $t = trim(implode(' · ', array_filter([$r['dekor'], $r['sirka'] !== '' ? $r['sirka'] . ' cm' : '', $r['model'] !== '' ? 'k ' . $r['model'] : ''])));
  else $t = trim(implode(' · ', array_filter([$r['popis'], $r['model'], $r['dekor']])));
  return $sDruhem ? (SV_DRUHY[$d][1] ?? $d) . ' ' . $t : $t;
}

// Zápis do historie objednávky (stejná tabulka, kterou ukazuje detail v kartotéce: zadost_id, cas, akce, popis).
function sv_hist(PDO $pdo, int $zid, string $akce, string $popis): void {
  if ($zid <= 0) return;
  try {
    if (function_exists('hist_pis')) { hist_pis($pdo, $zid, $akce, $popis); return; }
    static $tab = null;
    if ($tab === null) {
      $tab = '';
      foreach ($pdo->query("SELECT name FROM sqlite_master WHERE type='table'")->fetchAll(PDO::FETCH_COLUMN) as $n) {
        if (!preg_match('/^[a-z_0-9]+$/i', $n) || !preg_match('/hist/i', $n)) continue;
        $sl = array_column($pdo->query("PRAGMA table_info($n)")->fetchAll(PDO::FETCH_ASSOC), 'name');
        if (!array_diff(['zadost_id', 'cas', 'akce', 'popis'], $sl)) { $tab = $n; break; }
      }
    }
    if ($tab !== '') $pdo->prepare("INSERT INTO $tab (zadost_id, cas, akce, popis) VALUES (?,?,?,?)")->execute([$zid, date('Y-m-d H:i:s'), $akce, $popis]);
  } catch (Throwable $e) { error_log('sklad-volne hist: ' . $e->getMessage()); }
}

// ── porovnávání konfigurace ──
function sv_norm(string $s): string { return preg_replace('/\s+/u', ' ', mb_strtolower(trim($s))); }
function sv_model_norm(string $s): string { return preg_replace('/[^a-z0-9]+/', '', strtolower(iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $s) ?: $s)); }
function sv_strana(string $ot): string { return preg_match('/^\s*lev/iu', $ot) ? 'levé' : (preg_match('/^\s*prav/iu', $ot) ? 'pravé' : ''); }
function sv_smer(string $ot): string { return preg_match('/dovnit/iu', $ot) ? 'dovnitř' : (preg_match('/\bven\b|ven$/iu', $ot) ? 'ven' : ''); }
function sv_sirka($s): string { return preg_replace('/\D+/', '', (string)$s); }
// Konfigurace z objednávky / nabídky (data_json nebo pole z formuláře) → [model, dekor, strana, smer, sirka, kovani]
function sv_konfig(array $d): array {
  $ot = (string)($d['otevirani'] ?? '');
  $model = (string)($d['model'] ?? ''); if ($model === '' && ($d['model_kod'] ?? '') === 'premium60') $model = 'PREMIUM 60';
  return ['model' => $model, 'dekor' => trim((string)($d['odstin'] ?? '')), 'strana' => sv_strana($ot), 'smer' => sv_smer($ot), 'sirka' => sv_sirka($d['sire'] ?? ''), 'kovani' => (string)($d['kovani'] ?? '')];
}
// Sedí kus dveří (nebo zárubeň) na konfiguraci? Model, dekor, strana a šířka musí sedět; směr jen když je vyplněný na obou stranách.
function sv_sedi(array $kus, array $k): bool {
  if ($k['dekor'] === '' || $k['strana'] === '' || $k['sirka'] === '') return false;
  if (sv_norm($kus['dekor']) !== sv_norm($k['dekor']) || $kus['strana'] !== $k['strana'] || sv_sirka($kus['sirka']) !== $k['sirka']) return false;
  if ($kus['model'] !== '' && $k['model'] !== '' && sv_model_norm($kus['model']) !== sv_model_norm($k['model'])) return false;
  if ($kus['druh'] === 'dvere' && $kus['smer'] !== '' && $k['smer'] !== '' && $kus['smer'] !== $k['smer']) return false;
  return true;
}
// Sedí kování na skladu na kování z konfigurace? (tvar hranaté/zaoblené a barva INOX/černé, když jsou u obou)
function sv_kovani_sedi(string $sklad, string $chce): bool {
  if (trim($chce) === '') return false;
  $rys = function ($s) { $s = mb_strtolower($s); return ['tvar' => preg_match('/hranat/u', $s) ? 'h' : (preg_match('/zaoblen|kulat/u', $s) ? 'z' : ''), 'barva' => preg_match('/inox|nerez|stříbr/u', $s) ? 'i' : (preg_match('/čern|cern/u', $s) ? 'c' : '')]; };
  $a = $rys($sklad); $b = $rys($chce);
  if ($a['tvar'] === '' && $a['barva'] === '') return false;
  foreach (['tvar', 'barva'] as $x) if ($a[$x] !== '' && $b[$x] !== '' && $a[$x] !== $b[$x]) return false;
  return ($a['tvar'] !== '' && $a['tvar'] === $b['tvar']) || ($a['barva'] !== '' && $a['barva'] === $b['barva']);
}

// Otevřené objednávky (ne storno / namontováno / vyřízeno) – pro výběr při vydání a pro shody.
function sv_otevrene_objednavky(PDO $pdo): array {
  $out = [];
  foreach ($pdo->query("SELECT id, cislo, stav, sklad_stav, data_json FROM zadosti WHERE typ='objednavka_interni' AND stav NOT IN ('storno','namontovano','vyrizeno') ORDER BY id DESC") as $z) {
    $d = json_decode((string)$z['data_json'], true) ?: []; $k = sv_konfig($d);
    $mont = (string)(($d['montaz_dne'] ?? '') ?: ($d['termin_datum'] ?? '')); $t = strtotime($mont);
    $out[] = ['id' => (int)$z['id'], 'cislo' => (string)($d['obj_cislo'] ?? $z['cislo']), 'zakaznik' => trim(($d['jmeno'] ?? '') . ' ' . ($d['prijmeni'] ?? '')),
      'montaz' => $t ? date('j. n. Y', $t) : '', 'sklad_stav' => (string)($z['sklad_stav'] ?? ''), 'konfig' => $k,
      'popis' => trim(implode(' · ', array_filter([$k['model'], $k['dekor'], trim(ucfirst($k['strana']) . ' ' . $k['smer']), $k['sirka'] !== '' ? $k['sirka'] . ' cm' : ''])))];
  }
  return $out;
}
// Objednávky bez stavu skladu (ještě neobjednané u dodavatele, nevyzvednuté) a bez vydaných dveří z volného skladu, na které sedí dveře skladem → [id obj => [id dveří]]
function sv_shody(PDO $pdo, array $skladem, array $obj): array {
  $maji = array_flip(array_map('intval', $pdo->query("SELECT DISTINCT zadost_id FROM sklad_volne WHERE stav='vydano' AND druh='dvere' AND zadost_id IS NOT NULL")->fetchAll(PDO::FETCH_COLUMN)));
  $out = [];
  foreach ($obj as $o) {
    if ($o['sklad_stav'] !== '' || isset($maji[$o['id']])) continue;
    foreach ($skladem as $r) if ($r['druh'] === 'dvere' && sv_sedi($r, $o['konfig'])) $out[$o['id']][] = (int)$r['id'];
  }
  return $out;
}
// Co z volného skladu sedí na konfiguraci (pro upozornění ve formuláři nabídky / objednávky).
function sv_najdi(PDO $pdo, array $k): array {
  $skladem = $pdo->query("SELECT * FROM sklad_volne WHERE stav='skladem' ORDER BY id")->fetchAll(PDO::FETCH_ASSOC);
  $dv = []; $zar = []; $kov = [];
  foreach ($skladem as $r) {
    if ($r['druh'] === 'dvere' && sv_sedi($r, $k)) $dv[] = $r;
    elseif ($r['druh'] === 'zarubne' && sv_sedi($r, $k)) $zar[] = $r;
    elseif ($r['druh'] === 'kovani' && sv_kovani_sedi($r['popis'], $k['kovani'])) $kov[] = $r;
  }
  $sk = fn($a) => array_map(fn($r) => ['id' => (int)$r['id'], 'popis' => sv_popis($r, false), 'misto' => sv_misto($r)], $a);
  return ['dvere' => $sk($dv), 'zarubne' => $sk($zar), 'kovani' => $sk($kov)];
}

// ── háky (volá lib/menu.php) ──
function sv_vloz_box(string $html, string $kam = 'afterbegin', string $selektor = 'main'): void {
  echo '<script>document.addEventListener("DOMContentLoaded",function(){var m=document.querySelector(' . json_encode($selektor) . ');if(m)m.insertAdjacentHTML(' . json_encode($kam) . ',' . json_encode($html, JSON_UNESCAPED_UNICODE) . ')});</script>';
}
// sklad.php (hlavní přehled): box s počty + štítek u objednávek, které jde vzít z volného skladu
function sv_sklad_hook(): void {
  $pdo = db(); sv_init($pdo);
  $skladem = $pdo->query("SELECT * FROM sklad_volne WHERE stav='skladem'")->fetchAll(PDO::FETCH_ASSOC);
  $poc = ['dvere' => 0, 'zarubne' => 0, 'prah' => 0, 'kovani' => 0, 'zamek' => 0, 'jine' => 0]; foreach ($skladem as $r) $poc[$r['druh']] = ($poc[$r['druh']] ?? 0) + 1;
  $shody = sv_shody($pdo, $skladem, sv_otevrene_objednavky($pdo));
  $txt = $skladem ? $poc['dvere'] . ' dveří · ' . $poc['zarubne'] . ' zárubní · ' . $poc['prah'] . ' prahů · ' . $poc['kovani'] . ' kování · ' . $poc['zamek'] . ' zámků' . ($poc['jine'] ? ' · ' . $poc['jine'] . ' jiné' : '') : 'zatím prázdný';
  $html = '<div class="box nop" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;border-left:5px solid #0f766e"><a class="btn" style="background:#0f766e" href="sklad-volne.php">🏬 Volný sklad (Most + Karlovy Vary)</a>'
    . '<span>' . htmlspecialchars($txt, ENT_QUOTES, 'UTF-8') . '</span>'
    . ($shody ? '<a href="sklad-volne.php" style="font-weight:600;color:#14653a">💡 ' . count($shody) . ' ' . (count($shody) === 1 ? 'objednávku' : (count($shody) < 5 ? 'objednávky' : 'objednávek')) . ' jde vzít ze skladu</a>' : '')
    . '<a class="btn sec" href="sklad-volne.php#pridat" style="margin-left:auto">➕ Přidat na sklad</a></div>';
  $ids = array_keys($shody);
  $mistoTxt = []; foreach ($skladem as $r) $mistoTxt[(int)$r['id']] = sv_misto($r) === 'kv' ? 'v Karlových Varech' : 'v Mostě';
  $chipTxt = []; foreach ($shody as $oid => $dvIds) $chipTxt[$oid] = '📦 máme ' . ($mistoTxt[(int)$dvIds[0]] ?? 'skladem');
  echo '<script>document.addEventListener("DOMContentLoaded",function(){var m=document.querySelector("main");if(!m)return;var b=m.querySelector("a.btn[href^=\'sklad-kody.php\']");var box=b?b.closest(".box"):null;'
    . 'if(box)box.insertAdjacentHTML("afterend",' . json_encode($html, JSON_UNESCAPED_UNICODE) . ');else m.insertAdjacentHTML("afterbegin",' . json_encode($html, JSON_UNESCAPED_UNICODE) . ');'
    . 'var ids=' . json_encode($ids) . ',ct=' . json_encode($chipTxt, JSON_UNESCAPED_UNICODE | JSON_FORCE_OBJECT) . ';ids.forEach(function(i){m.querySelectorAll("form input[name=\'akce\'][value=\'davka\']").forEach(function(f){var a=f.form.querySelector("a[href=\'kartoteka.php?id="+i+"\']");if(a)a.insertAdjacentHTML("afterend"," <a class=\'chip ok\' style=\'text-decoration:none\' href=\'sklad-volne.php?pro="+i+"\' title=\'Na volném skladu jsou stejné dveře\'>"+(ct[i]||"📦 máme skladem")+"</a>")})})});</script>';
}
// kartoteka.php?id= : co k objednávce šlo z volného skladu (+ upozornění, když sedí kus skladem a objednávka ještě nemá stav skladu)
function sv_obj_hook(int $zid): void {
  $pdo = db(); sv_init($pdo);
  $q = $pdo->prepare("SELECT * FROM sklad_volne WHERE zadost_id=? AND stav='vydano' ORDER BY id"); $q->execute([$zid]); $kusy = $q->fetchAll(PDO::FETCH_ASSOC);
  $html = '';
  if ($kusy) {
    $html = '<div class="box" style="background:#ecfdf5;border-left:5px solid #0f766e;padding:10px 14px;margin:0 0 12px;border-radius:10px"><b>🏬 Z volného skladu:</b> '
      . htmlspecialchars(implode(' + ', array_map(fn($r) => sv_popis($r) . ' (#' . $r['id'] . ')', $kusy)), ENT_QUOTES, 'UTF-8') . ' · <a href="sklad-volne.php">volný sklad</a></div>';
  } else {
    $q = $pdo->prepare("SELECT typ, stav, sklad_stav, data_json FROM zadosti WHERE id=?"); $q->execute([$zid]); $z = $q->fetch(PDO::FETCH_ASSOC);
    if ($z && in_array($z['typ'], ['objednavka_interni', 'nabidka'], true) && !in_array($z['stav'], ['storno', 'namontovano', 'vyrizeno'], true) && (string)($z['sklad_stav'] ?? '') === '') {
      $najdi = sv_najdi($pdo, sv_konfig(json_decode((string)$z['data_json'], true) ?: []));
      if ($najdi['dvere']) {
        $html = '<div class="box" style="background:#ecfdf5;border-left:5px solid #16a34a;padding:10px 14px;margin:0 0 12px;border-radius:10px"><b>📦 Tyhle dveře máme skladem ' . (($najdi['dvere'][0]['misto'] ?? 'most') === 'kv' ? 'v Karlových Varech (KV Doors)' : 'v Mostě') . '</b> (' . count($najdi['dvere']) . ' ks'
          . ($najdi['zarubne'] ? ', zárubeň ' . count($najdi['zarubne']) . ' ks' : '') . ($najdi['kovani'] ? ', kování ' . count($najdi['kovani']) . ' ks' : '') . '). Nemusíš je objednávat – '
          . ($z['typ'] === 'objednavka_interni' ? '<a href="sklad-volne.php?vydat=' . (int)$najdi['dvere'][0]['id'] . '&amp;pro=' . $zid . '#kus' . (int)$najdi['dvere'][0]['id'] . '">vydat ze skladu k této objednávce</a>.' : 'až z nabídky vznikne objednávka, jde je vydat ze <a href="sklad-volne.php">volného skladu</a>.')
          . ' <span style="color:#6b7787;font-size:13px">Můžeš je i dál objednat u dodavatele.</span></div>';
      }
    }
  }
  if ($html !== '') sv_vloz_box($html);
}

// Veřejný dotaz z formulářů nabídky / objednávky na webu (sklad-shoda.php): jen počty a provedení, žádná data zákazníků.
function sv_shoda_data(PDO $pdo, array $q): array {
  sv_init($pdo);
  $k = sv_konfig(['model' => (string)($q['model'] ?? ($q['model_kod'] ?? '')), 'odstin' => (string)($q['odstin'] ?? ''), 'otevirani' => (string)($q['otevirani'] ?? ''), 'sire' => (string)($q['sire'] ?? ''), 'kovani' => (string)($q['kovani'] ?? '')]);
  $n = sv_najdi($pdo, $k);
  $kov = []; foreach ($n['kovani'] as $r) $kov[$r['popis']] = ($kov[$r['popis']] ?? 0) + 1;
  return ['ok' => true, 'dvere' => count($n['dvere']), 'zarubne' => count($n['zarubne']), 'kovani' => array_map(fn($p, $c) => ['popis' => $p, 'ks' => $c], array_keys($kov), array_values($kov)),
    'popis' => $n['dvere'] ? $n['dvere'][0]['popis'] : ''];
}

// 11. 12. 2026 (Zdeněk): expresní montáž ze skladu (+3 000 Kč, položka „Expresní montáž ze skladu…“ v objednávce) se NEPLÁNUJE NA PÁTEK.
//   Na stránce dveří predani.php (box 📅 Termín montáže, pole montaz_dne) varování + potvrzení při uložení pátku. Volá se z lib/menu.php.
function sv_predani_hook(): void {
  static $hotovo = false; if ($hotovo) return; $hotovo = true;
  if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') return;
  $t = (string)($_GET['t'] ?? ''); if (!preg_match('/^[a-f0-9]{24}$/', $t)) return;
  try {
    $st = db()->prepare("SELECT data_json FROM zadosti WHERE typ='objednavka_interni' AND data_json LIKE ?");
    $st->execute(['%"predani_token":"' . $t . '"%']); $d = json_decode((string)$st->fetchColumn(), true) ?: [];
  } catch (Throwable $e) { return; }
  $ex = false; foreach ((array)($d['polozky'] ?? []) as $p) if (is_array($p) && preg_match('/expresn/iu', (string)($p['co'] ?? ''))) $ex = true;
  if (!$ex) return;
  $js = "<script>(function(){var i=document.querySelector('input[name=montaz_dne]');if(!i)return;var w=document.createElement('div');w.style.cssText='margin:6px 0;padding:8px 10px;border-radius:8px;background:#fff0cc;color:#7a5200;font-weight:600';i.closest('p').insertAdjacentElement('afterend',w);"
    . "function pa(){var d=i.value?new Date(i.value+'T12:00:00'):null;return !!(d&&d.getDay()===5);}"
    . "function ukaz(){w.style.background=pa()?'#fde2e2':'#fff0cc';w.style.color=pa()?'#9b1c1c':'#7a5200';w.textContent=pa()?'⛔ Zákazník má EXPRESNÍ montáž ze skladu (příplatek 3 000 Kč) – ta se v pátek neplánuje. Vyber jiný den.':'⚡ Zákazník má expresní montáž ze skladu (odpoledne, příplatek 3 000 Kč) – ne v pátek.';}"
    . "i.addEventListener('change',ukaz);i.addEventListener('input',ukaz);ukaz();"
    . "if(i.form)i.form.addEventListener('submit',function(e){if(pa()&&!confirm('Expresní montáž ze skladu se v pátek neplánuje. Opravdu uložit pátek?'))e.preventDefault();});})();</script>";
  ob_start(function ($html) use ($js) { $k = strrpos($html, '</body>'); return $k === false ? $html . $js : substr($html, 0, $k) . $js . substr($html, $k); });
}
