<?php
// Akceptace objednávky zhotovitelem po přijetí zálohy (9. 11. 2026, rozhodnutí Zdeňka): po připsání zálohy obchodník zákazníkovi pošle
// objednávku podepsanou i z naší strany. PDF objednávky (už s podpisem zákazníka) dostane na konec stranu „Akceptace objednávky zhotovitelem“
// s podpisem obchodníka; stránku sestaví prohlížeč (akceptace.php), na NAS se výsledek uloží k záznamu a odešle e-mailem.
// Podpis obchodníka: každý uživatel si ho jednou nakreslí na podpis-muj.php, ukládá se do /data/podpisy/<login>.png.
// 30. 11. 2026: text boxu podle způsobu platby zálohy (data_json.zaloha_platba: hotove / prevod) – hotovost se potvrzuje až po převzetí peněz.

function akc_slozka(): string { global $DATA; return $DATA . '/podpisy'; }
function akc_login(): string { return preg_replace('/[^a-z0-9_.-]+/i', '_', (string)($GLOBALS['UZ']['login'] ?? '')); }
function akc_podpis_cesta(string $login = ''): string { $l = $login !== '' ? preg_replace('/[^a-z0-9_.-]+/i', '_', $login) : akc_login(); return akc_slozka() . '/' . ($l === '' ? '_' : $l) . '.png'; }
function akc_ma_podpis(): bool { return is_file(akc_podpis_cesta()); }

// Název souboru PDF objednávky v přílohách záznamu (ne „podepsana“, ne předávací list ani voucher)
function akc_pdf_objednavky(string $prilohy): string {
  foreach (array_filter(explode("\n", $prilohy)) as $s) {
    $n = preg_replace('/^\d+_[0-9a-f]{8}_/', '', $s);
    if (preg_match('/^Objednavka-.*\.pdf$/i', $n) && stripos($n, 'podepsana') === false) return $s;
  }
  return '';
}

// Box „Akceptace objednávky“ v detailu objednávky v kartotéce (vloží se pod box Platba zálohy)
function akc_kartoteka_box(int $id): void {
  try {
    $st = db()->prepare('SELECT typ, zaloha_prijata_dne, zaloha_prijata_kc, prilohy, data_json FROM zadosti WHERE id=?'); $st->execute([$id]);
    $r = $st->fetch(PDO::FETCH_ASSOC);
  } catch (Throwable $e) { return; }
  if (!$r || $r['typ'] !== 'objednavka_interni') return;
  $d = json_decode((string)$r['data_json'], true); if (!is_array($d)) $d = [];
  $h = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8');
  $odes = is_array($d['akceptace_odeslano'] ?? null) ? $d['akceptace_odeslano'] : null;
  $o = '<div class="box" id="akc-box"><h3>Akceptace objednávky</h3>';
  if (empty($r['zaloha_prijata_dne'])) {
    if (($d['zaloha_platba'] ?? '') === 'hotove')
      $o .= '<p style="margin:.2em 0">💵 Zákazník platí zálohu <b>hotově na prodejně</b>. Až peníze opravdu převezmete, potvrďte to tlačítkem výše („Peníze jsem převzal(a) hotově“) – pak tady půjde zákazníkovi poslat objednávka podepsaná i z naší strany. Záloha musí být zaplacena do 5 pracovních dnů od odeslání objednávky, jinak se objednávka stornuje.</p>';
    else
      $o .= '<p style="margin:.2em 0">Až bude záloha přijatá (převod se spáruje sám podle VS; hotovost potvrďte tlačítkem výše, až ji opravdu převezmete), půjde tady zákazníkovi poslat objednávka podepsaná i z naší strany. Záloha musí být zaplacena (připsána na účet nebo převzata hotově) do 5 pracovních dnů od odeslání objednávky, jinak se objednávka stornuje.</p>';
  } elseif (akc_pdf_objednavky((string)$r['prilohy']) === '') {
    $o .= '<p style="margin:.2em 0">PDF objednávky se v přílohách nenašlo, podepsanou verzi nejde sestavit.</p>';
  } else {
    if ($odes) $o .= '<p style="margin:.2em 0"><span class="chip s-vyrizeno">Akceptace odeslána</span> ' . $h(date('j. n. Y H:i', strtotime((string)($odes['dne'] ?? 'now')))) . ' · ' . $h($odes['komu'] ?? '') . (!empty($odes['kdo']) ? ' · ' . $h($odes['kdo']) : '') . '</p>';
    $o .= '<p style="margin:.4em 0 0"><a class="btn" href="akceptace.php?id=' . (int)$id . '">✍️ ' . ($odes ? 'Poslat potvrzení znovu' : 'Poslat potvrzení s podepsanou objednávkou') . '</a></p>';
  }
  $o .= '<p class="mut" style="margin:.5em 0 0">' . (akc_ma_podpis() ? '✓ Váš podpis je uložený.' : 'Zatím nemáte uložený podpis.') . ' <a href="podpis-muj.php">✍️ ' . (akc_ma_podpis() ? 'Změnit můj podpis' : 'Nakreslit můj podpis') . '</a></p></div>';
  echo '<template id="akc-tpl">' . $o . '</template><script>document.addEventListener("DOMContentLoaded",function(){var t=document.getElementById("akc-tpl");if(!t)return;var hs=document.querySelectorAll("h3"),b=null,i;for(i=0;i<hs.length;i++)if(/Platba zálohy/.test(hs[i].textContent)){b=hs[i].parentNode;break}if(b&&b.parentNode)b.parentNode.insertBefore(t.content.firstElementChild,b.nextSibling)});</script>';
}
