<?php
// Přijaté platby → podklad pro POHODU. Když z banky dorazí záloha k objednávce, platba za prodloužení záruky nebo za dárkový poukaz,
// pošle se interní e-mail (prodejci + obchod) s přehledem pro účetnictví a s přiloženým XML pro import do POHODY
// (Soubor → Datová komunikace → XML import/export). Kopie XML zůstává v /data/ucetnictvi/platby/.
//
// Doklady (podle příručky POHODA, agenda Vydané zálohové faktury):
//  • záloha k objednávce   → VYDANÁ ZÁLOHOVÁ FAKTURA (issuedAdvanceInvoice), VS = VS platby (= číslo objednávky), sazba z objednávky (12/21/PDP),
//                            KS 0308, úvodní text jako na ZF z POHODY. Po importu je rovnou v agendě Vydané zálohové faktury (účetní ji nepíše ručně).
//                            Po importu bankovního výpisu ji POHODA spáruje podle VS a – je-li v Globálním nastavení / Platby zapnuto –
//                            sama vytvoří daňový doklad k přijaté platbě (Interní doklady); konečná faktura pak zálohu odečte.
//                            Alternativa (jen daňový doklad k přijaté platbě, int:intDoc, BEZ zálohové faktury): $cfg['ucetnictvi']['zaloha_doklad'] = 'intdoc'.
//  • prodloužení záruky    → vydaná faktura (služba je zaplacená, plnění = den platby); sazba DPH z $cfg['ucetnictvi']['dph_zaruka'] (výchozí 21).
//  • dárkový poukaz        → vydaná zálohová faktura bez DPH (víceúčelový poukaz – DPH se řeší až při uplatnění); lze změnit v $cfg['ucetnictvi']['dph_poukaz'].
// Sazby a typy dokladů musí potvrdit účetní. Číslo dokladu přidělí POHODA podle své číselné řady (v XML se neposílá).
// Stejné XML půjde později poslat rovnou do POHODY přes mServer (HTTP POST) – stačí jiný způsob doručení, obsah se nemění.
// 30. 11. 2026 (Zdeněk): e-mail s XML chodí v kopii i účetní (uc_nastaveni email, kucerovadn@kksystem.cz) a i při ručním zaevidování
// zálohy v kartotéce – hotově i převodem (volá lib/zaloha-ucetni.php → zamek_zaloha_sleduj). U hotovosti XML bez účtu, v textu „přijato hotově“.
require_once __DIR__ . '/ucetnictvi.php';

function pp_nastaveni(array $cfg): array {
  // ks = konstantní symbol, úvod = úvodní text dokladu (jako na zálohových fakturách z POHODY, vzor ZF 260900090)
  return array_merge(['dph_zaruka' => '21', 'dph_poukaz' => 'none', 'ks' => '0308', 'uvod' => 'Účtujeme Vám zboží dle Vaší objednávky:',
    'zaloha_doklad' => 'zf', 'predkontace_zaloha' => '', 'cleneni_dph_zaloha' => ''], uc_nastaveni($cfg));
}
function pp_kc(float $n): string { return number_format($n, 2, ',', ' ') . ' Kč'; }
function pp_sazba_text(string $rate): string { return $rate === 'high' ? '21 %' : ($rate === 'low' ? '12 %' : 'bez DPH'); }
function pp_rate(string $rezim): string { return $rezim === '21' ? 'high' : ($rezim === 'pdp' || $rezim === 'none' || $rezim === '0' ? 'none' : 'low'); }

