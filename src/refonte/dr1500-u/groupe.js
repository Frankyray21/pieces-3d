// Groupe hydraulique (p. 7) et ses panneaux (p. 8). Repère local : origine au sol, au centre ; +X = bout de la prise et du
// moteur (« côté plug »), −X = bout des passe-cloisons (« côté bulkhead »), +Z = refroidisseurs, −Z = boîte électrique.
// Encombrement calé sur les deux dessins : 2,10 × 1,14 × 1,17 m (le châssis d'un moteur 444TC de 125 HP).
import { S, THREE, MAT, retrait, arrondi, rect, cercle, oblong, tole, pave, tubeCarre, pliage, fusion, visCreuse, copie, cylE, coude, instances, pose, loft, boulon, jonc, traversee } from './_outils.js';
import { R12, R34, R1, embout, prise } from './boyaux.js';

const { at, group } = S;
const R = 'red', T = 0.04;
const X1 = 1.0, XM = -0.13, X0 = -1.0, W = 0.55, HT = 1.12;
const tx = (pts, m, y = 0, z = 0, seg = 48) => at(S.lathe(pts[0][0] > 0 ? [...pts, pts[0]] : pts, m, { axis: 'x', seg }), [0, y, z]);
const tzz = (pts, m, x, y, z, seg = 40) => at(S.lathe(pts[0][0] > 0 ? [...pts, pts[0]] : pts, m, { axis: 'z', seg }), [x, y, z]);
const vx = (o, s, p) => at(group(o), p, [0, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2]);
const vz = (o, s, p) => at(group(o), p, [s > 0 ? Math.PI / 2 : -Math.PI / 2, 0, 0]);
/** Trous d'une tôle perforée : pastilles sombres des deux côtés (plan u, v selon M). */
export function perfore(u0, u1, v0, v1, pas, r, M, e = 0.0034, garde = () => true) {
  const mx = []; let k = 0;
  for (let v = v0; v <= v1 + 1e-9; v += pas * 0.866, k++) for (let u = u0 + (k % 2 ? pas / 2 : 0); u <= u1 + 1e-9; u += pas) if (garde(u, v)) mx.push(M.clone().multiply(pose(u, v, 0)));
  return instances(new THREE.CylinderGeometry(r, r, e, 8).rotateX(Math.PI / 2), MAT.noirMat, mx);
}

/**
 * Prises où arrivent les boyaux (repère du groupe) : centre de la face extérieure de la plaque des passe-cloisons, six
 * sorties de la valve en haut, deux conduites de la pompe hydrostatique et retour de drain en bas ; `plug` = fiche.
 */
const EP_HAUT = 0.0065, EP_BAS = 0.0095, XP = X0 + 0.012, XH = XP - EP_HAUT / 2, XB = XP - EP_BAS / 2;
export const PRISES = {
  valve: [0.86, 0.76].flatMap((y) => [0.455, 0.375, 0.295].map((z) => [XH, y, z])),
  A: [XB, 0.475, 0.415], B: [XB, 0.375, 0.415], drain: [XB, 0.285, 0.415], plug: [1.075, 0.9, -0.385],
};

