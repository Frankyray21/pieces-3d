// P130 : mât V30 de 10 pi (poutre CX034568, vérin P132, plaque de tête P134, barres P136) ; P132 : vérin d'avance télescopique ;
// P124 et P136 : barre de guidage. Repère du mât : axe de forage à x = 0, z = 0 ; dessous de la semelle à y = 0 ; ouverture vers +X.
import { G, T, P, V, PI, fondre, repete, geoDe, versAxe, bague, disque, tx, ty, tz, rr, arc, conge, pliage,  soud, tuyau, circlip, torique, visCreuse, poser, prisesDe } from '../outils.js';
import { prise } from '../../_commun/raccords.js';
import { S, bloc, alleger, D, MAT, ori, male, hexa, droit, coude, cloison90, boulon, ecrou, rondelle, poseur, avance } from './commun.js';

const { XF, XB, XM, HW, H, XV } = MAT, R = 'rougeMRI', EP = 0.0127;

// ---------------------------------------------------------------- barre de guidage (P124, P136)
export const LB = 2.68, PAS = 0.2425;
/** Origine : bas de la barre, arête avant, face appliquée sur le flanc du mât (z = 0) ; barre avant du côté droit (+Z). */
export function barre(inv = false) {
  return (api, { ensemble: e = false, inverse = inv } = {}) => {
    alleger(e); const p = poseur(api);
    // Section en coin tronqué, bouts coupés de biais.
    p('1', T(S.extrude([[0, 0], [-0.063, 0], [-0.017, 0.0455], [-0.012, 0.0455]], LB, 'steel', { bevel: e ? 0 : 0.0012 }), [0, LB / 2, 0], [PI / 2, 0, 0]), [0, 0, 0.12]);
    const longues = inverse ? [0, 6, 9] : [1, 4, 10];
    if (!e) for (let i = 0; i < 11; i++) {
      const y = LB / 2 + PAS * (5 - i), l = longues.includes(i), j = l ? 0.019 : 0.0127;
      const b = boulon([-0.034, y, -j], [0, 0, 1], 0.0159, l ? 0.0381 : 0.0318);
      p(l ? '2' : '3', b.vis, [0, 0, -0.1], i > 1 ? 1 : 0); p('4', b.rond, [0, 0, -0.06], i);
    }
    return { view: { dir: [0.8, 0.35, 1], prises: {} } };
  };
}

