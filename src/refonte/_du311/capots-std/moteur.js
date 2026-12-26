// Capot du moteur (P240, P242, P244), bâti dans le repère de la machine : portes 18 et 19, capot du dessus 17, bâti sur quatre poteaux,
// panneau arrière 22, admission d'air 2 / 40, colonne de raccords de la porte droite.
import { S, THREE, V, PI, M, R, EP, XJ, XA, W, RB, YJ, PENTEM, yt, G, T, fondre, tole, bloc, hss, cylE, vis, arrondi, rect, pencher, rebord, surPorte, briques, TP, palette, plaquette, loquet, gaz, tourner, enveloppe, mat } from './commun.js';
import { tuyau, coude } from '../outils.js';
import { lot, boulon, rond, ecr, long } from '../porteur-std/base.js';
import { prise } from '../../_commun/raccords.js';

const XP = { av: -1.333, ar: -2.576 }, ZPO = 0.71, YP = { av: 1.29, ar: 1.094 }, YH = { av: 1.94, ar: 1.90 }; // poteaux (P240, P220)
const x0 = XJ + 0.005, yb1 = 1.096, yb2 = 1.291, HB = { d: [-1.445, 1.408], g: [-1.374, 1.405] };
/** Bas des portes : jupe derrière la roue, pan incliné, puis au-dessus de l'aile. */
const BAS = [[x0, yb1], [-2.105, yb1], [-1.995, yb2], [XA, yb2]];

/** Porte latérale : flanc perforé, bord haut arrondi, retours pliés, cadre intérieur. */
function porte(s, e) {
  const n = e ? 4 : 8, [hx, hy] = s > 0 ? HB.d : HB.g, nb = e ? 1 : 3;
  const tr = s > 0 ? briques(-2.43, -1.60, 1.392, 1.832, 11, 0.0925, { n: nb }) : briques(-2.52, -1.255, 1.345, 1.872, 13, 0.0903, { n: nb, garde: (x, y) => x < -1.565 || y > 1.50 });
  const o = [tole('z', [...BAS, [XA, yt(XA) - RB], [x0, yt(x0) - RB]], s * (W - EP / 2), EP, M.ajoure, [...tr, TP(hx, hy)])];
  o.push(rebord([[x0, W, 0, 1], [XA, W, 0, 1]], s, n));
  const zi = W - 0.034, ze = W - EP, a = Math.min(zi, ze), h = (x) => yt(x) - RB;
  const plat = (xa, xb, ya, yb2_) => o.push(bloc(xa, xb, ya, yb2_, s * a, s * ze, R));
  plat(x0, x0 + EP, yb1, h(x0)); plat(XA - EP, XA, yb2, h(XA)); plat(-1.995, XA, yb2, yb2 + EP); plat(x0, -2.105, yb1, yb1 + EP);
  o.push(tole('z', [[-2.105, yb1], [-1.995, yb2], [-1.9995, yb2 + 0.001], [-2.1095, yb1 + 0.001]], s * (W - 0.018), 0.03, R));
  // traverses et montant intérieurs, cachés sauf par la grille
  const yb = s > 0 ? 1.345 : 1.30;
  o.push(bloc(x0 + 0.004, XA - 0.004, yb, yb + 0.032, s * (W - EP - 0.025), s * (W - EP - 0.003), R), bloc(x0 + 0.03, x0 + 0.07, yb1 + 0.01, h(x0), s * (W - EP - 0.025), s * (W - EP), R));
  if (s > 0) o.push(bloc(-1.57, -1.53, yb2, h(-1.55), W - EP - 0.025, W - EP, R), bloc(-2.50, -2.46, yb2, h(-2.46), W - EP - 0.025, W - EP, R));
  if (!e) o.push(vis([[-2.60, yt(-2.6), s * (W - 0.05)], [-1.26, yt(-1.26), s * (W - 0.05)]].map(([x, y, z]) => [x, y - 0.0006, z]), 0.006, { len: 0.001, tete: 'button', rondelle: false }));
  o.push(surPorte(palette(e), hx, hy, s, 0.0002), surPorte(plaquette(0.10, 0.17, e, s), s > 0 ? -1.262 : -1.258, s > 0 ? 1.40 : 1.415, s, 0.0002));
  if (!e) o.push(T(loquet(), [-1.262, 1.47, s * 0.852], null), bloc(-1.44, -1.28, 1.432, 1.436, s * 0.845, s * 0.862, 'zinc', 0.001), bloc(-1.335, -1.29, 1.42, 1.53, s * 0.855, s * 0.895, R, 0.002));
  // pattes de charnière et ancrage du vérin
  for (const y of [1.80, 1.23]) o.push(bloc(XJ + 0.01, x0 + 0.055, y - 0.05, y + 0.05, s * 0.868, s * 0.874, R, 0.002), cylE('y', y - 0.05, y + 0.05, 0.0095, XJ + 0.018, s * 0.872, R, e ? 10 : 18));
  o.push(bloc(-2.275, -2.165, 1.175, 1.235, s * 0.888, s * 0.896, R, 0.002));
  return fondre(o);
}

