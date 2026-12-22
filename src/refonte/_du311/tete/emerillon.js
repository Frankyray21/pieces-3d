// P140 = P052 : émerillon d'air CM16303, d'après la coupe (échelle : roulements 75 x 130 x 25).
// Origine : axe de broche, épaulement du corps posé sur le bout de l'arbre d'entraînement ; Y vers le haut, entrée d'air 2 po vers +X.
import { S, PI, G, fondre, tole, tourne, bague, roulement, torique, circlip, rosace, rr, M } from '../outils.js';
import { prise } from '../../_commun/raccords.js';
import { surAxe, visH, cercleP } from './commun.js';

const K = 0.0003403, R = (x) => Math.abs(x - 602) * K, Y = (y) => (1280 - y) * K;
const T = (l, m = 'steel', seg = 56) => tourne(l.map(([x, y]) => [R(x), Y(y)]), m, 'y', undefined, seg);
const B = (x0, x1, y0, y1, m = 'steel', seg = 56) => bague(R(x1), x0 === null ? 0 : R(x0), Y(y0), Y(y1), m, 'y', [0, 0, 0], seg);
export const AIR = { p: [R(720), Y(558), 0], d: [1, 0, 0] };
export const GRAISSE = { p: [0, Y(1076), R(870)], d: [0, 0, 1] };

