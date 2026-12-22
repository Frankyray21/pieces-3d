// Blocs hydrauliques du centreur et du déflecteur. Prises : bout du raccord male JIC-6 quand l'assemblage en porte un
// (à brancher avec raccordA/B : { adapt: false }).
import { S, PI, M, G, T, bloc, tz, ty, tx, cylE, texte, disque, tourne, fondre } from '../outils.js';
import { liste, jic, bouchon, vers, visH, rond, bossage, rr } from './base.js';

const ALU = M.alu;
const ecrit = (mot, w, h, p, rot) => T(texte(mot, w, h, { fond: '#b4b6b6', cadre: false }), p, rot);
const boul = (d, L, p, dir, rs = []) => { const e = rs.reduce((s, r) => s + r[1], 0); let y = 0; return { v: vers(T(visH(d, L), [0, e, 0]), p, dir), r: rs.map(([t, h]) => { const o = vers(rond(d, h, y, { fendue: t === 'f', k: t === 'f' ? 1.64 : 2.1 }), p, dir); y += h; return o; }) }; };
/** Cartouche hydraulique : collet, six-pans, corps rond. */
const cartouche = (p, d, { s = 0.022, h = 0.012, c = 0.014, rc = 0.0095 } = {}) => vers(G(S.cyl(s * 0.56, 0.0025, 'zinc', { seg: 20, pos: [0, 0.0012, 0] }), S.nut(s, h, 'zinc', { pos: [0, 0.0025 + h / 2, 0] }), S.lathe([[0, 0.0025 + h], [rc, 0.0025 + h], [rc, h + c], [rc - 0.0015, h + c + 0.0025], [0, h + c + 0.0025]], 'zinc', { seg: 20 })), p, d);
const reglable = (p, d) => vers(G(S.cyl(0.013, 0.003, 'zinc', { seg: 20, pos: [0, 0.0015, 0] }), S.nut(0.022, 0.012, 'zinc', { pos: [0, 0.009, 0] }), S.cyl(0.0082, 0.016, 'zinc', { seg: 18, pos: [0, 0.022, 0] }), S.nut(0.0143, 0.007, 'zinc', { pos: [0, 0.0335, 0] }), S.cyl(0.004, 0.016, 'steel', { seg: 12, pos: [0, 0.044, 0] })), p, d);
const logement = (p, d, r) => vers(G(S.torus(r, 0.0004, 'darkSteel', { axis: 'y' })), p, d);

// ------------------------------------------------ double clapet « LOAD CHECK » (P052, P056, roues P074)
/** Corps 81 × 74 × 38 mm, plat sur sa face arrière. Repère local : face de pose en y = 0, dessus en y = 0,038 ; orifices CYL
 *  en +x, VALVE en −x, un couple de chaque côté (z = ± 0,018). */
