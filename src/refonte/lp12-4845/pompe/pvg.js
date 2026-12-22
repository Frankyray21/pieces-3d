// Distributeur Danfoss PVG 1007088 et ses modules, pages P101 à P115. Repère de P101 : modules empilés selon X (plaque
// d'extrémité à -X, section d'entrée à +X), tiroir selon Y (levier vers +Y), orifices sur la face +Z.
import * as THREE from 'three';
import { S, G, T, C, PI, fondre, conge, rr, arc, imprime, hss, lunules } from '../commun.js';
import { tx, tz, ty } from './extrusion.js';
import { surPrise, prise } from './pieces.js';
import { PRISES } from './prises.js';

const O = PRISES.P101;
const fonte = () => C.grisFonce;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const tore = (r, e, axis, pos, m = 'rubber') => S.torus(r, e, m, { axis, pos });
/** Trou taraudé vu de face : lamage usiné, filets, fond noir. */
const trou = (q, r, lam = 1.35) => surPrise(fondre(S.lathe([[lam * r, -0.0008], [lam * r, 0.0004], [1.06 * r, 0.0004], [0.95 * r, -0.001]], 'steel', { seg: 26 }), S.lathe([[0.96 * r, 0.0001], [0, 0.0001]], 'rubber', { seg: 22 })), q);
const q = (p, d) => prise(p, d);
/** Bloc de module : (x0, x1), section Y-Z à coins cassés, faces de joint usinées. */
const bloc = (x0, x1, y0, y1, z0, z1, m, trous = []) => fondre(
  tx(conge([[z0, y0, 0.0035], [z1, y0, 0.0035], [z1, y1, 0.0035], [z0, y1, 0.0035]], 0, 3), x1 - x0 - 0.0021, m, { x: (x0 + x1) / 2, bevel: 0.001, trous }));
/** Tête cylindrique à six-pans creux ; axe de la tête. */
const chc = (d, L, pos, axis, m = 'blackOxide') => S.bolt(d, L, m, { axis, head: 'socket', pos });
const lettres = (cle, w, h, dessin, fond = '#2b2d30') => imprime(cle, w, h, dessin, { fond });
const TIRANTS = [[0.046, -0.04], [-0.046, -0.04], [0.002, 0.036]];   // (y, z) des trois tirants
const trousT = TIRANTS.map(([y, z]) => [z, y, 0.0043]);

