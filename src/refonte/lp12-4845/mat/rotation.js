// Unité de rotation XHS X-Spec 96-200 (P024), d'après les vues et coupes du dessin C8164 (pages P025 et P020) :
// broche Ø 5 po, broche d'entraînement 0,322 m à côté, chaîne 80-2 de 44 pas. Origine sur l'axe de la broche, au milieu
// du carter ; +X vers le mandrin, +Z vers la transmission. Échelle des coupes : 0,97 mm par point de la page.
import * as THREE from 'three';
import { S, G, T, C, PI, conge, fondre, bloc, arc, sous, geoDe } from '../commun.js';
import { mat } from '../../../viewer/materials.js';
import { N, cour, boulon, fendue, graisseur, bossage, revo, soud, allege, estLeger, tx, ty } from './outils.js';

/** Axe de la broche d'entraînement (y, z), orifices du carter et du couvercle, dans le repère de P024. */
export const ENTR = { y: 0.0165, z: 0.322 };
export const CARTER = { x: 0.105, haut: 0.186, z0: -0.175, z1: 0.442, bas: -0.224 };
export const VIDANGE = { p: [-0.112, -0.135, 0.405], d: [-1, 0, 0] };
export const LUBRIF = { p: [0.03, 0.205, 0.1], d: [0, 1, 0] };
export const CROCHET = { x: -0.128, y: 0.145, z: 0.463 };

const PO12 = 0.0127, PO38 = 0.0095, PO14 = 0.00635;
const tour = (p, m, seg = 44, pos) => revo(p, m, estLeger() ? Math.round(seg * 0.8) : seg, pos);
const bague = (a, b, x0, x1, m, seg = 40, pos) => tour([[a, x0], [b, x0], [b, x1], [a, x1], [a, x0]], m, seg, pos);

/** Contour du bout de transmission (z, y) : carré aux bouts bombés et coins abattus. */
export const contourAdapt = (k = 1) => {
  const w = 0.1155 * k, h = 0.118 * k, r = 0.149 * k;
  const a = (Math.asin(w / r) * 180) / PI;
  return [[w, h * -0.8], [w, h * 0.8 * 1], ...arc(0, 0, r, 90 - a, 90 + a, 14).filter(([, y]) => y > h * 0.82), [-w, h * 0.8], [-w, h * -0.8], [-w * 0.82, -h], [w * 0.82, -h]];
};

