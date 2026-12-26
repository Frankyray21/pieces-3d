// Clé à tuyau droite, dessinée une fois en proportions puis bâtie aux cotes de chaque grandeur : longueur, largeur de tête
// et diamètre de l'écrou de la fiche ; section du manche réglée pour que la masse égale le poids du catalogue.
// Repère d'une clé (m) : X du dos vers l'ouverture des mâchoires (0 à la largeur de tête), Y du bout du manche vers la
// tête (0 à la longueur), Z l'épaisseur, centrée. Voir RELEVE.md.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { creaseNormals, facesPlanes } from '../../viewer/shapes.js';
import { etat } from '../_cles/matiere.js';
import { reunir, couper, croiser, epaissir, polygone, pas, courbe, mailler, geometrie, volume, marque, doux, forger } from './maillage.js';

export const IN = 0.0254;
const LB = 0.45359237, FONTE = 7100, ACIER = 7850;

// Grandeur (po) : n° de catalogue, longueur, largeur, épaisseur à l'écrou (po), poids (lb), diamètre extérieur du plus gros
// tuyau (po, dimension normalisée de la capacité), réglages k de la section du manche et e
// de l'épaisseur de la tête (calculés une fois : voir RELEVE.md).
export const FICHE = {
  6: { pn: '31000', L: 5.6, W: 1.89, T: 0.77, lb: 0.5, od: 1.05, k: 0.547, e: 0.72 },
  8: { pn: '31005', L: 7.4, W: 2.0, T: 0.85, lb: 0.75, od: 1.315, k: 0.739, e: 0.78 },
  10: { pn: '31010', L: 9.8, W: 2.65, T: 1.2, lb: 1.75, od: 1.9, k: 0.598, e: 0.76 },
  14: { pn: '31020', L: 13.0, W: 3.37, T: 1.3, lb: 3.5, od: 2.375, k: 0.749, e: 0.86 },
  18: { pn: '31025', L: 16.0, W: 3.8, T: 1.8, lb: 5.75, od: 2.875, k: 0.686, e: 0.72 },
  24: { pn: '31030', L: 22.3, W: 4.15, T: 1.95, lb: 9.75, od: 3.5, k: 0.752, e: 0.9 },
  36: { pn: '31035', L: 31.0, W: 5.92, T: 2.35, lb: 19, od: 5.563, k: 0.545, e: 0.72 },
  48: { pn: '31040', L: 41.25, W: 6.5, T: 2.5, lb: 34.25, od: 6.625, k: 0.746, e: 0.96 },
  60: { pn: '31045', L: 51.5, W: 8.0, T: 2.82, lb: 51.25, od: 8.625, k: 0.839, e: 0.72 },
};
/** Finesse du maillage dans la vue d'ensemble : les grandes clés sont vues de près. */
export const FIN = (t) => (t < 14 ? 0.52 : t < 36 ? 0.6 : 0.78);
export const GRANDEURS = Object.keys(FICHE).map(Number);

/** Cotes (m) d'une grandeur. */
export function cotes(taille, k = FICHE[taille].k, e = FICHE[taille].e) {
  const F = FICHE[taille], L = F.L * IN, W = F.W * IN, T = F.T * IN;
  const crochet = Math.min(0.62 * W, Math.max(0.44 * W, 0.112 * L));   // du plan des dents du bas au sommet du crochet
  const y0 = L - crochet, jeu = 0.07 * W;        // dents de la mâchoire fixe ; mâchoires entrouvertes à la longueur L
  const y1 = y0 - 0.15 * W;                      // dessus de la tête du corps
  const yb = y1 - 0.5 * W, hn = 0.27 * W;       // dessous du boîtier, hauteur de l'écrou
  return { taille, L, W, T, k, e, y0, y1, yb, hn, jeu, crochet, ycr: y0 + jeu,
    xs0: 0.14 * W, xs1: 0.4 * W, xs: 0.27 * W, zs: 0.18 * T * e, hz: 0.335 * T * e, hc: 0.21 * T * e, hm: Math.min(0.27 * T * Math.sqrt(k), 0.31 * T * e),            // section de la tige du crochet
    ytige: yb - hn - F.od * IN - 0.05 * W,                              // bout fileté, mâchoires entrouvertes
    trou: { x: 0.7 * W, a: 0.2 * W, b: 0.46 * W } };
}

