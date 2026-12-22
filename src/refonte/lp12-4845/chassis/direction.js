// P187 vérins de direction, P189 vérin, P191 tube, P193 tige, P195 axe à plateau. Coupe de la page 164 (40,6 px/po, tube de
// 4,3 po) ; entraxe 39,4 po donné par les chapes des deux cadres (39,6 po mesurés sur la coupe de la page 162).
import { THREE, S, G, T, C, fondre, tourne, tuyau, PI, PO, RAIL, prise, prisePosee, sous, pose } from '../commun.js';
import { p, enPlan, cordon, copie, rond, boulon, rondelle } from './outils.js';
import { OEIL_AV } from './avant.js';
import { OEIL_AR } from './arriere.js';
import { relier } from '../roulage/acheminement.js';
import { selonVue, allege, S as SL } from '../roulage/pieces.js';
import { graisseur, graisseurCoude, maleDroit } from './articulation.js';

/** Entraxe du vérin en marche droite et son angle en plan. */
export const L_VERIN = Math.hypot(OEIL_AV[0] - OEIL_AR[0], OEIL_AR[2] - OEIL_AV[2]) * PO;
const ANGLE = Math.atan2(OEIL_AR[2] - OEIL_AV[2], OEIL_AV[0] - OEIL_AR[0]);
export const poseVerin = (s) => [[p(OEIL_AR[0]), RAIL + p(OEIL_AR[1]), s * p(OEIL_AR[2])], [0, s * ANGLE, 0]];
export const poseAxe = (av, s) => { const o = av ? OEIL_AV : OEIL_AR; return [p(o[0]), RAIL + p(-4.78), s * p(o[2])]; };
const RT = 0.0546, RI = 0.0495, RO = 0.0607, EO = 0.0425, RR = 0.0245, BLOC = 0.079;
export const ORIFICES = { fond: prise([0.1, BLOC, 0.012], [0, 1, 0]), tige: prise([0.136, BLOC, 0.012], [0, 1, 0]) };

const rotule = () => copie('rotule175', () => fondre(
  tourne([[0.0295, -0.016], [0.034, -0.016], [0.034, -0.003], [0.0327, -0.002], [0.0327, 0.002], [0.034, 0.003], [0.034, 0.016], [0.0295, 0.016], [0.031, 0], [0.0295, -0.016]], 'steel', 'y', null, 24),
  tourne([[0.02225, -0.0225], [0.0262, -0.0225], [0.0292, -0.013], [0.0308, 0], [0.0292, 0.013], [0.0262, 0.0225], [0.02225, 0.0225], [0.02225, -0.0225]], 'chrome', 'y', null, 24)));
const poseGraisseur = (o, q, d) => { o.position.set(...q); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d).normalize()); return G(o); };

