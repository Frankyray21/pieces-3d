// P268 garde de courroies, P272 échappement, P274 air de suralimentation, admission et liquide de refroidissement.
// Bâtis dans le repère de la machine (P248 et P252), puis ramenés à leur origine.
import { S, G, T, V, PI, rr, conge, tz, tx, ty, arc, dir, hexa, plein6, cylD, rond, vis, vis1, rondelle, ecrou, tuyau, tourne, pave, C, chantier, soud, allege, prise, tubeB, durite, duriteC, collierR, collierV, collierU, collierT, chacun, THREE } from './base.js';
import { ADM, TURBO, EAU } from './moteur.js';
import { RAD } from './refroid.js';

// ---------------------------------------------------------------- P268
/** Origine de P268 : axe du vilebrequin, dans le plan de la face grillagée. */
export const O268 = [-1.6, 1.512, 0.585];
const contour = () => conge([[-1.928, 1.60, 0.07], [-1.905, 1.665, 0.05], [-1.70, 1.785, 0.03], [-1.69, 1.86, 0.06], [-1.60, 1.905, 0.08], [-1.51, 1.87, 0.07], [-1.488, 1.77, 0.05], [-1.489, 1.45, 0.06], [-1.52, 1.375, 0.05], [-1.62, 1.368, 0.06], [-1.70, 1.40, 0.05], [-1.90, 1.52, 0.06]], 0, 6);
const dedans = (p, c) => { let r = false; for (let i = 0, j = c.length - 1; i < c.length; j = i++) if ((c[i][1] > p[1]) !== (c[j][1] > p[1]) && p[0] < ((c[j][0] - c[i][0]) * (p[1] - c[i][1])) / (c[j][1] - c[i][1]) + c[i][0]) r = !r; return r; };
export const P268 = (api, opts = {}) => {
  const a0 = allege(!!opts.ensemble), { pt, pr, e } = chantier(api, opts, O268), m = 'black', c = contour(), z = O268[2], pas = e ? 0.036 : 0.0165, tr = [];
  const cg = c.reduce((s, p) => [s[0] + p[0] / c.length, s[1] + p[1] / c.length], [0, 0]);
  const loin = (x, y) => c.every((p) => Math.hypot(p[0] - x, p[1] - y) > 0.032) && dedans([x, y], c);
  for (let j = 0; j * pas * 0.866 < 0.56; j++) for (let i = 0; i * pas < 0.46; i++) { const x = -1.93 + i * pas + (j % 2) * pas * 0.5, y = 1.365 + j * pas * 0.866; if (loin(x, y)) tr.push(Array.from({ length: 6 }, (_, k) => [x + pas * 0.44 * Math.cos((k * PI) / 3 + PI / 6), y + pas * 0.44 * Math.sin((k * PI) / 3 + PI / 6)])); }
  const N = c.length, bord = [];
  // jupe roulée soudée au pourtour, 75 mm de profond
  const ci = c.map(([x, y]) => { const l = Math.hypot(x - cg[0], y - cg[1]); return [x + ((cg[0] - x) / l) * 0.003, y + ((cg[1] - y) / l) * 0.003]; });
  bord.push(tz(c, 0.075, m, { z: z - 0.0375, trous: [ci] }));
  pt(1, [tz(c, 0.003, m, { z: z - 0.0015, trous: [...tr, [-1.702, 1.80, 0.004]] }), bord, pave(-1.492, -1.485, 1.60, 1.64, z - 0.09, z - 0.05, m, 0.001), pave(-1.485, -1.452, 1.60, 1.64, z - 0.09, z - 0.086, m, 0.001), pave(-1.62, -1.59, 1.362, 1.369, z - 0.075, z - 0.045, m, 0.001)], [0, 0, 0.16]);
  // équerres boulonnées au moteur
  pt(2, [pave(-1.47, -1.43, 1.605, 1.635, z - 0.095, z - 0.091, m, 0.001), pave(-1.434, -1.43, 1.605, 1.635, 0.48, z - 0.092, m, 0.001), pave(-1.434, -1.39, 1.56, 1.68, 0.4785, 0.4825, m, 0.002)], [0.12, 0, 0]);
  pt(3, [pave(-1.62, -1.59, 1.357, 1.361, z - 0.075, z - 0.04, m, 0.001), pave(-1.62, -1.59, 1.357, 1.44, z - 0.106, z - 0.102, m, 0.001), pave(-1.62, -1.59, 1.357, 1.361, z - 0.104, z - 0.07, m, 0.001)], [0, -0.12, 0]);
  const v = (ref, p, d, D, L, ecl, i = 0, o = {}) => pt(ref, vis1(p, d, D, L), ecl, { noLabel: i > 0, ...o });
  // 3/8 : guarde sur ses équerres ; 10 mm : équerre au moteur (2), garde (1) ; 8 mm : équerre du bas
  [{ p: [-1.46, 1.62, z - 0.086], d: [0, 0, 1] }, { p: [-1.605, 1.3565, z - 0.06], d: [0, -1, 0] }].forEach(({ p, d }, i) => { const k = (t) => V(p).addScaledVector(V(d), t), s = (t) => V(d).multiplyScalar(t).toArray(); pt(6, rondelle(p, d, 0.0095), s(0.06), { noLabel: i > 0, cache: true }); pt(5, rondelle(k(0.002), d, 0.0095), s(0.09), { noLabel: i > 0, cache: true }); v(4, k(0.004), d, 0.0095, 0.022, s(0.13), i); });
  const m10 = [{ p: [-1.41, 1.655, 0.4825], d: [0, 0, 1], L: 0.02 }, { p: [-1.41, 1.585, 0.4825], d: [0, 0, 1], L: 0.02 }, { p: [-1.702, 1.80, z], d: [0, 0, 1], L: 0.07 }];
  m10.forEach(({ p, d, L }, i) => { const k = (t) => [p[0], p[1], p[2] + t], x = i < 2 ? 0.12 : 0; pt(9, rondelle(p, d, 0.01), [x, 0, 0.2], { noLabel: i > 0, cache: true }); pt(8, rondelle(k(0.002), d, 0.01), [x, 0, 0.225], { noLabel: i > 0, cache: true }); v(i < 2 ? 7 : 10, k(0.004), d, 0.01, L, [x, 0, 0.26], i === 1 ? 1 : 0); });
  pt(13, rondelle([-1.605, 1.425, z - 0.102], [0, 0, 1], 0.008), [0, -0.12, 0.05], { cache: true }); pt(12, rondelle([-1.605, 1.425, z - 0.1004], [0, 0, 1], 0.008), [0, -0.12, 0.08], { cache: true }); v(11, [-1.605, 1.425, z - 0.0988], [0, 0, 1], 0.008, 0.025, [0, -0.12, 0.12]);
  allege(a0);
  return { view: { dir: [0.7, 0.4, 1], prises: pr({}) } };
};

