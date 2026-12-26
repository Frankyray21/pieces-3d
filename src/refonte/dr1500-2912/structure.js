// Structure propre à l'unité 2912, d'après ses photos : assise courte à flanc ajouré « DR », frame à montants, vérins de
// tilt courts, pattes d'extension posées au plancher, gousset du kit de poulie, patte à galet du câble.
import { S, THREE, PO, MAT, arrondi, rect, tole, pave, fusion, miroirZ, cylE, loft } from '../dr1500-u/_outils.js';
import { PIVOT } from '../dr1500-u/cotes.js';
import { prise } from '../_commun/raccords.js';
import { POSE, PX, PXR, VERIN, PATTE, pt } from './pose.js';

const { at, group } = S;
const G = 'red';                                   // repeint en gris ou en noir par index.js, pièce par pièce
const soude = (pts, e = 0.007) => S.weld(pts, e, G);
const vec = (a, b) => new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);

/** Contours des lettres D et R évidées dans la tôle (case w × h, coin bas avant en x, y ; se lisent du côté −Z, où x va vers la gauche). */
function lettresDR(x, y, h, w) {
  const e = 0.2, P = (l) => l.map(([u, v]) => [x - u * w, y + v * h]);
  // Pochoir : chaque lettre en deux morceaux séparés par un pont de tôle.
  return [
    P([[0, 0], [e + 0.02, 0], [e + 0.02, 1], [0, 1]]), P([[0.36, 0], [0.7, 0], [1, 0.25], [1, 0.75], [0.7, 1], [0.36, 1], [0.36, 0.8], [0.62, 0.8], [0.76, 0.66], [0.76, 0.34], [0.62, 0.2], [0.36, 0.2]]),
    P([[1.4, 0], [1.62, 0], [1.62, 1], [1.4, 1]]), P([[1.76, 0.42], [1.95, 0.42], [2.16, 0], [2.42, 0], [2.18, 0.46], [2.4, 0.62], [2.4, 0.86], [2.22, 1], [1.76, 1], [1.76, 0.82], [2.1, 0.82], [2.16, 0.76], [2.16, 0.68], [2.1, 0.62], [1.76, 0.62]]),
  ];
}