export function P191(api) {
  const m = C.rouge;
  // Tube soudé sur le fond et l'œil : montré avec les pièces de la liste, comme sur le dessin.
  api.add(fondre(
    enPlan([...Array.from({ length: 15 }, (_, i) => { const a = PI / 2 + (PI * i) / 14; return [2.39 * Math.cos(a), 2.39 * Math.sin(a)]; }), [1.9, -2.39], [2.6, -1.75], [2.6, 1.75], [1.9, 2.39]], -EO / 2 / PO, EO / 2 / PO, m, [[0, 0, 1.34]]),
    tourne([[0, 0.062], [0.05, 0.062], [RT, 0.0665], [RT, 0.0755], [0.052, 0.079], [0, 0.079]], m, 'x', null, 24),
    tourne([[RI, 0.07], [RT, 0.081], [RT, 0.7], [RI + 0.001, 0.7], [RI, 0.69], [RI, 0.07]], m, 'x', null, 24),
    T(S.weldRing(RT - 0.0005, 0.008, m, { axis: 'x' }), [0.0785, 0, 0]),
    T(S.box(0.082, 0.034, 0.05, m, { r: 0.003 }), [0.118, BLOC - 0.017, 0.012]),
    ...[ORIFICES.fond, ORIFICES.tige].map((q) => T(S.ring(0.0135, 0.0095, 0.0016, 'steel', { seg: 24 }), [q.p.x, BLOC + 0.0002, q.p.z])),
    // Conduite rigide du côté tige, du bloc au manchon de tête.
    tuyau([[0.155, 0.063, 0.024], [0.2, 0.066, 0.024], [0.585, 0.068, 0.018], [0.62, 0.068, 0.018], [0.62, 0.045, 0.012]], 0.0064, m, { rc: 0.016, radial: 12 }),
    T(S.cyl(0.0105, 0.022, m, { axis: 'x', seg: 18 }), [0.169, 0.0635, 0.024]), T(S.cyl(0.0105, 0.018, m, { axis: 'x', seg: 18 }), [0.598, 0.068, 0.018]), T(S.cyl(0.0115, 0.02, m, { seg: 18 }), [0.62, 0.058, 0.0155]),
  ));
  api.part('1', rotule(), [0, 0.16, 0]);
  for (const s of [-1, 1]) api.part('2', poseGraisseur(graisseur(), [0.028, 0, s * (RO - 0.004)], [0, 0, s]), [0, 0, s * 0.09], { noLabel: s < 0 });
  return { view: { dir: [-0.5, 0.6, 0.75] } };
}
/** Tige du vérin : origine à la rotule, tige vers −X. */
export function P193(api) {
  const m = C.rouge, k = RO / 72 / PO;
  api.add(fondre(
    enPlan([...Array.from({ length: 17 }, (_, i) => { const a = (-105 * PI) / 180 + ((210 * PI) / 180) * (i / 16); return [72 * k * Math.cos(a), 72 * k * Math.sin(a)]; }), [-117 * k, 35 * k], [-117 * k, -35 * k]], -EO / 2 / PO, EO / 2 / PO, m, [[0, 0, 1.34]]),
    tourne([[0.0125, -0.105], [0.0145, -0.099], [0.0245, -0.108]].map(([a, b]) => [a, b]).concat([]), 'steel', 'x', null, 24),
    tourne([[0, -0.0965], [0.0145, -0.0965], [0.017, -0.102], [RR, -0.108], [RR, -0.582], [0.0155, -0.588], [0.0152, -0.662], [0.0135, -0.668], [0, -0.668]], 'chrome', 'x', null, 24),
    T(S.weldRing(0.0165, 0.008, m, { axis: 'x' }), [-0.099, 0, 0])));
  api.part('1', rotule(), [0, 0.13, 0]);
  api.part('2', poseGraisseur(graisseur(), [-0.036, 0, -0.0505], [-0.25, 0, -1]), [-0.03, 0, -0.09]);
  return { view: { dir: [0.5, 0.6, 0.75] } };
}
/** interieur : false dans les vues d'ensemble (piston, manchon, écrou et joints cachés par le tube). */
export function P189(api, { interieur = true } = {}) {
  api.part('1', sous(api, 'P191'), [-0.25, 0, 0]);
  api.part('2', sous(api, 'P193', [L_VERIN, 0, 0]), [0.55, 0, 0]);
  const x = L_VERIN - 0.588;
  const gorge = (x0, r) => [[r, x0], [r - 0.0045, x0 + 0.0006], [r - 0.0045, x0 + 0.0084], [r, x0 + 0.009]];
  if (interieur) api.part('3', tourne([[0.0154, x - 0.048], [0.047, x - 0.048], [0.049, x - 0.046], ...gorge(x - 0.038, 0.049), ...gorge(x - 0.018, 0.049), [0.049, x - 0.002], [0.047, x], [0.0154, x], [0.0154, x - 0.048]], 'steel', 'x', null, 24), [0.18, 0, 0]);
  if (interieur) api.part('4', tourne([[0.0252, 0.641], [0.041, 0.641], [0.0425, 0.646], [0.0425, 0.653], [0.049, 0.659], ...gorge(0.668, 0.049), [0.049, 0.7015], [0.0305, 0.7015], [0.0252, 0.7]].concat([[0.0252, 0.641]]), 'steel', 'x', null, 24), [0.33, 0, 0]);
  // Bague de tête vissée sur le tube, quatre trous de clé.
  api.part('5', fondre(tourne([[0.0258, 0.704], [0.051, 0.704], [0.0547, 0.7], [0.0547, 0.664], [0.0605, 0.664], [0.0635, 0.667], [0.0635, 0.716], [0.0605, 0.7195], [0.0258, 0.7195], [0.0258, 0.704]], C.rouge, 'x', null, 24),
    ...[0, 1, 2, 3].map((i) => { const a = PI / 4 + (i * PI) / 2; return T(S.cyl(0.0042, 0.0012, 'darkSteel', { axis: i % 2 ? 'y' : 'y', seg: 14 }), [0.7, 0.0632 * Math.cos(a), 0.0632 * Math.sin(a)], [a, 0, 0]); })), [0.42, 0, 0]);
  if (interieur) api.part('6', T(S.nut(0.0445, 0.026, 'zinc', { axis: 'x' }), [x - 0.0615, 0, 0]), [0.1, 0, 0]);
  const t = (R, r, q) => S.torus(R, r, 'rubber', { axis: 'x', pos: [q, 0, 0] });
  if (interieur) api.part('7', G(t(0.0467, 0.0034, x - 0.0335), t(0.0467, 0.0034, x - 0.0135), t(0.0468, 0.0025, 0.6725), S.ring(0.0288, 0.0247, 0.006, 'rubber', { axis: 'x', pos: [0.7065, 0, 0] }), S.ring(0.03, 0.0248, 0.03, 'brass', { axis: 'x', pos: [0.684, 0, 0] })), [0.26, 0.12, 0]);
  return { view: { dir: [0.35, 0.55, 0.85] } };
}
/** Axe à plateau : dessous du plateau à y = 0. */
export function P195(api, { graisse = true } = {}) {
  const r = 0.0222;
  api.part('1', fondre(
    T(S.extrude(Array.from({ length: 36 }, (_, i) => [0.0545 * Math.cos((i * PI) / 18), 0.0545 * Math.sin((i * PI) / 18)]), 0.0127, C.rouge, { holes: [rond(0.0381, 0, 0.0083), rond(-0.0381, 0, 0.0083), rond(0, 0.0381, 0.0105), rond(0, -0.0381, 0.0105)] }), [0, 0.00635, 0], [PI / 2, 0, 0]),
    tourne([[0, -0.106], [0.0155, -0.106], [r, -0.098], [r, 0.001]], 'steel', 'y', null, 24), T(S.cyl(0.0035, 0.004, 'darkSteel', { axis: 'x', seg: 12 }), [r - 0.0015, -0.048, 0]),
  ), [0, -0.05, 0]);
  if (graisse) api.part('2', T(G(graisseurCoude()), [0, 0.0122, 0]), [0, 0.06, 0]);
  return { view: { dir: [0.6, 0.55, 0.8] } };
}

