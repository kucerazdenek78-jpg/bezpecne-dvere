#!/usr/bin/env python3
"""PREMIUM 60 Černá perleť do přepínače dekoru (dvere-dekor.js).

Zdroj: snímek výrobce https://gerda.pl/wp-content/uploads/2019/12/Premium-Czarny-wew.jpeg
(dekor FKC černá, vnitřní strana), uložený vedle skriptu. Odstraní horní přídavný zámek
(Zdeněk 25. 12. 2026: PREMIUM 60 u nás má jeden zámek) a usadí dveře na plátno 580×1190
jako premium-60-hero.webp. Spuštění z kořene repa: python3 tools/premium60/cerna_hero.py
"""
import numpy as np
from PIL import Image, ImageFilter

SRC = 'tools/premium60/gerda-premium-czarny-wew.jpeg'
OUT = 'userFiles/dvere/premium-60-cerna-perlet.webp'
ZAMEK = (435, 269, 473, 322)  # x0, y0, x1, y1 včetně stínu kolem štítku

im = Image.open(SRC).convert('RGB')
a = np.asarray(im).astype(np.float32)
hladke = np.asarray(im.filter(ImageFilter.GaussianBlur(2))).astype(np.float32)
x0, y0, x1, y1 = ZAMEK

# barva plochy: plynulý přechod mezi levým a pravým okrajem; zrno povrchu z místa hned vlevo
t = np.linspace(0, 1, x1 - x0, dtype=np.float32)[None, :, None]
vlevo = hladke[y0:y1, x0 - 6:x0 - 3].mean(1, keepdims=True)
vpravo = hladke[y0:y1, x1 + 3:x1 + 6].mean(1, keepdims=True)
s = x1 - x0 + 8
zrno = (a - hladke)[y0:y1, x0 - s:x1 - s]
vypln = vlevo * (1 - t) + vpravo * t + zrno
m = np.zeros(a.shape[:2], np.uint8)
m[y0 + 1:y1 - 1, x0 + 1:x1 - 1] = 255
m = np.asarray(Image.fromarray(m).filter(ImageFilter.GaussianBlur(0.8))).astype(np.float32)[y0:y1, x0:x1, None] / 255
a[y0:y1, x0:x1] = a[y0:y1, x0:x1] * (1 - m) + vypln * m

# ořez světlé linky na okraji snímku, usazení ke spodní hraně plátna
d = Image.fromarray(a.clip(0, 255).round().astype(np.uint8)).crop((0, 2, 496, 998))
w = 570
d = d.resize((w, round(d.height * w / d.width)), Image.LANCZOS)
c = Image.new('RGBA', (580, 1190), (0, 0, 0, 0))
c.paste(d, ((580 - w) // 2, 1190 - d.height - 4))
c.save(OUT, quality=90, method=6)
