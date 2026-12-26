// Pompe à cylindrée variable 1013338 (75 cm³/tr) et ses quatre sections, pages P087 à P095.
// Repère : arbre selon X, plan de joint de la bride en x = 0 (le moteur est du côté +X), fond vers -X, Y vers le haut.
import * as THREE from 'three';
import { S, G, T, P, C, PI, fondre, tourne, vis, visDir, conge, rr, arc, imprime, lunules } from '../commun.js';
import { tx, tz, ty } from './extrusion.js';
import { bouchon, trousBride, surPrise, SAE61 } from './pieces.js';
import { PRISES } from './prises.js';

const FONTE = () => C.grisFonce;
const O = PRISES.P087;
const joint = (r, e, axis, pos, m = 'rubber') => S.torus(r, e, m, { axis, pos });
/** Couronne de filets d'un trou taraudé, vue de face. */
const taraude = (q, r, m = 'steel') => surPrise(fondre(S.lathe([[1.38 * r, -0.004], [1.38 * r, 0], [1.02 * r, 0], [0.92 * r, -0.0025], [0.92 * r, -0.005]], m, { seg: 24 }), S.lathe([[0.93 * r, -0.004], [0, -0.004]].map(([x, y]) => [x, y]), 'rubber', { seg: 20 })), q);

// ------------------------------------------------------------------ P093 : carter et joint d'arbre
/** Carter : bride de montage à quatre fentes, barillet, renforts, plan arrière carré. */
function carter() {
  const m = FONTE();
  // Bride avant : carré à oreilles fendues (dessin P093), haut et bas en U.
  const fente = (z, s) => [[z + 0.0105, s * 0.121], ...arc(z, s * 0.1, 0.0105, 0, s > 0 ? -180 : 180, 8), [z - 0.0105, s * 0.121]];
  const br = [[-0.083, 0.113], [-0.083, -0.113], [-0.075, -0.121], ...fente(-0.058, -1).reverse(), ...fente(0.058, -1).reverse(), [0.075, -0.121], [0.083, -0.113], [0.083, 0.113], [0.075, 0.121], ...fente(0.058, 1), ...fente(-0.058, 1), [-0.075, 0.121]];
  // Plan arrière : carré à coins ronds, quatre taraudages.
  const coins = [[-0.064, 0.064], [0.064, 0.064], [0.064, -0.064], [-0.064, -0.064]];
  const ar = conge([[-0.083, 0.083, 0.02], [0.083, 0.083, 0.02], [0.083, -0.083, 0.02], [-0.083, -0.083, 0.02]], 0, 6);
  const g = G(
    tx(br, 0.018, m, { x: -0.009, trous: [[0, 0, 0.0365]], bevel: 0.002 }),
    S.shell(0.0508, 0.036, 0.013, m, { axis: 'x', pos: [0.0065, 0, 0], seg: 44 }),   // centrage de la bride
    tx(ar, 0.03, m, { x: -0.174, trous: [[0, 0, 0.0685], ...coins.map(([z, y]) => [z, y, 0.0058])], bevel: 0.002 }),
    // Barillet : ventre large derrière la bride, resserré vers elle.
    S.lathe([[0.066, -0.165], [0.081, -0.16], [0.083, -0.145], [0.083, -0.085], [0.079, -0.062], [0.069, -0.036], [0.0625, -0.02], [0.0625, -0.014], [0.03, -0.014], [0.03, -0.03], [0.062, -0.045], [0.0665, -0.07], [0.0665, -0.165]], m, { axis: 'x', seg: 56 }),
  );
  // Deux longerons du haut et du bas (ils relient les coins à la bride), et bossages latéraux du plateau inclinable.
  for (const s of [1, -1]) for (const z of [-0.052, 0.052]) g.add(tz(conge([[-0.165, s * 0.079, 0.004], [-0.1, s * 0.079, 0.02], [-0.05, s * 0.074, 0.02], [-0.016, s * 0.1, 0.006], [-0.012, s * 0.058], [-0.165, s * 0.058]], 0, 5), 0.02, m, { z, bevel: 0.002 }));
  for (const s of [1, -1]) g.add(T(S.cyl(0.031, 0.022, m, { axis: 'z', r2: 0.031, seg: 30 }), [-0.108, 0, s * 0.0745]), T(S.box(0.09, 0.05, 0.02, m, { r: 0.007 }), [-0.1, 0, s * 0.072]));
  // Bossages des orifices de drain, dessus et dessous.
  g.add(S.lathe([[0.026, 0.06], [0.024, 0.0785], [0.0225, 0.083], [0.0185, 0.0835]], m, { pos: [-0.09, 0, 0], seg: 32 }));
  g.add(T(S.lathe([[0.026, 0.06], [0.024, 0.0785], [0.0225, 0.083], [0.0185, 0.0835]], m, { seg: 32 }), [-0.05, 0, 0], [PI, 0, 0]));
  return fondre(g, taraude(O.drainL1, 0.0125), taraude(O.drainL2, 0.0125));
}
const P093 = (api, { sansBouchons = false } = {}) => {
  api.part(3, carter(), [0, 0, 0], { labelAt: [-0.1, 0, 0.08] });
  api.part(2, fondre(S.lathe([[0.0195, 0.002], [0.034, 0.002], [0.034, 0.0085], [0.0325, 0.009], [0.021, 0.009], [0.0185, 0.0075], [0.0185, 0.004], [0.0195, 0.002]], 'rubber', { axis: 'x', seg: 40 })), [0.09, 0, 0]);
  // Anneau élastique : ouvert, deux oreilles percées en haut.
  const a0 = 100, ext = arc(0, 0, 0.0345, a0, a0 + 340, 34), inn = arc(0, 0, 0.0305, a0, a0 + 340, 34).reverse();
  api.part(1, fondre(tx([...ext, ...inn], 0.0014, 'steel', { x: 0.0104 }), ...[100, 80].map((a) => T(S.shell(0.0042, 0.0014, 0.0014, 'steel', { axis: 'x', seg: 14 }), [0.0104, Math.sin(a * PI / 180) * 0.0325, Math.cos(a * PI / 180) * 0.0325]))), [0.16, 0, 0]);
  api.part(5, joint(0.0685, 0.0018, 'x', [-0.1885, 0, 0]), [-0.09, 0, 0]);
  if (!sansBouchons) for (const [ref, q, e] of [[4, O.drainL1, 0.09], [6, O.drainL2, -0.09]]) api.part(ref, G(bouchon(q, 0.0125, { manchon: 0 }), surPrise(S.lathe([[0.0115, 0.0002], [0.0185, 0.0002], [0.0185, 0.0045], [0.017, 0.0055], [0.011, 0.0055]], 'zinc', { seg: 28 }), q), surPrise(T(S.cyl(0.0105, 0.016, 'zinc', { seg: 20 }), [0, -0.008, 0]), q)), [0, e, 0]);
  return { view: { dir: [-0.9, 0.62, 1] } };
};

