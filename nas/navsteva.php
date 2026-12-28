<?php
// Příjem údaje „odkud návštěvník přišel“ z webu (cookies.js, 26. 12. 2026). Jen POST z povolených webů. bezpecne-dvere.cz: lib/web-zdroje.php, premium60.cz (mereni.js, od 28. 12. 2026): lib/web-premium60.php, zvlášť. Přehled: statistika-aplikace.php.
require __DIR__ . '/lib/start.php';
$o = (string)($_SERVER['HTTP_ORIGIN'] ?? '');
header('Cache-Control: no-store'); header('X-Robots-Tag: noindex');
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST' || !in_array($o, (array)($cfg['povolene_origin'] ?? []), true)) { http_response_code(404); exit; }
header('Access-Control-Allow-Origin: ' . $o); header('Vary: Origin'); header('Content-Type: text/plain; charset=utf-8');
if (is_file($DATA . '/web-zdroje-vypnuto')) exit('vypnuto');
try { require_once __DIR__ . '/lib/web-premium60.php'; echo in_array($o, P60_ORIGIN, true) ? p60_prijmi(db(), $_POST) : wz_prijmi(db(), $_POST); }
catch (Throwable $e) { error_log('navsteva: ' . $e->getMessage()); http_response_code(500); echo 'chyba'; }
