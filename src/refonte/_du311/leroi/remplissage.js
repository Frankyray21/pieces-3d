// P286 (= P438) : remplissage, reniflard et jauge. Origine : axe du vilebrequin, comme P296 (platine sur le pan incliné −Z).
import { prise } from '../../_commun/raccords.js';
import { conge, tuyau, bague } from '../outils.js';
import { S, PI, G, F, fondre, tole, memo, poseur, surAxe, rond, PAPIER } from './commun.js';
import { PLAT, memoReniflard } from './carter.js';

const X = PLAT.x, r2 = (18 * PI) / 180, n2 = [0, Math.sin(r2), -Math.cos(r2)], c0 = [0.150, 0.0374];
const t = [0.5, -0.866], n = [0.866, 0.5], pt = (a, b) => [c0[0] + t[0] * a + n[0] * b, c0[1] + t[1] * a + n[1] * b];
const Mi = pt(-0.004, 0.041), bas = [Mi[0] + Math.sin(r2) * 0.047, Mi[1] - Math.cos(r2) * 0.047];
const FAC = [Mi[0] + Math.sin(r2) * 0.0235, Mi[1] - Math.cos(r2) * 0.0235];   // centre de la face du raccord (|z|, y)
const dep = (d) => [X, FAC[1] + n2[1] * d, -FAC[0] + n2[2] * d];
const ZH = -0.505, YB = 0.3766;                                            // tube vertical et bride du reniflard
const RT = 0.0177;
export const jointPlatine = () => surAxe(tole('y', conge([[-0.036, -0.045], [0.036, -0.045], [0.036, 0.045], [-0.036, 0.045]], 0.008, 4), 0.0004, 0.0008, PAPIER, [conge([[-0.013, -0.031], [0.013, -0.031], [0.013, 0.031], [-0.013, 0.031]], 0.012, 5), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => [a * 0.026, b * 0.036, 0.0035]))]), [X, PLAT.y, PLAT.z], [0, 0.5, -0.866]);
/** Collier à vis tangente : bande crantée et vis. Axe Y. */
const collier = () => memo('collier', () => {
  const R = RT + 0.0002, o = [S.lathe([[R, -0.0065], [R + 0.0011, -0.0065], [R + 0.0011, 0.0065], [R, 0.0065]], 'zinc', { seg: 40 })];
  for (let i = 0; i < 26; i++) { const a = (i / 30) * 2 * PI; o.push(S.at(S.box(0.0004, 0.0085, 0.0012, 'black'), [Math.cos(a) * (R + 0.0011), 0, Math.sin(a) * (R + 0.0011)], [0, -a, 0])); }
  const a = 5.85, u = [Math.cos(a) * (R + 0.005), 0, Math.sin(a) * (R + 0.005)];
  o.push(S.at(S.box(0.008, 0.013, 0.013, 'zinc', { r: 0.0015 }), u, [0, -a, 0]), S.at(G(S.cyl(0.0036, 0.02, 'zinc', { axis: 'z', seg: 14 }), S.nut(0.0079, 0.005, 'zinc', { axis: 'z', pos: [0, 0, 0.012] })), [u[0] * 1.06, 0, u[2] * 1.06], [0, -a, 0]));
  return o;
});
const platine = (e) => memo(`platine${e}`, () => {
  const A = pt(-0.045, 0.0008), B = pt(0.045, 0.0008), A2 = pt(-0.045, 0.030), prof = [A, A2, Mi, bas, pt(0.045, 0.028), B].map(([z, y]) => [-z, y]).reverse();
  const o = [tole('x', prof, X, 0.0695, F())];
  // tube de jauge : court, vertical, puis coudé vers le volant (−X)
  o.push(tuyau([[X, 0.078, -0.150], [X, 0.176, -0.158], [-0.262, 0.330, -0.184]], 0.0108, F(), { rc: 0.028, radial: e ? 10 : 20 }));
  o.push(S.lathe([[0.0108, 0], [0.016, 0], [0.0108, 0.005]], F(), { seg: 24, pos: [X, 0.0925, -0.1515] }));
  for (const s of e ? [] : [-1, 1]) for (const [a, b] of [[-0.036, 0.0335], [0.036, 0.031]]) { const q = pt(a, b); o.push(surAxe(S.lathe([[0, 0], [0.0062, 0], [0.0062, 0.0055], [0.0056, 0.006], [0.003, 0.006], [0.003, 0.003], [0, 0.003]], 'darkSteel', { seg: 18 }), [X + s * 0.026, q[1], -q[0]], [0, a > 0 ? Math.sin(r2) : 0.5, a > 0 ? -Math.cos(r2) : -0.866])); }
  o.push(surAxe(S.cyl(0.0165, 0.0006, 'steel', { seg: 24 }), dep(0.0002), n2));
  return o;
});
const DJ = [-0.164, 0.154, -0.026], lj = Math.hypot(...DJ), dj = DJ.map((v) => v / lj), HJ = [-0.262, 0.330, -0.184];

