#!/usr/bin/env python3
"""Trajets des boyaux de raccordement de la Cubex 5200 (vue générale F04).

Usage :
  node scripts/dump-tris.mjs cubex-mri-5200 F04 /tmp/f04      # encombrement (triangles)
  python3 scripts/trajets-boyaux.py /tmp/f04                    # écrit raccords-trajets.js

Chaque boyau relie deux orifices (point, direction de sortie) des pièces telles que posées
dans F04. Le trajet est cherché dans une grille d'occupation (pas de 1,5 cm) : plus court
chemin pondéré qui garde ses distances aux pièces, puis simplifié en quelques points de
passage et vérifié sur la courbe finale (Catmull-Rom centripète, comme dans raccords.js)
contre les surfaces réelles. Les boyaux déjà tracés deviennent des obstacles.
Dépendances : numpy, scipy, scikit-image.
"""
import json, sys, math
import numpy as np
from scipy import ndimage
from scipy.spatial import cKDTree
from skimage.graph import MCP_Geometric

H = 0.015
LO = np.array([-3.25, -0.06, -1.0])
HI = np.array([3.0, 3.5, 2.35])

# Orifices sondés sur F04 (scratch/sonde.mjs). Directions : sortie de l'orifice.
s2 = math.sqrt(0.5)
BANC16 = lambda i, ab: [-0.541, 1.0775 + 0.045 * i, 0.37 + 0.05 * ab]
TROU = lambda col, y: [2.03 + 0.04 * col, y, -0.192]
QUEUES = [-0.2125, -0.1875, -0.1375, -0.1125]
HOSES = [
    # Aspirations : vanne 1 (2 po) → pompe 71 ; vanne 31 (1 1/2 po) → pompe 28.
    dict(nom='aspiration pompe 71', a=[-1.462, 1.07, 0.81], da=[1, 0, 0], b=[0.5, 1.125, 0.39], db=[s2, -s2, 0], r=0.032, k=0.2),
    dict(nom='aspiration pompe 28', a=[-1.411, 1.07, 0.70], da=[1, 0, 0], b=[0.43, 1.135, 0.563], db=[s2, -s2, 0], r=0.026),
    # Refoulements : pompe 71 → banc 16 (plaque d'extrémité basse) ; pompe 28 → banc 20 (plaque haute).
    dict(nom='refoulement pompe 71', a=[0.04, 1.435, 0.39], da=[-1, 0, 0], b=[-0.54, 1.03, 0.395], db=[1, 0, 0], r=0.017),
    dict(nom='refoulement pompe 28', a=[0.07, 1.405, 0.563], da=[-1, 0, 0], b=[-0.89, 1.35, 0.395], db=[1, 0, 0], r=0.017),
] + [
    # Banc 16, sections 1-2 (A/B) → 4 trous bas de la platine de jonction du mât (flanc -Z).
    dict(nom=f'banc 16 → mât {k + 1}', a=BANC16(k // 2, k % 2), da=[1, 0, 0], b=TROU(k % 2, 1.51 + 0.04 * (k // 2)), db=[0, 0, -1], r=0.011, groupe='mat')
    for k in range(4)
] + [
    # Boyaux des moteurs de rotation (bouts libres au-dessus de la tête) → 4 trous hauts de la platine.
    dict(nom=f'tête → platine {k + 1}', a=[2.414, 2.41, QUEUES[k]], da=[0, 1, 0], b=TROU(k % 2, 1.59 + 0.04 * (k // 2)), db=[0, 0, -1], r=0.011,
         ends=[False, True], groupe='boucle')
    for k in range(4)
] + [
    # Câble de la console : embase du tabouret 6 → prise sur la face arrière de la boîte de jonction 10.
    dict(nom='câble console', a=[0.173, 0.425, 2.192], da=[0, -1, 0], b=[-1.095, 1.12, 0.6], db=[-1, 0, 0], r=0.0075,
         ends=[False, True], cable=True, libre=0.12, poids=4.0),
]


def lead(r, k=1.5):
    """Sortie droite d'un embout : six-pans (1,3 r), douille (3,2 r) puis k·r de boyau droit."""
    return r * 1.3 + r * 3.2 + r * k


def samples(T, h):
    """Points sur les triangles (pas ≤ h)."""
    out = [T.reshape(-1, 3)]
    e = np.maximum(np.linalg.norm(T[:, 1] - T[:, 0], axis=1), np.linalg.norm(T[:, 2] - T[:, 0], axis=1))
    e = np.maximum(e, np.linalg.norm(T[:, 2] - T[:, 1], axis=1))
    n = np.ceil(e / h).astype(int)
    for k in np.unique(n):
        if k <= 1:
            continue
        sel = T[n == k]
        ij = np.array([(i, j) for i in range(k + 1) for j in range(k + 1 - i)], float) / k
        u, v = ij[:, 0], ij[:, 1]
        P = sel[:, None, 0] + u[None, :, None] * (sel[:, None, 1] - sel[:, None, 0]) + v[None, :, None] * (sel[:, None, 2] - sel[:, None, 0])
        out.append(P.reshape(-1, 3))
    return np.concatenate(out)


def cr_centripete(P, n_per=24):
    """Courbe Catmull-Rom centripète (THREE.CatmullRomCurve3, extrémités prolongées)."""
    P = [np.asarray(p, float) for p in P]
    ext = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]
    out = []
    for i in range(len(P) - 1):
        p0, p1, p2, p3 = ext[i], ext[i + 1], ext[i + 2], ext[i + 3]
        d = lambda a, b: max(np.linalg.norm(b - a) ** 0.5, 1e-4)
        dt0, dt1, dt2 = d(p0, p1), d(p1, p2), d(p2, p3)
        if dt1 < 1e-4: dt1 = 1.0
        if dt0 < 1e-4: dt0 = dt1
        if dt2 < 1e-4: dt2 = dt1
        t1 = ((p1 - p0) / dt0 - (p2 - p0) / (dt0 + dt1) + (p2 - p1) / dt1) * dt1
        t2 = ((p2 - p1) / dt1 - (p3 - p1) / (dt1 + dt2) + (p3 - p2) / dt2) * dt1
        for s in np.linspace(0, 1, n_per, endpoint=(i == len(P) - 2)):
            s2_, s3 = s * s, s * s * s
            out.append((2 * s3 - 3 * s2_ + 1) * p1 + (s3 - 2 * s2_ + s) * t1 + (-2 * s3 + 3 * s2_) * p2 + (s3 - s2_) * t2)
    return np.array(out)


def main(base):
    T = np.fromfile(base + '.pos', dtype=np.float32).reshape(-1, 3, 3)
    lab = np.fromfile(base + '.lab', dtype=np.int32)
    names = json.load(open(base + '.json'))
    # Le câble de la console (tabouret 6) est retracé à part ; les boyaux 9 sont recalculés ici.
    drop = {i for i, n in enumerate(names) if n.startswith('9')}
    T = T[~np.isin(lab, list(drop))]
    pts = samples(T.astype(np.float64), H * 0.6)
    tree = cKDTree(pts)
    shape = np.ceil((HI - LO) / H).astype(int)
    occ = np.zeros(shape, bool)
    ijk = np.floor((pts - LO) / H).astype(int)
    ok = np.all((ijk >= 0) & (ijk < shape), axis=1)
    occ[tuple(ijk[ok].T)] = True
    occ[:, : int((0.0 - LO[1]) / H) + 1, :] = True  # sol
    dist_static = ndimage.distance_transform_edt(~occ) * H
    centre = lambda idx: LO + (np.asarray(idx) + 0.5) * H
    toidx = lambda p: tuple(np.clip(np.floor((np.asarray(p) - LO) / H).astype(int), 0, shape - 1))

    hose_pts = []  # échantillons des boyaux déjà tracés (obstacles)
    occ_h = np.zeros(shape, bool)
    out = []
    for h in HOSES:
        r = h['r']
        A, B = np.array(h['a'], float), np.array(h['b'], float)
        dA, dB = np.array(h['da'], float), np.array(h['db'], float)
        dA /= np.linalg.norm(dA); dB /= np.linalg.norm(dB)
        k = h.get('k', 1.5)
        S, E = A + dA * lead(r, k), B + dB * lead(r, k)
        # Jeu : 12 mm aux pièces, 3 mm aux boyaux déjà tracés (faisceaux serrés permis).
        marge = r + 0.012
        dh = ndimage.distance_transform_edt(~occ_h) * H if occ_h.any() else np.full(shape, 9.0)
        dist = np.minimum(dist_static, dh + (marge - (r + 0.003)))
        # Pesanteur : un boyau repose sur les pièces plutôt que de traverser le vide (câble : au sol).
        g = h.get('poids', 0.8)
        yy = (LO[1] + (np.arange(shape[1]) + 0.5) * H)[None, :, None]
        cost = np.where(dist >= marge, 1.0 + 2.5 * np.exp(-(dist_static - r) / 0.03) + g * np.maximum(yy, 0), np.inf)
        si, ei = toidx(S), toidx(E)
        for nm, p, ii in (('départ', S, si), ('arrivée', E, ei)):
            if not np.isfinite(cost[ii]):
                print(f"  ! {h['nom']} : point de {nm} {np.round(p, 3)} à {dist[ii]:.3f} m d'une pièce (rayon {r})")
                cost[ii] = 1.0
        # Sous-domaine autour des deux bouts pour accélérer.
        lo = np.maximum(np.minimum(si, ei) - int(0.9 / H), 0)
        hi = np.minimum(np.maximum(si, ei) + int(0.9 / H), shape - 1)
        sub = cost[lo[0]:hi[0] + 1, lo[1]:hi[1] + 1, lo[2]:hi[2] + 1]
        mcp = MCP_Geometric(sub, fully_connected=True)
        s_loc = tuple(np.array(si) - lo); e_loc = tuple(np.array(ei) - lo)
        cum, _ = mcp.find_costs([s_loc], [e_loc])
        if not np.isfinite(cum[e_loc]):
            print(f"  ! {h['nom']} : aucun trajet"); continue
        path = np.array(mcp.traceback(e_loc)) + lo
        P = np.array([S] + [centre(p) for p in path[1:-1]] + [E])
        # Simplification gloutonne : segments droits qui restent dégagés.
        clear = lambda a, b: all(dist[toidx(a + (b - a) * t)] >= marge * 0.98 for t in np.linspace(0, 1, max(2, int(np.linalg.norm(b - a) / (H * 0.5)))))
        keep = [0]
        while keep[-1] < len(P) - 1:
            i = keep[-1]; j = len(P) - 1
            while j > i + 1 and not clear(P[i], P[j]):
                j -= 1
            keep.append(j)
        mid = [P[k] for k in keep[1:-1]]
        # Vérification sur la courbe réelle contre les surfaces (et boyaux précédents).
        tree_h = cKDTree(np.concatenate(hose_pts)) if hose_pts else None
        f0 = A + dA * (r * 1.3 + r * 3.2 * 0.9) if h.get('ends', [True, True])[0] else A
        f1 = B + dB * (r * 1.3 + r * 3.2 * 0.9)
        k = h.get('k', 1.5)
        for it in range(25):
            C = cr_centripete([f0, S, *mid, E, f1])
            L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))])
            ex = h.get('libre', lead(r, k) * 0.9)
            core = (L > ex) & (L < L[-1] - lead(r, k) * 0.9)
            ds = tree.query(C)[0]
            dh = tree_h.query(C)[0] if tree_h is not None else np.full(len(C), 9.0)
            d = np.minimum(ds, dh + 0.004)
            # Pièces : 3 mm de jeu ; boyaux voisins : contact permis, sans pénétration.
            bad = np.nonzero(core & ((ds < r + 0.003) | (dh < r - 0.001)))[0]
            if not len(bad): break
            q = C[bad[np.argmin(d[bad])]]
            k = int(np.argmin(np.linalg.norm(P - q, axis=1)))
            # Insère le point du chemin de grille le plus proche, à sa place dans l'ordre.
            idxs = sorted(set(keep[1:-1] + [k]))
            keep = [0] + idxs + [len(P) - 1]
            mid = [P[k2] for k2 in idxs]
        js_ = float(ds[core].min()) - r if core.any() else 9
        jh_ = float(dh[core].min()) - r if core.any() else 9
        print(f"{h['nom']:28s} L={L[-1]:.2f} m  points={len(mid)}  jeu pièces={js_:.3f} m  boyaux={jh_:.3f} m  ({it} reprises)")
        # Le boyau devient obstacle.
        tang = np.gradient(C, axis=0); tang /= np.linalg.norm(tang, axis=1)[:, None] + 1e-9
        ring = []
        for c, t in zip(C, tang):
            u = np.cross(t, [0, 1, 0] if abs(t[1]) < 0.9 else [1, 0, 0]); u /= np.linalg.norm(u); v = np.cross(t, u)
            for a in np.linspace(0, 2 * np.pi, 10, endpoint=False):
                ring.append(c + r * (np.cos(a) * u + np.sin(a) * v))
        ring = np.array(ring)
        hose_pts.append(ring)
        ij = np.floor((ring - LO) / H).astype(int); okk = np.all((ij >= 0) & (ij < shape), axis=1)
        occ_h[tuple(ij[okk].T)] = True
        rec = dict(nom=h['nom'], a=h['a'], da=h['da'], b=h['b'], db=h['db'], r=r, mid=[[round(float(x), 4) for x in p] for p in mid])
        for kk in ('cover', 'ends', 'groupe', 'cable', 'k'):
            if kk in h: rec[kk] = h[kk]
        out.append(rec)
    js = '// Généré par scripts/trajets-boyaux.py — ne pas modifier à la main.\n'
    js += '// Orifices sondés sur F04 ; points intermédiaires calculés sans interférence.\n'
    js += 'export const TRAJETS = ' + json.dumps(out, ensure_ascii=False, indent=1) + ';\n'
    open('src/models/cubex-mri-5200/raccords-trajets.js', 'w').write(js)


if __name__ == '__main__':
    main(sys.argv[1])
