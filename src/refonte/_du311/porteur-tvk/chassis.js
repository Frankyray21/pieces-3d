// P328 porteur complet, dans le repère de la machine : y = 0 sous les patins, x = 0 au milieu des chenilles, z = 0 dans l'axe.
// Cotes relevées sur les trois vues d'équerre de P330 (voir base.js) et contrôlées au calque sur P328.
import { figer } from '../outils.js';
import { S, G, T, PI, X, Y, Z, bx, fondre, tole, hss, conge, rr, cylE, vis, soud, tuyau, texte, poser, boulons, rondelle, ecrouF, prisesDe, sousOuBoite, carre } from './base.js';
import { CH, STUB } from './chenille.js';
import { O350 } from './hydraulique.js';
import { O360 } from './graisse.js';
import { O380 } from './reservoir.js';

const R = 'rougeMRI';
const px = (l) => l.map(([a, b, r]) => (r ? [X(a), Y(b), r] : [X(a), Y(b)]));
/** Contour en plan (px x, z). */
const pz = (l) => l.map(([a, b, r]) => (r ? [X(a), Z(b), r] : [X(a), Z(b)]));
/** Hauteur des chenilles au-dessus du sol, machine sur ses stabilisateurs sortis (cotes de P332 et platines de P328). */
export const LEVEE = 0.18;
/** Points remarquables de la machine, pour les fils de montage. */
export const REP = {
  dessus: Y(1327), pivot: [1.41, 1.168, 0], vis: [X(1083), Y(1291), 0], bascule: [0.233, 0.479, 0.323],
  stab: { avant: [X(1090), 0.66, 0.748], arriere: [X(556), 0.66, 0.748] }, plots: { avant: [X(657), 0.85], arriere: [X(554), 0.85], z: [Z(790), Z(907)] },
};

/** Projecteur à DEL : origine au pied de l'étrier, face vers +X. */
function phare(e) {
  return fondre(T(S.box(0.058, 0.09, 0.098, 'black', { r: 0.008 }), [0, 0.085, 0]), T(S.box(0.012, 0.1, 0.108, 'black', { r: 0.005 }), [0.032, 0.085, 0]), T(S.box(0.004, 0.074, 0.084, 'white', { r: 0.002 }), [0.0375, 0.085, 0]), e ? null : [-1, 0, 1].map((i) => T(S.box(0.026, 0.084, 0.003, 'black'), [-0.036, 0.085, i * 0.028])),
    T(S.box(0.034, 0.006, 0.05, 'zinc', { r: 0.001 }), [0, 0.003, 0]), S.cyl(0.0065, 0.036, 'zinc', { seg: 12, pos: [0, 0.022, 0] }), S.nut(0.02, 0.008, 'zinc', { pos: [0, 0.012, 0] }), T(S.box(0.026, 0.014, 0.03, 'zinc', { r: 0.002 }), [0, 0.036, 0]));
}

