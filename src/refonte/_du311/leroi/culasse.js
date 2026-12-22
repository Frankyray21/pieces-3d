// P290 (= P442) : culasse, clapets d'aspiration et de refoulement. Origine : centre du plan de joint sur le cylindre ;
// Y selon l'axe du cylindre ; aspiration vers −X (côté volant), refoulement vers +X (côté pompe).
import { prise } from '../../_commun/raccords.js';
import { fonderie, retrait } from '../tete/commun.js';
import { conge, bague, torique, circlip } from '../outils.js';
import { S, PI, G, F, M, T, fondre, tole, memo, poseur, visH, rond, lobes, fente, moule, lisse, surAxe, PAPIER, FEUTRE } from './commun.js';

const YJ = 0.0015, H = 0.062, XA = -0.0345, XR = 0.0345, RB = 0.0298;   // joint, hauteur, axes des deux clapets, alésage
export const YP = 0.0327, FA = -0.109, FR = 0.0925;                      // axe des tubulures, faces des brides
export const VIS4 = [[0.0495, 0.0535], [-0.0495, 0.0535], [-0.0495, -0.0535], [0.0495, -0.0535]];
export const TROUS_ASP = [[0.031, 0], [-0.031, 0]], TROUS_REF = [90, 210, 330].map((d) => [0.029 * Math.cos((d * PI) / 180), 0.029 * Math.sin((d * PI) / 180)]);
const bAsp = conge([[-0.043, YP - 0.030, 0.003], [0.043, YP - 0.030, 0.003], [0.043, YP + 0.006, 0.008], [0.019, YP + 0.0265, 0.012], [-0.019, YP + 0.0265, 0.012], [-0.043, YP + 0.006, 0.008]], 0, 4);
const bRef = lobes([...TROUS_REF.map(([z, y]) => [z, y, 0.0105]), [0, 0, 0.0225], ...TROUS_REF.map(([z, y]) => [z * 0.6, y * 0.6, 0.0165])], 60).map(([z, y]) => [z, y + YP]);
export const brideAsp = () => bAsp, brideRef = () => bRef;