// Jeden doklad do XML (dataPack s jednou položkou). $h = hlavička, $pol = [[text, cena vč. DPH], ...], $rate = low|high|none
function pp_xml(array $UC, string $id, string $typ, array $h, array $pol, string $rate): string {
  $ns = ['dat' => 'data.xsd', 'inv' => 'invoice.xsd', 'typ' => 'type.xsd'];
  $x = '<?xml version="1.0" encoding="Windows-1250"?>' . "\n" . '<dat:dataPack id="' . uc_x($id) . '" ico="' . uc_x($UC['ico']) . '" application="Kartoteka Bezpecne dvere" version="2.0" note="Prijata platba z kartoteky"';
  foreach ($ns as $k => $v) $x .= ' xmlns:' . $k . '="http://www.stormware.cz/schema/version_2/' . $v . '"';
  $x .= ">\n" . '<dat:dataPackItem id="' . uc_x($id) . '" version="2.0"><inv:invoice version="2.0"><inv:invoiceHeader>'
    . '<inv:invoiceType>' . $typ . '</inv:invoiceType>' . uc_el('inv:symVar', $h['vs'], 20)
    . uc_el('inv:date', $h['datum']) . ($typ === 'issuedInvoice' ? uc_el('inv:dateTax', $h['datum']) : '') . uc_el('inv:dateAccounting', $h['datum']) . uc_el('inv:dateDue', $h['datum'])
    . uc_el('inv:text', $h['uvod'] ?? $h['text'], 240)
    . '<inv:partnerIdentity>' . uc_adresa_xml($h['partner']) . '</inv:partnerIdentity>'
    . uc_el('inv:numberOrder', $h['objednavka'] ?? '', 32) . uc_el('inv:symConst', $UC['ks'], 4)
    . uc_el('inv:intNote', 'Z kartotéky ' . date('j. n. Y H:i') . ' – ' . $h['pozn'] . (!empty($h['hotove']) ? ' Platba přijata hotově na prodejně, VS ' : ' Platba přišla na účet ' . ($h['ucet'] ?? '') . ', VS ') . $h['vs'] . '. ' . ($h['interni'] ?? ''))
    . '</inv:invoiceHeader><inv:invoiceDetail>';
  foreach ($pol as [$t, $c]) {
    $x .= '<inv:invoiceItem>' . uc_el('inv:text', $t, 90) . '<inv:quantity>1</inv:quantity>'
      . '<inv:payVAT>' . ($rate === 'none' ? 'false' : 'true') . '</inv:payVAT><inv:rateVAT>' . $rate . '</inv:rateVAT>'
      . '<inv:homeCurrency><typ:unitPrice>' . uc_kc($c) . '</typ:unitPrice></inv:homeCurrency></inv:invoiceItem>';
  }
  $x .= '</inv:invoiceDetail><inv:invoiceSummary><inv:roundingDocument>none</inv:roundingDocument></inv:invoiceSummary></inv:invoice></dat:dataPackItem>' . "\n</dat:dataPack>\n";
  $w = @iconv('UTF-8', 'WINDOWS-1250//TRANSLIT', $x);
  return $w === false ? str_replace('encoding="Windows-1250"', 'encoding="UTF-8"', $x) : $w;
}

// Daňový doklad k přijaté platbě = interní doklad POHODY (int:intDoc, prvky v pořadí podle intDoc.xsd / riesenia/pohoda)
function pp_xml_intdoc(array $UC, string $id, array $h, array $pol, string $rate): string {
  $ns = ['dat' => 'data.xsd', 'int' => 'intDoc.xsd', 'typ' => 'type.xsd'];
  $x = '<?xml version="1.0" encoding="Windows-1250"?>' . "\n" . '<dat:dataPack id="' . uc_x($id) . '" ico="' . uc_x($UC['ico']) . '" application="Kartoteka Bezpecne dvere" version="2.0" note="Prijata platba z kartoteky"';
  foreach ($ns as $k => $v) $x .= ' xmlns:' . $k . '="http://www.stormware.cz/schema/version_2/' . $v . '"';
  $ids = fn(string $el, string $v) => $v === '' ? '' : '<int:' . $el . '><typ:ids>' . uc_x($v) . '</typ:ids></int:' . $el . '>';
  $x .= ">\n" . '<dat:dataPackItem id="' . uc_x($id) . '" version="2.0"><int:intDoc version="2.0"><int:intDocHeader>'
    . uc_el('int:symVar', $h['vs'], 20) . uc_el('int:date', $h['datum']) . uc_el('int:dateTax', $h['datum']) . uc_el('int:dateAccounting', $h['datum'])
    . $ids('accounting', (string)$UC['predkontace_zaloha']) . $ids('classificationVAT', (string)$UC['cleneni_dph_zaloha'])
    . uc_el('int:text', $h['text'], 240)
    . '<int:partnerIdentity>' . uc_adresa_xml($h['partner']) . '</int:partnerIdentity>'
    . uc_el('int:intNote', 'Z kartotéky ' . date('j. n. Y H:i') . ' – ' . $h['pozn'] . (!empty($h['hotove']) ? ' Platba přijata hotově na prodejně, VS ' : ' Platba přišla na účet ' . ($h['ucet'] ?? '') . ', VS ') . $h['vs'] . '. ' . ($h['interni'] ?? ''))
    . '</int:intDocHeader><int:intDocDetail>';
  foreach ($pol as [$t, $c]) {
    $x .= '<int:intDocItem>' . uc_el('int:text', $t, 90) . '<int:quantity>1</int:quantity>'
      . '<int:payVAT>' . ($rate === 'none' ? 'false' : 'true') . '</int:payVAT><int:rateVAT>' . $rate . '</int:rateVAT>'
      . '<int:homeCurrency><typ:unitPrice>' . uc_kc($c) . '</typ:unitPrice></int:homeCurrency></int:intDocItem>';
  }
  $x .= '</int:intDocDetail><int:intDocSummary><int:roundingDocument>none</int:roundingDocument></int:intDocSummary></int:intDoc></dat:dataPackItem>' . "\n</dat:dataPack>\n";
  $w = @iconv('UTF-8', 'WINDOWS-1250//TRANSLIT', $x);
  return $w === false ? str_replace('encoding="Windows-1250"', 'encoding="UTF-8"', $x) : $w;
}

