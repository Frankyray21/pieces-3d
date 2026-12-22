// P222 refroidisseur final (échangeur à plaques, air et eau) et P224 refroidisseur d'huile (tubes et calandre), bâtis dans
// l'orientation montée lue sur P186.
import { S, G, T, PI, rr, conge, tz, tx, ty, tuyau, tourne, vis, atelier, dir, hexa, plein6, cylD, rond, vis1, rondelle, ecrou, jic, coudeJ } from './commun.js';
import { arc, bloc, V, pliage } from '../outils.js';
import { prise } from '../../_commun/raccords.js';
const pave = (x0, x1, y0, y1, z0, z1, m, r = 0.003) => bloc(x0, x1, y0, y1, z0, z1, m, r);

/** Transmetteur de température à tête d'aluminium : couvercle vissé à deux ergots, presse-étoupe ; p : filetage, d : vers la tête. */
const sonde = (p, d, cote) => { const D = V(d).normalize(), q = V(p).addScaledVector(D, 0.052); return G(hexa(p, d, 0.021, 0.012, 'inox'), cylD(V(p).addScaledVector(D, 0.012), d, 0.0075, 0.012, 'inox', 16), hexa(V(p).addScaledVector(D, 0.022), d, 0.024, 0.01, 'inox'),
  rond(V(p).addScaledVector(D, 0.03), d, [[0, 0], [0.016, 0], [0.026, 0.008], [0.028, 0.034], [0.031, 0.036], [0.033, 0.039], [0.033, 0.05], [0.03, 0.053], [0.02, 0.054], [0.018, 0.057], [0, 0.057]], 'castAlu', 32), dir(V(p).addScaledVector(D, 0.087), d, T(S.box(0.05, 0.008, 0.012, 'castAlu', { r: 0.002 }), [0, 0.002, 0])), cylD(q, cote, 0.0125, 0.034, 'castAlu', 20), hexa(q.clone().addScaledVector(V(cote).normalize(), 0.032), cote, 0.023, 0.012, 'zinc'), rond(q.clone().addScaledVector(V(cote).normalize(), 0.044), cote, [[0, 0], [0.0105, 0], [0.009, 0.01], [0.0045, 0.012], [0, 0.012]], 'zinc', 16)); };
/** Électrovanne 1 po à membrane, passage selon Z, chapeau vers +Y, bobine du côté +X. */
const electrovanne = (c, s) => { const [x, y, z] = c; return G(
  tourne([[0, -0.05], [0.021, -0.05], [0.0235, -0.048], [0.0235, -0.034], [0.019, -0.03], [0.026, -0.012], [0.026, 0.012], [0.019, 0.03], [0.0235, 0.034], [0.0235, 0.048], [0.021, 0.05], [0, 0.05]], 'brass', 'z', c, 8),
  rond([x, y + 0.012, z], [0, 1, 0], [[0, 0], [0.038, 0], [0.04, 0.003], [0.04, 0.014], [0.036, 0.016], [0.034, 0.024], [0.024, 0.032], [0.012, 0.035], [0, 0.035]], 'brass', 32), ...[45, 135, 225, 315].map((a) => { const p = [x + 0.0385 * Math.cos(a * PI / 180), 0, z + 0.0385 * Math.sin(a * PI / 180)]; return G(cylD([p[0], y + 0.008, p[2]], [0, 1, 0], 0.009, 0.02, 'brass', 16), hexa([p[0], y + 0.028, p[2]], [0, 1, 0], 0.012, 0.007, 'zinc')); }),
  cylD([x + 0.02, y + 0.012, z + s * 0.012], [1, 0, 0], 0.01, 0.04, 'brass', 16), pave(x + 0.05, x + 0.092, y - 0.012, y + 0.032, z + s * 0.012 - 0.021, z + s * 0.012 + 0.021, 'plastic', 0.006), hexa([x + 0.092, y + 0.01, z + s * 0.012], [1, 0, 0], 0.014, 0.006), cylD([x + 0.071, y + 0.004, z + s * 0.012 + s * 0.02], [0, 0, s], 0.0085, 0.02, 'plastic', 16), ...[-1, 0, 1].map((k) => cylD([x + 0.071 + k * 0.004, y + 0.004, z + s * 0.05], [0, 0, s], 0.0014, 0.016, k ? 'black' : 'lampRed', 6))); };