/** Assise de l'unité : deux longerons ajourés, traverses rondes à tourillons, chapes en caisson des vérins et des pattes. */
export function assise() {
  const g = [], x1 = PX + 0.035, x0 = PXR - 0.09, yh = 0.79, yb = 0.625, zf = 0.352, c = [];
  // Dessus : deux semelles sous le mât (les clamps s'y boulonnent) et trois plats en travers.
  c.push(tole(rect(x0, -0.366, x1, -0.234), 0.019, G, { plan: 'xz', c: yh - 0.0095 }), pave(x0, x1, yh, yh + 0.016, -0.345, -0.234, G));
  // Flanc : triangles en zigzag, « DR » au pochoir, grand triangle, jour arrière.
  const tri = (a, b, d) => arrondi([a, b, d], 0.008, 3);
  const jours = [tri([-0.62, 0.655], [-0.72, 0.655], [-0.62, 0.745]), tri([-0.655, 0.757], [-0.75, 0.757], [-0.75, 0.67]), ...lettresDR(-0.778, 0.672, 0.078, 0.062), tri([-0.96, 0.757], [-1.075, 0.757], [-0.96, 0.66]), arrondi([[-1.36, 0.757], [-1.45, 0.757], [-1.45, 0.70], [-1.38, 0.70]], 0.008, 3)];
  const flanc = arrondi([[x1, yh - 0.019], [x1, 0.70, 0.03], [x1 - 0.12, yb, 0.03], [-1.15, yb, 0.04], [-1.30, 0.66, 0.04], [x0 + 0.03, 0.66, 0.03], [x0, 0.70, 0.02], [x0, yh - 0.019]], 0);
  c.push(tole(flanc, 0.0127, G, { c: -zf, holes: jours }), pave(-1.1, x1 - 0.14, yb - 0.003, yb + 0.0095, -0.395, -0.30, G));
  c.push(soude([[x0 + 0.01, yh - 0.02, -0.361], [x1 - 0.01, yh - 0.02, -0.361]]));
  c.push(tole(arrondi([[x1 - 0.02, yh - 0.019], [x1 - 0.02, 0.70], [-0.6, 0.655, 0.03], [-1.2, 0.655, 0.03], [x0 + 0.02, 0.70], [x0 + 0.02, yh - 0.019]], 0), 0.0127, MAT.noirMat, { c: -0.315 }));
  // Tourillons : flasque en goutte, moyeu, bout d'axe usiné où tournent les bagues de bronze.
  for (const px of [PX, PXR]) {
    const y = PIVOT.y, fl = arrondi([[px - 0.07, yh - 0.02], [px - 0.062, y - 0.01], [px - 0.035, y - 0.058], [px + 0.035, y - 0.058], [px + 0.062, y - 0.01], [px + 0.07, yh - 0.02]], 0.03, 6);
    c.push(tole(fl, 0.022, G, { c: -0.38 }), tole(fl, 0.016, G, { c: -0.235 }), at(S.cyl(0.054, 0.05, G, { axis: 'z', seg: 36 }), [px, y, -0.415]), S.weldRing(0.055, 0.007, G, { axis: 'z', pos: [px, y, -0.392] }));
    c.push(at(S.cyl(PO, 0.16, 'steel', { axis: 'z', seg: 36 }), [px, y, -0.50]));
  }
  // Chapes en caisson : dessus plat, deux joues ; vérin de tilt à l'avant, patte d'extension à l'arrière.
  const caisson = ([x, y], z, lx) => {
    const za = zf - 0.01, zb = z + 0.05;
    c.push(tole(arrondi([[x - lx, -za], [x + lx, -za], [x + lx, -zb], [x - lx, -zb]], 0.012), 0.0127, G, { plan: 'xz', c: 0.742 }));
    c.push(tole(arrondi([[-za, 0.742], [-zb, 0.742], [-zb, 0.60], [-z + 0.0, 0.56, 0.02], [-za, 0.63]], 0.006), 0.0127, G, { plan: 'zy', c: x + lx - 0.007 }));
    const j = arrondi([[x - lx, 0.74], [x - lx, 0.66], [x - 0.04, y - 0.036, 0.034], [x + 0.036, y - 0.036, 0.034], [x + lx, 0.62], [x + lx, 0.74]], 0, 6);
    for (const d of [-0.044, 0.044]) c.push(tole(j, 0.0127, G, { c: -z + d, holes: [[x, y, 0.0165]] }));
    c.push(soude([[x - lx, 0.735, -zf - 0.008], [x + lx, 0.735, -zf - 0.008]]));
  };
  caisson(VERIN.haut, VERIN.z, 0.075); caisson(PATTE.haut, PATTE.zh, 0.075);
  const cote = fusion(...c);
  g.push(cote, miroirZ(cote.clone()));
  // Traverses : axes ronds, barre trouée et taquet sous l'axe arrière (dessous-glissiere), plats du dessus.
  for (const px of [PX, PXR]) g.push(cylE([px, PIVOT.y, -0.40], [px, PIVOT.y, 0.40], 0.031, G, 30));
  g.push(tole(rect(-0.085, 0.595, 0.085, 0.652, 0.008), 0.012, G, { plan: 'zy', c: PXR - 0.028, holes: [-0.06, -0.036, -0.012, 0.012, 0.036, 0.06].map((z) => [z, 0.614, 0.0068]) }));
  for (const x of [x0 + 0.05, -0.95, x1 - 0.06]) g.push(pave(x - 0.045, x + 0.045, yh - 0.019, yh, -0.24, 0.24, G));
  for (const z of [-0.10, 0.10]) g.push(tole(arrondi([[PXR - 0.06, yh - 0.019], [PXR - 0.05, 0.69], [PXR + 0.05, 0.69], [PXR + 0.06, yh - 0.019]], 0.01), 0.014, G, { c: z }));
  // Chape du vérin de déplacement du mât.
  for (const s of [-1, 1]) g.push(tole(arrondi([[-1.08, yh - 0.019], [-1.06, 0.70, 0.02], [-1.0, 0.70, 0.02], [-0.97, yh - 0.019]], 0), 0.014, G, { c: s * 0.036, holes: [[-1.03, 0.717, 0.013]] }));
  return fusion(...g);
}

