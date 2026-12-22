// Orifices du groupe « roulage », chacun dans le repère de son assemblage. En commentaire : boyau attendu (po).
// Le plan de pose 628-2443 n'est pas dans le PDF du manuel ; les liaisons viennent du schéma 628-2441, des diamètres et
// des longueurs codés dans les numéros de pièce (H609-KKK-146 : 3/4 po, 146 po) et des tailles des raccords.
import { prise, prisePosee, pose } from '../commun.js';
import { poseFlanc } from '../chassis/arriere.js';

const h2 = Math.SQRT1_2;
/** Moteur de roue (axe Z, bride à z = 0, roue vers +Z) : le même pour P123 et P133. */
export const MOTEUR = {
  R: prise([0.041, 0.118, -0.107], [0, 1, 0]),          // 3/4, bride SAE
  L: prise([-0.041, 0.118, -0.107], [0, 1, 0]),         // 3/4, bride SAE
  drain: prise([0.11, 0.085, -0.153], [0, 0, -1]),      // 3/4, retour de carter (repère 1 du schéma)
  Y: prise([-0.11, 0.085, -0.153], [0, 0, -1]),         // 3/8, changement de cylindrée
  X: prise([0, 0.124, -0.192], [0, 1, 0]),              // 3/8, desserrage du frein
};
/**
 * Réservoir 628-2444 (P145) : bossages relevés sur les vues de face et de côté de la page, resserrés de 16 % et relevés de
 * 15 mm pour tomber dans la lumière oblongue du flanc (P187, coupe A-A : 19 po sur 4 po), par où passent leurs boyaux.
 */
const zb = (x) => 0.268 - Math.max(0, x + 0.09) * 0.27, kx = (x) => -0.205 + 0.84 * (x + 0.173);
const B = (x, y) => prise([kx(x), y + 0.015, zb(kx(x))], [0, 0, 1]);
export const P145 = {
  aspiration: prise([-0.205, 0.122, 0.3], [0, 0, 1]),   // 1 1/4 (crépine 2 po)
  R1: B(-0.045, 0.088), R2: B(0.03, 0.088),             // 1
  R3: B(-0.007, 0.133), R4: B(0.0875, 0.133), R5: B(0.1366, 0.133), R6: B(0.0875, 0.076), R7: B(0.1366, 0.076), // 3/4 et 1/2
  r1: B(0.196, 0.108), r2: B(0.18, 0.139), r3: B(0.18, 0.077),                                                  // 3/8
};
/** Réservoir 628-3848 (P157) : bossages de la face avant et de la face oblique ; plaque côté -Z. */
export const P157 = {
  aspiration: prise([0.05, 0.788, -0.075], [0, 1, 0]),   // dessus de l'embase de la canne d'aspiration, bride 2 po
  retourFiltre: prise([-0.17, 0.656, -0.062], [0, 0, -1]), // 1 1/2, tête du filtre de retour (P159)
  a1: prise([0.16, 0.527, -0.153], [0, 0, -1]), a2: prise([0.183, 0.446, -0.153], [0, 0, -1]), a3: prise([0.16, 0.378, -0.153], [0, 0, -1]), a4: prise([0.136, 0.31, -0.153], [0, 0, -1]), // 1/2
  vidange: prise([0.093, 0.068, -0.153], [0, 0, -1]),    // 1 1/2, bossage du bas
};
/** Filtre de pression 1013412 (P137), axe vertical, orifices à brides sur ±X. */
export const P137 = { entree: prise([0.113, -0.052, 0], [1, 0, 0]), sortie: prise([-0.113, -0.052, 0], [-1, 0, 0]) }; // 3/4

/**
 * Poses des deux réservoirs dans la machine : ils sont boulonnés à la partie avant des flancs, ouverte de 8,97° (P143 et
 * P155 : le dessus de chaque caisson suit le bas du capot, pas l'aile arrière).
 */
export const POSE_P145 = poseFlanc(-1).multiply(pose([-0.75, 0.36, -0.707])), POSE_P157 = poseFlanc(1).multiply(pose([-0.75, 0.45, 0.622]));
export const reservoirDroit = (k) => prisePosee(P157[k], POSE_P157);

/** Tuyauterie 628-2443 (P117), repère de la machine. */
export const P117 = {
  // Pompe hydrostatique 1012935 : A, B boucle fermée ; S aspiration ; D, E filtre de charge ; L1, L2 carter ; M1 à M3 prises.
  A: prise([-0.805, 1.38, -0.112], [0, 0, -1]), B: prise([-0.805, 1.38, 0.112], [0, 0, 1]),   // 1 1/4, brides
  S: prise([-0.9, 1.285, 0.005], [0, -1, 0]),                                                // 1 1/4
  L1: prise([-0.9, 1.434, 0.066], [0, h2, h2]),                                                // 1
  L2: prise([-1.0, 1.298, -0.055], [0, -1, 0]),                                               // 3/4
  D: prise([-0.99, 1.468, -0.035], [0, 1, 0]), E: prise([-0.935, 1.468, -0.035], [0, 1, 0]),   // 3/4
  G: prise([-0.9, 1.468, 0.018], [0, 1, 0]),                                                   // 5/8, pression de charge
  M1: prise([-0.76, 1.345, -0.105], [0, 0, -1]), M2: prise([-0.868, 1.345, -0.105], [0, 0, -1]), M3: prise([-0.95, 1.345, -0.105], [0, 0, -1]), // 3/8
  // Refroidisseur d'huile : étage du milieu du radiateur 1012310. La page P039 montre son gros orifice taraudé en haut du
  // collecteur gauche, face au moteur ; celui du collecteur droit, caché par les conduites, est supposé à la même hauteur.
  refroidisseurSortie: { ...prise([-2.148, 1.655, -0.362], [1, 0, 0]), male: true }, refroidisseurEntree: { ...prise([-2.148, 1.655, 0.362], [1, 0, 0]), male: true }, // 1
};
export const PRISES = { P123: MOTEUR, P133: MOTEUR, P145, P157, P137, P117 };
