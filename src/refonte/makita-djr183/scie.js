// La scie elle-même (P01) : coque moulée relevée point par point sur la vue de côté P02, largeurs lues sur la photo
// de trois quarts P01. Relevé et hypothèses : RELEVE.md.
//
// Repère de l'outil, en millimètres : X du patin (x = 0) vers l'arrière, Y vers le haut depuis l'axe du coulisseau,
// Z vers le flanc de la photo. Modèle en mètres, lame vers −X, point le plus bas à Y = 0.
import * as THREE from 'three';
import { mat } from '../../viewer/materials.js';
import { creaseNormals } from '../../viewer/shapes.js';
import {
  MM, affiner, raffiner, arrondir, bloc, boite, borne, cercle, courbe, croise, dans, decouper, fond, fusion, galbe, geometrie, lame, ligne, mailler, tour,
} from '../_scies/coque.js';
import { image } from '../_niveaux/forme.js';
import { MAT, piece } from './matieres.js';

/** Données publiées par Makita. */
export const PUBLIE = { longueur: 398, course: 13, cadence: 3000, capacite: 50 };
/** Lame de 6 po, soie universelle de 1/2 po (supposée). bas : ligne des dents sous l'axe. */
export const LAME = { long: 152, sortie: 126, large: 19, ep: 0.9, bas: -11 };
/** Hauteur de l'axe du coulisseau au-dessus du point le plus bas (avant de l'embase). */
export const AXE = 141;

// Vignette P02 : axe du coulisseau à 126 px, patin à 163 px, bout de la batterie à 925 px = 398 mm.
const K = 398 / 762;
const px = (x, y, r) => [(x - 163) * K, (126 - y) * K, ...(r === undefined ? [] : [r])];
const poly = (pts, r = 0.8) => arrondir(pts.map((p) => px(...p)), r);

// ------------------------------------------------------------------ volumes

const HAUT = courbe([[24, 45.4], [40, 45.2], [50, 44.8], [56, 42.6], [61, 39.4], [66.3, 34], [71.5, 30.6], [80, 28.9], [92, 28.2], [103, 29], [112, 32.2], [121, 33.4], [134, 32.4], [150, 28], [160, 25.2], [176, 24.2], [207, 24], [212, 25.6], [218, 26.2], [240, 26.1], [262, 24.4], [275, 20.6], [283, 14], [292, 4]], 3);
const BAS = courbe([[24, -45.6], [30, -45.2], [45.4, -41.6], [53, -37.2], [61, -33.4], [75, -33.2], [96, -34], [104, -38], [113, -40.6], [125, -41.2], [206, -42.4], [211, -48], [215.5, -52.6], [225, -52.6], [231, -47.6], [236, -41], [242, -35], [250, -32], [270, -30], [292, -24]], 2);
const LARG = courbe([[24, 31.5], [36, 31.5], [44, 30.6], [54, 27.4], [66, 25.6], [80, 25.4], [96, 27], [112, 30.4], [130, 32], [200, 32], [235, 31], [262, 27.5], [280, 21], [292, 14]], 5);
const EXPO = courbe([[24, 4.1], [46, 3.7], [74, 2.9], [130, 2.8], [240, 2.8], [292, 2.2]], 4);
/** Bouche du nez : bord avant, en creux à la hauteur du coulisseau. */
const BOUCHE = courbe([[-50, 26.5], [-40, 28.6], [-30, 34.5], [-18, 44.5], [-8, 49.4], [4, 50.4], [12, 48], [22, 43.2], [32, 40.6], [50, 40.4]], 1.2);

// Poignée : axe descendant à 44° ; u le long de l'axe, v en travers.
const [cu, su] = [Math.cos((44 * Math.PI) / 180), Math.sin((44 * Math.PI) / 180)];
const vH = courbe([[185, 190], [205, 198], [215, 199.6], [232, 201], [252, 202.6], [275, 202], [296, 199.8], [320, 200]], 4);
const vB = courbe([[185, 149], [201, 150.2], [236, 153.4], [250, 156.4], [264, 159.6], [281, 161.3], [320, 160]], 4);
const lP = courbe([[185, 25], [205, 24], [225, 20], [250, 17.8], [280, 17.4], [300, 19], [320, 22]], 4);

