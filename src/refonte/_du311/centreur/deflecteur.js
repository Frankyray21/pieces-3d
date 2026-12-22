// P036 : déflecteur de roche V30 (TVK). Le dessin éclaté du manuel le montre RETOURNÉ (dessous vers le haut) ; bâti ici comme
// monté (P032, P034). Origine : la même que le centreur ouvrant, axe du trou et dessous du corps ; se pose donc au même point.
import { S, M, G, T, bague, disque, tz, ty, bloc, poser } from '../outils.js';
import { S0, liste, vers, visH, rond, ecrouH, incline, patte, conge, arc, rr } from './base.js';

const R = M.rouge, U = M.acier;
/** Cotes relevées sur P032 (420 px/m), P034 (291 px/m) et P036 (258 et 272 px/m). */
export const D = { xs: -0.638, zs: 0.504, y: -0.309, x6: -0.976, z6: 0.19, x7: -0.778, z7: 0.615, yv: -0.433 };
const { xs, zs, y: YD, x6, z6, x7, z7, yv } = D;
const E = 0.0095, YR = YD - E;
const mz = (p) => p.map(([a, b]) => [a, -b]).reverse();
const pur = (l) => l.filter((q, i) => i === 0 || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 1e-5);
const sym = (d) => pur([...d, ...mz(d)]);

/** Volet pivotant côté s : plancher incliné vers l'arrière, jupe verticale jusqu'au sol, bague autour du tube du stinger. */
function volet(s) {
  const g = [], x1 = 0.55, x2 = -0.04, ze = 0.6305, yA = YR - 0.0015, pente = 0.37, f = (p) => (s > 0 ? p : mz(p));
  const av = [...arc(0, 0, 0.155, 104.95, 2, 24), [x1, 0.002], [x1, ze], [x2, ze]];
  g.push(incline(G(ty(f(pur(av)).slice().reverse(), E, R, { y: yA - E / 2 })), pente, x2));
  const ar = pur([[x2, ze], [-0.548, ze], [xs + 0.02, ze - 0.03], ...arc(xs, zs, 0.0945, 78, 262, 18), [xs + 0.03, 0.33], [-0.56, 0.22], [-0.5, 0.1], [-0.42, 0.045], [-0.34, 0.012], [-0.25, 0.002], [-0.155, 0.002], ...arc(0, 0, 0.155, 178, 104.95, 14)]);
  g.push(ty(f(ar), E, R, { y: yA - E / 2, trous: [[xs, s * zs, 0.0715]] }));
  // lèvre avant rabattue et ses trous
  const yL = yA + pente * (x1 - x2);
  g.push(tz(conge([[x1 - 0.004, yL - E], [x1 + 0.004, yL - 0.0008], [x1 + 0.014, yL - 0.004, 0.006], [x1 + 0.014, yL - 0.036], [x1 + 0.005, yL - 0.036], [x1 + 0.005, yL - 0.012]], 0).reverse(), ze - 0.004, R, { z: s * (ze / 2 + 0.001) }));
  for (const z of [0.12, 0.27, 0.42]) g.push(vers(S.cyl(0.0068, 0.0012, 'black', { seg: 14 }), [x1 - 0.03, yL - 0.0068, s * z], [-pente, 1, 0]));
  // jupe : dessus parallèle au plancher, bas à l'horizontale près du sol, retour arrière
  const j = conge([[x1 + 0.012, -0.635, 0.05], [x1 + 0.012, yL + 0.022, 0.07], [-0.44, yA + 0.012, 0.02], [-0.548, yA + 0.012, 0.004], [-0.548, -0.518, 0.006], [-0.515, -0.522, 0.02], [-0.478, -0.635, 0.012]], 0, 6);
  g.push(tz(j, E, R, { z: s * (ze + E / 2), trous: [-0.56, -0.44, -0.32, -0.2].map((y) => [0.47, y, 0.0068]) }));
  g.push(bloc(-0.552, -0.543, -0.516, yA, s * (ze - 0.05), s * ze, R));
  // moyeu qui coiffe le tube, collerette, chape du vérin
  g.push(T(G(bague(0.0945, 0.0715, yA - 0.0135, yA - 0.0005, R, 'y', [0, 0, 0], 48), bague(0.083, 0.0715, -0.497, yA - 0.01, R, 'y', [0, 0, 0], 48), S.weldRing(0.084, 0.008, R, { axis: 'y', pos: [0, yA - 0.0155, 0] })), [xs, 0, s * zs]));
  const dx = xs - x7, dz = zs - z7, l = Math.hypot(dx, dz) - 0.078;
  const lug = patte(x7, s * z7, 0.0275, dx, s * dz, l, 0.0275);
  for (const y of [yv + 0.0375, yv - 0.0375]) g.push(ty(lug, 0.019, R, { y, trous: [[x7, s * z7, 0.0129]] }));
  // languettes qui ferment le joint des deux volets, soudées sous le plancher
  for (const x of s > 0 ? [0.38, -0.23] : [0.26]) g.push(incline(G(ty(rr(0.085, 0.09, 0.03, 6, x, 0.006 * s), 0.008, R, { y: yA - E - 0.0045 })), pente, x2));
  g.push(S0([[x2 + 0.01, yA - E - 0.002, s * (ze - 0.003)], [x1, yL - E - 0.002, s * (ze - 0.003)]], 0.008, R));
  return g;
}

