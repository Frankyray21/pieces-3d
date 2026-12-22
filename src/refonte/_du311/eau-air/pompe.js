// Pompe à eau à trois pistons : P340 (pompe détaillée), P326 (ensemble TVK), P338 (ensemble roues).
// Repère de construction : arbre selon X à y = 0,100, accouplement et moteur vers +X, culasse et orifices vers +Z ; origine au
// plan de pose (dessous des semelles), à l'aplomb de l'arbre et du milieu du carter. Les roues tournent l'ensemble de 180 degrés (index.js).
import * as P from './pieces.js';
import { S, THREE, M, G, T, PI, rad, fondre, tz, tx, ty, bloc, conge, prise, etat, N, J, vers, plus, cyl, tube, hexa, soud } from './pieces.js';
import { poser, prisesDe, arc } from '../outils.js';
import { mat } from '../../../viewer/materials.js';

const bas = [0, -1, 0], haut = [0, 1, 0], av = [1, 0, 0], ar = [-1, 0, 0], zz = [0, 0, 1], mz = [0, 0, -1], DN = { noLabel: true };
const Y = 0.1, ZF = 0.206, XC = [-0.045, 0, 0.045], COL = 'blackCast', INX = 'inox';

/** Peau lisse : sections [z, demi-largeur, y0, y1, rayon] à coins arrondis, bouts fermés. */
function peau(sec, m, q = 6) {
  const pos = [], idx = [], n = 4 * (q + 1);
  for (const [z, hx, y0, y1, r] of sec) for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) for (let i = 0; i <= q; i++) {
    const a = rad(a0 + (90 * i) / q); pos.push(sx * (hx - r) + r * Math.cos(a), (sy > 0 ? y1 - r : y0 + r) + r * Math.sin(a), z);
  }
  for (let j = 0; j < sec.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + ((i + 1) % n), c = a + n, d = b + n; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const fond = (j, s) => { const p = pos.slice(j * n * 3, (j + 1) * n * 3), i2 = []; for (let i = 1; i < n - 1; i++) s ? i2.push(0, i, i + 1) : i2.push(0, i + 1, i); const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); h.setIndex(i2); h.computeVertexNormals(); return new THREE.Mesh(h, mat(m)); };
  return G(new THREE.Mesh(g, mat(m)), fond(0, false), fond(sec.length - 1, true));
}
const rrp = (hx, y0, y1, r) => conge([[-hx, y0], [hx, y0], [hx, y1], [-hx, y1]], r, 6);

