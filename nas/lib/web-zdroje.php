<?php
// Odkud lidé přicházejí na web bezpecne-dvere.cz (26. 12. 2026, přání Zdeňka: „abych měl přehled, která reklama je účinnější“).
// Web (cookies.js) pošle na navsteva.php, odkud návštěvník přišel; tady se zdroj pojmenuje a uloží. Poptávky k němu přiřadí wz_hlidej_poptavku() (volá lib/start.php u odeslat.php).
// Přehled: statistika-aplikace.php (Správa → Využití aplikace).
// Soukromí: neukládá se IP adresa ani jméno. Návštěvník se v rámci JEDNOHO dne pozná podle otisku (IP + prohlížeč + náhodná sůl dne); další den se sůl i otisk smažou.
// Zdroj z dřívější návštěvy (max. 30 dní) posílá prohlížeč jen u toho, kdo v liště cookies klikl na „Přijmout vše“.
// Vypnutí měření: vytvořit prázdný soubor /data/web-zdroje-vypnuto

const WZ_ZDROJE = [
  'fb-placena' => 'Facebook / Instagram – reklama',
  'fb' => 'Facebook / Instagram – bez označení',
  'google-ads' => 'Google – reklama',
  'google' => 'Google – vyhledávání zdarma',
  'sklik' => 'Seznam – reklama (Sklik)',
  'seznam' => 'Seznam – vyhledávání zdarma',
  'hledani' => 'Jiné vyhledávače',
  'ai' => 'Pomocníci AI (ChatGPT…)',
  'katalog' => 'Firmy.cz a mapy',
  'email' => 'Odkaz z e-mailu',
  'tisk' => 'QR kód z tištěných věcí',
  'nase' => 'Naše další weby (e-shop, Moje dveře…)',
  'jiny' => 'Jiný web',
  'primo' => 'Přímo (napsali adresu, záložka)',
  'nezjisteno' => 'Nezjištěno',
];
const WZ_REKLAMY = ['fb-placena' => 'Facebook / Instagram', 'google-ads' => 'Google', 'sklik' => 'Seznam (Sklik)'];

function wz_tabulky(PDO $pdo): void {
  static $hotovo = false; if ($hotovo) return; $hotovo = true;
  $pdo->exec("CREATE TABLE IF NOT EXISTS web_navstevy (id INTEGER PRIMARY KEY AUTOINCREMENT, den TEXT NOT NULL, otisk TEXT NOT NULL, zdroj TEXT NOT NULL, kampan TEXT NOT NULL DEFAULT '',
    drive TEXT NOT NULL DEFAULT '', drive_kampan TEXT NOT NULL DEFAULT '', vstup TEXT NOT NULL DEFAULT '', stran INTEGER NOT NULL DEFAULT 1, zajem INTEGER NOT NULL DEFAULT 0, volani INTEGER NOT NULL DEFAULT 0, posledni INTEGER NOT NULL DEFAULT 0)");
  $pdo->exec('CREATE UNIQUE INDEX IF NOT EXISTS web_navstevy_kdo ON web_navstevy(den, otisk, zdroj)');
  $pdo->exec('CREATE TABLE IF NOT EXISTS web_sul (den TEXT PRIMARY KEY, sul TEXT NOT NULL)');
  $pdo->exec('CREATE TABLE IF NOT EXISTS web_limit (k TEXT PRIMARY KEY, n INTEGER NOT NULL)');
  $pdo->exec("CREATE TABLE IF NOT EXISTS web_poptavky (zadost_id INTEGER PRIMARY KEY, den TEXT NOT NULL, zdroj TEXT NOT NULL, kampan TEXT NOT NULL DEFAULT '', druh TEXT NOT NULL)");
  $pdo->exec("CREATE TABLE IF NOT EXISTS web_naklady (id INTEGER PRIMARY KEY AUTOINCREMENT, kanal TEXT NOT NULL, od TEXT NOT NULL, do TEXT NOT NULL, castka REAL NOT NULL, kdo TEXT NOT NULL DEFAULT '')");
  // premium60.cz (lib/web-premium60.php): vlastní tabulky, aby se čísla webů nemíchala
  $pdo->exec("CREATE TABLE IF NOT EXISTS p60_navstevy (id INTEGER PRIMARY KEY AUTOINCREMENT, den TEXT NOT NULL, otisk TEXT NOT NULL, zdroj TEXT NOT NULL, kampan TEXT NOT NULL DEFAULT '',
    vstup TEXT NOT NULL DEFAULT '', stran INTEGER NOT NULL DEFAULT 1, zajem INTEGER NOT NULL DEFAULT 0, interni INTEGER NOT NULL DEFAULT 0, posledni INTEGER NOT NULL DEFAULT 0)");
  $pdo->exec('CREATE UNIQUE INDEX IF NOT EXISTS p60_navstevy_kdo ON p60_navstevy(den, otisk, zdroj)');
  $pdo->exec('CREATE TABLE IF NOT EXISTS p60_akce (navsteva_id INTEGER NOT NULL, druh TEXT NOT NULL, co TEXT NOT NULL, PRIMARY KEY (navsteva_id, druh, co))');
}

