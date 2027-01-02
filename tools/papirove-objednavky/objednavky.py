#!/usr/bin/env python3
"""Papírové objednávky prodejce prodejce/objednavka-*.pdf (záloha při výpadku systému).

Od 15. 12. 2026 (Zdeněk): objednávky se dělají v systému, papír jen při výpadku. Předlohy se generují odsud,
aby seděly se systémem:
  - smluvní ujednání = doslova LEGAL z poptavka-pdf/poptavka-pdf-nova.js (vč. doložek čl. 5.6 a 5.7 OP),
  - platební podmínky na IČO = texty z platba/platba.js (ICO_PROC, ICO_DOPLATEK, ICO_KLICE),
  - ceny, odstíny, kování a příplatky = MODELS v poptavka-dvere-nova.js (skript ceny zkontroluje a při rozdílu skončí chybou),
  - záruka = podminky-prodlouzeni-zaruky.html (2 roky + bonus až 12 měsíců, prodloužení 5 / 10 let v aplikaci).
Původní předlohy (revize 10/2026, Chromium z HTML, zdroj nebyl v repu) jsou v historii gitu.

Použití:  python3 tools/papirove-objednavky/objednavky.py   → prodejce/objednavka-*.pdf (+ náhledy /tmp/pap-nahled-*.png)
Potřebuje: google-chrome (headless), pdftoppm, pdfinfo. Výsledek musí být 1 strana A4 (skript hlídá).
Na NAS: kartotéka bere PDF z data/prodejce-soubory (prodejce-soubor.php); starou kopii tam je potřeba nahradit
nebo smazat (pak si ji kartotéka stáhne z webu znovu).
"""
import base64
import html
import json
import re
import subprocess
import sys
import tempfile
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
TU = Path(__file__).resolve().parent
REVIZE = '1/2027'
E = html.escape


def js_legal():
    s = (ROOT / 'poptavka-pdf' / 'poptavka-pdf-nova.js').read_text(encoding='utf-8')
    m = re.search(r'var LEGAL = (\[.*?\]);', s, re.S)
    return json.loads(m.group(1))


def js_platba():
    s = (ROOT / 'platba' / 'platba.js').read_text(encoding='utf-8')
    proc = int(re.search(r'var ICO_PROC = (\d+);', s).group(1))
    dopl = re.search(r"var ICO_DOPLATEK = '([^']+)';", s).group(1)
    klice = re.search(r"var ICO_KLICE = '([^']+)';", s).group(1)
    return proc, dopl, klice


def kontrola_cen():
    s = (ROOT / 'poptavka-dvere-nova.js').read_text(encoding='utf-8')
    chyby = []
    for klic, cena, bezna in [('premium60', 42500, None), ('extreme54', 32890, None), ('magnum56', 36990, None), ('securido65', 37890, None)]:
        m = re.search(klic + r": \{.*?price: (\d+)(?:, regular: (\d+))?", s, re.S)
        if not m or int(m.group(1)) != cena or (int(m.group(2) or 0) or None) != bezna:
            chyby.append(f'{klic}: v poptavka-dvere-nova.js je {m.group(1) if m else "?"} / {m.group(2) if m else "?"}, v předloze {cena} / {bezna}')
    if 'var DOPRAVA = [[40, 0], [80, 1200]]' not in s:
        chyby.append('DOPRAVA v poptavka-dvere-nova.js se změnila (předloha: do 40 km zdarma, 41–80 km 1 200 Kč)')
    if 'var SCHODY = 250;' not in s:
        chyby.append('SCHODY se změnily (předloha 250 Kč/patro)')
    if chyby:
        sys.exit('Ceny v předloze nesedí se systémem – uprav MODELY v tomto skriptu:\n  ' + '\n  '.join(chyby))


def kc(n):
    return f'{n:,}'.replace(',', '.') + ',-Kč'