// ---------------------------------------------------------------- pièces de la pompe
const carter = () => {
  const l = etat.l, g = G(peau([[-0.048, 0.0885, 0.0395, 0.1765, 0.014], [0.0, 0.0885, 0.0395, 0.1725, 0.016], [0.045, 0.086, 0.043, 0.1665, 0.018], [0.1, 0.0785, 0.0505, 0.1565, 0.017], [0.15, 0.071, 0.056, 0.1475, 0.014], [0.178, 0.0665, 0.0575, 0.1435, 0.012], [0.194, 0.0665, 0.0575, 0.1425, 0.012]], COL));
  g.add(tz(rrp(0.0915, 0.0365, 0.1795, 0.013), 0.011, COL, { z: -0.0495, bevel: 0.0012 }), tz(rrp(0.0685, 0.0555, 0.1445, 0.011), 0.013, COL, { z: 0.1995, bevel: 0.0015 }));
  for (const s of [-1, 1]) {
    g.add(vers([s * 0.079, Y, 0], [s, 0, 0], cyl(0.053, 0, 0.0135, COL, 44)));
    g.add(vers([s * 0.066, 0.101, 0.163], [s, 0, 0], cyl(0.0165, -0.004, 0.0065, COL, 28), T(S.shell(0.0165, 0.0135, 0.002, COL, { seg: 28 }), [0, 0.0072, 0]))); // bossages latéraux
    g.add(bloc(s * 0.0685, s * 0.044, 0, 0.066, 0.155, 0.176, COL, 0.002), bloc(s * 0.0685, s * 0.036, 0, 0.0085, 0.148, 0.183, COL, 0.002), vers([s * 0.0686, 0.031, 0.1655], [s, 0, 0], cyl(0.0042, -0.002, 0.0003, 'black', 14)));
    if (!l) g.add(bloc(s * 0.0785, s * 0.0845, 0.094, 0.106, 0.05, 0.142, COL, 0.002));
  }
  for (const s of [-1, 1]) g.add(bloc(s * 0.082, s * 0.05, 0, 0.05, -0.052, -0.034, COL, 0.002));
  g.add(cyl(0.026, 0.156, 0.166, COL, 34).translateZ(0.05)); // goulot de remplissage
  return fondre(g);
};
const couvercle = () => fondre(tz(rrp(0.0905, 0.0375, 0.1785, 0.013), 0.007, M.alu, { z: -0.0595, bevel: 0.0016 }), tz(rrp(0.07, 0.056, 0.16, 0.012), 0.005, M.alu, { z: -0.064, bevel: 0.002 }), vers([0, Y - 0.002, -0.066], mz, cyl(0.0175, 0, 0.004, M.alu, 34)), vers([0, 0.055, -0.0625], mz, cyl(0.0125, 0, 0.004, M.alu, 26)));
const visCouvercle = () => [[-0.079, 0.049], [0.079, 0.049], [0.079, 0.166], [-0.079, 0.166], [0, 0.168], [0.0, 0.0445]].map(([x, y], i) => [i > 3 ? (i === 4 ? 0.028 : 0.038) : x, y, -0.0632]);
const jauge = () => fondre(vers([0, Y - 0.002, -0.0698], mz, hexa(0.03, 0, 0.0075, 'zinc'), cyl(0.0125, 0.007, 0.009, 'zinc', 28), cyl(0.0095, 0.0085, 0.0096, 'glass', 24), cyl(0.002, 0.009, 0.0102, 'red', 12)));
const bouchonH = () => T(fondre(cyl(0.02, 0.156, 0.168, 'plastic', 30), hexa(0.047, 0.166, 0.179, 'plastic'), cyl(0.021, 0.178, 0.1825, 'plastic', 34), cyl(0.0014, 0.182, 0.1829, 'black', 8)), [0, 0, 0.05]);
const palier = (s) => fondre(vers([s * 0.0928, Y, 0], [s, 0, 0], ty(conge([[-0.041, -0.041], [0.041, -0.041], [0.041, 0.041], [-0.041, 0.041]], 0.014, 7).reverse(), 0.0085, COL, { y: 0.00425, trous: [[0, 0, s > 0 ? 0.0158 : 0.03]], bevel: 0.001 }), s > 0 ? tube(0.03, 0.0162, 0.008, 0.0125, COL, 40) : tube(0.031, 0.0285, 0.0082, 0.0095, COL, 36), s > 0 ? tube(0.0168, 0.0152, 0.0085, 0.0118, 'black', 30) : null));
const visPalier = (s) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [s * 0.1013, Y + a * 0.0325, b * 0.0325]);
const cone = () => fondre(vers([-0.1016, Y, 0], ar, ty(conge([[-0.041, -0.041], [0.041, -0.041], [0.041, 0.041], [-0.041, 0.041]], 0.014, 7).reverse(), 0.0025, 'plastic', { y: 0.00125 }), S.lathe([[0, 0.002], [0.031, 0.002], [0.029, 0.006], [0.0205, 0.056], [0.017, 0.062], [0, 0.0635]], 'plastic', { seg: 36 })));
/** Barillet commun des culasses : trois lobes. */
const lobes = (z0, z1, r, m) => XC.map((x) => vers([x, Y, z0], zz, cyl(r, 0, z1 - z0, m, 36)));
const admission = () => fondre(tz(rrp(0.0665, 0.06, 0.14, 0.01), 0.008, INX, { z: 0.2105, bevel: 0.001 }), lobes(0.212, 0.246, 0.0245, INX), bloc(-0.046, 0.046, 0.0745, 0.1235, 0.214, 0.243, INX, 0.006),
  ...[-1, 1].map((s) => G(vers([s * 0.045, 0.085, 0.2295], bas, tube(0.0235, N[16], 0, 0.034, INX, 32), P.fondNoir(N[16], 0.02)))), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => vers([a * 0.064, Y + b * 0.0265, 0.206], zz, tube(0.0088, 0.0052, 0, 0.012, INX, 20))));
const refoulement = () => {
  const g = G(lobes(0.264, 0.304, 0.0238, INX), bloc(-0.05, 0.05, 0.0775, 0.1225, 0.268, 0.3, INX, 0.007));
  for (const s of [-1, 1]) {
    g.add(vers([s * 0.045, Y, 0.3], zz, tube(0.0212, N[12], 0, 0.018, INX, 32), P.fondNoir(N[12], 0.006)));
    for (const b of [-1, 1]) g.add(vers([s * 0.064, Y + b * 0.0265, 0.266], zz, tube(0.0118, 0.005, 0, 0.038, INX, 24)), bloc(s * 0.05, s * 0.064, Y + b * 0.0265 - 0.008, Y + b * 0.0265 + 0.008, 0.27, 0.299, INX, 0.003));
  }
  g.add(vers([0, 0.118, 0.285], haut, tube(0.0215, N[12], 0, 0.03, INX, 32), P.fondNoir(N[12], 0.018)));
  return fondre(g);
};
const PORTS = { haut: [[0, 0.148, 0.285], haut], avG: [[-0.045, Y, 0.318], zz], avD: [[0.045, Y, 0.318], zz], basG: [[-0.045, 0.051, 0.2295], bas], basD: [[0.045, 0.051, 0.2295], bas], drain: [[0, 0.055, -0.0665], mz] };
const TIR = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a * 0.064, Y + b * 0.0265]);
/** Arbre à trois excentriques, axe X ; rainure de clavette à droite. */
const vilebrequin = (l) => {
  const g = G(vers([0, Y, 0], av, cyl(0.0148, -0.094, 0.151, 'steel', 34), cyl(0.0175, -0.071, -0.0635, 'steel', 30), cyl(0.0175, 0.0635, 0.071, 'steel', 30)), bloc(0.112, 0.1465, Y + 0.0115, Y + 0.0151, -0.004, 0.004, 'black', 0.0006));
  if (!l) XC.forEach((x, i) => { const a = (i * 2 * PI) / 3; g.add(vers([x - 0.0125, Y + Math.cos(a) * 0.0125, Math.sin(a) * 0.0125], av, cyl(0.0265, 0, 0.025, 'steel', 40))); });
  XC.slice(0, 2).forEach((x) => l || g.add(vers([x + 0.0125, Y, 0], av, cyl(0.033, 0, 0.02, 'castIron', 40))));
  return fondre(g);
};

