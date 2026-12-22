// P302 (= P454) palier et pompe à huile, P294 (= P446) couvercle de pompe. Origine : axe du vilebrequin, comme P296 ; +X sort.
import { prise } from '../../_commun/raccords.js';
import { bague, conge, torique, cylAB } from '../outils.js';
import { S, PI, G, F, M, fondre, tole, memo, poseur, visH, rond, grower, surAxe, rosace } from './commun.js';
import { XV, ANG11, R11 } from './carter.js';
import { cuvetteR, X_ROUL } from './embiellage.js';

const X1 = XV + 0.0024, X2 = 0.160, XC = 0.1605, X3 = 0.1685, X4 = 0.1750, X5 = 0.1835, XB = 0.194;
const contourR = [...rond(0.1355, 72)];
const trous11 = ANG11.map((a) => [Math.cos(a) * R11, Math.sin(a) * R11, 0.0048]);
/** Cales de précontrainte (0,51, 0,19 et 0,13 mm au manuel ; dessinées à 0,8 mm pour rester lisibles). */
export const cale = (i) => memo('calePalier', () => tole('x', contourR, 0, 0.00075, 'steel', [rond(0.1118, 64), ...trous11])).translateX(XV + 0.0004 + i * 0.0008);
const PORT = [0.0140, -0.0335];                                           // orifice de refoulement (y, z), devant l'échancrure
const ANGV = [0, 1, 2, 3, 4, 5].map((i) => 0.30 + (i * PI) / 3 + (i === 2 ? 0.02 : 0));

export function palier(e) {
  return memo(`palier${e}`, () => {
    if (e) return [tole('x', rond(0.1355, 48), (X1 + X2) / 2, X2 - X1 + 0.002, F()), S.cyl(0.071, 0.004, F(), { axis: 'x', seg: 32, pos: [X2, 0, 0] })];
    return [tole('x', contourR, (X1 + X2) / 2, X2 - X1, F(), [rond(0.0455, 56), ...trous11]),
      S.lathe([[0.0535, X1 + 0.001], [0.0535, 0.106], [0.064, 0.106], [0.066, 0.108], [0.069, 0.13], [0.106, 0.134], [0.1105, 0.128], [0.1114, 0.129], [0.1114, X1 + 0.001]], F(), { axis: 'x', seg: 72 }),
      S.lathe([[0.0195, 0.133], [0.0535, 0.133], [0.0535, 0.1445], [0.0195, 0.1445], [0.0195, 0.133]].reverse(), 'steel', { axis: 'x', seg: 48 }),
      S.lathe([[0.0455, X2 + 0.0006], [0.0455, 0.1445]].reverse(), 'steel', { axis: 'x', seg: 56 }), bague(0.0705, 0.0456, X2 - 0.001, XC, 'steel', 'x')];
  });
}
const crepine = () => memo('crepine', () => {
  const y = -0.148, x = 0.055;
  const o = [S.cyl(0.019, 0.062, M.tresse, { axis: 'x', seg: 36, pos: [x - 0.03, y, 0] }), S.cyl(0.0195, 0.004, 'zinc', { axis: 'x', seg: 30, pos: [x - 0.063, y, 0] }), S.lathe([[0.0195, x - 0.001], [0.021, x + 0.001], [0.021, x + 0.008], [0.014, x + 0.01]], 'zinc', { axis: 'x', seg: 30 }).translateY(y), S.nut(0.03, 0.012, 'zinc', { axis: 'x', pos: [x + 0.014, y, 0] }), S.box(0.024, 0.024, 0.024, 'zinc', { r: 0.006, pos: [x + 0.03, y, 0] }), cylAB([x + 0.03, y, 0], [x + 0.03, -0.092, 0], 0.0072, 'zinc', 20)];
  return o;
});

