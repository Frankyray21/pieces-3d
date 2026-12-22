// P296 (= P448) : carter. Origine : axe du vilebrequin dans le plan du cylindre du milieu ; volant à −X, couvercle à +X.
import { prise } from '../../_commun/raccords.js';
import { bague, conge, cylAB, arc } from '../outils.js';
import { S, PI, G, F, M, T0, POSES, fondre, tole, memo, poseur, visH, rond, grower, surAxe, moule, rosace, PAPIER } from './commun.js';
import { TROUS } from './cylindre.js';
import { cuvetteR, X_ROUL } from './embiellage.js';

export const XV = 0.1463, XR = -0.137, XH = -0.1417, BASE = -0.1825;      // face avant, face arrière, portée du boîtier de joint, semelle
const L = 0.1447, R = 0.018, D = T0 / Math.cos(PI / 6);
/** Onze vis du couvercle de palier, serrées vers le bas (P288, P302) ; angles depuis +Z vers le haut. */
export const ANG11 = [15.4, 43, 71, 113, 163, 199, 245, 286, 310, 336, 355].map((d) => (d * PI) / 180), R11 = 0.1245;
export const PAT = [[0.052, 0.052], [-0.052, 0.052], [-0.052, -0.052], [0.052, -0.052]];
/** Pan incliné de gauche (−Z) : centre et repère de la platine de jauge et de remplissage. */
export const PLAT = { x: -0.098, z: -0.150, y: 0.0374, a: -PI / 3 };
export const PIEDS = [[0.129, 1], [-0.080, 1], [-0.080, -1], [0.129, -1]].map(([x, s]) => [x, s * 0.1735]);
export const NIVEAU = { p: [0.088, -0.102, 0.1635], d: [0, 0, 1] }, VIDANGE = { p: [0.1545, -0.156, 0], d: [1, 0, 0] };