// ------------------------------------------------------------ 47 : châssis soudé de 39 × 162 po
function flanc() {
  const arcS = Array.from({ length: 11 }, (_, i) => { const a = PI + (i / 10) * PI; return [606 + Math.cos(a) * 25, 1338 - Math.sin(a) * 20]; }); // échancrure derrière la chenille
  return conge([...px([[1100, 1437, 0.1], [575, 1437, 0.06], [545, 1430, 0.05], [425, 1397, 0.02], [416, 1388, 0.03], [421, 1377, 0.02], [432, 1370, 0.02], [418, 1334, 0.04], [418, 1312, 0.06], [440, 1303, 0.04], [580, 1303, 0.02]]), ...px(arcS.map(([a, b]) => [a, b])), ...px([[1003, 1339], [1003, 1330], [1046, 1302, 0.08], [1108, 1297, 0.05], [1120, 1313, 0.05], [1120, 1437, 0.12]])], 0);
}
function chassis(e) {
  const o = [], pf = flanc(), zf = 0.483, ep = 0.0254, th = 0.012;
  const lum = [[1052, 1325, 0.03], [1111, 1411, 0.021], [1108, 1345, 0.012], [684, 1402, 0.15]].map(([a, b, r]) => [X(a), Y(b), r]);
  for (const s of [-1, 1]) {
    o.push(tole('z', pf, s * zf, ep, R, [...lum, rr(0.075, 0.045, 0.006, 3, X(579), Y(1430))]));
    // trois passe-cloisons à l'arrière du flanc
    for (const x of [510, 523, 536]) o.push(S.ring(0.019, 0.011, 0.03, 'steel', { axis: 'z', seg: 20, pos: [X(x), Y(1390), s * (zf + 0.02)] }), S.cyl(0.011, 0.004, 'black', { axis: 'z', seg: 14, pos: [X(x), Y(1390), s * (zf + 0.03)] }));
    // bras arrière de la passerelle, coudé, à deux axes
    for (const q of [-0.028, 0.028]) o.push(tole('z', conge(px([[437, 1335, 0.03], [437, 1348, 0.05], [421, 1377, 0.05], [432, 1383, 0.03], [432, 1395, 0.045], [416, 1395, 0.045], [410, 1378, 0.05], [421, 1333, 0.045]]), 0), s * (zf + q), 0.0127, R, [[X(428), Y(1340), 0.0125], [X(425), Y(1388), 0.0125]]));
    // support de stabilisateur avant et berceau du pivot de glissière
    const z0 = Z(837 + s * 119), zb = (a, b, y0, y1, za, zc) => bx(a, b, y0, y1, 837 + s * za, 837 + s * zc, R, 0.003);
    o.push(zb(1046, 1120, 1291, 1297, 108, 130), zb(1074, 1106, 1297, 1394, 86, 125));
    for (const [x, d] of [[1043, 1], [1123, -1]]) { o.push(zb(x - 2.2, x + 2.2, 1282, 1297, 107, 131)); for (const q of [108.5, 129.5]) o.push(tole('z', px(d > 0 ? [[1043, 1297], [1043, 1282], [1048, 1282], [1057, 1291], [1057, 1297]] : [[1123, 1297], [1109, 1297], [1109, 1291], [1118, 1282], [1123, 1282]]), s * (q / 170), 0.0095, R)); }
    for (const q of [109, 129]) o.push(tole('z', px([[1047, 1297], [1074, 1355], [1074, 1297]]), s * (q / 170), 0.0095, R));
    o.push(tole('z', px([[1106, 1297], [1120, 1297], [1106, 1330]]), s * (120 / 170), 0.0095, R));
    // support de stabilisateur arrière : platine et deux goussets au bout de la traverse
    for (const x of [548, 564]) o.push(tole('x', conge([[s * 0.60, 0.745], [s * 0.735, 0.80], [s * 0.735, 0.52], [s * 0.60, 0.585]], 0), X(x), th, R));
    // chapes du vérin de bascule sur la traverse
    const [bxx, by, bz] = REP.bascule;
    for (const q of [-0.047, 0.047]) o.push(tole('z', conge([[X(850), Y(1384)], [X(886), Y(1384)], [bxx + 0.075, by - 0.02, 0.06], [bxx + 0.06, by + 0.075, 0.07], [bxx - 0.06, by + 0.07, 0.07], [X(850), Y(1390) + 0.03, 0.02]], 0), s * bz + q, 0.0318, R, [[bxx, by, 0.0375]]));
    // poteaux à manomètre sur le dessus, chapeau et platine
    const zp = s > 0 ? 956 : 720;
    o.push(hss([X(920), Y(1327), Z(zp)], [X(920), Y(1273), Z(zp)], 0.1, 0.1, R), bx(909, 931, 1271, 1273.5, zp - 11, zp + 11, R, 0.004));
    o.push(soud([[X(1006), Y(1331), s * 0.497], [X(1046), Y(1303), s * 0.497]], 0.01), soud([[X(1069), 0.955, s * 0.468], [X(1069), 0.7, s * 0.468]], 0.012), soud([[X(1113), 0.955, s * 0.468], [X(1113), 0.7, s * 0.468]], 0.012));
  }
  // Gros tube avant 10 × 10 po et tube bas, traverses des chenilles, traverses arrière
  o.push(hss([X(1091), 0.829, -0.628], [X(1091), 0.829, 0.628], 0.259, 0.254, R, { t: 0.0127, r: 0.038, creux: !e }));
  o.push(hss([1.42, 0.215, -0.47], [1.42, 0.215, 0.47], 0.076, 0.076, R), hss([X(579), Y(1430), -0.47], [X(579), Y(1430), 0.47], 0.075, 0.045, R));
  for (const x of STUB) o.push(hss([X(x), Y(1404), -0.505], [X(x), Y(1404), 0.505], 0.15, 0.13, R));
  o.push(hss([X(553), 0.66, -0.735], [X(553), 0.66, 0.735], 0.127, 0.152, R), hss([X(657), 0.66, -0.47], [X(657), 0.66, 0.47], 0.106, 0.127, R));
  o.push(bx(580, 582, 1303, 1400, 757, 780, R), bx(580, 582, 1303, 1400, 895, 917, R));
  // Colliers de câbles soudés au gros tube (deux platines percées derrière)
  for (const z of [782, 891]) o.push(tole('x', conge([[Z(z) - 0.034, 0.80], [Z(z) + 0.034, 0.80], [Z(z) + 0.034, 0.90], [Z(z) - 0.034, 0.90]], 0.006), X(1052), 0.03, R, [[Z(z), 0.85, 0.022]]), bx(1052, 1070, 1326, 1331, z - 3, z + 3, R));
  // Quatre plots du moteur et du surpresseur : boîtes ouvertes percées
  for (const [x, xt] of [[655, 657], [553, 554]]) for (const z of [790, 907]) {
    const xc = X(xt), zc = Z(z), h = 0.128;
    o.push(tole('y', conge([[xc - 0.05, zc - 0.056, 0.008], [xc + 0.05, zc - 0.056, 0.008], [xc + 0.05, zc + 0.056, 0.008], [xc - 0.05, zc + 0.056, 0.008]], 0), 0.845, 0.0095, R, [[xc, zc, 0.031], ...[[-1, -1], [1, 1]].map(([a, b]) => [xc + a * 0.038, zc + b * 0.044, 0.006])]));
    for (const q of [-1, 1]) o.push(tole('z', [[xc - 0.05, 0.72], [xc + 0.05, 0.72], [xc + 0.05, 0.842], [xc - 0.05, 0.842]], zc + q * 0.0515, 0.0095, R));
    o.push(tole('x', [[zc - 0.05, 0.72], [zc + 0.05, 0.72], [zc + 0.05, 0.842], [zc - 0.05, 0.842]], xc - 0.045, 0.0095, R));
  }
  // Contreventements en V et en X (plats)
  const plat = (a, b, y, w = 0.06) => hss([X(a[0]), y, Z(a[1])], [X(b[0]), y, Z(b[1])], w, 0.05, R);
  o.push(plat([598, 768], [650, 836], 0.21), plat([650, 838], [598, 905], 0.21), plat([890, 795], [985, 926], 0.21), plat([890, 880], [985, 758], 0.21));
  // Longrines sous la tôle de dessus
  for (const s of [-1, 1]) o.push(bx(674, 1002, 1333, 1340, 837 + s * 82 - 4, 837 + s * 82 + 4, R));
  o.push(bx(646, 672, 1325, 1339, 924, 930, R, 0.003));
  return fondre(o);
}