export function P302(api, opts = {}) {
  const e = !!opts.ensemble, p = poseur(api, opts);
  p('17', palier(e), [0.14, 0, 0]);
  const face = (a, r, x) => [x, Math.sin(a) * r, Math.cos(a) * r];
  if (e) { p('15', memo('v15E', () => S.boltSet(ANG11.map((a) => face(a, R11, X2)), 0.0095, 0.004, F(), { axis: 'x', washer: false })), [0.2, 0, 0]); return { view: {} }; }
  ['2', '3', '4'].forEach((r, i) => p(r, () => cale(i), [0.03 + i * 0.025, 0, 0]));
  p('1', cuvetteR(X_ROUL[1], -1), [-0.06, 0, 0]);
  ANG11.forEach((a, i) => { p('16', surAxe(S.washer(0.0098, 0.005, 0.0016, F()), face(a, R11, X2 + 0.0008), [1, 0, 0]), [0.21, 0, 0], i); p('15', surAxe(visH(0.0095, 0.03, F()), face(a, R11, X2 + 0.0016), [1, 0, 0]), [0.27, 0, 0], i); });
  // pompe à palettes : stator excentré, rotor claveté, quatre palettes et leurs ressorts
  p('12', S.at(tole('x', rond(0.045, 56), 0.1522, 0.0146, 'steel', [rond(0.0365, 56, 0.0035, 0)]), [0, 0, 0]), [0.24, 0, 0]);
  const rot = (() => { const c = []; for (let i = 0; i < 96; i++) { const a = (i / 96) * 2 * PI, k = Math.round(a / (PI / 2)) * (PI / 2), w = Math.abs(((a - k + 3 * PI) % (2 * PI)) - PI) * 0.0325; const r = w < 0.0026 ? 0.0235 : 0.0325; c.push([Math.cos(a) * r, Math.sin(a) * r]); } return c; })();
  p('11', tole('x', rot, 0.1522, 0.0142, 'steel', [conge([[-0.0024, 0.0125], [-0.0024, 0.0148], [0.0024, 0.0148], [0.0024, 0.0125], ...Array.from({ length: 30 }, (_, i) => { const a = PI / 2 - 0.25 - ((i + 0.5) / 30) * (2 * PI - 0.5); return [Math.cos(a) * 0.0126, Math.sin(a) * 0.0126]; })], 0, 1)]), [0.32, 0, 0]);
  for (let i = 0; i < 4; i++) { const a = (i * PI) / 2, u = [Math.sin(a), Math.cos(a)]; const g = S.at(G(S.box(0.0138, 0.0042, 0.0085, 'darkSteel', { r: 0.0008, pos: [0.1522, 0, 0.0305] })), [0, 0, 0], [-a, 0, 0]);
    p('8', g, [0.32, u[0] * 0.055, u[1] * 0.055], i); p('9', S.at(G(S.spring(0.0014, 0.00035, 0.005, 5, 'steel', { axis: 'z', pos: [0.1522, 0, 0.0238] })), [0, 0, 0], [-a, 0, 0]), [0.32, u[0] * 0.03, u[1] * 0.03], i); }
  p('10', S.box(0.0125, 0.0045, 0.0046, 'steel', { r: 0.0006, pos: [0.1522, 0.0125, 0] }), [0.38, 0.03, 0]);
  p('13', surAxe(S.cyl(0.0016, 0.012, 'steel', { seg: 10 }), [0.151, 0.0425, 0.013], [1, 0, 0]), [0.19, 0.03, 0.01]);
  p('14', surAxe(fondre(S.lathe([[0, -0.0127], [0.0028, -0.0127], [0.0032, -0.0118], [0.0032, 0], [0.0016, 0], [0.0016, -0.003], [0, -0.003]], 'darkSteel', { seg: 14 })), [X2 + 0.0004, 0.05, 0.012], [1, 0, 0]), [0.19, 0.07, 0.01]);
  // crépine et tube d'aspiration
  p('5', crepine(), [0, -0.10, 0]);
  p('6', memo('racAsp', () => [S.nut(0.02, 0.009, 'zinc', { pos: [0.085, -0.0905, 0] }), S.cyl(0.0085, 0.018, 'zinc', { seg: 22, pos: [0.085, -0.077, 0] })]), [0, -0.055, 0]);
  p('7', S.at(bague(0.0095, 0.0072, -0.0685, -0.0585, M.joint), [0.085, 0, 0]), [0, -0.02, 0]);
  return { view: {} };
}

