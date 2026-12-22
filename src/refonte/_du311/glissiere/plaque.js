// Plaque de liaison du mât et vérins d'extension : P024, P026 (TVK), P156, P160 (roues).
// Origine : axe de l'actionneur, à la face boulonnée sur son plateau (x = 0). X vers le mât. Glissières de la plaque le long de Y.
// Face qui porte le mât : dessus de la plaque à x = 0,076 ; les ailes du mât coulissent dans les gorges, à x = 0,113 (TVK et roues).
import { PO, PI, rad, conge, poser, prisesDe } from '../outils.js';
import { F, ecr6, cube, S, G, T, V, bague, disque, cylE, coude90, droit, geoVis, geoRond, geoEcrou, poses, arcs, M, tz, tx, bloc, hss } from './commun.js';

const R = M.rouge, N0 = 0.057, N1 = 0.076; // tôle de fond de la plaque
const miz = (pts) => pts.map(([z, y]) => [-z, y]).reverse();
/** Coulisseau en V et son support, coupe (x, z) extrudée le long de Y ; s : côté (+1 ou -1) ; zf : face intérieure du boîtier. */
const barreY = (pts, L, y, m) => { const o = S.extrude(pts, L, m); o.rotation.x = PI / 2; o.position.set(0, y, 0); return G(o); }; // (x, z) → le long de Y
const coulisseau = (s, zf, L, y) => barreY([[0.085, zf], [0.142, zf], [0.142, zf - 0.034], [0.137, zf - 0.034], [0.119, zf - 0.013], [0.108, zf - 0.013], [0.095, zf - 0.032], [0.085, zf - 0.034]].map(([x, z]) => [x, s * z]), L, y, M.polymere);
const appui = (s, zf, L, y) => F(barreY([[0.0795, zf + 0.0065], [0.1475, zf + 0.0065], [0.1475, zf - 0.028], [0.1425, zf - 0.028], [0.1425, zf + 0.0005], [0.0845, zf + 0.0005], [0.0845, zf - 0.028], [0.0795, zf - 0.028]].map(([x, z]) => [x, s * z]), L, y, 'steel'), bloc(0.098, 0.128, y - L * 0.44, y + L * 0.44, s * (zf + 0.006), s * (zf + 0.009), 'steel', 0.001));
/** Nervures arrière et couronne taraudée de l'actionneur (douze trous). */
const dos = (Rt, L, W, ens) => {
  const c = Array.from({ length: 48 }, (_, i) => [Math.cos((i / 48) * 2 * PI) * 0.177, Math.sin((i / 48) * 2 * PI) * 0.177]);
  const tr = ens ? [[0, 0, Rt]] : [[0, 0, Rt], ...Array.from({ length: 12 }, (_, i) => [Math.sin((i / 12) * 2 * PI) * 0.153, Math.cos((i / 12) * 2 * PI) * 0.153, 0.0105])];
  const o = [tx(c, 0.032, R, { x: 0.016, trous: tr }), bague(0.171, Rt, 0.032, N0, R, 'x', [0, 0, 0], ens ? 28 : 44)];
  for (const [y, z] of L) { const l = Math.hypot(y, z), u = [y / l, z / l]; o.push(hss([0.03, u[0] * 0.165, u[1] * 0.165], [0.03, y, z], 0.016, 0.056, R, { haut: [1, 0, 0], r: 0.001 })); if (!ens) o.push(S.weld([[N0, u[0] * 0.18 + u[1] * 0.01, u[1] * 0.18 - u[0] * 0.01], [N0, y * 0.97 + u[1] * 0.01, z * 0.97 - u[0] * 0.01]], 0.006, R)); }
  for (const s of [1, -1]) o.push(bloc(0.002, N0, W.y0, W.y1, s * W.z, s * (W.z - 0.019), R, 0.001));
  return o;
};