function wz_text($s, int $max): string { return is_string($s) ? trim(mb_substr(preg_replace('/[\x00-\x1F<>]+/u', '', mb_scrub($s)), 0, $max)) : ''; }

/** Dnešní otisk návštěvníka. První zavolání v novém dni smaže starou sůl i staré otisky. */
function wz_otisk(PDO $pdo): string {
  $den = date('Y-m-d');
  $st = $pdo->prepare('SELECT sul FROM web_sul WHERE den = ?'); $st->execute([$den]); $sul = $st->fetchColumn();
  if ($sul === false) {
    $pdo->prepare('INSERT OR IGNORE INTO web_sul (den, sul) VALUES (?, ?)')->execute([$den, bin2hex(random_bytes(16))]);
    $st->execute([$den]); $sul = $st->fetchColumn();
    $pdo->prepare('DELETE FROM web_sul WHERE den < ?')->execute([$den]);
    // premium60.cz: naše zařízení označit dřív, než se otisky přepíšou
    $pdo->prepare("UPDATE p60_navstevy SET interni = 1 WHERE den < ? AND otisk NOT LIKE 'x%' AND (den, otisk) IN (SELECT den, otisk FROM web_navstevy WHERE zdroj = 'interni')")->execute([$den]);
    $pdo->prepare("UPDATE p60_navstevy SET otisk = 'x' || id WHERE den < ? AND otisk NOT LIKE 'x%'")->execute([$den]);
    $pdo->prepare('DELETE FROM p60_akce WHERE navsteva_id IN (SELECT id FROM p60_navstevy WHERE den < ?)')->execute([date('Y-m-d', strtotime('-25 months'))]);
    $pdo->prepare('DELETE FROM p60_navstevy WHERE den < ?')->execute([date('Y-m-d', strtotime('-25 months'))]);
    // naše zařízení: ostatní návštěvy se stejným otiskem označit jako interní, dokud jde otisk porovnat (jinak by se po půlnoci začaly počítat)
    $pdo->prepare("UPDATE web_navstevy SET zdroj = 'interni', otisk = 'x' || id WHERE den < ? AND zdroj <> 'interni' AND otisk NOT LIKE 'x%' AND (den, otisk) IN (SELECT den, otisk FROM web_navstevy WHERE zdroj = 'interni')")->execute([$den]);
    $pdo->prepare("UPDATE web_navstevy SET otisk = 'x' || id WHERE den < ? AND otisk NOT LIKE 'x%'")->execute([$den]);
    $pdo->prepare('DELETE FROM web_navstevy WHERE den < ?')->execute([date('Y-m-d', strtotime('-25 months'))]);
    $pdo->prepare('DELETE FROM web_poptavky WHERE den < ?')->execute([date('Y-m-d', strtotime('-25 months'))]);
  }
  return substr(hash_hmac('sha256', klient_ip() . '|' . (string)($_SERVER['HTTP_USER_AGENT'] ?? ''), (string)$sul), 0, 32);
}

