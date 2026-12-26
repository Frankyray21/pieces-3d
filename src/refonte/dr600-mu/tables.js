// Pages 14, 15 et 26 : table coulissante, table inférieure, système de tilt, dans le repère de la machine.
import { ROUGE_TABLES, GRIS_TABLES, teinte, S, THREE, PI, V, ROUGE, NOIR, UHMW, fus, pose, miroir, arrondi, rect, cercle, tole, boite, cylE, tour, bague, disque, rosace, trousC, boulons, axeY, copie, visCreuse } from './outils.js';

export const XT = 1.397, XP = 2.25, YPIV = 0.985, XPIV = 2.4, ZLUG = 0.53;
const PAIR = 0.2775; // axe de chaque paire de rails (± Z)

// ------------------------------------------------ P015 table inférieure GA007
const X0 = 0.93, X1 = 2.03, YP0 = 0.837, YP = 0.877, YR = 0.99;
/** Bras de blocage : tube et deux chapes ouvertes, entraxe L, le long de X. */
function bras(L) {
  const o = [boite(0.03, L - 0.03, -0.015, 0.015, -0.015, 0.015, NOIR, 0.003)];
  for (const [x, s] of [[0, 1], [L, -1]]) { o.push(boite(x + s * 0.04 - 0.012, x + s * 0.04 + 0.012, -0.024, 0.024, -0.027, 0.027, NOIR, 0.003)); for (const k of [-1, 1]) o.push(tole('z', arrondi([[-0.026, -0.022], [0.036, -0.022], [0.036, 0.022], [-0.026, 0.022]].map(([a, b]) => [x + s * a, b]), 0.019, 6), k * 0.021, 0.01, NOIR, [[x, 0, 0.0085]])); }
  return fus(o);
}
export function P015(api, { ensemble = false } = {}) {
  teinte(GRIS_TABLES);
  const { part } = api, N = ROUGE, o = [];
  const c = arrondi([[X0, -0.4], [X0 + 0.11, -0.5], [X1 - 0.11, -0.5], [X1, -0.4], [X1, 0.4], [X1 - 0.11, 0.5], [X0 + 0.11, 0.5], [X0, 0.4]], 0.02, 3);
  o.push(tole('y', c, (YP0 + YP) / 2, YP - YP0, N, [arrondi([[XT - 0.13, -0.09], [XT + 0.13, -0.09], [XT + 0.13, 0.09], [XT - 0.13, 0.09]], 0.05, 6), ...trousC(20, 0.148 + 0.02, 0.0085, 0.15, XT, 0)]));
  o.push(S.boltSet(rosace(20, 0.168, ([x, z]) => [XT + x, YP, z], 0.15).filter(([, , z]) => Math.abs(z) < 0.15), 0.014, 0.01, 'blackOxide', { head: 'socket' }));
  // Rails en L tournés vers l'extérieur de la paire, goussets arrondis, vis de plaques noyées
  for (const s of [-1, 1]) for (const k of [-1, 1]) {
    const zw = s * PAIR + k * 0.05, zf = zw + k * 0.07, z = (a, b) => [Math.min(a, b), Math.max(a, b)];
    o.push(boite(X0 + 0.07, X1 - 0.02, YP, YR, ...z(zw, zw - k * 0.012), N, 0.001), boite(X0 + 0.07, X1 - 0.02, YR - 0.016, YR, ...z(zw - k * 0.012, zf), N, 0.002));
    o.push(S.weld([[X0 + 0.07, YP, zw], [X1 - 0.02, YP, zw]], 0.007, N));
    const ng = k === s ? 6 : 3;
    for (let i = 0; i < ng; i++) { const x = X0 + 0.1 + (i * (X1 - X0 - 0.17)) / (ng - 1); o.push(tole('x', arrondi([[zw, YP], [zf + k * 0.004, YP], [zf + k * 0.004, YP + 0.044, 0.026], [zw, YP + 0.044]], 0, 5), x, 0.014, N)); }
  }
  // Taquet latéral, patte percée et fin de course
  o.push(tole('x', arrondi([[-0.02, YP0 - 0.03], [0.02, YP0 - 0.03], [0.02, YP + 0.01], [0.0, YP + 0.085, 0.008], [-0.028, YP + 0.045], [-0.02, YP]], 0.004), X1 + 0.008, 0.016, N), tole('x', rect(-0.225, YP, -0.185, YP + 0.075, 0.003), X0 + 0.02, 0.008, N, [[-0.205, YP + 0.022, 0.007], [-0.205, YP + 0.053, 0.007]]));
  o.push(tole('x', rect(-0.05, YP, 0.05, YP + 0.045, 0.004), X1 - 0.02, 0.014, N, [[0.02, YP + 0.022, 0.008]]));
  part('1', fus(o), [0, 0, 0]);
  for (const [i, z] of [-PAIR - 0.085, -PAIR + 0.085, PAIR - 0.085, PAIR + 0.085].entries()) {
    const xs = [0.1, 0.3, 0.5, 0.7, 0.9].map((k) => X0 + 0.07 + k * (X1 - X0 - 0.09));
    part('3', fus(tole('y', rect(X0 + 0.07, z - 0.034, X1 - 0.02, z + 0.034, 0.002), YR + 0.005, 0.01, UHMW, xs.map((x) => [x, z, 0.0085])), xs.map((x) => tour([[0, 0], [0.0083, 0.004], [0.0035, 0.004], [0.0035, 0.001], [0, 0.001]], 'darkSteel', 'y', [x, YR + 0.004, z], 18))), [0, 0.28, 0], { noLabel: i > 0 });
  }
  const at2 = fus(tole('x', arrondi([[-0.05, -0.045], [-0.035, -0.06], [0.035, -0.06], [0.05, -0.045], [0.05, 0.05], [-0.05, 0.05]], 0.003), 0, 0.012, N, [[-0.04, 0.035, 0.0045], [0.04, 0.035, 0.0045], [-0.04, 0, 0.0045], [0.04, 0, 0.0045]]), tole('z', arrondi([[0, -0.022], [0.05, -0.022], [0.05, 0.022], [0, 0.022]], 0.02, 6), 0, 0.028, N, [[0.028, 0, 0.0085]]), boulons([[0.006, 0.035, -0.04], [0.006, 0.035, 0.04], [0.006, 0, -0.04], [0.006, 0, 0.04]], 0.008, 'x'));
  for (const [i, s] of [1, -1].entries()) {
    part('2', S.at(i ? copie(at2) : at2, [X0 + 0.065, YP + 0.062, s * PAIR]), [-0.25, 0.12, 0], { noLabel: i > 0 });
    part('4', S.at(bras(0.4), [X0 + 0.093, YP + 0.062, s * PAIR]), [-0.05, 0.24, 0], { noLabel: i > 0 });
    // bras longs non fournis : à côté de la table, comme sur la page
    if (!ensemble) part('5', S.at(bras(0.56), [X0 + 0.25, YP0 + 0.03, 0.62 + i * 0.12]), [0, 0, 0.12], { noLabel: i > 0 });
  }
  teinte(null);
  return { view: { dir: [0.9, 0.6, 0.65] } };
}

