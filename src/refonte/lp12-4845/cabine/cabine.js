// P053, P055 « Cab Installation » 628-0596 : cabine ROPS/FOPS ouverte 628-0597, relevée sur la page 30 à 1,17 mm/px
// (tubes de 3 po au toit et aux montants, longeron 2 × 4 po au plancher). x : -4,075 (façade aux phares) à -2,755 (côté moteur).
import { S, G, T, P, C, PI, conge, rr, hss, pliage, tuyau, fondre, bloc, sous, imprime } from '../commun.js';
import { serie, boulonGeo, rondelleGeo, retrait, mur, deploye, Q, pose1, memo, cordon, tx, ty, tz } from './petit.js';

export const CAB = { xf: -2.761, xr: -4.075, xc: -3.587, z: 0.87, zr: 0.605, sol: 0.661, rail: [0.553, 0.655], toit: [2.238, 2.314], face: -4.074 };
const R = () => C.rouge, K = CAB;
const TOUR = [[K.xf, -K.z], [K.xf, K.z], [K.xc, K.z], [K.xr, K.zr], [K.xr, -K.zr], [K.xc, -K.z]];
/** Point de la diagonale du marchepied, côté s, à t mètres du coin arrière-large, rentré de d. */
const DL = Math.hypot(K.xr - K.xc, K.z - K.zr), DU = [(K.xr - K.xc) / DL, -(K.z - K.zr) / DL], DN = [-DU[1], DU[0]];
const dia = (s, t, d = 0) => [K.xc + DU[0] * t + DN[0] * d, s * (K.z + DU[1] * t + DN[1] * d)];
export const MARCHE = { t0: 0.09, t1: 0.41, p: 0.165, y: 0.572 };
export const BOULONS_CAB = [0.874, 0.72, 0.49].flatMap((y) => [-0.602, 0.602].map((z) => [y, z]));
// Phares et feux (groupe électrique) : centres des découpes de la façade.
export const FEUX = { phares: [-0.42, 0.42], feux: [-0.24, 0.24], y: 1.29 };

/** Barre de cadre en tube rectangulaire : contour (x, z) plein, coins cassés. */
const barreCadre = (pts, y0, y1, trous = []) => { const b = 0.005; return ty(pts, y1 - y0 - 2 * b, R(), { y: (y0 + y1) / 2, bevel: b, trous }); };

function marchepied(s) {
  // Auge en tôle pliée soudée dans la découpe du longeron.
  const L = MARCHE.t1 - MARCHE.t0, h = K.sol - MARCHE.y, p = MARCHE.p, a = dia(s, MARCHE.t0), b = dia(s, MARCHE.t1), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const g = G(T(S.box(L, 0.006, p, R()), [0, MARCHE.y - 0.003, p / 2]), T(S.box(L, h + 0.006, 0.006, R()), [0, MARCHE.y + h / 2 - 0.003, p + 0.003]), ...[-1, 1].map((q) => T(S.box(0.006, h + 0.006, p + 0.006, R()), [q * (L / 2 + 0.003), MARCHE.y + h / 2 - 0.003, p / 2 + 0.003])));
  const bande = T(S.box(L - 0.03, 0.0015, 0.1, Q.antiderapant), [0, MARCHE.y + 0.00075, 0.062]);
  const pose = (o) => P(o, [c[0], 0, c[1]], [0, Math.atan2(DN[0], s * DN[1]), 0]);
  return [pose(g), pose(bande)];
}