function corps(e) {
  return memo(`culasse${e}`, () => {
    const f = F(), n = e ? 40 : 96, disc = (r) => rond(r, n);
    const haut = lobes([[XA, 0, 0.0405], [XR, 0, 0.0405], [0, 0, 0.05], [0.02, 0.022, 0.034], [-0.02, 0.022, 0.034], [0.02, -0.022, 0.034], [-0.02, -0.022, 0.034]], n);
    const mel = (t, k = 0) => haut.map(([x, z], i) => { const d = disc(0.0825)[i]; return [d[0] + (x * (1 - k) - d[0]) * t, d[1] + (z * (1 - k) - d[1]) * t]; });
    const niv = [{ y: YJ, pts: disc(0.0822) }, { y: YJ + 0.0015, pts: disc(0.0835) }, { y: 0.011, pts: disc(0.0835) }, { y: 0.0125, pts: disc(0.0822) }, { y: 0.021, pts: mel(0.06) }, { y: 0.031, pts: mel(0.2) }, { y: 0.039, pts: mel(0.45) }, { y: 0.045, pts: mel(0.8) }, { y: 0.049, pts: mel(1) }, { y: H - 0.003, pts: mel(1, 0.01) }, { y: H, pts: mel(1, 0.05) }];
    const o = [lisse(e ? fonderie(niv, f) : fonderie(niv, f, { dessus: [[XA, 0, RB], [XR, 0, RB]], dessous: [[XA, 0, 0.0235], [XR, 0, 0.0235]] }))];
    if (!e) for (const x of [XA, XR]) o.push(S.lathe([[RB, H], [RB, 0.0105], [0.0235, 0.0105], [0.0235, YJ]], 'steel', { seg: 40, pos: [x, 0, 0] }), S.lathe([[RB, H + 0.0004], [0.0385, H + 0.0004]], 'steel', { seg: 40, pos: [x, 0, 0] }));
    // quatre colonnes de vis, portées lamées
    for (const [x, z] of VIS4) o.push(S.lathe([[0, 0.006], [0.0185, 0.006], [0.0172, 0.0535], [0.0155, 0.0545], [e ? 0 : 0.0068, 0.0545], ...(e ? [] : [[0.0068, 0.03]])], f, { seg: e ? 12 : 28, pos: [x, 0, z] }), ...(e ? [] : [S.cyl(0.0068, 0.001, 'black', { seg: 14, pos: [x, 0.031, z] })]));
    // tubulure d'aspiration : col et bride à deux trous
    const col = (pts, k) => pts.map(([z, y]) => [z * k, YP + (y - YP) * k]);
    o.push(tole('x', bAsp, FA + 0.0065, 0.013, f, [[0, YP, 0.0155], ...(e ? [] : TROUS_ASP.map(([z]) => [z, YP, 0.0048]))]));
    o.push(tole('x', col(conge([[-0.034, 0.008], [0.034, 0.008], [0.034, 0.046], [0.017, 0.056], [-0.017, 0.056], [-0.034, 0.046]], 0.008, 3), 1), (FA + 0.013 - 0.045) / 2, -0.045 - (FA + 0.013) + 0.002, f, [[0, YP, 0.0155]]));
    // tubulure de refoulement : col et bride à trois trous
    o.push(tole('x', bRef, FR - 0.0065, 0.013, f, [[0, YP, 0.016], ...(e ? [] : TROUS_REF.map(([z, y]) => [z, YP + y, 0.0048]))]));
    o.push(tole('x', rond(0.0268, e ? 20 : 40, 0, YP), (FR - 0.013 + 0.045) / 2, FR - 0.013 - 0.045 + 0.002, f, [[0, YP, 0.016]]));
    for (const [x, r] of [[-0.062, 0.0157], [0.062, 0.0162]]) o.push(S.cyl(r, 0.002, 'black', { axis: 'x', seg: 24, pos: [x, YP, 0] }));
    if (!e) {
      for (const [x, b] of [[FA, bAsp], [FR, bRef]]) o.push(tole('x', retrait(b, 0.0022), x, 0.0006, 'steel', [[0, YP, 0.0162]]));
      // marques de fonderie INLET et OUTLET, sur le dessus près des brides
      o.push(S.at(moule('INLET', 0.0075, f), [-0.0785, 0.0525, 0], [-PI / 2, 0, -PI / 2]), S.at(tole('y', conge([[-0.096, -0.02], [-0.06, -0.02], [-0.06, 0.02], [-0.096, 0.02]], 0.004, 3), 0.046, 0.0125, f), [0, 0, 0]));
      o.push(S.at(moule('OUTLET', 0.0075, f), [0.067, 0.0597, 0], [-PI / 2, 0, PI / 2]));
    }
    return o;
  });
}
const hexa = (af, y0, y1, trou) => tole('y', rond(af / Math.sqrt(3), 6), (y0 + y1) / 2, y1 - y0, F(), trou ? [[0, 0, trou]] : []);
function chapeau(asp, e) {
  return memo(`chap${asp}${e}`, () => {
    const p = [[0.0345, H + 0.0012], [0.0355, H + 0.0022], [0.0355, H + 0.026], [0.0345, H + 0.030], [0.0315, H + 0.0335], [0.026, H + 0.0345], [asp ? 0.0045 : 0, H + 0.0345]];
    return [S.lathe(e ? p : [[0.0285, H + 0.026], [0.0285, H + 0.0012], ...p], F(), { seg: e ? 26 : 56 }), hexa(0.0445, H + 0.033, H + 0.0465, asp ? 0.0045 : 0),
      ...(e ? [] : [S.lathe([[0, H + 0.026], [0.0285, H + 0.026]].reverse(), F(), { seg: 40 })]), ...(asp ? [S.cyl(0.0046, 0.001, 'black', { seg: 14, pos: [0, H + 0.038, 0] })] : [])];
  });
}
/** Disque à fentes concentriques d'un clapet (siège, garde, plaque, ressort). */
function disque(R, y0, y1, { trou = 0.0036, m = 'steel', rangs = [[0.0215, 0.0185], [0.0145, 0.0115]], dec = 0, n = 4 } = {}) {
  const f = []; rangs.forEach(([b, a], k) => { for (let i = 0; i < n; i++) { const c = dec + k * 0.5 + (i * 2 * PI) / n; f.push(fente(a, b, c + 0.2, c + (2 * PI) / n - 0.2)); } });
  return tole('y', rond(R, 56), (y0 + y1) / 2, y1 - y0, m, [[0, 0, trou], ...f]);
}
const ressortP = (y) => { const o = disque(0.0225, y, y + 0.0006, { rangs: [[0.0195, 0.0165], [0.0125, 0.0095]], trou: 0.0048, m: 'chrome', dec: 0.3, n: 3 }); return o; };
const ecrou = (y, h = 0.0045) => S.nut(0.0125, h, 'steel', { pos: [0, y + h / 2, 0] });
/** Pièces du clapet d'aspiration, puis de refoulement : repère → [objet(s), hauteur d'éclatement]. */
const ASP = {
  16: [() => bague(0.0293, 0.0262, 0.0105, 0.0117, 'brass'), 0.02],
  6: [() => fondre(S.lathe([[0, 0.0105], [0.007, 0.0105], [0.007, 0.0118], [0.0034, 0.0135], [0.0034, 0.048], [0, 0.048]], 'steel', { seg: 18 })), 0.045],
  5: [() => disque(0.0245, 0.0135, 0.0175), 0.075],
  9: [() => bague(0.0058, 0.0036, 0.0175, 0.0213, 'steel'), 0.095],
  8: [() => [0, 1, 2].map((i) => ressortP(0.0176 + i * 0.0008)), 0.115],
  7: [() => disque(0.024, 0.0201, 0.0213, { trou: 0.006 }), 0.155],
  10: [() => S.cyl(0.0011, 0.009, 'steel', { seg: 8, pos: [0.009, 0.0215, 0] }), 0.17],
  4: [() => fondre(disque(0.0265, 0.0214, 0.0285), S.lathe([[0.0258, 0.0214], [0.0288, 0.0214], [0.0288, 0.0255], [0.0265, 0.0255]], 'steel', { seg: 48 })), 0.195],
  13: [() => bague(0.0062, 0.0036, 0.0287, 0.0395, 'steel'), 0.225],
  15: [() => S.spring(0.0095, 0.0016, 0.0095, 3.5, 'steel', { pos: [0, 0.029, 0] }), 0.255],
  14: [() => fondre(tole('y', rond(0.0125, 30), 0.0403, 0.0016, 'steel', [[0, 0, 0.0037]]), [0, 1, 2].map((i) => { const a = (i * 2 * PI) / 3; return S.at(S.box(0.0085, 0.0016, 0.007, 'steel', { pos: [0.0155, 0.0403, 0] }), [0, 0, 0], [0, a, 0]); }), [0, 1, 2].map((i) => S.at(S.box(0.0016, 0.0185, 0.007, 'steel', { pos: [0.0202, 0.0315, 0] }), [0, 0, 0], [0, (i * 2 * PI) / 3, 0]))), 0.285],
  12: [() => S.at(S.washer(0.0075, 0.0037, 0.0014, 'steel'), [0, 0.0419, 0]), 0.31],
  11: [() => ecrou(0.0427, 0.005), 0.33],
};
const REF = {
  32: [() => bague(0.0293, 0.0262, 0.0105, 0.0117, 'brass'), 0.02],
  23: [() => fondre(disque(0.0265, 0.0118, 0.0185), S.lathe([[0.0258, 0.0118], [0.0288, 0.0118], [0.0288, 0.016], [0.0265, 0.016]], 'steel', { seg: 48 }), S.lathe([[0, 0.0125], [0.0036, 0.0125], [0.0036, 0.04], [0, 0.04]], 'steel', { seg: 16 })), 0.05],
  29: [() => S.cyl(0.0011, 0.009, 'steel', { seg: 8, pos: [0.009, 0.0205, 0] }), 0.085],
  28: [() => bague(0.0058, 0.0037, 0.0186, 0.0224, 'steel'), 0.105],
  26: [() => disque(0.024, 0.0187, 0.0199, { trou: 0.006 }), 0.13],
  27: [() => [0, 1].map((i) => ressortP(0.0202 + i * 0.0008)), 0.155],
  24: [() => disque(0.0245, 0.0224, 0.0264), 0.195],
  31: [() => S.at(S.washer(0.0075, 0.0037, 0.0014, 'steel'), [0, 0.0272, 0]), 0.22],
  30: [() => ecrou(0.028, 0.0045), 0.24],
  25: [() => ecrou(0.0327, 0.0045), 0.26],
};
/** Fourreau de serrage du clapet : créneaux en haut, filet, lumières rondes en bas. */
function fourreau(y0, h) {
  const n = 8, w = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI; w.push({ a, w: 0.42, y0: y0 + 0.004, y1: y0 + 0.015 }); if (i % 2 === 0) w.push({ a: a + 0.2, w: 0.42, y0: h - 0.007, y1: h + 0.001 }); }
  const g = S.slotted(0.0283, 0.0215, y0, h, w, 'steel', { seg: 64 });
  const f = []; for (let i = 0; i < 7; i++) { const y = y0 + 0.02 + i * 0.0019; f.push([0.0283, y], [0.0292, y + 0.0005], [0.0283, y + 0.001]); }
  return fondre(g, S.lathe(f, 'steel', { seg: 48 }));
}
export const jointCulasse = () => memo('jCul', () => tole('y', rond(0.0828, 64), YJ / 2, YJ, PAPIER, [rond(0.0512, 48), ...VIS4.map((t) => [...t, 0.0068])]));
export const pieces = {
  16: () => S.at(G(ASP[16][0]()), [XA, 0, 0]), 32: () => S.at(G(REF[32][0]()), [XR, 0, 0]),
  18: () => S.at(G(torique(0.0205, 0.0012, 0.0555, M.joint)), [XA, 0, 0]), 19: (i) => S.at(G(bague(0.0214, 0.0192, 0.0515 + i * 0.0062, 0.0535 + i * 0.0062, FEUTRE)), [XA, 0, 0]),
  35: (r = false) => S.at(G(torique(0.0288, 0.0013, 0.0605, M.joint)), [r ? XR : XA, 0, 0]),
  36: () => S.at(G(bague(0.0355, 0.0305, H + 0.0004, H + 0.0014, 'brass')), [XR, 0, 0]),
};

