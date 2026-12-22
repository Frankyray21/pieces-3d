// Mors, tubes porte-mors, brides porte-vérins, plaques à cales et fourches : pièces communes au centreur ouvrant V30 (TVK)
// et au centreur fixe (roues). Repère : axe du trou, dessous du corps ; pièce dessinée du côté +Z.
import { S, PI, PO, M, G, T, cylE, bague, disque, tourne, tz, tx, ty, bloc, fondre, poser, axeY } from '../outils.js';
import { S0, C, liste, vers, visH, visF, rond, ecrouH, jic, bossage, patte, conge, arc, rr } from './base.js';

const R = M.rouge, U = M.acier, D = M.sombre;
const arcs = (cx, cy, r, a0, a1, n) => arc(cx, cy, r, a0, a1, n);
const eY = [0, 1, 0];

// ------------------------------------------------ P108, P106, P104 : bagues et tube porte-mors
export function P108(api, opts = {}) {
  liste(api, opts)('1', [bague(0.0159, 0.0127, -0.0047, 0.0047, M.laiton)]);
  return { view: { dir: [0.6, 0.6, 1] } };
}
const TB = { w: 0.129, t: 0.0127, h: 0.0508, L: 0.2228, r: 0.0922, za: 0.1158, zn: 0.1512, n: 0.064 }; // P106 : 50,4 px/po
function tubeMors(leger) {
  const { w, t, h, L, r, za, zn, n } = TB, y = C.YT, ro = 0.024, ri = ro - t;
  // Aile (dessus ou dessous) : arc de passage des mors côté trou, échancrure côté vérin
  const a0 = Math.asin(0.0006 / r), aile = [[w - ro, 0.0006], ...arcs(0, 0, r, 0.4, 179.6, leger ? 18 : 40), [-w + ro, 0.0006], [-w + ro, L], [-n, L], [-n, zn], [n, zn], [n, L], [w - ro, L]];
  void a0;
  const g = [];
  for (const s of [-1, 1]) g.push(ty(aile, t, R, { y: y + s * (h - t / 2), trous: [[0, za, s > 0 ? 0.0212 : 0.016]] }));
  for (const s of [-1, 1]) {
    const p = [...arcs(0, h - ro, ro, 90, 0, 6), ...arcs(0, -h + ro, ro, 0, -90, 6), ...arcs(0, -h + ro, ri, -90, 0, 6), ...arcs(0, h - ro, ri, 0, 90, 6)].map(([a, b]) => [s * (w - ro + a), y + b]);
    g.push(tz(p, L - 0.0006, R, { z: (L + 0.0006) / 2 }));
  }
  return g;
}
export function P106(api, opts = {}) {
  api.add(fondre(tubeMors(opts.ensemble)));
  const y = C.YT, z = TB.za, a = api.sub('P108', opts); a.position.set(0, y + TB.h - 0.0089, z);
  api.part('1', a, [0, 0.09, 0]);
  liste(api, opts, ['2'])('2', T(G(bague(0.0159, 0.0127, -0.0063, 0.0063, M.laiton)), [0, y - TB.h + 0.0064, z]), [0, -0.07, 0]);
  return { view: { dir: [0.6, 0.8, -0.8] } };
}
export function P104(api, opts = {}) {
  api.part('1', api.sub('P106', opts));
  const y = C.YT + TB.h;
  liste(api, opts)('2', T(G(disque(0.0125, y - 0.0975, y - 0.004, 'zinc', 'y', [0, 0, 0], 26), disque(0.0165, y - 0.0045, y + 0.0002, 'zinc', 'y', [0, 0, 0], 28)), [0, 0, TB.za]), [0, 0.16, 0]);
  return { view: { dir: [0.6, 0.8, -0.8] } };
}

