// P136 : cadre du carrousel : deux tambours soudés, trois montants, poteau des colliers, couvercles à moyeu, portillons, colliers du stinger.
import { S, G, T, V, PI, K, poseur, mur, arc, rad, ty, tz, tx, bague, disque, hss, soud, ori, ecrou, rondelle } from './base.js';
import { conge, bloc, pliage, rect } from '../outils.js';
const R = 'rougeMRI';
/** Montants : [repère, x, z, largeur X, largeur Z]. */
export const POTEAUX = { 4: [0.331, -0.172, 0.083, 0.067], 2: [-0.348, -0.268, 0.05, 0.084], 3: [-0.37, 0.215, 0.053, 0.075], 7: [-0.485, 0.005, 0.048, 0.085] };
export const TROUS = { x: [-0.502, -0.325], y: [[0.283, 0.238, -0.04, -0.083], [2.107, 2.062, 1.785, 1.74]] };
const GOND = [-101, -59], OUV = [6, 60];
/** Contour de la plaque principale (x, z) : tambour, coin des montants 4 et 2, poteau 7, berceau du stinger, plaque de fixation. */
const plaque = (e) => { const [sx, sz] = K.stinger, n = e ? 6 : 14; return conge([
  ...arc(0, 0, 0.352, 62, 8, n), [0.352, -0.115], [0.385, -0.135, 0.012], [0.385, -0.225, 0.015], [0.3, -0.24, 0.02], ...arc(0, 0, 0.345, -52, -118, n), [-0.31, -0.33, 0.02], [-0.395, -0.33, 0.015], [-0.405, -0.13, 0.03], [-0.462, -0.052, 0.02], [-0.525, -0.052, 0.012], [-0.525, 0.062, 0.012],
  [-0.505, 0.105, 0.02], ...arc(sx, sz, 0.055, 275, 85, n).map((q) => q), [-0.525, 0.275], [-0.525, 0.372], [-0.302, 0.372], [-0.302, 0.31, 0.02], [-0.235, 0.262, 0.05], ...arc(0, 0, 0.32, 125, 62, n)], 0, e ? 2 : 5); };
/** Contour de la cuve d'entraînement : tangente commune du barillet (R 0,25) et du moteur (R 0,142). */
export function cuve(d = 0, e = false) {
  const [mx, mz] = K.moteur, r1 = 0.25 + d, r2 = 0.142 + d, L = Math.hypot(mx, mz), a = Math.atan2(mz, mx), b = Math.acos((r1 - r2) / L), n = e ? 10 : 30, g = (x) => (x * 180) / PI;
  return [...arc(0, 0, r1, g(a + b), g(a - b) + 360, n * 2), ...arc(mx, mz, r2, g(a - b), g(a + b), n)];
}
const PCV = (n, d) => { const c = cuve(d), l = [0]; for (let i = 1; i <= c.length; i++) l.push(l[i - 1] + Math.hypot(c[i % c.length][0] - c[i - 1][0], c[i % c.length][1] - c[i - 1][1])); return Array.from({ length: n }, (_, k) => { const s = ((k + 0.5) / n) * l.at(-1); let i = 1; while (l[i] < s) i++; const t = (s - l[i - 1]) / (l[i] - l[i - 1]), A = c[i - 1], B = c[i % c.length]; return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]; }); };

