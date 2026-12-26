// Glissière : cadre en travers de l'avant, deux arbres de 4 po le long de Z, chariot, actionneur, vérins. P168, P170 (deux machines), P180 (roues).
// Origine : milieu de l'arbre de pivot bas, celui que tiennent les paliers du châssis ; cadre dressé (pose de travail), chariot au milieu.
// Cotes : isométries P168 et P170 (arbre de 4 po = 396 px/m sur P170 roues, 334 px/m sur P168 TVK).
import { PO, PI, rad, conge, pliage, rr, poser, prisesDe } from '../outils.js';
import { F, ecr6, cube, S, G, T, V, THREE, bague, disque, cylE, tuyau, pr, droit, coude90, geoVis, geoRond, geoEcrou, poses, arcs, axeX, memo, M, tz, tx, ty, bloc, hss, soud } from './commun.js';
import { soudTube } from '../outils.js';
import { bascule } from './verins.js';
import { XC } from './actionneur.js';

const R = M.rouge, RA = 2 * PO, HW = 0.889, HB = 0.3555; // rayon des arbres, demi-largeur, demi-entraxe des arbres
export const TVK = { a: 0.351, b: 0.295, laser: [0.351 - 0.135, 0.295 + 0.3555 - 0.01], lug: [-0.019, 0.347], pied: [-1.163, -0.612], zv: 0.325 };
export const STD = { a: 0.408, b: 0.517, laser: [0.408 - 0.138, 0.517 + 0.3555 - 0.005], lug: [0.008, 0.437], pied: [-1.285, -0.51], zv: 0.32 };
const DX = 0.236;                       // face du plateau de l'actionneur devant l'axe des arbres
const CX = 0.03, CY = HB + 0.185;      // axe des vérins de coulissement par rapport au milieu des arbres
const ZB = -0.86, ZT = 0.524;           // chape du pied, chape de la tige (chariot au milieu)

/** Montant : flanc de 5/8 po au contour donné, semelle avant de 5 po, bossages des arbres. */
function montant(s, c, flanc, trous, ep = 0.016) {
  const z = (a, b) => [s * a, s * b], o = [], { a, b } = c, y0 = b - 0.113, y1 = b + 2 * HB + 0.12;
  o.push(tz(flanc, ep, R, { z: s * (HW - 0.012 - ep / 2), trous: [arcs(a, b, 0.077, 314.5, 45.5, 24), arcs(a, b + 2 * HB, 0.077, 314.5, 45.5, 24), ...trous] })); // moyeux : perçages arrêtés à 1 mm du chant avant
  o.push(bloc(a + 0.04, a + 0.055, y0 + 0.01, y1 - 0.01, ...z(HW - 0.139, HW - 0.012), R, 0.0015));
  for (const y of [b, b + 2 * HB]) o.push(bague(0.078, RA + 0.0006, s > 0 ? 0.752 : -HW + 0.004, s > 0 ? HW - 0.004 : -0.752, R, 'z', [a, y, 0], 40), S.weldRing(0.079, 0.009, R, { axis: 'z', pos: [a, y, s * (HW - 0.012)] }));
  return o;
}
/** Chapes du pied des vérins de coulissement (côté -Z), dessus et dessous du cadre. */
function chapes(c, yt, yb) {
  const o = [];
  for (const [y, yp] of [[c.b + HB + CY, yt], [c.b + HB - CY, yb]]) for (const k of [1, -1]) {
    const u = Math.sign(yp - y);
    o.push(tx([...arcs(ZB, y, 0.036, u > 0 ? 180 : 0, u > 0 ? 0 : 180, 14).map(([a, b]) => (u > 0 ? [a, 2 * y - b] : [a, b])), [ZB + (u > 0 ? 0.036 : -0.036), yp], [ZB + (u > 0 ? -0.036 : 0.036), yp]], 0.016, R, { x: c.a + CX + k * 0.0245, trous: [[ZB, y, 0.0192]] }));
  }
  return o;
}
const bout = (p0, p1, w, h, o = {}) => hss(p0, p1, w, h, R, { t: 0.0095, creux: true, ...o });

/** Cadre de la TVK (repère 8). */
function cadreTVK(ens) {
  const c = TVK, { a, b } = c, y2 = b + 2 * HB, o = [], w = [];
  const hub = arcs(0, 0, 0.118, 180 + 8, 360 + 25, 22);
  const flanc = [[a - 0.157, y2 + 0.12], [a - 0.225, y2 - 0.002], [a - 0.307, y2 - 0.002], [a - 0.307, b + 0.075], [a - 0.37, b - 0.01], [a - 0.376, b - 0.108], ...hub, [a - 0.068, b - 0.113], [a + 0.055, b - 0.113], [a + 0.055, y2 + 0.12]];
  const tl = [[...c.laser, 0.024], ...[90, 210, 330].map((t) => [c.laser[0] + Math.cos(rad(t)) * 0.048, c.laser[1] + Math.sin(rad(t)) * 0.048, 0.0045])];
  for (const s of [1, -1]) {
    const z = (p, q) => [s * p, s * q], zi = HW - 0.139, ze = HW - 0.012;
    o.push(montant(s, c, flanc, [...tl, [0, 0, 0.0508]]));
    // Semelle arrière, dessus plié, dessous, évasement sur le tube bas
    o.push(bloc(a - 0.307, a - 0.292, b + 0.075, y2 - 0.09, ...z(zi, ze), R, 0.001));
    o.push(bloc(a - 0.157, a + 0.055, y2 + 0.108, y2 + 0.12, ...z(zi, ze), R, 0.001), T(cube(0.012, 0.139, 0.127, R, { r: 0.001 }), [a - 0.187, y2 + 0.057, s * (HW - 0.0755)], [0, 0, -0.508]));
    o.push(bloc(a - 0.068, a + 0.055, b - 0.113, b - 0.101, ...z(zi, ze), R, 0.001), T(cube(0.012, 0.108, 0.127, R, { r: 0.001 }), [a - 0.331, b + 0.037, s * (HW - 0.0755)], [0, 0, -0.62]));
    // Moyeu du pivot : manchon et gousset plié qui descend de la semelle avant
    o.push(bague(0.082, RA + 0.0005, s > 0 ? zi + 0.012 : -HW + 0.004, s > 0 ? HW - 0.004 : -zi - 0.012, R, 'z', [0, 0, 0], 40), S.weldRing(0.083, 0.009, R, { axis: 'z', pos: [0, 0, s * ze] }));
    const pl = pliage([[a - 0.066, b - 0.107], ...arcs(0, 0, 0.112, 14, -190, 14), [a - 0.372, b - 0.1]], 0.012, 0.004); o.push(tz(pl, 0.127, R, { z: s * (HW - 0.0755) }));
    w.push([[a - 0.3, b + 0.08, s * zi], [a - 0.3, y2 - 0.1, s * zi]], [[a - 0.305, y2 - 0.002, s * (ze - 0.02)], [a - 0.225, y2 - 0.002, s * (ze - 0.02)]]);
  }
  // Deux tubes en travers : 4 × 4 en haut, 6 × 4 en bas
  o.push(bout([a - 0.2746, y2 - 0.0515, -HW], [a - 0.2746, y2 - 0.0515, HW], 0.1016, 0.1016), bout([a - 0.3, b - 0.058, -HW], [a - 0.3, b - 0.058, HW], 0.1524, 0.1016));
  // Cordons autour des tubes : à leur sortie des montants (dehors) et contre l'aile intérieure (dedans)
  for (const s of [1, -1]) for (const z of [HW - 0.0105, HW - 0.0295]) o.push(soudTube([a - 0.2746, y2 - 0.0515], 0.1036, 0.1036, s * z, 0.013), soudTube([a - 0.3, b - 0.058], 0.1036, 0.1544, s * z, 0.013));
  // Étriers des vérins de bascule, soudés à cheval sur le tube bas, et leurs raidisseurs
  const [lx, ly] = c.lug;
  for (const s of [1, -1]) for (const k of [1, -1]) {
    const zz = s * c.zv + k * 0.0525;
    o.push(tz([...arcs(lx, ly, 0.069, 40, 215, 18), [a - 0.38, b - 0.105], [a - 0.35, b - 0.113], [a - 0.225, b - 0.02], [a - 0.16, b - 0.005], [a - 0.16, b + 0.012]], 0.032, R, { z: zz, trous: [[lx, ly, 0.035]] }));
    o.push(bague(0.052, 0.035, zz + (k > 0 ? 0.015 : -0.021), zz + (k > 0 ? 0.021 : -0.015), R, 'z', [lx, ly, 0], 32));
    w.push([[a - 0.225, b - 0.006, zz + k * 0.017], [a - 0.35, b - 0.006, zz + k * 0.017]]);
  }
  // Lisse sur le tube bas, entre les étriers et les montants (vue de P168)
  for (const [z0, z1] of [[-0.75, -c.zv - 0.075], [-c.zv + 0.075, c.zv - 0.075], [c.zv + 0.075, 0.75]]) o.push(bloc(a - 0.222, a - 0.21, b - 0.095, b + 0.035, z0, z1, R, 0.001));
  o.push(chapes(c, y2 + 0.119, b - 0.112));
  for (const l of w) o.push(soud(l, 0.008));
  return F(o);
}