// ------------------------------------------------------------ 19 : tôle de dessus
function dessus(e) {
  const f = (l) => pz(conge(l, 0, 6)), y = Y(1329.6), t = Y(1327) - Y(1332);
  const trous = [
    f([[888, 758, 3], [984, 758, 6], [984, 917, 6], [888, 917, 3]]), f([[833, 770, 4], [869, 770, 4], [869, 811, 4], [833, 811, 4]]), f([[815, 833, 1], [851, 833, 4], [851, 919, 4], [815, 919, 1]]),
    f([[724, 834, 11], [779, 834, 11], [779, 853, 11], [724, 853, 11]]), f([[738, 884, 8.5], [754, 884, 8.5], [754, 926, 8.5], [738, 926, 8.5]]), [X(703), Z(783), 0.058],
    ...(e ? [] : [[684, 762], [684, 837], [684, 912], [784, 762], [784, 837], [784, 912], [884, 762], [884, 837], [884, 912], [998, 762], [998, 837], [998, 912], [729, 773], [790, 773], [746, 777], [729, 825], [746, 829], [790, 825], [715, 818], [855, 821], [855, 895], [744, 980], [753, 980], [748, 717], [766, 717], [996, 731], [996, 749], [994, 928], [1000, 928]].map(([a, b]) => [X(a), Z(b), 0.0085])),
  ];
  const c = pz(conge([[672, 683, 5], [1002, 683, 5], [1002, 764, 4], [987, 764, 2], [987, 910, 2], [1002, 910, 4], [1002, 991, 5], [672, 991, 5]], 0, 5));
  const o = [T(S.extrude(c, t, R, { holes: trous }), [0, y, 0], [PI / 2, 0, 0])];
  // Rebords soudés autour des ouvertures
  for (const l of [trous[0], trous[1], trous[2]]) o.push(T(S.extrude(l, 0.03, R, { holes: [l.map(([a, b]) => { const cx = l.reduce((s, q) => s + q[0], 0) / l.length, cz = l.reduce((s, q) => s + q[1], 0) / l.length; return [a - Math.sign(a - cx) * 0.008, b - Math.sign(b - cz) * 0.008]; })] }), [0, y - t / 2 - 0.013, 0], [PI / 2, 0, 0]));
  // Deux longerons d'appui du surpresseur, à chapeau étroit
  for (const x of [727, 765]) o.push(tole('x', [[Z(864), 0], [Z(945), 0], [Z(945), 0.006], [Z(864), 0.006]].map(([a, b]) => [a, b + Y(1310)]), X(x), 0.106, R), ...[-1, 1].map((s) => bx(x + s * 8.4 - 0.8, x + s * 8.4 + 0.8, 1309, 1327, 864, 945, R)), bx(x - 4.7, x + 4.7, 1300, 1309, 866, 943, R, 0.004), bx(x - 9, x + 9, 1309, 1327, 864, 865.5, R));
  // Platine percée en équerre à gauche de la grande ouverture, tôle de fond basse sous l'avant (vue par la grande ouverture)
  o.push(T(S.extrude(pz([[888, 729], [955, 729], [955, 766], [913, 766], [913, 777], [888, 777]]), 0.0095, R, { holes: e ? [] : [[891, 743], [908, 743], [902, 748], [923, 744], [929, 740], [947, 740], [943, 734], [891, 773], [908, 773], [902, 762], [923, 757], [929, 757], [943, 763], [947, 757]].map(([a, b]) => [X(a), Z(b), 0.006]) }), [-0.155, Y(1327) + 0.0048, -0.155], [PI / 2, 0, 0]));
  o.push(T(S.extrude(pz(conge([[935, 797], [1021, 797], [1021, 878], [935, 878]], 0)), 0.0095, R, { holes: [f([[966, 830, 13], [986, 830, 1], [986, 844, 1], [966, 844, 13]]), ...[[943, 800], [952, 800], [943, 875], [952, 875], [1004, 800], [1012, 800], [1004, 875], [1012, 875]].map(([a, b]) => [X(a), Z(b), 0.0085])] }), [0, 0.242, 0], [PI / 2, 0, 0]), bx(1000, 1018, 1424, 1427, 799, 876, R));
  o.push(bx(661, 676, 1322, 1330, 832, 880, R, 0.004), bx(673, 698, 1323, 1327, 953, 962, R));
  // Boulons d'assemblage au châssis
  o.push(vis([[684, 762], [684, 837], [684, 912], [784, 762], [784, 912], [884, 762], [884, 837], [884, 912], [998, 762], [998, 912]].map(([a, b]) => [X(a), Y(1327) + 0.001, Z(b)]), 0.0127, { len: 0.002 }));
  return fondre(o);
}

