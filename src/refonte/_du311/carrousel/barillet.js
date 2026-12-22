// P108 : carrousel complet (cadre P136, axe P114, bras P116, capteur P112, moteur, croix de Malte, plaques d'usure, pinces).
// Ni la liste ni le dessin de P108 et P110 ne montrent de tiges de forage : il n'y en a pas.
import { S, G, T, V, PI, K, poseur, arc, rad, ty, tz, bague, disque, ori, ecrou, rondelle, boulon, collierP, dents } from './base.js';
import { conge, bloc, prisesDe, tuyau, roulement, torique, tourne, M } from '../outils.js';
import { prise, prisePosee } from '../../_commun/raccords.js';
import { TROUS, POTEAUX, cuve } from './cadre.js';
import { pince } from './bras.js';
const R = 'rougeMRI';
/** Croix de Malte à douze positions : entraxe C, rayon de la croix, rayon de la manivelle. */
const C = Math.hypot(...K.moteur), aM = Math.atan2(K.moteur[1], K.moteur[0]), RG = C * Math.cos(PI / 12), rG = C * Math.sin(PI / 12), rV = 0.036;
function croix(e) {
  const pts = [], n = e ? 3 : 8, w = 0.0098;
  for (let i = 0; i < 12; i++) {
    const a = aM + PI / 12 + (i / 12) * 2 * PI, c = Math.cos(a), s = Math.sin(a), q = (x, z) => [x * c - z * s, x * s + z * c], x0 = C - rG - 0.002;
    pts.push(q(RG - 0.002, -w)); for (let k = 0; k <= n; k++) { const t = -PI / 2 - (k / n) * PI; pts.push(q(x0 + Math.cos(t) * w, Math.sin(t) * w)); } pts.push(q(RG - 0.002, w));
    const b = a + PI / 12, cx = C * Math.cos(b), cz = C * Math.sin(b); for (let k = 0; k <= n; k++) { const t = b + PI + rad(48) - (k / n) * rad(96); pts.push([cx + Math.cos(t) * rV, cz + Math.sin(t) * rV]); }
  }
  const tr = Array.from({ length: 6 }, (_, i) => { const a = aM + (i / 6) * 2 * PI; return [Math.cos(a) * 0.085, Math.sin(a) * 0.085, 0.0135]; });
  return G(ty(pts, 0.0254, 'steel', { y: 2.0445, trous: [dents(0.0315, 0.0268), ...tr], bevel: 0.0008 }), bague(0.045, 0.0316, 2.057, 2.0645, 'steel', 'y'));
}
/** Plaque d'usure : deux couronnes jointes en spirale, bec dans l'ouverture du tambour ; vingt vis noyées. */
function usure(e) {
  const n = e ? 14 : 46;
  const c = [...arc(0, 0, 0.292, 70, 352, n * 2), [0.33, -0.035, 0], [0.338, 0.03, 0], [0.292, 0.045, 0], ...arc(0, 0, 0.2135, 372, 335, 6), ...arc(0, 0, 0.2135, 316, 70, n * 2)];
  const c2 = [...arc(0, 0, 0.197, 0, 360, e ? 24 : 72).slice(0, -1)];
  const v = [...Array.from({ length: 12 }, (_, i) => { const a = rad(82 + i * 23); return [Math.cos(a) * 0.253, Math.sin(a) * 0.253]; }), ...Array.from({ length: 8 }, (_, i) => { const a = rad(20 + i * 45); return [Math.cos(a) * 0.155, Math.sin(a) * 0.155]; })];
  const pont = [[Math.cos(rad(332)) * 0.2145, Math.sin(rad(332)) * 0.2145], [Math.cos(rad(332)) * 0.196, Math.sin(rad(332)) * 0.196], [Math.cos(rad(322)) * 0.196, Math.sin(rad(322)) * 0.196], [Math.cos(rad(322)) * 0.2145, Math.sin(rad(322)) * 0.2145]];
  return { c, c2, pont, v };
}
/** Moteur orbital : bride à deux trous, carter à deux orifices, corps rond, couvercle à sept vis. Axe selon +Y, portée y = 0 ; orifices vers −Z. */
export const ORIF = [[-0.0215, 0.047, -0.049], [0.0215, 0.047, -0.049]];
function moteur(e) {
  const n = e ? 18 : 48, m = M.noir;
  const o = [ty(conge([[-0.066, -0.016], [-0.03, -0.042], [0.03, -0.042], [0.066, -0.016], [0.066, 0.016], [0.03, 0.042], [-0.03, 0.042], [-0.066, 0.016]].map((q) => [...q, 0.012]).reverse(), 0, 5), 0.016, m, { y: 0.008, trous: e ? [] : [[-0.053, 0, 0.0068], [0.053, 0, 0.0068]] }), disque(0.0395, -0.012, 0, m, 'y', [0, 0, 0], n),
    bloc(-0.043, 0.043, 0.014, 0.076, -0.047, 0.034, m, e ? 0 : 0.007), disque(0.044, 0.014, 0.076, m, 'y', [0, 0, 0], n),
    tourne([[0, 0.074], [0.0475, 0.074], [0.048, 0.077], [0.048, 0.101], [0.0474, 0.1018], [0.0474, 0.1026], [0.048, 0.1034], [0.048, 0.166], [0.0474, 0.1668], [0.0474, 0.1676], [0.048, 0.1684], [0.048, 0.184], [0.046, 0.187], [0, 0.187]], m, 'y', undefined, n)];
  for (const [x, y, z] of ORIF) o.push(T(S.lathe([[0.012, 0], [0.0155, 0], [0.0155, 0.0022], [0.0146, 0.003], [0.0094, 0.003], [0.0094, -0.012], [0, -0.012]], m, { seg: e ? 12 : 28 }), [x, y, z + 0.0015], [-PI / 2, 0, 0]));
  if (!e) for (let i = 0; i < 7; i++) { const a = (i / 7) * 2 * PI; o.push(T(S.nut(0.0127, 0.0055, 'black'), [Math.cos(a) * 0.036, 0.1895, Math.sin(a) * 0.036])); }
  o.push(S.cyl(0.0127, 0.03, 'steel', { seg: e ? 8 : 20, pos: [0, -0.026, 0] }));
  return o;
}
/** Collier à deux moitiés du porte-boyau (Ø3 1/4 po) : axe selon Z, pied fileté vers +X. */
const collierBoyau = (e) => {
  const r = 0.0413, t = 0.0045, w = 0.036, n = e ? 8 : 20, o = [];
  for (const s of [-1, 1]) {
    const c = s > 0 ? [-86, 86] : [94, 266]; o.push(tz([...arc(0, 0, r + t, c[0], c[1], n), ...arc(0, 0, r, c[1], c[0], n)], w, 'galva'));
    for (const k of [-1, 1]) { o.push(bloc(Math.min(s * 0.003, s * 0.0075), Math.max(s * 0.003, s * 0.0075), Math.min(k * r, k * (r + 0.03)), Math.max(k * r, k * (r + 0.03)), -w / 2, w / 2, 'galva', e ? 0 : 0.0012)); if (s > 0) { const b = boulon([0.0075, k * (r + 0.017), 0], [-1, 0, 0], 0.0095, 0.024, { e, rond: 0.0016 }); o.push(b.vis, T(S.nut(0.0143, 0.008, 'zinc', { axis: 'x' }), [-0.0118, k * (r + 0.017), 0])); } }
  }
  return o;
};

