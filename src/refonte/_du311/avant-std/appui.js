// P228 cadre d'appui de mât et supports du pont avant, bâti directement dans le repère de la machine (P230, quatre vues).
import { imprime } from '../outils.js';
import { S, G, T, V, PI, XP, ZP, XS, YS, fondre, tole, conge, rr, bloc, hss, soud, tuyau, poser, pose, axes, prise, nez, repere, J, droit, boutDroit, prisesDe, texte } from './base.js';
const R = 'rougeMRI';
/** Équerre pliée : contour horizontal [x, z] épais de t, entre deux hauteurs ; trous : percés à travers (facultatif). */
const voile = (ligne, t, y0, y1, rp = 0.02, n = 5) => {
  const c = conge(ligne.map((p, i) => (i && i < ligne.length - 1 ? [p[0], p[1], rp] : [p[0], p[1]])), 0, n), g = [], d = [];
  c.forEach((p, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / l) * t / 2, nz = ((b[0] - a[0]) / l) * t / 2; g.push([p[0] + nx, p[1] + nz]); d.push([p[0] - nx, p[1] - nz]); });
  return tole('y', [...g, ...d.reverse()], (y0 + y1) / 2, y1 - y0, R);
};
export const ov = (cx, cy, w, h, n = 5) => rr(w, h, Math.min(w, h) / 2 - 1e-4, n, cx, cy);
const YB = 0.98, YV0 = YS(1171), YV1 = YS(1091);           // dessus des semelles ; bas et haut des supports de distributeurs
export const AXE = { refroidisseur: [XP(711), YS(1194), ZP(515.5)], filtres: [[0.662, 1.449, -0.29], [0.893, 1.449, -0.29]], pompe: [0.665, YS(1105), ZP(403)] };

/** Support de distributeurs (2 à gauche, 23 à droite) : s côté, xf bout avant. */
function support(s, xf, n, zr, e) {
  const xa = XP(671), z = s * 0.82, t = 0.01, y = (YV0 + YV1) / 2, H = YV1 - YV0, tr = [];
  for (let i = 0; i < n; i++) tr.push(ov(xf - 0.118 - i * 0.0476, YS(1101.5), 0.022, 0.06, e ? 2 : 5));
  for (let i = 0; i < n; i++) for (const p of [1119, 1130.5]) { const u = xf - 0.196 - i * 0.0476, v = YS(p) - (i > 9 ? 0.012 : 0); tr.push(e ? Array.from({ length: 8 }, (_, j) => [u + Math.cos(j * PI / 4) * 0.0138, v + Math.sin(j * PI / 4) * 0.0138]) : [u, v, 0.0135]); }
  if (!e) for (let i = 0; i < n + 2; i++) for (const p of [1115.5, 1139]) tr.push([xf - 0.108 - i * 0.0476, YS(p), 0.0045]);
  const r = 0.02, g = [tole('z', [[xa + r, YV0], [xf - r, YV0], [xf - r, YV1], [xa + r, YV1]], z, t, R, tr)];
  const coin = (x, sx) => tole('y', [...arcs(x - sx * r, z + s * (t / 2 - r), r, sx, s, e), ...arcs(x - sx * r, z + s * (t / 2 - r), r - t, sx, s, e).reverse()], y, H, R);
  const zi = z + s * (t / 2 - r);
  g.push(coin(xa, -1), coin(xf, 1));
  const aile = (x, z1, trous) => tole('x', conge([[zi, YV0], [zi, YV1], [z1, YV1, 0.015], [z1, YV0, 0.015]], 0, 4), x, t, R, trous);
  const tr2 = [[s * 0.79, YS(1097.5), 0.0085], [s * (zr + 0.03), YS(1097.5), 0.0085]];
  g.push(aile(xa + t / 2, s * 0.65, tr2), aile(xf - t / 2, s * zr, tr2));
  return fondre(g);
}
const arcs = (cx, cz, r, sx, sz, e) => Array.from({ length: e ? 4 : 8 }, (_, i) => { const a = (i / (e ? 3 : 7)) * PI / 2; return [cx + sx * Math.cos(a) * r, cz + sz * Math.sin(a) * r]; });
/** Équerre de bout (8 et 24) : deux boutonnières debout, deux couchées. */
function pied(s, x, L) {
  const z = s * 0.725, w = 0.142, y0 = YS(1180), y1 = YS(1155);
  return fondre(tole('x', conge([[z - w / 2, y0], [z + w / 2, y0], [z + w / 2, y1, 0.02], [z - w / 2, y1, 0.02]], 0), x + 0.005, 0.0095, R, [-0.05, 0.05].map((d) => ov(z + d, YS(1165), 0.018, 0.042))),
    tole('y', conge([[x + 0.0098, z - w / 2], [x + 0.0098, z + w / 2], [x - L, z + w / 2, 0.02], [x - L, z - w / 2, 0.02]], 0), y0 + 0.004, 0.0095, R, [-0.042, 0.042].map((d) => ov(x - L + 0.024, z + d, 0.016, 0.04))));
}

