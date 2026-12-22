// P205 à P211 : échappement 3 po, épurateur catalytique, et couvertures isolantes Firwin (pages 180 à 186).
import { C, S, G, T, V, PI, tx, ty, tz, bloc, conge, fondre, tourne, pliage, arc, imprime, sous, soud, enrouler } from '../commun.js';
import { visH, rond, ecrou, serie, tube, dresse, manchon, chemin, bruit, froisse, toile } from './base.js';
import { patte } from './refroid.js';

const r = 0.0381, Y = 1.83, Z1 = -0.283, Z2 = -0.412, XC = -1.1, ZP = -0.7;
export const P205 = (api) => { api.part('1', sous(api, 'P207'), [0, 0, 0]); return { view: { dir: [0.8, 0.6, -1] } }; };
export const P209 = (api) => { api.part('1', sous(api, 'P211'), [0, 0, 0]); return { view: { dir: [0.8, 0.6, -1] } }; };

/** Collier plat « lap joint » : manchon fendu, deux oreilles hautes, deux vis traversantes. d : axe. */
function joint(p, d) {
  const t = (a, b) => S.box(a, b, 0.003, 'galva');
  const g = G(S.lathe([[r, -0.022], [r + 0.0032, -0.022], [r + 0.0045, -0.008], [r + 0.0032, 0], [r + 0.0032, 0.022], [r, 0.022]], 'galva', { axis: 'z', seg: 30 }),
    ...[-1, 1].map((s) => T(G(t(0.044, 0.03)), [s * 0.0065, 0.049, 0], [0, PI / 2, 0])), ...[-0.012, 0.012].map((z) => T(visH([0, 0, 0], [1, 0, 0], 0.0079, 0.032), [0.0085, 0.052, z])), ...[-0.012, 0.012].map((z) => T(ecrou([0, 0, 0], [-1, 0, 0], 0.0079), [-0.0085, 0.052, z])));
  const o = fondre(g); o.position.set(...p); o.rotation.y = Math.atan2(d[0], d[2]); return G(o);
}