// Embase : inclinée de 32° (arrière relevé), s de l'avant vers l'arrière, t vers le bas.
const [ce, se] = [Math.cos((32 * Math.PI) / 180), Math.sin((32 * Math.PI) / 180)];
const E0 = [284.5, -112.5];
const EMB = { long: 94, ep: 35, demi: 38 };
const st = (x, y) => { const a = x - E0[0], b = y - E0[1]; return [a * ce + b * se, a * se - b * ce]; };
const deST = (s, t) => [E0[0] + s * ce + t * se, E0[1] + s * se - t * ce];

/** Renflement du carter autour du cadre : pli doux moulé dans la même coque, sans joint (P01, P02). */
const BOSSE = dans(poly([[690, 92, 2], [470, 91, 14], [425, 95, 14], [385, 108, 16], [368, 128, 12], [364, 158, 12], [370, 180, 10], [390, 191, 10], [690, 193, 2]], 2));
/** Plis moulés sur le flanc du nez (P02). */
const PLIS = [[91, 279, 338], [161, 281, 337], [172, 279, 339]].map(([y, a, b]) => ligne([px(a, y), px(b, y)]));
const marche = (t) => { const u = borne(t); return u * u * (3 - 2 * u); };
const RAINURES = [0, 1, 2].map((i) => ligne([px(716 + i * 14, 222 - i * 10), px(776 + i * 8, 288 - i * 11)]));

function corps(x, y, z) {
  const h = HAUT(x), b = BAS(x);
  let c = galbe(y - (h + b) / 2, z, (h - b) / 2, LARG(x), EXPO(x));
  c = croise(c, x - 284, 8);
  if (x > 98 && x < 262 && y > -40 && y < 24 && c < 8) c -= 1.2 * marche(BOSSE(x, y) / 3.4 + 0.5) * (1 - marche((x - 205) / 45)) * borne((Math.abs(z) - 6) / 8);
  if (x > 56 && x < 96 && Math.abs(z) > 10 && c < 6) { const d = Math.min(...PLIS.map((p) => p(x, y))); if (d < 3) c += 0.55 * Math.exp(-((d / 1.1) ** 2)); }
  // Collerette en saillie de 1,6 mm derrière la face avant, marche franche (P02).
  if (x < 75) c -= 1.6 * marche((BOUCHE(y) + 9 - x) / 1.5 + 0.5);
  // Face avant coupée net : collerette à arête vive.
  c = croise(c, (BOUCHE(y) - x) * 0.85, 0.5);
  return c;
}
function creuxNez(x, y, z) {
  const f = borne((x - 24) / 42), k = 1 - 0.3 * f * f;
  return Math.max(galbe(y - (HAUT(x) + BAS(x)) / 2 - 1, z, ((HAUT(x) - BAS(x)) / 2 - 3.6) * k, (LARG(x) - 3.4) * k, 3.9), x - 72);
}
function poignee(x, y, z) {
  const u = x * cu - y * su, v = x * su + y * cu;
  const h = vH(u), b = vB(u);
  let c = galbe(v - (h + b) / 2, z, (h - b) / 2, lP(u), 2.35);
  c = croise(c, Math.max(188 - u, u - 306), 6);
  return c;
}
function embase(x, y, z) {
  const [s, t] = st(x, y);
  let c = boite(s - EMB.long / 2, t - EMB.ep / 2 - 6, z, EMB.long / 2, EMB.ep / 2 + 6, EMB.demi, 6);
  c = croise(c, t - EMB.ep, 2);
  // Pans coupés nets aux coins avant et sous l'avant (P01).
  c = croise(c, (Math.abs(z) - EMB.demi + 11 - s) * 0.707, 1.5);
  c = croise(c, (t - EMB.ep + 6 - s) * 0.707, 1.5);
  // Dessus bombé, plus bas vers l'avant et sur les flancs.
  c = croise(c, 2.2 - t + (s > 50 ? 0 : ((50 - s) / 50) ** 2 * 7) + (z / 38) ** 2 * 6, 8);
  // Logement de la batterie, ouvert vers l'arrière et vers le bas.
  return croise(c, -boite(s - 60, t - 34, z, 54, 14, 31.5, 2), 1.2);
}
function coque(x, y, z) {
  let c = 1e3;
  if (x < 300) c = corps(x, y, z);
  if (x > 215) c = fond(c, poignee(x, y, z), 9);
  if (x > 262) c = fond(c, embase(x, y, z), 8);
  if (x < 80) c = croise(c, -creuxNez(x, y, z), 0.5);
  return c;
}