/** Cadre de la version à roues (repère 17) : trois tubes, âme ajourée, trois capots pliés sur les vérins. */
function cadreSTD(ens) {
  const c = STD, { a, b } = c, y2 = b + 2 * HB, o = [], w = [], [lx, ly] = c.lug;
  const flanc = [[a + 0.055, y2 + 0.122], [a - 0.315, y2 + 0.122], [a - 0.3, y2 + 0.0], [a - 0.28, b + 0.317], [a - 0.347, b + 0.1], [a - 0.347, b - 0.096], [-0.1, 0.05], ...arcs(0, 0, 0.112, 165, 330, 20), [a - 0.29, 0.03], [a - 0.176, b - 0.324], [a - 0.18, b - 0.27], [a - 0.094, b - 0.113], [a + 0.055, b - 0.113]];
  const doub = conge([[a - 0.345, b + 0.09], [a - 0.28, b + 0.2, 0.03], [a - 0.21, b + 0.185, 0.03], [a - 0.045, b + 0.045, 0.02], [a - 0.095, b - 0.02, 0.03], [a - 0.095, b - 0.1], [a - 0.185, b - 0.265], [a - 0.18, b - 0.32], [0.06, 0.075], [-0.09, 0.065], [a - 0.347, b - 0.1]], 0, 5);
  const tl = [[...c.laser, 0.024], ...[90, 210, 330].map((t) => [c.laser[0] + Math.cos(rad(t)) * 0.048, c.laser[1] + Math.sin(rad(t)) * 0.048, 0.0045])];
  for (const s of [1, -1]) {
    const z = (p, q) => [s * p, s * q], zi = HW - 0.139, ze = HW - 0.012;
    o.push(montant(s, c, flanc, [...tl, [0, 0, 0.0508]]));
    o.push(tz(doub, 0.0127, R, { z: s * (ze + 0.004) }));
    // Dessus découpé en arc : large au droit du montant, en pointe le long du tube
    const t = [[a - 0.315, HW - 0.004], [a + 0.055, HW - 0.004], [a + 0.055, zi], ...arcs(a + 0.085, 0.42, 0.345, 88, 172, 14).map(([x, zz]) => [x, zz]), [a - 0.275, 0.45], [a - 0.315, 0.46]];
    o.push(ty(s > 0 ? t : t.map(([x, q]) => [x, -q]).reverse(), 0.0127, R, { y: y2 + 0.1155 }));
    // Semelle arrière en deux plis, retour d'angle ajouré à l'intérieur (fenêtres de U098)
    const v = conge([[zi - 0.17, y2 + 0.07], [ze, y2 + 0.07], [ze, b + 0.06], [zi - 0.17, b + 0.06], [zi - 0.17, b + 0.11], [zi - 0.04, b + 0.17, 0.09], [zi - 0.015, b + 0.45, 0.1], [zi - 0.06, y2 - 0.06, 0.12], [zi - 0.17, y2 - 0.005]], 0, 6);
    o.push(tx(s > 0 ? v : v.map(([q, y]) => [-q, y]).reverse(), 0.012, R, { x: a - 0.29 }));
    o.push(bloc(a - 0.05, a + 0.055, b - 0.113, b - 0.101, ...z(zi, ze), R, 0.001));
    o.push(bague(0.09, RA + 0.0005, s > 0 ? zi + 0.012 : -HW + 0.004, s > 0 ? HW - 0.004 : -zi - 0.012, R, 'z', [0, 0, 0], 40), S.weldRing(0.091, 0.009, R, { axis: 'z', pos: [0, 0, s * (ze + 0.008)] }));
    o.push(tz(pliage([[a - 0.045, b - 0.107], [a - 0.094, b - 0.118], [a - 0.185, b - 0.27], [a - 0.18, b - 0.328], [0.1, 0.055], [0.108, -0.02], [0.04, -0.1], [-0.05, -0.095], [-0.106, 0.0], [-0.1, 0.07], [a - 0.345, b - 0.1]], 0.012, 0.05), 0.127, R, { z: s * (HW - 0.0755) }));
  }
  const T1 = [a - 0.262, y2 + 0.058], T2 = [a - 0.264, b + 0.013], T3 = [a - 0.335, b - 0.3165];
  o.push(bout([...T1, -HW], [...T1, HW], 0.1016, 0.1016), bout([...T2, -HW - 0.004], [...T2, HW + 0.004], 0.1016, 0.1016), bout([...T3, -HW - 0.004], [...T3, HW + 0.004], 0.1016, 0.1524));
  for (const s of [1, -1]) o.push(soudTube(T1, 0.1036, 0.1036, s * (HW - 0.0008), 0.013), soudTube(T2, 0.1036, 0.1036, s * (HW + 0.0002), 0.013), soudTube(T3, 0.1036, 0.1544, s * (HW + 0.0002), 0.013));
  // Âme entre les tubes bas, ajourée devant les vérins, et raidisseurs biseautés
  const fen = (z0, z1) => conge([[z0, b - 0.215, 0.03], [z1, b - 0.215, 0.03], [z1, b - 0.06, 0.03], [z0, b - 0.06, 0.03]], 0, 5);
  o.push(tx([[-0.75, b - 0.245], [0.75, b - 0.245], [0.75, b - 0.035], [-0.75, b - 0.035]], 0.0127, R, { x: a - 0.262, trous: [fen(-0.72, -0.44), fen(-0.4, -0.25), fen(-0.19, 0.19), fen(0.25, 0.4), fen(0.44, 0.72)] }));
  for (const z of [-0.42, -0.22, 0.22, 0.42]) o.push(tz([[a - 0.256, b - 0.038], [a - 0.216, b - 0.038], [a - 0.216, b - 0.05], [a - 0.243, b - 0.24], [a - 0.256, b - 0.24]], 0.019, R, { z }));
  for (const s of [1, -1]) for (const k of [1, -1]) {
    const zz = s * c.zv + k * 0.058;
    o.push(tz([...arcs(lx, ly, 0.072, 75, 280, 20), [a - 0.33, b - 0.245], [a - 0.27, b - 0.24], [a - 0.27, b - 0.036], [a - 0.316, b - 0.036]], 0.032, R, { z: zz, trous: [[lx, ly, 0.035]] }));
  }
  // Capots : dessus à plat sur le tube, pan arrière qui rentre vers le bas, retour
  for (const [z0, z1] of [[-0.745, -c.zv - 0.082], [-c.zv + 0.082, c.zv - 0.082], [c.zv + 0.082, 0.745]]) {
    const pf = pliage([[a - 0.3, b + 0.071], [a - 0.405, b + 0.071], [a - 0.475, b - 0.085], [a - 0.475, b - 0.13], [a - 0.392, b - 0.3]], 0.0064, 0.012); o.push(tz(pf, z1 - z0, R, { z: (z0 + z1) / 2 }));
    for (const zz of [z0 + 0.006, z1 - 0.006]) o.push(tz([[a - 0.316, b + 0.066], [a - 0.402, b + 0.066], [a - 0.471, b - 0.086], [a - 0.471, b - 0.128], [a - 0.39, b - 0.296], [a - 0.386, b - 0.24], [a - 0.316, b - 0.038]], 0.006, R, { z: zz }));
  }
  o.push(chapes(c, y2 + 0.121, b - 0.112));
  for (const s of [1, -1]) o.push(soud([[a - 0.3, b + 0.12, s * (HW - 0.14)], [a - 0.3, y2 - 0.02, s * (HW - 0.14)]], 0.007));
  return F(o);
}