function carter(m) {
  const { x, z0, z1, bas } = CARTER, t = 0.0136, yb = -0.191, yh = 0.178;
  const mur = (X, trous) => tx([[z0, yb], [z1, yb], [z1, yh], [z0, yh]], t, m, { x: X, trous });
  const E = ENTR;
  const o = G(
    mur(x - t / 2, [[0, 0, 0.118], [E.z, E.y, 0.086]]),
    mur(-x + t / 2, [[0, 0, 0.097], [E.z, E.y, 0.066], [0.164, 0.09, 0.027]]),
    bloc(-x + t, x - t, yb, yh, z0, z0 + 0.0125, m), bloc(-x + t, x - t, yb, yh, z1 - 0.0125, z1, m),
    // Semelle de 33 mm à quatre pattes percées, chanfrein du haut.
    ty(conge([[-0.119, z0], [0.119, z0], [0.119, -0.148], [0.178, -0.148, 0.006], [0.178, -0.092, 0.006], [0.119, -0.092, 0.006], [0.119, 0.196, 0.006], [0.178, 0.196, 0.006], [0.178, 0.252, 0.006], [0.119, 0.252, 0.006], [0.119, z1], [-0.119, z1], [-0.119, 0.252, 0.006], [-0.178, 0.252, 0.006], [-0.178, 0.196, 0.006], [-0.119, 0.196, 0.006], [-0.119, -0.092, 0.006], [-0.178, -0.092, 0.006], [-0.178, -0.148, 0.006], [-0.119, -0.148]]), yb - bas, m, { y: (yb + bas) / 2, bevel: 0, trous: [[0.151, -0.12, 0.0115], [-0.151, -0.12, 0.0115], [0.151, 0.224, 0.0115], [-0.151, 0.224, 0.0115]] }),
    // Crochet du filtre (vue de dessus) : tôle de 17 mm à encoche.
    ty(conge([[-0.095, 0.4035], [-0.131, 0.4035], [-0.166, 0.44, 0.004], [-0.152, 0.456, 0.004], [-0.13, 0.441, 0.012], [-0.103, 0.468, 0.012], [-0.112, 0.491, 0.004], [-0.105, 0.504, 0.004], [-0.064, 0.476, 0.01], [-0.064, 0.442], [-0.095, 0.442]]), 0.017, m, { y: 0.1365 }),
    // Plaque de bossage du flanc gauche.
    bloc(0.0, 0.067, -0.002, 0.083, z1 - 0.001, z1 + 0.0105, m, 0.004),
    soud([[x, yb + 0.002, z0], [x, yb + 0.002, z1], [-x, yb + 0.002, z1], [-x, yb + 0.002, z0], [x, yb + 0.002, z0]], 0.008, m),
    soud([[x, yb, z0], [x, yh - 0.01, z0]], 0.006, m), soud([[-x, yb, z0], [-x, yh - 0.01, z0]], 0.006, m),
    soud([[x, yb, z1], [x, yh - 0.01, z1]], 0.006, m), soud([[-x, yb, z1], [-x, yh - 0.01, z1]], 0.006, m),
    // Bouchons du bas et trois trous taraudés du flanc droit (dessin de la glissière), bossage de vidange à l'arrière.
    bossage(VIDANGE.p, VIDANGE.d, 0.0105, 0.009, m),
    bossage([x + 0.004, -0.143, 0.405], [1, 0, 0], 0.012, 0.006, m),
  );
  const noir = G([[0.07, -0.148, 0.0135], [-0.07, -0.148, 0.0135], [-0.012, -0.07, 0.0055], [0.026, -0.078, 0.0055], [0.004, -0.105, 0.0055]].map(([X, Y, r]) => T(S.cyl(r, 0.001, 'black', { axis: 'z', seg: 18 }), [X, Y, z0 - 0.0002])));
  return fondre(o, noir);
}
/** Couvercle de 8 mm : deux tubulures taraudées et la croix des cinq bossages de lubrification (page 1 du DR-0119). */
function couvercle(m) {
  const { x, z0, z1 } = CARTER, y0 = 0.178, h = 0.008, yt = y0 + h;
  const col = (X, Z, r, H) => G(T(S.shell(r, r * 0.76, H, m, { axis: 'y', seg: 24 }), [X, yt + H / 2 - 0.001, Z]), T(S.cyl(r * 0.77, H * 0.5, 'black', { seg: 18 }), [X, yt + H * 0.26, Z]));
  return fondre(ty([[-x, z0], [x, z0], [x, z1], [-x, z1]], h, m, { y: y0 + h / 2 }), col(0, -0.117, 0.024, 0.034), col(0, 0.313, 0.024, 0.034),
    ...[[0, 0], [0.03, 0], [-0.03, 0], [0, 0.03], [0, -0.03]].map(([a, b]) => col(a, 0.1 + b, 0.0098, 0.0195)));
}
/** Chaîne 80-2 : 44 maillons posés sur les deux pignons (28 et 10 dents). */
function chaine() {
  const R2 = 0.1134, R1 = 0.0411, a = Math.atan2(ENTR.y, ENTR.z), D = Math.hypot(ENTR.y, ENTR.z), f = Math.acos((R2 - R1) / D);
  const L1 = D * Math.sin(f), arcs = [L1, R1 * 2 * f, L1, R2 * (2 * PI - 2 * f)], L = arcs.reduce((s, v) => s + v);
  const u = (t) => [Math.sin(t), Math.cos(t)]; // [y, z]
  const point = (s) => {
    if (s < L1) { const n = u(a + f), d = u(a + f - PI / 2); return [R2 * n[0] + d[0] * s, R2 * n[1] + d[1] * s, a + f - PI / 2]; }
    s -= L1; if (s < arcs[1]) { const t = a + f - s / R1, n = u(t); return [ENTR.y + R1 * n[0], ENTR.z + R1 * n[1], t - PI / 2]; }
    s -= arcs[1]; if (s < L1) { const n = u(a - f), d = u(a - f + PI / 2 + PI); return [ENTR.y + R1 * n[0] + d[0] * s, ENTR.z + R1 * n[1] + d[1] * s, a - f - PI / 2]; }
    s -= L1; const t = a - f - s / R2, n = u(t); return [R2 * n[0], R2 * n[1], t - PI / 2];
  };
  const p = 0.0254, eight = (r) => conge([[-p / 2 - r, -r * 0.8], [-p / 2, -r], [0, -r * 0.72], [p / 2, -r], [p / 2 + r, -r * 0.8], [p / 2 + r, r * 0.8], [p / 2, r], [0, r * 0.72], [-p / 2, r], [-p / 2 - r, r * 0.8]], 0.005, 2);
  const maillon = (dx) => geoDe(...[-0.0148, 0.0148].flatMap((c) => [-1, 1].map((s) => T(S.extrude(eight(0.0112), 0.003, 'steel'), [0, 0, c + s * (0.0095 + dx)]))), ...[-p / 2].map((q) => T(S.cyl(0.0079, 0.058, 'steel', { axis: 'z', seg: 12 }), [q, 0, 0])));
  const geos = [maillon(0), maillon(0.0033)];
  const g = new THREE.Group();
  for (const k of [0, 1]) {
    const M = new THREE.InstancedMesh(geos[k], mat('darkSteel'), 22);
    for (let i = 0; i < 22; i++) {
      const [y, z, t] = point((((2 * i + k) + 0.5) * L) / 44);
      // axe X du maillon le long du brin, axe Z du maillon selon X de la broche
      const d = new THREE.Vector3(0, Math.sin(t), Math.cos(t)), ax = new THREE.Vector3(1, 0, 0), n = new THREE.Vector3().crossVectors(ax, d);
      M.setMatrixAt(i, new THREE.Matrix4().makeBasis(d, n, ax).setPosition(0, y, z));
    }
    M.instanceMatrix.needsUpdate = true; M.computeBoundingBox(); M.computeBoundingSphere(); g.add(M);
  }
  return g;
}
const pignon = (N2, x, y, z, trou) => T(S.gear(0.0127 / Math.sin(PI / N2) - 0.0082, 0.0127 / Math.sin(PI / N2) + 0.0075, N2, 0.0145, 'darkSteel', { axis: 'x', hole: trou }), [x, y, z]);
/** Filet carré de la broche (coupe A-A) : gorges au pas de 1/4 po. */
const gorges = (r, x0, x1, n) => { const p = (x1 - x0) / n, o = []; for (let i = 0; i < n; i++) { const a = x0 + i * p; o.push([r, a], [r, a + p * 0.55], [r - 0.0025, a + p * 0.6], [r - 0.0025, a + p * 0.95]); } o.push([r, x1]); return o; };