ZARUKA = ('Základní záruka 2 roky; bonus až +12 měsíců za registraci a recenzi v aplikaci Moje dveře (při pravidelné údržbě). '
          'Prodloužení na 5 let 1.500,-Kč / 10 let 3.000,-Kč v aplikaci do 6 měsíců od předání.')
# tedee GO2 se prodává od 1. 1. 2027 (tedee-go2/go2.js), na papír se dostane při prvním generování po tomto datu
GO2 = ' &nbsp;–&nbsp; tedee GO2 stříbrná 4.990,-Kč' if date.today() >= date(2027, 1, 1) else ''
DOPRAVA = 'Doprava v ceně do 40 km / 41–80 km 1.200,-Kč / nad 80 km dle dohody'

# řádky parametrů: (popisek, střed, vpravo); vpravo je u všech modelů stavební část
MODELY = {
    'premium-60': {
        'nazev': 'PREMIUM 60', 'cena': 42500, 'akce': None,   # od 1. 1. 2027 bez slev (commit 00637e3)
        'barvy': ['<b>Barva dveří (skladem):</b> Černá perleť – Dub – Ořech – Světlé wenge – Bílá – Antracit',
                  '<b>Na objednávku:</b> Bílá wenge – Ocelově šedá (+4.000 Kč, 8–12 týdnů)',
                  '<b>Barva zárubně:</b> dle dekoru dveří'],
        'param': [('Otvírání:', 'dovnitř &nbsp;&nbsp;&nbsp; levé / pravé', 'VÝTAH / SCHODY +250 Kč/patro'),
                  ('Kování + kukátko:', 'hranaté INOX – zaoblené ČERNÉ (černé krytky a kukátko)', 'BETON / CIHLA tloušťka: _____ cm'),
                  ('Kování:', 'klika/koule &nbsp;&nbsp; s překrytím', '<i>Práh nerez s těsněním v dekoru dveří</i>'),
                  ('Rozměr:', '80 &nbsp;&nbsp;&nbsp; 90 (ověříme)', 'tloušťka zárubně &nbsp; 11,5 cm')],
        'vybava': ['Vložka s olivou 5+2 klíče, barva dle kování &nbsp;&nbsp;&nbsp; klíče navíc ……… ks á 400,-Kč',
                   'Chytrý zámek tedee PRO (montáž zdarma): &nbsp; ne &nbsp;–&nbsp; stříbrná 9.799,-Kč &nbsp;–&nbsp; černá 9.799,-Kč' + GO2],
        'zaloha': 'Rezervace: 10.000,-Kč',
    },
    'extreme-54': {
        'nazev': 'EXTREME 54', 'cena': 32890, 'akce': None,
        'barvy': ['<b>Barva dveří:</b> Ořech natura (sklad) – Dub natura (sklad) – Ořech bělený – Bílá – Antracit <span class="m">/dekory CPL/</span>',
                  '<b>Příplatkové barvy:</b> Beton tmavý – Dub Milano 4 (+5.000 Kč)',
                  '<b>Barva zárubně:</b> Hnědá matná (sklad) – Béžová matná – Bílá matná – Šedá – Antracit – Černá'],
        'param': [('Otvírání:', 'dovnitř &nbsp;&nbsp;&nbsp; levé / pravé', 'VÝTAH / SCHODY +250 Kč/patro'),
                  ('Kování:', 'klika/koule &nbsp;&nbsp; klika/klika', 'BETON / CIHLA tloušťka: _____ cm'),
                  ('Barva kování:', 'INOX, stříbrné kukátko (v ceně) – ČERNÉ +500 Kč – BRONZ +500 Kč', '<i>Práh nerez s těsněním 120 mm</i>'),
                  ('Rozměr:', '80 &nbsp;&nbsp;&nbsp; 90 (ověříme)', 'tloušťka zárubně &nbsp; 15 cm &nbsp;&nbsp; 10 cm')],
        'vybava': ['Základ 3 klíče 0,-Kč &nbsp;&nbsp;&nbsp; klíče navíc ……… ks á 400,-Kč',
                   'Vložka s vrtulkou a 5 klíči 1.000,-Kč'],
        'zaloha': 'Záloha: ___________ &nbsp;&nbsp;&nbsp;&nbsp; (dveře skladem 0,-Kč, dveře na objednávku 10.000,-Kč)',
    },
    'magnum-56': {
        'nazev': 'MAGNUM 56', 'cena': 36990, 'akce': None,
        'barvy': ['<b>Barva dveří:</b> Bílá – Dub sonoma – Světlý ořech – Tmavý ořech – Zlatý dub – Venge – Dub přírodní – Antracit (+1.000 Kč) – Beton (+1.000 Kč)',
                  '<b>Barva zárubně:</b> dle dekoru dveří &nbsp;<span class="m">(všechny odstíny na objednávku)</span>'],
        'param': [('Otvírání:', 'dovnitř / ven &nbsp;&nbsp;&nbsp; levé / pravé', 'VÝTAH / SCHODY +250 Kč/patro'),
                  ('Kování:', 'klika/koule (v ceně) – koule černá +1.500 Kč – klika/klika +500 Kč – klika/klika černá +2.000 Kč', 'BETON / CIHLA tloušťka: _____ cm'),
                  ('Kukátko:', 'Delta (v ceně) – Delta černá +150 Kč – Kyklop +600 Kč – Kyklop černá +750 Kč', '<i>Práh hliníkový s tepelným mostem</i>'),
                  ('Rozměr:', '80 &nbsp;&nbsp;&nbsp; 90', 'tloušťka zárubně &nbsp; 15 cm &nbsp;&nbsp; 9 cm'),
                  ('Vložka:', 'nesjednocené, 5+5 klíčů (v ceně) – sjednocené, vrtulka nahoře, 5 klíčů +1.500 Kč – vrtulky dole i nahoře, 7 klíčů +2.000 Kč', '')],
        'vybava': ['Klíče navíc ……… ks á 400,-Kč &nbsp;&nbsp;&nbsp; Držák věnečku 299,-Kč',
                   'Omezovač otevírání (jen pro 15 cm zárubeň) +800,-Kč &nbsp;&nbsp;&nbsp; Zednické práce ……………… Kč'],
        'zaloha': 'Záloha: ___________',
    },
    'securido-65': {
        'nazev': 'SECURIDO 65', 'cena': 37890, 'akce': None,
        'barvy': ['<b>Barva dveří + zárubeň:</b> Bílá – Šedá – Mocca – Antracit – Kombi: bílá, černá zárubeň a kování (+2.000 Kč)',
                  '<b>Dekor HLADKÉ / ELEGANT:</b> Dub Artisan – Ořech – Mahagon &nbsp;<span class="m">(všechny odstíny na objednávku)</span>'],
        'param': [('Otvírání:', 'dovnitř &nbsp;&nbsp;&nbsp; levé / pravé', 'VÝTAH / SCHODY +250 Kč/patro'),
                  ('Kování:', 'klika/koule &nbsp;&nbsp; klika/klika', 'BETON / CIHLA tloušťka: _____ cm'),
                  ('Kliky:', 'hranaté / oblé &nbsp;&nbsp; chrom matný / černé (v ceně)', '<i>Práh nerez s těsněním</i>'),
                  ('Rozměr:', '80 &nbsp;&nbsp;&nbsp; 90 (+1.500 Kč)', 'tloušťka zárubně &nbsp; 10 cm &nbsp;&nbsp; 15 cm')],
        'vybava': ['Vložka 6+2 klíče &nbsp;&nbsp;&nbsp; klíče navíc ……… ks á 400,-Kč',
                   'Zednické práce: panel 11 cm pouzdro 0,-Kč – zapuštěné pouzdro 2.000,-Kč – cihla do 16 cm 2.000,-Kč – cihla 17 cm a víc 3.000,-Kč'],
        'zaloha': 'Rezervace: 10.000,-Kč',
    },
}

