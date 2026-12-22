// Unité 2877, hors manuel, d'après ses photos : tige en place avec ses rubans bleus et son tube clair, tôle perforée du treuil.
import * as THREE from 'three';
import * as S from '../../viewer/shapes.js';
import { outilsPose, k } from '../_machines/stm.js';
import { pointTreuil } from '../_machines/stm-mat.js';
import { logoUM } from '../stm-1500/foreuse/outils.js';
import { peinture } from '../_machines/peinture.js';

const Y = 1235;
/** Tige dans la broche, du serre-tiges au tube clair ; places relevées au calage de photo-2 et photo-3 (mm, repère du mât). */
export function tigeEnPlace(pose, M) {
  const O = outilsPose(pose), g = new THREE.Group(), P = (x) => O.m(O.mat([x, Y])), R = (a, b, r, m, s = 26) => g.add(S.rod(P(a), P(b), r, m, s));
  const bleu = peinture('ruban-bleu-2877', 'plastic', 0x1f56b8), jaune = peinture('marque-jaune-2877', 'plastic', 0xc79a2c);
  R(-1040, 1990, 0.0222, M.tige); R(1990, 2076, 0.0245, M.tube);
  for (const x of [700, 1155]) R(x, x + 34, 0.0236, jaune);                  // bagues de joint, laiton terni
  R(-560, -245, 0.03, peinture('raccord-jaune-2877', 'rubber', 0xa8842e, null, { roughness: 0.6 }), 30); // raccord jaune devant la tête (photos 2 et 5)
  R(1385, 1432, 0.0238, bleu); R(2016, 2062, 0.026, bleu);
  R(2076, 2440, 0.0345, M.tube, 32); R(2060, 2078, 0.029, M.tube);
  R(2440, 2486, 0.024, M.tube); R(2486, 2514, 0.0135, 'steel', 18);          // tête du tube, accroche du câble
  return g;
}

const A0 = (40.9 * Math.PI) / 180, AN = Math.atan2(-57, 163) + A0, L1 = Math.hypot(163, 57);
/** Pan du capot avant : plaque [x le long du pan, z] posée à h mm au-dessus de la tôle, treuil en place. */
function surPan(pose, forme, ep, h, matiere) {
  const C = Math.cos(A0), Q = Math.sin(A0), o = new THREE.Mesh(new THREE.ExtrudeGeometry(forme, { depth: ep * k, bevelEnabled: false }), matiere === 'fond' ? peinture('fond-lettres-2877', 'rubber', 0x0e0c0a) : matiere);
  o.rotation.x = Math.PI / 2; o.position.y = (h + ep) * k;
  const g = new THREE.Group(), q = new THREE.Group(); q.add(o); g.add(q);
  q.position.set(...pointTreuil(pose, [546 + 50 * C - 298 * Q, 245 + 50 * Q + 298 * C], false).map((v) => v * k)); q.rotation.z = AN;
  return g;
}
const F = [10, 108, 178];      // ouverture de contrôle : 98 × 356 (page 8.0), à 10 mm du pli
const contour = (l) => l.map(([a, b]) => new THREE.Vector2(a * k, b * k));
const cadre = (a, b, z) => contour([[a, -z], [b, -z], [b, z], [a, z]]);
/** Dessus du capot avant UM-032-108A, à l'ouverture du manuel (98 mm) et lettres UM à l'endroit, l'inverse du bâti ne les touche pas. */
export function panDuCapot(pose, matiere) {
  const f = new THREE.Shape(cadre(0.5, L1 - 1, 391.5));
  f.holes.push(new THREE.Path(cadre(...F)));
  for (const P of logoUM(0, 0, 1)) f.holes.push(new THREE.Path(contour(P.map(([a, b]) => [122 + b * 42, -58 + a * 50]))));
  const g = surPan(pose, f, 1.6, 3.2, matiere);
  g.add(surPan(pose, new THREE.Shape(contour([[118, -66], [170, -66], [170, 66], [118, 66]])), 0.6, 2.2, 'fond'));
  return g;
}
/** Tôle perforée rouillée sous l'ouverture de contrôle du câble du capot avant, trous en quinconce (photos 3 et 4). */
export function tolePerforee(pose, matiere) {
  const f = new THREE.Shape(cadre(F[0] - 4, F[1] + 10, F[2] + 10));
  let i = 0;
  for (let z = -F[2] + 6; z <= F[2] - 6; z += 10.4, i++) for (let u = F[0] + 6 + (i % 2) * 6; u <= F[1] - 4; u += 12) f.holes.push(new THREE.Path(contour(Array.from({ length: 6 }, (_, j) => [u + 4 * Math.cos((j * Math.PI) / 3), z + 4 * Math.sin((j * Math.PI) / 3)]))));
  return surPan(pose, f, 0.8, 2.2, matiere);
}
let BOIS = null;
/** Planches plus brunes, mouillées et boueuses (photos 1 à 5). */
export function boisMouille(g) {
  g.traverse((o) => { if (o.isMesh && o.material.name === 'planches-place') { BOIS ??= Object.assign(o.material.clone(), { name: 'planches-2877', roughness: 0.55, color: new THREE.Color(0xcbbb98) }); o.material = BOIS; } });
  return g;
}
