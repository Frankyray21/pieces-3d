// P246 caisse de batteries, P248 support élastique du moteur, P250 réservoir de carburant, P254 panneau de coupe-batterie.
import { S, G, T, PI, rr, conge, tz, tx, ty, tuyau, tourne, vis, atelier, chacun, dir, hexa, plein6, cylD, rond, vis1, rondelle, ecrou, collierT, jic } from './commun.js';
import { arc, bloc, V, pliage } from '../outils.js';
import { prise } from '../../_commun/raccords.js';
const pave = (x0, x1, y0, y1, z0, z1, m, r = 0.003) => bloc(x0, x1, y0, y1, z0, z1, m, r);

/** Batterie 750 A (groupe 31) : bac, couvercle, deux bornes filetées, poignées. Origine : dessous, au centre ; long selon X. */
export const batterie = () => G(pave(-0.163, 0.163, 0, 0.195, -0.085, 0.085, 'black', 0.006), pave(-0.165, 0.165, 0.193, 0.215, -0.0865, 0.0865, 'black', 0.005), pave(-0.12, 0.12, 0.214, 0.224, -0.05, 0.05, 'black', 0.004),
  ...[1, -1].map((s) => G(cylD([s * 0.135, 0.214, 0.055], [0, 1, 0], 0.013, 0.008, 'darkSteel', 18), cylD([s * 0.135, 0.222, 0.055], [0, 1, 0], 0.0047, 0.018, 'zinc', 12), hexa([s * 0.135, 0.224, 0.055], [0, 1, 0], 0.0145, 0.007), T(S.ring(0.019, 0.014, 0.003, s > 0 ? 'lampRed' : 'black'), [s * 0.135, 0.2155, 0.055]))));
export const BATT = [-0.169, 0.169];
const LX = 0.354, LZ = 0.106, HB = 0.262;

/** P246 : origine au milieu du fond de la caisse ; long selon X, dos vers +Z. opts.monte : couvercle en place. */
export const P246 = (api, opts = {}) => {
  const pt = atelier(api, opts), m = 'rougeMRI', t = 0.004;
  // caisse : dos haut, devant bas, bouts échancrés ; couvercle plié (dessus et devant)
  const bout = conge([[LZ, 0], [LZ, HB - 0.012, 0.008], [LZ - 0.03, HB - 0.012], [LZ - 0.03, 0.195, 0.022], [-LZ + 0.075, 0.175, 0.022], [-LZ + 0.075, 0.235, 0.006], [-LZ + 0.03, 0.235, 0.006], [-LZ, 0.2, 0.004], [-LZ, 0]], 0, 4);
  const caisse = G(ty(rr(2 * LX, 2 * LZ, 0.004, 2), t, m, { y: t / 2, trous: [[0.0, 0.0, 0.006]] }), tz(conge([[-LX, 0], [LX, 0], [LX, HB - 0.012], [-LX, HB - 0.012]], 0.006, 3), t, m, { z: LZ, trous: [[-0.26, 0.19, 0.007], [0.26, 0.19, 0.007], [0.26, 0.1, 0.007]] }), tz([[-LX, 0], [LX, 0], [LX, 0.07], [-LX, 0.07]], t, m, { z: -LZ }), ...[1, -1].map((s) => tx(bout, t, m, { x: s * LX })), ...[1, -1].flatMap((s) => [1, -1].map((q) => T(S.weld([[s * (LX - 0.003), 0.006, q * (LZ - 0.003)], [s * (LX - 0.003), q > 0 ? 0.24 : 0.066, q * (LZ - 0.003)]], 0.006, m)))));
  const joue = conge([[-LZ - 0.006, HB], [-LZ - 0.006, 0.055], [-LZ + 0.015, 0.055, 0.01], [-LZ + 0.065, HB - 0.035, 0.03], [LZ - 0.01, HB - 0.02, 0.01], [LZ - 0.01, HB]], 0, 4);
  const couv = G(ty(rr(2 * LX + 0.012, 2 * LZ + 0.01, 0.004, 2, 0, -0.002), t, m, { y: HB, trous: [[0, 0, 0.006]] }), tz([[-LX - 0.006, 0.055], [LX + 0.006, 0.055], [LX + 0.006, HB], [-LX - 0.006, HB]], t, m, { z: -LZ - 0.006 }), ...[1, -1].map((s) => tx(joue, 0.003, m, { x: s * (LX + 0.0045) })));
  pt(1, G(caisse, opts.monte || opts.ensemble ? couv : T(couv, [0, 0.02, -0.42])), [0, 0, 0]);
  // bride : deux cornières et une barre plate ; tige filetée, quatre écrous et rondelles
  pt(2, G(...[1, -1].map((s) => G(tz([[s * 0.075 - 0.015, 0.2465], [s * 0.075 + 0.015, 0.2465], [s * 0.075 + 0.015, 0.2435], [s * 0.075 - 0.015, 0.2435]].reverse(), 0.17, m), tx([[-0.085, 0.215], [0.085, 0.215], [0.085, 0.246], [-0.085, 0.246]], 0.003, m, { x: s * 0.0895 }))), pave(-0.09, 0.09, 0.2465, 0.251, -0.019, 0.019, m, 0.001)), [0, 0.28, 0], { cache: true });
  pt(3, cylD([0, -0.018, 0], [0, 1, 0], 0.0047, 0.295, 'zinc', 14), [0, -0.3, 0], { cache: true });
  const D = 0.0095, ec = [[-0.0095, -1, -0.38], [0.0045, 1, -0.2], [0.253, 1, 0.42], [0.266, 1, 0.48]];
  ec.forEach(([y, s, e], i) => { pt(5, rondelle([0, i === 3 ? 0.264 : i === 0 ? -0.001 : y - 0.0002, 0], [0, s, 0], D), [0, e * 0.94, 0], { cache: true, noLabel: i > 0 }); pt(4, ecrou([0, i === 0 ? -0.003 : y + 0.002, 0], [0, s, 0], D), [0, e, 0], { cache: true, noLabel: i > 0 }); });
  return { view: { dir: [0.9, 0.7, -1], prises: { cables: prise([-LX, 0.21, 0.04], [-1, 0, 0]) }, cote: { L: 2 * LX, l: 2 * LZ, h: HB } } };
};

