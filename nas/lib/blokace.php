<?php
// Blokace ceny před zdražením + kupon 500 Kč (28. 12. 2026, Zdeněk: „Dodělat a spustit“). Web zablokuj-cenu.html, API blokace-api.php, přehled blokace.php.
// – Přihlášení do 31. 12. 2026 včetně, 1× na e-mail. Cena vybraného modelu i kupon platí pro objednávky potvrzené do 31. 1. 2027.
// – Blokace platí po potvrzení e-mailu (jde potvrdit i v lednu, rozhoduje den přihlášení). Nesčítá se s jinou slevou, dárkový poukaz ano.
// – V objednávce (poukaz-objednavka.php → blok_po_*) web sám spočítá slevu: (dnešní cena modelu − blokovaná cena, nejmíň 0) + kupon 500 Kč.
//   Na jiný model dveří do bytu platí jen kupon 500 Kč.
// – Jedno připomenutí od 24. 1. 2027 (terminy-pripominky.php → blok_pripomen). Neuplatněné záznamy se 6 měsíců po konci platnosti samy smažou (kromě souhlasu s novinkami).
// Nastavení jde přepsat v /data/blokace-nastaveni.json (od, do, plati_do, pripomenout_od, test_klic, limit_ip_den, limit_den). Testovací klíč je jen tam, tenhle soubor je i ve veřejném repozitáři webu.

const BLOK_STAVY = ['neovereno' => 'Čeká na potvrzení e-mailu', 'platny' => 'Platná', 'uplatneno' => 'Uplatněno', 'propadly' => 'Propadlá', 'zruseno' => 'Zrušeno'];
const BLOK_MODELY = ['premium60' => ['PREMIUM 60', 38890], 'extreme54' => ['EXTREME 54', 31890]];
const BLOK_KDY = ['leden' => 'V lednu', 'jaro' => 'Během jara', 'rozhlizim' => 'Zatím se rozhlížím'];
const BLOK_KUPON = 500;

function blok_nast(array $cfg, string $DATA): array {
  $j = is_file($DATA . '/blokace-nastaveni.json') ? json_decode((string)@file_get_contents($DATA . '/blokace-nastaveni.json'), true) : null;
  return (is_array($j) ? $j : []) + ['od' => '2026-12-28 00:00:00', 'do' => '2026-12-31 23:59:59', 'plati_do' => '2027-01-31', 'pripomenout_od' => '2027-01-24',
    'test_klic' => '', 'limit_ip_den' => 5, 'limit_den' => 300, 'web' => rtrim((string)($cfg['web_url'] ?? 'https://bezpecne-dvere.cz'), '/')];
}
function blok_bezi(array $n, ?int $t = null): bool { $t = $t ?? time(); return $t >= strtotime($n['od']) && $t <= strtotime($n['do']); }
function blok_kc($n): string { return number_format((float)$n, 0, ',', ' ') . ' Kč'; }
function blok_datum($s): string { return $s ? date('j. n. Y', strtotime((string)$s)) : ''; }

