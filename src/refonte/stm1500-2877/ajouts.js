// Unité 2877, hors manuel, d'après ses photos : tige en place avec ses rubans bleus et son tube clair, tôle perforée du treuil.
import * as THREE from 'three';
import * as S from '../../viewer/shapes.js';
import { outilsPose, k } from '../_machines/stm.js';
import { pointTreuil } from '../_machines/stm-mat.js';
import { logoUM, bx, cy, souder, jic, hJic, tXZ, vis } from '../stm-1500/foreuse/outils.js';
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

// Capot avant UM-032-108A, repère du capot relevé (origine à l'axe du tambour) : pan de la fenêtre, puis pan des lettres (page 8.0).
const T0 = [546, 245], A0 = (40.9 * Math.PI) / 180, C0 = Math.cos(A0), Q0 = Math.sin(A0);
const pan = (a, b) => ({ a, L: Math.hypot(b[0] - a[0], b[1] - a[1]), u: Math.atan2(b[1] - a[1], b[0] - a[0]) });
const PANS = [pan([50, 298], [213, 241]), pan([213, 241], [306, 160])];
const F = [32, 130, 178];      // fenêtre : 98 × 356, à 32 mm du bord avant (vue de dessus de la page 8.0)
/** Tôle du pan : contour [x le long du pan, z] posé de h à h + ep mm au-dessus du milieu de la tôle, treuil en place. */
function surPan(pose, p, forme, ep, h, matiere) {
  const o = new THREE.Mesh(new THREE.ExtrudeGeometry(forme, { depth: ep * k, bevelEnabled: false }), matiere), q = new THREE.Group(), g = new THREE.Group();
  o.rotation.x = Math.PI / 2; o.position.y = (h + ep) * k; q.add(o); g.add(q);
  q.position.set(...pointTreuil(pose, [T0[0] + p.a[0] * C0 - p.a[1] * Q0, T0[1] + p.a[0] * Q0 + p.a[1] * C0], false).map((v) => v * k)); q.rotation.z = p.u + A0;
  return g;
}
const contour = (l) => l.map(([a, b]) => new THREE.Vector2(a * k, b * k));
const cadre = (a, b, z) => contour([[a, -z], [b, -z], [b, z], [a, z]]);
/** Ôte du modèle de type les deux pans du capot avant (fenêtre de 42 mm, lettres devant le pli), que panDuCapot() remplace. */
export function sansPans(o) {
  const t = o.children[0], M = new THREE.Matrix4(), v = new THREE.Vector3(), vus = [];
  t.updateWorldMatrix(true, true);
  const inv = new THREE.Matrix4().copy(t.matrixWorld).invert();
  t.traverse((q) => { if (q.userData.partRef !== '2') return; let a = q.parent; while (a && a.userData.partRef !== '25') a = a.parent; if (a) vus.push(q); });
  const dans = (x, y) => PANS.some((p) => { const X = x - p.a[0], Y = y - p.a[1], c = Math.cos(p.u), s = Math.sin(p.u), u = X * c + Y * s, h = Y * c - X * s; return Math.abs(h) < 2.4 && u > -1 && u < p.L + 1; });
  for (const q of vus) q.traverse((m) => {
    if (!m.isMesh) return;
    M.multiplyMatrices(inv, m.matrixWorld);
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(), P = g.attributes.position, garde = [];
    for (let i = 0; i < P.count; i += 3) {
      const ici = [0, 1, 2].every((j) => { v.fromBufferAttribute(P, i + j).applyMatrix4(M); const X = v.x / k - T0[0], Y = v.y / k - T0[1]; return dans(X * C0 + Y * Q0, Y * C0 - X * Q0); });
      if (!ici) garde.push(i, i + 1, i + 2);
    }
    for (const [n, a] of Object.entries(g.attributes)) { const s = a.itemSize, A = new a.array.constructor(garde.length * s); garde.forEach((i, j) => { for (let c = 0; c < s; c++) A[j * s + c] = a.array[i * s + c]; }); g.setAttribute(n, new THREE.BufferAttribute(A, s, a.normalized)); }
    g.clearGroups(); g.computeBoundingBox(); g.computeBoundingSphere(); m.geometry = g;
  });
  return o;
}
/** Deux pans du capot avant : fenêtre du manuel dans le premier, lettres UM derrière le pli (page 8.0, photos 3 et 4). */
export function panDuCapot(pose, matiere) {
  const a = new THREE.Shape(cadre(0, PANS[0].L + 1, 391.5)), b = new THREE.Shape(cadre(-1, PANS[1].L, 391.5)), g = new THREE.Group();
  a.holes.push(new THREE.Path(cadre(...F)));
  for (const P of logoUM(0, 0, 1)) b.holes.push(new THREE.Path(contour(P.map(([x, y]) => [20 + y * 62, -62 + x * 54]))));
  g.add(surPan(pose, PANS[0], a, 4, -2, matiere), surPan(pose, PANS[1], b, 4, -2, matiere));
  return g;
}
/** Tôle perforée rouillée sous le capot avant : on la voit par la fenêtre, et ses trous dentellent les lettres (photos 3 et 4). */
export function tolePerforee(pose, matiere) {
  const g = new THREE.Group();
  const tole = (p, u0, u1, z0) => {
    const f = new THREE.Shape(cadre(u0, u1, z0)); let i = 0;
    for (let z = -z0 + 8; z <= z0 - 8; z += 10.4, i++) for (let u = u0 + 8 + (i % 2) * 6; u <= u1 - 6; u += 12) f.holes.push(new THREE.Path(contour(Array.from({ length: 6 }, (_, j) => [u + 4 * Math.cos((j * Math.PI) / 3), z + 4 * Math.sin((j * Math.PI) / 3)]))));
    g.add(surPan(pose, p, f, 1, -3.4, matiere));
  };
  tole(PANS[0], F[0] - 8, F[1] + 8, F[2] + 8); tole(PANS[1], 14, 88, 74);
  return g;
}
/**
 * Deux plats posés dans la poutre sur toute sa longueur, de la plaque de bout au serre-tiges : dessin du bas de la page 1.3 et
 * photo 5 (le plat −Z est noir de graisse, le plat +Z jaune de rouille, percé près de la table). Coupés sous la table, où ils sont cachés.
 */