const echancre = (R) => rond(R, 90).map(([z, y]) => { const dz = z - PORT[1], dy = y - PORT[0]; const u = [z / R, y / R], b = PORT[1] * u[0] + PORT[0] * u[1], c = PORT[0] ** 2 + PORT[1] ** 2 - 0.0142 ** 2, d = b * b - c; if (d > 0 && b > 0) { const r = b - Math.sqrt(d); if (r < R) return [u[0] * r, u[1] * r]; } return [z, y]; });
/** Couvercle d'entrée d'huile CM48003-004 : disque échancré, bossage central percé. */
export const entreeHuile = () => memo('entreeH', () => [tole('x', echancre(0.0392), (X4 + X5) / 2, X5 - X4 - 0.0004, 'zinc', ANGV.map((a) => [Math.cos(a) * 0.0305, Math.sin(a) * 0.0305, 0.003])),
  S.lathe([[0.0062, X5 - 0.002], [0.0125, X5 - 0.002], [0.0118, X5 + 0.002], [0.0118, XB - 0.001], [0.0108, XB], [0.0062, XB]], 'zinc', { axis: 'x', seg: 32 }), S.cyl(0.0063, 0.001, 'black', { axis: 'x', seg: 20, pos: [XB - 0.006, 0, 0] })]);
export const PRISES_HUILE = { entree: { p: [XB, 0, 0], d: [1, 0, 0] }, refoulement: { p: [X4 + 0.0075, PORT[0], PORT[1]], d: [1, 0, 0] } };
/** Joint torique du couvercle d'entrée (CP48006 : dans la trousse du filtre). */
export const jointEntree = () => S.torus(0.0205, 0.0012, M.joint, { axis: 'x', pos: [X4 + 0.0004, 0, 0] });

export function P294(api, opts = {}) {
  const e = !!opts.ensemble, p = poseur(api, opts), face = (a, r, x) => [x, Math.sin(a) * r, Math.cos(a) * r], A6 = [0, 1, 2, 3, 4, 5].map((i) => 0.12 + (i * PI) / 3);
  p('1', memo(`couvP${e}`, () => [
    tole('x', rond(0.0705, e ? 32 : 72), (XC + X3) / 2, X3 - XC, F(), e ? [] : [[0, 0, 0.018], ...A6.map((a) => [Math.cos(a) * 0.0605, Math.sin(a) * 0.0605, 0.0042])]),
    S.lathe([[e ? 0 : 0.018, X4], [0.0465, X4], [0.0475, X4 - 0.001], [0.0475, X3 - 0.001]].reverse(), F(), { axis: 'x', seg: e ? 28 : 64 }), ...(e ? [] : [S.lathe([[0.018, X4], [0.018, XC]], 'steel', { axis: 'x', seg: 32 })]),
    // orifice de refoulement de la pompe, dans l'échancrure du couvercle d'entrée
    S.lathe([[0, 0.006], [0.0062, 0.006], [0.0062, 0.0075], [0.0118, 0.0075], [0.0125, 0.0065], [0.0125, -0.001]].reverse(), F(), { axis: 'x', seg: e ? 14 : 28, pos: [X4, PORT[0], PORT[1]] }), S.cyl(0.0061, 0.0006, 'black', { axis: 'x', seg: 18, pos: [X4 + 0.0062, PORT[0], PORT[1]] })]), [0.12, 0, 0]);
  p('2', entreeHuile, [0.26, 0, 0]);
  if (e) { p('16', memo('v16E', () => S.boltSet(A6.map((a) => face(a, 0.0605, X3)), 0.0079, 0.003, F(), { axis: 'x', washer: false })), [0, 0, 0]); p('5', memo('v5E', () => S.boltSet(ANGV.filter((_, i) => i !== 2).map((a) => face(a, 0.0305, X5)), 0.0055, 0.002, 'zinc', { axis: 'x', washer: false })), [0, 0, 0]); }
  else {
    p('15', S.torus(0.0525, 0.0016, M.joint, { axis: 'x', pos: [XC - 0.0004, 0, 0] }), [0.05, 0, 0]);
    A6.forEach((a, i) => { p('17', surAxe(grower(0.0079), face(a, 0.0605, X3), [1, 0, 0]), [0.19, 0, 0], i); p('16', surAxe(visH(0.0079, 0.022, F()), face(a, 0.0605, X3 + 0.00175), [1, 0, 0]), [0.23, 0, 0], i); });
    ANGV.forEach((a, i) => { p('6', surAxe(grower(0.0055), face(a, 0.0305, X5), [1, 0, 0]), [0.32, 0, 0], i); p('5', surAxe(visH(0.0055, 0.0254), face(a, 0.0305, X5 + 0.0012), [1, 0, 0]), [0.36, 0, 0], i); });
  }
  return { view: { prises: { entreeHuile: prise(PRISES_HUILE.entree.p, [1, 0, 0]), refoulementHuile: prise(PRISES_HUILE.refoulement.p, [1, 0, 0]) } } };
}
