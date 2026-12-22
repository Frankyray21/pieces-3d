// P298 (= P450) vilebrequin et volant, origine : axe du vilebrequin dans le plan du cylindre du milieu.
// P304 (= P456) bielle et piston, origine : axe du maneton ; Y selon l'axe du cylindre.
import * as THREE from 'three';
import { mat } from '../../../viewer/materials.js';
import { bague, conge, arc } from '../outils.js';
import { S, PI, G, F, M, fondre, tole, memo, poseur, visH, rond, grower, surAxe, COURSE2, BIELLE, REGULE, rosace } from './commun.js';

const RV = 0.2435, X0 = -0.3095, X1 = -0.2325, XM0 = -0.2927, XM1 = -0.2125, RP = 0.032;
/** Pale du volant : bras large, vrillé comme une pale de ventilateur, du moyeu à la jante. */
function pale(n = 8, k = 6) {
  const P = [], N = 2 * (k + 1), I = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, r = 0.03 + t * 0.167, c = 0.034 + 0.044 * Math.pow(t, 0.8), an = 0.95 - 0.62 * t, ep = 0.0085 - 0.0025 * t, xm = -0.2525 - 0.0245 * t;
    for (const s of [1, -1]) for (let j = 0; j <= k; j++) {
      const u = (s > 0 ? j : k - j) / k * 2 - 1, cam = 0.010 * (1 - u * u) * (0.4 + 0.6 * t), z = u * c * Math.cos(an) * (1 + 0.5 * (1 - t)), x = xm + u * c * Math.sin(an) * 0.62 + cam + s * ep * (1 - 0.5 * u * u);
      P.push(x, -Math.sqrt(Math.max(r * r - z * z * t, 1e-4)), z);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < N; j++) { const a = i * N + j, b = i * N + ((j + 1) % N), c = a + N, d = b + N; I.push(a, b, c, b, d, c); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  return new THREE.Mesh(g, mat(F()));
}
export function volant(e) {
  return memo(`volant${e}`, () => {
    // jante à quatre gorges 5V (pas de 17,46 mm), congés intérieurs ; profil (rayon, x)
    const p = [[0.191, X1 - 0.003], [0.194, X1], [RV - 0.001, X1], [RV, X1 - 0.001]], pas = 0.01746, c = (X0 + X1) / 2;
    for (let i = 0; i < 4; i++) { const x = c + (1.5 - i) * pas; p.push([RV, x + 0.0076], [RV - 0.0145, x + 0.0036], [RV - 0.0145, x - 0.0036], [RV, x - 0.0076]); }
    p.push([RV, X0 + 0.001], [RV - 0.001, X0], [0.2045, X0], [0.203, X0 + 0.0015], [0.1955, X0 + 0.02], [0.1915, X0 + 0.026], [0.191, X1 - 0.003]);
    const o = [S.lathe(p.reverse(), F(), { axis: 'x', seg: e ? 56 : 128 })];
    const g = []; for (let i = 0; i < 4; i++) { const x = c + (1.5 - i) * pas; g.push([[RV - 0.0147, x - 0.0034], [RV - 0.0002, x - 0.0074]], [[RV - 0.0002, x + 0.0074], [RV - 0.0147, x + 0.0034]]); }
    if (!e) for (const q of g) o.push(S.lathe(q.map(([r, x]) => [r + 0.0003, x]), 'steel', { axis: 'x', seg: 96 }));
    o.push(S.lathe([[0.0215, XM0], [0.037, XM0], [0.0393, XM0 + 0.002], [0.0393, XM1 - 0.0025], [0.037, XM1], [0.027, XM1], [0.0215, XM0]], F(), { axis: 'x', seg: e ? 24 : 56 }));
    for (let k = 0; k < 3; k++) o.push(S.at(G(pale(e ? 5 : 14, e ? 3 : 8)), [0, 0, 0], [(k * 2 * PI) / 3, 0, 0]));
    // flèches de sens de rotation venues de fonderie sur la jante
    const fl = [[-0.017, -0.0045], [0.003, -0.0045], [0.003, -0.0105], [0.017, 0], [0.003, 0.0105], [0.003, 0.0045], [-0.017, 0.0045]];
    if (!e) for (const a of [2.36, -0.785]) o.push(S.at(tole('x', fl.map(([u, v]) => [u, v + 0.2225]), X0 - 0.001, 0.0036, F()), [0, 0, 0], [a, 0, 0]));
    return o;
  });
}
const cale = (m = 'steel') => S.box(3.25 * 0.0254 * 0.9, 0.0127, 0.0127, m, { r: 0.0006, pos: [XM0 + 0.04, 0.0265, 0] });
export const boutArbre = {
  clavette: () => G(cale()), rondelle: () => bague(0.0285, 0.0115, XM0 - 0.0068, XM0 - 0.0008, 'zinc', 'x'),
  frein: () => surAxe(grower(0.0222), [XM0 - 0.0068, 0, 0], [-1, 0, 0]), vis: () => surAxe(visH(0.0222, 0.0508), [XM0 - 0.0117, 0, 0], [-1, 0, 0]),
};
export function vilebrequin() {
  return memo('vileb', () => {
    const L = (l, m = 'steel', seg = 48) => S.lathe(l.map(([r, x]) => [r, x]), m, { axis: 'x', seg }), y = COURSE2;
    const o = [
      L([[0.0111, -0.262], [0.0111, XM0 + 0.002], [0.0205, XM0 + 0.002], [0.0215, XM0 + 0.003], [0.0268, XM1], [0.027, XM1], [0.027, -0.142], [0.0305, -0.141], [0.0305, -0.111], [0.036, -0.1105], [0.036, -0.104], [0, -0.104]]),
      L([[0, 0.1], [0.036, 0.1], [0.036, 0.1027], [0.0305, 0.1035], [0.0305, 0.134], [0.0165, 0.1345], [0.0165, 0.17], [0.0125, 0.1705], [0.0125, 0.186], [0, 0.186]]),
      S.lathe([[0, -0.058], [RP, -0.058], [RP, 0.055], [0, 0.055]], 'steel', { axis: 'x', seg: 56, pos: [0, y, 0] }),
    ];
    // deux joues à contrepoids en éventail
    const joue = [...arc(0, y, 0.043, 20, 160, 14), [-0.047, 0.004], [-0.05, -0.02], ...arc(0, 0, 0.108, 208, 332, 20), [0.05, -0.02], [0.047, 0.004]];
    for (const [a, b] of [[-0.111, -0.056], [0.0532, 0.1027]]) o.push(tole('x', joue, (a + b) / 2, b - a - 0.004, 'castIron'), tole('x', joue.map(([u, v]) => [u * 0.97, v * 0.97]), (a + b) / 2, b - a, 'castIron'));
    for (const x of [-0.035, 0, 0.035]) o.push(S.at(S.cyl(0.0032, 0.0006, 'black', { seg: 14 }), [x, y + RP, 0]));
    return o;
  });
}
/** Cône de roulement à rouleaux coniques, axe X, grande face du côté s. */
function coneR(xc, s) {
  const w = 0.03, o = [S.lathe([[0.0306, -w / 2], [0.0365, -w / 2], [0.0365, -w / 2 + 0.003], [0.0355, -w / 2 + 0.0035], [0.0395, w / 2 - 0.005], [0.0425, w / 2 - 0.005], [0.0425, w / 2], [0.0306, w / 2], [0.0306, -w / 2]], 'steel', { axis: 'x', seg: 48 })];
  const r = S.cyl(0.0042, w * 0.62, 'chrome', { seg: 10, r2: 0.005, axis: 'x' });
  for (let i = 0; i < 18; i++) { const q = G(r.clone()); q.rotation.z = 0.12; q.position.set(-0.001, 0.0425, 0); o.push(S.at(G(q), [0, 0, 0], [(i / 18) * 2 * PI, 0, 0])); }
  o.push(S.lathe([[0.0392, -w / 2 + 0.001], [0.0415, -w / 2 + 0.001], [0.0438, w / 2 - 0.0065], [0.0415, w / 2 - 0.0065]], 'brass', { axis: 'x', seg: 36 }));
  const g = fondre(o); if (s < 0) g.rotation.y = PI; g.position.x = xc; return G(g);
}
export const cuvetteR = (xc, s) => { const w = 0.026, g = fondre(S.lathe([[0.0465, -w / 2], [0.0535, -w / 2], [0.0538, -w / 2 + 0.001], [0.0538, w / 2 - 0.001], [0.0535, w / 2], [0.0505, w / 2], [0.0465, -w / 2]], 'steel', { axis: 'x', seg: 56 })); if (s < 0) g.rotation.y = PI; g.position.x = xc; return G(g); };
export const X_ROUL = [-0.1255, 0.1185];

export function P298(api, opts = {}) {
  const e = !!opts.ensemble, p = poseur(api, opts), b = boutArbre;
  if (e) p('1', memo('arbreE', () => [S.cyl(0.027, 0.085, 'steel', { axis: 'x', seg: 20, pos: [-0.175, 0, 0] })]), [0, 0, 0]);
  else { p('1', vilebrequin(), [0, 0, 0]); p('3', coneR(X_ROUL[0], 1), [-0.09, 0, 0]); p('3', coneR(X_ROUL[1], -1), [0.12, 0, 0], 1); }
  if (!opts.sansVolant) { p('8', volant(e), [-0.33, 0, 0]); if (!e) p('4', b.clavette, [-0.1, 0.1, 0]); p('5', b.rondelle, [-0.45, 0, 0]); p('6', b.frein, [-0.5, 0, 0]); p('7', b.vis, [-0.56, 0, 0]); }
  return { view: {} };
}

// ---------------------------------------------------------------- bielle et piston
const HP = 0.056, BP = -0.038, RPi = 0.0506, GO = [[0.0405, 0.0035], [0.0325, 0.0035], [0.0235, 0.0055]];
export function piston() {
  return memo('piston', () => {
    const p = [[0, HP - 0.0065], [0.043, HP - 0.0065], [0.0445, HP - 0.02], [0.0445, BP + 0.008], [0.0465, BP + 0.004], [0.0465, BP], [RPi - 0.0008, BP], [RPi, BP + 0.001]];
    for (const [y, h] of [...GO].reverse()) p.push([RPi, y - h / 2], [0.0465, y - h / 2], [0.0465, y + h / 2], [RPi - 0.0002, y + h / 2]);
    p.push([RPi - 0.0002, HP - 0.001], [RPi - 0.0012, HP], [0.004, HP], [0.004, HP - 0.004], [0, HP - 0.004]);
    const o = [S.lathe(p, 'castAlu', { seg: 72 })];
    for (const s of [-1, 1]) o.push(S.lathe([[0.0165, 0.022], [0.0215, 0.022], [0.0215, 0.0462], [0.0165, 0.0462], [0.0165, 0.022]], 'castAlu', { axis: 'x', seg: 36, pos: [0, 0, 0] }).rotateY(s < 0 ? PI : 0), bague(0.0205, 0.0148, 0.0455, 0.0504, 'castAlu', 'x').rotateY(s < 0 ? PI : 0));
    return o;
  });
}
export const axePiston = () => memo('axeP', () => [S.lathe([[0.0075, -0.0445], [0.0118, -0.0445], [0.0127, -0.0436], [0.0127, 0.0436], [0.0118, 0.0445], [0.0075, 0.0445], [0.0075, -0.0445]], 'chrome', { axis: 'x', seg: 36 }), S.cyl(0.0035, 0.0006, 'black', { seg: 14, pos: [0, 0.0127, 0] })]);
export const baguePiston = (s) => bague(0.0147, 0.0129, 0.024, 0.0452, 'brass', 'x').rotateY(s < 0 ? PI : 0);
export function segments() {
  return memo('segs', () => {
    const o = [];
    GO.forEach(([y, h], k) => { const a0 = k * 2.1, n = 60, c = []; for (let i = 0; i <= n; i++) { const a = a0 + 0.03 + (i / n) * (2 * PI - 0.06); c.push([Math.cos(a) * 0.0508, Math.sin(a) * 0.0508]); } for (let i = n; i >= 0; i--) { const a = a0 + 0.03 + (i / n) * (2 * PI - 0.06); c.push([Math.cos(a) * 0.0469, Math.sin(a) * 0.0469]); }
      if (k < 2) o.push(tole('y', c, y, h * 0.92, 'steel')); else o.push(tole('y', c, y + 0.0019, 0.0011, 'chrome'), tole('y', c, y - 0.0019, 0.0011, 'chrome'), rosace(36, 0.0487, ([x, z], a) => S.at(S.box(0.0018, 0.0024, 0.0045, 'steel'), [x, y, z], [0, -a, 0]))); });
    return o;
  });
}
const pied = BIELLE, W = 0.0325;
function bielle() {
  return memo('bielle', () => {
    const o = [], f = 'castIron';
    // corps en I, pied fendu serré par une vis, tête à chapeau
    o.push(tole('x', [[-0.0125, 0.034], [0.0125, 0.034], [0.0085, pied - 0.016], [-0.0085, pied - 0.016]], 0, 0.0075, f));
    for (const s of [-1, 1]) o.push(tole('x', [[s * 0.0185, 0.03], [s * 0.0125, 0.034], [s * 0.0085, pied - 0.014], [s * 0.0135, pied - 0.012]].slice()[s > 0 ? 'slice' : 'reverse'](), 0, 0.021, f));
    o.push(bague(0.0205, 0.0128, -0.0105, 0.0105, f, 'x', [0, 0, 0], 40).translateY(pied));
    o.push(S.box(0.02, 0.034, 0.018, f, { r: 0.003, pos: [0, pied - 0.004, 0.0255] }), S.box(0.0205, 0.0012, 0.0184, 'black', { pos: [0, pied, 0.0256] }));
    const haut = conge([...arc(0, 0, 0.0342, 0, 180, 18), [-0.0555, 0], [-0.0555, 0.018], [-0.04, 0.024], [-0.0185, 0.041], [0.0185, 0.041], [0.04, 0.024], [0.0555, 0.018], [0.0555, 0]], 0);
    const bas = [...arc(0, 0, 0.0342, 180, 360, 18), [0.0555, 0], [0.0555, -0.017], [0.041, -0.021], [0.028, -0.036], [0.012, -0.0435], [-0.012, -0.0435], [-0.028, -0.036], [-0.041, -0.021], [-0.0555, -0.017], [-0.0555, 0]];
    o.push(tole('x', haut, 0, W - 0.002, f), tole('x', bas.map(([z, y]) => [z, y - 0.0004]), 0, W - 0.002, f));
    return o;
  });
}
export function coussinet() {
  return memo('couss', () => [0, 1].map((k) => { const a = k ? 181.5 : 1.5, b = a + 177; return G(tole('x', [...arc(0, 0, 0.0341, a, b, 20), ...arc(0, 0, 0.0322, a, b, 20).reverse()], 0, W - 0.005, REGULE)); }));
}
export const freinPied = () => S.at(G(grower(0.0095)), [0, pied - 0.021, 0.0265], [PI, 0, 0]);
/** Repère de la bielle inclinée : écart latéral dz de l'axe du cylindre au maneton. */
export function angleBielle(dz) { const h = Math.sqrt(BIELLE ** 2 - dz * dz); return { h, rot: Math.asin(dz / BIELLE) }; }

export function P304(api, opts = {}) {
  const dz = opts.dz || 0, { h, rot } = angleBielle(dz), p = poseur(api, opts);
  if (opts.ensemble) return { view: {} };
  const B = (o) => { const g = G(o); g.rotation.x = rot; return g; }, H = (o) => { const g = G(o); g.position.set(0, h, dz); return g; };
  p('1', () => H(piston()), [0, 0.19, 0]); p('9', () => H(segments()), [0, 0.30, 0]);
  p('2', () => H(axePiston()), [0.27, 0.19, 0]); [1, -1].forEach((s, i) => p('3', () => H(baguePiston(s)), [s * (i ? 0.08 : 0.14), 0.19, 0], i));
  p('4', B(bielle()), [0, 0, 0]);
  [-1, 1].forEach((s, i) => {
    p('5', B(S.at(S.lathe([[0, -0.058], [0.0044, -0.058], [0.0048, -0.057], [0.0048, 0], [0.0082, 0], [0.0088, 0.0015], [0.0088, 0.006], [0.0075, 0.007], [0, 0.007]], 'steel', { seg: 22 }), [0, 0.019, s * 0.0465])), [0, 0.09, s * 0.05], i);
    p('6', B(fondre(S.nut(0.0143, 0.0085, 'zinc', { pos: [0, -0.0225, s * 0.0465] }), S.lathe([[0.005, -0.0315], [0.0068, -0.0315], [0.0068, -0.027], [0.005, -0.027]], 'zinc', { seg: 18, pos: [0, 0, s * 0.0465] }))), [0, -0.09, 0], i);
  });
  p('8', () => B(freinPied()), [0, -0.03, 0.09]); p('7', B(S.at(visH(0.0095, 0.036), [0, pied - 0.0231, 0.0265], [PI, 0, 0])), [0, -0.06, 0.09]);
  p('10', () => B(coussinet()), [0.12, 0, 0]);
  return { view: {} };
}