export function P024(api, o = {}) { return allege(o.leger, () => P024x(api, o)); }
function P024x(api, { leger = false, rouge = false, mandrinRouge = false } = {}) {
  const m = C.rouge, E = ENTR, K = leger ? { noLabel: true } : {}, { x } = CARTER;
  api.part('10', carter(m), [0, 0, 0], K);
  api.part('11', couvercle(m), [0, 0.3, 0], K);
  const zs = [[-0.169, 0], [-0.04, 0], [0.133, 0], [0.305, 0], [0.436, 0]].map((v) => v[0]);
  for (const [X, Z] of [...zs.map((z) => [-0.0985, z]), ...zs.map((z) => [0.0985, z]), [0, -0.169], [0, 0.436]]) {
    api.part('38', fendue([X, 0.186, Z], 'y', PO14), [0, 0.36, 0], { noLabel: true });
    api.part('26', boulon([X, 0.186, Z], 'y', PO14, 0.019, { e: 0.0014 }), [0, 0.42, 0], K);
  }
  // Broche principale : tube Ø 127, filets aux deux bouts, rainure des clavettes de mors.
  api.part('17', leger ? tour([[0.0525, -0.259], [0.0605, -0.255], [0.0605, 0.296], [0.0525, 0.296], [0.0525, -0.259]], C.acier, 40) : fondre(tour([[0.0525, -0.259], [0.0565, -0.259], ...gorges(0.0605, -0.255, -0.16, 12), [0.0605, -0.12], [0.0615, -0.12], [0.0615, 0.135], [0.0605, 0.135], ...gorges(0.0605, 0.172, 0.286, 16), [0.057, 0.296], [0.0525, 0.296], [0.0525, -0.259]], C.acier, 48)), [0, 0, 0], K);
  // Palier avant : corps, bride du mandrin percée, chanfrein, graisseurs.
  api.part('20', fondre(tour([[0.1, 0.05], [0.117, 0.05], [0.117, 0.105], [0.14, 0.105], [0.14, 0.127], [0.1275, 0.134], [0.1275, 0.168], [0.166, 0.168], [0.168, 0.17], [0.168, 0.193], [0.166, 0.195], [0.128, 0.195], [0.128, 0.179], [0.072, 0.179], [0.072, 0.135], [0.1, 0.135], [0.1, 0.05]], m, 56),
    bossage([0.119, 0.1415, 0], [0, 1, 0], 0.006, 0.004, m)), [0.24, 0, 0], K);
  for (const [y, z] of cour(8, 0.1135, 22.5)) api.part('31', boulon([0.179, y, z], 'x', PO12, 0.0762, { m: 'blackOxide', tete: 'socket' }), [0.34, 0, 0], K);
  // Palier arrière et ses huit vis.
  api.part('16', fondre(tour([[0.094, -0.122], [0.094, -0.069], [0.0968, -0.069], [0.0968, -0.105], [0.144, -0.105], [0.144, -0.12], [0.142, -0.122], [0.12, -0.122], [0.116, -0.14], [0.1, -0.1525], [0.071, -0.1525], [0.071, -0.122], [0.094, -0.122]], m, 48)), [-0.2, 0, 0], K);
  for (const [y, z] of cour(8, 0.1315, 0)) api.part('28', boulon([-0.122, y, z], '-x', PO12, 0.032), [-0.32, 0, 0], K);
  for (const s of [-1, 1]) api.part('33', G(T(S.nut(0.0118, 0.012, 'blackOxide', { axis: 'x' }), [-0.1475, s * 0.09, 0])), [-0.28, 0, 0], K);
  // Colonne arrière : bague de poussée, écrous de blocage, chapeau.
  api.part('15', tx([...arc(0, 0, 0.0945, 0, 350, 36)], 0.0215, 'darkSteel', { x: -0.1675, trous: [[0, 0, 0.0612]] }), [-0.42, 0, 0], K);
  const encoche = (R, n, l, p) => { const o = []; for (let i = 0; i < n; i++) { const a = (360 * i) / n, h = ((l / 2 / R) * 180) / PI; o.push(...arc(0, 0, R, a + h, a + 360 / n - h, 6), ...arc(0, 0, R - p, a + 360 / n - h, a + 360 / n + h, 1)); } return o; };
  api.part('8', fondre(tx(encoche(0.1, 4, 0.018, 0.007), 0.0355, C.acier, { x: -0.196, trous: [[0, 0, 0.0612]] }), G(cour(9, 0.079, 20).map(([y, z]) => T(S.cyl(0.0088, 0.002, 'blackOxide', { axis: 'x', seg: 12 }), [-0.2139, y, z])))), [-0.5, 0, 0], K);
  api.part('7', tx(encoche(0.08, 3, 0.014, 0.006), 0.03, C.acier, { x: -0.232, trous: [[0, 0, 0.0612]] }), [-0.58, 0, 0], K);
  api.part('9', tour([[0.0395, -0.276], [0.0395, -0.262], [0.0525, -0.25], [0.0525, -0.2475], [0.08, -0.2475], [0.08, -0.273], [0.077, -0.276], [0.0395, -0.276]], C.acier, 44), [-0.68, 0, 0], K);
  for (const [y, z] of cour(6, 0.068, 30)) api.part('29', boulon([-0.2685, y, z], '-x', 0.0079, 0.038, { m: 'blackOxide', tete: 'socket' }), [-0.78, 0, 0], K);
  // Adaptateur de transmission (avant) et ses sept vis noyées.
  const dp = [0, E.y, E.z];
  api.part('18', fondre(P2(tx(contourAdapt(), 0.028, m, { x: 0.119, trous: [[0, 0, 0.066], ...[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => [a * 0.0885, b * 0.0885, 0.0088])] }), dp), bague(0.04, 0.0845, 0.052, 0.107, m, 36, dp)), [0.24, 0, 0.06], K);
  for (const a of [0, 45, 90, 135, 180, 225, 315]) { const [y, z] = cour(1, 0.098, a, E.y, E.z)[0]; api.part('30', boulon([0.1215, y, z], 'x', PO12 * 0.9, 0.025, { m: 'blackOxide', tete: 'socket' }), [0.34, 0, 0.06], K); }
  // Couvercle de pompe (arrière), bouchon de visite.
  api.part('14', tour([[0.0125, -0.117], [0.0125, -0.095], [0.065, -0.095], [0.065, -0.105], [0.0925, -0.105], [0.0925, -0.1155], [0.0905, -0.1175], [0.0125, -0.117]], m, 40, dp), [-0.24, 0, 0.06], K);
  for (const [y, z] of cour(8, 0.079, 22.5, E.y, E.z)) api.part('27', boulon([-0.1175, y, z], '-x', PO38, 0.0254), [-0.32, 0, 0.06], K);
  for (const [y, z] of cour(4, 0.043, 45, E.y, E.z)) {
    api.part('38', fendue([-0.1175, y, z], '-x', PO14), [-0.38, 0, 0.06], { noLabel: true });
    api.part('26', boulon([-0.1175, y, z], '-x', PO14, 0.02, { e: 0.0014 }), [-0.42, 0, 0.06], K);
  }
  for (const [y, z] of cour(4, 0.056, 0, E.y, E.z)) api.part('32', G(T(S.nut(0.009, 0.0095, 'blackOxide', { axis: 'x' }), [-0.1135, y, z])), [-0.36, 0, 0.06], K);
  api.part('25', fondre(tour([[0, -0.115], [0.027, -0.115], [0.027, -0.094], [0, -0.094]], 'zinc', 28, [0, 0.09, 0.164]), G(T(S.extrude(conge([[-0.036, -0.018], [0.036, -0.018], [0.036, 0.018], [-0.036, 0.018]], 0.016), 0.006, 'zinc'), [-0.109, 0.09, 0.164], [0, PI / 2, PI / 2]))), [-0.24, 0.05, 0], K);
  for (const s of [-1, 1]) api.part('26', boulon([-0.112, 0.09 + s * 0.0305, 0.164], '-x', PO14, 0.019), [-0.32, 0.05, 0], { noLabel: true });
  api.part('34', graisseur([0.119, E.y + 0.148, E.z + 0.02], [0, 1, 0.1], 1.25), [0.2, 0.12, 0.06], K);
  api.part('35', graisseur([-0.1465, 0.092, 0.062], [-1, 1, 0.6]), [-0.3, 0.08, 0.05], K);
  if (!leger) {
    // Intérieur, d'après les coupes A-A, B-B et C-C.
    for (const X of [0.1665, 0.1495]) api.part('1', bague(0.0655, 0.0998, X - 0.013, X, 'rubber'), [0.16, 0, 0]);
    for (const X of [-0.122, -0.138]) api.part('2', bague(0.0615, 0.0705, X - 0.012, X, 'rubber'), [-0.26, 0, 0]);
    api.part('3', fondre(...[0.112, 0.073].map((X) => T(S.bearing(0.0999, 0.0616, 0.0385, C.acier, { axis: 'x' }), [X, 0, 0]))), [0.2, 0, 0]);
    api.part('4', T(S.bearing(0.0625, 0.0402, 0.022, C.acier, { axis: 'x' }), [0.064, E.y, E.z]), [0.14, 0, 0]);
    api.part('5', T(S.bearing(0.06, 0.0326, 0.023, C.acier, { axis: 'x' }), [-0.0835, E.y, E.z]), [-0.14, 0, 0]);
    api.part('6', fondre(bague(0.0616, 0.0725, -0.115, -0.069, C.acier), bague(0.0835, 0.09, -0.115, -0.069, C.acier), G([-0.081, -0.103].flatMap((X, k) => cour(19, 0.078, k * 9).map(([y, z]) => T(S.cyl(0.0062, 0.018, 'chrome', { axis: 'x', seg: 10 }), [X, y, z])))), bague(0.075, 0.081, -0.0935, -0.0905, C.laiton)), [-0.16, 0, 0]);
    api.part('12', bague(0.0616, 0.0653, 0.131, 0.17, N.usine), [0.28, 0, 0]);
    api.part('13', bague(0.0608, 0.0613, -0.156, -0.119, N.usine), [-0.36, 0, 0]);
    api.part('19', bague(0.0616, 0.075, 0.03, 0.053, N.usine), [0.1, 0, 0]);
    api.part('21', bague(0.0616, 0.071, -0.069, -0.055, N.usine), [-0.1, 0, 0]);
    for (const s of [-1, 1]) api.part('22', G(bloc(-0.05, 0.026, s * 0.0585, s * 0.0685, -0.0095, 0.0095, C.acier, 0.003)), [0, s * 0.18, 0]);
    api.part('23', fondre(pignon(28, 0.0148, 0, 0, 0.0616), pignon(28, -0.0148, 0, 0, 0.0616), bague(0.0616, 0.083, -0.054, 0.0295, 'darkSteel')), [0, 0, 0]);
    const drv = [0, E.y, E.z];
    api.part('24', fondre(tour([[0.0175, 0.09], [0.0175, 0.045], [0, 0.03], [0, -0.1], [0.0325, -0.1], [0.0325, -0.072], [0.036, -0.07], [0.031, -0.045], [0.031, 0.045], [0.0455, 0.05], [0.0455, 0.053], [0.0401, 0.053], [0.0401, 0.09], [0.0175, 0.09]], C.acier, 32, drv), pignon(10, 0.0148, E.y, E.z, 0.02), pignon(10, -0.0148, E.y, E.z, 0.02)), [0, 0, 0.3]);
    api.part('39', chaine(), [0, 0.42, 0]);
    api.part('36', T(S.torus(0.0265, 0.0016, 'rubber', { axis: 'x' }), [-0.1, 0.09, 0.164]), [-0.18, 0.05, 0]);
    for (const X of [0.15, -0.138]) api.part('37', T(S.torus(0.0612, 0.0018, 'rubber', { axis: 'x' }), [X, 0, 0]), [X * 2.2, 0, 0]);
  }
  api.part('p9', sous(api, 'P022', [0.195, 0, 0], null, { rouge: rouge || mandrinRouge, leger: true }, [-0.04, 0.29, -0.15, 0.15, -0.15, 0.15]), [0.5, 0, 0]);
  return { view: { dir: [1, 0.75, 0.55] } };
}
const P2 = (o, p) => { const g = G(o); g.position.set(...p); return g; };