/** Boyau d'air de 2 po : douilles serties, bout fileté côté A, écrou tournant côté B. Suite de points, premiers et derniers dans l'axe. */
const boyauAir = (pts, r, ens, bouchon) => { const a = V(pts[0]), b = V(pts.at(-1)), da = V(pts[1]).sub(a).normalize(), db = V(pts.at(-2)).sub(b).normalize();
  const manch = (p, d) => rond(p, d, [[r * 0.8, 0], [r * 1.08, 0], [r * 1.12, 0.004], [r * 1.12, 0.018], [r * 1.05, 0.021], [r * 1.12, 0.024], [r * 1.12, 0.042], [r * 1.05, 0.045], [r * 1.12, 0.048], [r * 1.12, 0.062], [r * 0.98, 0.066]], 'zinc', ens ? 20 : 36);
  const A = a.clone().addScaledVector(da, 0.03), B = b.clone().addScaledVector(db, 0.062);
  return G(S.tube([A.clone().addScaledVector(da, 0.008), A.clone().addScaledVector(da, 0.07), ...pts.slice(2, -2), B.clone().addScaledVector(db, 0.07), B.clone().addScaledVector(db, 0.008)], r, 'hose', { seg: ens ? 34 : 70, ends: 'none', radial: ens ? 14 : 24 }), manch(A, da), manch(B, db), cylD(a.clone().addScaledVector(da, -0.012), da, r * 0.94, 0.046, 'zinc', 28), hexa(a.clone().addScaledVector(da, 0.006), da, r * 2.25, 0.02), cylD(b.clone().addScaledVector(db, 0.03), db, r * 0.86, 0.036, 'zinc', 28), hexa(b, db, r * 2.7, 0.034), bouchon ? rond(b.clone().addScaledVector(db, 0.03), db.clone().negate(), [[0, 0], [r * 0.8, 0], [r * 0.8, 0.03], [r * 1.1, 0.031], [r * 1.1, 0.036], [0, 0.038]], 'plastic', 28) : []); };

/**
 * P222 : origine au milieu de la face avant de la plaque 1. Plaque debout, longue selon Z, tubulures vers +X (avant de la
 * machine) ; té d'arrivée d'air du côté +Z.
 */