CSS = '''
@page{size:A4;margin:0}
*{box-sizing:border-box}
body{margin:0;font-family:"Liberation Serif",serif;color:#000;font-size:9.9pt}
.str{width:210mm;height:297mm;padding:7mm 13mm 6mm 15mm;overflow:hidden;position:relative}
.hl{display:flex;align-items:center;gap:8mm}.hl img{width:30mm}
.hl .z{font-family:"Liberation Sans",sans-serif;font-size:7.4pt;line-height:1.35}
.hl a{color:#1a4fd1;text-decoration:none}
h1{font-weight:normal;font-size:13.5pt;text-align:center;margin:2.6mm 0 .4mm}
.norma{text-align:center;font-style:italic;font-size:8.6pt;margin-bottom:1.6mm}
.r{margin:0 0 1.25mm}.m{font-size:8.6pt}
.tab{display:grid;grid-template-columns:28mm 1fr 52mm;column-gap:3mm;row-gap:.9mm;margin:1.4mm 0 1.4mm}
.cena{font-family:"Liberation Sans",sans-serif;font-weight:bold;font-size:10.4pt;margin:1.4mm 0 1.4mm}.cena .a{color:#e00000;margin-left:8mm}
.v div{margin:0 0 .7mm}
.celk{font-size:12.5pt;margin:1.2mm 0 1.1mm}.celk small{font-size:7pt;font-style:italic}
.ico{border:1px solid #000;padding:1.4mm 2mm;margin:1mm 0 1.2mm;font-size:8.8pt;line-height:1.3}
.leg{font-family:"Liberation Sans",sans-serif;font-size:6.4pt;line-height:1.24;text-align:justify}
.leg p{margin:0 0 .8mm}
.pod{display:grid;grid-template-columns:1fr 1fr;margin-top:2mm;font-size:9.2pt;row-gap:.6mm}
.pata{position:absolute;left:15mm;right:13mm;bottom:6mm;display:flex;justify-content:space-between;align-items:flex-end;font-size:8.6pt}
.pata .w{font-family:"Liberation Sans",sans-serif;font-weight:bold;font-size:12pt}
.zv{font-size:8.6pt;margin:0 0 1.6mm}
'''