// ---------------------------------------------------------------- vérin télescopique (P132)
/** Origine : dessous de la bride du bas, axe du vérin selon Y ; orifice de la bride du haut vers l'avant (+X). */
export const LV = 3.083;
export function P132(api, { ensemble: e = false } = {}) {
  alleger(e); const p = poseur(api), n = e ? 22 : 44, m = 'black', tr = 2.536, ye0 = 2.112, ye1 = 2.965, yi0 = 1.455, yi1 = 2.988;
  const tube = (ro, ri, y0, y1, mm) => bague(ro, ri, y0, y1, mm, 'y', [0, 0, 0], n);
  // 6 fût extérieur, avec ses deux blocs d'orifice soudés ; 7 tube intérieur chromé
  p('6', [tube(0.0889, 0.0762, ye0 + 0.012, ye1 - 0.012, R), bloc(0.083, 0.126, ye1 - 0.115, ye1 - 0.03, -0.021, 0.021, R, 0.003), S.cyl(0.0155, 0.007, 'steel', { seg: 18, pos: [0.105, ye1 - 0.0275, 0] }), bloc(-0.126, -0.083, ye0 + 0.03, ye0 + 0.115, -0.021, 0.021, R, 0.003), S.cyl(0.0155, 0.007, 'steel', { seg: 18, pos: [-0.105, ye0 + 0.1175, 0] }),
    ...(e ? [] : [soud([[0.0895, ye1 - 0.115, 0.021], [0.0895, ye1 - 0.03, 0.021]], 0.006), soud([[0.0895, ye1 - 0.115, -0.021], [0.0895, ye1 - 0.03, -0.021]], 0.006), soud([[-0.0895, ye0 + 0.115, 0.021], [-0.0895, ye0 + 0.03, 0.021]], 0.006), soud([[-0.0895, ye0 + 0.115, -0.021], [-0.0895, ye0 + 0.03, -0.021]], 0.006)])], [0, 0, 0]);
  p('7', tube(0.0635, 0.0545, yi0 + 0.01, yi1 - 0.01, 'chrome'), [0, -1.1, 0]);
  // 12 tige percée filetée (en bas) et 5 bride vissée ; 13 tige percée du haut et sa bride à orifice latéral
  const trous = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a * 0.0425, b * 0.0425, 0.0068]);
  const ouv = LV - 0.24;
  p('12', [bague(0.03175, 0.0127, 0.012, e ? yi0 + 0.05 : 2.19, 'chrome', 'y', [0, 0, 0], n), ...(e ? [] : [bague(0.0302, 0.0127, 0.004, 0.012, 'steel')])], [0, -1.55, 0]);
  p('5', [ty(arc(0, 0, 0.0665, 0, 360, n).slice(0, -1), 0.03, 'black', { y: 0.015, trous: [[0, 0, 0.0305], ...trous], bevel: 0.001 }), bague(0.0445, 0.0318, 0.03, 0.066, 'black', 'y', [0, 0, 0], n)], [0, -1.7, 0]);
  p('13', [S.lathe([[0, ouv + 0.17], [0.043, ouv + 0.17], [0.043, LV - 0.071], [0.0725, LV - 0.071], [0.074, LV - 0.069], [0.074, LV - 0.0015], [0.0725, LV], [0, LV]].filter((q) => !(q[1] < ouv + 0.17)), 'black', { seg: n }), ...[45, 135, 225, 315].map((a) => S.cyl(0.0102, 0.001, 'steel', { seg: 16, pos: [0.0601 * Math.cos((a * PI) / 180), LV + 0.0003, 0.0601 * Math.sin((a * PI) / 180)] })),
    bague(0.03175, 0.0127, e ? yi1 - 0.05 : 2.32, LV - 0.07, 'chrome', 'y', [0, 0, 0], n), S.cyl(0.021, 0.014, 'black', { axis: 'x', seg: 20, pos: [0.078, LV - 0.036, 0] }), S.cyl(0.0145, 0.001, 'steel', { axis: 'x', seg: 16, pos: [0.0853, LV - 0.036, 0] })], [0, 0.55, 0]);
  p('15', bague(0.0166, 0.0118, -0.004, 0.02, 'zinc', 'y', [0, 0, 0], 24), [0, -1.85, 0]);
  if (!e) p('15', bague(0.0166, 0.0118, LV - 0.03, LV - 0.006, 'zinc', 'y', [0, 0, 0], 24), [0.25, 0.55, 0], 1);
  // presse-étoupe : 2 (gros) et 4 (petits), à encoches de clé
  const presse = (ro, ri, y, s) => { const o = [bague(ro, ri, Math.min(y, y - s * 0.013), Math.max(y, y - s * 0.013), 'steel', 'y', [0, 0, 0], n)]; if (!e) { o.push(bague(ro - 0.012, ri, Math.min(y - s * 0.013, y - s * 0.075), Math.max(y - s * 0.013, y - s * 0.075), 'steel', 'y', [0, 0, 0], n)); for (let i = 0; i < 4; i++) o.push(T(S.box(0.008, 0.0015, 0.011, 'black'), [Math.cos(i * PI / 2) * (ro - 0.0045), y + s * 0.0002, Math.sin(i * PI / 2) * (ro - 0.0045)], [0, -i * PI / 2 + PI / 2, 0])); } return o; };
  p('2', presse(0.0889, 0.0638, ye1, 1), [0, 0.22, 0]); p('2', presse(0.0889, 0.0638, ye0, -1), [0, -0.22, 0], 1);
  p('4', presse(0.0635, 0.0321, yi1, 1), [0, 0.36, 0]); p('4', presse(0.0635, 0.0321, yi0, -1), [0, -1.25, 0], 1);
  // 1 collier à tourillons : deux moitiés boulonnées, pans coupés ; 11 bagues d'usure ; 10 brides de tuyau
  const hc = 0.059, moitie = (s) => { const c = [[0, 0.09], [0.012, 0.09]]; const a = [];
    for (let i = 0; i <= 12; i++) { const t = -PI / 2 + (PI * i) / 12; a.push([s * Math.cos(t) * 0.0893, Math.sin(t) * 0.0893]); }
    return ty([[s * 0.0008, -0.0893], [s * 0.0008, -0.128], [s * 0.052, -0.128], [s * 0.118, -0.062], [s * 0.118, 0.062], [s * 0.052, 0.128], [s * 0.0008, 0.128], ...a.slice().reverse().map(([x, z]) => [Math.abs(x) < 0.0008 ? s * 0.0008 : x, z])], 2 * hc, R, { y: tr, bevel: e ? 0 : 0.002 }); };
  p('1', [moitie(1), moitie(-1), ...[-1, 1].map((s) => disque(0.035, Math.min(s * 0.12, s * 0.156), Math.max(s * 0.12, s * 0.156), 'steel', 'z', [0, tr, 0], n)), ...[-1, 1].map((s) => disque(0.042, Math.min(s * 0.127, s * 0.1285), Math.max(s * 0.127, s * 0.1285), R, 'z', [0, tr, 0], n)), ...[-1, 1].flatMap((s) => (e ? [] : [-0.048, -0.024, 0.024, 0.048].map((y) => S.cyl(0.006, 0.0008, 'black', { axis: 'x', seg: 12, pos: [0.1182, tr + y, s * 0.045] }))))], [0, 0, 0]);
  for (const s of [-1, 1]) p('11', bague(0.0381, 0.035, Math.min(s * 0.129, s * 0.1545), Math.max(s * 0.129, s * 0.1545), 'brass', 'z', [0, tr, 0], n), [0, 0, s * 0.2], s > 0 ? 1 : 0);
  // les six longues vis serrent les deux moitiés, de l'avant vers l'arrière, dans les pans coupés
  let k = 0;
  for (const s of [-1, 1]) for (const y of [-0.036, 0, 0.036]) { const q = [-0.052, tr + y, s * 0.108]; const b = boulon(q, [1, 0, 0], 0.0127, 0.1143, { e }); p('18', b.vis, [-0.28, 0, s * 0.05], k); p('21', b.rond, [-0.2, 0, s * 0.05], k); k++; }
  [-1, 1].forEach((s, i) => { // brides en P sous le collier, pour les tuyaux rigides de 1 1/4 po
    const x = -0.03, z = s * 0.108, y = tr - hc;
    p('10', [tuyau([[x, y - 0.0015, z], [x + 0.022, y - 0.0015, z]], 0.0005, 'zinc', { radial: 6 }), tz(pliage([[-0.018, 0], [0.012, 0], ...arc(0.012, -0.0205, 0.0195, 90, -150, 12)], 0.003, 0.002), 0.02, 'zinc', { z: 0 })].map((o, j) => (j ? P(o, [x, y - 0.0016, z]) : o)).slice(1), [0, -0.16, s * 0.12], i);
    const b = boulon([x - 0.009, y - 0.0035, z], [0, 1, 0], 0.0095, 0.0254, { e, rond: 0.0016, jeu: 0.002 });
    p('17', b.vis, [0, -0.34, s * 0.12], i); if (!e) { p('19', b.rond, [0, -0.24, s * 0.12], i); p('20', rondelle([x - 0.009, y - 0.0072, z], [0, 1, 0], 0.0095, e, 0.002), [0, -0.29, s * 0.12], i); }
  });
  p('16', ori(G(hexa(0.0222, 0.01), S.cyl(0.0105, 0.01, 'zinc', { pos: [0, -0.004, 0], seg: 16 })), [0.105, ye1 - 0.115, 0], [0, -1, 0]), [0.1, -0.12, 0]);
  if (!e) { // intérieur : pistons, clavettes, joints
    const ym = 2.16;
    p('9', [bague(0.0759, 0.0637, ym, ym + 0.05, 'steel', 'y', [0, 0, 0], n), bague(0.0762, 0.074, ym + 0.02, ym + 0.036, 'black', 'y', [0, 0, 0], n)], [0.34, 0.1, 0]);
    p('8', [bague(0.0759, 0.0637, ym - 0.055, ym - 0.002, 'steel', 'y', [0, 0, 0], n), bague(0.0762, 0.074, ym - 0.04, ym - 0.024, 'black', 'y', [0, 0, 0], n)], [0.34, -0.1, 0]);
    for (const s of [-1, 1]) p('3', T(ty([...arc(0, 0, 0.068, s > 0 ? -84 : 96, s > 0 ? 84 : 264, 20), ...arc(0, 0, 0.0605, s > 0 ? 84 : 264, s > 0 ? -84 : 96, 20)], 0.008, 'steel'), [0, ym - 0.001, 0]), [0.34 + s * 0.02, 0, s * 0.06], s > 0 ? 1 : 0);
    p('14', [bague(0.0542, 0.022, 2.225, 2.285, 'steel', 'y', [0, 0, 0], n), bague(0.0545, 0.052, 2.245, 2.262, 'black', 'y', [0, 0, 0], n), S.cyl(0.0215, 0.1, 'steel', { seg: 26, pos: [0, 2.255, 0] })], [0.55, 0, 0]);
    const j = []; let yy = 2.33;
    for (const [r, t, mm] of [[0.0745, 0.002, 'rubber'], [0.0745, 0.0025, 'black'], [0.069, 0.003, 'rubber'], [0.0655, 0.0025, 'black'], [0.0655, 0.003, 'rubber'], [0.054, 0.002, 'rubber'], [0.054, 0.0028, 'black'], [0.0345, 0.0025, 'rubber'], [0.0345, 0.003, 'black'], [0.0345, 0.002, 'rubber']]) { j.push(torique(r, t, yy, mm)); yy += 0.022; }
    p('22', j, [0.85, 0, 0]);
  }
  return { view: { dir: [1, 0.35, -0.8], prises: { hautAvant: prise([0.085, LV - 0.036, 0], [1, 0, 0]), bas: prise([0, -0.004, 0], [0, -1, 0]), futHaut: prise([0.105, ye1 - 0.024, 0], [0, 1, 0]), futBas: prise([-0.105, ye0 + 0.121, 0], [0, 1, 0]), tourillonG: prise([0, tr, -0.156], [0, 0, -1]), tourillonD: prise([0, tr, 0.156], [0, 0, 1]) } } };
}

