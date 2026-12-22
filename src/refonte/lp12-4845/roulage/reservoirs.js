// Réservoirs hydrauliques : 628-2444 (boucle fermée, avec caisson latéral et couvercle rond ; P143, P145) et 628-3848
// (boucle ouverte ; P155, P157), filtre de retour 216-0223 (P159). Contours relevés sur les vues cotées des pages 120 et 132.
import { G, T, P, C, tz, tx, ty, conge, fondre, repete, geoDe, m4, visDir, soud as soudure, texte, imprime, tuyau, hss, PI, rad, sous } from '../commun.js';
import { P145 as Q, P157 as W } from './prises.js';
import { S, allege, cordonFin, bossage, bouchon, tour } from './pieces.js';

const soud = cordonFin(soudure);
/** Anneau de profil rectangulaire autour d'un contour (x, z) : paroi verticale d'épaisseur t. */
function paroi(pts, y0, y1, t, mat, saufs = []) {
  return pts.map((a, i) => {
    if (saufs.includes(i)) return null;
    const b = pts[(i + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return T(S.box(L, y1 - y0, t, mat), [(a[0] + b[0]) / 2, (y0 + y1) / 2, (a[1] + b[1]) / 2], [0, -Math.atan2(b[1] - a[1], b[0] - a[0]), 0]);
  }).filter(Boolean);
}
const cordon = (pts, y, e = 0.007) => soud([...pts, pts[0]].map(([x, z]) => [x, y, z]), e);
/** Cordon debout dans l'angle de deux parois. */
const debout = ([x, z], y0, y1, e = 0.007) => soud([[x, y0, z], [x, y1, z]], e);
const oblong = (x0, x1, y0, y1, n = 10) => { const r = (y1 - y0) / 2, c = (y0 + y1) / 2, o = []; for (let i = 0; i <= n; i++) { const a = -PI / 2 + (PI * i) / n; o.push([x1 - r + r * Math.cos(a), c + r * Math.sin(a)]); } for (let i = 0; i <= n; i++) { const a = PI / 2 + (PI * i) / n; o.push([x0 + r + r * Math.cos(a), c + r * Math.sin(a)]); } return o; };
const rect = (x0, x1, y0, y1, r) => conge([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], r, 4);
/** Boulons, rondelles et écrous de fixation d'un réservoir : [x, y], tôles serrées entre zt (tête) et ze (écrou). */
function fixations(api, pts, zt, ze) {
  const s = Math.sign(ze - zt), R = (z) => (z > 0 ? 1 : -1), b = geoDe(S.bolt(0.0127, 0.057, 'zinc')), r = geoDe(S.ring(0.013, 0.0068, 0.0028, 'zinc', { seg: 18 })), e = geoDe(S.nut(0.019, 0.011, 'zinc'));
  const q = [-R(s) * PI / 2, 0, 0], m = (dz) => pts.map(([x, y]) => m4([x, y, dz], q));
  repete(api, '4', r, 'zinc', [...m(zt - s * 0.0014), ...m(ze + s * 0.0014)], (i) => [0, 0, -s * (i < pts.length ? 0.12 : -0.1)]);
  repete(api, '2', b, 'zinc', m(zt - s * 0.0028), [0, 0, -s * 0.18]);
  repete(api, '3', e, 'zinc', m(ze + s * 0.0086), [0, 0, s * 0.15]);
}

// ---------------------------------------------------------------- réservoir 628-2444
const PONT = [[-0.365, 0.262], [-0.4, -0.1], [-0.392, -0.158], [-0.0065, -0.226], [0.05, -0.196], [0.357, 0.034], [0.391, 0.262]];
const CORPS = [[-0.362, 0.228], [-0.09, 0.228], [0.345, 0.111], [0.334, 0.046], [0.044, -0.172], [-0.002, -0.198], [-0.002, 0.05], [-0.362, 0.05]];
const YP = 0.667;
const FAC = { c: [0.189, 0.345, -0.063], a: Math.atan2(0.8, 0.597) }; // centre du couvercle rond, angle de sa normale
function caisson() {
  const R = C.rouge, plaque = conge([[-0.4, -0.02], [0.345, -0.02, 0.004], [0.4, 0.008, 0.004], [0.4, 0.2085, 0.012], [-0.3346, 0.2085, 0.012], [-0.3346, 0.385, 0.012], [0.4, 0.385, 0.012], [0.4, 0.82, 0.022], [-0.4, 0.82, 0.022]], 0.02, 4);
  const encoche = [[-0.383, 0.78], [-0.383, 0.7], [0.383, 0.78], [0.383, 0.7], [-0.3, -0.003], [-0.2, -0.003], [0.2, -0.003], [0.3, -0.003]].map(([x, y]) => [x, y, 0.0072]);
  const pont = conge([[-0.365, 0.262, 0], [-0.4, -0.1, 0.05], [-0.392, -0.158, 0.03], [-0.0065, -0.226, 0.03], [0.05, -0.196, 0.02], [0.357, 0.034, 0.03], [0.391, 0.262, 0]], 0.02, 4);
  const goussetZ = [[0.262, YP], [0.262, 0.8], [0.225, 0.805], [0.034, 0.69], [0.034, YP]];
  const o = [
    tz(plaque, 0.015, R, { z: 0.2735, trous: [...encoche, oblong(-0.263, 0.212, 0.049, 0.167), rect(-0.303, 0.071, 0.655, 0.769, 0.016), ...[[0.212, 0.7445], [0.249, 0.7445], [0.212, 0.7067], [0.249, 0.7067]].map(([x, y]) => [x, y, 0.0085])] }),
    ty(pont, 0.012, R, { y: YP - 0.006, trous: [[0.189, 0.045, 0.016], [-0.34, -0.09, 0.014]] }), ty(conge(PONT, 0.02, 3), 0.012, R, { y: 0.03 }),
    ...paroi(CORPS, 0.036, YP - 0.012, 0.007, R),
    // Montants du caisson ouvert vers l'extérieur et vers l'arrière.
    T(S.box(0.012, YP - 0.05, 0.05, R, { r: 0.002 }), [-0.388, (YP + 0.024) / 2, -0.13]), T(S.box(0.05, YP - 0.05, 0.012, R, { r: 0.002 }), [-0.363, (YP + 0.024) / 2, -0.154], [0, 0.17, 0]),
    // Goussets du dessus, percés d'un trou d'élingage.
    ...[-0.35, 0.3].map((x) => tx(goussetZ, 0.01, R, { x, trous: [[0.168, 0.728, 0.036]] })),
    // Porte inclinée du caisson : cadre, tôle à languette, charnières et loquet.
    ...[[-0.324, 0.093]].flatMap(([a, b]) => [tx([[0.2, YP], [0.2, 0.772], [-0.13, 0.716], [-0.13, YP]], 0.006, R, { x: a + 0.01 }), tx([[0.2, YP], [0.2, 0.772], [-0.13, 0.716], [-0.13, YP]], 0.006, R, { x: b - 0.01 }), T(S.box(b - a - 0.02, 0.05, 0.006, R), [(a + b) / 2, 0.692, -0.13])]),
    P(ty(conge([[-0.324, 0.215], [0.093, 0.215], [0.093, -0.14], [-0.067, -0.14], [-0.067, -0.172], [-0.163, -0.172], [-0.163, -0.14], [-0.324, -0.14]], 0.014, 3), 0.006, R), [0, 0.746, 0], [rad(-9.6), 0, 0]),
    ...[-0.235, 0.01].map((x) => T(S.cyl(0.0085, 0.09, 'darkSteel', { axis: 'x', seg: 12 }), [x, 0.789, 0.232])),
    T(S.cyl(0.017, 0.006, 'zinc'), [-0.31, 0.732, -0.06], [rad(-9.6), 0, 0]), T(S.box(0.05, 0.006, 0.008, 'zinc'), [-0.31, 0.739, -0.06], [rad(-9.6), 0.3, 0]),
    // Goulot libre du pont, embase du reniflard.
    T(S.ring(0.019, 0.0135, 0.026, R, { seg: 20 }), [-0.34, YP + 0.012, -0.09]), T(S.ring(0.026, 0.0165, 0.02, R, { seg: 24 }), [0.189, YP + 0.01, 0.045]),
    // Bride ronde du trou de visite.
    P(T(S.ring(0.183, 0.155, 0.012, R, { axis: 'z', seg: 56 }), [0, 0, 0.004]), FAC.c, [0, FAC.a + PI / 2 - PI / 2 + PI / 2, 0]),
    // Patte à deux trous dans la lumière du haut (page 120).
    tz(rect(-0.135, -0.097, 0.688, 0.772, 0.004), 0.006, R, { z: 0.262, trous: [[-0.116, 0.757, 0.0085], [-0.116, 0.705, 0.0085]] }),
    cordon(CORPS.slice(0, 7).concat([CORPS[7]]), 0.037), cordon(CORPS, YP - 0.013), ...[2, 3, 4, 5].map((i) => debout(CORPS[i], 0.04, YP - 0.016)), soud([[-0.36, YP, 0.265], [0.385, YP, 0.265]], 0.008),
  ];
  for (const q of Object.values(Q)) o.push(bossage(q, q === Q.aspiration ? 0.034 : [Q.R1, Q.R2].includes(q) ? 0.021 : [Q.r1, Q.r2, Q.r3].includes(q) ? 0.0095 : 0.0145, q === Q.aspiration ? 0.074 : 0.045, R));
  return fondre(...o);
}
const poseFac = (o, h = 0) => T(G(o), [FAC.c[0] + 0.597 * h, FAC.c[1], FAC.c[2] - 0.8 * h], [0, PI / 2 + Math.atan2(0.8, 0.597), 0]);
/** Reniflard à cartouche : col, corps lisse à dôme. */
const reniflard = (r, h, m = 'black') => fondre(tour([[0, 0], [0.019, 0], [0.019, 0.03], [r * 0.5, 0.032], [r * 0.52, 0.044], [r * 0.93, 0.046], [r, 0.052], [r, h - r * 0.32], [r * 0.95, h - r * 0.14], [r * 0.8, h - 0.004], [r * 0.6, h], [0, h]], m, { seg: 36 }), T(S.nut(0.036, 0.016, 'zinc'), [0, 0.014, 0]));
const indicateur = (h = 0.17) => fondre(S.box(0.036, h, 0.012, 'steel', { r: 0.004 }), T(S.box(0.02, h * 0.66, 0.012, 'white', { r: 0.004 }), [0, 0, 0.004]), T(S.box(0.008, h * 0.6, 0.004, 'yellow', { r: 0.001 }), [0, 0, 0.0105]), ...[-1, 1].map((s) => P(S.nut(0.016, 0.007, 'zinc', { axis: 'z' }), [0, s * h * 0.42, 0.0095])));
function P145(api) {
  api.part('1', caisson(), [0, 0, 0]);
  const rond = [[0, 0.03], [0.02, 0.0298], [0.09, 0.024], [0.14, 0.013], [0.158, 0.005], [0.168, 0.003], [0.176, 0.003], [0.176, 0], [0.155, 0], [0, 0.026]];
  api.part('3', poseFac(G(tour(rond, C.rouge, { axis: 'z', seg: 56 }), T(S.torus(0.172, 0.0035, 'rubber', { axis: 'z' }), [0, 0, 0.001])), 0.012), [0.24, 0, -0.32]);
  api.part('8', poseFac(G(S.bolt(0.0159, 0.057, 'zinc', { axis: 'z', washer: true })), 0.042), [0.3, 0, -0.4]);
  api.part('4', poseFac(fondre(T(S.box(0.034, 0.32, 0.01, 'steel', { r: 0.002 }), [0, 0, -0.03]), T(S.nut(0.03, 0.018, 'steel', { axis: 'z' }), [0, 0, -0.017]))), [0.1, 0, -0.13]);
  for (const s of [-1, 1]) {
    api.part('7', poseFac(T(S.ring(0.0087, 0.0043, 0.0018, 'zinc', { axis: 'z', seg: 16 }), [0, s * 0.13, -0.024])), [0.13, 0, -0.17]);
    api.part('5', poseFac(T(G(S.bolt(0.0079, 0.038, 'zinc', { axis: 'z' })), [0, s * 0.13, -0.0231])), [0.16, 0, -0.21]);
    api.part('6', poseFac(T(S.nut(0.0127, 0.008, 'zinc', { axis: 'z' }), [0, s * 0.13, -0.039])), [0.05, 0, -0.07]);
  }
  api.part('2', T(indicateur(), [0.332, 0.553, 0.022], [0, PI / 2 + Math.atan2(0.8, 0.597), 0]), [0.14, 0, -0.18]);
  // Crépine d'aspiration : raccord six-pans dans le bossage, tamis dans le réservoir.
  api.part('9', fondre(T(S.nut(0.076, 0.012, 'zinc', { axis: 'z' }), [Q.aspiration.p.x, Q.aspiration.p.y, 0.297]), T(S.ring(0.029, 0.0215, 0.02, 'zinc', { axis: 'z' }), [Q.aspiration.p.x, Q.aspiration.p.y, 0.292]), T(S.cyl(0.026, 0.14, 'steel', { axis: 'z' }), [Q.aspiration.p.x, Q.aspiration.p.y, 0.155])), [0, 0, 0.16]);
  api.part('10', T(reniflard(0.061, 0.185, 'lightGrey'), [0.189, YP + 0.006, 0.045]), [0, 0.18, 0]);
  return { view: { dir: [0.75, 0.42, -0.95] } };
}

// ---------------------------------------------------------------- réservoir 628-3848
const K = 0.00188, u0 = [857, 743], e = [0.988, -0.1552];
/** Point de la vue de dessus (pixels de la page 132) vers (x, z). */
const vd = (px, py) => { const a = px - u0[0], b = py - u0[1]; return [0.38 - (a * e[0] + b * e[1]) * K, -0.18 + (a * e[1] - b * e[0]) * K]; };
/** Point de la vue de face vers (x, y). */
const vf = (px, py) => [-(px - 525.5) * K, (846 - py) * 0.001958 - 0.03];
const CORPS2 = [[912, 716], [1238, 665], [1240, 505], [1035, 505], [912, 612]].map((p) => vd(...p));
const Y2 = 0.61;
function cuve() {
  const R = C.rouge;
  const cadre = conge([[324, 446, 0.02], [727, 446, 0.02], [727, 852, 0.012], [348, 852, 0.004], [324, 838, 0.004], [324, 773, 0.02], [412, 773, 0.02], [426, 821, 0.03], [695, 821, 0.004], [695, 471, 0.05], [416, 471, 0.03], [416, 531, 0.015], [324, 531, 0.02]].map(([a, b, r]) => [...vf(a, b), r]), 0.02, 5);
  const trous = [[-0.345, 0.65], [-0.345, 0.72], [0.345, 0.65], [0.345, 0.72], [-0.33, -0.03], [-0.25, -0.03], [0.25, -0.03], [0.33, -0.03]].map(([x, y]) => [x, y, 0.0072]);
  const dessus = conge([[857, 738], [856, 700, 0.03], [872, 640, 0.05], [903, 602, 0.02], [1030, 489, 0.03], [1257, 489, 0.03], [1257, 676]].map(([a, b, r]) => [...vd(a, b), r || 0]), 0, 5);
  const oeil = vd(906, 692);
  const gous = (x) => tx([[-0.18, Y2], [-0.18, 0.745], [-0.15, 0.745], [0.05, 0.64], [0.05, Y2]], 0.01, R, { x, trous: [[-0.09, 0.665, 0.03]] });
  const [f1, f2] = [vd(1147, 580), vd(1009, 587)];
  const o = [
    tz(cadre, 0.014, R, { z: -0.187, trous }),
    ty(dessus, 0.011, R, { y: Y2 - 0.0055, trous: [[...oeil, 0.036], [-0.17, 0.052, 0.082]] }), ty(dessus, 0.01, R, { y: 0.008, trous: [[...oeil, 0.036]] }),
    ...paroi(CORPS2, 0.013, Y2 - 0.011, 0.007, R), cordon(CORPS2, 0.015), cordon(CORPS2, Y2 - 0.013), ...CORPS2.map((q) => debout(q, 0.018, Y2 - 0.016)), gous(-0.33), gous(0.268),
    soud([[-0.37, Y2, -0.179], [0.37, Y2, -0.179]], 0.007),
    T(S.ring(0.113, 0.083, 0.012, R, { seg: 48 }), [-0.17, Y2 + 0.006, 0.052]),
    // Collerette du trou d'homme, sous le joint.
    ty(contourCouvercle(0.0), 0.0105, R, { y: Y2 + 0.0055, trous: [conge(contourCouvercle(-0.032), 0, 2)] }),
  ];
  for (const k of ['a1', 'a2', 'a3', 'a4']) o.push(bossage(W[k], 0.013, 0.03, R));
  o.push(bossage(W.vidange, 0.028, 0.03, R));
  // Voyants et bossages de la face oblique (page 132 : colonne de six, les deux du haut portent les voyants).
  for (const p of COLONNE) o.push(bossage(p, 0.0135, 0.02, R));
  return fondre(...o);
}
/** Contour du couvercle (x, z), décalé de k vers l'extérieur. */
function contourCouvercle(k) {
  const p = [[985, 513], [1052, 513], [1070, 533], [1070, 683], [1052, 697], [975, 704], [956, 690], [943, 625], [943, 590], [955, 560]].map(([a, b]) => vd(a, b));
  const c = p.reduce((s, q) => [s[0] + q[0] / p.length, s[1] + q[1] / p.length], [0, 0]);
  return conge(p.map(([x, z]) => { const l = Math.hypot(x - c[0], z - c[1]); return [x + ((x - c[0]) / l) * k, z + ((z - c[1]) / l) * k]; }), 0.02, 4);
}
export const COLONNE = (() => { // face oblique entre l'avant et le côté extérieur
  const [a, b] = [CORPS2[4], CORPS2[0]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [Math.abs((b[1] - a[1]) / L), 0, 0], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.03];
  n[2] = -((b[0] - a[0]) / L) * Math.sign(b[1] - a[1]) * -1;
  return [568, 630, 690, 726, 763, 800].map((py) => ({ p: { x: m[0] + n[0] * 0.018, y: vf(0, py)[1], z: m[1] + n[2] * 0.018 }, d: { x: n[0], y: 0, z: n[2] } })).map((q) => ({ p: [q.p.x, q.p.y, q.p.z], d: [q.d.x, 0, q.d.z] }));
})();
const VIS13 = [[1033, 520], [1061, 543], [1061, 581], [1061, 617], [1061, 654], [1027, 692], [991, 696], [958, 674], [953, 637], [952, 601], [958, 578], [977, 551], [1003, 524]].map((p) => vd(...p));
function P157(api, o = {}) {
  const f = vd(1009, 587), r = vd(973, 656), s = [W.aspiration.p.x, W.aspiration.p.z], yc = Y2 + 0.011;
  api.part('1', cuve(), [0, 0, 0]);
  api.part('3', G(ty(contourCouvercle(0), 0.003, 'rubber', { y: yc + 0.0015, trous: [conge(contourCouvercle(-0.032), 0, 2)] })), [0, 0.08, 0]);
  const yt = yc + 0.003 + 0.011;
  api.part('2', fondre(ty(contourCouvercle(0), 0.011, C.rouge, { y: yt - 0.0055, trous: VIS13.map(([x, z]) => [x, z, 0.0052]) }),
    // Canne d'aspiration : tube et embase carrée à quatre trous pour la bride 2 po.
    T(S.cyl(0.034, 0.09, C.rouge), [s[0], yt + 0.04, s[1]]), T(S.cyl(0.033, 0.5, 'steel'), [s[0], yt - 0.26, s[1]]), T(S.box(0.095, 0.045, 0.095, C.rouge, { r: 0.004 }), [s[0], W.aspiration.p.y - 0.0228, s[1]]), T(S.cyl(0.025, 0.001, 'black'), [s[0], W.aspiration.p.y - 0.0002, s[1]]),
    ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => T(S.cyl(0.0055, 0.001, 'black', { seg: 14 }), [s[0] + a * 0.0214, W.aspiration.p.y - 0.0002, s[1] + b * 0.0389])), T(S.ring(0.055, 0.032, 0.014, C.rouge), [f[0], yt + 0.007, f[1]])), [0, 0.16, 0]);
  api.part('4', T(G(sous(api, 'P159', undefined, null, o)), [-0.17, Y2 + 0.012, 0.052], [0, -PI / 2, 0]), [0, 0.3, 0]);
  const v = geoDe(S.bolt(0.0095, 0.03, 'zinc')), ro = geoDe(S.ring(0.009, 0.005, 0.002, 'zinc', { seg: 14 })), v5 = geoDe(S.bolt(0.0079, 0.019, 'zinc')), ro5 = geoDe(S.ring(0.007, 0.0042, 0.0016, 'zinc', { seg: 14 }));
  const q4 = [0, 1, 2, 3].map((i) => { const a = PI / 4 + (i * PI) / 2; return [-0.17 + 0.092 * Math.cos(a), 0.052 + 0.092 * Math.sin(a)]; });
  repete(api, '10', ro, 'zinc', q4.map(([x, z]) => m4([x, Y2 + 0.025, z])), [0, 0.22, 0]);
  repete(api, '9', v, 'zinc', q4.map(([x, z]) => m4([x, Y2 + 0.026, z])), [0, 0.27, 0]);
  const q5 = [0, 1, 2, 3].map((i) => { const a = PI / 4 + (i * PI) / 2; return [f[0] + 0.047 * Math.cos(a), f[1] + 0.047 * Math.sin(a)]; }), yf = yt + 0.014;
  api.part('17', G(T(S.torus(0.036, 0.0022, 'rubber'), [f[0], yf + 0.0006, f[1]])), [0, 0.2, 0]);
  api.part('6', fondre(T(S.ring(0.053, 0.034, 0.006, 'zinc'), [f[0], yf + 0.004, f[1]]), T(S.shell(0.0385, 0.036, 0.04, 'zinc'), [f[0], yf + 0.026, f[1]]), T(S.shell(0.0305, 0.029, 0.22, 'steel'), [f[0], yf - 0.105, f[1]]), ...[0.02, 0.06, 0.1, 0.14, 0.18].map((d) => T(S.ring(0.0312, 0.03, 0.003, 'darkSteel'), [f[0], yf - d - 0.03, f[1]]))), [0, 0.28, 0]);
  repete(api, '12', ro5, 'zinc', q5.map(([x, z]) => m4([x, yf + 0.0078, z])), [0, 0.34, 0]);
  repete(api, '11', v5, 'zinc', q5.map(([x, z]) => m4([x, yf + 0.0086, z])), [0, 0.38, 0]);
  api.part('5', T(fondre(tour([[0, 0], [0.042, 0], [0.0445, 0.003], [0.0445, 0.017], [0.041, 0.021], [0, 0.021]], 'zinc', { seg: 36 }), S.tube([[-0.034, 0.019, 0], [-0.036, 0.034, 0], [-0.024, 0.045, 0], [0, 0.047, 0], [0.024, 0.045, 0], [0.036, 0.034, 0], [0.034, 0.019, 0]], 0.0055, 'zinc', { seg: 24, radial: 10 })), [f[0], yf + 0.044, f[1]], [0, 0.4, 0]), [0, 0.36, 0]);
  api.part('16', fondre(P(S.nut(0.015, 0.008, 'zinc', { axis: 'z' }), [f[0], yf + 0.028, f[1] + 0.041])), [0, 0.28, 0.08]);
  api.part('7', T(reniflard(0.043, 0.145, 'black'), [r[0], yt, r[1]]), [0, 0.28, 0]);
  for (const p of COLONNE.slice(0, 2)) api.part('8', fondre(visualiseur(p)), [p.d[0] * 0.12, 0, p.d[2] * 0.12]);
  // Bouchons des quatre bossages libres : dans la machine, ce sont les repères 54 et 76 de P083.
  if (!o.machine && !o.nu) api.add(fondre(...COLONNE.slice(2).map((p) => bouchon({ p: vec(p.p), d: vec(p.d) }, 0.0135))));
  const e2 = geoDe(S.nut(0.0143, 0.009, 'zinc'));
  repete(api, '15', ro, 'zinc', [...VIS13.map(([x, z]) => m4([x, yt + 0.001, z])), ...VIS13.map(([x, z]) => m4([x, Y2 - 0.012, z]))], (i) => [0, i < 13 ? 0.22 : -0.06, 0]);
  repete(api, '13', geoDe(S.bolt(0.0095, 0.052, 'zinc')), 'zinc', VIS13.map(([x, z]) => m4([x, yt + 0.002, z])), [0, 0.3, 0]);
  repete(api, '14', e2, 'zinc', VIS13.map(([x, z]) => m4([x, Y2 - 0.0175, z])), [0, -0.12, 0]);
  return { view: { dir: [0.85, 0.55, -1] } };
}
const vec = (p) => ({ x: p[0], y: p[1], z: p[2], isVector3: true, clone() { return V3(p); }, toArray() { return p; } });
import * as THREE from 'three';
const V3 = (p) => new THREE.Vector3(...p);
/** Voyant de niveau : écrou de laiton et lentille. */
function visualiseur(p) {
  const o = G(T(S.nut(0.034, 0.011, 'brass'), [0, 0.0055, 0]), T(tour([[0, 0.014], [0.0105, 0.014], [0.0125, 0.012], [0.0125, 0.01], [0, 0.01]], 'white', { seg: 20 }), [0, 0, 0]), T(S.cyl(0.0045, 0.0008, 'red', { seg: 12 }), [0, 0.0146, 0]));
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), V3(p.d)); o.position.set(...p.p); return o;
}