/** Frame skud raccourci au droit de l'assise : patins, montants à goussets des split-blocs, traverses du treuil. */
export function frame() {
  const c = [], g = [], x0 = 0.02, x1 = -1.86, zi = 0.365, zo = 0.62, h = 0.095, Y = POSE.pivotY;
  const sec = (x, yb) => [[x, yb, -zi], [x, yb, -zo + 0.01], [x, Math.max(yb, 0.022), -zo], [x, Math.max(yb + 0.002, 0.034), -zo], [x, h, -zo + 0.052], [x, h, -zi]];
  c.push(loft([sec(x0, h - 0.028), sec(x0 - 0.15, 0), sec(x1 + 0.15, 0), sec(x1, h - 0.028)], G));
  c.push(pave(-1.08, -0.86, 0.012, 0.074, -zi + 0.004, -zo - 0.0025, G), pave(-1.07, -0.87, 0.019, 0.067, -zi + 0.0055, -zo - 0.0035, MAT.noirMat));
  // Flanc : pied large à l'avant, berceau bas au droit du treuil, montant arrière à gousset.
  const fl = arrondi([[-0.30, h - 0.005], [-0.30, Y - 0.06, 0.02], [-0.50, Y - 0.06, 0.02], [-0.515, 0.40, 0.05], [-0.60, 0.20, 0.09], [-0.72, 0.14, 0.05], [-1.36, 0.14, 0.05], [-1.44, 0.22, 0.05], [-1.455, Y - 0.06, 0.02], [-1.64, Y - 0.06, 0.02], [-1.66, 0.36, 0.05], [-1.78, 0.13, 0.03], [-1.78, h - 0.005]], 0, 7);
  c.push(tole(fl, 0.0127, G, { c: -0.385, holes: [[-1.60, 0.30, 0.012], [-1.52, 0.44, 0.010], [-0.44, 0.44, 0.010]] }), soude([[-0.31, h + 0.002, -0.393], [-1.77, h + 0.002, -0.393]], 0.009));
  for (const px of [PX, PXR]) {
    const top = Y - 0.047, av = px === PX;
    const gous = (y1, z = 0.578) => arrondi([[-0.39, h], [-z, h], [-z, h + 0.03], [-0.555, y1], [-0.39, y1]], 0.004);
    for (const [d, y1] of [[0.05, top], [-0.05, top], [-0.135 * (av ? 1 : -1), top - 0.12]]) c.push(tole(gous(y1), 0.0127, G, { plan: 'zy', c: px + d, holes: av ? [rect(-0.50, 0.16, -0.43, 0.27, 0.02), rect(-0.50, 0.32, -0.43, 0.43, 0.02)] : [rect(-0.44, 0.25, -0.425, 0.275)] }));
    c.push(pave(px - 0.058, px + 0.058, top - 0.012, top, -0.39, -0.56, G));
    // Split-bloc boulonné, bout de tourillon visible ; à l'arrière le demi-palier du haut est ôté : le tourillon est levé.
    const bas = [[-0.052, -0.045], [0.052, -0.045], [0.052, -0.0012], ...Array.from({ length: 13 }, (_, i) => { const q = (-i / 12) * Math.PI; return [Math.cos(q) * 0.0364, Math.sin(q) * 0.0364 - 0.0012]; }), [-0.052, -0.0012]];
    const haut = bas.map(([a, b]) => [a, -b]).reverse();
    for (const p of av ? [bas, haut] : [bas]) { const m = S.extrude(arrondi(p, 0), 0.072, G); m.position.set(px, Y, -PIVOT.z); c.push(m); }
    if (av) c.push(S.boltSet([-1, 1].flatMap((a) => [-1, 1].map((b) => [px + a * 0.043, Y + 0.045, -PIVOT.z + b * 0.022])), 0.0127, 0.03, MAT.zincJaune));
  }
  // Chape basse du vérin de tilt.
  const [vx, vy] = VERIN.bas;
  for (const d of [-0.036, 0.036]) c.push(tole(arrondi([[vx + 0.1, h - 0.004], [vx + 0.025, vy + 0.03, 0.02], [vx - 0.03, vy + 0.032, 0.02], [vx - 0.1, h - 0.004]], 0), 0.0127, G, { c: -VERIN.z + d, holes: [[vx, vy, 0.0165]] }));
  const cote = fusion(...c);
  g.push(cote, miroirZ(cote.clone()));
  // Traverses : deux poutres basses sous le treuil, une marche à l'arrière, panneau avant ajouré.
  // Poutres du treuil : deux rangs superposés à jour, calés aux bouts (dessous-glissiere).
  for (const x of [-0.79, -1.47]) {
    const h2 = 0.0805 + POSE.treuil;
    g.push(pave(x - 0.05, x + 0.05, 0, 0.085, -0.37, 0.37, G), pave(x - 0.05, x + 0.05, h2 - 0.085, h2, -0.37, 0.37, G));
    for (const z of [-0.32, 0.32]) g.push(pave(x - 0.04, x + 0.04, 0.085, h2 - 0.085, z - 0.03, z + 0.03, G));
  }
  g.push(pave(-1.76, -1.62, 0.0, 0.085, -0.37, 0.37, G), pave(-1.70, -1.58, 0.085, 0.10, -0.37, 0.37, G));
  g.push(tole(arrondi([[-0.379, h], [-0.26, h], [-0.26, 0.24, 0.03], [0.26, 0.24, 0.03], [0.26, h], [0.379, h], [0.379, 0.50], [0.22, 0.50, 0.02], [0.17, 0.45, 0.03], [-0.17, 0.45, 0.03], [-0.22, 0.50, 0.02], [-0.379, 0.50]], 0), 0.0127, G, { plan: 'zy', c: -0.315 }));
  return fusion(...g);
}

