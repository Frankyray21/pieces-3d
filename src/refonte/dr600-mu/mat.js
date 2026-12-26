// Pages 16 et 17 : mât de forage et kit de poulies. Mât debout : pied à y = 0, tête de rotation vers +Z, treuil vers -Z.
import { ROUGE_MAT, GRIS_MAT, teinte, S, THREE, PI, ROUGE, NOIR, TEFLON, GLISSIERE, fus, copie, miroir, pose, arrondi, rect, cercle, tole, boite, cylE, tour, bague, disque, rosace, trousC, boulon, boulons, axeY, roulement, lettres } from './outils.js';

export const YTETE = 0.91, ZTROU = 0.45, HM = 2.545, YTR = 1.03, ZTR = -0.401;

// ------------------------------------------------ P017 : longueur le long de Z, semelle à y = 0
export function P017(api) {
  const avant = teinte(null);
  const { part } = api, J = ROUGE, U = 'steel';
  const p = (r, o, d, k = 0) => part(r, fus(o), d, { noLabel: k > 0 });
  const ZG = 0.4, YG = 0.085, ZL = -0.3, YL = 0.075, XF = 0.058, o = [];
  const prof = arrondi([[0.475, 0.03, 0.05], [0.47, 0.17, 0.05], [0.28, 0.185, 0.2], [0.02, 0.195, 0.4], [-0.2, 0.165, 0.2], [-0.375, 0.115, 0.05], [-0.385, 0.01, 0.075], [-0.26, 0.005, 0.05], [-0.17, 0.045, 0.05], [0.2, 0.03, 0.05], [0.33, 0.0, 0.08], [0.44, 0.005, 0.05]], 0, 8);
  for (const s of [-1, 1]) {
    o.push(tole('x', prof, s * XF, 0.006, J, [[ZG, YG, s > 0 ? 0.0225 : 0.0098], [ZL, YL, s > 0 ? 0.013 : 0.0098], ...(s > 0 ? [[0.0, 0.055, 0.005], [-0.028, 0.055, 0.005], [-0.056, 0.055, 0.0065]] : [])]));
    o.push(bague(0.012, 0.0067, s * XF - 0.004, s * XF + 0.004, J, 'x', [0, 0.16, 0.468], 20), bague(0.012, 0.0067, s * XF - 0.004, s * XF + 0.004, J, 'x', [0, 0.085, -0.392], 20));
  }
  // Dessus à trois lumières (pans brisés)
  const h = [[0.45, 0.172], [0.24, 0.181], [-0.03, 0.189], [-0.2, 0.162], [-0.36, 0.115]];
  for (let i = 0; i < 4; i++) { const a = h[i], b = h[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); o.push(pose(tole('y', rect(-XF, -l / 2, XF, l / 2), 0, 0.005, J, [arrondi([[-0.02, -l * 0.38], [0.02, -l * 0.38], [0.02, l * 0.38], [-0.02, l * 0.38]], 0.0195, 6)]), [0, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2], [Math.atan2(a[1] - b[1], b[0] - a[0]), 0, 0])); }
  // Semelle à deux ailes, lumière du câble et trous oblongs ; fourreau du ressort sur équerre, bossages du pivot
  o.push(tole('y', arrondi([[-0.12, -0.13], [0.12, -0.13], [0.145, -0.05], [0.12, 0.1], [0.06, 0.24], [-0.06, 0.24], [-0.12, 0.1]], 0.012), 0.006, 0.012, J, [arrondi([[-0.028, -0.06], [0.028, -0.06], [0.028, 0.09], [-0.028, 0.09]], 0.027, 8), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => arrondi([[a * 0.095 - 0.009, b * 0.075 - 0.018], [a * 0.095 + 0.009, b * 0.075 - 0.018], [a * 0.095 + 0.009, b * 0.075 + 0.018], [a * 0.095 - 0.009, b * 0.075 + 0.018]], 0.0088))]));
  o.push(bague(0.03, 0.0225, 0.05, 0.155, J, 'y', [0.096, 0, -0.1]), disque(0.034, 0.05, 0.062, J, 'y', [0.096, 0, -0.1]), boite(0.06, 0.11, 0.05, 0.062, -0.135, -0.065, J, 0.004), boite(0.061, 0.072, 0.062, 0.12, -0.108, -0.092, J));
  for (const s of [-1, 1]) o.push(bague(0.024, 0.0128, s > 0 ? 0.064 : -0.082, s > 0 ? 0.082 : -0.064, J, 'x', [0, 0.035, -0.15]), tole('x', [[-0.15 - 0.022, 0.0], [-0.15 + 0.022, 0.0], [-0.15 + 0.014, 0.05], [-0.15 - 0.014, 0.05]], s * 0.074, 0.012, J, []));
  o.push(boite(0.062, 0.068, 0.01, 0.024, 0.12, 0.2, J), S.at(S.group(...lettres('HNB', 0.018, 'black')), [0.0618, 0.075, 0.03], [0, PI / 2, 0]), S.weld([[0.063, 0.013, -0.1], [0.063, 0.013, 0.2]], 0.006, J));
  p('10', o, [0, 0, 0]);
  // Grande poulie : gorge, roulements, rondelles, axe creux, écrou et rondelle large
  p('3', axeY([tour([[0.0365, -0.047], [0.066, -0.047], [0.069, -0.044], [0.069, -0.037], [0.052, -0.012], [0.05, 0], [0.052, 0.012], [0.069, 0.037], [0.069, 0.044], [0.066, 0.047], [0.0365, 0.047], [0.0365, 0.022], [0.03, 0.022], [0.03, -0.022], [0.0365, -0.022], [0.0365, -0.047]], U, 'y', [0, 0, 0], 56)], 'x', [0, YG, ZG]), [0, 0.05, 0.42]);
  [-1, 1].forEach((s, i) => { p('2', axeY(roulement(0.036, 0.022, 0, 0.02, { etanche: false }), s > 0 ? 'x' : '-x', [s * 0.024, YG, ZG]), [s * 0.12, 0.05, 0.42], i); p('1', axeY(bague(0.036, 0.0225, 0, 0.0035, U), s > 0 ? 'x' : '-x', [s * 0.0485, YG, ZG]), [s * 0.19, 0.05, 0.42], i); });
  p('8', axeY([cylE('y', -0.054, 0.062, 0.0218, 0, 0, U), cylE('y', -0.09, -0.054, 0.0094, 0, 0, U, 24), disque(0.032, 0.062, 0.074, U), S.cyl(0.009, 0.001, 'black', { pos: [0, 0.0745, 0] }), axeY(S.cyl(0.0025, 0.001, 'black', { pos: [0, 0.0218, 0] }), 'z', [0, 0.02, 0])], 'x', [0, YG, ZG]), [0.36, 0.05, 0.42]);
  p('6', axeY(bague(0.036, 0.0098, 0, 0.0035, 'zinc'), '-x', [-0.061, YG, ZG]), [-0.24, 0.05, 0.42]);
  p('4', S.nut(0.0286, 0.0163, 'zinc', { axis: 'x', pos: [-0.0745, YG, ZG] }), [-0.31, 0.05, 0.42]);
  // Poulie large
  p('16', axeY([tour([[0.0265, -0.047], [0.048, -0.047], [0.056, -0.045], [0.058, -0.041], [0.05, -0.034], [0.044, -0.022], [0.0425, 0], [0.044, 0.022], [0.05, 0.034], [0.058, 0.041], [0.056, 0.045], [0.048, 0.047], [0.0265, 0.047], [0.0265, 0.028], [0.021, 0.028], [0.021, -0.028], [0.0265, -0.028], [0.0265, -0.047]], U, 'y', [0, 0, 0], 56), ...[-1, 1].flatMap((s) => rosace(12, 0.036, ([x, z]) => S.cyl(0.0045, 0.0012, 'black', { seg: 12, pos: [x, s * 0.0471, z] })))], 'x', [0, YL, ZL]), [0, 0.05, -0.36]);
  [-1, 1].forEach((s, i) => { p('15', axeY(roulement(0.026, 0.0128, 0, 0.0145), s > 0 ? 'x' : '-x', [s * 0.03, YL, ZL]), [s * 0.12, 0.05, -0.36], i); p('14', axeY(bague(0.024, 0.0132, 0, 0.003, U), s > 0 ? 'x' : '-x', [s * 0.0492, YL, ZL]), [s * 0.18, 0.05, -0.36], i); });
  p('13', axeY([cylE('y', -0.054, 0.062, 0.0125, 0, 0, U), cylE('y', -0.086, -0.054, 0.0094, 0, 0, U, 24), disque(0.022, 0.062, 0.072, U), S.cyl(0.006, 0.001, 'black', { pos: [0, 0.0725, 0] })], 'x', [0, YL, ZL]), [0.32, 0.05, -0.36]);
  p('7', axeY(bague(0.019, 0.0098, 0, 0.003, 'zinc'), '-x', [-0.061, YL, ZL]), [-0.24, 0.05, -0.36]);
  p('4', S.nut(0.0286, 0.0163, 'zinc', { axis: 'x', pos: [-0.074, YL, ZL] }), [-0.31, 0.05, -0.36], 1);
  // Pivot, ressort, vis de réglage, boulons d'extrémité
  p('12', axeY([cylE('y', -0.1, 0.083, 0.0125, 0, 0, U), disque(0.022, 0.083, 0.09, U), S.cyl(0.006, 0.001, 'black', { pos: [0, 0.0905, 0] })], 'x', [0, 0.035, -0.15]), [0.3, -0.06, 0]);
  p('11', S.spring(0.0155, 0.0032, 0.075, 10, 'darkSteel', { pos: [0.096, 0.1, -0.1] }), [0.1, 0.18, 0]);
  p('17', S.bolt(0.024, 0.05, 'zinc', { pos: [0.096, 0.172, -0.1] }), [0.1, 0.32, 0]);
  [[0.16, 0.468], [0.085, -0.392]].forEach(([y, z], i) => { p('9', S.at(S.bolt(0.0127, 0.135, 'zinc', { axis: 'x' }), [0.062, y, z]), [0.24, 0.06, i ? -0.45 : 0.5], i); p('5', S.nut(0.019, 0.011, 'zinc', { axis: 'x', pos: [-0.069, y, z] }), [-0.24, 0.06, i ? -0.45 : 0.5], i); });
  teinte(avant);
  return { view: { dir: [1, 0.55, 0.75] } };
}

