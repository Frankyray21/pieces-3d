// Cabine soudée CX011749 (P286 rep. 2), dans le repère de la machine : tôles de flanc à bord roulé, console du côté moteur,
// deux flasques porteurs avec leurs bossages d'axe, goussets du toit, poteaux d'entrée à poignée découpée.
import { S, G, T, V, PI, fondre, tole, conge, rect, cylE, bague, soud, bloc, hss, rebord, pan, long2, oreille, Z, Y, X, Z2, X2, ov } from './base.js';
const R = 'rougeMRI', t = 0.0064;
export const XG = -1.124, XA = -0.1074, ZR = 1.0, ZC = 0.734, XC = -0.387, ZA = -0.138, XP = -0.357, ZP = -0.751;
export const H = { mur: 2.133, coin: 2.06, flanc: 1.992, semelle: 1.5276, bas: 1.137, plancher: 1.15, console: 1.452 };
export const AXES = { ar: Z(826), av: Z(1140), y: 1.053, x: [-0.4435, -0.9705] };
export const VBAS = { ar: [-1.067, 1.222, Z(871)], av: [-1.067, 1.375, Z(1098)] };
/** Ouvertures : panneau avant 21 et panneau arrière 27 (tôle larmée). Contours [z, y]. */
export const OUV21 = (d = 0, n = 5) => rect(Z(1004) - d, Y(590) - d, Z(808) + d, Y(425) + d, 0.045 + d).map((p) => p) && conge([[Z(1004) - d, Y(590) - d], [Z(808) + d, Y(590) - d], [Z(808) + d, Y(425) + d], [Z(1004) - d, Y(425) + d]], 0.05, n);
export const OUV27 = (d = 0, n = 5) => conge([[-0.452 - d, 1.477 - d], [0.415 + d, 1.477 - d], [0.415 + d, 1.655 - d], [0.525 + d, 1.655 - d], [0.525 + d, 1.934 + d], [-0.452 - d, 1.934 + d]], 0.035, n);
export const MANOS = Array.from({ length: 9 }, (_, i) => [Z(837.2 + 30.45 * i), Y(357)]);
/** Pente du tableau de bord (plaque 25) : bord bas côté conducteur, bord haut contre le flanc. */
export const TABLEAU = { bas: [-0.42, 1.717], haut: [-0.125, 1.862], z: [-0.1435, 0.655] };