// ---------------------------------------------------------------- P187
const R12 = 0.011;
/** Tés passe-tôle (repère 7) sur la plaque 6 : pied, orifice du haut (alimentation), branches gauche et droite. */
const TES = [p(-10.4), p(-13.6)], Y6 = RAIL + p(6.5), EP6 = 0.0095;
function te(x) {
  const y = Y6 + EP6 + 0.03, o = [T(SL.box(0.026, 0.026, 0.026, 'zinc', { r: 0.003 }), [x, y, 0]), T(SL.nut(0.031, 0.009, 'zinc'), [x, Y6 + EP6 + 0.0045, 0]), T(S.cyl(0.0105, 0.05, 'zinc', { seg: 18 }), [x, Y6 + 0.004, 0]), T(SL.nut(0.031, 0.01, 'zinc'), [x, Y6 - 0.005, 0])];
  const b = [[0, 1, 0], [0, 0, 1], [0, 0, -1]].map((d) => maleDroit(prise([x + d[0] * 0.013, y + d[1] * 0.013, d[2] * 0.013], d), R12, 3));
  return { objet: fondre(...o, ...b.map((q) => q.objet)), haut: b[0].q, droite: b[1].q, gauche: b[2].q };
}
export const prisesTes = () => TES.map((x) => te(x).haut);
/** Traversée de cloison du pilotage (P083, repère 58), entre les deux tés de la même plaque 625-7708. */
export const PILOTE6 = { ...prise([p(-12), Y6 + EP6, 0], [0, 1, 0]), ep: EP6 };
/**
 * Côté plomberie des vérins, commun à P187 (repères 5 à 8) et à P083 (repères 15, 6, 29 et trousse 41) : les mêmes pièces,
 * décrites une seule fois ; dans la machine entière, seul P187 les dessine.
 */
