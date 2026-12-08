#!/usr/bin/env python3
"""
Bulles de repère des dessins de la foreuse BTI LP12, unité MRI 4845 :
public/equipment/lp12-4845/bulles.json

Deux sources :
- dessins avec couche texte (cadre 628-2450, manuels DR Fab GA035 et DR-0119,
  unité de rotation X-Spec 96-200) : le numéro de chaque bulle est un mot du PDF
  (pdftotext -bbox) ; on garde les nombres entiers qui sont un repère de la liste
  de la feuille, hors du tableau de la liste (lignes qui portent un numéro de
  pièce de la liste) ;
- dessins numérisés du manuel du porteur 2011076 (images sans texte) : nombres lus
  par tools/lp12/ocr_chiffres.py, gardés seulement s'ils sont des repères de la
  liste de l'assemblage.

Relectures manuelles (fausses lectures retirées, bulles ajoutées) :
tools/lp12/bulles_relues.json.

Sortie : pages[feuille][numéro normalisé] = [[x, y, l, h], …] (fiche de la pièce) et
reperes[feuille] = [[repère, x, y, l, h], …] (bulles cliquables des planches),
relatifs à l'image de la page.

Usage : python3 -I tools/lp12/bulles.py [--apercu DOSSIER]
  --apercu : écrit une image de contrôle par feuille (cadres rouges sur la page).
"""
import html
import json
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from ocr_chiffres import lire  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
EQ = ROOT / 'public/equipment/lp12-4845'
UP = Path('/root/.claude/uploads/1f47ca1f-d598-535c-a131-63a7403c210a')
PM = UP / 'f1bed932-2011076-PM.pdf'
# Feuilles à couche texte : feuille → (PDF, page)
TEXTE = {}  # le cadre 628-2450 (P003), coté, est lu comme une image : sa couche texte mêle cotes et bulles
for i in range(10):
    TEXTE[f'P{4 + i:03d}'] = (UP / '20b9660e-GA035_-_MANUEL_DE_PI_CES_REV-B.PDF', i + 1)
    TEXTE[f'P{14 + i:03d}'] = (UP / '32965e69-DR-0119-A-00001_-_PARTS_MANUAL_-_REV-B.pdf', i + 1)
TEXTE['P024'] = (UP / '1af173cf-96-200_11x17_2023-02-02.pdf', 1)
TEXTE['P025'] = (UP / '1af173cf-96-200_11x17_2023-02-02.pdf', 2)


def norm(pn):
    """Comme normPn (src/data/equipment.js) : majuscules, sans « * » initial ni espaces."""
    return re.sub(r'\s', '', str(pn or '').upper().lstrip('*'))


def mots_pdf(pdf, n):
    info = subprocess.run(['pdfinfo', '-f', str(n), '-l', str(n), str(pdf)], capture_output=True, text=True).stdout
    w, h = map(float, re.search(rf'Page\s+{n} size:\s+([\d.]+) x ([\d.]+)', info).groups())
    rot = int(re.search(rf'Page\s+{n} rot:\s+(\d+)', info).group(1))
    W, H = (h, w) if rot in (90, 270) else (w, h)
    out = subprocess.run(['pdftotext', '-bbox', '-f', str(n), '-l', str(n), str(pdf), '-'], capture_output=True, text=True).stdout
    mots = []
    for m in re.finditer(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)</word>', out):
        x0, y0, x1, y1 = map(float, m.groups()[:4])
        mots.append({'x0': x0, 'y0': y0, 'x1': x1, 'y1': y1, 't': html.unescape(m.group(5))})
    return mots, W, H