/** Pojmenuje zdroj. $v: r = odkazující web (jen doména), us/um/uc = utm_source/medium/campaign, k = druh reklamního kódu v adrese (g, f, s, m). Vrací [zdroj, kampaň]; 'uvnitr' = přechod v rámci webu. */
function wz_zdroj(array $v, string $ua = ''): array {
  $r = strtolower(wz_text($v['r'] ?? '', 100)); $us = mb_strtolower(wz_text($v['us'] ?? '', 60)); $um = mb_strtolower(wz_text($v['um'] ?? '', 60));
  $kam = wz_text($v['uc'] ?? '', 80); $k = wz_text($v['k'] ?? '', 1);
  $placene = (bool)preg_match('/^(cpc|ppc|cpm|paid|placen|reklam|ads?$|display)|paid/u', $um);
  $je = fn(string $domena) => $r === $domena || str_ends_with($r, '.' . $domena);
  $fb = $je('facebook.com') || $je('instagram.com') || $je('messenger.com') || $je('fb.com') || $je('com.facebook.katana') || $je('com.instagram.android');
  // 1) označené odkazy (utm)
  if ($us !== '') {
    if (preg_match('/^(fb|ig|an|msg|th)$|facebook|instagram|meta/u', $us)) return [$placene ? 'fb-placena' : 'fb', $kam];
    if (strpos($us, 'google') !== false) return [$placene || $k === 'g' ? 'google-ads' : 'google', $kam];
    if (preg_match('/sklik|seznam/u', $us)) return [$placene || $us === 'sklik' || $k === 's' ? 'sklik' : 'seznam', $kam];
    if (preg_match('/cedul|letak|qr|tisk/u', $us)) return ['tisk', $kam !== '' ? $kam : $us];
    if (preg_match('/mail|newsletter/u', $us . $um)) return ['email', $kam];
    if (preg_match('/chatgpt|openai|perplexity|claude|gemini|copilot/u', $us)) return ['ai', $us];
  }
  // 2) kód reklamy v adrese (přidávají ho samy reklamní systémy)
  if ($k === 'g') return ['google-ads', $kam];
  if ($k === 's') return ['sklik', $kam];
  if ($k === 'f') return ['fb', $kam];   // fbclid mají i neplacené příspěvky, reklamu pozná až označení utm_medium
  // 3) odkazující web
  if ($r === 'kartoteka.dvere.app') return ['interni', ''];
  if (preg_match('/^(www\.)?bezpecne-dvere\.cz$/', $r)) return ['uvnitr', ''];
  if ($je('bezpecne-dvere.cz') || $je('dvere.app') || $je('premium60.cz') || $je('kksystem.cz') || $je('thaimost.cz')) return ['nase', $r];
  if ($fb) return ['fb', $kam];
  if (preg_match('/^(mail|email|outlook|webmail|posta)\./', $r) || $je('com.google.android.gm') || $je('centrum.cz') || $je('outlook.live.com') || $je('outlook.office.com')) return ['email', ''];
  if ($je('gemini.google.com') || $je('chatgpt.com') || $je('openai.com') || $je('perplexity.ai') || $je('claude.ai') || $je('copilot.microsoft.com')) return ['ai', $r];
  if ($je('doubleclick.net') || $je('googlesyndication.com') || $je('googleadservices.com')) return ['google-ads', ''];
  if ($je('firmy.cz') || $je('mapy.cz') || $je('mapy.com') || preg_match('/^maps\.google\./', $r)) return ['katalog', $r];
  if (preg_match('/^([a-z0-9-]+\.)*google\.[a-z.]{2,6}$/', $r) || $je('com.google.android.googlequicksearchbox')) return ['google', ''];
  if ($je('imedia.cz') || $je('sklik.cz')) return ['sklik', ''];
  if ($r === 'search.seznam.cz' || $r === 'www.seznam.cz' || $r === 'seznam.cz') return ['seznam', ''];
  if ($je('bing.com') || $je('duckduckgo.com') || $je('ecosia.org') || $je('search.yahoo.com') || $je('search.brave.com') || $je('startpage.com')) return ['hledani', $r];
  if ($r !== '') return ['jiny', $r];
  if ($us !== '') return ['jiny', $us . ($kam !== '' ? ' / ' . $kam : '')];
  if (preg_match('/FBAN|FBAV|FB_IAB|Instagram/', $ua)) return ['fb', ''];   // prohlížeč uvnitř aplikace Facebook / Instagram bez odkazujícího webu
  return ['primo', ''];
}

function wz_robot(string $ua): bool { return $ua === '' || (bool)preg_match('~(?<!cu)bot|crawl|spider|slurp|headless|lighthouse|facebookexternalhit|facebookcatalog|preview|monitor|curl|wget|python~i', $ua); }

/** Ochrana proti zahlcení: 300 zpráv za hodinu z jednoho prohlížeče, 20 000 za den celkem (oba weby dohromady). */
function wz_limit(PDO $pdo, string $o): bool {
  foreach ([[date('YmdH') . $o, 300], [date('Ymd') . 'celkem', 20000]] as [$kl, $max]) {
    $pdo->prepare('INSERT INTO web_limit (k, n) VALUES (?, 1) ON CONFLICT(k) DO UPDATE SET n = n + 1')->execute([$kl]);
    $st = $pdo->prepare('SELECT n FROM web_limit WHERE k = ?'); $st->execute([$kl]); if ((int)$st->fetchColumn() > $max) return false;
  }
  if (random_int(1, 200) === 1) $pdo->prepare('DELETE FROM web_limit WHERE k < ?')->execute([date('Ymd')]);
  return true;
}

