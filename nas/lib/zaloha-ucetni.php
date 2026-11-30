<?php
// Ruční evidence zálohy v kartotéce (tlačítka hotově / převodem, i „Zrušit evidenci“) → po uložení e-mail prodejci, obchodu a účetní
// s XML pro POHODU (lib/pohoda-platby.php). Formulář zpracuje kartoteka.php až po zamek_obsluz(), proto se výsledek zkontroluje
// na konci požadavku (register_shutdown_function) porovnáním stavu před a po – když se nic nezměnilo (zamčeno, částka 0), nic se neposílá.
// Voláno z lib/zamek.php → zamek_obsluz() (30. 11. 2026, přání Zdeňka: účetní dostane kopii s XML při přijetí zálohy hotově i převodem).
function zamek_zaloha_sleduj($pdo, $cfg, int $id) {
  $q = fn() => (function () use ($pdo, $id) { $st = $pdo->prepare('SELECT * FROM zadosti WHERE id=?'); $st->execute([$id]); return $st->fetch(PDO::FETCH_ASSOC) ?: null; })();
  $pred = $q(); if (!$pred || ($pred['typ'] ?? '') !== 'objednavka_interni') return;
  $kdo = function_exists('uziv_jmeno') ? (string)uziv_jmeno() : '';
  register_shutdown_function(function () use ($q, $pred, $cfg, $kdo) {
    try {
      $po = $q(); if (!$po) return;
      $dPred = json_decode((string)$pred['data_json'], true) ?: []; $d = json_decode((string)$po['data_json'], true) ?: [];
      $otisk = fn($r, $x) => trim((string)($r['zaloha_prijata_dne'] ?? '')) . '|' . (float)($r['zaloha_prijata_kc'] ?? 0) . '|' . (string)($x['zaloha_zpusob'] ?? '');
      if ($otisk($pred, $dPred) === $otisk($po, $d)) return;                                  // nic se neuložilo
      $DATA = $GLOBALS['DATA'];
      require_once __DIR__ . '/posta.php'; require_once __DIR__ . '/pohoda-platby.php';
      $cislo = (string)($d['obj_cislo'] ?? $po['cislo'] ?? '');
      if ($cislo === '' || (function_exists('uc_je_test') && uc_je_test($cislo))) return;
      if (trim((string)($po['zaloha_prijata_dne'] ?? '')) === '') {                         // evidence zrušena
        if (trim((string)($pred['zaloha_prijata_dne'] ?? '')) !== '')
          pp_zaloha_zrusena($cfg, $DATA, $po, $d, $cislo, ['kc' => $pred['zaloha_prijata_kc'], 'dne' => $pred['zaloha_prijata_dne'], 'zpusob' => $dPred['zaloha_zpusob'] ?? ''], $kdo);
        return;
      }
      $jak = (($d['zaloha_zpusob'] ?? '') === 'hotově') ? 'hotově' : 'převodem';
      pp_platba_zaloha($cfg, $DATA, $po, $d, $cislo, ['castka' => (float)$po['zaloha_prijata_kc'], 'datum' => (string)$po['zaloha_prijata_dne'], 'vs' => uc_vs($cislo), 'ucet' => '', 'kdo' => $kdo], $jak);
    } catch (Throwable $e) { error_log('zamek_zaloha_sleduj: ' . $e->getMessage()); }
  });
}
