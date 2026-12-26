// Pose de la DR1500-U 2912 (vue-ensemble) : repère de la base (cotes.js : trou vers +X, sol à y = 0). Valeurs en RELEVE.md.
import { THREE } from '../dr1500-u/_outils.js';
import { PIVOT } from '../dr1500-u/cotes.js';

export const POSE = {
  bascule: 23.2 * Math.PI / 180,   // pied du mât vers le bas
  pivotY: 0.575,                   // axe des tourillons avant : 9 cm plus bas que sur la couverture
  glisse: 0.58,                    // mât avancé vers le trou dans les clamps de l'assise (vérin HCL-2548 sorti)
  recul: 0.76,                     // table et tête reculées sur le mât
  tete: 0.13,                      // tête en arrière sur la table
  entraxe: 1.15,                   // tourillons avant et arrière (1,64 m sur la couverture)
  treuil: 0.195,                   // treuil relevé sur ses deux poutres : fente du capot au niveau du haut des montants (dessous-glissiere)
  penche: 7 * Math.PI / 180,       // kit de poulie penché vers l'arrière
  kit: 0.22,                       // kit de poulie porté au-delà du bout du mât
};
export const PX = PIVOT.x[0], PXR = PX - POSE.entraxe;     // tourillons avant ; montants arrière
const base = (dx) => new THREE.Matrix4().makeTranslation(PX, POSE.pivotY, 0).multiply(new THREE.Matrix4().makeRotationZ(-POSE.bascule)).multiply(new THREE.Matrix4().makeTranslation(-PX + dx, -PIVOT.y, 0));
export const M = { assise: base(0), mat: base(POSE.glisse), table: base(POSE.glisse - POSE.recul) };
export const pt = (m, p) => new THREE.Vector3(...p).applyMatrix4(M[m]).toArray();
export const dir = (d) => new THREE.Vector3(...d).transformDirection(M.mat).toArray();
/** Groupe posé avec l'assise, le mât ou la table. */
export function poser(m, ...objets) {
  const g = new THREE.Group(); g.add(...objets);
  M[m].decompose(g.position, g.quaternion, g.scale);
  return g;
}
/** Attaches (repère de l'assise pour le haut, sol pour le bas), lues sur vue-ensemble. */
export const VERIN = { haut: [-0.545, 0.562], bas: [-0.93, 0.155], z: 0.58 };
export const PATTE = { haut: [-1.235, 0.535], bas: [-1.83, 0.075], zh: 0.655, zb: 0.70 };
