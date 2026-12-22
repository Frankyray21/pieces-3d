// P126 (bras de pivot), P128 et P130 / P132 (bras oscillants), P116 (bras à tiges), P088 (mors), et la pince de barillet (P108, repère 13).
import { S, G, T, V, PI, K, poseur, arc, rad, uv, ty, tz, tx, bague, disque, soud, dents, ori, collierP, goupille, graisseur, boulon, fondre } from './base.js';
import { conge, bloc, pliage, M, prisesDe, imprime, tourne } from '../outils.js';
import { coude, droit } from '../mat-tvk/commun.js';
import { D, C } from '../soupapes/base.js';
import { prise } from '../../_commun/raccords.js';
const R = 'rougeMRI', cT = Math.cos(K.th), sT = Math.sin(K.th);
/** Point du barillet vers le repère d'un bras (X le long du bras). */
const loc = ([x, z]) => [x * cT + z * sT, -x * sT + z * cT];
const LUG5 = loc(K.v5.b), LUG2 = loc(K.v2.a), dy5 = 0.023, dy2 = K.v2.y - K.bras[1];
/** Bout serré d'un bras : demi-bloc et chapeau autour de l'axe (x), côté s (vers le milieu du bras), hauteur h. */
const HB = 0.0585;
const demi = (x, s, e, chap) => { const n = e ? 8 : 20, r = 0.0465, k = chap ? -s : s, w = 0.066, a = k > 0 ? arc(x, 0, r, -89, 89, n) : arc(x, 0, r, 91, 269, n); const q = (dx, z, c = 0) => [x + k * dx, z, c]; const ext = chap ? [q(0.0008, w), q(0.04, w, 0.004), q(0.052, 0.035, 0.012), q(0.066, 0.022, 0.012), q(0.066, -0.022, 0.012), q(0.052, -0.035, 0.012), q(0.04, -w, 0.004), q(0.0008, -w)] : [q(0.0008, w), q(0.042, w, 0.01), q(0.085, 0.05, 0.02), q(0.085, -0.05, 0.02), q(0.042, -w, 0.01), q(0.0008, -w)]; const bord = conge(k > 0 ? ext.reverse() : ext, 0, 4); return ty([...bord, ...(k > 0 ? a.reverse() : a.reverse())], HB, R, { bevel: 0.0012 }); };
/** Corps d'un bras oscillant ; s = 1 : bras du haut (chape du vérin du haut), s = −1 : bras du bas, en miroir vertical. */
function corps(e, s) {
  const L = K.L, o = [demi(0, 1, e), demi(L, -1, e), demi(0, 1, e, true), demi(L, -1, e, true)], h2 = HB / 2;
  // âme amincie : dessus en retrait, rampes vers les moyeux
  o.push(tz([[0.07, -s * (h2 - 0.004)], [L - 0.07, -s * (h2 - 0.004)], [L - 0.07, s * h2], [L - 0.095, s * 0.004], [0.16, s * 0.004], [0.115, s * h2], [0.07, s * h2]].sort(() => 0), 0.094, R, { bevel: 0.0015 }));
  // chape du vérin de sortie (repère 5) : plat du bas dans le corps, plat du haut en équerre
  const w = 0.0245, t = 0.019, ch = (x, z, ya, dir, l, t0, yb) => { const c = Math.cos(dir), z2 = Math.sin(dir), pt = (u, v) => [x + u * c - v * z2, z + u * z2 + v * c], cont = [...arc(0, 0, 0.0265, 90, 270, e ? 7 : 18).map(([u, v]) => pt(u, v)), pt(l, -0.0265), pt(l, 0.0265)]; for (const k of [-1, 1]) o.push(ty(cont, t, R, { y: ya + k * (w + t / 2 - 0.0035), trous: [[x, z, 0.0129]], bevel: 0.0012 })); const y0 = Math.min(yb, ya - s * (w + t - 0.0035)), y1 = Math.max(yb, ya + s * (w + t - 0.0035)), q = pt(l - t0 / 2, 0); o.push(T(S.box(t0, y1 - y0, 0.053, R, { r: e ? 0 : 0.003 }), [q[0], (y0 + y1) / 2, q[1]], [0, -dir, 0])); };
  ch(LUG5[0], LUG5[1], s * dy5, -PI / 2 + 0.12, 0.066, 0.024, -s * h2);
  if (s > 0) ch(LUG2[0], LUG2[1], dy2, PI / 2 + 0.05, 0.082, 0.03, h2 - 0.002);
  if (!e) o.push(soud([[LUG5[0] - 0.026, s * 0.006, 0.0475], [LUG5[0] + 0.026, s * 0.006, 0.0475]], 0.006, R));
  return o;
}
/** Vis des chapeaux : barillet (−X) et arbre (+X). */
const visH = (x, s) => [-1, 1].flatMap((z) => [-1, 1].map((y) => [[x - s * 0.04, y * 0.0165, z * 0.0565], [s, 0, 0]]));
const bg = (x, e) => bague2(x, e);
const bague2 = (x, e) => tourne([[0.0386, -0.0345], [0.0545, -0.0345], [0.0545, -0.0298], [0.0465, -0.0298], [0.0465, 0.0298], [0.0545, 0.0298], [0.0545, 0.0345], [0.0386, 0.0345], [0.0386, -0.0345]], 'brass', 'y', [x, 0, 0], e ? 18 : 48);