// ------------------------------------------------------------------ P091 : arbre, fond et bride auxiliaire
const cannele = (x0, x1, r, n) => { const p = []; for (let i = 0; i < n; i++) for (const [t, q] of [[0, 0.88], [0.22, 1], [0.5, 1], [0.72, 0.88]]) { const a = ((i + t) / n) * 2 * PI; p.push([q * r * Math.cos(a), q * r * Math.sin(a)]); } return tx(p, x1 - x0, 'steel', { x: (x0 + x1) / 2 }); };
function fond() {
  const m = FONTE();
  const coins = [[-0.064, 0.064], [0.064, 0.064], [0.064, -0.064], [-0.064, -0.064]];
  // Corps en croix : dégagements aux coins pour les têtes de vis, flancs plats des deux brides.
  const c = conge([[-0.081, 0.05, 0.006], [-0.05, 0.05, 0.01], [-0.05, 0.084, 0.008], [0.05, 0.084, 0.008], [0.05, 0.05, 0.01], [0.081, 0.05, 0.006], [0.081, -0.066, 0.006], [0.05, -0.066, 0.01], [0.05, -0.0815, 0.008], [-0.05, -0.0815, 0.008], [-0.05, -0.066, 0.01], [-0.081, -0.066, 0.006]], 0, 5);
  const base = conge([[-0.083, 0.083, 0.02], [0.083, 0.083, 0.02], [0.083, -0.083, 0.02], [-0.083, -0.083, 0.02]], 0, 6);
  const g = G(
    tx(base, 0.026, m, { x: -0.203, trous: [[0, 0, 0.02], ...coins.map(([z, y]) => [z, y, 0.0068])], bevel: 0.002 }),
    tx(c, 0.042, m, { x: -0.235, trous: [[0, 0, 0.026]], bevel: 0.0025 }),
    // Nez rond qui porte la bride auxiliaire et son couvercle.
    S.lathe([[0.026, -0.283], [0.0615, -0.283], [0.0645, -0.279], [0.0665, -0.262], [0.074, -0.25], [0.074, -0.24], [0.026, -0.24]], m, { axis: 'x', seg: 52 }),
    // Sellette du bloc de commande.
    T(S.box(0.066, 0.024, 0.118, m, { r: 0.004 }), [-0.23, 0.0815, 0]),
    T(S.box(0.05, 0.03, 0.05, m, { r: 0.008 }), [-0.262, 0.062, -0.045]),
  );
  // Plages des brides SAE : aspiration 2 po à -Z, refoulement 1 po à +Z ; quatre taraudages, long côté vertical.
  for (const [q, n, r] of [[O.refoulement, 16, 0.0127], [O.aspiration, 32, 0.0254]]) {
    const { a, b, d } = SAE61[n], w = b + 2.6 * d, h = a + 2.6 * d;
    const pl = T(S.box(w, h, 0.022, m, { r: 0.005 }), [q.p.x, q.p.y, q.p.z - q.d.z * 0.0113]);
    g.add(pl, surPrise(S.lathe([[r * 1.25, 0.0004], [r, 0.0004], [r * 0.96, 0.0002], [0, 0.0003]], 'rubber', { seg: 28 }), q));
    g.add(surPrise(G(S.lathe([[r * 1.45, 0.0], [r * 1.45, 0.0006], [r * 1.0, 0.0006]], 'steel', { seg: 32 }), ...trousBride(n).map(([x, z]) => T(S.lathe([[d * 0.62, 0], [d * 0.62, 0.0007], [d * 0.45, 0.0007], [0, 0.0004]], 'darkSteel', { seg: 16 }), [x, 0, z]))), q, PI / 2));
  }
  g.add(taraude(O.mesureM2, 0.0068));
  g.add(T(S.box(0.03, 0.022, 0.026, m, { r: 0.004 }), [-0.215, -0.0715, 0.05]), T(S.box(0.024, 0.02, 0.026, m, { r: 0.004 }), [-0.222, -0.0745, -0.018]));
  return fondre(g);
}
/** Couvercle « TOP » de la bride auxiliaire (dessin P087) : losange arrondi, deux vis à tête six-pans. */
function couvercle() {
  const m = FONTE(), pts = [...arc(0, 0, 0.0625, 40, 140, 16), ...arc(-0.056, 0, 0.0165, 125, 235, 8), ...arc(0, 0, 0.0625, 220, 320, 16), ...arc(0.056, 0, 0.0165, 305, 415, 8)];
  const g = G(tx(pts, 0.011, m, { x: -0.2895, bevel: 0.0012 }));
  g.add(visDir([[-0.2954, 0, 0.056], [-0.2954, 0, -0.056]], [-1, 0, 0], 0.0127, 'zinc', 0.018));
  const t = imprime('TOP-pompe', 0.042, 0.017, (c, W, H) => { c.fillStyle = '#7c8186'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${H * 0.86}px Arial, sans-serif`; c.fillText('TOP', W / 2, H * 0.54); }, { fond: '#3a3d40' });
  return G(fondre(g), T(t, [-0.2966, 0.008, 0], [0, -PI / 2, 0]));
}
const P091 = (api, { ouvert = false } = {}) => {
  api.part(4, G(fond(), ouvert ? G() : couvercle()), [-0.1, 0, 0], { labelAt: [-0.24, 0.04, 0.09] });
  api.part(3, fondre(
    S.lathe([[0, -0.222], [0.011, -0.222], [0.0125, -0.22], [0.0125, -0.206], [0.0145, -0.205], [0.0145, -0.15], [0.0165, -0.149], [0.0165, -0.142]], 'steel', { axis: 'x', seg: 28 }), cannele(-0.143, -0.103, 0.019, 24),
    S.lathe([[0.0155, -0.104], [0.0155, -0.078], [0.0185, -0.077], [0.0185, -0.058], [0.0255, -0.054], [0.0255, -0.05], [0.02, -0.049], [0.02, -0.026], [0.0193, -0.025], [0.0193, 0.012], [0.0165, 0.015], [0.0155, 0.022], [0, 0.022]], 'steel', { axis: 'x', seg: 32 }), cannele(0.02, 0.064, 0.0165, 14),
    S.lathe([[0, 0.0635], [0.0138, 0.0635], [0.0125, 0.066], [0, 0.066]], 'steel', { axis: 'x', seg: 24 })), [0.2, 0, 0]);
  api.part(1, S.lathe([[0, -0.181], [0.0024, -0.181], [0.0024, -0.178], [0.005, -0.178], [0.005, -0.1865], [0.0036, -0.19], [0, -0.19]].reverse().map(([r, x]) => [r, x]), 'steel', { axis: 'x', seg: 18, pos: [0, -0.045, 0.045] }), [0.06, 0, 0]);
  api.part(2, S.spring(0.0034, 0.0006, 0.017, 7, 'steel', { axis: 'x', pos: [-0.198, -0.045, 0.045], perTurn: 12, radial: 5 }), [0.03, 0, 0]);
  for (const [z, y] of [[-0.064, -0.064], [-0.064, 0.064], [0.064, 0.064], [0.064, -0.064]]) api.part(5, S.bolt(0.0127, 0.05, 'blackOxide', { axis: '-x', head: 'socket', pos: [-0.2165, y, z] }), [-0.16, 0, 0]);
  api.part(6, S.cyl(0.003, 0.016, 'steel', { axis: 'x', pos: [-0.186, 0.05, 0], seg: 14 }), [0.05, 0, 0]);
  // Patte de levage pliée et sa vis (dessous du fond).
  const X = -0.236;
  api.part(7, fondre(tx(conge([[-0.031, -0.07, 0.006], [-0.008, -0.07, 0.006], [-0.008, -0.092, 0.006], [-0.013, -0.117, 0.004], [-0.026, -0.117, 0.004], [-0.031, -0.092, 0.006]], 0, 5), 0.0045, 'zinc', { x: X, trous: [[-0.0195, -0.108, 0.0035]] })), [-0.07, -0.03, 0]);
  api.part(8, S.bolt(0.008, 0.018, 'blackOxide', { axis: '-x', head: 'socket', washer: true, pos: [X - 0.0023, -0.0785, -0.0195] }), [-0.12, -0.03, 0]);
  return { view: { dir: [-1, 0.6, 1] } };
};

// ------------------------------------------------------------------ P095 : limiteur de cylindrée
const AX = [0.055, -0.045];   // axe du limiteur (y, z)
const P095 = (api) => {
  const p = (o) => T(o, [0, AX[0], AX[1]]);
  api.part(1, p(fondre(S.lathe([[0, -0.238], [0.0052, -0.238], [0.0052, -0.2645], ...Array.from({ length: 11 }, (_, i) => [[0.0052, -0.2655 - i * 0.0026], [0.0045, -0.2668 - i * 0.0026]]).flat(), [0.0048, -0.294], [0.0033, -0.2945], [0.0033, -0.299], [0, -0.299]].reverse(), 'zinc', { axis: 'x', seg: 18 }), S.nut(0.0205, 0.0065, 'zinc', { axis: 'x', pos: [-0.271, 0, 0] }), S.lathe([[0, -0.2675], [0.0088, -0.2675], [0.0088, -0.253], [0, -0.253]].slice(0, 4), 'zinc', { axis: 'x', seg: 20 }))), [-0.05, 0, 0]);
  api.part(2, joint(0.0094, 0.0011, 'x', [-0.2668, ...AX]), [-0.02, 0, 0]);
  api.part(3, p(fondre(S.nut(0.017, 0.0075, 'zinc', { axis: 'x', pos: [-0.2798, 0, 0] }), S.lathe([[0.0052, -0.276], [0.0128, -0.276], [0.0128, -0.2745], [0.0052, -0.2745]], 'zinc', { axis: 'x', seg: 26 }))), [-0.1, 0, 0]);
  return { view: { dir: [-1, 0.5, 0.8] } };
};

// ------------------------------------------------------------------ P089 : section de commande (deux tiroirs)
const HAUT = { x: -0.24, y: 0.128 }, BAS = { x: -0.222, y: 0.108 };
function blocCommande() {
  const m = FONTE();
  // Section en escalier : l'étage du haut porte le tiroir 3, celui du bas le tiroir 8.
  const c = conge([[-0.257, 0.094, 0.002], [-0.199, 0.094, 0.002], [-0.199, 0.12, 0.005], [-0.21, 0.127, 0.004], [-0.21, 0.141, 0.004], [-0.217, 0.1455, 0.004], [-0.252, 0.1455, 0.004], [-0.257, 0.14, 0.004]], 0, 4).map(([x, y]) => [x, y]);
  const g = G(tz(c.slice().reverse(), 0.084, m, { z: 0.004, bevel: 0.0015, trous: [[HAUT.x, HAUT.y, 0.0078], [BAS.x, BAS.y, 0.0078]] }));
  for (const [q, r, z0, z1] of [[HAUT, 0.0112, 0.04, 0.0585], [BAS, 0.0112, 0.04, 0.0585], [HAUT, 0.0112, -0.057, -0.034], [BAS, 0.0128, -0.058, -0.034]]) g.add(S.shell(r, 0.0079, z1 - z0, m, { axis: 'z', pos: [q.x, q.y, (z0 + z1) / 2], seg: 30 }));
  // Oreilles des quatre vis, plage de l'orifice X.
  for (const x of [-0.248, -0.212]) for (const z of [-0.05, 0.03]) g.add(S.cyl(0.0085, 0.028, m, { pos: [x, 0.108, z], seg: 22 }));
  g.add(S.cyl(0.0115, 0.003, m, { axis: 'x', pos: [-0.2563, O.pilotageX.p.y, 0.02], seg: 26 }));
  const X = imprime('X-pompe', 0.008, 0.009, (k, W, H) => { k.fillStyle = '#8a8f94'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = `800 ${H * 0.95}px Arial, sans-serif`; k.fillText('X', W / 2, H * 0.55); }, { fond: '#3a3d40' });
  return G(fondre(g, taraude(O.pilotageX, 0.0055)), T(X, [-0.2578, 0.118, 0.022], [0, -PI / 2, 0]));
}
const tiroir = (q, r) => S.lathe([[0, -0.008], [0.6 * r, -0.008], [r, -0.006], [r, 0.006], [0.55 * r, 0.007], [0.55 * r, 0.016], [r, 0.017], [r, 0.029], [0.55 * r, 0.03], [0.55 * r, 0.041], [r, 0.042], [r, 0.05], [0, 0.05]], 'steel', { axis: 'z', seg: 20, pos: [q.x, q.y, 0] });
const petitBouchon = (q, r) => fondre(surPrise(S.lathe([[0, -0.01], [0.78 * r, -0.01], [0.78 * r, 0], [1.25 * r, 0], [1.25 * r, 0.0025], [1.12 * r, 0.0035], [0.5 * r, 0.0035]], 'zinc', { seg: 22 }), q), surPrise(S.lathe([[0.5 * r, 0.0036], [0.5 * r, 0.0008], [0, 0.0008]], 'rubber', { seg: 6 }), q), surPrise(lunules(0.5 * r, 0.0034), q));
const P089 = (api, { sansBouchonX = false } = {}) => {
  api.part(16, blocCommande(), [0, 0, 0], { labelAt: [-0.23, 0.146, 0.02] });
  const v = (x, y, z) => new THREE.Vector3(x, y, z), z1 = 0.0585;
  const regl = (q, r) => fondre(S.lathe([[0, -0.028], [0.28 * r, -0.028], [0.28 * r, -0.05], [0.72 * r, -0.051], [0.72 * r, -0.058], [r, -0.058], [r, -0.0645], [0.86 * r, -0.066], [0.86 * r, -0.076], [0.52 * r, -0.077], [0.52 * r, -0.088], [0.42 * r, -0.09], [0.2 * r, -0.09], [0.2 * r, -0.086], [0, -0.086]].reverse(), 'zinc', { axis: 'z', seg: 26, pos: [q.x, q.y, 0] }), S.nut(1.45 * r, 0.007, 'zinc', { axis: 'z', pos: [q.x, q.y, -0.0805] }));
  api.part(3, tiroir(HAUT, 0.0052), [0, 0, 0.1]);
  api.part(4, S.lathe([[0.002, -0.011], [0.0062, -0.011], [0.0062, -0.0135], [0.0036, -0.0145], [0.0036, -0.0195], [0.002, -0.0195]].reverse(), 'zinc', { axis: 'z', seg: 20, pos: [HAUT.x, HAUT.y, 0] }), [0, 0, -0.05]);
  api.part(5, S.spring(0.0059, 0.0009, 0.027, 6, 'steel', { axis: 'z', pos: [HAUT.x, HAUT.y, -0.035], perTurn: 14, radial: 6 }), [0, 0, -0.12]);
  api.part(6, S.spring(0.0036, 0.0006, 0.025, 8, 'steel', { axis: 'z', pos: [HAUT.x, HAUT.y, -0.035], perTurn: 12, radial: 5 }), [0, 0, -0.085]);
  api.part(7, regl(HAUT, 0.0098), [0, 0, -0.17]);
  api.part(8, tiroir(BAS, 0.0052), [0, 0, 0.1]);
  api.part(9, S.lathe([[0.002, -0.011], [0.0072, -0.011], [0.0072, -0.0135], [0.004, -0.0145], [0.004, -0.0195], [0.002, -0.0195]].reverse(), 'zinc', { axis: 'z', seg: 20, pos: [BAS.x, BAS.y, 0] }), [0, 0, -0.055]);
  api.part(10, S.spring(0.0068, 0.0011, 0.029, 7, 'steel', { axis: 'z', pos: [BAS.x, BAS.y, -0.037], perTurn: 14, radial: 6 }), [0, 0, -0.14]);
  api.part(11, S.spring(0.0041, 0.0007, 0.027, 9, 'steel', { axis: 'z', pos: [BAS.x, BAS.y, -0.037], perTurn: 12, radial: 5 }), [0, 0, -0.09]);
  api.part(12, regl(BAS, 0.0115), [0, 0, -0.2]);
  api.part(13, joint(0.0101, 0.0011, 'z', [BAS.x, BAS.y, -0.0575]), [0, 0, -0.17]);
  api.part(2, petitBouchon({ p: v(HAUT.x, HAUT.y, z1), d: v(0, 0, 1) }, 0.0088), [0, 0, 0.16]);
  api.part(2, petitBouchon({ p: v(BAS.x, BAS.y, z1), d: v(0, 0, 1) }, 0.0088), [0, 0, 0.16]);
  if (!sansBouchonX) api.part(2, petitBouchon({ p: O.pilotageX.p, d: O.pilotageX.d }, 0.007), [-0.06, 0, 0]);
  api.part(2, petitBouchon({ p: v(-0.199, 0.108, 0.005), d: v(1, 0, 0) }, 0.007), [0.06, 0, 0]);
  for (const z of [-0.012, 0.012]) api.part(1, fondre(S.lathe([[0, 0.138], [0.0028, 0.138], [0.0028, 0.1458], [0.0024, 0.1463], [0.0015, 0.1463]], 'blackOxide', { seg: 14, pos: [-0.23, 0, z] }), S.lathe([[0.0016, 0.1464], [0.0016, 0.144], [0, 0.144]], 'rubber', { seg: 6, pos: [-0.23, 0, z] }), lunules(0.0016, 0.1462, 'blackOxide', { pos: [-0.23, 0, z] })), [0, 0.06, 0]);
  for (const x of [-0.248, -0.212]) for (const z of [-0.05, 0.03]) api.part(15, S.bolt(0.0063, 0.04, 'blackOxide', { head: 'socket', pos: [x, 0.122, z] }), [0, 0.09, 0]);
  for (const [x, z] of [[-0.238, -0.025], [-0.222, -0.025], [-0.238, -0.005], [-0.222, 0.007]]) api.part(14, joint(0.0035, 0.0009, 'y', [x, 0.0935, z]), [0, -0.05, 0]);
  return { view: { dir: [-1, 0.6, 0.75] } };
};

const P087 = (api, { raccorde = false } = {}) => {
  api.part(3, api.sub('P093', { sansBouchons: raccorde }), [0.12, 0, 0], { labelAt: [-0.1, 0, 0.085] });
  api.part(2, api.sub('P091'), [-0.1, 0, 0], { labelAt: [-0.29, 0, 0.02] });
  api.part(1, api.sub('P089', { sansBouchonX: raccorde }), [0, 0.15, 0]);
  api.part(4, api.sub('P095'), [-0.2, 0.02, 0]);
  return { view: { dir: [-1, 0.62, 0.85] } };
};
export default { P087, P089, P091, P093, P095 };