/** P248 : origine sur la face du dessus de l'isolateur (sous la patte du moteur), axe vertical ; oreilles selon X. */
export const P248 = (api, opts = {}) => {
  const pt = atelier(api, opts), n = opts.ensemble ? 18 : 36, D = 0.0127, d = 0.0095, L = 0.048, yo = -0.036, ep = opts.patte ?? 0.008;
  pt(2, G(tourne([[0.0068, 0], [0.024, 0], [0.026, -0.002], [0.027, -0.014], [0.033, -0.03], [0.033, -0.0342], [0.0068, -0.0342], [0.0068, 0]].reverse(), 'rubber', 'y', undefined, n), tourne([[0.0068, -0.0395], [0.0265, -0.0395], [0.0265, -0.058], [0.025, -0.06], [0.0068, -0.06], [0.0068, -0.0395]].reverse(), 'rubber', 'y', undefined, n), tourne([[0.0068, 0.0004], [0.0105, 0.0004], [0.0105, -0.0604], [0.0068, -0.0604], [0.0068, 0.0004]].reverse(), 'zinc', 'y', undefined, 20),
    ty([...arc(-L, 0, 0.016, 112, 248, 6), ...arc(0, 0, 0.0345, 250, 290, 6), ...arc(L, 0, 0.016, -68, 68, 6), ...arc(0, 0, 0.0345, 70, 110, 6)], 0.0045, 'zinc', { y: -0.0368, trous: [[L, 0, 0.0052], [-L, 0, 0.0052], [0, 0, 0.012]] })), [0, 0, 0]);
  pt(4, tourne([[0.0068, -0.0665], [0.026, -0.0665], [0.0275, -0.065], [0.0275, -0.062], [0.026, -0.0606], [0.0068, -0.0606], [0.0068, -0.0665]], 'zinc', 'y', undefined, n), [0, -0.05, 0]);
  const nl = (y, dia) => G(rondelle([0, y, 0], [0, 1, 0], dia), rondelle([0, y + dia * 0.2, 0], [0, 1, 0], dia * 0.98));
  pt(1, nl(ep, D), [0, 0.07, 0]); pt(1, nl(-0.0665 - D * 0.4, D), [0, -0.08, 0], { noLabel: true, cache: true });
  pt(6, vis1([0, ep + D * 0.4, 0], [0, 1, 0], D, 0.1016), [0, 0.13, 0]);
  pt(8, ecrou([0, -0.0665 - D * 0.4, 0], [0, -1, 0], D), [0, -0.12, 0]);
  [L, -L].forEach((x, i) => {
    // les oreilles se boulonnent au longeron, sous elles (épaisseur de 25 mm supposée)
    pt(3, T(nl(-0.0345, d), [x, 0, 0]), [0, 0.03, 0], { noLabel: i > 0 }); pt(3, T(nl(-0.0645 - d * 0.4, d), [x, 0, 0]), [0, -0.05, 0], { noLabel: true, cache: true });
    pt(5, vis1([x, -0.0345 + d * 0.4, 0], [0, 1, 0], d, 0.0572), [0, 0.07, 0], { noLabel: i > 0 }); pt(7, ecrou([x, -0.0645 - d * 0.4, 0], [0, -1, 0], d), [0, -0.09, 0], { noLabel: i > 0 });
  });
  return { view: { dir: [0.8, 0.5, 1] } };
};