// ---------------------------------------------------------------- P026 (TVK) : 1,45 m, oreilles en haut
const LS = 13 * PO, YS = [0.553, -0.548], ZF = 0.262, ZP = 0.268, YO = 0.862, ZO = 0.355;
export function P026(api, { ensemble = false } = {}) {
  const p = api.part, e = ensemble;
  // Contour (z, y) : montants, échancrures, barre du haut à deux oreilles
  const c = conge([[-0.262, -0.72], [-0.2, -0.72], [-0.175, -0.655, 0.04], [0.175, -0.655, 0.04], [0.2, -0.72], [0.262, -0.72], [0.262, 0.735], [0.285, 0.79, 0.03], [ZO - 0.012, YO - 0.042, 0.02]], 0, 5);
  const c2 = [...c, ...arcs(ZO, YO, 0.041, -80, 92, 12), ...arcs(-ZO, YO, 0.041, 88, 260, 12), ...conge([[-0.285, 0.79, 0.03], [-0.262, 0.735]], 0, 4)];
  const f1 = conge([[-0.165, -0.545, 0.05], [0.165, -0.545, 0.05], [0.125, -0.335, 0.045], [-0.125, -0.335, 0.045]], 0, 6), f2 = conge([[-0.125, 0.29, 0.045], [0.125, 0.29, 0.045], [0.165, 0.49, 0.05], [-0.165, 0.49, 0.05]], 0, 6), f3 = conge([[-0.12, 0.575, 0.05], [0.12, 0.575, 0.05], [0.2, 0.68, 0.045], [0.17, 0.765, 0.05], [-0.17, 0.765, 0.05], [-0.2, 0.68, 0.045]], 0, 6);
  const o = [tx(c2, N1 - N0, R, { x: (N0 + N1) / 2, trous: [f1, f2, f3, [0, 0, 0.1], [-ZO, YO, 0.0158], [ZO, YO, 0.0158]] }), dos(0.092, [[-0.31, 0.24], [-0.31, -0.24], [0.27, 0.24], [0.27, -0.24], [-0.32, 0], [0.275, 0]], { y0: -0.72, y1: 0.735, z: ZP }, e)];
  o.push(bloc(0.004, N0, -0.665, -0.652, -0.25, 0.25, R, 0.001), bloc(0.004, N0, 0.535, 0.55, -0.25, 0.25, R, 0.001), bloc(0.004, N0, -0.327, -0.312, -0.25, 0.25, R, 0.001), bloc(0.004, N0, 0.268, 0.283, -0.25, 0.25, R, 0.001));
  for (const s of [1, -1]) for (const y of YS) o.push(bloc(N1 - 0.001, 0.0795, y - LS / 2 - 0.006, y + LS / 2 + 0.006, s * 0.215, s * ZP, R, 0.001));
  p('4', F(o), [0, 0, 0]);
  const V1 = [], V2 = []; let k = 0;
  for (const s of [1, -1]) for (const y of YS) {
    const q = { noLabel: k++ > 0 }, zb = ZP, z = (a, b) => [s * a, s * b];
    // Boîtier : flanc de 1 po, dessus rabattu, butées de bout
    p('5', F(bloc(0.002, 0.155, y - 0.172, y + 0.172, ...z(zb, zb + 0.025), R, 0.0012), bloc(0.1485, 0.155, y - 0.172, y + 0.172, ...z(zb - 0.045, zb + 0.004), R, 0.001), S.weld([[0.1485, y - 0.17, s * (zb + 0.001)], [0.1485, y + 0.17, s * (zb + 0.001)]], 0.005, R), [1, -1].map((t) => bloc(0.0797, 0.1485, y + t * 0.168, y + t * 0.172, ...z(zb - 0.004, zb + 0.002), R, 0.0008))), [0, 0, s * 0.22], q);
    p('2', F(coulisseau(s, ZF - 0.0005, LS, y)), [0, 0, s * 0.09], q); p('6', appui(s, ZF - 0.0005, LS, y), [0, 0, s * 0.15], q);
    for (const [dy, x] of [[-0.148, 0.048], [-0.075, 0.028], [-0.012, 0.048], [0.075, 0.028], [0.137, 0.048]]) V1.push([[x, y + dy, s * (zb + 0.025)], [0, 0, s]]);
    for (const dy of [-0.105, 0.075]) V2.push([[0.113, y + dy, s * (zb + 0.025)], [0, 0, s]]);
  }
  poses(api, '9', geoRond(0.0159, 0.0032, 0.82), 'steel', V1, 0.28, { leger: e }); poses(api, '7', geoVis(0.0159, e ? 0.006 : 0.038, 'cy'), 'blackOxide', V1, 0.33, { leger: e, recul: 0.0032 });
  poses(api, '10', geoEcrou(0.019, 0.0105), 'zinc', V2, 0.3, { leger: e }); poses(api, '8', geoVis(0.019, e ? 0.03 : 0.044, 'carre'), 'steel', V2, 0.36, { leger: e, recul: 0.024 });
  const O = [1, -1].map((s) => [N0, YO, s * ZO]);
  O.forEach((q, i) => {
    p('1', bague(0.0158, 0.0128, N0 - 0.0002, N1 + 0.0002, 'brass', 'x', [0, q[1], q[2]], 24), [0.08, 0, 0], { noLabel: i > 0 });
    p('3', axeEp(q), [0.2, 0, 0], { noLabel: i > 0 });
    p('11', T(G(ecr6(0.0285, 0.0165, 'zinc', { axis: 'x' })), [N0 - 0.0225 - 0.009, q[1], q[2]]), [-0.12, 0, 0], { noLabel: i > 0 });
  });
  return { view: { dir: [0.8, 0.25, 0.55], prises: {} } };
}
/** Vis à épaulement 1 × 2 1/4 po, tête vers le mât, traversant la chape du vérin et l'oreille. */
const axeEp = ([x, y, z]) => T(F(S.lathe([[0, -0.0815], [0.0088, -0.0815], [0.0094, -0.08], [0.0094, -0.0575], [0.0125, -0.0572], [0.0125, 0], [0.019, 0], [0.019, 0.0145], [0.0178, 0.016], [0.0078, 0.016], [0.0078, 0.007], [0, 0.007]], 'blackOxide', { axis: 'x', seg: 26 })), [x + 0.0095 + 0.0262, y, z]);