function coque() {
  const g = G(), I = retrait(TOUR, 0.051), k = (s, t) => dia(s, t), ki = (s, t) => dia(s, t, 0.051), { t0, t1 } = MARCHE;
  // Longeron du plancher en deux morceaux, coupé aux marchepieds.
  g.add(barreCadre([k(1, t0), TOUR[2], TOUR[1], TOUR[0], TOUR[5], k(-1, t0), ki(-1, t0), I[5], I[0], I[1], I[2], ki(1, t0)], ...K.rail), barreCadre([k(1, t1), TOUR[3], TOUR[4], k(-1, t1), ki(-1, t1), I[4], I[3], ki(1, t1)], ...K.rail));
  // Toit : cadre en tube de 3 po, traverses, tôle.
  g.add(barreCadre(TOUR, ...K.toit, [retrait(TOUR, 0.071)]), ty(conge(retrait(TOUR, 0.013), 0.012, 4), 0.01, R(), { y: 2.319, bevel: 0.0025 }));
  // Tôle de toit soudée tout autour sur le cadre ; angles du cadre soudés debout (page 30 : bande en retrait sur le tube).
  { const t = retrait(TOUR, 0.0115); g.add(cordon([...t, t[0]].map(([x, z]) => [x, 2.3155, z]), 0.011, R())); for (const [x, z] of retrait(TOUR, 0.0015)) g.add(cordon([[x, K.toit[0] + 0.006, z], [x, K.toit[1] - 0.006, z]], 0.009, R())); }
  for (const z of [-0.43, 0, 0.43]) g.add(hss([K.xr + 0.06, 2.276, z], [K.xf - 0.06, 2.276, z], 0.051, 0.07, R()));
  // Montants.
  const mont = [[-2.802, 0.83], [-2.802, -0.83], [K.xr + 0.04, 0.565], [K.xr + 0.04, -0.565]];
  for (const [x, z] of mont) { g.add(hss([x, K.rail[1] - 0.002, z], [x, K.toit[0] + 0.002, z], 0.076, 0.076, R(), { haut: [1, 0, 0] })); for (const y of [0.663, 2.236]) g.add(cordon([[x - 0.036, y, z - 0.04], [x + 0.036, y, z - 0.04], [x + 0.036, y, z + 0.04], [x - 0.036, y, z + 0.04], [x - 0.036, y, z - 0.04]], 0.008, R())); }
  // Plancher, échancré aux deux marchepieds.
  const F = retrait(TOUR, 0.012), f = (s, t, d) => dia(s, t, d), pr = MARCHE.p + 0.006;
  g.add(ty([F[0], F[1], F[2], f(1, t0, 0.012), f(1, t0, pr), f(1, t1, pr), f(1, t1, 0.012), F[3], F[4], f(-1, t1, 0.012), f(-1, t1, pr), f(-1, t0, pr), f(-1, t0, 0.012), F[5]], 0.006, R(), { y: K.sol - 0.003, trous: [[-4.0, 0.38, 0.0075]] }));
  // Tôle avant (côté moteur) : fenêtre grillagée, traverse à mi-hauteur, bas jusqu'au fond incliné.
  const xt = K.xf + 0.003;
  g.add(tx([[-0.855, 0.374], [0.855, 0.374], [0.855, 2.3], [-0.855, 2.3]], 0.006, R(), { x: xt, trous: [rr(1.5, 0.73, 0.06, 6, 0, 1.82), rr(0.235, 0.046, 0.02, 4, -0.06, 0.51)] }));
  g.add(hss([-2.802, 1.392, -0.79], [-2.802, 1.392, 0.79], 0.076, 0.076, R()), T(P(S.extrude(rr(1.58, 0.2, 0.004, 2), 0.05, R()), null, [0, PI / 2, 0]), [-2.789, 1.105, 0]));
  g.add(T(deploye(1.545, 0.775), [K.xf - 0.006, 1.82, 0], [0, PI / 2, 0]));
  // Écrous soudés des six boulons de 1 1/2 po.
  for (const [y, z] of BOULONS_CAB) g.add(T(S.cyl(0.034, 0.036, 'darkSteel', { axis: 'x', seg: 6 }), [K.xf - 0.018, y, z]), T(S.torus(0.035, 0.0035, R(), { axis: 'x' }), [K.xf - 0.002, y, z]));
  // Façade : grande fenêtre grillagée, découpes des phares, prédécoupes des feux.
  const pre = (z) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => { const u = 0.07, v = 0.047, q = 0.02; return pliage([[z + a * 0.022, FEUX.y + b * v], [z + a * (u - q), FEUX.y + b * v], [z + a * (u - q * 0.3), FEUX.y + b * (v - q * 0.3)], [z + a * u, FEUX.y + b * (v - q)], [z + a * u, FEUX.y + b * 0.012]], 0.0035, 0); });
  g.add(tx([[-0.532, K.rail[1]], [0.532, K.rail[1]], [0.532, K.toit[0]], [-0.532, K.toit[0]]], 0.006, R(), { x: K.face + 0.003, trous: [rr(1.024, 0.71, 0.076, 8, 0, 1.78), ...FEUX.phares.map((z) => rr(0.136, 0.139, 0.014, 4, z, FEUX.y)), ...[-0.24, 0.24].flatMap(pre), [-0.22, 0.865, 0.0055], [-0.22, 0.995, 0.0055]] }));
  g.add(T(deploye(1.075, 0.76), [K.face + 0.013, 1.78, 0], [0, PI / 2, 0]));
  for (const s of [-1, 1]) {
    // Joue latérale à bord d'entrée penché, grille et deux barres verticales soudées dehors.
    g.add(tz(conge([[K.xc + 0.006, K.rail[1]], [-2.838, K.rail[1]], [-2.838, 1.462], [-3.43, 1.462, 0.02]], 0, 4), 0.006, R(), { z: s * 0.851 }), tz(pliage([[K.xc + 0.012, 0.67], [-3.434, 1.45]], 0.012, 0), 0.02, R(), { z: s * 0.846 }));
    g.add(T(deploye(0.37, 0.79), [-3.022, 1.846, s * 0.853]), hss([-3.21, 1.47, s * 0.851], [-2.838, 1.47, s * 0.851], 0.016, 0.02, R()));
    for (const x of [-3.335, -3.2]) g.add(S.rod([x, 1.38, s * 0.8655], [x, 2.24, s * 0.8655], 0.0115, R(), 14), cordon([[x - 0.012, 1.385, s * 0.856], [x - 0.012, 1.455, s * 0.856]], 0.006, R()));
    // Main courante au montant d'entrée.
    const d = [-0.045, s * 0.082];
    g.add(tuyau([[K.xr + 0.03, 1.868, s * 0.6], [K.xr + 0.03 + d[0], 1.868, s * 0.6 + d[1]], [K.xr + 0.03 + d[0], 1.335, s * 0.6 + d[1]], [K.xr + 0.03, 1.335, s * 0.6]], 0.0127, R(), { rc: 0.045, radial: 14 }));
    const [m] = marchepied(s); g.add(m);
  }
  // Fond fermé sous le plancher : jupes et tôle inclinée (0,462 à la façade, 0,374 au cadre).
  const J = retrait(TOUR, 0.03), yb = (x) => 0.374 + ((K.xf - x) / (K.xf - K.xr)) * 0.088;
  g.add(tx([[J[2][1], yb(J[2][0])], [J[3][1], yb(J[3][0])], [J[3][1], K.rail[0] + 0.002], [J[2][1], K.rail[0] + 0.002]], 0.005, R(), { x: J[2][0], trous: [[0.451, 0.468, 0.0085]] }));   // jupe avant, percée pour la prise du klaxon
  for (const [a, b] of [[1, 2], [3, 4], [4, 5], [5, 0]]) g.add(mur(J[a], J[b], yb(J[a][0]), yb(J[b][0]), K.rail[0] + 0.002));
  const pente = Math.atan2(0.088, K.xf - K.xr);
  g.add(P(ty(J.map(([x, z]) => [(x - K.xf) / Math.cos(pente), z]), 0.005, R()), [K.xf, 0.3765, 0], [0, 0, -pente]));
  return fondre(g);
}
/** Coffret des phares (tôle pliée, trapèze en plan). */
function coffretPhares() {
  const y0 = 1.185, y1 = 1.398, x0 = K.face + 0.0065, x1 = x0 + 0.155, g = G();
  const c = [[x0, -0.51], [x1, -0.425], [x1, 0.425], [x0, 0.51]];
  for (const y of [y0 + 0.002, y1 - 0.002]) g.add(ty(c, 0.004, R(), { y, trous: y < 1.3 ? [[-4.005, -0.08, 0.0135], [-3.995, 0.3, 0.0075]] : [] })); // fond : gaine du faisceau et fil du klaxon
  g.add(mur(c[0], c[1], y0, y0, y1, 0.004), mur(c[1], c[2], y0, y0, y1, 0.004), mur(c[2], c[3], y0, y0, y1, 0.004));
  g.add(T(S.cyl(0.013, 0.012, C.caoutchouc, { axis: 'x', seg: 16 }), [x1, y0 + 0.055, 0.1]));
  return fondre(g);
}
/** Coffret du tableau de bord (repère « REF »), bord droit contre la tôle avant (coupe B-B, page 30) : tôle nue derrière la façade d'instruments posée par le groupe électrique. */
function coffretTableau() {
  const y0 = 1.51, g = G(P(S.extrude(conge([[-0.25, y0], [-0.006, y0], [-0.006, y0 + 0.07], [-0.095, y0 + 0.27, 0.01], [-0.25, y0 + 0.27, 0.01]], 0, 3), 0.64, C.noir), [-3.15, 0, 0], [0, -PI / 2, 0]));
  return fondre(g);
}