export function P108(api, o = {}) {
  const p = poseur(api, o), e = p.e, n = e ? 16 : 40, prises = {}, HT = [0, 0.55, 0];
  p.sub('21', 'P136', [0, 0, 0], null, [0, 0, 0]);
  p.sub('10', 'P114', [0, 0, 0], null, [-0.9, 0, -0.5]);
  const br = p.sub('11', 'P116', [0, 0, 0], null, [0.75, 0, 0.1]); for (const [k, v] of Object.entries(prisesDe(br))) prises[k] = v;
  // pinces du bras : entre les colliers de l'arbre
  { const l = K.mors.map((y, i) => { const q = pince(api, { ...o, ensemble: e }), g = T(q.o, [K.A[0], y, K.A[1]], [0, -K.cap, 0]); g.updateMatrixWorld(true); for (const [k, v] of Object.entries(q.prises)) prises[`pince${i ? 'H' : 'B'}_${k}`] = prisePosee(v, g.matrix); return g; }); l.forEach((g, i) => api.part('13', g, [1.05, 0, 0.35], i ? { noLabel: true } : {})); }
  // plaques d'usure et leurs quarante vis
  const U = usure(e), yb = K.ep + 0.0064, yh = K.yh - K.ep - 0.0064, plaq = (y) => [ty(U.c, 0.0127, 'steel', { y, bevel: e ? 0 : 0.0006 }), ty(U.c2, 0.0127, 'steel', { y, trous: [arc(0, 0, 0.108, 0, 360, e ? 14 : 40).slice(0, -1)] }), ty(U.pont, 0.0127, 'steel', { y })];
  p('23', plaq(yb), [0, 0.3, 0.6]); p('22', plaq(yh), [0, -0.3, 0.6]);
  { const vis = [[yb + 0.0064, -1], [yh - 0.0064, 1]].flatMap(([y, s]) => U.v.map(([x, z]) => [[x, y, z], [0, s, 0]])); const tete = S.lathe(e ? [[0, 0], [0.0075, 0], [0.0075, 0.002], [0, 0.002]] : [[0.0032, -0.003], [0.0062, -0.0008], [0.0085, 0.0009], [0.0085, 0.0012], [0.0032, 0.0012], [0.0032, -0.002], [0, -0.002]], 'zinc', { seg: e ? 6 : 14 }); p.n('27', vis.map(([q, d]) => ori(e ? tete.clone() : G(tete.clone(), S.cyl(0.0046, 0.0105, 'zinc', { seg: 8, pos: [0, -0.0068, 0] })), q, V(d).negate().toArray())), (i) => [0, i < 20 ? 0.38 : -0.38, 0.6]); }
  // déflecteurs de tiges : tôle pliée sur la joue avant de chaque tambour
  { const a = rad(6), c = Math.cos(a), s = Math.sin(a), dl = (y) => T(G(ty(conge([[0.29, 0.0064], [0.338, 0.0064], [0.372, 0.034], [0.3675, 0.038], [0.3365, 0.0128], [0.29, 0.0128]].map((q) => [...q, 0.002]), 0, 2), 0.15, R)), [0, y, 0], [0, -a, 0]), ys = [K.ep + 0.082, K.yh - K.ep - 0.082];
    p.n('2', ys.map(dl), [0.35, 0, 0.12]);
    p.b('30', '36', ys.flatMap((y) => [-0.045, 0.045].map((d) => [[0.313 * c - 0.0128 * s, y + d, 0.313 * s + 0.0128 * c], [s, 0, -c]])), 0.0127, 0.019, 0.16, 0, [0.35, 0, 0.12]); }
  // entraînement : roulement 6305, manivelle, croix, rondelle, bagues, joint et graissage
  const [mx, mz] = K.moteur;
  if (!e) {
    p('8', T(roulement(0.031, 0.0125, 2.0, 2.0165), [mx, 0, mz]), [0, 0.18, 0]);
    p('18', croix(e), [0, 0.42, 0]);
    const b = aM + PI, lobe = [Math.cos(b) * rG, Math.sin(b) * rG]; p('19', T(G(disque(0.0353, 2.03, 2.057, 'steel', 'y', [0, 0, 0], n), S.cyl(0.0125, 0.03, 'steel', { seg: 24, pos: [0, 2.017, 0] }), bague(0.019, 0.0128, 2.0665, 2.087, 'steel', 'y', [0, 0, 0], n), ty([...arc(0, 0, 0.0355, (b * 180) / PI + 60, (b * 180) / PI + 300, 24), ...arc(lobe[0], lobe[1], 0.0155, (b * 180) / PI - 80, (b * 180) / PI + 80, 14)], 0.0085, 'steel', { y: 2.062 }), S.cyl(0.009, 0.026, 'steel', { seg: 20, pos: [lobe[0], 2.046, lobe[1]] })), [mx, 0, mz]), [0, 0.5, 0]);
    p('14', G(bague(0.0515, 0.0335, 2.0178, 2.031, 'brass', 'y', [0, 0, 0], n)), [0, 0.28, 0]);
    p('24', tuyau([...cuve(-0.02, false), cuve(-0.02, false)[0]].filter((_, i) => i % 2 === 0).concat([cuve(-0.02, false)[0]]).map(([x, z]) => [x, K.couv - 0.016, z]), 0.0024, M.joint, { rc: 0.004, radial: 8 }), [0, 0.68, 0]);
    p('4', torique(0.0305, 0.0018, 0, M.joint).translateX(0.005).translateY(K.couv + 0.0012).translateZ(-0.138), [0, 0.86, 0]);
  }
  p.n('12', [[0.103, 1], [K.yh - 0.086, -1]].map(([y, s]) => bague3(y, s, n)), (i) => [0, i ? -0.3 : 0.3, 0]);
  p('7', T(G(moteur(e)), [mx, K.couv, mz]), [0, 1.0, 0]);
  p.b('32', '36', [-0.053, 0.053].map((x) => [[mx + x, K.couv + 0.016, mz], [0, -1, 0]]), 0.0127, 0.0381, 0.12, 0, [0, 1, 0]);
  ORIF.forEach(([x, y, z], i) => { prises[i ? 'moteurB' : 'moteurA'] = prise([mx + x, K.couv + y, mz + z - 0.0015], [0, 0, -1]); });
  // trappe de visite à poignée, quatre vis
  const tq = [0.005, -0.138], t4 = [45, 135, 225, 315].map((a) => [tq[0] + Math.cos(rad(a)) * 0.0355, tq[1] + Math.sin(rad(a)) * 0.0355]);
  p('20', [T(G(disque(0.0455, 0.0002, 0.0065, R, 'y', [0, 0, 0], n), tuyau([[-0.028, 0.006, 0.018], [-0.028, 0.03, 0.018], [0.028, 0.03, -0.018], [0.028, 0.006, -0.018]].map(([x, y, z]) => [x * 0.9, y, z * 0.4]), 0.0035, 'steel', { rc: 0.007, radial: e ? 5 : 10 })), [tq[0], K.couv, tq[1]])], [0, 0.95, 0]);
  // capteur du bras : support sur la butée du haut, face sensible sous le bras
  const cx = 0.3685, cz = 0.02, yc = 2.044;
  p('26', [ty(conge([[0.316, -0.077], [0.372, -0.077], [0.392, -0.004], [cx - 0.0225, 0.008]].reverse().map((q) => [...q, 0.003]), 0, 3), 0.024, R, { y: yc }), bague(0.0295, 0.0224, yc - 0.012, yc + 0.012, R, 'y', [cx, 0, cz], n), bloc(0.313, 0.3745, yc - 0.012, yc + 0.012, -0.0769, -0.066, R, e ? 0 : 0.002), bloc(cx - 0.008, cx + 0.008, yc - 0.012, yc + 0.012, cz + 0.024, cz + 0.045, R, e ? 0 : 0.002)], [0.25, 0.25, 0.35]);
  const c1 = p.sub('1', 'P112', [cx, 2.103, cz], null, [0.25, 0.45, 0.35]); { const q = prisesDe(c1).cable; if (q) prises.capteur = q; }
  p.b('29', '35', [...t4.map(([x, z]) => [[x, K.couv + 0.0065, z], [0, -1, 0]]), ...[0.3235, 0.3645].map((x) => [[x, yc, -0.066], [0, 0, -1]]), [[cx - 0.008, yc, cz + 0.036], [1, 0, 0]]], 0.0095, 0.0254, 0.16, 0, [0.05, 0.6, 0.1]);
  // butées réglables et contre-écrous
  const [bx, bz, yB, yA] = K.butee, za = 0.032 * (bx / K.A[0]) - 0.0475, hb = [yB, yA];
  p.b('34', null, hb.map((y) => [[bx, y, za - 0.0165], [0, 0, -1]]), 0.0254, 0.0635, 0.2);
  p.n('38', hb.map((y) => rondelle([bx, y, bz + 0.0002], [0, 0, 1], 0.0254, e, 0.0034)), [0.08, 0, 0.1]);
  p.n('41', hb.map((y) => T(S.nut(0.0381, 0.014, 'zinc', { axis: 'z' }), [bx, y, bz + 0.0108])), [0.08, 0, 0.15]);
  // glissières du bras, dix vis noyées dans leurs lamages
  const gl = arc(0, 0, 0.318, 2, 58, 4).map(([x, z]) => [x, z]), yg = [2.087, -0.019];
  p.n('17', yg.map((y) => ty([...arc(0, 0, 0.342, -4, 63, e ? 8 : 26), ...arc(0, 0, 0.294, 63, -4, e ? 8 : 26)], 0.019, M.polymere, { y: y + (y > 1 ? 0.0095 : 0.0095), trous: e ? [] : gl.map((q) => [...q, 0.0118]) })), (i) => [0.2, i ? -0.3 : 0.6, 0.15]);
  p.b('31', '36', yg.flatMap((y) => gl.map(([x, z]) => [[x, y > 1 ? y + 0.0075 : y + 0.0115, z], [0, y > 1 ? -1 : 1, 0]])), 0.0127, 0.0254, 0.14, 0, [0.2, 0.15, 0.15]);
  // évent, colliers caoutchoutés, colliers de soutien, collier du faisceau
  { const a = rad(-60), d = [Math.cos(a), 0, Math.sin(a)]; p('6', ori([T(S.nut(0.0143, 0.006, 'brass'), [0, 0.003, 0]), S.lathe([[0.0055, 0.006], [0.0055, 0.014], [0.003, 0.017], [0, 0.017]], 'brass', { seg: 14 })], d.map((v, i) => (i === 1 ? 2.046 : v * 0.25)), d), d.map((v) => v * 0.12)); }
  const c5 = [[0.285, K.yh, -0.222], [0.235, K.yh, -0.215], [-0.31, K.yh, -0.225]], x7 = POTEAUX[7], x3 = POTEAUX[3];
  p.n('5', c5.map((q) => collierP(0.0143, e, q, [0, 1, 0], [0, 0, 1], M.zinc)), [0, 0.2, -0.1]);
  const up = [0, 1, 0], f7 = x7[0] - x7[2] / 2, c3 = [...[1.29, 0.8, 0.31].map((y) => [[f7, y, x7[1] - 0.02], [-1, 0, 0], up]), ...[1.375, 0.69].map((y) => [[x3[0] - x3[2] / 2, y, x3[1] - 0.012], [-1, 0, 0], up]), ...[1.82, 1.67, 0.38].map((y) => [[x7[0] + x7[2] / 2, y, x7[1]], [1, 0, 0], up]), ...[[-0.435, 0.03], [-0.415, -0.03]].map(([x, z]) => [[x, 0, z], [0, -1, 0], [0, 0, 1]])];
  p.n('3', c3.map(([q, d, ax]) => collierP(0.0159, e, q, d, ax)), (i) => c3[i][1].map((v) => v * 0.12));
  p.b('28', '39', [...c5.map((q) => [q, [0, 1, 0]]), ...c3].map(([q, d]) => [V(q).addScaledVector(V(d), 0.0036).toArray(), V(d).negate().toArray()]), 0.0095, 0.0159, 0.2);
  p('16', [T(G(collierBoyau(e)), [-0.587, 1.145, 0.005]), S.cyl(0.0127, 0.085, 'zinc', { axis: 'x', seg: e ? 8 : 20, pos: [-0.497, 1.145, 0.005] }), T(S.nut(0.0381, 0.02, 'zinc', { axis: 'x' }), [-0.449, 1.145, 0.005]), T(S.nut(0.0381, 0.014, 'zinc', { axis: 'x' }), [-0.5165, 1.145, 0.005])], [-0.3, 0, 0]);
  // fixation au mât : plaquettes sur l'autre face des appuis (non dessinés), vis, écrous
  const fx = K.face + 0.0195, X = TROUS.x, Y = TROUS.y.flatMap((l) => [[l[0], l[1]], [l[2], l[3]]]), tr = Y.flatMap((y) => X.flatMap((x) => y.map((v) => [x, v]))), cc = Y.flatMap((y) => X.map((x) => [x, (y[0] + y[1]) / 2]));
  const obl = (x, y) => [...arc(x, y + 0.024, 0.0235, 0, 180, e ? 5 : 14), ...arc(x, y - 0.024, 0.0235, 180, 360, e ? 5 : 14)];
  p.n('15', cc.map(([x, y]) => tz(obl(x, y), 0.0064, 'zinc', { z: fx + 0.0032, trous: e ? [] : [[x, y + 0.0225, 0.0102], [x, y - 0.0225, 0.0102]] })), [0, 0, 0.12]);
  p.b('33', '37', tr.map(([x, y]) => [[x, y, K.face - 0.019], [0, 0, 1]]), 0.01905, 0.0889, 0.16);
  p.n('37', tr.map(([x, y]) => rondelle([x, y, fx + 0.0064], [0, 0, 1], 0.01905, e)), [0, 0, 0.16]);
  p.n('40', tr.map(([x, y]) => ecrou([x, y, fx + 0.009], [0, 0, 1], 0.01905)), [0, 0, 0.2]);
  // graissage : deux tubes des bagues de l'axe, un tube de la chambre d'engrenage ; branchés aux deux bouts
  const nip = (q, d) => ori([T(S.nut(0.0111, 0.006, 'brass'), [0, 0.003, 0]), S.cyl(0.0042, 0.012, 'brass', { seg: 10, pos: [0, 0.009, 0] }), T(S.nut(0.0095, 0.006, 'brass'), [0, 0.014, 0])], q, d), av = (q, d, k) => V(q).addScaledVector(V(d), k).toArray();
  const gr = (A, dA, B, dB, via) => G(nip(A, dA), nip(B, dB), tuyau([av(A, dA, 0.012), av(A, dA, 0.034), ...via, av(B, dB, 0.034), av(B, dB, 0.012)], 0.0032, M.polymere, { rc: 0.014, radial: e ? 6 : 10 }));
  const yG = [0.062, K.yh - 0.045], u = [Math.cos(rad(-120)), 0, Math.sin(rad(-120))], ru = 0.0525;
  p.n('9', yG.map((y, i) => gr([u[0] * ru, y, u[2] * ru], u, [0.03, i ? K.yh - K.ep - 0.0127 : K.ep + 0.0127, -0.135], [0, i ? -1 : 1, 0], [])), (i) => [0, i ? -0.15 : 0.15, -0.3]);
  if (!e) p('25', gr([0.0, K.yh, -0.07], [0, 1, 0], [-0.147, 2.05, 0.182], [0.63, 0, -0.777], [[-0.06, K.yh + 0.02, 0.0], [-0.075, K.yh + 0.012, 0.06]].slice(0, 0)), [0, 0.35, 0]);
  return { view: { dir: [0.45, 0.4, 1], prises } };
}
const bague3 = (y, s, n) => tourne([[0.0322, s * -0.05], [0.0403, s * -0.05], [0.0403, s * -0.006], [0.056, s * -0.006], [0.056, 0], [0.0322, 0], [0.0322, s * -0.05]][s > 0 ? 'slice' : 'reverse'](), 'brass', 'y', [0, y - (s > 0 ? 0.012 : -0.012), 0], n);