export function carter(e, percage = false) {
  return memo(`carter${e}${percage}`, () => {
    const f = F(), o = [], ep = 0.012, z1 = D / 2;
    // trois faces d'appui des cylindres
    POSES.forEach(({ a, x }, i) => {
      const c = [[XR, -z1], [XV, -z1], [XV, z1], [XR, z1]];
      const tr = e ? [] : [rond(0.0565, 40, x, 0), ...TROUS.map(([u, v]) => [x + u, v, 0.0055])];
      if (!e && percage && i === 2) tr.push([PLAT.x, 0.018, 0.0088], [PLAT.x, -0.02, 0.0075]);
      if (!e && i === 2) for (const u of [-0.026, 0.026]) for (const v of [-0.036, 0.036]) tr.push([PLAT.x + u, v, 0.0034]);
      const g = G(tole('y', c, T0 - ep / 2, ep, f, tr));
      // plan usiné autour du cylindre et cran d'outil rond au bord de l'embase
      if (!e) g.add(S.lathe([[0.0567, T0 + 0.0002], [0.066, T0 + 0.0002]], 'steel', { seg: 48, pos: [x, 0, 0] }));
      if (!e) for (const s of i ? [1] : [1, -1]) g.add(S.cyl(0.0125, 0.0024, f, { seg: 28, pos: [x + (i ? 0 : s * 0.1), T0 + 0.0008, i ? (i === 1 ? 1 : -1) * 0.084 : 0.03 * s] }));
      g.rotation.x = a; o.push(g);
    });
    for (const s of [-1, 1]) o.push(cylAB([XR + 0.001, T0 - 0.004, s * (z1 - 0.0023)], [XV - 0.001, T0 - 0.004, s * (z1 - 0.0023)], 0.004, f, 12));
    // voiles avant et arrière
    const hx = [[z1 - 0.004, T0 - 0.002], [-z1 + 0.004, T0 - 0.002], [-0.169, 0.0035], [-0.162, -0.006]];
    const bas = (y) => [...hx, [-(L - R), y > -0.1 ? -0.012 : -0.012], [-(L - R), y], [L - R, y], [L - R, -0.012], [0.162, -0.006], [0.169, 0.0035]];
    o.push(tole('x', bas(BASE), XV - ep / 2, ep, f, e ? [] : [rond(0.112, 72), ...ANG11.map((a) => [Math.cos(a) * R11, Math.sin(a) * R11, 0.0045])]));
    if (!e) o.push(S.lathe([[0.112, XV + 0.0002], [0.1345, XV + 0.0002]], 'steel', { axis: 'x', seg: 72 }));
    o.push(tole('x', bas(-0.066), XR + ep / 2, ep, f, e ? [] : [rond(0.0542, 48)]));
    if (!e) o.push(S.lathe([[0.0542, XR + 0.001], [0.0542, -0.108], [0.066, -0.108], [0.069, XR + 0.012]], f, { axis: 'x', seg: 48 }));
    o.push(tole('x', conge([[-0.067, -0.067], [0.067, -0.067], [0.067, 0.067], [-0.067, 0.067]], 0.013, 4), (XR + XH) / 2, XR - XH + 0.001, f, e ? [] : [rond(0.0542, 40), ...PAT.map((t) => [...t, 0.0045])]));
    // cuve : flancs, fond incliné côté volant, montants arrondis
    const xb = -0.1186, fl = [[XR + R, 0.0], [XR + R, -0.066], [xb + R, BASE], [XV - R, BASE], [XV - R, 0]];
    for (const s of [-1, 1]) {
      o.push(tole('z', fl, s * (L - 0.005), 0.01, f));
      o.push(S.cyl(R, -BASE - 0.004, f, { seg: e ? 12 : 28, pos: [XV - R, (BASE - 0.004) / 2, s * (L - R)] }));
      o.push(cylAB([XR + R, -0.004, s * (L - R)], [XR + R, -0.0665, s * (L - R)], R, f, e ? 12 : 28), cylAB([XR + R, -0.066, s * (L - R)], [xb + R, BASE, s * (L - R)], R, f, e ? 12 : 28));
    }
    o.push(tole('z', [[XR, -0.0655], [xb, BASE], [xb + 0.01, BASE], [XR + 0.01, -0.0655]], 0, 2 * (L - R), f));
    o.push(S.box(XV - xb - 0.014, 0.01, 2 * L - 0.01, f, { pos: [(XV + xb) / 2, BASE + 0.005, 0] }));
    // pattes de fixation avec leur congé
    for (const [x, z] of PIEDS) {
      const s = Math.sign(z), w = 0.05, c = conge([[-w / 2, -0.034], [w / 2, -0.034], [w / 2, 0.0205], [-w / 2, 0.0205]], 0.008, 4).map(([u, v]) => [x + u, s * (0.1735 + v)]);
      o.push(tole('y', s > 0 ? c : c.reverse(), BASE + 0.009, 0.018, f, [[x, z, 0.0088]]));
      o.push(tole('x', [[s * 0.141, BASE + 0.017], [s * 0.1595, BASE + 0.017], [s * 0.1515, BASE + 0.0215], [s * 0.147, BASE + 0.03], [s * 0.1445, BASE + 0.042], [s * 0.141, BASE + 0.042]], x, w - 0.004, f));
      if (!e) o.push(S.at(S.washer(0.0155, 0.0089, 0.0006, 'steel'), [x, BASE + 0.0182, z]));
    }
    // bossage incliné du niveau, bossage de vidange, plaque, marque OIL LEVEL
    const wx = 0.021, n = NIVEAU.p;
    o.push(tole('x', [[0.14, -0.046], [0.1465, -0.046], [n[2] - 0.0005, -0.084], [n[2] - 0.0005, -0.116], [n[2] - 0.004, -0.121], [0.14, -0.124]], n[0], wx * 2, f), S.cyl(wx, 0.022, f, { axis: 'z', seg: 32, pos: [n[0], n[1] - 0.001, n[2] - 0.0115] }));
    o.push(tole('x', [...arc(0, -0.156, 0.0155, 0, 180, 14), [-0.0155, BASE + 0.001], [0.0155, BASE + 0.001]], XV + 0.0036, 0.0084, f));
    for (const s of [-1, 1]) o.push(S.at(fondre(tole('z', conge([[-0.03, -0.0193], [0.03, -0.0193], [0.03, 0.0193], [-0.03, 0.0193]], 0.002, 2), 0, 0.0018, 'zinc'), ...(e ? [] : [-1, 1].flatMap((u) => [-1, 1].map((v) => S.at(S.cyl(0.0016, 0.0012, 'steel', { axis: 'z', seg: 10 }), [u * 0.027, v * 0.0163, 0.0012])))), ...(e ? [] : [0.009, 0.001, -0.007].map((v, i) => S.box(0.044 - i * 0.008, 0.0022, 0.0004, 'black', { pos: [-i * 0.004, v, 0.001] })))), [0.021, -0.0555, s * (L + 0.0008)], [0, s > 0 ? 0 : PI, 0]));
    if (!e) { o.push(S.at(moule('OIL LEVEL', 0.0078, f), [0.012, -0.1015, L]), S.box(0.05, 0.0022, 0.0012, f, { pos: [0.012, -0.1175, L + 0.0005] })); }
    return o;
  });
}
const hexCreux = (r, m = 'zinc') => fondre(S.lathe([[0, -0.012], [r * 0.9, -0.012], [r, -0.0005], [r, 0.0035], [r * 0.95, 0.0045], [r * 0.55, 0.0045], [r * 0.55, -0.004], [0, -0.004]], m, { seg: 28 }));
const carre = (r, a, h, m = 'zinc') => fondre(S.lathe([[0, -0.012], [r * 0.92, -0.012], [r, 0.001], [r, 0.003], [0, 0.003]], m, { seg: 26 }), S.box(a, h, a, m, { r: 0.0012, pos: [0, 0.003 + h / 2, 0] }));
const RAINURE = 0.0042;