export function plomberieVerins() {
  const M = { 1: pose(...poseVerin(1)), [-1]: pose(...poseVerin(-1)) }, males = {}, raccords = [];
  for (const s of [1, -1]) for (const k of ['fond', 'tige']) { const f = maleDroit(prisePosee(ORIFICES[k], M[s]), R12, 3.3); males[s + k] = f.q; raccords.push({ objet: f.objet, s, k }); }
  const plaque = T(fondre(enPlan([[-15.4, -1.6, 0.8], [-15.4, 1.6, 0.8], [-8.2, 2.7, 0.3], [-7.25, 2.7, 0.3], [-7.25, -2.7, 0.3], [-8.2, -2.7, 0.3]].map(([x, z, r]) => [x, z, r]), 6.5, 6.5 + EP6 / PO, C.rouge, [...TES.map((x) => [x / PO, 0, 0.43]), [-12, 0, 0.3]]), cordon([[-8.25, 6.47, -2.5], [-8.25, 6.47, 2.5]], 0.008), cordon([[-7.2, 6.55, -2.5], [-7.2, 6.55, 2.5]], 0.006)), [0, RAIL, 0]);
  const tes = TES.map((x) => te(x));
  // Quatre boyaux croisés : un té alimente le fond du vérin droit et le côté tige du gauche ; l'autre, l'inverse.
  const P = ([x, y, z], s) => [p(x), RAIL + p(y), s * p(z)];
  const lignes = [[1, 'fond', tes[1].droite, 'A', 0], [-1, 'tige', tes[1].gauche, 'A', 1], [1, 'tige', tes[0].droite, 'B', 1], [-1, 'fond', tes[0].gauche, 'B', 0]];
  const boyaux = G(...lignes.map(([s, k, t, c, av]) => {
    const via = [[-28 + av * 2.4, -1.6, 9.4 - av], [-23 + av * 3, 3.8, 8.6 - av * 0.6], [-15.5 + av * 3, 7.2, 6.6]].map((q) => P(q, s));
    return selonVue(relier)(males[s + k], t, R12, { ref: 'P187/8', radial: 7, raccordA: { adapt: false }, raccordB: { adapt: false }, versA: [0.35, 0, -s], via, mou: 1.03, sol: 0, circuit: [`direction${c}`, `Direction, ligne ${c}`, 'Té de la plaque de traversée', `Vérin ${s > 0 ? 'droit' : 'gauche'}, côté ${k}`] });
  }));
  return { raccords, plaque, tes, boyaux };
}
/** ref : false dans la machine entière (P197 y est une ligne à part) ; facettes et raccords allégés. */
export function P187(api, o = {}) {
  if (o.ref !== false) return direction(api, o);
  const q = S.setQuality(0.33);
  try { return allege(true, () => direction(api, o)); } finally { S.setQuality(q); }
}
function direction(api, { ref = true } = {}) {
  const c = plomberieVerins();
  for (const s of [1, -1]) api.part('1', sous(api, 'P189', ...poseVerin(s), { interieur: ref }), [0, 0.12, s * 0.35], { noLabel: s < 0 });
  const axes = G();
  for (const av of [0, 1]) for (const s of [1, -1]) {
    const q = poseAxe(av, s); axes.add(sous(api, 'P195', q, null, { graisse: !!av }));
    // Deux vis par plateau, dans les trous taraudés de la chape.
    for (const k of [1, -1]) {
      const b = [q[0] + k * 0.0381, q[1] + 0.0127, q[2]];
      api.part('4', rondelle(0.0135, 0.0082, 0.004, b, [0, 1, 0], true), [0, 0.32, 0], { noLabel: !(av && s > 0 && k > 0) });
      api.part('3', boulon(0.0159, 0.0254, [b[0], b[1] + 0.004, b[2]], [0, 1, 0]), [0, 0.4, 0], { noLabel: !(av && s > 0 && k > 0) });
    }
  }
  api.part('2', axes, [0, 0.24, 0]);
  c.raccords.forEach((f) => api.part('5', f.objet, [0, 0.2, f.s * 0.35], { noLabel: !(f.s > 0 && f.k === 'fond') }));
  api.part('6', c.plaque, [0, 0.3, 0]);
  c.tes.forEach((t, i) => api.part('7', t.objet, [0, 0.42, 0], { noLabel: i > 0 }));
  api.part('8', c.boyaux, [0, 0.5, 0]);
  if (ref) api.part('9', sous(api, 'P197'), [0.45, 0, 0]);
  return { view: { dir: [0.75, 0.75, 0.75] } };
}