function doubleClapet() {
  const m = ALU, X = 0.0405, Z = 0.037, H = 0.038;
  const o = [ty(rr(X * 2, Z * 2, 0.004), H - 0.0025, m, { y: (H - 0.0025) / 2 }), ty(rr(X * 2 - 0.002, Z * 2 - 0.002, 0.004), 0.0025, m, { y: H - 0.00125, trous: [rr(X * 2 - 0.014, Z * 2 - 0.014, 0.006)] })];
  for (const s of [-1, 1]) o.push(vers(G(S.cyl(0.0155, 0.002, 'zinc', { seg: 24, pos: [0, 0.001, 0] }), S.nut(0.0255, 0.006, 'zinc', { pos: [0, 0.005, 0] }), S.box(0.012, 0.0006, 0.0022, 'black', { pos: [0, 0.0083, 0] })), [0, H * 0.5, s * Z], [0, 0, s]));
  for (const s of [-1, 1]) o.push(S.cyl(0.0098, 0.0012, m, { seg: 24, pos: [s * 0.026, H - 0.0019, -s * 0.022] }));
  const t = [];
  for (const [mot, x, z] of [['VALVE 1', -0.016, -0.018], ['CYL 1', 0.021, -0.012], ['VALVE 2', -0.013, 0.018], ['CYL 2', 0.022, 0.018]]) t.push(T(ecrit(mot, mot.length * 0.0042, 0.0075, [0, 0, 0]), [x, H - 0.0022, z], [-PI / 2, 0, 0]));
  return { o, t, or: { cyl1: [[X, H / 2, -0.018], [1, 0, 0]], cyl2: [[X, H / 2, 0.018], [1, 0, 0]], valve1: [[-X, H / 2, -0.018], [-1, 0, 0]], valve2: [[-X, H / 2, 0.018], [-1, 0, 0]] }, bl: [[0.026, H - 0.0013, -0.022], [-0.026, H - 0.0013, 0.022]] };
}
function chargeur(api, opts, { r45, r90, vis, rp, rf, cotes45, haut = [0, 1, 0] }) {
  const p = liste(api, opts), D = doubleClapet(), q = {};
  api.part('1', G(fondre(D.o), opts.ensemble ? null : D.t));
  const [c45, c90] = cotes45 ? ['valve', 'cyl'] : ['cyl', 'valve'];
  const f = (ref, cote, angle) => p.n(ref, [1, 2].map((i) => { const [a, d] = D.or[cote + i], r = jic(a, d, { sort: haut, angle }); q[cote + i] = r.q; return r.o; }), [cote === 'cyl' ? 0.06 : -0.06, 0, 0]);
  f(r45, c45, 45); f(r90, c90, 90);
  const b = D.bl.map((a) => boul(0.0079, 0.0508, a, [0, 1, 0], rf ? [['p', 0.0016], ['f', 0.002]] : [['p', 0.0022]]));
  p.n(vis, b.map((x) => x.v), [0, 0.09, 0]); p.n(rp, b.map((x) => x.r[0]), [0, 0.05, 0]); if (rf) p.n(rf, b.map((x) => x.r[1]), [0, 0.065, 0]);
  return { view: { dir: [0.9, 0.9, 0.9], prises: q } };
}
/** P056 : clapet des plaques à cales. Origine : centre de sa face de pose, à plat (le montage le redresse contre le mât). */
export const P056 = (api, opts = {}) => chargeur(api, opts, { r45: '2', r90: '3', vis: '4', rp: '5', rf: '6' });
/** P074 (roues) : le même, 45 degrés du côté VALVE. */
export const P074 = (api, opts = {}) => chargeur(api, opts, { r45: '2', r90: '3', vis: '4', rp: '5', cotes45: true });

/** P052 : clapet du déflecteur. Origine : centre de sa face de pose (posée sur la tôle), valves vers −X, vérins vers +X. */
export function P052(api, opts = {}) {
  const p = liste(api, opts), D = doubleClapet(), q = {};
  api.part('1', G(fondre(D.o), opts.ensemble ? null : D.t));
  p.n('4', [1, 2].map((i) => { const [a, d] = D.or['valve' + i], r = jic(a, d, { sort: [0, 0, i === 1 ? -1 : 1], angle: 45 }); q['valve' + i] = r.q; return r.o; }), [-0.07, 0, 0]);
  const dr = jic(...D.or.cyl1); q.cyl1 = dr.q; p('6', dr.o, [0.07, 0, 0]);
  const c = jic(...D.or.cyl2, { sort: [0, 0, 1], angle: 90 }); p('5', c.o, [0.07, 0, 0]);
  // 3 : té tournant sur le male du coude 5 ; 2 : coude tournant sur le bout du té
  const [x, y, z0] = c.q.p, z = z0 - 0.0165, tube = (a, b, r = 0.0084) => S.rod(a, b, r, 'zinc', 14), g = [];
  g.push(vers(G(S.nut(0.019, 0.014, 'zinc', { pos: [0, 0.011, 0] }), S.cyl(0.0085, 0.006, 'zinc', { seg: 16, pos: [0, 0.02, 0] })), [x, y, z], [0, 0, 1]), tube([x, y, z + 0.02], [x, y, z + 0.047]));
  const bT = [x + 0.0145, y, z + 0.034], bout = (P, d) => { const r = jic(P, d); return r; };
  const male = (P, d) => { const e = vers(S.lathe([[0.0084, 0], [0.0072, 0.002], [0.0072, 0.0105], [0.0062, 0.0118], [0.0044, 0.0165], [0.0036, 0.0165], [0.0036, 0.005], [0, 0.005]], 'zinc', { seg: 14 }), P, d); return { o: e, q: { p: P.map((v, i) => v + d[i] * 0.0165), d } }; };
  void bout;
  g.push(tube([x, y, z + 0.034], bT)); const m1 = male(bT, [1, 0, 0]), m2 = male([x, y, z + 0.047], [0, 0, 1]); g.push(m1.o, m2.o); q.te = m1.q;
  p('3', g, [0.07, 0, 0.06]);
  const zc = z + 0.047, k = [vers(G(S.nut(0.019, 0.014, 'zinc', { pos: [0, 0.011, 0] })), [x, y, zc], [0, 0, 1]), tube([x, y, zc + 0.016], [x, y, zc + 0.031]), S.ball(0.0092, 'zinc', { pos: [x, y, zc + 0.031] }), tube([x, y, zc + 0.031], [x + 0.0145, y, zc + 0.031])], m3 = male([x + 0.0145, y, zc + 0.031], [1, 0, 0]);
  q.coude = m3.q; p('2', [k, m3.o], [0.07, 0, 0.12]);
  const b = D.bl.map((a) => boul(0.0079, 0.0508, a, [0, 1, 0], [['p', 0.0016], ['f', 0.002]]));
  p.n('7', b.map((v) => v.v), [0, 0.09, 0]); p.n('8', b.map((v) => v.r[0]), [0, 0.05, 0]); p.n('9', b.map((v) => v.r[1]), [0, 0.065, 0]);
  return { view: { dir: [1, 0.8, 0.8], prises: q } };
}