// ------------------------------------------------ P014 table coulissante GA013
export function P014(api) {
  teinte(GRIS_TABLES);
  const { part } = api, N = ROUGE, YB = 1.012, YH = 1.042, xa = 1.13, xb = 2.29;
  const o = [];
  const tr = []; for (const z of [-0.43, -0.4, -0.37, -0.2, -0.17, 0.17, 0.2, 0.37, 0.4, 0.43]) for (let i = 0; i < 7; i++) tr.push([1.22 + i * 0.1, z, 0.0065]);
  for (const z of [-0.3, -0.1, 0.02, 0.3]) for (let i = 0; i < 4; i++) tr.push([1.95 + i * 0.075, z, 0.0055]);
  o.push(tole('y', arrondi([[xa, -0.49], [xb, -0.47], [xb, 0.47], [xa, 0.49]], 0.006), (YB + YH) / 2, YH - YB, N, [...tr, rect(1.42, -0.09, 1.66, 0.06, 0.012)]));
  // Poutre avant et manchons des axes de bascule
  o.push(boite(xb - 0.05, xb, 0.925, YB, -0.47, 0.47, N, 0.003), boulons([-0.24, -0.13, -0.08, 0, 0.05, 0.16].map((z) => [xb, 0.975, z]), 0.008, 'x', 'darkSteel', 0.01), S.weld([[xb - 0.02, YH, -0.46], [xb - 0.02, YH, 0.46]], 0.007, N));
  for (const s of [-1, 1]) {
    const z0 = s * 0.41;
    o.push(tole('z', [...cercle(XPIV, YPIV, 0.062, 26, -PI / 2, PI / 2), [xb - 0.002, YPIV + 0.062], [xb - 0.002, YPIV - 0.062]], z0, 0.115, N, [[XPIV, YPIV, 0.0265]]));
    o.push(boite(xb, XPIV - 0.005, YPIV - 0.064, YPIV + 0.045, z0 - 0.04, z0 + 0.04, N, 0.004), S.torus(0.062, 0.0035, N, { axis: 'z', pos: [XPIV, YPIV, z0 + 0.0575] }));
    // Console latérale en U et chape arrière du vérin
    const z = (a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)];
    o.push(tole('z', rect(1.1, 0.935, 1.44, 1.055, 0.004), s * 0.496, 0.012, N, [rect(1.17, 1.02, 1.3, 1.04, 0.003), [1.2, 0.985, 0.01]]), boite(1.11, 1.43, 1.045, 1.057, ...z(0.5, 0.545), N, 0.002), boite(1.11, 1.43, 0.935, 0.947, ...z(0.5, 0.545), N, 0.002), boite(1.425, 1.443, 0.925, 1.068, ...z(0.47, 0.585), N, 0.004));
    o.push(tole('z', arrondi([[1.44, 0.975], [1.47, 0.97], [1.507, 0.985], [1.507, 1.035], [1.47, 1.05], [1.44, 1.045]], 0.022, 5), s * ZLUG, 0.03, N, [[1.47, 1.01, 0.016]]));
  }
  // Console de tuyauterie percée (côté gauche), deux montants minces (côté droit), petites équerres et guides
  o.push(tole('z', arrondi([[1.64, YH], [1.87, YH], [1.87, 1.385], [1.815, 1.385, 0], [1.815, 1.35, 0], [1.8, 1.35, 0], [1.8, 1.385, 0], [1.64, 1.385]], 0.01), 0.4, 0.008, N, [...Array.from({ length: 20 }, (_, i) => [1.765 + (i % 4) * 0.027, 1.12 + Math.floor(i / 4) * 0.05, i % 5 ? 0.0085 : 0.0105]), ...Array.from({ length: 5 }, (_, i) => [1.69, 1.13 + i * 0.05, 0.0145])]));
  for (const x of [1.7, 1.8]) o.push(boite(x - 0.018, x + 0.018, YH, x > 1.75 ? 1.33 : 1.37, -0.402, -0.395, N, 0.001));
  for (const [x, z] of [[1.62, 0.3], [1.85, 0.3], [1.62, 0.14], [1.85, 0.14], [1.75, -0.32]]) o.push(boite(x - 0.03, x + 0.03, YH + 0.034, YH + 0.04, z - 0.02, z + 0.02, N, 0.001), boite(x - 0.03, x - 0.024, YH, YH + 0.036, z - 0.02, z + 0.02, N));
  for (const [x, z] of [[2.2, 0.33], [2.2, -0.42]]) o.push(cylE('y', YH, YH + 0.055, 0.011, x, z, N, 20));
  o.push(tole('x', rect(0.07, YH, 0.115, YH + 0.075, 0.003), 1.3, 0.008, N, [[0.0925, YH + 0.022, 0.007], [0.0925, YH + 0.053, 0.007]]), boite(1.7, 1.725, YH, YH + 0.03, -0.12, 0.0, N, 0.003), boite(1.68, 1.76, YH + 0.0, YH + 0.022, -0.2, -0.09, N, 0.003), boite(1.7, 1.74, YH + 0.022, YH + 0.034, -0.2, -0.09, 'darkSteel', 0.002));
  part('1', fus(o), [0, 0.12, 0]);
  // Glissières : une série par aile de rail. Repères 4, 5 côté extérieur gauche de chaque paire, 3, 6 côté droit (vue de la page 14).
  const L0 = 1.2, L1 = 1.84, xs = [0.08, 0.26, 0.44, 0.56].map((d) => L0 + d);
  let n = { 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 };
  for (const p of [PAIR, -PAIR]) for (const k of [1, -1]) { // k = +1 : aile vers +Z = gauche de la page
    const z = (a, b) => [Math.min(p + k * a, p + k * b), Math.max(p + k * a, p + k * b)], zc = (a) => p + k * a;
    const pose1 = (r, ob, d) => part(r, ob, d, { noLabel: n[r]++ > 0 });
    pose1('2', fus(tole('y', rect(L0, z(0.053, 0.119)[0], L1, z(0.053, 0.119)[1], 0.002), 1.006, 0.011, UHMW, xs.map((x) => [x, zc(0.086), 0.0065])), xs.map((x) => pose(visCreuse(0.008, 0.004, 'darkSteel', '-y'), [x, 1.0085, zc(0.086)], [0, 0, 0]))), [0, -0.12, 0]);
    const s = tole('x', [[0.066, 0.925], [0.2, 0.925], [0.2, 1.01], [0.1335, 1.01], [0.1335, 0.952], [0.066, 0.952]].map(([a, y]) => [zc(a), y]), (L0 + L1) / 2, L1 - L0, NOIR);
    pose1(k > 0 ? '4' : '3', fus(s, xs.flatMap((x) => [0.15, 0.185].map((a) => S.cyl(0.0055, 0.002, 'black', { seg: 12, pos: [x, 1.0102, zc(a)] })))), [0, -0.38, k * 0.03]);
    pose1(k > 0 ? '5' : '6', fus(tole('z', rect(L0, 0.954, L1, 1.0, 0.002), zc(0.128), 0.0095, UHMW, xs.map((x) => [x, 0.976, 0.006]))), [0, -0.22, 0]);
    pose1('7', fus(tole('y', rect(L0, z(0.067, 0.121)[0], L1, z(0.067, 0.121)[1], 0.002), 0.9625, 0.02, UHMW, xs.map((x) => [x, zc(0.094), 0.0065]))), [0, -0.28, 0]);
  }
  // Attaches des bras de blocage, sous la table, dans l'axe de chaque paire
  for (const [i, s] of [1, -1].entries()) part('8', fus(tole('y', rect(1.39, s * PAIR - 0.045, 1.47, s * PAIR + 0.045, 0.008), 1.006, 0.012, N, [[1.402, s * PAIR - 0.032, 0.005], [1.402, s * PAIR + 0.032, 0.005], [1.458, s * PAIR - 0.032, 0.005], [1.458, s * PAIR + 0.032, 0.005]]), tole('z', arrondi([[1.41, 1.0], [1.443, 1.0], [1.44, 0.915, 0.012], [1.405, 0.915, 0.012]], 0, 5), s * PAIR, 0.028, N, [[1.423, 0.939, 0.0085]])), [0, -0.55, 0], { noLabel: i > 0 });
  teinte(null);
  return { view: { dir: [1, 0.55, 0.45] } };
}