// ------------------------------------------------ P146 (mors Ø5 po) et P048 roues (mors Ø3,5 po)
/** Mors : bloc de 228 × 76 mm chanfreiné, demi-alésage, trou d'axe et logement de l'œil de tige. */
function mors(r, m = M.fonte) {
  const y = C.YT, h = 0.0375, X = 0.1005, Lz = 0.16, c = 0.012;
  const ct = [[X - c, 0.0009], ...arcs(0, 0, r, 0.8, 179.2, 30), [-X + c, 0.0009], [-X, 0.0009 + c], [-X, Lz], [X, Lz], [X, 0.0009 + c]];
  const n = 0.026, ouv = [...ct.slice(0, -3), [-X, Lz], [-n, Lz], [-n, 0.088], [n, 0.088], [n, Lz], [X, Lz], [X, 0.0009 + c]];
  const tr = [[0, TB.za, 0.0133]];
  return G(ty(ct, 0.0215, m, { y: y + h - 0.01075, trous: tr, bevel: 0.0008 }), ty(ct, 0.0215, m, { y: y - h + 0.01075, trous: tr, bevel: 0.0008 }), ty(ouv, 2 * h - 0.043, m, { y }));
}
const racleurCaoutchouc = (r, y0, y1) => tourne([[r, y0 + 0.012], [r + 0.004, y0 + 0.008], [0.082, y0], [0.15, y0], [0.15, y1], [0.114, y1], [0.108, y1 - 0.004], [0.104, y1 - 0.02], [r + 0.018, y1 - 0.02], [r + 0.012, y1 - 0.014], [r + 0.002, y1 - 0.016], [r, y1 - 0.022], [r, y0 + 0.012]], M.caoutchouc, 'y', undefined, 56);
const membrane = (r, y, n = 6, k = 1) => ty(Array.from({ length: 60 }, (_, i) => { const a = (i / 60) * 2 * PI; return [0.1495 * k * Math.cos(a), 0.1495 * k * Math.sin(a)]; }), 0.005, M.caoutchouc, { y, trous: [[0, 0, r], ...Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI + 0.52; return [0.134 * k * Math.cos(a), 0.134 * k * Math.sin(a), 0.005]; })] });
const fentes = (r, y) => [0, 1, 2, 3].map((i) => { const a = (i * PI) / 2 + 0.5; return T(G(S.box(0.026, 0.0054, 0.0012, 'black', { pos: [r + 0.013, 0, 0] }), S.cyl(0.0024, 0.0054, 'black', { seg: 10, pos: [r + 0.027, 0, 0] })), [0, y, 0], [0, a, 0]); });
export function jeuMors(api, opts, r, y0, refs, { ym = y0 - 0.0815, k = 1 } = {}) {
  const p = liste(api, opts, [refs.membrane]), j = mors(r);
  p.n(refs.mors, [j, T(G(mors(r)), [0, 0, 0], [0, PI, 0])], (i) => [0, 0.06, i ? -0.12 : 0.12]);
  p(refs.joint, racleurCaoutchouc(r, y0 - 0.05, y0 - 0.0125), [0, -0.12, 0]);
  p(refs.membrane, [membrane(r * 0.97, ym, 6, k), fentes(r * 0.97, ym)], [0, -0.2, 0]);
  return { view: { dir: [0.7, 0.7, 0.9] } };
}