function chassis() {
  const g = [], Y = HT - T / 2, t = (a, b, w = T, h = T) => g.push(tubeCarre(a, b, w, h, R));
  // Traîneaux à fond en bateau, passages de fourches, traverses.
  for (const s of [-1, 1]) {
    const sec = (x, yb) => [[x, yb, s * 0.33], [x, yb, s * 0.54], [x, Math.max(yb, 0.045), s * 0.57], [x, 0.11, s * 0.57], [x, 0.11, s * 0.33]];
    g.push(loft([sec(1.05, 0.075), sec(0.95, 0), sec(-0.95, 0), sec(-1.05, 0.075)], R));
    for (const x of [-0.45, 0.45]) g.push(pave(x - 0.1, x + 0.1, 0.02, 0.085, s * 0.5, s * 0.5735, R), pave(x - 0.092, x + 0.092, 0.027, 0.078, s * 0.5, s * 0.5745, MAT.noirMat));
    // Montants, lisses, oreilles de levage.
    for (const x of [X1, XM, X0]) t([x, 0.11, s * W], [x, HT - T, s * W]);
    t([X0 - T / 2, Y, s * W], [X1 + T / 2, Y, s * W]);
    g.push(tole(arrondi([[X1 + 0.02, 0.11], [X1 + 0.08, 0.135, 0.02], [X1 + 0.085, 0.185, 0.02], [X1 + 0.02, 0.21], [X1 - 0.07, 0.13], [X1 - 0.07, 0.11]], 0.004), 0.0127, R, { c: s * (W + 0.026), holes: [[X1 + 0.055, 0.162, 0.013]] }));
    g.push(tole(arrondi([[X0 - 0.02, HT - 0.1], [X0 - 0.075, HT - 0.055, 0.02], [X0 - 0.08, HT - 0.005, 0.02], [X0 + 0.06, HT - 0.02], [X0 + 0.02, HT - 0.1]], 0.004), 0.0127, R, { c: s * (W + 0.026), holes: [[X0 - 0.05, HT - 0.035, 0.013]] }));
    g.push(tole(arrondi([[X0 - 0.02, 0.11], [X0 - 0.075, 0.135, 0.02], [X0 - 0.08, 0.185, 0.02], [X0 + 0.02, 0.22], [X0 + 0.05, 0.11]], 0.004), 0.0127, R, { c: s * (W + 0.026), holes: [[X0 - 0.05, 0.162, 0.013]] }));
  }
  t([0.43, 0.11, W], [0.43, HT - T, W]);
  for (const x of [X1, X0]) t([x, Y, -W], [x, Y, W]);
  t([X0, 0.6, -W], [X0, 0.6, W]);
  for (const x of [X1 - 0.02, 0.45, 0.18, -0.2, -0.62, X0 + 0.02]) g.push(pave(x - 0.02, x + 0.02, 0.07, 0.11, -0.345, 0.345, R));
  // Joints de rive en caoutchouc noir sur les trois cadres (p. 7) : posés sur la traverse, sous la tôle des capots, ils
  // suivent l'arrondi et finissent noyés dans les lisses. Ce ne sont pas des boyaux.
  t([XM, Y, -W], [XM, Y, W]);
  const yj = 1.1395, zj = 0.5005, Rj = 0.0545, arc = (x, s) => [0, 14, 28, 42, 56, 68].map((d) => { const a = (d * Math.PI) / 180; return [x, yj - Rj + Math.cos(a) * Rj, s * (zj + Math.sin(a) * Rj)]; });
  for (const x of [X1, XM, X0]) g.push(jonc([...arc(x, -1).reverse(), [x, yj, -0.25], [x, yj, 0], [x, yj, 0.25], ...arc(x, 1)], 0.018, 'rubber', { radial: 12 }));
  // Dessous du moteur et des pompes ; cadre de la boîte électrique ; rails du réservoir.
  // Berceau du moteur : la tôle percée pose sur les traverses et sur les deux longerons, soudée à leurs rives.
  g.push(tole(rect(0.14, -0.375, 0.86, 0.375, 0.01), 0.0127, R, { plan: 'xz', c: 0.1163, holes: [[0.34, -0.17, 0.011], [0.34, 0.26, 0.011], [0.72, -0.17, 0.011], [0.72, 0.26, 0.011]] }));
  for (const s of [-1, 1]) g.push(S.weld([[0.15, 0.1115, s * 0.377], [0.85, 0.1115, s * 0.377]], 0.009, MAT.cordon));
  // Lisse basse du cadre du boîtier électrique (p. 7) : ses montants y tiennent, elle repose sur le berceau et la traverse.
  t([0.16, 0.139, -0.265], [X1, 0.139, -0.265], T, 0.034);
  for (const x of [0.18, X1]) for (const d of [-1, 1]) g.push(S.weld([[x - 0.02, 0.157, -0.265 + d * 0.021], [x + 0.02, 0.157, -0.265 + d * 0.021]], 0.007, MAT.cordon));
  // Pied des montants sur les longerons.
  for (const s of [-1, 1]) for (const x of [X1, XM, X0, ...(s > 0 ? [0.43] : [])]) for (const d of [-1, 1]) g.push(S.weld([[x + d * 0.021, 0.112, s * (W - 0.019)], [x + d * 0.021, 0.112, s * (W + 0.019)]], 0.008, MAT.cordon), ...(d < 0 ? [S.weld([[x - 0.02, 0.112, s * (W - 0.0215)], [x + 0.02, 0.112, s * (W - 0.0215)]], 0.008, MAT.cordon)] : []));
  t([X1 - 0.02, 0.56, -0.265], [XM, 0.56, -0.265]); t([X1, 0.56, -W], [X1, 0.56, -0.245]); t([XM, 0.56, -W], [XM, 0.56, 0.0]);
  for (const x of [X1 - 0.0, 0.18]) t([x, 0.15, -0.265], [x, HT - T, -0.265]);
  t([X1, Y, -0.265], [XM - 0.02, Y, -0.265]);
  t([XM - 0.05, 0.62, -W + 0.02], [X0 + 0.02, 0.62, -W + 0.02]); t([XM - 0.05, 0.62, 0.13], [X0 + 0.02, 0.62, 0.13]); t([XM, 0.62, -W], [XM, 0.62, W]);
  t([XM, Y, 0.2], [X0, Y, 0.2], T, 0.03);
  // Plaque des passe-cloisons, à trous, et plaque basse à quatre bossages.
  const P = PRISES;
  g.push(tole(rect(0.195, 0.64, 0.53, 1.06, 0.01), EP_HAUT, MAT.plaqueGroupe, { plan: 'zy', c: XP, holes: [...P.valve.map(([, y, z]) => [z, y, 0.0125]), ...[0.455, 0.375, 0.295].map((z) => [z, 0.945, 0.0125]), [0.255, 0.7, 0.006], [0.49, 0.7, 0.006]] }));
  // Dedans sombre du groupe, vu par les trous libres de la plaque et par l'éclair découpé des deux bouts.
  g.push(pave(XP + 0.012, XP + 0.0135, 0.92, 0.97, 0.27, 0.48, MAT.noirMat), pave(XP + 0.012, XP + 0.0135, 0.688, 0.712, 0.24, 0.505, MAT.noirMat));
  g.push(pave(X0 - 0.014, X0 - 0.0125, 0.73, 0.98, -0.27, -0.13, MAT.noirMat), pave(X1 + 0.0125, X1 + 0.014, 0.67, 0.92, -0.045, 0.09, MAT.noirMat), pave(X1 - 0.046, X1 - 0.0445, 0.77, 1.02, -0.292, -0.225, MAT.noirMat));
  // Plaque vissée : deux trous de vis au dessin (p. 7), en bas ; les deux du haut sont supposés.
  for (const [z, y] of [[0.255, 0.7], [0.49, 0.7], [0.348, 1.022], [0.49, 1.022]]) g.push(at(S.bolt(0.0095, 0.02, 'zinc', { axis: '-x', washer: true }), [XH, y, z]));
  g.push(tole(rect(0.33, 0.2, 0.53, 0.55, 0.01), EP_BAS, MAT.plaqueGroupe, { plan: 'zy', c: XP, holes: [[P.A[2], P.A[1], 0.021], [P.B[2], P.B[1], 0.021], [P.drain[2], P.drain[1], 0.014]] }));
  // Tôle support du petit refroidisseur et fenêtre du dessous.
  g.push(tole(rect(X1 - 0.32, 0.16, X1 - 0.02, 0.5, 0.01), 0.004, R, { c: W - 0.03, holes: [rect(X1 - 0.29, 0.2, X1 - 0.06, 0.45, 0.01)] }));
  return fusion(...g);
}
/** Refroidisseur : faisceau d'ailettes, collecteurs, cadre et ventilateurs à grille (axe Z). */
function refroidisseur(w, h, nv, ep = 0.05) {
  const g = [], rv = Math.min(w, h / nv) * 0.44, inst = [];
  g.push(S.box(w, h, ep, 'black', { r: 0.003 }));
  for (let y = -h / 2 + 0.01; y < h / 2 - 0.006; y += 0.0085) inst.push(pose(0, y, ep / 2 + 0.0006));
  const ail = instances(new THREE.BoxGeometry(w - 0.02, 0.0022, 0.003), 'castAlu', inst);
  for (let i = 0; i < nv; i++) {
    const y = h / 2 - (h / nv) * (i + 0.5), z = -ep / 2;
    g.push(at(S.lathe([[rv, -0.05], [rv + 0.006, -0.05], [rv + 0.006, 0], [rv + 0.014, 0.004], [rv, 0.004], [rv, -0.05]], 'black', { axis: 'z', seg: 44 }), [0, y, z]));
    g.push(at(S.cyl(rv, 0.002, MAT.noirMat, { axis: 'z', seg: 40 }), [0, y, z - 0.012]));
    for (let k = 1; k <= 7; k++) g.push(at(S.torus(rv * (0.28 + 0.1 * k), 0.0013, 'black', { axis: 'z' }), [0, y, z - 0.052]));
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.push(S.rod([Math.cos(a) * rv * 0.3, y + Math.sin(a) * rv * 0.3, z - 0.053], [Math.cos(a) * rv, y + Math.sin(a) * rv, z - 0.05], 0.0018, 'black', 6)); }
    for (let k = 0; k < 7; k++) { const a = k * 0.8976; g.push(at(S.box(rv * 0.62, 0.05, 0.003, 'charcoal'), [Math.cos(a) * rv * 0.62, y + Math.sin(a) * rv * 0.62, z - 0.03], [0.5, 0, a])); }
    g.push(at(S.cyl(rv * 0.32, 0.045, 'black', { axis: 'z', seg: 28 }), [0, y, z - 0.034]), at(S.cyl(rv * 0.2, 0.004, 'zinc', { axis: 'z', seg: 24 }), [0, y, z - 0.058]));
  }
  return group(fusion(...g), ail);
}
/** Pompe à pistons à plateau : bride SAE, corps, bloc d'orifices, commande ; axe X, arbre vers +X, face à x = 0. */
function pompePistons(L, r, variante) {
  const g = [], B = 'gunmetal', sect = (x, q, h = 1) => Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * 2 * Math.PI, k = 1 / Math.pow(Math.abs(Math.cos(a)) ** 3.2 + Math.abs(Math.sin(a)) ** 3.2, 1 / 3.2); return [x, Math.sin(a) * q * k * h, Math.cos(a) * q * k]; });
  g.push(tole(arrondi([[-r * 1.15, -r * 0.55], [-r * 0.55, -r * 1.15], [r * 0.55, -r * 1.15], [r * 1.15, -r * 0.55], [r * 1.15, r * 0.55], [r * 0.55, r * 1.15], [-r * 0.55, r * 1.15], [-r * 1.15, r * 0.55]], 0.014), 0.024, B, { plan: 'zy', c: -0.012 }));
  g.push(loft([sect(-0.02, r * 0.86), sect(-L * 0.35, r * 0.95), sect(-L * 0.68, r * 0.97), sect(-L * 0.72, r * 0.9)], B, { lisse: 0.7 }), loft([sect(-L * 0.7, r, 1.05), sect(-L * 0.95, r, 1.05), sect(-L, r * 0.85)], B, { lisse: 0.6 }));
  g.push(at(S.gear(0.018, 0.021, 14, 0.05, 'steel', { axis: 'x' }), [0.025, 0, 0]));
  for (const a of [-1, 1]) for (const b of [-1, 1]) g.push(vx(visCreuse(0.0159, 0.03), 1, [0, a * r * 0.86, b * r * 0.86]));
  for (const s of [-1, 1]) { g.push(S.box(0.085, 0.075, 0.04, B, { r: 0.005, pos: [-L * 0.84, 0, s * r * 1.05] }), at(S.cyl(0.018, 0.003, 'black', { axis: 'z', seg: 24 }), [-L * 0.84, 0, s * (r * 1.05 + 0.0205)])); }
  if (variante) g.push(at(S.cyl(0.032, 0.17, B, { axis: 'z', seg: 28 }), [-L * 0.36, -r * 1.12, 0]), S.box(0.06, 0.05, 0.09, B, { r: 0.005, pos: [-L * 0.36, r * 1.1, 0] }), at(S.cyl(0.02, 0.07, 'black', { axis: 'z', seg: 20 }), [-L * 0.36, r * 1.12, 0.075]), at(S.cyl(0.02, 0.07, 'black', { axis: 'z', seg: 20 }), [-L * 0.36, r * 1.12, -0.075]), at(S.cyl(0.036, 0.11, 'black', { seg: 28 }), [-L * 0.7, -r * 1.0, r * 0.9]));
  else g.push(S.box(0.07, 0.055, 0.12, B, { r: 0.005, pos: [-L * 0.85, r * 1.12, 0] }), at(S.cyl(0.012, 0.03, 'zinc', { axis: 'z', seg: 6 }), [-L * 0.85, r * 1.12, 0.07]));
  return fusion(...g);
}

