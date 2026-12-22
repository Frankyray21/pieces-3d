// P142 = P054 : tête de rotation RH6230-A (réducteur seul), d'après la coupe et la vue éclatée (échelle : cuvettes de 247,65 mm
// et roulements 6309). Origine : axe de broche, plan de joint des deux demi-carters ; Y vers le haut, X à l'opposé du mât.
import { S, PI, G, fondre, tole, tourne, bague, roulement, torique, rosace, conge, M, V } from '../outils.js';
import { prise } from '../../_commun/raccords.js';
import { fonderie, retrait, engrenage, moyeuCannele, surAxe, visH, vis12, cercleP } from './commun.js';

const K = 0.0005577, R = (r) => r * K, Y = (y) => (402 - y) * K;       // cotes de la coupe P144, en pixels
export const ZM = 0.1957;                                            // axe des moteurs et des pignons
export const PLAN = -0.2177;                                         // face arrière des pattes : appui sur la plaque de tête
export const EPAUL = Y(722);                                        // épaulement de l'insert cannelé
export const HAUT = Y(288), BAS = Y(812), ASSISE = Y(195), BOUT = Y(832);
export const TROUS_FIX = [-0.1595, -0.11505, -0.0706, -0.02615, 0.0183]; // hauteur des cinq vis de chaque patte
export const Z_FIX = 0.183;
const T = (l, m, seg = 64) => tourne(l.map(([r, y]) => [R(r), Y(y)]), m, 'y', undefined, seg);
const B = (r0, r1, y0, y1, m = 'steel', seg = 64) => bague(R(r1), R(r0), Y(y0), Y(y1), m, 'y', [0, 0, 0], seg);

/** Contour des carters (x, z), en mm, relevé sur l'isométrie du bas de P138 : lobes des moteurs et bossages de vis. */
const Q = [[204, 0, 0], [203, 28, 60], [186, 86, 14], [189, 120, 14], [180, 144, 16], [150, 148, 14], [130, 152, 26], [88, 188, 20], [84, 246, 12], [74, 266, 14], [40, 268, 10], [0, 268, 0]];
const quart = (sx, sz) => Q.map(([x, z, r]) => [(sx * x) / 1000, (sz * z) / 1000, r / 1000]);
function plan(n) {
  const a = quart(1, 1), b = quart(-1, 1).reverse().slice(1), c = quart(-1, -1).slice(1), d = quart(1, -1).reverse().slice(1, -1);
  return conge([...a, ...b, ...c, ...d], 0, n);
}
const V34 = [[0.162, 0.127], [0.162, -0.127], [-0.162, 0.127], [-0.162, -0.127]];
const V12 = [[0.188, 0], [-0.188, 0], [0.062, 0.246], [0.062, -0.246], [-0.062, 0.246], [-0.062, -0.246]];
let carters = {};