// ------------------------------------------------------------------ P109 : module de base PVB
const PLASTIQUE = 'bleuRoi';
const bouchonPlastique = (p, r, h) => surPrise(fondre(S.lathe([[0, -0.012], [0.86 * r, -0.012], [0.86 * r, 0], [1.28 * r, 0], [1.28 * r, 0.0018], [0, 0.0018]], PLASTIQUE, { seg: 24 }), S.lathe([[1.24 * r, 0.0018], [1.24 * r, h], [1.0 * r, h], [1.0 * r, 0.003], [0, 0.003]], PLASTIQUE, { seg: 6 }), T(S.box(1.9 * r, h * 0.7, 0.0022, PLASTIQUE), [0, h * 0.42, 0])), p);
function corpsPVB() {
  const m = fonte(), g = G(bloc(-0.024, 0.024, -0.056, 0.056, -0.054, 0.054, m, trousT));
  // Plage usinée commune des orifices A et B (deux cercles réunis), puits des clapets PVLP aux deux bouts.
  g.add(tz(conge([[-0.016, -0.034, 0.012], [0.008, -0.034, 0.012], [0.018, 0, 0.004], [0.018, 0.034, 0.012], [-0.008, 0.034, 0.012], [-0.018, 0, 0.004]], 0, 6), 0.0022, m, { z: 0.0549 }));
  g.add(trou(O.A, 0.0111), trou(O.B, 0.0111));
  for (const y of [-0.044, 0.044]) g.add(trou(q([0, y, 0.0541], [0, 0, 1]), 0.0092, 1.12));
  for (const s of [-1, 1]) g.add(trou(q([-0.012 * s, 0.0305 * s, 0.0541], [0, 0, 1]), 0.0035, 1.1));
  // Passages des faces de joint (visibles module seul) : P, T, LS, logements de joints.
  for (const s of [-1, 1]) for (const [y, z, r] of [[0.028, -0.012, 0.0062], [-0.028, -0.012, 0.0062], [0, 0.004, 0.0062], [0, -0.03, 0.006], [0.022, 0.016, 0.0022], [-0.022, 0.016, 0.0022]]) g.add(trou(q([s * 0.0241, y, z], [s, 0, 0]), r, 1.32));
  // Bouts : alésage du tiroir, compensateur, quatre taraudages des couvercles.
  for (const s of [-1, 1]) { g.add(trou(q([0, s * 0.0561, 0.004], [0, s, 0]), 0.0088, 1.1), trou(q([0, s * 0.0561, -0.042], [0, s, 0]), 0.0088, 1.1)); for (const x of [-0.016, 0.016]) for (const z of [-0.025, 0.033]) g.add(trou(q([x, s * 0.0561, z], [0, s, 0]), 0.0026, 1.15)); }
  return fondre(g);
}
const P109 = (api, { raccorde = false } = {}) => {
  api.part(2, corpsPVB(), [0, 0, 0], { labelAt: [0.02, -0.04, 0.056] });
  if (!raccorde) for (const p of [O.A, O.B]) api.part(9, bouchonPlastique(p, 0.0108, 0.0085), [0, 0, 0.09]);
  // Compensateur (ligne 1) : deux ressorts, tiroir, joint, bouchon à six-pans creux, dans l'alésage du bout +Y.
  const X = -0.0, Z = -0.042;
  api.part(1, T(fondre(S.spring(0.0045, 0.0007, 0.018, 7, 'steel', { axis: 'y', pos: [0, -0.008, 0], perTurn: 12, radial: 5 }), S.spring(0.0068, 0.0009, 0.024, 7, 'steel', { axis: 'y', pos: [0, -0.006, 0], perTurn: 12, radial: 5 }), S.lathe([[0, -0.018], [0.0028, -0.018], [0.0028, 0.006], [0.0078, 0.0065], [0.0078, 0.016], [0.005, 0.0165], [0.005, 0.021], [0.0078, 0.0215], [0.0078, 0.031], [0.0045, 0.0315], [0.0045, 0.036], [0.0078, 0.0365], [0.0078, 0.0445], [0, 0.0445]], 'steel', { seg: 24 }), tore(0.0084, 0.0009, 'y', [0, 0.0478, 0]), S.lathe([[0, 0.047], [0.0094, 0.047], [0.0094, 0.0575], [0.0086, 0.0583], [0.0036, 0.0583]], 'zinc', { seg: 26 }), S.lathe([[0.0037, 0.0584], [0.0037, 0.054], [0, 0.054]], 'rubber', { seg: 6 }), lunules(0.0037, 0.0582)), [X, 0, Z]), [0, 0.14, 0]);
  api.part(12, fondre(S.ball(0.0022, 'steel', { pos: [0.0125, 0.051, -0.044] }), S.lathe([[0, 0], [0.0045, 0], [0.0045, 0.0018], [0.0015, 0.0018]], 'steel', { axis: 'x', seg: 18, pos: [0.0215, 0.022, 0.016] })), [0.09, 0.02, 0]);
  api.part(13, S.lathe([[0.0022, -0.036], [0.0034, -0.036], [0.004, -0.034], [0.004, -0.015], [0.0034, -0.013], [0.0022, -0.013]], 'steel', { axis: 'x', seg: 18, pos: [0, -0.028, -0.012] }), [-0.1, 0, 0]);
  return { view: { dir: [0.9, 0.5, 1] } };
};