/** Extérieur seul, en une pièce (P326 rép. 6 ; vue d'ensemble). bouchon : le bouchon de vidange est posé. */
function exterieur(bouchon) {
  const g = G(carter(), couvercle(), jauge(), bouchonH(), palier(1), palier(-1), admission(), refoulement(), fondre(vers([0.09, Y, 0], av, cyl(0.0148, 0, 0.061, 'steel', 30)), bloc(0.112, 0.1465, Y + 0.0115, Y + 0.0151, -0.004, 0.004, 'black', 0.0006)));
  g.add(...lobes(0.245, 0.266, 0.0195, INX), S.boltSet(visCouvercle(), 0.0063, 0.004, 'zinc', { axis: '-z' }), S.boltSet(visPalier(1), 0.0063, 0.004, 'zinc', { axis: 'x' }));
  for (const [x, y] of TIR) g.add(vers([x, y, 0.2], zz, cyl(0.0052, 0, 0.124, 'inox', 16), tube(0.0098, 0.0052, 0.1042, 0.1062, 'inox', 20), hexa(0.0159, 0.1062, 0.1145, 'inox')));
  if (bouchon) g.add(P.bouchon(...PORTS.drain, 0.0066));
  return fondre(g);
}

// P340. Une pièce par exemplaire ; éclatement dans l'axe : arbre et paliers selon X, culasse et pistons vers +Z, couvercle vers -Z.
export const P340 = (api, o = {}) => {
  const pr = Object.fromEntries(Object.entries(PORTS).map(([k, [p, d]]) => [k, prise(p, d)]));
  if (etat.l) { api.part('2', exterieur(!o.monte), [0, 0, 0]); return { view: { prises: pr } }; }
  const A = (r, x, e, i = 0) => api.part(r, x, e, { noLabel: i > 0 });
  const an = (p, d, re, ri, a, b, m) => vers(p, d, tube(re, ri, a, b, m, 36)), jo = (p, d, R, r, m = 'rubber') => vers(p, d, S.torus(R, r, m));
  A('2', carter(), [0, 0, 0]);
  // carter : remplissage, couvercle, jauge, vidange
  A('5', bouchonH(), [0, 0.12, 0]); A('4', jo([0, 0.1662, 0.05], haut, 0.022, 0.0016), [0, 0.07, 0]);
  A('8', couvercle(), [0, 0, -0.12]); A('6', T(S.tube([...rrp(0.0855, 0.0425, 0.1735, 0.012).map(([x, y]) => [x, y, -0.0555])], 0.0014, 'rubber', { closed: true, seg: 90, sharp: true }), [0, 0, 0]), [0, 0, -0.06]);
  visCouvercle().forEach((p, i) => A('11', T(S.bolt(0.0063, 0.016, 'zinc', { axis: '-z', washer: true }), p), [0, 0, -0.19], i));
  A('7', jauge(), [0, 0, -0.24]); A('1', an([0, Y - 0.002, -0.0692], mz, 0.0155, 0.0098, -0.0006, 0.0006, 'rubber'), [0, 0, -0.18]);
  if (!o.monte) A('10', P.bouchon(...PORTS.drain, 0.0066), [0, 0, -0.24]); // remplacé par l'adaptateur de vidange dans P338
  A('9', jo([0, 0.055, -0.0668], mz, 0.0083, 0.0011), [0, 0, -0.19]);
  // vilebrequin et paliers
  A('12', vilebrequin(false), [0, 0.28, 0]);
  [1, -1].forEach((s, i) => {
    const d = [s, 0, 0], q = (x) => [s * x, Y, 0], b = G(tube(0.031, 0.0265, 0, 0.0155, 'steel', 40), tube(0.0195, 0.0149, 0, 0.0155, 'steel', 36)), e = (k) => [s * k, 0.28, 0];
    for (let k = 0; k < 11; k++) b.add(S.ball(0.0038, 'chrome', { pos: [Math.cos((k * 2 * PI) / 11) * 0.023, 0.00775, Math.sin((k * 2 * PI) / 11) * 0.023] }));
    A('13', vers(q(0.0735), d, fondre(b)), e(0.09), i); A('14', an(q(0.0893), d, 0.0245, 0.0149, 0, 0.0065, 'rubber'), e(0.14), i);
    A('15', jo(q(0.0923), d, 0.0335, 0.0014), e(0.18), i); A('16', palier(s), [s * 0.16, 0, 0], i);
    visPalier(s).forEach((p, j) => A('19', T(S.bolt(0.0063, 0.018, 'zinc', { axis: s > 0 ? 'x' : '-x' }), s > 0 ? p : [p[0] - 0.0025, p[1], p[2]]), [s * 0.24, 0, 0], i * 4 + j));
  });
  A('18', cone(), [-0.32, 0, 0]);
  // trois lignes de piston
  const Zq = (z) => (x) => [x, Y, z];
  XC.forEach((x, i) => {
    const a = (i * 2 * PI) / 3, cy = Y + Math.cos(a) * 0.0125, cz = Math.sin(a) * 0.0125, zp = 0.088 + cz, c = new THREE.Vector3(0, Y - cy, zp - cz), L = c.length(), u = c.normalize().toArray(), P0 = [x, cy, cz];
    const bielle = G(vers([x - 0.0105, cy, cz], av, tube(0.0345, 0.0268, 0, 0.021, M.alu, 40)), vers([x - 0.0085, Y, zp], av, tube(0.0125, 0.0066, 0, 0.017, M.alu, 28)), P.base(P0, u, av, tz(conge([[-0.0145, 0.032], [0.0145, 0.032], [0.009, L - 0.01], [-0.009, L - 0.01]], 0.002).map(([p, q]) => [p, q]), 0.0125, M.alu, { bevel: 0.0014 }).rotateY(PI / 2)));
    A('20', fondre(bielle), [0, 0.28, 0.02], i);
    A('22', vers([x - 0.012, Y, zp], av, cyl(0.0064, 0, 0.024, 'chrome', 22)), [0, 0.12, 0.08], i);
    const E = (k) => [0, 0, 0.1 + k], z0 = zp;
    A('21', fondre(vers([x, Y, z0 - 0.011], zz, cyl(0.0145, 0, 0.09 - cz, 'steel', 32), cyl(0.0085, 0.09 - cz, 0.14 - cz, 'steel', 22), cyl(0.0052, 0.139 - cz, 0.183 - cz, 'steel', 18), P.filet(0.0052, 0.17 - cz, 0.186 - cz, 'steel')), bloc(x - 0.0155, x + 0.0155, Y - 0.007, Y + 0.007, z0 - 0.007, z0 + 0.007, 'steel', 0.002)), E(0.0), i);
    // de l'arrière vers l'avant : joint d'huile, déflecteur, rondelle, manchon céramique et ses joints
    A('24', an(Zq(0.186)(x), zz, 0.0205, 0.0147, 0, 0.0075, 'rubber'), E(0.05), i); A('25', an(Zq(0.1945)(x), zz, 0.0185, 0.0087, 0, 0.0022, 'rubber'), E(0.075), i);
    A('23', an(Zq(0.1972)(x), zz, 0.0125, 0.0087, 0, 0.0012, 'steel'), E(0.09), i);
    A('27', an(Zq(0.1988)(x), zz, 0.0128, 0.0087, 0, 0.0305, 'white'), E(0.13), i); A('26', jo(Zq(0.2)(x), zz, 0.0095, 0.0009), E(0.105), i * 2); A('26', jo(Zq(0.227)(x), zz, 0.0095, 0.0009), E(0.17), 1); A('28', an(Zq(0.2288)(x), zz, 0.0115, 0.0088, 0, 0.0012, M.polymereBlanc), E(0.18), i);
    A('29', an(Zq(0.206)(x), zz, 0.0205, 0.0132, 0, 0.0115, 'brass'), E(0.215), i); A('30', an(Zq(0.218)(x), zz, 0.0203, 0.013, 0, 0.0075, 'rubber'), E(0.24), i);
    // piston, coupelle, soupape d'admission
    const F = (k) => [0, 0, 0.36 + k];
    A('33', an(Zq(0.2305)(x), zz, 0.0165, 0.0095, 0, 0.0028, 'inox'), F(0), i); A('34', an(Zq(0.234)(x), zz, 0.0165, 0.0054, 0, 0.0085, 'inox'), F(0.03), i); A('34B', vers(Zq(0.243)(x), zz, S.lathe([[0.0056, 0], [0.0163, 0], [0.0174, 0.0075], [0.0145, 0.0075], [0.0135, 0.0032], [0.0056, 0.0032]], M.polymereBlanc, { seg: 34 })), F(0.055), i);
    A('35', an(Zq(0.2464)(x), zz, 0.0092, 0.0054, 0, 0.0065, 'inox'), F(0.08), i); A('36', an(Zq(0.2532)(x), zz, 0.0138, 0.0054, 0, 0.0026, 'inox'), F(0.1), i); A('37', vers(Zq(0.256)(x), zz, S.lathe([[0.0054, 0.0008], [0.0105, 0], [0.0105, 0.001], [0.0054, 0.0018]], 'steel', { seg: 26 })), F(0.12), i);
    A('38', fondre(vers(Zq(0.2582)(x), zz, tube(0.0052, 0.005, 0, 0.007, 'inox', 12), hexa(0.0128, 0, 0.0052, 'inox'), ...[0, 1, 2].map((k) => T(G(bloc(-0.0055, 0.0055, 0.0052, 0.0078, 0.0016, 0.0038, 'inox')), null, [0, (k * PI) / 1.5, 0])))), F(0.14), i);
    A('39', fondre(vers([x, Y - 0.009, 0.2645], haut, cyl(0.0008, 0, 0.018, 'steel', 8), T(S.torus(0.0016, 0.0008, 'steel', { axis: 'x' }), [0, 0.019, 0]))), F(0.165), i);
    A('41', an(Zq(0.2462)(x), zz, 0.0205, 0.0176, 0, 0.0205, 'inox'), F(0.23), i); A('40', jo(Zq(0.2475)(x), zz, 0.0208, 0.001), F(0.2), i * 2); A('40', jo(Zq(0.2655)(x), zz, 0.0208, 0.001), F(0.265), 1);
    // soupape de refoulement
    const H = (k) => [0, 0, 0.66 + k];
    A('42', jo(Zq(0.2692)(x), zz, 0.0165, 0.001), H(0), i); A('66', an(Zq(0.2703)(x), zz, 0.0178, 0.0155, 0, 0.0012, M.polymereBlanc), H(0.015), i); A('43', an(Zq(0.2716)(x), zz, 0.0172, 0.0105, 0, 0.0072, 'inox'), H(0.035), i);
    A('44', vers(Zq(0.279)(x), zz, S.lathe([[0, 0], [0.0125, 0.0002], [0.0132, 0.0025], [0.0095, 0.0045], [0, 0.0048]], M.polymereBlanc, { seg: 30 })), H(0.06), i); A('45', vers(Zq(0.2885)(x), zz, S.spring(0.0075, 0.0009, 0.0095, 4, 'inox', { perTurn: 14, radial: 6 })), H(0.085), i);
    A('46', fondre(vers(Zq(0.284)(x), zz, tube(0.0168, 0.0148, 0, 0.0125, M.polymere, 30), cyl(0.0145, 0.0105, 0.0125, M.polymere, 28))), H(0.11), i);
  });
  // culasses et tirants
  A('31', admission(), [0, 0, 0.4]); A('52', refoulement(), [0, 0, 0.86]);
  TIR.forEach(([x, y], i) => {
    const z = (k) => [x, y, k];
    A('3', vers(z(0.185), zz, P.filet(0.0052, 0, 0.012, 'inox'), cyl(0.005, 0.011, 0.024, 'inox', 14)), [0, 0, 0.12], i);
    A('47', fondre(vers(z(0.2125), zz, cyl(0.0052, 0, 0.1005, 'inox', 18), P.filet(0.0052, 0.1, 0.1135, 'inox'))), [0, 0, 0.56], i);
    A('48', an(z(0.2182), zz, 0.0098, 0.0054, 0, 0.0015, 'inox'), [0, 0, 0.6], i); A('49', an(z(0.2198), zz, 0.0098, 0.0054, 0, 0.0006, 'inox'), [0, 0, 0.615], i); A('50', an(z(0.2205), zz, 0.0098, 0.0054, 0, 0.0004, 'brass'), [0, 0, 0.63], i);
    A('55', an(z(0.3042), zz, 0.0098, 0.0054, 0, 0.002, 'inox'), [0, 0, 0.93], i); A('53', vers(z(0.3063), zz, P.hexaCreux(0.0159, 0.0001, 0.0083, 0.0053, 'inox')), [0, 0, 0.97], i);
  });
  A('51', an([TIR[0][0], TIR[0][1], 0.2212], zz, 0.0098, 0.0054, 0, 0.001, 'zinc'), [0, 0, 0.645]);
  if (!o.monte) A('54', P.bouchon(...PORTS.avD, N[12]), [0, 0, 1.0]); else A('54', P.bouchon(...PORTS.avD, N[12]), [0, 0, 0.98]);
  if (!o.monte) A('67', fondre(vers([0.15, 0, 0.15], haut, S.lathe([[0, 0], [0.0175, 0], [0.0175, 0.03], [0.0165, 0.032], [0.0055, 0.062], [0, 0.063]], M.polymere, { seg: 32 }))), [0.06, 0, 0]); // outil de pose des coupelles, non dessiné : posé à côté
  return { view: { prises: pr } };
};