// ---------------------------------------------------------------- P272
/** Origine de P272 : centre du silencieux, long selon Z ; tuyau d'arrivée vers le haut côté -Z, sortie vers +Z puis -X. */
export const O272 = [-2.134, 0.626, 0.18];
const EV = { x: -2.134, z: -0.236 };
export const TRACE = [[TURBO.x, TURBO.y, TURBO.zt - 0.002], [TURBO.x, TURBO.y, EV.z], [-1.99, 1.68, EV.z], [EV.x, 1.50, EV.z], [EV.x, 0.84, EV.z]];
export const P272 = (api, opts = {}) => {
  const a0 = allege(!!opts.ensemble), { pt, pr, e } = chantier(api, opts, O272), a = C.alumine, r = 0.0508, n = e ? 24 : 40, x = O272[0], y = O272[1], nu = !opts.monte && !e;
  const bv = (p, d) => rond(p, d, [[r * 0.94, 0], [r + 0.0075, 0], [r + 0.0075, 0.003], [r, 0.009], [r * 0.94, 0.009], [r * 0.94, 0]], a, n);
  const [t0, t1, t2, t3, t4] = TRACE, u = V(t3).sub(V(t2)).normalize().toArray();
  pt(2, collierV([t0[0], t0[1], t0[2] - 0.006], [0, 0, 1], 0.047), [0.1, 0.1, 0.1]);
  // tuyau du turbo : cône de sortie, coude, bride de collier en V (le collier vient avec le tuyau soudé)
  pt(5, [rond([t0[0], t0[1], t0[2]], [0, 0, -1], [[0.038, 0], [0.046, 0], [0.046, 0.005], [0.041, 0.01], [r, 0.035], [r, 0.045], [r * 0.93, 0.045], [0.038, 0.01], [0.038, 0]], a, n), tuyau([[t0[0], t0[1], t0[2] - 0.04], t1, t2], r, a, { rc: 0.1, radial: n }), bv(t2, V(u).negate().toArray()), collierV(t2, u, r + 0.001)], [0.12, 0.16, 0]);
  const H = 1.36, B = 1.05, sf = [];
  for (let i = 0; i <= (e ? 12 : 26); i++) { const q = B + ((H - B) * i) / (e ? 12 : 26), h = (H - B) / (e ? 12 : 26); sf.push([r + 0.0005, q], [r + 0.005, q + h * 0.3], [r + 0.005, q + h * 0.55], [r + 0.0005, q + h * 0.85]); }
  pt(4, [bv(t2, u), tuyau([t2, t3, [EV.x, H, EV.z]], r, a, { rc: 0.1, radial: n }), T(tourne([[r * 0.9, B - 0.01], ...sf, [r * 0.9, H + 0.02]], 'inox', 'y', undefined, n), [EV.x, 0, EV.z]), rond([EV.x, 0.84, EV.z], [0, 1, 0], [[r * 0.94, 0], [r, 0], [r, B - 0.84], [r * 0.94, B - 0.84], [r * 0.94, 0]], a, n), bv(t4, [0, 1, 0]), collierV(t4, [0, 1, 0], r + 0.001), ...(nu ? [0, 1, 2].map((i) => pave(EV.x + Math.cos(i * 2.1) * (r + 0.001) - 0.003, EV.x + Math.cos(i * 2.1) * (r + 0.001) + 0.003, H + 0.005, H + 0.03, EV.z + Math.sin(i * 2.1) * (r + 0.001) - 0.003, EV.z + Math.sin(i * 2.1) * (r + 0.001) + 0.003, 'darkSteel', 0.001)) : [])], [0, 0.1, -0.1]);
  // silencieux : coude d'arrivée, corps à fonds bombés, viroles, sortie
  const z0 = EV.z + 0.09, z1 = 0.44, R0 = 0.0775;
  pt(3, [bv(t4, [0, -1, 0]), tuyau([[EV.x, 0.83, EV.z], [EV.x, y, EV.z], [x, y, z0 + 0.03]], r, a, { rc: 0.1, radial: n }), T(tourne([[0, z0 + 0.005], [r + 0.002, z0], [R0 - 0.012, z0 + 0.008], [R0, z0 + 0.025], [R0 + 0.002, z0 + 0.027], [R0 + 0.002, z0 + 0.034], [R0, z0 + 0.036], [R0, z1 - 0.036], [R0 + 0.002, z1 - 0.034], [R0 + 0.002, z1 - 0.027], [R0, z1 - 0.025], [R0 - 0.012, z1 - 0.008], [r + 0.002, z1], [0, z1 - 0.005]], a, 'z', undefined, n), [x, y, 0]), cylD([x, y, z1 - 0.01], [0, 0, 1], r, 0.05, a, n), bv([x, y, z1 + 0.04], [0, 0, -1]), collierV([x, y, z1 + 0.04], [0, 0, 1], r + 0.001)], [0, 0, 0]);
  // tuyau de sortie : coude vers l'arrière, bout coupé en sifflet
  const zq = 0.623, fin = [-2.50, 0.50, zq];
  pt(6, [bv([x, y, z1 + 0.04], [0, 0, 1]), tuyau([[x, y, z1 + 0.04], [x, y, zq], [x - 0.13, 0.50, zq], fin], r, a, { rc: 0.09, radial: n }), rond([fin[0] - 0.001, fin[1], fin[2]], [-1, 0, 0], [[0, 0], [r * 0.93, 0], [r * 0.93, 0.0015], [0, 0.0015]], 'black', n), rond([fin[0] + 0.004, fin[1], fin[2]], [-1, 0, 0], [[r * 0.93, 0], [r + 0.0005, 0], [r + 0.0005, 0.012], [r * 0.93, 0.012], [r * 0.93, 0]], a, n)], [-0.05, 0, 0.18]);
  // garde : tôle pliée, bouts échancrés, lumières
  const pr0 = [[-2.285, 0.70], [-2.25, 0.735], [-2.134, 0.782], [-2.045, 0.742], [-1.986, 0.67], [-1.986, 0.522]], gz0 = -0.153, gz1 = 0.512;
  const bandeau = []; for (let i = 0; i < 5; i++) { const [p, q] = [pr0[i], pr0[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), an = Math.atan2(q[1] - p[1], q[0] - p[0]); bandeau.push(T(G(ty(rr(l + 0.002, gz1 - gz0, 0.0005, 1, 0, 0), 0.003, 'rougeMRI', { trous: i === 4 && !e ? [rr(0.012, 0.03, 0.005, 3, 0.02, 0.2), rr(0.012, 0.03, 0.005, 3, 0.02, -0.18)] : [] })), [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (gz0 + gz1) / 2], [0, 0, an])); }
  const bout = conge([[-2.285, 0.70], [-2.25, 0.735], [-2.134, 0.782], [-2.045, 0.742], [-1.986, 0.67], [-1.986, 0.522], [-2.065, 0.522], [-2.065, y, 0.001], ...arc(x, y, 0.069, 8, 172, e ? 8 : 16), [-2.203, 0.60], [-2.285, 0.60]].reverse(), 0, 2);
  pt(9, [...bandeau, ...[gz0, gz1].map((z) => tz(bout, 0.003, 'rougeMRI', { z })), ...(e ? [] : [soud(pr0.map(([a1, b1]) => [a1, b1 - 0.002, gz1 + 0.002]), 0.004)])], [0, 0.28, 0]);
  // supports en Z au châssis, brides en U des tuyaux d'arrivée et de sortie
  [[7, -0.185], [8, 0.462]].forEach(([ref, z]) => { const s = 1; void s; pt(ref, [pave(-2.215, -2.205, 0.56, 0.69, z - 0.03, z + 0.03, 'rougeMRI', 0.002), pave(-2.31, -2.21, 0.56, 0.69, z + (ref === 7 ? -0.03 : 0.024), z + (ref === 7 ? -0.024 : 0.03), 'rougeMRI', 0.002), tx(rr(0.055, 0.13, 0.004, 2, z + (ref === 7 ? -0.055 : 0.055), 0.625), 0.007, 'rougeMRI', { x: -2.307, trous: [0.59, 0.66].map((q) => rr(0.016, 0.01, 0.0045, 3, z + (ref === 7 ? -0.06 : 0.06), q)) })], [-0.15, 0, 0]); });
  [-0.175, 0.452].forEach((z, i) => pt(1, collierU([x, y, z], [0, 0, 1], r, [-1, 0, 0]), [0.14, 0, 0], { noLabel: i > 0 }));
  allege(a0);
  return { view: { dir: [1, 0.45, 0.9], prises: pr({ turbo: prise(t0, [0, 0, 1]), sortie: prise([fin[0] - 0.01, fin[1], fin[2]], [-1, 0, 0]) }) } };
};
/** P246 n° 13 : bandage du tuyau d'échappement, spires de 2 po, du turbo au collier du bas. */
export function bandage(e) {
  const r = 0.0508 + 0.0035, o = [], p = [[TURBO.x, TURBO.y, TURBO.zt - 0.055], TRACE[1], TRACE[2], TRACE[3], [EV.x, 0.905, EV.z]], c = new THREE.CatmullRomCurve3([p[0], [TURBO.x + 0.001, TURBO.y, -0.17], [-1.935, 1.75, EV.z + 0.003], [-1.99, 1.68, EV.z], [-2.09, 1.555, EV.z], [EV.x, 1.44, EV.z], [EV.x, 1.2, EV.z], p[4]].map(V), false, 'centripetal');
  const N = e ? 14 : 24; for (let i = 0; i < N; i++) { const a = c.getPointAt(i / N), b = c.getPointAt(Math.min(1, (i + 1.12) / N)), d = b.clone().sub(a), l = d.length(); o.push(rond(a, d, [[r * 0.9, 0], [r + 0.001, 0], [r + 0.0032, l * 0.1], [r + 0.001, l], [r * 0.9, l], [r * 0.9, 0]], C.bandage, e ? 16 : 28)); }
  for (const u of [0.03, 0.32, 0.66, 0.98]) o.push(rond(c.getPointAt(u), c.getTangentAt(u), [[r, -0.005], [r + 0.0052, -0.005], [r + 0.0052, 0.005], [r, 0.005], [r, -0.005]], 'inox', e ? 16 : 32));
  return G(o);
}

// ---------------------------------------------------------------- P274
/** Origine de P274 : centre du corps du filtre à air. */
export const O274 = [-2.092, 1.798, -0.6];
export const FIL = { x: -2.092, y: 1.798, z0: -0.40, z1: -0.905, R: 0.1397 };
export const P274 = (api, opts = {}) => {
  const a0 = allege(!!opts.ensemble), { pt, pr, e } = chantier(api, opts, O274), n = e ? 24 : 40, m = 'black', r3 = 0.0381, r2 = 0.0254, r4 = 0.0508, dh = 0.0045, F = FIL, up = [0, 1, 0];
  // ---- admission : filtre, rehausse, tuyau de 4 po, coude au turbo
  pt(7, [T(tourne([[0, F.z1], [F.R - 0.014, F.z1], [F.R - 0.002, F.z1 + 0.01], [F.R, F.z1 + 0.03], [F.R + 0.008, F.z1 + 0.034], [F.R + 0.008, F.z1 + 0.05], [F.R, F.z1 + 0.054], [F.R, F.z1 + 0.14], [F.R + 0.0015, F.z1 + 0.145], [F.R + 0.0015, F.z1 + 0.155], [F.R, F.z1 + 0.16], [F.R, F.z0 - 0.012], [F.R - 0.012, F.z0], [0.064, F.z0], [0.0635, F.z0 + 0.045], [0, F.z0 + 0.045]].reverse(), m, 'z', undefined, e ? 32 : 64), [F.x, F.y, 0]),
    ...Array.from({ length: e ? 3 : 6 }, (_, i) => { const a = 0.5 + (i * PI) / (e ? 1.5 : 3); return T(G(pave(F.R + 0.004, F.R + 0.013, -0.008, 0.008, F.z1 + 0.014, F.z1 + 0.066, 'zinc', 0.002), pave(F.R + 0.013, F.R + 0.02, -0.005, 0.005, F.z1 + 0.02, F.z1 + 0.04, 'zinc', 0.002)), [F.x, F.y, 0], [0, 0, a]); }),
    cylD([-2.169, 1.86, -0.503], up, 0.0635, 0.105, m, n), rond([-2.169, 1.955, -0.503], up, [[0.055, 0], [0.066, 0], [0.066, 0.006], [0.055, 0.006], [0.055, 0]], m, n), rond([F.x, F.y - F.R + 0.01, F.z1 + 0.055], [0, -1, 0], [[0, 0], [0.024, 0], [0.024, 0.06], [0.027, 0.062], [0.027, 0.074], [0.018, 0.09], [0.006, 0.104], [0, 0.104]], 'rubber', n), pave(F.x - 0.05, F.x + 0.05, F.y - 0.03, F.y + 0.03, F.z1 - 0.0015, F.z1 + 0.002, 'blackCast', 0.001)], [0, 0, -0.12]);
  pt(15, T(tourne([[0.066, 1.918], [0.07, 1.918], [0.07, 1.958], [0.078, 1.968], [0.086, 1.985], [0.086, 2.002], [0.081, 2.014], [0.081, 2.088], [0.0765, 2.088], [0.0765, 2.0], [0.066, 1.96], [0.066, 1.918]], 'rubber', 'y', undefined, n), [-2.169, 0, -0.503]), [0, 0.24, 0]);
  pt(10, collierT([-2.169, 1.935, -0.503], up, 0.0702, 0.019), [0, 0.14, 0]);
  const zS = F.z0 + 0.044, zT = zS + 0.115, A18 = [[F.x, F.y, zT - 0.03], [F.x, F.y, 0.345], [-1.995, F.y, 0.345]];
  pt(2, durite([F.x, F.y, zS - 0.036], [F.x, F.y, zT], 0.069, 'rubber', 1, r4 + dh), [0, 0.06, 0.05]);
  pt(9, collierT([F.x, F.y, zS - 0.018], [0, 0, 1], 0.0692, 0.019), [0, 0.12, 0.03]);
  pt(18, tubeB(A18, r4, m, { rc: 0.095, radial: n }), [0, 0.2, 0.1]);
  pt(3, [duriteC([[-2.03, F.y, 0.345], [TURBO.x, F.y - 0.003, 0.345], [TURBO.x, TURBO.y, TURBO.zc + 0.002 - 0.012]], r4 * 0.94 + dh, 'rubber', 0.05), duriteC([[-2.03, F.y, 0.345], [-1.96, F.y, 0.345]], r4 + dh, 'rubber')].slice(1).concat(cobra(e)), [0.12, 0.2, 0.2]);
  pt(16, collierT([F.x, F.y, zT - 0.016], [0, 0, 1], r4 + dh + 0.0002, 0.019), [0, 0.18, 0.08]);
  pt(16, collierT([-2.012, F.y, 0.345], [1, 0, 0], r4 + dh + 0.0002, 0.019), [0.06, 0.28, 0.12], { noLabel: true });
  pt(12, collierT([TURBO.x, TURBO.y, TURBO.zc - 0.01], [0, 0, 1], 0.0392, 0.016), [0.12, 0.12, 0.2]);
  // sangles du filtre sur la console
  [F.z0 - 0.10, F.z1 + 0.1].forEach((z, i) => pt(8, [T(tourne([[F.R, z - 0.019], [F.R + 0.003, z - 0.019], [F.R + 0.003, z + 0.019], [F.R, z + 0.019], [F.R, z - 0.019]], 'zinc', 'z', undefined, e ? 32 : 64), [F.x, F.y, 0]), pave(F.x - 0.1, F.x + 0.1, 1.638, 1.643, z - 0.019, z + 0.019, 'zinc', 0.001), ...[1, -1].map((s) => pave(F.x + s * 0.085 - 0.002, F.x + s * 0.085 + 0.002, 1.64, 1.70, z - 0.019, z + 0.019, 'zinc', 0.001)), vis([[F.x - 0.094, 1.643, z], [F.x + 0.094, 1.643, z]], 0.0095)], [0, 0.14, -0.12], { noLabel: i > 0 }));
  // console du collecteur de translation et du filtre (P250) : semelle, dos, goussets, tablette, oreille de levage
  const rg = 'rougeMRI', zd = -0.611, xa = -2.128, xb = -2.464;
  pt(28, [pave(xb, xa, 1.091, 1.1005, -0.80, -0.606, rg, 0.002), tz(conge([[xb, 1.1], [xa, 1.1], [-2.18, 1.20], [-2.18, 1.56], [-2.235, 1.565], [-2.26, 1.60, 0.02], [-2.30, 1.612, 0.02], [-2.34, 1.60, 0.02], [-2.36, 1.565], [-2.412, 1.56], [-2.412, 1.20]].reverse(), 0.004, 4), 0.0095, rg, { z: zd, trous: [[-2.30, 1.585, 0.0125], [-2.21, 1.36, 0.007], [-2.38, 1.36, 0.007]] }), ...[-2.187, -2.405].map((x) => tx([[zd - 0.004, 1.1], [-0.78, 1.1], [zd - 0.004, 1.30]], 0.0095, rg, { x })), pave(-2.20, -1.99, 1.629, 1.6375, -0.80, -0.565, rg, 0.002), pave(-2.20, -2.1905, 1.55, 1.63, -0.66, zd, rg, 0.002), tz([[-2.19, 1.42], [-2.19, 1.63], [-2.0, 1.63]], 0.0095, rg, { z: zd }), pave(-2.0, -1.991, 1.572, 1.63, -0.78, -0.60, rg, 0.002), ...(e ? [] : [soud([[-2.41, 1.103, zd - 0.006], [-2.18, 1.103, zd - 0.006]], 0.008), soud([[-2.19, 1.44, zd - 0.006], [-2.19, 1.628, zd - 0.006]], 0.007)])], [0, -0.25, -0.12]);
  // ---- air de suralimentation : turbo vers le bas du radiateur (19, 5, 20, 4), haut du radiateur vers le moteur (5, 21, 4, 23)
  const h = r3 + dh, q0 = TURBO.sortie, ya = 1.938, zf = -0.265;
  pt(19, [tubeB([[q0[0], q0[1], q0[2]], [q0[0], ya, q0[2]], [q0[0], ya, zf]], r3, m, { rc: 0.062, radial: n }), collierV([q0[0], q0[1] - 0.002, q0[2]], up, 0.0362), rond(q0, up, [[0.034, 0], [0.043, 0], [0.043, 0.004], [r3, 0.012], [0.034, 0.012], [0.034, 0]], m, n)], [0, 0.32, 0]);
  const x5 = q0[0], bas5 = [x5, 1.765, -0.362];
  pt(5, duriteC([[x5, ya, zf + 0.045 - 0.075], [x5, ya, -0.362], bas5], h, C.silicone, 0.075), [0.05, 0.3, -0.1]);
  pt(11, collierR([x5, ya, zf - 0.012], [0, 0, 1], h + 0.0002), [0, 0.38, -0.02]);
  pt(11, collierR([x5, 1.783, -0.362], up, h + 0.0002), [0.06, 0.1, -0.1], { noLabel: true });
  const A = RAD.airBas, xm = -2.215;
  pt(20, tubeB([[x5, 1.80, -0.362], [x5, 1.70, -0.362], [-2.064, 1.47, -0.362], [-2.064, A[1], A[2]], [xm + 0.012 - 0.02, A[1], A[2]]], r3, m, { rc: 0.085, radial: n }), [0.06, 0, -0.14]);
  pt(4, durite([xm + 0.02, A[1], A[2]], [A[0] - 0.052, A[1], A[2]], h, C.silicone, 3), [0.03, -0.1, -0.04]);
  [xm + 0.004, A[0] - 0.036].forEach((x, i) => pt(11, collierR([x, A[1], A[2]], [1, 0, 0], h + 0.0002), [0.03 + i * 0.02, -0.18, 0], { noLabel: true }));
  const D = RAD.airHaut, Z = ADM[2], xh = -2.253;
  pt(5, duriteC([[D[0] - 0.05, D[1], D[2]], [xh - 0.005, D[1], D[2]], [xh, D[1] + 0.004, D[2] + 0.115]].map((p, i) => (i === 2 ? [xh, D[1] + 0.02, D[2] + 0.12] : p)), h, C.silicone, 0.05), [0, 0.3, -0.1], { noLabel: true });
  pt(11, collierR([D[0] - 0.034, D[1], D[2]], [1, 0, 0], h + 0.0002), [-0.02, 0.36, -0.14], { noLabel: true });
  const dv = V([0, 0.19, 0.40]).normalize(), p21 = [xh, D[1] + 0.012, D[2] + 0.082];
  pt(11, collierR(V(p21).addScaledVector(dv, 0.025), dv, h + 0.0002), [0, 0.36, -0.05], { noLabel: true });
  pt(21, tubeB([p21, [xh, 2.0, 0.13], [xh, 2.0, Z], [-2.045, 2.0, Z]], r3, m, { rc: 0.11, radial: n }), [0, 0.4, 0.05]);
  pt(4, durite([-2.063, 2.0, Z], [-1.905, 2.0, Z], h, C.silicone, 4), [0, 0.42, 0.04], { noLabel: true });
  [-2.046, -1.922].forEach((x) => pt(11, collierR([x, 2.0, Z], [1, 0, 0], h + 0.0002), [0, 0.5, 0.04], { noLabel: true }));
  pt(23, [rond(ADM, [-1, 0, 0], [[0.036, 0], [0.056, 0], [0.056, 0.006], [0.047, 0.014], [0.047, 0.03], [r3, 0.05], [r3, 0.10], [r3 + 0.002, 0.104], [r3, 0.108], [0.034, 0.108], [0.034, 0.02], [0.036, 0]], m, n), collierV([ADM[0], ADM[1], ADM[2]], [1, 0, 0], 0.0555)], [0, 0.3, 0.04]);
  // patte du tuyau 19 (tôle peinte) et son étrier de 3 po
  pt(22, [tz(conge([[-1.70, 1.835], [-1.70, 1.97], [-1.745, 1.985], [-1.79, 1.985], [-1.79, 1.86], [-1.745, 1.835]], 0.006, 3), 0.007, rg, { z: -0.1145, trous: e ? [] : [[-1.768, 1.965, 0.006], [-1.768, 1.88, 0.006]] }), pave(-1.799, -1.7925, 1.875, 1.995, -0.175, -0.111, rg, 0.002)], [0.12, 0.08, -0.12]);
  pt(17, collierU([q0[0], ya, -0.145], [0, 0, 1], r3, [1, 0, 0]), [-0.1, 0.36, 0]);
  // ---- liquide de refroidissement, tuyau de 2 po
  const hw = r2 + dh, TH = EAU.thermo, PO = EAU.pompe, E = RAD.eauHaut, Bb = RAD.eauBas, xb2 = -1.223, yb = 1.327, zp = PO[2];
  const col = (p, d, ecl, i) => pt(1, collierT(p, d, hw + 0.0002, 0.013), ecl, { noLabel: i > 0 });
  pt(27, durite([TH[0], 1.90, TH[2]], [TH[0], 1.975, TH[2]], hw), [0, 0.12, 0.18]); col([TH[0], 1.913, TH[2]], up, [0, 0.08, 0.18], 0); col([TH[0], 1.962, TH[2]], up, [0, 0.16, 0.18], 1);
  const f24 = [-2.115, 1.905, 0.355], g24 = [-2.195, 1.822, E[2]];
  pt(24, tubeB([[TH[0], 1.955, TH[2]], [TH[0], 2.014, TH[2]], [-1.50, 2.014, 0.595], [-1.767, 2.014, 0.595], f24, g24], r2, m, { rc: 0.055, radial: n }), [0, 0.28, 0.18]);
  pt(6, duriteC([V(g24).addScaledVector(V(f24).sub(V(g24)).normalize(), 0.03).toArray(), g24, [E[0] - 0.045, E[1], E[2]]], hw, 'rubber', 0.02), [0, 0.2, 0.08]);
  col(V(g24).addScaledVector(V(f24).sub(V(g24)).normalize(), 0.018), V(f24).sub(V(g24)), [0, 0.24, 0.12], 1); col([E[0] - 0.032, E[1], E[2]], [1, 0, 0], [-0.03, 0.26, 0.04], 1);
  pt(27, durite([PO[0] - 0.03, PO[1], zp], [-1.29, PO[1], zp], hw), [0.12, 0, 0.12], { noLabel: true }); col([-1.392, PO[1], zp], [1, 0, 0], [0.08, 0, 0.12], 1); col([-1.303, PO[1], zp], [1, 0, 0], [0.16, 0, 0.12], 1);
  pt(25, tubeB([[-1.325, PO[1], zp], [xb2, PO[1], zp], [xb2, yb, zp], [-1.68, yb, zp]], r2, m, { rc: 0.065, radial: n }), [0.2, -0.05, 0.14]);
  pt(6, durite([-1.65, yb, zp], [-1.81, yb, zp], hw, 'rubber', 1), [0, -0.12, 0.18], { noLabel: true }); col([-1.665, yb, zp], [1, 0, 0], [0.04, -0.16, 0.2], 1); col([-1.795, yb, zp], [1, 0, 0], [-0.04, -0.16, 0.2], 1);
  pt(26, [tubeB([[-1.78, yb, zp], [-2.156, yb, zp], [-2.19, 1.18, 0.41], [-2.165, Bb[1], Bb[2] + 0.012], [-2.205, Bb[1], Bb[2]]], r2, m, { rc: 0.05, radial: n }), cylD([-2.085, yb + 0.018, zp], up, 0.0165, 0.02, m, 20)], [-0.08, -0.08, 0.14]);
  pt(27, durite([-2.185, Bb[1], Bb[2]], [Bb[0] - 0.045, Bb[1], Bb[2]], hw), [0, -0.12, 0.06], { noLabel: true }); col([-2.198, Bb[1], Bb[2]], [1, 0, 0], [0.03, -0.14, 0.08], 1); col([Bb[0] - 0.032, Bb[1], Bb[2]], [1, 0, 0], [-0.03, -0.16, 0.05], 1);
  // raccord cannelé de 1 po, durite de 1 po du dégazage, raccord et durite de 3/8 du purgeur
  const b29 = [-2.085, yb + 0.036, zp], ev = RAD.event;
  pt(29, [hexa(b29, up, 0.034, 0.014, 'brass'), rond([b29[0], b29[1] + 0.014, b29[2]], up, [[0, 0], [0.0115, 0], [0.0132, 0.006], [0.0115, 0.0065], [0.0132, 0.0125], [0.0115, 0.013], [0.0132, 0.019], [0.0115, 0.026], [0, 0.026]], 'brass', 20)], [0, 0.03, 0.2]);
  const c13 = [[ev[0] - 0.035, ev[1], ev[2]], [ev[0] + 0.03, ev[1], ev[2]], [-2.17, 1.755, 0.27], [-2.115, 1.66, 0.315], [-2.085, 1.52, 0.42], [b29[0], 1.43, zp], [b29[0], b29[1] + 0.016, zp]];
  pt(13, [S.tube(c13, 0.0175, 'rubber', { seg: e ? 24 : 56, ends: 'none', radial: e ? 10 : 16 }), collierT([ev[0] - 0.026, ev[1], ev[2]], [1, 0, 0], 0.0177, 0.009), collierT([b29[0], b29[1] + 0.026, zp], up, 0.0177, 0.009)], [0, 0.1, 0.24]);
  const p30 = [RAD.pointeau[0] + 0.005, RAD.pointeau[1], RAD.pointeau[2]];
  pt(30, [hexa(p30, [1, 0, 0], 0.016, 0.01, 'brass'), tuyau([[p30[0] + 0.008, p30[1], p30[2]], [p30[0] + 0.026, p30[1], p30[2]], [p30[0] + 0.026, p30[1], p30[2] + 0.034]], 0.005, 'brass', { rc: 0.008, radial: 12 })], [0, 0.3, 0.16]);
  const c14 = [[p30[0] + 0.026, p30[1], p30[2] + 0.014], [p30[0] + 0.026, p30[1], p30[2] + 0.032], [p30[0] + 0.028, p30[1] + 0.003, p30[2] + 0.055], [p30[0] + 0.04, p30[1] + 0.02, p30[2] + 0.085], [-2.33, 1.945, 0.50], [-2.18, 1.975, 0.51], [-1.99, 2.005, 0.49], [-1.86, 2.04, 0.49], [-1.72, 2.015, 0.505], [-1.60, 1.975, 0.505], [-1.535, 1.955, 0.50], [-1.53, 1.90, 0.49], [-1.53, 1.846, 0.49]];
  pt(14, [S.tube(c14, 0.0085, 'rubber', { seg: e ? 40 : 90, ends: 'none', radial: e ? 8 : 12 }), collierT(c14[0], [0, 0, 1], 0.0087, 0.007), collierT([-1.53, 1.86, 0.49], up, 0.0087, 0.007), rond([-1.53, 1.80, 0.49], up, [[0, 0], [0.011, 0], [0.011, 0.02], [0.006, 0.024], [0.006, 0.06], [0, 0.06]], 'brass', 16)], [0, 0.36, 0.2]);
  allege(a0);
  return { view: { dir: [-0.7, 0.8, -1], prises: pr({ admission: prise([-2.169, 2.088, -0.503], up), moteurAir: prise(ADM, [1, 0, 0]), turboAir: prise(q0, [0, -1, 0]) }) } };
};
/** Coude de caoutchouc « cobra » de 4 po à 2 3/4 po : section qui diminue le long du quart de tour, bourrelet au milieu. */
function cobra(e) {
  const N = e ? 8 : 16, o = [], a = [-1.965, FIL.y, 0.345], f = [TURBO.x, TURBO.y, TURBO.zc - 0.022], R0 = 0.055, c = new THREE.CubicBezierCurve3(V(a), V([-1.90, FIL.y, 0.352]), V([TURBO.x, TURBO.y, 0.33]), V(f)), n = e ? 20 : 36, P = [], N3 = [], I = [];
  for (let i = 0; i <= N; i++) { const t = i / N, q = c.getPointAt(t), d = c.getTangentAt(t), X = new THREE.Vector3(0, 1, 0), Y = new THREE.Vector3().crossVectors(d, X).normalize(), r = R0 + (0.039 - R0) * Math.min(1, t * 1.25) + 0.003 * Math.exp(-(((t - 0.45) / 0.08) ** 2)); for (let j = 0; j <= n; j++) { const b = (j / n) * 2 * PI, k = X.clone().multiplyScalar(Math.cos(b)).addScaledVector(Y, Math.sin(b)); P.push(q.x + k.x * r, q.y + k.y * r, q.z + k.z * r); N3.push(k.x, k.y, k.z); } if (i) for (let j = 0; j < n; j++) { const u = (i - 1) * (n + 1) + j, v = u + n + 1; I.push(u, v, u + 1, v, v + 1, u + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N3, 3)); g.setIndex(I);
  o.push(new THREE.Mesh(g, S.box(0.01, 0.01, 0.01, 'rubber').material)); return o;
}
void chacun; void dir; void plein6; void ecrou; void rondelle;