// Textový blok do e-mailu (pro kontrolu – nic se nepřepisuje, importuje se příloha)
function pp_blok(string $doklad, string $soubor, array $h, float $castka, string $rate, string $navic = ''): string {
  $p = $h['partner'];
  $odb = trim(($p['company'] ?? '') !== '' ? $p['company'] . ' (' . ($p['name'] ?? '') . ')' : ($p['name'] ?? ''));
  $adr = trim(implode(', ', array_filter([$p['street'] ?? '', trim(($p['zip'] ?? '') . ' ' . ($p['city'] ?? ''))])));
  $s = "\n\n──────── PRO ÚČETNICTVÍ (POHODA) ────────\n"
    . "Doklad: $doklad\n"
    . "Import: příloha $soubor → POHODA: Soubor › Datová komunikace › XML import/export\n"
    . 'Datum přijetí platby: ' . date('j. n. Y', strtotime($h['datum'])) . "\n"
    . "Variabilní symbol: {$h['vs']}" . (empty($h['bez_ks']) ? ' · konstantní symbol 0308' : '') . "\n"
    . 'Částka: ' . pp_kc($castka) . ($rate === 'none' ? ' (bez DPH)' : ' vč. DPH') . "\n"
    . 'Sazba DPH: ' . pp_sazba_text($rate);
  if ($rate !== 'none') { $sz = $rate === 'high' ? 21 : 12; $zakl = round($castka / (1 + $sz / 100), 2); $s .= ' – základ ' . pp_kc($zakl) . ', DPH ' . pp_kc($castka - $zakl); }
  $s .= "\nOdběratel: $odb" . ($adr ? ", $adr" : '') . (!empty($p['ico']) ? ', IČ ' . $p['ico'] : '') . (!empty($p['dic']) ? ', DIČ ' . $p['dic'] : '') . "\n"
    . "Text dokladu: {$h['text']}\n" . ($navic !== '' ? $navic . "\n" : '')
    . "Číslo dokladu přidělí POHODA. " . (!empty($h['hotove']) ? "Platba byla HOTOVĚ na prodejně – na výpisu z banky nebude, zaúčtujte ji pokladním dokladem (příjem do pokladny).\n" : "Bankovní pohyb se z kartotéky nenahrává – přijde s výpisem z banky (VS {$h['vs']}).\n")
    . "────────────────────────────────────────";
  return $s;
}

function pp_uloz(string $DATA, string $nazev, string $xml): string {
  @mkdir($DATA . '/ucetnictvi/platby', 0775, true);
  $cesta = $DATA . '/ucetnictvi/platby/' . date('Ymd-His') . '-' . $nazev;
  file_put_contents($cesta, $xml);
  return $cesta;
}
function pp_soubor(string $druh, string $cislo): string { return 'pohoda-' . $druh . '-' . trim(preg_replace('/[^A-Za-z0-9]+/', '-', $cislo), '-') . '.xml'; }
function pp_interni(array $cfg): array {
  $p = $cfg['prijemci']['objednavka_interni'] ?? $cfg['prijemci']['poptavka'] ?? ['to' => [], 'cc' => []];
  $to = (array)($p['to'] ?? []); $cc = (array)($p['cc'] ?? []);
  // kopie účetní (30. 11. 2026) – adresa z uc_nastaveni (výchozí kucerovadn@kksystem.cz), bez duplicit
  $uz = array_map('strtolower', array_map('trim', array_merge($to, $cc)));
  foreach ((array)(uc_nastaveni($cfg)['email'] ?? []) as $a) if ($a !== '' && !in_array(strtolower(trim($a)), $uz, true)) { $cc[] = $a; $uz[] = strtolower(trim($a)); }
  return [$to, $cc];
}