export function P207(api) {
  const { part } = api, I = 'galva';
  part('9', fondre(tube([[-1.83, 1.7155, Z1], [-1.83, Y, Z1], [-1.665, Y, Z1], [-1.235, Y, Z2], [XC, Y, Z2], [XC, Y, -0.452]], r, I, { rc: 0.07, radial: 24, bords: [false, false] }), T(tourne([[r, 0], [0.052, 0], [0.052, 0.008], [r, 0.008]], I, 'y', undefined, 30), [-1.83, 1.7155, Z1]), soudR([-1.83, 1.725, Z1], [0, 1, 0]), soudR([-1.665, Y, Z1], [1, 0, -0.1])), [0, 0.15, 0.1]);
  // Tuyau souple à soufflets : manchettes lisses et ondes aux deux bouts.
  const pr = [[0.0375, -0.62], [0.0405, -0.62], [0.0405, -0.592]]; const onde = (z0, n) => { for (let i = 0; i < n; i++) pr.push([0.045, z0 + i * 0.0075 + 0.0025], [0.041, z0 + i * 0.0075 + 0.0062]); };
  onde(-0.59, 4); pr.push([0.043, -0.556], [0.043, -0.516]); onde(-0.514, 5); pr.push([0.0405, -0.472], [0.0405, -0.45], [0.0375, -0.45]);
  part('2', T(tourne(pr, 'steel', 'z', undefined, 30), [XC, Y, 0]), [0, 0, 0.02]);
  part('10', tube([[XC, Y, -0.618], [XC, Y, ZP], [-0.998, Y, ZP]], r, I, { rc: 0.066, radial: 24, bords: [false, false] }), [-0.05, 0, -0.12]);
  // Épurateur : deux cônes, virole à bourrelets, plaque du fabricant du dessin, prise de mesure.
  const ep = fondre(T(tourne([[0.034, -1.005], [0.0385, -1.005], [0.0385, -0.972], [0.06, -0.965], [0.108, -0.93], [0.1125, -0.924], [0.1125, -0.918], [0.108, -0.914], [0.108, -0.766], [0.1125, -0.762], [0.1125, -0.756], [0.108, -0.75], [0.06, -0.715], [0.0385, -0.708], [0.0385, -0.675], [0.034, -0.675]], 'steel', 'x', undefined, 48), [0, Y, ZP]),
    dresse(S.lathe([[0, 0], [0.009, 0], [0.009, 0.02], [0.006, 0.022], [0, 0.022]], 'steel', { seg: 12 }), 'steel', [-0.95, Y + 0.06, ZP - 0.07], [-0.4, 0.5, -0.7]));
  const pl = T(enrouler(imprime('nett', 0.075, 0.09, (c, W, H) => { c.fillStyle = '#1a1b1d'; c.textAlign = 'center'; c.font = `900 ${H * 0.3}px Arial Black, Arial`; c.fillText('NETT', W / 2, H * 0.36, W * 0.9); c.font = `700 ${H * 0.13}px Arial`; c.fillText('TECHNOLOGIES', W / 2, H * 0.55, W * 0.86); c.strokeStyle = '#1a1b1d'; c.lineWidth = 4; for (let i = 0; i < 3; i++) c.strokeRect(W * 0.12, H * (0.63 + i * 0.1), W * 0.76, H * 0.08); }, { fond: '#c9cbca' }), 0.1088, 'x'), [-0.84, Y, ZP - 0.1088], [0, PI, 0]);
  ep.add(pl); part('1', ep, [0, 0, 0]);
  // Colliers d'épurateur (7) en oméga, plaques 5 et 6, visserie 3/8.
  const Rz = 0.114;
  serie(api, '7', [-0.9, -0.78].map((x) => { const l = [[ZP - 0.158, Y - 0.1215], [ZP - 0.124, Y - 0.1215], ...arc(ZP, Y, Rz + 0.003, 207, -27, 22), [ZP + 0.124, Y - 0.1215], [ZP + 0.158, Y - 0.1215]]; return T(tx(ruban(l, 0.0055), 0.03, C.noir), [x, 0, 0]); }), [0, 0.16, 0]);
  part('5', fondre(ty(conge([[-0.99, -0.859], [-0.69, -0.859], [-0.69, -0.541], [-0.99, -0.541]], 0.014), 0.008, C.noir, { y: 1.7, trous: [[-0.84, -0.7, 0.03]] }), ...[-0.9, -0.78].map((x) => T(tx([...arc(ZP, Y, 0.1125, 238, 302, 10), [ZP + 0.05, 1.704], [ZP - 0.05, 1.704]], 0.03, C.noir), [x, 0, 0]))), [0, -0.12, 0]);
  part('6', fondre(T(tz(pliage([[-0.89, 1.692], [-0.812, 1.692], [-0.788, 1.622], [-0.71, 1.622]], 0.008, 0.012), 0.318, C.noir), [0, 0, ZP])), [0, -0.24, 0]);
  const b7 = [-0.9, -0.78].flatMap((x) => [-0.139, 0.139].map((d) => [x, ZP + d, Y - 0.1185, 1.696])), b6 = [[-0.86, 1.704, 1.688], [-0.74, 1.626, 1.618]].flatMap(([x, y, yb]) => [-0.12, 0.12].map((d) => [x, ZP + d, y, yb])), v = [...b7, ...b6], ec = (i) => (i < 4 ? 0.2 : i < 6 ? -0.05 : -0.18);
  serie(api, '13', v.flatMap(([x, z, y, yb]) => [rond([x, y, z], [0, 1, 0], 0.0102, 0.002, 0.0052), rond([x, yb, z], [0, -1, 0], 0.0102, 0.002, 0.0052)]), (i) => [0, ec(i >> 1) + (i % 2 ? -0.24 : 0), 0]);
  serie(api, '11', v.map(([x, z, y]) => visH([x, y + 0.002, z], [0, 1, 0], 0.0095, 0.038)), (i) => [0, ec(i) + 0.04, 0]);
  serie(api, '12', v.map(([x, z, , yb]) => ecrou([x, yb - 0.002, z], [0, -1, 0], 0.0095)), (i) => [0, ec(i) - 0.28, 0]);
  // Coude de sortie dressé et clapet de pluie.
  part('8', tube([[-0.682, Y, ZP], [-0.555, Y, ZP], [-0.555, 1.985, ZP]], r, I, { rc: 0.075, radial: 24, bords: [false, false] }), [0.1, 0, 0]);
  const cl = conge([[-0.02, -0.014], [0.062, -0.026], [0.072, -0.02], [0.072, 0.02], [0.062, 0.026], [-0.02, 0.014]], 0.004);
  part('4', fondre(T(tourne([[0.0385, 1.945], [0.0412, 1.945], [0.0412, 1.988], [0.044, 1.992], [0.044, 1.996], [0.0385, 1.996]], 'galva', 'y', undefined, 30), [-0.555, 0, ZP]), T(tourne([[0, 0], [0.045, 0], [0.045, 0.003], [0, 0.005]], 'galva', 'y', undefined, 30), [-0.555, 1.9965, ZP]), T(ty(cl, 0.004, 'galva'), [-0.595, 2.004, ZP], [0, 0, 2.2]), T(S.cyl(0.004, 0.05, 'galva', { axis: 'z', seg: 10 }), [-0.597, 2.0, ZP]), T(visH([0, 0, 0], [0, 0, -1], 0.008, 0.02), [-0.555, 1.962, ZP - 0.0415])), [0.1, 0.12, 0]);
  serie(api, '3', [joint([XC, Y, -0.45], [0, 0, 1]), joint([XC, Y, -0.62], [0, 0, 1]), joint([-1.0, Y, ZP], [1, 0, 0]), joint([-0.68, Y, ZP], [1, 0, 0])], (i) => [i > 2 ? 0.05 : 0, 0.1, 0]);
  // Étrier en U et patte de suspension vers le toit.
  const X = -1.3, zx = Z1 + ((X + 1.665) / 0.43) * (Z2 - Z1);
  part('15', fondre(T(tx(ruban(arc(zx, Y, r + 0.0042, 205, -25, 18), 0.0075), 0.008, 'zinc'), [X, 0, 0]), T(tx(conge([[zx - 0.055, Y - 0.02], [zx - 0.043, Y - 0.02], ...arc(zx, Y, r + 0.001, 214, 326, 8), [zx + 0.043, Y - 0.02], [zx + 0.055, Y - 0.02], [zx + 0.05, Y - 0.045], [zx - 0.05, Y - 0.045]], 0), 0.02, 'zinc'), [X, 0, 0]), ...[-1, 1].flatMap((s) => [T(S.cyl(0.004, 0.06, 'zinc', { seg: 10 }), [X, Y - 0.035, zx + s * 0.0425]), ecrou([X, Y - 0.045, zx + s * 0.0425], [0, -1, 0], 0.0079)])), [0, 0.02, 0.06]);
  part('14', patte([X, Y + 0.044, zx], [X + 0.012, Y + 0.05, zx + 0.004], [X + 0.012, 1.978, zx + 0.022], 3, 'galva'), [0, 0.16, 0.06]);
  return { view: { dir: [0.8, 0.6, -1] } };
}
const soudR = (p, d) => dresse(S.lathe([[r - 0.001, -0.004], [r + 0.0018, 0], [r - 0.001, 0.004]], 'galva', { seg: 26 }), 'galva', p, d);
/** Contour fermé d'un ruban d'épaisseur e le long d'une ligne. */
function ruban(l, e) {
  const a = [], b = [];
  l.forEach((p, i) => { const q = l[Math.max(0, i - 1)], s = l[Math.min(l.length - 1, i + 1)], L = Math.hypot(s[0] - q[0], s[1] - q[1]), n = [(-(s[1] - q[1]) / L) * (e / 2), ((s[0] - q[0]) / L) * (e / 2)]; a.push([p[0] + n[0], p[1] + n[1]]); b.push([p[0] - n[0], p[1] - n[1]]); });
  return [...a, ...b.reverse()];
}