// ---------------------------------------------------------------- P024 : plaque et deux vérins de 54 po, tige aux oreilles, fût vers le bas
export function P024(api, { ensemble = false, ext = 0 } = {}) {
  api.part('2', poser(api, 'P026', [0, 0, 0], null, { ensemble }), [0, 0, 0]);
  const L = 1.72 + ext, prises = {}, xm = (N0 + N1) / 2;
  for (const [i, s] of [1, -1].entries()) {
    const v = api.sub('P028', { ensemble, ext });
    // axe X du vérin vers le haut, axe des chapes selon X, orifices vers l'extérieur
    v.quaternion.setFromRotationMatrix(new S_M().makeBasis(V([0, 1, 0]), V([0, 0, s]), V([s, 0, 0]))); v.position.set(xm, YO - L, s * ZO);
    api.part('3', v, [0, 0, s * 0.3], { noLabel: i > 0 });
    for (const [n, q] of Object.entries(prisesDe(v))) prises[`${n}${s > 0 ? 'D' : 'G'}`] = q;
    const q = [N0, YO - L, s * ZO]; // l'autre bout tient au mât : vis et écrou de cette feuille
    api.part('1', axeEp(q), [0.16, 0, s * 0.3], { noLabel: i > 0 }); api.part('4', T(G(ecr6(0.0285, 0.0165, 'zinc', { axis: 'x' })), [N0 - 0.0315, q[1], q[2]]), [-0.12, 0, s * 0.3], { noLabel: i > 0 });
  }
  return { view: { dir: [0.8, 0.25, 0.55], prises, piedVerins: [[xm, YO - L, ZO], [xm, YO - L, -ZO]], mat: { x: 0.113, face: N1 } } };
}
import { THREE } from './commun.js';
const S_M = THREE.Matrix4;