function blok_init(PDO $pdo): void {
  $pdo->exec("CREATE TABLE IF NOT EXISTS blokace_ceny (
    id INTEGER PRIMARY KEY AUTOINCREMENT, vytvoreno TEXT NOT NULL, rok INTEGER NOT NULL, poradi INTEGER NOT NULL, cislo TEXT NOT NULL UNIQUE,
    kod TEXT NOT NULL UNIQUE, token TEXT NOT NULL UNIQUE, token_potvrzeni TEXT NOT NULL UNIQUE,
    model TEXT NOT NULL, cena INTEGER NOT NULL, kupon INTEGER NOT NULL, jmeno TEXT, prijmeni TEXT, email TEXT NOT NULL, email_norm TEXT NOT NULL,
    mesto TEXT, telefon TEXT, kdy TEXT, stav TEXT NOT NULL DEFAULT 'neovereno', platnost_do TEXT NOT NULL, potvrzeno_dne TEXT, mail_dne TEXT, pripomenuto_dne TEXT, kontakt_dne TEXT,
    uplatneno_dne TEXT, uplatneno_obj TEXT, uplatneno_kdo TEXT, uplatneno_kc INTEGER,
    souhlas_podminky TEXT, souhlas_novinky INTEGER NOT NULL DEFAULT 0, souhlas_text TEXT, zdroj TEXT, ip TEXT, test INTEGER NOT NULL DEFAULT 0, historie TEXT, poznamka TEXT)");
  $pdo->exec('CREATE UNIQUE INDEX IF NOT EXISTS blokace_email ON blokace_ceny(email_norm) WHERE test = 0');
}
function blok_hist(PDO $pdo, int $id, string $text): void {
  $pdo->prepare("UPDATE blokace_ceny SET historie = COALESCE(historie,'') || ? WHERE id = ?")->execute([date('j. n. Y H:i') . ' – ' . $text . "\n", $id]);
}
function blok_email_norm(string $e): string {   // stejné pravidlo jako u Kola slev: bez +přípony, u Gmailu bez teček
  $e = strtolower(trim($e)); if (!str_contains($e, '@')) return $e;
  [$u, $d] = explode('@', $e, 2); $u = explode('+', $u, 2)[0];
  if ($d === 'googlemail.com') $d = 'gmail.com';
  if ($d === 'gmail.com') $u = str_replace('.', '', $u);
  return $u . '@' . $d;
}
function blok_tel(string $s): string { $d = preg_replace('/\D/', '', $s); return strlen($d) >= 9 ? substr($d, -9) : ''; }
function blok_nacti(PDO $pdo, string $sl, $v): ?array {
  blok_init($pdo);
  if (!in_array($sl, ['id', 'token', 'token_potvrzeni', 'kod', 'cislo', 'email_norm'], true)) return null;
  $st = $pdo->prepare("SELECT * FROM blokace_ceny WHERE $sl=?" . ($sl === 'email_norm' ? ' AND test=0' : '')); $st->execute([$v]);
  return $st->fetch(PDO::FETCH_ASSOC) ?: null;
}
function blok_udrzba(PDO $pdo): void {
  blok_init($pdo);
  foreach ($pdo->query("SELECT id FROM blokace_ceny WHERE stav IN ('neovereno','platny') AND platnost_do < " . $pdo->quote(date('Y-m-d')))->fetchAll(PDO::FETCH_COLUMN) as $id) {
    $pdo->prepare("UPDATE blokace_ceny SET stav='propadly' WHERE id=?")->execute([$id]); blok_hist($pdo, (int)$id, 'propadla – uplynula platnost');
  }
  $pdo->prepare("DELETE FROM blokace_ceny WHERE stav<>'uplatneno' AND souhlas_novinky=0 AND platnost_do < ?")->execute([date('Y-m-d', strtotime('-6 months'))]);   // slíbeno na webu
}