/** Profil en I du manche : largeur à la hauteur y, arrondi des ailes, gorge (axe de y0 à y1, bord, fond au tiers de l'épaisseur). */
const FOND = 0.34;
function profil(c) {
  const { W, yb, k } = c, s = Math.sqrt(k), xc = 0.7 * W, y0 = 0.8 * W, y1 = yb - 0.32 * W;
  const larg = (y) => { const f = doux(0.15 * W, 1.1 * W, y); return W * (0.41 * (1 - f) + s * (0.33 * f + 0.1 * doux(yb - 1.6 * W, yb, y))); };   // bout du manche élargi autour de l'œil
  const r0 = larg(0) / 2, bord = (x, y) => (y < r0 ? Math.hypot(x - xc, y - r0) - r0 : Math.abs(x - xc) - larg(y) / 2);
  return { larg, r0, bord, rayon: 0.24 * c.hm, gorge: (x, y) => Math.hypot(x - xc, y - Math.min(Math.max(y, y0), y1)) - larg(y) / 2 + 0.075 * W * s,
    oeil: (x, y) => { const u = Math.min(Math.max((y - c.trou.a) / (c.trou.b - c.trou.a), 0), 1); return Math.hypot(x - xc, y - c.trou.a - u * (c.trou.b - c.trou.a)) - W * (0.088 - 0.046 * u); } };
}
/**
 * Corps coulé : manche en I, œil d'accrochage, boîtier qui guide la tige du crochet et, sous l'écrou, la chape : deux
 * joues venues du manche, de part et d'autre de la tige. L'écrou est pris dans la fenêtre entre boîtier et chape.
 */
function distanceCorps(c) {
  const { W, T, y1, yb, hn } = c, h1 = c.hz, hz = c.hm, F = profil(c);
  const boitier = polygone([[0.1, 0.02], [0.44, 0.015], [0.47, -0.005], [0.935, -0.005], [0.935, -0.38], [0.74, -0.62], [0.5, -0.62], [0.12, -0.51], [0.045, -0.46], [0.008, -0.39], [0, -0.3], [0.004, -0.2], [0.03, -0.08]].map(([x, y]) => [x * W, y1 + y * W]));
  const yf = yb - hn - 0.026 * W, hf = Math.min(c.zs + 0.085 * W, 0.42 * T);
  const chape = polygone([[0.2, 0], [0.165, -0.035], [0.165, -0.12], [0.2, -0.165], [0.3, -0.2], [0.5, -0.42], [0.62, -0.5], [0.62, 0]].map(([x, y]) => [x * W, yf + y * W]));
  const ecR = T / 2 + 0.02 * W;
  return (x, y, z) => {
    const d2 = Math.max(F.bord(x, y), y - yb - 0.05 * W);   // le manche s'arrête dans le boîtier : sinon deux faces au même niveau gonflaient la tête
    let d = epaissir(d2, z, hz, F.rayon);
    // gorges du manche en I : parois en dépouille, congé au pied, bord d'aile net
    const gorge = croiser(F.gorge(x, y) + 0.16 * (hz - Math.abs(z)), FOND * hz - Math.abs(z), 0.045 * W);
    d = couper(d, gorge, 0.022 * W);
    if (y > yb - 1.2 * W) d = reunir(d, epaissir(boitier(x, y), z, h1, 0.055 * W), 0.075 * W);
    if (y > yf - 0.7 * W && y < yb) d = reunir(d, epaissir(chape(x, y), z, hf, 0.03 * W), 0.045 * W);
    d = couper(d, F.oeil(x, y), 0.03 * W);   // œil en goutte
    if (y > c.ytige - 0.2 * W) {
      // passage de la tige sous l'écrou (dans le boîtier, la tige noie dans la fonte : une paroi trop mince pour la grille
      // cassait les normales des petites clés), logement de l'écrou
      const p = Math.max(Math.abs(x - c.xs) - 0.145 * W, Math.abs(z) - c.zs - 0.02 * T, c.ytige - 0.08 * W - y, y - yb);
      d = couper(d, p, 0.012 * W);
      const n = Math.max(Math.hypot(x - c.xs, z) - ecR, y - yb, yb - hn - 0.03 * W - y);
      d = couper(d, n, 0.012 * W);
    }
    return d;
  };
}

