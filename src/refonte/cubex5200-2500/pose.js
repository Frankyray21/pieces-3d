// Pose de l'unité 2500 (docs/unites/cubex5200-2500.md) : mât basculé, glissière poussée, tête au bas de sa course.
// Repère : celui du modèle de type (src/refonte/cubex-mri-5200/) : m, X vers l'avant, Y vers le haut, Z à droite.
import * as THREE from 'three';
import { INCL, PIED } from '../cubex-mri-5200/outils.js';
import { prise } from '../_commun/raccords.js';

export const SOL = 0.02;                       // le modèle de type est relevé de 20 mm dans la vue d'ensemble
const DEG = Math.PI / 180;
export const POSE = {
  bascule: 28 * DEG,                           // inclinaison totale du mât (le haut vers la machine)
  cote: 0.2,                                   // support poussé vers la droite sur sa glissière
  chariot: -0.615,                             // tête au bas de la course du vérin d'avance
  monte: -0.012,                               // mât descendu dans sa table d'extension ; le vérin d'appui porte au sol
  console: { x: 3.25, z: 1.45, rot: 45 * DEG },
};
export const PIV = [1.225, 1.575];             // tourillons de l'actionneur (F08)
export const DELTA = POSE.bascule - INCL;
/** Rotation du support basculant autour des tourillons, glissement latéral compris (repère de la machine sans SOL). */
export const mSupport = new THREE.Matrix4().makeTranslation(PIV[0], PIV[1], POSE.cote)
  .multiply(new THREE.Matrix4().makeRotationZ(DELTA)).multiply(new THREE.Matrix4().makeTranslation(-PIV[0], -PIV[1], 0));
/** Repère du mât (F14, sans la course d'extension) vers la vue d'ensemble. */
export const mMat = new THREE.Matrix4().makeTranslation(0, SOL, 0).multiply(mSupport)
  .multiply(new THREE.Matrix4().makeTranslation(...PIED)).multiply(new THREE.Matrix4().makeRotationZ(INCL));
const V = (p) => new THREE.Vector3(...p);
/** Point du mât, du chariot, direction du mât, dans la vue d'ensemble. */
export const duMat = ([x, y, z]) => V([x, y + POSE.monte, z]).applyMatrix4(mMat);
export const duChariot = ([x, y, z]) => duMat([x, y + POSE.chariot, z]);
export const dirMat = (d) => V(d).transformDirection(mMat);
export const priseMat = (p, d) => prise(duMat(p), dirMat(d));
export const priseChariot = (p, d) => prise(duChariot(p), dirMat(d));
/** Point d'une pièce fixe du modèle de type. */
export const fixe = ([x, y, z]) => V([x, y + SOL, z]);
export const priseFixe = (p, d) => prise(fixe(p), V(d));
/** Applique une matrice à une pièce déjà posée, position de repos (vue éclatée) comprise. */
export function appliquer(o, M) {
  o.updateMatrix(); o.matrix.premultiply(M); o.matrix.decompose(o.position, o.quaternion, o.scale);
  if (o.userData.basePos) o.userData.basePos.copy(o.position);
  return o;
}
export const deplacer = (o, x, y, z) => { for (const q of [o.position, o.userData.basePos]) if (q) { q.x += x; q.y += y; q.z += z; } return o; };

// Tables du pied fermées sur l'axe de forage (photos 1 et 12 : elles passent sous la tête ; le dessin F15 les montre ouvertes).
// Axes d'articulation x = 0,1, z = ±0,347 ; 56,6° ramènent l'alésage de la fourrure sur l'axe du mandrin (x = 0,52, z = 0).
export const FERME = 56.6 * DEG, AXE = [0.1, 0.347];
export const mTable = (s) => new THREE.Matrix4().makeTranslation(AXE[0], 0, s * AXE[1]).multiply(new THREE.Matrix4().makeRotationY(s * FERME)).multiply(new THREE.Matrix4().makeTranslation(-AXE[0], 0, -s * AXE[1]));
/** Point ou direction d'une table ouverte → la même table fermée. */
export const surTableFermee = (p, s) => V(p).applyMatrix4(mTable(s)).toArray();
export const dirTableFermee = (d, s) => V(d).transformDirection(mTable(s)).toArray();
