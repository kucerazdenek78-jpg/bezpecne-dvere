#!/usr/bin/env python3
"""PDF návod k chytrému zámku tedee PRO (14. 12. 2026) -> dokumenty/navody/tedee-pro-navod.pdf.
Šablona navod.tpl.html ({{LOGO}} = userFiles/email/logo-bila.png jako data URI), tisk přes headless Chrome (A4, 5 stran).
NAS (lib/tedee-navod.php) si PDF stáhne z webu do /data/cache/tedee-navod-pro.pdf a obnovuje ho po 7 dnech."""
import base64, pathlib, subprocess, tempfile
koren = pathlib.Path(__file__).resolve().parents[2]
tpl = (pathlib.Path(__file__).parent / 'navod.tpl.html').read_text(encoding='utf-8')
logo = base64.b64encode((koren / 'userFiles/email/logo-bila.png').read_bytes()).decode()
with tempfile.TemporaryDirectory() as d:
    h = pathlib.Path(d) / 'navod.html'
    h.write_text(tpl.replace('{{LOGO}}', 'data:image/png;base64,' + logo), encoding='utf-8')
    ven = koren / 'dokumenty/navody/tedee-pro-navod.pdf'
    subprocess.run(['google-chrome', '--headless=new', '--no-sandbox', '--disable-gpu', '--no-pdf-header-footer',
                    f'--print-to-pdf={ven}', h.as_uri()], check=True, capture_output=True)
    print(ven, ven.stat().st_size, 'B')
