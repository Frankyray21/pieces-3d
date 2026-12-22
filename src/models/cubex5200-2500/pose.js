// Cubex MRI 5200, unité MRI 2500 : pose photographiée (machine en forage au front, voir index.js) et repères des pièces
// mobiles. Les prises des boyaux (boyaux-liste.js) sont écrites une seule fois dans le repère de la pièce qui porte
// l'orifice, puis posées avec ces matrices : si la pose change, elles suivent.
import * as THREE from 'three';
import { FRAME } from '../cubex-mri-5200/frame.js';

const DEG = Math.PI / 180;
export const POSE = {
  bascule: 20 * DEG, // mât basculé vers l'arrière (rad), autour du tourillon du support (FRAME.actuator)
  chariot: -0.57, // déplacement du chariot et de la tête le long du mât (m, négatif : vers le pied)
  // Support coulissant du mât poussé vers la droite (+Z) sur sa glissière latérale (vérin de glissière F08 1) : sur
  // les photos, le mât se dresse devant la chenille droite.
  cote: 0.2,
  // Console sur son tabouret : devant la machine, du côté droit, tournée vers la machine (photo prise derrière la
  // console, l'opérateur face au mât). Position du tabouret (m) et rotation autour de la verticale (rad).
  console: { x: 3.2, z: 1.5, rot: 45 * DEG },
};

const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
const { x: cx, y: cy } = FRAME.actuator;
/** Bascule autour du tourillon et poussée latérale : repère F04 au repos → vue de l'unité. */
export const BASCULE = T(cx, cy, POSE.cote).multiply(new THREE.Matrix4().makeRotationZ(POSE.bascule)).multiply(T(-cx, -cy, 0));
/** Mât F14 (X le long du mât depuis le pied, Y vers la tête, Z vers la gauche de la machine) → vue de l'unité. */
export const MAT = BASCULE.clone().multiply(T(2.05, 0.42, 0)).multiply(new THREE.Matrix4().makeBasis(
  new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1)));
/** Table s (1 ou -1) du pied du mât, ouverte de 0,7 rad autour de sa charnière (mast.js, F15) → vue de l'unité. */
export const TABLE = (s) => MAT.clone().multiply(T(0, 0.13, s * 0.2)).multiply(new THREE.Matrix4().makeRotationX(s * 0.7)).multiply(T(0, -0.13, -s * 0.2));