// ── záloha k objednávce (volá platby.php po spárování) ──
// $jak = 'převodem' (spárováno z banky / ručně potvrzený převod) nebo 'hotově' (převzato na prodejně, potvrzeno ručně v kartotéce)
function pp_platba_zaloha(array $cfg, string $DATA, array $z, array $d, string $cislo, array $platba, string $jak = 'převodem'): bool {
  try {
    $UC = pp_nastaveni($cfg); $dph = uc_dph($d); $rate = pp_rate($dph['rezim'] ?: '12');
    $pa = uc_partner($d); $castka = (float)$platba['castka']; $datum = substr((string)$platba['datum'], 0, 10);
    $hot = $jak === 'hotově';
    $h = ['vs' => (string)$platba['vs'], 'datum' => $datum, 'ucet' => (string)($platba['ucet'] ?? ''), 'partner' => $pa['adresa'], 'objednavka' => $cislo, 'hotove' => $hot,
      'text' => 'Záloha (rezervační poplatek) k objednávce ' . $cislo . ' – ' . ($d['model'] ?? 'dveře'), 'uvod' => $UC['uvod'],
      'pozn' => 'Objednávka ' . $cislo . ', cena celkem ' . number_format((float)($d['cena_celkem'] ?? 0), 0, ',', ' ') . ' Kč, DPH ' . $dph['text'] . '. Záloha ' . number_format($castka, 0, ',', ' ') . ' Kč přijata ' . $jak . ' ' . date('j. n. Y', strtotime($datum)) . '.',
      'interni' => ($dph['odhad'] ? 'Sazbu DPH ověřit. ' : '') . ($dph['rezim'] === 'pdp' ? 'Přenesená daňová povinnost. ' : '')];
    $soubor = pp_soubor('zaloha', $cislo); $zf = $UC['zaloha_doklad'] === 'zf';
    $polozka = ($zf ? 'Záloha' : 'Přijatá záloha') . ' na dveře ' . ($d['model'] ?? '') . (!empty($d['odstin']) ? ', ' . $d['odstin'] : '');
    if (!$zf) $h['bez_ks'] = true;
    if (!$zf) $h['text'] = 'Daňový doklad k přijaté platbě – záloha k objednávce ' . $cislo;
    $cesta = pp_uloz($DATA, $soubor, $zf ? pp_xml($UC, 'zal-' . (int)$z['id'], 'issuedAdvanceInvoice', $h, [[$polozka, $castka]], $rate)
                                         : pp_xml_intdoc($UC, 'zal-' . (int)$z['id'], $h, [[$polozka, $castka]], $rate));
    $telo = ($hot ? "Záloha k objednávce $cislo byla přijata HOTOVĚ na prodejně (zaevidováno ručně v kartotéce).\n\n" : "Dorazila záloha k objednávce $cislo (převodem).\n\n")
      . 'Zákazník: ' . trim(($d['jmeno'] ?? '') . ' ' . ($d['prijmeni'] ?? '')) . ', ' . trim(($d['mesto'] ?? '')) . "\n"
      . 'Přijato: ' . number_format($castka, 0, ',', ' ') . ' Kč ' . $jak . ' dne ' . date('j. n. Y', strtotime($h['datum'])) . " (VS {$h['vs']})\n"
      . (!empty($platba['kdo']) ? 'Zaevidoval(a): ' . $platba['kdo'] . "\n" : '')
      . 'Požadovaná záloha: ' . number_format((float)($d['zaloha'] ?? 0), 0, ',', ' ') . ' Kč · cena celkem ' . number_format((float)($d['cena_celkem'] ?? 0), 0, ',', ' ') . " Kč\n"
      . 'Objednávka je označená jako Potvrzená, zákazník dostal potvrzení e-mailem (pokud ho má).'
      . pp_blok($zf ? 'vydaná zálohová faktura' : 'daňový doklad k přijaté platbě (Interní doklady) – zálohová faktura se nevystavuje', $soubor, $h, $castka, $rate, trim(($dph['odhad'] ? 'POZOR: sazba DPH ve formuláři neuvedena – ' . $dph['text'] . '. ' : ($dph['rezim'] === 'pdp' ? 'Přenesená daňová povinnost – DPH odvede zákazník. ' : ''))
          . ($zf ? '' : "\nPlatbu na výpisu zaúčtovat jako přijatou zálohu (není k ní zálohová faktura). Při konečné faktuře odečíst zálohu podle tohoto dokladu.")))
      . "\n\nKartotéka: https://" . ($cfg['kartoteka_host'] ?? 'kartoteka.dvere.app') . '/kartoteka.php?id=' . (int)$z['id'];
    [$to, $cc] = pp_interni($cfg);
    return $to ? posli_mail($cfg, $DATA, $to, $cc, $cfg['from'], ($hot ? 'Záloha přijata hotově' : 'Dorazila záloha') . " – objednávka $cislo (" . number_format($castka, 0, ',', ' ') . ' Kč)', $telo, [[$cesta, $soubor]]) : false;
  } catch (Throwable $e) { error_log('pohoda-platby zaloha: ' . $e->getMessage()); return false; }
}

