#!/usr/bin/env python3
"""Réunit les images de plusieurs rendus (chaque segment pris dans le premier rendu qui l'a) dans un seul dossier,
numérotées dans l'ordre, avec un journal commun (n, seg, quoi, d).

Usage : python3 fusion.py sortie rendu_a[:segs] rendu_b[:segs] ...   (ex. /tmp/f /tmp/r4:1 /tmp/r3:2,3)
"""
import glob
import json
import os
import sys

OUT = sys.argv[1]
os.makedirs(f'{OUT}/img', exist_ok=True)
for f in glob.glob(f'{OUT}/img/*.jpg'):
    os.remove(f)
journal = []
for arg in sys.argv[2:]:
    dossier, _, segs = arg.partition(':')
    segs = {int(s) for s in segs.split(',')} if segs else None
    j = []
    for chemin in glob.glob(f'{dossier}/journal-*.json'):
        j += json.load(open(chemin))
    j.sort(key=lambda x: x['n'])
    for x in j:
        if segs and x['seg'] not in segs:
            continue
        if not os.path.exists(f"{dossier}/img/f{x['n']:05d}.jpg"):  # capture ratée (onglet tombé)
            continue
        n = len(journal) + 1
        os.symlink(f"{dossier}/img/f{x['n']:05d}.jpg", f'{OUT}/img/f{n:05d}.jpg')
        journal.append({**x, 'n': n})
json.dump(journal, open(f'{OUT}/journal-fusion.json', 'w'))
print(len(journal), 'images,', round(sum(x.get('d', 1 / 12) for x in journal), 2), 's')
