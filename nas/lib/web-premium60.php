<?php
// Návštěvnost webu premium60.cz (28. 12. 2026, přání Zdeňka: „počítadlo přístupu na web premium60 … do správy jako bezpecne-dvere.cz“).
// Web premium60.cz (mereni.js) posílá na navsteva.php stejné údaje jako bezpecne-dvere.cz; tady se ukládají do VLASTNÍCH tabulek, takže se čísla obou webů nemíchají.
// Zdroje návštěv, otisk dne, ochrana proti robotům a vyřazení našich zařízení jsou společné: lib/web-zdroje.php. Přehled: statistika-aplikace.php, oddíl #premium60.
require_once __DIR__ . '/web-zdroje.php';

const P60_ORIGIN = ['https://premium60.cz', 'https://www.premium60.cz'];
const P60_PRODEJCI = ['bezpecne-dvere.cz' => 'Bezpečné dveře', 'kvdoors.cz' => 'K.V. DOORS'];   // nový prodejce se započítá i bez zápisu, jen se ukáže adresou svého webu
const P60_VIDEA = ['silvestr' => 'Silvestr nech za dveřmi', 'hluk' => 'Rachot nech za dveřmi', 'ohen' => 'Na chodbě hoří, doma ne', 'zlodej' => 'Tady se neprojde'];
const P60_AKCE = ['web', 'telefon', 'email', 'video'];

/** Jméno prodejce / videa z webu: jen malá písmena, číslice, tečka a pomlčka. */
function p60_co($s): string { $s = strtolower(wz_text($s, 60)); return preg_match('/^[a-z0-9][a-z0-9.-]*$/', $s) ? $s : ''; }

/** Zdroj návštěvy. Přechod uvnitř premium60.cz je 'uvnitr', příchod z bezpecne-dvere.cz patří mezi naše další weby. */
function p60_zdroj(array $v, string $ua): array {
  $r = strtolower(wz_text($v['r'] ?? '', 100));
  if (preg_match('/^(www\.)?premium60\.cz$/', $r) && wz_text($v['us'] ?? '', 60) === '' && wz_text($v['k'] ?? '', 1) === '') return ['uvnitr', ''];
  [$z, $kam] = wz_zdroj($v, $ua);
  return $z === 'uvnitr' ? ['nase', 'bezpecne-dvere.cz'] : [$z, $kam];
}

