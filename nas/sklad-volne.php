<?php
// 11. 12. 2026 (přání Zdeňka): VOLNÝ SKLAD NA CENTRÁLE – dveře, zárubně, kování a zámky, které máme u nás a nejsou k žádné objednávce.
//   Každý kus je samostatná položka (tabulka sklad_volne). Dveře se přidávají i se zárubní (stejný dekor, strana a šířka – zárubeň
//   je samostatný kus navázaný na dveře, sloupec sada = id dveří). Kování a zámky jsou „pro všechny“ (jen popis, bez strany a šířky).
//   Kus jde VYDAT K OBJEDNÁVCE: zapíše se, ke které objednávce šel; u dveří se objednávka může rovnou zapsat jako „vyzvednuto – skladem u nás“
//   (sklad_stav, jen když ještě nemá stav skladu). Vrácení na sklad to vrátí. Stránka je jen pro přihlášené (stejně jako sklad.php).
//   Na sklad.php ji otevírá box z lib/menu.php (hák pod čtečkou kódů); na detailu objednávky (kartoteka.php?id=) se ukáže, co k ní šlo z volného skladu.
// 11. 12. 2026 (odpoledne, Zdeněk): na sklad se bere jen PREMIUM 60 od KV Doors → model napevno, dekor jako dlaždice s obrázky (jen odstíny PREMIUM 60),
//   šířka 80/90 tlačítky, kování 3 varianty PREMIUM 60 (datalist v mobilu nešel vybrat). „📸 Vyfotit štítek“ = stejné čtení jako v sklad-kody.php
//   (klíč a denní limit Pomocníka, lib/pomocnik.php, záznam pomocnik_log druh 'stitek') → předvyplní druh, dekor, stranu a šířku; kód ze štítku jde do poznámky.
// 11. 12. 2026 (večer, Zdeněk): každý díl se na sklad načítá ZVLÁŠŤ se svým štítkem – křídlo (dvere), zárubeň, PRÁH (nový druh, vždy v barvě křídla)
//   a kování. Sestava se páruje až při VYDÁNÍ dveří: zárubeň (stejný dekor, strana, šířka) a práh (stejný dekor, šířka) se nabízí jen ty, které sedí,
//   a server smíšenou sestavu (např. dub + antracit) nepustí. Volně se kombinuje jen kování (černé / stříbrné zaoblené / stříbrné hranaté).
//   Díly vydané s dveřmi mají sada = id dveří a „Vrátit na sklad“ dveří vrátí i je. Kusy skladem jde UPRAVIT (✏️): dekor, strana, šířka, kování, popis,
//   poznámka; upraveno / upravil = kdo naposledy upravil. Přidávání „se zárubní“ při příjmu zrušeno (zárubeň má vlastní štítek).
// 11. 12. 2026 (večer, Zdeněk): seznam kusů jako karty na všech šířkách (v tabulce se na širší obrazovce rozpadal); v ✏️ Upravit tlačítko
//   „📸 Načíst štítek k tomuto kusu“: kód ze štítku jde do poznámky a ukáže se, jestli štítek sedí s kusem (převzít údaje jen tlačítkem).
// 11. 12. 2026 (večer): kus zadaný jako „Jiné“ (např. práh z doby, kdy práh nebyl druh) jde v ✏️ Upravit převést na práh / zárubeň / křídlo / kování.
require __DIR__ . '/lib/start.php';
if (pres_tunel()) {
  $host = strtolower(explode(':', $_SERVER['HTTP_HOST'] ?? '')[0]);
  $povolenyHost = strtolower((string)($cfg['kartoteka_host'] ?? 'kartoteka.dvere.app'));
  if ($host !== $povolenyHost || empty($_SERVER['HTTP_CF_ACCESS_JWT_ASSERTION'])) { http_response_code(404); exit('Not found'); }
}
require_once __DIR__ . '/lib/uzivatele.php'; $u = $_SERVER['PHP_AUTH_USER'] ?? ''; $pw = $_SERVER['PHP_AUTH_PW'] ?? '';
if (!($UZ = uziv_overit($u, $pw))) { header('WWW-Authenticate: Basic realm="Kartotéka"'); http_response_code(401); echo 'Přihlášení vyžadováno'; exit; }
header('X-Robots-Tag: noindex'); header('Cache-Control: no-store');
$pdo = db(); require_once __DIR__ . '/lib/stav.php'; require_once __DIR__ . '/lib/sklad-volne.php';
sv_init($pdo);
try {   // kdo kus naposledy upravil (přidáno 11. 12. 2026)
  $cols = array_column($pdo->query('PRAGMA table_info(sklad_volne)')->fetchAll(PDO::FETCH_ASSOC), 'name');
  if (!in_array('upraveno', $cols, true)) $pdo->exec('ALTER TABLE sklad_volne ADD COLUMN upraveno TEXT');
  if (!in_array('upravil', $cols, true)) $pdo->exec('ALTER TABLE sklad_volne ADD COLUMN upravil TEXT');
} catch (Throwable $__e) {}
$e = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8');
$kdo = uziv_jmeno() ?: (string)($UZ['login'] ?? '');
// PREMIUM 60 (KV Doors) – jediný model na volném skladu; odstíny a kování podle formuláře objednávky (poptavka-dvere-nova.js, MODELS.premium60)
const SV_MODEL = 'PREMIUM 60';
const SV_DEKORY = ['Černá perleť' => 'cerna-perlet', 'Dub' => 'dub', 'Ořech' => 'brazilsky-orech', 'Světlé wenge' => 'svetla-wenge', 'Bílá' => 'bila', 'Antracit' => 'antracit', 'Bílá wenge' => 'bila-wenge', 'Ocelově šedá' => 'ocelove-seda'];
const SV_KOVANI = ['Zaoblené černé kování, černé krytky a černé kukátko', 'Zaoblené INOX kování, inox krytky a stříbrné kukátko', 'Hranaté INOX kování, inox krytky a stříbrné kukátko'];
function sv_json($x) { header('Content-Type: application/json; charset=utf-8'); echo json_encode($x, JSON_UNESCAPED_UNICODE); exit; }