/** branche : vrai dans la place de travail (P001), où un boyau se visse sur chaque traversée ; bouchons : passages libres bouchés. */
export function P007(api, { branche = false, bouchons = false, fin = false } = {}) {
  api.part(1, chassis(), [0, 0, 0], { labelAt: [0.4, HT, 0.55] });
  // Réservoir à huile : cuve, couvercle rond boulonné, reniflard, deux retours à robinet, jauges à niveau.
  const rx0 = -0.94, rx1 = -0.21, rz0 = -0.51, rz1 = 0.15, ry0 = 0.645, ry1 = 1.03, cx = (rx0 + rx1) / 2 - 0.03, cz = -0.23, g = [];
  g.push(S.box(rx1 - rx0, ry1 - ry0, rz1 - rz0, R, { r: 0.006, pos: [(rx0 + rx1) / 2, (ry0 + ry1) / 2, (rz0 + rz1) / 2] }));
  g.push(at(S.lathe([[0, 0], [0.243, 0], [0.243, 0.006], [0.236, 0.01], [0.215, 0.01], [0.212, 0.016], [0.205, 0.018], [0.2, 0.014], [0, 0.013]], R, { seg: 60 }), [cx, ry1, cz]), at(S.torus(0.226, 0.004, 'rubber'), [cx, ry1 + 0.01, cz]), at(S.bolt(0.0127, 0.02, 'zinc', { washer: true }), [cx, ry1 + 0.0135, cz]));
  for (const x of [cx - 0.09, cx + 0.12]) {
    const z = 0.085;
    g.push(S.box(0.1, 0.012, 0.1, 'castAlu', { r: 0.004, pos: [x, ry1 + 0.006, z] }), at(S.cyl(0.036, 0.05, 'castIron', { seg: 28 }), [x, ry1 + 0.035, z]), at(S.torus(0.052, 0.005, 'safety'), [x, ry1 + 0.066, z]));
    for (const a of [0, Math.PI / 2]) g.push(at(S.box(0.1, 0.007, 0.009, 'safety', { r: 0.002 }), [x, ry1 + 0.066, z], [0, a + 0.4, 0]));
    g.push(at(S.boltCircle(4, 0.058, 0.0079, 0.01, 'zinc', {}), [x, ry1 + 0.012, z]));
  }
  g.push(S.box(0.09, 0.004, 0.09, 'zinc', { r: 0.002, pos: [rx1 - 0.075, ry1 + 0.002, 0.02] }), at(S.lathe([[0, 0], [0.017, 0], [0.017, 0.02], [0.031, 0.022], [0.031, 0.05], [0.026, 0.056], [0, 0.056]], 'black', { seg: 28 }), [rx1 - 0.075, ry1 + 0.004, 0.02]));
  g.push(at(S.lathe([[0, 0], [0.012, 0], [0.012, 0.03], [0.022, 0.032], [0.022, 0.05], [0, 0.052]], 'black', { seg: 24 }), [rx0 + 0.07, ry1, 0.1]), at(S.cyl(0.012, 0.012, 'zinc', { seg: 6 }), [rx1 - 0.05, ry1 + 0.006, -0.12]), at(S.cyl(0.012, 0.012, 'zinc', { seg: 6 }), [rx0 + 0.05, ry1 + 0.006, -0.44]));
  for (const [x, h] of [[rx1 - 0.1, 0.25], [rx1 - 0.16, 0.13]]) {
    g.push(S.box(0.03, h, 0.014, 'black', { r: 0.004, pos: [x, ry1 - 0.06 - h / 2, rz0 - 0.007] }), S.box(0.012, h - 0.05, 0.003, MAT.bronze, { pos: [x, ry1 - 0.06 - h / 2, rz0 - 0.0148] }));
    for (const s of [-1, 1]) g.push(at(S.cyl(0.007, 0.005, 'zinc', { axis: 'z', seg: 6 }), [x, ry1 - 0.06 - h / 2 + s * (h / 2 - 0.012), rz0 - 0.016]));
  }
  g.push(pave(rx0, rx1, ry0 - 0.004, ry0 + 0.004, rz0 - 0.022, rz0, R));
  api.part(2, fusion(...g), [-0.5, 0.6, 0], { labelAt: [cx, ry1, cz] });
  // Boîte électrique à deux portes, prise de courant du côté +X.
  const E = fin ? MAT.coffret : 'lightGrey', ex0 = -0.085, ex1 = 0.95, ey0 = 0.585, ey1 = 1.075, ez0 = -0.53, ez1 = -0.29, e = [];
  e.push(S.box(ex1 - ex0, ey1 - ey0, ez1 - ez0, E, { r: 0.005, pos: [(ex0 + ex1) / 2, (ey0 + ey1) / 2, (ez0 + ez1) / 2] }));
  const xm = (ex0 + ex1) / 2;
  for (const [a, b] of [[ex0 + 0.008, xm - 0.004], [xm + 0.004, ex1 - 0.008]]) {
    if (fin) {   // porte en caisson : jeu noir de 7 mm tout autour, tôle repliée, poignée tubulaire, charnières à trois nœuds
      const a1 = a + 0.003, b1 = b - 0.003, y0 = ey0 + 0.012, y1 = ey1 - 0.012, c = rect(a1, y0, b1, y1, 0.005), g = a < xm - 0.1, xp = g ? b1 - 0.035 : a1 + 0.035, xg = g ? a1 + 0.004 : b1 - 0.004, ym = (ey0 + ey1) / 2;
      e.push(pave(a - 0.003, b + 0.003, ey0 + 0.004, ey1 - 0.004, ez0 - 0.0015, ez0, MAT.noirMat), tole(c, 0.0025, E, { c: ez0 - 0.0195 }), tole(c, 0.019, E, { c: ez0 - 0.0105, holes: [retrait(c, 0.003)] }));
      e.push(S.box(0.034, 0.17, 0.004, 'black', { r: 0.0015, pos: [xp, ym, ez0 - 0.0225] }), S.tube([[xp, ym - 0.06, ez0 - 0.02], [xp, ym - 0.06, ez0 - 0.045], [xp, ym - 0.05, ez0 - 0.055], [xp, ym + 0.05, ez0 - 0.055], [xp, ym + 0.06, ez0 - 0.045], [xp, ym + 0.06, ez0 - 0.02]], 0.0075, 'black', { seg: 28 }), at(S.cyl(0.009, 0.006, 'zinc', { axis: 'z', seg: 18 }), [xp, ym - 0.074, ez0 - 0.026]));
      for (const y of [ey0 + 0.08, ey1 - 0.08]) { for (const d of [-0.027, 0, 0.027]) e.push(S.cyl(0.0085, 0.0255, 'zinc', { seg: 16, pos: [xg, y + d, ez0 - 0.025] })); e.push(S.box(0.04, 0.078, 0.003, 'zinc', { r: 0.001, pos: [xg + (g ? 0.024 : -0.024), y, ez0 - 0.0222] })); }
      continue;
    }
    e.push(pave(a - 0.003, b + 0.003, ey0 + 0.004, ey1 - 0.004, ez0 - 0.004, ez0, 'rubber'), S.box(b - a, ey1 - ey0 - 0.018, 0.012, E, { r: 0.004, pos: [(a + b) / 2, (ey0 + ey1) / 2, ez0 - 0.009] }));
    const xc = a < xm - 0.1 ? b - 0.02 : a + 0.02, xg = a < xm - 0.1 ? a + 0.002 : b - 0.002;
    e.push(S.box(0.02, 0.055, 0.01, 'black', { r: 0.003, pos: [xc, (ey0 + ey1) / 2, ez0 - 0.02] }), at(S.cyl(0.008, 0.01, 'zinc', { axis: 'z', seg: 16 }), [xc, (ey0 + ey1) / 2 + 0.012, ez0 - 0.026]));
    for (const y of [ey0 + 0.07, ey1 - 0.07]) e.push(S.cyl(0.0065, 0.06, 'zinc', { seg: 14, pos: [xg, y, ez0 - 0.012] }));
  }
  const q = PRISES.plug;
  e.push(S.box(0.012, 0.13, 0.13, 'zinc', { r: 0.003, pos: [ex1 + 0.006, q[1], q[2]] }), tx([[0.0, ex1 + 0.012], [0.052, ex1 + 0.012], [0.052, ex1 + 0.03], [0.047, ex1 + 0.034], [0.047, ex1 + 0.085], [0.054, ex1 + 0.09], [0.054, ex1 + 0.118], [0.045, ex1 + 0.12], [0.045, ex1 + 0.075], [0, ex1 + 0.075]], 'zinc', q[1], q[2]));
  for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.4; e.push(cylE([ex1 + 0.07, q[1] + Math.cos(a) * 0.024, q[2] + Math.sin(a) * 0.024], [ex1 + 0.112, q[1] + Math.cos(a) * 0.024, q[2] + Math.sin(a) * 0.024], 0.0065, 'brass', 14)); }
  for (const x of [ex0 + 0.12, ex0 + 0.19, ex0 + 0.26]) e.push(at(S.cyl(0.018, 0.02, 'black', { seg: 6 }), [x, ey0 - 0.01, -0.42]), at(S.cyl(0.013, 0.018, 'black', { seg: 18 }), [x, ey0 - 0.028, -0.42]));
  api.part(3, fusion(...e), [0, 0.1, -0.9], { labelAt: [0.7, ey1, -0.42] });
  api.part(4, fusion(S.box(0.31, 0.33, 0.27, 'charcoal', { r: 0.006, pos: [-0.0, 0.83, -0.125] }), pave(-0.15, 0.15, 0.655, 0.67, -0.25, 0.0, R), at(S.cyl(0.011, 0.004, 'black', { axis: 'x', seg: 18 }), [0.156, 0.72, -0.05]), at(S.nameplate(0.1, 0.06), [-0.0, 0.87, 0.0105]), ...[-0.09, -0.05, -0.01].map((x) => S.box(0.012, 0.045, 0.02, 'copper', { pos: [x, 1.015, -0.19] }))), [0.1, 0.75, 0.2]);
  // Valve directionnelle M4-12 à trois sections, sur la plaque du bout.
  const V = [], xv = -0.8, yv = 0.8, zv = 0.36;
  for (let i = 0; i < 5; i++) V.push(S.box(0.046, 0.105, 0.105, i === 0 || i === 4 ? 'gunmetal' : 'black', { r: 0.003, pos: [xv - 0.096 + i * 0.048, yv, zv] }));
  for (let i = 1; i < 4; i++) for (const s of [-1, 1]) V.push(at(S.cyl(0.019, 0.06, 'black', { axis: 'z', seg: 24 }), [xv - 0.096 + i * 0.048, yv + 0.02, zv + s * 0.082]), at(S.cyl(0.0085, 0.012, 'zinc', { axis: 'z', seg: 14 }), [xv - 0.096 + i * 0.048, yv + 0.02, zv + s * 0.116]), at(S.fitting(0.018, 0.03, 'zinc'), [xv - 0.096 + i * 0.048, yv + 0.066, zv + s * 0.026]));
  V.push(pave(xv - 0.11, xv + 0.11, yv - 0.07, yv - 0.053, zv - 0.05, zv + 0.05, R));
  api.part(5, fusion(...V), [-0.5, 0.35, 0.6]);
  // Traversées de cloison : contre-écrou et bout mâle du côté intérieur (le manuel ne montre pas le boyautage du groupe) ;
  // du côté extérieur, le six-pans et le mâle où se visse l'écrou du boyau de la place de travail.
  const trav = (q, r, ep) => { api.add(at(traversee(r, ep, [-1, 0, 0]), q)); if (!branche) api.add(embout(prise(q, [-1, 0, 0]), r)); };
  for (const q of PRISES.valve) trav(q, R12, EP_HAUT);
  // Les trois passages libres du dessin sont bouchés sur la machine en place (supposé), ouverts sur la feuille.
  if (bouchons) for (const z of [0.455, 0.375, 0.295]) api.add(at(group(fusion(S.bolt(0.0165, 0.018, 'zinc', { axis: '-x', washer: true }))), [XH, 0.945, z]));
  trav(PRISES.A, R1, EP_BAS); trav(PRISES.B, R1, EP_BAS); trav(PRISES.drain, R34, EP_BAS);
  api.part(6, at(fusion(S.lathe([[0, 0], [0.055, 0], [0.055, 0.008], [0.05, 0.012], [0.05, 0.055], [0.054, 0.06], [0.054, 0.07], [0.02, 0.075], [0.02, 0.095], [0, 0.095]], 'castAlu', { seg: 36 }), at(S.cyl(0.016, 0.04, 'castAlu', { axis: 'x', seg: 20 }), [0.065, 0.03, 0]), at(S.cyl(0.016, 0.04, 'castAlu', { axis: 'x', seg: 20 }), [-0.065, 0.03, 0]), S.box(0.26, 0.009, 0.022, 'zinc', { r: 0.003, pos: [0.12, 0.088, 0] }), at(S.cyl(0.013, 0.07, 'black', { axis: 'z', seg: 18 }), [0.25, 0.092, 0])), [-0.87, ry1, -0.06], [0, 1.2, 0]), [-0.5, 0.95, 0]);
  api.part(7, at(fusion(S.box(0.1, 0.06, 0.085, 'gunmetal', { r: 0.012, pos: [0, 0.03, 0] }), S.lathe([[0, -0.2], [0.03, -0.2], [0.043, -0.19], [0.045, -0.18], [0.045, -0.005], [0.049, 0], [0, 0]], 'black', { seg: 40 }), at(S.cyl(0.022, 0.014, 'zinc', { axis: 'x', seg: 6 }), [0.055, 0.032, 0]), at(S.cyl(0.022, 0.014, 'zinc', { axis: 'x', seg: 6 }), [-0.055, 0.032, 0]), at(S.cyl(0.013, 0.03, 'black', { seg: 20 }), [0, 0.07, 0]), at(S.cyl(0.018, 0.02, 'black', { seg: 6 }), [0, -0.21, 0])), [-0.05, 0.9, 0.33]), [0.1, 0.7, 0.5]);
  api.part(8, at(group(refroidisseur(0.5, 0.96, 2), fusion(...[-1, 1].flatMap((s) => [at(S.cyl(0.032, 0.99, 'black', { seg: 28 }), [s * 0.265, 0, 0]), at(S.ring(0.03, 0.021, 0.03, 'black', { seg: 24 }), [s * 0.265, 0.505, 0]), at(S.cyl(0.012, 0.03, 'zinc', { seg: 6 }), [s * 0.265, -0.505, 0])]))), [0.14, 0.6, 0.485]), [0.2, 0, 1.0]);
  api.part(9, at(group(refroidisseur(0.24, 0.24, 1, 0.045), fusion(...[-1, 1].map((s) => S.box(0.02, 0.28, 0.05, 'black', { r: 0.003, pos: [s * 0.13, 0, 0] })))), [0.82, 0.33, 0.478]), [0.7, 0, 0.8]);
  // Moteur 444TC : carcasse à ailettes, capot de ventilateur, pattes, boîte à bornes, œillet.
  const mz = 0.045, my = 0.405, M = 'grey', mo = [];
  mo.push(tx([[0, 0.205], [0.06, 0.205], [0.06, 0.225], [0.2, 0.23], [0.232, 0.245], [0.235, 0.3], [0.225, 0.305], [0.225, 0.74], [0, 0.74]], M, my, mz, 64));
  mo.push(tx([[0, 0.72], [0.248, 0.72], [0.254, 0.727], [0.254, 0.88], [0.24, 0.915], [0.2, 0.94], [0.185, 0.942], [0.178, 0.936], [0, 0.936]], M, my, mz, 64));
  mo.push(tx([[0, 0.05], [0.0286, 0.05], [0.0286, 0.21], [0, 0.21]], 'steel', my, mz, 28));
  const ail = []; for (let i = 0; i < 60; i++) { const a = (i / 60) * 2 * Math.PI, d = Math.abs(Math.atan2(Math.sin(a - Math.PI * 1.5), Math.cos(a - Math.PI * 1.5))); if (d < 0.55) continue; ail.push(pose(0.515, my + Math.sin(a) * 0.236, mz + Math.cos(a) * 0.236, -a, 0, 0)); }
  mo.push(tole(rect(0.3, -0.2, 0.72, 0.2), 0.05, M, { plan: 'xz', c: my - 0.225 }));
  for (const s of [-1, 1]) for (const x of [0.34, 0.68]) mo.push(S.box(0.09, 0.028, 0.1, M, { r: 0.006, pos: [x, 0.137, mz + s * 0.215] }), pave(x - 0.012, x + 0.012, 0.137, 0.25, mz + s * 0.18, mz + s * 0.21, M), at(S.bolt(0.0159, 0.03, 'zinc', { washer: true }), [x, 0.151, mz + s * 0.225]));
  mo.push(loft([[[0.36, my - 0.08, -0.17], [0.62, my - 0.08, -0.17], [0.62, my + 0.1, -0.17], [0.36, my + 0.1, -0.17]], [[0.36, my - 0.09, -0.235], [0.62, my - 0.09, -0.235], [0.62, my + 0.05, -0.235], [0.36, my + 0.05, -0.235]]], M), at(S.torus(0.02, 0.006, 'steel', { axis: 'x' }), [0.5, my + 0.255, mz]), at(S.nameplate(0.11, 0.07), [0.5, my + 0.238, mz], [-Math.PI / 2, 0, 0]));
  api.part(10, group(fusion(...mo), instances(new THREE.BoxGeometry(0.4, 0.004, 0.026).rotateX(0).applyMatrix4(new THREE.Matrix4().makeRotationX(0)), M, ail)), [1.5, 0, 0], { labelAt: [0.85, my + 0.24, mz] });
  api.part(11, fusion(tx([[0.09, 0.05], [0.12, 0.05], [0.16, 0.12], [0.16, 0.17], [0.225, 0.18], [0.225, 0.205], [0.14, 0.205], [0.1, 0.09], [0.09, 0.09]], 'castIron', my, mz), ...[0, 1, 2, 3].map((i) => vx(boulon(0.0127, 0.03), -1, [0.18, my + Math.sin(i * 1.571 + 0.785) * 0.195, mz + Math.cos(i * 1.571 + 0.785) * 0.195]))), [1.0, 0, 0]);
  api.part(12, at(pompePistons(0.34, 0.1, true), [0.05, my, mz]), [0.7, 0, 0]);
  api.part(13, at(pompePistons(0.29, 0.092, false), [-0.29, my, mz]), [0.4, 0, 0]);
  api.part('p8', api.sub('P008', { fin }), [0, 1.4, 0]);
  return { view: { dir: [0.9, 0.65, -1] } };
}