export function platsDeLaPoutre(pose, M) {
  const O = outilsPose(pose), g = new THREE.Group(), T = pose.avance;
  for (const [s, m] of [[-1, M.platGras], [1, M.platRouille]]) for (const [a, b] of [[-556, T - 20], [T + 200, 2214]]) {
    const f = new THREE.Shape(contour([[a, s * 80 - 19], [b, s * 80 - 19], [b, s * 80 + 19], [a, s * 80 + 19]]));
    for (const x of s > 0 ? [640, 830, 1020, 2150] : [2150]) if (x > a && x < b) f.holes.push(new THREE.Path(contour(Array.from({ length: 12 }, (_, i) => [x + 6 * Math.cos((i * Math.PI) / 6), s * 80 + 6 * Math.sin((i * Math.PI) / 6)]))));
    const o = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: 0.0095, bevelEnabled: false }), m); o.rotation.x = Math.PI / 2; o.position.y = 0.938; g.add(o);
  }
  g.rotation.z = O.a; g.position.set(...O.m(O.mat([0, 0, 0])));
  return g;
}
let BOIS = null;
/** Planches plus brunes, mouillées et boueuses (photos 1 à 5). */
export function boisMouille(g) {
  g.traverse((o) => { if (o.isMesh && o.material.name === 'planches-place') { BOIS ??= Object.assign(o.material.clone(), { name: 'planches-2877', roughness: 0.55, color: new THREE.Color(0xcbbb98) }); o.material = BOIS; } });
  return g;
}

// Boîte de commande UM-064-1310S (page 1.13.1, détail A) : fermée, à plat sur la tablette grise du flanc −Z ; taille lue sur la vue de
// côté de cette page (213 × 85 mm), profondeur d'après les proportions de la boîte ouverte. Repère du mât, mm.
const BX = [338, 552], BY = [796, 878], BZ = [-506, -336], YR = 838;
const ENTREES = { cordon: [8, -372], garde: [12, -418], vitesse: [12, -466] };
/** Bouts mâles des raccords de la boîte : { cordon, garde, vitesse, console }. */
export const prisesBoite = () => ({ ...Object.fromEntries(Object.entries(ENTREES).map(([n, [t, z]]) => [n, { p: [BX[1] + 2 + hJic(t), YR, z], d: [1, 0, 0] }])), console: { p: [BX[0] - 2 - hJic(12), YR, -420], d: [-1, 0, 0] } });
export function boiteArret() {
  const G = 'grey', [x0, x1] = BX, [y0, y1] = BY, [z0, z1] = BZ;
  return souder(
    bx(x0, x1, y0, y1 - 14, z0, z1, G, 3), bx(x0 - 5, x1 + 5, y1 - 14, y1, z0 - 5, z1 + 5, G, 4),
    [0.25, 0.75].map((f) => { const x = x0 + (x1 - x0) * f; return [bx(x - 12, x + 12, y1 - 34, y1 - 4, z0 - 8, z0 - 4, 'zinc', 1), cy('y', 4, y1 - 32, y1 - 26, x, z0 - 9, 'zinc', 10)]; }),
    cy('x', 4.5, x0 + 12, x1 - 12, y1 - 14, z1 + 7, 'zinc', 12),
    [x0 - 14, x1 + 14].map((x) => [tXZ([[x - 14, -350], [x + 14, -350], [x + 14, -392], [x - 14, -392]], 795, 799, G), vis(0.375, 0.75, 'y', [x, 799, -380])]),
    Object.values(ENTREES).map(([t, z]) => jic(t, 'x', [x1 + 2, YR, z], 'brass')), jic(12, '-x', [x0 - 2, YR, -420], 'brass'));
}