/** P250 : 26 × 12 × 15 po ; origine au milieu du fond. Jauge vers +X (avant), remplissage vers -X, coude tourné vers +Z. */
export const RES = { L: 0.66, H: 0.305, l: 0.381, remplissage: [-0.211, 0.0] };
export const P250 = (api, opts = {}) => {
  const pt = atelier(api, opts), ens = !!opts.ensemble, { L, H, l } = RES, m = 'rougeMRI', n = ens ? 24 : 48;
  const js = [0.217, 0.012], ev = [-0.092, 0.012], rm = [RES.remplissage[0], 0.012];
  // cuve : tôle de 4,8 mm pliée, bouts soudés en retrait, bossages, quatre pattes trouées
  pt(5, G(tz(rr(L, H, 0.012, 4, 0, H / 2), l - 0.012, m), ...[1, -1].map((s) => G(tz(rr(L - 0.004, H - 0.004, 0.01, 4, 0, H / 2), 0.0048, m, { z: s * (l / 2 - 0.0034) }), T(S.weld([[-L / 2 + 0.01, H - 0.003, 0], [L / 2 - 0.01, H - 0.003, 0], [L / 2 - 0.003, H - 0.012, 0], [L / 2 - 0.003, 0.012, 0], [L / 2 - 0.012, 0.003, 0], [-L / 2 + 0.012, 0.003, 0], [-L / 2 + 0.003, 0.012, 0], [-L / 2 + 0.003, H - 0.012, 0]], 0.005, m, { closed: true }), [0, 0, s * (l / 2 - 0.006)]))),
    ...[1, -1].flatMap((a) => [1, -1].map((b) => G(tx(conge([[b * 0.15 - 0.028, 0], [b * 0.15 + 0.028, 0], [b * 0.15 + 0.028, 0.06], [b * 0.15 - 0.028, 0.06]], 0.006, 3), 0.006, m, { x: a * (L / 2 + 0.003) }), ty(a > 0 ? [[L / 2, b * 0.15 - 0.028], ...arc(L / 2 + 0.035, b * 0.15, 0.028, -90, 90, 10), [L / 2, b * 0.15 + 0.028]] : [[-L / 2, b * 0.15 + 0.028], ...arc(-L / 2 - 0.035, b * 0.15, 0.028, 90, 270, 10), [-L / 2, b * 0.15 - 0.028]], 0.006, m, { y: 0.003, trous: [rr(0.018, 0.011, 0.005, 4, a * (L / 2 + 0.036), b * 0.15)] })))),
    tourne([[0.058, H - 0.002], [0.079, H - 0.002], [0.079, H + 0.009], [0.078, H + 0.0102], [0.058, H + 0.0102], [0.058, H - 0.002]], m, 'y', [js[0], 0, js[1]], n), tourne([[0.03, H - 0.002], [0.043, H - 0.002], [0.04, H + 0.008], [0.037, H + 0.012], [0.03, H + 0.012], [0.03, H - 0.002]], m, 'y', [ev[0], 0, ev[1]], n), tourne([[0.0262, H - 0.002], [0.0302, H - 0.002], [0.0302, H + 0.052], [0.0262, H + 0.052], [0.0262, H - 0.002]], m, 'y', [rm[0], 0, rm[1]], n)), [0, 0, 0]);
  // jauge : joint, plaque, transmetteur, vis, tube plongeur, deux adaptateurs
  const [x, z] = js, yp = H + 0.0118, c8 = Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) * PI / 4; return [x + 0.0695 * Math.cos(a), z + 0.0695 * Math.sin(a)]; });
  pt(6, tourne([[0.058, H + 0.0102], [0.079, H + 0.0102], [0.079, H + 0.0118], [0.058, H + 0.0118], [0.058, H + 0.0102]], 'rubber', 'y', [x, 0, z], n), [0, 0.09, 0]);
  const a1 = [x + 0.036, z + 0.012], a2 = [x + 0.013, z + 0.037];
  pt(4, G(ty(Array.from({ length: 48 }, (_, i) => [x + 0.079 * Math.cos(i * PI / 24), z + 0.079 * Math.sin(i * PI / 24)]), 0.005, 'zinc', { y: yp + 0.0025, trous: ens ? [] : [[x - 0.012, z - 0.012, 0.022], ...c8.map((p) => [...p, 0.0036])] }), ...[a1, a2].map((p) => cylD([p[0], yp + 0.004, p[1]], [0, 1, 0], 0.0125, 0.016, 'zinc', 22))), [0, 0.18, 0]);
  const jg = [x - 0.012, z - 0.012], y1 = yp + 0.005;
  pt(3, G(rond([jg[0], y1, jg[1]], [0, 1, 0], [[0, 0], [0.036, 0], [0.036, 0.004], [0.034, 0.006], [0.022, 0.007], [0.02, 0.011], [0, 0.012]], 'zinc', n), rond([jg[0], y1 - 0.001, jg[1]], [0, -1, 0], [[0, 0], [0.0205, 0], [0.0205, 0.25], [0.018, 0.254], [0, 0.254]], 'zinc', 28), ...[0, 1, 2, 3, 4].map((i) => hexa([jg[0] + 0.029 * Math.cos(i * 1.257), y1 + 0.005, jg[1] + 0.029 * Math.sin(i * 1.257)], [0, 1, 0], 0.007, 0.003)), ...[1, -1].map((s) => cylD([jg[0] + s * 0.007, y1 + 0.011, jg[1]], [0, 1, 0], 0.0022, 0.009, 'brass', 10)), pave(jg[0] - 0.013, jg[0] + 0.013, y1 + 0.011, y1 + 0.013, jg[1] - 0.004, jg[1] + 0.004, 'plastic', 0.001)), [0, 0.42, 0]);
  c8.forEach((p, i) => { pt(15, rondelle([p[0], y1, p[1]], [0, 1, 0], 0.00635), [0, 0.24, 0], { cache: true, noLabel: i > 0 }); pt(14, vis1([p[0], y1 + 0.0013, p[1]], [0, 1, 0], 0.00635, 0.0127), [0, 0.28, 0], { noLabel: i > 0 }); });
  const ya = yp + 0.02;
  pt(11, jic([a1[0], ya, a1[1]], [0, 1, 0], 0.0092), [0, 0.27, 0]); pt(10, jic([a2[0], ya, a2[1]], [0, 1, 0], 0.0082), [0, 0.27, 0.03]);
  pt(7, G(tuyau([[a1[0], yp - 0.004, a1[1]], [a1[0], 0.03, a1[1]]], 0.0048, 'copper', { radial: 12 }), hexa([a1[0], yp - 0.004, a1[1]], [0, -1, 0], 0.016, 0.02, 'brass')), [0, 0.12, 0], { cache: true });
  // mise à l'air : bouchon réducteur de 2 po, embout cannelé, boyau de 3/8 po de 48 po qui redescend derrière la cuve
  const yh = H + 0.012, bB = [ev[0], yh + 0.034, ev[1]];
  pt(12, G(rond([ev[0], yh - 0.02, ev[1]], [0, 1, 0], [[0, 0], [0.0292, 0], [0.0292, 0.02], [0, 0.02]], 'zinc', 28), plein6([ev[0], yh, ev[1]], [0, 1, 0], 0.064, 0.017)), [0, 0.12, 0]);
  pt(13, G(hexa([ev[0], yh + 0.017, ev[1]], [0, 1, 0], 0.0175, 0.01), rond([ev[0], yh + 0.027, ev[1]], [0, 1, 0], [[0, 0], [0.005, 0], [0.0062, 0.004], [0.005, 0.0045], [0.0062, 0.0085], [0.005, 0.009], [0.0062, 0.013], [0.0045, 0.017], [0.003, 0.017], [0.003, 0]], 'brass', 16)), [0, 0.2, 0]);
  const rv = 0.0088, fin = [ev[0] + 0.05, 0.06, -l / 2 - 0.027];
  const pv = [bB, [ev[0], yh + 0.062, ev[1] - 0.002], [ev[0] + 0.012, yh + 0.092, -0.045], [ev[0] + 0.034, yh + 0.045, -0.165], [fin[0] - 0.004, 0.22, fin[2] - 0.001], [fin[0], 0.15, fin[2]], fin];
  pt(2, G(tuyauMou(pv, rv), collierT([bB[0], bB[1] - 0.001, bB[2]], [0, 1, 0], rv + 0.0002, 0.008), pave(fin[0] - 0.012, fin[0] + 0.012, 0.15, 0.162, fin[2] - 0.011, -l / 2, 'zinc', 0.002), hexa([fin[0] + 0.019, 0.156, -l / 2 - 0.002], [0, 0, -1], 0.01, 0.004)), [-0.04, 0.26, 0]);
  // remplissage : coude de 2 po, boyau à carburant de 43,5 po, bouchon au bout (posé sur le support 12 de P242)
  const yr = H + 0.052, X = rm[0], q = ens ? 18 : 30;
  pt(8, G(tuyau([[X, yr - 0.032, rm[1]], [X, yr + 0.06, rm[1]], [X, yr + 0.06, rm[1] + 0.075]], 0.0345, 'rubber', { rc: 0.045, radial: q }), collierT([X, yr - 0.018, rm[1]], [0, 1, 0], 0.0347, 0.013)), [0, 0.16, 0]);
  const E = opts.bouche || RES.bouche, zc = rm[1] + 0.075;
  const tb = tourne([[0.0238, -0.03], [0.0255, -0.03], [0.0255, 0.03], [0.0238, 0.03], [0.0238, -0.03]], 'zinc', 'z', [X, yr + 0.06, zc], q);
  pt(9, G(tb, collierT([X, yr + 0.06, zc - 0.018], [0, 0, 1], 0.0347, 0.013), collierT([X, yr + 0.06, zc + 0.022], [0, 0, 1], 0.0312, 0.013),
    tuyauMou(bezier([X, yr + 0.06, zc + 0.004], E, 0.24), 0.031, q)), [0, 0.1, 0.18]);
  pt(1, G(tourne([[0.0232, -0.035], [0.0255, -0.035], [0.0255, 0.0005], [0.0335, 0.001], [0.0335, 0.018], [0, 0.018]], 'zinc', 'z', E, q), rond([E[0], E[1], E[2] + 0.018], [0, 0, 1], [[0, 0], [0.036, 0], [0.0375, 0.003], [0.0375, 0.016], [0.034, 0.02], [0.012, 0.023], [0, 0.023]], 'black', n), pave(E[0] - 0.03, E[0] + 0.03, E[1] - 0.005, E[1] + 0.005, E[2] + 0.036, E[2] + 0.046, 'black', 0.003), collierT([E[0], E[1], E[2] - 0.014], [0, 0, 1], 0.0312, 0.013)), [0, 0, 0.32]);
  return { view: { dir: [-0.9, 0.7, 1], prises: { aspiration: prise([a1[0], ya + 0.0145, a1[1]], [0, 1, 0]), retour: prise([a2[0], ya + 0.013, a2[1]], [0, 1, 0]), remplissage: prise(E, [0, 0, 1]) } } };
};
RES.bouche = [-0.1, 0.27, 0.66];
/** Suite de points d'une courbe qui part et arrive selon +Z. */
function bezier(a, b, t) { return Array.from({ length: 13 }, (_, i) => { const u = i / 12, v = 1 - u, k = [v ** 3, 3 * v * v * u, 3 * v * u * u, u ** 3]; return [0, 1, 2].map((c) => k[0] * a[c] + k[1] * (a[c] + (c === 2 ? t : 0)) + k[2] * (b[c] - (c === 2 ? t : 0)) + k[3] * b[c]); }); }
/** Boyau souple sans embout serti (serré sur un embout cannelé ou une tubulure par un collier). */
function tuyauMou(p, r, q = 14) { return S.tube(p, r, 'rubber', { seg: 60, ends: 'none', radial: q }); }

