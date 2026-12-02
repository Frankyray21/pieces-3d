#!/usr/bin/env python3
"""Boyaux hydrauliques, d'air et d'eau de la Cubex 5200, fiche CAO (cubex-5200-cao).

Usage :
  python3 scripts/boyaux-cao.py            # écrit src/models/cubex-5200-cao/boyaux-trajets.js

Les raccordements suivent le schéma hydraulique F19 et le schéma pneumatique F21 du manuel :
pompes A10V (71 et 28 cm³) sur le moteur électrique, banc de forage (ControlValve#1), banc
d'installation (ControlValve#2), banc de translation (BodyValveTrem), retour par le
refroidisseur eau-huile et le filtre de retour, air du refroidisseur d'air à la tête, eau de
la pompe à eau à la tête.

Chaque orifice est SONDÉ sur la géométrie CAO (public/equipment/cubex-5200-cao/cao/*.bin) :
point de la surface d'une pièce le plus avancé dans la direction de sortie, près d'une droite
choisie. Le trajet est ensuite cherché dans une grille d'occupation (1,5 cm) : plus court
chemin pondéré qui garde ses distances aux pièces (12 mm visés, 3 mm exigés sur la courbe
finale), simplifié en quelques points de passage, vérifié sur la courbe Catmull-Rom
centripète (comme flex() de cubex-mri-5200/raccords.js). Les boyaux déjà tracés deviennent
des obstacles (contact permis, sans pénétration).
Dépendances : numpy, scipy, scikit-image.
"""
import json, struct, re, sys, math
from pathlib import Path
import numpy as np
from scipy import ndimage
from scipy.spatial import cKDTree
from skimage.graph import MCP_Geometric

RACINE = Path(__file__).resolve().parent.parent
BINS = RACINE / 'public/equipment/cubex-5200-cao/cao'
SORTIE = RACINE / 'src/models/cubex-5200-cao/boyaux-trajets.js'
GROUPES = ['toit', 'plaque', 'support', 'mat', 'chenille', 'reservoir', 'panier', 'panierC']

H = 0.015
ENV_Z = 0.72   # m : demi-largeur permise aux boyaux (châssis et chenilles)
LO = np.array([-2.6, -0.02, -1.0])
HI = np.array([2.9, 3.4, 1.0])


def lire_cao():
    """Triangles (repère machine) de chaque ligne : {(groupe, clé): (N, 3, 3)}."""
    out = {}
    for g in GROUPES:
        b = (BINS / f'{g}.bin').read_bytes()
        hl = struct.unpack_from('<I', b)[0]
        h = json.loads(b[4:4 + hl])
        off = 4 + hl
        V, F = [], []
        for m in h['maillages']:
            q = np.frombuffer(b, '<u2', m['nv'] * 3, off).reshape(-1, 3); off += m['nv'] * 6; off += (-off) % 4
            f = np.frombuffer(b, '<u2' if m['i16'] else '<u4', m['nf'] * 3, off).reshape(-1, 3)
            off += m['nf'] * (2 if m['i16'] else 4) * 3; off += (-off) % 4
            V.append(q / 65535 * (np.array(m['max']) - m['min']) + m['min']); F.append(f.astype(np.int64))
        for l in h['lignes']:
            T = []
            for it in l['inst']:
                M = np.array(it[1:]).reshape(3, 4)
                T.append((V[it[0]] @ M[:, :3].T + M[:, 3])[F[it[0]]])
            out[(g, l['cle'])] = np.concatenate(T).astype(np.float32)
    return out


CAO = None


def sonde(c, p, d, rr=0.02, g=None):
    """Orifice sur la pièce c (regex du nom CAO) : point de surface le plus avancé selon d près de p + t·d."""
    T = np.concatenate([T for (gg, k), T in CAO.items() if re.search(c, k) and (g is None or gg == g)])
    P = np.concatenate([T.reshape(-1, 3), T.mean(1)]).astype(np.float64)
    p = np.array(p, float); d = np.array(d, float); d /= np.linalg.norm(d)
    v = P - p; t = v @ d
    perp = np.linalg.norm(v - np.outer(t, d), axis=1)
    sel = perp < rr
    if not sel.any():
        raise ValueError(f'orifice introuvable : {c} près de {p}')
    return [round(float(x), 4) for x in p + d * t[sel].max()], [float(x) for x in d]