// ---------------------------------------------------------------- P160 (roues) : coulisseaux de 26,5 po, chape en bas
const L2 = 26.5 * PO, Y2 = [0.576, -0.278], ZI = 0.262, YC = -0.794, ZC = -0.03;
export function P160(api, { ensemble = false } = {}) {
  const p = api.part, e = ensemble, XE = 0.151;
  const c = conge([[-0.268, -0.62], [-0.105, -0.875, 0.03], [0.035, -0.89, 0.04], [0.268, -0.62], [0.268, 0.912], [0.185, 0.912], [0.185, 0.805, 0.03], [-0.185, 0.805, 0.03], [-0.185, 0.912], [-0.268, 0.912]], 0, 6);
  const f1 = conge([[-0.062, 0.325, 0.03], [0.062, 0.325, 0.03], [0.172, 0.705, 0.03], [-0.172, 0.705, 0.03]], 0, 6), f2 = conge([[-0.165, -0.56, 0.03], [0.165, -0.56, 0.03], [0.062, -0.258, 0.03], [-0.062, -0.258, 0.03]], 0, 6);
  const o = [tx(c, N1 - N0, R, { x: (N0 + N1) / 2, trous: [f1, f2, [0, 0, 0.107], [ZC, YC, 0.0256]] }), dos(0.092, [[0.3, 0.05], [0.3, -0.05], [0.26, 0.245], [0.26, -0.245], [-0.235, 0.05], [-0.235, -0.05], [-0.26, 0.245], [-0.26, -0.245]], { y0: -0.62, y1: 0.912, z: 0.268 }, e)];
  o.push(bloc(0.003, N0, 0.79, 0.805, -0.25, 0.25, R, 0.001), bloc(0.003, N0, 0.3, 0.316, -0.25, 0.25, R, 0.001), bloc(0.003, N0, -0.252, -0.236, -0.25, 0.25, R, 0.001), bloc(0.003, N0, -0.6, -0.585, -0.25, 0.25, R, 0.001));
  for (const s of [1, -1]) { o.push(hss([0.03, 0.31, s * 0.07], [0.03, 0.8, s * 0.19], 0.016, 0.05, R, { haut: [1, 0, 0], r: 0.001 }), hss([0.03, -0.25, s * 0.07], [0.03, -0.59, s * 0.185], 0.016, 0.05, R, { haut: [1, 0, 0], r: 0.001 })); }
  // Chape du vérin : deux joues, corps percé de 2 po, raidie par une semelle en V derrière la plaque
  const joue = (x0, x1, al) => tx([...arcs(ZC, YC, 0.056, 0, 180, 16), [ZC - 0.056, YC - 0.086], [ZC + 0.056, YC - 0.086]], x1 - x0, R, { x: (x0 + x1) / 2, trous: al ? [[ZC, YC, al]] : [] });
  o.push(joue(N1 - 0.001, 0.128, 0.0286), joue(0.173, 0.198, 0.0286), bloc(0.127, 0.174, YC - 0.086, YC - 0.076, ZC - 0.056, ZC + 0.056, R, 0.001));
  o.push(hss([0.03, -0.615, -0.26], [0.03, -0.875, -0.1], 0.019, 0.056, R, { haut: [1, 0, 0], r: 0.001 }), hss([0.03, -0.615, 0.26], [0.03, -0.88, 0.04], 0.019, 0.056, R, { haut: [1, 0, 0], r: 0.001 }), hss([0.03, -0.875, -0.105], [0.03, -0.88, 0.045], 0.019, 0.056, R, { haut: [1, 0, 0], r: 0.001 }));
  for (const s of [1, -1]) for (const y of Y2) o.push(bloc(N1 - 0.001, 0.0795, y - L2 / 2 - 0.004, y + L2 / 2 + 0.004, s * 0.212, s * 0.268, R, 0.001));
  p('6', F(o), [0, 0, 0]);
  const VB = [], VC = []; let k = 0;
  for (const s of [1, -1]) for (const y of Y2) {
    const q = { noLabel: k++ > 0 }, zb = 0.268, z = (a, b) => [s * a, s * b], h = L2 / 2;
    // Boîtier : flanc, dessus, longeron extérieur plié aux bouts et goussets
    const lon = [[-h + 0.004, 0.019], [-h + 0.05, 0.045], [h - 0.05, 0.045], [h - 0.004, 0.019], [h - 0.004, 0.012], [h - 0.055, 0.037], [-h + 0.055, 0.037], [-h + 0.004, 0.012]].map(([a, b]) => [b, a]);
    const L = T(S.extrude(s > 0 ? lon : lon.map(([a, b]) => [-a, b]).reverse(), 0.045, R, { holes: [] }), [0, 0, 0]); const g = G(L); g.rotation.y = -PI / 2; // (z, y) extrudé en x
    p('7', F(bloc(0.002, 0.155, y - h, y + h, ...z(zb, zb + 0.019), R, 0.0012), bloc(0.1487, 0.158, y - h, y + h, ...z(zb - 0.043, zb + 0.036), R, 0.001), T(G(g), [0.113, y, s * zb]), [-0.115, 0.115].map((d) => bloc(0.09, 0.149, y + d - 0.004, y + d + 0.004, ...z(zb + 0.017, zb + 0.039), R, 0.0008)), S.weld([[0.1487, y - h, s * (zb + 0.019)], [0.1487, y + h, s * (zb + 0.019)]], 0.006, R)), [0, 0, s * 0.24], q);
    p('2', F(coulisseau(s, ZI - 0.0005, L2, y)), [0, 0, s * 0.1], q); p('5', appui(s, ZI - 0.0005, L2, y), [0, 0, s * 0.17], q);
    for (const [dy, x] of [[-0.29, 0.028], [-0.2, 0.05], [-0.1, 0.028], [0, 0.05], [0.1, 0.028], [0.2, 0.05], [0.29, 0.028]]) VB.push([[x, y + dy, s * (zb + 0.019)], [0, 0, s]]);
    for (const dy of [-0.215, 0, 0.215]) VC.push([[0.118, y + dy, s * (zb + 0.045)], [0, 0, s]]);
  }
  poses(api, '12', geoRond(0.019), 'zinc', [...VB, ...VC], 0.3, { leger: e });
  poses(api, '9', geoVis(0.019, e ? 0.006 : 0.0508), 'zinc', VB, 0.36, { leger: e, recul: 0.003 }); poses(api, '13', geoEcrou(0.019, 0.0105), 'zinc', VC, 0.34, { leger: e, recul: 0.003 }); poses(api, '10', geoVis(0.019, e ? 0.02 : 0.0508, 'carre'), 'steel', VC, 0.42, { leger: e, recul: 0.018 });
  p('1', F(cylE('x', N0 - 0.001, 0.2025, 0.0254, YC, ZC, 'steel', 32), tx([...arcs(ZC, YC, 0.036, 0, 180, 14), [ZC - 0.036, YC - 0.05], [ZC + 0.036, YC - 0.05]], 0.0095, 'steel', { x: N0 - 0.0052 })), [-0.4, 0, 0]);
  p('4', bague(0.0286, 0.0254, 0.071, 0.127, 'brass', 'x', [0, YC, ZC], 30), [-0.22, 0, 0]); p('3', bague(0.0286, 0.0254, 0.173, 0.198, 'brass', 'x', [0, YC, ZC], 30), [0.14, 0, 0]);
  const B = [[[N0 - 0.01, YC - 0.041, ZC], [-1, 0, 0]]];
  poses(api, '11', geoRond(0.0095), 'zinc', B, [-0.46, 0, 0]); poses(api, '8', geoVis(0.0095, 0.03175), 'zinc', B, [-0.52, 0, 0], { recul: 0.0015 });
  return { view: { dir: [0.8, 0.25, 0.55], prises: {} } };
}
// ---------------------------------------------------------------- P156 : plaque et vérin de 54 po, tige à la chape du bas, fût vers le haut
export function P156(api, { ensemble = false, ext = 0 } = {}) {
  const XE = 0.1505, Lv = 69.25 * PO + ext, prises = {};
  api.part('2', poser(api, 'P160', [0, 0, 0], null, { ensemble }), [0, 0, 0]);
  const v = api.sub('P158', { ensemble, ext }); // tige vers le bas, œil d'axe X, conduite à gauche (-Z)... côté droit vu du mât
  v.quaternion.setFromRotationMatrix(new S_M().makeBasis(V([0, -1, 0]), V([0, 0, 1]), V([-1, 0, 0]))); v.position.set(XE, YC + Lv, ZC);
  api.part('1', v, [0.32, 0, 0]);
  const q = prisesDe(v), a = coude90(q.fond.p.toArray(), q.fond.d.toArray(), [0, 1, 0], 0.0062), b = coude90(q.tige.p.toArray(), q.tige.d.toArray(), [0, 1, 0], 0.0062);
  api.part('3', G(a.o), [0.32, 0, 0.12]); api.part('3', G(b.o), [0.32, 0, -0.12], { noLabel: true });
  // Coude tournant à 45° sur le raccord du côté fond
  const P = V(a.q.p), U = V(a.q.d), W = U.clone().add(V([0.9, 0, 0.45])).normalize(), k = P.clone().addScaledVector(U, 0.013), f = k.clone().addScaledVector(W, 0.02);
  const n = G(ecr6(0.0175, 0.012, 'zinc')); n.quaternion.setFromUnitVectors(V([0, 1, 0]), U); n.position.copy(P).addScaledVector(U, 0.002);
  api.part('4', F(n, tu([P.toArray(), k.toArray(), f.toArray()])), [0.32, 0.1, 0.14]);
  prises.fond = { p: f, d: W, male: true }; prises.tige = b.q;
  return { view: { dir: [0.8, 0.25, 0.55], prises, piedVerin: [XE, YC + Lv, ZC], mat: { x: 0.113, face: N1 } } };
}
import { tuyau } from '../outils.js';
const tu = (pts) => tuyau(pts, 0.0058, 'zinc', { rc: 0.008, radial: 12 });