// ── prodloužení záruky (volá lib/zaruka.php po spárování) ──
function pp_platba_zaruka(array $cfg, string $DATA, array $z, array $d, string $cislo, array $platba, int $let, string $nove_do): bool {
  try {
    $UC = pp_nastaveni($cfg); $rate = pp_rate((string)$UC['dph_zaruka']);
    $pa = uc_partner($d); $castka = (float)$platba['castka']; $datum = substr((string)$platba['datum'], 0, 10);
    $h = ['vs' => (string)$platba['vs'], 'datum' => $datum, 'ucet' => (string)($platba['ucet'] ?? ''), 'partner' => $pa['adresa'], 'objednavka' => $cislo,
      'text' => "Prodloužení záruky na $let let – dveře z objednávky $cislo", 'uvod' => 'Fakturujeme Vám prodloužení záruky na dveře:',
      'pozn' => "Prodloužení záruky na $let let (do " . date('j. n. Y', strtotime($nove_do)) . ") k dveřím z objednávky $cislo, zaplaceno převodem " . date('j. n. Y', strtotime($datum)) . '.',
      'interni' => 'Sazbu DPH za prodloužení záruky potvrdit s účetní.'];
    $soubor = pp_soubor('zaruka', $cislo);
    $cesta = pp_uloz($DATA, $soubor, pp_xml($UC, 'zar-' . (int)$z['id'], 'issuedInvoice', $h, [["Prodloužení záruky na $let let (obj. $cislo)", $castka]], $rate));
    $telo = "Dorazila platba za prodloužení záruky – objednávka $cislo.\n\n"
      . 'Zákazník: ' . trim(($d['jmeno'] ?? '') . ' ' . ($d['prijmeni'] ?? '')) . "\n"
      . 'Přijato: ' . number_format($castka, 0, ',', ' ') . ' Kč dne ' . date('j. n. Y', strtotime($h['datum'])) . " (VS {$h['vs']})\n"
      . "Záruka prodloužena na $let let, do " . date('j. n. Y', strtotime($nove_do)) . '. Zákazník dostal potvrzení e-mailem (pokud ho má).'
      . pp_blok('vydaná faktura (zaplacená, datum plnění = den platby)', $soubor, $h, $castka, $rate, 'Sazba DPH za prodloužení záruky zatím ' . pp_sazba_text($rate) . ' – potvrdit s účetní.')
      . "\n\nKartotéka: https://" . ($cfg['kartoteka_host'] ?? 'kartoteka.dvere.app') . '/kartoteka.php?id=' . (int)$z['id'];
    [$to, $cc] = pp_interni($cfg);
    return $to ? posli_mail($cfg, $DATA, $to, $cc, $cfg['from'], "Zaplaceno prodloužení záruky – objednávka $cislo (" . number_format($castka, 0, ',', ' ') . ' Kč)', $telo, [[$cesta, $soubor]]) : false;
  } catch (Throwable $e) { error_log('pohoda-platby zaruka: ' . $e->getMessage()); return false; }
}