/** Filet trapézoïdal au pas donné (profil de révolution, y0 bas, y1 haut). */
export function filet(r0, r1, y0, y1, n, prof) {
  const l = [], p = (y1 - y0) / n;
  for (let i = 0; i < n; i++) { const y = y0 + i * p, r = r0 + ((r1 - r0) * (i + 0.5)) / n; l.push([r - prof, y], [r - prof, y + p * 0.2], [r, y + p * 0.38], [r, y + p * 0.82], [r - prof, y + p * 0.98]); }
  return l;
}
export function emerillon(api, { ensemble = false } = {}) {
  const e = ensemble, seg = e ? 40 : 72, F = M.fonteN;
  // 1 corps : fût, quatre plats de clé, embout fileté de 3 1/2 po
  const plat = []; { const r = R(844), a0 = Math.asin(0.0325 / r); for (let q = 0; q < 4; q++) { const a = (q * PI) / 2; for (let i = 0; i <= 10; i++) plat.push([Math.cos(a + a0 + ((PI / 2 - 2 * a0) * i) / 10) * r, Math.sin(a + a0 + ((PI / 2 - 2 * a0) * i) / 10) * r]); } }
  // plats : tranche du corps entre 7 et 51 mm au-dessus de l'épaulement
  const y1 = 0.007, y2 = 0.051, ro = R(844), rc = R(780), corps = [];
  if (e) corps.push(tourne([[0.03, Y(1280)], [ro - 0.0012, Y(1280)], [ro, Y(1280) + 0.0012], [ro, y1], [0.05, y1]], F, 'y', undefined, seg), tole('y', plat, (y1 + y2) / 2, y2 - y1, F), tourne([[0.05, y2], [ro, y2], [ro, Y(857)], [0.07, Y(857)]], F, 'y', undefined, seg));
  else {
    corps.push(tourne([[R(748), Y(1280)], [ro - 0.0012, Y(1280)], [ro, 0.0012], [ro, y1], [rc, y1], [rc, Y(1252)], [R(748), Y(1252)], [R(748), Y(1280)]], F, 'y', undefined, seg));
    corps.push(tole('y', plat, (y1 + y2) / 2, y2 - y1, F, [cercleP(0, 0, rc, 56)]));
    corps.push(tourne([[rc, y2], [ro, y2], [ro, Y(857)], [R(793), Y(857)], [R(793), Y(1136)], [rc, Y(1136)], [rc, y2]], F, 'y', undefined, seg));
    corps.push(tourne([[R(666), Y(1448)], [R(706), Y(1448)], [R(724), Y(1438)], [R(724), Y(1427)], [R(713), Y(1427)], [R(713), Y(1404)], [R(724), Y(1404)], [R(724), Y(1375)], ...filet(R(728), R(732), Y(1375), Y(1290), 9, 0.0024), [R(728), Y(1280)], [R(748), Y(1252)], [R(748), Y(1194)], [R(672), Y(1194)], [R(672), Y(1250)], [R(664), Y(1250)], [R(664), Y(1318)], [R(666), Y(1318)], [R(666), Y(1448)]], 'steel', 'y', undefined, 64));
    corps.push(rosace(4, R(766) - 0.002, ([x, z]) => S.cyl(0.0005, 0.0005, 'black', { seg: 4, pos: [x, Y(1262), z] })));
  }
  api.part('1', fondre(corps), [0, -0.13, 0]);
  // 2 chapeau, 10 cales, 7 manchon, 9 arrêt de joint, 21 et 22 visserie
  const nv = 8, rv = R(819);
  api.part('2', e ? T([[700, 857], [844, 857], [844, 787], [840, 783], [700, 783]], F, seg) : T([[760, 857], [844, 857], [844, 787], [840, 783], [779, 783], [779, 830], [760, 830], [760, 857]], F, seg), [0, 0.2, 0]);
  api.part('10', B(793, 844.5, 858, 855.5, 'brass', seg), [0, 0.175, 0]);
  api.part('9', B(742, 779, 783, 778, 'steel', seg), [0, 0.29, 0]);
  api.part('7', T([[712, e ? 800 : 876], [742, e ? 800 : 876], [742, 767], [740, 765], [712, 765], [712, 876]], 'steel', seg), [0, 0.12, 0]);
  const gr = [];
  for (let i = 0; i < nv; i++) { const a = ((i + 0.5) / nv) * 2 * PI, x = Math.cos(a) * rv, z = Math.sin(a) * rv; gr.push([x, z]); }
  if (e) api.part('22', fondre(S.boltCircle(nv, rv, 0.0095, 0.004, 'zinc', { phase: PI / 8, pos: [0, Y(783), 0] })), [0, 0.3, 0]);
  gr.forEach(([x, z], i) => {
    if (e) return;
    api.part('21', S.at(S.washer(0.0086, 0.0051, 0.0024, 'zinc'), [x, Y(783) + 0.0012, z]), [0, 0.33, 0], { noLabel: i > 0 });
    api.part('22', S.at(visH(0.0095, 0.0445), [x, Y(783) + 0.0024, z]), [0, 0.38, 0], { noLabel: i > 0 });
  });
  // 3 grand tube : carré de 80 mm à angles abattus, alésé, entrée d'air de 2 po
  const c = R(719), ch = 0.009, carre = [[-c, -c + ch], [-c + ch, -c], [c - ch, -c], [c, -c + ch], [c, c - ch], [c - ch, c], [-c + ch, c], [-c, c - ch]].map(([x, z]) => [x, z]);
  const rt = 0.0284, t3 = [];
  const yh = Y(418), yb = Y(765);
  {
    // quatre faces : la face +X est percée ; dessus percé pour le petit tube ; alésage et queue cylindrique
    t3.push(tole('x', rr(2 * (c - ch), yh - yb, 0.001, 1, 0, (yh + yb) / 2), c - 0.004, 0.008, F, [[0, Y(558), rt]]));
    t3.push(tole('y', [[c - 0.0081, -c + ch], [c - ch, -c], [-c + ch, -c], [-c, -c + ch], [-c, c - ch], [-c + ch, c], [c - ch, c], [c - 0.0081, c - ch]], (yh + yb) / 2, yh - yb, F, [cercleP(0, 0, R(684), 40)]));
    for (const q of [-1, 1]) t3.push(tole('y', [[c - ch, q * (c - ch - 0.001)], [c, q * (c - ch - 0.001)], [c, q * (c - ch)], [c - ch, q * c]], (yh + yb) / 2, yh - yb, F));
    t3.push(B(637, 684, 446, 418, F, 40), S.at(bague(rt + 0.0012, rt, 0, 0.028, 'steel', 'x', [0, 0, 0], 36), [c - 0.0285, Y(558), 0]));
    if (!e) t3.push(T([[684, 1146], [709, 1146], [713, 1140], [713, 766], [684, 766], [684, 1146]], 'steel', 56));
  }
  t3.push(surAxe(G(S.lathe([[rt, 0.0003], [rt * 1.05, 0.0003], [rt * 1.04, 0.0009], [rt, 0.0009]], 'steel', { seg: 36 }), S.cyl(rt * 0.985, 0.0006, 'black', { seg: 36, pos: [0, e ? -0.02 : -0.034, 0] })), [c, Y(558), 0], [1, 0, 0]));
  api.part('3', fondre(t3), [0, 0.42, 0]);
  // 5 petit tube, 23 écrou, 26 rondelle-frein
  api.part('5', e ? T([[569, 418], [569, 345], [574, 342], [602, 342]], 'steel', 24) : T([[616, 1323], [630, 1323], [632, 1320], [632, 1145], [635, 1140], [635, 440], [634, 415], [634, 346], [630, 342], [621, 351], [621, 390], [616, 392], [616, 1323]], 'steel', 32), [0, 0.8, 0]);
  api.part('26', B(636, 652, 418, 409, 'zinc', 28), [0, 0.86, 0]);
  api.part('23', S.at(S.nut(0.0333, Y(352) - Y(409), 'zinc'), [0, (Y(352) + Y(409)) / 2, 0]), [0, 0.9, 0]);
  // 24 graisseur droit 1/8 NPT
  api.part('24', surAxe(fondre(S.cyl(0.0049, 0.016, 'zinc', { seg: 14, pos: [0, -0.008, 0] }), S.at(S.nut(0.0111, 0.0045, 'zinc'), [0, 0.0023, 0]), S.lathe([[0.0028, 0.004], [0.0036, 0.0055], [0.0025, 0.008], [0.0034, 0.0105], [0.0022, 0.0135], [0, 0.0138]], 'zinc', { seg: 16 })), [0, Y(1076), ro - 0.0002], [0, 0, 1]), [0, -0.13, 0.1]);
  if (!e) {
    api.part('14', T([[761, 830], [779, 830], [779, 786], [752, 790], [742, 790], [742, 795], [761, 822], [761, 830]], 'rubber'), [0, 0.245, 0]);
    // 11 roulements 75 x 130 x 25, 8 entretoise, 17 jonc, 4 porte-joint et ses joints
    [[950, 877], [1061, 988]].forEach(([a, b], i) => api.part('11', G(bague(R(793), R(757), Y(a), Y(b), 'steel'), bague(R(735), R(713), Y(a), Y(b), 'steel'), rosace(13, R(753.5), ([x, z]) => S.ball(R(774) - R(753.5), 'chrome', { pos: [x, (Y(a) + Y(b)) / 2, z] })), bague(R(757), R(750), Y((a + b) / 2) - 0.002, Y((a + b) / 2) + 0.002, 'brass')), [0, i ? 0.0 : 0.075, 0], { noLabel: i > 0 }));
    api.part('8', B(714, 733, 988, 950), [0, 0.04, 0]);
    api.part('17', G(circlip(R(709), 0.0045, Y(1066), 0.002, { ext: true })), [0, -0.035, 0]);
    api.part('4', T([[714, 1135], [793, 1135], [793, 1115], [788, 1115], [788, 1101], [793, 1101], [793, 1061], [766, 1061], [766, 1080], [714, 1080], [714, 1098], [738, 1098], [738, 1117], [714, 1117], [714, 1135]]), [0, -0.065, 0]);
    api.part('12', torique(R(728), 0.0026, Y(1107), M.joint), [0, -0.05, 0]);
    api.part('16', B(784, 793, 1108, 1102, 'cream'), [0, -0.085, 0]);
    api.part('15', torique(R(789), 0.0016, Y(1112), M.joint), [0, -0.095, 0]);
    // 6 bouchon à joint, 13 joint, 19 roulement, 20 jonc, 18 et 25 toriques
    api.part('6', G(T([[634, 1250], [669, 1250], [671, 1232], [664, 1230], [664, 1194], [636, 1194], [634, 1250]]), [0, PI / 2, PI, -PI / 2].map((a) => S.cyl(0.0022, 0.002, 'black', { seg: 10, pos: [Math.cos(a) * R(651), Y(1194), Math.sin(a) * R(651)] }))), [0, -0.11, 0]);
    api.part('13', torique(R(643), 0.0019, Y(1257), M.joint), [0, -0.1215, 0]);
    api.part('19', roulement(R(664), R(632), Y(1311), Y(1275)), [0, -0.29, 0]);
    api.part('20', G(circlip(R(667), 0.004, Y(1316), 0.0015)), [0, -0.33, 0]);
    api.part('18', G(torique(R(645), 0.0019, Y(451), M.joint)), [0, 0.74, 0]);
    api.part('25', torique(R(718), 0.0024, Y(1415), M.joint), [0, -0.23, 0]);
    // 27 et 28 : trousses de joints et de roulements, posées en rappel à côté (ce sont des doubles des pièces ci-dessus)
    const lot = (x, avec) => S.at(fondre([0.052, 0.045, 0.038, 0.031].map((r, i) => torique(r, 0.0022, 0.004 + i * 0.0005, M.joint)), torique(0.0185, 0.0018, 0.004, M.joint), bague(0.0665, 0.0605, 0.001, 0.0035, 'cream'), avec ? [S.at(roulement(0.065, 0.0375, 0, 0.025), [0, 0.012, -0.145]), S.at(roulement(0.0211, 0.0105, 0, 0.012), [0, 0.006, 0.09])] : []), [x, Y(1448), 0.0]);
    api.part('27', lot(-0.21, false), [-0.12, 0, 0]); api.part('28', lot(0.21, true), [0.12, 0, 0]);
  }
  return { view: { dir: [1, 0.35, 0.8], section: { axis: 'z' }, prises: { AIR: prise(AIR.p, AIR.d), GRAISSE: prise([0, Y(1076), ro + 0.0136], [0, 0, 1]) } } };
}