function carter(e) {
  if (carters[e]) return G(carters[e].map((o) => o.clone()));
  const F = M.fonteN, C = plan(e ? 2 : 4), o = [], seg = e ? 40 : 72;
  const yh = HAUT, yb = Y(651), pil = [[0, ZM], [0, -ZM]];
  // demi-carter du haut : couvercle épais, alésages des roulements et de la cuvette
  const haut = [{ y: 0.0006, pts: retrait(C, 0.0012) }, { y: 0.0022, pts: C }, { y: yh - 0.003, pts: C }, { y: yh, pts: retrait(C, 0.003) }];
  if (e) o.push(fonderie(haut, F));
  else {
    o.push(fonderie(haut, F, { dessus: [[0, 0, R(212)], ...pil.map(([x, z]) => [x, z, 0.0485])], dessous: [[0, 0, R(222)], ...pil.map(([x, z]) => [x, z, 0.0515])] }));
    o.push(T([[222, 402], [222.5, 402], [222.5, 324], [212.5, 324], [212.5, 288], [193, 288], [193, 324], [222, 324]].reverse(), 'steel'));
    for (const [x, z] of pil) o.push(bague(0.0487, 0.0413, Y(352), yh - 0.0003, 'steel', 'y', [x, 0, z], 48), bague(0.0517, 0.0501, 0.001, Y(352), 'steel', 'y', [x, 0, z], 48));
  }
  // demi-carter du bas : dépouille, congé de fond, collet du palier
  const I = retrait(C, 0.0135);
  const bas = [{ y: yb, pts: retrait(C, 0.0135) }, { y: yb + 0.0028, pts: retrait(C, 0.0072) }, { y: yb + 0.009, pts: retrait(C, 0.0048) }, { y: -0.0022, pts: C }, { y: -0.0006, pts: retrait(C, 0.0012) }];
  if (e) o.push(fonderie(bas, F));
  else {
    const yf = Y(632);
    o.push(fonderie(bas, F, { creux: [{ y: yf, pts: retrait(I, 0.005) }, { y: -0.0006, pts: I }], dessous: [[0, 0, R(270)]], fond: { y: yf, trous: [[0, 0, R(270)]] } }));
    for (const [x, z] of pil) o.push(bague(0.058, 0.0501, yf - 0.001, Y(579), F, 'y', [x, 0, z], 48));
  }
  o.push(T([[222, 732], [292, 732], [294, 729], [294, 672], [298, 660], [310, 650], [272, 640], [272, 579], [222, 579], [222, 732]], F, seg));
  // plans de joint usinés, pattes de fixation à cinq trous, raccordées aux lobes arrière
  // semelle arrière pleine largeur, deux rangées de cinq trous, reliée aux lobes et au collet
  const y0 = Y(732), y1 = 0.061, zf = 0.2036;
  o.push(tole('x', conge([[-zf, y0], [zf, y0], [zf, y1], [-zf, y1]], 0.01, 4), PLAN + 0.019, 0.038, F, [-1, 1].flatMap((s) => TROUS_FIX.map((y) => [s * Z_FIX, y, 0.0103])).concat([conge([[-0.075, y0 + 0.02], [0.075, y0 + 0.02], [0.075, y1 - 0.02], [-0.075, y1 - 0.02]], 0.02, 3)])));
  for (const s of [-1, 1]) {
    o.push(tole('y', conge([[PLAN + 0.03, s * 0.152], [-0.15, s * 0.15], [-0.11, s * 0.13], [-0.12, s * 0.09], [PLAN + 0.03, s * 0.09]], 0.006, 3), (y1 - 0.004 + yb + 0.004) / 2, y1 - yb - 0.008, F));
    o.push(tole('y', conge([[PLAN + 0.03, s * 0.158], [-0.09, s * 0.12], [-0.07, s * 0.09], [PLAN + 0.03, s * 0.09]], 0.006, 3), (Y(731) + yb + 0.004) / 2, yb - Y(731) + 0.004, F));
  }
  // bossages des orifices de niveau et de remplissage
  o.push(surAxe(S.lathe([[0.009, -0.006], [0.0165, -0.006], [0.0165, 0.0008], [0.016, 0.0012], [0.009, 0.0012]], 'steel', { seg: 28 }), NIVEAU.p, NIVEAU.d));
  o.push(S.lathe([[0.0125, HAUT - 0.0005], [0.0205, HAUT - 0.0005], [0.0205, HAUT + 0.0006], [0.0125, HAUT + 0.0006]], 'steel', { seg: 28, pos: [0.156, 0, -0.056] }));
  if (!e) for (const [x, z] of [[0.05, 0.215], [-0.045, 0.16], [0.05, -0.215], [-0.045, -0.16]]) o.push(S.cyl(0.0042, 0.0014, 'black', { seg: 14, pos: [x * 0.9, HAUT + 0.0001, z] }));
  const f = fondre(o); carters[e] = [f];
  return G(f.clone());
}
export const NIVEAU = { p: [0.1165, -0.0505, 0.1635], d: [0.61, 0, 0.79] };

