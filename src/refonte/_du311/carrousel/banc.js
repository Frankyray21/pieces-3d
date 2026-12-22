// Banc de soupapes du carrousel : P140 (banc monté), P142 (bloc du bras et ses raccords), P144 (soupape de séquence), P146 (distributeur
// et ses raccords), P148 (distributeur PVG 32 à trois tranches). Repères dans l'orientation montée : X avant, Z vers le mât.
// P140 : origine au centre des quatre vis du support de P136, dessous de l'étrier. P142, P144 : centre du bloc en Z, face des orifices X = 0,
// dessous Y = 0. P146, P148 : face arrière X = 0, mi-hauteur de la pile, entrée en bas. Tranches depuis l'entrée : bras, pinces, rotation du barillet.
import * as B from '../soupapes/base.js';
import { distributeur, or, fixations } from '../soupapes/pvg.js';
import { conge, tz, tx, arc, repete } from '../outils.js';
import { brideP } from '../mat-std/commun.js';
import { ori } from '../mat-tvk/commun.js';
const { S, G, T, V, PI, M, ty, base, atelier, leger, D, C, CT, TT, visser, noye, marque, vers, orifice, J, bloc, etat } = B;
const R = 'rougeMRI', INV = base([1, 0, 0], [0, -1, 0], [0, 0, -1]);
/** Point du dessin de P144 : l depuis le bout CSR (−Z), h depuis la face des orifices (vers −X), t depuis le dessous. */
const LB = 0.209, q3 = (l, h, t) => [-h, t, l - LB / 2], HB = 0.1205, HD = 0.106, TB = 0.072;
const OR = { PA: [0.062, 0, 0.049], CLR: [0.103, 0, 0.032], PB: [0.1263, 0, 0.0135], CLP: [0.147, 0, 0.032], T: [0.1926, 0, 0.0337] };
const OZ = { CSR1: [0, 0.1005, 0.0525], CSR2: [0, 0.054, 0.0525], CSP: [0, 0.0587, 0.013] };
const FIX = [[0.1896, 0.058], [0.0454, 0.0375]], AV = [1, 0, 0], BT = [0, 0, -1];