// ------------------------------------------------------------------ P105 : clapet antichoc PVLP
const P105 = (api) => {
  api.part(18, fondre(S.lathe([[0, -0.014], [0.0082, -0.014], [0.0082, -0.001], [0.0118, -0.001], [0.0118, 0.0035], [0.011, 0.0045], [0, 0.0045]], 'zinc', { axis: 'z', seg: 30 }), T(S.lathe([[0, 0], [0.0065, 0], [0.0065, 0.0062], [0.0057, 0.0075], [0, 0.0075]], 'zinc', { seg: 6, axis: 'z' }), [0, 0, 0.0045]),
    S.spring(0.0052, 0.0006, 0.014, 6, 'steel', { axis: 'z', pos: [0, 0, -0.022], perTurn: 14, radial: 6 }), S.lathe([[0, -0.056], [0.0032, -0.056], [0.0045, -0.053], [0.0062, -0.0525], [0.0062, -0.046], [0.0042, -0.0455], [0.0042, -0.034], [0.0062, -0.0335], [0.0062, -0.0305], [0.0014, -0.03], [0, -0.03]], 'steel', { axis: 'z', seg: 24 }), S.spring(0.0054, 0.0008, 0.011, 4.5, 'steel', { axis: 'z', pos: [0, 0, -0.0398], perTurn: 14, radial: 6 })), [0, 0, 0.06]);
  api.part(19, tore(0.0088, 0.0012, 'z', [0, 0, -0.0018]), [0, 0, 0.03]);
  return { view: { dir: [0.9, 0.5, 1] } };
};