/** Filtre de retour (page 134) : tête à couvercle boulonné, cuve plongeante, tube coupé en biais, manomètre. */
function P159(api, o = {}) {
  const N = C.grisFonce, bord = (n, R) => Array.from({ length: n }, (_, i) => { const a = PI / 4 + (i * 2 * PI) / n; return [R * Math.cos(a), R * Math.sin(a)]; });
  api.part('1', fondre(
    tour([[0.066, 0], [0.066, -0.164], [0.063, -0.17], [0.03, -0.17], [0.03, -0.188], [0.026, -0.188], [0.026, -0.166], [0.0625, -0.166], [0.0625, 0], [0.066, 0]], 'darkSteel', { seg: 40 }),
    tour([[0.062, 0], [0.102, 0], [0.102, 0.008], [0.082, 0.01], [0.079, 0.014], [0.079, 0.05], [0.084, 0.053], [0.086, 0.056], [0.086, 0.066], [0.062, 0.066], [0.062, 0]], N, { seg: 48 }),
    tour([[0, 0.066], [0.086, 0.066], [0.086, 0.076], [0.083, 0.079], [0.05, 0.081], [0.046, 0.086], [0.014, 0.088], [0, 0.088]], N, { seg: 48 }),
    ...bord(6, 0.0795).map(([x, z]) => T(S.cyl(0.0095, 0.05, N, { seg: 12 }), [x * 0.99, 0.034, z * 0.99])), S.boltSet(bord(6, 0.0765).map(([x, z]) => [x, 0.0785, z]), 0.008, 0.02, 'zinc'),
    // Orifice de retour : embase vers le cadre (z local -X après la pose).
    T(tour([[0.0155, 0], [0.0265, 0], [0.028, 0.0015], [0.028, 0.05], [0, 0.05], [0, 0.02], [0.0155, 0.02], [0.0155, 0]], N, { axis: 'x', seg: 28 }), [-0.114, 0.034, 0]),
  ), [0, 0, 0]);
  api.part('4', T(fondre(S.gear(0.046, 0.056, 40, 0.13, 'cream', { axis: 'y', hole: 0.022 }), T(S.ring(0.057, 0.02, 0.006, 'steel'), [0, 0.068, 0]), T(S.ring(0.057, 0.02, 0.006, 'steel'), [0, -0.068, 0])), [0, -0.088, 0]), [0, 0.32, 0]);
  const g = []; for (let i = 0; i <= 28; i++) { const a = (i * 2 * PI) / 28; g.push([0.0325 * Math.cos(a), 0.0325 * Math.sin(a)]); }
  // Tube coupé en biais : l'extrusion est cisaillée au bas.
  const tube = S.shell(0.0325, 0.0298, 0.16, 'steel', { seg: 36 }), pos = tube.isMesh ? tube : tube.children[0];
  pos.traverse?.((m) => { if (!m.isMesh) return; m.geometry = m.geometry.clone(); const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, p.getY(i) - 0.0305 + (p.getX(i) / 0.0325) * 0.0305); m.geometry.computeVertexNormals(); });
  api.part('2', T(G(tube), [0, -0.254, 0]), [0, -0.12, 0]);
  api.part('3', G(T(S.ring(0.0345, 0.0326, 0.013, 'steel', { seg: 36 }), [0, -0.197, 0]), T(S.nut(0.009, 0.014, 'steel', { axis: 'x' }), [0.037, -0.197, 0.006]), T(S.box(0.016, 0.013, 0.012, 'steel', { r: 0.002 }), [0.036, -0.197, -0.004])), [0, -0.05, 0]);
  api.part('5', T(G(P(S.gauge(0.024), [0, 0.034, 0], [0, 0, 0]), T(S.cyl(0.0055, 0.02, 'brass', { seg: 12 }), [0, 0.006, 0]), T(S.nut(0.013, 0.007, 'brass'), [0, 0.004, 0])), [0, 0.09, 0], [0, -PI / 2, 0]), [0, 0.12, 0]);
  return { view: { dir: [0.7, 0.35, 1] } };
}