/** Arbre de 4 po d'axe Z, de z0 à z1 ; bride : plateau soudé côté -Z, alésé ; clavettes de 1 po aux bouts du pivot. */
const arbre = (z0, z1, { bride = false, m = M.guide } = {}) => F(bague(RA, bride ? 0.026 : 0.0, z0, z1, m, 'z', [0, 0, 0], 40), bride ? bague(0.0795, 0.026, z0 - 0.0127, z0 + 0.0005, 'steel', 'z', [0, 0, 0], 40) : [], bride ? disque(0.0262, z0 + 0.03, z0 + 0.04, 'black', 'z') : []);
// Bride de bout : plateau de 1/2 po chanfreiné, et le bourrelet de graisse que le graissage chasse autour
const plat3 = (r = 0.0795) => memo(`plat${r}`, () => F(S.lathe([[0, 0], [r, 0], [r, 0.0098], [r - 0.0029, 0.0127], [0, 0.0127]], 'steel', { axis: 'z', seg: 44 }), S.torus(r - 0.0004, 0.0026, M.graisse, { axis: 'z', pos: [0, 0, 0.003] })));
const tri = (x, y, z, s, k = 0) => [0, 1, 2].map((i) => { const t = PI / 6 + k + (i * 2 * PI) / 3; return [[x + Math.cos(t) * 0.031, y + Math.sin(t) * 0.031, z], [0, 0, s]]; });
/** Palier à semelle de 4 po (CP41201-3) : chapeau en dôme, semelle à deux lumières, graisseur. h : hauteur d'axe. */
export const palier = (ens) => memo(`pal${ens}`, () => {
  const h = 0.125, z = 0.045, sg = ens ? 24 : 40, d = arcs(0, 0, 0.117, -8, 188, 26);
  return F(tz([...d, [-0.12, -0.05], [-0.112, -h + 0.045], [0.112, -h + 0.045], [0.12, -0.05]], z * 1.5, M.fonteR, { trous: [[0, 0, 0.056]], bevel: 0 }), tz(arcs(0, 0, 0.106, -30, 210, 22), z * 2, M.fonteR, { trous: [[0, 0, 0.056]] }),
    ty([[-0.19, -0.052], [0.19, -0.052], [0.19, 0.052], [-0.19, 0.052]], 0.046, M.fonteR, { y: -h + 0.023, trous: [-0.15, 0.15].map((x) => rr(0.044, 0.029, 0.014, 4, x, 0)) }),
    [1, -1].map((k) => tz([[k * 0.112, -h + 0.045], [k * 0.128, -h + 0.045], [k * 0.112, -0.03]], 0.03, M.fonteR)), bague(0.074, RA, -0.062, 0.062, 'steel', 'z', [0, 0, 0], sg), bague(0.082, 0.056, -0.05, 0.05, M.fonteR, 'z', [0, 0, 0], sg),
    cylE('y', 0.112, 0.126, 0.004, 0.0, 0, 'zinc', 10));
});
export const HP = 0.125;
/** Collier d'arêt fendu de 4 po, vis de serrage. */
const collierA = () => memo('col', () => F([1, -1].map((s) => tz([...arcs(0, s * 0.001, 0.073, s > 0 ? 0 : 180, s > 0 ? 180 : 360, 20), ...arcs(0, s * 0.001, RA + 0.0002, s > 0 ? 180 : 360, s > 0 ? 0 : 180, 20)], 0.022, 'zinc')), [1, -1].map((k) => cylE('y', 0.024, 0.04, 0.0062, k * 0.061, 0, 'black', 12))));

// ---------------------------------------------------------------- chariot : deux plaques, bagues, chapeaux
const CXA = DX + XC;                    // centre du carter par rapport à l'axe des arbres
/** Plaque du chariot, côté s, autour du milieu des arbres. chapeV : porte les chapes de tige (côté +Z). trous : perçage du retour. */
function plaqueChariot(s, chapeV, trous, ens) {
  const z = (p, q) => [s * p, s * q], o = [], rB = 0.074;
  const haut = arcs(0, HB, rB, 0, 128, 14), bas = arcs(0, -HB, rB, 232, 360, 14);
  const B = []; for (const [u, v] of [[0.0557, 0.13], [0.13, 0.0427]]) for (const p of [1, -1]) for (const q of [1, -1]) B.push([CXA + p * u, q * v, 0.0085]);
  o.push(tz([...haut, [-0.31, 0.19], [-0.31, -0.19], ...bas], 0.0254, R, { z: s * 0.1975, trous: [...B, [CXA, 0, 0.1065], [CXA + 0.108, 0.109, 0.0258], [0, HB, 0.057], [0, -HB, 0.057]] }));
  for (const y of [HB, -HB]) o.push(bague(0.067, 0.0572, s > 0 ? 0.122 : -0.287, s > 0 ? 0.287 : -0.122, R, 'z', [0, y, 0], ens ? 26 : 40), S.weldRing(0.068, 0.008, R, { axis: 'z', pos: [0, y, s * 0.211] }));
  // Retour arrière percé (passe-cloisons) et ses pans pliés
  const r = [[0.2, -0.19], [0.337, -0.19], [0.337, 0.19], [0.2, 0.19]].map(([a, b]) => [s * a, b]);
  o.push(tx(s > 0 ? r : [...r].reverse(), 0.0095, R, { x: -0.3105, trous: trous.map(([a, b, c]) => [s * a, b, c]) }));
  for (const k of [1, -1]) {
    const A = [-0.3105, k * 0.19], C = k > 0 && chapeV ? [-0.12, 0.31] : [-0.085, k * 0.335], l = Math.hypot(C[0] - A[0], C[1] - A[1]);
    o.push(T(cube(l, 0.0095, 0.137, R, { r: 0.001 }), [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2, s * 0.2685], [0, 0, Math.atan2(C[1] - A[1], C[0] - A[0])]));
  }
  // Raidisseur avant, entre les bossages
  o.push(bloc(0.058, 0.074, -HB + 0.03, HB - 0.03, ...z(0.208, 0.285), R, 0.0015));
  if (chapeV) {
    const y = CY, yr = 0.036, zt = ZT; // deux joues : l'avant tient à la bande pleine hauteur, l'arrière au bossage
    const contour = (z0, h) => [...arcs(zt, y, yr, -90, 90, 14), [z0 + 0.0, y + yr], [z0, h], [z0 + 0.075, h], [z0 + 0.085, h + 0.045], [z0 + 0.115, y - yr - 0.006], [z0 + 0.15, y - yr]];
    for (const k of [1, -1]) {
      const c1 = contour(0.205, 0.33), c2 = contour(0.205, HB + 0.02), f = (c) => (k > 0 ? c : c.map(([a, b]) => [a, -b]).reverse());
      o.push(tx(f(c1), 0.018, R, { x: CX + 0.0335, trous: [[zt, k * y, 0.0208]] }), tx(f(c2), 0.018, R, { x: CX - 0.0335, trous: [[zt, k * y, 0.0208]] }));
      o.push(bloc(CX - 0.05, CX - 0.026, k * (y + 0.0) - 0.036, k * y + 0.052, 0.205, 0.226, R, 0.001), bloc(CX + 0.0245, CX + 0.0425, k * y - 0.05, k * y + 0.052, 0.205, 0.224, R, 0.001));
    }
    o.push(bloc(CX + 0.0245, CX + 0.0425, -0.36, 0.36, 0.205, 0.262, R, 0.0015));
  }
  return F(o);
}
const chapeau = (ens) => memo(`chap${ens}`, () => F(tz(arcs(0, 0, 0.0695, 0, 351, 40), 0.019, R, { trous: [[0, 0, RA + 0.0012]] }), bague(0.0575, 0.0525, 0.0085, 0.0105, 'black', 'z', [0, 0, 0], 30)));

/** Trous et raccords des deux retours : 2 colonnes de 10 (TVK, plaque gauche), 3 colonnes (droite), comme P168. */
export const T_G = []; for (let i = 0; i < 10; i++) for (const [z, d] of [[0.235, 0], [0.297, 0.01]]) T_G.push([z, 0.155 - i * 0.0335 - d, 0.0075]);
export const T_D = [[0.236, 0.155, 0.0085], [0.236, 0.1, 0.0125], [0.236, 0.045, 0.0125], [0.236, -0.02, 0.0085], [0.236, -0.075, 0.0085], [0.236, -0.13, 0.0085], [0.274, 0.12, 0.0075], [0.274, 0.065, 0.0075], [0.274, 0.01, 0.0075], [0.274, -0.05, 0.0085], [0.274, -0.105, 0.0085], [0.274, -0.155, 0.0085], [0.31, 0.155, 0.0085], [0.31, 0.1, 0.0125], [0.31, 0.045, 0.0125], [0.31, -0.02, 0.0085], [0.31, -0.075, 0.0085], [0.31, -0.13, 0.0075]];