// ------------------------------------------------------------------ régions (vue de côté)

const g2 = (p, r) => { const f = dans(poly(p, r)); return (x, y) => f(x, y); };
const NEZ = courbe([[-60, 88], [-34, 91.5], [-20, 95.2], [-2, 98.8], [8, 102.4], [15, 106.5], [20, 112], [24, 119], [28, 122], [60, 122.4]]);
const dNez = (x, y) => (NEZ(y) - x) * 0.85;
// Cadre noir en C, qui rejoint le dessus noir de l'arrière.
const CADRE = g2([[470, 107, 14], [447, 116, 14], [444, 141, 14], [448, 168, 12], [470, 175, 14], [510, 177, 20], [566, 184, 2], [600, 184], [600, 121], [564, 121], [564, 97.6], [500, 103, 20]]);
const ARRIERE = g2([[570, 40], [565, 92, 6], [563.4, 98], [563.4, 108], [588, 108], [588, 140], [622, 140], [622, 178, 3], [640, 187, 4], [696, 233, 3], [690, 246], [700, 420], [1000, 420], [1000, 40]]);
const PANNEAU = g2([[478, 123, 3], [566, 119, 2], [623, 118, 3], [625, 150], [621, 176], [644, 187, 6], [699, 231, 2], [688, 238, 2], [640, 199, 10], [622, 199, 8], [606, 224, 5], [599, 224], [598, 163, 1], [476, 160, 3], [473, 140, 6]]);
const PATTE = g2([[568, 185, 1], [597, 185, 1], [596, 226, 3], [575, 226, 3], [569, 205, 3]]);
const rangee = (x, y, n, pas, l, h, inc = 0) => Array.from({ length: n }, (_, i) => dans(arrondir([px(x + i * pas + inc * h, y), px(x + i * pas + l + inc * h, y), px(x + i * pas + l, y + h), px(x + i * pas, y + h)], 0.75, 3)));
const plusPres = (L) => (x, y) => { let v = -1e3; for (const f of L) v = Math.max(v, f(x, y)); return v; };
const OUIES = plusPres([
  ...rangee(414, 114, 4, 8.8, 4.3, 7, 0.25), ...rangee(413, 125, 4, 8.8, 4.3, 7, 0.25),
  ...rangee(413, 153, 4, 8.8, 4.3, 7, -0.25), ...rangee(415, 164, 4, 8.8, 4.3, 7, -0.25),
  ...rangee(569, 104, 4, 8, 3.8, 12), ...rangee(567, 167, 4, 7.6, 3.7, 9), ...rangee(626, 96, 4, 8, 4, 10, 0.3),
  ...[[616, 134], [616, 145], [614, 155]].map(([x, y]) => dans(cercle(...px(x, y), 1.35, 10))),
]);
const LANGUETTES = g2([[565, 103, 1], [601, 103, 1], [601, 119.5], [565, 119.5]]);
const FENETRE = g2([[284, 121, 1.5], [313, 121, 1.5], [310, 153, 1.5], [282, 153, 1.5]]);
const VITRE = g2([[293, 123.5, 1], [310.5, 123.5, 1], [308, 150.5, 1], [292, 150.5, 1]]);
const BANDE = g2([[727, 176, 2], [735, 170, 2], [768, 188, 4], [789, 206, 3], [793, 224, 2], [806, 231, 2], [811, 262, 1], [806, 262, 1], [793, 238, 3], [774, 214, 4], [745, 196, 4]]);
const B0 = px(636, 174.5);
const PUITS = (x, y) => 5.6 - Math.hypot(x - B0[0], y - B0[1]);
const flanc = (f) => (x, y, z) => Math.min(f(x, y), (Math.abs(z) - 7) * 0.7);
// Embase : jupe turquoise en équerre (avant, puis bande montante), filet du bas.
const JUPE = dans(arrondir([[-20, 15.5], [16, 15.5, 6], [22, 14, 4], [66, 7, 2], [77, 16.5, 2], [30, 24, 5], [22, 37], [-20, 37]], 1));
const FILET = (s, t) => Math.min(t - 28.5, s + 4);
const dJupe = (x, y) => { const [s, t] = st(x, y); return Math.max(JUPE(s, t), FILET(s, t)); };
const LOGE = (x, y, z) => { const [s, t] = st(x, y); return Math.min(s - 5.4, t - 19.2, 32.2 - Math.abs(z), 33.5 - t); };
const LUNULE = (x, y, z) => { const [s, t] = st(x, y); return Math.min(9 - Math.hypot((s - 25) / 1.45, Math.abs(z) - 24), 20 - t); };