export function P055(api) {
  api.part('1', memo('coque', coque).clone(), [0, 0, 0]);
  api.part('2', coffretPhares(), [0.35, 0, 0]);
  const v3 = [], v4 = [], v5 = [];
  for (const z of [-0.385, 0.385]) for (const [y, d] of [[1.398, 1], [1.185, -1]]) { const p = (h) => [K.face + 0.045, y + d * h, z]; v5.push([p(0), [0, d, 0]]); v4.push([p(0.0016), [0, d, 0]]); v3.push([p(0.0034), [0, d, 0]]); }
  serie(api, '3', boulonGeo(0.00635, 0.024), v3, 0.14); serie(api, '4', rondelleGeo(0.00635, 0.0018, 1.8), v4, 0.1); serie(api, '5', rondelleGeo(0.00635, 0.0016), v5, 0.07);
  const con = sous(api, 'P057', [-3.22, 0.66, 0.057], null, {}, [-0.34, 0.39, 0, 0.98, -0.311, 0.091]);
  api.part('6', con, [0, 0, 0.7]);
  api.part('7', coffretTableau(), [0, 0.35, 0]);
  const c4 = [-3.43, -2.95].flatMap((x) => [-0.225, -0.045].map((z) => [x, z]));
  serie(api, '9', rondelleGeo(0.0079, 0.0018), c4.map(([x, z]) => [[x, 1.507, z], [0, -1, 0]]), 0.08); serie(api, '8', boulonGeo(0.0079, 0.018), c4.map(([x, z]) => [[x, 1.5052, z], [0, -1, 0]]), 0.14);
  // Boulons de 1 1/2 po × 5 po : tête du côté du cadre motorisé (plaque de 28 mm entre la tôle et la rondelle).
  const xb = -2.727;
  serie(api, '11', rondelleGeo(0.0381, 0.0045, 1.75), BOULONS_CAB.map(([y, z]) => [[xb, y, z], [1, 0, 0]]), 0.2); serie(api, '10', boulonGeo(0.0381, 0.127), BOULONS_CAB.map(([y, z]) => [[xb + 0.0045, y, z], [1, 0, 0]]), 0.32);
  api.part('12', fondre(marchepied(1)[1], marchepied(-1)[1]), [0, 0.15, 0]);
  return { view: { dir: [-0.85, 0.55, 0.85] } };
}
export function P053(api) {
  api.part('1', sous(api, 'P055', [0, 0, 0], null, {}, [-4.115, -2.729, 0.37, 2.33, -0.87, 0.87]));
  return { view: { dir: [-0.85, 0.55, 0.85] } };
}
