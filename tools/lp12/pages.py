# Rend en WebP les pages des documents de la foreuse BTI LP12 (unité MRI 4845) pour le site.
# Usage : python3 tools/lp12/pages.py <dossier des PDF> [dossier de sortie]
# Les PDF sont reconnus par un morceau de leur nom ; feuilles produites : P001 à P271 (voir genere_data.py).
import os, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

PDF = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'equipment', 'lp12-4845', 'pages')


def pdf(morceau):
    for f in sorted(os.listdir(PDF)):
        if morceau.lower() in f.lower() and f.lower().endswith('.pdf'):
            return os.path.join(PDF, f)
    raise SystemExit(f'PDF introuvable : {morceau}')


# (feuille, PDF, page du PDF)
src = [('P001', pdf('DR600-MU-114_Page1'), 1), ('P002', pdf('DR600-MU-114_Page2'), 1), ('P003', pdf('628-2450'), 1)]
src += [('P%03d' % (4 + i), pdf('GA035'), i + 1) for i in range(10)]
src += [('P%03d' % (14 + i), pdf('DR-0119'), i + 1) for i in range(10)]
src += [('P%03d' % (24 + i), pdf('96-200'), i + 1) for i in range(2)]
src += [('P%03d' % (26 + i), pdf('Harnesses'), i + 1) for i in range(2)]
src += [('P%03d' % (n + 21), pdf('2011076'), n) for n in range(7, 210)]
src += [('P%03d' % (231 + i), pdf('2011076'), n) for i, n in enumerate(range(233, 240))]
src += [('P%03d' % (238 + i), pdf('PA-UNI'), i + 1) for i in range(17)]
src += [('P%03d' % (255 + i), pdf('PA6371A'), i + 1) for i in range(17)]


def rendre(item):
    feuille, chemin, page = item
    with tempfile.TemporaryDirectory() as tmp:
        base = os.path.join(tmp, feuille)
        subprocess.run(['pdftoppm', '-r', '200', '-f', str(page), '-l', str(page), '-png', '-singlefile', chemin, base], check=True)
        im = Image.open(base + '.png').convert('RGB')
        largeur = 2200 if im.width >= im.height else 1700
        im = im.resize((largeur, int(im.height * largeur / im.width)), Image.LANCZOS)
        im.save(os.path.join(OUT, feuille + '.webp'), 'WEBP', quality=80, method=6)
    return feuille


os.makedirs(OUT, exist_ok=True)
with ThreadPoolExecutor(4) as ex:
    n = sum(1 for _ in ex.map(rendre, src))
print(n, 'pages')