// ------------------------------------------------ P110, P112 : brides porte-vérins (+Z pour P112, −Z pour P110)
const HC = 0.0635, LB = 0.16, ZA = 0.137, EP = 0.0254; // caisson 5 po, axe du vérin à 137 mm de la face
/** Origine : axe des mors sur la face d'appui contre le flanc du corps ; la bride s'éloigne vers +z local. */
function bride(contour, trous) {
  const g = [tz(conge(contour, 0.022), EP, R, { z: EP / 2, trous: [[0, 0, 0.049], ...trous.map(([a, b]) => [a, b, 0.0098])] })];
  const cs = rr(2 * HC, 2 * HC, 0.019, 5), ci = rr(2 * HC - 0.019, 2 * HC - 0.019, 0.0095, 5);
  g.push(tz(cs, LB - EP, R, { z: EP + (LB - EP) / 2, trous: [ci] }));
  for (const s of [-1, 1]) {
    g.push(cylE('x', s * HC, s * 0.079, 0.0255, 0, ZA, R, 28), ty([[s * (HC - 0.002), EP], [s * 0.112, EP], [s * 0.112, EP + 0.012], [s * 0.078, ZA - 0.004], [s * (HC - 0.002), ZA - 0.004]], 0.0127, R, { y: 0.0 }));
    g.push(S0([[s * (HC + 0.001), -HC + 0.018, EP], [s * (HC + 0.001), HC - 0.018, EP]], 0.007, R), S0([[-HC + 0.018, s * (HC + 0.001), EP], [HC - 0.018, s * (HC + 0.001), EP]], 0.007, R));
  }
  return g;
}
const AXE = () => G(cylE('x', -0.0885, 0.079, 0.01585, 0, ZA, 'zinc', 28), cylE('x', 0.079, 0.0865, 0.0225, 0, ZA, 'zinc', 30), cylE('x', 0.0865, 0.092, 0.016, 0, ZA, 'zinc', 24));
function quincaille(p, k, tr) {
  p(k.axe, AXE(), [0.2, 0, 0]);
  p.n(k.bague, [-1, 1].map((s) => bague(0.01905, 0.01605, s > 0 ? 0.0575 : -0.0795, s > 0 ? 0.0795 : -0.0575, M.laiton, 'x', [0, 0, ZA], 28)), (i) => [i ? 0.1 : -0.1, 0, 0]);
  p(k.vis6, T(vers(visH(0.00635, 0.0445), [-0.0845, 0.0175, 0], eY), [0, 0, ZA]), [-0.05, 0.06, 0]);
  p.n(k.r6, [1, -1].map((s) => vers(rond(0.00635, 0.0014), [-0.0845, s * 0.016, ZA], [0, s, 0])), (i) => [-0.05, i ? -0.04 : 0.04, 0]);
  p(k.e6, vers(ecrouH(0.00635, 0, { nylon: true }), [-0.0845, -0.0175, ZA], [0, -1, 0]), [-0.05, -0.06, 0]);
  p.n(k.r19, tr.map(([a, b]) => vers(rond(0.01905, 0.0035), [a, b, EP], [0, 0, 1])), [0, 0, 0.07]);
  p.n(k.v19, tr.map(([a, b]) => vers(visH(0.01905, 0.0445), [a, b, EP + 0.0035], [0, 0, 1])), [0, 0, 0.12]);
}
/** P110 : bride simple, trois vis de 3/4. Bâtie vers −Z ; origine : axe des mors, face d'appui. */
export function P110(api, opts = {}) {

  const tr = [[0.16, -0.012], [-0.172, 0.052], [0.012, -0.132]];
  const ct = [[0.19, -0.05], [0.19, 0.055], [0.14, 0.119], [-0.18, 0.119], [-0.212, 0.08], [-0.212, 0.01], [-0.16, -0.07], [-0.05, -0.168], [0.05, -0.168]].reverse();
  const loc = { part: (r, o, e = [0, 0, 0], x) => api.part(r, fondre(T(G(o), [0, 0, 0], [0, PI, 0])), [-e[0], e[1], -e[2]], x) };
  const p = liste(loc, opts, ['6', '7', '3']), mir = (a) => a.map(([x, y]) => [-x, y]);
  p('2', bride(mir(ct).reverse(), mir(tr)));
  quincaille(p, { axe: '1', bague: '3', vis6: '4', v19: '5', r6: '6', r19: '7', e6: '8' }, mir(tr));
  return { view: { dir: [-0.8, 0.6, -1] } };
}
export const TAIL = { x: 0.105, y: 0.132, z: 0.243 }; // œil de fond des vérins de cales, dans le repère de P112
/** P112 : bride côté plaque à cales, deux flasques porte-vérins, quatre vis de 3/4. Bâtie vers +Z. */
export function P112(api, opts = {}) {
  const p = liste(api, opts, ['7', '8', '3']), tr = [[-0.172, 0.012], [0.16, -0.03], [0.012, -0.132], [0.165, 0.137]];
  const ct = [[0.19, -0.075], [0.19, 0.165], [0.139, 0.165], [0.139, 0.1], [0.12, 0.092], [-0.17, 0.092], [-0.212, 0.06], [-0.212, -0.02], [-0.16, -0.075], [-0.05, -0.168], [0.05, -0.168]].reverse();
  const { x, y, z } = TAIL, joue = conge([[EP, -0.004], [EP, 0.092, 0.004], [EP - 0.012, 0.098, 0.004], [EP - 0.012, 0.117, 0.008], [z - 0.05, 0.117, 0.004], [z - 0.0315, 0.117, 0.003]], 0);
  const pj = [...joue, ...arcs(z, y, 0.0315, 180, 0, 12), [z + 0.0315, 0.05], ...arcs(z + 0.012, 0.052, 0.0195, 0, -80, 5), [EP, -0.004]];
  p('2', [bride(ct, tr), ...[-1, 1].map((s) => tx(pj, 0.0254, R, { x: s * (x), trous: [[z, y, 0.0127]] })), ...[-1, 1].map((s) => S0([[s * (x + 0.0135), 0, EP], [s * (x + 0.0135), 0.09, EP]], 0.007, R))]);
  quincaille(p, { axe: '1', bague: '3', vis6: '5', v19: '6', r6: '7', r19: '8', e6: '9' }, tr);
  p.n('4', [-1, 1].map((s) => bague(0.0126, 0.0096, s * x - 0.0127, s * x + 0.0127, M.laiton, 'x', [0, y, z], 26)), (i) => [i ? 0.1 : -0.1, 0.04, 0]);
  return { view: { dir: [-0.8, 0.7, 1] } };
}