def stranka(slug, m, legal, ico):
    proc, dopl, klice = ico
    logo = 'data:image/png;base64,' + base64.b64encode((TU / 'logo.png').read_bytes()).decode()
    akce = f'<span class="a">v AKČNÍ CENĚ: {kc(m["akce"])}</span>' if m['akce'] else '<span class="a">v AKČNÍ CENĚ: ……………….,-Kč</span>'
    tab = ''.join(f'<div>{a}</div><div>{b}</div><div>{c}</div>' for a, b, c in m['param'])
    vyb = ''.join(f'<div>{x}</div>' for x in [DOPRAVA] + m['vybava'] + [ZARUKA, 'Jiná příplatková výbava .......................'])
    leg = ''.join(f'<p>{E(p)}</p>' if not p.startswith('Výslovná žádost') else f'<p><b>{E(p)}</b></p>' for p in legal)
    return f'''<section class="str">
<div class="hl"><img src="{logo}" alt=""><div class="z">Zhotovitel: Zdeněk Kučera, Zd. Štěpánka 2764/1, Most. IČO: 64682676, DIČ: CZ7801242768,<br>bankovní spojení: RB Teplice, číslo účtu: 1821576001/5500<br>Vzorkovna: KK SYSTEM, Obchodní 36, Most, <a>www.kksystem.cz</a></div></div>
<h1>Objednávka <b>protipožárních</b> bezpečnostních dveří <b>{m["nazev"]}</b> č. &nbsp;&nbsp;&nbsp; ……./{date.today().year}</h1>
<div class="norma">Dveře splňují normu požárního uzávěru dle § 6 a 7 vyhl. MV č. 246/2001 Sb., o požární prevenci</div>
<div class="r">Objednatel: &nbsp;Jméno a příjmení: ………………………………………………. Číslo OP…………………pro likvidaci odpadu</div>
<div class="r">Adresa: ……………………………………………………………………….………………</div>
<div class="r">patro: ………………………. Zvonek……..</div>
<div class="r">tel. č.: ………………………. &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; e-mail: …………………………………</div>
<div class="r">Fakturace na firmu / OSVČ / SVJ: &nbsp;název ……………………………………… IČO ……………………</div>
{''.join(f'<div class="r">{b}</div>' for b in m["barvy"])}
<div class="tab">{tab}</div>
<div class="cena">Dveře {m["nazev"]} &nbsp;{kc(m["cena"])}{akce}</div>
<div class="v">{vyb}</div>
<div class="celk">Celková cena &nbsp;s DPH 12% &nbsp;.........................................................................<small>DPH bude vyčísleno na konečné faktuře.</small></div>
<div class="r">{m["zaloha"]} &nbsp;&nbsp;&nbsp;&nbsp; zaplaceno: &nbsp;☐ hotově na prodejně &nbsp; ☐ převodem (VS = číslo objednávky)</div>
<div class="r">Doplatek: &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; Kč po montáži <b>HOTOVĚ!</b></div>
<div class="ico"><b>Objednávka na IČO (firma, OSVČ, SVJ)</b> – zaškrtněte jednu možnost:<br>
☐ záloha {proc} % z ceny ……………… Kč po potvrzení objednávky; doplatek {E(dopl)}. {E(klice)}<br>
☐ rezervační poplatek 10.000,-Kč a doplatek hotově na místě po montáži</div>
<div class="r">Termín montáže odhad……………….., telefonicky dopředu dohodneme přesný termín s týdenním předstihem.</div>
<div class="leg">{leg}</div>
<div class="pod"><div>Dne</div><div>Zdeněk Kučera, KK SYSTEM</div><div></div><div>Zd. Štěpánka 2764/1, 43401 Most</div>
<div>Závazně objednávám &nbsp;&nbsp;&nbsp;&nbsp; …………………………..</div><div>+420 725 559 235, +420 471 008 994</div></div>
<div class="pata"><div>Revize {REVIZE} &nbsp;·&nbsp; záloha při výpadku systému<br>scan – akceptace – vyroba - objednano</div><div class="w">WWW.BEZPECNE-DVERE.CZ</div><div>Dotazy: chci@bezpecne-dvere.cz</div></div>
</section>'''