/** P050 : régulateur de débit du déflecteur, à plat. Origine : centre de sa face de pose ; coude (entrée) en −X, deux sorties étranglées en +X. */
export function P050(api, opts = {}) {
  const p = liste(api, opts), q = {}, X = 0.0355, Z = 0.0465, H = 0.036;
  // corps à couvercle rainuré (le « haut » du dessin est ici en −Z)
  api.part('1', G(fondre([bloc(-X, X, 0, H, -Z + 0.014, Z, ALU, 0.0015), bloc(-X, X, 0, H, -Z, -Z + 0.0105, ALU, 0.0015), bloc(-X + 0.001, X - 0.001, 0.003, H - 0.003, -Z + 0.008, -Z + 0.016, M.sombre), logement([X, H / 2, -0.008], [1, 0, 0], 0.0135), logement([X, H / 2, 0.026], [1, 0, 0], 0.0135), disque(0.011, -0.0001, 0.0006, 'darkSteel', 'z', [0.004, H / 2, Z], 24)])));
  const e = jic([-X, H / 2, 0.0], [-1, 0, 0], { sort: [0, 0, -1] }); q.entree = e.q; p('3', e.o, [-0.07, 0, 0]);
  const s = [-0.008, 0.026].map((z) => jic([X, H / 2, z], [1, 0, 0])); p.n('4', s.map((r) => r.o), [0.05, 0, 0]);
  const etr = s.map((r, i) => { const b = [r.q.p[0] - 0.0165, H / 2, r.q.p[2]]; q[i ? 'sortieB' : 'sortieA'] = { p: [b[0] + 0.0385, b[1], b[2]], d: [1, 0, 0] }; return vers(G(S.nut(0.0185, 0.021, 'zinc', { pos: [0, 0.0115, 0] }), S.lathe([[0.0084, 0.021], [0.0072, 0.0235], [0.0072, 0.0325], [0.0062, 0.0338], [0.0044, 0.0385], [0.0014, 0.0385], [0.0014, 0.03], [0, 0.03]], 'zinc', { seg: 16 })), b, [1, 0, 0]); });
  p.n('2', etr, [0.1, 0, 0]);
  const b = [[-0.02, H, -0.021], [0.021, H, 0.036]].map((a) => boul(0.00635, 0.0381, a, [0, 1, 0], [['f', 0.0017]]));
  p.n('5', b.map((v) => v.v), [0, 0.07, 0]); p.n('6', b.map((v) => v.r[0]), [0, 0.045, 0]);
  return { view: { dir: [1, 0.8, 0.7], prises: q } };
}