X, Y, Z = [1, 0, 0], [0, 1, 0], [0, 0, 1]
mX, mY, mZ = [-1, 0, 0], [0, -1, 0], [0, 0, -1]

# Bancs de valves (sections empilées en Y, faces des sections vers -Z, leviers vers +Z).
CV1 = 'ControlValve#1'; CV2 = 'ControlValve#2'
S1 = [1.030, 1.077, 1.125, 1.270, 1.317, 1.365]            # sections du banc de forage
S2 = [1.032 + 0.048 * i for i in range(7)]                  # sections du banc d'installation
cv1 = lambda i, ab: (CV1, [-0.39 + 0.05 * ab, S1[i], 0.7], mZ, 0.035)
cv2 = lambda i, ab: (CV2, [-0.81 - 0.06 * ab, S2[i], 0.7], mZ)


def B(nom, a, b, r, **kw):
    return dict(nom=nom, a=a, b=b, r=r, **kw)


# Orifices : (pièce, point d'approche, direction de sortie[, rayon de recherche]) ou ('=', point, direction).
HOSES = [
    # --- Aspirations : tuyaux du réservoir (Tuyaux#11 et #12, côté +Z) → coudes bas des pompes.
    B('aspiration pompe 71', ('=', [-1.748, 0.938, 0.687], X), ('=', [-0.054, 0.964, 0.457], mZ), 0.030, k=0.6, cat='aspiration'),
    B('aspiration pompe 28', ('=', [-1.603, 0.938, 0.564], X), ('=', [-0.03, 1.024, 0.722], mX), 0.024, k=0.6, cat='aspiration'),
    # --- Refoulements : coudes hauts des pompes → entrées (P) des bancs, sur le dessus.
    B('refoulement pompe 71 → banc de forage', ('=', [0.238, 1.246, 0.509], mZ), (CV1, [-0.34, 1.197, 0.7], mZ), 0.016),
    B('refoulement pompe 28 → banc d\'installation', ('=', [0.199, 1.219, 0.748], X), (CV2, [-0.87, 1.366, 0.7], mZ), 0.013),
    # --- Retours : bancs → refroidisseur eau-huile → filtre de retour (sur le réservoir).
    B('retour banc de forage → refroidisseur', (CV1, [-0.45, 1.42, 0.7], mZ), ('WaterOilcooler', [-2, 1.22, 0.15], X), 0.016),
    B('retour banc d\'installation → filtre', (CV2, [-0.84, 0.995, 0.7], mZ), ('filtru', [-2, 1.43, 0.535], X), 0.013),
    B('refroidisseur → filtre de retour', ('WaterOilcooler', [-2, 0.96, 0.15], X), ('filtru', [-2, 1.33, 0.535], X), 0.016),
    # --- Drains de carter des pompes → réservoir.
    B('drain pompe 71', ('MoteurAssembly', [0.10, 0, 0.55], Y), ('ReservoirFab', [-2.0, 0, 0.35], Y), 0.008, cat='drain'),
    B('drain pompe 28', ('MoteurAssembly', [0.10, 0, 0.79], Y), ('ReservoirFab', [-2.08, 0, 0.35], Y), 0.008, cat='drain'),
    # --- Translation : sortie du banc de forage → banc de translation (sur le réservoir) → moteurs de chenille.
    B('alimentation banc de translation', (CV1, [-0.34, 0.99, 0.7], mZ), ('BodyValveTrem', [-3, 1.62, -0.31], X), 0.013),
    B('retour banc de translation', ('BodyValveTrem', [-3, 1.62, -0.17], X), ('ReservoirFab', [-2.2, 0, 0.1], Y), 0.013),
    B('translation gauche A', ('BodyValveTrem', [-3, 1.70, -0.31], X), ('MoteurRotation', [-1.21, 0, -0.42], Y), 0.013),
    B('translation gauche B', ('BodyValveTrem', [-3, 1.70, -0.26], X), ('MoteurRotation', [-1.14, 0, -0.42], Y), 0.013),
    B('translation droite A', ('BodyValveTrem', [-3, 1.70, -0.21], X), ('MoteurRotation', [-1.21, 0, 0.42], Y), 0.013),
    B('translation droite B', ('BodyValveTrem', [-3, 1.70, -0.16], X), ('MoteurRotation', [-1.14, 0, 0.42], Y), 0.013),
    # --- Banc de forage (F19) : avance, rotation, pince à tiges, moteur de la pompe à eau.
    B('avance (vérin) A', cv1(0, 0), ('Cyl-0027', [1.7, 1.57, -1], Z), 0.011, cat='mat'),
    B('avance (vérin) B', cv1(0, 1), ('Cyl-0027', [1.7, 1.63, 1], mZ), 0.011, cat='mat'),
    B('rotation A', cv1(1, 0), ('Assemblage Tete', [2.25, 1.9, -1], Z), 0.013, cat='mat'),
    B('rotation B', cv1(1, 1), ('Assemblage Tete', [2.25, 1.9, 1], mZ), 0.013, cat='mat'),
    B('pince à tiges A', cv1(2, 0), ('55-1500', [2.40, 0, 0.10], Y), 0.008, cat='mat'),
    B('pince à tiges B', cv1(2, 1), ('55-1500', [2.40, 0, -0.10], Y), 0.008, cat='mat'),
    B('moteur pompe à eau A', cv1(3, 0), ('AssemblagePompeEau', [-1.30, 1.45, 2], mZ), 0.011),
    B('moteur pompe à eau B', cv1(3, 1), ('AssemblagePompeEau', [-1.22, 1.45, 2], mZ), 0.011),
    # --- Banc d'installation (F19) : tables, glissière, bascule du mât, pivot.
    B('glissière A', cv2(2, 0), ('SlideOver', [2, 1.55, 0.30], mX), 0.011, cat='mat'),
    B('glissière B', cv2(2, 1), ('SlideOver', [2, 1.55, -0.30], mX), 0.011, cat='mat'),
    B('table droite A', cv2(0, 0), ('63240-03-00', [2.55, 0, 0.55], Y), 0.011, cat='mat'),
    B('table droite B', cv2(0, 1), ('63240-03-00', [2.40, 0, 0.55], Y), 0.011, cat='mat'),
    B('table gauche A', cv2(1, 0), ('63240-04-00', [2.30, 0, -0.55], Y), 0.011, cat='mat'),
    B('table gauche B', cv2(1, 1), ('63240-04-00', [2.40, 0, -0.55], Y), 0.011, cat='mat'),
    B('bascule du mât droite A', cv2(3, 0), ('CylindreTiltMat', [0.855, 0, 0.395], Y), 0.011),
    B('bascule du mât droite B', cv2(3, 1), ('CylindreTiltMat', [0.855, 0, 0.432], Y), 0.011),
    B('bascule du mât gauche A', cv2(4, 0), ('CylindreTiltMat', [0.855, 0, -0.405], Y), 0.011),
    B('bascule du mât gauche B', cv2(4, 1), ('CylindreTiltMat', [0.855, 0, -0.442], Y), 0.011),
    B('pivot du mât A', cv2(5, 0), ('SlideOver', [1.2, 0, 0.25], Y), 0.011, cat='mat'),
    B('pivot du mât B', cv2(5, 1), ('SlideOver', [1.2, 0, -0.25], Y), 0.011, cat='mat'),
    # --- Air (F21) : refroidisseur d'air → vanne principale → tête (marteau fond de trou).
    B('air : refroidisseur → vanne principale', ('AirCooler', [0.6, 0, -0.23], Y, 0.03), ('ballValvemodif', [2, 0.89, -0.65], mX), 0.025, k=0.6, cat='air'),
    B('air : vanne principale → tête', ('ballValvemodif', [0, 0.89, -0.65], X), ('Assemblage Tete', [2.21, 3, -0.01], Y), 0.025, k=0.6, cat='air'),
    # --- Eau (F21) : pompe à eau → tête.
    B('eau : pompe à eau → tête', ('AssemblagePompeEau', [-1.65, 1.48, -2], Z), ('Assemblage Tete', [0, 2.08, -0.05], X, 0.015), 0.012, cat='eau'),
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


def orifice(spec):
    if spec[0] == '=':
        return list(spec[1]), list(map(float, spec[2]))
    c, p, d = spec[:3]
    rr = spec[3] if len(spec) > 3 else 0.02
    return sonde(c, p, d, rr)


def main(seuls=None):
    global CAO
    CAO = lire_cao()
    # Tous les orifices d'abord : une erreur de sonde arrête tout avant le long calcul.
    erreurs = []
    for h in HOSES:
        for e in ('a', 'b'):
            try: h['_' + e] = orifice(h[e])
            except ValueError as x: erreurs.append(f"{h['nom']} ({e}) : {x}")
    if erreurs:
        sys.exit('\n'.join(erreurs))
    T = np.concatenate(list(CAO.values())).astype(np.float64)
    c = T.mean(1)
    T = T[np.all((c > LO - 0.1) & (c < HI + 0.1), axis=1)]
    pts = samples(T, H * 0.6)
    pts = np.unique(np.round(pts / 0.003).astype(np.int32), axis=0) * 0.003   # 3 mm suffisent
    print(f'{len(T)} triangles, {len(pts)} points d\'encombrement')
    tree = cKDTree(pts)
    shape = np.ceil((HI - LO) / H).astype(int)
    occ = np.zeros(shape, bool)
    ijk = np.floor((pts - LO) / H).astype(int)
    ok = np.all((ijk >= 0) & (ijk < shape), axis=1)
    occ[tuple(ijk[ok].T)] = True
    occ[:, : int((0.0 - LO[1]) / H) + 1, :] = True  # sol
    dist_static = ndimage.distance_transform_edt(~occ).astype(np.float32) * H
    centre = lambda idx: LO + (np.asarray(idx) + 0.5) * H
    toidx = lambda p: tuple(np.clip(np.floor((np.asarray(p) - LO) / H).astype(int), 0, shape - 1))
    yy = (LO[1] + (np.arange(shape[1]) + 0.5) * H)[None, :, None]

    hose_pts, out = [], []
    occ_h = np.zeros(shape, bool)
    for h in HOSES:
        if seuls and not re.search(seuls, h['nom']):
            continue
        r = h['r']
        (a, da), (b, db) = h['_a'], h['_b']
        A, Bp = np.array(a), np.array(b)
        dA, dB = np.array(da) / np.linalg.norm(da), np.array(db) / np.linalg.norm(db)
        k = h.get('k', 1.5)
        S, E = A + dA * lead(r, k), Bp + dB * lead(r, k)
        marge = r + 0.012
        dh = ndimage.distance_transform_edt(~occ_h) * H if occ_h.any() else np.full(shape, 9.0)
        dist = np.minimum(dist_static, dh + (marge - (r + 0.003)))
        g = h.get('poids', 2.0)
        cost = np.where(dist >= marge, 1.0 + 2.5 * np.exp(-(dist_static - r) / 0.03) + g * np.maximum(yy, 0), np.inf)
        # Les boyaux restent dans l'enveloppe de la machine (|z| ≤ ENV_Z) et passent par en dessous
        # (sous la plaque, entre les côtés du châssis) plutôt que par l'extérieur ; seuls les bouts
        # près des orifices peuvent en sortir.
        zz = np.abs(LO[2] + (np.arange(shape[2]) + 0.5) * H)
        dehors = np.broadcast_to(zz[None, None, :] > ENV_Z, shape)
        if dehors.any():
            pres = np.zeros(shape, bool)
            for Q in (A, S, Bp, E):
                c0 = np.maximum(np.floor((Q - 0.25 - LO) / H).astype(int), 0)
                c1 = np.minimum(np.floor((Q + 0.25 - LO) / H).astype(int) + 1, shape)
                pres[c0[0]:c1[0], c0[1]:c1[1], c0[2]:c1[2]] = True
            cost[dehors & ~pres] = np.inf
        si, ei = toidx(S), toidx(E)
        # Sortie d'embout : la droite de l'orifice au point de départ est libre de passer près des pièces.
        for P0, P1 in ((A, S), (Bp, E)):
            for t in np.linspace(0, 1, 12):
                ii = toidx(P0 + (P1 - P0) * t)
                if not np.isfinite(cost[ii]): cost[ii] = 3.0
        for nm, p, ii in (('départ', S, si), ('arrivée', E, ei)):
            if dist_static[ii] < r:
                print(f"  ! {h['nom']} : point de {nm} {np.round(p, 3)} à {dist_static[ii]:.3f} m d'une pièce (rayon {r})")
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
        clear = lambda p0, p1: all(dist[toidx(p0 + (p1 - p0) * t)] >= marge * 0.98 for t in np.linspace(0, 1, max(2, int(np.linalg.norm(p1 - p0) / (H * 0.5)))))
        keep = [0]
        while keep[-1] < len(P) - 1:
            i = keep[-1]; j = len(P) - 1
            while j > i + 1 and not clear(P[i], P[j]):
                j -= 1
            keep.append(j)
        mid = [P[q] for q in keep[1:-1]]
        tree_h = cKDTree(np.concatenate(hose_pts)) if hose_pts else None
        f0 = A + dA * (r * 1.3 + r * 3.2 * 0.9)
        f1 = Bp + dB * (r * 1.3 + r * 3.2 * 0.9)
        for it in range(30):
            C = cr_centripete([f0, S, *mid, E, f1])
            L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))])
            core = (L > lead(r, k) * 0.9) & (L < L[-1] - lead(r, k) * 0.9)
            ds = tree.query(C)[0]
            dhh = tree_h.query(C)[0] if tree_h is not None else np.full(len(C), 9.0)
            d = np.minimum(ds, dhh + 0.004)
            bad = np.nonzero(core & ((ds < r + 0.003) | (dhh < r - 0.001)))[0]
            if not len(bad): break
            q = C[bad[np.argmin(d[bad])]]
            kk = int(np.argmin(np.linalg.norm(P - q, axis=1)))
            idxs = sorted(set(keep[1:-1] + [kk]))
            keep = [0] + idxs + [len(P) - 1]
            mid = [P[k2] for k2 in idxs]
        js_ = float(ds[core].min()) - r if core.any() else 9
        jh_ = float(dhh[core].min()) - r if core.any() else 9
        print(f"{h['nom']:42s} L={L[-1]:.2f} m  points={len(mid):2d}  jeu pièces={js_:+.3f}  boyaux={jh_:+.3f}  ({it} reprises)")
        tang = np.gradient(C, axis=0); tang /= np.linalg.norm(tang, axis=1)[:, None] + 1e-9
        ring = []
        for c, t in zip(C, tang):
            u = np.cross(t, [0, 1, 0] if abs(t[1]) < 0.9 else [1, 0, 0]); u /= np.linalg.norm(u); v = np.cross(t, u)
            for ang in np.linspace(0, 2 * np.pi, 10, endpoint=False):
                ring.append(c + r * (np.cos(ang) * u + np.sin(ang) * v))
        ring = np.array(ring)
        hose_pts.append(ring)
        ij = np.floor((ring - LO) / H).astype(int); okk = np.all((ij >= 0) & (ij < shape), axis=1)
        occ_h[tuple(ij[okk].T)] = True
        rec = dict(nom=h['nom'], a=a, da=da, b=b, db=db, r=r, mid=[[round(float(x), 4) for x in p] for p in mid],
                   L=round(float(L[-1]), 2), cat=h.get('cat', 'hydraulique'))
        if 'k' in h: rec['k'] = h['k']
        out.append(rec)
    js = '// Généré par scripts/boyaux-cao.py — ne pas modifier à la main.\n'
    js += '// Orifices sondés sur la géométrie CAO ; points intermédiaires calculés sans interférence.\n'
    js += 'export const BOYAUX = ' + json.dumps(out, ensure_ascii=False, indent=1) + ';\n'
    SORTIE.write_text(js)
    print(f'{len(out)} boyaux → {SORTIE.relative_to(RACINE)}')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else None)