// ------------------------------------------------------------------ P107 : section d'entrée PVP
const XE = 0.0485;
function corpsPVP() {
  const m = fonte(), g = G(bloc(0.0245, 0.0735, -0.055, 0.055, -0.054, 0.054, m, trousT));
  g.add(trou(O.P, 0.0133, 1.3), trou(O.T, 0.0133, 1.3), trou(q([XE + 0.012, 0, 0.0541], [0, 0, 1]), 0.0046, 1.25));
  for (const s of [-1, 1]) g.add(trou(q([XE, s * 0.0551, 0.02], [0, s, 0]), 0.0064, 1.4), trou(q([XE, s * 0.0551, -0.03], [0, s, 0]), 0.0098, 1.12));
  const pl = lettres('PVP-face', 0.074, 0.086, (k, W, H) => {
    k.strokeStyle = '#9aa0a5'; k.lineWidth = W * 0.012; k.strokeRect(W * 0.03, H * 0.03, W * 0.94, H * 0.94);
    k.fillStyle = '#c9cdd0'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = `800 ${H * 0.13}px Arial, sans-serif`;
    k.fillText('T', W * 0.86, H * 0.86); k.fillText('P', W * 0.86, H * 0.14); k.fillText('LS', W * 0.62, H * 0.88);
    k.font = `italic 800 ${H * 0.15}px Georgia, serif`; k.fillText('Danfoss', W * 0.46, H * 0.44);
    k.fillStyle = '#b6141a'; k.fillRect(W * 0.1, H * 0.54, W * 0.72, H * 0.02); k.fillStyle = '#c9cdd0'; k.font = `600 ${H * 0.07}px Arial, sans-serif`; k.fillText('PVG 32   157B5301', W * 0.46, H * 0.63);
  });
  return G(fondre(g), T(pl, [0.0742, 0, 0.002], [0, PI / 2, 0]));
}
const bouchonCreux = (p, r, rt) => surPrise(fondre(S.lathe([[0, -0.0095], [rt, -0.0095], [rt, 0.001], [r, 0.001], [r, 0.0045], [0.92 * r, 0.0055], [0.4 * r, 0.0055]], 'zinc', { seg: 26 }), S.lathe([[0.41 * r, 0.0056], [0.41 * r, 0.0012], [0, 0.0012]], 'rubber', { seg: 6 }), lunules(0.41 * r, 0.0054)), p);
const P107 = (api, { raccorde = false } = {}) => {
  api.part(5, corpsPVP(), [0, 0, 0], { labelAt: [0.074, 0.03, 0.03] });
  if (!raccorde) for (const p of [O.P, O.T]) api.part(8, bouchonPlastique(p, 0.0132, 0.0095), [0, 0, 0.1]);
  // Limiteur de pression LS, face avant : filtre, siège, poussoir, ressort, joint, vis de réglage, capuchon.
  const xl = XE + 0.012, z = (pr, m = 'steel', seg = 20) => S.lathe(pr, m, { axis: 'z', seg, pos: [xl, 0, 0] });
  api.part(14, z([[0, -0.002], [0.0036, -0.002], [0.0036, 0], [0.0021, 0.0003], [0.0021, 0.0055], [0.0029, 0.0058], [0.0029, 0.0075], [0, 0.0075]].map(([r, y]) => [r, y + 0.012]), 'brass'), [0, 0, 0.05]);
  api.part(15, z([[0, 0.02], [0.0043, 0.02], [0.0043, 0.0255], [0.0024, 0.0257], [0.0024, 0.0285], [0, 0.0285]]), [0, 0, 0.07]);
  api.part(16, z([[0, 0.029], [0.0024, 0.029], [0.0031, 0.0302], [0.0031, 0.0312], [0, 0.0312]]), [0, 0, 0.085]);
  api.part(17, S.spring(0.0027, 0.0005, 0.012, 6, 'steel', { axis: 'z', pos: [xl, 0, 0.0378], perTurn: 12, radial: 5 }), [0, 0, 0.105]);
  api.part(18, tore(0.0041, 0.0007, 'z', [xl, 0, 0.0448]), [0, 0, 0.12]);
  api.part(19, fondre(z([[0, 0.044], [0.0044, 0.044], [0.0044, 0.0545], [0.002, 0.0545], [0.002, 0.051], [0, 0.051]], 'zinc')), [0, 0, 0.135]);
  api.part(20, z([[0, 0.0535], [0.0058, 0.0535], [0.0058, 0.0572], [0.0048, 0.0582], [0, 0.0582]], 'plastic', 24), [0, 0, 0.155]);
  // Bouchons des orifices de mesure M (haut) et LS (bas) ; celui du bas laisse sa place au raccord une fois branché.
  for (const s of [1, -1]) { const p = q([XE, s * 0.0551, 0.02], [0, s, 0]); if (raccorde && s < 0) continue; api.part(4, surPrise(S.ring(0.0088, 0.0066, 0.001, 'copper', { axis: 'y', pos: [0, 0.0005, 0], seg: 26 }), p), [0, s * 0.03, 0]); api.part(3, bouchonCreux(p, 0.0086, 0.0063), [0, s * 0.05, 0]); }
  api.part(6, fondre(S.lathe([[0, -0.004], [0.003, -0.004], [0.003, 0.004], [0.0012, 0.004], [0.0012, 0.001], [0, 0.001]], 'blackOxide', { seg: 14, pos: [XE, -0.038, 0.02] })), [0.05, -0.05, 0]);
  // Compensateur d'entrée (haut) et son capuchon ; soupape de décharge (bas).
  const Zc = -0.03, y = (pr, m = 'steel', seg = 26) => S.lathe(pr, m, { seg, pos: [XE, 0, Zc] });
  api.part(1, fondre(S.spring(0.0068, 0.0009, 0.022, 6, 'steel', { axis: 'y', pos: [XE, 0.004, Zc], perTurn: 14, radial: 5 }), y([[0, -0.006], [0.0035, -0.006], [0.0035, 0.015], [0.0088, 0.0155], [0.0088, 0.02], [0.0076, 0.0205], [0.0088, 0.021], [0.0088, 0.026], [0.005, 0.0265], [0.005, 0.034], [0.0088, 0.0345], [0.0088, 0.042], [0, 0.042]]), tore(0.0084, 0.0008, 'y', [XE, 0.0455, Zc]), y([[0, 0.044], [0.0095, 0.044], [0.0095, 0.054], [0, 0.054]], 'zinc')), [0, 0.12, 0]);
  api.part(2, fondre(y([[0, 0.0535], [0.0112, 0.0555], [0.0118, 0.0575], [0.0104, 0.0595], [0, 0.06]], 'plastic', 30)), [0, 0.17, 0]);
  api.part(26, fondre(y([[0, -0.079], [0.0062, -0.079], [0.0075, -0.0775], [0.0075, -0.0665], [0, -0.0665]], 'zinc'), S.nut(0.0225, 0.0095, 'zinc', { axis: 'y', pos: [XE, -0.0615, Zc] }), y([[0, -0.057], [0.0094, -0.057], [0.0094, -0.047], [0.007, -0.0465], [0.007, -0.041], [0, -0.041]].map(([a, b]) => [a, b]), 'steel')), [0, -0.13, 0]);
  // Vis et rondelle-joint de la face extérieure.
  api.part(22, S.ring(0.0068, 0.0032, 0.001, 'copper', { axis: 'x', pos: [0.0744, 0.0125, -0.043], seg: 22 }), [0.05, 0, 0]);
  api.part(23, fondre(S.lathe([[0, 0.066], [0.0029, 0.066], [0.0029, 0.0749], [0.0052, 0.0749], [0.0052, 0.0788], [0.0021, 0.0788], [0.0021, 0.0765], [0, 0.0765]], 'zinc', { axis: 'x', seg: 20, pos: [0, 0.0125, -0.043] })), [0.09, 0, 0]);
  return { view: { dir: [1, 0.55, 1] } };
};