/** Zpracuje zprávu z webu (navsteva.php). Vrací krátký výsledek (jen pro kontrolu). */
function wz_prijmi(PDO $pdo, array $v): string {
  $ua = (string)($_SERVER['HTTP_USER_AGENT'] ?? ''); if (wz_robot($ua)) return 'robot';
  wz_tabulky($pdo);
  $a = wz_text($v['a'] ?? '', 10); if (!in_array($a, ['navsteva', 'zajem', 'volani'], true)) return 'akce';
  $den = date('Y-m-d'); $o = wz_otisk($pdo);
  if (!wz_limit($pdo, $o)) return 'limit';
  $st = $pdo->prepare('SELECT id FROM web_navstevy WHERE den = ? AND otisk = ? ORDER BY posledni DESC, id DESC LIMIT 1'); $st->execute([$den, $o]);
  $posl = (int)$st->fetchColumn();
  if ($a !== 'navsteva') {
    if ($posl) $pdo->prepare($a === 'zajem' ? 'UPDATE web_navstevy SET zajem = 1 WHERE id = ?' : 'UPDATE web_navstevy SET zajem = 1, volani = 1 WHERE id = ?')->execute([$posl]);
    return $posl ? 'ok' : 'bez navstevy';
  }
  [$z, $kam] = wz_zdroj($v, $ua);
  if ($z === 'uvnitr') {   // další stránka téže návštěvy
    if ($posl) { $pdo->prepare('UPDATE web_navstevy SET stran = stran + 1, zajem = 1, posledni = ? WHERE id = ?')->execute([time(), $posl]); return 'ok'; }
    $z = 'nezjisteno';
  }
  $dz = ''; $dk = '';
  if ($z === 'primo' && !empty($v['p'])) {   // dřívější zdroj (jen se souhlasem s cookies)
    $p = json_decode(wz_text($v['p'], 500), true);
    if (is_array($p)) { [$dz, $dk] = wz_zdroj($p); if (!isset(WZ_ZDROJE[$dz]) || $dz === 'primo') $dz = $dk = ''; }
  }
  $vstup = wz_text(preg_replace('/[?#].*/s', '', is_string($v['u'] ?? null) ? $v['u'] : ''), 80);
  $pdo->prepare('INSERT INTO web_navstevy (den, otisk, zdroj, kampan, drive, drive_kampan, vstup, posledni) VALUES (?,?,?,?,?,?,?,?)
    ON CONFLICT(den, otisk, zdroj) DO UPDATE SET stran = stran + 1, posledni = excluded.posledni, kampan = CASE WHEN excluded.kampan <> \'\' THEN excluded.kampan ELSE kampan END')
    ->execute([$den, $o, $z, $kam, $dz, $dk, $vstup, time()]);
  return 'ok';
}

/** Zdroj, kterému patří dnešní poptávka z tohoto prohlížeče: poslední dnešní příchod odjinud, jinak dřívější zdroj, jinak přímo. */
function wz_zdroj_dnes(PDO $pdo): array {
  $st = $pdo->prepare('SELECT zdroj, kampan, drive, drive_kampan FROM web_navstevy WHERE den = ? AND otisk = ? ORDER BY posledni DESC, id DESC'); $st->execute([date('Y-m-d'), wz_otisk($pdo)]);
  $rr = $st->fetchAll(PDO::FETCH_ASSOC); if (!$rr) return ['nezjisteno', ''];
  foreach ($rr as $r) if ($r['zdroj'] === 'interni') return ['interni', ''];
  foreach ($rr as $r) if (!in_array($r['zdroj'], ['primo', 'nezjisteno', 'nase'], true)) return [$r['zdroj'], $r['kampan']];
  foreach ($rr as $r) if ($r['drive'] !== '') return [$r['drive'], $r['drive_kampan']];
  return [$rr[0]['zdroj'], $rr[0]['kampan']];
}

/** Druh formuláře podle předmětu a čísla; '' = nepočítat (poptávka zapsaná prodejcem, číslo P …/rok). */
function wz_druh(string $predmet, string $cislo): string {
  if (preg_match('~^P\s*\d+/~', $cislo)) return '';
  if (preg_match('/předběžný kontakt|kontakt před/iu', $predmet)) return 'kontakt';
  if (preg_match('/servisu oken/iu', $predmet)) return 'okna';
  if (preg_match('/servis|reklamac|závad|prohlídk|klíč|záruk|doporuč|nouzov/iu', $predmet)) return 'ostatni';
  return 'dvere';
}