// ------------------------------------------------ P026 tilt GA010
/** Vérin à deux chapes entre l'origine et +X (entraxe L). */
function verin(L, conduite) {
  const M = NOIR, o = [], c1 = 0.43;
  for (const [x, s] of [[0, 1], [L, -1]]) { o.push(boite(...(s > 0 ? [0.028, 0.1] : [L - 0.085, L - 0.03]), -0.038, 0.038, -0.045, 0.045, M, 0.008)); for (const k of [-1, 1]) o.push(tole('z', arrondi([[-0.034, -0.034], [0.05, -0.036], [0.05, 0.036], [-0.034, 0.034]].map(([a, b]) => [x + s * a, b]), 0.03, 8), k * 0.031, 0.022, M, [[x, 0, 0.016]])); }
  o.push(cylE('x', 0.09, c1, 0.046, 0, 0, M, 48), cylE('x', c1 - 0.004, c1 + 0.024, 0.05, 0, 0, M, 48), S.gear(0.041, 0.046, 6, 0.014, 'darkSteel', { axis: 'x', pos: [c1 + 0.031, 0, 0] }), cylE('x', c1 + 0.03, L - 0.08, 0.0225, 0, 0, 'chrome', 32), S.weldRing(0.046, 0.007, M, { axis: 'x', pos: [0.1, 0, 0] }));
  o.push(boite(0.045, 0.085, 0.036, 0.056, -0.028, 0.028, M, 0.003));
  for (const z of [-0.014, 0.014]) o.push(cylE('y', 0.054, 0.078, 0.009, 0.065, z, 'zinc', 18), S.cyl(0.0125, 0.012, 'zinc', { seg: 6, pos: [0.065, 0.064, z] }));
  o.push(S.nameplate(0.028, 0.045, { axis: 'z', pos: [0.066, 0, 0.0455] }));
  if (conduite) o.push(S.tube([[0.08, 0.05, 0.034], [0.16, 0.055, 0.04], [0.25, 0.058, 0.034], [0.38, 0.056, 0.03], [0.405, 0.05, 0.028]], 0.005, 'steel', { seg: 50, ends: 'none' }), boite(0.39, 0.42, 0.036, 0.066, 0.01, 0.045, 'zinc', 0.003), S.cyl(0.0095, 0.022, 'zinc', { seg: 6, pos: [0.08, 0.047, 0.034] }), cylE('x', 0.082, 0.098, 0.0078, 0.0503, 0.0342, 'zinc', 6), cylE('x', 0.376, 0.392, 0.0078, 0.0558, 0.0299, 'zinc', 6));
  return fus(o);
}
export function P026(api) {
  teinte(ROUGE_TABLES);
  const { part } = api, N = ROUGE, o = [];
  const Y0 = 1.158, Y1 = 1.198;
  // Plaque octogonale : bras vers les flasques, trou central, couronne de fixation
  const q = (s) => [[2.42, 0.3 * s, 0.05], [2.4, 0.43 * s, 0.12], [2.47, 0.515 * s], [2.2, 0.515 * s], [2.19, 0.42 * s, 0.08], [2.09, 0.34 * s, 0.05]];
  o.push(tole('y', arrondi([[2.58, -0.15], [2.58, 0.15], ...q(1), [1.95, 0.17], [1.95, -0.17], ...q(-1).reverse()], 0.02, 6), (Y0 + Y1) / 2, Y1 - Y0, N, [[XP, 0, 0.1], ...trousC(24, 0.168, 0.0075, 0, XP, 0)]));
  o.push(bague(0.198, 0.1, Y1, Y1 + 0.003, 'steel', 'y', [XP, 0, 0], 64));
  for (const s of [-1, 1]) {
    const fl = arrondi([[2.18, 1.13, 0.045], [2.185, 1.2, 0.045], [2.28, 1.232, 0.06], [2.43, 1.21, 0.1], [2.475, 1.1, 0.12], [2.466, 0.95, 0.065], [2.41, 0.912, 0.03], [2.335, 0.94, 0.065], [2.33, 1.07, 0.05], [2.26, 1.106, 0.02]], 0, 9);
    o.push(tole('z', fl, s * ZLUG, 0.028, N, [[XPIV, YPIV, 0.0265], [2.23, 1.155, 0.0165], [2.33, 1.15, 0.006], [2.39, 1.15, 0.006]]));
    o.push(bague(0.043, 0.0265, 0, 0.012, N, 'z', [XPIV, YPIV, s * ZLUG + (s > 0 ? 0.012 : -0.024)]), S.weld([[2.21, Y1, s * 0.514], [2.46, Y1, s * 0.514]], 0.008, N), S.weld([[2.21, Y0, s * 0.514], [2.46, Y0, s * 0.514]], 0.008, N));
    o.push(tole('x', [[s * 0.514, 1.158], [s * 0.42, 1.158], [s * 0.514, 1.07]], 2.38, 0.014, N));
  }
  part('1', fus(o), [0, 0, 0]);
  // 2 : couronne d'orientation à deux vis sans fin ; carters le long de X, moteurs vers l'avant
  const g = [], M = NOIR;
  g.push(tour([[0.095, 0], [0.198, 0], [0.198, 0.012], [0.215, 0.018], [0.215, 0.108], [0.205, 0.112], [0.205, 0.116], [0.095, 0.116], [0.095, 0]], M, 'y', [0, 0, 0], 80), bague(0.2, 0.09, 0.118, 0.15, 'darkSteel', 'y', [0, 0, 0], 80), bague(0.2055, 0.2005, 0.116, 0.121, 'rubber', 'y', [0, 0, 0], 80));
  g.push(pose(boulons(rosace(24, 0.168, ([x, z]) => [x, 0, z]), 0.012, 'y', 'blackOxide', 0.012), [0, 0.15, 0]), boulons(rosace(36, 0.1945, ([x, z]) => [x, 0.15, z]), 0.004, 'y', 'darkSteel', 0.002));
  for (const s of [-1, 1]) {
    const z = s * 0.235, y = 0.062;
    g.push(cylE('x', -0.24, 0.165, 0.055, y, z, M, 40), cylE('x', -0.252, -0.24, 0.058, y, z, M, 40), boite(-0.16, 0.13, 0.012, 0.112, Math.min(s * 0.15, z), Math.max(s * 0.15, z), M, 0.012));
    g.push(boulons(rosace(6, 0.044, ([a, b]) => [-0.252, y + a, z + b]), 0.007, '-x', 'zinc', 0.005), cylE('x', 0.165, 0.18, 0.058, y, z, M, 40), tole('x', arrondi([[z - 0.075, y - 0.02], [z, y - 0.055], [z + 0.075, y - 0.02], [z + 0.075, y + 0.02], [z, y + 0.055], [z - 0.075, y + 0.02]], 0.015), 0.188, 0.016, M), boulons([[0.196, y, z - 0.06], [0.196, y, z + 0.06]], 0.011, 'x'), cylE('x', 0.196, 0.345, 0.036, y, z, M, 36), bague(0.0375, 0.03, 0.29, 0.296, M, 'x', [0, y, z]), cylE('x', 0.345, 0.35, 0.03, y, z, 'darkSteel', 30));
    for (const x of [-0.17, -0.04, 0.1]) g.push(S.cyl(0.0065, 0.004, 'darkSteel', { axis: 'z', seg: 14, pos: [x, y, z + s * 0.055] }));
    for (const x of [0.24, 0.28]) g.push(axeY([bague(0.013, 0.008, 0, 0.012, 'steel', 'y', [0, 0, 0], 20), disque(0.008, 0, 0.003, 'black')], 'y', [x, y + 0.03, z]));
  }
  part('2', S.at(fus(g), [XP, Y1 + 0.003, 0]), [0, 0.35, 0]);
  const A = [1.47, 1.01], B = [2.23, 1.155], L = Math.hypot(B[0] - A[0], B[1] - A[1]), an = Math.atan2(B[1] - A[1], B[0] - A[0]);
  part('4', S.at(verin(L, true), [A[0], A[1], ZLUG], [0, 0, an]), [-0.3, 0, 0.25]);
  part('3', S.at(verin(L, false), [A[0], A[1], -ZLUG], [0, 0, an]), [-0.3, 0, -0.25]);
  const axe5 = () => fus(axeY([S.cyl(0.0155, 0.1, 'steel', { seg: 28 }), disque(0.026, 0.05, 0.059, 'steel', 'y', [0, 0, 0], 32), S.cyl(0.011, 0.002, 'darkSteel', { pos: [0, 0.0595, 0] }), S.cyl(0.005, 0.008, 'brass', { seg: 6, pos: [0, 0.062, 0] })], 'z'));
  let i = 0; for (const s of [1, -1]) for (const p of [A, B]) part('5', S.at(axe5(), [p[0], p[1], s * ZLUG], [0, s < 0 ? PI : 0, 0]), [p === A ? -0.3 : 0.05, 0, s * 0.45], { noLabel: i++ > 0 });
  const axe6 = () => fus(axeY([S.cyl(0.026, 0.19, 'steel', { seg: 36 }), disque(0.04, 0.095, 0.107, 'steel'), bague(0.016, 0.011, 0.107, 0.109, 'darkSteel')], 'z'));
  for (const [k, s] of [1, -1].entries()) part('6', S.at(axe6(), [XPIV, YPIV, s * 0.455], [0, s < 0 ? PI : 0, 0]), [0.05, -0.05, s * 0.4], { noLabel: k > 0 });
  teinte(null);
  return { view: { dir: [0.85, 0.6, 0.9] } };
}