// ------------------------------------------------ vérins des mors et des cales, axes à plat (repères de P098 et de P032)
/** Vérin des mors, côté s = ± 1 : fond dans la bride, tige à œil vertical dans le tube porte-mors. */
export function verinMors(s, leger) {
  const y = C.YT, zp = C.zJ + ZA, z0 = zp - 0.022, z1 = 0.29, f = (z) => s * z, m = M.noir, g = [];
  const cyl = (a, b, r, mm, seg = leger ? 24 : 40) => cylE('z', f(a), f(b), r, 0, y, mm, seg);
  g.push(cyl(z1, z0, 0.0475, m), cyl(z1 - 0.004, z1 + 0.018, 0.0487, m), cyl(z1 - 0.012, z1, 0.03, m), cyl(TB.za + 0.016, z1, 0.0159, 'chrome', 26), cyl(TB.za + 0.014, TB.za + 0.05, 0.0185, U, 26));
  g.push(cylE('x', -0.0195, 0.0195, 0.027, y, f(zp), m, 28), T(bague(0.0222, 0.0128, y - 0.0165, y + 0.0165, U, 'y', [0, 0, 0], 28), [0, 0, f(TB.za)]));
  g.push(bossage([0, y - 0.0585, f(z0 - 0.016)], [0, -1, 0], 0.0125, 0.013, m), bossage([0, y - 0.0585, f(C.zJ + EP + 0.02)], [0, -1, 0], 0.0125, 0.013, m));
  return { g, fond: [0, y - 0.0585, f(z0 - 0.016)], tige: [0, y - 0.0585, f(C.zJ + EP + 0.02)] };
}
/** Fentes du dessous des caissons pour les raccords : dessinées en creux. */
export const CALES = { x: TAIL.x, y: C.YT + TAIL.y, z: C.zJ + TAIL.z, zt: 0.262 };
/** Vérin de cales Ø2 po : chape au fond (axe 5), œil de tige sur la plaque ; orifices vers l'axe de la machine (−s x). */
export function verinCales(s, leger) {
  const { x, y, z, zt } = CALES, X = s * x, g = [], m = M.noir, c = (a, b, r, mm, seg = leger ? 22 : 36) => cylE('z', a, b, r, X, y, mm, seg);
  const zf = z - 0.034, zh = 0.392;
  g.push(c(zh, zf, 0.0286, m), c(zf - 0.0055, zf - 0.002, 0.0305, m), c(zf + 0.0005, zf + 0.0035, 0.0305, m), c(zh - 0.002, zh + 0.014, 0.0295, m), c(zh - 0.011, zh, 0.0205, m), c(zt + 0.045, zh, 0.0127, 'chrome', 24));
  for (const k of [-1, 1]) g.push(tx([...arcs(z, y, 0.0225, -90, 90, 10), [zf, y + 0.0225], [zf, y - 0.0225]], 0.0125, m, { x: X + k * 0.0205, trous: [[z, y, 0.0097]] }));
  g.push(T(S.nut(0.026, 0.011, 'zinc', { axis: 'z' }), [X, y, zt + 0.0505]), c(zt + 0.018, zt + 0.045, 0.0135, U, 24), bague(0.0225, 0.0098, X - 0.0125, X + 0.0125, U, 'x', [0, y, zt], 30), bague(0.0148, 0.0098, X - 0.0131, X + 0.0131, 'chrome', 'x', [0, y, zt], 26));
  const p = [zf - 0.022, zh + 0.03].map((q) => [X - s * 0.0425, y, q]);
  for (const q of p) g.push(bossage(q, [-s, 0, 0], 0.0118, 0.016, m));
  return { g, fond: p[0], tige: p[1] };
}
/** Axe à plaquette d'arrêt et sa vis fraisée (axe 5 / vis 21 de P098 ; 3 / 14 de P032). */
export function axeChape(s, z, y, x) {
  const X = s * x, a = [cylE('x', X - 0.032, X + 0.032, 0.0095, y, z, 'zinc', 24), G(tx(patte(z, y, 0.0125, 0.55, -0.83, 0.03, 0.0125), 0.005, 'zinc', { x: X + 0.0345 }))];
  return { axe: a, vis: vers(visF(0.0095, 0.0158), [X + 0.0372, y, z], [1, 0, 0]) };
}
/** Raccords des vérins de mors et de cales. ref : { coude, droit }. Rend les prises. */
export function raccordsMors(p, ref, vm, vc, ecl = 0.06) {
  const q = {}, coudes = [], droits = [];
  for (const [n, v, s] of [['D', vm[1], 1], ['G', vm[0], -1]]) {
    const a = jic(v.fond, [0, -1, 0], { sort: [0, 0, s] }), b = jic(v.tige, [0, -1, 0]); coudes.push(a.o); droits.push(b.o); q[`mors${n}fond`] = a.q; q[`mors${n}tige`] = b.q;
  }
  for (const [n, v, s] of [['Av', vc[1], 1], ['Ar', vc[0], -1]]) {
    const a = jic(v.fond, [-s, 0, 0], { sort: s > 0 ? [0, 0, -1] : [0, 1, 0] }), b = jic(v.tige, [-s, 0, 0], { sort: s > 0 ? [0, 0, 1] : [0, 1, 0] });
    coudes.push(a.o, b.o); q[`cales${n}fond`] = a.q; q[`cales${n}tige`] = b.q;
  }
  p.n(ref.coude, coudes, (i) => (i < 2 ? [0, -ecl, 0] : [0, ecl, 0])); p.n(ref.droit, droits, [0, -ecl, 0]);
  return q;
}
export const ecrouAxe = ecrouH;