// ------------------------------------------------------------------ P111 : tiroir principal PVBS
const P111 = (api) => {
  const Z = 0.004, y = (p, m = 'steel', seg = 26) => S.lathe(p, m, { seg, pos: [0, 0, Z] }), gorge = [];
  const R = 0.0083;
  // Tiroir : trois portées, deux gorges, encoches de progressivité, trous de pilotage.
  for (const [a, b, r] of [[-0.051, -0.021, R], [-0.0205, -0.0135, 0.0052], [-0.013, 0.0125, R], [0.013, 0.02, 0.0052], [0.0205, 0.057, R]]) gorge.push([r, a], [r, b]);
  const t = fondre(y([[0, -0.051], ...gorge, [0.0045, 0.057], [0.0045, 0.045], [0, 0.045]]));
  for (const [yy, s] of [[-0.021, -1], [-0.013, 1], [0.0125, -1], [0.0205, 1]]) for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.4; t.add(T(S.box(0.0022, 0.0055, 0.0022, 'rubber'), [Math.cos(a) * (R - 0.0009), yy + s * 0.0027, Z + Math.sin(a) * (R - 0.0009)], [0, -a, 0])); }
  for (const yy of [-0.041, -0.034, 0.03, 0.038]) t.add(T(S.cyl(0.0012, 0.0004, 'rubber', { axis: 'z', seg: 12 }), [0, yy, Z + R]));
  api.part(1, fondre(t), [0, 0, 0]);
  api.part(2, fondre(S.lathe([[0, -0.0555], [0.0055, -0.0555], [0.0063, -0.0545], [0.0063, -0.0505], [0, -0.0505]], 'zinc', { seg: 6, pos: [0, 0, Z] }), y([[0, -0.0508], [0.0036, -0.0508], [0.0036, -0.044], [0, -0.044]], 'zinc', 18)), [0, -0.05, 0]);
  api.part(3, tore(0.0036, 0.0008, 'y', [0, -0.0512, Z]), [0, -0.025, 0]);
  api.part(3, tore(0.0036, 0.0008, 'y', [0, 0.0835, Z]), [0, 0.12, 0]);
  // Butées du ressort, l'une le miroir de l'autre : le profil retourné se parcourt à rebours.
  const butee = (s) => { const p = [[0.0062, 0], [0.0112, 0], [0.0112, 0.0018 * s], [0.0082, 0.0022 * s], [0.0082, 0.0065 * s], [0.0062, 0.0065 * s]]; return y(s < 0 ? p.reverse() : p, 'zinc', 30); };
  api.part(4, T(butee(1), [0, 0.0572, Z]), [0, 0.03, 0]); api.part(4, T(butee(-1), [0, 0.0828, Z]), [0, 0.09, 0]);
  api.part(5, S.spring(0.0098, 0.0011, 0.021, 7, 'steel', { axis: 'y', pos: [0, 0.07, Z], perTurn: 18, radial: 7 }), [0, 0.06, 0]);
  api.part(6, fondre(y([[0, 0.048], [0.0038, 0.048], [0.0038, 0.0575], [0.0058, 0.058], [0.0058, 0.0845], [0, 0.0845]]), T(S.box(0.011, 0.004, 0.007, 'steel', { r: 0.001 }), [0, 0.0858, Z]), T(S.box(0.0036, 0.013, 0.007, 'steel', { r: 0.001 }), [0.0042, 0.0925, Z]), T(S.box(0.0036, 0.007, 0.007, 'steel', { r: 0.001 }), [-0.0042, 0.0895, Z])), [0, 0.15, 0]);
  return { view: { dir: [1, 0.35, 0.8] } };
};

