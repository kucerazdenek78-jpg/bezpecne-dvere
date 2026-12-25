#!/usr/bin/env python3
"""PREMIUM 60 Černá perleť do přepínače dekoru: přebarvení úvodní fotky (světlé wenge).

Tvar dveří, zárubeň, hranaté kování INOX a kukátko zůstávají z původní fotky
userFiles/dvere/premium-60-hero.webp, mění se jen barva ploch. Barva a jemné zrno jsou podle
vzorku výrobce userFiles/barva-dveri/premium60/ctverce/premium-60-cerna-perlet.png.
Výstup: userFiles/dvere/premium-60-cerna-perlet.webp (stejný rozměr).
Spuštění z kořene repa: python3 tools/premium60/cerna_hero.py
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SRC = 'userFiles/dvere/premium-60-hero.webp'
VZOREK = 'userFiles/barva-dveri/premium60/ctverce/premium-60-cerna-perlet.png'
OUT = 'userFiles/dvere/premium-60-cerna-perlet.webp'
S = 4  # převzorkování masek kvůli hladkým hranám

im = Image.open(SRC).convert('RGBA')
W, H = im.size
o = np.asarray(im).astype(np.float32)
rgb, a = o[..., :3], o[..., 3]
lum = rgb.mean(2)


def maska(body):
    m = Image.new('L', (W * S, H * S), 0)
    ImageDraw.Draw(m).polygon([(x * S, y * S) for x, y in body], fill=255)
    return np.asarray(m.resize((W, H), Image.BOX)).astype(np.float32) / 255


# plochy změřené na fotce (px)
CASTI = {
    'kridlo': [(46.5, 47), (532, 70), (532, 1152), (46.5, 1172.5)],
    'ram_l': [(16, 0), (46.5, 0), (46.5, 1190), (16, 1190)],
    'ram_h': [(46.5, 0), (546, 24), (546, 61.5), (46.5, 37.5)],
    'ram_p': [(546, 24), (580, 24), (580, 1168), (546, 1169.5)],
    'osteni': [(532, 70), (546, 61.5), (546, 1161), (532, 1152)],
    'dole': [(46.5, 1172.5), (532, 1152), (546, 1161), (46.5, 1183.5)],
    'prah': [(46.5, 1183.5), (546, 1161), (546, 1169.5), (46.5, 1192)],
}
BARVA = {  # odečteno ze vzorku výrobce; zárubeň je na něm o trochu světlejší než křídlo
    'kridlo': (31, 32, 32), 'ram_l': (38, 39, 39), 'ram_h': (42, 43, 43), 'ram_p': (40, 41, 41),
    'osteni': (21, 22, 22), 'dole': (24, 25, 25), 'prah': (46, 47, 47),
}

yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
# tmavý podklad pod všemi plochami, ať mezi nimi neprosvítá béžová
celek = maska([(16, 0), (580, 0), (580, 1168), (546, 1169.5), (46.5, 1192), (16, 1192)])[..., None]
nova = rgb * (1 - celek) + 22 * celek

# jemné zrno povrchu z pravé půlky vzorku výrobce
v = np.asarray(Image.open(VZOREK).convert('L').crop((195, 10, 355, 345))).astype(np.float32)
v = v - np.asarray(Image.fromarray(v.astype(np.uint8)).filter(ImageFilter.GaussianBlur(12))).astype(np.float32)
v = np.concatenate([v, v[::-1]], 0)
v = np.concatenate([v, v[:, ::-1]], 1)
zrno = np.tile(v, (H // v.shape[0] + 1, W // v.shape[1] + 1))[:H, :W]

for jmeno, body in CASTI.items():
    m = maska(body)
    c = np.array(BARVA[jmeno], np.float32)
    st = np.ones((H, W), np.float32)
    if jmeno == 'kridlo':
        # stín pod horní zárubní podle původní fotky (vzdálenost od šikmé hrany)
        d = yy - (47 + (xx - 46.5) * 23 / 485.5)
        st *= 0.35 + 0.65 * np.clip(d / 70, 0, 1) ** 0.7
        st *= 0.80 + 0.20 * np.clip((xx - 46.5) / 45, 0, 1)
        # měkký odlesk vpravo nahoře jako na snímku výrobce, dole ztmavení
        st *= 1 + 0.75 * np.exp(-(((xx - 470) / 170) ** 2 + ((yy - 230) / 210) ** 2))
        st *= 1.06 - 0.22 * yy / H
    elif jmeno.startswith('ram'):
        st *= 1.10 - 0.25 * yy / H
    if jmeno == 'ram_l':
        st *= 1 + 0.45 * np.exp(-((xx - 45) / 1.3) ** 2)
    if jmeno == 'ram_h':
        st *= 1 + 0.45 * np.exp(-((yy - (36.5 + (xx - 46.5) * 24 / 499.5)) / 1.3) ** 2)
    if jmeno == 'ram_p':
        st *= 1 + 0.40 * np.exp(-((xx - 547) / 1.3) ** 2)
    plocha = c * st[..., None] + (zrno * 0.3)[..., None]
    nova = nova * (1 - m[..., None]) + plocha * m[..., None]

# spáry rohů zárubně
for body in ([(46, 8), (47, 8), (47, 38), (46, 38)], [(545.5, 32), (546.5, 32), (546.5, 62), (545.5, 62)]):
    m = maska(body)[..., None]
    nova = nova * (1 - m) + 12 * m

# kování a kukátko: ponechat z původní fotky (kov je bez barevného nádechu, dřevo je béžové)
sat = (rgb.max(2) - rgb.min(2)) / np.maximum(rgb.max(2), 1)
kov = np.clip((0.20 - sat) / 0.10, 0, 1)
box = np.zeros((H, W), np.float32)
box[491:631, 49:77] = 1
box[533:552, 56:134] = 1
stit = np.zeros((H, W), np.float32)
stit[493:629, 51:75] = 1
kov = np.maximum(kov * box, stit)
kuk = np.clip(1 - (np.hypot(xx - 289, yy - 362) - 6), 0, 1)
kov = np.maximum(kov, kuk)
kov = np.asarray(Image.fromarray((kov * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.5))).astype(np.float32) / 255
seda = np.repeat(lum[..., None], 3, 2)
nova = nova * (1 - kov[..., None]) + seda * kov[..., None]

# horní hrana zárubně: na světlé fotce schodovitá, na černé by to bylo vidět
hrana = maska([(16, 7), (46.5, 8.5), (546, 32.5), (573.5, 33.5), (573.5, 60), (16, 60)])
nahore = (yy < 45) & (xx >= 16)
a = np.where(nahore & (xx < 570), hrana * 255, np.where(nahore, np.minimum(a, hrana * 255), a))

out = np.dstack([np.clip(nova, 0, 255), a]).round().astype(np.uint8)
out[a == 0] = 0
Image.fromarray(out, 'RGBA').save(OUT, quality=90, method=6)
