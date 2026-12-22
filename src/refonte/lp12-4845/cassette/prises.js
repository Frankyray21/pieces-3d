// Orifices des organes de la cassette, repère de la MACHINE (P001). Face d'appui et direction de sortie ; dans PRISES le
// troisième champ, r, est le rayon extérieur du boyau attendu. Numéros : bulles du plan DR600-MU-HYD-114 (pages P001 et P002).
import { prise } from '../commun.js';

/** Hauteurs de pose : plancher de la cassette, dessus des garde-boue, dessus de la dalle du bras (P004 repère 18). */
export const SOL = 1.0, AILE = 1.16, DALLE = 1.245;
/** Rayons extérieurs des boyaux par numéro du plan (seizièmes de pouce). */
export const R = { 6: 0.009, 8: 0.011, 12: 0.015, 16: 0.019, 20: 0.024, 24: 0.028, 40: 0.038 };
const o = (p, d, no) => Object.assign(prise(p, d), { r: R[no] });

/** Plaque de raccords rapides : face x = PLAQUE.x, centre (y, z) ; cotes du plan, 0,878 mm par pixel de la page P001. */
export const PLAQUE = { x: 4.17, y: 1.1, z: 0.9, k: 0.000878 };
const pl = (px, py) => [PLAQUE.y - (py - 488) * PLAQUE.k, PLAQUE.z + (px - 1685) * PLAQUE.k];
export const COUPLEURS = {
  clamp: [...pl(1635, 388), 8, 'M'], chuck: [...pl(1635, 453), 8, 'F'], t3: [...pl(1838, 388), 12, 'F'], eau: [...pl(1740, 388), 12, 'F'],
  wlF: [...pl(1740, 453), 12, 'F'], wlM: [...pl(1838, 453), 12, 'M'], hsF: [...pl(1541, 515), 6, 'F'], hsM: [...pl(1606, 515), 6, 'M'],
  feedF: [...pl(1706, 525), 16, 'F'], feedM: [...pl(1816, 525), 16, 'M'], rotF: [...pl(1740, 592), 16, 'F'], rotM: [...pl(1838, 592), 16, 'M'],
};
const plaque = {}, plaqueAvant = {};
for (const [k, [y, z, no]] of Object.entries(COUPLEURS)) {
  plaque[k] = o([PLAQUE.x - 0.035, y, z], [-1, 0, 0], no);
  plaqueAvant[k] = o([PLAQUE.x + 0.075, y, z], [1, 0, 0], no);   // vers la tête (couette) : groupe intégrateur
}

/** Bloc de forage 54 : tranches de gauche à droite (z croissant). */
export const T54 = { hs: -0.305, clamp: -0.24, chuck: -0.175, wl: -0.11, entree: -0.045, bas: 0.02, avance: 0.085 };
/** Rangée des blocs 32 (eau, malaxeur, relâche) et 6 (pattes) : x de chaque tranche. */
export const T32 = [2.245, 2.3, 2.355], T6 = [2.56, 2.615, 2.67, 2.725], ZR = -0.34;
/** Banc à leviers 16 sur la dalle du bras : x des sept tranches, ordre du plan. */
export const BANC = { x0: 3.45, x1: 3.97, z0: 0.06, z1: 0.24, y: 1.27 };
export const T16 = Array.from({ length: 7 }, (_, i) => 3.53 + i * 0.06);
export const NOMS16 = ['LONGITUDINAL', 'DIP', 'ARM UP/DOWN', 'TABLE ROTATION', 'MAST TILT', 'STINGER / EXT MAT', 'MAST ROTATE'];

