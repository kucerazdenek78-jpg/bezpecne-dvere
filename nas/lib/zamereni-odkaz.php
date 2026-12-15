<?php
// 15. 12. 2026 (Zdeněk): údaje ze zaměření do odkazu „Vytvořit objednávku“ (bd_odkazy, kotva v lib/menu.php) → objednavka-nova.html je ukáže
// vpravo v souhrnu (📐 Zaměřeno …). Bere zaměření zapsané přímo u záznamu (data/zamereni/<id>.json), jinak zaměření, na které poptávka navazuje (z_zamereni).
// Vrací pole {o: [{t: text otvoru, ot: otevírání}], x: zeď/zárubeň/podlaha/práh, p: poznámka, k: kdy a kdo}, 0 = zaměření v kartotéce není, null = nepodařilo se zjistit.
// Jen čte. Vypnutí: přejmenovat tento soubor (odkaz pak bude jako dřív).
function bd_zam_odkaz(array $r, array $d) {
  try {
    if (!function_exists('zam_nacti')) require_once __DIR__ . '/zamereni.php';
    $id = (int)($r['id'] ?? 0);
    $z = $id > 0 ? zam_nacti($id) : [];
    if (!zam_vyplneno($z) && !empty($d['z_zamereni']) && ($zz = zam_podle_tokenu((string)$d['z_zamereni']))) $z = $zz[1];
    if (!zam_vyplneno($z)) return 0;
    $o = [];
    foreach (array_slice(zam_otvory($z), 0, 4) as $i => $ot) $o[] = ['t' => zam_otvor_txt($ot, $i), 'ot' => (string)($ot['otevirani'] ?? '')];
    $x = array_filter(['Zeď' => (string)($z['zed'] ?? ''), 'Zárubeň' => trim(($z['zarubne'] ?? '') . (($z['zarub_sirka'] ?? '') !== '' ? ', profil ' . zam_cm($z['zarub_sirka']) : ''), ', '),
      'Podlaha' => trim(($z['podlaha'] ?? '') . (($z['podlaha_rozdil'] ?? '') !== '' ? ', rozdíl ' . zam_cm($z['podlaha_rozdil']) : ''), ', '),
      'Práh' => trim(($z['prah'] ?? '') . (($z['prah_vyska'] ?? '') !== '' ? ', ' . zam_cm($z['prah_vyska']) : ''), ', ')]);
    $p = trim((string)($z['poznamka'] ?? '')); if (mb_strlen($p) > 300) $p = mb_substr($p, 0, 300) . '…';
    $kdy = !empty($z['upraveno']) && strtotime((string)$z['upraveno']) ? date('j. n. Y', strtotime((string)$z['upraveno'])) : '';
    $k = trim($kdy . (!empty($z['zameril']) ? ($kdy !== '' ? ', ' : '') . 'zaměřil ' . $z['zameril'] : ''));
    return array_filter(['o' => $o, 'x' => implode(' · ', array_map(fn($a, $b) => "$a: $b", array_keys($x), $x)), 'p' => $p, 'k' => $k], fn($v) => $v !== '' && $v !== []);
  } catch (Throwable $e) { return null; }
}