/** Pièces communes des deux P170 ; r : table des repères. */
function coulisse(api, c, r, { ensemble: ens, trous, dz = 0, idV, idA }) {
  const p = api.part, ym = c.b + HB, prises = {}, at = (o, e = [0, 0, 0]) => T(G(o), [c.a + e[0], ym + e[1], dz + e[2]]), L = { leger: ens };
  // Actionneur, plaques ; repère G : côté -Z, D : +Z
  const act = poser(api, idA, [c.a + DX, ym, dz], null, { ensemble: ens });
  p(r.act, act, [0.55, 0, 0]);
  for (const [n, q] of Object.entries(prisesDe(act))) prises[`act_${n}`] = q;
  p(r.pG, at(plaqueChariot(-1, false, trous[0], ens)), [0.55, 0, -0.35]); p(r.pD, at(plaqueChariot(1, true, trous[1], ens)), [0.55, 0, 0.35]);
  const VP = [], VC = []; let k = 0;
  for (const s of [1, -1]) {
    for (const [u, v] of [[0.0557, 0.13], [0.13, 0.0427]]) for (const i of [1, -1]) for (const j of [1, -1]) VP.push([[c.a + CXA + i * u, ym + j * v, dz + s * 0.2102], [0, 0, s]]);
    for (const y of [HB, -HB]) {
      const q = { noLabel: k++ > 0 }, cp = G(chapeau(ens).clone()); cp.rotation.y = s > 0 ? 0 : PI;
      p(r.chap, T(G(cp), [c.a, ym + y, dz + s * 0.2965]), [0.55, 0, s * 0.52], q);
      if (!ens) {
        p(r.bague, bague(0.0571, RA + 0.0002, s > 0 ? 0.1265 : -0.2795, s > 0 ? 0.2795 : -0.1265, 'brass', 'z', [c.a, ym + y, dz], 40), [0.55, 0, s * 0.44], q);
        p(r.racl, bague(0.0568, RA + 0.0001, s > 0 ? 0.28 : -0.2865, s > 0 ? 0.2865 : -0.28, 'rubber', 'z', [c.a, ym + y, dz], 34), [0.55, 0, s * 0.48], q);
        p(r.racl, bague(0.0568, RA + 0.0001, s > 0 ? 0.1205 : -0.1262, s > 0 ? 0.1262 : -0.1205, 'rubber', 'z', [c.a, ym + y, dz], 34), [0.55, 0, s * 0.4], { noLabel: true });
      }
      for (let i = 0; i < 4; i++) VC.push([[c.a + Math.cos(PI / 4 + (i * PI) / 2) * 0.0612, ym + y + Math.sin(PI / 4 + (i * PI) / 2) * 0.0612, dz + s * 0.306], [0, 0, s]]);
    }
    // Pion de centrage dans le trou décalé
    const z0 = 0.165, pi = F(bague(0.0252, 0.008, s > 0 ? z0 : -0.2105, s > 0 ? 0.2105 : -z0, 'steel', 'z', [0, 0, 0], 28), bague(0.034, 0.008, s > 0 ? 0.2105 : -0.2185, s > 0 ? 0.2185 : -0.2105, 'steel', 'z', [0, 0, 0], 30), tz([[-0.011, 0.03], [0.011, 0.03], [0.011, 0.052], [-0.011, 0.052]], 0.008, 'steel', { z: s * 0.2145 }));
    p(r.pion, T(G(pi), [c.a + CXA + 0.108, ym + 0.109, dz]), [0.55, 0, s * 0.5], { noLabel: s < 0 });
    VC.push([[c.a + CXA + 0.108, ym + 0.109 + 0.043, dz + s * 0.2185], [0, 0, s]]);
  }
  poses(api, r.rP, geoRond(0.0159), 'zinc', VP, (i) => [0.55, 0, Math.sign(VP[i][1][2]) * 0.5], L); poses(api, r.vP, geoVis(0.0159, ens ? 0.005 : 0.038), 'zinc', VP, (i) => [0.55, 0, Math.sign(VP[i][1][2]) * 0.56], { ...L, recul: 0.0025 });
  // Vérins de coulissement : pied au cadre (-Z), tige au chariot (+Z), bloc de soupapes vers l'extérieur
  const ext = ZT + dz - ZB - 39.5 * PO;
  for (const [i, k2] of [1, -1].entries()) {
    const v = api.sub(idV, { ensemble: ens, ext, monte: true }), y = ym + k2 * CY;
    axeX(v, [c.a + CX, y, ZB], [c.a + CX, y, ZT + dz], [-k2, 0, 0]);
    p(r.ver, v, [0.12, k2 * 0.34, 0], { noLabel: i > 0 });
    const q = prisesDe(v), n = k2 > 0 ? 'haut' : 'bas';
    if (r.coudeV) for (const m of ['sortie', 'rentree']) { const l = coude90(q[m].p.toArray(), q[m].d.toArray(), [-1, 0, 0], 0.0062); p(r.coudeV, G(l.o), [0.12, k2 * 0.46, 0], { noLabel: i > 0 || m !== 'sortie' }); prises[`coul_${n}_${m}`] = l.q; }
    else for (const m of ['sortie', 'rentree']) prises[`coul_${n}_${m}`] = q[m];
    // Axes, bagues, entretoises, goupilles
    const axe = (z, l, ra) => F(cylE('x', c.a + CX - l * 0.55, c.a + CX + l * 0.45, ra, y, z, 'steel', 26), cylE('x', c.a + CX + l * 0.45, c.a + CX + l * 0.45 + 0.008, ra * 1.45, y, z, 'steel', 28), cylE('x', c.a + CX + l * 0.45 + 0.0075, c.a + CX + l * 0.45 + 0.0088, 0.006, y, z, 'black', 12));
    p(r.axP, axe(ZB, 0.084, 0.0158), [0.3, k2 * 0.34, 0], { noLabel: i > 0 }); p(r.axT, axe(ZT + dz, 0.108, 0.0174), [0.55, k2 * 0.2, 0.35], { noLabel: i > 0 });
    for (const [j, e] of [1, -1].entries()) {
      const q2 = { noLabel: i + j > 0 };
      p(r.baP, bague(0.0191, 0.0159, e > 0 ? 0.0168 : -0.0325, e > 0 ? 0.0325 : -0.0168, 'brass', 'x', [c.a + CX, y, ZB], 24), [0.2 * e, k2 * 0.34, 0], q2);
      if (!ens) {
        p(r.baT, bague(0.0207, 0.0175, e > 0 ? 0.0238 : -0.0425, e > 0 ? 0.0425 : -0.0238, 'brass', 'x', [c.a + CX, y, ZT + dz], 24), [0.55 + 0.1 * e, k2 * 0.2, 0.35], q2);
        p(r.ent, bague(0.0245, 0.0175, e > 0 ? 0.0205 : -0.0236, e > 0 ? 0.0236 : -0.0205, 'steel', 'x', [c.a + CX, y, ZT + dz], 24), [0.55 + 0.05 * e, k2 * 0.2, 0.35], q2);
      }
      const [z, x] = j ? [ZT + dz, -0.054] : [ZB, -0.0405];
      p(r.gou, goup(c.a + CX + x, y, z, r.fendue), [j ? 0.55 : 0, k2 * 0.4, j ? 0.35 : 0], { noLabel: i + j > 0 });
    }
  }
  prises.chariot = pr([c.a + DX, ym, dz], [1, 0, 0]);
  return { prises, VC, ym };
}
/** Goupille : fendue en V (TVK) ou élastique (roues), à travers l'axe, selon Y. */
const goup = (x, y, z, fendue) => (fendue ? F([1, -1].map((s) => tuyau([[x + s * 0.0016, y + 0.024, z], [x + s * 0.0016, y - 0.02, z], [x + s * 0.007, y - 0.029, z]], 0.0015, 'zinc', { rc: 0.005, radial: 6 })), S.torus(0.0042, 0.0015, 'zinc', { axis: 'z', pos: [x, y + 0.0275, z] })) : F(bague(0.004, 0.0025, -0.0254, 0.0254, 'steel', 'y', [x, y, z], 14)));