export function P286(api, opts = {}) {
  const e = !!opts.ensemble, p = poseur(api, opts);
  p('2', platine(e), [0, 0, 0]);
  p('3', jointPlatine, [0, -0.04, 0.07]);
  p('8', memo(`jauge${e}`, () => [surAxe(fondre(S.lathe([[0.0109, -0.018], [0.0145, -0.018], [0.0148, -0.017], [0.0148, 0.029], [0.0135, 0.031], [0, 0.031]], F(), { seg: e ? 16 : 32 }), S.cyl(0.0042, 0.018, 'zinc', { seg: 14, pos: [0, 0.039, 0] })), HJ, dj), surAxe(S.cyl(0.0045, 0.05, 'zinc', { axis: 'z', seg: 14 }), HJ.map((v, i) => v + dj[i] * 0.05), dj),
    ...(e ? [] : [S.rod([X + 0.004, 0.02, -0.142], [X + 0.004, -0.150, -0.112], 0.0022, 'steel', 10)])]), [-0.12, 0.10, -0.02]);
  // raccord cannelé 1 po, colliers, tuyau de remplissage, bride du reniflard
  p('6', surAxe(memo('rac1po', () => [S.lathe([[0.0125, -0.002], [0.0165, 0], [0.0165, 0.004]], 'zinc', { seg: 28 }), S.nut(0.0365, 0.014, 'zinc', { pos: [0, 0.011, 0] }), S.lathe([[0.0105, 0.018], [0.0145, 0.018], [0.0132, 0.021], ...[0, 1, 2, 3].flatMap((i) => [[0.0138, 0.024 + i * 0.006], [0.0128, 0.0285 + i * 0.006]]), [0.0118, 0.05], [0.0105, 0.05], [0.0105, 0.018]], 'zinc', { seg: 28 })]), dep(0), n2), [0, 0.03, -0.09]);
  const d2 = (-ZH - FAC[0]) / Math.cos(r2);
  const chemin = [dep(0.0185), dep(d2), [X, 0.3665, ZH]];
  p('5', memo(`tuyauR${e}`, () => [tuyau(chemin, RT, 'hose', { rc: 0.085, radial: e ? 12 : 28 })]), [0, 0.10, -0.24]);
  p('7', surAxe(collier(), dep(0.031), n2), [0, 0.06, -0.16], 0); p('7', surAxe(collier(), [X, 0.3475, ZH], [0, 1, 0]), [0, 0.15, -0.24], 1);
  p('4', S.at(memo(`brideR${e}`, () => [tole('y', rond(0.0415, e ? 24 : 56), YB, 0.0052, F(), [[0, 0, 0.0135], ...[0, 1, 2].map((i) => [0.0325 * Math.cos(0.5 + i * 2.094), 0.0325 * Math.sin(0.5 + i * 2.094), 0.0042])]),
    bague(0.0195, 0.0168, YB, YB + 0.0135, F(), 'y', [0, 0, 0], e ? 16 : 36), bague(0.0148, 0.0125, 0.322, YB, F(), 'y', [0, 0, 0], e ? 14 : 28)]), [X, 0, ZH]), [0, 0.19, -0.24]);
  // reniflard ouvert, comme sur le dessin
  p('1', S.at(e ? memoReniflard(-2.2) : G(memoReniflard(-2.2)), [X, YB + 0.003, ZH], [0, PI, 0].map((v, i) => (i === 1 ? 0 : v))), [0, 0.26, -0.24]);
  return { view: { prises: { remplissage: prise([X, YB + 0.037, ZH], [0, 1, 0]), bride: prise([X, YB - 0.0026, ZH], [0, -1, 0]), platine: prise([X, PLAT.y, PLAT.z], [0, -0.5, 0.866]) } } };
}