// ------------------------------------------------ bloc de manœuvre du centreur ouvrant (P128 nu, P126 équipé)
const B = { X: 0.06, Y: 0.0865, Z: 0.053 };
const O126 = (() => {
  const { X, Y, Z } = B, h = (f) => Y - f * 2 * Y, zf = (f) => -Z + f * 2 * Z, xf = (f) => -X + f * 2 * X;
  return {
    CSP: [[xf(0.52), Y, zf(0.2)], [0, 1, 0]], CSR1: [[xf(0.22), Y, zf(0.6)], [0, 1, 0]], CSR2: [[xf(0.62), Y, zf(0.62)], [0, 1, 0]],
    CLP: [[xf(0.55), h(0.44), Z], [0, 0, 1]], CLR: [[xf(0.55), h(0.67), Z], [0, 0, 1]], T: [[xf(0.72), h(0.9), Z], [0, 0, 1]],
    PA: [[xf(0.27), h(0.39), -Z], [0, 0, -1]], PB: [[xf(0.27), h(0.6), -Z], [0, 0, -1]],
  };
})();
/** P128. Origine : centre du bloc ; cartouches vers −X (arrière du mât), T vers +Z, PA et PB vers −Z, CSP, CSR1, CSR2 vers le haut. */
export function P128(api, opts = {}) {
  const p = liste(api, opts), { X, Y, Z } = B, h = (f) => Y - f * 2 * Y, zf = (f) => -Z + f * 2 * Z, xf = (f) => -X + f * 2 * X, nu = !opts.equipe;
  const t = opts.ensemble ? [] : Object.entries(O126).map(([n, [a, d]]) => { const w = n.length * 0.0055; return d[1] ? T(ecrit(n, w, 0.008, [0, 0, 0]), [a[0], Y + 0.0006, a[2] + 0.018], [-PI / 2, 0, 0]) : T(ecrit(n, w, 0.008, [0, 0, 0]), [a[0] - 0.023, a[1] + 0.013, a[2] + d[2] * 0.0006], [0, d[2] > 0 ? 0 : PI, 0]); });
  api.part('4', G(fondre([bloc(-X, X, -Y, Y, -Z, Z, ALU, 0.0012), Object.values(O126).map(([a, d]) => (nu ? vers(G(S.cyl(0.0128, 0.0005, 'zinc', { seg: 24 }), S.cyl(0.0072, 0.0009, 'black', { seg: 18, pos: [0, 0.0002, 0] })), a, d) : logement(a, d, 0.0128))),
    bouchon([xf(0.81), Y, zf(0.32)], [0, 1, 0], 0.0092), bouchon([xf(0.26), h(0.3), Z], [0, 0, 1], 0.0092), bouchon([xf(0.26), h(0.52), Z], [0, 0, 1], 0.0092), bouchon([xf(0.38), h(0.16), -Z], [0, 0, -1], 0.0092), bouchon([-X, h(0.77), zf(0.42)], [-1, 0, 0], 0.0092),
    [[0.86, 0.08], [0.06, 0.96]].map(([z, y]) => S.cyl(0.0055, 0.0008, 'black', { axis: 'x', seg: 16, pos: [-X, h(y), zf(z)] }))]), t));
  p.n('2', [[0.12, 0.37], [0.18, 0.57], [0.54, 0.57], [0.6, 0.76]].map(([z, y]) => cartouche([-X, h(y), zf(z)], [-1, 0, 0])), [-0.06, 0, 0]);
  p('3', cartouche([-X, h(0.24), zf(0.47)], [-1, 0, 0], { s: 0.0255, h: 0.013, c: 0.003, rc: 0.011 }), [-0.06, 0, 0]);
  p.n('1', [[0.3, 0.72], [0.68, 0.6]].map(([x, z]) => reglable([xf(x), -Y, zf(z)], [0, -1, 0])), [0, -0.07, 0]);
  return { view: { dir: [-0.8, 0.6, 1], prises: Object.fromEntries(Object.entries(O126).map(([n, [a, d]]) => [n, { p: a, d }])) } };
}
/** P126. Même origine que P128 ; vis de fixation vers −X, à travers le bloc. */
export function P126(api, opts = {}) {
  const p = liste(api, opts), { X, Y, Z } = B, q = {};
  api.part('1', api.sub('P128', { ...opts, equipe: true }));
  const dr = []; for (const [n, [a, d]] of Object.entries(O126)) { const r = jic(a, d); dr.push(r.o); q[n] = r.q; }
  p.n('4', dr, (i) => (i < 3 ? [0, 0.05, 0] : i < 6 ? [0, 0, 0.05] : [0, 0, -0.05]));
  const tube = (a, b, r = 0.0084) => S.rod(a, b, r, 'zinc', 14);
  const male = (P, d) => ({ o: vers(S.lathe([[0.0084, 0], [0.0072, 0.002], [0.0072, 0.0105], [0.0062, 0.0118], [0.0044, 0.0165], [0.0036, 0.0165], [0.0036, 0.005], [0, 0.005]], 'zinc', { seg: 14 }), P, d), q: { p: P.map((v, i) => v + d[i] * 0.0165), d } });
  // 2 : té tournant sur CSP, branches le long de Z ; 3 : coude tournant sur T, sortie vers le bas
  { const [x, y, z] = q.CSP.p, y0 = y - 0.0165, t = [0.8, 0, 0.6], P = (k) => [x + k * t[0], y0 + 0.036, z + k * t[2]], a = male(P(-0.0155), t.map((v) => -v)), b = male(P(0.0155), t); // branches tournées : la sortie de droite passe à côté du raccord CSR2
    p('2', [vers(S.nut(0.019, 0.014, 'zinc', { pos: [0, 0.0105, 0] }), [x, y0, z], [0, 1, 0]), tube([x, y0 + 0.016, z], [x, y0 + 0.036, z]), tube(P(-0.0155), P(0.0155)), a.o, b.o], [0, 0.1, 0]); delete q.CSP; q.CSP1 = a.q; q.CSP2 = b.q; }
  { const [x, y, z] = q.T.p, z0 = z - 0.0165, a = male([x, y - 0.0155, z0 + 0.034], [0, -1, 0]);
    p('3', [vers(S.nut(0.019, 0.014, 'zinc', { pos: [0, 0.0105, 0] }), [x, y, z0], [0, 0, 1]), tube([x, y, z0 + 0.016], [x, y, z0 + 0.034]), S.ball(0.0092, 'zinc', { pos: [x, y, z0 + 0.034] }), tube([x, y, z0 + 0.034], [x, y - 0.0155, z0 + 0.034]), a.o], [0, 0, 0.1]); q.T = a.q; }
  const v = [[0.86, 0.08], [0.06, 0.96]].map(([z, y]) => boul(0.0095, 0.1334, [-X, Y - y * 2 * Y, -Z + z * 2 * Z], [-1, 0, 0], [['p', 0.0024]]));
  p.n('5', v.map((o) => o.v), [-0.15, 0, 0]); p.n('6', v.map((o) => o.r[0]), [-0.09, 0, 0]);
  return { view: { dir: [-0.8, 0.6, 1], prises: q } };
}