// ---------------------------------------------------------------- P170, TVK
export function P170tvk(api, { ensemble = false, dz = 0 } = {}) {
  const c = TVK, p = api.part, e = ensemble, { a, b } = c, y2 = b + 2 * HB;
  p('8', G(cadreTVK(e)), [0, 0, 0]);
  // Livrés avec 8 : arbre de pivot, deux arbres à bride, chapeaux et vis
  api.add(F(arbre(-HW + 0.002, HW - 0.002), [b, y2].map((y) => T(arbre(-HW + 0.004, HW - 0.004, { bride: true }), [a, y, 0])), [[0, 0, 1], [0, 0, -1], [a, b, 1], [a, y2, 1]].map(([x, y, s]) => T(G(plat3().clone()), [x, y, s > 0 ? HW - 0.003 : -HW - 0.0097]))));
  const B3 = [...tri(0, 0, HW + 0.0097, 1), ...tri(0, 0, -HW - 0.0097, -1), ...tri(a, b, HW + 0.0097, 1), ...tri(a, y2, HW + 0.0097, 1)];
  const gv = geoVis(0.019, 0.02), im = new THREE.InstancedMesh(gv, cube(1, 1, 1, 'zinc').material, B3.length);
  B3.forEach(([q, d], i) => im.setMatrixAt(i, new THREE.Matrix4().compose(V(q), new THREE.Quaternion().setFromUnitVectors(V([0, 1, 0]), V(d)), V([1, 1, 1])))); im.computeBoundingSphere(); im.computeBoundingBox(); api.add(G(im));
  const { prises, VC } = coulisse(api, c, { act: '9', pG: '4', pD: '5', chap: '6', bague: '12', racl: '13', rP: '25', vP: '23', pion: '10', ver: '19', axP: '1', axT: '2', baP: '15', baT: '16', ent: '7', gou: '20', fendue: true }, { ensemble: e, trous: [T_G, T_D], dz, idV: 'P178', idA: 'P172' });
  // Vérins de bascule vers l'arrière et le bas, axes de 2 1/2 po, bagues
  const V3 = [];
  for (const [i, s] of [1, -1].entries()) {
    const z = s * c.zv, v = api.sub('P176', { ensemble: e, ext: Math.hypot(c.lug[0] - c.pied[0], c.lug[1] - c.pied[1]) - 0.998 });
    axeX(v, [...c.pied, z], [...c.lug, z], [0, 0, -1]);
    p('18', v, [-0.3, 0.3, 0], { noLabel: i > 0 });
    for (const [n, q] of Object.entries(prisesDe(v))) prises[`basc${s > 0 ? 'D' : 'G'}_${n}`] = q;
    for (const [j, q] of [c.lug, c.pied].entries()) {
      const l0 = -0.068, l1 = 0.074, t = Math.PI / 2 + (j ? 0.7 : -0.5);
      p('3', F(T(F(cylE('z', l0, l1, 0.03165, 0, 0, 'steel', 32), cylE('z', l1, l1 + 0.0095, 0.043, 0, 0, 'steel', 32), cylE('z', l1 + 0.009, l1 + 0.01, 0.02, 0, 0, 'black', 20), tz([[-0.014, 0.03], [0.014, 0.03], [0.014, 0.056], [0, 0.064], [-0.014, 0.056]], 0.0095, 'steel', { z: l1 + 0.0048, trous: [[0, 0.052, 0.005]] })), [q[0], q[1], z], [0, 0, t - PI / 2])), [-0.3, j ? 0.3 : 0.12, 0.3], { noLabel: i + j > 0 });
      V3.push([[q[0] + Math.cos(t) * 0.052, q[1] + Math.sin(t) * 0.052, z + l1 + 0.0095], [0, 0, 1]]);
    }
    for (const k of [1, -1]) if (!e || k > 0) p('11', bague(0.0349, 0.0318, k > 0 ? 0.0365 : -0.0685, k > 0 ? 0.0685 : -0.0365, 'brass', 'z', [...c.lug, z], 28), [-0.15, 0.1, k * 0.15], { noLabel: i > 0 || k < 0 });
  }
  const V38 = [...VC, ...V3], L = { leger: e }, ev = (i) => [i < VC.length ? 0.55 : -0.3, 0, Math.sign(V38[i][1][2]) * 0.6];
  poses(api, '24', geoRond(0.0095), 'zinc', V38, ev, L); poses(api, '21', geoVis(0.0095, e ? 0.003 : 0.0254), 'zinc', V38, (i) => { const q = ev(i); return [q[0], q[1], q[2] * 1.1]; }, { ...L, recul: 0.0015 });
  // Paliers à semelle boulonnés au châssis, colliers, vis de 1 po
  const VB = [];
  for (const [i, s] of [1, -1].entries()) {
    p('14', T(G(palier(e).clone()), [0, 0, s * 0.68]), [0, -0.25, 0], { noLabel: i > 0 }); p('17', T(G(collierA().clone()), [0, 0, s * 0.6]), [0, -0.25, -s * 0.12], { noLabel: i > 0 });
    for (const x of [-0.15, 0.15]) VB.push([[x, -HP + 0.046, s * 0.68], [0, 1, 0]]);
  }
  poses(api, '26', geoRond(0.0254), 'zinc', VB, [0, -0.17, 0], L); poses(api, '22', geoVis(0.0254, e ? 0.05 : 0.095), 'zinc', VB, [0, -0.1, 0], { ...L, recul: 0.004 });
  return { view: { dir: [0.75, 0.35, -0.65], prises, pivot: { paliers: [[0, -HP, 0.68], [0, -HP, -0.68]], piedsBascule: [[...c.pied, c.zv], [...c.pied, -c.zv]] } } };
}
export function P168tvk(api, { ensemble = false, dz = 0 } = {}) {
  const c = TVK, g = poser(api, 'P170', [0, 0, 0], null, { ensemble, dz });
  api.part('2', g, [0, 0, 0]);
  api.part('3', poser(api, 'P180', [...c.laser, 0], null, { ensemble, ecart: HW - 0.012 }), [0, 0, 0.3]);
  // Rampe de graissage : barre percée et graisseurs, derrière le montant droit
  const x = c.a - 0.307, y0 = c.b + 0.075, o = [bloc(x - 0.019, x, y0, y0 + 0.235, HW - 0.052, HW - 0.02, 'castAlu', 0.0012)];
  for (let i = 0; i < 12; i++) o.push(cylE('x', x - 0.024, x - 0.019, 0.0048, y0 + 0.012 + i * 0.0192, HW - 0.036, 'zinc', 6), cylE('x', x - 0.031, x - 0.024, 0.003, y0 + 0.012 + i * 0.0192, HW - 0.036, 'zinc', 8));
  api.part('1', F(o), [-0.15, 0, 0]);
  return { view: { dir: [-0.65, 0.4, 0.75], prises: prisesDe(g), pivot: { paliers: [[0, -HP, 0.68], [0, -HP, -0.68]], piedsBascule: [[...c.pied, c.zv], [...c.pied, -c.zv]] } } };
}

