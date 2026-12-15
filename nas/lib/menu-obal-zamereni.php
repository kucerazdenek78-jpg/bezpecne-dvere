<?php
// lib/menu.php – obal (15. 12. 2026): původní zavaděč menu je beze změny v lib/menu-pred-zam-20261215.php. Obal do něj před načtením vloží jednu úpravu funkce bd_odkazy:
//   odkaz „Vytvořit objednávku“ (objednavka-nova.html, dveře do bytu) nese i údaje ze zaměření (lib/zamereni-odkaz.php) → web je ukáže vpravo v souhrnu objednávky.
// Když se cokoli nepovede, načte původní zavaděč beze změny. Vrácení: smazat tento soubor a menu-pred-zam-20261215.php přejmenovat zpět na menu.php.
// Další úpravy menu dělat dál v menu-pred-zam-20261215.php (původní zavaděč), tady jen tahle jedna.
$__zwSrc = __DIR__ . '/menu-pred-zam-20261215.php';
$__zwKod = (string)@file_get_contents($__zwSrc);
$__zwKotva = "if (\$__kod !== '' && \$__kod !== \$__puv) {";
$__zwVloz = <<<'BDZAM'
// 15. 12. 2026 (vloženo obalem lib/menu.php): objednávka z poptávky / nabídky na byt – do odkazu přidat zaměření (lib/zamereni-odkaz.php)
$__kotva = "  return [\$wu . '/objednavka-nova.html#d=' . \$pf . \$foto, ";
if ($__kod !== '' && strpos($__kod, 'bd_zam_odkaz') === false && substr_count($__kod, $__kotva) === 1) {
  $__kod = str_replace($__kotva, "  \$pfo = \$pf; if (is_file(__DIR__ . '/zamereni-odkaz.php')) { try { require_once __DIR__ . '/zamereni-odkaz.php'; \$__zo = bd_zam_odkaz(\$r, \$d); if (\$__zo !== null) { \$o['zam'] = \$__zo; \$pfo = rtrim(strtr(base64_encode(json_encode(\$o, JSON_UNESCAPED_UNICODE)), '+/', '-_'), '='); } } catch (Throwable \$__e) {} }\n"
    . "  return [\$wu . '/objednavka-nova.html#d=' . \$pfo . \$foto, ", $__kod);
}

BDZAM;
$__zwOk = false;
if ($__zwKod !== '' && substr_count($__zwKod, $__zwKotva) === 1) {
  $__zwKod = str_replace($__zwKotva, $__zwVloz . $__zwKotva, $__zwKod);
  $__zwTmp = __DIR__ . '/menu-zw-' . getmypid() . '.tmp';
  if (@file_put_contents($__zwTmp, $__zwKod) === strlen($__zwKod)) { $__zwOk = true; require $__zwTmp; @unlink($__zwTmp); }
  else @unlink($__zwTmp);
}
if (!$__zwOk) require $__zwSrc;
unset($__zwSrc, $__zwKod, $__zwKotva, $__zwVloz, $__zwOk, $__zwTmp);
