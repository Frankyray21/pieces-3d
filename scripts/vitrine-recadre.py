# Recadre une capture de scripts/vitrine-capture.mjs autour de la boîte écran du modèle (marge de 7 % par côté),
# au format 3:2, puis 1170 x 780 en webp (image du catalogue des équipements, nette sur téléphone).
# Usage : python3 scripts/vitrine-recadre.py <capture.png> '<boîte JSON>' <sortie.webp> [marge] [largeur]
import sys, json
from PIL import Image
src, box, dst = sys.argv[1], json.loads(sys.argv[2]), sys.argv[3]
marge = float(sys.argv[4]) if len(sys.argv) > 4 else 0.07
large = int(sys.argv[5]) if len(sys.argv) > 5 else 1170
im = Image.open(src).convert('RGB')
k = im.width / box['w']  # canevas (px de rendu) -> capture (px CSS)
x0, y0, x1, y1 = [box[n] * k for n in ('x0', 'y0', 'x1', 'y1')]
cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
w, h = (x1 - x0), (y1 - y0)
w *= 1 + 2 * marge; h *= 1 + 2 * marge
if w / h > 1.5: h = w / 1.5
else: w = h * 1.5
w = min(w, im.width); h = min(h, im.height)
if w / h > 1.5: w = h * 1.5
else: h = w / 1.5
l = min(max(cx - w / 2, 0), im.width - w); t = min(max(cy - h / 2, 0), im.height - h)
out = im.crop((round(l), round(t), round(l + w), round(t + h))).resize((large, round(large / 1.5)), Image.LANCZOS)
out.save(dst, quality=84, method=6)
print('crop', round(l), round(t), round(w), round(h))