export const P222 = (api, opts = {}) => {
  const pt = atelier(api, opts), ens = !!opts.ensemble, ZT = 0.198, YH = 0.056, n = ens ? 20 : 36, t = 0.006, m = 'rougeMRI';
  const trous = [...[1, -1].flatMap((a) => [1, -1].map((b) => [a * ZT, b * YH, 0.041])), ...[0.158, 0.053, -0.053, -0.158].flatMap((z) => [[z, 0.114, 0.0068], [z, -0.114, 0.0068]]).filter(([z, y]) => !(Math.abs(z) > 0.15 && Math.abs(y) < 0.1)), ...[0.095, -0.095].flatMap((z) => [[z, 0.1, 0.005], [z, -0.1, 0.005]])];
  // 1 plaque : tôle pliée, ailes vers l'arrière, coins supérieurs abattus
  pt(1, G(tx(conge([[-0.255, -0.155], [0.255, -0.155], [0.255, 0.1, 0.012], [0.225, 0.145, 0.012], [-0.225, 0.145, 0.012], [-0.255, 0.1, 0.012]], 0, 4), t, m, { x: -t / 2, trous }), pave(-0.045, 0, 0.14, 0.146, -0.225, 0.225, m, 0.002), ty(rr(0.1, 0.51, 0.006, 3, -0.05, 0), t, m, { y: -0.152, trous: [[-0.07, 0.2, 0.0068], [-0.07, -0.2, 0.0068]] })), [0.12, 0, 0]);
  // 4 échangeur : plaques d'inox embouties, brasées au cuivre, quatre tubulures filetées 2 po
  const np = ens ? 9 : 24, ct = (k) => rr(0.505 - k, 0.232 - k, 0.075, ens ? 5 : 9);
  pt(4, G(tx(ct(0), 0.004, 'inox', { x: -0.017 }), tx(ct(0), 0.004, 'inox', { x: -0.121 }), tx(ct(0.014), 0.1, 'copper', { x: -0.069 }), ...Array.from({ length: np }, (_, i) => tx(ct(i % 2 ? 0.002 : 0), (0.1 / np) * 0.55, 'inox', { x: -0.0215 - (0.1 * (i + 0.5)) / np + 0.0025 })),
    ...[1, -1].flatMap((a) => [1, -1].map((b) => tourne([[0.026, -0.02], [0.037, -0.02], [0.037, -0.008], [0.0302, -0.005], [0.0302, 0.03], [0.0285, 0.032], [0.026, 0.032], [0.026, -0.02]], 'inox', 'x', [0, b * YH, a * ZT], n)))), [0, 0, 0]);
  // 3 et 7 tapis antivibratoires, 2 étrier de serrage à deux blocs taraudés
  pt(7, tx(rr(0.33, 0.255, 0.004, 2), 0.009, 'rubber', { x: -0.0105, trous: [0.158, 0.053, -0.053, -0.158].flatMap((z) => [[z, 0.114, 0.0072], [z, -0.114, 0.0072]]) }), [0.06, 0, 0], { cache: true });
  pt(3, tx(rr(0.3, 0.21, 0.004, 2), 0.007, 'rubber', { x: -0.127 }), [-0.08, 0, 0]);
  pt(2, G(tx(rr(0.27, 0.225, 0.004, 2), 0.006, m, { x: -0.1335 }), pave(-0.133, -0.085, 0.1175, 0.1235, -0.135, 0.135, m, 0.002), pave(-0.133, -0.095, -0.1235, -0.1175, -0.135, 0.135, m, 0.002), ...[0.095, -0.095].map((z) => pave(-0.125, -0.085, 0.09 + 0.033, 0.147, z - 0.022, z + 0.022, m, 0.002))), [-0.16, 0, 0]);
  [0.095, -0.095].flatMap((z) => [[z, 0.1], [z, -0.1]]).forEach(([z, y], i) => { pt(26, rondelle([0.0005, y, z], [1, 0, 0], 0.0095), [0.2, 0, 0], { cache: true, noLabel: i > 0 }); pt(23, vis1([0.0024, y, z], [1, 0, 0], 0.0095, 0.0826), [0.28, 0, 0], { noLabel: i > 0 }); });
  [0.158, 0.053, -0.053, -0.158].flatMap((z) => [[z, 0.114], [z, -0.114]]).forEach(([z, y], i) => { pt(24, vis1([0.0003, y, z], [1, 0, 0], 0.0127, 0.0445), [0.24, 0, 0], { noLabel: i > 0 }); pt(25, rondelle([-0.0155, y, z], [-1, 0, 0], 0.0127), [-0.2, 0, 0], { cache: true, noLabel: i > 0 }); pt(27, ecrou([-0.0185, y, z], [-1, 0, 0], 0.0127), [-0.24, 0, 0], { cache: true, noLabel: i > 0 }); });
  // haut, côté +Z : té 2 po, réduction, sonde ; boyau d'air qui monte vers l'arrière
  const aT = opts.te || 0, dT = [0, Math.cos(aT), Math.sin(aT)]; // opts.te : le té vissé tourne sur son axe, sa branche penche vers +Z
  const xT = 0.075, q = [xT, YH, ZT], bagueF = (x0, x1, r) => tourne([[r * 0.8, x0], [r, x0], [r * 1.02, x0 + 0.002], [r * 1.02, x1 - 0.002], [r, x1], [r * 0.8, x1], [r * 0.8, x0]], 'zinc', 'x', [0, YH, ZT], n);
  pt(18, G(tourne([[0.02, 0.012], [0.041, 0.012], [0.0425, 0.014], [0.0425, 0.03], [0.036, 0.035], [0.036, 0.115], [0.0425, 0.12], [0.0425, 0.136], [0.041, 0.138], [0.02, 0.138]], 'blackCast', 'x', [0, YH, ZT], n), rond(q, dT, [[0, 0], [0.036, 0], [0.036, 0.045], [0.0425, 0.05], [0.0425, 0.064], [0.041, 0.066], [0.02, 0.066]], 'blackCast', n)), [0.3, 0.05, 0.06]);
  pt(16, G(plein6([0.137, YH, ZT], [1, 0, 0], 0.064, 0.018)), [0.38, 0.05, 0.06]);
  pt(9, sonde([0.155, YH, ZT], [1, 0, 0], [0, -0.5, 0.85]), [0.46, 0.05, 0.06]);
  const r = 0.0315, H1 = [xT, YH + 0.066 * dT[1], ZT + 0.066 * dT[2]], F1 = [-0.37, 0.44, 0.235], dF1 = V([-0.98, 0.08, 0.1]).normalize();
  const f = (p, d, l) => V(p).addScaledVector(V(d), l).toArray();
  if (opts.boyaux6) opts.boyaux6.forEach((h, i) => pt(6, h, [0.3, 0.2, i ? -0.04 : 0.06], { noLabel: i > 0 })); // dans la machine : boyaux branchés par le montage
  else if (!opts.sansAir) pt(6, boyauAir([H1, f(H1, [0, 1, 0], 0.1), [0.058, 0.32, 0.2], [0.0, 0.4, 0.206], [-0.09, 0.43, 0.214], f(F1, dF1, -0.1), F1], r, ens, !opts.monte && !ens), [0.3, 0.3, 0.06]);
  // haut, côté -Z : manchon forgé, boyau d'air qui sort vers l'avant et descend
  pt(17, tourne([[0.027, 0.014], [0.0375, 0.014], [0.0385, 0.016], [0.0385, 0.08], [0.0375, 0.082], [0.027, 0.082], [0.027, 0.014]], 'darkSteel', 'x', [0, YH, -ZT], n), [0.28, 0.04, -0.04]);
  const H2 = [0.082, YH, -ZT], F2 = [0.46, -0.36, -ZT + 0.0];
  if (!opts.boyaux6 && !opts.sansAir) pt(6, boyauAir([H2, [0.18, YH, -ZT], [0.29, YH - 0.012, -ZT], [0.39, YH - 0.07, -ZT], [0.445, -0.11, -ZT], [0.46, -0.24, -ZT], F2], r, ens, !opts.monte && !ens), [0.45, 0.04, -0.04], { noLabel: true });
  // bas : réductions 2 à 1 po ; coude à 45° côté -Z ; mamelon, croix, électrovannes et robinet à pointeau côté +Z
  const red = (z) => rond([0.012, -YH, z], [1, 0, 0], [[0.02, 0], [0.041, 0], [0.0425, 0.002], [0.0425, 0.022], [0.038, 0.03], [0.025, 0.05], [0.0235, 0.053], [0.0235, 0.066], [0.0225, 0.068], [0.014, 0.068]], 'blackCast', n);
  pt(20, red(ZT), [0.28, -0.05, 0.06]); pt(20, red(-ZT), [0.28, -0.05, -0.04], { noLabel: true });
  const c10 = coudeJ([0.08, -YH, -ZT], [1, 0, 0], [0.72, -0.66, 0.2], 0.0142); pt(10, c10.o, [0.36, -0.08, -0.04]);
  pt(22, G(cylD([0.076, -YH, ZT], [1, 0, 0], 0.0165, 0.022, 'zinc', 20)), [0.34, -0.08, 0.1]);
  const X = 0.122, Y = -YH, E = [0.44, -0.12, 0.14];
  pt(21, G(...[[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]].map((d) => rond([X, Y, ZT], d, [[0, 0], [0.0205, 0], [0.0205, 0.022], [0.025, 0.025], [0.025, 0.034], [0.024, 0.036], [0.014, 0.036]], 'blackCast', n))), E);
  pt(19, plein6([X + 0.036, Y, ZT], [1, 0, 0], 0.035, 0.012), [E[0] + 0.07, E[1], E[2]]);
  pt(9, sonde([X + 0.048, Y, ZT], [1, 0, 0], [0, -0.9, 0.45]), [E[0] + 0.15, E[1], E[2]], { noLabel: true });
  const rj = 0.0142, tourn = (z, s) => G(hexa([X, Y, z], [0, 0, s], 0.041, 0.018), cylD([X, Y, z + s * 0.017], [0, 0, s], 0.0145, 0.012, 'zinc', 18), hexa([X, Y, z + s * 0.022], [0, 0, s], 0.036, 0.01));
  [1, -1].forEach((s, i) => {
    const k = s * 0.13;
    pt(13, jic([X, Y, ZT + s * 0.036], [0, 0, s], rj), [E[0], E[1], E[2] + s * 0.05], { noLabel: i > 0 });
    pt(15, tourn(ZT + s * 0.05, s), [E[0], E[1], E[2] + s * 0.1], { noLabel: i > 0 });
    pt(8, electrovanne([X, Y, ZT + s * 0.13], s), [E[0], E[1], E[2] + s * 0.17], { noLabel: i > 0 });
  });
  pt(13, jic([X, Y, ZT - 0.18], [0, 0, -1], rj), [E[0], E[1], E[2] - 0.24], { noLabel: true });
  const zb = ZT + 0.18;
  pt(19, plein6([X, Y, zb], [0, 0, 1], 0.035, 0.013), [E[0], E[1], E[2] + 0.24], { noLabel: true });
  pt(12, jic([X, Y, zb + 0.013], [0, 0, 1], 0.0085), [E[0], E[1], E[2] + 0.27]);
  const za = zb + 0.05;
  pt(14, G(hexa([X, Y, zb + 0.021], [0, 0, 1], 0.021, 0.014), tuyau([[X, Y, zb + 0.032], [X, Y, za], [X, Y + 0.03, za]], 0.009, 'zinc', { rc: 0.012, radial: 14 }), hexa([X, Y + 0.018, za], [0, 1, 0], 0.021, 0.009)), [E[0], E[1], E[2] + 0.31]);
  pt(5, G(rond([X, Y + 0.027, za], [0, 1, 0], [[0, 0], [0.013, 0], [0.0165, 0.004], [0.0165, 0.052], [0.013, 0.056], [0, 0.056]], 'brass', 6), hexa([X, Y + 0.058, za + 0.012], [0, 0.35, 1], 0.026, 0.02, 'brass'), cylD([X, Y + 0.065, za + 0.03], [0, 0.35, 1], 0.009, 0.03, 'brass', 18), cylD([X, Y + 0.075, za + 0.058], [0, 0.35, 1], 0.004, 0.018, 'steel', 12), dir([X, Y + 0.082, za + 0.077], [0, 0.35, 1], pave(-0.032, 0.032, -0.005, 0.005, -0.006, 0.006, 'black', 0.003), pave(-0.006, 0.006, -0.005, 0.005, -0.032, 0.032, 'black', 0.003))), [E[0], E[1] + 0.05, E[2] + 0.33]);
  const c11 = coudeJ([X, Y + 0.083, za], [0, 1, 0], [0, 0, 1], 0.0085, { h: 2.2 }); pt(11, c11.o, [E[0], E[1] + 0.12, E[2] + 0.33]);
  return { view: { dir: [1, 0.6, -1], prises: { boyau6a: prise(H1, dT), boyau6b: prise(H2, [1, 0, 0]), airChaud: prise(F1, dF1.toArray()), airRefroidi: prise(F2, [0, -1, 0]), eauEntree: prise(c10.p.toArray(), c10.d.toArray()), eauSortie: prise([X, Y, ZT - 0.18 - rj * 1.95], [0, 0, -1]), eauPointeau: prise(c11.p.toArray(), c11.d.toArray()) } } };
};