// ---------------------------------------------------------------- P170, version à roues
export function P170std(api, { ensemble = false, dz = 0 } = {}) {
  const c = STD, p = api.part, e = ensemble, { a, b } = c, ym = b + HB, y2 = b + 2 * HB, L = { leger: e };
  p('17', G(cadreSTD(e)), [0, 0, 0]);
  for (const [i, y] of [y2, b].entries()) p('6', T(arbre(-HW + 0.004, HW - 0.004, { bride: true }), [a, y, 0]), [0.12, 0, -1.2], { noLabel: i > 0 });
  p('8', arbre(-HW + 0.002, HW - 0.002), [0, -0.25, 0]);
  const Rt = [], C = [[0, 0, 1], [0, 0, -1], [a, b, 1], [a, y2, 1]];
  C.forEach(([x, y, s], i) => { p('10', T(G(plat3().clone()), [x, y, s > 0 ? HW - 0.003 : -HW - 0.0097]), [0, 0, s * 0.25], { noLabel: i > 0 }); Rt.push(...tri(x, y, s * (HW + 0.0097), s)); });
  poses(api, '28', geoRond(0.019), 'zinc', Rt, 0.32, L); poses(api, '24', geoVis(0.019, e ? 0.005 : 0.038), 'zinc', Rt, 0.38, { ...L, recul: 0.003 });
  for (const [i, s] of [1, -1].entries()) p('19', T(cube(0.0254, 0.0254, 0.115, 'steel', { r: 0.002 }), [0, 0.0445, s * (HW - 0.066)]), [0, 0.14, s * 0.3], { noLabel: i > 0 });
  // Trous des retours : 11 + 2 + 2 passe-cloisons droits et 12 + 4 + 2 unions coudées
  const tG = grille(16, -1), tD = grille(17, 1);
  const { prises, VC } = coulisse(api, c, { act: '9', pG: '3', pD: '4', chap: '5', bague: '12', racl: '13', rP: '27', vP: '25', pion: '11', ver: '20', axP: '1', axT: '2', baP: '14', baT: '15', ent: '7', gou: '16', coudeV: '29' }, { ensemble: e, trous: [tG, tD], dz, idV: 'P178', idA: 'P174' });
  passeCloisons(api, prises, c, ym, dz, e);
  // Axes des vérins de bascule dans le cadre, bagues, vis d'arrêt
  const V3 = [];
  for (const [i, s] of [1, -1].entries()) {
    const z = s * c.zv, [x, y] = c.lug, l = 0.076;
    p('21', F(cylE('z', z - l, z + l, 0.0317, x, y, 'steel', 32), cylE('z', z + l, z + l + 0.0095, 0.042, x, y, 'steel', 32), tz([[x - 0.014, y + 0.03], [x + 0.014, y + 0.03], [x + 0.014, y + 0.056], [x, y + 0.064], [x - 0.014, y + 0.056]], 0.0095, 'steel', { z: z + l + 0.0048, trous: [[x, y + 0.052, 0.005]] })), [-0.25, 0.1, 0.25], { noLabel: i > 0 });
    for (const k of [1, -1]) p('18', bague(0.0349, 0.0318, k > 0 ? 0.0425 : -0.0735, k > 0 ? 0.0735 : -0.0425, 'brass', 'z', [x, y, z], 28), [-0.25, 0.1, k * 0.12], { noLabel: i > 0 || k < 0 });
    V3.push([[x, y + 0.052, z + l + 0.0095], [0, 0, 1]]);
  }
  poses(api, '26', geoRond(0.0095), 'zinc', [...VC, ...V3], (i) => (i < VC.length ? [0.55, 0, Math.sign(VC[i][1][2]) * 0.6] : [-0.25, 0.1, 0.3]), L);
  poses(api, '22', geoVis(0.0095, e ? 0.003 : 0.0254), 'zinc', VC, (i) => [0.55, 0, Math.sign(VC[i][1][2]) * 0.66], { ...L, recul: 0.0015 }); poses(api, '23', geoVis(0.0095, e ? 0.003 : 0.038), 'zinc', V3, [-0.25, 0.1, 0.36], { ...L, recul: 0.0015 });
  return { view: { dir: [0.75, 0.35, 0.65], prises, pivot: { paliers: [[0, -HP, 0.68], [0, -HP, -0.68]], bascule: [[...c.lug, c.zv], [...c.lug, -c.zv]] } } };
}
/** Places des passe-cloisons d'un retour (z, y, rayon) : deux colonnes décalées. */
function grille(n, s) { const o = []; for (let i = 0; i < n; i++) { const g = gros(i, s); o.push([i % 2 ? 0.302 : 0.246, 0.166 - Math.floor(i / 2) * 0.0405, g === 12 ? 0.0135 : g === 8 ? 0.0105 : 0.0085]); } return o; }
/** Grosseurs : quatre n° 12 en deuxième ligne, les six n° 8 à droite, en face du banc P402 (compte lu sur P170, places supposées). */
const gros = (i, s) => (i === 2 || i === 3 ? 12 : s > 0 && i > 3 && i < 10 ? 8 : 6);
/** Passe-cloisons : corps à contre-écrou à travers le retour, coude 90° de chaque genre (repères 30 à 39). */
function passeCloisons(api, prises, c, ym, dz, ens) {
  const p = api.part, x = c.a - 0.3105, RG = { 6: 0.0062, 8: 0.0078, 12: 0.0105 };
  // Retour gauche (-Z) : passe-cloisons droits NPT et leur coude ; retour droit (+Z) : unions coudées, puis les droits en reste
  const L = []; const nb = { 6: [11, 12], 8: [2, 4], 12: [2, 2] };
  const places = [-1, 1].flatMap((s) => grille(s < 0 ? 16 : 17, s).map(([z, y], i) => ({ s, z: s * z + dz, y: ym + y, g: gros(i, s) })));
  const cpt = { 6: 0, 8: 0, 12: 0 };
  for (const q of places) { const droite = q.g === 12 ? cpt[12]++ % 2 : q.g === 8 ? cpt[8]++ >= 2 : cpt[6]++ >= 11; L.push({ ...q, union: !!droite }); }
  const N = { 6: ['30', '31', '32'], 8: ['33', '34', '35'], 12: ['37', '38', '39'] }, vus = {};
  const et = (r) => { const v = !vus[r]; vus[r] = 1; return { noLabel: !v }; };
  let red = 0;
  L.forEach((q, i) => {
    const r = RG[q.g], [a, b, u] = N[q.g], A = [x + 0.0048, q.y, q.z], B = [x - 0.0048, q.y, q.z], e = [-0.1, 0, q.s * 0.5];
    const nom = `pc${q.s > 0 ? 'D' : 'G'}${i < 16 ? i + 1 : i - 15}`;
    const ecr = (xx) => T(G(ecr6(r * 2.7, r * 0.8, 'zinc', { axis: 'x' })), [xx, q.y, q.z]);
    if (q.union) {
      const l = coude90(B, [-1, 0, 0], [0, -1, 0.25 * q.s], r), f = droit([A[0] + r * 0.5, A[1], A[2]], [1, 0, 0], r);
      p(u, F(l.o, f.o, ecr(x + 0.0048 + r * 0.4), ecr(x - 0.0048 - r * 0.4)), e, et(u)); prises[`${nom}ar`] = l.q; prises[`${nom}av`] = f.q;
    } else {
      const f = droit(A, [1, 0, 0], r), l = coude90([B[0] - r * 1.4, B[1], B[2]], [-1, 0, 0], [0, -1, 0.25 * q.s], r);
      p(a, F(f.o, ecr(x - 0.0048 - r * 0.4), cylE('x', B[0] - r * 1.6, B[0], r * 0.95, q.y, q.z, 'zinc', 12)), [0.08, 0, q.s * 0.5], et(a)); p(b, G(l.o), e, et(b)); prises[`${nom}av`] = f.q; prises[`${nom}ar`] = l.q;
    }
    // Réducteurs (SFJIC-MJIC 08-06) sur les raccords de 1/2 po
    if (q.g === 8 && red < 6) { const f = prises[`${nom}av`], d = droit(f.p.clone().addScaledVector(f.d, -r * 0.6).toArray(), f.d.toArray(), 0.0072); p('36', F(d.o), [0.14, 0, q.s * 0.5], et('36')); prises[`${nom}av`] = d.q; red++; }
  });
}