/** Bras oscillant du haut, nu. Origine : axe du moyeu côté barillet, mi-hauteur ; X le long du bras. */
export function P132(api, o = {}) {
  const p = poseur(api, o), e = p.e;
  p('2', corps(e, 1));
  p.b('3', '5', visH(K.L, -1), 0.0127, 0.0699, 0.14); p.b('4', '5', visH(0, 1), 0.0127, 0.0762, 0.14);
  p.n('1', [[-0.066, -1], [K.L + 0.066, 1]].map(([x, s]) => ori(graisseur(e), [x, 0, 0], [s, 0, 0])), (i) => [i ? 0.1 : -0.1, 0, 0]);
  return { view: { dir: [0.6, 0.8, 1], prises: {} } };
}
const axeLug = (e, [x, z], ya, s, patte, ref) => { const y = ya + s * (0.0245 + 0.019 - 0.0035); return { o: ori(goupille(e), [x, y, z], [0, s, 0], patte), v: [[x + patte[0] * 0.032, y + s * 0.0063, z + patte[2] * 0.032], [0, -s, 0]], ref }; };
const entret = (e, [x, z], ya) => [-1, 1].map((k) => bague(0.0172, 0.0129, ya + k * 0.0178 - 0.0036, ya + k * 0.0178 + 0.0036, 'steel', 'y', [x, 0, z], e ? 12 : 28));
export function P130(api, o = {}) {
  const p = poseur(api, o), e = p.e; p.sub('5', 'P132', [0, 0, 0], null, [0, 0, 0]);
  p.n('4', [0, K.L].map((x) => bg(x, e)), [0, 0.2, 0]);
  const a = [axeLug(e, LUG5, dy5, 1, [Math.cos(PI / 2 - 0.12), 0, -Math.sin(PI / 2 - 0.12)]), axeLug(e, LUG2, dy2, 1, [-0.05, 0, 1])];
  p.n('3', a.map((x) => x.o), [0, 0.14, 0]); p.b('7', '9', a.map((x) => x.v), 0.0095, 0.019, 0.22);
  p.n('1', [...entret(e, LUG5, dy5), ...entret(e, LUG2, dy2)], (i) => [0, 0.03 * (i % 2 ? 1 : -1), i < 2 ? 0.09 : -0.09]);
  const cl = [[[0.335, 0.004, -0.015], [0, 1, 0], [0, 0, 1]], [[LUG2[0] + 0.0265, 0.055, LUG2[1] + 0.064], [1, 0, 0], [0, 0, 1]]];
  p.n('2', cl.map(([q, n, x]) => collierP(0.0125, e, q, n, x)), (i) => [i ? 0.08 : 0, 0.08, 0]);
  p.b('6', '8', cl.map(([q, n]) => [V(q).addScaledVector(V(n), 0.006).toArray(), V(n).negate().toArray()]), 0.0095, 0.0159, 0.12);
  return { view: { dir: [0.6, 0.8, 1], prises: {} } };
}
/** Bras oscillant du bas, dans son sens monté (chape vers le bas ; la feuille le montre retourné). Même origine que P130. */
export function P128(api, o = {}) {
  const p = poseur(api, o), e = p.e;
  p('4', [corps(e, -1), [...visH(K.L, -1), ...visH(0, 1)].map(([q, d]) => { const b = boulon(q, d, 0.0127, 0.0699, { e, rond: 0.0017 }); return [b.vis, b.rond]; }), [[-0.066, -1], [K.L + 0.066, 1]].map(([x, s]) => ori(graisseur(e), [x, 0, 0], [s, 0, 0]))]);
  p.n('5', [0, K.L].map((x) => bg(x, e)), [0, -0.2, 0]);
  const a = axeLug(e, LUG5, -dy5, -1, [Math.cos(PI / 2 - 0.12), 0, -Math.sin(PI / 2 - 0.12)]);
  p('3', a.o, [0, -0.14, 0]); p.b('7', '9', [a.v], 0.0095, 0.019, 0.22);
  p.n('1', entret(e, LUG5, -dy5), (i) => [0, 0.03 * (i ? 1 : -1), 0.09]);
  const cl = [[0.19, -0.004, 0.0], [0.33, -0.004, 0.0]];
  p.n('2', cl.map((q) => collierP(0.0125, e, q, [0, -1, 0], [0, 0, 1])), [0, -0.08, 0]);
  p.b('6', '8', cl.map((q) => [[q[0], q[1] - 0.006, q[2]], [0, 1, 0]]), 0.0095, 0.0159, 0.12);
  return { view: { dir: [0.6, -0.8, 1], prises: {} } };
}