const PAS = 0.052;   // pas du filet, en largeur de tête
/** Contour du crochet forgé (repère de la clé, mâchoires entrouvertes). */
function contourCrochet(c) {
  const { W, ycr } = c, h = c.L - ycr, e = 0.1 * W, bas = c.bcr;
  const dos = courbe([[c.xs0, ycr - 0.02 * W], [0.155 * W, ycr + 0.3 * h], [0.225 * W, ycr + 0.68 * h], [0.36 * W, ycr + 0.94 * h], [0.51 * W, ycr + h], [0.69 * W, ycr + 0.92 * h], [0.86 * W, ycr + 0.68 * h], [0.965 * W, ycr + 0.4 * h], [W, ycr + 0.14 * h + 0.04 * W]], 44);
  return [[c.xs0, bas], ...dos, [W, ycr + 0.075 * W], [0.985 * W, ycr + 0.06 * W], ...courbe([[0.52 * W, ycr + e], [0.45 * W, ycr + 0.075 * W], [0.41 * W, ycr + 0.02 * W], [c.xs1, ycr - 0.06 * W]], 10), [c.xs1, bas]];
}
/** Crochet : contour exact et arêtes arrondies d'un trait (aucune grille : ni dent de scie ni pointillé sur l'arc). */
const crochetForge = (c, fin) => forger(contourCrochet(c), c.hc, 0.032 * c.W, fin > 0.7 ? 4 : 3);

/**
 * Tige filetée du crochet : barre ronde de rayon R aplatie à ±zs, donc un vrai filet hélicoïdal trapézoïdal coupé par les
 * méplats (il monte d'un pas par tour : les deux chants sont décalés d'un demi-pas) ; gorge ovale ; bout en demi-rond.
 */