def bulles_texte(sheet, rows):
    """Bulles d'une feuille à couche texte : [(repère, (x0, y0, x1, y1) relatifs)]."""
    pdf, n = TEXTE[sheet]
    mots, W, H = mots_pdf(pdf, n)
    refs = {str(r[0]) for r in rows}
    pns = {norm(r[1]) for r in rows if r[1]} | {norm(r[3]) for r in rows if r[3]}
    # Lignes du tableau : mots qui sont un numéro de pièce (ou une désignation d'un seul mot) de la liste,
    # puis cadre de tout ce qui est sur ces lignes, en-tête compris.
    lignes = [m for m in mots if norm(m['t']) in pns and len(norm(m['t'])) >= 3]
    # colonne des numéros du tableau : la verticale qui en aligne le plus (les bulles à numéro de pièce, éparses
    # sur le dessin, n'en font pas partie)
    if lignes:
        cx = lambda m: (m['x0'] + m['x1']) / 2
        best = max(lignes, key=lambda a: sum(abs(cx(a) - cx(b)) < 15 for b in lignes))
        col = [m for m in lignes if abs(cx(m) - cx(best)) < 15]
        if len(col) >= 3:
            lignes = col
    lignes += [m for m in mots if m['t'].upper() in ('ARTICLE', 'ITEM', 'QTE', 'QTY', 'QTY.', 'DESCRIPTION')]
    tab = None
    if lignes:
        rang = [m for m in mots if any(abs((m['y0'] + m['y1']) / 2 - (l['y0'] + l['y1']) / 2) < 3 for l in lignes)]
        # la colonne des repères du tableau est à gauche des numéros : cadre = mots des lignes du tableau,
        # limité à la zone horizontale des numéros de pièce et de leur repère (≤ 120 pt à gauche)
        x0 = min(l['x0'] for l in lignes) - 120
        rang = [m for m in rang if m['x1'] >= x0]
        tab = [min(m['x0'] for m in rang) - 4, min(m['y0'] for m in rang) - 4, max(m['x1'] for m in rang) + 4, max(m['y1'] for m in rang) + 14]
        # lignes du bas du tableau sans numéro reconnu (désignations en plusieurs mots) : on prolonge le cadre
        # vers le bas tant que des mots s'y suivent à moins de 30 pt
        sous = sorted((m for m in mots if tab[0] <= (m['x0'] + m['x1']) / 2 <= tab[2] and m['y0'] > tab[3] - 14), key=lambda m: m['y0'])
        for m in sous:
            if m['y0'] - tab[3] > 30:
                break
            tab[3] = max(tab[3], m['y1'] + 4)
    # bulles qui portent le numéro de pièce (treuil et vis d'enroulement X-Spec, pages 9 et 10 du GA035)
    par_pn = {}
    for r in rows:
        if r[1] and len(norm(r[1])) >= 4:
            par_pn.setdefault(norm(r[1]), str(r[0]))
    out = []
    for m in mots:
        t = m['t'].strip()
        if t in refs and re.fullmatch(r'\d{1,3}', t):
            pass
        elif norm(t) in par_pn and not re.fullmatch(r'\d{1,3}', t):
            t = par_pn[norm(t)]
        else:
            continue
        cx, cy = (m['x0'] + m['x1']) / 2, (m['y0'] + m['y1']) / 2
        if tab and tab[0] <= cx <= tab[2] and tab[1] <= cy <= tab[3]:
            continue
        if cy < 0.06 * H:  # en-tête (titre, révision, folio)
            continue
        out.append((t, (m['x0'] / W, m['y0'] / H, m['x1'] / W, m['y1'] / H)))
    return out


def bulles_ocr(sheet, rows, libre=True):
    refs = {str(r[0]) for r in rows}
    res, (W, H) = lire(sheet, refs, libre=libre)
    out = []
    for t, nums, score, (x0, y0, x1, y1) in res:
        # cadre de chaque nombre d'un groupe « 14,11,15 » : part de la largeur au prorata des caractères
        n = len(t)
        pos = 0
        for num in nums:
            a = x0 + (x1 - x0) * pos / n
            b = x0 + (x1 - x0) * (pos + len(num)) / n
            out.append((num, (a / W, y0 / H, b / W, y1 / H)))
            pos += len(num) + 1
    return out