/** Couverture matelassée : toile métallisée un peu plissée, couture longitudinale et liens de fil d'inox. */
function couverture(pts, R, rc, { liens = 0, k = 1, trou = 0 } = {}) {
  const l = chemin(pts, rc, 0.0115);
  let L = 0; for (let i = 1; i < l.length; i++) L += l[i].distanceTo(l[i - 1]);
  const o = [manchon(l, (s, a) => { const bord = Math.min(1, Math.min(s, L - s) / 0.012), w = Math.exp(-(((a - 3.6) / 0.13) ** 2)); return R - 0.0065 * (1 - bord) + 0.0054 * froisse(s, a, k) * bord + 0.005 * w * bord; }, toile(), { radial: 26 })];
  for (let i = 0; i < liens; i++) { const j = Math.round((l.length - 1) * ((i + 0.6) / (liens + 0.2))), d = l[Math.min(l.length - 1, j + 1)].clone().sub(l[Math.max(0, j - 1)]).normalize(); o.push(dresse(S.lathe([[R - 0.0012, -0.0011], [R + 0.0016, 0], [R - 0.0012, 0.0011]], 'steel', { seg: 28 }), 'steel', l[j], d)); }
  if (trou) for (const [q, d] of [[l[0], l[0].clone().sub(l[1]).normalize()]].concat([[l[l.length - 1], l[l.length - 1].clone().sub(l[l.length - 2]).normalize()]]).filter((_, i) => trou === i + 1)) o.push(dresse(S.lathe([[0, 0], [0.041, 0], [0.043, 0.0012], [0, 0.0012]], 'black', { seg: 24 }), 'rubber', q, d));
  // La toile garde ses coordonnées de relief : elle reste hors de la fusion.
  const [toileFroissee, ...reste] = o; return reste.length ? G(toileFroissee, fondre(...reste)) : G(toileFroissee);
}
export function P211(api) {
  const { part } = api, R = 0.0565, bande = (p, d, Rb, w = 0.085) => dresse(S.lathe([[Rb - 0.006, -w / 2], [Rb, -w / 2 + 0.003], [Rb + 0.0015, 0], [Rb, w / 2 - 0.003], [Rb - 0.006, w / 2]], 'plastic', { seg: 32 }), 'plastic', p, d);
  part('1', couverture([[-1.83, 1.734, Z1], [-1.83, Y, Z1], [-1.672, Y, Z1]], R, 0.075, { liens: 2, trou: 1 }), [-0.12, 0, 0.1]);
  part('2', couverture([[-1.675, Y, Z1], [-1.665, Y, Z1], [-1.235, Y, Z2], [-1.215, Y, Z2]], R, 0.07, { liens: 4, k: 1.3 }), [0, 0.12, 0.08]);
  serie(api, '3', [couverture([[-1.22, Y, Z2], [XC, Y, Z2], [XC, Y, -0.452]], R, 0.06, { liens: 1, k: 0.8 }), couverture([[XC, Y, -0.625], [XC, Y, ZP], [-1.0, Y, ZP]], R, 0.066, { liens: 1, k: 1.7 })], (i) => (i ? [-0.06, 0, -0.14] : [0.05, 0.1, 0]));
  part('4', couverture([[XC, Y, -0.45], [XC, Y, -0.62]], R + 0.001, 0.05, { liens: 2, k: 1.1 }), [0.1, 0, 0]);
  // Épurateur : deux cônes cousus sur une virole.
  const l = chemin([[-0.985, Y, ZP], [-0.695, Y, ZP]], 0.05, 0.0105), f = (s) => (s < 0.066 ? 0.066 + (s / 0.066) * 0.063 : s > 0.224 ? 0.066 + ((0.29 - s) / 0.066) * 0.063 : 0.129);
  part('5', G(manchon(l, (s, a) => f(s) + 0.006 * froisse(s, a, 0.9), toile(), { radial: 38 }), ...[0.068, 0.222].map((s) => dresse(S.lathe([[0.1285, -0.005], [0.1325, 0], [0.1285, 0.005]], 'steel', { seg: 36 }), 'steel', [-0.985 + s, Y, ZP], [1, 0, 0]))), [0, 0.02, -0.05]);
  part('6', couverture([[-0.655, Y, ZP], [-0.555, Y, ZP], [-0.555, 1.935, ZP]], R, 0.075, { liens: 2, k: 1.5, trou: 2 }), [0.12, 0, 0]);
  serie(api, '7', [bande([XC, Y, -0.45], [0, 0, 1], 0.065), bande([XC, Y, -0.622], [0, 0, 1], 0.065), bande([-1.0, Y, ZP], [1, 0, 0], 0.066), bande([-0.68, Y, ZP], [1, 0, 0], 0.066)], (i) => [i > 2 ? 0.06 : 0, 0.18, 0]);
  return { view: { dir: [0.8, 0.6, -1] } };
}
void bloc; void soud; void V;