// ------------------------------------------------------------------ P103 : levier et son boîtier
const P103 = (api) => {
  const m = 'castAlu', Z = 0.004;
  // Boîtier : semelle à quatre vis, dôme oblique vers le levier (coupe P103).
  const dome = conge([[-0.024, 0.071, 0.003], [-0.018, 0.108, 0.01], [-0.006, 0.12, 0.008], [0.014, 0.1205, 0.01], [0.026, 0.108, 0.01], [0.032, 0.071, 0.003]], 0, 6);
  api.part(6, fondre(ty(rr(0.044, 0.07, 0.004, 4, 0, Z), 0.0145, m, { y: 0.0632, bevel: 0.0012, trous: [[0, Z, 0.013], ...[-0.016, 0.016].flatMap((x) => [-0.025, 0.033].map((z) => [x, z, 0.0025]))] }), tx(dome, 0.026, m, { x: -0.0065, bevel: 0.0025 }), S.cyl(0.0112, 0.0125, m, { axis: 'x', pos: [0.0095, 0.095, 0.018], seg: 30 }),
    ...[-0.016, 0.004].map((z) => T(S.box(0.004, 0.03, 0.005, m, { r: 0.001 }), [0.0085, 0.082, z]))), [0, 0, 0], { labelAt: [-0.018, 0.1, 0] });
  for (const x of [-0.016, 0.016]) for (const z of [-0.025, 0.033]) api.part(3, chc(0.005, 0.03, [x, 0.0706, z], 'y', 'zinc'), [0, 0.1, 0]);
  api.part(5, tore(0.0128, 0.0009, 'y', [0, 0.0557, Z]), [0, -0.03, 0]);
  for (const [x, z] of [[-0.011, 0.026], [0.011, -0.016]]) api.part(4, tore(0.0036, 0.0008, 'y', [x, 0.0557, z]), [0, -0.05, 0]);
  // Butées réglables : deux goupilles filetées et leurs écrous.
  for (const y of [0.078, 0.089]) { api.part(2, S.cyl(0.0024, 0.024, 'zinc', { axis: 'z', pos: [-0.004, y, -0.0275], seg: 14 }), [0, 0, -0.07]); api.part(1, S.nut(0.0082, 0.0048, 'zinc', { axis: 'z', pos: [-0.004, y, -0.0262 + (y - 0.078) * 0.16] }), [0, 0, -0.045]); }
  // Socle du levier : bras vissé sur l'axe, douille, vis, came ; manche acier et poignée noire.
  const xl = 0.0215;
  api.part(8, fondre(tx(conge([[0.0085, 0.086, 0.004], [0.0275, 0.086, 0.004], [0.0265, 0.118, 0.003], [0.0235, 0.129, 0.002], [0.0125, 0.129, 0.002], [0.0095, 0.118, 0.003]], 0, 4), 0.0105, 'castAlu', { x: xl, bevel: 0.001, trous: [[0.018, 0.0945, 0.0046]] }), S.lathe([[0, 0.129], [0.0062, 0.129], [0.0062, 0.1345], [0, 0.1345]], 'zinc', { seg: 6, pos: [xl, 0, 0.018] })), [0.05, 0, 0]);
  api.part(12, S.shell(0.0068, 0.0043, 0.0125, 'brass', { axis: 'x', pos: [0.0062, 0.0945, 0.018], seg: 24 }), [0.03, 0, 0]);
  api.part(11, S.cyl(0.0048, 0.012, 'cream', { axis: 'x', pos: [-0.003, 0.0945, 0.018], seg: 18 }), [-0.06, 0, 0]);
  api.part(10, fondre(S.cyl(0.0042, 0.016, 'steel', { axis: 'x', pos: [-0.001, 0.0945, 0.018], seg: 18 }), T(S.box(0.007, 0.0085, 0.017, 'steel', { r: 0.0015 }), [-0.0055, 0.0945, 0.0095])), [-0.09, 0, 0]);
  api.part(9, S.lathe([[0, 0.0145], [0.0042, 0.0145], [0.0042, 0.0275], [0.0078, 0.0275], [0.0078, 0.0318], [0.007, 0.0325], [0.0028, 0.0325], [0.0028, 0.03], [0, 0.03]], 'zinc', { axis: 'x', seg: 22, pos: [0, 0.0945, 0.018] }), [0.09, 0, 0]);
  api.part(7, fondre(S.cyl(0.0043, 0.055, 'chrome', { pos: [xl, 0.16, 0.018], seg: 20 }), S.lathe([[0.0045, 0.18], [0.0074, 0.18], [0.0083, 0.1815], [0.0112, 0.213], [0.0112, 0.2185], [0.0094, 0.2235], [0.0055, 0.2262], [0, 0.227]], 'plastic', { seg: 30, pos: [xl, 0, 0.018] })), [0.05, 0.12, 0]);
  return { view: { dir: [1, 0.35, 0.8] } };
};

