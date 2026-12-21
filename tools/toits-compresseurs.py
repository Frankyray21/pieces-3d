#!/usr/bin/env python3
"""Toits et dessus des compresseurs R-55 du catalogue : fine poussière de roc continue au lieu d'îlots de boue.

usage : python3 tools/toits-compresseurs.py public/equipment/compresseur-r55/modele.glb [autre.glb ...]
Les matières M_rouge_dessus et M_acier_dessus reprennent la peinture (couleur, relief, rugosité) de la matière
« haut » de même teinte, couverte d'un voile de poussière léger : grain fin, densité qui varie doucement. Les
images qui ne servent plus sont retirées du fichier. Relancer après tools/glb-catalogue.mjs si les textures
d'origine sont remises. Dépendances : Pillow, numpy.
"""
import io
import json
import struct
import sys

import numpy as np
from PIL import Image, ImageFilter

POUSSIERE = np.array([138, 131, 120], np.float32)  # roc pâle, sRGB


def flou(a, r):
    """Flou gaussien qui se répète sans couture (texture en tuile)."""
    n = a.shape[0]
    im = Image.fromarray((np.tile(a, (3, 3)) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))
    b = np.asarray(im, np.float32)[n:2 * n, n:2 * n]
    return (b - b.min()) / max(1e-6, float(b.max() - b.min()))


def voile(couleur, densite, graine):
    n = couleur.size[0]
    alea = np.random.default_rng(graine)
    doux = flou(alea.random((n, n), np.float32), n / 14)
    moyen = flou(alea.random((n, n), np.float32), n / 90)
    grain = alea.random((n, n), np.float32)
    a = densite * (0.72 + 0.36 * doux + 0.2 * (moyen - 0.5) + 0.34 * (grain - 0.5))
    a = np.clip(a, 0, 0.8)[..., None]
    c = np.asarray(couleur.convert('RGB'), np.float32)
    return Image.fromarray((c * (1 - a) + POUSSIERE * a).astype(np.uint8))


def source(tex):
    return tex['source'] if 'source' in tex else tex['extensions']['EXT_texture_webp']['source']


def traiter(chemin):
    b = open(chemin, 'rb').read()
    n = struct.unpack('<I', b[12:16])[0]
    j, bac = json.loads(b[20:20 + n]), b[28 + n:]
    vues = j['bufferViews']
    morceaux = []
    for v in vues:
        w = v.get('extensions', {}).get('EXT_meshopt_compression', v)
        o = w.get('byteOffset', 0)
        morceaux.append(bac[o:o + w['byteLength']])
    mats = {m['name']: m for m in j['materials']}
    for teinte, densite, graine in (('rouge', 0.34, 5), ('acier', 0.42, 9)):
        haut, dessus = mats[f'M_{teinte}_haut'], mats[f'M_{teinte}_dessus']
        t_haut = j['textures'][haut['pbrMetallicRoughness']['baseColorTexture']['index']]
        t_des = j['textures'][dessus['pbrMetallicRoughness']['baseColorTexture']['index']]
        im = Image.open(io.BytesIO(morceaux[j['images'][source(t_haut)]['bufferView']]))
        s = io.BytesIO()
        voile(im, densite, graine).save(s, 'WEBP', quality=82, method=6)
        morceaux[j['images'][source(t_des)]['bufferView']] = s.getvalue()
        dessus['normalTexture'] = dict(haut['normalTexture'])
        dessus['occlusionTexture'] = dict(haut['occlusionTexture'])
        dessus['pbrMetallicRoughness']['metallicRoughnessTexture'] = dict(haut['pbrMetallicRoughness']['metallicRoughnessTexture'])
    # textures encore utilisées ; les images orphelines deviennent vides (index inchangés)
    servies = set()

    def parcourt(x):
        if isinstance(x, dict):
            for k, v in x.items():
                if k.endswith('Texture') and isinstance(v, dict):
                    servies.add(v['index'])
                parcourt(v)
        elif isinstance(x, list):
            for v in x:
                parcourt(v)
    parcourt(j['materials'])
    images = {source(j['textures'][t]) for t in servies}
    un = io.BytesIO()
    Image.new('RGB', (1, 1), (128, 128, 255)).save(un, 'WEBP')
    for i, im in enumerate(j['images']):
        if i not in images:
            morceaux[im['bufferView']] = un.getvalue()
    sortie = bytearray()
    for v, m in zip(vues, morceaux):
        w = v.get('extensions', {}).get('EXT_meshopt_compression', v)
        sortie += b'\0' * (-len(sortie) % 8)
        w['byteOffset'], w['byteLength'] = len(sortie), len(m)
        sortie += m
    sortie += b'\0' * (-len(sortie) % 4)
    j['buffers'][0]['byteLength'] = len(sortie)
    t = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode()
    t += b' ' * (-len(t) % 4)
    with open(chemin, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(t) + len(sortie)))
        f.write(struct.pack('<II', len(t), 0x4E4F534A) + t)
        f.write(struct.pack('<II', len(sortie), 0x004E4942) + sortie)
    print(chemin, len(b), '->', 28 + len(t) + len(sortie))


for c in sys.argv[1:]:
    traiter(c)