export function P228(api, opts = {}) {
  const e = !!opts.ensemble, { part } = api, pr = {}, sg = e ? 20 : 40, w = 0.0895;
  const X0 = XP(630.5) + w / 2, YT = YS(1099); // axe de la traverse 12
  // ---- 12 traverse d'appui : tube, plat percé, potelet et sa platine, semelles, patte du filtre
  const zd = ZP(284), zg = ZP(621);
  part('12', fondre(hss([X0, YT, zg], [X0, YT, zd], w, 0.0875, R, { creux: !e }), tole('y', conge([[X0 - w / 2, zg], [X0 + w / 2, zg], [X0 + w / 2, ZP(315)], [X0 - w / 2, ZP(315)]], 0.004), YS(1084.7), 0.0255, R, Array.from({ length: e ? 0 : 20 }, (_, i) => [X0, ZP(344 + i * 12.85), 0.0055])),
    hss([X0, YS(1088), ZP(307)], [X0, YS(1043), ZP(307)], 0.085, 0.092, R, { haut: [0, 0, 1] }), tole('y', conge([[X0 - 0.046, ZP(334.5)], [X0 + 0.046, ZP(334.5)], [X0 + 0.046, ZP(278)], [X0 - 0.046, ZP(278)]], 0.008), YS(1042), 0.0095, R, [ZP(283), ZP(331)].map((z) => [X0, z, 0.008])),
    [[ZP(288), ZP(328)], [ZP(534), ZP(515)]].map(([a, b]) => tole('y', conge([[X0 - 0.044, a], [X0 + 0.044, a], [X0 + 0.044, b], [X0 - 0.044, b]], 0.01), YS(1115), 0.038, R)),
    tole('x', conge([[ZP(491), YT + 0.045], [ZP(525), YT + 0.045], [ZP(525), 1.375, 0.02], [ZP(491), 1.375, 0.02]], 0), X0 - w / 2 - 0.005, 0.0095, R, [ZP(498), ZP(518)].map((z) => [z, 1.395, 0.0075])),
    e ? null : [S.weldRing(0.05, 0.007, R, { pos: [X0, YS(1088), ZP(307)] }), soud([[X0 - w / 2, YS(1088), zg], [X0 - w / 2, YS(1088), zd]], 0.006, R), soud([[X0 + w / 2, YS(1088), zg], [X0 + w / 2, YS(1088), zd]], 0.006, R)]), [0, 0.42, 0]);
  // ---- 9 butée de mât : tube, deux pattes à boutonnières, deux plaques pendues derrière
  const X9 = XP(538.5), Y9 = YS(1065.5), z9d = ZP(290), z9g = ZP(553);
  const pate = (z0, z1) => tole('y', conge([[XP(503), z0, 0.018], [XP(503), z1, 0.018], [XP(573), z1, 0.018], [XP(573), z0, 0.018]], 0), YS(1079), 0.0145, R, [XP(513), XP(563.5)].map((x, i) => ov(x, (z0 + z1) / 2, z0 > 0 ? 0.017 : 0.017 + 0.024 * (1 - i * 0) , z0 > 0 ? 0.045 : 0.017)));
  const plq = (z0, z1, y0) => tole('x', conge([[z0, 1.665], [z1, 1.665], [z1, y0, 0.018], [z0, y0, 0.018]], 0), X9 - w / 2 - 0.0045, 0.0085, R, [[0.25, 0.03], [0.75, 0.03], [0.25, 0.08], [0.75, 0.08]].map(([a, b]) => [z0 + (z1 - z0) * a, y0 + b, 0.0065]));
  part('9', fondre(hss([X9, Y9, z9g], [X9, Y9, z9d], w, 0.0905, R, { creux: !e }), pate(ZP(290), ZP(309.5)), pate(ZP(534.5), ZP(553.5)), plq(ZP(382), ZP(408), 1.38), plq(ZP(491), ZP(525), 1.375),
    e ? null : [soud([[X9 - w / 2, YS(1077), z9d], [X9 + w / 2, YS(1077), z9d]], 0.006, R), soud([[X9 - w / 2, YS(1077), z9g], [X9 + w / 2, YS(1077), z9g]], 0.006, R)]), [-0.1, 0.62, 0]);
  // ---- 17 entretoise et 6 selle de mât sur la traverse
  const z17 = [ZP(438), ZP(621)], zm = (z17[0] + z17[1]) / 2;
  const plat = (y, t) => tole('y', conge([[X0 - w / 2, z17[1], 0.01], [X0 + w / 2, z17[1], 0.01], [X0 + w / 2, z17[0], 0.01], [X0 - w / 2, z17[0], 0.01]], 0), y, t, R, [ZP(446), ZP(612.5)].map((z) => ov(X0, z, 0.018, 0.04)));
  part('17', fondre(plat(YS(1079.8), 0.0125), plat(YS(1055), 0.0125), [488, 572].map((p) => hss([X0, YS(1078), ZP(p)], [X0, YS(1057), ZP(p)], 0.075, 0.076, R))), [0, 0.6, 0]);
  const corne = (p, s) => tole('x', [[ZP(p), YS(1050)], [ZP(p), YS(1035)], [ZP(p + s * 13.5), YS(1021)], [ZP(p + s * 13.5) + s * 0.009, YS(1022) - 0.004], [ZP(p + s * 2.8), YS(1036)], [ZP(p + s * 2.8), YS(1050)]], X0, 0.088, R);
  part('6', fondre(plat(YS(1051.5), 0.0155), hss([X0, YS(1043), ZP(472)], [X0, YS(1043), ZP(587)], 0.045, 0.05, R), corne(472, -1), corne(586.5, 1), e ? null : soud([[X0 - 0.024, YS(1049), ZP(472)], [X0 - 0.024, YS(1049), ZP(587)]], 0.006, R)), [0, 0.85, 0]);

  // ---- montants communs aux deux cadres : poteau avant, longeron du haut percé, poteau arrière
  const poteau = (z, s) => [hss([X0, YB, z], [X0, YS(1121), z], w, w, R), tole('y', conge([[X0 - 0.045, z - 0.048], [X0 + 0.045, z - 0.048], [X0 + 0.045, z + 0.048], [X0 - 0.045, z + 0.048]], 0.01), YS(1121.5), 0.0125, R)];
  const longeron = (z, x0) => tole('y', conge([[x0, z - 0.038], [XP(623), z - 0.038], [XP(623), z + 0.038], [x0, z + 0.038]], 0.01), YS(1084), 0.0255, R, e ? [] : Array.from({ length: 16 }, (_, i) => [x0 + 0.03 + i * 0.0254 * (i > 5 ? 1.35 : 1), z, 0.0045]));
  const aile = (s, zi) => voile([[XP(655), s * zi], [XP(655), s * 0.495], [XP(670), s * 0.53], [XP(670), s * 0.82]], 0.0125, YV0, YV1, 0.035, e ? 3 : 7);
  const bav = (s) => (e ? null : S.boltSet([[XP(655) + 0.006, 1.47, s * 0.42], [XP(655) + 0.006, 1.42, s * 0.42]], 0.0095, 0.002, 'zinc', { axis: 'x' }));
  // ---- 10 cadre droit : poteau, longeron, châssis de grande porte, trois crochets de câble, aile, tablette de la pompe à eau
  const zd1 = ZP(300), zc = ZP(283.2), xr = XP(471), xv = XP(629), yh = YS(1057), yb = YS(1222);
  const cadre = tole('z', [[xr, yb], [xv, yb], [xv, yh], [xr, yh]], zc, 0.0095, R, [conge([[xr + 0.055, yb + 0.06], [xv - 0.055, yb + 0.06], [xv - 0.055, yh - 0.05], [xr + 0.055, yh - 0.05]], 0.02), [xv - 0.03, yh - 0.03, 0.006], [xr + 0.03, yh - 0.03, 0.006], [xr + 0.03, yb + 0.03, 0.006], [xv - 0.03, yb + 0.03, 0.006]]);
  const croc = (x) => tole('x', (() => { const o = [[zc - 0.004, yb + 0.06], [zc - 0.004, 0.888, 0.018], [ZP(236), 0.888, 0.018], [ZP(236), 0.935]]; const a = conge(o, 0, 4), t = 0.0095, g = [], d = []; a.forEach((p, i) => { const u = a[Math.max(0, i - 1)], v = a[Math.min(a.length - 1, i + 1)], l = Math.hypot(v[0] - u[0], v[1] - u[1]); const nx = -(v[1] - u[1]) / l * t / 2, ny = (v[0] - u[0]) / l * t / 2; g.push([p[0] + nx, p[1] + ny]); d.push([p[0] - nx, p[1] - ny]); }); return [...g, ...d.reverse()]; })(), x, 0.028, R);
  const semelleD = (x0, x1, z0, z1, bx, bz) => tole('y', conge([[x0, z0, 0.012], [x1, z0, 0.012], [x1, z1, 0.012], [x0, z1, 0.012]], 0), 0.97, 0.02, R, [ov(bx, bz, 0.05, 0.026)]);
  const yt = YS(1192.5);
  part('10', fondre(poteau(zd1), longeron(zd1, xr), hss([XP(480), YB, ZP(300)], [XP(480), YS(1087), ZP(300)], 0.05, 0.05, R),
    cadre, [508.5, 560, 611.5].map((p) => croc(XP(p))), semelleD(XP(611), 1.092, ZP(332), ZP(288), XP(619), ZP(322.5)), semelleD(XP(456), XP(500), ZP(321), ZP(287), XP(462.5), ZP(312.5)),
    aile(1, 0.49), tole('y', conge([[1.077, ZP(303.5)], [XP(772), ZP(303.5), 0.01], [XP(772), ZP(380), 0.01], [XP(714), ZP(380), 0.01], [XP(714), ZP(365), 0.008], [1.077, ZP(365)]], 0), yt, 0.0155, R, e ? [] : [[683, 326], [683, 352], [710, 317], [711, 326], [711, 352], [710, 361], [725, 317], [725, 361], [741, 332], [741, 374.5], [766, 332], [766, 374.5]].map(([y, x]) => [XP(y), ZP(x), 0.006])),
    tole('x', conge([[ZP(311), yt + 0.006], [ZP(311), YS(1156), 0.015], [ZP(319), YS(1156), 0.02], [ZP(362), YS(1180), 0.02], [ZP(362), yt + 0.006]], 0), 1.092, 0.0125, R), tole('z', [[1.077, yt - 0.006], [XP(740), yt - 0.006], [1.077, YS(1216)]], ZP(309), 0.0125, R),
    e ? null : [soud([[X0 + w / 2, YB, zd1 - w / 2], [X0 + w / 2, YB, zd1 + w / 2]], 0.008, R), soud([[1.1, yt + 0.008, ZP(311)], [1.1, yt + 0.008, ZP(362)]], 0.007, R), soud([[XP(655) - 0.004, YV0 + 0.01, 0.485], [XP(655) - 0.004, YV1 - 0.01, 0.485]], 0.008, R)], bav(1)), [0, 0, 0.45]);
  // ---- 11 cadre gauche : semelle continue, poteaux, longeron, porte à charnières, caisson du panneau de manomètres, aile, tablette
  const zg1 = ZP(545.5), zp = ZP(557.5), xa = XS(1016), xb = XS(1123), yh2 = YS(1086), yb2 = YS(1179), xm = XS(1139.5);
  const porte = [tole('z', conge([[xb, yb2, 0.01], [xa, yb2, 0.02], [xa, YS(1141)], [xa + 0.038, YS(1141), 0.01], [xa + 0.038, YS(1123), 0.01], [xa, YS(1123)], [xa, yh2, 0.015], [xb, yh2, 0.01]], 0), zp - 0.004, 0.0095, R, [conge([[XS(1109), YS(1166)], [XS(1029), YS(1166)], [XS(1029), YS(1098)], [XS(1109), YS(1098)]], 0.014), ov(XS(1015), YS(1132), 0.028, 0.014)]),
    [1098, 1168].map((p) => S.cyl(0.0085, 0.08, 'darkSteel', { seg: 12, pos: [xb - 0.006, YS(p), zp - 0.007] }))];
  part('11', fondre(poteau(zg1), longeron(zg1, XP(492)), hss([XS(1112), YB, zg1], [XS(1112), YS(1087), zg1], 0.05, 0.06, R), hss([XS(1020), YB, zg1 + 0.01], [XS(1020), YS(1087), zg1 + 0.01], 0.04, 0.05, R),
    tole('y', conge([[XS(1181.5), ZP(560), 0.015], [XS(1148), ZP(560)], [XS(1140), ZP(556)], [XS(980), ZP(556), 0.01], [XS(980), ZP(532), 0.01], [XS(1181.5), ZP(532), 0.015]], 0), 0.97, 0.02, R, [ov(XP(494), ZP(557), 0.03, 0.02), ov(XS(1150), ZP(539), 0.03, 0.02), ov(XS(985), ZP(540), 0.02, 0.03)]),
    porte, tole('z', [[XS(1105), YB], [XS(1027), YB], [XS(1027), YS(1202)], [XS(1105), YS(1202)]], zp + 0.002, 0.0095, R, [[XS(1034), YS(1215), 0.006], [XS(1099), YS(1215), 0.006]]),
    // caisson arrière ouvert vers l'extérieur : fond échancré et aile arrière où se boulonne le panneau 18
    tole('z', conge([[0.293, 1.03, 0.012], [XS(1122), 1.03, 0.012], [XS(1122), 1.12], [XS(1130), 1.18, 0.05], [XS(1130), 1.35, 0.05], [XS(1122), 1.41], [XS(1122), 1.682, 0.012], [0.293, 1.682, 0.012]], 0), ZP(541.5), 0.008, R),
    tole('x', conge([[ZP(541.5), 1.03], [ZP(566), 1.03, 0.012], [ZP(566), 1.682, 0.012], [ZP(541.5), 1.682]], 0), 0.2935, 0.007, R, [1.05, 1.354, 1.66].map((y) => [ZP(557), y, 0.0055])),
    // aile du support 2, tablette du refroidisseur et son longeron profilé
    aile(-1, 0.395), tole('y', conge([[1.077, ZP(494.5)], [XP(781), ZP(494.5), 0.01], [XP(781), ZP(555), 0.01], [1.077, ZP(555)]], 0), YS(1221), 0.0155, R),
    tole('z', conge([[XS(1006), YS(1224), 0.01], [XS(910), YS(1224), 0.01], [XS(909), YS(1217), 0.01], [XS(934), YS(1203), 0.03], [XS(1006), YS(1203), 0.012]], 0), ZP(557), 0.0125, R, [[XS(952), YS(1215), 0.005], [XS(958.5), YS(1215), 0.005], [XS(985.5), YS(1214.5), 0.005], [XS(998.5), YS(1214.5), 0.005]]),
    e ? null : [soud([[X0 + w / 2, YB, zg1 - w / 2], [X0 + w / 2, YB, zg1 + w / 2]], 0.008, R), soud([[XS(1005), YS(1218.5), ZP(554)], [XS(925), YS(1218.5), ZP(554)]], 0.007, R)], bav(-1)), [0, 0, -0.45]);
  // ---- 2 et 23 supports perforés, 8 et 24 équerres de bout
  part('2', support(-1, XP(837), 11, 0.645, e), [0.35, 0, -0.45]); part('23', support(1, XP(855.5), 12, 0.65, e), [0.35, 0, 0.45]);
  part('8', pied(-1, XP(837.5), XP(837.5) - XP(825)), [0.6, 0, -0.45]); part('24', pied(1, XP(856), XP(856) - XP(823.5)), [0.6, 0, 0.45]);
  // ---- 3 refroidisseur d'huile : faisceau tubulaire, deux brides boulonnées, deux bossages d'huile, tête à deux orifices d'eau
  const [cx, cy, cz] = AXE.refroidisseur, xo = [XP(691), XP(743)], N = 'black';
  const bride = (x) => S.lathe([[0.05, x - 0.0135], [0.096, x - 0.0135], [0.0985, x - 0.011], [0.0985, x - 0.0025], [0.096, x - 0.0015], [0.096, x + 0.0015], [0.0985, x + 0.0025], [0.0985, x + 0.011], [0.096, x + 0.0135], [0.05, x + 0.0135]], N, { axis: 'x', seg: sg });
  const x1 = XP(671.5), x2 = XP(760.5), huit = (x, s) => S.boltSet(Array.from({ length: 8 }, (_, i) => { const a = PI / 8 + (i * PI) / 4; return [x + s * 0.0135, Math.sin(a) * 0.083, Math.cos(a) * 0.083]; }), 0.0127, e ? 0.002 : 0.012, 'zinc', { axis: s > 0 ? 'x' : '-x', washer: false });
  const pied3 = (x, s) => [tole('y', conge([[x, -0.085], [x + s * 0.058, -0.07, 0.012], [x + s * 0.058, 0.07, 0.012], [x, 0.085]], 0), -0.0905, 0.006, N, [[x + s * 0.036, -0.048], [x + s * 0.036, 0.048]].map(([a, b]) => ov(a, b, 0.012, 0.03))), tole('x', [[-0.085, -0.09], [0.085, -0.09], [0.05, -0.066], [-0.05, -0.066]], x, 0.006, N)];
  part('3', T(fondre(S.cyl(0.0685, x2 - x1, N, { axis: 'x', seg: sg, pos: [(x1 + x2) / 2, 0, 0] }), bride(x1), bride(x2), huit(x2, 1), huit(x1, -1),
    xo.map((x) => [S.lathe([[0.049, 0.03], [0.045, 0.055], [0.0405, 0.066], [0.0405, 0.098], [0.0385, 0.1], [0.0305, 0.1], [0.0305, 0.08], [0, 0.08]], N, { seg: seg2(e), pos: [x, 0, 0] })]),
    // têtes en fonte : dôme en huit (eau) devant, dôme rond derrière
    T(S.extrude(huitre(0.0335, 0.031, e ? 8 : 16), 0.03, N, { bevel: 0.005 }), [x2 + 0.026, 0, 0], [0, PI / 2, 0]), [-1, 1].map((s) => [S.ring(0.0245, 0.0165, 0.012, N, { axis: 'x', seg: 24, pos: [x2 + 0.045, 0, s * 0.0325] }), S.cyl(0.0166, 0.002, 'darkSteel', { axis: 'x', seg: 20, pos: [x2 + 0.043, 0, s * 0.0325] })]), S.lathe([[0.06, 0], [0.045, 0.018], [0.02, 0.026], [0, 0.027]].map(([r, h]) => [r, x1 - 0.0135 - h]).reverse(), N, { axis: 'x', seg: seg2(e) }),
    pied3(x2 + 0.016, 1), pied3(x1 - 0.016, -1)), [0, cy, cz]), [0.35, 0.25, -0.12]);
  pr.eau_1 = prise([x2 + 0.051, cy, cz + 0.0325], [1, 0, 0]); pr.eau_2 = prise([x2 + 0.051, cy, cz - 0.0325], [1, 0, 0]);
  pr.huile_ar = prise([xo[0], cy + 0.1, cz], [0, 1, 0]); pr.huile_av = prise([xo[1], cy + 0.1, cz], [0, 1, 0]);
  // ---- 7 étriers des filtres haute pression
  AXE.filtres.forEach(([x, y, z], i) => {
    const h = 0.082, t = 0.0078, yo = 1.532, yf = 1.415, u = conge([[x - h - t / 2, yf], [x - h - t / 2, yo, 0.02], [x + h + t / 2, yo, 0.02], [x + h + t / 2, yf]], 0, 5), g = [], d = [];
    u.forEach((p, k) => { const a = u[Math.max(0, k - 1)], b = u[Math.min(u.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); g.push([p[0] - ((b[1] - a[1]) / l) * t / 2, p[1] + ((b[0] - a[0]) / l) * t / 2]); d.push([p[0] + ((b[1] - a[1]) / l) * t / 2, p[1] - ((b[0] - a[0]) / l) * t / 2]); });
    void y; part('7', fondre(tole('z', [...g, ...d.reverse()], z, 0.128, R), e ? null : S.boltSet([-0.04, 0.04].map((q) => [x - h - t, 1.44, z + q]), 0.0111, 0.004, 'zinc', { axis: '-x' })), [0.05, 0.3 + i * 0.05, -0.1], { noLabel: i > 0 });
  });
  // ---- 5 pompe de remplissage couchée (moteur vers la gauche), 1 son équerre, 19 à 22 et 4 : refoulement et aspiration
  const [px, py, pz] = AXE.pompe, MP = axes([0, 1, 0], [0, 0, 1], [1, 0, 0], [px, py, pz]);
  const o5 = api.sub('P232', opts); pose(o5, MP); part('5', o5, [0.25, 0.3, 0]);
  const am = (p) => V(p).applyMatrix4(MP).toArray();
  part('5.1', T(G(e ? S.cyl(0.02, 0.05, 'white', { axis: 'x', seg: 10 }) : fondre(S.lathe([[0.016, -0.066], [0.0365, -0.066], [0.0365, 0.066], [0.016, 0.066], [0.016, -0.066]], 'white', { axis: 'x', seg: 36 }), [-1, 1].map((q) => S.ring(0.0395, 0.015, 0.005, 'plastic', { axis: 'x', seg: 36, pos: [q * 0.066, 0, 0] })))), am([0, 0.088, -0.012])), [0.5, 0.3, 0]);
  const x9 = X9 + 0;
  part('1', fondre(tole('z', conge([[px - 0.062, py - 0.066, 0.01], [px + 0.06, py - 0.066, 0.01], [px + 0.06, py + 0.066, 0.01], [px - 0.062, py + 0.066, 0.01]], 0), pz - 0.004, 0.006, R, [[px, py, 0.0465], [px + 0.052, py + 0.05, 0.006], [px + 0.052, py - 0.05, 0.006]]), tole('x', conge([[pz - 0.001, py - 0.066], [pz + 0.07, py - 0.066, 0.01], [pz + 0.07, py + 0.066, 0.01], [pz - 0.001, py + 0.066]], 0), px - 0.062, 0.006, R, [[pz + 0.03, py + 0.04, 0.005], [pz + 0.03, py - 0.04, 0.005]])), [0.05, 0.2, 0]);
  void x9;
  const as = am([-0.058, 0.026, 0.056]), rf = am([0.058, 0.026, 0.056]), dx = [1, 0, 0];
  { const M = repere(as, dx); part('20', pose(G(droit(8, 8)), M), [0.4, 0.28, 0]); pr.remplissage_aspiration = nez(M, [0, boutDroit(8, 8), 0], [0, 1, 0]); }
  // refoulement : adaptateur 22, mamelon 21, clapet 4, adaptateur 19, à la file
  const r = J[8], bout = (g, k, ref, ec) => part(ref, T(G(g), [rf[0] + k, rf[1], rf[2]]), ec), ax = { axis: 'x', seg: 18 };
  bout(fondre(S.cyl(r * 0.96, 0.006, 'zinc', { ...ax, pos: [0.001, 0, 0] }), S.nut(0.024, 0.012, 'zinc', { axis: 'x', pos: [0.008, 0, 0] }), S.nut(0.031, 0.02, 'zinc', { axis: 'x', pos: [0.024, 0, 0] })), 0, '22', [0.45, 0.32, 0]);
  bout(fondre(S.cyl(0.0125, 0.036, 'zinc', { ...ax, pos: [0.018, 0, 0] }), S.nut(0.029, 0.01, 'zinc', { axis: 'x', pos: [0.012, 0, 0] })), 0.03, '21', [0.55, 0.32, 0]);
  bout(fondre(S.nut(0.036, 0.015, 'steel', { axis: 'x', pos: [0.0075, 0, 0] }), S.cyl(0.0175, 0.058, 'steel', { ...ax, pos: [0.036, 0, 0] }), S.nut(0.036, 0.015, 'steel', { axis: 'x', pos: [0.0645, 0, 0] })), 0.05, '4', [0.66, 0.32, 0]);
  { const M = repere([rf[0] + 0.121, rf[1], rf[2]], dx); part('19', pose(G(droit(12, 8)), M), [0.78, 0.32, 0]); pr.remplissage_refoulement = nez(M, [0, boutDroit(12, 8), 0], [0, 1, 0]); }
  // ---- petits supports du côté gauche
  const z0 = ZP(560); // face extérieure du longeron profilé
  part('13', fondre(tole('z', conge([[XS(1002.5), YS(1223), 0.006], [XS(980.5), YS(1223), 0.006], [XS(980.5), YS(1206), 0.006], [XS(1002.5), YS(1206), 0.006]], 0), z0 - 0.003, 0.006, R, [[XS(985.5), YS(1214.5), 0.004], [XS(998.5), YS(1214.5), 0.004]]), hss([XS(992), YS(1214.5), z0 - 0.004], [XS(992), YS(1214.5), ZP(591)], 0.012, 0.012, R), [ZP(575), ZP(591)].map((z) => S.shell(0.0185, 0.0142, 0.034, R, { seg: e ? 14 : 28, pos: [XS(992), YS(1214.5), z] })), e ? null : S.boltSet([[XS(985.5), YS(1214.5), z0 - 0.006], [XS(998.5), YS(1214.5), z0 - 0.006]], 0.006, 0.003, 'zinc', { axis: '-z' })), [0, 0, -0.65]);
  part('16', fondre(tole('z', conge([[XS(961.5), YS(1223), 0.006], [XS(948), YS(1223), 0.006], [XS(948), YS(1204.5)], [XS(961.5), YS(1204.5)]], 0), z0 - 0.003, 0.006, R, [[XS(952), YS(1215), 0.004], [XS(958.5), YS(1215), 0.004]]), tole('y', conge([[XS(961.5), z0], [XS(948), z0], [XS(948), ZP(586), 0.006], [XS(961.5), ZP(586), 0.006]], 0), YS(1205.5), 0.006, R, [[XS(957), ZP(577), 0.0035], [XS(952), ZP(574), 0.0035]]), e ? null : S.boltSet([[XS(952), YS(1215), z0 - 0.006], [XS(958.5), YS(1215), z0 - 0.006]], 0.005, 0.003, 'zinc', { axis: '-z' })), [0, 0, -0.62]);
  part('15', tole('z', conge([[XS(1051), YS(1285), 0.005], [XS(1044), YS(1285), 0.005], [XS(1044), YS(1227.5), 0.005], [XS(1051), YS(1227.5), 0.005]], 0), ZP(562.7), 0.005, R, [1230.5, 1243.5, 1255, 1270, 1283].map((p) => [XS(1047.5), YS(p), 0.0042])), [0, -0.12, -0.6]);
  part('14', fondre(tole('z', conge([[XS(1096), YS(1182), 0.008], [XS(1044), YS(1182), 0.008], [XS(1044), YS(1163.5), 0.008], [XS(1096), YS(1163.5), 0.008]], 0), ZP(560.5), 0.006, R, [[XS(1093), YS(1172.5), 0.005], [XS(1047), YS(1172.5), 0.005]]), tole('y', conge([[XS(1096), ZP(560.5)], [XS(1044), ZP(560.5)], [XS(1044), ZP(548), 0.006], [XS(1096), ZP(548), 0.006]], 0), YS(1181), 0.006, R)), [0, 0, -0.6]);
  // ---- 18 panneau de manomètres : façade à six trous et grande échancrure, retour arrière boulonné
  const zf = ZP(568), xg = XS(1139.5);
  part('18', G(panneau(api, zf, xg, e), etiquettes(zf)), [0, 0, -0.75]);
  pr.panneau = prise([0.29, 1.354, zf], [0, 0, -1]);
  void texte; void tuyau; void prisesDe;
  return { view: { dir: [0.9, 0.55, -0.8], prises: pr } };
}
const seg2 = (e) => (e ? 18 : 32);
/** Deux cercles fondus (tête d'eau) : entraxe 2a, rayon r. */
const huitre = (a, r, n) => { const o = []; for (let i = 0; i <= n; i++) { const t = -PI * 0.62 + (i / n) * PI * 1.24; o.push([a + Math.cos(t) * r, Math.sin(t) * r]); } for (let i = 0; i <= n; i++) { const t = PI * 0.38 + (i / n) * PI * 1.24; o.push([-a + Math.cos(t) * r, Math.sin(t) * r]); } return o; };

/** Panneau de manomètres : tôle grise laissée au naturel, une étiquette blanche en face de chaque cadran (U011, U099 rép. 4 ; noms de U105). */
const GRIS = 'grey', NOMS = ['CIRCUIT HYDR.', 'AVANCE', 'ROTATION', 'RETENUE', 'ABAISSEMENT', 'EAU'];
const etiquettes = (zf) => G(...CADRANS.map(([x, y], i) => T(imprime(`manoStd${i}`, 0.052, 0.017, (g, w, h) => { g.fillStyle = '#26282b'; g.font = `700 ${h * 0.46}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(NOMS[i], w / 2, h * 0.53, w * 0.9); }), [CADRANS[i % 2 ? 0 : 1][0] - (i % 2 ? 0 : 0.004), y, zf - 0.0008], [0, PI, 0])));
/** Trous du panneau : [x, y] machine, du haut vers le bas (P348 : pression, avance, rotation, retenue, abaissement, eau). */
export const CADRANS = [[1167.5, 1061], [1150.5, 1079.5], [1167.5, 1099], [1150.5, 1118], [1167.5, 1185], [1150.5, 1204.5]].map(([a, b]) => [XS(a), YS(b)]);
export function panneau(api, zf, xg, e, rayon = 0.0335) {
  const y0 = YS(1216), y1 = YS(1049.5), xr = 0.2885, t = 0.006, bas = YS(1178), haut = YS(1129.5), n = e ? 10 : 22, m = (bas + haut) / 2, r = (haut - bas) / 2, xc = XS(1150.5), ech = [];
  for (let i = 0; i <= n; i++) { const a = -PI / 2 + (i / n) * PI; ech.push([xc - Math.cos(a) * r * 0.86, m + Math.sin(a) * r]); }
  return fondre(tole('z', [[xg, y0], ...[[xg, bas], ...ech, [xg, haut]], [xg, y1], [xr + 0.008, y1], [xr + 0.008, y0]].reverse(), zf + t / 2, t, GRIS, CADRANS.map(([x, y]) => [x, y, rayon])),
    tole('x', conge([[zf + 0.008, y0], [zf + 0.105, y0, 0.01], [zf + 0.105, y1, 0.01], [zf + 0.008, y1]], 0), xr + t / 2, t, GRIS, [1.05, 1.354, 1.66].map((y) => [ZP(557), y, 0.0055])),
    tole('y', [...arcs(xr + 0.008, zf + 0.008, 0.008, -1, -1, e), ...arcs(xr + 0.008, zf + 0.008, 0.002, -1, -1, e).reverse()], (y0 + y1) / 2, y1 - y0, GRIS));
}