// ------------------------------------------------------------------ P113 : couvercle PVMD
const P113 = (api) => {
  const m = 'castAlu', y1 = -0.056;
  const g = G(ty(rr(0.044, 0.08, 0.004, 4, 0, 0.005), 0.014, m, { y: y1 - 0.007, bevel: 0.0015, trous: [-0.016, 0.016].flatMap((x) => [-0.028, 0.038].map((z) => [x, z, 0.0025])) }), ty(rr(0.04, 0.05, 0.008, 5, 0, 0.005), 0.0155, m, { y: y1 - 0.0212, bevel: 0.002 }));
  // Empreinte triangulaire du joint, face de pose.
  g.add(T(S.lathe([[0.0062, 0], [0.0095, 0], [0.0095, 0.0006], [0.0062, 0.0006]], 'steel', { seg: 26 }), [0, y1, 0.004]));
  api.part(23, fondre(g), [0, 0, 0]);
  const tri = conge([[0, 0.028, 0.004], [0.0165, -0.006, 0.006], [0.012, -0.021, 0.008], [-0.012, -0.021, 0.008], [-0.0165, -0.006, 0.006]], 0, 5);
  api.part(21, S.tube(tri.map(([x, z]) => [x, y1 + 0.0004, z]), 0.0008, 'rubber', { closed: true, seg: 80, radial: 7 }), [0, 0.05, 0]);
  api.part(22, tore(0.0034, 0.0008, 'y', [0, y1 + 0.0003, 0.034]), [0, 0.08, 0]);
  for (const x of [-0.016, 0.016]) for (const z of [-0.028, 0.038]) api.part(24, chc(0.005, 0.03, [x, y1 - 0.0142, z], '-y', 'zinc'), [0, -0.07, 0]);
  return { view: { dir: [0.9, -0.5, 1] } };
};