/** Cadre soudé du bas (s = 1) ou du haut (s = −1, tambour sous la plaque) ; bâti avec sa plaque sur y = 0 … 0,0167, puis retourné. */
function cadre(e, haut) {
  const o = [], s = haut ? -1 : 1, y = (v) => (haut ? K.yh - v : v), H = [K.ep, K.ep + K.jupe + 0.007], b2 = (a, b) => [Math.min(y(a), y(b)), Math.max(y(a), y(b))];
  const m = (r, a0, a1, h0, h1) => { const [p, q] = b2(h0, h1); o.push(mur(r, 0.0064, a0, a1, p, q, R, e)); };
  const bl = (x0, x1, a, b, z0, z1, r = 0.002) => { const [p, q] = b2(a, b); o.push(bloc(x0, x1, p, q, z0, z1, R, e ? 0 : r)); };
  const trg = haut ? [[...arc(0, 0, 0.055, 0, 360, e ? 12 : 30).slice(0, -1)]] : [[...arc(0, 0, 0.055, 0, 360, e ? 12 : 30).slice(0, -1)], conge([[-0.27, -0.09], [-0.19, -0.2], [-0.21, -0.23], [-0.33, -0.12]].map((q) => [...q, 0.015]), 0, 4)];
  o.push(ty(plaque(e), K.ep, R, { y: y(K.ep / 2), trous: trg, bevel: 0.001 }));
  // tambour extérieur : ouvert devant (prise des tiges), portillon côté gauche, fenêtres côté mât
  const W = [[60, 74, 0], [74, 98, 1], [98, 111, 0], [111, 136, 2], [136, 205, 0], [205, 232, 1], [232, 360 + GOND[0], 0], [GOND[1], OUV[0], 0]];
  for (const [a0, a1, w] of W) { if (!w) m(K.Re, a0, a1, ...H); else if (w === 1) m(K.Re, a0, a1, 0.137, H[1]); else { m(K.Re, a0, a1, 0.137, 0.15); m(K.Re, a0, a1, H[1] - 0.012, H[1]); } }
  // tambour intérieur, percé de trois fenêtres
  for (const [a0, a1, w] of [[40, 80, 0], [80, 110, 1], [110, 200, 0], [200, 235, 1], [235, 320, 0], [320, 345, 1], [345, 400, 0]]) m(K.Ri, a0, a1, w ? 0.14 : H[0], H[1]);
  // moyeu de la bague de l'axe
  { const [p, q] = b2(haut ? 0 : 0.0167, haut ? 0.062 : 0.085); o.push(bague(0.052, 0.0405, p, q, R, 'y', [0, 0, 0], e ? 16 : 40)); }
  // joues de l'ouverture et gâche du déflecteur
  for (const a of OUV) { const c = Math.cos(rad(a)), z = Math.sin(rad(a)), w = [[0.292, 0], [0.335, 0]].map(([r]) => [r * c, r * z]); const [p, q] = b2(H[0], 0.16); o.push(hss([(w[0][0] + w[1][0]) / 2, p, (w[0][1] + w[1][1]) / 2], [(w[0][0] + w[1][0]) / 2, q, (w[0][1] + w[1][1]) / 2], 0.0127, 0.043, R, { r: 0.001, haut: [c, 0, z] })); }
  // patte d'équerre du capteur : voile percé et semelle à deux trous
  { const [p, q] = b2(H[0], 0.15), yy = (p + q) / 2; o.push(tz([[0.222, p], [0.285, p], [0.285, q], [0.222, q]], 0.0095, R, { z: 0.246, trous: e ? [] : [[0.253, yy, 0.013]] }), bloc(0.222, 0.285, y(0.15) - 0.005, y(0.15) + 0.005, 0.19, 0.25, R, e ? 0 : 0.002)); }
  // plaque de fixation au mât, goussets, butée de calage
  const py = haut ? [1.715, 2.13] : [-0.107, 0.307], yt = TROUS.y[haut ? 1 : 0];
  o.push(tz(conge([[-0.527, py[0]], [-0.3, py[0]], [-0.3, py[1]], [-0.527, py[1]]].map((q) => [...q, 0.012]), 0, e ? 2 : 5), 0.019, R, { z: K.face - 0.0095, trous: e ? [] : TROUS.x.flatMap((x) => yt.map((v) => [x, v, 0.0105])), bevel: 0.001 }));
  for (const x of [-0.455, -0.372]) { const g = (a, b) => tx([[0.371, y(a)], [0.371, y(b)], [0.36, y(b)], [0.29, y(a)]], 0.0127, R, { x }); o.push(g(0, -0.09), g(K.ep, 0.11)); }
  bl(-0.43, -0.395, 0.29, 0.345, 0.35, 0.371); bl(-0.43, -0.395, 0.318, 0.345, 0.371, 0.43);
  // plaque intermédiaire et berceau du stinger : demi-coquille devant le tube
  const [sx, sz] = K.stinger, dc = (a, b, r0, r1) => { const [p, q] = b2(a, b); return ty([...arc(sx, sz, r1, -86, 86, e ? 8 : 20), ...arc(sx, sz, r0, 86, -86, e ? 8 : 20)], q - p, R, { y: (p + q) / 2 }); };
  o.push(dc(0.064, 0.19, 0.0525, 0.062), dc(0.005, 0.065, 0.0525, 0.083), dc(0.19, 0.2, 0.0525, 0.09));
  for (const k of [-1, 1]) bl(sx - 0.002, sx + 0.045, 0.005, 0.065, sz + k * 0.055, sz + k * 0.094);
  { const [p, q] = b2(0.19, 0.2); o.push(ty([[-0.45, 0.13], [-0.302, 0.17], [-0.302, 0.372], [-0.525, 0.372], [-0.525, 0.3], [-0.44, 0.29]], q - p, R, { y: (p + q) / 2 })); }
  { const [p, q] = b2(H[0], 0.19); o.push(tx([[0.25, p], [0.372, p], [0.372, q], [0.25, q]], 0.0095, R, { x: -0.31 }), tz([[-0.44, p], [-0.31, p], [-0.31, q], [-0.44, q]], 0.0095, R, { z: 0.135 })); }
  // équerres des montants : platine derrière chaque montant, voile et gousset vers le tambour
  const pl = (x, z, w, h = 0.235) => { const [p, q] = b2(H[0], h); o.push(tx([[z - w / 2, p], [z + w / 2, p], [z + w / 2, q], [z - w / 2, q]], 0.0095, R, { x })); };
  pl(0.331 - 0.0465, -0.172, 0.07); pl(-0.348 + 0.03, -0.262, 0.13); pl(-0.485 + 0.029, 0.005, 0.12);
  { const [p, q] = b2(H[0], 0.24); o.push(tz([[-0.45, p], [-0.27, p], [-0.27, q], [-0.45, q]], 0.0095, R, { z: -0.055, trous: e ? [] : [rect(-0.42, Math.min(p, q) + 0.06, -0.32, Math.max(p, q) - 0.06, 0.012)] })); }
  { const [p, q] = b2(0.17, 0.18); o.push(ty([[-0.318, -0.325], [-0.318, -0.14], [-0.262, -0.146], [-0.09, -0.29], [-0.03, -0.302], [-0.2, -0.325]], q - p, R, { y: (p + q) / 2 })); }
  { const [p, q] = b2(H[0], 0.18); o.push(tz([[-0.318, p], [-0.16, p], [-0.16, q], [-0.318, q]], 0.0095, R, { z: -0.322 })); }
  // bossages des vis de portillon
  for (const a of GOND) { const [p, q] = b2(K.ep, 0.052), k = a < -80 ? a - 3.5 : a + 3.5; o.push(bague(0.0215, 0.0102, p, q, R, 'y', [Math.cos(rad(k)) * 0.322, 0, Math.sin(rad(k)) * 0.322], e ? 12 : 28)); }
  // butée du bras : bloc taraudé et gousset, au coin du montant 4
  { const [p, q] = b2(0, haut ? -0.17 : -0.085), z1 = K.butee[1], z0 = z1 - 0.035; o.push(ty([[0.312, z0], [0.375, z0], [0.375, z1], [0.312, z1]], q - p, R, { y: (p + q) / 2 }), tx([[z0, y(0)], [z0 - 0.068, y(0)], [z0 - 0.068, y(-0.02)], [z0, y(haut ? -0.15 : -0.075)]], 0.0127, R, { x: 0.3185 })); }
  // support de la glissière du bras : couronne relevée
  if (haut) o.push(ty([...arc(0, 0, 0.345, -6, 63, e ? 8 : 24), ...arc(0, 0, 0.29, 63, -6, e ? 8 : 24)], 0.0127, R, { y: 2.0805 }), mur(0.31, 0.0095, 40, 63, K.yh, 2.075, R, e), mur(0.31, 0.0095, -6, 10, K.yh, 2.075, R, e));
  // cuve d'entraînement : paroi et feuillure du joint
  if (haut) { const c = cuve(0, e), i = cuve(-0.0127, e).reverse(); o.push(ty(c, 0.061, R, { y: K.yh + 0.0305, trous: [i] })); if (!e) o.push(soud([...c, c[0]].map(([a, b]) => [a * 1.006, K.yh + 0.002, b * 1.006]), 0.007, R)); }
  if (!e) {
    o.push(soud(arc(0, 0, K.Re + 0.001, 60, 74, 6).map(([a, b]) => [a, y(K.ep + 0.002), b]), 0.007, R), soud(arc(0, 0, K.Re + 0.001, 136, 205, 18).map(([a, b]) => [a, y(K.ep + 0.002), b]), 0.007, R), soud(arc(0, 0, K.Ri + 0.001, 110, 200, 18).map(([a, b]) => [a, y(K.ep + 0.002), b]), 0.007, R));
    o.push(soud([[-0.52, y(-0.002), 0.369], [-0.306, y(-0.002), 0.369]], 0.008, R), soud([[-0.52, y(K.ep + 0.002), 0.369], [-0.306, y(K.ep + 0.002), 0.369]], 0.008, R));
  }
  void s; return o;
}
/** Tourillon à méplat et collerette du couvercle : base y0, sens s. */
const tourillon = (y0, s, e) => { const n = e ? 18 : 44, a = (v) => y0 + s * v, d = (r, u, v) => disque(r, Math.min(a(u), a(v)), Math.max(a(u), a(v)), R, 'y', [0, 0, 0], n); return [d(0.075, 0, 0.0095), T(S.cyl(0.0382, 0.079, 'steel', { seg: n }), [0, a(0.0455), 0]), bloc(-0.0185, 0.0185, Math.min(a(0.084), a(0.092)), Math.max(a(0.084), a(0.092)), -0.0335, 0.0335, 'steel', 0), ...(e ? [] : [S.weldRing(0.039, 0.007, R, { pos: [0, a(0.0095), 0] })])]; };
/** Chape de l'œil de fond des vérins 5 : deux plats et âme pliée derrière l'axe (−X), axe à la hauteur ya. */
const chape = (y0, ya, e) => { const [x, z] = K.v5.a, w = 0.0245, t = 0.019, o = [], c = [...arc(x, z, 0.0255, -90, 90, e ? 7 : 18), [x - 0.07, z + 0.0255], [x - 0.07, z - 0.0255]]; for (const s of [-1, 1]) o.push(ty(c, t, R, { y: ya + s * (w + t / 2 - 0.0035), trous: [[x, z, 0.013]], bevel: 0.0012 })); const h = [Math.min(y0, ya - w - t + 0.0035), Math.max(y0, ya + w + t - 0.0035)]; o.push(bloc(x - 0.07, x - 0.046, h[0], h[1], z - 0.0255, z + 0.0255, R, e ? 0 : 0.004)); return o; };