/** Bout haut du vérin de tilt, le mât basculé. */
export const hautVerin = (s) => pt('assise', [...VERIN.haut, s * VERIN.z]);
/** Vérin de tilt de l'unité : court, fût gris, tige sortie de 13 cm. Orifices vers l'intérieur, bouchonnés par leurs raccords. */
export function verin(s) {
  const a = [...VERIN.bas, s * VERIN.z], b = hautVerin(s), L = vec(a, b).length(), g = [], F = 'grey', f = L - 0.19;
  g.push(at(S.ring(0.034, 0.0165, 0.056, F, { axis: 'z', seg: 32 }), [0, 0, 0]), at(S.ring(0.034, 0.0165, 0.066, 'steel', { axis: 'z', seg: 32 }), [L, 0, 0]));
  g.push(cylE([0.028, 0, 0], [f, 0, 0], 0.044, F, 40), cylE([f - 0.035, 0, 0], [f, 0, 0], 0.049, F, 40), cylE([f, 0, 0], [f + 0.012, 0, 0], 0.033, 'black', 32), cylE([f, 0, 0], [L - 0.028, 0, 0], 0.0222, 'chrome', 28), S.weldRing(0.044, 0.007, F, { axis: 'x', pos: [0.03, 0, 0] }));
  g.push(S.box(0.07, 0.045, 0.04, F, { r: 0.004, pos: [0.085, -0.058, 0] }));
  // Tube d'acier du bloc de valve au haut du fût.
  g.push(S.tube([[0.12, -0.062, 0], [0.15, -0.064, 0], [f - 0.09, -0.062, 0], [f - 0.03, -0.062, 0], [f - 0.018, -0.052, 0], [f - 0.018, -0.044, 0]], 0.0048, 'zinc', { seg: 30, ends: 'none', radial: 8, tension: 0.2 }), at(S.cyl(0.0095, 0.016, 'zinc', { seg: 6 }), [f - 0.018, -0.054, 0]), at(S.cyl(0.0095, 0.016, 'zinc', { axis: 'x', seg: 6 }), [0.126, -0.062, 0]));
  return at(group(fusion(...g)), a, [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])]);
}
/** Les deux orifices du bloc du vérin de tilt, sur sa face tournée vers le treuil (la photo montre les boyaux de ce côté). */
export function orificeVerin(s, j) {
  const a = [...VERIN.bas, s * VERIN.z], b = hautVerin(s), t = Math.atan2(b[1] - a[1], b[0] - a[0]), u = 0.067 + j * 0.036, v = -0.058;
  return prise([a[0] + u * Math.cos(t) - v * Math.sin(t), a[1] + u * Math.sin(t) + v * Math.cos(t), a[2] - s * 0.02], [0, 0, -s]);
}
/** Axe du pied du vérin. */
export const axeVerin = (s) => at(fusion(S.cyl(0.0159, 0.105, 'steel', { axis: 'z', seg: 28 }), at(S.cyl(0.021, 0.007, 'steel', { axis: 'z', seg: 24 }), [0, 0, s * 0.054]), at(S.cyl(0.003, 0.05, 'zinc', { axis: 'y', seg: 8 }), [0, 0, s * -0.048])), [...VERIN.bas, s * VERIN.z]);