// ---------------------------------------------------------------- P180 : pont avant qui porte la glissière (roues)
// Origine : la même que P168 (axe de pivot). Semelles de palier à y = -0,125 ; dos boulonné au porteur à x = -1,42.
const XR = -1.42, YH = 0.045;
export function P180std(api, { ensemble = false } = {}) {
  const p = api.part, e = ensemble, c = STD, o = [], w = [], [px, py] = c.pied, YS = -HP - 0.019, YB = -0.615, bas = (x) => YB + Math.max(0, x - XR) * 0.158;
  // Dos : tôle de 1 po, deux oreilles hautes, creux au milieu, grands trous et boulons
  const demiH = [[0.59, YB], [0.59, YH - 0.02], [0.27, YH - 0.02], [0.262, YH - 0.09], [0.2, YH - 0.15], [0.165, YH - 0.22], [0.12, YB + 0.31], [0.06, YB + 0.27]];
  const dos = [...conge([...demiH.map((q, i) => [...q, i > 1 ? 0.035 : 0])], 0, 5), ...conge([...demiH.map(([z, y], i) => [-z, y, i > 1 ? 0.035 : 0])].reverse(), 0, 5)];
  const TB = [[0.54, YH - 0.08], [0.54, YH - 0.24], [0.54, YH - 0.4], [0.32, YH - 0.08], [0.32, YH - 0.24], [0.54, YH - 0.56]];
  o.push(tx(dos, 0.0254, R, { x: XR + 0.0127, trous: [...[1, -1].flatMap((s) => [...TB.map(([z, y]) => [s * z, y, 0.0135]), [s * 0.43, YH - 0.13, 0.036], [s * 0.43, YH - 0.42, 0.045]])] }));
  // Fond plat en trapèze et longeron central du palier d'articulation
  o.push(T(G(ty([[-0.03, -0.6], [0.8, -0.5], [1.28, -0.5], [1.28, 0.5], [0.8, 0.5], [-0.03, 0.6]], 0.0127, R, { y: -0.006, trous: [rr(0.36, 0.5, 0.05, 5, 0.97, 0)] })), [XR, YB, 0], [0, 0, Math.atan(0.158)]));
  // Flancs : âmes découpées sous des semelles cintrées qui descendent vers les paliers
  const PT = [[0, 0], [0.2, 0.012], [0.4, 0.03], [0.575, 0.058], [0.8, 0.115], [1.03, 0.185], [1.15, 0.2]];
  const dessus = (x) => { const u = Math.max(0, Math.min(1.15, x - XR)); let i = 1; while (i < PT.length - 1 && u > PT[i][0]) i++; const [a, b] = [PT[i - 1], PT[i]]; return YH - a[1] - ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0]); };
  for (const s of [1, -1]) {
    const xs = Array.from({ length: 15 }, (_, i) => XR + (i / 14) * 1.06), ar = xs.map((x) => [x, dessus(x) - 0.004]);
    const f1 = arcs(XR + 0.2, YH - 0.2, 0.1, 0, 345, 20).map(([x, y]) => [XR + 0.2 + (x - XR - 0.2) * 0.85, y]), f2 = conge([[XR + 0.4, YB + 0.17, 0.05], [XR + 0.54, YB + 0.19, 0.05], [XR + 0.54, YH - 0.16, 0.05], [XR + 0.4, YH - 0.12, 0.05]], 0, 5), f3 = arcs(-0.52, -0.3, 0.075, 0, 345, 20);
    o.push(tz([[XR, YB], [-0.2, bas(-0.2)], [-0.2, -0.17], ...[...ar].reverse().filter(([x]) => x < -0.31)], 0.0127, R, { z: s * 0.43, trous: [f1, f2, f3] }));
    // Semelle cintrée : largeur 0,29 au dos, 0,13 au bout arrondi
    const n = 26, pos = [], larg = (u) => (u < 0.75 ? [0.29 + 0.0 * u, 0.578 - Math.max(0, u - 0.2) * 0.03] : [0.29 + (u - 0.75) * 0.1, 0.561 - (u - 0.75) * 0.32]);
    const P2 = Array.from({ length: n + 1 }, (_, i) => { const u = i / n, x = XR + u * 1.15, [z0, z1] = larg(u), k = u > 0.96 ? 0.03 * ((u - 0.96) / 0.04) : 0; return { x, y: dessus(x), z0: z0 + k, z1: z1 - k }; });
    const t = 0.0127, Q = (A, B, C, D) => pos.push(...A, ...B, ...C, ...A, ...C, ...D);
    for (let i = 0; i < n; i++) {
      const A = P2[i], B = P2[i + 1], z = (q, k) => s * q[k], f = (a1, b1, c1, d1) => (s > 0 ? Q(a1, b1, c1, d1) : Q(d1, c1, b1, a1));
      f([A.x, A.y, z(A, 'z0')], [A.x, A.y, z(A, 'z1')], [B.x, B.y, z(B, 'z1')], [B.x, B.y, z(B, 'z0')]); f([B.x, B.y - t, z(B, 'z0')], [B.x, B.y - t, z(B, 'z1')], [A.x, A.y - t, z(A, 'z1')], [A.x, A.y - t, z(A, 'z0')]);
      f([A.x, A.y, z(A, 'z1')], [A.x, A.y - t, z(A, 'z1')], [B.x, B.y - t, z(B, 'z1')], [B.x, B.y, z(B, 'z1')]); f([B.x, B.y, z(B, 'z0')], [B.x, B.y - t, z(B, 'z0')], [A.x, A.y - t, z(A, 'z0')], [A.x, A.y, z(A, 'z0')]);
      if (i === n - 1) f([B.x, B.y, z(B, 'z0')], [B.x, B.y, z(B, 'z1')], [B.x, B.y - t, z(B, 'z1')], [B.x, B.y - t, z(B, 'z0')]);
      if (!i) f([A.x, A.y, z(A, 'z1')], [A.x, A.y, z(A, 'z0')], [A.x, A.y - t, z(A, 'z0')], [A.x, A.y - t, z(A, 'z1')]);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); o.push(new THREE.Mesh(S.creaseNormals ? (S.creaseNormals(g, 0.4) || g) : g, cube(1, 1, 1, R).material));
    if (!e) o.push(S.boltSet([[XR + 0.12, YH, s * 0.42]], 0.0254, 0.01, 'zinc', { head: 'hex' }));
    // Semelle du palier : plaque, butées réglables aux deux bouts, joues
    const zp = s * 0.68;
    o.push(ty([[-0.24, zp - 0.075], [0.235, zp - 0.075], [0.235, zp + 0.07], [-0.24, zp + 0.07]], 0.025, R, { y: -HP - 0.0125 }), ty([[-0.22, s * 0.62], [0.05, s * 0.62], [0.13, s * 0.45], [0.13, s * 0.3], [-0.06, s * 0.28], [-0.22, s * 0.44]][s > 0 ? 'slice' : 'reverse'](), 0.0127, R, { y: -HP - 0.032 }));
    for (const k of [1, -1]) o.push(tx([[zp - 0.055, -HP], [zp + 0.055, -HP], [zp + 0.055, -HP + 0.075], [zp - 0.055, -HP + 0.075]], 0.0127, R, { x: k * 0.222, trous: [[zp, -HP + 0.026, 0.0135]] }), ...[1, -1].map((j) => tz([[k * 0.216, -HP], [k * 0.165, -HP], [k * 0.165, -HP + 0.012], [k * 0.216, -HP + 0.072]].map((q) => q)[k > 0 ? 'reverse' : 'slice'](), 0.0095, R, { z: zp + j * 0.059 })));
    // Oreilles d'arrimage et joue du tube avant
    o.push(tx([[s * 0.56, -0.16], [s * 0.69, -0.16], [s * 0.69, -0.2], [s * 0.655, -0.36], [s * 0.6, -0.36], [s * 0.56, -0.24]][s > 0 ? 'reverse' : 'slice'](), 0.019, R, { x: 0.142, trous: [rr(0.03, 0.045, 0.014, 4, s * 0.625, -0.3)] }));
    // Marchepied : contremarches pliées et tôle de fond percée de deux rangées
    const m = tz(pliage([[-0.615, -0.57], [-0.615, -0.345], [-0.765, -0.345], [-0.765, -0.085], [-1.05, -0.085]], 0.008, 0.03), 0.28, R, { z: s * 0.638 });
    o.push(m, tz(conge([[-1.052, -0.494], [-0.892, -0.49], [-0.788, -0.587], [-0.61, -0.587], [-0.61, -0.36, 0.01], [-0.735, -0.335, 0.04], [-0.756, -0.1, 0.04], [-0.81, -0.075, 0.04], [-1.052, -0.075]], 0, 5), 0.0095, R, { z: s * 0.782, trous: [-0.115, -0.175, -0.235, -0.295, -0.355, -0.415].flatMap((y) => [[-1.02, y, 0.0068], [-0.84, y, 0.0068]]) }));
    // Chape du pied de vérin : contreplaque et deux joues
    const zv = s * c.zv;
    o.push(bloc(XR + 0.024, XR + 0.043, py - 0.09, py + 0.13, zv - 0.095, zv + 0.095, R, 0.002));
    for (const k of [1, -1]) o.push(tz([...arcs(px, py, 0.066, -100, 75, 16), [XR + 0.06, py + 0.115], [XR + 0.042, py + 0.115], [XR + 0.042, py - 0.066]], 0.027, R, { z: zv + k * 0.053, trous: [[px, py, 0.035]] }), bague(0.041, 0.035, zv + k * 0.053 - 0.015, zv + k * 0.053 + 0.015, 'steel', 'z', [px, py, 0], 30), cylE('z', zv + k * 0.053 - 0.014, zv + k * 0.053 + 0.014, 0.0045, px + 0.0, py + 0.075, 'black', 10));
  }
  // Tube avant de 8 × 6 sous les paliers, traverse arrière, règle de jauge, attaches de la garde
  o.push(bout([0.02, -0.262, -0.77], [0.02, -0.262, 0.77], 0.1524, 0.2), bloc(-0.72, -0.56, -0.5, -0.34, -0.425, 0.425, R, 0.02), bloc(0.0965, 0.122, -0.215, -0.19, -0.31, 0.31, R, 0.001), [-0.27, -0.09, 0.09, 0.27].map((z) => cylE('x', 0.1215, 0.1225, 0.0045, -0.2025, z, 'black', 10)));
  for (const s of [1, -1]) o.push(tz([[-0.12, -0.33], [-0.055, -0.33], [-0.055, -0.24], [-0.09, -0.19], [-0.12, -0.2]], 0.0127, R, { z: s * 0.17, trous: [[-0.092, -0.215, 0.009]] }));
  o.push(tx([[-0.17, -0.33], [0.17, -0.33], [0.17, -0.3], [-0.17, -0.3]], 0.0095, R, { x: -0.115 }));
  p('4', F(o), [0, 0, 0]);
  // Garde du réservoir d'air : tôle emboutie à quatre oreilles sous le pont
  const yg = -0.392, gd = conge([[-0.18, -0.4], [-0.09, -0.52, 0.04], [0.09, -0.5, 0.05], [0.12, -0.4, 0.04], [0.12, 0.4, 0.04], [0.09, 0.5, 0.05], [-0.09, 0.52, 0.04], [-0.18, 0.4]], 0, 6), bo = [[0.06, 0.46], [-0.06, 0.47], [0.06, -0.46], [-0.06, -0.47]];
  p('3', F(ty(gd, 0.0095, R, { y: yg, trous: [...bo.map(([x, z]) => [x, z, 0.0068]), arcs(0, 0, 0.06, 0, 350, 24).map(([x, z]) => [x, z * 1.5])] }), T(cube(0.09, 0.0095, 0.78, R), [-0.217, yg + 0.022, 0], [0, 0, -0.52])), [0.1, -0.4, 0]);
  const H = bo.map(([x, z]) => [[x, yg + 0.0245, z], [0, 1, 0]]), D = bo.map(([x, z]) => [[x, yg - 0.0048, z], [0, -1, 0]]), Lg = { leger: e };
  poses(api, '8', geoRond(0.0127), 'zinc', [...H, ...D], (i) => [0.1, i < 4 ? 0.12 : -0.46, 0], Lg); poses(api, '6', geoVis(0.0127, 0.0508), 'zinc', H, [0.1, 0.2, 0], { ...Lg, recul: 0.002 }); poses(api, '9', geoEcrou(0.0127), 'zinc', D, [0.1, -0.52, 0], { ...Lg, recul: 0.002 });
  // Axes de pied des vérins, bagues, vis d'arrêt
  const V3 = [];
  for (const [i, s] of [1, -1].entries()) {
    const z = s * c.zv, z1 = z + s * 0.0675;
    p('1', F(cylE('z', z - s * 0.069, z1, 0.0317, px, py, 'steel', 32), cylE('z', z1, z1 + s * 0.0095, 0.043, px, py, 'steel', 32), cylE('z', z1 + s * 0.009, z1 + s * 0.0102, 0.019, px, py, 'black', 20), tz([[px - 0.013, py + 0.03], [px + 0.013, py + 0.03], [px + 0.013, py + 0.074], [px, py + 0.086], [px - 0.013, py + 0.074]], 0.0095, 'steel', { z: z1 + s * 0.0048 })), [0, 0, s * 0.55], { noLabel: i > 0 });
    for (const k of [1, -1]) p('2', bague(0.0349, 0.0318, z + k * 0.053 - 0.0155, z + k * 0.053 + 0.0155, 'brass', 'z', [px, py, 0], 28), [0, 0, s * (0.35 + 0.08 * k * s)], { noLabel: i > 0 || k < 0 });
    V3.push([[px, py + 0.075, z1 + s * 0.0095], [0, 0, s]]);
  }
  poses(api, '7', geoRond(0.0095), 'zinc', V3, 0.62, Lg); poses(api, '5', geoVis(0.0095, 0.038), 'zinc', V3, 0.68, { ...Lg, recul: 0.0015 });
  return { view: { dir: [0.75, 0.55, -0.6], prises: {}, pivot: { paliers: [[0, -HP, 0.68], [0, -HP, -0.68]], dos: XR, piedsBascule: [[px, py, c.zv], [px, py, -c.zv]] } } };
}
// ---------------------------------------------------------------- P168, version à roues
export function P168std(api, { ensemble = false, dz = 0 } = {}) {
  const c = STD, p = api.part, e = ensemble, L = { leger: e };
  const g = poser(api, 'P170', [0, 0, 0], null, { ensemble, dz }); p('2', g, [0.9, 0.35, 0]);
  p('5', poser(api, 'P180', [0, 0, 0], null, { ensemble }), [0, 0, 0]);
  const prises = prisesDe(g); let n = 0;
  for (const [i, s] of [1, -1].entries()) {
    const A = [...c.pied, s * c.zv], B = [...c.lug, s * c.zv], v = bascule(A, B, { ensemble: e });
    p('3', axeX(G(v.corps), A, B, [0, 0, -1]), [0, 0.45, 0], { noLabel: i > 0 });
    v.coudes.forEach((l, j) => {
      const o = axeX(G(l.o), A, B, [0, 0, -1]); o.updateMatrixWorld(true); p('6', o, [0, 0.55, j ? 0.05 : -0.05], { noLabel: n++ > 0 });
      prises[`basc${s > 0 ? 'D' : 'G'}_${j ? 'tige' : 'fond'}`] = { p: V(l.q.p).applyMatrix4(o.matrix), d: V(l.q.d).transformDirection(o.matrix), male: true };
    });
    p('1', T(G(palier(e).clone()), [0, 0, s * 0.68]), [0.25, 0.25, 0], { noLabel: i > 0 }); p('4', T(G(collierA().clone()), [0, 0, s * 0.6]), [0.25, 0.25, -s * 0.12], { noLabel: i > 0 });
  }
  const VB = [], VS = [], VD = []; for (const s of [1, -1]) for (const x of [1, -1]) { VB.push([[x * 0.15, -HP + 0.046, s * 0.68], [0, 1, 0]]); VS.push([[x * 0.2285, -HP + 0.026, s * 0.68], [x, 0, 0]]); }
  for (const s of [1, -1]) for (const [z, y] of [[0.54, YH - 0.08], [0.54, YH - 0.24], [0.54, YH - 0.4], [0.32, YH - 0.08], [0.32, YH - 0.24], [0.54, YH - 0.56]]) VD.push([[XR + 0.0254, y, s * z], [1, 0, 0]]);
  poses(api, '10', geoRond(0.0254), 'zinc', VD, [0.14, 0, 0], L); poses(api, '7', geoVis(0.0254, e ? 0.03 : 0.0889), 'zinc', VD, [0.2, 0, 0], { ...L, recul: 0.004 });
  const DS = VB.map(([[x, , z]]) => [[x, -HP - 0.0385, z], [0, -1, 0]]);
  poses(api, '11', geoRond(0.0254), 'zinc', [...VB, ...DS], (i) => [0.25, i < 4 ? 0.3 : -0.12, 0], L); poses(api, '8', geoVis(0.0254, 0.1397), 'zinc', VB, [0.25, 0.4, 0], { ...L, recul: 0.004 }); poses(api, '13', geoEcrou(0.0254, 0.022), 'zinc', DS, [0.25, -0.2, 0], { ...L, recul: 0.004 });
  poses(api, '12', geoEcrou(0.0254, 0.014), 'zinc', VS, 0.1, L); poses(api, '9', geoVis(0.0254, e ? 0.05 : 0.0762, 'carre'), 'steel', VS, 0.18, { ...L, recul: 0.034 });
  return { view: { dir: [0.75, 0.4, -0.65], prises, pivot: { paliers: [[0, -HP, 0.68], [0, -HP, -0.68]], dos: XR } } };
}