function tigeFiletee(c) {
  const { W, zs } = c, haut = c.y1 - 0.1 * W, bas = c.ytige - 0.03 * W, R = (c.xs1 - c.xs0) / 2, p = PAS * W, a = 0.6 * p, lb = 0.03 * W, P = [], I = [], C = [], rangs = [];
  const n = Math.max(3, Math.ceil((c.yb + 0.01 * W - bas - 0.7 * lb) / p)), y0 = bas + 0.7 * lb + n * p;   // le filet court jusqu'au bout
  rangs.push([haut, 0, 0], [y0 + 0.4 * p, 0, 0]);
  for (let i = 0; i < n; i++) for (const [t, v] of [[0, 0], [0.32, 1], [0.5, 1], [0.82, 0]]) rangs.push([y0 - (i + t) * p, v, 1]);
  const yd = y0 - n * p; rangs.push([yd, 0, 1]);
  for (const t of [0.5, 0.85, 1]) rangs.push([yd - (yd - bas) * t, 0, 1 - t]);
  const angles = [-0.96, -0.4, 0.4, 0.96], nb = 16, G = 0.075 * W;
  const gorge = (y) => { const u = Math.min(1, Math.max(0, (bas + 0.07 * W + G - y) / G)); return Math.sqrt(1 - u * u) * G; };   // demi-largeur de la gorge ovale
  const tour = (x, z) => (x > 0 ? Math.atan2(z, x) : Math.PI - Math.atan2(z, -x)) / (2 * Math.PI);
  rangs.forEach(([y, v, ph]) => {
    const u = Math.min(1, Math.max(0, (bas + lb - y) / lb)), k = Math.sqrt(Math.max(0, 1 - 0.3 * u * u)), h = zs * (1 - 0.14 * u ** 3), r = (R - a * v) * k;
    const gl = gorge(y), fond = gl > 0.002 * W ? 0.2 * zs : 0;
    const pts = [];
    const xr = (z) => Math.sqrt(Math.max(r * r - z * z, 0.2 * r * r));
    // Le fond du filet meurt au bord du méplat, jamais dessous : bord pris à la hauteur du point, filet monté.
    const rond = (s, z) => [s * Math.max(xr(z), gorge(y + (0.25 - tour(s * xr(z), z)) * p) + 0.019 * W), z, 0];
    for (const q of angles) pts.push(rond(1, q * h));
    const plat = (s) => [[gl + 0.018 * W, 0], [gl, fond], [-gl, fond], [-gl - 0.018 * W, 0]].map(([x, f]) => [x * s, s * (h - f), f ? 1 : 2]);
    pts.push(...plat(1));
    for (const q of [...angles].reverse()) pts.push(rond(-1, q * h));
    pts.push(...plat(-1));
    for (const [x, z, face] of pts) {
      const dec = face ? 0.25 : tour(x, z);                             // méplat : à mi-chemin, faces planes
      P.push(c.xs + x, Math.max(bas + 0.016 * W * ph, y - (ph ? dec * p : 0)), z);
      C.push(face === 1 ? 0.35 : v ? 0.9 : 0.05, face ? 0 : v ? 0 : 0.7, 0);
    }
  });
  const m = rangs.length;
  // Entre le filet, qui monte, et le bord du méplat, qui ne monte pas, les rangs ne sont pas en face (reliés un à un, les
  // triangles se repliaient) : on descend les deux lignes ensemble, du côté qui garde la face dehors.
  const couture = (q, sx, sz) => {
    const A = (j) => j * nb + q, B = (j) => j * nb + ((q + 1) % nb), som = (i) => new THREE.Vector3().fromArray(P, 3 * i), dehors = new THREE.Vector3(0.1 * sx, 0, sz);
    const face = (t) => { const [a, b, d] = t.map(som); return b.sub(a).cross(d.sub(a)).dot(dehors); };
    for (let i = 0, j = 0; i < m - 1 || j < m - 1;) {
      const t = [A(i), B(j), A(i + 1)], u = [A(i), B(j), B(j + 1)], ft = i < m - 1 ? face(t) : -1, fu = j < m - 1 ? face(u) : -1;
      const surA = Math.min(ft, fu) > -1e-13 ? P[3 * t[2] + 1] >= P[3 * u[2] + 1] : ft > fu;
      I.push(...(surA ? t : u)); if (surA) i++; else j++;
    }
  };
  couture(3, 1, 1); couture(7, -1, 1); couture(11, -1, -1); couture(15, 1, -1);
  for (let j = 1; j < m; j++) for (let q = 0; q < nb; q++) { if (q % 4 === 3) continue; const A = (j - 1) * nb + q, B = A + 1, D = j * nb + q, E = D + 1; I.push(A, B, D, B, E, D); }
  for (const [base, y, s] of [[0, haut, 1], [(m - 1) * nb, bas - 0.006 * W, -1]]) {
    const q0 = P.length / 3; P.push(c.xs, y, 0); C.push(0, 0.5, 0);
    for (let q = 0; q < nb; q++) I.push(q0, base + (s > 0 ? (q + 1) % nb : q), base + (s > 0 ? q : (q + 1) % nb));
  }
  return finir(geometrie(P, I, null, C), 0.55);
}

/** Normales vives au-delà de l'angle, sommets propres, état gardé. */
function finir(g, angle) {
  const o = creaseNormals(g, angle);
  for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'aEtat'].includes(k)) o.deleteAttribute(k);
  if (!o.attributes.aEtat) o.setAttribute('aEtat', new THREE.BufferAttribute(new Float32Array(o.attributes.position.count * 3), 3));
  o.userData.edgeAngle = 180;
  return o;
}