def main():
    apercu = sys.argv[sys.argv.index('--apercu') + 1] if '--apercu' in sys.argv else None
    data = json.load(open(EQ / 'data.json'))
    relu = json.load(open(Path(__file__).with_name('bulles_relues.json')))
    owner = {}
    for aid, a in data['assemblies'].items():
        for s in a.get('sheets', []):
            owner.setdefault(s, aid)
    # Feuilles de dessin du porteur : pages sans couche texte (moins de 12 mots), voir la liste de mots du PDF.
    pages, reperes = {}, {}
    for s in sorted(owner):
        a = data['assemblies'][owner[s]]
        rows = a['parts']
        if not rows or s in relu.get('ignorer', []):
            continue
        num = int(s[1:])
        if s in TEXTE:
            found = bulles_texte(s, rows)
        elif s == 'P003':
            found = bulles_ocr(s, rows, libre=False)  # bulles cerclées seulement (les cotes sont du texte libre)
        elif 28 <= num <= 230:
            wc = subprocess.run(['pdftotext', '-bbox', '-f', str(num - 21), '-l', str(num - 21), str(PM), '-'],
                                capture_output=True, text=True).stdout.count('<word')
            if wc >= 12:  # page de liste
                continue
            found = bulles_ocr(s, rows)
        else:
            continue
        drop = relu.get('retirer', {}).get(s, [])
        found = [f for f in found if not any(f[0] == d[0] and abs(f[1][0] - d[1]) < 0.01 and abs(f[1][1] - d[2]) < 0.01 for d in drop)]
        # zones sans bulle (borniers, légendes numérotées…) et feuilles où un « 1 » seul n'est jamais fiable
        zones = relu.get('zones', {}).get(s, [])
        found = [f for f in found if not any(z[0] <= (f[1][0] + f[1][2]) / 2 <= z[2] and z[1] <= (f[1][1] + f[1][3]) / 2 <= z[3] for z in zones)]
        if s in relu.get('sans1', []):
            found = [f for f in found if f[0] != '1']
        for ref, x, y in relu.get('ajouter', {}).get(s, []):
            found.append((ref, (x, y, x + 0.012 * len(ref), y + 0.011)))
        if not found:
            continue
        pn = {str(r[0]): r[1] for r in rows}
        rp = []
        for ref, (x0, y0, x1, y1) in found:
            # cadre agrandi autour du chiffre (le cercle de la bulle, ou un peu de marge)
            px, py = 0.35 * (y1 - y0) * 1.2, 0.35 * (y1 - y0)
            box = [round(x0 - px, 4), round(y0 - py, 4), round(x1 - x0 + 2 * px, 4), round(y1 - y0 + 2 * py, 4)]
            rp.append([ref] + box)
            k = norm(pn.get(ref))
            if k:
                pages.setdefault(s, {}).setdefault(k, []).append(box)
        rp.sort(key=lambda r: (r[2], r[1]))
        reperes[s] = rp
        if apercu:
            from PIL import Image, ImageDraw
            im = Image.open(EQ / 'pages' / f'{s}.webp').convert('RGB')
            W, H = im.size
            d = ImageDraw.Draw(im)
            for ref, x, y, w, h in rp:
                d.rectangle([x * W, y * H, (x + w) * W, (y + h) * H], outline=(230, 0, 0), width=3)
                d.text((x * W, (y + h) * H + 2), ref, fill=(0, 0, 230))
            im.save(Path(apercu) / f'{s}.png')
    out = {
        'source': "Bulles de repère des dessins : couche texte des PDF (cadre 628-2450, manuels DR Fab GA035 et DR-0119, "
                  "unité de rotation X-Spec 96-200) et lecture des chiffres sur les dessins numérisés du manuel du porteur "
                  "2011076, gardées seulement si le repère figure dans la liste de la planche, puis relues ; tools/lp12/bulles.py",
        'format': "pages[feuille][numéro normalisé] = [[x, y, largeur, hauteur], …] ; reperes[feuille] = [[repère, x, y, largeur, hauteur], …] ; relatifs à l'image",
        'pages': pages,
        'reperes': reperes,
    }
    (EQ / 'bulles.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n')
    n = sum(len(v) for v in reperes.values())
    print(f'{len(reperes)} feuilles, {n} bulles', file=sys.stderr)
    for s, v in reperes.items():
        a = data['assemblies'][owner[s]]
        refs = {str(r[0]) for r in a['parts']}
        vus = {r[0] for r in v}
        print(s, owner[s], len(v), 'manquent :', ' '.join(sorted(refs - vus, key=lambda x: (len(x), x))), file=sys.stderr)


main()
