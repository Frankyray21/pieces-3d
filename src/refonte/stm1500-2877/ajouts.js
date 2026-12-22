// Unité 2877, hors manuel, d'après ses photos : tige en place avec ses rubans bleus et son tube clair, tôle perforée du treuil.
import * as THREE from 'three';
import * as S from '../../viewer/shapes.js';
import { mat } from '../../viewer/materials.js';
import { outilsPose, k } from '../_machines/stm.js';
import { pointTreuil } from '../_machines/stm-mat.js';
import { peinture } from '../_machines/peinture.js';

const Y = 1235;
/** Tige dans la broche, du serre-tiges au tube clair ; places relevées au calage de photo-2 et photo-3 (mm, repère du mât). */
export function tigeEnPlace(pose, M) {
  const O = outilsPose(pose), g = new THREE.Group(), P = (x) => O.m(O.mat([x, Y])), R = (a, b, r, m, s = 26) => g.add(S.rod(P(a), P(b), r, m, s));
  const bleu = peinture('ruban-bleu-2877', 'plastic', 0x1f56b8), jaune = peinture('marque-jaune-2877', 'plastic', 0xc79a2c);
  R(-1040, 1990, 0.0222, M.tige); R(1990, 2076, 0.0245, M.tube);
  for (const x of [700, 1155]) R(x, x + 34, 0.0236, jaune);                  // bagues de joint, laiton terni
  R(1385, 1432, 0.0238, bleu); R(2016, 2062, 0.026, bleu);
  R(2076, 2440, 0.0345, M.tube, 32); R(2060, 2078, 0.029, M.tube);
  R(2440, 2486, 0.024, M.tube); R(2486, 2514, 0.0135, 'steel', 18);          // tête du tube, accroche du câble
  return g;
}

/** Tôle perforée rouillée posée sur l'ouverture de contrôle du câble du capot avant (UM-032-108A), trous en quinconce. */
export function tolePerforee(pose, matiere) {
  // Ouverture de treuil.js : pan de (50, 298) à (213, 241) du repère du capot, de 10 à 52 mm du pli, z ±178.
  const A0 = (40.9 * Math.PI) / 180, an = Math.atan2(-57, 163) + A0, C = Math.cos(A0), Q = Math.sin(A0), m = 10;
  const u0 = 10 - m + 2, u1 = 52 + m, v = 178 + m, f = new THREE.Shape([[u0, -v], [u1, -v], [u1, v], [u0, v]].map(([a, b]) => new THREE.Vector2(a * k, b * k)));
  let i = 0;
  for (let z = -v + 9; z <= v - 9; z += 9.5, i++) for (let u = u0 + 8 + (i % 2) * 5.5; u <= u1 - 7; u += 11) f.holes.push(new THREE.Path(Array.from({ length: 8 }, (_, j) => new THREE.Vector2((u + 3.7 * Math.cos((j * Math.PI) / 4)) * k, (z + 3.7 * Math.sin((j * Math.PI) / 4)) * k))));
  const o = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: 0.002, bevelEnabled: false }), matiere);
  o.rotation.x = Math.PI / 2; o.position.y = 0.0042;
  const g = new THREE.Group(), h = new THREE.Group(); h.add(o); g.add(h);
  const p = [546 + 50 * C - 298 * Q, 245 + 50 * Q + 298 * C];
  h.position.set(...pointTreuil(pose, p, false).map((q) => q * k)); h.rotation.z = an;
  return g;
}
export { mat };
