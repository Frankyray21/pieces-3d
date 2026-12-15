# Rend en WebP les 27 pages du manuel de pièces DR600-MU (DR-MU-108-20) pour le site.
# Usage : python3 tools/dr600/pages.py <manuel de pièces.pdf> [dossier de sortie]
# Feuilles produites : P001 à P027 (une par page du PDF ; voir genere_data.py).
import os, subprocess, sys, tempfile
from PIL import Image

PDF = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'equipment', 'dr600-mu', 'pages')
os.makedirs(OUT, exist_ok=True)
for page in range(1, 28):
    feuille = 'P%03d' % page
    with tempfile.TemporaryDirectory() as tmp:
        base = os.path.join(tmp, feuille)
        # Les pages sont des images de 1280 × 991 (300 ppp sur une petite page) : rendu à leur définition utile.
        subprocess.run(['pdftoppm', '-scale-to', '2200', '-f', str(page), '-l', str(page), '-png', '-singlefile', PDF, base], check=True, stderr=subprocess.DEVNULL)
        im = Image.open(base + '.png').convert('RGB')
        largeur = 2200 if im.width >= im.height else 1700
        im = im.resize((largeur, int(im.height * largeur / im.width)), Image.LANCZOS)
        im.save(os.path.join(OUT, feuille + '.webp'), 'WEBP', quality=80, method=6)
    print(feuille)