// ── dárkový poukaz (volá lib/poukazy.php při zaplacení) – vrací [text bloku, příloha] pro interní e-mail poukazu ──
function pp_poukaz_podklad(array $cfg, string $DATA, array $p): array {
  try {
    $UC = pp_nastaveni($cfg); $rate = pp_rate((string)$UC['dph_poukaz']);
    $firma = trim((string)$p['kupujici_firma']) !== '';
    $partner = ['company' => $firma ? (string)$p['kupujici_firma'] : '', 'name' => (string)$p['kupujici_jmeno'], 'street' => (string)$p['kupujici_ulice'], 'zip' => str_replace(' ', '', (string)$p['kupujici_psc']),
      'city' => (string)$p['kupujici_mesto'], 'ico' => (string)$p['kupujici_ic'], 'dic' => (string)$p['kupujici_dic'], 'phone' => (string)$p['telefon'], 'email' => (string)$p['email']];
    $castka = (float)($p['zaplaceno_kc'] ?: $p['hodnota']); $datum = substr((string)($p['zaplaceno_dne'] ?: date('Y-m-d')), 0, 10);
    $banka = stripos((string)$p['zpusob_uhrady'], 'převod') !== false;
    $h = ['vs' => (string)$p['vs'], 'datum' => $datum, 'ucet' => $banka ? pk_ucet($cfg) : '', 'partner' => $partner,
      'text' => 'Dárkový poukaz ' . $p['cislo'] . ' na dveře, hodnota ' . number_format((float)$p['hodnota'], 0, ',', ' ') . ' Kč', 'uvod' => 'Účtujeme Vám dárkový poukaz na dveře:',
      'pozn' => 'Dárkový poukaz ' . $p['cislo'] . ', platí do ' . date('j. n. Y', strtotime((string)$p['platnost_do'])) . '. Zaplaceno ' . (string)$p['zpusob_uhrady'] . '.',
      'interni' => 'Víceúčelový poukaz (dveře s různou sazbou DPH) – DPH při uplatnění; potvrdit s účetní.' . ($banka ? '' : ' Placeno mimo banku – nespáruje se s výpisem.')];
    $soubor = pp_soubor('poukaz', (string)$p['cislo']);
    $cesta = pp_uloz($DATA, $soubor, pp_xml($UC, 'pk-' . (int)$p['id'], 'issuedAdvanceInvoice', $h, [['Dárkový poukaz ' . $p['cislo'], $castka]], $rate));
    $blok = pp_blok('vydaná zálohová faktura' . ($rate === 'none' ? ' bez DPH (víceúčelový poukaz)' : ''), $soubor, $h, $castka, $rate,
      'Způsob úhrady: ' . $p['zpusob_uhrady'] . '. ' . ($rate === 'none' ? 'DPH se řeší až při uplatnění poukazu na konkrétní dveře – potvrdit s účetní.' : ''));
    return [$blok, [$cesta, $soubor]];
  } catch (Throwable $e) { error_log('pohoda-platby poukaz: ' . $e->getMessage()); return ['', null]; }
}

// ── zrušená evidence zálohy (zapsáno omylem) – jen informace pro účetní, bez XML (30. 11. 2026) ──
function pp_zaloha_zrusena(array $cfg, string $DATA, array $z, array $d, string $cislo, array $puvodne, string $kdo = ''): bool {
  try {
    $telo = "Evidence zálohy k objednávce $cislo byla v kartotéce ZRUŠENA (zapsána omylem).\n\n"
      . 'Zákazník: ' . trim(($d['jmeno'] ?? '') . ' ' . ($d['prijmeni'] ?? '')) . ', ' . trim(($d['mesto'] ?? '')) . "\n"
      . 'Zrušený zápis: ' . number_format((float)($puvodne['kc'] ?? 0), 0, ',', ' ') . ' Kč' . (!empty($puvodne['zpusob']) ? ' ' . $puvodne['zpusob'] : '') . (!empty($puvodne['dne']) ? ', ' . date('j. n. Y', strtotime((string)$puvodne['dne'])) : '') . "\n"
      . ($kdo !== '' ? "Zrušil(a): $kdo\n" : '')
      . "\nPokud už jste podle dřívějšího e-mailu naimportovali zálohovou fakturu do POHODY, stornujte ji. Až zákazník opravdu zaplatí, přijde nový e-mail s XML."
      . "\n\nKartotéka: https://" . ($cfg['kartoteka_host'] ?? 'kartoteka.dvere.app') . '/kartoteka.php?id=' . (int)$z['id'];
    [$to, $cc] = pp_interni($cfg);
    return $to ? posli_mail($cfg, $DATA, $to, $cc, $cfg['from'], "Zrušena evidence zálohy – objednávka $cislo", $telo) : false;
  } catch (Throwable $e) { error_log('pohoda-platby zruseni: ' . $e->getMessage()); return false; }
}
