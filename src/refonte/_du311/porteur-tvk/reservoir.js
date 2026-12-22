// Réservoir hydraulique P380 et son équipement P378. Écrits dans le repère de la machine, ramenés à l'origine O380 :
// milieu du dessous du réservoir (face posée sur le châssis).
import { S, G, T, PI, X, Y, bx, fondre, tole, conge, rr, cylE, J, droit, boutDroit, coudeJ, boutCoude, te, boutTe, repere, pose, nez, PF, prise, poser, decale, boulons, rondelle, soud, tuyau } from './base.js';
import { reniflard, regard } from './graisse.js';

export const O380 = [X(444), Y(1303), 0];
const W = 0.497, YH = Y(1176), XJ = X(424);
// Profil des flancs (x, y) : arrière droit, bas arrière rampant, devant incliné
const PROFIL = [[X(372), YH], [X(372), Y(1289)], [X(400), Y(1303)], [X(516), Y(1303)], [X(516), Y(1295)], [X(467), YH]];
const REGX = X(437), REGY = Y(1279);
export const P380 = (api0, opts = {}) => {
  const api = decale(api0, O380), e = opts.ensemble, pr = api.prises, m = 'rougeMRI', t = 0.006;
  const cad = (w, h, r = 0.02) => rr(w, h, r, 4, REGX, REGY);
  const [A, B, C, D, E, F] = PROFIL;
  const plan = (p, q, w) => { const o = G(T(S.extrude(rr(Math.hypot(q[0] - p[0], q[1] - p[1]), 2 * w, 0.004, 2), t, m), null, [PI / 2, 0, 0])); o.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0); o.rotation.z = Math.atan2(q[1] - p[1], q[0] - p[0]); return o; };
  // Bride de tubulure d'aspiration sur la face avant
  const zs = -0.41, ys = Y(1303) + 0.135, xs = X(516) - ((ys - Y(1295)) / (YH - Y(1295))) * (X(516) - X(467)) + 0.075;
  api.part('1', fondre(
    [-1, 1].map((s) => tole('z', PROFIL.slice().reverse(), s * (W - t / 2), t, m, [cad(0.12, 0.2, 0.012)])),
    plan(A, B, W - t), plan(B, C, W - t), plan(C, D, W - t), plan(E, F, W - t), tole('x', [[-W + t, D[1]], [W - t, D[1]], [W - t, E[1]], [-W + t, E[1]]], D[0] - t / 2, t, m),
    // cadre du dessus : brides percées et traverse
    [-1, 1].map((s) => bx(374, 466, 1174.5, 1176.5, 837 + s * 0.468 * 170 - 4.8, 837 + s * 0.468 * 170 + 4.8, m)), [376, 425, 464].map((x) => bx(x - 4, x + 4, 1174.5, 1176.5, 837 - 78, 837 + 78, m)),
    e ? null : tole('x', [[-0.42, YH - 0.01], [0.42, YH - 0.01], [0.42, YH - 0.35], [-0.42, YH - 0.35]], XJ, 0.004, m),
    // cadres des portes de visite, gardes de regards à droite
    [-1, 1].map((s) => tole('z', cad(0.178, 0.262, 0.024), s * (W + 0.006), 0.012, m, [cad(0.12, 0.2, 0.012)])),
    [1192, 1219, 1245].map((y) => [S.shell(0.046, 0.041, 0.04, m, { axis: 'z', seg: e ? 26 : 44, pos: [X(433), Y(y), W + 0.02] }), S.ring(0.024, 0.0125, 0.012, m, { axis: 'z', seg: 22, pos: [X(433), Y(y), W + 0.006] })]),
    T(S.box(0.13, 0.11, 0.1, m, { r: 0.006 }), [xs - 0.066, ys, zs]), T(S.box(0.012, 0.115, 0.105, m, { r: 0.012 }), [xs - 0.006, ys, zs]), S.cyl(0.033, 0.0015, 'black', { axis: 'x', seg: 28, pos: [xs + 0.0004, ys, zs] }), S.ring(0.037, 0.033, 0.002, 'steel', { axis: 'x', seg: 28, pos: [xs, ys, zs] }),
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => S.cyl(0.006, 0.0015, 'black', { axis: 'x', seg: 12, pos: [xs + 0.0004, ys + a * 0.043, zs + b * 0.038] })),
    // cornière de pose sous l'arrière
    bx(402, 500, 1303, 1305, 837 - 40, 837 + 40, m),
    e ? null : [-1, 1].flatMap((s) => [soud([[A[0], A[1] - 0.01, s * W], [B[0], B[1], s * W], [C[0], C[1], s * W], [D[0], D[1], s * W], [E[0], E[1], s * W], [F[0], F[1] - 0.01, s * W]], 0.008, m)]),
  ), [0, 0, 0]);
  pr.aspiration = prise([xs, ys, zs], [1, 0, 0]);
  // Portes de visite 3 et joints 2
  const bp = (() => { const o = []; for (const y of [-0.115, -0.069, -0.023, 0.023, 0.069, 0.115]) for (const x of [-0.074, 0.074]) o.push([REGX + x, REGY + y]); o.push([REGX, REGY - 0.115], [REGX, REGY + 0.115]); return o; })();
  [1, -1].forEach((s, i) => {
    const z = (q) => s * (W + q), nl = { noLabel: i > 0 };
    api.part('2', tole('z', cad(0.176, 0.26, 0.022), z(0.0135), 0.003, 'rubber', [cad(0.12, 0.2, 0.012)]), [0, 0, s * 0.1], nl);
    api.part('3', fondre(tole('z', cad(0.176, 0.26, 0.022), z(0.021), 0.012, m), [-0.026, 0.026].map((x) => [S.shell(0.0245, 0.0165, 0.034, m, { axis: 'z', seg: 26, pos: [REGX + x, REGY + 0.073, z(0.044)] }), S.cyl(0.0166, 0.02, 'black', { axis: 'z', seg: 20, pos: [REGX + x, REGY + 0.073, z(0.045)] })]),
      tole('z', rr(0.104, 0.104, 0.012, 4, REGX, REGY - 0.03), z(0.038), 0.024, m, [[REGX, REGY - 0.03, 0.033]]), S.cyl(0.0332, 0.002, 'black', { axis: 'z', seg: 30, pos: [REGX, REGY - 0.03, z(0.034)] }), [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => S.cyl(0.0058, 0.0014, 'black', { axis: 'z', seg: 12, pos: [REGX + a * 0.039, REGY - 0.03 + b * 0.039, z(0.0502)] }))), [0, 0, s * 0.22], nl);
    const c = s > 0 ? 'd' : 'g', d = [0, 0, s];
    pr[`aspiration_${c}`] = prise([REGX, REGY - 0.03, z(0.05)], d); [-0.026, 0.026].forEach((x, k) => { pr[`retour${k + 1}_${c}`] = prise([REGX + x, REGY + 0.073, z(0.061)], d); });
  });
  boulons(api, '8', bp.map(([x, y]) => [x, y, W + 0.0292]), [0, 0, 1], 0.0095, 0.025, [0, 0, 0.36], { e }); 
  boulons({ ...api, part: (r, o, x) => api.part(r, o, x, { noLabel: true }) }, '8', bp.map(([x, y]) => [x, y, -W - 0.0292]), [0, 0, -1], 0.0095, 0.025, [0, 0, -0.36], { e });
  boulons(api, '10', bp.map(([x, y]) => [x, y, W + 0.027]), [0, 0, 1], 0, 0, [0, 0, 0.3], { e, fin: true, forme: rondelle(0.0095, 0.0022) });
  boulons({ ...api, part: (r, o, x) => api.part(r, o, x, { noLabel: true }) }, '10', bp.map(([x, y]) => [x, y, -W - 0.027]), [0, 0, -1], 0, 0, [0, 0, -0.3], { e, fin: true, forme: rondelle(0.0095, 0.0022) });
  // Couvercle avant 4, joint 5, couvercle arrière 6 à main courante
  const x4 = [X(424.5), X(469)], x6 = [X(371), X(423.5)], zz = [-0.495, 0.495], yt = Y(1174.5);
  api.part('5', tole('y', rr(x4[1] - x4[0] - 0.004, 0.985, 0.006, 2, (x4[0] + x4[1]) / 2 - 0.002, 0), yt + 0.0015, 0.003, 'rubber', [rr(x4[1] - x4[0] - 0.07, 0.86, 0.01, 2, (x4[0] + x4[1]) / 2, 0)]), [0, 0.12, 0]);
  const FIL = [X(445), 0.241], BR = [X(445), -0.2], NT = [X(437), -0.335];
  api.part('4', fondre(tole('y', rr(x4[1] - x4[0], 0.99, 0.006, 2, (x4[0] + x4[1]) / 2, 0), yt + 0.006, 0.006, m, [[FIL[0], FIL[1], 0.056], [BR[0], BR[1], 0.0135], [NT[0], NT[1], 0.017]]), tole('x', [[-0.4, yt + 0.003], [0.4, yt + 0.003], [0.4, yt - 0.018], [-0.4, yt - 0.018]], x4[1] + 0.002, 0.005, m), S.ring(0.074, 0.056, 0.01, m, { seg: 40, pos: [FIL[0], yt + 0.014, FIL[1]] }), S.ring(0.019, 0.0135, 0.022, m, { seg: 26, pos: [BR[0], yt + 0.02, BR[1]] }), S.ring(0.024, 0.017, 0.022, m, { seg: 26, pos: [NT[0], yt + 0.02, NT[1]] })), [0, 0.24, 0]);
  const xm = X(362);
  api.part('6', fondre(tole('y', rr(x6[1] - x6[0], 0.99, 0.006, 2, (x6[0] + x6[1]) / 2, 0), yt + 0.003, 0.006, m, e ? [] : [-0.36, -0.14, 0.14, 0.36].flatMap((z) => [[X(392), z, 0.006], [X(410), z, 0.006], [X(394), z + 0.03, 0.006]])), tole('x', [[-0.495, yt + 0.003], [0.495, yt + 0.003], [0.495, yt - 0.025], [-0.495, yt - 0.025]], x6[0], 0.005, m),
    tuyau([[x6[0], yt - 0.012, -0.35], [xm, yt - 0.012, -0.35], [xm, yt - 0.012, 0.35], [x6[0], yt - 0.012, 0.35]], 0.0165, m, { rc: 0.05, radial: e ? 10 : 16 })), [-0.12, 0.24, 0]);
  const b4 = [[-0.47, 429], [-0.47, 464], [0.47, 429], [0.47, 464], ...[-0.31, -0.155, 0, 0.155, 0.31].flatMap((z) => [[z, 428], [z, 465]])].map(([z, x]) => [X(x), yt + 0.0092, z]);
  const b6 = [[-0.47, 377], [-0.47, 398], [-0.47, 418], [0.47, 377], [0.47, 398], [0.47, 418], [-0.24, 418], [0, 418], [0.24, 418], [-0.24, 376], [0, 376], [0.24, 376]].map(([z, x]) => [X(x), yt + 0.0062, z]);
  const tous = [...b4, ...b6];
  boulons(api, '7', tous.map(([x, y, z]) => [x, y + 0.0018, z]), [0, 1, 0], 0.0079, 0.019, [0, 0.4, 0], { e });
  boulons(api, '9', tous, [0, 1, 0], 0, 0, [0, 0.33, 0], { e, fin: true, forme: rondelle(0.0079, 0.0018) });
  return { view: { dir: [1, 0.55, 0.85], prises: api.fin() } };
};