/** Bras de pivot. Origine : axe de l'arbre du bras, mi-hauteur du moyeu. */
const E2 = [K.v2.b[0] - K.A[0], K.v2.b[1] - K.A[1]], aE = Math.atan2(E2[1], E2[0]), dE = [Math.cos(aE), 0, Math.sin(aE)], tE = [-dE[2], 0, dE[0]];
export function P126(api, o = {}) {
  const p = poseur(api, o), e = p.e, n = e ? 20 : 56, LE = Math.hypot(...E2), dy = K.v2.y - 2.225, prises = {};
  const pt = (u, v) => [dE[0] * u + tE[0] * v, dE[2] * u + tE[2] * v], c = [tourne([[0.0457, -0.042], [0.0535, -0.042], [0.055, -0.0405], [0.055, 0.0405], [0.0535, 0.042], [0.0457, 0.042], [0.0457, -0.042]], R, 'y', undefined, n), bague(0.0455, 0.0386, -0.041, 0.041, 'brass', 'y', [0, 0, 0], n)];
  const bras = conge([...arc(0, 0, 0.0515, 62, -62, e ? 5 : 12).map(([u, v]) => pt(u, v)).reverse(), ...arc(0, 0, 0.029, -80, 80, e ? 7 : 16).map(([u, v]) => pt(LE + u, v)).reverse()], 0, 4);
  for (const k of [-1, 1]) c.push(ty(bras, 0.019, R, { y: dy + k * 0.0265, trous: [[...E2, 0.0129]], bevel: 0.0012 }));
  const cale = pt(0.066, 0); c.push(T(S.box(0.022, 0.036, 0.078, R, { r: e ? 0 : 0.002 }), [cale[0], dy, cale[1]], [0, -aE, 0]));
  // deux joues taraudées de part et d'autre du doigt de réglage, voile derrière
  for (const k of [-1, 1]) { const q = pt(0.078, k * 0.049); c.push(T(S.box(0.044, 0.068, 0.02, R, { r: e ? 0 : 0.002 }), [q[0], 0.0745, q[1]], [0, -aE, 0])); }
  { const q = pt(0.098, 0); c.push(T(S.box(0.0095, 0.06, 0.1, R, { r: e ? 0 : 0.002 }), [q[0], 0.074, q[1]], [0, -aE, 0])); }
  // plateau des raccords de cloison
  // (u le long du bras de pivot, v en travers) : quatre raccords en carré, le cinquième vers le bout
  const cc = ([a, b]) => pt(a, b), tr = [[0.05, 0.1], [0.05, 0.129], [0.081, 0.13], [0.081, 0.097], [0.108, 0.112]], yp = -0.026;
  c.push(ty(conge([[0.03, 0.04], [0.112, 0.04], [0.112, 0.09, 0.01], [0.13, 0.1, 0.01], [0.13, 0.125, 0.012], [0.1, 0.151, 0.01], [0.034, 0.151, 0.01]].map(([u, v, q]) => [...cc([u, v]), q || 0]), 0, 4), 0.0065, R, { y: yp, trous: tr.map((q) => [...cc(q), 0.0074]) }));
  p('3', c);
  const F = tr.map((q, i) => { const [x, z] = cc(q), a = C(6, 6, [x, yp + 0.0033, z], [0, 1, 0], [dE[0] - tE[0], 0, dE[2] - tE[2]], 45), b = D(6, 6, [x, yp - 0.0033, z], [0, -1, 0]); prises[`cloisonH${i + 1}`] = a.q; prises[`cloisonB${i + 1}`] = b.q; return G(a.o, b.o); });
  p.n('4', F, [0.1, -0.08, 0.03]);
  p('1', ori(graisseur(e), [-0.0545, 0.0, 0.004], [-1, 0, 0]), [-0.09, 0, 0]);
  const g = [E2[0], dy + 0.036, E2[1]]; p('2', ori(goupille(e), g, [0, 1, 0], [-tE[0], 0, -tE[2]]), [0, 0.16, 0]);
  p.b('5', '8', [[[g[0] - tE[0] * 0.032, g[1] + 0.0063, g[2] - tE[2] * 0.032], [0, -1, 0]]], 0.0095, 0.019, 0.24);
  const v = [-1, 1].map((k) => ({ k, q: pt(0.078, k * 0.059), d: [tE[0] * k, 0, tE[2] * k] }));
  p.n('6', v.map(({ q, d }) => ori([S.cyl(0.0095, 0.05, 'steel', { seg: e ? 8 : 24, pos: [0, -0.012, 0] }), T(S.box(0.0185, 0.017, 0.0185, 'steel', { r: e ? 0 : 0.001 }), [0, 0.0215, 0])], [q[0], 0.078, q[1]], d)), (i) => v[i].d.map((x) => x * 0.16));
  p.n('7', v.map(({ q, d }) => ori(bague(0.0175, 0.0098, 0, 0.0025, 'zinc', 'y', [0, 0, 0], e ? 10 : 24), [q[0], 0.078, q[1]], d)), (i) => v[i].d.map((x) => x * 0.05));
  p.n('9', v.map(({ q, d }) => ori(T(S.nut(0.0286, 0.0105, 'zinc'), [0, 0.0078, 0]), [q[0], 0.078, q[1]], d)), (i) => v[i].d.map((x) => x * 0.09));
  return { view: { dir: [-0.8, 0.8, -0.2], prises } };
}

