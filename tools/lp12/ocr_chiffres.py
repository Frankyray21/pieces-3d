#!/usr/bin/env python3
"""
Lecture des numéros de repère (bulles sans cercle) des dessins numérisés du manuel
du porteur BTI 2011076 (feuilles P028 à P230 de la LP12 MRI 4845).

Les dessins de ce manuel sont des images : pas de couche texte. Les repères y sont
des nombres seuls ou groupés (« 14,11,15 »), écrits dans une police bâton de taille
constante, reliés à la pièce par une flèche. Faute de moteur d'OCR installé, on lit
ces nombres avec numpy et Pillow seulement :

1. image binarisée, composantes connexes (étiquetage par segments de ligne) ;
2. composantes de la taille d'un chiffre de repère, groupées en mots (même ligne,
   petit écart), virgules comprises ;
3. chaque chiffre est reconnu par corrélation avec des gabarits (police Liberation
   Sans, proche de la police des dessins) ; le mot doit être une suite de repères
   de la liste de l'assemblage, sinon il est écarté.

Module utilisé par tools/lp12/bulles.py ; lancé seul, il affiche ce qu'il lit sur
une feuille :  python3 -I tools/lp12/ocr_chiffres.py P181 [repères admis…]
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
PAGES = ROOT / 'public/equipment/lp12-4845/pages'
GW, GH = 16, 24  # grille de comparaison des chiffres


# ------------------------------------------------------------------ composantes connexes
def composantes(ink):
    """Composantes connexes (8-voisinage) d'une image binaire : liste de dicts {x0,y0,x1,y1,n,runs}."""
    H, W = ink.shape
    parent = []

    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a

    prev = []  # segments de la ligne précédente : (x0, x1, id)
    runs = []  # (y, x0, x1, id)
    for y in range(H):
        row = ink[y]
        if not row.any():
            prev = []
            continue
        d = np.diff(np.concatenate(([0], row.astype(np.int8), [0])))
        starts = np.flatnonzero(d == 1)
        ends = np.flatnonzero(d == -1)  # exclus
        cur = []
        j = 0
        for x0, x1 in zip(starts.tolist(), ends.tolist()):
            rid = len(parent)
            parent.append(rid)
            # segments voisins de la ligne précédente (8-voisinage : chevauchement à 1 px près)
            while j < len(prev) and prev[j][1] < x0:
                j += 1
            k = j
            while k < len(prev) and prev[k][0] <= x1:
                a, b = find(prev[k][2]), find(rid)
                if a != b:
                    parent[max(a, b)] = min(a, b)
                k += 1
            cur.append((x0, x1, rid))
            runs.append((y, x0, x1, rid))
        prev = cur
    comps = {}
    for y, x0, x1, rid in runs:
        r = find(rid)
        c = comps.get(r)
        if c is None:
            comps[r] = c = {'x0': x0, 'y0': y, 'x1': x1, 'y1': y + 1, 'n': 0, 'runs': []}
        c['x0'] = min(c['x0'], x0); c['x1'] = max(c['x1'], x1)
        c['y1'] = y + 1
        c['n'] += x1 - x0
        c['runs'].append((y, x0, x1))
    return list(comps.values())


def masque(c):
    m = np.zeros((c['y1'] - c['y0'], c['x1'] - c['x0']), bool)
    for y, x0, x1 in c['runs']:
        m[y - c['y0'], x0 - c['x0']:x1 - c['x0']] = True
    return m


# ------------------------------------------------------------------ gabarits
def norme(m):
    """Glyphe recadré, mis à la hauteur de la grille (largeur proportionnelle, centrée)."""
    h, w = m.shape
    # glyphe étiré sur toute la grille (les polices étroites des dessins se comparent ainsi aux gabarits),
    # sauf un glyphe très étroit (« 1 »)
    nw = GW if w / h > 0.45 else max(1, min(GW, int(round(w * GH / h))))
    im = Image.fromarray((m * 255).astype(np.uint8)).resize((nw, GH), Image.BILINEAR)
    g = np.zeros((GH, GW), np.float32)
    x0 = (GW - nw) // 2
    g[:, x0:x0 + nw] = np.asarray(im, np.float32) / 255
    g -= g.mean()
    return g / (np.linalg.norm(g) + 1e-6), w / h