// ------------------------------------------------------------------ patin (tôle emboutie)

// Mesuré sur P02, de y = 43 à 211 px : tôle vue de chant de 16 à 19 px (8,4 à 10 mm) du haut jusqu'au crochet ; le bas recule
// de 13 px à 206 px et finit en languette de 15 px (8 mm). C'est l'aile repliée tout autour qui fait paraître le patin épais.
const cambre = (y) => (y < -29 ? ((-29 - y) / 12.8) ** 2 * 6.8 : 0) + (y > 32 ? ((y - 32) / 12) ** 2 * 1.8 : 0);
/**
 * Cadre du patin : tôle de 2 mm emboutie, pli avant doux, aile repliée tout autour (P01, P02). Vu de face (P01) : sommet
 * étroit, pans jusqu'à la pleine largeur, puis le bas se resserre en lèvre qui s'enroule vers l'arrière ; une fente longue
 * et étroite laisse passer la lame, le reste est plein.
 */
function cadrePatin() {
  const ep = 2, R = 4;
  /** Contour en étoile autour du centre : rayon par le lancer d'un rayon, normale par la corde. */
  const etoile = (pts) => (a) => {
    const c = Math.cos(a), s = Math.sin(a);
    let m = 1e9;
    for (let i = 0; i < pts.length; i++) {
      const [p, q] = [pts[i], pts[(i + 1) % pts.length]], e = [q[0] - p[0], q[1] - p[1]], k = c * e[1] - s * e[0];
      if (Math.abs(k) < 1e-9) continue;
      const u = (p[0] * e[1] - p[1] * e[0]) / k, v = (p[0] * s - p[1] * c) / k;
      if (u > 0 && v >= -1e-6 && v <= 1 + 1e-6) m = Math.min(m, u);
    }
    return [m * c, m * s];
  };
  const contour = (L, r) => arrondir([...L, ...L.map(([y, z, q]) => [y, -z, q]).reverse()], r, 7);
  const pE = contour([[43.4, 8.5, 4], [38.5, 13.5, 6], [24, 20.8, 14], [-21, 21.2, 12], [-34, 15.6, 9], [-44.4, 9.6, 5]], 5);
  const pI = contour([[34, 4, 3.5], [29.5, 7, 4], [-19, 7.3, 4], [-24.5, 4.2, 3.5]], 3.5), ext = etoile(pE), int = etoile(pI);
  // Rangs : les coins des deux contours et un pas régulier, pour que les pans restent nets et les arrondis ronds.
  const A = [...[...pE, ...pI].map(([y, z]) => (Math.atan2(z, y) + 2 * Math.PI) % (2 * Math.PI)), ...Array.from({ length: 72 }, (_, i) => (i * Math.PI) / 36)].sort((x, y) => x - y).filter((x, i, T) => !i || x - T[i - 1] > 0.012);
  const N = A.length;
  const aile = (y) => 9 - 2 * borne((y - 34) / 8) - 2.6 * borne((-35 - y) / 9); // profondeur de l'aile
  // [bord extérieur (1) ou fenêtre (0), retrait vers la tôle, profondeur (négative : depuis le bout de l'aile), arête].
  const arc = [0, 1, 2, 3, 4, 5].map((i) => { const a = (i * Math.PI) / 10; return [1, R * (1 - Math.cos(a)), R * (1 - Math.sin(a)), i === 3 ? -0.9 : i === 2 || i === 4 ? -0.6 : 0]; });
  const sec = [[1, 0.8, -0.001, -0.5], [1, 0.2, -0.25, -0.9], [1, 0, -0.9, 0], ...arc, [0, 1.9, 0, 0], [0, 0.8, 0.22, -0.5], [0, 0.2, 0.8, -0.6], [0, 0, 1.6, 0], [0, 0.5, ep, 0], [1, R + 1.5, ep, 0.5], [1, ep + 0.4, R - 0.2, 1], [1, ep, R + 1.4, 0.4], [1, ep, -0.4, 0]];
  const P = [], T = [], F = [], m = sec.length;
  for (let i = 0; i <= N; i++) {
    const a = A[i % N], C = [ext, int].map((f) => {
      const p = f(a), q = f(a + 0.004), s = f(a - 0.004), u = [q[0] - s[0], q[1] - s[1]], l = Math.hypot(...u);
      return { p, n: [u[1] / l, -u[0] / l] };
    });
    for (const [e, r, x, f] of sec) {
      const { p, n } = C[e ? 0 : 1], k = e ? -r : r, y = p[0] + n[0] * k, z = p[1] + n[1] * k, h = aile(p[0]);
      P.push(((x < 0 ? h + x : x) + cambre(y)) * MM, y * MM, z * MM); F.push(f, 0);
    }
  }
  for (let i = 0; i < N; i++) for (let k = 0; k < m; k++) {
    const p = i * m + k, q = i * m + ((k + 1) % m);
    T.push(p, q, p + m, p + m, q, q + m);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('aFil', new THREE.Float32BufferAttribute(F, 2));
  g.setIndex(T);
  return creaseNormals(g, 0.6);
}
/** Pied : semelle en U qui file sous le nez. */
const pied = (x, y, z) => croise(boite(x - 32, y + 21.5, z, 30.5, 6.5, 11, 2.5), -boite(x - 36, y + 17, z, 25, 6, 7.6, 1), 1);

// ------------------------------------------------------------------ interrupteurs

const LBAS = courbe([[96, -36], [103, -41], [113, -46.6], [124, -49.4], [150, -50.4], [185, -49.2], [208, -47.4], [214, -46]]);
function levier(x, y, z) {
  const b = LBAS(x);
  let c = croise(galbe(y - (b - 34) / 2, z, (-34 - b) / 2, 17.5, 4), Math.max(99 - x, x - 212), 2);
  c = croise(c, 0.8 - Math.abs(x - 146), 0.8); // joint entre les deux moitiés du levier
  return c;
}
const contourGachette = dans(poly([[604, 192], [628, 186], [700, 233], [686, 237, 3], [664, 230, 3], [640, 216, 6], [622, 211, 4], [608, 215, 3]], 2));
const gachette = (x, y, z) => croise(-contourGachette(x, y), Math.abs(z) - 9.5, 4);

// ------------------------------------------------------------------ géométries (construites une seule fois)

let G = null;
function geometries() {
  if (G) return G;
  let M = mailler(coque, [23, -146, 0], [392, 50, 42], 4, { miroir: true, vif: true });  // Mailles fines là où l'œil s'arrête : collerette, puis congés du reste.
  M = raffiner(M, (x, y, z) => (x < 80 && creuxNez(x, y, z) > 0.6 ? Math.min(Math.abs(BOUCHE(y) + 9 - x), Math.abs(BOUCHE(y) - x)) : 99), 0.9, 2);
  // Plis doux : mailles serrées le long de la pente du renflement et des plis du nez.
  M = raffiner(M, (x, y, z) => (x > 96 && x < 250 && Math.abs(z) > 7 ? BOSSE(x, y) : 99), 2.2, 1);
  M = raffiner(M, (x, y, z) => (x > 54 && x < 98 && Math.abs(z) > 10 ? Math.min(...PLIS.map((p) => p(x, y))) : 99), 1.2, 2);
  M = affiner(M, 0.36, 0.8, 1, (x, y, z) => x < 80 && creuxNez(x, y, z) > -0.2);
  M = affiner(M, 0.6, 1.8, 1, (x, y, z) => x > 80 && !(x > 285 && LOGE(x, y, z) > -1));  const D = decouper(M, [
    { nom: 'gorge', d: (x, y, z) => (x < 80 ? Math.min(1.1 - Math.abs(creuxNez(x, y, z)), (x - BOUCHE(y) - 0.3) * 0.85) : -20), off: 0, r: 0, flanc: 0.1, uni: true },
    { nom: 'loge', d: (x, y, z) => (x > 285 ? LOGE(x, y, z) : -50), off: 0, r: 0, flanc: 0.5 },
    { nom: 'ouies', d: flanc((x, y) => (x > 125 && x < 262 && y > -28 && y < 18 ? OUIES(x, y) : -20)), off: -2.2, r: 0, flanc: -2.35, fin: 0.62, passes: 3, uni: true },
    { nom: 'vitre', d: flanc((x, y) => (x < 85 ? VITRE(x, y) : -20)), off: -0.7, r: 0.4, flanc: 1.5, fin: 1.5 },
    { nom: 'fenetre', d: flanc((x, y) => (x < 85 ? FENETRE(x, y) : -20)), off: -2, r: 0, flanc: 0.2 },
    { nom: 'nez', d: dNez, off: 0, r: 0.9 },
    { nom: 'puits', d: flanc(PUITS), off: -1.8, r: 0, flanc: 0.2, fin: 1.4 },
    { nom: 'patte', d: flanc(PATTE), off: 1.2, r: 1, flanc: 3, fin: 2.4, passes: 1 },
    { nom: 'languettes', d: flanc(LANGUETTES), off: 0.3, r: 0.5 },
    { nom: 'panneau', d: flanc(PANNEAU), off: 0.5, r: 0.8, fin: 2.6 },
    { nom: 'cadre', d: flanc(CADRE), off: 0.9, r: 1.1 },
    { nom: 'bande', d: flanc((x, y) => (x > 280 ? BANDE(x, y) : -20)), off: 0.2, r: 0.5, fin: 1.8 },
    { nom: 'rainures', d: flanc((x, y) => (x > 280 && y < -40 ? 0.9 - Math.min(...RAINURES.map((r) => r(x, y))) : -20)), off: -0.7, r: 0, flanc: 0.1, fin: 2 },
    { nom: 'jupe', d: (x, y) => (x > 270 ? dJupe(x, y) : -20), off: 0.2, r: 0.8 },
    { nom: 'lunule', d: (x, y, z) => (x > 280 && x < 340 && y < -70 ? LUNULE(x, y, z) : -20), off: 1.1, r: 1.1, fin: 2, passes: 1 },
    { nom: 'arriere', d: (x, y) => ARRIERE(x, y), off: 0.6, r: 0.9 },
  ]);
  // Lame : dents crochues à pointe vive, dos droit puis fuyant sur le dernier quart (P01), bout entaillé ; soie dans le manchon.
  const xf = -LAME.sortie, pas = 4.2, dents = [];
  for (let x = xf + 1; x < 14; x += pas) dents.push([x, LAME.bas], [x + 1.5, LAME.bas + 1.1], [x + 2.7, LAME.bas + 2.7], [x + 3.5, LAME.bas + 2.9], [x + pas - 0.35, LAME.bas + 2.1]);
  const contour = [...dents, [16, LAME.bas + 2.5], [18, -6.3], [26, -6.3], [26, 6.3], [19, 6.3], [16, 8], [-95, 8], [-96.5, 7.6], [xf + 3, -4.2], [xf - 0.5, -4.9], [xf + 2.2, -7.6]];
  G = {
    D,
    lame: lame(contour, LAME.ep, 0.18),
    cadre: cadrePatin(),
    pied: bloc(pied, [0, -30, 0], [64, -12, 13], 1.8, { miroir: true, vif: true }),
    levier: bloc(levier, [96, -54, 0], [215, -30, 20], 2.2, { miroir: true }),
    gachette: bloc(gachette, [228, -62, 0], [284, -28, 11], 1.8, { miroir: true }),
  };
  return G;
}

// ------------------------------------------------------------------ marquage de la lame

const MARQUE = { x0: -84, x1: -3, y0: -6.2, y1: 6.6 }; // place de l'impression sur le flanc, mm
/** Impression blanche, d'un seul tenant (image à niveaux de détail : elle ne scintille pas de loin). */
function dessiner(c, l, h) {
  const k = l / (MARQUE.x1 - MARQUE.x0), X = (x) => (x - MARQUE.x0) * k, Y = (y) => (MARQUE.y1 - y) * k;
  c.fillStyle = '#000'; c.fillRect(0, 0, l, h);
  c.fillStyle = c.strokeStyle = '#fff'; c.textBaseline = 'alphabetic';
  const ecrire = (t, x, y, haut, large, style = 'bold') => { c.save(); c.font = `${style} ${haut * 1.39 * k}px Arial, "Liberation Sans", sans-serif`; c.translate(X(x), Y(y)); c.scale((large * k) / c.measureText(t).width, 1); c.fillText(t, 0, 0); c.restore(); };
  ecrire('152 mm', -34, -2.3, 6, 28, 'italic bold');
  ecrire('6 po', -59, 0.6, 3.3, 10.5);
  ecrire('SOIE 1/2 po', -59, -3.4, 2.4, 21.5);
  c.lineWidth = 0.55 * k; c.beginPath(); c.moveTo(X(-46), Y(1.2)); c.lineTo(X(-37), Y(1.2)); c.stroke();
  // Pictogramme : bout de bois et ses cernes, dans un carré.
  c.lineWidth = 0.6 * k; c.beginPath(); c.roundRect(X(-73.5), Y(4.6), 8.6 * k, 8.6 * k, 1.4 * k); c.stroke();
  for (const r of [0.9, 2, 3.1]) { c.beginPath(); c.arc(X(-69.2), Y(0.3), r * k, 0, 7); c.stroke(); }
  c.fillRect(X(-83), Y(-4.2), 24 * k, 0.6 * k);
}
let encreLame = null;
function marques() {
  const g = new THREE.Group(), l = MARQUE.x1 - MARQUE.x0, h = MARQUE.y1 - MARQUE.y0;
  if (typeof document === 'undefined') return g;
  encreLame ||= Object.assign(new THREE.MeshStandardMaterial({ color: 0xdfe5e4, roughness: 0.55, metalness: 0, alphaMap: image(1600, Math.round((1600 * h) / l), dessiner), transparent: true, opacity: 0.94, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), { name: 'djr183-marque' });
  for (const s of [1, -1]) {
    const o = piece(new THREE.PlaneGeometry(l * MM, h * MM).rotateY(s > 0 ? 0 : Math.PI).translate(((MARQUE.x0 + MARQUE.x1) / 2) * MM, ((MARQUE.y0 + MARQUE.y1) / 2) * MM, s * (LAME.ep / 2 + 0.05) * MM), encreLame);
    o.renderOrder = 1; g.add(o);
  }
  return g;
}

/** P01 : la scie seule. */
export function P01(api) {
  const S = api.S, { D, ...g } = geometries();
  const vus = new Set();
  const put = (ref, obj, ec, o = {}) => { obj.position.y += AXE * MM; api.part(ref, obj, ec, { noLabel: vus.has(ref), ...o }); vus.add(ref); return obj; };
  const p = (morceaux, m, cotes) => piece(geometrie(morceaux, cotes), m);
  const { turquoise, gomme, noir, creux } = MAT;

  // Pièces mobiles : coulisseau sorti, à bout de course avant.
  put('1', S.group(piece(g.lame, MAT.lame()), marques()), [-0.16, 0, 0]);
  put('2', S.group(piece(g.cadre, MAT.tole()), piece(g.pied, MAT.tole())), [-0.1, -0.03, 0]);
  const vis = S.group(piece(tour([[0, 0], [0, 4], [0.5, 4.5], [5, 4.5], [5, 0]], 28), mat('blackOxide')), piece(tour([[-0.05, 0], [-0.05, 2.3]], 6), creux()));
  vis.rotation.z = Math.PI / 2; vis.position.set(43 * MM, -34 * MM, 0);
  put('3', vis, [-0.03, -0.08, 0]);

  // Serre-lame : corps, manchon tournant cannelé, col arrière, ergot de commande bleu.
  const manchon = S.group(
    piece(fusion(tour([[11.5, 0], [11.5, 9], [12.5, 10.8], [15, 11.6], [15, 14.2], [16, 15.2], [27, 15.2], [28.4, 14.2], [28.4, 12.6], [31, 12.2], [32, 11], [32, 0]], 56),
      ...Array.from({ length: 18 }, (_, i) => new THREE.BoxGeometry(9 * MM, 0.9 * MM, 1.7 * MM).translate(21.6 * MM, 15.4 * MM, 0).rotateX((i * Math.PI) / 9))), noir()),
    piece(fusion(lame([[11.4, -6.6], [11.6, -6.6], [11.6, 6.6], [11.4, 6.6]], 1.6)), creux()),
  );
  const ergot = piece(bloc((x, y, z) => fond(boite(x - 21, y - 17.5, z, 6, 4.5, 8.5, 1.6), boite(x - 21, y - 23, z, 5, 5.2, 4.6, 1.2), 2), [12, 11, 0], [30, 30, 11], 1.4, { miroir: true }), MAT.bleu());
  manchon.add(ergot);
  manchon.rotation.x = 0.18; // l'ergot penche vers le flanc de la photo
  put('4', manchon, [-0.055, 0.05, 0]);
  put('5', S.group(piece(tour([[30, 0], [30, 6], [30.6, 6.5], [92, 6.5], [92, 0]], 40), mat('steel')), piece(tour([[33, 7.6], [33, 8.6], [35.5, 8.6], [35.5, 6.4]], 40), mat('blackOxide'))), [-0.03, 0, 0]);

  put('6', S.group(p(D.nez, gomme()), p(D.gorge, noir()), p(D.fenetre, creux()), p(D.vitre, turquoise()),
    piece(tour([[66, 14], [64, 13.4], [64, 9], [66, 7], [72, 7]], 40), gomme())), [-0.045, 0.02, 0]);
  const lampe = S.group(piece(tour([[57.2, 0], [57.4, 2.4], [58.6, 3.4], [66, 3.4]], 24), mat('lamp')), piece(tour([[58.4, 3.4], [57.6, 4.6], [60, 5.2], [68, 5.2]], 24), noir()));
  lampe.position.y = -17.5 * MM;
  put('7', lampe, [-0.075, -0.05, 0]);

  // Ouïes : le fond noir de chaque groupe va avec sa pièce ; tout est posé avec le carter.
  put('8', S.group(p(D.reste, turquoise()), p(D.ouies, creux()), p(D.languettes, turquoise())), [0, 0.07, 0]);
  for (const s of [1, -1]) put('9', S.group(p(D.cadre, gomme(), [s]), p(D.panneau, turquoise(), [s])), [0, 0.02, s * 0.07]);
  put('10', S.group(piece(g.levier, noir()), p(D.patte, noir()),
    ...[116, 147].map((x) => piece(lame(arrondir([[x - 2.5, -47], [x + 2.5, -47], [x + 1.6, x < 120 ? -52.4 : -51.6], [x - 0.8, x < 120 ? -52.4 : -51.6]], 0.5), 11, 0.3), noir()))), [0, -0.06, 0]);
  put('11', S.group(piece(bloc((x, y, z) => boite(x - 131, y + 49.6, z, 11, 2.6, 7, 1.6), [118, -54, 0], [144, -45, 9], 1.6, { miroir: true }), gomme())), [0, -0.095, 0]);
  put('12', S.group(p([D.arriere, D.rainures], gomme()), p(D.bande, turquoise()), p(D.lunule, gomme())), [0.05, 0.03, 0]);
  put('13', S.group(piece(g.gachette, noir())), [0.02, -0.07, 0]);
  const bouton = S.group(piece(tour([[-31.8, 0], [-31.8, 3.4], [-31, 4.3], [31, 4.3], [31.8, 3.4], [31.8, 0]], 32).rotateY(Math.PI / 2), noir()));
  bouton.position.set(B0[0] * MM, B0[1] * MM, 0);
  put('14', bouton, [0.02, 0, 0.09]);
  G.puits ||= geometrie(D.puits);
  bouton.add(piece(G.puits.clone().translate(-B0[0] * MM, -B0[1] * MM, 0), creux()));

  // Embase : jupe, glissières en L, bornier et lames de contact (interface supposée).
  const dansEmbase = (s, t, z, a, b, c, m, r = 0.8) => {
    const o = S.box(2 * a * MM, 2 * b * MM, 2 * c * MM, m, { r: r * MM }), [x, y] = deST(s, t);
    o.position.set(x * MM, y * MM, z * MM); o.rotation.z = (32 * Math.PI) / 180;
    return o;
  };
  const emb = S.group(p(D.jupe, turquoise()), p(D.loge, noir()));
  for (const s of [1, -1]) emb.add(dansEmbase(56, 31.5, s * 28.6, 36, 1.6, 3.6, noir()), dansEmbase(56, 26, s * 31, 36, 6, 1.3, noir()));
  emb.add(dansEmbase(36, 24.5, 0, 12, 4.6, 19, noir(), 1.5));
  for (const z of [-13, -4.3, 4.3, 13]) emb.add(dansEmbase(50, 25.4, z, 8, 2.6, 0.45, mat('brass'), 0.2));
  put('15', emb, [0.09, -0.06, 0]);

  return { view: { dir: [-0.6, 0.45, 1], section: { axis: 'z', pos: 0.5 } } };
}