/** Mors de la pince, dans le repère de la pince : X vers le bout, tige serrée en K.pince. */
const MORS = { h: 0.075 };
const arcM = (a0, a1, n) => arc(0, 0, 0.0455, a0, a1, n);
function mors(e, pouce, nu = false) {
  const n = e ? 6 : 16, q = pouce ? [...arcM(-172, -92, n), [0.002, -0.062, 0.004], [-0.075, -0.062, 0.006], [-0.075, 0.032, 0.006], [-0.052, 0.036, 0.008], [-0.0462, 0.006]] : [...arcM(-62, 22, n), [0.05, 0.034, 0.008], [0.064, 0.04, 0.006], [0.078, 0.012, 0.012], [0.078, -0.052, 0.006], [0.024, -0.062, 0.006]];
  const g = ty(conge(q, 0, 4).map(([x, z]) => [x, z]), MORS.h, 'steel', { bevel: 0.0015 });
  const m = e || nu ? [] : [T(imprime(`mors${pouce ? 'P' : 'D'}`, 0.05, 0.016, (c, W, H) => { c.fillStyle = '#2a2a2b'; c.font = `600 ${H * 0.42}px Arial`; c.textAlign = 'center'; c.fillText(pouce ? 'CX036593' : 'CX036592', W / 2, H * 0.42); c.fillText('Ø3.5" / Ø89mm', W / 2, H * 0.9); }, { fond: '#a5a6a5' }), [pouce ? -0.045 : 0.05, MORS.h / 2 + 0.0018, pouce ? -0.052 : -0.044], [-PI / 2, 0, 0], [0.7, 0.7, 0.7])];
  return G(g, m);
}
/** Vis des mors : pouce par l'arrière, doigt par le bout. */
const visM = (pouce) => [-1, 1].map((s) => (pouce ? [[-0.0795, s * 0.018, -0.018], [1, 0, 0]] : [[0.088, s * 0.018, -0.02], [-1, 0, 0]]));
/** Option mors Ø3 1/2 po. Même origine que P108 dans la machine ; seule, les deux paires sont rapprochées (cadre de la feuille). */
export function P088(api, o = {}) {
  const p = poseur(api, o), e = p.e, reel = e || o.monte, ys = reel ? K.mors : [-0.09, 0.09], w = uv([0, 0], K.cap, ...K.pince);
  const pose = (q, y) => (reel ? T(G(q), [K.A[0] + w[0], y, K.A[1] + w[1]], [PI, -K.cap, 0].map((v, i) => (i ? v : 0))) : T(G(q), [0, y, 0]));
  const dir = (k) => { const v = V([k, 0, 0]); if (reel) v.applyAxisAngle(V([0, 1, 0]), -K.cap); return v.multiplyScalar(0.1).toArray(); };
  p.n('2', ys.map((y) => pose(mors(e, true), y)), dir(-0.6)); p.n('1', ys.map((y) => pose(mors(e, false), y)), dir(0.6));
  for (const [ref, pc, L] of [['3', true, 0.0572], ['4', false, 0.0699]]) { const b = ys.flatMap((y) => visM(pc).map(([q, d]) => { const x = boulon(q, d, 0.0127, L, { e, rond: 0.0017 }); return [pose(x.vis, y), pose(x.rond, y)]; })), k = pc ? -1.6 : 1.6; p.n(ref, b.map((x) => x[0]), dir(k)); p.n('5', b.map((x) => x[1]), dir(k * 0.75)); }
  return { view: { dir: [0.4, 0.9, -1], prises: {} } };
}
/** Pince de barillet (CX036733), sans ses mors : même repère que mors(). api sert au vérin P134. */
export function pince(api, o) {
  const e = !!o.ensemble, q = [], hp = 0.0665, t = 0.019, n = e ? 8 : 20, cu = K.pince, pivot = [0.43, 0.025], fond = [0.017, -0.098], tige = [0.392, -0.05];
  // tôles : gorge ouverte vers le barillet (+Z local)
  const cz = -cu[1], bord = conge([[0.0, 0.062], [0.1, 0.06, 0.02], [0.215, 0.105, 0.012], [0.262, 0.115, 0.01], ...arc(cu[0], cz, 0.062, 160, 20, n).map((c) => c).reverse().reverse(), [0.43, 0.09, 0.012], [0.465, 0.05, 0.02], [0.462, 0.005, 0.02], [0.4, -0.025, 0.03], [0.25, -0.052, 0.03], [0.09, -0.056, 0.02], [0.0, -0.056]], 0, e ? 2 : 5);
  const g2 = [...bord.slice(0)];
  for (const s of [-1, 1]) q.push(ty(g2, t, R, { y: s * hp, trous: [arc(0, 0, 0.0475, -90, 90, n).concat([[-0.001, 0.04], [-0.001, -0.04]]).slice(0, 0).length ? [] : null, [...pivot, 0.0129], [0.25, -0.012, 0.0129], [0.31, 0.004, 0.0129]].filter(Boolean), bevel: 0.0015 }));
  // moyeu serré en deux moitiés, bagues, vis
  for (const s of [-1, 1]) { q.push(T(G(demi(0, 1, e), demi(0, 1, e, true)), [0, s * 0.0465, 0], null, [1.0, 0.66, 1]), bague(0.0555, 0.0452, s * 0.0725 - 0.004, s * 0.0725 + 0.004, 'brass', 'y', [0, 0, 0], e ? 14 : 36)); for (const z of [-1, 1]) { const b = boulon([-0.04, s * 0.0465, z * 0.0565], [1, 0, 0], 0.0159, 0.05, { e, rond: 0.002 }); q.push(b.vis, b.rond); } }
  q.push(tz([[0.06, -hp + t / 2], [0.27, -hp + t / 2], [0.27, hp - t / 2], [0.06, hp - t / 2]], 0.0127, R, { z: -0.035 }), T(S.box(0.022, 0.09, 0.085, R, { r: e ? 0 : 0.003 }), [cu[0] - 0.09, 0, cz + -0.018]), S.cyl(0.0085, 0.15, 'steel', { seg: e ? 10 : 20, pos: [0.449, 0, 0.066] }));
  for (const s of [-1, 1]) q.push(ty(conge([[fond[0] - 0.03, -0.04], [fond[0] - 0.028, fond[1], 0.028], [fond[0], fond[1] - 0.03, 0.028], [fond[0] + 0.028, fond[1], 0.028], [0.075, -0.04]].reverse(), 0, 5), 0.0127, R, { y: s * 0.031, trous: [[...fond, 0.0129]] }));
  q.push(T(ori(goupille(e), [fond[0], 0.0375, fond[1]], [0, 1, 0], [0.4, 0, 1])));
  // doigt : levier double pivoté au bout, tiré par le vérin
  for (const s of [-1, 1]) q.push(ty(conge([[tige[0] - 0.026, tige[1], 0.025], [tige[0], tige[1] - 0.028, 0.026], [tige[0] + 0.028, tige[1], 0.025], [pivot[0] + 0.03, pivot[1] - 0.012, 0.02], [cu[0] + 0.1, cz + 0.045, 0.01], [cu[0] + 0.078, cz + 0.045], [cu[0] + 0.072, cz - 0.02, 0.01], [pivot[0] - 0.026, pivot[1] + 0.006, 0.02]].reverse(), 0, e ? 3 : 6), 0.0127, R, { y: s * 0.0285, trous: [[...tige, 0.0129], [...pivot, 0.0129]] }));
  q.push(T(S.box(0.0095, 0.07, 0.06, R), [cu[0] + 0.083, 0, cz + 0.012]), S.cyl(0.0127, 0.158, 'steel', { seg: e ? 12 : 28, pos: [pivot[0], 0, pivot[1]] }), ori(goupille(e), [tige[0], 0.0355, tige[1]], [0, 1, 0], [0.2, 0, -1]));
  // plaque boulonnée sous la tôle du bas, trois vis
  q.push(ty(conge([[0.24, -0.045], [0.41, -0.022], [0.445, 0.01], [0.42, 0.034], [0.36, 0.03], [0.3, 0.03], [0.245, 0.02]].reverse().map((v) => [...v, 0.006]), 0, 3), 0.0095, R, { y: -hp - t / 2 - 0.0048 }));
  for (const [x, z] of [[0.262, -0.02], [0.33, -0.006], [0.408, 0.004]]) { const b = boulon([x, -hp - t / 2 - 0.0095, z], [0, 1, 0], 0.0159, 0.025, { e, rond: 0.002 }); q.push(b.vis, b.rond); }
  // mors de 4 po d'origine de la pince (même forme que l'option P088, sans marquage)
  if (o.mors !== false) q.push(T(G(mors(true, true), mors(true, false)), [cu[0], 0, cz]), [true, false].flatMap((pc) => visM(pc).map(([a, d]) => { const b = boulon([a[0] + cu[0], a[1], a[2] + cz], d, 0.0127, 0.057, { e, rond: 0.0017 }); return [b.vis, b.rond]; })));
  const dx = tige[0] - fond[0], dz = tige[1] - fond[1], L = Math.hypot(dx, dz), v = api.sub('P134', { ensemble: true, sortie: L - 0.3134, bouchons: false, oeilCroise: false });
  v.position.set(fond[0], 0, fond[1]); v.rotation.set(-PI / 2, -Math.atan2(dz, dx), 0, 'YXZ');
  // orifices tournés vers l'extérieur de la pince ; l'axe des yeux reste vertical
  v.rotation.set(0, -Math.atan2(dz, dx), 0);
  const vq = prisesDe(v), prises = {}, r2 = [];
  for (const nom of ['fond', 'tige']) { const a = coude(vq[nom].p.toArray(), vq[nom].d.toArray(), [-1, 0, 0], 6, { e, L: 0.75 }); r2.push(a.o); prises[nom] = a.q; }
  return { o: G(fondre(q), v, fondre(r2)), prises };
}