/** P224 : opts.versCentre : té 8 et coude 6 vissés tournés vers l'axe de la machine (-Z), le longeron 4/30/39 passant à 2 cm de la calandre.
 * Origine sur l'axe de la calandre, au milieu ; axe selon X, boîte à eau à raccords vers +X (avant), huile sur le dessus. */
export const P224 = (api, opts = {}) => {
  const pt = atelier(api, opts), ens = !!opts.ensemble, n = ens ? 30 : 64, m = 'black', s3 = opts.versCentre ? -1 : 1, R = 0.074, RF = 0.108, xb = [-0.15, 0.1], L = 0.215;
  const g = [S.lathe([[0, -L + 0.012], [RF - 0.004, -L + 0.012], [RF, -L + 0.016], [RF, -L + 0.026], [RF - 0.004, -L + 0.03], [0.088, -L + 0.031], [R + 0.004, -L + 0.05], [R, -L + 0.06], [R, L - 0.05], [R + 0.004, L - 0.046], [RF - 0.004, L - 0.045], [RF, L - 0.041], [RF, L - 0.031], [RF - 0.004, L - 0.027], [0, L - 0.027]], m, { axis: 'x', seg: n }),
    S.lathe([[0, L - 0.026], [RF - 0.004, L - 0.026], [RF, L - 0.022], [RF, L - 0.014], [RF - 0.004, L - 0.01], [0.077, L - 0.009], [0.07, L - 0.002], [0.06, L + 0.012], [0.045, L + 0.018], [0, L + 0.018]], m, { axis: 'x', seg: n }), S.lathe([[RF - 0.004, L - 0.0268], [RF - 0.004, L - 0.0258]], 'rubber', { axis: 'x', seg: n }),
    S.lathe([[0, -L - 0.012], [0.05, -L - 0.01], [0.068, 0.002 - L], [0.077, -L + 0.004], [RF - 0.004, -L + 0.004], [RF, -L + 0.006], [RF, -L + 0.0105], [0, -L + 0.0112]], m, { axis: 'x', seg: n })];
  // passes de la boîte, bossages d'eau, huit vis par bride
  g.push(pave(L - 0.005, L + 0.02, -0.006, 0.006, -0.055, 0.055, m, 0.004));
  for (const z of [0.034, -0.034]) g.push(cylD([L + 0.004, z > 0 ? -0.018 : 0.018, z], [1, 0, 0], 0.0235, 0.024, m, 24));
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * PI) / 4, p = [0.0925 * Math.cos(a), 0.0925 * Math.sin(a)]; g.push(vis1([L - 0.0095, p[0], p[1]], [1, 0, 0], 0.0095, 0.02), ...(ens ? [] : [vis1([-L + 0.0035, p[0], p[1]], [-1, 0, 0], 0.0095, 0.02)])); }
  // bossages d'huile soudés, pattes en équerre à deux boutonnières
  for (const x of xb) g.push(rond([x, 0.05, 0], [0, 1, 0], [[0.018, 0], [0.034, 0], [0.034, 0.05], [0.032, 0.053], [0.018, 0.053]], m, 28), T(S.weld(Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * 2 * PI, z = 0.0345 * Math.sin(a); return [x + 0.0345 * Math.cos(a), Math.sqrt(R * R - z * z) + 0.001, z]; }), 0.006, m)));
  for (const s of [1, -1]) g.push(tx(conge([[-0.105, -0.148], [0.105, -0.148], [0.06, -0.075], [-0.06, -0.075]], 0.012, 4), 0.006, m, { x: s * (L + (s > 0 ? -0.007 : 0.0015)) }), ty(s > 0 ? conge([[L - 0.01, -0.105], [L + 0.05, -0.105, 0.01], [L + 0.05, 0.105, 0.01], [L - 0.01, 0.105]], 0, 3) : conge([[-L + 0.004, -0.105], [-L - 0.05, -0.105, 0.01], [-L - 0.05, 0.105, 0.01], [-L + 0.004, 0.105]].reverse(), 0, 3), 0.006, m, { y: -0.148, trous: [0.07, -0.07].map((z) => rr(0.012, 0.03, 0.0055, 4, s * (L + 0.024), z)) }));
  if (!ens) g.push(T(S.nameplate(0.07, 0.035), [-0.03, 0.012, R + 0.0005]));
  pt(1, G(g), [0, 0, 0]);
  const x = xb[0], yb = 0.103;
  pt(9, G(cylD([x, yb - 0.01, 0], [0, 1, 0], 0.0225, 0.02, 'zinc', 24), plein6([x, yb, 0], [0, 1, 0], 0.057, 0.034)), [0, 0.08, 0]);
  const yt = yb + 0.034;
  pt(8, G(cylD([x, yt - 0.01, 0], [0, 1, 0], 0.0205, 0.022, 'zinc', 24), pave(x - 0.024, x + 0.024, yt + 0.008, yt + 0.078, -0.024, 0.024, 'zinc', 0.005), rond([x, yt + 0.072, 0], [0, 1, 0], [[0, 0], [0.028, 0], [0.028, 0.012], [0.026, 0.014], [0, 0.014]], 'zinc', 28), rond([x, yt + 0.042, s3 * 0.02], [0, 0, s3], [[0, 0], [0.028, 0], [0.028, 0.02], [0.026, 0.022], [0, 0.022]], 'zinc', 28)), [0, 0.16, 0]);
  const y7 = yt + 0.086;
  pt(7, G(plein6([x, y7, 0], [0, 1, 0], 0.047, 0.018)), [0, 0.24, 0]);
  pt(2, sonde([x, y7 + 0.018, 0], [0, 1, 0], [-0.55, 0, 0.83]), [0, 0.32, 0]);
  const c3 = coudeJ([x, yt + 0.042, s3 * 0.042], [0, 0, s3], [0, -0.7, s3 * 0.72], 0.0206, { h: 1.9 }); pt(3, c3.o, [0, 0.16, 0.12]);
  const c6 = coudeJ([xb[1], yb, 0], [0, 1, 0], [0, 0, s3], 0.0206, { h: 2.3 }); pt(6, c6.o, [0, 0.12, 0]);
  const c4 = coudeJ([L + 0.028, -0.018, 0.034], [1, 0, 0], [0.12, -0.12, 1], 0.0167, { h: 1.95 }); pt(4, c4.o, [0.1, 0, 0]);
  pt(5, jic([L + 0.028, 0.018, -0.034], [1, 0, 0], 0.0167), [0.1, 0, 0]);
  const o = (c) => prise(c.p.toArray(), c.d.toArray());
  return { view: { dir: [1, 0.7, 1], prises: { huileEntree: o(c3), huileSortie: o(c6), eauEntree: prise([L + 0.028 + 0.0326, 0.018, -0.034], [1, 0, 0]), eauSortie: o(c4) } } };
};