// ------------------------------------------------ bloc du centreur fixe des roues (P094 nu, P092 équipé)
const N = { X: 0.035, Y: 0.078, Z: 0.062 };
const O92 = (() => { const f = (n, v, w) => [n, [[-N.X, N.Y - v * 2 * N.Y, -N.Z + w * 2 * N.Z], [-1, 0, 0]]]; return Object.fromEntries([f('R1', 0.18, 0.2), f('PB', 0.36, 0.44), f('R2', 0.64, 0.2), f('E1', 0.2, 0.76), f('PA', 0.53, 0.62), f('E2', 0.72, 0.82)]); })();
/** P094 (roues). Origine : centre du bloc ; les six orifices regardent −X (arrière du mât), deux valves d'équilibrage en +Z, deux en −Z. */
export function P094std(api, opts = {}) {
  const p = liste(api, opts), { X, Y, Z } = N, y = (v) => Y - v * 2 * Y, z = (w) => -Z + w * 2 * Z, e = 0.022;
  const ct = [[-Y + e, -Z], [Y, -Z], [Y, Z - e], [Y - e, Z - e], [Y - e, Z], [-Y, Z], [-Y, -Z + e], [-Y + e, -Z + e]].map(([a, b]) => [b, a]).reverse();
  const t = opts.ensemble ? [] : [...Object.entries(O92).map(([n, [a]]) => T(ecrit(n, 0.011, 0.0078, [0, 0, 0]), [-X - 0.0006, a[1] + 0.019, a[2]], [0, -PI / 2, 0])), T(ecrit('CX036768', 0.036, 0.0075, [0, 0, 0]), [-X - 0.0006, y(0.93), z(0.5)], [0, -PI / 2, 0])];
  api.part('4', G(fondre([tx(ct, e, ALU, { x: -X + e / 2 }), bloc(-X + e, X, -Y, Y, -Z, Z, ALU, 0.0012), Object.values(O92).map(([a, d]) => logement(a, d, 0.0128)), logement([0, -Y, 0.0], [0, -1, 0], 0.014)]), t));
  p.n('2', [[0.27, 1], [0.7, 1], [0.27, -1], [0.7, -1]].map(([v, s]) => vers(G(S.cyl(0.0165, 0.0025, 'zinc', { seg: 24, pos: [0, 0.00125, 0] }), S.nut(0.0255, 0.011, 'zinc', { pos: [0, 0.008, 0] }), S.cyl(0.0085, 0.01, 'zinc', { seg: 18, pos: [0, 0.018, 0] }), S.nut(0.0128, 0.006, 'zinc', { pos: [0, 0.024, 0] }), S.cyl(0.0032, 0.007, 'steel', { seg: 10, pos: [0, 0.029, 0] })), [0.004, y(v), s * Z], [0, 0, s])), (i) => [0, 0, i < 2 ? 0.07 : -0.07]);
  p('1', vers(G(S.cyl(0.0155, 0.003, 'zinc', { seg: 24, pos: [0, 0.0015, 0] }), S.nut(0.0255, 0.011, 'zinc', { pos: [0, 0.0085, 0] })), [0, -Y, -0.002], [0, -1, 0]), [0, -0.07, 0]);
  p.n('5', [[[-X, y(0.42), z(0.72)], [-1, 0, 0]], [[-X, y(0.8), z(0.55)], [-1, 0, 0]], [[-0.012, -Y, 0.034], [0, -1, 0]], [[0.016, -Y, 0.034], [0, -1, 0]], [[0, Y, -0.02], [0, 1, 0]]].map(([a, d]) => bouchon(a, d, 0.0085)), (i) => (i < 2 ? [-0.05, 0, 0] : [0, i < 4 ? -0.05 : 0.05, 0]));
  if (!opts.equipe) p.n('3', Object.values(O92).map(([a, d]) => vers(G(S.lathe([[0, 0], [0.0125, 0], [0.0125, 0.002], [0.0108, 0.003], [0.0108, 0.012], [0.0085, 0.012], [0.0085, 0.004], [0, 0.004]], M.jaune, { seg: 6 })), a, d)), [-0.06, 0, 0]);
  return { view: { dir: [-1, 0.5, 0.8], prises: Object.fromEntries(Object.entries(O92).map(([n, [a, d]]) => [n, { p: a, d }])) } };
}
/** P092 (roues). Même origine ; les six bouchons sont remplacés par des coudes JIC ; vis de fixation dans les deux coins entaillés. */
export function P092std(api, opts = {}) {
  const p = liste(api, opts), q = {}, sens = { R1: [0, 0, -1], R2: [0, 0, -1], PB: [0, 1, 0], PA: [0, -1, 0], E1: [0, 0, 1], E2: [0, 0, 1] };
  api.part('1', api.sub('P094', { ...opts, equipe: true }));
  p.n('2', Object.entries(O92).map(([n, [a, d]]) => { const r = jic(a, d, { sort: sens[n], h: n[0] === 'P' ? 0.052 : 0.03 }); q[n] = r.q; return r.o; }), [-0.08, 0, 0]);
  const b = [[N.Y - 0.011, N.Z - 0.011], [-N.Y + 0.011, -N.Z + 0.011]].map(([y, z]) => boul(0.0095, 0.0699, [-N.X + 0.022, y, z], [-1, 0, 0], [['p', 0.0024]]));
  p.n('3', b.map((o) => o.v), [-0.16, 0, 0]); p.n('4', b.map((o) => o.r[0]), [-0.12, 0, 0]);
  return { view: { dir: [-1, 0.5, 0.8], prises: q } };
}