/** Bras à tiges complet. Même origine que P108. */
export function P116(api, o = {}) {
  const p = poseur(api, o), e = p.e, n = e ? 22 : 56, [ax, az] = K.A, at = (q) => T(G(q), [ax, 0, az]), prises = {}, rot = [0, -K.th, 0], ht = [0, 0.35, 0], bs = [0, -0.35, 0];
  // arbre : tube 3 1/2 po, colliers, portées réduites, blocs de guidage des boyaux, cannelure
  const rA = 0.0445, col = [[2.09, 2.119], [1.517, 1.533], [1.329, 1.355], [1.21, 1.23], [1.042, 1.062], [0.66, 0.677], [0.484, 0.505], [-0.018, 0.01]], q = [];
  const pr = [[0, -0.0835], [0.0382, -0.0835], [0.0382, 0], [rA, 0]]; for (const [a, b] of [[1.062, 1.108], [1.165, 1.21], [0.505, 0.53], [0.635, 0.66]].sort((x, y) => x[0] - y[0])) pr.push([rA, a], [0.0415, a], [0.0415, b], [rA, b]); pr.push([rA, 2.1], [0.0382, 2.1], [0.0382, 2.255], [0, 2.255]);
  q.push(tourne(pr, R, 'y', undefined, n), ty(dents(0.0382, 0.0325, 12), 0.075, 'steel', { y: 2.2925 }));
  for (const [a, b] of col) q.push(bague(0.0555, rA - 0.001, a, b, R, 'y', [0, 0, 0], n));
  for (const y of [1.1365]) q.push(T(S.box(0.034, 0.055, 0.05, R, { r: e ? 0 : 0.002 }), [-0.0545, y, 0]));
  // berceau du clapet : tôle pliée en U soudée au tube
  q.push(T(ty(pliage([[0.03, -0.05], [0.066, -0.05], [0.066, 0.05], [0.03, 0.05]], 0.0064, 0.008), 0.09, R), [0.012, 0.858, 0]));
  if (!e) for (const y of [1.6825, 1.75]) q.push(S.cyl(0.003, 0.0008, 'black', { axis: 'x', seg: 10, pos: [0.0447, y, 0] }));
  p('11', at(q));
  p.sub('12', 'P130', [0, K.bras[1], 0], rot, ht); p.sub('10', 'P128', [0, K.bras[0], 0], rot, bs);
  const pv = p.sub('9', 'P126', [ax, 2.225, az], null, [0, 0.55, 0]); for (const [k, v] of Object.entries(prisesDe(pv))) prises[k] = v;
  // manchon cannelé de réglage : doigt entre les deux vis de P126
  const doigt = conge([[dE[0] * 0.05 - tE[0] * 0.013, dE[2] * 0.05 - tE[2] * 0.013], [dE[0] * 0.088 - tE[0] * 0.013, dE[2] * 0.088 - tE[2] * 0.013, 0.008], [dE[0] * 0.092, dE[2] * 0.092, 0.008], [dE[0] * 0.088 + tE[0] * 0.013, dE[2] * 0.088 + tE[2] * 0.013, 0.008], [dE[0] * 0.05 + tE[0] * 0.013, dE[2] * 0.05 + tE[2] * 0.013]], 0, 4);
  p('8', at([ty(arc(0, 0, 0.055, 0, 360, n).slice(0, -1), 0.0615, R, { y: 2.299, trous: [dents(0.0385, 0.0328, 12)], bevel: 0.0015 }), ty(doigt, 0.05, R, { y: 2.303 })]), [0, 0.75, 0]);
  p('4', at(bague(0.049, 0.0105, 2.3303, 2.3365, 'zinc', 'y', [0, 0, 0], n)), [0, 0.86, 0]);
  // retenues des moyeux : rondelles à fente 7, rondelles 3, vis 18
  const r7 = [[0, 0, 2.186, 1], [0, 0, -0.0835, -1], [ax, az, -0.0835, -1]], fe = conge([[-0.0195, -0.034], [0.0195, -0.034], [0.0195, 0.034], [-0.0195, 0.034]], 0);
  p.n('7', r7.map(([x, z, y, s]) => T(G(ty(arc(0, 0, 0.0545, 0, 360, n).slice(0, -1), 0.0063, 'zinc', { y: y + s * 0.0032, trous: [fe] })), [x, 0, z])), (i) => [0, r7[i][3] * 0.45, 0]);
  p.n('3', r7.map(([x, z, y, s]) => { const u = y + s * 0.0123; return bague(0.0445, 0.0105, Math.min(u, u - s * 0.0059), Math.max(u, u - s * 0.0059), 'zinc', 'y', [x, 0, z], n); }), (i) => [0, r7[i][3] * 0.53, 0]);
  p.b('18', '20', [[[ax, 2.3365, az], [0, -1, 0]], ...r7.map(([x, z, y, s]) => [[x, y + s * 0.0123, z], [0, -s, 0]])], 0.01905, 0.0381, 0.2, 0, [0, 0, 0]);
  // vérins : sortie des bras (5, un en haut et un en bas), rotation de l'arbre (2)
  const cap = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]), lg = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), f = K.v5, raw = [];
  [1, 0].forEach((i) => { const c = p.sub('5', 'P124', [f.a[0], f.y[i], f.a[1]], [0, -cap(f.a, f.b), 0], [0, i ? 0.35 : -0.35, 0.3], { L: lg(f.a, f.b), raccorde: true }, !i); raw.push([i ? 'sortieH' : 'sortieB', prisesDe(c), [0, i ? 0.35 : -0.35, 0.36]]); });
  const g = K.v2, c2 = p.sub('2', 'P122', [g.a[0], g.y, g.a[1]], [0, -cap(g.a, g.b), 0], [0, 0.5, -0.35], { sortie: lg(g.a, g.b) - 0.3374, bouchons: false }); raw.push(['rotation', prisesDe(c2), [0, 0.5, -0.41]]);
  const el = raw.flatMap(([nom, ps, ec]) => ['fond', 'tige'].map((k) => { const a = coude(ps[k].p.toArray(), ps[k].d.toArray(), [-1, 0, 0], 6, { e, L: 0.75 }); prises[`${nom}_${k}`] = a.q; return [a.o, ec]; }));
  p.n('14', el.map((x) => x[0]), (i) => el[i][1]);
  // axes des yeux de fond (6), patte vers l'arrière, vis 15
  const gp = [[f.y[1] + 0.04, 1], [f.y[0] - 0.04, -1]];
  p.n('6', gp.map(([y, s]) => ori(goupille(e), [f.a[0], y, f.a[1]], [0, s, 0], [-1, 0, 0])), (i) => [0, gp[i][1] * 0.55, 0.3]);
  p.b('15', '21', gp.map(([y, s]) => [[f.a[0] - 0.032, y + s * 0.0063, f.a[1]], [0, -s, 0]]), 0.0095, 0.019, 0.62, 0, [0, 0, 0.3]);
  // clapet de serrage doux : bloc, cartouches, bobine en bas, raccords en haut
  const xv = 0.0835, v = [bloc(xv, xv + 0.054, 0.808, 0.908, -0.034, 0.034, 'castAlu', e ? 0 : 0.0018), S.cyl(0.0195, 0.046, M.bobine, { seg: e ? 14 : 32, pos: [xv + 0.03, 0.784, -0.004] }), T(S.nut(0.019, 0.007, 'zinc'), [xv + 0.03, 0.7575, -0.004]), T(S.box(0.018, 0.022, 0.02, M.bobine, { r: 0.002 }), [xv + 0.014, 0.784, 0.024]), T(S.nut(0.0286, 0.012, 'zinc', { axis: 'x' }), [xv + 0.06, 0.872, 0.004]), T(S.nut(0.0222, 0.01, 'zinc', { axis: 'z' }), [xv + 0.024, 0.845, 0.039])];
  const h = [[0.016, 0.019], [0.016, -0.019], [0.04, 0.019]].map(([x, z]) => droit([xv + x, 0.908, z], [0, 1, 0], 6, { e })), lat = droit([xv + 0.036, 0.832, -0.034], [0, 0, -1], 6, { e }), test = [S.cyl(0.0085, 0.045, 'zinc', { seg: e ? 8 : 6, pos: [xv + 0.04, 0.9305, -0.018] }), T(S.nut(0.0143, 0.009, 'zinc'), [xv + 0.04, 0.957, -0.018]), S.cyl(0.0045, 0.018, 'zinc', { seg: 12, pos: [xv + 0.04, 0.97, -0.018] })];
  p('1', at([...v, ...test, ...h.map((x) => x.o), lat.o]), [0.22, 0, 0]);
  [...h, lat].forEach((x, i) => { prises[['serrage1', 'serrage2', 'retour', 'pilote'][i]] = prise(x.q.p.clone().add(V([ax, 0, az])), x.q.d); });
  p.b('17', '19', [-1, 1].map((s) => [[ax + xv + 0.054, 0.858 + s * 0.026, az - s * 0.02], [-1, 0, 0]]), 0.0095, 0.0699, 0.32);
  p('13', at([T(ty(pliage([[0.048, -0.0585], [0.156, -0.0585], [0.156, 0.0585], [0.048, 0.0585]], 0.0048, 0.01), 0.276, R), [0, 0.865, 0])]), [0.42, 0, 0]);
  p.b('16', '19', [-1, 1].flatMap((s) => [0.825, 0.89].map((y) => [[ax + 0.062, y, az + s * 0.0609], [0, 0, -s]])), 0.0095, 0.0254, 0.14, 0, [0.42, 0, 0]);
  void disque; void tx;
  return { view: { dir: [1, 0.5, 0.9], prises } };
}