// ------------------------------------------------ P016
const XM = 0.185; // demi-largeur du mât
export function P016(api, { ensemble = false } = {}) {
  teinte(ROUGE_MAT);
  const { part, sub } = api, J = ROUGE, U = 'steel';
  const p = (r, o, d, k = 0) => part(r, fus(o), d, { noLabel: k > 0 });
  const YA = 0.6, YB = 1.19; // course occupée par la table de forage
  // 1 mât : tôles grises, pied et platine de tête rouges (photo)
  teinte(GRIS_MAT);
  const m = [], yh = HM - 0.015;
  const cote = (s) => { const f = [rect(-0.035, 2.03, 0.02, 2.42, 0.004), [-0.012, 1.95, 0.013], [0.012, 1.88, 0.009], [0.045, 2.15, 0.006], [0.045, 2.25, 0.006], [0, 0.095, 0.021]];
    const g = [tole('x', rect(-0.095, -0.03, 0.095, yh), s * (XM - 0.005), 0.01, J, f), bague(0.036, 0.021, XM - 0.002, XM + 0.028, J, 'x', [0, 0.095, 0]), S.weldRing(0.037, 0.006, J, { axis: 'x', pos: [XM + 0.001, 0.095, 0] }), bague(0.021, 0.008, XM, XM + 0.006, 'steel', 'x', [0, 1.95, -0.012])];
    for (const y of [0.42, 0.78, 1.3, 1.72]) g.push(tole('x', rect(-0.028, y - 0.055, 0.02, y + 0.055, 0.012), XM + 0.003, 0.006, J), boulons([[XM + 0.006, y - 0.03, -0.004], [XM + 0.006, y + 0.03, -0.004]], 0.007, 'x', 'darkSteel', 0.004));
    return S.group(g[0], ...(s > 0 ? [S.group(...g.slice(1))] : [miroir(S.group(...g.slice(1)), 'x')])); };
  m.push(cote(1), cote(-1));
  // Âme, rails avant (ailes intérieures et extérieures), ailes arrière
  m.push(tole('z', rect(-XM + 0.008, -0.03, XM - 0.008, yh), -0.06, 0.008, J));
  for (const s of [-1, 1]) {
    const X = (a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)];
    // (couverture : bande de glissement de 5 cm, puis retrait vers le creux du mât)
    m.push(boite(...X(0.16, 0.212), -0.03, yh, 0.088, 0.102, J, 0.0015), boite(...X(0.13, 0.1605), -0.03, yh, 0.086, 0.0935, J, 0.001), boite(...X(0.128, 0.142), -0.03, yh, 0.045, 0.09, J, 0.0015), boite(...X(0.178, 0.216), -0.03, yh, -0.105, -0.091, ROUGE_MAT, 0.0015));
    // face de glissement mise à nu par les plaquettes de la table de forage, sur ses 40 po de course
    m.push(boite(...X(0.1625, 0.2105), 0.565, 2.16, 0.1015, 0.1024, GLISSIERE, 0));
    // Pattes boulonnées aux rives du creux (couverture)
    m.push(boite(...X(0.106, 0.129), 2.1, 2.18, 0.062, 0.074, J, 0.002), S.bolt(0.01, 0, 'zinc', { axis: 'z', pos: [s * 0.117, 2.117, 0.074] }));
    m.push(boulons([0.12, 0.7, 0.8, 0.9, 1.85, 1.95, 2.3].map((y) => [s * 0.197, y, -0.091]), 0.007, 'z', 'darkSteel', 0.004));
    m.push(S.weld([[s * 0.186, 0.03, -0.09], [s * 0.186, yh, -0.09]], 0.006, J));
    // Joues avant du bas, à lumières, qui portent la base du serre-tiges
    m.push(tole('z', arrondi([[s * 0.075, -0.03], [s * 0.212, -0.03], [s * 0.212, 0.5], [s * 0.165, 0.56], [s * 0.075, 0.56]], 0.004), 0.11, 0.014, J, [rect(s * 0.105 - 0.009, 0.06, s * 0.105 + 0.009, 0.16, 0.0085), rect(s * 0.105 - 0.009, 0.25, s * 0.105 + 0.009, 0.45, 0.0085), ...[0.1, 0.2, 0.3, 0.4].map((y) => [s * 0.175, y, 0.008])]));
    m.push(boulons([0.1, 0.2, 0.3, 0.4].map((y) => [s * 0.2, y, -0.105]), 0.0127, '-z'));
    // Nervures du pied
    m.push(tole('z', [[s * XM, -0.03], [s * 0.29, -0.03], [s * 0.285, -0.015], [s * XM, 0.17]], -0.02, 0.012, J), tole('x', [[0.115, -0.03], [0.4, -0.03], [0.4, -0.015], [0.115, 0.15]], s * 0.19, 0.012, J));
    for (const d of [-0.0065, 0.0065]) m.push(S.weld([[s * 0.187, 0.15, -0.02 + d], [s * 0.187, -0.028, -0.02 + d], [s * 0.284, -0.028, -0.02 + d]], 0.007, J), S.weld([[s * 0.19 + d, 0.135, 0.118], [s * 0.19 + d, -0.028, 0.118], [s * 0.19 + d, -0.028, 0.394]], 0.007, J));
  }
  m.push([2.21, 2.33, 2.44].map((y) => S.cyl(0.007, 0.0012, 'black', { axis: 'z', seg: 18, pos: [0.186, y, 0.1022] }))); // perçages de la bande, en haut (couverture)
  // Pied : plaque à deux lobes, échancrure en U autour du trou, perçages
  const lobe = [[0.3, 0.1, 0.08], [0.485, 0.24, 0.09], [0.485, 0.55, 0.075], [0.33, 0.57, 0.07], [0.21, 0.47, 0.05], [0.14, 0.46, 0.02]], u = cercle(0, 0.45, 0.135, 17, 0, -PI);
  m.push(tole('y', arrondi([[-0.3, -0.12, 0.05], [0.3, -0.12, 0.05], ...lobe, [0.135, 0.42], ...u.slice(1, -1), [-0.135, 0.42], ...lobe.slice().reverse().map(([a, b, r]) => [-a, b, r])], 0, 6), -0.04, 0.02, ROUGE_MAT, [-1, 1].flatMap((s) => [[s * 0.41, 0.48, 0.025], [s * 0.42, 0.33, 0.0125], [s * 0.255, 0.33, 0.021], [s * 0.255, 0.13, 0.0125], [s * 0.25, -0.06, 0.0125]])));
  // Platine de tête
  m.push(tole('y', rect(-0.2, -0.115, 0.2, 0.13, 0.01), HM - 0.0075, 0.015, ROUGE_MAT, [arrondi([[-0.03, -0.06], [0.03, -0.06], [0.03, 0.09], [-0.03, 0.09]], 0.028, 6)]), tole('x', [[-0.09, yh], [-0.09, yh - 0.1], [-0.12, yh]], 0.1, 0.01, J), tole('x', [[-0.09, yh], [-0.09, yh - 0.1], [-0.12, yh]], -0.1, 0.01, J));
  m.push(tole('x', arrondi([[-0.075, 0.455], [-0.02, 0.455], [-0.02, 0.543, 0.02], [-0.07, 0.543, 0.02]], 0.004, 6), -0.272, 0.022, J, [[-0.045, 0.52, 0.0105]]), boite(-0.283, -XM - 0.0, 0.445, 0.46, -0.075, -0.02, J, 0.002), S.weld([[-XM - 0.012, 0.462, -0.07], [-XM - 0.012, 0.462, -0.025]], 0.007, J));
  p('1', m, [0, 0, 0]);
  teinte(ROUGE_MAT);
  // 2 kit de poulies
  part('2', S.at(sub('P017', { quality: 0.7 }), [0, HM, 0.03]), [0, 0.4, 0]);
  // 3 vérin d'avance
  const yv = 0.095, v = [axeY([bague(0.034, 0.0205, -0.045, 0.045, NOIR)], 'x', [0, yv, 0]), cylE('y', 0.12, 0.17, 0.022, 0, 0, NOIR, 32), boite(-0.05, 0.05, 0.165, 0.19, -0.045, 0.045, NOIR, 0.003), boite(-0.05, 0.05, 0.192, 0.225, -0.045, 0.045, NOIR, 0.003), cylE('y', 0.225, 1.36, 0.041, 0, 0, NOIR, 40), bague(0.045, 0.038, 1.35, 1.37, NOIR), tour([[0, 1.36], [0.04, 1.36], [0.04, 1.45], [0.036, 1.48], [0.032, 1.5], [0.026, 1.5], [0.026, 1.47], [0, 1.47]], NOIR)];
  v.push(boite(-0.048, 0.048, 0.76, 0.83, -0.044, 0.05, NOIR, 0.004), boite(-0.1, -0.04, 1.24, 1.33, 0.005, 0.045, 'castAlu', 0.004), boite(-0.095, -0.05, 1.335, 1.36, 0.01, 0.04, 'zinc', 0.003), S.tube([[-0.07, 1.24, 0.025], [-0.072, 1.0, 0.025], [-0.072, 0.4, 0.025], [-0.05, 0.215, 0.02]], 0.006, 'steel', { ends: 'none', seg: 30, radial: 10 }), S.cyl(0.009, 0.014, 'zinc', { axis: 'x', seg: 6, pos: [-0.057, 0.21, 0.02] }));
  p('3', v, [0, 0, 0.75]);
  p('8', axeY([cylE('y', -0.215, 0.215, 0.02, 0, 0, U), disque(0.036, 0.215, 0.228, U), S.cyl(0.006, 0.001, 'black', { pos: [0, 0.2285, 0] })], 'x', [0, yv, 0]), [0.45, -0.1, 0.15]);
  // 7 vérin d'extension, le long du flanc gauche du mât (page 16 : oreille au bord gauche de l'assise ; page 2, vue F : tête de
  // l'axe bas à gauche du mât) : chape haute dans l'oreille de l'assise, tige vers le bas
  const xe = -0.272, ze = -0.045, ye = 1.62, yf = 0.52;
  const e7 = [cylE('y', 0.75, 1.53, 0.0285, xe, 0, NOIR, 36), cylE('y', 1.525, 1.55, 0.0315, xe, 0, NOIR, 36), cylE('y', 0.735, 0.752, 0.0315, xe, 0, NOIR, 36), cylE('y', 0.58, 0.74, 0.016, xe, 0, 'chrome', 28), boite(xe - 0.026, xe + 0.026, 0.56, 0.585, -0.025, 0.025, NOIR, 0.003), S.nut(0.012, 0.006, 'zinc', { axis: 'y', pos: [xe + 0.0, 0.752, 0.032] })];
  for (const s of [-1, 1]) e7.push(tole('x', arrondi([[-0.026, 1.545], [0.026, 1.545], [0.026, ye + 0.028], [-0.026, ye + 0.028]], 0.024, 8), xe + s * 0.018, 0.012, NOIR, [[0, ye, 0.0105]]), tole('x', arrondi([[-0.022, 0.565], [0.022, 0.565], [0.022, yf - 0.024], [-0.022, yf - 0.024]], 0.02, 8), xe + s * 0.018, 0.012, NOIR, [[0, yf, 0.0105]]));
  p('7', pose(S.group(...e7), [0, 0, ze]), [-0.32, 0, 0.55]);
  [ye, yf].forEach((y, i) => p('19', axeY([cylE('y', -0.032, 0.03, 0.01, 0, 0, U, 24), disque(0.016, 0.03, 0.037, U, 'y', [0, 0, 0], 28), axeY(disque(0.002, -0.013, 0.013, 'zinc', 'y', [0, 0, 0], 8), 'x', [0, -0.028, 0])], '-x', [xe, y, ze]), [-0.45, i ? -0.1 : 0.1, 0.55], i));
  // 9 brides : six barrettes à trois vis derrière les ailes arrière
  let k9 = 0; for (const s of [-1, 1]) for (const y of [0.52, 0.98, 1.45]) p('9', [boite(Math.min(s * 0.192, s * 0.245), Math.max(s * 0.192, s * 0.245), y - 0.095, y + 0.095, -0.089, -0.077, J, 0.002), boite(Math.min(s * 0.219, s * 0.245), Math.max(s * 0.219, s * 0.245), y - 0.095, y + 0.095, -0.106, -0.089, J), boulons([-0.07, 0, 0.07].map((d) => [s * 0.232, y + d, -0.077]), 0.0095, 'z')], [s * 0.12, 0, 0.28], k9++);
  // 11 assise GA011 : glissière, plateau de la couronne, bras, consoles du treuil
  const zg = -0.1165, a = [], y0 = 0.3, y1 = 1.66;
  const tg = []; for (const s of [-1, 1]) for (let i = 0; i < 9; i++) tg.push([s * 0.232, y0 + 0.08 + i * 0.15, 0.006]);
  // Contour de la page 16 : côté gauche plus haut (oreille du vérin), barrettes rapportées le long des deux bords.
  a.push(tole('z', arrondi([[-0.25, y0], [0.25, y0], [0.25, y1 - 0.055], [0.0, y1 - 0.045], [-0.06, y1 + 0.03], [-0.25, y1 + 0.03]], 0.015), zg - 0.004, 0.02, J, tg));
  for (const s of [-1, 1]) a.push(tole('z', rect(s > 0 ? 0.217 : -0.249, y0 + 0.004, s > 0 ? 0.249 : -0.217, y1 - 0.07, 0.002), -0.1084, 0.0045, J, tg.filter(([x]) => x * s > 0)), boulons(tg.filter(([x]) => x * s > 0).map(([x, y]) => [x, y, -0.1305]), 0.008, '-z', 'darkSteel', 0.004));
  a.push(tole('x', arrondi([[-0.125, ye - 0.06], [ze, ye - 0.032], [ze + 0.03, ye - 0.026], [ze + 0.03, ye + 0.026], [ze, ye + 0.03], [-0.125, ye + 0.052]], 0.022, 6), xe, 0.022, J, [[ze, ye, 0.0105]]), boite(xe - 0.011, -0.24, ye - 0.06, ye + 0.052, -0.131, -0.112, J, 0.002), S.weld([[-0.253, ye - 0.055, -0.1095], [-0.253, ye + 0.047, -0.1095]], 0.007, J));
  // Dos de l'assise (page 16) : quatre nervures à bouts arrondis, les deux du bord portant la plaque d'ancrage du treuil ; deux
  // oreilles épaisses à coin rond qui dépassent le bord droit (couverture), chacune sous son gousset triangulaire.
  const nerv = (x, b0, b1, d) => [tole('x', arrondi([[-0.128, b0], [-0.1305 - d, b0, 0.06], [-0.1305 - d, b1, 0.06], [-0.128, b1]], 0, 9), x, 0.018, J), ...[-1, 1].map((k) => S.weld([[x + k * 0.0105, b0 + 0.012, -0.132], [x + k * 0.0105, b1 - 0.012, -0.132]], 0.007, J))];
  for (const s of [-1, 1]) a.push(nerv(s * 0.125, 0.37, 1.585, 0.062), nerv(s * 0.2, 0.53, 1.44, 0.07));
  for (const [y, h] of [[1.328, 0.15], [0.642, 0.085]]) a.push(tole('y', arrondi([[0.205, -0.133], [0.316, -0.133, 0.05], [0.316, -0.262], [0.24, -0.262], [0.24, -0.198], [0.205, -0.198]], 0.003, 8), y, 0.042, J), tole('x', [[-0.133, y + 0.02], [-0.258, y + 0.02], [-0.133, y + 0.02 + h]], 0.258, 0.012, J), boite(0.2, 0.264, y + 0.018, y + 0.02 + h * 0.62, -0.146, -0.1305, J, 0.002), S.weld([[0.266, y + 0.023, -0.14], [0.266, y + 0.023, -0.25]], 0.007, J));
  const Xd = -0.49, cz = 0.25, cy = 0.9, R = 0.36;
  a.push(tole('x', [...cercle(cz, cy, R, 40, -PI * 0.5, PI * 0.5), [-0.02, cy + R], [-0.128, cy + 0.32], [-0.128, cy - 0.32], [-0.02, cy - R]], Xd, 0.025, J, [[cz, cy, 0.085], ...trousC(24, 0.168, 0.0075, 0, cz, cy)]));
  for (const s of [-1, 1]) {
    const y = cy + s * 0.3, Y = (d, f) => [Math.min(y + s * d, y + s * f), Math.max(y + s * d, y + s * f)];
    // bras : goussets profilés entre le plateau et la glissière
    a.push(tole('y', arrondi([[Xd + 0.01, 0.24], [Xd + 0.01, -0.128], [-0.245, -0.128], [-0.245, -0.1], [-0.4, 0.02, 0.05], [-0.42, 0.24, 0.02]], 0.004, 5), y, 0.022, J), boite(Xd + 0.012, -0.24, ...Y(-0.06, 0), -0.128, -0.108, J, 0.002));
    a.push(S.weld([[Xd + 0.014, y - s * 0.012, 0.23], [Xd + 0.014, y - s * 0.012, -0.11]], 0.009, J));
  }
  a.push(tole('x', rect(-0.128, cy - 0.29, 0.0, cy + 0.29, 0.004), -0.3, 0.014, J));
  p('11', a, [0, 0, -0.5]);
  // 10 treuil : volant du côté +X, plaque d'ancrage contre l'assise
  part('10', S.at(sub('P024', { quality: 0.65 }), [0.03, YTR, ZTR], [0, PI, 0]), [0, 0, -1.1]);
  // 18 collier des boyaux, sous le treuil
  p('18', S.at(S.group(bague(0.052, 0.046, -0.02, 0.02, NOIR), ...[[0, 1], [2.1, 1], [4.2, 1]].map(([an]) => S.at(S.group(boite(0.05, 0.078, -0.016, 0.016, -0.014, -0.004, NOIR, 0.002), boite(0.05, 0.078, -0.016, 0.016, 0.004, 0.014, NOIR, 0.002), S.at(S.bolt(0.009, 0.03, 'zinc', { axis: 'z' }), [0.066, 0, 0.014])), [0, 0, 0], [0, an, 0])), boite(-0.075, -0.05, -0.02, 0.02, -0.03, 0.03, NOIR, 0.002)), [0, 0.42, -0.205], [0, -PI / 2, 0]), [-0.35, -0.15, -0.6]);
  // 12 table de forage : plaque, deux crémaillères de prise de la tête, noix du vérin
  const t = [], z1 = 0.137;
  t.push(tole('z', arrondi([[-0.24, 0.72], [-0.17, YA], [0.24, YA], [0.24, YB], [-0.24, YB]], 0.008), z1, 0.018, J, [[-0.2, 0.78, 0.008], ...[[0, 0.66], [0.05, 0.7], [-0.06, 0.72], [0.12, 0.65], [0.1, 0.74], [0.0, 0.73]].map(([x, y]) => [x, y, 0.0055]), [0.215, 0.7, 0.0085], [0.215, 0.9, 0.0085], [0.215, 1.1, 0.0085]]));
  for (const s of [-1, 1]) { const X = (q, w) => [Math.min(s * q, s * w), Math.max(s * q, s * w)]; t.push(boite(...X(0.115, 0.165), 0.77, 1.05, 0.146, 0.178, J, 0.003), boite(...X(0.115, 0.165), 1.05, 1.11, 0.146, 0.206, J, 0.012), boite(...X(0.115, 0.165), 0.71, 0.77, 0.146, 0.206, J, 0.012), S.weld([[s * 0.112, 0.73, 0.149], [s * 0.112, 1.09, 0.149]], 0.007, J)); }
  t.push(boite(-0.075, 0.075, 0.74, 0.85, 0.055, 0.128, J, 0.004), boite(-0.07, 0.07, 1.0, 1.05, 0.06, 0.128, J, 0.004));
  p('12', t, [0, 0, 1.15]);
  // 13 à 16 : butées en U, plaque de retenue, plaquettes et supports de glissement
  [-1, 1].forEach((s, i) => {
    const X = (q, w) => [Math.min(s * q, s * w), Math.max(s * q, s * w)];
    p('13', [boite(...X(0.2275, 0.236), YA + 0.02, YB - 0.02, 0.066, 0.127, TEFLON, 0.001), boite(...X(0.186, 0.2275), YA + 0.02, YB - 0.02, 0.066, 0.075, TEFLON, 0.001), ...[0.1, 0.5, 0.9].map((k) => tour([[0, -0.003], [0.0085, -0.003], [0.0085, 0.0004], [0.0035, 0.0004], [0.0035, -0.0015], [0, -0.0015]], 'darkSteel', s > 0 ? 'x' : '-x', [s * 0.236, YA + 0.02 + k * (YB - YA - 0.04), 0.097], 16))], [s * 0.2, 0, 0.78], i);
    p('16', [boite(...X(0.145, 0.212), YA + 0.03, YB - 0.03, 0.1115, 0.127, TEFLON, 0.001), boite(...X(0.145, 0.1585), YA + 0.03, YB - 0.03, 0.0945, 0.112, TEFLON)], [s * 0.05, 0, 0.98], i);
    p('15', boite(...X(0.163, 0.211), YA + 0.05, YB - 0.05, 0.1025, 0.111, TEFLON, 0.001), [s * 0.1, 0, 0.88], i);
  });
  p('14', [tole('z', rect(-0.045, 0.75, 0.045, 0.84, 0.005), 0.0535, 0.006, U, [[-0.034, 0.763, 0.005], [0.034, 0.763, 0.005], [-0.034, 0.827, 0.005], [0.034, 0.827, 0.005]])], [0, 0, 0.62]);
  // 4 unité de rotation, 5 serre-tiges, 6 base, 17 axe
  part('4', S.at(sub('P018', { quality: 0.6, ensemble }), [0, YTETE, ZTROU]), [0, 0, 1.6]);
  part('5', S.at(sub('P020', { quality: 0.6, ext: ensemble }), [0, 0.05, ZTROU]), [0, 0, 1.3]);
  const b = [], rc = 0.1435;
  b.push(tole('z', arrondi([[-0.135, 0.075], [0.135, 0.075], [0.135, 0.335], [-0.135, 0.335]], 0.006), 0.127, 0.02, J, [[0.0, 0.21, 0.02], rect(-0.03, 0.09, 0.03, 0.13, 0.006)]));
  for (const y of [0.145, 0.265]) {
    // mâchoires : bras fixe en arc à gauche, porte articulée à droite
    const arc = (a0, a1) => [...cercle(0, ZTROU, rc + 0.03, 14, a0, a1), ...cercle(0, ZTROU, rc, 14, a0, a1).reverse()];
    b.push(tole('y', arc(-PI * 0.98, -PI * 0.62), y, 0.045, J), tole('y', arc(-PI * 0.38, -PI * 0.02), y, 0.045, J), boite(-0.12, -0.05, y - 0.0225, y + 0.0225, 0.135, 0.31, J, 0.005), boite(0.05, 0.12, y - 0.0225, y + 0.0225, 0.135, 0.31, J, 0.005), S.weld([[-0.13, y + 0.024, 0.138], [-0.045, y + 0.024, 0.138]], 0.007, J));
    b.push(S.bolt(0.0127, 0.02, 'zinc', { axis: '-x', pos: [-0.12, y, 0.2] }), S.bolt(0.0127, 0.02, 'zinc', { axis: '-x', pos: [-0.12, y, 0.25] }));
  }
  b.push(boulons([-1, 1].flatMap((s) => [0.1, 0.2, 0.31].map((y) => [s * 0.125, y, 0.137])), 0.0127, 'z'));
  p('6', b, [0, 0, 0.72]);
  p('17', [cylE('y', 0.09, 0.32, 0.0125, 0.135, 0.28, U, 28), boite(0.118, 0.152, 0.32, 0.352, 0.263, 0.297, U, 0.003)], [0.25, 0.15, 0.95]);
  teinte(null);
  return { view: { dir: [1, 0.35, 0.9] } };
}