// ================================================================== p. 8 : panneaux
/** Éclair découpé des plaques de bout ; origine au centre. */
const eclair = (z, y, k) => [[-0.03, 0.105], [0.05, 0.095], [0.022, 0.035], [0.055, 0.03], [0.012, -0.03], [0.045, -0.035], [-0.012, -0.12], [0.002, -0.05], [-0.032, -0.045], [-0.005, 0.01], [-0.045, 0.015]].map(([a, b]) => [z + a * k, y + b]);
/**
 * fin (vue d'ensemble) : jeu de 8 mm entre les panneaux, joint noir au fond, portes en caisson à charnières et loquet en creux, grilles
 * rapportées derrière une fenêtre à bord roulé. Sans lui, la feuille p. 8 telle que dessinée.
 */
export function P008(api, { fin = false } = {}) {
  const J = 0.004, ret = (c) => (fin ? retrait(c, J) : c);
  const t = 0.0045, zf = W + T / 2 + 0.0055, hy = 1.055, xf = X1 + T / 2 + 0.004, g = 'red';
  const tete = (x, y, z, ax) => { const o = fusion(at(S.cyl(0.0085, 0.0045, 'zinc', { seg: 6 }), [0, 0.0023, 0]), at(S.cyl(0.0105, 0.0012, 'zinc', { seg: 16 }), [0, 0.0006, 0])); return ax === 'x' ? vx(o, x > 0 ? 1 : -1, [x, y, z]) : ax === 'y' ? at(o, [x, y, z]) : vz(o, z > 0 ? 1 : -1, [x, y, z]); };
  const joint = (c, plan, x) => (fin ? [tole(c, 0.0012, MAT.noirMat, { plan, c: x, holes: [retrait(c, 0.0055)] })] : []);
  const bout = (x, contour, holes, vis) => group(fusion(...joint(contour, 'zy', x - Math.sign(x) * (t / 2 + 0.0008)), tole(ret(contour), t, g, { plan: 'zy', c: x, holes }), ...vis.map(([z, y]) => tete(x + Math.sign(x) * t / 2, y, z, 'x'))));
  const B = W + 0.02, rr = 0.075;
  // Bout de la prise : cache du bas à lèvre, plaque du haut à éclair, fenêtre de la prise et décrochement.
  api.part(1, fusion(bout(xf, rect(-B, 0.13, B, 0.47, 0.012), [], [[-B + 0.03, 0.16], [B - 0.03, 0.16], [-B + 0.03, 0.44], [B - 0.03, 0.44]]), pave(xf - 0.002, xf + 0.012, 0.462, 0.474, -0.1, B - 0.04, g)), [0.6, -0.1, 0]);
  const P2 = arrondi([[-B, 0.6], [-0.27, 0.6], [-0.27, 0.476], [B, 0.476], [B, HT + 0.03, rr], [-B, HT + 0.03, rr]], 0, 8);
  api.part(2, bout(xf, P2, [rect(-0.5, 0.79, -0.24, 1.0, 0.008), eclair(0.02, 0.8, 1)], [[-B + 0.03, 0.63], [-B + 0.03, 1.05], [0, HT], [B - 0.03, 1.05], [B - 0.03, 0.78], [B - 0.03, 0.51], [0.0, 0.5]]), [0.6, 0.1, 0]);
  // Bout des passe-cloisons.
  const P9 = arrondi([[-B, 0.625], [B, 0.625], [B, HT + 0.03, rr], [-B, HT + 0.03, rr]], 0, 8);
  api.part(9, bout(-xf, P9, [arrondi([[0.225, 0.68], [0.505, 0.68], [0.505, 1.04], [0.33, 1.04], [0.33, 0.99], [0.225, 0.99]], 0.008), eclair(-0.2, 0.86, 1)], [[-B + 0.03, 0.66], [-B + 0.03, 1.05], [0, HT], [B - 0.03, 1.05], [B - 0.03, 0.65]]), [-0.6, 0.1, 0]);
  api.part(10, bout(-xf, rect(-B, 0.13, B, 0.618, 0.012), [rect(0.335, 0.215, 0.505, 0.535, 0.008)], [[-B + 0.03, 0.16], [B - 0.03, 0.16], [-B + 0.03, 0.59], [B - 0.03, 0.59]]), [-0.6, -0.1, 0]);
  // Couvre-joints noirs derrière les joints des deux bouts, là où aucun tube du cadre ne les ferme.
  if (fin) api.add(fusion(pave(xf - 0.0062, xf - 0.0034, 0.452, 0.492, -0.262, B - 0.02, MAT.noirMat), pave(-xf + 0.0034, -xf + 0.0062, 0.604, 0.638, -B + 0.02, B - 0.02, MAT.noirMat)));
  // Flanc des refroidisseurs (+Z).
  const cote = (s, contour, holes, vis) => fusion(...joint(contour, 'xy', s * (zf - t / 2 - 0.0008)), tole(ret(contour), t, g, { c: s * zf, holes }), ...vis.map(([x, y]) => tete(x, y, s * (zf + t / 2), 'z')));
  const plZ = (z) => new THREE.Matrix4().makeTranslation(0, 0, z);
  // Grille : fenêtre à bord roulé dans la tôle, tôle perforée grise vissée derrière (trous au fragment, sans scintillement).
  const grille = (x0, x1, y0, y1) => { const f = rect(x0, y0, x1, y1, 0.012), o = [];
    o.push(tole(retrait(f, -0.011), 0.0045, g, { c: zf + t / 2 + 0.0018, holes: [f] }), pave(x0 - 0.004, x1 + 0.004, y0 - 0.004, y1 + 0.004, zf - 0.0018, zf - 0.0004, MAT.grille));
    const nx = Math.max(1, Math.round((x1 - x0) / 0.22)), ny = Math.max(1, Math.round((y1 - y0) / 0.2));
    for (let i = 0; i <= nx; i++) for (const y of [y0 - 0.0055, y1 + 0.0055]) o.push(at(S.cyl(0.0042, 0.002, 'zinc', { axis: 'z', seg: 12 }), [x0 + ((x1 - x0) * i) / nx, y, zf + t / 2 + 0.0046]));
    for (let i = 1; i < ny; i++) for (const x of [x0 - 0.0055, x1 + 0.0055]) o.push(at(S.cyl(0.0042, 0.002, 'zinc', { axis: 'z', seg: 12 }), [x, y0 + ((y1 - y0) * i) / ny, zf + t / 2 + 0.0046]));
    return { f, o: fusion(...o) }; };
  const G3 = fin && grille(0.7, 0.94, 0.21, 0.45), G4 = fin && grille(-0.085, 0.363, 0.19, 0.99);
  // Affiche plastifiée (schéma et consignes) à droite de la grille, comme sur le groupe photographié ; texte illisible, donc suggéré.
  const affiche = () => at(group(S.nameplate(0.36, 0.25, { material: 'white' }), ...[[-0.17, 0.115], [0.17, 0.115], [-0.17, -0.115], [0.17, -0.115]].map(([x, y]) => at(S.cyl(0.004, 0.003, 'zinc', { axis: 'z', seg: 12 }), [x, y, 0.002]))), [0.715, 0.83, zf + t / 2]);
  api.part(3, group(...(fin ? [fusion(G3.o, affiche())] : []), cote(1, rect(0.425, 0.13, X1 + 0.022, hy, 0.008), fin ? [G3.f] : [], [[0.45, 0.17], [0.45, 0.6], [0.45, 1.02], [0.97, 0.17], [0.97, 0.6], [0.97, 1.02]]), ...(fin ? [] : [perfore(0.71, 0.93, 0.22, 0.44, 0.017, 0.0058, plZ(zf))])), [0, 0, 0.7]);
  const P4 = arrondi([[-0.13, 0.13, 0.01], [0.42, 0.13, 0.01], [0.42, hy], [X0 - 0.022, hy], [X0 - 0.022, 0.81], [-0.27, 0.81, 0.12], [-0.13, 0.64, 0.06]], 0.003, 8);
  api.part(4, group(...(fin ? [G4.o] : []), cote(1, P4, fin ? [G4.f] : [], [[0.395, 0.17], [0.395, 0.6], [0.395, 1.02], [-0.11, 0.17], [-0.4, 1.03], [-0.97, 1.03], [-0.97, 0.84], [-0.5, 0.84]]), ...(fin ? [] : [perfore(-0.075, 0.355, 0.2, 0.985, 0.017, 0.0058, plZ(zf))])), [0, 0, 0.8]);
  const porte = (s) => {
    const c = arrondi([[-0.135, 0.13, 0.01], [-0.135, 0.635, 0.06], [-0.275, 0.803, 0.12], [X0 - 0.022, 0.803, 0.006], [X0 - 0.022, 0.13, 0.01]], 0, 8), h = [];
    if (fin) {
      const b = ret(c), zp = zf + 0.004, z = (d) => s * (zp + t / 2 + d);
      h.push(...joint(c, 'xy', s * (zf - t / 2 - 0.0008)), tole(b, t, g, { c: s * zp }), tole(b, 0.016, g, { c: s * (zp - 0.006), holes: [retrait(b, 0.004)] }));
      // Charnières soudées : deux ailes vissées, trois nœuds. Loquet à palette dans sa cuvette.
      for (const y of [0.24, 0.68]) { for (const d of [-0.036, 0, 0.036]) h.push(at(S.cyl(0.0105, 0.0345, 'zinc', { seg: 16 }), [X0 - 0.02, y + d, z(0.007)])); h.push(S.box(0.062, 0.106, 0.004, 'zinc', { r: 0.0015, pos: [X0 + 0.016, y, z(0.002)] })); for (const d of [-0.034, 0.034]) h.push(at(S.cyl(0.0062, 0.004, 'steel', { axis: 'z', seg: 6 }), [X0 + 0.03, y + d, z(0.005)])); }
      const x = -0.19, y = 0.42, cu = rect(x - 0.036, y - 0.056, x + 0.036, y + 0.056, 0.009);
      h.push(tole(cu, 0.007, 'black', { c: z(0.0035), holes: [retrait(cu, 0.009)] }), tole(retrait(cu, 0.008), 0.001, MAT.noirMat, { c: z(0.0008) }), S.box(0.046, 0.07, 0.005, 'steel', { r: 0.002, pos: [x, y - 0.006, z(0.0045)] }), at(S.cyl(0.0065, 0.005, 'zinc', { axis: 'z', seg: 16 }), [x, y + 0.036, z(0.0035)]));
      return fusion(...h);
    }
    for (const y of [0.24, 0.68]) h.push(at(S.cyl(0.0085, 0.07, 'zinc', { seg: 16 }), [X0 - 0.018, y, s * (zf + 0.008)]), S.box(0.045, 0.06, 0.004, 'zinc', { pos: [X0 + 0.012, y, s * (zf + 0.0035)] }));
    h.push(S.box(0.045, 0.075, 0.012, 'black', { r: 0.005, pos: [-0.175, 0.42, s * (zf + 0.0065)] }), S.box(0.016, 0.05, 0.012, 'zinc', { r: 0.003, pos: [-0.175, 0.42, s * (zf + 0.016)] }));
    return fusion(tole(c, t, g, { c: s * zf }), ...h);
  };
  api.part(5, porte(1), [0, -0.1, 1.2]); api.part(12, porte(-1), [0, -0.1, -1.0]);
  // Flanc du réservoir (−Z) : fenêtre des jauges.
  const P11 = arrondi([[-0.105, 0.13], [-0.13, 0.13], [-0.13, 0.64, 0.06], [-0.27, 0.81, 0.12], [X0 - 0.022, 0.81], [X0 - 0.022, hy], [-0.105, hy]], 0, 8);
  api.part(11, cote(-1, P11, [rect(-0.41, 0.835, -0.275, 0.99, 0.006)], [[-0.118, 0.17], [-0.118, 0.5], [-0.2, 1.03], [-0.6, 1.03], [-0.97, 1.03], [-0.97, 0.84]]), [0, 0.05, -0.7]);
  // Capots : rives roulées sur les arceaux.
  const pl = (z0, z1) => { const l = []; if (z0 < -W) l.push([-zf, hy + 0.004], [-zf, HT + 0.0405], [z1, HT + 0.0405]); else l.push([z0, HT + 0.0405], [zf, HT + 0.0405], [zf, hy + 0.004]); return l; };
  const capot = (ligne, a, b) => { const o = pliage(ligne, t, b - a, g, { r: 0.075, axis: 'x', c: (a + b) / 2 }); if (!fin) return o;
    // Ourlet : la rive basse est repliée sur elle-même ; aux joints de capots, une feuillure noire.
    return group(o, ...ligne.filter(([z, y]) => y < HT).map(([z]) => cylE([a, hy + 0.0065, z + Math.sign(z) * 0.001], [b, hy + 0.0065, z + Math.sign(z) * 0.001], 0.0048, g, 10)), ...(b < 0.5 ? [pave(a, b, HT + 0.0355, HT + 0.0375, 0.188, 0.214, MAT.noirMat)] : [])); };
  const jc = fin ? 0.0045 : 0.002, jz = fin ? 0.002 : 0;
  const deux = [[-zf, hy + 0.004], [-zf, HT + 0.0405], [zf, HT + 0.0405], [zf, hy + 0.004]];
  const tv = (x, z) => tete(x, HT + 0.042, z, 'y');
  api.part(6, fusion(capot(deux, XM + jc, xf + 0.003), ...[XM + 0.05, 0.4, X1 - 0.03].flatMap((x) => [tv(x, -0.44), tv(x, 0.44)])), [0.2, 0.7, 0]);
  api.part(7, fusion(capot(pl(0.203 + jz, zf), -xf - 0.003, XM - jc), tv(XM - 0.05, 0.44), tv(X0 + 0.04, 0.44)), [-0.2, 0.75, 0.3]);
  api.part(8, fusion(capot(pl(-zf, 0.199 - jz), -xf - 0.003, XM - jc), S.box(0.16, 0.004, 0.034, 'black', { r: 0.0015, pos: [-0.56, HT + 0.0405, -0.41] }), S.tube([[-0.63, HT + 0.043, -0.41], [-0.62, HT + 0.06, -0.41], [-0.5, HT + 0.06, -0.41], [-0.49, HT + 0.043, -0.41]], 0.005, 'zinc', { seg: 20 })), [-0.2, 0.75, -0.3]);
  return { view: { dir: [0.9, 0.65, -1] } };
}
void cercle; void oblong; void coude;