let cache = {};
export function caisse(e) {
  const k = e ? 'e' : 'c'; if (!cache[k]) cache[k] = bati(e);
  return cache[k].clone();
}
function bati(e) {
  const n = e ? 3 : 6, g = G(), A = (...o) => g.add(...o.flat(9));
  // ---- mur des manomètres (vers le moteur) et son bord roulé
  A(tole('x', [[-0.785, H.console], [ZR, H.semelle], [ZR, H.mur - 0.012], [-0.785, H.mur - 0.012]].map((p, i) => (i === 0 ? p : p)).slice(0, 1).concat([[0.66, H.console], [0.66, H.semelle], [ZR, H.semelle], [ZR, H.mur - 0.012], [-0.785, H.mur - 0.012]]), XG + t / 2, t, R, [OUV27(-0.012, n), ...MANOS.map(([z, y]) => [z, y, 0.0275])]));
  A(rebord([XG, H.mur, ZR], [XG, H.mur, -0.785], [1, 0, 0]));
  // ---- dos arqué
  const arc = (x) => H.mur - 0.073 * Math.pow((x - XG) / (XC - XG), 1.8), m = e ? 4 : 9;
  const hx = Array.from({ length: m + 1 }, (_, i) => XG + ((XC - XG) * i) / m);
  A(tole('z', [[XG, H.semelle], [XC, H.semelle], ...hx.slice().reverse().map((x) => [x, arc(x) - 0.012])], ZR - t / 2, t, R, [[-0.99, 1.63, 0.011], [-0.99, 1.86, 0.011], [-0.88, 1.63, 0.011], [-0.88, 1.86, 0.011], [-0.935, 1.745, 0.026]]));
  for (let i = 0; i < m; i++) A(rebord([hx[i], arc(hx[i]), ZR], [hx[i + 1] + 0.001, arc(hx[i + 1]), ZR], [0, 0, -1]));
  // ---- pan coupé arrière droit
  const c0 = [XC, ZR], c1 = [XA, ZC], Lc = long2(c0, c1);
  A(pan(c0, c1, [[0, H.semelle], [Lc, H.semelle], [Lc, H.flanc - 0.012], [0, H.coin - 0.012]], t, R), rebord([XC, H.coin, ZR], [XA, H.flanc, ZC], [-1, 0, -1]));
  // ---- flanc avant (vers l'articulation) : panneau d'accès, bas arrondi
  A(tole('x', [[ZC, H.semelle], [ZC, H.flanc - 0.012], [ZA, H.flanc - 0.012], [ZA, H.bas], ...conge([[ZA + 0.001, H.bas], [Z(781), H.bas, 0.018], [Z(781), H.semelle]], 0, n).slice(1)], XA - t / 2, t, R, [OUV21(-0.014, n), ...(e ? [] : [791, 901, 1012].map((p) => [Z(p), Y(604), 0.0045]))]));
  A(rebord([XA, H.flanc, ZC], [XA, H.flanc, ZA], [-1, 0, 0], { w: 0.075 }));
  // ---- pan avant : linteau au-dessus du dégagement, puis poteau jusqu'en bas
  const a0 = [XA, ZA], a1 = [XP, ZP], La = long2(a0, a1), sL = (La * (1112 - 1020)) / (1202 - 1020);
  A(pan(a0, a1, [[0, Y(435)], [sL, Y(435) - 0.01], ...conge([[sL, Y(435)], [sL, H.bas, 0.014], [La, H.bas]], 0, n).slice(1), [La, H.coin - 0.012], [0, H.flanc - 0.012]], t, R));
  A(rebord([XA, H.flanc, ZA], [XP, H.coin, ZP], [-1, 0, 0.4]));
  // onglets fermés aux quatre coins
  for (const [x, y, z] of [[XA - 0.02, H.flanc - 0.008, ZC - 0.005], [XA - 0.022, H.flanc - 0.008, ZA], [XC - 0.004, H.coin - 0.008, ZR - 0.02], [XG + 0.022, H.mur - 0.008, ZR - 0.022]]) A(T(S.box(0.036, 0.012, 0.036, R, { r: 0.004 }), [x, y, z]));
  // ---- poteau droit : retour, plaque à poignée découpée
  const poteau = (x, z0, z1, y0, y1, s0, s1) => tole('x', conge([[z0, y0], [z1 + 0.03, y0], [z1, y0 + 0.055], [z1, y1, 0.05], [z0, y1]], 0, n), x, t, R, [conge([[Z(1226), s0], [Z(1210), s0], [Z(1210), s1], [Z(1226), s1]], 0.02, n)]);
  A(poteau(X2(600), -0.69, -0.867, 1.16, H.coin - 0.01, 1.521, 2.0), pan([XP, ZP], [X2(600), ZP - 0.012], [[0, H.bas + 0.02], [0.062, H.bas + 0.02], [0.062, H.coin - 0.012], [0, H.coin - 0.012]], t, R));
  A(tole('x', rect(-0.74, H.plancher, -0.42, H.coin - 0.03), -0.4252, 0.005, R));
  // ---- poteau gauche : deux plaques à poignée et leur fond, au bout de la console
  for (const x of [XG + 0.005, X2(391)]) A(poteau(x, -0.78, -0.867, H.console, H.mur, 1.521, 2.016));
  A(bloc(XG + 0.004, X2(391), H.console, H.mur - 0.02, -0.785, -0.779, R, 0.001));
  // ---- console : dessus à serrure de levage, face, bout biseauté
  const xf = X2(425), yc = H.console;
  A(tole('y', [[XG + t, 0.667], [xf + 0.002, 0.667], [xf + 0.002, -0.86], [XG + t, -0.86]], yc - t / 2, t, R, [[-1.04, -0.048, 0.05], conge([[-1.052, 0.0], [-1.028, 0.0], [-1.028, 0.062], [-1.052, 0.062]], 0.011, 3), [-1.02, 0.28, 0.02]]));
  A(tole('x', conge([[0.667, yc - 0.006], [0.667, 1.137], [Z(1209), 1.137], [Z(1236), 1.255], [Z(1236), yc - 0.006]], 0.003), xf, t, R, [[-0.5, 1.325, 0.032]]));
  A(tole('z', conge([[XG + t, yc - 0.004], [xf, yc - 0.004], [xf, 1.255], [XG + 0.06, 1.255, 0.01], [XG + 0.045, 1.33, 0.01], [XG + t, 1.33]], 0), -0.8585, t, R), S.rod([xf, yc - 0.004, 0.667], [xf, yc - 0.004, -0.858], 0.0055, R, 8));
  // ---- plancher, puits de la semelle du toit, dos du siège
  A(tole('y', rect(xf, -0.668, -0.425, 0.667), H.plancher - 0.0095, 0.0095, R, [conge([[xf + 0.06, -0.60], [-0.47, -0.60], [-0.47, 0.02], [xf + 0.06, 0.02]], 0.02, 3)]));
  A(tole('y', [[XG + t, ZR - t], [XC, ZR - t], [XA - t, ZC], [XA - t, 0.667], [XG + t, 0.667]], H.semelle - t / 2, t, R, [[X(1695.7), Z(715) - 0.02, 0.044], [X(1818), Z(715) - 0.02, 0.044], ...[-0.265, 0, 0.265].map((d) => [-0.771 + d, 0.773, 0.014])]));
  A(tole('z', rect(XG + t, 1.137, XA - t, H.semelle - 0.003), 0.667, t, R), bloc(-0.96, -0.6, 1.137, 1.16, -0.672, -0.664, R, 0.001));
  // ---- flasques porteurs de 40 mm : bossages d'axe, dessus droit
  const flasque = (x, h, z1) => tole('x', conge([[z1, H.bas - 0.004], [z1, h, 0.02], [-0.62, h, 0.02], [-0.62, H.bas - 0.03, 0.02], [AXES.av - 0.073, AXES.y + 0.03], [AXES.av - 0.073, AXES.y - 0.071, 0.07], [AXES.av + 0.073, AXES.y - 0.071, 0.07], [AXES.av + 0.073, H.bas - 0.004, 0.012], [AXES.ar - 0.073, H.bas - 0.004, 0.012], [AXES.ar - 0.073, AXES.y - 0.071, 0.07], [AXES.ar + 0.073, AXES.y - 0.071, 0.07], [AXES.ar + 0.073, H.bas - 0.004, 0.02]].reverse(), 0, n + 2), x, 0.04, R, [[AXES.av, AXES.y, 0.0445], [AXES.ar, AXES.y, 0.0445]]);
  A(flasque(AXES.x[0], 1.3, 0.665), flasque(AXES.x[1], 1.2, 0.665));
  for (const x of AXES.x) for (const z of [AXES.ar, AXES.av]) A(bague(0.058, 0.0445, -0.03, 0.03, R, 'x', [x, AXES.y, z], e ? 20 : 40));
  // ---- goussets du toit : grands bras cintrés, tête repliée, lumière ovale
  for (const [x, bas, s] of [[-0.468 + 0.0195, 1.29, 1], [-1.074 - 0.0205, H.console - 0.002, -1]]) {
    const cour = Array.from({ length: n * 2 + 1 }, (_, i) => { const u = i / (n * 2), a = u * PI / 2; return [0.79 - 0.41 * (1 - Math.cos(a)), 1.92 - (1.92 - bas - 0.11) * Math.sin(a)]; });
    A(tole('x', [[0.965, H.semelle], [0.965, 1.985], ...conge([[0.965, 1.985], [0.955, 2.0, 0.01], [0.79, 2.0, 0.03], [0.79, 1.93]], 0, 3).slice(1), ...cour, [0.33, bas + 0.05], [0.33, bas], [0.66, bas], [0.66, H.semelle]].reverse(), x, 0.038, R, [ov(0.885, 1.76, 0.033, 0.085, 0.032, n), ...[1.611, 1.904].flatMap((y) => [0.863, 0.907].map((z) => [z, y, 0.0139]))]));
    A(T(G(tole('x', conge([[0.80, 1.9], [0.74, 1.88], [0.70, 1.96, 0.03], [0.72, 2.03, 0.03], [0.80, 2.03, 0.03]], 0, 3), 0, 0.05, R)), [x + s * 0.002, -0.01, 0]));
    void s;
  }
  A(hss([XG + 0.05, 1.955, 0.982], [XC - 0.03, 1.955, 0.982], 0.05, 0.028, R));
  // ---- caisson du tableau de bord : devant, dos, face côté conducteur, faux plancher
  const { bas, haut, z } = TABLEAU, q = 0.004;
  for (const [zz] of [[z[0] + q], [z[1] - q]]) A(tole('z', [[bas[0], 1.29], [bas[0], bas[1] - 0.006], [haut[0], haut[1] - 0.006], [XA - t, haut[1] - 0.006], [XA - t, H.bas + 0.002], [bas[0], H.bas + 0.002]].slice(1), zz, 0.005, R));
  A(tole('x', rect(z[0], 1.29, z[1], bas[1] - 0.006), bas[0], 0.005, R), tole('y', rect(-0.425, ZA, XA - t, 0.667), H.bas + 0.003, 0.006, R));
  // ---- coffre de l'écran, entre le tableau et le poteau : dessus, face, fond du dégagement
  const xs = (zz) => XA - ((ZA - zz) * (XA - XP)) / (ZA - ZP) - 0.006;
  A(tole('y', [[-0.42, z[0]], [xs(z[0]) - 0.03, z[0]], [xs(-0.42) - 0.03, -0.42], [-0.42, -0.42]], 1.93, 0.005, R), tole('x', rect(-0.42, H.bas + 0.002, z[0], 1.93), -0.42, 0.005, R), tole('z', rect(-0.42, H.bas + 0.002, xs(-0.42), 1.97), -0.42, 0.005, R));
  A(hss([-0.41, 1.142, z[0]], [-0.41, 1.142, -0.46], 0.03, 0.012, R), hss([-0.11, 1.144, z[0] - 0.004], [-0.40, 1.144, z[0] - 0.004], 0.012, 0.02, R));
  // ---- arceau d'entrée (P282) et oreilles de levage
  A(S.tube([[-0.424, 1.90, -0.43], [-0.45, 1.885, -0.43], [-0.52, 1.80, -0.43], [-0.565, 1.66, -0.43], [-0.62, 1.40, -0.43], [-0.64, 1.25, -0.43], [-0.64, 1.146, -0.43]], 0.0185, R, { seg: e ? 14 : 40, radial: e ? 8 : 16, ends: 'none' }));
  for (const zz of [Z(751), Z(1195)]) A(oreille('x', XG + 0.024, zz, H.mur - 0.004, 0.056, 0.066, 0.0127));
  const o1 = pan(c0, c1, conge([[0.05, H.coin - 0.02], [0.125, H.coin - 0.035], [0.105, H.coin + 0.05, 0.026], [0.055, H.coin + 0.055, 0.026]], 0, 5), 0.0127, R, [[0.082, H.coin + 0.022, 0.0135]]); o1.position.x -= 0.02; o1.position.z -= 0.02;
  const o2 = pan(a0, a1, conge([[La - 0.125, H.coin - 0.04], [La - 0.045, H.coin - 0.03], [La - 0.05, H.coin + 0.045, 0.026], [La - 0.1, H.coin + 0.045, 0.026]], 0, 5), 0.0127, R, [[La - 0.077, H.coin + 0.013, 0.0135]]); o2.position.x -= 0.025;
  A(o1, o2);
  // ---- chapes du vérin de bascule sous la console
  for (const dx of [-0.032, 0.032]) A(tole('x', conge([[VBAS.av[2] - 0.05, 1.446], [VBAS.av[2] + 0.05, 1.446], [VBAS.av[2] + 0.032, VBAS.av[1] - 0.035, 0.03], [VBAS.av[2] - 0.032, VBAS.av[1] - 0.035, 0.03]], 0, 5), VBAS.av[0] + dx, 0.0127, R, [[VBAS.av[2], VBAS.av[1], 0.0165]]));
  if (!e) {
    A(soud([[XG + 0.008, yc, 0.66], [XG + 0.008, yc, -0.78]], 0.007), soud([[xf + 0.003, H.plancher + 0.001, 0.66], [xf + 0.003, H.plancher + 0.001, -0.66]], 0.008), soud([[-0.426, H.plancher + 0.001, 0.66], [-0.426, H.plancher + 0.001, -0.62]], 0.007));
    A(soud([[XG + 0.008, H.semelle, ZR - 0.008], [XC, H.semelle, ZR - 0.008]], 0.007), soud([[XC, H.semelle, ZR], [XC, H.coin - 0.03, ZR]], 0.004), soud([[XA, H.semelle, ZC], [XA, H.flanc - 0.03, ZC]], 0.004), soud([[XA, Y(435), ZA], [XA, H.flanc - 0.03, ZA]], 0.004));
    for (const x of AXES.x) for (const zz of [AXES.ar, AXES.av]) for (const s of [-1, 1]) A(S.weldRing(0.059, 0.005, R, { axis: 'x', pos: [x + s * 0.0205, AXES.y, zz] }));
  }
  return fondre(g);
}
void [V, cylE, Z2];
