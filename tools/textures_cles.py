#!/usr/bin/env python3
"""Textures « neuf et un peu sale » de la clé à molette et des clés à tuyau du site.

Les textures d'origine (CC0 : Tool Pack 1 d'OpenGameArt, clé à tuyau de Poly Haven) montrent des clés très rouillées.
Ce script garde leur relief, leur occlusion et leur dessin, mais ramène la rouille à quelques piqûres et rend aux clés
à tuyau leur corps peint en rouge, leurs mâchoires et leur écrou en acier.

Usage : textures_cles.py <dossier des textures d'origine> <uv.json> <dossier public/equipment>
  dossier d'origine : cle-a-molette/{diff,mr,nor}.webp et cles-a-tuyau/{diff,arm,nor}.webp, cles-mixtes/diff.webp, tels qu'au commit 58314d3 ;
  uv.json : triangles de la clé à tuyau, [îlot, u0, v0, u1, v1, u2, v2] (îlots de src/models/cles-a-tuyau/forme.js).
"""
import json
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

orig, uvs, public = sys.argv[1:4]
N = 1024
rng = np.random.default_rng(12)


def lire(p):
    return np.asarray(Image.open(p).convert('RGB')).astype(np.float32) / 255


def ecrire(a, p, q=88):
    Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).save(p, quality=q, method=6)


def flou(a, r):
    return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255