/** Reniflard à clapet (coupe de P296) : repère → objet. Axe Y, y = 0 au bas du corps, charnière vers +Z ; angle d'ouverture. */
export function reniflard(ouvert = 0) {
  const m = 'zinc', H = [0, 0.030, 0.034], cv = (o) => { const g = G(S.at(G(o), [-H[0], -H[1], -H[2]])); const q = G(g); q.rotation.x = ouvert; q.position.set(...H); return q; };
  const t = {
    7: G(fondre(S.lathe([[0.0145, 0], [0.0165, 0], [0.0165, 0.013], [0.0235, 0.019], [0.0235, 0.034], [0.0215, 0.034], [0.0215, 0.022], [0.014, 0.0175], [0.0145, 0]], m, { seg: 40 }), [-1, 1].map((s) => S.at(tole('x', conge([[0.018, 0.018], [0.036, 0.022], [0.04, 0.030], [0.036, 0.037], [0.018, 0.031]], 0.004, 3), s * 0.0085, 0.003, m), [0, 0, 0])), S.box(0.01, 0.006, 0.006, m, { r: 0.001, pos: [0, 0.027, -0.0255] }))),
    8: cv(fondre(S.lathe([[0.0265, 0.027], [0.0282, 0.027], [0.0282, 0.0395], [0.026, 0.0425], [0, 0.0432], [0, 0.0415], [0.0255, 0.0408], [0.0265, 0.039], [0.0265, 0.027]], m, { seg: 48 }), tole('x', conge([[0.022, 0.0425], [0.034, 0.042], [0.041, 0.034], [0.0385, 0.0255], [0.033, 0.026], [0.03, 0.036], [0.022, 0.038]], 0.004, 3), 0, 0.0135, m), [-1, 1].map((s) => S.box(0.0035, 0.0035, 0.034, m, { r: 0.0012, pos: [s * 0.009, 0.0435, 0] })))),
    9: cv(S.cyl(0.0028, 0.026, 'steel', { seg: 14, pos: [0, 0.0315, 0] })),
    10: cv(S.spring(0.006, 0.0011, 0.0145, 5, 'steel', { pos: [0, 0.0265, 0] })),
    11: cv(bague(0.0195, 0.003, 0.0232, 0.0248, 'brass')),
    12: cv(bague(0.0165, 0.003, 0.0212, 0.023, M.joint)),
    13: cv(S.cyl(0.0008, 0.011, 'steel', { axis: 'x', seg: 8, pos: [0, 0.0203, 0] })),
    14: cv(S.lathe([[0, 0.0425], [0.0035, 0.0425], [0.003, 0.0452], [0.0012, 0.0462], [0, 0.0462]], 'steel', { seg: 18, pos: [0, 0, -0.017] })),
    15: S.cyl(0.0018, 0.0225, 'steel', { axis: 'x', seg: 14, pos: H }),
    16: cv(bague(0.0095, 0.003, 0.0251, 0.0262, 'steel')),
    17: cv(tole('x', conge([[-0.0288, 0.040], [-0.0288, 0.022], [-0.0345, 0.0165], [-0.0355, 0.0175], [-0.0302, 0.0228], [-0.0302, 0.0415], [-0.015, 0.0442], [-0.0148, 0.0432]], 0.0008, 2), 0, 0.009, 'steel')),
  };
  return t;
}
export const memoReniflard = (a) => memo(`renif${a}`, () => Object.values(reniflard(a)));
const YT = 0.330;                                                         // haut du tube d'origine (P288)
export const boitierJoint = () => memo('boitJ', () => [tole('x', conge([[-0.0645, -0.0645], [0.0645, -0.0645], [0.0645, 0.0645], [-0.0645, 0.0645]], 0.012, 4), XH - 0.0008 - 0.0038, 0.0076, F(), [rond(0.0425, 48), ...PAT.map((t) => [...t, 0.0046])]), S.lathe([[0.0425, XH - 0.0128], [0.0495, XH - 0.0128], [0.0505, XH - 0.0118], [0.0505, XH - 0.0075], [0.0425, XH - 0.0075], [0.0425, XH - 0.0128]].reverse().map(([r, x]) => [r, x]), F(), { axis: 'x', seg: 56 })]);
export const jointBoitier = () => tole('x', conge([[-0.0645, -0.0645], [0.0645, -0.0645], [0.0645, 0.0645], [-0.0645, 0.0645]], 0.012, 4), XH - 0.0004, 0.0008, PAPIER, [rond(0.054, 40), ...PAT.map((t) => [...t, 0.0046])]);
export const bagueJoint = () => fondre(bague(0.0424, 0.0335, XH - 0.0118, XH - 0.0022, 'darkSteel', 'x'), S.lathe([[0.0272, XH - 0.0085], [0.0335, XH - 0.0108], [0.0335, XH - 0.004], [0.029, XH - 0.0035], [0.0272, XH - 0.0085]], M.joint, { axis: 'x', seg: 48 }));