// ------------------------------------------------------------------ P115 : tirants et joints PVAS
const P115 = (api) => {
  for (const [y, z] of TIRANTS) {
    api.part(3, fondre(S.cyl(0.004, 0.141, 'zinc', { axis: 'x', pos: [0.0125, y, z], seg: 16 }), S.lathe([[0, 0], [0.0034, 0], [0.004, 0.0008]], 'zinc', { axis: 'x', seg: 16, pos: [-0.058, y, z] })), [0, 0, 0]);
    for (const s of [1, -1]) { const x = s > 0 ? 0.0735 : -0.049; api.part(2, S.ring(0.008, 0.0042, 0.0015, 'zinc', { axis: 'x', pos: [x + s * 0.00075, y, z], seg: 24 }), [s * 0.05, 0, 0]); api.part(1, S.nut(0.013, 0.0063, 'zinc', { axis: 'x', pos: [x + s * 0.0047, y, z] }), [s * 0.09, 0, 0]); }
  }
  const e = 0.0242;
  for (const [y, z] of [[0.028, -0.012], [-0.028, -0.012], [0, 0.004], [0, -0.03]]) api.part(6, tore(0.0071, 0.0009, 'x', [e, y, z]), [0.03, 0, 0]);
  for (const y of [0.028, -0.028]) api.part(6, tore(0.0071, 0.0009, 'x', [-e, y, -0.012]), [-0.03, 0, 0]);
  for (const s of [1, -1]) for (const y of [0.022, -0.022]) api.part(4, tore(0.0032, 0.0008, 'x', [s * e, y, 0.016]), [s * 0.03, 0, 0]);
  api.part(7, tore(0.0042, 0.0008, 'x', [e, 0.014, 0.03]), [0.03, 0, 0]);
  const obl = [...arc(-0.03, 0.012, 0.0045, 0, 180, 8), ...arc(-0.03, -0.012, 0.0045, 180, 360, 8)];
  api.part(5, S.tube(obl.map(([z, y]) => [-e, y, z]), 0.0008, 'rubber', { closed: true, seg: 60, radial: 7 }), [-0.03, 0, 0]);
  return { view: { dir: [1, 0.5, 1] } };
};

// ------------------------------------------------------------------ P101 : l'ensemble
function plaqueExtremite() {
  const m = 'castAlu', g = G(bloc(-0.049, -0.0245, -0.055, 0.055, -0.054, 0.054, m, trousT));
  g.add(trou(O.LSY, 0.0058, 1.45));
  for (const z of [-0.018, 0.012]) g.add(T(S.box(0.0012, 0.026, 0.008, m, { r: 0.0005 }), [-0.0493, 0.018, z]));
  return fondre(g);
}
const P101 = (api, { raccorde = false } = {}) => {
  api.part(4, api.sub('P109', { raccorde }), [0, 0, 0], { labelAt: [0.018, -0.036, 0.057] });
  api.part(5, api.sub('P111'), [0, 0, 0.16]);
  api.part(1, api.sub('P103'), [0, 0.14, 0], { labelAt: [0.021, 0.2, 0.03] });
  api.part(6, api.sub('P113'), [0, -0.1, 0]);
  for (const y of [0.044, -0.044]) api.part(2, T(api.sub('P105'), [0, y, 0.0546]), [0, 0, 0.08]);
  api.part(3, api.sub('P107', { raccorde }), [0.12, 0, 0]);
  api.part(7, plaqueExtremite(), [-0.12, 0, 0]);
  api.part(8, api.sub('P115'), [0.22, 0, 0], { labelAt: [0.08, -0.046, -0.04] });
  return { view: { dir: [0.35, 0.18, 1] } };
};
export default { P101, P103, P105, P107, P109, P111, P113, P115 };