def main():
    kontrola_cen()
    legal, ico = js_legal(), js_platba()
    if len(legal) != 6 or not legal[5].startswith('Výslovná žádost') or 'čl. 5.6 a 5.7' not in legal[2]:
        sys.exit('LEGAL v poptavka-pdf-nova.js nemá očekávanou podobu (6 odstavců, poslední žádost o montáž, doložka čl. 5.6 a 5.7) – zkontroluj ručně.')
    with tempfile.TemporaryDirectory() as tmp:
        for slug, m in MODELY.items():
            h = Path(tmp) / f'{slug}.html'
            h.write_text(f'<!doctype html><html lang="cs"><head><meta charset="utf-8"><style>{CSS}</style></head><body>{stranka(slug, m, legal, ico)}</body></html>', encoding='utf-8')
            out = ROOT / 'prodejce' / f'objednavka-{slug}.pdf'
            subprocess.run(['google-chrome', '--headless=new', '--no-sandbox', '--disable-gpu', '--no-pdf-header-footer',
                            f'--print-to-pdf={out}', h.as_uri()], check=True, capture_output=True)
            stran = re.search(r'Pages:\s+(\d+)', subprocess.run(['pdfinfo', str(out)], capture_output=True, text=True).stdout).group(1)
            if stran != '1':
                sys.exit(f'{out.name}: {stran} strany – text se nevejde na 1 A4, zmenši písmo v CSS.')
            subprocess.run(['pdftoppm', '-r', '80', '-png', '-singlefile', str(out), f'/tmp/pap-nahled-{slug}'], check=True)
            print('OK', out.relative_to(ROOT))


if __name__ == '__main__':
    main()