export function P296(api, opts = {}) {
  const e = !!opts.ensemble, p = poseur(api, opts);
  p('1', () => carter(e), [0, 0, 0]);
  p('4', surAxe(memo('bouN', () => [hexCreux(0.0125), S.box(RAINURE, 0.0012, 0.0238, 'black', { pos: [0, 0.0040, 0] })]), NIVEAU.p, NIVEAU.d), [0, 0, 0.09]);
  p('5', surAxe(memo('bouV', () => carre(0.0105, 0.0112, 0.0095)), VIDANGE.p, VIDANGE.d), [0.1, 0, 0]);
  p('27', boitierJoint(), [-0.17, 0, 0]);
  if (e) p('28', memo('v28E', () => S.boltSet(PAT.map(([z, y]) => [XH - 0.0084, y, z]), 0.0095, 0.003, F(), { axis: '-x', washer: false })), [-0.2, 0, 0]);
  else {
    p('26', jointBoitier, [-0.11, 0, 0]); p('2', bagueJoint(), [-0.23, 0, 0]);
    p('3', cuvetteR(X_ROUL[0], 1), [-0.06, 0, 0]);
    PAT.forEach(([z, y], i) => p('28', surAxe(visH(0.0095, 0.025, F()), [XH - 0.0084, y, z], [-1, 0, 0]), [-0.27, 0, 0], i));
    // déflecteur d'huile intérieur : tôle pliée devant la platine
    p('23', () => fondre(tole('z', conge([[-0.125, -0.010], [-0.118, 0.004], [-0.068, 0.004], [-0.068, -0.095], [-0.112, -0.095], [-0.125, -0.080]], 0.003, 2), -0.128, 0.0018, 'steel'), S.box(0.057, 0.0018, 0.026, 'steel', { pos: [-0.0965, 0.0042, -0.1155] }), tole('x', [[-0.1285, 0.0], [-0.1285, -0.095], [-0.112, -0.095], [-0.112, -0.004]], -0.0675, 0.0018, 'steel')), [0, 0, -0.30]);
    p('24', S.at(S.washer(0.0085, 0.0043, 0.0015, 'zinc'), [-0.0965, 0.0060, -0.112]), [0, 0.045, -0.30]);
    p('25', S.nut(0.0127, 0.006, 'zinc', { pos: [-0.0965, 0.0098, -0.112] }), [0, 0.075, -0.30]);
  }
  // reniflard d'origine sur son tube : pièce complète (6) et son détail (7 à 17) au même endroit, l'éclaté les sépare
  const pose = (o) => S.at(G(o), [PLAT.x, YT, PLAT.z], [0, PI, 0]);
  p('6', () => memo(`reniflard6${e}`, () => {
    const c = Math.cos(PLAT.a), s = Math.sin(PLAT.a), n = [0, c, s];
    return [pose(memoReniflard(0)), S.lathe([[0.0195, 0.05], [0.0195, YT + 0.003], [0.0172, YT + 0.003]], F(), { seg: e ? 16 : 36, pos: [PLAT.x, 0, PLAT.z] }),
      surAxe(fondre(tole('y', conge([[-0.036, -0.045], [0.036, -0.045], [0.036, 0.045], [-0.036, 0.045]], 0.008, 4), 0.0066, 0.012, F()), S.cyl(0.026, 0.02, F(), { seg: 28, pos: [0, 0.02, 0] }), [-0.026, 0.026].flatMap((x) => [-0.036, 0.036].map((z) => S.at(visH(0.0064, 0.004, F()), [x, 0.0126, z])))), [PLAT.x, PLAT.y, PLAT.z], n)];
  }), [0, 0.05, -0.08]);
  if (!e && !(opts.hors || []).includes('7')) {
    const r = reniflard(0), ec = { 7: 0.13, 12: 0.17, 11: 0.2, 16: 0.225, 10: 0.25, 8: 0.31, 9: 0.28, 13: 0.15, 14: 0.35, 15: 0.24, 17: 0.29 };
    for (const [k, o] of Object.entries(r)) p(k, pose(o), [0, ec[k], -0.08 + (k === '15' ? -0.05 : k === '17' ? 0.05 : 0)]);
  }
  return { view: { prises: { vidange: prise(VIDANGE.p, VIDANGE.d), niveau: prise(NIVEAU.p, NIVEAU.d), ...(opts.hors?.includes('6') ? {} : { reniflard: prise([PLAT.x, YT + 0.0432, PLAT.z], [0, 1, 0]) }), pied1: prise([PIEDS[0][0], BASE, PIEDS[0][1]], [0, -1, 0]) } } };
}