function P144(api, o = {}) {
  const A = atelier(api, o), al = M.alu, z0 = -LB / 2, z1 = LB / 2, zc = z1 - 0.11;
  const b = [ty([[0, z0], [0, z1], [-HD, z1], [-HD, zc], [-HB, zc], [-HB, z0]].reverse(), TB, al, { y: TB / 2, bevel: etat.leger ? 0 : 0.0006, trous: etat.leger ? [] : FIX.map(([l, h]) => [-h, l - LB / 2, 0.0088]) })];
  for (const [k, q] of Object.entries(OR)) { b.push(vers(orifice(J[k === 'PA' ? 8 : 6]), q3(...q), AV)); if (!etat.leger) b.push(marque(k, 0.007, [0.0003, q[2] + 0.02, q[0] - LB / 2], [0, PI / 2, 0])); }
  for (const [k, q] of Object.entries(OZ)) { b.push(vers(orifice(J[6]), q3(...q), BT)); if (!etat.leger) b.push(marque(k, 0.007, [-q[1] + 0.02, q[2], z0 - 0.0003], [0, PI, 0])); }
  if (!etat.leger) b.push(marque('CX036335', 0.007, [-HD - 0.0003, 0.012, 0.075], [0, -PI / 2, 0]), marque('SCCA', 0.006, [-0.055, 0.019, z1 + 0.0003], [0, 0, 0]), marque('SCCA1', 0.006, [-0.055, 0.055, z1 + 0.0003], [0, 0, 0]));
  A('4', b, [0, 0, 0]);
  // cartouches : séquence réglable (T-11A), clapets pilotés (T-163A), diviseur (T-31A)
  const seq = S.lathe([[0, 0], [0.0142, 0], [0.0142, 0.0035], [0.0165, 0.0035], [0.0165, 0.0385], [0.0125, 0.04], [0.0125, 0.0435], [0.0098, 0.0435], [0.0098, 0.0455], [0.0088, 0.046], [0.0088, 0.05], [0.0052, 0.0505], [0.0052, 0.064], [0.0045, 0.0655], [0.0022, 0.0655], [0.0022, 0.062], [0, 0.062]], 'zinc', { seg: etat.leger ? 8 : 24 });
  const cart = (s, h) => G(S.cyl(s * 0.52, 0.003, 'zinc', { seg: etat.leger ? 8 : 24, pos: [0, 0.0015, 0] }), S.nut(s, h, 'zinc', { pos: [0, 0.003 + h / 2, 0] }), etat.leger ? null : S.cyl(s * 0.42, 0.0006, 'zinc', { seg: 24, pos: [0, 0.0032 + h, 0] }));
  A.n('1', [[LB, 0.031, 0.019], [LB, 0.031, 0.053]].map((q) => vers(G(seq.clone(), etat.leger ? null : S.nut(0.0286, 0.022, 'zinc', { pos: [0, 0.0155, 0] }), S.nut(0.0143, 0.005, 'zinc', { pos: [0, 0.0475, 0] })), q3(...q), [0, 0, 1])), [0, 0, 0.09]);
  A.n('2', [[0.051, HB, 0.0214], [0.08, HB, 0.018], [0.1446, HD, 0.0505], [0.114, HD, 0.045]].map((q) => vers(cart(0.0222, 0.0155), q3(...q), [-1, 0, 0])), [-0.08, 0, 0]);
  A('3', vers(cart(0.0254, 0.017), q3(0.0234, HB, 0.052), [-1, 0, 0]), [-0.12, 0, 0]);
  A('5', noye(J[4], q3(0.1947, 0.0175, TB), [0, 1, 0]), [0, 0.06, 0]);
  const c6 = [[[0.0815, 0.0175, TB], [0, 1, 0]], [[0, 0.0157, 0.0273], BT], [[0.028, 0.078, 0], [0, -1, 0]], [[0.111, 0.056, 0], [0, -1, 0]], [[0.1507, 0.057, 0], [0, -1, 0]], [[0.028, 0, 0.029], AV]], c8 = [[[0.1247, 0.0755, TB], [0, 1, 0]], [[0.0598, 0.092, TB], [0, 1, 0]], [[LB, 0.0905, 0.015], [0, 0, 1]], [[LB, 0.0743, 0.0476], [0, 0, 1]], [[0.171, 0, 0.0555], AV], [[0.1715, 0, 0.013], AV]];
  A.n('6', c6.map(([q, d]) => noye(J[6], q3(...q), d)), (i) => c6[i][1].map((v) => v * 0.05)); A.n('7', c8.map(([q, d]) => noye(J[8], q3(...q), d)), (i) => c8[i][1].map((v) => v * 0.05));
  for (const [k, q] of Object.entries(OR)) A.q(k, { p: q3(...q), d: AV }); for (const [k, q] of Object.entries(OZ)) A.q(k, { p: q3(...q), d: BT });
  return A.vue([0.6, 0.5, -1]);
}
/** Coude tournant à 45° sur le nez q, sortie vers s. */
function CT45(a, q, s) {
  const r = J[a], w = r * 1.8, p = V(q.p).addScaledVector(V(q.d), -r * 1.3).toArray(), y = r * 1.6 + w * 0.5, an = PI / 4;
  const g = G(S.nut(r * 2.75, r * 1.45, 'zinc', { pos: [0, r * 0.72, 0] }), S.cyl(r * 1.12, r * 0.5, 'zinc', { seg: 14, pos: [0, r * 1.6, 0] }), T(S.box(w, w, w, 'zinc', etat.leger ? {} : { r: w * 0.17 }), [0, y, 0], [0, 0, -an / 2]), T(G(B.male(r, w * 0.5)), [0, y, 0], [0, 0, -an]));
  const m = B.repere(p, q.d, s), l = w * 0.5 + r * 1.8, u = V([Math.sin(an) * l, y + Math.cos(an) * l, 0]).applyMatrix4(m), d = V([Math.sin(an), Math.cos(an), 0]).transformDirection(m);
  return { o: vers(g, p, q.d, s), q: { p: u, d } };
}
function P142(api, o = {}) {
  const A = atelier(api, o); A.sub('1', 'P144', null, [0, 0, 0]);
  const f = Object.fromEntries(['CSR1', 'CSR2', 'CSP'].map((k) => [k, D(6, 6, q3(...OZ[k]), BT)])); for (const k of ['CLR', 'CLP']) f[k] = D(6, 6, q3(...OR[k]), AV);
  const l7 = ['CSR1', 'CSR2', 'CSP', 'CLR', 'CLP']; A.n('7', l7.map((k) => f[k].o), (i) => (i < 3 ? [0, 0, -0.06] : [0.06, 0, 0]));
  const c45 = CT45(6, f.CSR1.q, [-1, 0, 0]); A('2', c45.o, [0, 0, -0.12]);
  const r = CT(6, f.CLR.q, [0, -0.75, -0.6]), p = CT(6, f.CLP.q, [0, -0.75, -0.6]); A.n('3', [r.o, p.o], [0.12, 0, 0]);
  const t = C(6, 6, q3(...OR.T), AV, [0, -1, 0]), pb = C(6, 6, q3(...OR.PB), AV, [0, 0.2, -1]), pa = C(8, 6, q3(...OR.PA), AV, [0, 0, -1]);
  A.n('5', [t.o, pb.o], [0.07, 0, 0]); A('6', pa.o, [0.07, 0, 0]);
  const t1 = TT(6, f.CSP.q, [0, -1, 0]), t2 = TT(6, t.q, [0.35, 0, -1]); A.n('4', [t1.o, t2.o], (i) => (i ? [0.07, -0.08, 0] : [0, 0, -0.14]));
  const vb = FIX.map(([l, h]) => visser(0.0095, 0.0826, q3(l, h, 0), [0, -1, 0]));
  A.n('8', vb.map((x) => x.v), [0, -0.14, 0]); A.n('9', vb.map((x) => x.w), [0, -0.1, 0]);
  A.q('CSR1', c45.q); A.q('CSR2', f.CSR2.q); A.q('CSP1', t1.droit); A.q('CSP2', t1.cote); A.q('CLR', r.q); A.q('CLP', p.q); A.q('T1', t2.droit); A.q('T2', t2.cote); A.q('PA', pa.q); A.q('PB', pb.q);
  return A.vue([0.8, -0.35, -1]);
}
/** Trois tranches sans levier, bouchons LS à l'arrière. */
const P148 = (api, o = {}) => distributeur(api, o, INV, { e: '7', f: '2', k: '8', gen: 2, lx: false, t: ['3', '3', '6'].map((t) => ({ c: '4', t, ls: true, lsBouche: true, h: '1', m: '5' })) });
/** Point ou direction du distributeur (repère de la fabrique) vers le repère monté. */
const inv = ([x, y, z]) => [x, -y, -z], N = 3, port = (k, i) => { const q = or[k](N, i); return [inv(q.p), inv(q.d)]; };
function P146(api, o = {}) {
  const A = atelier(api, o), h = [0, 0, 1]; A.sub('1', 'P148', null, [0, 0, 0]);
  const T8 = C(12, 8, ...port('T'), [0, -0.12, 1]), P8 = D(12, 8, ...port('P')), Pc = CT(8, P8.q, [0, -0.25, 1]), LS = D(5, 6, ...port('LS')), d7 = [], c2 = [], c4 = [], n4 = [], n2 = [];
  // orifice A (côté −Z) et B (côté +Z) de chaque tranche ; coudes courts en bas vers +Z, tranche du haut vers −Z
  for (let i = 0; i < N; i++) { const haut = i === 2, s = haut ? [0, 0.12, -1] : h, court = haut ? 'A' : 'B', long = haut ? 'B' : 'A'; const a = C(10, 6, ...port(court, i), s), d = D(10, 6, ...port(long, i)), t = CT(6, d.q, haut ? [0, 0.12, -1] : [0, -0.12, 1]); c4.push(a.o); d7.push(d.o); c2.push(t.o); n4.push([`${court}${i + 1}`, a.q]); n2.push([`${long}${i + 1}`, t.q]); }
  A.n('7', d7, [0.05, 0, 0]); A.n('2', c2, [0.11, 0, 0]); A.n('4', c4, [0.06, 0, 0]); A('5', T8.o, [0.06, 0, 0]); A('8', P8.o, [0.05, 0, 0]); A('3', Pc.o, [0.11, 0, 0]); A('6', LS.o, [0, 0, 0.05]);
  const vb = fixations(N).map((q) => { const [x, y, z] = inv(q); return visser(0.0079, 0.0191, [x - 0.0064, y, z], [-1, 0, 0], 0.0016); });
  A.n('9', vb.map((x) => x.v), [-0.08, 0, 0]); A.n('10', vb.map((x) => x.w), [-0.05, 0, 0]);
  for (const [k, q] of [...n4, ...n2]) A.q(k, q); A.q('T', T8.q); A.q('P', Pc.q); A.q('LS', LS.q);
  return A.vue([1, 0.5, 0.8]);
}