def bruit(*couches):
    """Somme de bruits lisses [(taille des taches en px, poids)], ramenée à 0..1 (moyenne 0,5)."""
    out = np.zeros((N, N), np.float32)
    for t, w in couches:
        n = max(2, N // t)
        g = Image.fromarray((rng.random((n, n)) * 255).astype(np.uint8)).resize((N, N), Image.BICUBIC)
        out += w * (np.asarray(g).astype(np.float32) / 255 - 0.5)
    return np.clip(out / sum(w for _, w in couches) * 1.6 + 0.5, 0, 1)


def rampe(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mel(a, b, k):
    return a * (1 - k[..., None]) + np.asarray(b, np.float32) * k[..., None]


def rayures(n, longs, clair):
    im = Image.new('L', (N, N), 0)
    d = ImageDraw.Draw(im)
    for _ in range(n):
        x, y = rng.random(2) * N
        a, l = rng.normal(np.pi / 2, 0.7), rng.uniform(*longs)
        d.line([x, y, x + np.cos(a) * l, y + np.sin(a) * l], fill=int(rng.uniform(60, 255)), width=1)
    return np.asarray(im).astype(np.float32) / 255 * clair


# ------------------------------------------------------------------ clé à molette : chrome satiné, quelques piqûres
diff, mr = lire(f'{orig}/cle-a-molette/diff.webp'), lire(f'{orig}/cle-a-molette/mr.webp')
hors = diff.max(-1) < 0.05
rouille = (1 - rampe(0.3, 0.7, mr[..., 2])) * ~hors
coeur = rampe(0.8, 0.97, flou(rouille, 5)) * rampe(0.6, 0.8, bruit((26, 0.6), (5, 1)))  # seul le milieu des plages, et par endroits
trace = flou(rouille, 3) * 0.5  # là où était la rouille : métal terni
large, moyen, fin = bruit((200, 1), (70, 0.7)), bruit((40, 1), (14, 0.7)), bruit((4, 1), (2, 0.8))
c = np.ones((N, N, 3), np.float32) * np.float32([0.80, 0.795, 0.785]) * (0.93 + 0.14 * large + 0.05 * (fin - 0.5))[..., None]
c = mel(c, [0.44, 0.41, 0.37], trace * (0.5 + 0.6 * moyen))
c = mel(c, [0.29, 0.22, 0.165], coeur * 0.8)
r = rayures(900, (12, 90), 0.5)
c = c * (1 + 0.18 * r[..., None])
c[hors] = [0.78, 0.775, 0.765]
rug = 0.27 + 0.16 * (large - 0.4) + 0.12 * (moyen - 0.5) + 0.22 * trace + 0.1 * r
rug = rug * (1 - coeur) + 0.8 * coeur
met = 1 - 0.25 * trace - 0.65 * coeur
# Relief : les croûtes de rouille s'aplanissent, le marquage et les formes restent.
nor = lire(f'{orig}/cle-a-molette/nor.webp')
ecrire(mel(nor, [0.5, 0.5, 1], flou(rouille, 2) * 0.8), f'{public}/cle-a-molette/textures/nor.webp', 90)
ecrire(c, f'{public}/cle-a-molette/textures/diff.webp')
ecrire(np.dstack([mr[..., 0], np.clip(rug, 0.12, 1), met]), f'{public}/cle-a-molette/textures/mr.webp')

# ------------------------------------------------------------------ clés à tuyau : corps rouge, mâchoires et écrou d'acier
diff, arm = lire(f'{orig}/cles-a-tuyau/diff.webp'), lire(f'{orig}/cles-a-tuyau/arm.webp')
nor = lire(f'{orig}/cles-a-tuyau/nor.webp')
S = 2
ilots = Image.new('L', (N * S, N * S), 0)
d = ImageDraw.Draw(ilots)
for i, *t in json.load(open(uvs)):
    pts = [((t[k] % 1.0001) * N * S, (t[k + 1] % 1.0001) * N * S) for k in (0, 2, 4)]
    d.polygon(pts, fill=int(i) + 1, outline=int(i) + 1)
ilots = np.asarray(ilots.resize((N, N), Image.NEAREST))
corps = (ilots == 2)
# Débord autour des îlots (filtrage, mipmaps) : le corps gagne sur le fond.
fond = ilots == 0
debord = np.asarray(Image.fromarray((corps * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))) > 0
corps = corps | (fond & debord)
ao, met0 = arm[..., 0], arm[..., 2]
lum = diff.mean(-1)
large, moyen, fin = bruit((220, 1), (90, 0.8)), bruit((36, 1), (12, 0.8)), bruit((4, 1), (2, 0.8))
creux = 1 - rampe(0.25, 0.85, ao)
# Bosses et arêtes : là où la carte de relief tourne vite (dérivée), hors des creux.
nx, ny = nor[..., 0] - 0.5, nor[..., 1] - 0.5
courbe = np.abs(np.gradient(nx, axis=1) + np.gradient(-ny, axis=0))
arete = rampe(0.05, 0.16, flou(np.clip(courbe * 3, 0, 1), 1)) * rampe(0.5, 0.9, ao)
r = rayures(700, (15, 110), 1.0)
# Peinture : rouge un peu orangé, assombri dans les creux ; éclats où l'original montrait le métal, seulement par plages.
p = np.ones((N, N, 3), np.float32) * np.float32([0.62, 0.095, 0.07]) * (0.88 + 0.24 * large + 0.06 * (fin - 0.5))[..., None]
eclat = rampe(0.68, 0.76, met0 * 0.55 + 0.45 * moyen) * rampe(0.56, 0.74, large)
nu = np.clip(eclat + arete * rampe(0.42, 0.6, moyen) * 0.9 + r * 0.35 * rampe(0.5, 0.7, large), 0, 1)
p = mel(p, [0.44, 0.40, 0.37], nu)
p = mel(p, [0.27, 0.15, 0.09], eclat * rampe(0.55, 0.75, fin) * 0.7)  # fleur de rouille dans les éclats
p = mel(p, [0.17, 0.12, 0.09], np.clip(creux * 0.75, 0, 1))
p = mel(p, [0.47, 0.42, 0.36], (0.12 + 0.2 * rampe(0.45, 0.8, moyen)) * (1 - nu))  # poussière
# Acier forgé des mâchoires et de l'écrou : gris bruni, dents et arêtes claires, creux gras.
a = np.ones((N, N, 3), np.float32) * np.float32([0.47, 0.45, 0.425]) * (0.8 + 0.25 * large + 0.2 * (moyen - 0.5) + 0.5 * (lum - 0.25))[..., None]
a = mel(a, [0.74, 0.72, 0.69], np.clip(arete * 0.8 + r * 0.3, 0, 1))
a = mel(a, [0.27, 0.18, 0.12], rampe(0.62, 0.8, moyen) * (1 - met0) * 0.35)
a = mel(a, [0.12, 0.095, 0.075], creux * 0.7)
k = flou(corps.astype(np.float32), 0.7)[..., None]
c = a * (1 - k) + p * k
k = k[..., 0]
rug = k * (0.46 + 0.1 * (moyen - 0.5) + 0.25 * creux + 0.06 * nu) + (1 - k) * (0.4 + 0.2 * (moyen - 0.5) + 0.3 * creux)
met = k * nu * 0.7 + (1 - k) * (0.88 - 0.6 * creux)
ecrire(c, f'{public}/cles-a-tuyau/textures/diff.webp', 86)
ecrire(np.dstack([0.35 + 0.65 * ao, np.clip(rug, 0.1, 1), met]), f'{public}/cles-a-tuyau/textures/arm.webp', 86)

# ------------------------------------------------------------------ clés mixtes : chrome uni, rayures et salissures d'origine
lum = lire(f'{orig}/cles-mixtes/diff.webp').mean(-1)
detail = lum - flou(lum, 12)  # rayures et piqûres sans les panneaux sombres
c = np.float32([0.86, 0.855, 0.845]) * (0.88 + 0.14 * lum + 0.9 * np.clip(detail, -0.12, 0.08))[..., None]
c = mel(c, [0.5, 0.46, 0.41], rampe(0.58, 0.85, bruit((48, 1), (12, 0.8))) * 0.28)  # traces de main
ecrire(c, f'{public}/cles-mixtes/textures/diff.webp')