def gabarits():
    out = []
    for path in ['/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf',
                 '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf']:
        for size in (40, 60):
            f = ImageFont.truetype(path, size)
            for c in '0123456789':
                im = Image.new('L', (size * 2, size * 2), 0)
                ImageDraw.Draw(im).text((size // 2, size // 4), c, fill=255, font=f)
                a = np.asarray(im) > 110
                ys, xs = np.nonzero(a)
                g, ar = norme(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
                out.append((c, g, ar))
    return out


TPL = gabarits()
# Gabarits appris sur les dessins eux-mêmes (style « libre » : grands chiffres, ou « cercle »), et glyphes
# relevés pendant une première lecture (mots sûrs : tous les nombres dans la liste, score élevé).
APPRIS = {'libre': [], 'cercle': []}
RELEVES = {'libre': [], 'cercle': []}


def apprendre():
    """Gabarits moyens par chiffre, à partir des glyphes relevés (au moins 3 exemples par chiffre)."""
    for style, lst in RELEVES.items():
        par = {}
        for c, g, ar in lst:
            par.setdefault(c, []).append((g, ar))
        APPRIS[style] = []
        for c, v in par.items():
            if len(v) < 3:
                continue
            g = np.mean([x[0] for x in v], axis=0)
            g -= g.mean()
            g /= np.linalg.norm(g) + 1e-6
            APPRIS[style].append((c, g, float(np.median([x[1] for x in v]))))
        RELEVES[style] = []


def chiffre(m, style='libre'):
    """[(score, chiffre)] du meilleur au moins bon."""
    g, ar = norme(m)
    best = {}
    for c, t, tar in TPL + APPRIS[style] * 2:
        s = float((g * t).sum()) - 0.08 * abs(np.log((ar + 0.05) / (tar + 0.05)))
        if s > best.get(c, -9):
            best[c] = s
    # « 1 » : trait vertical étroit
    # « 1 » : trait plein (pas un contour de lumière oblongue : deux segments par ligne)
    rows = m[m.shape[0] // 4: 3 * m.shape[0] // 4]
    plein = np.median([np.count_nonzero(np.diff(np.concatenate(([0], r.astype(np.int8), [0]))) == 1) for r in rows]) <= 1
    # trait vertical : l'encre tient dans une bande de la moitié de la largeur (pas un « 3 » étroit)
    col = m.sum(axis=0).astype(float)
    k = max(2, int(round(m.shape[1] * 0.5)))
    bande = max(col[i:i + k].sum() for i in range(max(1, len(col) - k + 1))) / max(col.sum(), 1)
    if (0.22 < ar < 0.45 or (style == 'cercle' and ar < 0.55 and bande > 0.8)) and plein:
        best['1'] = max(best.get('1', -9), 0.9)
    return sorted(((s, c) for c, s in best.items()), reverse=True)


# ------------------------------------------------------------------ lecture d'une feuille
_LIGNES = {}


def comps_ligne(comps, base, h):
    """Composantes dont le bas est proche de la ligne de base (index par tranches de 8 px)."""
    key = id(comps)
    if key not in _LIGNES:
        _LIGNES.clear()
        idx = {}
        for c in comps:
            idx.setdefault(c['y1'] // 8, []).append(c)
        _LIGNES[key] = idx
    idx = _LIGNES[key]
    out = []
    for k in range(int((base - 0.3 * h) // 8), int((base + 0.3 * h) // 8) + 1):
        out.extend(idx.get(k, []))
    return out


def lire(sheet, admis=None, seuil=0.55, libre=True):
    """
    Nombres de repère lus sur la feuille : [(texte, [repères], score, (x0, y0, x1, y1) en px), …],
    image (W, H). admis : ensemble des repères de la liste (texte) ; un mot dont un nombre n'y est pas est écarté.
    """
    im = Image.open(PAGES / f'{sheet}.webp').convert('L')
    W, H = im.size
    ink = np.asarray(im) < 140
    comps = composantes(ink)
    # Chiffres de repère : hauteur 1,0 à 1,55 % de la page (police des repères), hors cartouche et pied de page.
    hmin, hmax = 0.0045 * H, 0.0160 * H
    petit = 0.0095 * H  # en dessous : petite police (exigences plus fortes)
    glyphs = [c for c in comps if hmin <= c['y1'] - c['y0'] <= hmax and (c['x1'] - c['x0']) <= 0.9 * (c['y1'] - c['y0'])
              and 0.115 * H < c['y0'] < 0.93 * H]
    small = [c for c in comps if (c['y1'] - c['y0']) < 0.45 * hmax and (c['x1'] - c['x0']) < 0.4 * hmax]
    glyphs.sort(key=lambda c: c['x0'])
    used = set()
    mots = []
    for i, g in enumerate(glyphs):
        if i in used:
            continue
        mot = [g]
        used.add(i)
        h = g['y1'] - g['y0']
        while True:
            last = mot[-1]
            nxt = None
            for j in range(len(glyphs)):
                if j in used:
                    continue
                o = glyphs[j]
                gap = o['x0'] - last['x1']
                if -2 <= gap <= 0.95 * h and abs(o['y1'] - last['y1']) < 0.25 * h and abs((o['y1'] - o['y0']) - h) < 0.3 * h:
                    if nxt is None or o['x0'] < glyphs[nxt]['x0']:
                        nxt = j
            if nxt is None:
                break
            used.add(nxt)
            mot.append(glyphs[nxt])
        mots.append(mot)
    out = []
    pris = set()
    for t, nums, sc, box, ids in cercles(comps, ink, H, admis, seuil):
        out.append((t, nums, sc, box))
        pris |= ids
    mots = [m for m in mots if libre and not any(id(c) in pris for c in m)]
    for mot in mots:
        h = mot[0]['y1'] - mot[0]['y0']
        base = max(c['y1'] for c in mot)
        ids = {id(c) for c in mot}
        wx0, wx1 = min(c['x0'] for c in mot), max(c['x1'] for c in mot)
        # mot pris dans un texte : une autre lettre de même taille juste avant ou juste après, sur la même ligne
        if any(id(c) not in ids and 0.5 * h <= c['y1'] - c['y0'] <= 1.3 * h and c['x1'] - c['x0'] < 3 * h
               and abs(c['y1'] - base) < 0.3 * h
               and (wx0 - 0.7 * h <= c['x1'] <= wx0 + 1 or wx1 - 1 <= c['x0'] <= wx1 + 0.7 * h) for c in comps_ligne(comps, base, h)):
            continue
        # virgules entre deux glyphes : petite composante près de la ligne de base
        txt, scores, alts = [], [], []
        for k, c in enumerate(mot):
            if k:
                p = mot[k - 1]
                comma = any(p['x1'] - 2 <= s['x0'] and s['x1'] <= c['x0'] + 2 and base - 0.35 * h <= s['y0'] <= base + 0.1 * h
                            and s['y1'] - s['y0'] < 0.6 * h and s['x1'] - s['x0'] < 0.4 * h for s in small)
                if comma:
                    txt.append(',')
            r = chiffre(masque(c), 'libre')
            txt.append(r[0][1])
            scores.append(r[0][0])
            alts.append(r)
        t = ''.join(txt)
        if min(scores) < seuil - 0.15:
            continue
        if h < petit and (min(scores) < 0.7 or t == '1'):
            continue
        nums = [n for n in t.split(',')]
        if any(not n or len(n) > 3 for n in nums):
            continue
        if admis is not None and not all(n in admis for n in nums):
            # une seule correction : le chiffre le moins sûr remplacé par son second choix
            k = int(np.argmin(scores))
            fixed = None
            for s2, c2 in alts[k][1:3]:
                tt = list(t.replace(',', ''))
                tt[k] = c2
                # remet les virgules
                it = iter(tt)
                cand = ''.join(ch if ch == ',' else next(it) for ch in t)
                if all(n in admis for n in cand.split(',')) and s2 > seuil - 0.2:
                    fixed = cand
                    break
            if not fixed:
                continue
            t, nums = fixed, fixed.split(',')
        if min(scores) < seuil and admis is None:
            continue
        box = (min(c['x0'] for c in mot), min(c['y0'] for c in mot), max(c['x1'] for c in mot), base)
        out.append((t, nums, round(min(scores), 2), box))
        if min(scores) >= 0.72 and t.replace(',', '') == ''.join(a[0][1] for a in alts):
            for c, ch in zip(mot, t.replace(',', '')):
                RELEVES['libre'].append((ch,) + norme(masque(c)))
    return out, (W, H)


# ------------------------------------------------------------------ repères dans un cercle
def anneau(ink, cx, cy, r):
    """Part des points d'un cercle (centre cx, cy, rayon r) qui tombent sur un trait (à 1 px près)."""
    H, W = ink.shape
    a = np.linspace(0, 2 * np.pi, 90, endpoint=False)
    xs = np.clip(np.round(cx + r * np.cos(a)).astype(int), 1, W - 2)
    ys = np.clip(np.round(cy + r * np.sin(a)).astype(int), 1, H - 2)
    hit = np.zeros(len(a), bool)
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            hit |= ink[ys + dy, xs + dx]
    return hit.mean()


def cercles(comps, ink, H, admis, seuil):
    """Nombres écrits dans un cercle (petite police) : [(texte, [nombre], score, cadre du cercle, ids des glyphes)]."""
    hmin, hmax = 0.0034 * H, 0.0125 * H
    gl = sorted((c for c in comps if hmin <= c['y1'] - c['y0'] <= hmax and (c['x1'] - c['x0']) <= 0.9 * (c['y1'] - c['y0'])
                 and 0.115 * H < c['y0'] < 0.93 * H), key=lambda c: c['x0'])
    used = set()
    out = []
    for i, g in enumerate(gl):
        if i in used:
            continue
        mot = [g]
        h = g['y1'] - g['y0']
        for j in range(i + 1, len(gl)):
            if len(mot) == 3:
                break
            o = gl[j]
            last = mot[-1]
            if j in used or abs(o['y1'] - last['y1']) > 0.2 * h or abs((o['y1'] - o['y0']) - h) > 0.2 * h:
                continue
            gap = o['x0'] - last['x1']
            if -1 <= gap <= 0.45 * h:
                mot.append(o)
            elif gap > 0.45 * h:
                break
        x0 = min(c['x0'] for c in mot); x1 = max(c['x1'] for c in mot)
        y0 = min(c['y0'] for c in mot); y1 = max(c['y1'] for c in mot)
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        # plus petit cercle qui entoure les chiffres (puis son meilleur rayon, à 2 px près) : un cercle voisin,
        # plus loin, ne doit pas être pris pour celui du repère
        best, rb, stop = 0, 0, None
        for r in np.arange(0.75 * h, 2.1 * h, 0.5):
            if r < (x1 - x0) / 2 + 1:
                continue
            if stop is not None and r > stop:
                break
            f = anneau(ink, cx, cy, r)
            if f > best:
                best, rb = f, r
            if stop is None and f >= 0.72:
                stop = r + 2
        if best < 0.72:
            continue
        # anneau isolé : vide juste à l'intérieur (entre les chiffres et le cercle) et en grande partie à l'extérieur
        rin = max((x1 - x0) / 2 + 2.5, rb - max(3, 0.2 * rb))
        if rin < rb - 2 and anneau(ink, cx, cy, rin) > 0.3:
            continue
        if anneau(ink, cx, cy, rb + max(4, 0.3 * rb)) > 0.45:
            continue
        # rien d'autre que les chiffres dans le disque
        ri = int(rb - 3)
        ys, xs = np.mgrid[int(cy) - ri:int(cy) + ri + 1, int(cx) - ri:int(cx) + ri + 1]
        ok = ((ys - cy) ** 2 + (xs - cx) ** 2 <= (rb - 3) ** 2) & (ys >= 0) & (xs >= 0) & (ys < ink.shape[0]) & (xs < ink.shape[1])
        disque = np.zeros(ink.shape, bool)
        disque[ys[ok], xs[ok]] = True
        for c in mot:
            for y, a, b in c['runs']:
                disque[y, a:b] = False
        if (ink & disque).sum() > 0.15 * sum(c['n'] for c in mot):
            continue
        rs = [chiffre(masque(c), 'cercle') for c in mot]
        t = ''.join(r[0][1] for r in rs)
        sc = min(r[0][0] for r in rs)
        if admis is not None and t not in admis:
            k = int(np.argmin([r[0][0] for r in rs]))
            fixed = None
            for s2, c2 in rs[k][1:3]:
                cand = t[:k] + c2 + t[k + 1:]
                if cand in admis and s2 > seuil - 0.2:
                    fixed = cand
                    break
            if not fixed:
                continue
            t = fixed
        elif sc < seuil - 0.15:
            continue
        if sc >= 0.72 and t == ''.join(r[0][1] for r in rs):
            for c, ch in zip(mot, t):
                RELEVES['cercle'].append((ch,) + norme(masque(c)))
        for k in range(i, i + 1):
            used.add(k)
        for c in mot:
            used.add(gl.index(c))
        out.append((t, [t], round(sc, 2), (int(cx - rb), int(cy - rb), int(cx + rb), int(cy + rb)), {id(c) for c in mot}))
    return out


if __name__ == '__main__':
    s = sys.argv[1]
    adm = set(sys.argv[2:]) or None
    res, size = lire(s, adm)
    print(size)
    for r in sorted(res, key=lambda r: (r[3][1], r[3][0])):
        print(r)