/** P378 : le réservoir équipé (même origine que P380). */
export const P378 = (api0, opts = {}) => {
  const api = decale(api0, O380), e = opts.ensemble, pr = api.prises, yt = Y(1174.5), seg = e ? 30 : 48;
  const o5 = poser(api0, 'P380', O380, null, opts); api.part('5', o5, [0, 0, 0]);
  const F = [X(445), yt + 0.019, 0.241], yr = F[1] + 0.045;
  // Filtre de retour 18 : corps à quatre bossages, bride, couvercle à quatre boulons, indicateur
  api.part('18', T(fondre(
    S.lathe([[0, -0.03], [0.055, -0.03], [0.055, 0], [0.074, 0], [0.076, 0.003], [0.076, 0.013], [0.066, 0.018], [0.062, 0.03], [0.062, 0.062], [0.07, 0.07], [0.0765, 0.074], [0.0765, 0.08], [0, 0.08]], 'castAlu', { seg }), S.lathe([[0, 0.081], [0.078, 0.081], [0.079, 0.083], [0.079, 0.09], [0.074, 0.094], [0, 0.097]], 'castAlu', { seg }), e ? null : [S.ring(0.0765, 0.07, 0.003, 'black', { seg, pos: [0, 0.0805, 0] }), S.ring(0.0762, 0.07, 0.003, 'black', { seg, pos: [0, 0.0, 0] })],
    Array.from({ length: 4 }, (_, i) => { const a = PI / 4 + (i * PI) / 2, c = Math.cos(a), s = Math.sin(a); return [T(S.box(0.03, 0.062, 0.02, 'castAlu', { r: 0.006 }), [c * 0.06, 0.045, s * 0.06], [0, -a, 0]), S.bolt(0.009, 0, 'zinc', { pos: [c * 0.066, 0.092, s * 0.066], washer: false })]; }),
    [-1, 1].map((s) => [S.lathe([[0, 0], [0.036, 0], [0.036, 0.02], [0.033, 0.024], [0, 0.024]], 'castAlu', { axis: 'z', seg: 28, pos: [0, 0.045, s > 0 ? 0.052 : -0.076] })]),
    T(S.box(0.036, 0.0015, 0.016, 'white'), [-0.03, 0.0965, 0.012]),
    // bossage et indicateur de colmatage
    S.cyl(0.013, 0.02, 'castAlu', { axis: 'x', seg: 18, pos: [0.066, 0.04, 0] }),
  ), F), [0, 0.3, 0]);
  api.part('13', T(fondre(S.nut(0.013, 0.007, 'brass', { axis: 'x' }), S.cyl(0.005, 0.022, 'brass', { axis: 'x', seg: 12, pos: [0.006, 0, 0] }), S.box(0.011, 0.011, 0.011, 'brass', { r: 0.002, pos: [0.02, 0, 0] }), S.cyl(0.005, 0.022, 'brass', { axis: 'z', seg: 12, pos: [0.02, 0, 0.012] }), S.lathe([[0, 0.022], [0.019, 0.022], [0.02, 0.024], [0.02, 0.036], [0.018, 0.038], [0, 0.0365]], 'black', { axis: 'z', seg: 26, pos: [0.02, 0, 0] }), S.cyl(0.0165, 0.0008, 'white', { axis: 'z', seg: 24, pos: [0.02, 0, 0.0377] })), [F[0] + 0.078, F[1] + 0.04, F[2]]), [0.12, 0.3, 0]);
  const b = [0, 1, 2, 3].map((i) => { const a = (i * PI) / 2; return [F[0] + Math.cos(a) * 0.066, F[1] + 0.0132, F[2] + Math.sin(a) * 0.066]; });
  boulons(api, '16', b.map(([x, y, z]) => [x, y + 0.002, z]), [0, 1, 0], 0.0095, 0.025, [0, 0.46, 0], { e });
  boulons(api, '17', b, [0, 1, 0], 0, 0, [0, 0.42, 0], { e, fin: true, forme: rondelle(0.0095, 0.002) });
  // Côté gauche : adaptateur 12, té tournant 8, coude 6 et réducteur 7 (retours généraux)
  const M12 = repere([F[0], yr, F[2] - 0.076], [0, 0, -1]); api.part('12', pose(droit(24, 20), M12), [0, 0.3, -0.08]);
  const n12 = nez(M12, [0, boutDroit(24, 20), 0], [0, 1, 0]), M8 = repere(n12.p.clone().addScaledVector(n12.d, -J[20] * 1.1), n12.d, [1, 0, 0]);
  api.part('8', pose(te(20), M8), [0, 0.3, -0.16]); const b8 = boutTe(20); pr.retour_te = nez(M8, b8.cote, [1, 0, 0]);
  const n8 = nez(M8, b8.droit, [0, 1, 0]), M6 = repere(n8.p.clone().addScaledVector(n8.d, -J[20] * 1.1), n8.d, [1, 0, 0]), q = J[20];
  const tourn = (r) => S.nut(r * 2.4, r * 1.3, 'zinc', { pos: [0, r * 0.65, 0] });
  api.part('6', pose(G(fondre(tourn(q), T(G(coudeJ(16, 20)), [0, q * 1.1, 0]))), M6), [0, 0.3, -0.26]);
  const b6 = boutCoude(16, 20), n6 = nez(M6, [b6[0], b6[1] + q * 1.1, 0], [1, 0, 0]), M7 = repere(n6.p.clone().addScaledVector(n6.d, -q * 1.1), n6.d);
  api.part('7', pose(G(fondre(tourn(q), T(G(droit(16, 16)), [0, q * 1.2, 0]))), M7), [0.12, 0.3, -0.26]); pr.retour = nez(M7, [0, q * 1.2 + boutDroit(16, 16), 0], [0, 1, 0]);
  // Côté droit : adaptateur 11, tournant 10, clapet 3, coude 9 (remplissage)
  const M11 = repere([F[0], yr, F[2] + 0.076], [0, 0, 1]); api.part('11', pose(droit(20, 12), M11), [0, 0.3, 0.08]);
  const n11 = nez(M11, [0, boutDroit(20, 12), 0], [0, 1, 0]), M10 = repere(n11.p.clone().addScaledVector(n11.d, -J[12] * 1.1), n11.d);
  api.part('10', pose(fondre(S.nut(J[12] * 2.4, 0.018, 'zinc', { pos: [0, 0.009, 0] }), S.cyl(0.0115, 0.02, 'zinc', { seg: 16, pos: [0, 0.026, 0] }), S.nut(0.029, 0.009, 'zinc', { pos: [0, 0.028, 0] })), M10), [0, 0.3, 0.14]);
  const p3 = nez(M10, [0, 0.034, 0], [0, 1, 0]);
  api.part('3', PF(fondre(S.nut(0.036, 0.014, 'steel', { pos: [0, 0.007, 0] }), S.cyl(0.0165, 0.082, 'steel', { seg: 22, pos: [0, 0.055, 0] }), S.nut(0.036, 0.014, 'steel', { pos: [0, 0.103, 0] })), p3.p, [0, 0, 1]), [0, 0.3, 0.2]);
  const M9 = repere(p3.p.clone().addScaledVector(p3.d, 0.106), [0, 0, 1], [0, -1, 0]); api.part('9', pose(G(coudeJ(12, 8)), M9), [0, 0.3, 0.28]); pr.remplissage = nez(M9, boutCoude(12, 8), [1, 0, 0]);
  // Reniflard 2 sur mamelon 15 et manchon 14 ; niveau et température 1 ; regards 4
  const R = [X(445), yt + 0.02, -0.2];
  api.part('15', T(fondre(S.cyl(0.0132, 0.076, 'galva', { seg: 20, pos: [0, 0.038, 0] })), R), [0, 0.12, 0]);
  api.part('14', T(S.shell(0.0175, 0.0128, 0.036, 'galva', { seg: 22, pos: [0, 0.088, 0] }), R), [0, 0.2, 0]);
  api.part('2', T(reniflard(e), [R[0], R[1] + 0.096, R[2]]), [0, 0.3, 0]);
  api.part('1', T(fondre(S.nut(0.044, 0.013, 'zinc', { pos: [0, 0.0175, 0] }), S.cyl(0.0168, 0.02, 'zinc', { seg: 20, pos: [0, 0.004, 0] }), S.cyl(0.0125, 0.026, 'zinc', { seg: 20, pos: [0, 0.036, 0] }), T(S.box(0.026, 0.03, 0.026, 'plastic', { r: 0.003 }), [0, 0.062, 0]), S.cyl(0.0095, 0.022, 'plastic', { axis: '-x', seg: 16, pos: [-0.022, 0.066, 0] }), e ? null : [S.cyl(0.006, 0.42, 'steel', { seg: 14, pos: [0, -0.21, 0] }), S.lathe([[0.007, -0.3], [0.022, -0.3], [0.022, -0.26], [0.007, -0.26], [0.007, -0.3]], 'plastic', { seg: 24 })]), [X(437), yt + 0.022, -0.335]), [0, 0.5, 0]);
  [1192, 1219, 1245].forEach((y, i) => api.part('4', PF(regard(), [X(433), Y(y), W + 0.012], [0, 0, 1]), [0, 0, 0.14], { noLabel: i > 0 }));
  return { view: { dir: [1, 0.55, 0.85], prises: api.fin(o5.userData.view.prises) } };
};