// ---------------------------------------------------------------- poutre du mât
export const YPLAQUE = 2.516;
const Yrad = [2.8125, ...Array.from({ length: 10 }, (_, i) => 2.8125 - (i + 1) * PAS)];
/** Hauteurs des raccords de cloison (dix par flanc), à x = XF − 0,148. */
export const YR = [1.585, 1.548, 1.512, 1.475, 1.438, 1.402, 0.916, 0.879, 0.305, 0.268];
export const XR = XF - 0.148;
/** Dessus des bras des supports de stinger : [y, type] par côté ; positions relevées sur P032. */
export const SUPPORTS = { G: [[2.672, 'P118'], [1.89, 'P118'], [1.694, 'P122'], [0.677, 'P122'], [0.499, 'P120']], D: [[2.672, 'P118'], [1.694, 'P122'], [0.499, 'P120']] };

function flanc(s, e) {
  // Flanc (contour x, y) ; trous des barres, des supports et des raccords.
  const tr = [], r = 0.0088;
  if (!e) {
    for (const y of [...Yrad]) tr.push([XB + 0.03, y, r]);
    for (const y of [2.7315, 2.5595, 2.131, 2.095, 1.9495, 1.7775, 1.7495, 1.7125, 0.7325, 0.6955, 0.5585, 0.3865]) tr.push([XM + 0.034, y, r], [XM - 0.034, y, r]);
    tr.push([XR, 1.365, 0.0095], [XR, 0.953, 0.0095]);
  }
  const o = [tz([[XB, 0.028], [XF, 0.028], [XF, H - 0.05], [XB, H - 0.05]], EP, R, { z: s * (HW - EP / 2), trous: tr })];
  // Doublures intérieures de 1/4 po, coins ronds et cran de l'aile arrière
  const zi = s * (HW - EP - 0.0032);
  const dbl = (y0, y1, cr) => conge(cr ? [[XF - 0.022, y0, 0.012], [XF - 0.022, y1 - 0.02, 0.02], [XF - 0.05, y1, 0.02], [XF - 0.175, y1, 0.012], [XF - 0.175, y1 - 0.12, 0.012], [XF - 0.215, y1 - 0.12, 0.004], [XF - 0.215, y0, 0.004]] : [[XF - 0.022, y0], [XF - 0.022, y1], [XF - 0.235, y1], [XF - 0.235, y0]], 0, 4);
  o.push(tz(dbl(2.51, 2.755, false), 0.0064, R, { z: zi }), tz(dbl(1.64, 2.21, true), 0.0064, R, { z: zi }), tz(dbl(0.33, 0.765, true), 0.0064, R, { z: zi }));
  return o;
}