/** Patte d'extension en service : tube rouge du haut, tube coulissant à trous, broche, chape et semelle au plancher. */
export function patte(s) {
  const a = [...PATTE.bas, s * PATTE.zb], b = pt('assise', [...PATTE.haut, s * PATTE.zh]), d = vec(a, b), L = d.length(), g = [], U = MAT.acierDoux;
  for (const [x, k] of [[0, 1], [L, -1]]) for (const z of [-0.0165, 0.0165]) g.push(tole(arrondi([[x - k * 0.024, -0.024], [x + k * 0.075, -0.024], [x + k * 0.075, 0.024], [x - k * 0.024, 0.024]], 0.02), 0.011, k > 0 ? U : G, { c: z, holes: [[x, 0, 0.0125]] }));
  g.push(cylE([0.066, 0, 0], [0.082, 0, 0], 0.03, U, 28), cylE([L - 0.082, 0, 0], [L - 0.066, 0, 0], 0.031, G, 28));
  g.push(cylE([0.075, 0, 0], [L * 0.55, 0, 0], 0.0215, U, 32), cylE([L * 0.5, 0, 0], [L - 0.075, 0, 0], 0.0285, G, 32), cylE([L * 0.5, 0, 0], [L * 0.5 + 0.035, 0, 0], 0.032, G, 32));
  for (let i = 0; i < 3; i++) g.push(at(S.cyl(0.0065, 0.0438, 'black', { axis: 'z', seg: 14 }), [0.16 + i * 0.09, 0, 0]));
  g.push(S.box(0.05, 0.05, 0.03, G, { r: 0.003, pos: [L * 0.63, 0, s * 0.03] }), at(S.bolt(0.022, 0.03, 'zinc', { axis: s > 0 ? 'z' : '-z' }), [L * 0.63, 0, s * 0.045]));
  const o = group(fusion(...g)), X = d.clone().normalize(), Y = new THREE.Vector3(0, 0, 1).cross(X).normalize();
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, X.clone().cross(Y))); o.position.set(...a);
  // Axes des deux chapes et semelle MA à deux oreilles, posée à plat sur les planches.
  const [x, y, z] = a, pied = fusion(tole(arrondi([[x - 0.11, z - 0.085], [x + 0.11, z - 0.085], [x + 0.11, z + 0.085], [x - 0.11, z + 0.085]], 0.02), 0.0127, U, { plan: 'xz', c: 0.0065 }), tole(arrondi([[x - 0.035, 0.012], [x - 0.026, y + 0.022], [x + 0.026, y + 0.022], [x + 0.035, 0.012]], 0.018), 0.0195, U, { c: z, holes: [[x, y, 0.0125]] }), at(S.cyl(0.012, 0.075, 'steel', { axis: 'z', seg: 18 }), a), at(S.cyl(0.012, 0.115, 'steel', { axis: 'z', seg: 18 }), b), at(S.cyl(0.019, 0.006, 'steel', { axis: 'z', seg: 18 }), [b[0], b[1], b[2] + s * 0.058]));
  return group(o, pied);
}