export const PRISES = {
  pompe45: { // pompe principale à cylindrée variable
    aspiration: o([1.05, 1.34, 0.34], [1, 0, 0], 40), filtre: o([1.0, 1.49, 0.29], [1, 0, 0], 16),
    p2banc: o([0.84, 1.49, 0.325], [-1, 0, 0], 16), p2pattes: o([0.84, 1.49, 0.26], [-1, 0, 0], 8),
    drain: o([0.8, 1.41, 0.2], [-1, 0, 0], 6), ls: o([1.04, 1.43, 0.2], [1, 0, 0], 6),
  },
  pompe47: { // pompe de rotation en circuit fermé, gavage au bout
    a: o([0.8, 1.37, 0.53], [-1, 0, 0], 16), b: o([0.8, 1.29, 0.6], [-1, 0, 0], 16),
    drain: o([0.8, 1.44, 0.67], [-1, 0, 0], 12), gavage: o([0.92, 1.22, 0.77], [0, -1, 0], 24),
  },
  filtre48: { entree: o([1.36, 1.6, -0.05], [0, 0, 1], 16), bloc54: o([1.42, 1.6, -0.13], [1, 0, 0], 16), bloc32: o([1.36, 1.6, -0.21], [0, 0, -1], 16) },
  bloc54: {
    p: o([1.74, 1.24, T54.entree], [0, 1, 0], 16), t: o([1.76, 1.1, 0.15], [0, 0, 1], 16),
    ls: o([1.8, 1.215, -0.345], [1, 0, 0], 6), lsPompe: o([1.52, 1.14, 0.12], [-1, 0, 0], 6), d: o([1.86, 1.215, 0.12], [1, 0, 0], 6),
    avanceA: o([1.86, 1.15, T54.avance], [1, 0, 0], 16), avanceB: o([1.86, 1.085, T54.avance], [1, 0, 0], 16),
    wlA: o([1.8, 1.15, T54.wl], [1, 0, 0], 12), wlB: o([1.8, 1.085, T54.wl], [1, 0, 0], 12),
    chuck: o([1.8, 1.085, T54.chuck], [1, 0, 0], 8), clamp: o([1.86, 1.085, T54.clamp], [1, 0, 0], 8),
    hsA: o([1.8, 1.15, T54.hs], [1, 0, 0], 6), hsB: o([1.8, 1.085, T54.hs], [1, 0, 0], 6),
  },
  bloc32: {
    p: o([2.15, 1.1, -0.42], [-1, 0, 0], 16), t: o([2.175, 1.15, ZR], [0, 0, 1], 16), d: o([2.41, 1.215, ZR], [0, 0, 1], 6), ls: o([2.15, 1.21, -0.42], [-1, 0, 0], 6),
    eauA: o([T32[0], 1.15, ZR], [0, 0, 1], 12), eauB: o([T32[0], 1.085, ZR], [0, 0, 1], 12),
    malaxeurA: o([T32[1], 1.15, ZR], [0, 0, 1], 12), malaxeurB: o([T32[1], 1.085, ZR], [0, 0, 1], 12),
    relache: o([T32[2], 1.15, ZR], [0, 0, 1], 6), relacheB: o([T32[2], 1.085, ZR], [0, 0, 1], 6),
  },
  bloc6: { // pattes : arrière gauche, arrière droite, avant gauche, avant droite
    p: o([2.8, 1.1, -0.42], [1, 0, 0], 8), t: o([2.49, 1.15, ZR], [0, 0, 1], 16), ls: o([2.8, 1.21, -0.42], [1, 0, 0], 6),
    ...Object.fromEntries(['arG', 'arD', 'avG', 'avD'].flatMap((n, i) => [[`${n}A`, o([T6[i], 1.15, ZR], [0, 0, 1], 6)], [`${n}B`, o([T6[i], 1.085, ZR], [0, 0, 1], 6)]])),
  },
  banc16: {
    p: o([BANC.x0, 1.325, 0.115], [-1, 0, 0], 16), t: o([BANC.x0, 1.325, 0.175], [-1, 0, 0], 16), d: o([BANC.x0, 1.38, 0.21], [-1, 0, 0], 6), ls: o([BANC.x0, 1.38, 0.085], [-1, 0, 0], 6),
    ...Object.fromEntries(T16.flatMap((x, i) => [[`a${i + 1}`, o([x, 1.375, BANC.z0], [0, 0, -1], 6)], [`b${i + 1}`, o([x, 1.31, BANC.z0], [0, 0, -1], 6)]])),
  },
  collecteur37: { // retours réunis, puis refroidisseur
    t54: o([1.76, 1.115, 0.5], [0, 0, -1], 16), t1: o([1.64, 1.115, 0.5], [0, 0, -1], 12), t2: o([2.18, 1.115, 0.5], [0, 0, -1], 16), t5: o([2.27, 1.115, 0.5], [0, 0, -1], 16),
    t7: o([1.58, 1.115, 0.535], [-1, 0, 0], 12), t4: o([2.44, 1.115, 0.535], [1, 0, 0], 16), t3: o([2.36, 1.115, 0.5], [0, 0, -1], 12), sortie: o([1.8, 1.15, 0.535], [0, 1, 0], 20),
  },
  drain51: { d45: o([2.25, 1.27, 0.385], [0, 0, -1], 6), d54: o([2.3, 1.27, 0.385], [0, 0, -1], 6), d32: o([2.35, 1.27, 0.385], [0, 0, -1], 6), d28: o([2.215, 1.27, 0.43], [-1, 0, 0], 8), d16: o([2.42, 1.27, 0.42], [1, 0, 0], 6) },
  refroidisseur39: { entree: o([1.8, 1.86, 0.66], [0, 0, -1], 20), sortieB: o([1.93, 2.06, 0.79], [1, 0, 0], 20), sortieA: o([1.93, 2.3, 0.79], [1, 0, 0], 16) },
  reservoir: { filtreB: o([2.049, 1.72, 0.79], [0, 1, 0], 20), filtreA: o([2.28, 1.72, 0.74], [0, 1, 0], 16), aspiration: o([1.86, 1.36, 0.4], [-1, 0, 0], 40), gavage: o([1.81, 1.07, 0.76], [-1, 0, 0], 24) },
  triplex: { moteurA: o([1.17, 1.32, 0.62], [0, 0, -1], 12), moteurB: o([1.24, 1.32, 0.62], [0, 0, -1], 12), moteurDrain: o([1.205, 1.4, 0.62], [0, 0, -1], 8), pilote: o([1.6, 1.465, 0.69], [0, 0, -1], 6), refoulement: o([1.79, 1.3, 0.918], [1, 0, 0], 12) },
  plaque, plaqueAvant,
  stabilisateurs: { // vérins de l'arrière : tige (haut), fond (bas) ; symétrique à gauche
    droitHaut: o([-2.445, 1.62, 0.885], [0, 0, -1], 6), droitBas: o([-2.445, 0.62, 0.885], [0, 0, -1], 6),
    gaucheHaut: o([-2.445, 1.62, -0.885], [0, 0, 1], 6), gaucheBas: o([-2.445, 0.62, -0.885], [0, 0, 1], 6),
  },
};