// ── akce ──
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $akce = (string)($_POST['akce'] ?? ''); $msg = '';
  $t = fn($k, $max = 120) => mb_substr(trim((string)($_POST[$k] ?? '')), 0, $max);
  if ($akce === 'stitek') {   // přečtení štítku z fotky přes Claude (klíč a limit Pomocníka, stejně jako sklad-kody.php)
    require_once __DIR__ . '/lib/pomocnik.php';
    $n = pom_nastaveni($DATA); pom_tabulky($pdo);
    if (empty($n['zapnuto'])) sv_json(['ok' => false, 'chyba' => 'Pomocník je vypnutý v nastavení.']);
    if (trim((string)$n['api_klic']) === '') sv_json(['ok' => false, 'chyba' => 'Chybí API klíč Pomocníka (Nastavení pomocníka).']);
    if (pom_dnes_pocet($pdo) >= max(1, (int)$n['limit_den'])) sv_json(['ok' => false, 'chyba' => 'Dnešní limit dotazů Pomocníka je vyčerpaný.']);
    $foto = (string)($_POST['foto'] ?? '');
    if (strncmp($foto, 'data:image/jpeg;base64,', 23) !== 0 || strlen($foto) > 7000000) sv_json(['ok' => false, 'chyba' => 'Fotka se nenahrála.']);
    $pokyn = "Na fotce je štítek dílu bezpečnostních dveří od dodavatele (např. GERDA / DOORS CZ / KV Doors). Fotka může být otočená. Přečti ho a vrať POUZE JSON objekt s klíči:\n"
      . "hlavni_kod: největší vytištěný kód (např. TZ16600C06),\nkod_produktu: řádek s kódem produktu přesně znak po znaku (např. DTPMGW000.LAFRBFRB.A0.0K.000000000),\n"
      . "cislo_carovy_kod: číslo vytištěné u čárového kódu,\npopis: řádek s popisem produktu doslova,\n"
      . "druh: dvere (Door leaf, skrzydło), zarubne (frame, ościeżnica, zárubeň), prah (threshold, sill, próg, práh), kovani (hardware, okucia, kování), zamek (lock, cylinder, wkładka, vložka) nebo jine,\n"
      . "model: např. PREMIUM 60,\nstrana: L (Left, Lewe, levé), P (Right, Prawe, pravé) nebo prázdné,\nsirka: šířka v cm jen číslo (80C = 80),\n"
      . "barva_original: barva přesně jak je na štítku,\nbarva: odpovídající název z tohoto seznamu našich barev, jen když je překlad jednoznačný (Brazilian walnut / walnut / orzech = Ořech, oak / dąb = Dub), jinak prázdné: " . implode(', ', array_keys(SV_DEKORY)) . ",\n"
      . "poznamka: co nešlo přečíst.\nNic si nedomýšlej: co nejde přečíst, nech prázdné.";
    $model = (string)$n['model'];
    $r = pom_api($n, ['model' => $model, 'max_tokens' => 700, 'messages' => [['role' => 'user', 'content' => [
      ['type' => 'image', 'source' => ['type' => 'base64', 'media_type' => 'image/jpeg', 'data' => substr($foto, 23)]], ['type' => 'text', 'text' => $pokyn]]]]], 60);
    if (!$r['ok']) { pom_zapis($pdo, 'stitek', $model, 0, 0, $r['chyba'] . ' ' . ($r['detail'] ?? '')); sv_json(['ok' => false, 'chyba' => $r['chyba']]); }
    $d = $r['data']; pom_zapis($pdo, 'stitek', $model, (int)($d['usage']['input_tokens'] ?? 0), (int)($d['usage']['output_tokens'] ?? 0));
    $txt = implode("\n", array_map(fn($b) => ($b['type'] ?? '') === 'text' ? (string)$b['text'] : '', is_array($d['content'] ?? null) ? $d['content'] : []));
    $a = strpos($txt, '{'); $b = strrpos($txt, '}'); $j = ($a !== false && $b > $a) ? json_decode(substr($txt, $a, $b - $a + 1), true) : null;
    if (!is_array($j)) sv_json(['ok' => false, 'chyba' => 'Štítek se nepodařilo přečíst. Zkus fotku blíž a ostřeji.']);
    $out = [];
    foreach (['hlavni_kod', 'kod_produktu', 'cislo_carovy_kod', 'popis', 'druh', 'model', 'strana', 'sirka', 'barva_original', 'barva', 'poznamka'] as $kk) $out[$kk] = mb_substr(trim(is_scalar($j[$kk] ?? '') ? (string)($j[$kk] ?? '') : ''), 0, 300);
    if (!isset(SV_DRUHY[$out['druh']])) $out['druh'] = '';
    if (!in_array($out['strana'], ['L', 'P'], true)) $out['strana'] = '';
    $out['sirka'] = preg_replace('/\D+/', '', $out['sirka']);
    if ($out['barva'] === '' && preg_match('/walnut|orzech/i', $out['barva_original'])) $out['barva'] = 'Ořech';   // Brazilian walnut = náš Ořech (potvrdil Zdeněk 11. 12. 2026)
    if (!isset(SV_DEKORY[$out['barva']])) $out['barva'] = '';
    // kód, který už někdo naučil ve čtečce kódů (sklad-kody.php), má přednost – tam je naše barva / strana / šířka potvrzená člověkem
    try {
      $st = $pdo->prepare('SELECT druh, strana, sirka, barva FROM sklad_kody WHERE kod IN (?,?,?) LIMIT 1'); $st->execute([$out['kod_produktu'], $out['hlavni_kod'], $out['cislo_carovy_kod']]);
      if ($k = $st->fetch(PDO::FETCH_ASSOC)) { $out['naucene'] = 1; foreach (['strana', 'sirka'] as $kk) if ((string)$k[$kk] !== '') $out[$kk] = (string)$k[$kk]; if (isset(SV_DEKORY[(string)$k['barva']])) $out['barva'] = (string)$k['barva']; if (isset(SV_DRUHY[(string)$k['druh']])) $out['druh'] = (string)$k['druh']; }
    } catch (Throwable $__e) {}
    sv_json(['ok' => true, 's' => $out]);
  }
  if ($akce === 'pridat') {
    $druh = (string)($_POST['druh'] ?? '');
    if (!isset(SV_DRUHY[$druh])) { header('Location: sklad-volne.php?chyba=druh'); exit; }
    $pocet = max(1, min(50, (int)($_POST['pocet'] ?? 1)));
    $strana = in_array($_POST['strana'] ?? '', ['levé', 'pravé'], true) ? $_POST['strana'] : '';
    $smer = in_array($_POST['smer'] ?? '', ['dovnitř', 'ven'], true) ? $_POST['smer'] : '';
    $r = ['druh' => $druh, 'model' => $t('model'), 'dekor' => $t('dekor'), 'strana' => $strana, 'smer' => $smer,
      'sirka' => preg_replace('/[^0-9]/', '', $t('sirka', 10)), 'popis' => $t('popis', 200), 'poznamka' => $t('poznamka', 500)];
    if ($druh === 'kovani') $r['popis'] = in_array($_POST['kovani'] ?? '', SV_KOVANI, true) ? $_POST['kovani'] : $r['popis'];
    if ($druh === 'prah') { $r['popis'] = ''; $r['model'] = SV_MODEL; $r['strana'] = ''; $r['smer'] = ''; if (!isset(SV_DEKORY[$r['dekor']])) $r['dekor'] = ''; if (!in_array($r['sirka'], ['80', '90'], true)) $r['sirka'] = ''; }
    elseif ($druh === 'dvere' || $druh === 'zarubne') { $r['popis'] = ''; $r['model'] = SV_MODEL; if (!isset(SV_DEKORY[$r['dekor']])) $r['dekor'] = ''; if (!in_array($r['sirka'], ['80', '90'], true)) $r['sirka'] = ''; if ($druh === 'zarubne') $r['smer'] = ''; }
    else { $r['dekor'] = $druh === 'jine' ? $r['dekor'] : ''; $r['strana'] = ''; $r['smer'] = ''; $r['sirka'] = ''; if ($druh !== 'jine') $r['model'] = ''; }
    if ($druh === 'dvere' && ($r['dekor'] === '' || $strana === '' || $r['sirka'] === '')) { header('Location: sklad-volne.php?chyba=dvere'); exit; }
    if ($druh === 'zarubne' && ($r['dekor'] === '' || $strana === '' || $r['sirka'] === '')) { header('Location: sklad-volne.php?chyba=zarubne'); exit; }
    if ($druh === 'prah' && ($r['dekor'] === '' || $r['sirka'] === '')) { header('Location: sklad-volne.php?chyba=prah'); exit; }
    if (in_array($druh, ['kovani', 'zamek', 'jine'], true) && $r['popis'] === '') { header('Location: sklad-volne.php?chyba=popis'); exit; }
    $ins = $pdo->prepare('INSERT INTO sklad_volne (druh, model, dekor, strana, smer, sirka, popis, poznamka, sada, stav, pridano, pridal) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)');
    $ted = date('Y-m-d H:i:s'); $n = 0;
    $pdo->beginTransaction();
    for ($i = 0; $i < $pocet; $i++) {
      $ins->execute([$druh, $r['model'], $r['dekor'], $r['strana'], $r['smer'], $r['sirka'], $r['popis'], $r['poznamka'], null, 'skladem', $ted, $kdo]); $n++;
    }
    $pdo->commit();
    header('Location: sklad-volne.php?pridano=' . $n . '&druh=' . $druh); exit;
  }
  $id = (int)($_POST['id'] ?? 0);
  $st = $pdo->prepare('SELECT * FROM sklad_volne WHERE id=?'); $st->execute([$id]); $kus = $st->fetch(PDO::FETCH_ASSOC);
  if (!$kus) { header('Location: sklad-volne.php?chyba=kus'); exit; }
  // díly sestavy (zárubeň, práh, kování) dřív vydané s těmito dveřmi
  if ($akce === 'upravit' && $kus['stav'] === 'skladem') {
    $ted = date('Y-m-d H:i:s'); $pozn = $t('poznamka', 500); $druh = $kus['druh'];
    $nd = (string)($_POST['novy_druh'] ?? ''); $prevod = in_array($druh, ['jine', 'zamek'], true) && in_array($nd, ['dvere', 'zarubne', 'prah', 'kovani'], true);
    if ($prevod) $druh = $nd;   // kus zadaný jako „Jiné“ jde převést na skutečný díl sestavy (práh, zárubeň…)
    if ($druh === 'dvere' || $druh === 'zarubne' || $druh === 'prah') {
      $dekor = $t('dekor'); $strana = $druh === 'prah' ? '' : (string)($_POST['strana'] ?? ''); $sirka = (string)($_POST['sirka'] ?? '');
      if (!isset(SV_DEKORY[$dekor]) || ($druh !== 'prah' && !in_array($strana, ['levé', 'pravé'], true)) || !in_array($sirka, ['80', '90'], true)) { header('Location: sklad-volne.php?chyba=' . $druh . '#kus' . $id); exit; }
      $smer = $druh === 'dvere' ? (in_array($_POST['smer'] ?? '', ['dovnitř', 'ven'], true) ? $_POST['smer'] : $kus['smer']) : '';
      $pdo->prepare('UPDATE sklad_volne SET model=?, dekor=?, strana=?, smer=?, sirka=?, poznamka=?, upraveno=?, upravil=? WHERE id=?')->execute([SV_MODEL, $dekor, $strana, $smer, $sirka, $pozn, $ted, $kdo, $id]);
    } elseif ($druh === 'kovani') {
      $kv = (string)($_POST['kovani'] ?? ''); if (!in_array($kv, SV_KOVANI, true)) { header('Location: sklad-volne.php?chyba=kovani#kus' . $id); exit; }
      $pdo->prepare('UPDATE sklad_volne SET popis=?, poznamka=?, upraveno=?, upravil=? WHERE id=?')->execute([$kv, $pozn, $ted, $kdo, $id]);
    } else {
      $po = $t('popis', 200); if ($po === '') { header('Location: sklad-volne.php?chyba=popis#kus' . $id); exit; }
      $pdo->prepare('UPDATE sklad_volne SET popis=?, poznamka=?, upraveno=?, upravil=? WHERE id=?')->execute([$po, $pozn, $ted, $kdo, $id]);
    }
    if ($prevod) $pdo->prepare('UPDATE sklad_volne SET druh=?, model=?' . ($druh === 'kovani' ? '' : ", popis=''") . ' WHERE id=?')->execute([$druh, SV_MODEL, $id]);
    header('Location: sklad-volne.php?upraveno=' . $id . '#kus' . $id); exit;
  }
  if ($akce === 'vydat' && $kus['stav'] === 'skladem') {
    $zid = (int)($_POST['zadost_id'] ?? 0);
    $q = $pdo->prepare("SELECT id, cislo, sklad_stav, data_json FROM zadosti WHERE id=? AND typ='objednavka_interni'"); $q->execute([$zid]); $obj = $q->fetch(PDO::FETCH_ASSOC);
    if (!$obj) { header('Location: sklad-volne.php?chyba=obj'); exit; }
    $zapsat = $kus['druh'] === 'dvere' && !empty($_POST['zapsat']) && (string)($obj['sklad_stav'] ?? '') === '' ? 1 : 0;
    $ids = [$id]; $dily = [];   // díly sestavy vydané spolu s dveřmi: zárubeň a práh musí sedět barvou (a stranou / šířkou), kování libovolné
    if ($kus['druh'] === 'dvere') {
      $q = $pdo->prepare("SELECT * FROM sklad_volne WHERE id=? AND druh=? AND stav='skladem'");
      foreach (['zarubne' => 'zarubne_id', 'prah' => 'prah_id', 'kovani' => 'kovani_id'] as $dr => $pole) {
        $kk = (int)($_POST[$pole] ?? 0); if ($kk <= 0) continue;
        $q->execute([$kk, $dr]); $d = $q->fetch(PDO::FETCH_ASSOC);
        if (!$d) { header('Location: sklad-volne.php?chyba=sestava&vydat=' . $id . '#kus' . $id); exit; }
        if ($dr !== 'kovani' && (sv_norm($d['dekor']) !== sv_norm($kus['dekor']) || ($d['sirka'] !== '' && $kus['sirka'] !== '' && $d['sirka'] !== $kus['sirka']) || ($dr === 'zarubne' && $d['strana'] !== $kus['strana']))) {
          header('Location: sklad-volne.php?chyba=sestava&vydat=' . $id . '#kus' . $id); exit;   // smíšená sestava (jiná barva / strana / šířka) – nepustit
        }
        $ids[] = $kk; $dily[] = $kk;
      }
    }
    $up = $pdo->prepare("UPDATE sklad_volne SET stav='vydano', zadost_id=?, vydano=?, vydal=?, zapsano_obj=?, pozn_vydani=? WHERE id=? AND stav='skladem'");
    foreach ($ids as $k => $i) $up->execute([$zid, date('Y-m-d H:i:s'), $kdo, $k === 0 ? $zapsat : 0, $t('pozn_vydani', 300), $i]);
    if ($dily) { $sq = $pdo->prepare('UPDATE sklad_volne SET sada=? WHERE id=?'); foreach ($dily as $kk) $sq->execute([$id, $kk]); }
    if ($zapsat) { $pdo->prepare("UPDATE zadosti SET sklad_stav='vyzvednuto' WHERE id=? AND (sklad_stav IS NULL OR sklad_stav='')")->execute([$zid]); bd_stavy_sync($pdo, true); }
    $popisy = []; foreach ($ids as $i) { $q = $pdo->prepare('SELECT * FROM sklad_volne WHERE id=?'); $q->execute([$i]); $popisy[] = sv_popis($q->fetch(PDO::FETCH_ASSOC)); }
    sv_hist($pdo, $zid, 'vydáno z volného skladu (centrála)', implode(' + ', $popisy) . ($zapsat ? ' · dveře zapsány jako skladem u nás' : '') . ' [' . $kdo . ']');
    $d = json_decode((string)$obj['data_json'], true) ?: [];
    header('Location: sklad-volne.php?vydano=' . count($ids) . '&obj=' . rawurlencode((string)($d['obj_cislo'] ?? $obj['cislo']))); exit;
  }
  if ($akce === 'vratit' && $kus['stav'] !== 'skladem') {
    $ids = [$id];
    if ($kus['druh'] === 'dvere' && $kus['stav'] === 'vydano') {   // díly sestavy vydané spolu s dveřmi jdou zpátky s nimi
      $q = $pdo->prepare("SELECT id FROM sklad_volne WHERE sada=? AND druh IN ('zarubne','prah','kovani') AND stav='vydano' AND zadost_id=?"); $q->execute([$id, (int)$kus['zadost_id']]);
      foreach ($q->fetchAll(PDO::FETCH_COLUMN) as $kk) $ids[] = (int)$kk;
    }
    if ($kus['stav'] === 'vydano' && (int)$kus['zapsano_obj'] === 1 && (int)$kus['zadost_id'] > 0) {   // zápis „skladem u nás“ u objednávky vrátit
      $pdo->prepare("UPDATE zadosti SET sklad_stav=NULL WHERE id=? AND sklad_stav='vyzvednuto' AND (sklad_davka IS NULL OR sklad_davka=0)")->execute([(int)$kus['zadost_id']]);
      bd_stavy_sync($pdo, true);
    }
    if ($kus['stav'] === 'vydano' && (int)$kus['zadost_id'] > 0) sv_hist($pdo, (int)$kus['zadost_id'], 'vráceno na volný sklad (centrála)', sv_popis($kus) . ' [' . $kdo . ']');
    $up = $pdo->prepare("UPDATE sklad_volne SET stav='skladem', zadost_id=NULL, vydano=NULL, vydal=NULL, zapsano_obj=0, pozn_vydani=NULL, sada=NULL WHERE id=?");
    foreach ($ids as $i) $up->execute([$i]);

    header('Location: sklad-volne.php?vraceno=' . count($ids)); exit;
  }
  if ($akce === 'odepsat' && $kus['stav'] === 'skladem') {
    $pdo->prepare("UPDATE sklad_volne SET stav='odepsano', vydano=?, vydal=?, pozn_vydani=? WHERE id=?")->execute([date('Y-m-d H:i:s'), $kdo, $t('pozn_vydani', 300) ?: 'odepsáno', $id]);
    header('Location: sklad-volne.php?odepsano=1'); exit;
  }
  if ($akce === 'smazat' && $kus['stav'] === 'skladem') {   // zadáno omylem – jen admin
    uziv_jen_admin('Smazat kus ze skladu smí jen administrátor. Použij „Odepsat“.');
    $pdo->prepare("DELETE FROM sklad_volne WHERE id=? AND stav='skladem'")->execute([$id]);
    $pdo->prepare("UPDATE sklad_volne SET sada=NULL WHERE sada=?")->execute([$id]);
    header('Location: sklad-volne.php?smazano=1'); exit;
  }
  header('Location: sklad-volne.php'); exit;
}

