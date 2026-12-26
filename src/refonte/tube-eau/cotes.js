// Cotes du tube à l'eau 1524010812, en pouces. Repère du bac : X depuis le bout gauche, Y depuis le sol, Z depuis la face
// arrière (haut de la vue de dessus du plan). Écrites : encombrement, pieds à 3 po, traverse à 6 po, saillie de 3/4 po.
import { COTE } from '../pompe-bean-420/index.js';

export const T = 3 / 16, RI = 3 / 16; // tôle et rayon intérieur des plis (détail B)
export const L = 45.375, D = 35.25;
export const PIED = { w: 8, h: 3.75, x: [3, 34.375] };
export const HB = 33.9375 - PIED.h, HAUT = 33.9375; // bac seul ; dessus du bac depuis le sol
export const REBORD = { w: 2.1875, h: 1.1875 };
export const TRAV = { w: 17.4375, creux: 2.1875, aile: 1, x1: L - 2.1875 - 6 };
TRAV.x0 = TRAV.x1 - TRAV.w; TRAV.xc = TRAV.x1 - TRAV.w / 2;
export const AJOUR = { a: 6.09375, b: 12.4375, bande: 1, r: 0.25, trou: { d: 2, pas: 5, bord: 2.6875 } };
export const BARRE = { len: 17.375, w: 1, z: [7.5625, D - 7.5625], trou: { d: 5 / 16, bout: 0.375 } };
export const MANCHON = { od: 1.5, len: 0.75, z: [26.5625, 31.5625], y: HAUT - 4 };
export const BRIDE = { od: 3.6875, len: 0.3125, trou: 2.5, z: 2.6875, y: PIED.h + 1.6875 };
/** Flotte 152042600, relevée sur la vue du plan (échelle 1:3) : repère de la pièce, Z le long du cylindre. */
export const FLOTTE = { d: 6, len: 12, t: 0.06, joue: { d: 6.25, t: 1 / 8, r: 1 }, bras: { w: 1, t: 1 / 8, len: 20, x: 2.5, y: 3.125, avant: 1 / 8 }, bout: [0.625, 2.5], cap: 0.9 };
export const POSE_FLOTTE = { bout: 3, z: 26.5625 }; // supposée
/** Embase d'adaptation de la pompe (proposition, sur aucun plan) : remplit le logement de la traverse, sous les barres. */
export const EMBASE = { large: 15, longeron: 5, tube: { w: 1, h: TRAV.creux - T, t: 1 / 8 }, plaque: 3 / 8, jeu: 1 / 32, boulon: { d: 0.5, len: 1, trou: 9 / 16 } };
const f = COTE.fixation, fond = HAUT - TRAV.creux + T;
export const POSE_POMPE = { x: TRAV.xc - (f.avant.x + f.arriere.x) / 2, fond, y: fond + EMBASE.tube.h + EMBASE.plaque, z: D / 2 };
/** Point de la pompe (son repère, pouces) dans celui du bac. */
export const VERS_BAC = ([x, y, z]) => [POSE_POMPE.x + x, POSE_POMPE.y + y, POSE_POMPE.z + z];
export const TROUS_POMPE = [[f.avant.x, -f.avant.z], [f.avant.x, f.avant.z], [f.arriere.x, -f.arriere.z], [f.arriere.x, f.arriere.z], [f.arriere.x, 0]].map(([x, z]) => [POSE_POMPE.x + x, POSE_POMPE.z + z]);
export const BOULONS_BARRES = BARRE.z.flatMap((z) => [-1, 1].map((s) => [TRAV.xc + s * (BARRE.len / 2 - BARRE.trou.bout), z]));