// ------------------------------------------------ P044 / P046 roues : plaque à cales en fourche
/** Origine : axe du trou, dessous du corps ; plaque reculée, comme sur P092 (elle avance de 130 mm vers le trou pour tenir la tige). plat : ouverture (3,75 ou 3 po). */
export function plaqueCales(api, opts, plat) {
  const p = liste(api, opts), w = plat / 2, X = 0.1225, y0 = C.H + 0.0008, e = 0.0265, { x, y, zt } = CALES;
  const zi = 0.137, zm = 0.215, zf = 0.352, ch = 0.026, bras = X - w > 0.075 ? 0.03 : 0.022;
  const demi = [[X, zf], [X, zi + ch], [X - ch - 0.002, zi], [w + bras * 0.1, zi], [w, zi + 0.004], [w, zm - 0.03]];
  const ct = [...demi, ...arcs(0, zm - 0.03 + 0, w, 0, 180, 16).map(([a, b]) => [a, zm - 0.03 + (b - zm + 0.03) * 0.55]), ...demi.map(([a, b]) => [-a, b]).reverse()];
  const lug = (cx) => tx(conge([[zt + 0.024, y0 + e], [zt + 0.024, y0 + e + 0.052, 0.007], [zt - 0.024, y0 + e + 0.052, 0.007], [zt - 0.024, y0 + e]], 0), 0.0127, U, { x: cx, trous: [[zt, y, 0.0111]] });
  p('1', [ty(ct, e, U, { y: y0 + e / 2, bevel: 0.0008 }), ...[-1, 1].flatMap((s) => [-1, 1].map((k) => lug(s * x + k * 0.0205))), ...[-1, 1].flatMap((s) => [-1, 1].map((k) => S0([[s * x + k * 0.0285, y0 + e, zt - 0.022], [s * x + k * 0.0285, y0 + e, zt + 0.022]], 0.006, U)))]);
  p.n('3', [-1, 1].flatMap((s) => [-1, 1].map((k) => bague(0.0111, 0.0096, s * x + k * 0.0205 - 0.0063, s * x + k * 0.0205 + 0.0063, M.laiton, 'x', [0, y, zt], 24))), (i) => [(i % 2 ? 1 : -1) * 0.04, 0.05, 0]);
  const a = [-1, 1].map((s) => axeChape(s, zt, y, x));
  p.n('2', a.map((v) => v.axe), (i) => [i ? 0.13 : 0.1, 0.02, 0]); p.n('4', a.map((v) => v.vis), (i) => [i ? 0.17 : 0.14, 0.02, 0]);
  return { view: { dir: [0.8, 0.8, 1] } };
}
export const POUCE = PO; export { D };