/** Plaque latérale du cadre moteur au droit du réservoir 628-3848 (pièce de référence, page 130). */
function cadreMoteur() {
  const R = C.rouge, cote = conge([[-2.3, 0.385], [-2.3, 1.0, 0.03], [-1.13, 1.0], [-1.13, 1.215, 0.02], [-0.37, 1.215, 0.02], [-0.37, 0.39], [-1.16, 0.39], [-1.28, 0.83, 0.04], [-1.94, 0.83, 0.02], [-1.94, 0.55, 0.05], [-1.99, 0.385]], 0.006, 4);
  const lum = conge([[-1.02, 0.56], [-0.48, 0.56], [-0.48, 0.94], [-1.02, 0.94]], 0.05, 4), bas = oblong(-1.0, -0.55, 0.43, 0.52), haut = conge([[-0.99, 1.02], [-0.46, 1.02], [-0.46, 1.17], [-0.99, 1.17]], 0.03, 4);
  const nez = [[-0.02, -0.3], [0.08, -0.206], [0.08, 0.206], [-0.02, 0.3]];   // nez des deux chapes, plein autour du pivot (chapes de chassis/arriere.js)
  const o = [];
  for (const s of [-1, 1]) o.push(tz(cote, 0.012, R, { z: s * 0.42, trous: [lum, bas, haut] }));
  o.push(ty(conge([[-2.3, -0.414], [-0.37, -0.414], ...nez, [-0.37, 0.414], [-2.3, 0.414]], 0.03, 3), 0.012, R, { y: 0.994, trous: [conge([[-2.1, -0.27], [-0.97, -0.27], [-0.97, 0.27], [-2.1, 0.27]], 0.02, 3), conge([[-0.84, -0.25], [-0.59, -0.25], [-0.59, 0.25], [-0.84, 0.25]], 0.03, 3), [0, 0, 0.045]] }));
  o.push(ty(conge([[-1.16, -0.414], [-0.37, -0.414], ...nez, [-0.37, 0.414], [-1.16, 0.414]], 0.03, 3), 0.012, R, { y: 0.392, trous: [[0, 0, 0.045]] }));
  o.push(tx(conge([[-0.36, 0.392], [0.36, 0.392], [0.36, 0.994], [-0.36, 0.994]], 0.01, 2), 0.025, R, { x: -0.345, trous: [rect(-0.12, 0.12, 0.53, 0.87, 0.04), rect(-0.33, -0.2, 0.66, 0.92, 0.03), rect(0.2, 0.33, 0.66, 0.92, 0.03)] }));
  o.push(tx(conge([[-0.42, 0.385], [0.42, 0.385], [0.42, 1.0], [-0.42, 1.0]], 0.01, 2), 0.02, R, { x: -2.29, trous: [rect(-0.3, 0.3, 0.5, 0.9, 0.05)] }));
  return fondre(...o);
}
const BOULONS = { P143: [[-1.133, 1.14], [-1.133, 1.06], [-0.367, 1.14], [-0.367, 1.06], [-1.05, 0.357], [-0.95, 0.357], [-0.55, 0.357], [-0.45, 0.357]], P155: [[-1.095, 1.1], [-1.095, 1.17], [-0.405, 1.1], [-0.405, 1.17], [-1.08, 0.42], [-1.0, 0.42], [-0.5, 0.42], [-0.42, 0.42]] };
/** machine : true — formes allégées, et sans le cadre (REF 5) que dessine le châssis, pour la machine entière. */
const enVue = (f) => (api, o = {}) => allege(!!o.machine, () => f(api, o));
export default {
  P145: enVue(P145), P157: enVue(P157), P159: enVue(P159),
  P143: enVue((api, o) => {
    api.part('1', T(G(sous(api, 'P145', undefined, null, o)), [-0.75, 0.36, -0.707]), [0, 0, -0.35]);
    fixations(api, BOULONS.P143, -0.442, -0.414);
    return { view: { dir: [0.9, 0.5, 0.9] } };
  }),
  P155: enVue((api, o) => {
    api.part('1', T(G(sous(api, 'P157', undefined, null, o)), [-0.75, 0.45, 0.622]), [0, 0, 0.35]);
    fixations(api, BOULONS.P155, 0.442, 0.414);
    if (!o.machine) api.part('5', cadreMoteur(), [0, 0, -0.2]);
    return { view: { dir: [0.9, 0.5, 1] } };
  }),
};