// ── data ──
$skladem = $pdo->query("SELECT * FROM sklad_volne WHERE stav='skladem' ORDER BY druh, model, dekor, strana, smer, sirka, popis, id")->fetchAll(PDO::FETCH_ASSOC);
$objOtevrene = sv_otevrene_objednavky($pdo);
$shody = sv_shody($pdo, $skladem, $objOtevrene);          // id objednávky → [id dveří na skladu]
$objMap = []; foreach ($objOtevrene as $o) $objMap[$o['id']] = $o;
$vybrat = isset($_GET['vydat']) ? (int)$_GET['vydat'] : 0;  // předvybraný kus k vydání
$proObj = isset($_GET['pro']) ? (int)$_GET['pro'] : 0;      // předvybraná objednávka
$historie = $pdo->query("SELECT v.*, z.cislo AS z_cislo, z.data_json AS z_data FROM sklad_volne v LEFT JOIN zadosti z ON z.id = v.zadost_id WHERE v.stav IN ('vydano','odepsano') ORDER BY v.vydano DESC, v.id DESC LIMIT 100")->fetchAll(PDO::FETCH_ASSOC);
$zamkyTxt = []; foreach ($pdo->query("SELECT DISTINCT popis FROM sklad_volne WHERE druh IN ('zamek','jine') AND popis<>''") as $r) $zamkyTxt[] = $r['popis'];