// ---------------------------------------------------------------- ensembles P326 et P338
/** Soupape de décharge réglable (« unloader ») le long de +Y : bout mâle à l'origine, orifice latéral vers +X, manette en T. */
function decharge() {
  const m = 'brass', g = G(P.filet(N[12], -0.009, 0.005, m), hexa(0.0305, 0.004, 0.017, m), cyl(0.0145, 0.016, 0.022, m), S.lathe([[0, 0.021], [0.017, 0.021], [0.0205, 0.025], [0.0205, 0.07], [0.0185, 0.0735], [0, 0.0735]], m, { seg: 34 }));
  g.add(vers([0, 0.046, 0], av, cyl(0.0185, 0.004, 0.028, m, 30), tube(0.0212, N[12], 0.0255, 0.0375, m, 32), P.fondNoir(N[12], 0.0275)));
  g.add(cyl(0.0142, 0.073, 0.118, m, 30), hexa(0.0222, 0.1175, 0.128, m), cyl(0.0058, 0.127, 0.139, 'steel', 18), T(S.cyl(0.0033, 0.056, 'steel', { axis: 'x', seg: 14 }), [0, 0.1345, 0]), S.ball(0.0074, 'steel', { pos: [0, 0.1345, 0] }));
  return fondre(g);
}
/** Té de 3/4 po : centre c, collecteur d, dérivation b ; bouts mâles ou femelles. */
function te34(c, d, b, males) {
  const L = 0.0315, m = 'zinc', md = d.map((x) => -x), g = G(vers(c, d, cyl(0.0172, -0.0195, 0.0195, m, 26)), vers(c, b, cyl(0.0172, 0, 0.0195, m, 26)), T(bloc(-0.0162, 0.0162, -0.0162, 0.0162, -0.0162, 0.0162, m, 0.003), c));
  [[d, 'd'], [md, 'md'], [b, 'b']].forEach(([v, k]) => g.add(males.includes(k) ? vers(plus(c, v, L - 0.001), v, P.filet(N[12], -0.013, 0.01, m)) : vers(plus(c, v, L - 0.0125), v, P.hexaCreux(0.0345, 0, 0.0125, N[12], m))));
  return { o: fondre(g), d: plus(c, d, L), md: plus(c, md, L), b: plus(c, b, L) };
}
const groupe = (tvk) => (api, o = {}) => {
  const pr = {}, l = etat.l, r = tvk
    ? { bride: '1', capot: '2', dech: '3', cone: '4', cle: '5', pompe: '6', mot: '7', acc: '8', orb: '14', dr: '15', v14: '19', v38: '20', vc: '21', rc: '22', r14: '23', r38: '24' }
    : { bride: '1', capot: '2', dech: '3', cone: '4', cle: '5', pompe: '6', mot: '7', acc: '8', orb: '13', dr: '14', v14: '17', v38: '18', vc: '19', rc: '20', r14: '21', r38: '22' };
  let q;
  if (tvk) { api.part('6', exterieur(false), [0, 0, 0]); q = Object.fromEntries(Object.entries(PORTS).map(([k, [p, d]]) => [k, prise(p, d)])); }
  else { const s = poser(api, 'P340', [0, 0, 0], [0, PI, 0], { ...o, monte: true }); api.part('6', s, [0, 0, 0]); q = Object.fromEntries(Object.entries(PORTS).map(([k, [p, d]]) => [k, prise(p, d)])); }
  const Q = (k) => [q[k].p.toArray(), q[k].d.toArray()];
  api.part(r.cone, cone(), [-0.14, 0, 0]);
  // accouplement élastique, clavette
  const moy = (x0, s) => vers([x0, Y, 0], [s, 0, 0], tube(0.0275, 0.0152, -0.012, 0.0, 'castIron', 36), tube(0.0465, 0.0152, 0, 0.0145, 'castIron', 44), ...(l ? [] : [0, 1, 2].map((k) => { const a = (k * 2 * PI) / 3; return T(S.bolt(0.0063, 0.004, 'zinc'), [Math.cos(a) * 0.037, -0.002, Math.sin(a) * 0.037], [PI, 0, 0]); })));
  if (!l) {
    api.part(r.acc, fondre(moy(0.1175, 1), vers([0.132, Y, 0], av, tube(0.0415, 0.02, 0.0002, 0.0118, M.polymere, 44)), moy(0.1585, -1)), [0.12, 0, 0]);
    api.part(r.cle, bloc(0.154, 0.186, Y + 0.0112, Y + 0.0172, -0.003, 0.003, 'steel', 0.0005), [0.2, 0, 0]);
  }
  // capot : tôle pliée en U renversé, volet ovale vissé
  const li = [[-0.103, 0.0016], [-0.0705, 0.0016], [-0.069, 0.004], [-0.069, 0.139], [-0.045, 0.176], [0.045, 0.176], [0.069, 0.139], [0.069, 0.004], [0.0705, 0.0016], [0.103, 0.0016]];
  const cap = G(tx(P.lev(conge(li.map(([a, b], i) => [a, b, i > 2 && i < 7 ? 0.006 : 0]), 0, 4), 0.003), 0.1, 'rougeMRI', { x: 0.1225 }), ty(conge([[0.094, 0], [0.108, -0.024], [0.137, -0.024], [0.151, 0], [0.137, 0.024], [0.108, 0.024]], 0.02, 6).reverse(), 0.0025, 'rougeMRI', { y: 0.1788 }), S.boltSet([[0.0985, 0.1802, 0], [0.1465, 0.1802, 0]], 0.0063, 0.004, 'zinc'));
  api.part(r.capot, fondre(cap), [0, 0.22, 0]);
  [[0.088, -0.09], [0.157, -0.09], [0.088, 0.09], [0.157, 0.09]].forEach(([x, z], i) => { api.part(r.v14, T(S.bolt(0.0063, 0.019, 'zinc'), [x, 0.0052, z]), [0, 0.1, z * 0.6], { noLabel: i > 0 }); if (!l) api.part(r.r14, T(tube(0.0072, 0.0033, 0.0033, 0.005, 'zinc', 20), [x, 0, z]), [0, 0.06, z * 0.6], { noLabel: i > 0 }); });
  // support du moteur : semelle, flasque en arche, deux goussets
  const bx = 0.186, F = G(ty(conge([[0.18, -0.056], [0.284, -0.056], [0.284, 0.056], [0.18, 0.056]], 0.005).reverse(), 0.0127, 'rougeMRI', { y: 0.00635, bevel: 0.0008, trous: [[0.198, -0.0445, 0.005], [0.27, -0.0445, 0.005], [0.198, 0.0445, 0.005], [0.27, 0.0445, 0.005]] }));
  F.add(tx([[-0.0615, 0.0125], [0.0615, 0.0125], ...arc(0, Y, 0.0615, 0, 180, 26)], 0.0127, 'rougeMRI', { x: bx, bevel: 0.0008, trous: [[0, Y, 0.0416], [0, Y + 0.0532, 0.0067], [0, Y - 0.0532, 0.0067]] }));
  for (const s of [-1, 1]) F.add(tz(conge([[0.192, 0.0125], [0.225, 0.0125], [0.192, 0.066]], 0.002), 0.008, 'rougeMRI', { z: s * 0.0565 }));
  if (!l) F.add(soud([[0.1935, 0.0135, -0.05], [0.1935, 0.0135, 0.05]], 0.006), soud([[0.1785, 0.0135, -0.05], [0.1785, 0.0135, 0.05]], 0.006));
  api.part(r.bride, fondre(F), [0.26, 0, 0]);
  [[0.198, -0.0445], [0.27, -0.0445], [0.198, 0.0445], [0.27, 0.0445]].forEach(([x, z], i) => { api.part(r.v38, T(S.bolt(0.0095, 0.0318, 'zinc'), [x, 0.0151, z]), [0.26, 0.1, 0], { noLabel: i > 0 }); if (!l) api.part(r.r38, T(tube(0.0101, 0.005, 0.0128, 0.0149, 'zinc', 22), [x, 0, z]), [0.26, 0.07, 0], { noLabel: i > 0 }); });
  // moteur hydraulique : bride à deux trous, corps cylindrique, bossage des deux orifices en façade
  const xm = 0.1925, mo = G(vers([xm, Y, 0], av, ty(conge([[-0.022, -0.0645], [0.022, -0.0645], [0.0475, -0.02], [0.0475, 0.02], [0.022, 0.0645], [-0.022, 0.0645], [-0.0475, 0.02], [-0.0475, -0.02]], 0.012, 6).reverse(), 0.0145, 'black', { y: 0.00725, bevel: 0.001 }), cyl(0.0413, -0.008, 0.001, 'black', 44), cyl(0.0125, -0.041, -0.006, 'steel', 28), cyl(0.0475, 0.013, 0.022, 'black', 48), S.lathe([[0, 0.02], [0.044, 0.02], [0.0505, 0.031], [0.0505, 0.148], [0.0485, 0.1505], [0.047, 0.1505], [0.0465, 0.1525], [0, 0.1525]], 'black', { seg: 60 })));
  mo.add(tx(conge([[0.0, Y - 0.046], [0.074, Y - 0.046], [0.074, Y + 0.046], [0.0, Y + 0.046]], 0.007), 0.044, 'black', { x: 0.2405, bevel: 0.002 }));
  const pm = [Y + 0.0225, Y - 0.0225].map((y) => [0.2405, y, 0.0742]); for (const p of pm) mo.add(vers(p, zz, tube(0.0165, 0.0096, -0.0005, 0.0004, 'steel', 30)));
  if (!l) mo.add(vers([0.3, Y + 0.0502, 0.004], haut, T(S.nameplate(0.05, 0.022, { material: 'zinc' }), [0, 0, 0], [-PI / 2, 0, 0])), vers([0.2405, Y + 0.046, 0.045], haut, hexa(0.0143, 0, 0.004, 'zinc')));
  api.part(r.mot, fondre(mo), [0.42, 0, 0]);
  [1, -1].forEach((s, i) => { api.part(r.vc, T(S.bolt(0.0127, 0.0318, 'blackOxide', { axis: 'x', head: 'socket' }), [xm + 0.0145 + 0.0034, Y + s * 0.0532, 0]), [0.56, 0, 0], { noLabel: i > 0 }); if (!l) api.part(r.rc, vers([xm + 0.0145, Y + s * 0.0532, 0], av, tube(0.0105, 0.0066, 0.0002, 0.0033, 'steel', 22)), [0.52, 0, 0], { noLabel: i > 0 }); });
  pm.forEach((p, i) => { const a = P.droit(p, zz, 0.0094, J[8]); api.part(r.orb, fondre(a.o), [0.42, 0, 0.07], { noLabel: i > 0 }); let f = a.q; if (tvk) { const c = P.coude(a.q.p.toArray(), zz, [0, -0.7071, 0.7071], J[8], J[8], { ecrou: true, a: 0.026, b: J[8] * 1.6 }); api.part('9', fondre(c.o), [0.42, 0, 0.13], { noLabel: i > 0 }); f = c.q; } pr[i ? 'moteurB' : 'moteurA'] = f; });
  const dr = P.droit(...Q('drain'), 0.0066, J[6]); api.part(r.dr, fondre(dr.o), [0, 0, -0.09]); pr.drain = dr.q;
  const W = (k, x = 0, y = 0) => [x, y, k];
  if (tvk) {
    // refoulement : coude (16), té (17), coude vers la vanne 3 voies (10), soupape de décharge (3) et son retour (12)
    const [p0] = Q('haut'), c = plus(p0, haut, 0.031), e = plus(c, ar, 0.029);
    api.part('16', fondre(vers(p0, haut, P.filet(N[12], -0.01, 0.006)), P.tuyau([plus(p0, haut, 0.003), c, plus(e, av, 0.005)], 0.0172, 'zinc', { rc: 0.016, radial: 24 }), vers(plus(e, av, 0.0125), ar, P.hexaCreux(0.0345, 0, 0.0125, N[12], 'zinc'))), W(0, 0, 0.1));
    const t = te34(plus(e, ar, 0.0325), ar, mz, ['md']); api.part('17', t.o, W(0, -0.07, 0.1));
    const k = P.coude(t.b, mz, ar, N[12], J[8], { a: 0.026, b: 0.021 }); api.part('10', fondre(k.o), W(-0.08, -0.07, 0.1)); pr.vers3voies = k.q;
    api.part('3', P.base(t.d, ar, bas, decharge()), W(0, -0.16, 0.1));
    const s = plus(plus(t.d, ar, 0.046), bas, 0.0375), b = P.droit(s, bas, N[12], J[8]); api.part('12', fondre(b.o), W(0, -0.16, 0.02)); pr.retourMine = b.q;
    const a = P.droit(...Q('avG'), N[12], J[6]); api.part('11', fondre(a.o), W(0.09)); pr.mano = a.q; api.part('18', fondre(P.bouchon(...Q('avD'), N[12])), W(0.09));
    const f = P.droit(...Q('basD'), N[16], J[16]); api.part('13', fondre(f.o), W(0, 0, -0.09)); pr.entreeEau = f.q;
    api.add(P.bouchonCreux(...Q('basG'), N[16])); // second orifice d'admission, bouché avec la pompe
  } else {
    // refoulement : té à dérivation mâle vissé sur la culasse (15), adaptateur (11), soupape de décharge (3) et son retour (12)
    const [p0] = Q('haut'), t = te34(plus(p0, haut, 0.0325), ar, bas, ['b']); api.part('15', t.o, W(0, 0, 0.1));
    const a = P.droit(t.md, av, N[12], J[6]); api.part('11', fondre(a.o), W(0, 0.07, 0.1)); pr.mano = a.q;
    api.part('3', P.base(t.d, ar, bas, decharge()), W(0, -0.12, 0.1));
    const s = plus(plus(t.d, ar, 0.046), bas, 0.0375), b = P.droit(s, bas, N[12], J[8]); api.part('12', fondre(b.o), W(0, -0.12, 0.03)); pr.retourMine = b.q;
    const c = P.droit(...Q('avG'), N[12], J[8]); api.part('12', fondre(c.o), W(0.09), DN); pr.refoulement = c.q;
    // admission : coude mâle 1 po (16), électrovanne (9), coude (10)
    const [pb] = Q('basG'), ce = plus(pb, bas, 0.036), ec = plus(ce, av, 0.036);
    api.part('16', fondre(vers(pb, bas, P.filet(N[16], -0.012, 0.006), hexa(0.0365, 0.005, 0.016)), P.tuyau([plus(pb, bas, 0.01), ce, plus(ec, ar, 0.008)], 0.0195, 'zinc', { rc: 0.018, radial: 24 }), vers(plus(ec, ar, 0.012), av, hexa(0.0365, 0, 0.0085), P.filet(N[16], 0.008, 0.022))), W(0, 0, -0.1));
    const cv = plus(ec, av, 0.0555), v = poser(api, 'P346', cv, null, { ...o, tour: -PI / 2 });
    // axe de passage selon X, bobine vers l'avant (+Z), membrane vers le bas ; la gaine descend le long du châssis
    v.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0)));
    api.part('9', v, W(0, 0.06, -0.1));
    const f = P.coude(plus(ec, av, 0.0555 + 0.0525), av, bas, N[16], J[16]); api.part('10', fondre(f.o), W(0, 0.14, -0.1)); pr.entreeEau = f.q; pr.elec = prisesDe(v).elec;
  }
  return { view: { prises: pr } };
};
export const P326 = groupe(true), P338 = groupe(false);