export function P036(api, opts = {}) {
  const p = liste(api, opts, ['15','18','16','17','19','14']), L = opts.ensemble, g = [];
  // 1 : tôle support (contour relevé sur les deux vues de montage de P036)
  const ct = conge([[-1.0175, 0, 0], [-1.0175, 0.17, 0.05], [-0.995, 0.236, 0.04], [-0.945, 0.264, 0.02], [-0.856, 0.247, 0.03], [-0.826, 0.28, 0.02], [-0.812, 0.395, 0.03], [-0.74, 0.44, 0.02], [-0.752, 0.525, 0.01], [-0.73, 0.592, 0.02], [-0.705, 0.655, 0.03], [-0.615, 0.67, 0.03], [-0.53, 0.628, 0.03], [-0.424, 0.622, 0.004], [-0.424, 0, 0]], 0, 5);
  g.push(ty(sym(ct), E, R, { y: YD - E / 2, trous: [-1, 1].flatMap((s) => [[xs, s * zs, 0.0597], [-0.77, s * 0.39, 0.016], [x6, s * z6, 0.013]]) }));
  for (const s of [-1, 1]) {
    g.push(T(G(bague(0.0698, 0.0597, -0.515, YD - 0.001, U, 'y', [0, 0, 0], L ? 32 : 56)), [xs, 0, s * zs]));
    // cale plate et équerre de fixation avant
    for (const [x, z] of [[-0.5, 0.553], [-0.697, 0.377]]) g.push(ty(rr(0.062, 0.062, 0.003, 2, x, s * z), 0.0065, U, { y: YD + 0.00325 }));
    g.push(tz(conge([[-0.535, YD], [-0.43, YD], [-0.43, YD + 0.0095], [-0.43, YD + 0.05, 0.02], [-0.47, YD + 0.082, 0.02], [-0.535, YD + 0.082, 0.02]], 0, 5), 0.0125, R, { z: s * 0.236, trous: [[-0.477, YD + 0.0475, 0.0135]] }), bloc(-0.535, -0.43, YD, YD + 0.0095, s * 0.23, s * 0.285, R, 0.002));
    // ferrure des axes de vérin : deux oreilles portées par des âmes
    for (const y of [yv + 0.0625, yv - 0.0685]) { const c = [...arc(x6, z6, 0.036, 120, -20, 10).map(([a, b]) => [a, b]), [-0.915, 0.115], [-0.915, 0.0], [-1.01, 0.0], [-1.012, 0.17]]; g.push(ty(s > 0 ? c : mz(c), y > yv ? 0.025 : 0.0318, R, { y: y > yv ? yv + 0.0465 : yv - 0.0495, trous: [[x6, s * z6, 0.0129]] })); }
    g.push(T(G(bague(0.026, 0.0129, yv + 0.056, YR + 0.002, R, 'y', [0, 0, 0], 26)), [x6, 0, s * z6]));
    g.push(bloc(-0.985, -0.973, -0.5, YR, s * 0.02, s * 0.135, R), bloc(-0.93, -0.918, -0.5, YR, s * 0.02, s * 0.135, R), tz([[-0.985, -0.5], [-0.66, -0.505], [-0.66, YR], [-0.985, YR]], 0.0095, R, { z: s * 0.108 }));
    // socle arrière sous le pied de mât
    g.push(bloc(-0.985, -0.825, YD, YD + 0.066, s * 0.085, s * 0.097, R));
    // colonnettes qui portent la retenue et la tôle de garde
    g.push(T(G(bague(0.0245, 0.0098, -0.527, YR, R, 'y', [0, 0, 0], 24)), [-0.77, 0, s * 0.39]));
  }
  g.push(ty(rr(0.172, 0.206, 0.008, 4, -0.905, 0), 0.0165, R, { y: YD + 0.0745, trous: [[-0.905, 0.052, 0.0133], [-0.905, -0.052, 0.0133]] }));
  p('1', g);
  // 2 : retenue sous les volets : tôle percée, paroi avant tombante, semelle et joues
  const y2 = -0.527, r2 = conge([[-1.035, 0, 0], [-1.035, 0.19, 0.02], [-1.02, 0.262, 0.03], [-0.79, 0.655, 0.04], [-0.67, 0.68, 0.03], [-0.54, 0.66, 0.0], [-0.54, 0, 0]], 0, 5), g2 = [ty(sym(r2), E, R, { y: y2 - E / 2, trous: [-1, 1].flatMap((s) => [[xs, s * zs, 0.0597], [-0.77, s * 0.39, 0.0098], [-0.83, s * 0.026, 0.0245], [x6, s * z6, 0.02]]) })];
  g2.push(bloc(-0.5395, -0.53, y2 - 0.105, y2, -0.594, 0.594, R), bloc(-0.531, -0.405, y2 - E, y2, -0.594, 0.594, R));
  for (const s of [-1, 1]) g2.push(tz(conge([[-0.531, y2 - E], [-0.405, y2 - E], [-0.405, y2 - 0.06, 0.03], [-0.44, y2 - 0.105, 0.03], [-0.531, y2 - 0.105]], 0).reverse(), 0.0095, R, { z: s * 0.5895 }));
  p('2', g2, [0, -0.35, 0]);
  p('3', volet(1), [0.35, -0.1, 0.45]); p('4', volet(-1), [0.35, -0.1, -0.45]);
  // 5 : tôle de garde du dessous, bossages creux autour des têtes de vis
  const y5 = y2 - E - 0.0295, r5 = conge([[-1.02, 0, 0], [-1.0, 0.1, 0.03], [-1.0, 0.21, 0.02], [-0.9, 0.24, 0.03], [-0.875, 0.36, 0.05], [-0.815, 0.49, 0.03], [-0.735, 0.515, 0.04], [-0.545, 0.35, 0.01], [-0.545, 0.25, 0.003], [-0.56, 0.25, 0.003], [-0.56, 0.09, 0.003], [-0.545, 0.09, 0.003], [-0.545, 0, 0]], 0, 5);
  const pt = [[-0.77, 0.39], [-0.77, -0.39], [-0.83, 0.026]];
  p('5', [ty(sym(r5), 0.0065, R, { y: y5 - 0.00325, trous: pt.map(([a, b]) => [a, b, 0.0165]) }), ...pt.map(([a, b]) => T(G(bague(0.024, 0.0105, y5, y2 - E, R, 'y', [0, 0, 0], 28)), [a, 0, b])), bloc(-1.024, -1.0165, y5 - 0.004, y2 - E + 0.045, -0.032, 0.032, R, 0.002)], [0, -0.6, 0]);
  // 12, 17, 14 : quatre vis verticales et une vis arrière avec rondelle plate
  const v12 = [[xs - 0.16, 0.24], ...pt].map(([a, b], i) => (i ? [a, y5 - 0.0065 + 0.004, b] : [-0.86, y2 - E, 0.3])), dv = [0, -1, 0], tete = v12.map((q) => [[q[0], q[1], q[2]], dv]);
  const arr = [[-1.0275, y2 + 0.022, 0], [-1, 0, 0]];
  p.n('17', [...tete, [[arr[0][0] - 0.0033, arr[0][1], 0], arr[1]]].map(([q, d]) => vers(rond(0.01905, 0.0045, 0, { fendue: true }), q, d)), (i) => (i < 4 ? [0, -0.68, 0] : [-0.14, -0.55, 0]));
  p.n('12', [...tete, [[arr[0][0] - 0.0033, arr[0][1], 0], arr[1]]].map(([q, d]) => vers(T(visH(0.01905, 0.0445), [0, 0.0045, 0]), q, d)), (i) => (i < 4 ? [0, -0.75, 0] : [-0.22, -0.55, 0]));
  p('14', vers(rond(0.01905, 0.0033), arr[0], arr[1]), [-0.08, -0.55, 0]);
  // 6, 7 : axes Ø1 po ; 7 est arrêté par une plaquette et la vis 10 ; 8 : vérins
  p.n('6', [-1, 1].map((s) => T(G(disque(0.0126, yv - 0.066, YD + 0.012, 'zinc', 'y', [0, 0, 0], 24), disque(0.018, yv - 0.0745, yv - 0.0655, 'zinc', 'y', [0, 0, 0], 24)), [x6, 0, s * z6])), [0, -0.3, 0]);
  const dir = [xs - x7, zs - z7], nd = Math.hypot(...dir), u = [dir[0] / nd, dir[1] / nd], pv = [-1, 1].map((s) => [x7 + u[0] * 0.034, yv - 0.047, s * (z7 + u[1] * 0.034)]);
  p.n('7', [-1, 1].map((s, i) => [T(G(disque(0.0126, yv - 0.05, yv + 0.053, 'zinc', 'y', [0, 0, 0], 24)), [x7, 0, s * z7]), S.rod([x7, yv - 0.0505, s * z7], [pv[i][0], yv - 0.0505, pv[i][2]], 0.001, 'zinc', 6), ty(patte(x7, s * z7, 0.0165, u[0], s * u[1], 0.046, 0.0135), 0.006, 'zinc', { y: yv - 0.0502 })]), [0, -0.25, 0]);
  p.n('16', pv.map((q) => vers(rond(0.0095, 0.0022, 0, { fendue: true }), [q[0], yv - 0.0532, q[2]], dv)), [0, -0.3, 0]); p.n('10', pv.map((q) => vers(visH(0.0095, 0.0254), [q[0], yv - 0.0554, q[2]], dv)), [0, -0.34, 0]);
  const Lv = Math.hypot(x7 - x6, z7 - z6), a = Math.atan2(z7 - z6, x7 - x6), q = {};
  for (const s of [-1, 1]) {
    // bossages vers l'arrière et l'extérieur, comme sur P032
    const o = [0, 0, s];
    api.part('8', poser(api, 'P038', [x6, yv, s * z6], [0, -s * a, 0], { ...opts, L: Lv, orif: o }), [-0.35, 0, s * 0.15], { noLabel: s > 0 });
    const d = [-Math.sin(a), 0, s * Math.cos(a)], c = (x) => [x6 + x * Math.cos(a) + 0.0465 * d[0], yv, s * (z6 + x * Math.sin(a)) + 0.0465 * d[2]];
    q[`verin${s > 0 ? 'D' : 'G'}fond`] = { p: c(0.068), d }; q[`verin${s > 0 ? 'D' : 'G'}tige`] = { p: c(0.245), d };
  }
  // 9, 11, 19, 21 : blocs de fixation contre le caisson du pied de mât ; 13, 15, 18, 20 : vis de 1 po
  const xb = -0.4335, yb = YD + 0.0475, B = [-1, 1];
  p.n('9', B.map((s) => bloc(-0.4605, -0.4065, yb - 0.0325, yb + 0.0325, s * 0.045, s * 0.156, U, 0.0025)), [0.2, 0.05, 0]);
  const t11 = B.flatMap((s) => [[0.055, 0.0125], [0.112, -0.0175]].map(([z, y]) => [-0.4065, yb + y, s * z]));
  p.n('11', t11.map((c) => vers(T(visH(0.0127, 0.1016), [0, 0.0024, 0]), c, [1, 0, 0])), [0.32, 0.05, 0]);
  p.n('19', [...t11.map((c) => vers(rond(0.0127, 0.0024), c, [1, 0, 0])), ...t11.map((c) => vers(rond(0.0127, 0.0024), [-0.482, c[1], c[2]], [-1, 0, 0]))], (i) => [i < 4 ? 0.26 : -0.1, 0.05, 0]);
  p.n('21', t11.map((c) => vers(ecrouH(0.0127, 0, { nylon: true }), [-0.4844, c[1], c[2]], [-1, 0, 0])), [-0.16, 0.05, 0]);
  const h = B.map((s) => ({ p: [-0.477 + 0.03, yb, s * 0.2425], d: [0, 0, s] })), w = B.map((s) => ({ p: [-0.905, YB2, s * 0.052], d: [0, 1, 0] }));
  p.n('15', [...h.flatMap((c) => [vers(rond(0.0254, 0.0035), c.p, c.d), vers(rond(0.0254, 0.0035), [c.p[0], c.p[1], c.p[2] - c.d[2] * 0.0125], [0, 0, -c.d[2]])]), ...w.map((c) => vers(rond(0.0254, 0.0035), c.p, c.d))], (i) => (i < 4 ? [0, 0.05, i < 2 ? -0.2 : 0.2] : [0, 0.12, 0]));
  p.n('18', [...h, ...w].map((c) => vers(rond(0.0254, 0.006, 0.0035, { fendue: true }), c.p, c.d)), (i) => (i < 2 ? [0, 0.05, i ? 0.25 : -0.25] : [0, 0.17, 0]));
  p.n('13', [...h, ...w].map((c) => vers(T(visH(0.0254, 0.0635), [0, 0.0095, 0]), c.p, c.d)), (i) => (i < 2 ? [0, 0.05, i ? 0.32 : -0.32] : [0, 0.24, 0]));
  p.n('20', h.map((c) => vers(ecrouH(0.0254, 0.0035), [c.p[0], c.p[1], c.p[2] - c.d[2] * 0.0125], [0, 0, -c.d[2]])), (i) => [0, 0.05, i ? 0.14 : -0.14]);
  return { view: { dir: [0.85, 0.7, -0.8], prises: q } };
}
const YB2 = -0.205; // dessus de la tôle basse du pied de mât, que ces deux vis traversent