// ------------------------------------------------------------------ banc monté
const EP = 0.0064, XB = -0.0905, HE = 0.3165, YP = HE + 0.0127, XC = 0.157;
const obl = (x, y, l, r, v = false) => { const d = Math.max(0, l / 2 - r), n = etat.leger ? 5 : 12; return v ? [...arc(x, y + d, r, 0, 180, n), ...arc(x, y - d, r, 180, 360, n)] : [...arc(x + d, y, r, -90, 90, n), ...arc(x - d, y, r, 90, 270, n)]; };
/** Profil d'épaisseur constante le long d'une ligne pliée (x, y), extrudé selon Z. */
const plis = (l, t, w, z, r) => { const n = l.length, N2 = l.map((_, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(n - 1, i + 1)], f = (p, q) => { const k = Math.hypot(q[0] - p[0], q[1] - p[1]); return [-(q[1] - p[1]) / k, (q[0] - p[0]) / k]; }; if (i === 0) return f(l[0], l[1]); if (i === n - 1) return f(l[n - 2], l[n - 1]); const u = f(a, l[i]), v = f(l[i], b), k = 1 + u[0] * v[0] + u[1] * v[1]; return [(u[0] + v[0]) / k, (u[1] + v[1]) / k]; }); const cote = (s) => l.map((p, i) => [p[0] + (N2[i][0] * s * t) / 2, p[1] + (N2[i][1] * s * t) / 2, i && i < n - 1 ? Math.max(0.0006, r + 0.0) : 0]); return tz(conge([...cote(1), ...cote(-1).reverse()], 0, etat.leger ? 2 : 5), w, R, { z, bevel: etat.leger ? 0 : 0.0006 }); };
export const FIXB = [-0.0505, 0.0505].flatMap((x) => [-0.1325, 0.1325].map((z) => [x, z]));

