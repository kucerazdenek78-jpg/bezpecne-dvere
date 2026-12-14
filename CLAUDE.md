# Pravidla pro práci na webu bezpecne-dvere

Komunikace: česky, neformálně, důsledně, nic si nevymýšlet (ověřovat, co nevím, říct to).

## Aktualizace akčního katalogu (pokaždé, když Zdenek pošle nové PDF)

Spouštěcí věta od Zdenka např.: „Tady je nový katalog, zkontroluj a doplň podle pravidel“.
**Katalog je prvořadý** – při rozporu vždy vyhrává katalog (ceny, modely, skladovost, čísla stran).
Web svetdveri.cz/.sk není z prostředí dostupný (proxy 403) → vždy pracuji jen s PDF přiloženým v chatu.

1. **PDF → repo**
   - Nahradit `akciovy-katalog.pdf` (originál, ~32 MB), v `dokumenty.html` upravit velikost u odkazu na PDF.
   - `pdftoppm` → `katalog-akcni/s-NN.jpg` (1240×1754), upravit `const TOTAL` v `katalog-akcni.html`,
     aktualizovat `katalog-akcni/source.json` (label např. „10/2026", sha256, pages).
   - Ceny číst z textové vrstvy: `pdftotext -layout`. V katalogu jsou € s DPH / Kč bez DPH; **web uvádí Kč bez DPH**.
2. **Porovnat modely a ceny** na `dvere-do-interieru.html` (34 karet `.int-card`, viz oddíl Karty interiérových dveří) a v `detail-*.html`
   (ceny komplet = křídlo + zárubeň; „pouze křídlo"; falcové vs. bezfalcové).
   - Modely skladem (SKLADEM) mají třídu `int-card-sklad` (zelený rámeček) + `badge-skladem`; na objednávku ne.
   - Všechny skladové dveře z katalogu musí být na webu (kromě vědomě vynechaných: Extreme RC3 jako karta, HIDE zárubně – zeptat se).
   - U modelů, kde je zárubeň v ceně: zelený `.zaruben-badge` „Zárubeň v ceně" na každé takové kartě.
3. **Fotky** jsou výřezy ze stran katalogu v `interiery-imgs/katalog/<slug>.jpg` (celé dveře na výšku, pozadí
   (236,238,235), poměr ~1:2, `object-fit:contain`). Po změně stran zkontrolovat, že fotka odpovídá modelu
   (správný model a barva, žádný text/maskot v ořezu).
4. **Kování** – sekce `#kovani` odpovídá straně kování v katalogu (dříve str. 30); ověřit číslo strany a ceny.
5. **Detaily** `detail-*.html`: barevné varianty jen jako dekory (kolečko + název + SKLADEM), žádné hotlinky
   na eshop.svetdveri.sk. Kontrola, že ceny sedí s kartami v přehledu.
6. **Formulář** poptávky: `<optgroup label="Skladem">` musí obsahovat všechny skladové modely.
7. **Kontrola**: Playwright screenshot přehledu (desktop + mobil 390 px): řádky karet zarovnané, ceny se
   nezalamují, žádný chybějící obrázek. Pak commit + push do `main` (GitHub Pages).
8. **Shrnutí pro Zdenka**: co se změnilo (nové/odebrané modely, změny cen, co nejsou v katalogu ověřeno).

## Karty interiérových dveří a dekory (od 17. 11. 2026)
- Všech 34 karet `.int-card` na `dvere-do-interieru.html` má stejnou stavbu: štítek SKLADEM / NA OBJEDNÁVKU, materiál, kolečka dekorů + „Názvy dekorů“, Zárubeň v ceně, „Komplet od X Kč“ + doplněk, tlačítka **📷 Ukázat na mé fotce** (`aplikace/#viz?m=interier&d=NÁZEV`) a **Poptávka**, odkazy Detail / Katalog str. N. Štítek „Aplikace Moje dveře v ceně“ na kartách interiérů není (`bonus.js`).
- Karty i odstíny ve vizualizaci generuje `python3 tools/interier/karty.py` (jde pouštět opakovaně; zachová ceny, fotky a texty karet). Dekory podle katalogu jsou v `tools/interier/dekory_data.py`: vzorníky str. 17 (ERKADO), 23 (INVADO), 33 (PORTA) se souřadnicemi vzorků, a `MODELY` = které skupiny dekorů platí pro který model (podle strany modelu). **Při novém katalogu zkontrolovat čísla stran, souřadnice vzorků (`python3 tools/interier/paleta.py` uloží kontrolní arch) a seznamy u modelů.**
- Vizualizace (`aplikace/viz-data.js`, `app.js`): skladové modely mají dekory jako fotky z katalogu `[název, obrázek]`; dveře na objednávku `[název, "#barva", dřevo]` = orientační přebarvení základní fotky v prohlížeči (`tintDoor`), první volba je „Foto z katalogu“. Náhled přebarvení: `python3 tools/interier/tint.py`. Po změně zvýšit `?v=` u `app.js`, `viz-data.js`, `app.css` v `aplikace/index.html`, `test.html` a `VERZE` + `SHELL` v `aplikace/sw.js`.
- Interiérové dveře **nemají servisní knížku** (rozhodnutí Zdeňka 17. 11. 2026): žádná údržba po 6 měsících, připomínky, bonus k záruce ani roční prohlídka; v aplikaci jen záruka, servis a péče o povrch (`intr` v `aplikace/app.js`). NAS je pozná funkcí `udrzba_interier()` v `lib/udrzba.php` (kategorie objednávky `interier` nebo slovo interiér v modelu), používá ji i `lib/bonus.php`. Štítek z `bonus.js` je na detailech jen u `detail-extreme-rc3.html`.
- Vizualizace na telefonu (17. 11. 2026): pod fotkou je rychlý výběr `#qbar` (pás dveří/odstínů + pás dekorů, `quickBar()` v `app.js`); po označení 4 rohů se fotka zmenší na 50 % výšky a jde přes ni posouvat stránku (`touch-action:pan-y`, při označování `.stage.mark` = `none`).
- Konfigurátor ERKADO (17. 11. 2026): obrázky madel (`konfigurator-erkado/img/madla/`, katalog ERKADO str. 69; inox `<id>-inox.jpg` = orientační přebarvení z `tools/erkado_madla_inox.py`) , kování (`img/kovani/`: způsoby otevírání A–F str. 65, klika HAGA str. 68, vložky str. 66) a skel (`img/skla/`: 9 typů zasklení ze str. 62; odstín skla se vybírá obrázkovými volbami `odstin` místo roletky) jsou výřezy z `katalog-erkado-2025.pdf` při 300 dpi; při novém katalogu vyříznout znovu. Na telefonu je tlačítko pomocníka AI v konfigurátoru vpravo nahoře (`.pw-top` v `pomocnik.js`).
- Konfigurátor ERKADO, krok kování (17. 11. 2026): podle typu otevírání se nabízí **klika** (A, B: `E.kliky`, první = základní Erkado CERTUS RC2 (rozhodl Zdeněk); u B se účtuje jen rozdíl kliky + horního štítku proti CERTUS RC2, nikdy pod cenu kompletu), **sada kliky pro dveře s madlem** (C, D: `E.sety`) a **madlo** (jen C–F; nahoře přepínač povrchu inox / černé, který přepíná i obrázky). Ceny z katalogu str. 67–68, PASA vynechána (doprodej). Sklo je jedno společné políčko `skloVse` (odstíny v ceně + skla za příplatek); stav zůstává v `st.sklo` + `st.odstin`.

## Konvence
- Statický HTML + `style.css`, inline CSS v některých stránkách; formuláře přes FormSubmit.
- Hover efekty (zvětšení/posun) jen v `@media (hover:hover)` kvůli iPadu.
- Commity česky; připojit řádky Co-Authored-By a Claude-Session podle instrukce session.
- Při každé změně `style.css` zvýšit číslo verze `style.css?v=…` ve všech HTML (jinak prohlížeče drží starou kopii):
  `sed -i 's/style\.css?v=[0-9a-z]*/style.css?v=RRRRMMDDx/g' *.html`.

## Podpis e-mailů zákazníkům (od 30. 10. 2026)
- Každý e-mail zákazníkovi má podpis: jméno obchodníka, malé logo (`userFiles/email/logo-podpis.png`) a firemní údaje (BEZPEČNÉ DVEŘE CZ, KKSYSTEM, pobočka/sklady Most Obchodní 36, e-shop, infolinka +420 725 559 235 / +420 471 008 994, info@kksystem.cz, chci@bezpecne-dvere.cz).
- Od 13. 11. 2026 je u infolinky pracovní doba **Po–Čt 9:00–16:30** a věta „Volejte prosím v pracovní době, mimo ni nám napište e-mail.“ (konstanta `PODPIS_PRAC_DOBA` v `lib/podpis.php`).
- Kód: NAS `lib/podpis.php`; používá `odeslat.php` (typ objednavka_zakaznik, jméno z pole `prodavac`) a `lib/posta.php` → `posli_mail` (jméno z parametru, jinak přihlášený uživatel kartotéky). Interní e-maily firmě jsou bez podpisu.
- Nový formulář, který posílá e-mail zákazníkovi, musí posílat `prodavac` (formulare-klient.js ho přenáší). Změna firemních údajů = upravit `lib/podpis.php`.

## Předlohy prodejce a formuláře poptávky/objednávky (pokaždé, když se změní dokument)

Web generuje PDF poptávky, objednávky a předávacího listu v prohlížeči (`poptavka-dvere.js`, `poptavka-pdf/poptavka-pdf.js`,
stránky `poptavka-dvere.html` a `objednavka-dvere.html`). **Když se upraví kterýkoli z těchto dokumentů, musí se hned doplnit i na web,
ať je všechno aktuální** (pravidlo od Zdenka 11. 10. 2026):
- **Papírové objednávky** `prodejce/objednavka-*.pdf` (právní text, zhotovitel, příplatky): po nahrazení spustit
  `python3 tools/aktualizace_predloh.py` → propíše smluvní ujednání a řádek zhotovitele do `poptavka-pdf.js`.
  Změněné ceny/příplatky/zálohy ručně přenést do `MODELS` a `MODELS.*.order` v `poptavka-dvere.js`.
- **Předávací list** `prodejce/predavaci-list.pdf`: web ho vyplňuje přímo z tohoto souboru. Od 12. 12. 2026 (Zdeněk: zákazníci list nečtou a dveře neregistrují)
  je to vizuální verze z `tools/predavaci-list/pl.html`: velký QR „Moje dveře“ v oranžovém rámečku (bonus až +12 měsíců, 3 kroky, recenze Google QR, 6 dlaždic co je v aplikaci),
  péče jako 3 piktogramy, kontakt, rámeček předání s **předávacím QR 74 pt** (dříve 56 pt) vpravo dole. Změna: upravit `pl.html`, spustit `python3 tools/predavaci-list/pdf.py`
  (vypíše souřadnice), přenést je do objektu `PL` v `poptavka-pdf-nova.js` **i** `poptavka-pdf.js` (stejný kód) a do `PL_POLICKA`, zvýšit `?v=` u šablony v `preparePL` a u JS v HTML,
  pak `python3 tools/aktualizace_predloh.py --check`. Texty o bonusu/prodloužení musí sedět s `podminky-prodlouzeni-zaruky.html`.
- **Voucher Doporuč a získej** `prodejce/voucher-doporuc-a-ziskej.pdf`: objednávka do něj dopíše jméno zákazníka („Doporučuje“)
  a přiloží ho jen zákazníkovi (e-mail s objednávkou), do `VOUCHER_PLATI_DO` (2026-12-31) v `poptavka-pdf.js`. Při změně akce/voucheru upravit
  datum a spustit `--check` (hlídá polohu políček).
- **Ceny a provedení na webu** (`dvere-do-bytu.html`) → stejné změny do `MODELS` v `poptavka-dvere.js` (ceny, odstíny, příplatky).
- Opačně: změna textů/cen ve formuláři → upravit i papírové předlohy v `prodejce/` (nebo na rozdíl upozornit Zdenka).
- Po každé změně JS zvýšit `?v=` u `poptavka-dvere.js` / `poptavka-pdf.js` v obou HTML, otestovat (Playwright, mock Mapy.com
  a FormSubmit) a commit + push do `main`.

## Ceník pro prodejce (pokaždé, když se změní ceny/akce vchodových dveří)
Od 4. 11. 2026 **není na webu**: leží na NAS `cenik.php` (za přihlášením do kartotéky, odkaz z `nastroje.php`) jako statický výtah z webu (`dvere-do-bytu.html`, `MODELS` v `poptavka-dvere.js`).
Panel prodejce `panel.html` jen přesměruje na `https://kartoteka.dvere.app/nastroje.php`; zámek 🔒 v patičkách vede rovnou do kartotéky (kartoteka.dvere.app, Úvod; Nástroje jsou v jejím menu). PDF předlohy (`prodejce-soubor.php`) se berou z NAS `data/prodejce-soubory` (pod stejným názvem se dají nahradit).
Při změně cen, příplatků nebo akcí upravit `cenik.php` na NAS a PDF ceníku znovu vygenerovat (Playwright `page.pdf`, A4, okraje 12 mm) a nahrát do `data/prodejce-soubory`; datum „stav k" aktualizovat.

## Uvítací antré k novému webu (dočasné)
- Na `index.html` je dole blok mezi komentáři `VITEJ-ANTRE:start` a `VITEJ-ANTRE:end` (okno „Vítejte na našem novém webu“ s jemnou animací, zavíratelné, jednou za návštěvníka přes localStorage `bd-vitej-2026`, respektuje `prefers-reduced-motion`).
- Samo se přestane zobrazovat **26. 10. 2026** (14 dní od spuštění domény bezpecne-dvere.cz dne 12. 10. 2026). Po tomto datu lze celý blok smazat.

## Dárkové poukazy (od 29. 10. 2026)
- Web: `darkovy-poukaz.html` (objednávka; od 30. 10. 2026 veřejná – v menu „🎁 Poukaz“ za Kontaktem na všech stránkách, v patičce pod „Doporuč nás“, v sitemap), `poukaz-stav.html?t=…` (stav, QR platba, stažení PDF a potvrzení o platbě),
  `poukaz/poukaz.js` (grafika a PDF poukazu + potvrzení, jsPDF), `poukaz/poukaz-web.js`, pruh na úvodu `poukaz/poukaz-banner.js` (ZAPNUTO=true od 30. 10. 2026, vložen před sekci PREMIUM 60; vypnout = ZAPNUTO=false).
- Písma Playfair Display a Caveat (OFL, z npm @fontsource, sloučeno latin + latin-ext) v `poukaz/`.
- `VZOR_CENA` v `poukaz/poukaz.js` = akční cena PREMIUM 60 (38 890 Kč) pro ukazatel „kolik dveří je zaplaceno“ – při změně ceny upravit.
- NAS: `poukaz-api.php` (veřejné), `poukazy.php` (kartotéka), `lib/poukazy.php`, párování plateb v `platby.php` (VS 9RRNNNNN).
- Reklamní obrázky: `tools/poukaz/reklamy.html` (Playwright snímek prvků #feed, #ctverec, #story po `go('vanoce')`).
- Motivy: vanoce / narozeniny / darkovy / **vlastni** (zákazník nahraje fotku → `poukaz-api.php` akce=foto, uloží se `/data/poukazy/<id>_<token>_foto.jpg`; kartotéka ji načte přes `poukazy.php?foto=id`).
- Prodej ve vzorkovně: hotově nebo **QR platbou** (kartou ne – kvůli provizím); QR se ukáže v detailu poukazu, platba se spáruje z banky.
- Reklamní materiály (reel + 3 obrázky) jsou na NAS v `/data/reklama/05-darkove-poukazy-vanoce/` (kartotéka → Reklamní materiály).
- Reel „Jak to u nás chodí“ (22. 11. 2026, Falko, 57 s, s hudbou): NAS `/data/reklama/06-jak-to-u-nas-chodi/`, kopie na webu `userFiles/reklama/reel-jak-to-u-nas-chodi.mp4`, skript `tools/reel-jak-to-chodi/build.py`. Do `/data` účet MCP nezapíše (root:700) → velký soubor dát na web a stáhnout ho jednorázovým PHP v `app/` (vzor `nas/reklama-reel-jak-to-chodi.php`: pevná adresa, kontrola sha256, popisy `_popis.txt` a `_soubory.txt`), pak pomocníka smazat. Na webu je v Novinkách článek `novinky/jak-to-u-nas-chodi-video.html` (v `novinky/clanky.json`, 22. 11. 2026) s lehčí verzí `userFiles/reklama/jak-to-u-nas-chodi-web.mp4` (720×1280, 3,9 MB) a náhledem `jak-to-u-nas-chodi-nahled.jpg`; po změně reelu přegenerovat obojí.
- Reel k poukazům: AI klip (Magnific, Seedance 2.0) + titulky v Magnific Move; záložní vlastní druhá část `tools/poukaz/reel.html` + `reel.py`.

## Podpis na displeji (od 30. 10. 2026)
- Sdílený modul `podpis/podpis.js` (`BDPodpis.volba` = volba „Na papíře / Na displeji“ + pole pro podpis prstem; `BDPodpis.pole`).
- Objednávky (`objednavka-nova.html` → `poptavka-dvere-nova.js`, `objednavka-vice.html` → `nabidka.js`): při „Na displeji“ se podpis zákazníka (a nepovinně zhotovitele) vloží nad čáru v PDF objednávky (`BDPodpisPng` v `poptavka-pdf-nova.js`), do dat jen `podpis_rezim` / `podpis_cas`. Tisk na papír zůstává.
- Předání: NAS `predani-podpis.php?t=…&rezim=podpis` – podpis na displeji HNED zapíše předání (záruka, sklad, poděkování), uloží podepsaný list do `/data/predani` a pošle ho zákazníkovi. Tisk předem + potvrzení QR (`predani.php`) zůstává.
- Změna PDF/podpisu = zvýšit `?v=` u `podpis.js`, `poptavka-pdf-nova.js` (i v `predani-podpis.php` na NAS).

## Připomínky nabídek, hodnocení a poptávky z e-mailu (od 5. 11. 2026)
- NAS `lib/terminy.php` + CLI `terminy-pripominky.php` (Plánovač každou hodinu 7–20 h): nabídka ve stavu Odeslána → připomínka po 3 dnech, 2 dny před koncem platnosti, poslední zpráva 1–7 dní po konci; duplicitní záznamy (stejný e-mail + číslo) = jeden e-mail; 5–30 dní po předání (od 1. 11. 2026) dotaz na spokojenost s montáží.
- Box na úvodu kartotéky: stav připomínek, tlačítka „📨 Připomenout teď“ / „Nepřipomínat“, úkoly „📞 Zákazníci čekají na naši reakci“ (✓ Vyřízeno), hodnocení nabídek i montáží.
- `hodnoceni.php?t=` (nabídka: rozmýšlím / upravit / zavolat / nemám zájem + důvod → Storno) a `?m=` (montáž 1–5, 4–5 → recenze Google).
- Poptávky z e-mailu: přeposlat na `poptavky-ai@bezpecne-dvere.cz` (alias do schránky kartoteka-dvere@) → CLI `poptavky-z-mailu.php` (Plánovač každých 15 min) + `lib/poptavky-mail.php` → poptávka P …/RRRR (zdroj email-ai), potvrzení zákazníkovi, odpověď prodejci. Povolení odesílatelé: kucerazd@kksystem.cz, chci@bezpecne-dvere.cz (přepsat jde v config.php `poptavky_ai.povoleni`).

## Termín montáže zákazníkovi e-mailem (od 5. 11. 2026)
- NAS `predani.php` (box „✉️ Termín zákazníkovi e-mailem“ pod termínem montáže) + `lib/montaz-mail.php`: potvrzení, změna a zrušení termínu. **Odesílá obchodník ručně** až po zaškrtnutí „domluveno telefonicky“ (nic nechodí samo při uložení termínu).
- Okno příjezdu: **do 40 km od pobočky 8:30–9:15, nad 40 km 9:00–9:45** (rozhodnutí Zdeňka). Vzdálenost = `doprava_km` v objednávce (Mapy.com, od Obchodní 36, Most); když chybí, ruční volba `montaz_vzd` (do/nad). Hranice: přesně 40 km = kratší okno. Při změně limitu upravit `MONTAZ_LIMIT_KM` a texty v `montaz_okno`, `priprava-na-montaz.html`.
- E-mail: odhad 4–6 h, tlačítka Google Kalendář / Outlook.com, příloha `.ics` (UID `montaz-zakaznik-<id>`, SEQUENCE roste → změna přepíše událost, zrušení = METHOD:CANCEL), příprava, sousedé, odkaz na web `priprava-na-montaz.html` (cedulka k tisku), podpis obchodníka. Jméno montéra se neuvádí.
- Co a komu se odeslalo: `data_json.montaz_odeslano` (poslední) + `montaz_odeslano_historie` (20 posledních). Odlišný uložený termín = žlutý pruh „Po telefonické domluvě pošlete změnu“.
- Text přípravy je ve dvou místech: `montaz_priprava()` v `lib/montaz-mail.php` a `priprava-na-montaz.html` – při změně upravit obojí.

## HTML e-maily zákazníkům, videa a cedulka pro sousedy (od 17. 11. 2026)
- NAS `lib/mail-html.php` (šablona se zelenou hlavičkou, video, rámeček, PDF cedulka, `mailh_uprav`) a `lib/mail-formular.php` (`mailh_formular`). Háčky: `lib/posta.php` → `posli_mail` (jen e-maily zákazníkům) a `odeslat.php` (typ objednavka_zakaznik). Když cokoli selže, e-mail odejde ve staré podobě.
- Podle předmětu: objednávka / cenová nabídka z webu (platba s tlačítkem, položky v kartách, u objednávky video „zloději to vzdali“ s příjmením), „Objednávka č. X podepsaná – akceptace“ (video „roboti ve výrobě“; text: podepsali jsme my, zákazník potvrdil zaplacením zálohy, dveře na míru nejdou zrušit), potvrzení / změna termínu montáže (rámeček o prachu, video „buldoček při montáži“ (`buldok-pri-montazi`), příloha `Cedulka-pro-sousedy-DD-MM-RRRR.pdf`), ostatní = prostý text v šabloně.
- Obrázky a videa: web `userFiles/email/` (`*.gif` do e-mailu, `*.mp4` po kliknutí). Videa z Magnific. Podklad cedulky `cedulka-sousede.jpg` se generuje z `tools/email/cedulka-sousede.html` (`node tools/email/cedulka.cjs`); NAS si ho stáhne z webu do `/data/cache/cedulka-sousede-v1.jpg` a dopíše datum a čas. Po změně podkladu zvýšit `v1` v `mailh_cedulka_pdf` a případně souřadnice okének.
- Formuláře objednávky posílají řádek „Příjmení“ (jen pro vtip, v e-mailu se nezobrazuje). Změna předmětu e-mailu v kódu = zkontrolovat, že ho `mailh_uprav` / `mailh_formular` pořád poznají.
- Od 17. 11. 2026 (druhé kolo) NAS `lib/mail-dalsi.php` (`mailh_dalsi`, volá ho `mailh_uprav` jako první): „Děkujeme za poptávku (č. X)“ (video `buldok-poptavka`, rámeček Co bude dál, tabulka „Co jste nám poslali“ z bloku `SHRNUTÍ VAŠÍ POPTÁVKY`, který přidává `odeslat.php`) a připomínky nabídek „Nabídka č. X: dveře se ptají… / platnost ceny končí… / poslední zpráva…“ (odkazy `• text: URL` jako tlačítka, video `buldok-ceka` u prvních dvou). E-mail s cenovou nabídkou z webu má nahoře video `buldok-kontrolor` (šedý francouzský buldoček; `dvere-na-prehlidce` se Zdeňkovi nelíbilo a nepoužívá se) a u dveří do bytu/domu rámeček o aplikaci Moje dveře (řádek „Aplikace Moje dveře v ceně“ z `nabidka.js`): `nabidka.js` posílá obrázky položek jako soubory `nahled-N.jpg` (`nahled-Ni.jpg` = ilustrační), `odeslat.php` je nepřiloží, ale vloží do karet položek (`mailh_formular`, 4. parametr). Změna předmětů v `lib/terminy.php` nebo v poděkování za poptávku = upravit regulární výrazy v `mail-dalsi.php`.
- Zdeněk chce ve videích šedého francouzského buldočka v oranžové přilbě (od 17. 11. 2026 je v nabídce, poptávce, připomínce a u termínu montáže; staré `kocka-pri-montazi`, `poptavka-dorazila`, `nabidka-ceka`, `dvere-na-prehlidce` zůstaly na webu jen kvůli už odeslaným e-mailům). Nové video: Magnific, pak MP4 960×540, GIF 400 px / 8 fps / 64 barev, JPG.
- Buldoček je od 17. 11. 2026 i v připomínkách servisu a záruky a u předání (jen e-maily, **ne PDF**; texty e-mailů beze změny): `mail-dalsi.php` pozná předměty „Prodloužení záruky na Vaše dveře – objednávka X“ (`buldok-zaruka`), „Roční kontrola požárního uzávěru – objednávka X“ a „Čas na údržbu dveří – objednávka X“ (`buldok-servis`), „Předávací a záruční list – objednávka X“ (kopie listu po podpisu na displeji, `buldok-predani`). Změna těchto předmětů v `nabidky.php`, `udrzba-pripominky.php` nebo `posli_predani_kopii` = upravit pole `$bul`.

## Maskot Falko: šedý buldoček v oranžové přilbě (od 17. 11. 2026)
- Rozhodnutí Zdeňka: maskot **všude kromě PDF dokumentů** (ty mají být profesionální, ale lidsky srozumitelné) a je i tváří AI pomocníka. Jmenuje se **Falko** (česky s „k“, tak to chce Zdeněk; ne Falco), podle skutečného psa Zdeňka (pomocník se tak představuje: „jsem Falko, pomocník AI Bezpečných dveří“). Jméno je i v pokynech pomocníka na NAS (odstavec `JMÉNO` v `pomocnik-web.php` a `pomocnik-web-byt.php`: je to AI, ne pes; o Falkovi jen na dotaz, bez psích hlášek) a v několika popiscích e-mailů (`mail-dalsi.php`, `mail-formular.php`). **Tón podle Zdeňka: ne přehnaně, jen vtipně a slušně, „vyčarovat úsměv“** – jméno nedávat do každé věty.
- Obrázky s průhledným pozadím v `userFiles/maskot/` (`.png` do e-mailů, `.webp` na web, výška/šířka 480 px): `buldok-ahoj` (sedí), `buldok-hotovo` (zvedá tlapku), `buldok-hleda` (čenichá), `buldok-servis` (šroubovák a kufřík), kulatá hlava `buldok-hlava.png` (192 px) a `buldok-hlava-96.png`. Vznikly v Magnific z jedné referenční podoby (další pózy generovat s `buldok-ahoj` jako referencí, pak odstranit pozadí). Videa jsou v `userFiles/email/buldok-*`.
- Kde je: pomocník AI (`konfigurator-erkado/pomocnik.js`: tlačítko, hlavička, odpovědi), `404.html`, `poptavka-odeslano.html`, hláška po odeslání formulářů (`form-submit.js`, `servis-formulare.js`), `priprava-na-montaz.html` (video, při tisku skryté), aplikace (`aplikace/index.html` prázdný stav Moje dveře, `app.js` poděkování za poptávku; obrázky jsou v `SHELL` v `sw.js`).
- Falko odpovídá na nahlášenou závadu v aplikaci (17. 11. 2026, `falkoServis(dv)` v `aplikace/app.js`, bublina `.falko` s `buldok-servis.webp` po odeslání): v záruce „vyřídím to páníčkovi… dělá to už 30 let… dá mi párek nebo šunku“, do 3 měsíců po konci záruky (`FALKO_PO_ZARUCE_MES`) „zkusím to s páníčkem ukoulet… Pišinger“ (žádný slib opravy zdarma), později nebo bez známé záruky krátká verze. Jen v aplikaci, potvrzovací e-mail beze změny. Základní verze od večera 17. 11.: „v klidu… dělá to 30 let… poradí mi s fenkou odvedle… rodinná firma, žádný kolos“; **věk psa se nezmiňuje** (Zdeněk). Sazby neoprávněné reklamace / placeného servisu: **15 Kč/km + 800 Kč/h technika bez DPH** – reklamační řád čl. 7.2 (zdroj Google Docs `reklamacni-rad-bezpecne-dvere`, PDF v repu je export z něj) a věta ve formuláři „Nahlásit závadu“ v aplikaci; při změně sazeb upravit obojí.
- E-maily: hlava maskota je v hlavičce každého e-mailu ze šablony (`MAILH_MASKOT` v `lib/mail-html.php`); videa navíc u „Záruka prodloužena“, „Jak jste spokojeni s novými dveřmi?“, „Přijali jsme váš požadavek – S-…“, „Termín návštěvy – S-…“ (pole `$bul` v `mail-dalsi.php`); do poděkování po předání se vkládá `buldok-hotovo.png`.
- Bez maskota záměrně: všechna PDF (objednávka, nabídka, předávací list, cedulka pro sousedy, poukaz), úvodní stránka a stránky produktů, kartotéka.

## Motivy webu podle ročního období (`motivy.js`, `motivy.css`)
- Sezóna se přepíná sama podle data: jaro od 20. 3., léto od 21. 6., podzim od 23. 9., **zima už od 22. 11.** (Zdeněk 22. 11. 2026, dřív od 21. 12.). Zkoušení: `?motiv=zima-den`, `?motiv=auto`.
- Denní vločky jsou světlé se stínem (pravidlo `html[data-sezona="zima"][data-doba="den"] .mt-fx i`), aby byly vidět na tmavém i světlém pozadí. Po změně zvýšit `motivy.js?v=` / `motivy.css?v=` ve všech HTML.

## Kartotéka: zvýraznění nezaplacené zálohy v seznamu objednávek (od 24. 11. 2026)
- NAS `lib/platba-termin.php`: objednávka s termínem montáže (`montaz_dne` / `termin_datum`) a bez přijaté zálohy = **oranžový řádek** + štítek „💰 Záloha nezaplacena“; záloha nedorazila do termínu = **celý řádek červeně** + „⛔ Záloha po termínu“ (i bez termínu montáže). Termín = den objednání + lhůta z nastavení hlídání zálohy (výchozí 4 dny), nejpozději den před montáží; v den montáže vždy červeně. Objednávky bez požadované zálohy a stavy storno / vyřízeno / namontováno se neznačí.
- Zapojeno přes `dodavatel_box_html()` v `lib/terminy-dodavatel.php` (původní box je `dodavatel_box_html0()`): vypíše styl a krátký skript, který řádky obarví až v prohlížeči podle odkazu `?id=N`. Důvod: `kartoteka.php` (39 kB) účet MCP nepřepíše spolehlivě a webový server do `app/` nezapisuje (jednorázový PHP „patcher“ tedy nejde). Kopie `nas/kartoteka.php` v repu je starší než NAS.
- Ověření nasazení malých souborů: dočasné PHP v `app/`, které vypíše sha256 a zkontroluje syntaxi (`token_get_all(..., TOKEN_PARSE)`), porovnat s lokálem, pak smazat.

## Přenos objednávky ERKADO do TRALu (od 24. 11. 2026)
- Nabídka / objednávka z průvodce ERKADO nese jen názvy voleb a otisk výběru (`polozky[].cfg.erkado.stav.dekor` = „… #hash“). Od 24. 11. průvodce při „Vytvořit nabídku“ ukládá přesný výběr (ExtId TRALu) na NAS: `erkado-tral-uloz.js` (načítá `erkado-kart.php`) → `erkado-konfig-uloz.php?key=` → `/data/erkado-tral/konfig/<hash>.json`. **Starší objednávky se přenést nedají.**
- TRAL nemá API pro založení zakázky: konfigurátor (`/js/konst-newsrbk.js`) vytvoří „zboží“ (`POST /seznam/options-ocelove-dvere`) a to se přidá do formuláře zakázky (`/nabidky/create`), kde ceny dopočítává jejich skript. Proto se **ze serveru do TRALu nic neposílá**; konfiguraci načte konfigurátor TRALu v prohlížeči svým režimem úprav (`pendingEditOptions`, `isEditMode`, `recalculate(null)`).
- Kartotéka: v seznamu objednávek tlačítko „🚚 Do TRALu“ (jen u objednávek s uloženou konfigurací; `tral_seznam_html()` v `lib/tral-prenos.php`, voláno z `dodavatel_box_html()`) → stránka `erkado-do-tralu.php?id=N` (i `?h=hash`): odkaz `https://www.tral.cz/nabidky/create?sklad_id=1#bdtral=<kód>` + záložka (bookmarklet) „Načíst z kartotéky“, kterou si uživatel jednou přetáhne do lišty.
- Web `tral/nacti.js` (načítá ho záložka na tral.cz): přečte kód z `#bdtral=` (nebo se zeptá), klikne „na objednání (F4)“ → dlaždici ocelových dveří, naplní konfigurátor a v panelu vlevo dole ohlásí výsledek (kolik voleb TRAL převzal, cenu v TRALu). „VYTVOŘIT ZBOŽÍ“, „Přidat k zakázce“ a uložení zakázky dělá člověk. Úprava skriptu se projeví hned (záložka ho načítá s časem v adrese).
- Ověřeno 24. 11. v přihlášeném Chromu Zdeňka: konfigurace Rotterdam (26 voleb) se z čisté stránky načetla za 9 s, výběr i cena (36 974 Kč) shodné s ručním zadáním; nic se v TRALu neuložilo. **Neověřeno:** celá cesta z opravdové objednávky (žádná s uloženou konfigurací zatím není; i to, že otisk `#hash` přežije převod nabídka → objednávka), stránka `erkado-do-tralu.php` naživo za přihlášením, světlíky a madla.

## Chytrý zámek tedee PRO k PREMIUM 60 (od 29. 11. 2026)
- Cena 9 799 Kč s DPH, montáž zdarma, barvy stříbrná / černá (rozhodnutí Zdeňka 7. 12. 2026, dříve grafitová / bílá; cenu odvodil z Alzy). Jen u PREMIUM 60.
- Dodává se **bez routeru (tedee Bridge)**: funguje jen lokálně přes Bluetooth; připojení k internetu jako službu nenabízíme, je na zákazníkovi (Zdeněk 7. 12. 2026). Text je ve `smartHint`, na `tedee.html` a v dodatku (NAS `lib/dodatek.php`). Doplněno (Zdeněk 7. 12.): bez Bridge jde PRO přidat do Apple Home (HomeKit) přes Bluetooth, na dálku s Apple TV/HomePodem/iPadem jako centrem (tedee.com/knowledge-base/apple-home, PRO prodávané od 9/2021), a do Home Assistantu přes integraci HomeKit Device po Bluetooth (integrace „Tedee“ v HA Bridge potřebuje). Matter/Thread neuvádět – tedee.com ho uvádí jen u GO/GO2.
- Formuláře: `MODELS.premium60.smart` + `smartHint` v `poptavka-dvere.js` a `poptavka-dvere-nova.js` (blok `#pqSmartBlock` v poptavka-dvere, objednavka-dvere, poptavka-nova, objednavka-nova, nabidka-vyber), pole `tedee` v datech; „Bez chytrého zámku“ nepřidává řádek. Web: `tedee.html` (cena + odkaz na poptávku), řádek výhod v `dvere-do-bytu.html` a `index.html`.
- Papírové předlohy `prodejce/objednavka-*.pdf` a ceník prodejce na NAS (`cenik.php`) tedee zatím nemají.

## Záloha hotově na prodejně a kopie účetní (od 30. 11. 2026)
- Případ 96/2026: záloha se zapsala jako „přijatá hotově“ tlačítkem v kartotéce hned po odeslání objednávky (Kučerová), ačkoli zákazník měl teprve zaplatit; formulář objednávky navíc hotovost neuměl (vždy účet + QR).
- Web: volba `zaloha_platba` (prevod / hotove) v objednavka-nova, objednavka-vice (nabidka.js) a v poptávkách (poptavka-dvere, poptavka-nova; přenáší se odkazem do objednávky). U „hotove“ PDF i e-mail bez účtu a QR: „hotově na prodejně Bezpečné dveře, Obchodní 36, Most“ + `BDPlatba.podminkaHotove()` (platba/platba.js). Volba NEZAPISUJE zálohu jako přijatou.
- NAS: `lib/zamek.php` → `zamek_zaloha_skript` (tlačítka „Peníze jsem převzal(a) hotově“ / „Platba přišla na účet (převod)“, potvrzovací dotaz, Enter neodešle, info jak zákazník platí); `lib/akceptace.php` text podle způsobu platby.
- NAS: `lib/zaloha-ucetni.php` (zapojeno z `uu_obsluz` v `lib/uprav-udaje.php`, protože kartoteka.php se nepřepisuje): po ruční evidenci zálohy e-mail s XML pro POHODU (`pp_platba_zaloha(..., $jak)`), po „Zrušit evidenci“ upozornění `pp_zaloha_zrusena`. `pp_interni()` přidává do kopie účetní (`uc_nastaveni` email, kucerovadn@kksystem.cz) – platí i pro zálohy spárované z banky a prodloužení záruky.
- Zálohy: `/docker/formulare/zaloha-20261130-hotove/` a `lib/*.bak-pred-hotove-20261130`.
- Neřešeno: e-mail zákazníkovi „Potvrzení přijaté zálohy“ v kartoteka.php píše „připsané“ i u hotovosti; ruční „převodem“ + pozdější spárování z banky může poslat XML dvakrát.

## Fotky z předání dveří (od 30. 11. 2026)
- Na stránce dveří `predani.php` (QR z předávacího listu) je box „📷 Fotky z předání“: 1. štítek s QR kódem (výrobní číslo), 2. hotové dveře – fotí se jen zvenku z chodby, proto **bez souhlasu zákazníka** (Zdeněk 30. 11. 2026); bez lidí, čísla bytu a jmenovky. Po podpisu na displeji (`predani-podpis.php`) vede na box tlačítko „📷 Teď vyfotit štítek s QR kódem a dveře“.
- NAS: `lib/predani-foto.php` (box `pf_box`, vkládá ho `pf_hook()` z `lib/menu.php` přes ob_start – predani.php se nepřepisuje), nahrávání `predani-foto-nahraj.php` (jde i u zamčené objednávky, zápis do historie), fotky v `$DATA/fotky/<id>/` jako ostatní fotky záznamu, popisky `predani-fotky.json` (druh stitek/dvere, cas, kdo).
- Přehled pro reklamu: `fotky-reklama.php` (⚙️ Správa → 📷 Fotky dveří (reklama)): dveře a štítky.
- Neřešeno: v okně Fotky v kartotéce se u fotek z předání neukazuje popisek (lib/foto.php beze změny).

## Volný sklad na centrále (od 11. 12. 2026)
- Kartotéka: `sklad-volne.php` (Sklad → box „🏬 Volný sklad na centrále“) – dveře (model, dekor, strana, otevírání, šířka; volitelně + zárubeň ve stejném dekoru/straně/šířce jako samostatný navázaný kus), zárubně, kování, zámky a jiné jako jednotlivé kusy v tabulce `sklad_volne`. Kus jde vydat k objednávce (zápis do historie; u dveří volitelně `sklad_stav='vyzvednuto'`, jen když objednávka ještě nemá stav skladu), vrátit, odepsat, smazat (jen admin). Funkce a háky `lib/sklad-volne.php`, zapojené na konci loaderu `lib/menu.php` (sklad.php box + štítek „📦 máme na centrále“; kartoteka.php?id= box „máme skladem / šlo z volného skladu“).
- Web: `sklad-centrala.js` (v objednavka-nova, poptavka-nova, nabidka-vyber za `poptavka-dvere-nova.js`) se ptá `https://formulare.dvere.app/sklad-shoda.php` (veřejné, jen počty kusů, CORS `povolene_origin`) a ukáže zelené upozornění „Tyhle dveře máme skladem na centrále“; v objednávce zaškrtnutí připíše řádek do interní poznámky. Nic neblokuje. Příplatek za expresní / odpolední montáž ze skladu zatím není (výši musí určit Zdeněk).
- Od odpoledne 11. 12. 2026 (Zdeněk): na volný sklad jde **jen PREMIUM 60 od KV Doors** – model napevno (`SV_MODEL`), dekor jako dlaždice s obrázky odstínů PREMIUM 60 z webu (`SV_DEKORY`, `userFiles/barva-dveri/premium60/ctverce/`), šířka 80/90, kování 3 varianty (`SV_KOVANI`); žádné `<datalist>` (v Androidu nejde vybrat). Tlačítko „📸 Vyfotit štítek“ (akce `stitek`, stejné čtení přes `lib/pomocnik.php` jako `sklad-kody.php`, počítá se do denního limitu Pomocníka) předvyplní druh, dekor, stranu a šířku, kód ze štítku dá do poznámky; kód naučený ve čtečce (`sklad_kody`) má přednost. Při změně odstínů PREMIUM 60 upravit i `SV_DEKORY`.
- Od večera 11. 12. 2026 (Zdeněk): **každý díl se přijímá zvlášť se svým štítkem** – křídlo, zárubeň, **práh** (nový druh `prah`: dekor + šířka, vždy v barvě křídla) a kování; „se zárubní“ při příjmu zrušeno. **Sestava se páruje při vydání dveří**: nabízí se jen zárubeň se stejným dekorem, stranou a šířkou a práh se stejným dekorem (a šířkou); server smíšenou sestavu (např. dub + antracit) odmítne (`chyba=sestava`). Volně se kombinuje jen kování (předvybere se to, co sedí na objednávku). Díly vydané s dveřmi mají `sada` = id dveří a „Vrátit na sklad“ dveří je vrátí s nimi. Kusy skladem jde **upravit** (✏️ dekor, strana, šířka, kování, popis, poznámka; sloupce `upraveno`, `upravil`). Záloha před změnou: NAS `/docker/formulare/zaloha-20261211-volny-sklad-3/`.
- Od 17:30 11. 12. 2026 (Zdeněk: na širším monitoru „rozbité“, načtení ze štítku se nepovedlo): seznam kusů v `sklad-volne.php` je **karty na každé šířce** (tabulka `#kusy` bez hlavičky). V ✏️ Upravit je u křídla/zárubně/prahu/kování tlačítko **„📸 Načíst štítek k tomuto kusu“**: kus se zadá ručně a štítek se k němu jen přiloží – kód jde do poznámky, rozdíly (druh, barva, strana, šířka) se ukážou žlutě a přepíšou se jen po „Převzít ze štítku“ a uložení. Záloha v3: NAS `/docker/formulare/zaloha-20261211-volny-sklad-3/v3-pred-kartami/`. Kus zadaný jako „Jiné“ (Zdeněk tak měl práh #6) jde v ✏️ Upravit převést na práh / zárubeň / křídlo / kování (pole `novy_druh`); rychlá volba „Práh“ u Jiné zrušena. Záloha v4: `.../zaloha-20261211-volny-sklad-3/v4-pred-prevodem/`.
- Nový vzhled od 23:30 11. 12. 2026 (Zdeněk: „srozumitelněji a hezčí graficky“): modrá hlavička se 3 kroky (načti díly → páruje se při vydání → vydej k objednávce) a počty podle druhů + počet kompletních sad, box „🎨 Co máme podle barev“ (obrázek odstínu, levé/pravé po šířkách, „Do sady chybí“), kusy rozdělené do barevných oddílů (křídla, zárubně, prahy, kování, zámky, ⚠️ Nezařazené), karty s obrázkem dekoru. U „Jiné“ Upravit předvybere druh/barvu/šířku podle popisu. Vše jen ve výpisu (funkce `sv_vzorek`, `sv_nazev`, `sv_tagy`), akce beze změny. Záloha v5: `.../zaloha-20261211-volny-sklad-3/v5-pred-vzhledem/` (+ formulare.sqlite).
- **Dveře na náš sklad bez objednávky zákazníka** (Zdeněk 11. 12. 2026 večer): na `sklad.php` v „K objednání“ box „➕ Přidat dveře na náš sklad“ (barva, strana dovnitř, šířka 80/90, kování, „jen křídlo“, počet). Tabulka `sklad_volne_obj`, funkce `svo_*` v NAS `lib/sklad-volne-obj.php`. Jdou na list pro sklad KV Doors jako „NA SKLAD“; po vyzvednutí (QR + PIN nebo ručně) se zapíšou do `sklad_volne` jako křídlo + zárubeň + práh + kování (nespárované, štítek se načte v ✏️ Upravit). Čtečka kódů (`sklad-kody.php?list=`) je zatím nezná.
- Nový vzhled `sklad.php` a `dodavatel.php` (11. 12. 2026, Zdeněk): modrá hlavička s kroky a počty, oddíly s kartami (u PREMIUM 60 obrázek odstínu `sk_vzorek`), logika akcí beze změny. Záloha: NAS `/docker/formulare/zaloha-20261211-sklad-vzhled/` (sklad.php, dodavatel.php, sklad-volne.php, formulare.sqlite).
- **Expresní montáž ze skladu** (Zdeněk 11. 12. 2026): příplatek **3 000 Kč** (v ceníku formuláře, tj. s 12 % DPH jako ostatní ceny; Zdeněk potvrdil 11. 12. 2026: včetně DPH), jen když zákazník sám chce termín mimo pořadí; když odpoledne montujeme kvůli našemu vytížení, neúčtuje se. **Ne v pátek.** Web: skrytá položka `expres` v `MODELS.premium60.order.extras` (`poptavka-dvere-nova.js`, `skryte: true`), ukáže ji `sklad-centrala.js` po zaškrtnutí „Vzít z volného skladu“ (i v zeleném pruhu); pátek u `termin_datum` = chyba formuláře. NAS: `sv_predani_hook()` v `lib/sklad-volne.php` (z `lib/menu.php`) na predani.php varuje a ptá se při uložení pátku, když má objednávka v `polozky` „Expresní montáž…“.

## Návod k chytrému zámku tedee PRO e-mailem při předání (od 14. 12. 2026)
- PDF `dokumenty/navody/tedee-pro-navod.pdf` (5 stran, naše hlavička, vlastní SVG ilustrace – žádné obrázky tedee) ze šablony `tools/tedee-navod/navod.tpl.html` (`python3 tools/tedee-navod/build.py`). Obsah jen z oficiálních zdrojů tedee (knowledge base: párování, kalibrace, nabíjení PRO, Apple Home, role, nastavení; příručka TLV1.0). Automatické odemykání záměrně není (tedee si protiřečí, zda potřebuje Bridge). Na webu není odkaz v menu.
- NAS `lib/tedee-navod.php`: při prvním zápisu předání (obaly `predani.php` / `predani-podpis.php` nad `predani-zaklad.php` / `predani-podpis-zaklad.php`) pošle zákazníkovi se zámkem (`data_json.tedee` mimo „Bez…“, nebo položka tedee / TD Pro / Chytrý zámek) e-mail s PDF; jednou za objednávku (tabulka `tedee_navod`), kopie zvlášť na chci@. PDF si stáhne z webu do `/data/cache/tedee-navod-pro.pdf` (obnova po 7 dnech). Ruční odeslání a přehled: `tedee-navod.php`. `TN_ZAPNUTO` přepíná ostrý provoz.
- Změna PDF = upravit šablonu, spustit build, push; NAS novou verzi převezme nejpozději do 7 dnů (nebo smazat cache).