/** Capuchon d'admission Ø 11 1/2 po : bombé, gouttière et jupe rentrante. */
const capuchon = (e) => fondre(S.lathe([[0, 0.124], [0.05, 0.1235], [0.088, 0.119], [0.111, 0.108], [0.1225, 0.091], [0.1265, 0.072], [0.128, 0.058], [0.1485, 0.046], [0.1505, 0.040], [0.1495, 0.033], [0.143, 0.031], [0.118, 0.045], [0.0745, 0.047], [0.0745, -0.012], [0.0705, -0.012], [0.0705, 0.043], [0, 0.043]].reverse(), 'plastic', { seg: e ? 32 : 64 }),
  e ? null : Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * 2 * PI; return T(S.box(0.036, 0.014, 0.002, 'plastic'), [0.097 * Math.cos(a), 0.041, 0.097 * Math.sin(a)], [0, -a, 0]); }));

export function P240(api, opts = {}) {
  const e = !!opts.ensemble, on = !!opts.ouvert, { part } = api, n = e ? 3 : 6;
  const Mp = (s) => (on ? tourner([XJ + 0.018, 0, s * 0.872], [0, 1, 0], -s * 1.75) : null), Mt = on ? tourner([XJ + 0.012, yt(XJ) - 0.02, 0], [0, 0, 1], 1.2) : null;
  const pose = (p, m) => (m ? V(p).applyMatrix4(m).toArray() : p);
  part('18', enveloppe(porte(1, e), Mp(1)), [0, 0, 0.7]); part('19', enveloppe(porte(-1, e), Mp(-1)), [0, 0, -0.7]);

  // ------------------------------------------------ 17 : capot du dessus
  const zc = W - RB - 0.004, ho = { x: -2.18, z: -0.507 }, k = (o) => pencher(o, PENTEM, XJ);
  const dessus = [tole('y', rect(x0, -zc, XA, zc), YJ - EP / 2, EP, R, [[ho.x, ho.z, 0.085], ...(e ? [] : [[-2.56, -0.7, 0.0045], [-2.5, -0.7, 0.0045]])]), bloc(XA - EP, XA, YJ - 0.052, YJ - 0.001, -zc, zc, R), bloc(x0, x0 + EP, YJ - 0.04, YJ - 0.001, -zc, zc, R),
    ...[-1, 1].map((s) => bloc(x0, XA, YJ - 0.03, YJ - EP, s * zc, s * (zc - EP), R))];
  if (!e) {
    dessus.push(hss([-1.42, YJ - 0.027, -0.8], [-1.42, YJ - 0.027, 0.8], 0.05, 0.045, R), hss([-1.95, YJ - 0.027, -0.8], [-1.95, YJ - 0.027, 0.8], 0.05, 0.045, R));
    dessus.push(bloc(-1.31, -1.305, YJ - 0.075, YJ - 0.055, -0.82, 0.82, 'zinc'), bloc(-1.31, -1.25, YJ - 0.075, YJ - 0.071, 0.80, 0.82, 'zinc'), bloc(-1.31, -1.25, YJ - 0.075, YJ - 0.071, -0.82, -0.80, 'zinc'));
    for (const z of [-0.70, 0, 0.70]) dessus.push(bloc(-1.325, -1.30, YJ - 0.085, YJ - EP, z - 0.0025, z + 0.0025, R));
    for (const z of [-0.66, 0.66]) dessus.push(T(loquet(), [-1.27, YJ - 0.055, z], [0, 0, -PI / 2]));
  }
  part('17', enveloppe(k(G(dessus)), Mt), [0, 0.75, 0]);
  const pt = (r, o, d) => part(r, enveloppe(k(G(o)), Mt), d);
  // 26 joint de caoutchouc du bord avant, 27 feuillard et ses douze vis (45, 60)
  pt('26', tole('y', rect(XA - 0.045, -0.85, XA + 0.075, 0.85), YJ + 0.0017, 0.0032, 'rubber'), [0.12, 0.9, 0]);
  pt('27', tole('y', rect(XA - 0.043, -0.848, XA - 0.012, 0.848, 0.003), YJ + 0.0048, 0.003, R), [0.12, 1.02, 0]);
  const z12 = Array.from({ length: 12 }, (_, i) => -0.825 + i * 0.15), vj = z12.map((z) => [pose([XA - 0.0275, yt(XA - 0.0275) + 0.0065, z], Mt), on ? V([0, 1, 0]).transformDirection(Mt).toArray() : [0, 1, 0]]);
  // admission d'air : 40 platine et manchon, 1 collier, 2 capuchon, 11 bride de dessous
  const ha = [[-0.112, -0.112], [0.112, -0.112], [0.112, 0.112], [-0.112, 0.112]];
  pt('40', T(G(tole('y', rect(-0.132, -0.132, 0.132, 0.132, 0.012), 0.002, 0.0035, R, [[0, 0, 0.068], ...(e ? [] : ha.map(([a, b]) => [a, b, 0.0052]))]), S.shell(0.0698, 0.066, 0.15, R, { seg: e ? 24 : 48, pos: [0, -0.02, 0] })), [ho.x, YJ, ho.z]), [0, 0.95, 0]);
  pt('2', T(capuchon(e), [ho.x, YJ + 0.018, ho.z]), [0, 1.3, 0]);
  pt('1', T(fondre(S.ring(0.0775, 0.0748, 0.019, 'inox', { axis: 'y', seg: e ? 24 : 48 }), cylE('z', -0.03, 0.035, 0.0032, 0.082, 0, 'zinc', 10), ...[-0.016, 0.018].map((z) => cylE('y', -0.008, 0.008, 0.006, 0.081, z, 'inox', 12)), T(S.nut(0.0095, 0.007, 'zinc', { axis: 'z' }), [0.082, 0, 0.026])), [ho.x, YJ + 0.021, ho.z]), [0, 1.12, 0]);
  if (!e) pt('11', T(fondre(tole('y', rect(-0.15, -0.15, 0.15, 0.15, 0.012), -0.0065, 0.0045, R, [[0, 0, 0.09], ...ha.map(([a, b]) => [a, b, 0.0052])]), bloc(-0.15, 0.15, -0.035, -0.0045, -0.1485, -0.144, R)), [ho.x, YJ, ho.z]), [0, 0.5, 0]);

  // ------------------------------------------------ bâti : 23, 24 poteaux avant ; 20, 21 poteaux arrière
  const c = 0.0762, poteau = (x, z, q) => { const y0 = YP[q], y1 = YH[q], sz = Math.sign(z); return fondre(hss([x, y0 + 0.0125, z], [x, y1 - 0.0125, z], c, c, R, { haut: [1, 0, 0], creux: false }), tole('y', arrondi([[x - 0.048, z - 0.055], [x + 0.075, z - 0.055], [x + 0.075, z + 0.055], [x - 0.048, z + 0.055]], 0.012, n), y0 + 0.00635, 0.0127, R), tole('y', arrondi([[x - 0.05, z - 0.048], [x + 0.05, z - 0.048], [x + 0.05, z + 0.048], [x - 0.05, z + 0.048]], 0.01, n), y1 - 0.00635, 0.0127, R), e ? null : S.weld([[x - 0.038, y0 + 0.013, z - 0.038], [x + 0.038, y0 + 0.013, z - 0.038], [x + 0.038, y0 + 0.013, z + 0.038], [x - 0.038, y0 + 0.013, z + 0.038]], 0.007, R, { closed: true }), q === 'ar' ? bloc(x - 0.046, x - 0.038, y1 - 0.28, y1 - 0.20, z - 0.03, z + 0.03, R, 0.002) : bloc(x - 0.048, x - 0.038, y0 + 0.16, y0 + 0.28, z - sz * 0.03 - 0.025, z - sz * 0.03 + 0.025, R, 0.002)); };
  part('24', poteau(XP.av, ZPO, 'av'), [0.35, 0, 0.1]); part('23', poteau(XP.av, -ZPO, 'av'), [0.35, 0, -0.1]); part('20', poteau(XP.ar, ZPO, 'ar'), [-0.1, 0, 0.15]); part('21', poteau(XP.ar, -ZPO, 'ar'), [-0.1, 0, -0.15]);
  // 31, 32 longerons du dessus : tube, pied plié à l'avant, bout ouvert à l'arrière
  const longeron = (z) => fondre(hss([XP.av - 0.03, 2.008, z], [XP.ar - 0.045, 1.955, z], 0.0508, 0.062, R, { creux: !e }), bloc(XP.av - 0.036, XP.av - 0.026, YH.av, 2.04, z - 0.03, z + 0.03, R, 0.002), bloc(XP.av - 0.036, XP.av + 0.05, YH.av, YH.av + 0.0095, z - 0.035, z + 0.035, R, 0.002), bloc(-1.92, -1.914, 1.93, 1.985, z - 0.05 * Math.sign(z), z - 0.02 * Math.sign(z), R));
  part('31', longeron(ZPO), [0, 0.3, 0.05]); part('32', longeron(-ZPO), [0, 0.3, -0.05]);
  // 30 tôle de façade en arche et 39 support de la boîte de jonction
  const xf = XP.av + 0.043;
  part('30', tole('x', arrondi([[0.76, 1.75], [0.76, 1.845], [0.575, 2.04], [-0.53, 2.04], [-0.755, 1.85], [-0.755, 1.76], [-0.672, 1.76], [-0.672, 1.835], [-0.50, 1.95], [0.55, 1.95], [0.672, 1.82], [0.672, 1.75]], 0.012, n), xf, 0.0064, R, e ? [] : [[0.72, 1.775, 0.007], [0.72, 1.83, 0.007], [-0.72, 1.785, 0.007], [-0.72, 1.84, 0.007], [0.4, 1.99, 0.006], [0.15, 1.99, 0.006], [-0.11, 1.99, 0.006], [-0.39, 1.99, 0.006]]), [0.55, 0.05, 0]);
  const lum = (z) => arrondi([[z - 0.005, 1.90], [z + 0.005, 1.90], [z + 0.005, 1.995], [z - 0.005, 1.995]], 0.0045, 3).reverse();
  part('39', tole('x', rect(-0.415, 1.86, -0.09, 1.998, 0.004), xf + 0.0056, 0.0045, R, e ? [] : [lum(-0.11), lum(-0.39)]), [0.7, -0.05, 0]);

  // ------------------------------------------------ 22 : panneau arrière
  const xp = XJ + 0.035, cr = (z0, z1, y0, y1, r = 0.02) => arrondi([[z0, y0], [z1, y0], [z1, y1], [z0, y1]], r, n).reverse();
  const ou = Array.from({ length: 16 }, (_, i) => cr(-0.36 + 0.505, 0.35, 1.262 + i * 0.024, 1.275 + i * 0.024, 0.006));
  part('22', fondre(tole('x', [[0.65, 1.10], [0.65, 1.80], [-0.57, 1.80], [-0.57, 1.10], [-0.50, 1.10], [-0.50, 1.22], [0.07, 1.22], [0.07, 1.10]].reverse(), xp, 0.0035, R, [cr(0.375, 0.475, 1.18, 1.72, 0.025), ...ou]),
    bloc(xp - 0.02, xp + 0.012, 1.797, 1.801, -0.57, 0.65, R), bloc(xp + 0.0015, xp + 0.02, 1.10, 1.797, 0.64, 0.644, R), bloc(xp + 0.0015, xp + 0.02, 1.10, 1.797, 0.485, 0.489, R), bloc(xp + 0.0015, xp + 0.02, 1.22, 1.797, 0.115, 0.119, R), bloc(xp + 0.0015, xp + 0.02, 1.10, 1.797, -0.57, -0.566, R), bloc(xp + 0.0015, xp + 0.02, 1.22, 1.224, -0.50, 0.07, R),
    tole('z', [[XJ + 0.004, 2.045], [XJ + 0.004, 1.955], [XJ + 0.01, 1.955], [XJ + 0.01, 2.039], [XJ + 0.06, 2.039], [XJ + 0.06, 2.045]], 0, 1.70, R), ...[0.327, 0.16].map((z) => bloc(xp + 0.002, xp + 0.006, 1.65, 1.71, z - 0.014, z + 0.014, R, 0.001)),
    e ? null : vis([[0.60, 0], [0.55, 0], [-0.55, 0], [-0.60, 0]].map(([z]) => [XJ + 0.01, 2.0, z]), 0.0127, { axis: 'x' }), e ? null : vis([0.327, 0.16].flatMap((z) => [[xp + 0.006, 1.665, z], [xp + 0.006, 1.695, z]]), 0.008, { axis: 'x' })), [-0.45, 0, 0]);

  // ------------------------------------------------ pattes : 8 (quatre charnières, deux têtes arrière, deux têtes avant), 25, 10, 4, 9
  const b12 = [], nx = [], cote = [1, -1];
  const u8 = (y, s) => { // patte en U ouverte : du poteau arrière vers la porte
    return fondre(tole('y', arrondi([[XP.ar + 0.03, s * 0.7545], [XP.ar + 0.03, s * 0.748], [XP.ar - 0.045, s * 0.748], [XP.ar - 0.045, s * 0.805, 0.03], [XP.ar - 0.02, s * 0.855, 0.02], [XP.ar + 0.03, s * 0.862], [XP.ar + 0.03, s * 0.868], [XP.ar - 0.03, s * 0.863, 0.03], [XP.ar - 0.053, s * 0.81, 0.03], [XP.ar - 0.053, s * 0.7545, 0.004]], 0, n), y, 0.10, R));
  };
  let i8 = 0;
  for (const s of cote) for (const y of [1.80, 1.23]) { part('8', u8(y, s), [0, 0, s * 0.3], { noLabel: i8++ > 0 }); for (const d of [-0.026, 0.026]) { b12.push(['51', [XP.ar - 0.02, y + d, s * 0.7545], [0, 0, s]], ['53', [XP.ar + 0.012, y + d, s * 0.866], [0, 0, s]]); } }
  const L = (x, y, z, sx) => fondre(bloc(x - 0.045, x + 0.045, y, y + 0.0095, z - 0.04, z + 0.04, R, 0.002), bloc(sx > 0 ? x + 0.036 : x - 0.045, sx > 0 ? x + 0.045 : x - 0.036, y, y + 0.10, z - 0.04, z + 0.04, R, 0.002));
  for (const s of cote) { part('8', L(XP.ar, YH.ar, s * ZPO, -1), [-0.05, 0.45, s * 0.05], { noLabel: true }); part('8', L(XP.av, YH.av, s * ZPO + s * 0.0, 1), [0.1, 0.45, s * 0.05], { noLabel: true }); }
  for (const s of cote) {
    b12.push(['54', [XP.ar + 0.02, YH.ar + 0.0095, s * 0.735], [0, 1, 0]], ['54', [XP.ar + 0.02, YH.ar + 0.0095, s * 0.685], [0, 1, 0]], ['53', [XP.ar - 0.045, 1.975, s * 0.73], [-1, 0, 0]], ['53', [XP.ar - 0.045, 1.975, s * 0.69], [-1, 0, 0]]);
    b12.push(['52', [XP.av + 0.012, YH.av + 0.0095, s * 0.735], [0, 1, 0]], ['52', [XP.av + 0.012, YH.av + 0.0095, s * 0.685], [0, 1, 0]], ['54', [XP.av + 0.0515, 2.005, s * 0.735], [1, 0, 0]], ['54', [XP.av + 0.0515, 2.005, s * 0.685], [1, 0, 0]]);
    nx.push([[XP.av + 0.036, 2.005, s * 0.735], [-1, 0, 0]], [[XP.av + 0.036, 2.005, s * 0.685], [-1, 0, 0]]);
    // embases
    for (const q of ['av', 'ar']) for (const z of [-0.036, 0.036]) b12.push(['51', [XP[q] + 0.057, YP[q] + 0.0127, s * ZPO + z], [0, 1, 0]]);
    b12.push(['51', [XP.ar - 0.043, YP.ar + 0.0127, s * (ZPO + 0.045)], [0, 1, 0]]);
    // façade
    b12.push(['51', [xf + 0.0032, s > 0 ? 1.775 : 1.785, s * 0.72], [1, 0, 0]], ['51', [xf + 0.0032, s > 0 ? 1.83 : 1.84, s * 0.72], [1, 0, 0]]);
  }
  // 25 : pattes en équerre des gâches de porte ; 10 gâches, 4 axes
  const g10 = () => fondre(tole('z', arrondi([[-0.03, -0.036], [0.012, -0.036], [0.045, -0.012, 0.012], [0.045, 0.012, 0.012], [0.012, 0.036], [-0.03, 0.036]], 0.005, n), 0, 0.0064, R)), g4 = () => fondre(cylE('z', -0.002, 0.038, 0.0064, 0.03, 0, 'steel', e ? 8 : 16), cylE('z', -0.0065, -0.0032, 0.009, 0.03, 0, 'steel', e ? 8 : 16));
  cote.forEach((s, i) => {
    part('25', fondre(tole('y', arrondi([[XP.av + 0.045, s * 0.725], [XP.av + 0.045, s * 0.795], [XP.av + 0.012, s * 0.818, 0.02], [XP.av - 0.03, s * 0.8185], [XP.av - 0.03, s * 0.8245], [XP.av + 0.02, s * 0.8245, 0.02], [XP.av + 0.0515, s * 0.80, 0.012], [XP.av + 0.0515, s * 0.725]], 0, n), 1.47, 0.09, R)), [0.15, 0, s * 0.25], { noLabel: i > 0 });
    for (const d of [-0.022, 0.022]) { b12.push(['50', [XP.av + 0.0515, 1.47 + d, s * 0.745], [1, 0, 0]], ['54', [XP.av - 0.005, 1.47 + d, s * 0.8245], [0, 0, s]]); nx.push([[XP.av - 0.005, 1.47 + d, s * 0.8185], [0, 0, -s]]); }
    const lat = T(G(), [XP.av + 0.015, 1.47, s * 0.8278], null), haut = [XP.av + 0.0545, 2.035, s * 0.71];
    const A = T(G(g10()), lat.position), B = T(G(g10()), haut, [0, PI / 2, PI / 2]);
    part('10', A, [0.2, 0, s * 0.35], { noLabel: i > 0 }); part('10', B, [0.3, 0.5, 0], { noLabel: true });
    part('4', T(G(g4()), lat.position, [0, 0, 0], [1, 1, s]), [0.2, 0, s * 0.42], { noLabel: i > 0 }); part('4', T(G(g4()), haut, [0, PI / 2, PI / 2]), [0.4, 0.5, 0], { noLabel: true });
    // 9 cornières réglables en tête des poteaux arrière
    part('9', fondre(bloc(XP.ar + 0.038, XP.ar + 0.105, 1.845, 1.8515, s * 0.665, s * 0.755, R, 0.002), tole('x', arrondi([[s * 0.665, 1.79], [s * 0.755, 1.79], [s * 0.755, 1.85], [s * 0.665, 1.85]], 0.004), XP.ar + 0.102, 0.0064, R, e ? [] : [[s * 0.685, 1.815, 0.007], [s * 0.735, 1.815, 0.007]])), [0.25, 0.1, 0], { noLabel: i > 0 });
    b12.push(['52', [XP.ar + 0.072, 1.8515, s * 0.69], [0, 1, 0]], ['52', [XP.ar + 0.072, 1.8515, s * 0.73], [0, 1, 0]], ['50', [XP.ar + 0.1052, 1.815, s * 0.685], [1, 0, 0]]);
  });
  // vérins à gaz : 3 du dessus, 5 des portes ; pivots 28 et 29 ; béquille 14, 15, 16 ; tringle 33, 34, 35
  cote.forEach((s, i) => {
    part('3', gaz(pose([-2.02, 2.035, s * 0.785], Mt), [XP.ar - 0.02, 1.925, s * 0.785], 0.0115, e), [0, 0.35, 0], { noLabel: i > 0 });
    part('5', gaz(pose([-2.22, 1.205, s * 0.872], Mp(s)), [XP.ar + 0.05, 1.15, s * 0.79], 0.0095, e), [0.05, -0.05, s * 0.4], { noLabel: i > 0 });
    if (!e) {
      part('28', fondre(bloc(XP.ar - 0.045, XP.ar + 0.035, YH.ar + 0.0095, YH.ar + 0.018, s * 0.745, s * 0.80, R, 0.002), cylE('y', YH.ar + 0.018, YH.ar + 0.025, 0.006, XP.ar - 0.02, s * 0.785, 'zinc', 12)), [0, 0.4, s * 0.05], { noLabel: i > 0 });
      part('29', fondre(bloc(XP.ar + 0.01, XP.ar + 0.0165, 1.11, 1.19, s * 0.7545, s * 0.80, R, 0.001), bloc(XP.ar + 0.0165, XP.ar + 0.065, 1.142, 1.147, s * 0.765, s * 0.80, R, 0.002), bloc(XP.ar + 0.0165, XP.ar + 0.065, 1.163, 1.168, s * 0.765, s * 0.80, R, 0.002)), [0.05, 0, s * 0.25], { noLabel: i > 0 });
      b12.push(['51', [XP.ar + 0.013, 1.13, s * 0.80], [0, 0, s]], ['51', [XP.ar + 0.013, 1.17, s * 0.80], [0, 0, s]]);
      const man = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0032, 10, 24, PI), mat('galva'));
      part('7', enveloppe(fondre(T(G(man), [-2.36, 1.31, s * 0.862], [0, 0, 0]), cylE('x', -2.377, -2.343, 0.0036, 1.311, s * 0.862, 'galva', 10), cylE('y', 1.287, 1.311, 0.0032, -2.371, s * 0.862, 'galva', 10), cylE('y', 1.287, 1.311, 0.0032, -2.349, s * 0.862, 'galva', 10)), Mp(s)), [0, 0, s * 0.35], { noLabel: i > 0 });
    }
  });
  part('14', fondre(bloc(-2.51, -2.40, 1.985, 1.992, -0.76, -0.655, R, 0.002), bloc(-2.51, -2.40, 1.90, 1.985, -0.662, -0.655, R, 0.002), tole('z', arrondi([[-2.49, 1.985], [-2.43, 1.985], [-2.445, 2.02, 0.01], [-2.475, 2.02, 0.01]], 0.002), -0.69, 0.006, R)), [0, 0.35, 0]);
  if (!e) {
    part('15', tole('z', arrondi([[-2.475, 1.995, 0.012], [-2.10, 2.005, 0.012], [-2.10, 2.032, 0.012], [-2.475, 2.022, 0.012]], 0, 6), -0.683, 0.005, R, [arrondi([[-2.44, 2.004], [-2.14, 2.012], [-2.14, 2.022], [-2.44, 2.014]], 0.004).reverse()]), [0, 0.45, 0]);
    part('16', fondre(tole('y', rect(-2.13, -0.80, -2.07, -0.69, 0.006), 2.0585, 0.005, R), cylE('z', -0.76, -0.672, 0.0064, -2.10, 2.018, 'zinc', 14), bloc(-2.105, -2.095, 2.02, 2.057, -0.73, -0.724, R)), [0, 0.55, 0]);
    part('33', S.tube([[-1.72, 2.022, -0.812], [-2.0, 2.018, -0.815], [-2.30, 1.96, -0.822], [-2.42, 1.90, -0.826], [-2.435, 1.885, -0.80], [-2.44, 1.88, -0.76]], 0.0064, R, { seg: 60, radial: 10, tension: 0.2 }), [0.1, 0.5, -0.15]);
    part('34', tole('z', arrondi([[-2.60, 1.13], [-2.535, 1.13], [-2.535, 1.165], [-2.575, 1.21, 0.01], [-2.60, 1.20]], 0.004), -0.803, 0.0064, R), [0.05, 0, -0.35]);
    part('35', S.ring(0.018, 0.0066, 0.003, 'zinc', { axis: 'z', pos: [-2.575, 1.165, -0.8085] }), [0.05, 0, -0.45]);
    b12.push(['55', [-2.49, 1.992, -0.74], [0, 1, 0]], ['55', [-2.42, 1.992, -0.74], [0, 1, 0]], ['51', [-2.46, 2.004, -0.679], [0, 0, 1]], ['51', [-2.10, 2.018, -0.70], [0, 0, 1]]);
    part('56', S.at(S.bolt(0.0095, 0.038, 'black', { head: 'flat', axis: 'z' }), [-1.72, 2.03, -0.848], [0, PI, 0]), [0.1, 0.55, -0.25]); part('66', T(S.nut(0.0143, 0.0055, 'zinc', { axis: 'z' }), [-1.72, 2.03, -0.806]), [0.1, 0.55, -0.05]);
    // joint de la porte droite : 12 contre-plaque, 13 caoutchouc, le long du bas
    const bande = (h0, h1) => [[x0 + 0.01, yb1 - h1], [-2.10, yb1 - h1], [-1.985, yb2 - h1], [XA - 0.01, yb2 - h1], [XA - 0.01, yb2 + h0], [-1.999, yb2 + h0], [-2.114, yb1 + h0], [x0 + 0.01, yb1 + h0]];
    part('13', enveloppe(tole('z', bande(0.026, 0.002), W - EP - 0.0375, 0.0032, 'rubber'), Mp(1)), [0, 0, 0.45]); part('12', enveloppe(tole('z', bande(0.024, -0.004), W - EP - 0.0405, 0.0026, R), Mp(1)), [0, 0, 0.38]);
  }

  // ------------------------------------------------ colonne de raccords de la porte droite (P244 « coupling install view »)
  const zr = 0.815, xr = -2.485, ro = 0.0165, prises = {};
  const xb = xr, coudeZ = (y, haut) => fondre(T(coude(ro, 0.036, [1, 0, 0]), [xb, y, zr], haut ? null : [PI, 0, 0]), cylE('x', xb + 0.036, xb + 0.062, ro * 1.05, y + (haut ? 0.036 : -0.036), zr, 'zinc', e ? 12 : 20)), man = (y) => fondre(cylE('y', y, y + 0.052, 0.0215, xb, zr, 'steel', e ? 14 : 28), bloc(xb - 0.006, xb + 0.006, y + 0.012, y + 0.04, zr + 0.018, zr + 0.052, R)),
    mam = (y) => fondre(T(S.nut(0.035, 0.012, 'zinc'), [xb, y, zr]), cylE('y', y - 0.012, y + 0.012, ro * 0.98, xb, zr, 'zinc', 14)), piv = (y) => fondre(T(S.nut(0.041, 0.022, 'zinc'), [xb, y + 0.012, zr]), cylE('y', y + 0.022, y + 0.056, 0.0205, xb, zr, 'zinc', e ? 14 : 26), T(S.nut(0.038, 0.016, 'zinc'), [xb, y + 0.063, zr]));
  let k42 = 0, kk = 0;
  for (const y of [1.80, 1.50]) {
    const f = kk++ > 0, d = [0.1, 0, 0.35], pe = (r, o, m) => part(r, enveloppe(o, Mp(1)), d, { noLabel: m });
    pe('42', coudeZ(y, true), k42++ > 0); pe('38', man(y - 0.056), f); pe('43', mam(y - 0.066), f); pe('6', piv(y - 0.148), f); pe('42', coudeZ(y - 0.15, false), true); k42++;
  }
  prises.radiateur_haut = prise(pose([xb + 0.062, 1.836, zr], Mp(1)), [1, 0, 0]); prises.pivot_haut = prise(pose([xb + 0.062, 1.614, zr], Mp(1)), [1, 0, 0]); prises.pivot_bas = prise(pose([xb + 0.062, 1.314, zr], Mp(1)), [1, 0, 0]);
  part('37', enveloppe(fondre(tuyau([[xb + 0.062, 1.536, zr], [xb + 0.115, 1.536, zr], [xb + 0.115, 1.345, zr]], 0.0127, R, { rc: 0.04, radial: e ? 8 : 16 }), T(S.nut(0.038, 0.02, 'zinc', { axis: 'x' }), [xb + 0.072, 1.536, zr]), T(S.nut(0.038, 0.024, 'zinc'), [xb + 0.115, 1.338, zr]), cylE('y', 1.318, 1.33, 0.0158, xb + 0.115, zr, 'zinc', 14)), Mp(1)), [0.2, 0, 0.35]);
  prises.tube_bas = prise(pose([xb + 0.115, 1.318, zr], Mp(1)), [0, -1, 0]);
  // côté poteau : 36 manchon sur platine, 43 mamelon, 41 coude à 45°
  const xk = XP.ar + 0.085, zk = 0.70;
  part('36', fondre(bloc(XP.ar + 0.0385, XP.ar + 0.0445, 1.44, 1.56, zk - 0.028, zk + 0.028, R, 0.002), cylE('y', 1.465, 1.525, 0.0215, xk, zk, 'steel', e ? 14 : 28), bloc(XP.ar + 0.0445, xk - 0.018, 1.48, 1.51, zk - 0.006, zk + 0.006, R)), [0.3, 0, 0.05]);
  part('43', fondre(T(S.nut(0.035, 0.012, 'zinc'), [xk, 1.533, zk]), cylE('y', 1.52, 1.568, ro * 0.98, xk, zk, 'zinc', 14)), [0.3, 0.1, 0.05], { noLabel: true });
  part('41', fondre(T(S.nut(0.038, 0.016, 'zinc'), [xk, 1.457, zk]), tuyau([[xk, 1.46, zk], [xk, 1.43, zk], [xk + 0.028, 1.402, zk]], ro, 'zinc', { rc: 0.02, radial: e ? 8 : 16 })), [0.3, -0.1, 0.05]);
  prises.poteau_haut = prise([xk, 1.568, zk], [0, 1, 0]); prises.poteau_bas = prise([xk + 0.028, 1.402, zk], [1, -1, 0]);

  // ------------------------------------------------ boulonnerie (quantités de la liste)
  if (e) { const v = vis(vj.map(([p]) => p), 0.0064, { rondelle: false, len: 0 }); part('45', v, [0, 1.1, 0]); part('51', fondre(vis(b12.filter((b) => b[2][1] === 1).map((b) => b[1]), 0.0127, { rondelle: false, len: 0 }))); return { view: { dir: [-1, 0.6, -0.9], prises } }; }
  const qte = { 50: 6, 51: 31, 52: 8, 53: 16, 54: 12, 55: 2 }, LG = { 50: 0.0254, 51: 0.032, 52: 0.038, 53: 0.0445, 54: 0.051, 55: 0.108 }, par = {}, tous = [];
  for (const [r, p, d] of b12) (par[r] ||= []).push([p, d]);
  // compléments : panneau arrière (51), pattes hautes et basses côté porte (53), cornières (50)
  const comp = { 51: [[XJ + 0.0365, 1.775, 0.62], [XJ + 0.0365, 1.13, 0.62], [XJ + 0.0365, 1.775, -0.545], [XJ + 0.0365, 1.13, -0.545], [XJ + 0.0365, 1.775, 0.09], [XJ + 0.0365, 1.45, 0.62], [XJ + 0.0365, 1.45, -0.545], [XJ + 0.0365, 1.24, 0.09], [XJ + 0.0365, 1.6, 0.62]].map((p) => [p, [1, 0, 0]]),
    53: [1.80, 1.23].flatMap((y) => cote.flatMap((s) => [-0.026, 0.026].map((d) => [[XP.ar - 0.0, y + d, s * 0.7545], [0, 0, s]]))), 50: cote.map((s) => [[XP.ar + 0.1052, 1.815, s * 0.735], [1, 0, 0]]), 52: [], 54: [], 55: [] };
  for (const r of ['50', '51', '52', '53', '54', '55']) {
    const l = [...(par[r] || []), ...comp[r]].slice(0, qte[r]); if (l.length !== qte[r]) throw new Error(`P240 vis ${r} : ${l.length} / ${qte[r]}`);
    lot(api, r, long(l, 0.0052), boulon(0.0127, LG[r], false), 0.14); tous.push(...l);
  }
  lot(api, '62', long(tous.slice(0, 74), 0.0022), rond(0.0127, 0.003, 0.86), 0.09);
  lot(api, '59', [...tous, ...nx.slice(0, 8), ...tous.slice(0, 5).map(([p, d]) => [V(p).addScaledVector(V(d), -0.022).toArray(), d.map((v) => -v)])].slice(0, 88), rond(0.0127, 0.0022), 0.05);
  const n14 = [...long(nx, 0.0022), ...comp[51].slice(0, 6).map(([p, d]) => [V(p).addScaledVector(V(d), -0.0037).toArray(), d.map((v) => -v)])];
  lot(api, '65', n14.slice(0, 14), ecr(0.0127), 0.1);
  lot(api, '67', [[[-2.46, 2.004, -0.694], [0, 0, -1]], [[-2.10, 2.018, -0.772], [0, 0, -1]]], ecr(0.0127, 0.0135), 0.1);
  // 1/4 po : joint de porte (44 ×13), feuillard (45 ×12), manchons (46 ×4), axes des vérins (47 ×4)
  const zj = W - EP - 0.0418, h44 = [...[-2.63, -2.50, -2.37, -2.24, -2.13].map((x) => [x, yb1 + 0.012]), [-2.055, 1.198], ...[-1.95, -1.83, -1.71, -1.59, -1.47, -1.35, -1.23].map((x) => [x, yb2 + 0.012])].map(([x, y]) => [pose([x, y, zj], Mp(1)), on ? V([0, 0, -1]).transformDirection(Mp(1)).toArray() : [0, 0, -1]]);
  lot(api, '44', long(h44, 0.0017), boulon(0.0064, 0.0127, false), 0.12); lot(api, '45', long(vj, 0.0017), boulon(0.0064, 0.019, false), [0, 1.3, 0]);
  const h46 = [1.80, 1.50].flatMap((y) => [-0.04, -0.02].map((d) => [pose([xb - 0.0, y - 0.002 + d, 0.8695], Mp(1)), on ? V([0, 0, -1]).transformDirection(Mp(1)).toArray() : [0, 0, -1]]));
  lot(api, '46', long(h46, 0.0017), boulon(0.0064, 0.0254, false), 0.1); lot(api, '60', [...h44, ...vj, ...h46], rond(0.0064, 0.0017, 0.9), 0.07);
  const h47 = cote.flatMap((s) => [[[XP.ar + 0.05, 1.168, s * 0.785], [0, 1, 0]], [pose([-2.22, 1.222, s * 0.872], Mp(s)), [0, 1, 0]]]), bas = h47.map(([p], i) => [[p[0], p[1] - (i % 2 ? 0.034 : 0.026), p[2]], [0, -1, 0]]);
  lot(api, '47', long(h47, 0.0012), boulon(0.0064, 0.038, false), 0.08); lot(api, '57', [...h47, ...bas], rond(0.0064, 0.0012), 0.05); lot(api, '63', long(bas, 0.0012), ecr(0.0064), 0.08);
  // 3/8 po : platine d'admission (goujons, 64, 61, 58), support de boîte (49), platine 36 (48)
  const h40 = ha.map(([a, b]) => [pose([ho.x + a, yt(ho.x + a) + 0.0037, ho.z + b], Mt), on ? V([0, 1, 0]).transformDirection(Mt).toArray() : [0, 1, 0]]), h49 = [-0.11, -0.39].map((z) => [[xf + 0.0079, 1.985, z], [1, 0, 0]]), h48 = [1.455, 1.545].map((y) => [[XP.ar + 0.0445, y, zk], [1, 0, 0]]), a49 = [-0.11, -0.39].map((z) => [[xf - 0.0032, 1.985, z], [-1, 0, 0]]);
  lot(api, '49', long(h49, 0.004), boulon(0.0095, 0.032, false), 0.2); lot(api, '48', long(h48, 0.0024), boulon(0.0095, 0.019, false), 0.12); lot(api, '58', [...h40, ...h49, ...a49], rond(0.0095, 0.0016), [0, 1.08, 0]); lot(api, '61', [...long(h40, 0.0016), ...h48, ...long(a49, 0.0016)], rond(0.0095, 0.0024, 0.88), [0, 1.13, 0]);
  lot(api, '64', [...long(h40, 0.004), ...long(a49, 0.004)], ecr(0.0095), [0, 1.18, 0]);
  return { view: { dir: [-1, 0.6, -0.9], prises } };
}