/** Volá lib/start.php u odeslat.php: po dokončení požadavku k nově uložené poptávce zapíše, odkud zákazník přišel. Samotné odeslání nijak neovlivní. */
function wz_hlidej_poptavku(string $data): void {
  if (PHP_SAPI === 'cli' || ($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST' || basename((string)($_SERVER['SCRIPT_NAME'] ?? '')) !== 'odeslat.php') return;
  if (($_POST['typ'] ?? '') !== 'poptavka' || is_file($data . '/web-zdroje-vypnuto')) return;
  $od = date('Y-m-d H:i:s');
  register_shutdown_function(function () use ($od) {
    try {
      $pdo = db(); wz_tabulky($pdo);
      $st = $pdo->prepare("SELECT id, cislo, predmet FROM zadosti WHERE typ = 'poptavka' AND ip = ? AND vytvoreno >= ? AND id NOT IN (SELECT zadost_id FROM web_poptavky) ORDER BY id DESC LIMIT 1");
      $st->execute([klient_ip(), $od]); $r = $st->fetch(PDO::FETCH_ASSOC); if (!$r) return;
      $druh = wz_druh((string)$r['predmet'], (string)$r['cislo']); if ($druh === '') return;
      [$z, $kam] = wz_zdroj_dnes($pdo);
      if ($z !== 'interni') $pdo->prepare('INSERT OR IGNORE INTO web_poptavky (zadost_id, den, zdroj, kampan, druh) VALUES (?,?,?,?,?)')->execute([(int)$r['id'], date('Y-m-d'), $z, $kam, $druh]);
    } catch (Throwable $e) { error_log('web-zdroje: ' . $e->getMessage()); }
  });
}

/** Návštěvy z tohoto zařízení se dnes nepočítají (přihlášený zaměstnanec otevřel přehled). */
function wz_oznac_interni(PDO $pdo): void {
  $pdo->prepare("INSERT OR IGNORE INTO web_navstevy (den, otisk, zdroj, posledni) VALUES (?, ?, 'interni', ?)")->execute([date('Y-m-d'), wz_otisk($pdo), time()]);
}

// ── data pro přehled ──
function wz_kontakt(array $d, string $email): array {
  $t = preg_replace('/\D/', '', is_scalar($d['telefon'] ?? null) ? (string)$d['telefon'] : '');
  $e = mb_strtolower(trim($email !== '' ? $email : (is_scalar($d['email'] ?? null) ? (string)$d['email'] : '')));
  return array_values(array_filter([strlen($t) >= 9 ? 't' . substr($t, -9) : '', strpos($e, '@') ? 'e' . $e : '']));
}
function wz_prehled(PDO $pdo, string $od, string $do): array {
  $rad = []; $prazdny = ['navstevy' => 0, 'zajem' => 0, 'volani' => 0, 'poptavky' => 0, 'objednavky' => 0, 'cena' => 0.0]; $kampane = [];
  $int = "(den, otisk) NOT IN (SELECT den, otisk FROM web_navstevy WHERE zdroj = 'interni')";
  $st = $pdo->prepare("SELECT zdroj, kampan, COUNT(*) n, SUM(zajem) z, SUM(volani) v FROM web_navstevy WHERE den BETWEEN ? AND ? AND $int GROUP BY zdroj, kampan"); $st->execute([$od, $do]);
  foreach ($st as $r) {
    $rad[$r['zdroj']] ??= $prazdny; $rad[$r['zdroj']]['navstevy'] += (int)$r['n']; $rad[$r['zdroj']]['zajem'] += (int)$r['z']; $rad[$r['zdroj']]['volani'] += (int)$r['v'];
    if ($r['kampan'] !== '') $kampane[$r['zdroj'] . '|' . $r['kampan']] = ['zdroj' => $r['zdroj'], 'kampan' => $r['kampan'], 'navstevy' => (int)$r['n'], 'zajem' => (int)$r['z'], 'volani' => (int)$r['v'], 'poptavky' => 0];
  }
  // objednávka patří poslední předchozí poptávce se stejným telefonem nebo e-mailem (do 180 dnů)
  $pop = $pdo->query("SELECT p.*, z.vytvoreno, z.cislo, z.predmet, z.email, z.data_json FROM web_poptavky p JOIN zadosti z ON z.id = p.zadost_id ORDER BY z.vytvoreno")->fetchAll(PDO::FETCH_ASSOC);
  $podle = [];
  foreach ($pop as $i => $p) { $pop[$i]['objednavka'] = ''; if (!in_array($p['druh'], ['dvere', 'kontakt'], true)) continue;
    $d = json_decode((string)$p['data_json'], true); foreach (wz_kontakt(is_array($d) ? $d : [], (string)$p['email']) as $k) $podle[$k][] = $i; }
  if ($podle) foreach ($pdo->query("SELECT cislo, vytvoreno, email, data_json FROM zadosti WHERE typ = 'objednavka_interni' AND COALESCE(stav, '') <> 'storno' ORDER BY vytvoreno") as $ob) {
    $d = json_decode((string)$ob['data_json'], true); $nej = -1;
    foreach (wz_kontakt(is_array($d) ? $d : [], (string)$ob['email']) as $k) foreach ($podle[$k] ?? [] as $i)
      if ($pop[$i]['vytvoreno'] <= $ob['vytvoreno'] && strtotime($ob['vytvoreno']) - strtotime($pop[$i]['vytvoreno']) <= 180 * 86400
        && ($nej < 0 || [$pop[$i]['druh'] === 'dvere', $i] > [$pop[$nej]['druh'] === 'dvere', $nej])) $nej = $i;   // dokončená poptávka má přednost před pouhým kontaktem
    if ($nej >= 0) $pop[$nej]['objednavka'] = trim($pop[$nej]['objednavka'] . ' ' . ($ob['cislo'] ?: '?'));
  }
  $pop = array_values(array_filter($pop, fn($p) => $p['den'] >= $od && $p['den'] <= $do));
  foreach ($pop as $p) {
    $rad[$p['zdroj']] ??= $prazdny; $nObj = $p['objednavka'] === '' ? 0 : count(explode(' ', $p['objednavka']));
    $rad[$p['zdroj']]['objednavky'] += $nObj;
    if (!in_array($p['druh'], ['dvere', 'okna'], true)) continue;
    $rad[$p['zdroj']]['poptavky']++; $kk = $p['zdroj'] . '|' . $p['kampan']; if (isset($kampane[$kk])) $kampane[$kk]['poptavky']++;
  }
  // cena reklamy: poměrná část podle dnů, které spadají do zobrazeného období (nejdřív od začátku měření – dřívější reklama nemá s čím se porovnat)
  $zac = (string)$pdo->query("SELECT MIN(den) FROM web_navstevy WHERE zdroj <> 'interni'")->fetchColumn();
  $nak = $pdo->query('SELECT * FROM web_naklady ORDER BY od DESC, id DESC')->fetchAll(PDO::FETCH_ASSOC);
  $dnu = fn(string $a, string $b) => (int)round((strtotime($b . ' 12:00') - strtotime($a . ' 12:00')) / 86400) + 1;
  foreach ($nak as $n) { $a = max($od, $n['od'], $zac !== '' ? $zac : '9999'); $b = min($do, $n['do']); if ($a > $b) continue;
    $rad[$n['kanal']] ??= $prazdny; $rad[$n['kanal']]['cena'] += $n['castka'] * $dnu($a, $b) / $dnu($n['od'], $n['do']); }
  uasort($rad, fn($x, $y) => [$y['objednavky'], $y['poptavky'], $y['navstevy'], $y['cena']] <=> [$x['objednavky'], $x['poptavky'], $x['navstevy'], $x['cena']]);
  uasort($kampane, fn($x, $y) => $y['navstevy'] <=> $x['navstevy']);
  $st = $pdo->prepare("SELECT vstup, COUNT(*) n FROM web_navstevy WHERE den BETWEEN ? AND ? AND zdroj <> 'interni' AND $int GROUP BY vstup ORDER BY n DESC LIMIT 10"); $st->execute([$od, $do]);
  return ['radky' => $rad, 'kampane' => array_slice($kampane, 0, 30), 'poptavky' => array_reverse($pop), 'naklady' => $nak, 'vstupy' => $st->fetchAll(PDO::FETCH_ASSOC),
    'od' => $zac];
}

/** Uložení / smazání ceny reklamy (jen administrátor). Vrací text chyby, nebo '' když je hotovo. */
function wz_naklady_uloz(PDO $pdo, array $v, string $kdo): string {
  if (isset($v['smazat'])) { $pdo->prepare('DELETE FROM web_naklady WHERE id = ?')->execute([(int)$v['smazat']]); return ''; }
  $k = wz_text($v['kanal'] ?? '', 20); $od = wz_text($v['od'] ?? '', 10); $do = wz_text($v['do'] ?? '', 10);
  $c = str_replace(',', '.', preg_replace('/[^\d,.]/', '', wz_text($v['castka'] ?? '', 20)));
  $dat = fn($x) => ($t = DateTime::createFromFormat('!Y-m-d', $x)) && $t->format('Y-m-d') === $x;
  if (!isset(WZ_REKLAMY[$k]) || !$dat($od) || !$dat($do) || $od > $do) return 'Zkontrolujte prosím datum od a do.';
  if (!is_numeric($c) || (float)$c <= 0) return 'Zadejte prosím částku v Kč.';
  $pdo->prepare('INSERT INTO web_naklady (kanal, od, do, castka, kdo) VALUES (?,?,?,?,?)')->execute([$k, $od, $do, (float)$c, $kdo]);
  return '';
}

/** Oddíl „Odkud lidé přicházejí na web“ na stránce statistika-aplikace.php. */
function wz_oddil(PDO $pdo, bool $admin, string $kdo): void {
  wz_tabulky($pdo); wz_oznac_interni($pdo); $chyba = '';
  if ($admin && ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST' && isset($_POST['wz'])) $chyba = wz_naklady_uloz($pdo, $_POST, $kdo);
  $h = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); $kc = fn($n) => number_format($n, 0, ',', "\u{a0}") . "\u{a0}Kč"; $dm = fn($d) => date('j. n. Y', strtotime($d));
  $OBD = ['7' => '7 dní', '30' => '30 dní', '90' => '90 dní', 'vse' => 'Od začátku']; $obd = isset($OBD[$_GET['obdobi'] ?? '']) ? (string)$_GET['obdobi'] : '30';
  $do = date('Y-m-d'); $od = $obd === 'vse' ? '2026-12-01' : date('Y-m-d', strtotime('-' . ((int)$obd - 1) . ' days'));
  $p = wz_prehled($pdo, $od, $do); $R = $p['radky']; $celk = array_sum(array_column($R, 'navstevy'));
  $qs = isset($_GET['prodejce']) ? '&amp;prodejce' : '';
  $DR = ['dvere' => 'Poptávka', 'okna' => 'Servis oken', 'kontakt' => 'Jen kontakt (poptávku nedokončil)', 'ostatni' => 'Servis, klíče a ostatní'];
  ?>
<style>.wz-ob{display:flex;gap:.4rem;flex-wrap:wrap;margin:.6rem 0 .8rem}.wz-ob a{padding:.35rem .8rem;border-radius:99px;background:#e6ebf3;color:#1b2430;text-decoration:none;font-size:.9rem}.wz-ob a.on{background:#1f5fbf;color:#fff}
.wz-pozor{background:#fff7e6;border:1px solid #f3d08a;border-radius:10px;padding:.7rem .9rem;margin:.8rem 0;font-size:.92rem}.wz-pozor code{overflow-wrap:anywhere;user-select:all}
.wz-f{display:flex;flex-wrap:wrap;gap:.6rem;align-items:flex-end;background:#fff;border:1px solid #dfe6e1;border-radius:12px;padding:.8rem .9rem;margin-bottom:.6rem}.wz-f label{font-size:.82rem;color:#5b6b62}.wz-f input,.wz-f select{display:block;font:inherit;padding:.45rem .5rem;border:1px solid #c5cfdd;border-radius:8px;margin-top:.2rem;max-width:100%}.wz-f button{font:600 .95rem system-ui,sans-serif;background:#16a34a;color:#fff;border:0;border-radius:8px;padding:.6rem 1rem;cursor:pointer}
.wz-t th,.wz-t td{white-space:normal;padding-left:.45rem;padding-right:.45rem}.wz-t td:first-child{min-width:11rem}.wz-t a{color:#c2410c}.wz-t tr.rek td:first-child{font-weight:600}.wz-x{background:none;border:0;color:#9b1c1c;text-decoration:underline;cursor:pointer;font:inherit;padding:0}</style>
<h2 id="web">🧭 Odkud lidé přicházejí na bezpecne-dvere.cz</h2>
<p class="sub"><?= $p['od'] ? 'Měří se od ' . $h($dm($p['od'])) . '.' : 'Zatím nepřišla žádná měřená návštěva.' ?> Jedna návštěva = jeden člověk za den z jednoho zdroje. Naše vlastní zařízení se nepočítají, když na nich otevřete tuto stránku; natrvalo je vyřadí <a href="https://bezpecne-dvere.cz/?nemerit=1" target="_blank" rel="noopener">tento odkaz</a> (otevřít jednou na každém našem telefonu a počítači).</p>
<div class="wz-ob"><?php foreach ($OBD as $k => $t): ?><a class="<?= (string)$k === $obd ? 'on' : '' ?>" href="?obdobi=<?= $k . $qs ?>#web"><?= $h($t) ?></a><?php endforeach; ?></div>
<?php if ($chyba !== ''): ?><p class="wz-pozor"><?= $h($chyba) ?></p><?php endif; ?>
<div class="tw"><table class="wz-t"><tr><th>Zdroj</th><th>Návštěvy</th><th>Zaujalo je to</th><th>Klikli na telefon / WhatsApp</th><th>Poptávky</th><th>Objednávky</th><th>Cena reklamy</th><th>Kč za návštěvu</th><th>Kč za poptávku</th></tr>
<?php if (!$R): ?><tr><td colspan="9">V tomto období nejsou žádná data.</td></tr><?php endif; foreach ($R as $k => $r): ?>
<tr class="<?= isset(WZ_REKLAMY[$k]) ? 'rek' : '' ?>"><td><?= $h(WZ_ZDROJE[$k] ?? $k) ?></td><td><?= $r['navstevy'] ?></td><td><?= $r['navstevy'] ? $r['zajem'] . ' (' . round(100 * $r['zajem'] / $r['navstevy']) . ' %)' : '–' ?></td><td><?= $r['volani'] ?></td><td><?= $r['poptavky'] ?></td><td><?= $r['objednavky'] ?></td>
<td><?= $r['cena'] > 0 ? $kc($r['cena']) : '–' ?></td><td><?= $r['cena'] > 0 && $r['navstevy'] ? $kc($r['cena'] / $r['navstevy']) : '–' ?></td><td><?= $r['cena'] > 0 && $r['poptavky'] ? $kc($r['cena'] / $r['poptavky']) : '–' ?></td></tr>
<?php endforeach; ?></table></div>
<p class="sub" style="margin-top:.5rem">„Zaujalo je to“ = prošli víc než jednu stránku, zůstali aspoň 30 sekund, nebo klikli na telefon. Poptávky jsou jen na dveře, zámky a servis oken. Objednávka se pozná podle stejného telefonu nebo e-mailu jako v poptávce.<?= $celk < 300 ? ' Zatím je tu málo návštěv (' . $celk . '), na závěr o reklamě si počkejte.' : '' ?></p>
<?php if (!empty($R['fb']['navstevy']) || (!empty($R['fb-placena']['cena']) && empty($R['fb-placena']['navstevy']))): ?>
<div class="wz-pozor"><b>Facebook „bez označení“</b> může být reklama i obyčejný příspěvek, web to sám nepozná. Aby se reklama počítala zvlášť, vložte u každé reklamy ve Správci reklam (úprava reklamy → Sledování → Parametry URL) tento text:<br><code>utm_source=facebook&amp;utm_medium=placena&amp;utm_campaign={{campaign.name}}</code></div>
<?php endif; ?>
<?php if ($p['kampane']): ?><h2>📣 Podle kampaně nebo webu</h2>
<div class="tw"><table class="wz-t"><tr><th>Kampaň / web</th><th>Zdroj</th><th>Návštěvy</th><th>Zaujalo je to</th><th>Telefon</th><th>Poptávky</th></tr><?php foreach ($p['kampane'] as $r): ?>
<tr><td><?= $h($r['kampan']) ?></td><td><?= $h(WZ_ZDROJE[$r['zdroj']] ?? $r['zdroj']) ?></td><td><?= $r['navstevy'] ?></td><td><?= $r['zajem'] ?></td><td><?= $r['volani'] ?></td><td><?= $r['poptavky'] ?></td></tr><?php endforeach; ?></table></div><?php endif; ?>
<?php if ($p['poptavky']): ?><h2>✉️ Odkud přišly poptávky</h2>
<div class="tw"><table class="wz-t"><tr><th>Poptávka</th><th>Den</th><th>Druh</th><th>Zdroj</th><th>Objednávka</th></tr><?php foreach (array_slice($p['poptavky'], 0, 50) as $r): ?>
<tr><td><a href="kartoteka.php?id=<?= (int)$r['zadost_id'] ?>"><?= $h($r['predmet']) ?></a></td><td><?= $h($dm($r['den'])) ?></td><td><?= $h($DR[$r['druh']] ?? $r['druh']) ?></td><td><?= $h((WZ_ZDROJE[$r['zdroj']] ?? $r['zdroj']) . ($r['kampan'] !== '' ? ' – ' . $r['kampan'] : '')) ?></td><td><?= $h($r['objednavka'] ?: '–') ?></td></tr><?php endforeach; ?></table></div><?php endif; ?>
<?php if ($p['vstupy']): ?><h2>🚪 Na kterou stránku přišli nejdřív</h2>
<div class="tw"><table><tr><th>Stránka</th><th>Návštěvy</th></tr><?php foreach ($p['vstupy'] as $r): ?><tr><td><?= $h($r['vstup'] === '/' || $r['vstup'] === '/index.html' ? 'Úvodní stránka' : $r['vstup']) ?></td><td><?= (int)$r['n'] ?></td></tr><?php endforeach; ?></table></div><?php endif; ?>
<?php if ($admin): ?><h2>💰 Kolik reklama stála</h2>
<form class="wz-f" method="post" action="?obdobi=<?= $h($obd) . $qs ?>#web"><input type="hidden" name="wz" value="1">
<label>Kde<select name="kanal"><?php foreach (WZ_REKLAMY as $k => $t): ?><option value="<?= $k ?>"><?= $h($t) ?></option><?php endforeach; ?></select></label>
<label>Od<input type="date" name="od" required value="<?= date('Y-m-01') ?>"></label><label>Do<input type="date" name="do" required value="<?= date('Y-m-d') ?>"></label>
<label>Utraceno (Kč)<input name="castka" inputmode="decimal" required size="9"></label><button type="submit">Uložit</button></form>
<?php if ($p['naklady']): ?><div class="tw"><table><tr><th>Kde</th><th>Od</th><th>Do</th><th>Utraceno</th><th></th></tr><?php foreach ($p['naklady'] as $r): ?>
<tr><td><?= $h(WZ_REKLAMY[$r['kanal']] ?? $r['kanal']) ?></td><td><?= $h($dm($r['od'])) ?></td><td><?= $h($dm($r['do'])) ?></td><td><?= $kc($r['castka']) ?></td><td><form method="post" action="?obdobi=<?= $h($obd) . $qs ?>#web" onsubmit="return confirm('Smazat tento řádek?')"><input type="hidden" name="wz" value="1"><button class="wz-x" name="smazat" value="<?= (int)$r['id'] ?>">smazat</button></form></td></tr><?php endforeach; ?></table></div><?php endif; ?>
<p class="sub" style="margin-top:.5rem">Částku opište ze Správce reklam. Když období zasahuje do přehledu jen zčásti, započítá se poměrná část podle dnů. Dny před začátkem měření se do ceny nepočítají.</p><?php endif;
}
