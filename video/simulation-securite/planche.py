#!/usr/bin/env python3
"""Planche de 6 images-clés de la vidéo (au milieu de 6 titres choisis), images seules et planche 3 × 2.

Usage : [MACHINE=dr1500-u] python3 planche.py video.mp4 titres.ass dossier_sortie
(DR1500-U : signe du foreur, porte verrouillée, coupe du forage, verrous repliés, tube plein qui remonte, tube vide
verrouillé.)
"""
import os
import re
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFont

VIDEO, ASS, OUT = sys.argv[1:4]
os.makedirs(OUT, exist_ok=True)


def sec(h):
    a, b, c = h.split(':')
    return int(a) * 3600 + int(b) * 60 + float(c)


titres = []
for ligne in open(ASS, encoding='utf-8'):
    m = re.match(r'Dialogue: 0,([^,]+),([^,]+),Titre,,0,0,0,,(.*)', ligne.strip())
    if m:
        titres.append((sec(m.group(1)), sec(m.group(2)), m.group(3).replace('\\N', ' ')))

# (début du titre cherché, part du titre où prendre l'image, nom du fichier)
CHOIX = [
    ('Avant de démarrer', 0.6, 'cle-1-signe-du-foreur'),
    ("L'aide-foreur sort", 0.55, 'cle-2-aide-foreur-sort'),
    ('Il ferme la porte', 0.7, 'cle-3-porte-verrouillee'),
    ('La couronne', 0.6, 'cle-4-carotte-entre-dans-le-tube'),
    ('Il tire', 0.6, 'cle-5-verrous-replies'),
    ('Ses verrous', 0.6, 'cle-6-tube-vide-verrouille'),
]
if os.environ.get('MACHINE', '').startswith('dr1500'):
    CHOIX = [
        ('Avant de démarrer', 0.6, 'cle-1-signe-du-foreur'),
        ('Il ferme la porte', 0.85, 'cle-2-porte-fermee-et-verrouillee'),
        ('La couronne', 0.6, 'cle-3-carotte-entre-dans-le-tube'),
        ('Il tire', 0.6, 'cle-4-verrous-replies'),
        ('Le treuil', 0.5, 'cle-5-tube-plein-remonte'),
        ('Ses verrous', 0.7, 'cle-6-tube-vide-verrouille'),
    ]
images = []
for debut, part, nom in CHOIX:
    t = next(((a, b, x) for a, b, x in titres if x.startswith(debut)), None)
    if not t:
        print('titre absent :', debut)
        continue
    a, b, x = t
    instant = a + part * (b - a)
    chemin = os.path.join(OUT, f'{nom}.jpg')
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-ss', f'{instant:.2f}', '-i', VIDEO,
                    '-frames:v', '1', '-q:v', '3', chemin], check=True)
    images.append((chemin, instant, x))
    print(f'{instant:6.2f} s  {nom}')

L, H = 640, 360
planche = Image.new('RGB', (L * 3, (H + 30) * 2), (20, 22, 26))
d = ImageDraw.Draw(planche)
try:
    police = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 15)
except OSError:
    police = ImageFont.load_default()
for i, (chemin, instant, x) in enumerate(images):
    im = Image.open(chemin).resize((L, H), Image.LANCZOS)
    cx, cy = (i % 3) * L, (i // 3) * (H + 30)
    planche.paste(im, (cx, cy))
    m, s = divmod(instant, 60)
    d.text((cx + 8, cy + H + 6), f'{int(m)}:{s:04.1f}  {x[:70]}', fill=(235, 235, 235), font=police)
planche.save(os.path.join(OUT, 'planche-6-images-cles.jpg'), quality=86)
print('planche faite')