// Kontrola údajů z formuláře na webu. Vrací [data, chyba].
function blok_validuj(array $in): array {
  $t = fn($k, $max) => is_scalar($in[$k] ?? '') ? mb_substr(trim(preg_replace('/\s+/u', ' ', (string)($in[$k] ?? ''))), 0, $max) : '';
  $d = ['model' => $t('model', 20), 'jmeno' => $t('jmeno', 60), 'prijmeni' => $t('prijmeni', 60), 'email' => strtolower($t('email', 120)), 'mesto' => $t('mesto', 80), 'telefon' => $t('telefon', 30), 'kdy' => $t('kdy', 20)];
  if (!isset(BLOK_MODELY[$d['model']])) return [null, 'Vyber prosím dveře.'];
  if ($d['jmeno'] === '' || $d['prijmeni'] === '') return [null, 'Vyplň prosím jméno a příjmení, kupon je na jméno.'];
  if (!filter_var($d['email'], FILTER_VALIDATE_EMAIL)) return [null, 'Zkontroluj prosím e-mail, kupon přijde tam.'];
  if ($d['mesto'] === '') return [null, 'Vyplň prosím město.'];
  if ($d['telefon'] !== '' && blok_tel($d['telefon']) === '') return [null, 'Zkontroluj prosím telefon, nebo ho nech prázdný.'];
  if (!isset(BLOK_KDY[$d['kdy']])) return [null, 'Vyber prosím, kdy dveře plánuješ.'];
  return [$d, ''];
}
function blok_novy_kod(PDO $pdo): string {
  for ($i = 0; $i < 20; $i++) {
    $k = pk_kod(); $volny = true;
    foreach (['blokace_ceny', 'poukazy', 'kolo_toceni'] as $tab) { try { $s = $pdo->prepare("SELECT 1 FROM $tab WHERE kod=?"); $s->execute([$k]); if ($s->fetchColumn()) $volny = false; } catch (Throwable $e) {} }
    if ($volny) return $k;
  }
  throw new RuntimeException('kod');
}
function blok_vytvor(PDO $pdo, array $n, array $d, array $souhlas, bool $test, string $ip): array {
  blok_init($pdo); $rok = (int)date('Y');
  for ($pokus = 0; ; $pokus++) {
    try {
      $pdo->exec('BEGIN IMMEDIATE');
      $poradi = (int)$pdo->query('SELECT COALESCE(MAX(poradi),0) FROM blokace_ceny WHERE rok=' . $rok)->fetchColumn() + 1;
      $r = $d + ['vytvoreno' => date('Y-m-d H:i:s'), 'rok' => $rok, 'poradi' => $poradi, 'cislo' => 'BC ' . $poradi . '/' . $rok . ($test ? ' TEST' : ''),
        'kod' => blok_novy_kod($pdo), 'token' => bin2hex(random_bytes(16)), 'token_potvrzeni' => bin2hex(random_bytes(16)), 'cena' => BLOK_MODELY[$d['model']][1], 'kupon' => BLOK_KUPON,
        'email_norm' => blok_email_norm($d['email']), 'stav' => 'neovereno', 'platnost_do' => $n['plati_do'],
        'souhlas_podminky' => date('Y-m-d H:i:s') . ' · ' . mb_substr((string)($souhlas['podminky'] ?? ''), 0, 400), 'souhlas_novinky' => !empty($souhlas['novinky']) ? 1 : 0,
        'souhlas_text' => !empty($souhlas['novinky']) ? date('Y-m-d H:i:s') . ' · ' . mb_substr((string)($souhlas['novinky_text'] ?? ''), 0, 400) : null,
        'zdroj' => mb_substr((string)($souhlas['zdroj'] ?? ''), 0, 60), 'ip' => $ip, 'test' => $test ? 1 : 0];
      $k = array_keys($r);
      $pdo->prepare('INSERT INTO blokace_ceny (' . implode(',', $k) . ') VALUES (' . implode(',', array_fill(0, count($k), '?')) . ')')->execute(array_values($r));
      $id = (int)$pdo->lastInsertId(); $pdo->exec('COMMIT');
      blok_hist($pdo, $id, 'přihlášeno na webu' . ($test ? ' (TEST)' : '') . ($r['souhlas_novinky'] ? ', souhlas s novinkami ANO' : ', bez souhlasu s novinkami'));
      return blok_nacti($pdo, 'id', $id);
    } catch (Throwable $e) { try { $pdo->exec('ROLLBACK'); } catch (Throwable $x) {} if ($pokus >= 4) throw $e; usleep(150000); }
  }
}