export function P130(api, { ensemble: e = false, sansTete = false } = {}) {
  alleger(e); const p = poseur(api), n = e ? 18 : 40, o = [];
  // ---- 6 poutre mécanosoudée
  const zs = [-1, 1];
  for (const s of zs) {
    o.push(...flanc(s, e));
    const Z = (a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)];
    // ailes avant (portées des patins) et ailes arrière
    o.push(bloc(XF - 0.019, XF - 0.0001, 0.152, H - 0.05, ...Z(HW - 0.068, HW - 0.001), R, 0.002));
    o.push(bloc(XB + 0.0001, XB + 0.0127, 0.028, H - 0.05, ...Z(HW - 0.082, HW - 0.001), R, 0.002));
    // cordons d'angle intérieurs
    if (!e) o.push(soud([[XB + 0.0135, 0.2, s * (HW - EP - 0.001)], [XB + 0.0135, H - 0.06, s * (HW - EP - 0.001)]], 0.009), soud([[XF - 0.02, 0.2, s * (HW - EP - 0.001)], [XF - 0.02, H - 0.06, s * (HW - EP - 0.001)]], 0.008));
  }
  // semelle à oreilles de pivot, ouverte au droit de la bride du vérin
  const XE = -0.541, ZE = 0.292, RE = 0.054; // axes de pivot du centreur P092
  const oreille = (s, x0) => { const a = []; for (let i = 0; i <= 14; i++) { const t = ((-20 + (i * 215) / 14) * PI) / 180; a.push([XE + Math.cos(t) * RE, s * (ZE + Math.sin(t) * RE)]); } return a; };
  const contour = (xav, xar, langue) => [[xar, -HW - 0.005], ...oreille(-1).reverse(), [xav, -HW - 0.004], ...langue, [xav, HW + 0.004], ...oreille(1), [xar, HW + 0.005]];
  const cerc = (r, x = XV, z = 0, k = n) => arc(x, z, r, 0, 360, k).slice(0, -1);
  const tOre = zs.map((s) => [XE, s * ZE, 0.0265]);
  o.push(ty(contour(XF + 0.012, XB - 0.002, []), 0.0286, R, { y: 0.0143, bevel: e ? 0 : 0.0015, trous: [conge([[XV - 0.066, -0.073], [XV + 0.066, -0.073], [XV + 0.066, 0.073], [XV - 0.066, 0.073]], 0.02, 4), ...tOre, ...[-1, 1].flatMap((s) => [[XF - 0.03, s * 0.125, 0.009], [XF - 0.1, s * 0.125, 0.009]])] }));
  // plaque d'appui de la bride du bas, percée pour le coude, sous la semelle
  o.push(ty(conge([[XV - 0.083, -0.09], [XV + 0.083, -0.09], [XV + 0.083, 0.09], [XV - 0.083, 0.09]], 0.012, 3), 0.018, R, { y: 0.0376, trous: [cerc(0.0455), ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [XV + a * 0.0425, b * 0.0425, 0.0068])] }));
  // plancher haut : langue avant à crans, grand trou, oreilles traversant les flancs
  o.push(ty(contour(XF + 0.0005, XB + 0.03, [[XF + 0.0005, -0.085], [XF + 0.044, -0.05], [XF + 0.046, -0.021], [XF + 0.028, -0.018], [XF + 0.028, 0.018], [XF + 0.046, 0.021], [XF + 0.044, 0.05], [XF + 0.0005, 0.085]]), 0.0286, R, { y: 0.182, bevel: e ? 0 : 0.0012, trous: [cerc(0.116), ...tOre, [XF - 0.025, -0.135, 0.02]] }));
  for (const s of zs) for (const y of [0.0286, 0.1963]) o.push(bague(0.045, 0.0265, y, y + 0.012, R, 'y', [XE, 0, s * ZE], n), bague(0.0266, 0.0215, y - 0.02, y - 0.004, R, 'y', [XE, 0, s * ZE], n));
  // tôle avant du pied, échancrée au milieu
  o.push(tx(conge([[-HW, 0.0286], [-0.05, 0.0286], [-0.05, 0.044], [0.05, 0.044], [0.05, 0.0286], [HW, 0.0286], [HW, 0.152], [0.1, 0.152], [0.085, 0.165, 0.004], [-0.085, 0.165, 0.004], [-0.1, 0.152], [-HW, 0.152]], 0, 3), 0.0127, R, { x: XF - 0.0065, trous: zs.flatMap((s) => [[s * 0.185, 0.063, 0.0065], [s * 0.185, 0.128, 0.0065]]) }));
  // tôle arrière du pied et traverses pliées
  o.push(bloc(XB + 0.0002, XB + 0.012, 0.028, 0.17, -HW + 0.08, HW - 0.08, R, 0.001));
  const tv = pliage([[0.034, -0.0875], [0, -0.0875], [0, 0.0875], [0.034, 0.0875]], 0.008, 0.02);
  for (const y of [2.255, 1.775, 1.294, 0.808]) {
    o.push(T(S.extrude(tv, 2 * (HW - EP), R), [XB + 0.0175, y, 0]));
    if (!e) for (const s of zs) o.push(soud([[XB + 0.013, y - 0.07, s * (HW - 0.083)], [XB + 0.013, y + 0.07, s * (HW - 0.083)]], 0.007));
  }
  // barre à chapes du bas, derrière, avec ses deux trous de bague
  const bz = 0.39, by = 0.1;
  o.push(tx([...arc(bz - 0.045, by, 0.045, -75, 90, 12), [HW + 0.02, 0.158], [-HW - 0.02, 0.158], ...arc(-bz + 0.045, by, 0.045, 90, 255, 12), [-HW - 0.02, 0.043], [HW + 0.02, 0.043]], 0.0254, R, { x: XB - 0.0129, trous: [[bz - 0.043, by, 0.0143], [-bz + 0.043, by, 0.0143]], bevel: e ? 0 : 0.0015 }));
  for (const s of zs) o.push(soud([[XB - 0.0005, 0.045, s * HW], [XB - 0.0005, 0.155, s * HW]], 0.009));
  // plaque du haut, lamage ouvert vers l'avant pour la bride du vérin, lèvre de portée au-dessous
  const poche = (r, y0, bouche, mb) => { const c = [[XB - 0.002, -HW - 0.002], [XF + 0.002, -HW - 0.002], [XF + 0.002, -bouche], ...mb.map(([x, z]) => [x, -z])];
    for (let i = 0; i <= 18; i++) { const t = ((-60 - (i * 240) / 18) * PI) / 180; c.push([XV + Math.cos(t) * r, Math.sin(t) * r]); }
    return [...c, ...mb.slice().reverse(), [XF + 0.002, bouche], [XF + 0.002, HW + 0.002], [XB - 0.002, HW + 0.002]]; };
  const pt = e ? [] : zs.flatMap((s) => [[XF - 0.05, s * 0.16, 0.0135], [XF - 0.022, s * 0.185, 0.0055], [XF - 0.078, s * 0.185, 0.0055], [XF - 0.05, s * 0.125, 0.0055], [XB + 0.04, s * 0.17, 0.0065]]);
  o.push(ty(poche(0.08, 0, 0.112, [[XF - 0.03, 0.112], [XF - 0.045, 0.075]]), 0.036, R, { y: H - 0.018, trous: pt, bevel: e ? 0 : 0.0015 }));
  o.push(ty(poche(0.0455, 0, 0.112, [[XF - 0.03, 0.112], [XF - 0.05, 0.04]]), 0.0155, R, { y: H - 0.0437, trous: [] }));
  p('6', o, [0, 0, 0]);
  // ---- 14 trousse de remplacement : deux bandes d'usure soudées par points, bouchons
  const u = [];
  for (const s of zs) {
    u.push(bloc(XF, XF + 0.005, 0.155, H - 0.056, Math.min(s * (HW - 0.066), s * (HW - 0.002)), Math.max(s * (HW - 0.066), s * (HW - 0.002)), 'steel', 0.0008), S.cyl(0.007, 0.0012, 'black', { axis: 'x', seg: 16, pos: [XF + 0.0052, 2.79, s * (HW - 0.034)] }));
    if (!e) for (let i = 0; i < 28; i++) for (const z of [HW - 0.067, HW - 0.0015]) u.push(bloc(XF - 0.0005, XF + 0.0045, 0.17 + i * 0.101, 0.17 + i * 0.101 + 0.05, s * z - 0.0025, s * z + 0.0025, R, 0.0018));
  }
  p('14', u, [0.18, 0, 0]);
  // ---- 1 bagues
  zs.forEach((s, i) => p('1', bague(0.0141, 0.0095, XB - 0.0262, XB + 0.0002, 'brass', 'x', [0, by, s * (bz - 0.043)], 24), [-0.12, 0, s * 0.06], i));
  // ---- 7 raccords de cloison coudés, 3 tubes de 3/8 traversant le mât derrière le vérin
  const prises = {}, zi = HW - EP;
  YR.forEach((y, i) => {
    for (const s of zs) {
      const c = cloison90([XR, y, s * HW], [0, 0, s], [-1, 0, 0], 6, EP, { e });
      p('7', c.o, [0, 0, s * 0.12], i || s > 0 ? 1 : 0);
      prises[(s < 0 ? 'G' : 'D') + (i + 1)] = c.devant;
      if (s > 0) { // tube, ses deux écrous et ses manchons
        const a = c.derriere.p, x0 = a.x - 0.0025, z0 = a.z, xc = XB + 0.062, y0 = y;
        p('3', [tuyau([[x0 - 0.012, y0, z0], [xc, y0, z0 + 0], [xc, y0, -z0], [x0 - 0.012, y0, -z0]], 0.00476, 'steel', { rc: 0.03, radial: e ? 7 : 12 }), ...[1, -1].flatMap((q) => [ori(G(hexa(D[6], 0.012, 0), S.cyl(0.0068, 0.008, 'zinc', { seg: e ? 8 : 14, pos: [0, 0.015, 0] })), [x0 + 0.004, y0, q * z0], [-1, 0, 0], [0, 1, 0])])], [-0.32, 0, 0], i);
      }
    }
  });
  // ---- 5 barres de guidage avant
  p2(api, '5', poser(api, 'P136', [XF - 0.004, 0.2725, HW], null, { ensemble: e }), [0.1, 0, 0.26]);
  p2(api, '5', poser(api, 'P136', [XF - 0.004, 0.2725 + LB, -HW], [PI, 0, 0], { ensemble: e, inverse: true }), [0.1, 0, -0.26], 1);
  // ---- 2 vérin, vis de brides et raccords
  const ver = poser(api, 'P132', [XV, YV, 0], null, { ensemble: e });
  p2(api, '2', ver, [0.75, 0, 0]);
  let k = 0;
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    p('12', P(visCreuse(0.0127, 0.0635), [XV + a * 0.0425, YV + LV - 0.0085, b * 0.0425]), [0, 0.22, 0], k); if (!e) p('13', rondelle([XV + a * 0.0425, YV + LV - 0.0108, b * 0.0425], [0, 1, 0], 0.0127, e, 0.0024), [0, 0.12, 0], k); k++;
  }
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    p('12', P(visCreuse(0.0127, 0.0635), [XV + a * 0.0425, YV - 0.0022, b * 0.0425], [PI, 0, 0]), [0, -0.24, 0], k); if (!e) p('13', rondelle([XV + a * 0.0425, YV + 0.0002, b * 0.0425], [0, -1, 0], 0.0127, e, 0.0024), [0, -0.14, 0], k); k++;
  }
  const q = prisesDe(ver), a3 = (v) => v.toArray(), ex = [0.75, 0, 0];
  const c9 = coude(a3(q.bas.p), a3(q.bas.d), [-1, 0, 0], 12, { e, L: 0.75 }); p('9', c9.o, [0.75, -0.2, 0]); prises.verinBas = c9.q;
  const d11 = droit(a3(q.hautAvant.p), a3(q.hautAvant.d), 12, { e }); p('11', d11.o, [1.0, 0.05, 0]); prises.verinHaut = d11.q;
  const d10 = droit(a3(q.futHaut.p), a3(q.futHaut.d), 12, { e }); p('10', d10.o, [0.95, 0.1, 0]);
  const c8 = coude(avance(d10.q.p, d10.q.d, -0.0035), a3(q.futHaut.d), [1, 0, 0], 12, { e }); p('8', c8.o, [0.95, 0.2, 0]); prises.verinFutHaut = c8.q;
  const e10 = droit(a3(q.futBas.p), a3(q.futBas.d), 12, { e }); p('10', e10.o, [0.55, 0.1, 0], 1); prises.verinFutBas = e10.q;
  // ---- 4 plaque de tête (famille tete ; repère : axe de forage, milieu de la plaque)
  if (!sansTete) {
    let t = null;
    try { t = poser(api, 'P134', [XTETE, YTETE, 0], null, { ensemble: e }); } catch (_) { t = doublureTete(YTETE); }
    p2(api, '4', t, [0.42, 0, 0]);
  }
  return { view: { dir: [1, 0.45, -0.9], prises } };
}
/** Dessous de la bride basse du vérin ; milieu de la plaque de tête en haut de course. */
export const YV = -0.0005, YTETE = 2.549, XTETE = XF + 0.05;
const p2 = (api, r, o, ecl, k = 0) => api.part(r, o, ecl, k ? { noLabel: true } : {});
/** Plaque simple qui tient la place de P134 tant que la famille « tete » n'est pas réunie. */
const doublureTete = (y) => fondre(tx(rr(0.45, 0.673, 0.012, 4, 0, y), 0.0318, R, { x: XF + 0.05, trous: [rr(0.12, 0.23, 0.02, 4, 0, y)] }));