/** Bloc à dents : dents en chevron le long de X, tournées vers +Y (sens = 1) ou −Y (−1), arêtes adoucies aux deux bouts. */
function blocDents(x0, x1, y, sens, prof, h, larg, talon = 0) {
  const n = 13, p = (x1 - x0) / n, dent = 0.46 * p, pts = [];
  for (let i = 0; i < n; i++) pts.push([x0 + i * p + 0.03 * p, y - sens * dent], [x0 + (i + 0.56) * p, y - sens * dent * 0.08], [x0 + (i + 0.7) * p, y - sens * dent * 0.08]);
  pts.push([x1, y - sens * dent], [x1, y - sens * h], [x0 + talon, y - sens * h], [x0, y - sens * (h - talon * 0.8)]);
  if (sens > 0) pts.reverse();
  const f = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))), b = 0.05 * p;
  const g = facesPlanes(new THREE.ExtrudeGeometry(f, { depth: larg - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 6 }));
  g.translate(0, 0, -larg / 2 + b);
  // Exposé : profondeur sous la crête, laissée linéaire (1 à la crête, −0,6 au fond d'une dent, plus bas dans le bloc) ; la
  // matière en tire la crête polie, le fond gras et la peau de forge du reste du bloc.
  const o = finir(g, 0.3), q = o.attributes.position.array, E = o.attributes.aEtat.array;
  for (let i = 0; i < q.length; i += 3) E[i + 1] = 1 - (1.6 * (q[i + 1] - y) * -sens) / dent;
  return o;
}

/** Écrou moleté : deux bandes de cannelures arrondies séparées par une gorge, bords chanfreinés, alésage fileté en prise. */
function ecrou(c, dents) {
  const R = c.T / 2, h = c.hn, rm = (c.xs1 - c.xs0) / 2, ri = rm - 0.02 * c.W, a = 0.045 * R, pf = PAS * c.W, P = [], I = [], C = [], n = dents * 4;
  // [rayon, hauteur, cannelé, creux]
  const prof = [[rm, 0, 0, 0.3], [0.87 * R, 0, 0, 0.1], [0.955 * R, 0.05 * h, 0, 0], [R, 0.1 * h, 1, 0], [R, 0.43 * h, 1, 0], [0.92 * R, 0.465 * h, 0, 0.8], [0.92 * R, 0.535 * h, 0, 0.8], [R, 0.57 * h, 1, 0], [R, 0.9 * h, 1, 0], [0.955 * R, 0.95 * h, 0, 0], [0.87 * R, h, 0, 0.1], [rm, h, 0, 0.3]];
  // Filet de l'alésage : le premier tour à chaque bout ; le reste est caché par la tige.
  for (const y of [h - 0.35 * pf, 0.35 * pf]) prof.push([ri, y, 0, 0.9]);
  const m = prof.length, K = [0, 0.06, 0.62, 1];
  prof.forEach(([r, y, k, cr]) => { for (let i = 0; i < n; i++) { const e = k ? [K[0], K[1], K[2], K[3]][[2, 1, 2, 3][i % 4]] : 0, t = (i / n) * 2 * Math.PI, q = r - a * e; P.push(q * Math.cos(t), y, q * Math.sin(t)); C.push(k ? e * 0.95 : cr, k ? 0.9 * (1 - e) ** 2 : 0.35 * (1 - cr), 0); } });
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const A = j * n + i, B = j * n + ((i + 1) % n), D = ((j + 1) % m) * n + i, E = ((j + 1) % m) * n + ((i + 1) % n); I.push(A, D, B, B, D, E); }
  const g = finir(geometrie(P, I, null, C), 0.75);
  g.translate(c.xs, c.yb - h - 0.012 * c.W, 0);
  return g;
}

/** Joue peinte, un peu en relief, qui tient la mâchoire fixe ; goupille rivée au ras de chaque face. */
function joues(c) {
  const { W, T, y1 } = c, e = 0.01 * W, b = 0.005 * W, out = [];
  const pts = [[0.5, -0.025], [0.9, -0.025], [0.9, -0.2], [0.87, -0.23], [0.53, -0.23], [0.5, -0.2]].map(([x, y]) => new THREE.Vector2(x * W, y1 + y * W));
  for (const s of [1, -1]) {
    const g = facesPlanes(new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: e, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 2 }));
    if (s < 0) g.rotateY(Math.PI).translate(2 * 0.7025 * W, 0, 0);
    g.translate(0, 0, s * (c.hz - e * 0.55));
    if (s < 0) { const q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setX(i, 1.405 * W - (1.405 * W - q.getX(i))); }
    out.push(finir(g, 0.7));
  }
  return mergeGeometries(out);
}
function goupille(c) {
  const r = 0.034 * c.W, h = c.hz + 0.012 * c.W;
  const g = new THREE.LatheGeometry([[0, -h], [r * 0.75, -h], [r, -h + r * 0.2], [r, h - r * 0.2], [r * 0.75, h], [0, h]].map(([a, b]) => new THREE.Vector2(a, b)), c.taille < 36 ? 14 : 20);
  g.rotateX(Math.PI / 2).translate(0.8 * c.W, c.y1 - 0.14 * c.W, 0);
  return finir(g, 0.5);
}