/** Cône de roulement à rouleaux coniques : bague, cage et rouleaux ; s = +1 : grand diamètre en haut. */
function cone(y0, y1, s) {
  const h = y1 - y0, yc = (y0 + y1) / 2, n = 26, g = [];
  const p = [[0, 0], [30, 0], [30, 8], [22, 12], [44, 72], [54, 74], [54, 84], [0, 84], [0, 0]];
  const l = p.map(([r, y]) => [R(148 + r), (y / 84) * h]);
  g.push(tourne(s > 0 ? l.map(([r, y]) => [r, y0 + y]) : l.map(([r, y]) => [r, y1 - y]).reverse(), 'steel', 'y', undefined, 56));
  const rl = S.cyl(0.0098, h * 0.72, 'chrome', { seg: 12, r2: 0.0112 });
  for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, o = G(rl.clone()); if (s < 0) o.children[0].rotation.x = PI; o.rotation.z = -s * 0.2; o.position.x = R(196) ; g.push(S.at(G(o), [0, yc, 0], [0, -a, 0])); }
  g.push(tourne([[R(168), s > 0 ? y0 + h * 0.04 : y1 - h * 0.1], [R(176), s > 0 ? y0 + h * 0.04 : y1 - h * 0.1], [R(176), s > 0 ? y0 + h * 0.1 : y1 - h * 0.04], [R(168), s > 0 ? y0 + h * 0.1 : y1 - h * 0.04]], 'brass', 'y', undefined, 40));
  return fondre(g);
}
/** Cuvette conique : s = +1, petit alésage en bas. */
function cuvette(y0, y1, s) {
  const a = R(200), b = R(212), re = R(222);
  return tourne(s > 0 ? [[a, y0], [re, y0], [re, y1], [b, y1], [a, y0]] : [[b, y0], [re, y0], [re, y1], [a, y1], [b, y0]], 'steel', 'y', undefined, 64);
}
function joint(y0, y1) { return G(bague(R(181), R(174), y0, y1, 'darkSteel'), bague(R(174), R(161), y0 + (y1 - y0) * 0.1, y1 - (y1 - y0) * 0.1, M.joint), torique(R(162), 0.0019, y0 + (y1 - y0) * 0.6, M.joint)); }
const bouchonNoye = (r, L = 0.012, m = 'steel') => fondre(S.lathe([[0, -L], [r * 0.92, -L], [r, -0.001], [r * 0.95, 0], [r * 0.55, 0], [r * 0.55, -L * 0.5], [0, -L * 0.5]], m, { seg: 20 }), S.cyl(r * 0.55, 0.0004, 'black', { seg: 6, pos: [0, -L * 0.48, 0] }));

