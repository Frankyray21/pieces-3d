"""Agrandit une page du manuel avec un quadrillage en pixels de la page, pour relever des cotes.
  python3 src/refonte/_du311/outils/page.py du311 P170 /tmp/a.png [x0,y0,x1,y1] [agrandissement]
Les pages U… (du311-std) sont celles du manuel d'utilisation (photos en couleur)."""
import sys
from PIL import Image, ImageDraw
eq, page, out = sys.argv[1:4]
i = Image.open(f"public/equipment/{eq}/{'utilisation' if page[0] == 'U' else 'pages'}/{page}.webp").convert('RGB')
x0, y0, x1, y1 = [int(float(v)) for v in sys.argv[4].split(',')] if len(sys.argv) > 4 else (0, 150, i.width, i.height - 220)
k = float(sys.argv[5]) if len(sys.argv) > 5 else min(1800 / (x1 - x0), 1500 / (y1 - y0))
z = i.crop((x0, y0, x1, y1)).resize((int((x1 - x0) * k), int((y1 - y0) * k)), Image.LANCZOS)
d = ImageDraw.Draw(z, 'RGBA')
p = next(p for p in (5, 10, 20, 50, 100, 200) if p * k >= 45)
for x in range(-(-x0 // p) * p, x1, p):
    d.line([((x - x0) * k, 0), ((x - x0) * k, z.height)], fill=(0, 90, 255, 60)); d.text(((x - x0) * k + 2, 0), str(x), fill=(200, 0, 0))
for y in range(-(-y0 // p) * p, y1, p):
    d.line([(0, (y - y0) * k), (z.width, (y - y0) * k)], fill=(0, 90, 255, 60)); d.text((0, (y - y0) * k + 1), str(y), fill=(200, 0, 0))
z.save(out); print(out, z.size, f'pas {p} px')