/** Gousset qui porte le kit de poulie au-delà du bout du mât (vue-ensemble) : bloc, tôle en éventail, deux barres. */
export function gousset() {
  const x = -3.68, k = x - POSE.kit, g = [];
  g.push(S.box(0.07, 0.10, 0.12, G, { r: 0.006, pos: [x - 0.04, 0.90, 0] }), at(S.bolt(0.019, 0.02, MAT.zincJaune, { axis: '-z' }), [x - 0.04, 0.905, -0.06]));
  for (const z of [-0.045, 0.045]) g.push(tole(arrondi([[x - 0.06, 0.855], [x - 0.06, 0.95], [x - 0.12, 0.985], [k + 0.006, 1.15], [k + 0.006, 0.80], [x - 0.12, 0.85]], 0.004), 0.0095, G, { c: z }));
  for (const y of [0.84, 0.97]) g.push(cylE([x - 0.01, y, -0.075], [k + 0.004, y, -0.075], 0.0075, 'steel', 14));
  return fusion(...g);
}

export const GALET = { x: -3.235, y: 1.325, z: -0.17, r: 0.036 };
/** Patte à galet du câble, boulonnée au flanc du mât près du bout arrière : tôle en U marquée « DR », galet d'acier. */
export function patteGalet() {
  const { x, y, z, r } = GALET, g = [], y0 = 1.057, contour = arrondi([[x - 0.055, y0], [x + 0.055, y0], [x + 0.055, y - 0.02], [x + 0.04, y + 0.045, 0.045], [x - 0.04, y + 0.045, 0.045], [x - 0.055, y - 0.02]], 0, 6);
  for (const d of [-0.022, 0.022]) g.push(tole(contour, 0.0063, G, { c: z + d, holes: d < 0 ? [[x, y, 0.0085], ...lettresDR(x + 0.036, y0 + 0.095, 0.036, 0.028)] : [[x, y, 0.0085]] }));
  g.push(pave(x - 0.057, x - 0.051, y0, y - 0.03, z - 0.022, z + 0.022, G), pave(x - 0.075, x + 0.075, y0 - 0.0045, y0 + 0.008, z - 0.045, z + 0.04, G));
  g.push(at(S.lathe([[0.0085, -0.017], [0.05, -0.017], [0.05, -0.013], [r, -0.004], [r, 0.004], [0.05, 0.013], [0.05, 0.017], [0.0085, 0.017]], 'steel', { axis: 'z', seg: 40 }), [x, y, z]), at(S.cyl(0.0082, 0.07, 'steel', { axis: 'z', seg: 18 }), [x, y, z]));
  for (const d of [-0.06, 0.06]) g.push(at(S.bolt(0.0095, 0.012, MAT.zincJaune, { washer: true }), [x + d, y0 + 0.008, z - 0.01]));
  return fusion(...g);
}