export function P290(api, opts = {}) {
  const e = !!opts.ensemble, p = poseur(api, opts);
  p('2', corps(e), [0, 0, 0]);
  p('21', S.at(chapeau(true, e), [XA, 0, 0]), [-0.02, 0.56, 0]);
  p('34', S.at(chapeau(false, e), [XR, 0, 0]), [0.02, 0.41, 0]);
  if (e) p('38', memo('visCulE', () => S.boltSet(VIS4.map(([x, z]) => [x, 0.0545, z]), 0.0127, 0.004, F(), { washer: false })), [0, 0.1, 0]);
  else {
    for (const [l, x, asm, dx] of [[ASP, XA, '3', -0.11], [REF, XR, '22', 0.11]]) {
      // clapet complet (repère 3 ou 22) et son détail, au même endroit : l'éclaté les sépare
      p(asm, () => S.at(memo(`clapet${asm}`, () => Object.entries(l).filter(([k]) => k !== '16' && k !== '32').map(([, v]) => v[0]())), [x, 0, 0]), [dx, 0.16, 0]);
      for (const [k, [f, y]] of Object.entries(l)) {
        const o = f();
        if (k === '8' || k === '27') o.forEach((q, i) => p(k, S.at(G(q), [x, 0, 0]), [dx * 0.12, y + i * 0.012, 0], i)); else p(k, S.at(G(o), [x, 0, 0]), [dx * 0.12, y, 0]);
      }
    }
    p('20', S.at(S.lathe([[0.0165, 0.0445], [0.0188, 0.0445], [0.019, 0.045], [0.019, 0.0775], [0.0182, 0.0785], [0, 0.0785], [0, 0.0745], [0.0165, 0.0745], [0.0165, 0.0445]], 'steel', { seg: 48 }), [XA, 0, 0]), [-0.013, 0.355, 0]);
    p('19', () => pieces[19](0), [-0.013, 0.4, 0], 0); p('18', () => pieces[18](), [-0.013, 0.415, 0]); p('19', () => pieces[19](1), [-0.013, 0.43, 0], 1);
    p('17', S.at(fourreau(0.0287, 0.076), [XA, 0, 0]), [-0.013, 0.47, 0]);
    p('35', () => pieces[35](), [-0.013, 0.52, 0]);
    p('33', S.at(fourreau(0.0187, 0.074), [XR, 0, 0]), [0.013, 0.3, 0]);
    p('36', () => pieces[36](), [0.013, 0.375, 0]);
    p('37', jointCulasse, [0, -0.05, 0]);
    VIS4.forEach(([x, z], i) => p('38', S.at(visH(0.0127, 0.075, F()), [x, 0.0545, z]), [0, 0.11, 0], i));
  }
  return { view: { prises: { aspiration: prise([FA, YP, 0], [-1, 0, 0]), refoulement: prise([FR, YP, 0], [1, 0, 0]), decharge: prise([XA, H + 0.0465, 0], [0, 1, 0]) } } };
}