// souhrn skladem
$souhrn = []; foreach ($skladem as $r) { $k = $r['druh'] . '|' . sv_popis($r, false); $souhrn[$k] = ($souhrn[$k] ?? ['druh' => $r['druh'], 'popis' => sv_popis($r, false), 'n' => 0]); $souhrn[$k]['n']++; }
$poc = ['dvere' => 0, 'zarubne' => 0, 'prah' => 0, 'kovani' => 0, 'zamek' => 0, 'jine' => 0]; foreach ($skladem as $r) $poc[$r['druh']]++;
$admin = uziv_admin();
$pasuje = function (array $dv, array $x): bool {   // díl (zárubeň / práh) do sestavy k dveřím: stejná barva, šířka a u zárubně strana
  if (sv_norm($x['dekor']) !== sv_norm($dv['dekor'])) return false;
  if ($x['sirka'] !== '' && $dv['sirka'] !== '' && $x['sirka'] !== $dv['sirka']) return false;
  return $x['druh'] !== 'zarubne' || $x['strana'] === $dv['strana'];
};
$kovTypy = []; foreach ($skladem as $r) if ($r['druh'] === 'kovani') { $kovTypy[$r['popis']][] = (int)$r['id']; }   // typ kování → id kusů skladem
$kovProObj = []; foreach ($objOtevrene as $o) foreach ($kovTypy as $kt => $kids) if (sv_kovani_sedi($kt, $o['konfig']['kovani'])) { $kovProObj[$o['id']] = $kids[0]; break; }
?><!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<link rel="manifest" href="kartoteka-manifest.php" crossorigin="use-credentials"><link rel="icon" href="kartoteka-192.png"><link rel="apple-touch-icon" href="kartoteka-192.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Kartotéka"><title>Volný sklad na centrále – Bezpečné dveře</title><style>
body{font:15px/1.45 system-ui,Arial,sans-serif;margin:0;background:#f3f5f8;color:#1b2430}
main{max-width:1100px;margin:0 auto;padding:16px}
.box{background:#fff;border-radius:10px;padding:14px 16px;margin-bottom:14px;box-shadow:0 1px 3px #0002}
h2{margin:0 0 8px;font-size:20px}h3{margin:12px 0 6px;font-size:16px}
table{border-collapse:collapse;width:100%}th,td{padding:7px 8px;border-bottom:1px solid #e4e8ee;text-align:left;vertical-align:top}th{font-size:13px;color:#5a6676}
.btn,button{background:#1f5fbf;color:#fff;border:0;border-radius:8px;padding:9px 14px;font:inherit;cursor:pointer;text-decoration:none;display:inline-block}
.btn.sec,button.sec{background:#e6ebf3;color:#1b2430}button.mini,.btn.mini{padding:5px 10px;font-size:13px}button.red{background:#fde2e2;color:#9b1c1c}
.mut{color:#6b7787;font-size:13px}.chip{border-radius:999px;padding:2px 9px;font-size:12px;background:#e6ebf3;white-space:nowrap}.chip.ok{background:#d9f2e0;color:#14653a}.chip.warn{background:#fff0cc;color:#7a5200}
.ok{background:#d9f2e0;color:#14653a}.err{background:#fde2e2;color:#9b1c1c}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px 14px;margin:10px 0}
.grid label{display:block;font-size:13px;color:#4a5566}.grid input,.grid select,.grid textarea{display:block;width:100%;box-sizing:border-box;margin-top:3px;padding:9px;border:1px solid #c9d1dc;border-radius:8px;font:inherit;background:#fff}
.druhy{display:flex;gap:8px;flex-wrap:wrap}.druhy label{border:1px solid #c9d1dc;border-radius:10px;padding:9px 13px;cursor:pointer;background:#fff}.druhy input{margin-right:6px}.druhy label:has(input:checked){background:#e8f0ff;border-color:#1f5fbf;font-weight:600}
.seg{display:flex;gap:6px;margin-top:3px}.seg label{flex:1;border:1px solid #c9d1dc;border-radius:8px;padding:8px;text-align:center;cursor:pointer;color:#1b2430;font-size:15px}.seg input{display:none}.seg label:has(input:checked){background:#1f5fbf;color:#fff;border-color:#1f5fbf}
.tlac{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.kpi{display:flex;gap:10px;flex-wrap:wrap}.kpi div{background:#f3f6fb;border-radius:10px;padding:8px 14px;font-size:14px}.kpi b{font-size:20px;display:block}
details.vyd{display:inline-block}details.vyd[open]{display:block;background:#f7f9fc;border-radius:8px;padding:8px;margin-top:6px}details.vyd summary{list-style:none;cursor:pointer}details.vyd summary::-webkit-details-marker{display:none}
details.vyd select,details.vyd input[type=text]{width:100%;box-sizing:border-box;padding:8px;border:1px solid #c9d1dc;border-radius:8px;font:inherit;margin:4px 0}
tr.vybrany td{background:#fff8e0}
.dek{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;margin-top:4px}.dek label{border:2px solid #d5dbe4;border-radius:10px;padding:5px;text-align:center;cursor:pointer;font-size:13px;color:#1b2430;background:#fff}
.dek input{display:none}.dek img{display:block;width:100%;aspect-ratio:1;object-fit:cover;border-radius:6px;background:#eef1f5}.dek span{display:block;margin-top:3px}.dek label:has(input:checked){border-color:#1f5fbf;background:#e8f0ff;font-weight:600;box-shadow:0 0 0 2px #1f5fbf55}
.kov{display:flex;flex-direction:column;gap:6px;margin-top:4px}.kov label{border:1px solid #c9d1dc;border-radius:8px;padding:10px;cursor:pointer;color:#1b2430;font-size:15px}.kov input{display:none}.kov label:has(input:checked){background:#1f5fbf;color:#fff;border-color:#1f5fbf}
.rych{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
.upr .dek{grid-template-columns:repeat(auto-fill,minmax(78px,1fr))}.upr .lb{font-size:13px;color:#4a5566;display:block;margin-top:8px}.upr input[type=text]{width:100%;box-sizing:border-box;padding:8px;border:1px solid #c9d1dc;border-radius:8px;font:inherit;margin:4px 0}
#kusy,#kusy tbody{display:block}#kusy tr{display:block;border:1px solid #e4e8ee;border-radius:10px;padding:8px 10px;margin:0 0 10px}#kusy tr:first-child{display:none}
#kusy td{display:block;border:0;padding:2px 0}#kusy td:first-child{display:inline-block;vertical-align:top;width:64px}#kusy td:nth-child(2){display:inline-block;vertical-align:top;width:calc(100% - 70px)}
#kusy td:nth-child(3){font-size:12px;padding-left:64px}#kusy td:last-child{margin-top:6px}
#kusy details.vyd{display:inline-block;vertical-align:top;margin:0 4px 4px 0}#kusy details.vyd[open]{display:block;max-width:640px;margin:6px 0}
.stv{border-radius:8px;padding:8px 10px;margin:6px 0;font-size:14px}
@media(max-width:700px){.hide-m{display:none}}
</style></head><body><?php require_once __DIR__ . '/lib/menu.php'; bd_bar('sklad'); ?><main>
<p class="mut" style="margin:0 0 8px"><a href="sklad.php">← Sklad dveří</a></p>
<?php
$hl = '';
if (isset($_GET['pridano'])) $hl = '✅ Přidáno na sklad: ' . (int)$_GET['pridano'] . ' ks ' . (SV_DRUHY[$_GET['druh'] ?? ''][1] ?? '') . '.';
if (isset($_GET['vydano'])) $hl = '✅ Vydáno ze skladu k objednávce ' . $e($_GET['obj'] ?? '') . ' (' . (int)$_GET['vydano'] . ' ks). Zapsáno i do historie objednávky.';
if (isset($_GET['vraceno'])) $hl = '↩️ Vráceno zpět na volný sklad (' . (int)$_GET['vraceno'] . ' ks).';
if (isset($_GET['odepsano'])) $hl = 'Kus je odepsaný (je v historii dole).';
if (isset($_GET['smazano'])) $hl = '🗑 Smazáno.';
if (isset($_GET['upraveno'])) $hl = '✏️ Kus #' . (int)$_GET['upraveno'] . ' upraven.';
$chyby = ['dvere' => 'U dveří vyplň dekor, stranu a šířku.', 'zarubne' => 'U zárubně vyplň dekor, stranu a šířku.', 'prah' => 'U prahu vyplň dekor a šířku.', 'sestava' => 'Sestava nesedí: zárubeň a práh musí mít stejnou barvu (a zárubeň stejnou stranu a šířku) jako dveřní křídlo. Nic se nevydalo.', 'popis' => 'Napiš, co to je (popis).', 'obj' => 'Vyber objednávku.', 'kus' => 'Kus nenalezen.', 'druh' => 'Vyber, co přidáváš.', 'kovani' => 'Vyber, které kování.'];
if ($hl !== ''): ?><div class="box ok"><?= $hl ?></div><?php endif;
if (isset($_GET['chyba'])): ?><div class="box err"><?= $e($chyby[$_GET['chyba']] ?? 'Něco se nepovedlo.') ?></div><?php endif; ?>

<div class="box"><h2>🏬 Volný sklad na centrále</h2>
  <p class="mut" style="margin-top:0">Dveřní křídla, zárubně, prahy, kování a zámky, které máme u nás a zatím nepatří k žádné objednávce. Každý kus je samostatná položka – když ho dáš zákazníkovi, vydej ho k jeho objednávce.</p>
  <div class="kpi"><div><b><?= $poc['dvere'] ?></b>dveří</div><div><b><?= $poc['zarubne'] ?></b>zárubní</div><div><b><?= $poc['prah'] ?></b>prahů</div><div><b><?= $poc['kovani'] ?></b>kování</div><div><b><?= $poc['zamek'] ?></b>zámků / vložek</div><?php if ($poc['jine']): ?><div><b><?= $poc['jine'] ?></b>jiné</div><?php endif; ?></div>
</div>

<?php if ($shody): ?><div class="box" style="border-left:5px solid #16a34a"><h2>💡 Tyhle objednávky jde vzít z volného skladu (<?= count($shody) ?>)</h2>
  <p class="mut" style="margin-top:0">Objednávky, které ještě nejsou objednané ve skladu u dodavatele ani vyzvednuté, a na volném skladu jsou dveře stejného modelu, dekoru, strany a šířky.</p>
  <table><tr><th>Č. obj.</th><th>Zákazník</th><th>Montáž</th><th>Dveře</th><th></th></tr>
  <?php foreach ($shody as $zid => $dvIds): $o = $objMap[$zid]; ?><tr><td><a href="kartoteka.php?id=<?= $zid ?>"><?= $e($o['cislo']) ?></a></td><td><?= $e($o['zakaznik']) ?></td><td><?= $e($o['montaz'] ?: '–') ?></td><td><?= $e($o['popis']) ?></td>
    <td><a class="btn mini" href="sklad-volne.php?vydat=<?= (int)$dvIds[0] ?>&amp;pro=<?= $zid ?>#kus<?= (int)$dvIds[0] ?>">Vydat ze skladu</a> <span class="mut">(na skladu <?= count($dvIds) ?> ks)</span></td></tr><?php endforeach; ?></table></div><?php endif; ?>

<details class="box" id="pridat"<?= (!$skladem || isset($_GET['chyba']) || isset($_GET['pridano'])) ? ' open' : '' ?>><summary style="cursor:pointer;font-weight:600;font-size:18px">➕ Přidat na sklad</summary>
  <form method="post" id="fPridat" style="margin-top:10px"><input type="hidden" name="akce" value="pridat">
    <input type="file" id="fStitek" accept="image/*" capture="environment" style="display:none">
    <button type="button" id="bStitek" style="width:100%;padding:14px;font-size:17px;background:#0f766e;margin:0 0 6px">📸 Vyfotit štítek a vyplnit podle něj</button>
    <div id="stVysl" style="display:none;border-radius:10px;padding:10px 12px;margin:0 0 10px;font-size:15px"></div>
    <p class="mut" style="margin:0 0 10px">Nebo vyplň ručně:</p>
    <div class="druhy">
      <?php foreach (SV_DRUHY as $k => [$ik, $nm]): ?><label><input type="radio" name="druh" value="<?= $k ?>"<?= $k === ($_GET['druh'] ?? 'dvere') ? ' checked' : '' ?>><?= $ik . ' ' . $nm ?></label><?php endforeach; ?>
    </div>
    <div class="grid">
      <div data-pro="dvere zarubne prah" style="grid-column:1/-1"><input type="hidden" name="model" value="<?= $e(SV_MODEL) ?>"><span style="font-size:13px;color:#4a5566">Model</span><div style="font-weight:600;padding:6px 0 2px">🚪 <?= $e(SV_MODEL) ?> <span class="mut" style="font-weight:400">(KV Doors – jediný model, který držíme skladem)</span></div></div>
      <div data-pro="dvere zarubne prah" style="grid-column:1/-1"><span style="font-size:13px;color:#4a5566">Dekor / barva</span><div class="dek">
        <?php foreach (SV_DEKORY as $nm => $sl): ?><label><input type="radio" name="dekor" value="<?= $e($nm) ?>"><img src="https://bezpecne-dvere.cz/userFiles/barva-dveri/premium60/ctverce/premium-60-<?= $sl ?>.png" alt="" loading="lazy" onerror="this.style.visibility='hidden'"><span><?= $e($nm) ?></span></label><?php endforeach; ?>
      </div></div>
      <div data-pro="dvere zarubne"><span style="font-size:13px;color:#4a5566">Strana</span><div class="seg"><label><input type="radio" name="strana" value="levé">Levé</label><label><input type="radio" name="strana" value="pravé">Pravé</label></div></div>
      <div data-pro="dvere"><span style="font-size:13px;color:#4a5566">Otevírání</span><div class="seg"><label><input type="radio" name="smer" value="dovnitř" checked>Dovnitř</label><label><input type="radio" name="smer" value="ven">Ven</label></div></div>
      <div data-pro="dvere zarubne prah"><span style="font-size:13px;color:#4a5566">Šířka</span><div class="seg"><label><input type="radio" name="sirka" value="80" checked>80 cm</label><label><input type="radio" name="sirka" value="90">90 cm</label></div></div>
      <div data-pro="kovani" style="grid-column:1/-1"><span style="font-size:13px;color:#4a5566">Které kování (PREMIUM 60)</span><div class="kov">
        <?php foreach (SV_KOVANI as $kv): ?><label><input type="radio" name="kovani" value="<?= $e($kv) ?>"><span><?= $e($kv) ?></span></label><?php endforeach; ?>
      </div></div>
      <label data-pro="zamek jine" style="grid-column:1/-1">Co to je<input name="popis" autocomplete="off" placeholder="např. Bezpečnostní vložka"><span class="rych" id="rych"></span></label>
      <label>Počet kusů<input name="pocet" type="number" min="1" max="50" value="1"></label>
      <label>Poznámka<input name="poznamka" maxlength="500" placeholder="nepovinné (kde leží, od koho…)"></label>
    </div>
    <p class="mut" style="margin:4px 0 10px">Každý díl načti zvlášť podle jeho štítku (křídlo, zárubeň, práh, kování). Do sestavy se spárují až při vydání k objednávce – zárubeň a práh jen ve stejné barvě jako křídlo.</p>
    <p data-pro="kovani zamek" class="mut" style="margin:0 0 10px">Kování a zámky jsou pro všechny dveře (bez strany a šířky).</p>
    <button>Přidat na sklad</button>
  </form>
  <script>
  // přečtení štítku z fotky (stejné pro přidání i pro „Načíst štítek k tomuto kusu“) → s = {druh, barva, strana (L/P), sirka, kod_produktu…}
  window.svCti = async function (fl) {
    var img = await createImageBitmap(fl), k = Math.min(1, 1568 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    var fd = new FormData(); fd.append('akce', 'stitek'); fd.append('foto', c.toDataURL('image/jpeg', 0.88));
    var r = await fetch('sklad-volne.php', { method: 'POST', body: fd, credentials: 'same-origin' });
    if (r.status === 401) throw new Error('Přihlášení vypršelo – obnov stránku.');
    var j = await r.json(); if (!j.ok) throw new Error(j.chyba || 'Štítek nejde přečíst.');
    return j.s;
  };
  window.svEsc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  (function () {
    var f = document.getElementById('fPridat'), rych = document.getElementById('rych');
    var NAB = { zamek: <?= json_encode(array_values(array_unique(array_merge(['Bezpečnostní vložka', 'Chytrý zámek tedee'], $zamkyTxt))), JSON_UNESCAPED_UNICODE) ?>, jine: <?= json_encode(array_values(array_unique($zamkyTxt)), JSON_UNESCAPED_UNICODE) ?> };
    function druh() { return (f.querySelector('input[name=druh]:checked') || {}).value || 'dvere'; }
    function prepni() {
      var d = druh();
      f.querySelectorAll('[data-pro]').forEach(function (el) { el.style.display = el.getAttribute('data-pro').split(' ').indexOf(d) >= 0 ? '' : 'none'; });
      rych.innerHTML = ''; (NAB[d] || []).forEach(function (t) { var b = document.createElement('button'); b.type = 'button'; b.className = 'sec mini'; b.textContent = t; b.onclick = function () { f.popis.value = t; }; rych.appendChild(b); });
    }
    function zaskrtni(name, val) { var r = f.querySelector('input[name="' + name + '"][value="' + String(val).replace(/"/g, '') + '"]'); if (r) { r.checked = true; return true; } return false; }
    f.querySelectorAll('input[name=druh]').forEach(function (r) { r.addEventListener('change', prepni); }); prepni();
    f.addEventListener('submit', function (ev) {
      var d = druh();
      if ((d === 'dvere' || d === 'zarubne' || d === 'prah') && (!f.querySelector('input[name=dekor]:checked') || (d !== 'prah' && !f.querySelector('input[name=strana]:checked')) || !f.querySelector('input[name=sirka]:checked'))) { ev.preventDefault(); alert(d === 'prah' ? 'Vyber dekor a šířku.' : 'Vyber dekor, stranu (levé / pravé) a šířku.'); }
      else if (d === 'kovani' && !f.querySelector('input[name=kovani]:checked')) { ev.preventDefault(); alert('Vyber, které kování.'); }
      else if ((d === 'zamek' || d === 'jine') && !f.popis.value.trim()) { ev.preventDefault(); alert('Napiš, co to je.'); }
    });
    // ── 📸 vyfotit štítek → předvyplnit formulář ──
    var sv = document.getElementById('stVysl');
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function hlas(bg, html) { sv.style.display = 'block'; sv.style.background = bg; sv.innerHTML = html; sv.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
    document.getElementById('bStitek').onclick = function () { var i = document.getElementById('fStitek'); i.value = ''; i.click(); };
    document.getElementById('fStitek').onchange = async function () {
      var fl = this.files && this.files[0]; if (!fl) return;
      hlas('#fff0cc', '⏳ <b>Čtu štítek…</b> chvilku to trvá (pár sekund).');
      try { vypln(await window.svCti(fl)); } catch (e) { hlas('#fde2e2', '<b>Štítek nejde přečíst.</b> ' + esc(e.message || e)); }
    };
    function vypln(s) {
      var co = [], chybi = [];
      if (s.druh && zaskrtni('druh', s.druh)) { prepni(); co.push(({ dvere: 'dveře', zarubne: 'zárubeň', prah: 'práh', kovani: 'kování', zamek: 'zámek', jine: 'jiné' })[s.druh]); } else chybi.push('co to je');
      var d = druh();
      if (d === 'dvere' || d === 'zarubne' || d === 'prah') {
        if (s.model && !/premium\s*60/i.test(s.model)) chybi.push('model na štítku je „' + s.model + '“, ne PREMIUM 60');
        if (s.barva && zaskrtni('dekor', s.barva)) co.push(s.barva); else chybi.push('dekor' + (s.barva_original ? ' (na štítku „' + s.barva_original + '“)' : ''));
        if (d === 'prah') {} else if (s.strana && zaskrtni('strana', s.strana === 'L' ? 'levé' : 'pravé')) co.push(s.strana === 'L' ? 'levé' : 'pravé'); else chybi.push('strana');
        if (s.sirka && zaskrtni('sirka', s.sirka)) co.push(s.sirka + ' cm'); else chybi.push('šířka' + (s.sirka ? ' (na štítku ' + s.sirka + ', držíme jen 80 / 90)' : ''));
      } else if (d === 'zamek' || d === 'jine') { if (s.popis) f.popis.value = s.popis.slice(0, 200); }
      var kod = s.kod_produktu || s.hlavni_kod || s.cislo_carovy_kod;
      if (kod && f.poznamka.value.indexOf(kod) < 0) f.poznamka.value = (f.poznamka.value ? f.poznamka.value + ' · ' : '') + 'štítek ' + kod;
      hlas(chybi.length ? '#fff0cc' : '#d9f2e0', '<b>' + (co.length ? '✅ Předvyplněno: ' + esc(co.join(', ')) : 'Ze štítku jsem nic nevyplnil') + '</b>'
        + (chybi.length ? '<br>⚠ Doplň ručně: ' + esc(chybi.join(', ')) : '') + (s.naucene ? '<br>(podle kódu naučeného ve čtečce kódů)' : '')
        + '<div style="font-size:13px;margin-top:4px;opacity:.8">📄 ' + esc(s.popis || '(popis nečitelný)') + (kod ? ' · kód ' + esc(kod) : '') + (s.poznamka ? '<br>' + esc(s.poznamka) : '') + '</div><div style="font-size:13px;margin-top:4px">Zkontroluj a klepni na „Přidat na sklad“.</div>');
    }
  })();
  </script>
</details>

<div class="box"><h2>📦 Co máme na skladu</h2>
<?php if (!$skladem): ?><p>Volný sklad je prázdný. Přidej první kus přes „➕ Přidat na sklad“.</p><?php else: ?>
  <h3>Souhrn</h3>
  <table><tr><th>Počet</th><th>Co</th><th>Provedení</th></tr>
  <?php foreach ($souhrn as $s): ?><tr><td><b><?= (int)$s['n'] ?>×</b></td><td><?= SV_DRUHY[$s['druh']][0] . ' ' . $e(SV_DRUHY[$s['druh']][1]) ?></td><td><?= $e($s['popis']) ?></td></tr><?php endforeach; ?></table>
  <h3>Po kusech</h3>
  <div style="overflow-x:auto"><table id="kusy"><tr><th>Kus</th><th>Provedení</th><th class="hide-m">Přidáno</th><th>Akce</th></tr>
  <?php foreach ($skladem as $r): $rid = (int)$r['id'];
    $mZar = []; $mPrah = []; if ($r['druh'] === 'dvere') foreach ($skladem as $x) { if ($x['druh'] === 'zarubne' && $pasuje($r, $x)) $mZar[] = $x; if ($x['druh'] === 'prah' && $pasuje($r, $x)) $mPrah[] = $x; }
    usort($mZar, fn($a, $b) => ((int)$b['sada'] === $rid) <=> ((int)$a['sada'] === $rid));   // dřív navázaná zárubeň první ?>
    <tr id="kus<?= $rid ?>"<?= $vybrat === $rid ? ' class="vybrany"' : '' ?>><td><?= SV_DRUHY[$r['druh']][0] ?> <b>#<?= $rid ?></b></td>
      <td><b><?= $e(sv_popis($r, false)) ?></b><?php if ($r['druh'] === 'dvere'): ?><br><span class="chip <?= $mZar ? 'ok' : 'warn' ?>"><?= $mZar ? '✔ zárubeň do sady skladem (' . count($mZar) . ')' : '✖ zárubeň do sady skladem není' ?></span> <span class="chip <?= $mPrah ? 'ok' : 'warn' ?>"><?= $mPrah ? '✔ práh (' . count($mPrah) . ')' : '✖ práh není' ?></span><?php endif; ?><?= $r['poznamka'] !== '' ? '<br><span class="mut">' . $e($r['poznamka']) . '</span>' : '' ?><?= !empty($r['upraveno']) ? '<br><span class="mut">✏️ upraveno ' . $e(date('j. n. Y H:i', strtotime($r['upraveno']))) . ' · ' . $e($r['upravil']) . '</span>' : '' ?></td>
      <td class="mut">přidáno <?= $e(date('j. n. Y', strtotime($r['pridano']))) ?> · <?= $e($r['pridal']) ?></td>
      <td>
        <details class="vyd"<?= $vybrat === $rid ? ' open' : '' ?>><summary class="btn mini">Vydat k objednávce</summary>
          <form method="post"><input type="hidden" name="akce" value="vydat"><input type="hidden" name="id" value="<?= $rid ?>">
            <select name="zadost_id" required><option value="">– vyber objednávku –</option>
              <?php $hodi = []; foreach ($shody as $zid => $dv) if (in_array($rid, $dv, true)) $hodi[$zid] = true;
              foreach ($objOtevrene as $o): ?><option value="<?= $o['id'] ?>" data-kov="<?= (int)($kovProObj[$o['id']] ?? 0) ?>"<?= ($proObj === $o['id'] && $vybrat === $rid) ? ' selected' : '' ?>><?= isset($hodi[$o['id']]) ? '✅ ' : '' ?><?= $e($o['cislo'] . ' · ' . $o['zakaznik'] . ' · ' . $o['popis']) ?></option><?php endforeach; ?></select>
            <?php if ($r['druh'] === 'dvere'): ?><label style="display:block;margin:6px 0 2px;font-size:13px;color:#4a5566">🔲 Zárubeň (jen ve stejné barvě, straně a šířce)</label>
              <select name="zarubne_id"><?php foreach ($mZar as $x): ?><option value="<?= (int)$x['id'] ?>">#<?= (int)$x['id'] ?> <?= $e(sv_popis($x, false)) ?></option><?php endforeach; ?><option value="0"><?= $mZar ? '– bez zárubně –' : '– bez zárubně (stejná skladem není) –' ?></option></select>
              <label style="display:block;margin:6px 0 2px;font-size:13px;color:#4a5566">➖ Práh (jen ve stejné barvě)</label>
              <select name="prah_id"><?php foreach ($mPrah as $x): ?><option value="<?= (int)$x['id'] ?>">#<?= (int)$x['id'] ?> <?= $e(sv_popis($x, false)) ?></option><?php endforeach; ?><option value="0"><?= $mPrah ? '– bez prahu –' : '– bez prahu (stejný skladem není) –' ?></option></select>
            <?php endif; ?>
            <?php if ($r['druh'] === 'dvere'): ?><label style="display:block;margin:6px 0 2px;font-size:13px;color:#4a5566">🔩 Kování ze skladu (kombinuje se volně)</label>
              <select name="kovani_id" class="kovsel"><option value="0">– kování nevydávat (není skladem / objednám) –</option>
                <?php foreach ($kovTypy as $kt => $kids): ?><option value="<?= $kids[0] ?>"><?= $e($kt) ?> (skladem <?= count($kids) ?> ks)</option><?php endforeach; ?></select>
            <?php endif; ?>
            <?php if ($r['druh'] === 'dvere'): ?><label style="display:block;margin:4px 0"><input type="checkbox" name="zapsat" value="1" checked> u objednávky zapsat „vyzvednuto – skladem u nás“ (jen když ještě nemá stav skladu)</label><?php endif; ?>
            <input type="text" name="pozn_vydani" maxlength="300" placeholder="poznámka (nepovinné)">
            <button class="mini">✅ Vydat</button></form>
        </details>
        <details class="vyd upr"><summary class="btn sec mini">✏️ Upravit</summary>
          <form method="post"><input type="hidden" name="akce" value="upravit"><input type="hidden" name="id" value="<?= $rid ?>">
          <?php if ($r['druh'] === 'dvere' || $r['druh'] === 'zarubne' || $r['druh'] === 'prah'): ?>
            <span class="lb">Dekor</span><div class="dek"><?php foreach (SV_DEKORY as $nm => $sl): ?><label><input type="radio" name="dekor" value="<?= $e($nm) ?>"<?= $r['dekor'] === $nm ? ' checked' : '' ?> required><img src="https://bezpecne-dvere.cz/userFiles/barva-dveri/premium60/ctverce/premium-60-<?= $sl ?>.png" alt="" loading="lazy" onerror="this.style.visibility='hidden'"><span><?= $e($nm) ?></span></label><?php endforeach; ?></div>
            <?php if ($r['druh'] !== 'prah'): ?><span class="lb">Strana</span><div class="seg"><?php foreach (['levé' => 'Levé', 'pravé' => 'Pravé'] as $v => $nm): ?><label><input type="radio" name="strana" value="<?= $v ?>"<?= $r['strana'] === $v ? ' checked' : '' ?> required><?= $nm ?></label><?php endforeach; ?></div><?php endif; ?>
            <?php if ($r['druh'] === 'dvere'): ?><span class="lb">Otevírání</span><div class="seg"><?php foreach (['dovnitř' => 'Dovnitř', 'ven' => 'Ven'] as $v => $nm): ?><label><input type="radio" name="smer" value="<?= $v ?>"<?= $r['smer'] === $v ? ' checked' : '' ?>><?= $nm ?></label><?php endforeach; ?></div><?php endif; ?>
            <span class="lb">Šířka</span><div class="seg"><?php foreach (['80', '90'] as $v): ?><label><input type="radio" name="sirka" value="<?= $v ?>"<?= $r['sirka'] === $v ? ' checked' : '' ?> required><?= $v ?> cm</label><?php endforeach; ?></div>
          <?php elseif ($r['druh'] === 'kovani'): ?>
            <span class="lb">Které kování</span><div class="kov"><?php foreach (SV_KOVANI as $kv): ?><label><input type="radio" name="kovani" value="<?= $e($kv) ?>"<?= $r['popis'] === $kv ? ' checked' : '' ?> required><span><?= $e($kv) ?></span></label><?php endforeach; ?></div>
          <?php else: ?>
            <span class="lb">Co to je za díl</span><select name="novy_druh" class="ndr"><option value="">nechat jako <?= $e(SV_DRUHY[$r['druh']][1] ?? 'Jiné') ?></option><option value="prah">➖ Práh</option><option value="zarubne">🔲 Zárubeň</option><option value="dvere">🚪 Dveřní křídlo</option><option value="kovani">🔩 Kování</option></select>
            <div class="ndg" data-pro=""><span class="lb">Co to je</span><input type="text" name="popis" maxlength="200" value="<?= $e($r['popis']) ?>" required></div>
            <div class="ndg" data-pro="dvere zarubne prah" style="display:none"><span class="lb">Dekor</span><div class="dek"><?php foreach (SV_DEKORY as $nm => $sl): ?><label><input type="radio" name="dekor" value="<?= $e($nm) ?>" required disabled><img src="https://bezpecne-dvere.cz/userFiles/barva-dveri/premium60/ctverce/premium-60-<?= $sl ?>.png" alt="" loading="lazy" onerror="this.style.visibility='hidden'"><span><?= $e($nm) ?></span></label><?php endforeach; ?></div></div>
            <div class="ndg" data-pro="dvere zarubne" style="display:none"><span class="lb">Strana</span><div class="seg"><?php foreach (['levé' => 'Levé', 'pravé' => 'Pravé'] as $v => $nm): ?><label><input type="radio" name="strana" value="<?= $v ?>" required disabled><?= $nm ?></label><?php endforeach; ?></div></div>
            <div class="ndg" data-pro="dvere" style="display:none"><span class="lb">Otevírání</span><div class="seg"><?php foreach (['dovnitř' => 'Dovnitř', 'ven' => 'Ven'] as $v => $nm): ?><label><input type="radio" name="smer" value="<?= $v ?>"<?= $v === 'dovnitř' ? ' checked' : '' ?> disabled><?= $nm ?></label><?php endforeach; ?></div></div>
            <div class="ndg" data-pro="dvere zarubne prah" style="display:none"><span class="lb">Šířka</span><div class="seg"><?php foreach (['80', '90'] as $v): ?><label><input type="radio" name="sirka" value="<?= $v ?>" required disabled><?= $v ?> cm</label><?php endforeach; ?></div></div>
            <div class="ndg" data-pro="kovani" style="display:none"><span class="lb">Které kování</span><div class="kov"><?php foreach (SV_KOVANI as $kv): ?><label><input type="radio" name="kovani" value="<?= $e($kv) ?>" required disabled><span><?= $e($kv) ?></span></label><?php endforeach; ?></div></div>
          <?php endif; ?>
            <span class="lb">Poznámka</span><input type="text" name="poznamka" maxlength="500" value="<?= $e($r['poznamka']) ?>">
            <?php if (in_array($r['druh'], ['dvere', 'zarubne', 'prah', 'kovani'], true)): ?><input type="file" class="stF" accept="image/*" capture="environment" style="display:none"><button type="button" class="sec mini stB" data-druh="<?= $e($r['druh']) ?>">📸 Načíst štítek k tomuto kusu</button><div class="stv" style="display:none"></div><?php endif; ?>
            <button class="mini">💾 Uložit změny</button></form>
        </details>
        <details class="vyd"><summary class="btn sec mini">…</summary>
          <form method="post" style="margin:4px 0"><input type="hidden" name="akce" value="odepsat"><input type="hidden" name="id" value="<?= $rid ?>"><input type="text" name="pozn_vydani" maxlength="300" placeholder="proč (poškozené, prodané bez objednávky…)"><button class="sec mini" onclick="return confirm('Odepsat kus #<?= $rid ?> ze skladu?')">Odepsat</button></form>
          <?php if ($admin): ?><form method="post"><input type="hidden" name="akce" value="smazat"><input type="hidden" name="id" value="<?= $rid ?>"><button class="red mini" onclick="return confirm('Smazat kus #<?= $rid ?>? (jen když byl zadaný omylem)')">🗑 Smazat (zadáno omylem)</button></form><?php endif; ?>
        </details>
      </td></tr>
  <?php endforeach; ?></table></div>
<?php endif; ?></div>

<?php if ($historie): ?><details class="box"><summary style="cursor:pointer;font-weight:600;font-size:18px">📋 Vydané a odepsané (<?= count($historie) ?>)</summary>
  <div style="overflow-x:auto;margin-top:8px"><table><tr><th>Kdy</th><th>Kus</th><th>Komu / proč</th><th></th></tr>
  <?php foreach ($historie as $h): $zd = json_decode((string)$h['z_data'], true) ?: []; ?><tr><td class="mut"><?= $e($h['vydano'] ? date('j. n. Y', strtotime($h['vydano'])) : '') ?><br><?= $e($h['vydal']) ?></td>
    <td><?= SV_DRUHY[$h['druh']][0] ?? '' ?> #<?= (int)$h['id'] ?> <?= $e(sv_popis($h, false)) ?></td>
    <td><?php if ($h['stav'] === 'vydano'): ?>obj. <a href="kartoteka.php?id=<?= (int)$h['zadost_id'] ?>"><?= $e($zd['obj_cislo'] ?? $h['z_cislo'] ?? $h['zadost_id']) ?></a> <?= $e(trim(($zd['jmeno'] ?? '') . ' ' . ($zd['prijmeni'] ?? ''))) ?><?php else: ?><span class="chip warn">odepsáno</span><?php endif; ?><?= $h['pozn_vydani'] ? '<br><span class="mut">' . $e($h['pozn_vydani']) . '</span>' : '' ?></td>
    <td><form method="post"><input type="hidden" name="akce" value="vratit"><input type="hidden" name="id" value="<?= (int)$h['id'] ?>"><button class="sec mini" onclick="return confirm('Vrátit kus #<?= (int)$h['id'] ?> zpět na volný sklad?')">↩️ Vrátit na sklad</button></form></td></tr><?php endforeach; ?></table></div></details><?php endif; ?>
<script>
// 📸 štítek k už zadanému kusu: kód do poznámky, porovnání se zadanými údaji; přepsat údaje jen tlačítkem „Převzít ze štítku“
document.querySelectorAll('.stB').forEach(function (b) {
  var f = b.form, inp = f.querySelector('.stF'), box = f.querySelector('.stv'), E = window.svEsc;
  function hl(bg, h) { box.style.display = 'block'; box.style.background = bg; box.innerHTML = h; }
  function vybrane(n) { var x = f.querySelector('input[name="' + n + '"]:checked'); return x ? x.value : ''; }
  function zaskrtni(n, v) { var x = f.querySelector('input[name="' + n + '"][value="' + String(v).replace(/"/g, '') + '"]'); if (x) x.checked = true; return !!x; }
  b.onclick = function () { inp.value = ''; inp.click(); };
  inp.onchange = async function () {
    var fl = inp.files && inp.files[0]; if (!fl) return;
    hl('#fff0cc', '⏳ <b>Čtu štítek…</b>');
    var s; try { s = await window.svCti(fl); } catch (e) { hl('#fde2e2', '<b>Štítek nejde přečíst.</b> ' + E(e.message || e)); return; }
    var kod = s.kod_produktu || s.hlavni_kod || s.cislo_carovy_kod, pz = f.poznamka;
    if (kod && pz.value.indexOf(kod) < 0) pz.value = (pz.value ? pz.value + ' · ' : '') + 'štítek ' + kod;
    var druhy = { dvere: 'dveře', zarubne: 'zárubeň', prah: 'práh', kovani: 'kování', zamek: 'zámek', jine: 'jiné' }, d = b.getAttribute('data-druh'), roz = [], prevz = {};
    if (s.druh && s.druh !== d) roz.push('na štítku je ' + (druhy[s.druh] || s.druh) + ', tady ' + druhy[d]);
    if (d !== 'kovani') {
      if (s.barva && s.barva !== vybrane('dekor')) { roz.push('barva: štítek ' + s.barva + ', zadáno ' + (vybrane('dekor') || '–')); prevz.dekor = s.barva; }
      var st = s.strana === 'L' ? 'levé' : (s.strana === 'P' ? 'pravé' : '');
      if (d !== 'prah' && st && st !== vybrane('strana')) { roz.push('strana: štítek ' + st + ', zadáno ' + (vybrane('strana') || '–')); prevz.strana = st; }
      if (s.sirka && s.sirka !== vybrane('sirka')) { roz.push('šířka: štítek ' + s.sirka + ', zadáno ' + (vybrane('sirka') || '–')); if (s.sirka === '80' || s.sirka === '90') prevz.sirka = s.sirka; }
    }
    var info = '<div style="font-size:13px;margin-top:4px;opacity:.85">📄 ' + E(s.popis || '(popis nečitelný)') + (kod ? ' · kód ' + E(kod) : '') + '</div>';
    if (!roz.length) hl('#d9f2e0', '✅ <b>Štítek sedí s tímto kusem.</b>' + (kod ? ' Kód jsem dal do poznámky.' : '') + info + '<div style="font-size:13px;margin-top:4px">Klepni na „💾 Uložit změny“.</div>');
    else {
      hl('#fff0cc', '⚠ <b>Štítek se liší od zadaného:</b><br>' + E(roz.join(' · ')) + info + (Object.keys(prevz).length ? '<div style="margin-top:6px"><button type="button" class="mini stP">Převzít ze štítku</button> <span style="font-size:13px">nebo nech, jak jsi zadal ručně</span></div>' : '') + '<div style="font-size:13px;margin-top:4px">Kód je v poznámce, ulož „💾 Uložit změny“.</div>');
      var p = box.querySelector('.stP'); if (p) p.onclick = function () { Object.keys(prevz).forEach(function (k) { zaskrtni(k, prevz[k]); }); hl('#d9f2e0', '✅ Převzato ze štítku. Zkontroluj a klepni na „💾 Uložit změny“.'); };
    }
  };
});
</script>
<script>document.querySelectorAll('select[name=zadost_id]').forEach(function (s) {
  var k = s.form.querySelector('.kovsel'); if (!k) return;
  function nastav() { var o = s.options[s.selectedIndex], v = o ? o.getAttribute('data-kov') : '0'; k.value = (v && k.querySelector('option[value="' + v + '"]')) ? v : '0'; }
  s.addEventListener('change', nastav); nastav();
});</script>
<script>document.querySelectorAll('select.ndr').forEach(function (sel) {   // převod kusu „Jiné“ na díl sestavy: ukázat jen políčka pro zvolený druh
  function ukaz() { var f = sel.form; f.querySelectorAll('.ndg').forEach(function (g) { var on = (' ' + g.dataset.pro + ' ').indexOf(' ' + sel.value + ' ') >= 0 && (sel.value !== '' || g.dataset.pro === ''); g.style.display = on ? '' : 'none'; g.querySelectorAll('input').forEach(function (i) { i.disabled = !on; }); }); }
  sel.addEventListener('change', ukaz); ukaz();
});</script>
<?php if ($vybrat): ?><script>var el = document.getElementById('kus<?= $vybrat ?>'); if (el) el.scrollIntoView({ block: 'center' });</script><?php endif; ?>
</main></body></html>