function P140(api, o = {}) {
  const A = atelier(api, o), lg = etat.leger, yv = 0.152, zv = -0.034, W = 0.338, xm = XB + EP, haut = [0, 0.32, 0];
  // 1 : étrier en U ; ailes vers l'avant, plaque percée pour le distributeur (jours de réglage et lumières de refroidissement)
  { const t = EP, x0 = XB + t / 2, x1 = 0.0725, fz = fixations(N).map((q) => inv(q)), tr = [];
    if (!lg) { for (let i = 0; i < 4; i++) tr.push(obl(-0.12, 0.088 + i * 0.043, 0.046, 0.0085)); for (const [z, y] of [[0.0, 0.235], [0.036, 0.21], [-0.03, 0.18], [0.03, 0.163], [-0.004, 0.147], [0.045, 0.132], [0.012, 0.11], [-0.032, 0.1], [0.05, 0.085], [0.0, 0.07]]) tr.push([z, y, 0.0092]); for (const [, y, z] of fz) tr.push([z + zv, y + yv, 0.0048]); }
    const p = [plis([[x1, HE - t / 2], [x0, HE - t / 2], [x0, HE - 0.05]], t, W, 0, 0.014), plis([[x0, 0.05], [x0, t / 2], [x1, t / 2]], t, W, 0, 0.014), tx([[-W / 2, 0.0499], [W / 2, 0.0499], [W / 2, HE - 0.0499], [-W / 2, HE - 0.0499]], t, R, { x: x0, trous: tr, bevel: lg ? 0 : 0.0005 })];
    if (!lg) for (const [x, z] of FIXB) p.push(S.cyl(0.0068, 0.0004, 'black', { seg: 16, pos: [x, t + 0.0001, z] }));
    A('1', p, [-0.12, 0, 0]); }
  // 3 : tirants en C, en avant du distributeur, pieds boulonnés sur les ailes
  { const t = 0.0095, w = 0.05, x1 = 0.098, r = 0.018, c = (z) => { const y0 = EP + t / 2, y1 = HE - EP - t / 2; return plis([[0.03, y0], [x1 - 0.022, y0], [x1, y0 + 0.028], [x1, y1 - 0.028], [x1 - 0.022, y1], [0.03, y1]], t, w, z, r); }; A.n('3', [-1, 1].map((s) => c(s * 0.1325)), (i) => [0.16, 0, i ? 0.06 : -0.06]); }
  const vb = (ref, rw, l, d, L, eW, k) => { const b = l.map(([q, n]) => visser(d, L, q, n, 0.0022)); A.n(ref, b.map((x) => x.v), k); A.n(rw, b.map((x) => x.w), k.map((v) => v * 0.75)); void eW; };
  const [xa, xb] = [-0.0505, 0.0505], zz = [-0.1325, 0.1325], bas = [0, 0.1, 0], dess = [0, -0.1, 0];
  vb('12', '19', zz.map((z) => [[xa, HE - EP, z], [0, -1, 0]]), 0.0127, 0.0254, 0, dess); vb('13', '19', zz.map((z) => [[xb, HE - EP - 0.0095, z], [0, -1, 0]]), 0.0127, 0.0318, 0, dess);
  vb('14', '17', zz.map((z) => [[xa, EP, z], [0, 1, 0]]), 0.0127, 0.0381, 0, bas); vb('15', '17', zz.map((z) => [[xb, EP + 0.0095, z], [0, 1, 0]]), 0.0127, 0.0445, 0, bas);
  // 5 : plaque à lumières
  { const h = 0.2025, x = (u) => XC + u, tr = lg ? [] : [obl(XC - 0.115, 0.0, 0.245, 0.032, true), obl(XC + 0.03, 0.045, 0.14, 0.032, true), obl(XC + 0.02, -0.125, 0.115, 0.0225), obl(XC + 0.15, 0.06, 0.17, 0.026, true), ...[-0.188, 0.188].flatMap((u) => [-0.17, 0.17].map((z) => [XC + u, z, 0.0035]))];
    A('5', ty(conge([[x(-0.2025), -h, 0.012], [x(0.2025), -h, 0.014], [x(0.2025), h, 0.014], [x(-0.2025), h, 0.012], [x(-0.2025), 0.158, 0.006], [x(-0.2235), 0.158, 0.008], [x(-0.2235), -0.158, 0.008], [x(-0.2025), -0.158, 0.006]].reverse(), 0, lg ? 2 : 5), 0.0127, R, { y: HE + 0.00635, trous: tr, bevel: lg ? 0 : 0.001 }), [0, 0.18, 0]); }
  const ps = [];
  const sv = A.sub('7', 'P146', base([1, 0, 0], [0, 1, 0], [0, 0, 1]).setPosition(xm, yv, zv), [0.08, -0.25, 0]), sm = A.sub('6', 'P142', base([1, 0, 0], [0, 1, 0], [0, 0, 1]).setPosition(0.2845, HE - TB, 0), [0.25, -0.15, 0]);
  for (const [s, k] of [[sv, 'D'], [sm, 'M']]) for (const [n, q] of Object.entries(s.userData.view?.prises || {})) ps.push([`${k}_${n}`, { p: V(q.p).add(s.position), d: V(q.d) }]);
  for (const [n, q] of ps) A.q(n, q);
  // 8 : boîte couchée, porte en haut, presse-étoupe vers l'avant ; 4 : capot
  A.sub('8', 'P150', base([0, 0, -1], [-1, 0, 0], [0, 1, 0]).setPosition(XC, YP, 0), haut, { monte: true });
  const yb = YP + 0.0016, b9 = [-0.185, 0.185].flatMap((u) => [-0.1185, 0.1185].map((z) => visser(0.0064, 0.0127, [XC + u, yb, z], [0, 1, 0], 0.0014)));
  A.n('9', b9.map((x) => x.v), [0, 0.36, 0]); A.n('16', b9.map((x) => x.w), [0, 0.34, 0]);
  { const x0 = -0.036, x1 = 0.372, zc = 0.1785, y0 = YP, y1 = YP + 0.186, t = 0.0032, m = (x0 + x1) / 2, p = [];
    p.push(ty(conge([[x0, -zc], [x1, -zc], [x1, zc], [x0, zc]].reverse().map((q) => [...q, 0.003]), 0, 3), t, R, { y: y1 - t / 2, trous: lg ? [] : [obl(m, 0, 0.17, 0.056), obl(x0 + 0.05, 0, 0.085, 0.0105, true), obl(x1 - 0.05, 0, 0.085, 0.0105, true)] }));
    for (const s of [-1, 1]) p.push(tz([[x0, y0 + t], [x1, y0 + t], [x1, y1 - t], [x0, y1 - t]], t, R, { z: s * (zc - t / 2), trous: [obl(m, (y0 + y1) / 2 + 0.01, 0.205, 0.0375)] }), ty(conge([[x0, zc - t], [x1, zc - t], [x1, zc + 0.024, 0.014], [x1 - 0.05, zc + 0.024, 0.01], [x1 - 0.062, zc + 0.004, 0.004], [x0 + 0.062, zc + 0.004, 0.004], [x0 + 0.05, zc + 0.024, 0.01], [x0, zc + 0.024, 0.014]].map(([a, b, r]) => [a, s * b, r || 0]), 0, 4), t, R, { y: y0 + t / 2 }));
    p.push(tx([[-zc + t, y0 + 0.001], [zc - t, y0 + 0.001], [zc - t, y1 - t], [-zc + t, y1 - t]], t, R, { x: x0 + t / 2, trous: [obl(0, (y0 + y1) / 2 + 0.01, 0.15, 0.0375)] }));
    A('4', p, [0, 0.62, 0]);
    const g = [x0 + 0.025, x1 - 0.025].flatMap((x) => [-1, 1].map((s) => [[x, y0 + t, s * (zc + 0.0125)], [0, 1, 0]])).map(([q, d]) => visser(0.0095, 0.0191, q, d)), c = visser(0.0095, 0.0159, [0.062, HE - 0.0036, 0.19], [0, -1, 0]);
    A.n('11', g.map((x) => x.v), [0, 0.68, 0]); A.n('18', [...g.map((x) => x.w), c.w], (i) => [0, i < 4 ? 0.66 : -0.06, 0]);
    A('10', c.v, [0, -0.09, 0]); A('2', ori(brideP(0.0087, lg), [0.062, HE, 0.19], [0, -1, 0], [0, 0, 1]), [0, -0.05, 0]); }
  void repete;
  return A.vue([-0.7, 0.55, -1]);
}
export const banc = leger({ P140, P142, P144, P146, P148 });