function blok_nazev(array $r): string { return BLOK_MODELY[$r['model']][0] ?? $r['model']; }
function blok_url(array $n, array $r): string { return $n['web'] . '/zablokuj-cenu.html?t=' . $r['token']; }
function blok_url_potvrdit(array $r, array $cfg): string { return rtrim((string)($cfg['formulare_url'] ?? 'https://formulare.dvere.app'), '/') . '/blokace-api.php?akce=potvrdit&p=' . $r['token_potvrzeni']; }
function blok_tlacitko(string $url, string $text): string {
  return '<p style="margin:16px 0"><a href="' . htmlspecialchars($url, ENT_QUOTES, 'UTF-8') . '" style="display:inline-block;background:#c2410c;color:#ffffff;text-decoration:none;font-weight:bold;font-size:16px;padding:13px 24px;border-radius:9px">' . htmlspecialchars($text, ENT_QUOTES, 'UTF-8') . '</a></p>';
}
function blok_kupon_html(array $r): string {
  $h = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8');
  $b = fn($a, $v) => '<td width="50%" valign="top" style="padding:8px 14px;font-size:14px;color:#4d6156">' . $h($a) . '<br><b style="font-size:20px;color:#123d27">' . $h($v) . '</b></td>';
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:2px dashed #123d27;border-radius:12px;background:#f3f7f4;margin:6px 0 16px">'
    . '<tr>' . $b('Tvoje cena ' . blok_nazev($r), blok_kc($r['cena'])) . $b('S kuponem ' . blok_kc($r['kupon']), blok_kc($r['cena'] - $r['kupon'])) . '</tr>'
    . '<tr>' . $b('Kód kuponu', $r['kod']) . $b('Platí do', blok_datum($r['platnost_do'])) . '</tr>'
    . '<tr><td colspan="2" style="padding:4px 14px 12px;font-size:14px;color:#4d6156">Na jméno ' . $h($r['jmeno'] . ' ' . $r['prijmeni']) . ', číslo ' . $h($r['cislo']) . '</td></tr></table>';
}
function blok_p(string $t): string { return '<p style="margin:0 0 12px">' . preg_replace('~(https?://[^\s<]+)~u', '<a href="$1" style="color:#1d5fb8">$1</a>', nl2br(htmlspecialchars($t, ENT_QUOTES, 'UTF-8'))) . '</p>'; }
function blok_posli(PDO $pdo, array $cfg, string $DATA, array $r, string $predmet, array $casti, string $co): bool {   // části: text, nebo ['text' => …, 'html' => …]
  $telo = ''; $html = '';
  foreach ($casti as $c) { $telo .= (is_array($c) ? $c['text'] : $c) . "\n\n"; $html .= is_array($c) ? $c['html'] : blok_p($c); }
  $ok = posli_mail($cfg, $DATA, [$r['email']], [], (string)$cfg['from'], $predmet, rtrim($telo), [], $html);
  $pdo->prepare('UPDATE blokace_ceny SET mail_dne=? WHERE id=?')->execute([date('Y-m-d H:i:s'), $r['id']]);
  blok_hist($pdo, (int)$r['id'], $ok ? 'odeslán e-mail: ' . $co : 'e-mail (' . $co . ') se NEPODAŘILO odeslat');
  return $ok;
}
// 1. e-mail: potvrzení adresy
function blok_mail_potvrzeni(PDO $pdo, array $cfg, string $DATA, array $n, array $r): bool {
  $u = blok_url_potvrdit($r, $cfg);
  return blok_posli($pdo, $cfg, $DATA, $r, 'Potvrď e-mail a cena dveří je zablokovaná', ['Ahoj,',
    'ještě jeden klik a cenu dveří ' . blok_nazev($r) . ' ti držíme na ' . blok_kc($r['cena']) . ' do ' . blok_datum($r['platnost_do']) . '. Potvrď prosím, že je tenhle e-mail tvůj:',
    ['text' => $u, 'html' => blok_tlacitko($u, 'Potvrdit e-mail')],
    'Hned potom ti pošleme kód kuponu na ' . blok_kc($r['kupon']) . '. Blokace je zdarma a k ničemu tě nezavazuje.',
    'Jestli jsi formulář nevyplnil(a) ty, e-mail prostě ignoruj.'], 'potvrzení adresy');
}
// 2. e-mail: blokovaná cena + kód kuponu
function blok_mail_kupon(PDO $pdo, array $cfg, string $DATA, array $n, array $r): bool {
  $text = blok_nazev($r) . ': ' . blok_kc($r['cena']) . "\nS kuponem " . blok_kc($r['kupon']) . ': ' . blok_kc($r['cena'] - $r['kupon']) . "\nKód kuponu: {$r['kod']}\nNa jméno: {$r['jmeno']} {$r['prijmeni']}\nČíslo: {$r['cislo']}\nPlatí do: " . blok_datum($r['platnost_do']);
  $c = ['Ahoj,', 'cenu dveří ' . blok_nazev($r) . ' ti držíme na ' . blok_kc($r['cena']) . ' do ' . blok_datum($r['platnost_do']) . ', i když od ledna zdražujeme.', ['text' => $text, 'html' => blok_kupon_html($r)],
    'Jak to využít: do ' . blok_datum($r['platnost_do']) . ' nám potvrď objednávku. Montáž může být i později. Kód řekni v prodejně, do telefonu, nebo ho napiš do poznámky v poptávce.',
    ['text' => "Poptávka: {$n['web']}/poptavka-dvere.html?model={$r['model']}", 'html' => blok_tlacitko($n['web'] . '/poptavka-dvere.html?model=' . $r['model'], 'Poptat ' . blok_nazev($r))]];
  if (date('Y-m-d') < '2027-01-04') $c[] = 'Do 3. ledna máme zavřeno. Od pondělí 4. ledna jsme zpátky.';
  $c[] = 'Když si to rozmyslíš, nemusíš dělat nic. Týden před koncem ti pošleme jedno připomenutí.';
  $c[] = "Cena je pro základní provedení včetně 12 % DPH, montáže a odvozu starých dveří. Podmínky: {$n['web']}/zablokuj-cenu.html#podminky";
  return blok_posli($pdo, $cfg, $DATA, $r, 'Cena je tvoje do 31. ledna, v e-mailu máš i kupon 500 Kč', $c, 'cena a kupon');
}
// 3. jediné připomenutí (od 24. 1. 2027), volá terminy-pripominky.php
function blok_pripomen(PDO $pdo, array $cfg, string $DATA, bool $suchy, callable $log): void {
  $n = blok_nast($cfg, $DATA); if (date('Y-m-d') < $n['pripomenout_od'] || date('Y-m-d') > $n['plati_do']) return;
  blok_udrzba($pdo);
  foreach ($pdo->query("SELECT * FROM blokace_ceny WHERE stav='platny' AND test=0 AND pripomenuto_dne IS NULL ORDER BY id LIMIT 40")->fetchAll(PDO::FETCH_ASSOC) as $r) {
    $log('blokace ceny ' . $r['cislo'] . ': připomenutí konce platnosti' . ($suchy ? ' (jen výpis)' : '')); if ($suchy) continue;
    $pdo->prepare('UPDATE blokace_ceny SET pripomenuto_dne=? WHERE id=?')->execute([date('Y-m-d H:i:s'), $r['id']]);   // předem, ať nikdy neodejde dvakrát
    blok_posli($pdo, $cfg, $DATA, $r, 'Tvoje zablokovaná cena končí 31. ledna', ['Ahoj,',
      'jen připomínáme, že cena ' . blok_kc($r['cena']) . ' za dveře ' . blok_nazev($r) . ' a kupon na ' . blok_kc($r['kupon']) . ' ti platí do ' . blok_datum($r['platnost_do']) . '.',
      ['text' => 'Kód kuponu: ' . $r['kod'], 'html' => blok_kupon_html($r)],
      'Chceš je? Do ' . blok_datum($r['platnost_do']) . ' nám potvrď objednávku, montáž může být i později. Stačí odpovědět na tenhle e-mail nebo zavolat.',
      'Když ne, nemusíš dělat nic. Další připomenutí už neposíláme.'], 'připomenutí konce platnosti');
  }
}