function lettres(c) {
  const { W, T, yb } = c, s = Math.sqrt(c.k), h = 0.15 * W * s, r = (c.taille < 36 ? 0.0165 : 0.0135) * W, z = FOND * c.hm, out = [];
  // Marque du fabricant et grandeur, venues de fonte au fond de la gorge, lues tête à gauche.
  const milieu = (0.8 * W + yb - 0.32 * W) / 2;
  for (const f of [1, -1]) for (const [t, y] of [['RIDGID', milieu + 0.42 * W], [`${c.taille}"`, milieu - 0.55 * W]]) {
    const g = marque(t, h, r);
    g.rotateZ(-Math.PI / 2 * 1).translate(0, 0, z);
    if (f < 0) g.rotateY(Math.PI);
    g.translate(0.7 * W, y, 0);
    out.push(g);
  }
  return mergeGeometries(out);
}

/** Pose aProf (3 valeurs) et aZone (3 valeurs) sur chaque sommet. */
function marquer(g, prof, zone) {
  const p = g.attributes.position, A = new Float32Array(p.count * 3), B = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const q = [p.getX(i), p.getY(i), p.getZ(i)]; A.set(prof(...q), i * 3); B.set(zone(...q), i * 3); }
  g.setAttribute('aProf', new THREE.BufferAttribute(A, 3)); g.setAttribute('aZone', new THREE.BufferAttribute(B, 3));
  return g;
}

const faits = new Map();
/**
 * Géométries d'une clé : { corps, joues, mobile, fixe, forge, dents, ecrou, goupille, c, dy } ; mobile = crochet, dents et tige
 * d'un seul bloc (masse, pose) ; forge et dents = les mêmes, réunis par matière (rendu). ouverture (m) entre les plans de dents ;
 * null : mâchoires entrouvertes, à la longueur de la fiche. fin : 1 = pleine finesse, plus petit = moins de triangles.
 */