/** P254 : origine au milieu du dessous ; ouverture et coupe-batterie vers +Z, dos (plaque 6) vers -Z. 174 × 265 × 297 mm. */
export const PAN = { x: 0.087, y: 0.265, z: 0.1485 };
export const P254 = (api, opts = {}) => {
  const pt = atelier(api, opts), { x: X, y: Y, z: Z } = PAN, m = 'grey', t = 0.003, zd = 0.075;
  // gaine pliée en U renversé, cloison en retrait, retours de pliage
  const joue = (s) => tx(conge([[-Z, 0], [Z, 0], [Z, Y], [-Z, Y]], 0.004, 2), t, m, { x: s * (X - t / 2), trous: s > 0 ? [rr(0.085, 0.13, 0.006, 3, -0.07, 0.135).slice()] : [[-0.05, 0.12, 0.006], [0.0, 0.12, 0.006]] });
  pt(7, G(joue(1), joue(-1), ty(rr(2 * X, 2 * Z, 0.003, 2), t, m, { y: Y - t / 2, trous: [[-0.05, 0.12, 0.004], [0.05, 0.12, 0.004]] }), tz(rr(2 * X - 2 * t, Y - t, 0.002, 2, 0, (Y - t) / 2), t, m, { z: zd, trous: [[0.045, 0.21, 0.008], [0.045, 0.17, 0.008], [0.045, 0.13, 0.008], rr(0.075, 0.075, 0.01, 3, -0.02, 0.075), [-0.062, 0.115, 0.004], [0.022, 0.035, 0.004]] }), pave(-X + t, X - t, 0, 0.003, zd - 0.03, zd, m, 0.001), ...[1, -1].flatMap((s) => [0.03, Y - 0.03].map((y) => pave(s * (X - t), s * (X - 0.018), y - 0.012, y + 0.012, -Z, -Z + 0.003, m, 0.001))), ...[1, -1].map((s) => T(S.weld([[s * (X - 0.005), 0.01, zd + 0.003], [s * (X - 0.005), Y - 0.01, zd + 0.003]], 0.004, m)))), [0, 0, 0]);
  pt(6, G(tz(rr(2 * X, Y, 0.005, 3, 0, Y / 2), t, m, { z: -Z - t / 2 })), [0, 0, -0.18]);
  pt(5, tx(rr(0.1, 0.145, 0.005, 3, -0.07, 0.135), t, m, { x: X + t / 2, trous: [] }), [0.14, 0, 0]);
  [[0.03, 1], [0.03, -1], [Y - 0.03, 1], [Y - 0.03, -1]].forEach(([y, s], i) => { const p = [s * (X - 0.011), y, -Z - t]; pt(12, rondelle(p, [0, 0, -1], 0.0079), [0, 0, -0.24], { noLabel: i > 0, cache: true }); pt(9, vis1([p[0], p[1], p[2] - 0.0016], [0, 0, -1], 0.0079, 0.019), [0, 0, -0.29], { noLabel: i > 0 }); });
  // disjoncteurs à réarmement : boîtier à deux oreilles, bornes, bouton
  const disj = (y, r) => G(tz(conge([[-0.032, 0], [-0.019, 0.017], [0.019, 0.017], [0.032, 0], [0.019, -0.017], [-0.019, -0.017]].map(([a, b]) => [a + 0.035, b + y]).reverse(), 0.004, 3), 0.026, 'plastic', { z: zd - 0.0155 }), cylD([0.045, y, zd - 0.003], [0, 0, 1], 0.0078, 0.011, 'plastic', 18), cylD([0.045, y, zd + 0.008], [0, 0, 1], 0.0045, 0.007, r, 14), ...[-1, 1].map((s) => cylD([0.035 + s * 0.013, y, zd - 0.0285], [0, 0, -1], 0.003, 0.014, 'copper', 10)));
  pt(2, disj(0.21, 'lampRed'), [0, 0.03, -0.12]); pt(1, disj(0.17, 'black'), [0, 0, -0.12]); pt(1, disj(0.13, 'black'), [0, -0.03, -0.12], { noLabel: true });
  // coupe-batterie : socle en losange, corps, manette rouge
  const c = [-0.02, 0.075];
  pt(3, G(tz(conge([[-0.058, 0.032], [-0.03, 0.05], [0.05, 0.02], [0.058, -0.03], [0.03, -0.05], [-0.05, -0.02]].map(([a, b]) => [a + c[0], b + c[1]]).reverse(), 0.012, 4), 0.01, 'plastic', { z: zd + 0.0065 }), rond([c[0], c[1], zd + 0.011], [0, 0, 1], [[0, 0], [0.034, 0], [0.031, 0.022], [0.026, 0.026], [0.014, 0.028], [0.014, 0.036], [0, 0.036]], 'plastic', 32), T(S.box(0.082, 0.02, 0.013, 'lampRed', { r: 0.005 }), [c[0], c[1], zd + 0.052], [0, 0, 0.5]), pave(c[0] - 0.034, c[0] + 0.034, c[1] - 0.034, c[1] + 0.034, zd - 0.05, zd - 0.001, 'plastic', 0.006), ...[-1, 1].map((s) => G(cylD([c[0] + s * 0.018, c[1], zd - 0.05], [0, 0, -1], 0.005, 0.02, 'copper', 12), hexa([c[0] + s * 0.018, c[1], zd - 0.053], [0, 0, -1], 0.015, 0.007, 'copper')))), [0, 0, 0.14]);
  [[-0.062, 0.115], [0.022, 0.035]].forEach(([x, y], i) => { pt(12, rondelle([x, y, zd + 0.0115], [0, 0, 1], 0.0079), [0, 0, 0.2], { noLabel: true, cache: true }); pt(10, vis1([x, y, zd + 0.0131], [0, 0, 1], 0.0079, 0.0254), [0, 0, 0.26], { noLabel: i > 0 }); });
  // contacteur : cuve, patte, bornes
  const k = [-0.045, 0.195, 0.02];
  pt(4, G(rond([k[0], k[1] - 0.03, k[2]], [0, 1, 0], [[0, 0], [0.026, 0], [0.026, 0.058], [0.022, 0.064], [0, 0.065]], 'zinc', 32), rond([k[0], k[1] - 0.03, k[2]], [0, -1, 0], [[0, 0], [0.028, 0], [0.028, 0.006], [0.022, 0.012], [0, 0.012]], 'plastic', 32), ...[-0.012, 0.012].map((s) => cylD([k[0] + s, k[1] - 0.042, k[2]], [0, -1, 0], 0.0035, 0.014, 'copper', 10)), tz(rr(0.03, 0.085, 0.004, 3, k[0], k[1]), 0.002, 'zinc', { z: k[2] + 0.027 }), ...[1, -1].map((s) => pave(k[0] - 0.012, k[0] + 0.012, k[1] + s * 0.036 - 0.006, k[1] + s * 0.036 + 0.006, k[2] + 0.027, zd - 0.0015, 'zinc', 0.001))), [-0.02, 0.05, -0.14], { cache: true });
  [1, -1].forEach((s, i) => { const p = [k[0], k[1] + s * 0.036, zd + 0.0015]; pt(11, rondelle(p, [0, 0, 1], 0.00635), [0, 0, 0.06], { noLabel: i > 0, cache: true }); pt(8, vis1([p[0], p[1], p[2] + 0.0013], [0, 0, 1], 0.00635, 0.0127), [0, 0, 0.1], { noLabel: i > 0, cache: true }); });
  return { view: { dir: [0.9, 0.6, 1], prises: { cables: prise([0, 0.01, -0.02], [0, -1, 0]) } } };
};