/** Support de distributeur : semelle, dos ajouré vers l'extérieur, toit. x0, x1 : px ; s : côté ; yh : px du toit ; n : rangs. */
function supportDist(x0, x1, s, yh, n, e, zo = s > 0 ? 984.5 : 689.5) {
  const zi = zo - s * 31, h = Y(yh) - Y(1327), w = X(x1) - X(x0), trous = [];
  for (let i = 0; i < n; i++) { const y = 0.035 + i * 0.046; const c = X(x0) + w * 0.17; trous.push(conge([[c - 0.032, y - 0.011, 0.01], [c + 0.032, y - 0.011, 0.01], [c + 0.032, y + 0.011, 0.01], [c - 0.032, y + 0.011, 0.01]], 0, e ? 2 : 3).map(([a, b]) => [a, b + Y(1327)])); for (const [q, d, r] of [[0.37, 0, 0.0105], [0.5, 0, 0.0105], [0.32, 0.02, 0.0055]]) trous.push(e ? Array.from({ length: 10 }, (_, k) => [X(x0) + w * q + Math.cos((k * PI) / 5) * r, Y(1327) + y + d + Math.sin((k * PI) / 5) * r]) : [X(x0) + w * q, Y(1327) + y + d, r]); }
  const zz = (a, b) => [Math.min(Z(a), Z(b)), Math.max(Z(a), Z(b))], [za, zb] = zz(zo, zi);
  const plq = (y, r) => tole('y', conge([[X(x0), za], [X(x1), za], [X(x1), zb], [X(x0), zb]], r), y, 0.0065, R, e ? [] : [[X(x0) + 0.03, za + 0.035, 0.0065], [X(x1) - 0.03, za + 0.035, 0.0065], [X(x0) + 0.03, zb - 0.035, 0.0065], [X(x1) - 0.03, zb - 0.035, 0.0065]]);
  return figer(fondre(tole('z', conge([[X(x0), Y(1327)], [X(x1), Y(1327)], [X(x1), Y(yh), 0.006], [X(x0), Y(yh), 0.006]], 0), Z(zo), 0.0065, R, trous), plq(Y(1327) + 0.0033, 0.008), plq(Y(yh) - 0.0033, 0.012), vis([X(x0) + 0.03, X(x1) - 0.03].flatMap((x) => [za + 0.035, zb - 0.035].map((z) => [x, Y(1327) + 0.0066, z])), 0.0095, { len: 0.002 })));
}
/** Couvercle de distributeur : tôle pliée vissée au bout du support (face f = +1 vers l'avant), triangle d'avertissement. */
function couvercle(x, f, s, yh, zz = s > 0 ? 962 : 711) {
  const zc = Z(zz), y0 = Y(1322), y1 = Y(yh + 5), w = 0.085, xx = X(x) + f * 0.006;
  const lame = T(S.extrude(rr(w, y1 - y0, 0.006), 0.004, R), [xx, (y0 + y1) / 2, zc], [0, PI / 2, 0]);
  const avis = T(G(T(S.extrude([[-0.017, -0.012], [0.017, -0.012], [0, 0.018]], 0.0008, 'safety'), [0, 0, 0]), T(S.box(0.0022, 0.012, 0.0008, 'black'), [0, 0.001, 0.0006]), T(S.box(0.0024, 0.0024, 0.0008, 'black'), [0, -0.0085, 0.0006])), [xx + f * 0.0024, y0 + (y1 - y0) * 0.32, zc], [0, (f * PI) / 2, 0]);
  return fondre(lame, T(S.box(0.03, y1 - y0, 0.004, R), [xx - f * 0.014, (y0 + y1) / 2, zc - s * w / 2]), avis, vis([[xx + f * 0.002, y0 + 0.02, zc], [xx + f * 0.002, y1 - 0.02, zc]], 0.008, { axis: f > 0 ? 'x' : '-x', len: 0.002 }));
}

// ------------------------------------------------------------ 16 : passerelle arrière
function passerelle(e) {
  const o = [], t = 0.0508, xr = X(308), xf = X(382), yb = Y(1388), c = (a, b, w = t, h = t) => o.push(carre(a, b, w, h, { t: 0.005 })), zg = Z(745), zd = Z(927.5);
  // cadre bas, montants et lisses des deux garde-corps
  c([xr, yb, Z(694)], [xr, yb, Z(987)]);
  c([xf, yb - 0.0, zg], [xf, yb, zd], 0.045, 0.045);
  for (const z of [zg, zd]) {
    c([xr, yb + 0.024, z], [xr, Y(1141), z]); c([xf, yb - 0.022, z], [xf, Y(1141), z]);
    c([xr + 0.025, Y(1145.5), z], [xf - 0.025, Y(1145.5), z]); c([xr + 0.024, Y(1197), z], [xf - 0.024, Y(1197), z], 0.045);
    o.push(hss([xr + 0.024, yb, z], [xf - 0.022, yb, z], t, t, R));
  }
  // cadre droit bas devant le réservoir de graisse, cadre gauche haut avec sa plaque à deux lumières
  c([xr, yb + 0.024, Z(984)], [xr, Y(1276), Z(984)]); c([xr, Y(1280), zd + 0.024], [xr, Y(1280), Z(980)]);
  c([xr, yb + 0.024, Z(697)], [xr, Y(1184), Z(697)]); c([xr, Y(1188), zg - 0.024], [xr, Y(1188), Z(701)]);
  const f = (y) => conge([[-0.755, y - 0.026, 0.003], [-0.60, y - 0.026, 0.003], [-0.60, y + 0.026, 0.003], [-0.755, y + 0.026, 0.003]], 0, 2);
  o.push(tole('x', conge([[-0.86, 0.67, 0.006], [-0.51, 0.67, 0.006], [-0.51, 0.872, 0.006], [-0.86, 0.872, 0.006]], 0), xr - 0.029, 0.0065, R, [f(0.822), f(0.722), ...[[-0.84, 0.69], [-0.84, 0.85], [-0.53, 0.69], [-0.53, 0.85]].map(([a, b]) => [a, b, 0.0055])]));
  // mains courantes tubulaires et gousset du haut
  for (const z of [Z(745), Z(928)]) { o.push(tuyau([[xr - 0.02, Y(1194), z], [X(290), Y(1194), z], [X(290), Y(1318), z], [xr - 0.02, Y(1318), z]], 0.0165, R, { rc: 0.045, radial: e ? 10 : 16 })); o.push(tole('z', px([[312, 1150], [317, 1150], [317, 1172], [312, 1178]]), z, 0.0065, R)); }
  // chapes d'articulation arrière et rails percés vers le châssis
  for (const s of [-1, 1]) {
    for (const q of [0, 0.045]) o.push(tole('z', conge(px([[296, 1383, 0.03], [310, 1383], [310, 1399], [296, 1399, 0.03]]), 0), s * (0.462 + q), 0.0127, R, [[X(302), Y(1391), 0.0125]]));
    o.push(tole('z', conge(px([[306, 1384], [425, 1381, 0.04], [431, 1388, 0.04], [424, 1396, 0.04], [410, 1398], [306, 1398]]), 0), s * 0.545, 0.0127, R, [[X(425), Y(1388), 0.0125]]));
    if (s > 0) o.push(T(S.box(0.03, 0.09, 0.09, R, { r: 0.003 }), [X(318), Y(1378), 0.46]), S.cyl(0.024, 0.031, 'black', { axis: 'x', seg: 20, pos: [X(318), Y(1378), 0.46] }));
  }
  // marchepied (plaque arrière percée)
  o.push(tole('x', conge([[-0.165, 0.45, 0.02], [-0.09, 0.39, 0.02], [0.09, 0.39, 0.02], [0.165, 0.45, 0.02], [0.165, 0.535, 0.008], [-0.165, 0.535, 0.008]], 0), xr - 0.031, 0.0127, R, [[-0.12, 0.468, 0.02], [0.12, 0.468, 0.02], [-0.06, 0.515, 0.008], [0.06, 0.515, 0.008], [-0.06, 0.41, 0.008], [0.06, 0.41, 0.008]]));
  return fondre(o);
}
/** Caillebotis de la passerelle : barres porteuses en travers, barreaux torsadés. */
function caillebotis() {
  const o = [], y = Y(1386) + 0.012, z0 = Z(750), z1 = Z(923);
  for (let i = 0; i < 11; i++) o.push(T(S.box(0.0048, 0.028, z1 - z0, 'galva'), [X(313.5) + i * 0.0335, y, (z0 + z1) / 2]));
  for (let i = 0; i < 11; i++) o.push(S.cyl(0.004, 0.345, 'galva', { axis: 'x', seg: 6, pos: [X(313.5) + 0.168, y + 0.0115, z0 + 0.02 + i * ((z1 - z0 - 0.04) / 10)] }));
  return o;
}

