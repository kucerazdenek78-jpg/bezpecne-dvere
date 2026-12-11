<?php
// 11. 12. 2026: dotaz z formulářů nabídky / objednávky na webu (sklad-centrala.js): sedí vybrané dveře na kus z VOLNÉHO SKLADU NA CENTRÁLE?
//   GET ?model_kod=premium60&odstin=Dub&otevirani=Pravé dovnitř…&sire=80&kovani=… → {"ok":true,"dvere":2,"zarubne":2,"kovani":[{"popis":"Hranaté INOX","ks":3}],"popis":"…"}
//   Vrací jen počty a provedení kusů na skladě (žádná data zákazníků ani objednávek). CORS jen pro povolené weby (povolene_origin), stejně jako cislo.php.
require __DIR__ . '/lib/start.php';
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, (array)($cfg['povolene_origin'] ?? []), true)) { header('Access-Control-Allow-Origin: ' . $origin); header('Vary: Origin'); header('Access-Control-Allow-Methods: GET, OPTIONS'); }
header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: no-store'); header('X-Robots-Tag: noindex');
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') { http_response_code(204); exit; }
require_once __DIR__ . '/lib/sklad-volne.php';
try {
  $q = []; foreach (['model', 'model_kod', 'odstin', 'otevirani', 'sire', 'kovani'] as $k) if (isset($_GET[$k]) && $_GET[$k] !== '') $q[$k] = mb_substr((string)($_GET[$k] ?? ''), 0, 200);
  echo json_encode(sv_shoda_data(db(), $q), JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) { error_log('sklad-shoda: ' . $e->getMessage()); echo json_encode(['ok' => false]); }