export function rh6230(api, { ensemble = false } = {}) {
  const e = ensemble, F = M.fonteN, seg = e ? 44 : 80;
  const p1 = (ref, o, d, i = 0) => api.part(ref, o, d, { noLabel: i > 0 });
  // carters (joint P142-2 entre les deux)
  api.part('6', carter(e), [0, 0, 0]);
  const Cj = plan(e ? 2 : 4);
  api.part('2', tole('y', retrait(Cj, 0.0004), 0, 0.0013, M.joint, e ? [] : [retrait(Cj, 0.0138)]), [0, 0, 0.62]);
  // boîtier du joint du haut (13), son joint papier (3), huit vis 3/8 (27, 32)
  const cr = e ? [[150, 288], [230, 288], [230, 216], [227, 213], [185, 213], [150, 213]] : [[208, 300], [209, 300], [209, 288], [230, 288], [230, 216], [227, 213], [181, 213], [181, 232], [172, 232], [172, 238], [184, 238], [184, 288], [208, 288], [208, 300]];
  api.part('13', T(cr, F, seg), [0, 0.42, 0]);
  api.part('3', B(209.5, 230.4, 288.6, 287.2, M.joint, seg), [0, 0.36, 0]);
  const r8 = R(212), y8 = Y(213);
  if (e) { api.part('27', S.boltCircle(8, r8, 0.0095, 0.004, 'zinc', { phase: 0, pos: [0, y8, 0] }), [0, 0.5, 0]); } else rosace(8, r8, ([x, z], a, i) => {
    p1('32', S.at(S.washer(0.0102, 0.0051, 0.0016, 'zinc'), [x, y8 + 0.0008, z]), [0, 0.52, 0], i);
    p1('27', S.at(visH(0.0095, 0.057), [x, y8 + 0.0016, z]), [0, 0.6, 0], i);
  });
  // cache-poussière du haut et du bas (20)
  const cp = (y0, s) => { const l = [[147, 0], [184, 0], [184, 4], [160, 31], [147, 31]].map(([r, y]) => [R(r), y * K]); return tourne(s > 0 ? l.map(([r, y]) => [r, y0 + y]) : l.map(([r, y]) => [r, y0 - y]).reverse(), 'rubber', 'y', undefined, seg); };
  p1('20', cp(Y(213), 1), [0, 0.72, 0], 0);
  p1('20', cp(Y(813), -1), [0, -0.52, 0], 1);
  // chapeau de roulement du bas (12), cales (1), six vis 12 pans 3/4 (30, 31)
  const rb = R(258);
  api.part('12', G(e ? T([[150, 812], [291, 812], [294, 809], [294, 734], [291, 732.5], [150, 732.5]], F, seg)
    : T([[182, 812], [291, 812], [294, 809], [294, 735], [291, 733.4], [222, 733.4], [222, 745], [204, 745], [204, 784], [182, 784], [182, 812]], F, seg),
  rosace(6, rb, ([x, z]) => S.cyl(0.0205, 0.0012, 'black', { seg: 28, pos: [x, BAS - 0.0001, z] }), PI / 6)), [0, -0.27, 0]);
  api.part('1', B(224, 294.6, 733.4, 732, 'brass', seg), [0, -0.2, 0]);
  if (e) api.part('30', fondre(rosace(6, rb, ([x, z]) => S.cyl(0.0145, 0.004, 'blackOxide', { seg: 12, pos: [x, BAS - 0.0012, z] }), PI / 6)), [0, -0.4, 0]);
  else rosace(6, rb, ([x, z], a, i) => {
    p1('31', S.at(S.washer(0.0186, 0.0098, 0.004, 'darkSteel'), [x, BAS + 0.0175, z]), [0, -0.36, 0], i);
    p1('30', S.at(vis12(0.01905, 0.057), [x, BAS + 0.0155, z], [PI, 0, 0]), [0, -0.44, 0], i);
  }, PI / 6);
  // bouchons : 14 vis sans tête 1/2, 24 bouchons 3/8 NPT du chapeau, 23 bouchons 1/8 NPT du fond
  const po = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
  [1.9, 5.04].forEach((a, i) => { const [x, z] = po(a, rb); if (!e) p1('14', S.at(G(visCreuseSans(0.0127, 0.032)), [x, BAS - 0.0004, z], [PI, 0, 0]), [0, -0.33, 0], i); });
  p1('24', surAxe(bouchonNoye(0.0087), [R(294) + 0.0003, Y(773), 0], [1, 0, 0]), [0.12, -0.27, 0], 0);
  if (!e) p1('24', S.at(G(bouchonNoye(0.0087)), [po(-0.35, R(222))[0], BAS - 0.0004, po(-0.35, R(222))[1]], [PI, 0, 0]), [0, -0.4, 0], 1);
  if (!e) [[0.05, ZM - 0.04], [0.05, -ZM + 0.04], [0.02, ZM + 0.045], [0.02, -ZM - 0.045]].forEach(([x, z], i) => p1('23', S.at(G(bouchonNoye(0.0052, 0.008)), [x, Y(651) - 0.0004, z], [PI, 0, 0]), [0, -0.1, 0], i));
  // niveau (19, 21), remplissage (22, 25), bouchon carré 3/4 (26)
  const hexN = fondre(S.lathe([[0, -0.012], [0.0088, -0.012], [0.0088, 0.0012], [0.0155, 0.0012], [0.0155, 0.0035], [0, 0.0035]], 'zinc', { seg: 24 }), S.at(S.nut(0.024, 0.0095, 'zinc'), [0, 0.0082, 0]), S.lathe([[0, 0.0125], [0.0095, 0.0125], [0.009, 0.0133], [0, 0.0133]], 'zinc', { seg: 24 }));
  const dN = V(NIVEAU.d).normalize();
  api.part('21', surAxe(hexN, NIVEAU.p, NIVEAU.d), [dN.x * 0.13, 0, dN.z * 0.13]);
  if (!e) api.part('19', surAxe(torique(0.0105, 0.0011, 0.0022, M.joint), NIVEAU.p, NIVEAU.d), [dN.x * 0.07, 0, dN.z * 0.07]);
  const aR = 0.37, u = [Math.cos(aR), 0, Math.sin(aR)], r0 = R(230), yR = Y(255), cR = [u[0] * (r0 + 0.043), yR, u[2] * (r0 + 0.043)];
  const base = V([u[0] * (r0 - 0.001), yR, u[2] * (r0 - 0.001)]);
  api.part('22', fondre(
    surAxe(fondre(S.lathe([[0, -0.01], [0.0105, -0.01], [0.0105, 0.004], [0, 0.004]], 'zinc', { seg: 20 }), S.at(S.nut(0.0254, 0.009, 'zinc'), [0, 0.0085, 0]), S.lathe([[0, 0.012], [0.0125, 0.012], [0.0125, 0.018], [0.0112, 0.019], [0.0112, 0.03], [0, 0.03]], 'zinc', { seg: 24 })), base.toArray(), u),
    S.at(S.box(0.027, 0.027, 0.027, 'zinc', { r: 0.004 }), [cR[0], yR, cR[2]], [0, -aR, 0]),
    S.lathe([[0, 0.01], [0.0133, 0.01], [0.0133, 0.0175], [0.0152, 0.0182], [0.0152, 0.0305], [0.0143, 0.0315], [0.0113, 0.0315], [0.0113, 0.022], [0, 0.022]].map(([r, y]) => [r, y + yR]), 'zinc', { seg: 28, pos: [cR[0], 0, cR[2]] })), [u[0] * 0.1, 0.42, u[2] * 0.1]);
  const carreP = (a, h, r) => fondre(S.lathe([[0, -0.012], [r * 0.96, -0.012], [r, 0.0025], [r * 0.9, 0.0045], [0, 0.0045]], 'steel', { seg: 26 }), S.box(a, h, a, 'steel', { r: 0.0015, pos: [0, 0.004 + h / 2, 0] }));
  api.part('25', S.at(carreP(0.0142, 0.0135, 0.0109), [cR[0], yR + 0.0305, cR[2]]), [u[0] * 0.1, 0.55, u[2] * 0.1]);
  api.part('26', S.at(carreP(0.0165, 0.0155, 0.0134), [0.156, HAUT + 0.001, -0.056]), [0, 0.14, 0]);
  // assemblage des carters : 6 vis 1/2 (28, 33) et 4 vis 3/4 (29, 34)
  const serie = (l, d, L, rv, rr, i0, i1, ro) => {
    if (e) { api.part(rv, S.boltSet(l.map(([x, z]) => [x, HAUT, z]), d, 0.004, 'zinc'), [0, 0.2, 0]); return; }
    l.forEach(([x, z], i) => { p1(rr, S.at(S.washer(ro, d * 0.53, d * 0.16, 'zinc'), [x, HAUT + d * 0.08, z]), [0, i1, 0], i); p1(rv, S.at(visH(d, L), [x, HAUT + d * 0.16, z]), [0, i0, 0], i); });
  };
  serie(V12, 0.0127, 0.095, '28', '33', 0.2, 0.15, 0.0135); serie(V34, 0.01905, 0.1016, '29', '34', 0.24, 0.17, 0.0186);
  // arbre d'entraînement (11) : toujours visible par le haut
  const trous = rosace(8, R(97), ([x, z]) => [x, z, R(11)]);
  if (e) { api.part('11', T([[30, 640], [147, 640], [147, 197], [145, 195], [75, 195], [75, 260], [30, 260]], 'steel', 48), [0, 0.8, 0]); }
  else {
    api.part('11', fondre(
      T([[125, 832], [145, 832], [147, 830], [147, 197], [145, 195], [114, 195], [114, 720], [122, 722], [122, 730], [116, 732], [122, 800], [125, 804], [125, 832]], 'steel'),
      T([[82, 711], [85, 711], [85, 195], [75, 195], [75, 252], [80, 254], [80, 264], [75, 266], [75, 606], [82, 608], [82, 711]], 'steel'),
      T([[85, 722], [114, 722], [114, 711], [85, 711], [85, 722]], 'steel'),
      tole('y', cercleP(0, 0, R(114.5), 64), Y(200), R(10), 'steel', [[0, 0, R(84)], ...trous]),
      moyeuCannele(R(84.5), 0.0345, 10, Y(711), Y(608), 'steel', 0.14)), [0, 0.74, 0]);
    // 4 grande roue, 7, 8, 10 entretoises, 9 manchons, 18 cônes, 17 cuvettes, 15 joints
    const z1 = 0.74;
    api.part('4', fondre(engrenage(74, 0.0044, Y(555), Y(422), R(147.5), 'steel', 0, 0, PI / 74), B(147.5, 182, 556, 421, 'steel')), [0, z1, 0.42]);
    api.part('7', B(147.5, 175, 421, 409), [0, z1 + 0.14, 0.42]);
    api.part('8', B(147.5, 175, 656, 556), [0, z1 - 0.12, 0.42]);
    p1('18', cone(Y(409), Y(324), -1), [0, z1 + 0.24, 0.42], 0); p1('18', cone(Y(741), Y(656), 1), [0, z1 - 0.24, 0.42], 1);
    p1('17', cuvette(Y(402), Y(324), -1), [0, z1 + 0.34, 0.42], 0); p1('17', cuvette(Y(741), Y(663), 1), [0, z1 - 0.34, 0.42], 1);
    api.part('10', B(147.5, 159, 324, 287), [0, z1 + 0.42, 0.42]);
    p1('9', B(147.5, 159, 286, 202), [0, z1 + 0.54, 0.42], 0); p1('9', B(147.5, 159, 828, 742), [0, z1 - 0.46, 0.42], 1);
    p1('15', joint(Y(234), Y(214)), [0, 0.65, 0], 0); p1('15', joint(Y(811), Y(791)), [0, -0.48, 0], 1);
    // 5 pignons à quinze dents sur deux roulements 6309 (16)
    [1, -1].forEach((s, i) => {
      const z = s * ZM, d = (k) => [0, k, s * 0.12];
      p1('5', S.at(fondre(engrenage(15, 0.0044, Y(556), Y(421), R(28), 'steel', 0, 0, PI / 2), B(28, 40, 622, 556, 'steel', 40), B(33.5, 40, 421, 403, 'steel', 40), moyeuCannele(R(40), R(31), 14, Y(403), Y(336), 'steel', 0.13)), [0, 0, z]), d(0.42), i);
      p1('16', S.at(G(roulement(0.05, 0.0225, Y(399), Y(354))), [0, 0, z]), d(0.62), i * 2);
      p1('16', S.at(G(roulement(0.05, 0.0225, Y(625), Y(580))), [0, 0, z]), d(0.24), i * 2 + 1);
    });
  }
  return { view: { dir: [1, 0.5, 0.75], section: { axis: 'x' }, prises: {
    REMPLISSAGE: prise([cR[0], yR + 0.0315, cR[2]], [0, 1, 0]), NIVEAU: prise(NIVEAU.p, NIVEAU.d), VIDANGE: prise([R(294), Y(773), 0], [1, 0, 0]),
  } } };
}
/** Vis sans tête à six pans creux, bout cuvette (vers -Y depuis la face). */
function visCreuseSans(d, L) { return fondre(S.lathe([[0, -L + 0.002], [d * 0.3, -L], [d * 0.46, -L], [d * 0.5, -L + 0.002], [d * 0.5, -0.001], [d * 0.44, 0], [d * 0.26, 0], [d * 0.26, -d * 0.5], [0, -d * 0.5]], 'blackOxide', { seg: 20 }), S.cyl(d * 0.26, 0.0004, 'black', { seg: 6, pos: [0, -d * 0.48, 0] })); }