/** Zpracuje zprávu z premium60.cz (navsteva.php). */
function p60_prijmi(PDO $pdo, array $v): string {
  $ua = (string)($_SERVER['HTTP_USER_AGENT'] ?? ''); if (wz_robot($ua)) return 'robot';
  $a = wz_text($v['a'] ?? '', 10); if (!in_array($a, array_merge(['navsteva', 'zajem'], P60_AKCE), true)) return 'akce';
  wz_tabulky($pdo); $den = date('Y-m-d'); $o = wz_otisk($pdo);
  if (!wz_limit($pdo, $o)) return 'limit';
  $st = $pdo->prepare('SELECT id FROM p60_navstevy WHERE den = ? AND otisk = ? ORDER BY posledni DESC, id DESC LIMIT 1'); $st->execute([$den, $o]);
  $posl = (int)$st->fetchColumn();
  if ($a !== 'navsteva') {
    if (!$posl) return 'bez navstevy';
    if ($a !== 'zajem') { $co = p60_co($v['co'] ?? ''); if ($co === '') return 'co';
      $pdo->prepare('INSERT OR IGNORE INTO p60_akce (navsteva_id, druh, co) VALUES (?,?,?)')->execute([$posl, $a, $co]); }
    $pdo->prepare('UPDATE p60_navstevy SET zajem = 1 WHERE id = ?')->execute([$posl]);
    return 'ok';
  }
  [$z, $kam] = p60_zdroj($v, $ua);
  if ($z === 'interni') { wz_oznac_interni($pdo); return 'ok'; }   // proklik z kartotéky = naše zařízení, dnes se nepočítá na žádném z webů
  if ($z === 'uvnitr') {
    if ($posl) { $pdo->prepare('UPDATE p60_navstevy SET stran = stran + 1, zajem = 1, posledni = ? WHERE id = ?')->execute([time(), $posl]); return 'ok'; }
    $z = 'nezjisteno';
  }
  $vstup = wz_text(preg_replace('/[?#].*/s', '', is_string($v['u'] ?? null) ? $v['u'] : ''), 80);
  $pdo->prepare("INSERT INTO p60_navstevy (den, otisk, zdroj, kampan, vstup, posledni) VALUES (?,?,?,?,?,?)
    ON CONFLICT(den, otisk, zdroj) DO UPDATE SET stran = stran + 1, posledni = excluded.posledni, kampan = CASE WHEN excluded.kampan <> '' THEN excluded.kampan ELSE kampan END")
    ->execute([$den, $o, $z, $kam, $vstup, time()]);
  return 'ok';
}

// ── data pro přehled ──
function p60_prehled(PDO $pdo, string $od, string $do): array {
  $kde = "n.den BETWEEN ? AND ? AND n.interni = 0 AND (n.den, n.otisk) NOT IN (SELECT den, otisk FROM web_navstevy WHERE zdroj = 'interni')";
  $dotaz = function (string $sql, array $par) use ($pdo) { $st = $pdo->prepare($sql); $st->execute($par); return $st->fetchAll(PDO::FETCH_ASSOC); };
  $web = "EXISTS (SELECT 1 FROM p60_akce a WHERE a.navsteva_id = n.id AND a.druh = 'web')"; $kon = "EXISTS (SELECT 1 FROM p60_akce a WHERE a.navsteva_id = n.id AND a.druh IN ('telefon','email'))";
  $vid = "EXISTS (SELECT 1 FROM p60_akce a WHERE a.navsteva_id = n.id AND a.druh = 'video')";
  $sl = "COUNT(*) n, SUM(n.zajem) z, SUM($web) w, SUM($kon) k, SUM($vid) v";
  $r = [
    'od' => (string)$pdo->query('SELECT MIN(den) FROM p60_navstevy WHERE interni = 0')->fetchColumn(),
    'zdroje' => $dotaz("SELECT n.zdroj, $sl FROM p60_navstevy n WHERE $kde GROUP BY n.zdroj ORDER BY n DESC", [$od, $do]),
    'dny' => $dotaz("SELECT n.den, $sl FROM p60_navstevy n WHERE $kde GROUP BY n.den ORDER BY n.den DESC LIMIT 60", [$od, $do]),
    'kampane' => $dotaz("SELECT n.kampan, n.zdroj, $sl FROM p60_navstevy n WHERE $kde AND n.kampan <> '' GROUP BY n.kampan, n.zdroj ORDER BY n DESC LIMIT 30", [$od, $do]),
    'akce' => $dotaz("SELECT a.druh, a.co, COUNT(*) n FROM p60_akce a JOIN p60_navstevy n ON n.id = a.navsteva_id WHERE $kde GROUP BY a.druh, a.co ORDER BY n DESC", [$od, $do]),
    'vstupy' => $dotaz("SELECT n.vstup, COUNT(*) n FROM p60_navstevy n WHERE $kde GROUP BY n.vstup ORDER BY n DESC LIMIT 10", [$od, $do]),
  ];
  $st = $pdo->prepare("SELECT COUNT(*) FROM web_poptavky WHERE den BETWEEN ? AND ? AND druh = 'dvere' AND zdroj = 'nase' AND kampan LIKE '%premium60.cz'"); $st->execute([$od, $do]);
  $r['poptavky'] = (int)$st->fetchColumn();
  return $r;
}

/** Oddíl „Návštěvnost premium60.cz“ na stránce statistika-aplikace.php (styly .wz-* vypisuje wz_oddil). */
function p60_oddil(PDO $pdo): void {
  wz_tabulky($pdo);
  $h = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); $dm = fn($d) => date('j. n. Y', strtotime($d));
  $OBD = ['7' => '7 dní', '30' => '30 dní', '90' => '90 dní', 'vse' => 'Od začátku']; $obd = isset($OBD[$_GET['obdobi'] ?? '']) ? (string)$_GET['obdobi'] : '30';
  $do = date('Y-m-d'); $od = $obd === 'vse' ? '2026-12-01' : date('Y-m-d', strtotime('-' . ((int)$obd - 1) . ' days'));
  $p = p60_prehled($pdo, $od, $do); $qs = isset($_GET['prodejce']) ? '&amp;prodejce' : '';
  $zaj = fn($r) => (int)$r['z'] . ' (' . round(100 * $r['z'] / max(1, $r['n'])) . "\u{a0}%)";
  $bunky = fn($r) => '<td>' . (int)$r['n'] . '</td><td>' . $zaj($r) . '</td><td>' . (int)$r['w'] . '</td><td>' . (int)$r['k'] . '</td><td>' . (int)$r['v'] . '</td>';
  $hlav = '<th>Návštěvy</th><th>Zaujalo je to</th><th>Šli na web prodejce</th><th>Klikli na telefon, WhatsApp nebo e-mail</th><th>Pustili video</th>';
  $prod = []; $videa = [];
  foreach ($p['akce'] as $r) { if ($r['druh'] === 'video') $videa[$r['co']] = (int)$r['n']; else $prod[$r['co']][$r['druh']] = (int)$r['n']; }
  ?>
<h2 id="premium60" style="margin-top:2.6rem">🚪 Návštěvnost premium60.cz</h2>
<p class="sub"><?= $p['od'] ? 'Měří se od ' . $h($dm($p['od'])) . '.' : 'Zatím nepřišla žádná měřená návštěva.' ?> Počítá se stejně jako u bezpecne-dvere.cz, ale zvlášť, takže se čísla nemíchají. Zařízení, na kterém dnes otevřete tuto stránku, se nepočítá ani tady; natrvalo ho vyřadí <a href="https://premium60.cz/?nemerit=1" target="_blank" rel="noopener">tento odkaz</a> (platí jen pro premium60.cz, bezpecne-dvere.cz má svůj výše).</p>
<div class="wz-ob"><?php foreach ($OBD as $k => $t): ?><a class="<?= (string)$k === $obd ? 'on' : '' ?>" href="?obdobi=<?= $k . $qs ?>#premium60"><?= $h($t) ?></a><?php endforeach; ?></div>
<div class="tw"><table class="wz-t"><tr><th>Zdroj</th><?= $hlav ?></tr>
<?php if (!$p['zdroje']): ?><tr><td colspan="6">V tomto období nejsou žádná data.</td></tr><?php endif; foreach ($p['zdroje'] as $r): ?>
<tr><td><?= $h(WZ_ZDROJE[$r['zdroj']] ?? $r['zdroj']) ?></td><?= $bunky($r) ?></tr>
<?php endforeach; ?></table></div>
<p class="sub" style="margin-top:.5rem">Všechna čísla jsou lidé za den, ne počet kliknutí. Web premium60.cz nemá vlastní poptávku. Poptávky na bezpecne-dvere.cz od lidí, kteří tam přešli z premium60.cz: <b><?= $p['poptavky'] ?></b>.</p>
<?php if ($p['dny']): ?><h2>📅 premium60.cz po dnech</h2>
<div class="tw"><table class="wz-t"><tr><th>Den</th><?= $hlav ?></tr><?php foreach ($p['dny'] as $r): ?><tr><td><?= $h($dm($r['den'])) ?></td><?= $bunky($r) ?></tr><?php endforeach; ?></table></div><?php endif; ?>
<?php if ($prod): ?><h2>🤝 Ke kterému prodejci šli</h2>
<div class="tw"><table class="wz-t"><tr><th>Prodejce</th><th>Na jeho web</th><th>Telefon / WhatsApp</th><th>E-mail</th></tr><?php foreach ($prod as $co => $r): ?>
<tr><td><?= $h(P60_PRODEJCI[$co] ?? $co) ?></td><td><?= $r['web'] ?? 0 ?></td><td><?= $r['telefon'] ?? 0 ?></td><td><?= $r['email'] ?? 0 ?></td></tr><?php endforeach; ?></table></div><?php endif; ?>
<?php if ($videa): ?><h2>🎬 Která videa si pustili</h2>
<div class="tw"><table class="wz-t"><tr><th>Video</th><th>Pustilo si ho</th></tr><?php foreach ($videa as $co => $n): ?><tr><td><?= $h(P60_VIDEA[$co] ?? $co) ?></td><td><?= $n ?></td></tr><?php endforeach; ?></table></div><?php endif; ?>
<?php if ($p['kampane']): ?><h2>📣 premium60.cz podle kampaně nebo webu</h2>
<div class="tw"><table class="wz-t"><tr><th>Kampaň / web</th><th>Zdroj</th><?= $hlav ?></tr><?php foreach ($p['kampane'] as $r): ?><tr><td><?= $h($r['kampan']) ?></td><td><?= $h(WZ_ZDROJE[$r['zdroj']] ?? $r['zdroj']) ?></td><?= $bunky($r) ?></tr><?php endforeach; ?></table></div><?php endif; ?>
<?php if ($p['vstupy']): ?><h2>📄 Na kterou stránku premium60.cz přišli nejdřív</h2>
<div class="tw"><table class="wz-t"><tr><th>Stránka</th><th>Návštěvy</th></tr><?php foreach ($p['vstupy'] as $r): ?><tr><td><?= $h(in_array($r['vstup'], ['/', '/index.html'], true) ? 'Úvodní stránka' : $r['vstup']) ?></td><td><?= (int)$r['n'] ?></td></tr><?php endforeach; ?></table></div><?php endif;
}
