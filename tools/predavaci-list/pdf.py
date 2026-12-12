"""Sestaví prodejce/predavaci-list.pdf z pl.html (verze 12/2026) a vypíše souřadnice políček v pt (od horního okraje),
které používá buildHandover v poptavka-pdf/poptavka-pdf-nova.js (objekt PL) a kontrola tools/aktualizace_predloh.py --check (PL_POLICKA).
Po změně rozvržení: python3 tools/predavaci-list/pdf.py → přenést vypsané hodnoty do PL a PL_POLICKA.
QR kódy reg.svg (zástupný, registrace-zaruky.html) a google.svg (recenze Google) jsou hotové soubory; QR „Moje dveře“ a předávací QR kreslí web.
Potřebuje Playwright (Python) a písmo Inter; prohlížeč: PL_CHROME, jinak /usr/bin/google-chrome, jinak Chromium Playwrightu."""
import json, os
from pathlib import Path
from playwright.sync_api import sync_playwright
d = Path(__file__).resolve().parent
chrome = os.environ.get('PL_CHROME') or ('/usr/bin/google-chrome' if Path('/usr/bin/google-chrome').exists() else None)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome) if chrome else p.chromium.launch()
    pg = b.new_page(viewport={'width': 795, 'height': 1123}); pg.goto((d / 'pl.html').as_uri()); pg.wait_for_timeout(600)
    pole = pg.evaluate("""() => { const k = 0.75, o = {};   // CSS px → pt
      const r = el => { const b = el.getBoundingClientRect(); return { x: +(b.left * k).toFixed(1), y: +(b.top * k).toFixed(1), w: +(b.width * k).toFixed(1), h: +(b.height * k).toFixed(1) }; };
      document.querySelectorAll('[data-pole]').forEach(el => { const x = r(el), s = el.querySelector('span'); o[el.dataset.pole] = s ? Object.assign(x, { linka: r(s) }) : x; });
      ['qr-moje', 'qr-predani'].forEach(id => o[id] = r(document.getElementById(id)));
      o.pretece = document.querySelector('.pg').scrollHeight > document.querySelector('.pg').clientHeight + 1;
      return o; }""")
    pg.pdf(path=str(d.parent.parent / 'prodejce' / 'predavaci-list.pdf'), width='8.2767in', height='11.6933in', print_background=True, page_ranges='1'); b.close()
print(json.dumps(pole, ensure_ascii=False, indent=1))