export const P328 = (api, opts = {}) => {
  const e = !!opts.ensemble, pr = {}, A = (r, o, d, k) => api.part(r, o, d, k);
  const yd = Y(1327);
  A('47', chassis(e), [0, 0, 0]);
  A('19', dessus(e), [0, 0.45, 0]);
  // Chenilles et raccords de leurs moteurs
  A('7', poser(api, 'P336', [0, 0, 0], null, opts), [0, -0.9, 0]);
  { const o = poser(api, 'P344', [CH.xa, CH.y, 0], null, { ...opts, montage: true }); A('17', o, [-0.5, -0.9, 0]); for (const [n, q] of Object.entries(prisesDe(o))) pr[`moteur_${n}`] = { ...q, male: true }; }
  // Stabilisateurs (famille stabil) : bâtis pour le côté droit, demi-tour à gauche ; pied sorti de 0,39 m, milieu de la face boulonnée à y = 0,66 (0,839 au-dessus du pied) : la machine est levée de 18 cm, comme sur P328 et P010
  [['avant', 1], ['avant', -1], ['arriere', 1], ['arriere', -1]].forEach(([k, s], i) => { const [x, y, z] = REP.stab[k]; A('2', sousOuBoite(api, 'P332', [x, -LEVEE, s * z], [0, s > 0 ? 0 : PI, 0], { ...opts, course: 0.39 }, [0.21, 0.45, 0.13], [0, 0, 0.065]), [0, 0, s * 0.7], { noLabel: i > 0 }); });
  // Bagues des chapes de bascule
  { const bz = REP.bascule[2]; [bz + 0.047, bz - 0.047, -bz + 0.047, -bz - 0.047].forEach((z, i) => A('8', S.shell(0.0374, 0.0318, 0.0318, 'brass', { axis: 'z', seg: e ? 22 : 40, pos: [REP.bascule[0], REP.bascule[1], z] }), [0, 0.75, 0], { noLabel: i > 0 })); }
  // Berceaux du pivot : vis de serrage, vis de calage
  const bv = [1, -1].flatMap((s) => [1058.5, 1106].map((x) => [X(x), s])), zb = (s) => s * (119 / 170);
  boulons(api, '48', bv.map(([x, s]) => [x, Y(1291) + 0.062, zb(s)]), [0, 1, 0], 0.0254, 0.152, [0, 0.3, 0], { e });
  boulons(api, '50', [...bv.map(([x, s]) => [x, Y(1291) + 0.057, zb(s)]), ...bv.map(([x, s]) => [x, Y(1297) - 0.005, zb(s)])], [0, 1, 0], 0, 0, [0, 0.22, 0], { e, forme: rondelle(0.0254, 0.0048) });
  boulons(api, '51', bv.map(([x, s]) => [x, Y(1297) - 0.005, zb(s)]), [0, -1, 0], 0, 0, [0, -0.18, 0], { e, forme: ecrouF(0.0254) });
  const bh = [1, -1].flatMap((s) => [[X(1036), -1, s], [X(1130), 1, s]]);
  bh.forEach(([x, d, s], i) => { A('49', T(fondre(S.cyl(0.0127, 0.1, 'steel', { axis: 'x', seg: 16 }), T(S.box(0.012, 0.019, 0.019, 'steel', { r: 0.001 }), [d * 0.052, 0, 0])), [x, Y(1287), zb(s)]), [d * 0.25, 0, 0], { noLabel: i > 0 }); A('52', S.nut(0.038, 0.014, 'zinc', { axis: 'x', pos: [X(d < 0 ? 1047 : 1119), Y(1287), zb(s)] }), [d * 0.12, 0.12, 0], { noLabel: i > 0 }); });
  // Projecteurs : deux à l'arrière, deux sur les supports avant
  A('1', T(phare(e), [X(468), Y(1151), Z(768)]), [0, 0.35, 0]);
  A('1', T(phare(e), [X(515), Y(1129) - 0.007, Z(908) + 0.0095]), [0, 0.35, 0], { noLabel: true });
  for (const s of [1, -1]) A('1', T(phare(e), [X(1116) - 0.03, Y(1383), s * 0.59]), [0.35, 0, 0], { noLabel: true });
  A('14', fondre(tole('y', conge([[X(449), Z(753), 0.008], [X(463), Z(753), 0.008], [X(463), Z(783), 0.008], [X(449), Z(783), 0.008]], 0), Y(1171) + 0.003, 0.0065, R, [[X(457), Z(756), 0.005], [X(457), Z(780), 0.005]]), T(S.box(0.005, 0.105, 0.055, R), [X(464), Y(1162), Z(768)]), T(S.box(0.055, 0.005, 0.055, R), [X(467), Y(1152) + 0.002, Z(768)]), vis([[X(457), Y(1171) + 0.0065, Z(756)], [X(457), Y(1171) + 0.0065, Z(780)]], 0.008, { len: 0.002 })), [0, 0.22, 0]);
  // Supports de distributeurs et leurs couvercles
  A('3', supportDist(936, 989, 1, 1283, 2, e), [0.1, 0.5, 0.3]); A('4', supportDist(936, 989, -1, 1283, 2, e), [0.1, 0.5, -0.3]);
  A('5', supportDist(821, 875, 1, 1249, 8, e, 968), [0, 0.5, 0.35]); A('6', supportDist(821, 875, -1, 1232, 11, e), [0, 0.5, -0.35]);
  A('42', couvercle(936, -1, 1, 1283), [-0.1, 0.5, 0.3]); A('43', couvercle(989, 1, -1, 1283), [0.3, 0.5, -0.3]); A('44', couvercle(821, -1, 1, 1249, 947), [-0.2, 0.5, 0.35]); A('45', couvercle(875, 1, -1, 1232), [0.2, 0.5, -0.35]);
  // Manomètres sur leurs plaques
  const mano = (s, max) => { const z0 = s > 0 ? 0.755 : -0.735; return [[tole('z', conge(px([[898, 1304, 0.004], [917, 1304, 0.004], [917, 1320, 0.004], [898, 1320, 0.004]]), 0), z0, 0.005, R, [[X(904), Y(1312), 0.024]])], fondre(cylE('z', z0 - 0.028, z0 + 0.004, 0.031, X(904), Y(1312), 'black', e ? 22 : 36), S.ring(0.035, 0.03, 0.009, 'black', { axis: 'z', seg: e ? 22 : 36, pos: [X(904), Y(1312), z0 + s * 0.007] }), cylE('z', z0 + s * 0.004, z0 + s * 0.0062, 0.0302, X(904), Y(1312), 'white', e ? 22 : 36), T(S.box(0.022, 0.0016, 0.0008, 'black'), [X(904) + 0.003, Y(1312) + 0.003, z0 + s * 0.0068], [0, 0, 0.7]), e || typeof document === 'undefined' ? null : T(texte(max, 0.02, 0.006, { cadre: false }), [X(904), Y(1312) - 0.013, z0 + s * 0.007], [0, s > 0 ? 0 : PI, 0]), cylE('z', z0 - 0.045, z0 - 0.028, 0.007, X(904), Y(1312) - 0.01, 'brass', 12))]; };
  { const [p1, g1] = mano(-1, '100 PSI'), [p2, g2] = mano(1, '5000 PSI'); A('9', g1, [-0.15, 0.55, -0.4]); A('10', g2, [-0.15, 0.55, 0.4]); A('23', G(p1), [0, 0.5, -0.45]); A('23', G(p2), [0, 0.5, 0.45], { noLabel: true }); }
  // Appui de mât : portique 18 et cornière 13
  const zP = [Z(700), Z(974)], xP = X(809), yP = Y(1190);
  A('18', fondre(
    zP.map((z) => [carre([xP, yd + 0.01, z], [xP, Y(1183), z], 0.082), tole('y', conge([[xP - 0.055, z - 0.075, 0.006], [xP + 0.055, z - 0.075, 0.006], [xP + 0.055, z + 0.075, 0.006], [xP - 0.055, z + 0.075, 0.006]], 0), yd + 0.006, 0.0127, R), vis([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [xP + a * 0.044, yd + 0.013, z + b * 0.062]), 0.0127, { len: 0.002 }), [Y(1215), Y(1300)].map((y) => T(S.box(0.004, 0.034, 0.014, 'black', { r: 0.001 }), [xP + 0.0405, y, z]))]),
    carre([xP, yP, zP[0] + 0.04], [xP, yP, zP[1] - 0.04], 0.082),
    // bras latéral gauche à lumières et son poteau en cornière
    tole('y', [[X(656), Z(740)], [X(803), Z(740)], [X(803), Z(752)], [X(656), Z(752)]], Y(1185) - 0.003, 0.0065, R), tole('z', px([[656, 1185], [803, 1185], [803, 1199], [656, 1199]]), Z(740) + 0.003, 0.0065, R, [663, 672, 681, 690, 769, 780].map((x) => conge(px([[x - 1.3, 1188], [x + 1.3, 1188], [x + 1.3, 1195], [x - 1.3, 1195]]), 0))), bx(656, 803, 1198, 1199, 740, 752, R),
    bx(676, 678, 1186, 1325, 723, 740, R), bx(676, 690, 1186, 1325, 738.5, 740, R), bx(689, 690, 1186, 1325, 733, 740, R), bx(674, 698, 1325, 1327, 721, 741, R, 0.003), bx(660, 676, 1196, 1199, 724, 740, R),
    vis([[1207], [1283], [1298]].map(([y]) => [X(684), Y(y), Z(740)]), 0.0095, { axis: 'z', len: 0.002 }),
    tole('z', px([[803, 1197], [793, 1197], [803, 1212]]), Z(744), 0.0065, R),
  ), [0, 0.95, 0]);
  A('13', fondre(tole('y', conge([[X(797), Z(826)], [X(817), Z(826)], [X(817), Z(908)], [X(797), Z(908)]], 0.004), Y(1183) + 0.004, 0.0095, R), hss([X(801), Y(1172), Z(818)], [X(801), Y(1172), Z(918)], 0.05, 0.11, R, { t: 0.006, creux: true }), tole('z', conge(px([[797, 1183], [806, 1183], [806, 1160, 0.01], [797, 1155, 0.01]]), 0), Z(814), 0.012, R), vis([[X(812), Y(1183) + 0.009, Z(858)], [X(812), Y(1183) + 0.009, Z(903)]], 0.0127, { len: 0.002 })), [0, 1.2, 0]);
  A('39', fondre(tole('z', conge(px([[668, 1227.5], [802, 1227.5], [802, 1277.5], [668, 1277.5]]), 0.004), Z(990), 0.005, R), bx(801, 802, 1228, 1277, 966, 990, R), bx(668, 669, 1228, 1277, 974, 990, R), vis([[X(802), Y(1236), Z(972)], [X(802), Y(1268), Z(972)]], 0.0095, { axis: 'x', len: 0.002 })), [-0.1, 0.8, 0.5]);
  // Deux étriers du refroidisseur à tubes
  [715, 791].forEach((x, i) => { const w = 0.068, z0 = Z(962), z1 = Z(990), h = 0.17; A('15', fondre([yd + 0.004, yd + h].map((y) => tole('y', conge([[X(x) - w / 2, z0], [X(x) + w / 2, z0], [X(x) + w / 2, z1, 0.008], [X(x) - w / 2, z1, 0.008]], 0), y, 0.008, R, e ? [] : [[X(x), z0 + 0.03, 0.0065], [X(x), z1 - 0.03, 0.0065]])), T(S.box(w, h, 0.008, R), [X(x), yd + h / 2 + 0.002, z0 + 0.003]), vis([[X(x), yd + 0.008, z1 - 0.03]], 0.0127, { len: 0.002 })), [0, 0.5, 0.45], { noLabel: i > 0 }); });
  // Support du moteur électrique et support du refroidisseur d'huile (portique)
  const zm = 0.525;
  A('21', fondre(tole('z', px([[455, 1186], [542, 1186], [542, 1369], [455, 1369]]), zm, 0.0127, R, [rr(0.053, 0.285, 0.004, 2, X(498), Y(1300)), ...[[466, 1190], [469, 1194], [525, 1194], [529, 1190], [466, 1244], [469, 1247], [525, 1247], [529, 1244]].map(([a, b]) => [X(a), Y(b), 0.006]), ...[[478, 1313], [517, 1313], [517, 1323], [478, 1361], [517, 1361]].map(([a, b]) => [X(a), Y(b), 0.011])]), bx(455, 457.5, 1186, 1369, 926, 933, R), bx(539.5, 542, 1186, 1303, 926, 933, R), [[478, 1313], [517, 1313], [478, 1361], [517, 1361]].map(([x, y]) => T(S.box(0.05, 0.05, 0.03, R), [X(x), Y(y), zm - 0.018])), vis([[478, 1313], [517, 1313], [478, 1361], [517, 1361]].map(([x, y]) => [X(x), Y(y), zm + 0.0065]), 0.019, { axis: 'z', len: 0.002 })), [0, 0.1, 0.7]);
  { const zA = -0.095, zB = 0.495, yh = Y(1131), prof = (z) => [tole('z', conge(px([[506, 1137], [521, 1137], [521, 1150], [531, 1173], [531, 1250], [540, 1262], [540, 1303], [527, 1303], [517, 1258], [506, 1250]]), 0.01), z, 0.0065, R, [1145, 1190, 1235].map((y) => [X(511), Y(y), 0.005])), bx(506, 507.2, 1137, 1250, 837 + z * 170, 837 + (z + (z < 0 ? 0.045 : -0.045)) * 170, R)];
    A('22', fondre(prof(zA), prof(zB), tole('y', conge([[X(505), zA - 0.003], [X(521.5), zA - 0.003], [X(521.5), zB + 0.003], [X(505), zB + 0.003]], 0.004), yh - 0.004, 0.008, R, [[508.5, 870], [517.5, 870], [508.5, 876], [517.5, 876], [513, 836]].map(([a, b]) => [X(a), Z(b), 0.006])), bx(505, 521.5, 1132, 1139, 837 + zA * 170 - 0.5, 837 + zA * 170 + 0.6, R),
      hss([X(534), Y(1300), -0.47], [X(534), Y(1300), 0.47], 0.05, 0.05, R), vis([[X(509), yh, 0.46], [X(518), yh, 0.46], [X(509), yh, -0.07], [X(518), yh, -0.07]], 0.0095, { len: 0.002 })), [0.1, 0.8, 0]); }
  // Équerres des buses d'extinction
  A('26', T(fondre(tole('z', conge(px([[503, 1137, 0.004], [543, 1137], [543, 1146], [503, 1146, 0.004]]), 0), Z(808), 0.005, R, [[X(508), Y(1141.5), 0.005], [X(519), Y(1141.5), 0.005]]), T(S.box(0.035, 0.055, 0.005, R, { r: 0.002 }), [X(545), Y(1141.5), Z(810)]), bx(542, 543, 1137, 1146, 808, 811, R), S.ring(0.011, 0.007, 0.008, R, { axis: 'z', seg: 18, pos: [X(545), Y(1142), Z(811)] })), [-0.0135, -0.004, 0.0335]), [0.25, 0.8, -0.2]);
  A('25', T(fondre(T(S.box(0.09, 0.005, 0.06, R, { r: 0.002 }), [X(530), Y(1262), Z(808)]), T(S.box(0.005, 0.06, 0.06, R, { r: 0.002 }), [X(537.5), Y(1267), Z(808)]), S.ring(0.013, 0.008, 0.008, R, { axis: 'x', seg: 18, pos: [X(538), Y(1268), Z(808)] }), vis([[X(526), Y(1262) + 0.003, Z(808)]], 0.0095, { len: 0.002 })), [0, 0, 0.0445]), [0.35, 0.5, -0.2]);
  // Réservoir hydraulique équipé, tôle du coffret électrique, garde des distributeurs de déplacement
  { const o = poser(api, 'P378', O380, null, opts); A('38', o, [0, 0.9, 0]); for (const [n, q] of Object.entries(prisesDe(o))) pr[`reservoir_${n}`] = q; }
  A('34', fondre(tole('x', conge([[-0.38, Y(1305)], [0.28, Y(1305)], [0.28, Y(1361), 0.02], [0.245, Y(1361), 0.02], [0.235, Y(1344)], [0.18, Y(1335)], [-0.28, Y(1335)], [-0.335, Y(1344)], [-0.345, Y(1361), 0.02], [-0.38, Y(1361), 0.02]], 0), X(403), 0.005, R, [[-0.36, Y(1314), 0.0055], [0.09, Y(1314), 0.0055], [-0.362, Y(1356), 0.007], [0.262, Y(1356), 0.007]]), tole('y', [[X(403), -0.38], [X(414), -0.38], [X(414), 0.28], [X(403), 0.28]], Y(1305) - 0.0055, 0.005, R)), [-0.35, 0.1, 0]);
  A('35', sousOuBoite(api, 'P372', [X(397), Y(1171), 0], null, opts, [0.3, 0.37, 0.96], [0, 0.2, 0]), [-0.1, 1.3, 0]);
  { const a = fondre(T(S.box(0.045, 0.05, 0.05, 'castAlu', { r: 0.004 }), [0, 0, 0]), S.nut(0.024, 0.01, 'zinc', { axis: 'x', pos: [-0.027, 0, 0] }), S.cyl(0.008, 0.022, 'steel', { axis: 'x', seg: 14, pos: [-0.04, 0, 0] }), S.lathe([[0, -0.066], [0.016, -0.066], [0.0175, -0.062], [0.0175, -0.05], [0.013, -0.046], [0, -0.046]], 'black', { axis: 'x', seg: 22 }), T(S.box(0.007, 0.05, 0.012, 'black', { r: 0.003 }), [-0.068, 0, 0], [0.5, 0, 0])); A('11', T(a, [X(379), Y(1120), 0.095]), [-0.35, 1.3, 0]); }
  // Blocs hydrauliques posés sur la tôle de dessus
  { const o = poser(api, 'P346', [X(823), yd, Z(806)], null, opts); A('20', o, [0, 0.75, 0]); for (const [n, q] of Object.entries(prisesDe(o))) pr[`pression_${n}`] = { ...q, male: true }; }
  { const o = poser(api, 'P376', [X(789.5), yd, Z(860)], null, opts); A('37', o, [0, 0.75, 0]); for (const [n, q] of Object.entries(prisesDe(o))) pr[`retour_${n}`] = { ...q, male: true }; }
  { const o = poser(api, 'P350', O350, null, opts); A('27', o, [-0.1, 0.4, 0.7]); for (const [n, q] of Object.entries(prisesDe(o))) pr[`filtres_${n}`] = { ...q, male: true }; }
  // Graissage : réservoir, sa commande d'air, le détecteur de niveau
  const Og = [X(344.5), Y(1367), Z(960)];
  { const o = poser(api, 'P368', Og, null, opts); A('33', o, [-0.4, 0, 0.6]); for (const [n, q] of Object.entries(prisesDe(o))) pr[`pompe_graisse_${n}`] = { ...q, male: true }; }
  { const o = poser(api, 'P360', O360, null, opts); A('29', o, [-0.4, 0.4, 0.6]); for (const [n, q] of Object.entries(prisesDe(o))) pr[`air_graisse_${n}`] = { ...q, male: true }; }
  A('12', poser(api, 'P342', [Og[0] + 0.206, Og[1] + 0.07, Og[2] - 0.09], null, opts), [-0.1, 0, 0.6]);
  // Passerelle, caillebotis, chaîne
  A('16', fondre(passerelle(e), caillebotis()), [-0.7, 0, 0]);
  A('24', poser(api, 'P348', [X(299), Y(1188), Z(923)], null, opts), [-0.95, 0, 0]);
  { const o = poser(api, 'P388', [X(962), Y(1283), Z(965)], null, opts); A('46', o, [0.1, 0.75, 0.3]); for (const [n, q] of Object.entries(prisesDe(o))) pr[`cloison_${n}`] = { ...q, male: true }; }
  // Organes d'autres familles
  A('28', sousOuBoite(api, 'P358', [X(566), 0.74, 0], null, opts, [0.05, 0.05, 0.15], [0, 0.025, 0]), [0, 0.5, 0]);
  A('41', sousOuBoite(api, 'P386', [X(566), 0.74, 0.2], null, opts, [0.05, 0.05, 0.1], [0, 0.025, 0]), [0, 0.5, 0.1]);
  A('30', sousOuBoite(api, 'P362', [X(597), 0.36, 0.47], null, opts, [0.13, 0.12, 0.08], [0, 0, -0.04]), [0, 0.6, 0.15]);
  A('31', sousOuBoite(api, 'P364', [X(597), 0.36, -0.47], null, opts, [0.13, 0.12, 0.08], [0, 0, 0.04]), [0, 0.6, -0.15]);
  A('32', sousOuBoite(api, 'P366', [X(342), Y(1384), Z(729)], null, opts, [0.35, 0.12, 0.12], [0, 0.06, 0]), [-0.4, 0, -0.5]);
  A('36', sousOuBoite(api, 'P374', [X(348), Y(1330), Z(748)], null, opts, [0.09, 0.14, 0.09], [0, 0, 0.045]), [-0.6, 0.4, 0]);
  A('40', sousOuBoite(api, 'P382', [X(389), 1.32, -0.66], null, opts, [0.21, 0.255, 0.115], [0, 0, -0.058]), [-0.2, 0.2, -0.5]);
  return { view: { dir: [-1, 0.7, -0.75], prises: pr, anchors: REP } };
};