export function P136(api, o = {}) {
  const p = poseur(api, o), e = p.e, n = e ? 16 : 40, bas = [0, -0.45, 0], ht = [0, 0.45, 0];
  p('9', cadre(e, false), bas); p('11', cadre(e, true), ht);
  // couvercles : quinze vis chacun
  const t8 = [[...K.moteur, 0.04], [0.005, -0.138, 0.0285]], pv = PCV(15, -0.012), pb = Array.from({ length: 15 }, (_, i) => { const a = 0.2 + (i / 15) * 2 * PI; return [Math.cos(a) * 0.213, Math.sin(a) * 0.213]; });
  p('8', [ty(cuve(0.006, e), 0.0165, R, { y: K.couv - 0.00825, trous: t8, bevel: 0.0012 }), ty(cuve(0.001, e), 0.0085, 'rubber', { y: K.yh + 0.0653, trous: [cuve(-0.02, e).reverse()] }), tourillon(K.couv, 1, e), chape(K.couv, K.v5.y[1], e)], [0, 0.75, 0]);
  p('10', [disque(0.2265, -0.0125, 0, R, 'y', [0, 0, 0], e ? 28 : 72), tourillon(-0.0125, -1, e), chape(-0.0125, K.v5.y[0], e)], [0, -0.75, 0]);
  p('1', S.cyl(0.0048, 0.019, 'steel', { seg: 14, pos: [-0.12, 0.004, -0.17] }), [0, -0.6, 0]);
  // montants creux, trous des colliers, platines et étriers à boyaux
  const mont = (r, y0, y1) => { const [x, z, w, d] = POTEAUX[r]; return hss([x, y0, z], [x, y1, z], w, d, R, { t: 0.0048, creux: true, haut: [0, 0, 1], r: 0.009 }); };
  const plat = (x, z, dx, dz) => tole2(x, z, dx, dz);
  const tole2 = (x, z, dx, dz) => (dx ? tx(conge([[z - 0.034, 1.52], [z + 0.034, 1.52], [z + 0.034, 1.707], [z - 0.034, 1.707]].map((q) => [...q, 0.008]), 0, 4), 0.0095, R, { x: x + dx * 0.0048, trous: e ? [] : [[z, 1.565, 0.0068], [z, 1.662, 0.0068]] }) : tz(conge([[x - 0.034, 1.52], [x + 0.034, 1.52], [x + 0.034, 1.707], [x - 0.034, 1.707]].map((q) => [...q, 0.008]), 0, 4), 0.0095, R, { z: z + dz * 0.0048, trous: e ? [] : [[x, 1.565, 0.0068], [x, 1.662, 0.0068]] }));
  const etr = (x, z, s) => [1.467, 1.16, 0.857, 0.56].map((y) => { const h = 0.019, u = 0.017; const q = [[x, y - h, z], [x + s * u, y - h, z], [x + s * u, y + h, z], [x, y + h, z]]; return tuyauR(q, e); });
  const [Y0, Y1] = [K.ep, K.yh - K.ep];
  p('4', [mont(4, Y0, Y1), plat(0.331 - 0.0415, -0.172, -1, 0)], [0.4, 0, -0.15]);
  p('2', [mont(2, Y0, Y1), plat(-0.348 + 0.025, -0.268, 1, 0)], [-0.3, 0, -0.35]);
  p('3', [mont(3, Y0 + 0.19, Y1 - 0.19), plat(-0.37 + 0.0265, 0.215, 1, 0), etr(-0.3435, 0.2, 1), etr(-0.3965, 0.2, -1)], [-0.12, 0, 0.35]);
  p('7', [mont(7, -0.002, K.yh + 0.002), bague(0.022, 0.0135, -0.026, 0.026, R, 'x', [-0.485, 1.145, 0.005], n)], [-0.45, 0, 0]);
  // colliers du stinger : demi-chapeaux derrière le tube, deux vis chacun
  const [sx, sz] = K.stinger, cy = [0.035, K.yh - 0.035], cap = (y) => ty(conge([[sx - 0.002, sz - 0.094], ...arc(sx, sz, 0.0525, 268, 92, e ? 8 : 20).map((q) => q), [sx - 0.002, sz + 0.094], [sx - 0.045, sz + 0.094, 0.004], [sx - 0.052, sz + 0.07, 0.01], [sx - 0.085, sz + 0.035, 0.012], [sx - 0.085, sz - 0.035, 0.012], [sx - 0.052, sz - 0.07, 0.01], [sx - 0.045, sz - 0.094, 0.004]], 0, 4), 0.058, R, { y, bevel: 0.0015 });
  p.n('5', cy.map(cap), (i) => [-0.35, (i ? 1 : -1) * 0.45, 0]);
  p.b('14', '20', cy.flatMap((y) => [-1, 1].map((s) => [[sx - 0.045, y, sz + s * 0.077], [1, 0, 0]])), 0.0159, 0.0762, 0.12, 0, [-0.35, 0, 0]);
  // support du banc de soupapes : tôle pliée en U renversé
  { const [bx, by, bz] = K.banc, t = 0.0095, zz = 0.165; p('6', [T(tz(pliage([[-zz - 0.045, K.yh + t / 2], [-zz - 0.004, K.yh + t / 2], [-zz + 0.012, by - t / 2], [zz - 0.012, by - t / 2], [zz + 0.004, K.yh + t / 2], [zz + 0.03, K.yh + t / 2]], t, 0.014), 0.165, R), [bx, 0, bz], [0, -PI / 2, 0]), ...(e ? [] : [-0.0505, 0.0505].flatMap((x) => [-0.1325, 0.1325].map((z) => S.cyl(0.0068, 0.0008, 'black', { seg: 16, pos: [bx + x, by + 0.0001, bz + z] }))))], [-0.15, 0.85, 0]); }
  p.b('13', '19', [...pv.map(([x, z]) => [[x, K.couv, z], [0, -1, 0]]), ...pb.map(([x, z]) => [[x, -0.0125, z], [0, 1, 0]])], 0.0127, 0.0318, 0.08, 0, [0, 0, 0]);
  { const [bx, , bz] = K.banc; p.b('13', '22', [-0.05, 0.05].flatMap((x) => [[bx + x, K.yh + 0.0095, bz - 0.192], [bx + x, K.yh + 0.0095, bz + 0.182]]).map((q) => [q, [0, -1, 0]]), 0.0127, 0.0318, 0.2); }
  // boulons des montants : deux en haut, deux en bas ; bouts verticaux des montants 2 et 4
  const ys = [0.07, 0.153, 1.873, 1.96], fx = (r, s) => { const [x, z, w] = POTEAUX[r]; return ys.map((y) => [[x + (s * w) / 2, r === '3' ? (y < 1 ? y + 0.17 : y - 0.17) : y, z], [-s, 0, 0]]); };
  p.b('16', '21', [...fx('4', 1), ...fx('2', -1), ...fx('3', -1)], 0.01905, 0.0889, 0.12);
  p.b('17', '21', fx('7', -1), 0.01905, 0.1016, 0.12);
  p.b('15', '21', ['4', '2'].flatMap((r) => { const [x, z] = POTEAUX[r], d = r === '4' ? 0.027 : -0.008; return [[[x + d, 0, z], [0, 1, 0]], [[x + d, K.yh, z], [0, -1, 0]]]; }), 0.01905, 0.0508, 0.12);
  p.n('23', fx('3', -1).map(([q]) => ecrou([q[0] + 0.0655, q[1], q[2]], [1, 0, 0], 0.01905)), [0.1, 0, 0]);
  p.n('21', fx('3', -1).map(([q]) => rondelle([q[0] + 0.063, q[1], q[2]], [1, 0, 0], 0.01905, e)), [0.06, 0, 0]);
  // portillons : secteur de tambour et deux joues percées ; vis de 6 po qui les traversent
  const gd = [[K.ep, 1], [K.yh - K.ep, -1]], ax = [GOND[0] - 3.5, GOND[1] + 3.5].map((a) => [Math.cos(rad(a)) * 0.322, Math.sin(rad(a)) * 0.322]);
  p.n('12', gd.map(([y, s]) => { const q = [mur(K.Re, 0.0064, GOND[0] + 1, GOND[1] - 1, Math.min(y + s * 0.045, y + s * 0.225), Math.max(y + s * 0.045, y + s * 0.225), R, e)]; for (const h of [0.044, 0.125]) q.push(ty(conge([...arc(0, 0, 0.296, GOND[0] - 7, GOND[1] + 7, e ? 6 : 14), ...arc(0, 0, 0.345, GOND[1] + 7.5, GOND[0] - 7.5, e ? 6 : 14)].map((c) => c), 0, 2), 0.0095, R, { y: y + s * h, trous: ax.map((c) => [...c, 0.0102]) })); return q; }), (i) => [0.05, i ? 0.45 : -0.45, -0.3]);
  p.b('18', '21', gd.flatMap(([y, s]) => ax.map(([x, z]) => [[x, y + s * 0.132, z], [0, -s, 0]])), 0.01905, 0.1524, 0.2, 0, [0.05, 0, -0.3]);
  void V; void ori;
  return { view: { dir: [1, 0.65, -0.9], prises: {} } };
}
import { tuyau } from '../outils.js';
const tuyauR = (q, e) => tuyau(q, 0.0032, R, { rc: 0.006, radial: e ? 5 : 10 });