export function geometries(taille, ouverture = null, fin = 1, k, e) {
  const cle = `${taille}|${ouverture}|${fin}|${k}|${e}`;
  if (faits.has(cle)) return faits.get(cle);
  const c = cotes(taille, k, e), { W, T, L } = c;
  c.bcr = ouverture == null ? c.y1 - 0.12 * W : c.yb + 0.055 * W;   // bas du corps du crochet : jusqu'au filet quand les mâchoires sont ouvertes
  const p = (0.027 * W) / fin, pz = Math.min(p * 1.1, (0.055 * T) / fin), dy = ouverture == null ? 0 : ouverture - c.jeu;
  const yh = c.yb - c.hn - 0.62 * W, Y = [...pas(-0.01 * W, 0.72 * W, p * 1.3), ...pas(0.72 * W, 0.94 * W, p * 1.7).slice(1), ...pas(0.94 * W, yh, Math.min(0.2 * W, p * 7)).slice(1), ...pas(yh, c.y1 + 0.03 * W, p).slice(1)];
  // Demi-pièce symétrique : la grille est symétrique en Z.
  const Z = pas(-c.hz - 0.055 * W, c.hz + 0.055 * W, pz);
  const corps = mailler(distanceCorps(c), pas(-0.012 * W, 0.95 * W, p), Y, Z, 0.09 * W, 0.05 * W);
  // La peinture ne part qu'où l'outil porte : bout du manche, coins de la tête ; crasse au joint de la tige et de la tête.
  const E = corps.attributes.aEtat, Q = corps.attributes.position;
  for (let i = 0; i < Q.count; i++) {
    const x = Q.getX(i), y = Q.getY(i), z = Q.getZ(i);
    const porte = Math.max(1 - doux(0.1 * W, 0.42 * W, y), doux(c.y1 - 0.2 * W, c.y1 - 0.03 * W, y), 0.75 * (1 - doux(0.02 * W, 0.12 * W, Math.abs(y - (c.yb - c.hn - 0.03 * W)))) * (1 - doux(0.4 * W, 0.5 * W, x)));
    E.setY(i, Math.min(1, E.getY(i) * (0.5 + 1.2 * porte)));
    const j = Math.hypot(Math.max(0, Math.abs(x - c.xs) - 0.13 * W), Math.max(0, Math.abs(z) - c.hc), c.y1 - y);
    if (j < 0.12 * W) E.setX(i, Math.max(E.getX(i), 0.8 * Math.exp(-j / (0.035 * W))));
  }
  // aProf, aZone : distances (mm) aux arêtes des ailes et à la tige du crochet. La matière en tire, au pixel, l'arrondi net des
  // ailes, leur usure et le jeu noir autour de la tige, que la grille du maillage est trop grosse pour tailler.
  const F = profil(c), yz = c.yb - c.hn - 0.53 * W;
  marquer(corps, (x, y, z) => [F.bord(x, y), Math.abs(z) - c.hm, F.gorge(x, y)].map((v) => v * 1000), (x, y, z) => [
    (1 - doux(yz - 0.14 * W, yz, y)) * doux(0.03 * W, 0.075 * W, F.oeil(x, y)),
    y > c.y1 - 0.2 * W ? 1000 * Math.hypot(Math.max(0, Math.abs(x - c.xs) - 0.13 * W), Math.max(0, Math.abs(z) - c.hc), 1.6 * Math.max(0, c.y1 - 0.03 * W - y)) : 99, F.rayon * 1000]);
  const plaques = marquer(mergeGeometries([joues(c), lettres(c)]), () => [-99, -99, 99], () => [0, 99, F.rayon * 1000]);
  const crochet = crochetForge(c, fin);
  const dentsC = blocDents(0.47 * W, 0.972 * W, c.ycr, -1, 0, 0.135 * W, 1.96 * c.hc, 0.05 * W), tige = tigeFiletee(c);
  const mobile = mergeGeometries([crochet, dentsC, tige]);
  mobile.translate(0, dy, 0);
  const fixe = blocDents(0.455 * W, 0.93 * W, c.y0, 1, 0, 0.19 * W, 1.64 * c.hz);
  // Les mêmes solides, réunis par matière : acier forgé (crochet et tige), dents usinées des deux mâchoires.
  const forge = mergeGeometries([crochet, tige]).translate(0, dy, 0), dents = mergeGeometries([dentsC.clone().translate(0, dy, 0), fixe]);
  const r = { c, dy, corps, joues: plaques, mobile, forge, dents, ecrou: ecrou(c, fin < 0.55 ? 24 : fin < 0.7 ? 30 : 36), fixe, goupille: goupille(c),
    parts: { crochet, dentsC, tige } };
  // Graine propre à la grandeur : aucune clé ne porte les mêmes éclats qu'une autre.
  for (const g of Object.values(r)) if (g?.isBufferGeometry) { g.userData.edgeAngle = 180; etat(g, 1 + taille * 0.37); }
  faits.set(cle, r);
  return r;
}

/** Masse (kg) et centre de gravité d'une clé. */
export function masse(g) {
  let m = 0; const s = [0, 0, 0], { c } = g;
  // Le corps est maillé plein autour de la tige : on retire la place qu'elle y prend.
  const v0 = 0.29 * c.W * 2 * (c.zs + 0.02 * c.T) * (c.y1 - c.yb) * FONTE;
  m -= v0; [c.xs, (c.y1 + c.yb) / 2, 0].forEach((x, i) => { s[i] -= x * v0; });
  for (const [q, rho] of [[g.corps, FONTE], [g.mobile, ACIER], [g.ecrou, ACIER], [g.fixe, ACIER]]) { const v = volume(q); m += v.v * rho; v.m.forEach((x, i) => { s[i] += x * rho; }); }
  return { kg: m, lb: m / LB, cg: s.map((x) => x / m) };
}