/** Tête de levage pendue au câble (vue-ensemble, dessous-glissiere) : corps d'acier, bagues, sortie d'eau de côté, crochet. */
export function teteLevage() {
  const g = [S.lathe([[0, 0.10], [0.019, 0.10], [0.022, 0.13], [0.022, 0.17], [0.03, 0.19], [0.03, 0.262], [0.033, 0.27], [0.033, 0.30], [0.031, 0.305], [0.031, 0.50], [0.034, 0.508], [0.034, 0.535], [0.028, 0.545], [0.028, 0.60], [0.02, 0.61], [0.02, 0.635], [0.024, 0.64], [0.024, 0.665], [0.012, 0.675], [0, 0.675]], MAT.acierDoux, { seg: 36 })];
  for (const y of [0.205, 0.217, 0.229]) g.push(at(S.torus(0.0302, 0.002, 'black'), [0, y, 0]));
  g.push(S.ring(0.0312, 0.02, 0.014, 'blue', { pos: [0, 0.248, 0], seg: 36 }));
  for (const s of [-1, 1]) g.push(tole(arrondi([[-0.016, 0.02], [0.016, 0.02], [0.018, 0.12], [-0.018, 0.12]], 0.012), 0.008, 'darkSteel', { c: s * 0.012, holes: [[0, 0.045, 0.006]] }));
  g.push(at(S.cyl(0.0058, 0.04, 'steel', { axis: 'z', seg: 14 }), [0, 0.045, 0]), S.lathe([[0, 0], [0.011, 0.003], [0.013, 0.02], [0.009, 0.05], [0, 0.05]], 'darkSteel', { seg: 20 }));
  g.push(at(S.cyl(0.0125, 0.05, 'steel', { axis: 'x', seg: 20 }), [0.05, 0.47, 0]), at(S.cyl(0.018, 0.022, 'zinc', { axis: 'x', seg: 6 }), [0.07, 0.47, 0]), at(S.ring(0.016, 0.009, 0.02, 'zinc', { axis: 'x', seg: 24 }), [0.09, 0.47, 0]));
  return fusion(...g);
}

/** Compléments du mât lus sur les photos : fond en tôle brune (dessous-glissiere), lumières du flanc, graisse noire des rainures. */
export function matUnite({ brun, gras }) {
  const g = [pave(-3.64, -0.27, 0.7885, 0.7945, -0.132, 0.132, brun)], n = 260, x0 = -3.6, x1 = -0.1;
  for (const s of [-1, 1]) {
    for (const x of [-0.34, -0.82, -1.44, -1.94, -2.55]) { const m = S.extrude(rect(x - 0.032, 0.922, x + 0.032, 0.944, 0.008), 0.0012, MAT.noirMat); m.position.z = s * 0.2076; g.push(m); }
    // Cordon de graisse et de boue dans la rainure du bas et sous la semelle du haut : largeur inégale, interrompu.
    for (const [y, h, d] of [[0.829, 0.024, 1], [1.016, 0.016, -1]]) {
      const large = (x) => h * Math.max(0, 0.34 + 0.22 * Math.sin(x * 2.3 + s) + 0.13 * Math.sin(x * 8.3 + d) + 0.14 * Math.sin(x * 37 + 2 * s) * Math.sin(x * 5.1) + 0.09 * Math.sin(x * 83 + d));
      let haut = [], bas = [];
      const finir = () => { if (haut.length > 2) { const m = S.extrude([...bas, ...haut.reverse()], 0.0012, gras); m.position.z = s * 0.1988; g.push(m); } haut = []; bas = []; };
      for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, l = large(x); if (l < 0.002 || i === n) finir(); else { bas.push([x, y]); haut.push([x, y + d * l]); } }
    }
  }
  return g;
}
