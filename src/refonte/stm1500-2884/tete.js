// Transmission de la tête de l'unité 2884 (repère 2 de P048) : carter coulé aux coins ronds, lettrage venu de fonte (60901).
// Encombrement, axes et boulons de la vue éclatée (page 2.2), comme sur le modèle de type ; seules les formes de fonderie changent.
import * as THREE from 'three';
import { S, k, tXY, tYZ, bx, cy, tu, to, arc, souder, vis } from '../stm-1500/foreuse/outils.js';

const R = 'red', YP = 1270, ZP = -349;
/** Rectangle [z, y] à quatre rayons : bas (−z, +z), haut (+z, −z). */
const coins = (z0, z1, y0, y1, [a, b, c, d]) => [...arc(z0 + a, y0 + a, a, 180, 270, 9), ...arc(z1 - b, y0 + b, b, 270, 360, 9), ...arc(z1 - c, y1 - c, c, 0, 90, 6), ...arc(z0 + d, y1 - d, d, 90, 180, 6)];

/** Pièce coulée d'encombrement [z0, z1] × [y0, y1] × [x0, x1], rayons r aux quatre coins, arêtes des bouts arrondies de b (mm). */
const coule = (z0, z1, y0, y1, r, x0, x1, b) => { const p = coins(z0 + b, z1 - b, y0 + b, y1 - b, r.map((v) => Math.max(1, v - b))).map(([u, v]) => [u * k, v * k]); return S.at(S.extrude(p, (x1 - x0 - 2 * b) * k, R, { bevel: b * k }), [((x0 + x1) / 2) * k, 0, 0], [0, -Math.PI / 2, 0]); };

// Lettres en traits, sur une grille 4 × 6 : segments [x0, y0, x1, y1].
const TRAITS = {
  A: [[0, 0, 2, 6], [2, 6, 4, 0], [0.8, 2.2, 3.2, 2.2]], C: [[4, 5, 3, 6], [3, 6, 1, 6], [1, 6, 0, 5], [0, 5, 0, 1], [0, 1, 1, 0], [1, 0, 3, 0], [3, 0, 4, 1]],
  E: [[0, 0, 0, 6], [0, 6, 4, 6], [0, 3, 3, 3], [0, 0, 4, 0]], F: [[0, 0, 0, 6], [0, 6, 4, 6], [0, 3, 3, 3]],
  G: [[4, 5, 3, 6], [3, 6, 1, 6], [1, 6, 0, 5], [0, 5, 0, 1], [0, 1, 1, 0], [1, 0, 3, 0], [3, 0, 4, 1], [4, 1, 4, 3], [4, 3, 2.4, 3]], I: [[2, 0, 2, 6]],
  K: [[0, 0, 0, 6], [4, 6, 0, 2.6], [1.4, 3.8, 4, 0]], L: [[0, 6, 0, 0], [0, 0, 4, 0]], M: [[0, 0, 0, 6], [0, 6, 2, 2.5], [2, 2.5, 4, 6], [4, 6, 4, 0]],
  N: [[0, 0, 0, 6], [0, 6, 4, 0], [4, 0, 4, 6]], O: [[1, 0, 3, 0], [3, 0, 4, 1], [4, 1, 4, 5], [4, 5, 3, 6], [3, 6, 1, 6], [1, 6, 0, 5], [0, 5, 0, 1], [0, 1, 1, 0]],
  S: [[0, 1, 1, 0], [1, 0, 3, 0], [3, 0, 4, 1], [4, 1, 4, 2], [4, 2, 3, 3], [3, 3, 1, 3], [1, 3, 0, 4], [0, 4, 0, 5], [0, 5, 1, 6], [1, 6, 3, 6], [3, 6, 4, 5]],
  U: [[0, 6, 0, 1], [0, 1, 1, 0], [1, 0, 3, 0], [3, 0, 4, 1], [4, 1, 4, 6]], V: [[0, 6, 2, 0], [2, 0, 4, 6]], Y: [[0, 6, 2, 3], [4, 6, 2, 3], [2, 3, 2, 0]],
};
/** Ligne en relief sur le flanc −Z : la lecture va vers −X. x0 et y0 : début et pied des lettres (mm), h : hauteur. */
function ligne(texte, x0, y0, h, z) {
  const l = [], u = h / 6; let x = x0;
  for (const t of texte) {
    for (const [a, b, c, d] of TRAITS[t] || []) {
      const A = new THREE.Vector3(x - a * u, y0 + b * u, z), B = new THREE.Vector3(x - c * u, y0 + d * u, z), L = A.distanceTo(B), m = S.cyl(1.7 * k, (L + 1) * k, R, { seg: 5 });
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); m.position.copy(A.addScaledVector(B, L / 2).multiplyScalar(k)); l.push(m);
    }
    x -= (t === ' ' ? 3.2 : 5.7) * u;
  }
  return l;
}

export const transmission = () => souder(
  // Corps bas : dessous très arrondi, puis couvercle à lèvre et ses pattes percées.
  coule(-452, -246, 1105, 1400, [58, 58, 14, 14], 20, 236, 7), coule(-458, -240, 1392, 1408, [6, 6, 6, 6], 16, 240, 3), coule(-449, -249, 1400, 1428, [4, 4, 14, 14], 22, 234, 5),
  [36, 218].map((x) => tXY(arc(x, 1410, 15, 0, 360, 18).slice(0, -1), -468, -450, R, [[x, 1410, 5.5]])),
  // Dôme du mécanisme de vitesses, son axe en bout.
  tXY([[72, 1424], ...arc(132, 1452, 46, 178, 95, 7), ...arc(170, 1452, 46, 85, 2, 7), [232, 1424]], -430, -268, R), cy('z', 15, -437, -428, 150, 1458, R, 24), cy('z', 7, -441, -436, 150, 1458, R, 18),
  // Carter de sortie vers le moteur, nervuré.
  coule(-449, -248, 1150, 1444, [34, 34, 22, 22], 236, 372, 6), [262, 300, 338].map((x) => bx(x - 4, x + 4, 1440, 1452, -420, -278, R, 3)), coule(-455, -242, 1144, 1449, [38, 38, 24, 24], 356, 372, 3),
  to('x', [[0, 18], [96, 18], [96, 22], [0, 22]], YP, ZP, R, 44),
  tXY([[-20, 1424], [24, 1424], [24, 1500], [58, 1500], [58, 1424]].map(([a, b]) => [a + 88, b]), -246, -200, R), bx(94, 130, 1428, 1470, -240, -198, R, 3),
  cy('y', 12.5, 1440, 1682, 112, -219, R, 24), S.at(S.ball(0.0275, R), [0.112, 1.705, -0.219]),
  tu('y', 15, 6, 1448, 1455, 304, ZP, 'zinc', 20), cy('y', 13, 1494, 1504, 170, -390, 'zinc', 6), bx(20, 236, 1090, 1112, -412, -286, R, 4),
  [[1190, -438], [1190, -260], [1408, -438], [1408, -260]].map(([y, z]) => vis(0.625, 1.75, 'x', [236, y, z])),
  // Lettrage venu de fonte, au bas du flanc : lu sur 60901 pour la première ligne, lu en partie pour la seconde.
  ligne('FUNK MFG CO', 214, 1197, 15, -453), ligne('COFFEYVILLE KANSAS', 229, 1172, 11.4, -453),
);