function blok_verejne(array $r): array {   // pro stránku zablokuj-cenu.html?t=… (kód až po potvrzení)
  return ['cislo' => $r['cislo'], 'model' => $r['model'], 'nazev' => blok_nazev($r), 'cena' => (int)$r['cena'], 'kupon' => (int)$r['kupon'], 'stav' => $r['stav'], 'stav_text' => BLOK_STAVY[$r['stav']] ?? $r['stav'],
    'jmeno' => trim($r['jmeno'] . ' ' . $r['prijmeni']), 'platnost_text' => blok_datum($r['platnost_do']), 'test' => (int)$r['test'] === 1, 'kod' => $r['stav'] === 'neovereno' ? '' : $r['kod']];
}
function blok_poradi(array $r): int { return ['leden' => 0, 'jaro' => 2, 'rozhlizim' => 4][$r['kdy']] + ($r['telefon'] !== '' ? 0 : 1); }
function blok_dalsi_krok(array $r): string { return $r['kdy'] === 'rozhlizim' ? 'Připomenout' : ($r['kdy'] === 'leden' && $r['telefon'] !== '' ? 'Zavolat' : 'Napsat'); }

/* ── Napojení na objednávku (poukaz-objednavka.php) ── */
function blok_po_duvod(array $r): string {
  if ((int)$r['test'] === 1) return 'je testovací – nelze uplatnit';
  if ($r['stav'] === 'neovereno') return 'zákazník zatím nepotvrdil e-mail (odkaz v e-mailu, jde potvrdit i ručně v kartotéce → Blokace ceny)';
  if ($r['stav'] === 'uplatneno') return 'už byla uplatněna' . ($r['uplatneno_obj'] ? ' na objednávku ' . $r['uplatneno_obj'] : '') . ($r['uplatneno_dne'] ? ' (' . blok_datum($r['uplatneno_dne']) . ')' : '');
  if ($r['stav'] === 'zruseno') return 'je zrušená';
  if ($r['stav'] === 'propadly' || $r['platnost_do'] < date('Y-m-d')) return 'propadla – platila do ' . blok_datum($r['platnost_do']);
  return '';
}
function blok_po_sedi(array $r, string $email, string $tel): bool {
  $t = blok_tel($tel);
  return (filter_var(trim($email), FILTER_VALIDATE_EMAIL) && blok_email_norm($email) === $r['email_norm']) || ($t !== '' && $t === blok_tel((string)$r['telefon']));
}
// Stejný tvar jako po_info() v poukaz-objednavka.php; hodnotu v Kč dopočítá web z ceny zvoleného modelu (blok = [model, cena, kupon]).
function blok_po_info(array $r, bool $sKodem, string $email = '', string $tel = ''): array {
  $d = blok_po_duvod($r);
  $o = ['cislo' => $r['cislo'], 'druh' => 'blokace', 'nazev' => 'Blokace ceny', 'hodnota' => 0, 'blok' => ['model' => $r['model'], 'nazev' => blok_nazev($r), 'cena' => (int)$r['cena'], 'kupon' => (int)$r['kupon']],
    'platnost_do' => $r['platnost_do'], 'platnost_text' => blok_datum($r['platnost_do']), 'stav' => $r['stav'], 'stav_text' => BLOK_STAVY[$r['stav']] ?? $r['stav'], 'platny' => $d === '', 'duvod' => $d, 'kontakt_sedi' => blok_po_sedi($r, $email, $tel)];
  if ($sKodem) { $o['kod'] = $r['kod']; $o['jmeno'] = trim($r['jmeno'] . ' ' . $r['prijmeni']); }
  return $o;
}
function blok_po_kontakt(PDO $pdo, string $email, string $tel): array {
  blok_udrzba($pdo); $out = [];
  foreach ($pdo->query("SELECT * FROM blokace_ceny WHERE test=0 AND stav IN ('platny','neovereno') ORDER BY id DESC")->fetchAll(PDO::FETCH_ASSOC) as $r)
    if (blok_po_sedi($r, $email, $tel)) { $i = blok_po_info($r, false); unset($i['kontakt_sedi']); $out[] = $i; }
  return $out;
}
// Vrací [HTTP kód, odpověď]
function blok_po_uplatnit(PDO $pdo, array $r, string $obj, string $kod): array {
  $ch = fn(int $k, string $t) => [$k, ['ok' => false, 'chyba' => $t]];
  $st = $pdo->prepare("SELECT id, data_json, vytvoreno FROM zadosti WHERE cislo=? AND typ='objednavka_interni' ORDER BY id DESC LIMIT 1"); $st->execute([$obj]); $z = $st->fetch(PDO::FETCH_ASSOC);
  if (!$z || strtotime((string)$z['vytvoreno']) < time() - 6 * 3600) return $ch(404, 'objednávka ' . $obj . ' v kartotéce není (nebo je starší než 6 hodin)');
  $d = json_decode((string)$z['data_json'], true) ?: []; $k = is_array($d['kupon'] ?? null) ? $d['kupon'] : [];
  if (($k['cislo'] ?? '') !== $r['cislo']) return $ch(400, 'objednávka nemá tuto blokaci v datech');
  if ($r['stav'] === 'uplatneno' && $r['uplatneno_obj'] === $obj) return [200, ['ok' => true, 'uz' => true, 'poukaz' => blok_po_info($r, false)]];
  if (($duvod = blok_po_duvod($r)) !== '') return $ch(409, $r['cislo'] . ' ' . $duvod);
  $sedi = blok_po_sedi($r, (string)($d['email'] ?? ''), (string)($d['telefon'] ?? ''));
  if (!$sedi && (empty($k['potvrzeno']) || $kod === '')) return $ch(409, 'blokace je na jiné jméno (' . trim($r['jmeno'] . ' ' . $r['prijmeni']) . ') – e-mail ani telefon nesedí');
  $kc = max(0, (int)($k['hodnota'] ?? 0)); $kdo = mb_substr((string)($d['prodavac'] ?? 'web'), 0, 60) ?: 'web';
  $pdo->prepare("UPDATE blokace_ceny SET stav='uplatneno', uplatneno_dne=?, uplatneno_obj=?, uplatneno_kdo=?, uplatneno_kc=? WHERE id=?")->execute([date('Y-m-d'), $obj, $kdo, $kc, $r['id']]);
  blok_hist($pdo, (int)$r['id'], 'uplatněno v objednávce ' . $obj . ' (−' . blok_kc($kc) . ')' . ($sedi ? '' : ', kontakt nesouhlasil – prodejce potvrdil stejného zákazníka') . " [$kdo]");
  try { $pdo->prepare('INSERT INTO historie (zadost_id, cas, akce, popis) VALUES (?,?,?,?)')->execute([(int)$z['id'], date('Y-m-d H:i:s'), '🔒 blokace ceny ' . $r['cislo'] . ' uplatněna (−' . blok_kc($kc) . ')', 'odečteno v objednávce, řádek Sleva [' . $kdo . ']']); } catch (Throwable $e) { error_log('blokace historie: ' . $e->getMessage()); }
  return [200, ['ok' => true, 'poukaz' => blok_po_info(blok_nacti($pdo, 'id', (int)$r['id']), false)]];
}
