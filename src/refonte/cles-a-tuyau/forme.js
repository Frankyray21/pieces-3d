// Clé à tuyau droite, dessinée une fois en proportions puis bâtie aux cotes de chaque grandeur : longueur, largeur de tête
// et diamètre de l'écrou de la fiche ; section du manche réglée pour que la masse égale le poids du catalogue.
// Repère d'une clé (m) : X du dos vers l'ouverture des mâchoires (0 à la largeur de tête), Y du bout du manche vers la
// tête (0 à la longueur), Z l'épaisseur, centrée. Voir RELEVE.md.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { creaseNormals } from '../../viewer/shapes.js';
import { etat } from '../_cles/matiere.js';
import { reunir, couper, epaissir, polygone, pas, courbe, mailler, geometrie, volume, marque, doux } from './maillage.js';

export const IN = 0.0254;
const LB = 0.45359237, FONTE = 7100, ACIER = 7850;

// Grandeur (po) : n° de catalogue, longueur, largeur, épaisseur à l'écrou (po), poids (lb), diamètre extérieur du plus gros
// tuyau (po, dimension normalisée de la capacité), réglages k de la section du manche et e
// de l'épaisseur de la tête (calculés une fois : voir RELEVE.md).
export const FICHE = {
  6: { pn: '31000', L: 5.6, W: 1.89, T: 0.77, lb: 0.5, od: 1.05, k: 0.639, e: 0.72 },
  8: { pn: '31005', L: 7.4, W: 2.0, T: 0.85, lb: 0.75, od: 1.315, k: 0.844, e: 0.78 },
  10: { pn: '31010', L: 9.8, W: 2.65, T: 1.2, lb: 1.75, od: 1.9, k: 0.69, e: 0.76 },
  14: { pn: '31020', L: 13.0, W: 3.37, T: 1.3, lb: 3.5, od: 2.375, k: 0.777, e: 0.86 },
  18: { pn: '31025', L: 16.0, W: 3.8, T: 1.8, lb: 5.75, od: 2.875, k: 0.679, e: 0.72 },
  24: { pn: '31030', L: 22.3, W: 4.15, T: 1.95, lb: 9.75, od: 3.5, k: 0.798, e: 0.9 },
  36: { pn: '31035', L: 31.0, W: 5.92, T: 2.35, lb: 19, od: 5.563, k: 0.575, e: 0.72 },
  48: { pn: '31040', L: 41.25, W: 6.5, T: 2.5, lb: 34.25, od: 6.625, k: 0.763, e: 0.96 },
  60: { pn: '31045', L: 51.5, W: 8.0, T: 2.82, lb: 51.25, od: 8.625, k: 0.889, e: 0.72 },
};
export const GRANDEURS = Object.keys(FICHE).map(Number);

/** Cotes (m) d'une grandeur. */
export function cotes(taille, k = FICHE[taille].k, e = FICHE[taille].e) {
  const F = FICHE[taille], L = F.L * IN, W = F.W * IN, T = F.T * IN;
  const crochet = Math.min(0.62 * W, Math.max(0.44 * W, 0.112 * L));   // du plan des dents du bas au sommet du crochet
  const y0 = L - crochet, jeu = 0.07 * W;        // dents de la mâchoire fixe ; mâchoires entrouvertes à la longueur L
  const y1 = y0 - 0.15 * W;                      // dessus de la tête du corps
  const yb = y1 - 0.5 * W, hn = 0.27 * W;       // dessous du boîtier, hauteur de l'écrou
  return { taille, L, W, T, k, e, y0, y1, yb, hn, jeu, crochet, ycr: y0 + jeu,
    xs0: 0.14 * W, xs1: 0.4 * W, xs: 0.27 * W, zs: 0.18 * T * e, hz: 0.335 * T * e, hm: Math.min(0.27 * T * Math.sqrt(k), 0.31 * T * e),            // section de la tige du crochet
    ytige: yb - hn - F.od * IN - 0.05 * W,                              // bout fileté, mâchoires entrouvertes
    trou: { x: 0.7 * W, a: 0.2 * W, b: 0.46 * W } };
}

/**
 * Corps coulé : manche en I, œil d'accrochage, boîtier qui guide la tige du crochet et, sous l'écrou, la chape : deux
 * joues venues du manche, de part et d'autre de la tige. L'écrou est pris dans la fenêtre entre boîtier et chape.
 */
function distanceCorps(c) {
  const { W, T, y1, yb, hn, k } = c, h1 = c.hz, xc = 0.7 * W;
  const s = Math.sqrt(k), larg = (y) => { const f = doux(0.15 * W, 1.1 * W, y); return W * (0.41 * (1 - f) + s * (0.33 * f + 0.1 * doux(yb - 1.6 * W, yb, y))); };   // bout du manche élargi autour de l'œil
  const hz = c.hm, r0 = larg(0) / 2;
  const boitier = polygone([[0.1, 0.02], [0.44, 0.015], [0.47, -0.005], [0.935, -0.005], [0.935, -0.38], [0.74, -0.62], [0.5, -0.62], [0.12, -0.51], [0.045, -0.46], [0.008, -0.39], [0, -0.3], [0.004, -0.2], [0.03, -0.08]].map(([x, y]) => [x * W, y1 + y * W]));
  const yf = yb - hn - 0.026 * W, hf = Math.min(c.zs + 0.095 * W, 0.44 * T);
  const chape = polygone([[0.2, 0], [0.165, -0.035], [0.165, -0.12], [0.2, -0.165], [0.3, -0.2], [0.5, -0.42], [0.62, -0.5], [0.62, 0]].map(([x, y]) => [x * W, yf + y * W]));
  const ecR = T / 2 + 0.02 * W, yR0 = 0.8 * W, yR1 = yb - 0.32 * W;
  return (x, y, z) => {
    const m = larg(y) / 2;
    let d2 = y < r0 ? Math.hypot(x - xc, y - r0) - r0 : Math.abs(x - xc) - m;
    d2 = Math.max(d2, y - y1 + 0.1 * W);
    let d = epaissir(d2, z, hz, 0.42 * hz);
    // gorges du manche en I
    const yy = Math.min(Math.max(y, yR0), yR1), rg = m - 0.075 * W * s;
    const gorge = Math.max(Math.hypot(x - xc, y - yy) - rg, 0.5 * hz - Math.abs(z));
    d = couper(d, gorge, 0.05 * W);
    if (y > yb - 1.2 * W) d = reunir(d, epaissir(boitier(x, y), z, h1, 0.065 * W), 0.1 * W);
    if (y > yf - 0.7 * W && y < yb) d = reunir(d, epaissir(chape(x, y), z, hf, 0.035 * W), 0.07 * W);
    // œil en goutte
    const u = Math.min(Math.max((y - c.trou.a) / (c.trou.b - c.trou.a), 0), 1);
    d = couper(d, Math.hypot(x - xc, y - c.trou.a - u * (c.trou.b - c.trou.a)) - W * (0.088 - 0.046 * u), 0.03 * W);
    if (y > c.ytige - 0.2 * W) {
      // passage de la tige, logement de l'écrou
      const p = Math.max(Math.abs(x - c.xs) - 0.145 * W, Math.abs(z) - c.zs - 0.02 * T, y > yb - 0.02 * W ? -1 : c.ytige - 0.08 * W - y);
      d = couper(d, p, 0.012 * W);
      const n = Math.max(Math.hypot(x - c.xs, z) - ecR, y - yb, yb - hn - 0.03 * W - y);
      d = couper(d, n, 0.012 * W);
    }
    return d;
  };
}

/** Contour du crochet forgé (repère de la clé, mâchoires entrouvertes). */
function contourCrochet(c) {
  const { W, ycr } = c, h = c.L - ycr, e = 0.1 * W, bas = c.bcr;
  const dos = courbe([[c.xs0, ycr - 0.02 * W], [0.155 * W, ycr + 0.3 * h], [0.225 * W, ycr + 0.68 * h], [0.36 * W, ycr + 0.94 * h], [0.51 * W, ycr + h], [0.69 * W, ycr + 0.92 * h], [0.86 * W, ycr + 0.68 * h], [0.965 * W, ycr + 0.4 * h], [W, ycr + 0.14 * h + 0.04 * W]], 40);
  return [[c.xs0, bas], ...dos, [W, ycr + e * 0.7], [0.985 * W, ycr + e], ...courbe([[0.52 * W, ycr + e], [0.45 * W, ycr + 0.075 * W], [0.41 * W, ycr + 0.02 * W], [c.xs1, ycr - 0.06 * W]], 10), [c.xs1, bas]];
}
function distanceCrochet(c) {
  const { W, T } = c, prof = polygone(contourCrochet(c)), h = c.zs, bas = c.bcr, y2 = c.ycr - 0.12 * W;
  return (x, y, z) => {
    let d = epaissir(prof(x, y), z, h, 0.03 * W);
    // coupe nette en bas (la tige filetée prend la suite), gorge ovale des faces
    d = Math.max(d, bas - y);
    const g = Math.max(Math.hypot(x - c.xs, y - Math.min(y, y2)) - 0.075 * W, 0.8 * h - Math.abs(z));
    return couper(d, g, 0.02 * W);
  };
}

/**
 * Tige filetée du crochet : barre ronde de rayon R aplatie à ±zs, donc un vrai filet hélicoïdal trapézoïdal coupé par les
 * méplats (il monte d'un pas par tour : les deux chants sont décalés d'un demi-pas) ; gorge ovale ; bout en demi-rond.
 */
function tigeFiletee(c) {
  const { W, zs } = c, haut = c.y1 - 0.1 * W, bas = c.ytige - 0.03 * W, R = (c.xs1 - c.xs0) / 2, p = 0.078 * W, a = 0.03 * W, lb = 0.1 * W, P = [], I = [], C = [], rangs = [];
  const y0 = c.yb + 0.04 * W, n = Math.max(3, Math.floor((y0 - bas - 0.75 * lb) / p));
  rangs.push([haut, 0, 0], [y0 + 0.4 * p, 0, 0]);
  for (let i = 0; i < n; i++) for (const [t, v] of [[0, 0], [0.2, 1], [0.48, 1], [0.68, 0]]) rangs.push([y0 - (i + t) * p, v, 1]);
  const yd = y0 - n * p; rangs.push([yd, 0, 1]);
  for (const t of [0.35, 0.62, 0.82, 0.94, 1]) rangs.push([yd - (yd - bas) * t, 0, 1 - t]);
  const angles = [-0.96, -0.4, 0.4, 0.96], nb = 16;
  rangs.forEach(([y, v, ph]) => {
    const u = Math.min(1, Math.max(0, (bas + lb - y) / lb)), k = Math.sqrt(Math.max(0, 1 - 0.8 * u * u)), h = zs * (1 - 0.22 * u ** 4), r = (R - a * v) * k;
    const G = 0.075 * W, ug = Math.min(1, Math.max(0, (bas + 0.09 * W + G - y) / G)), gl = Math.sqrt(1 - ug * ug) * G, fond = gl > 0.002 * W ? 0.2 * zs : 0;
    const pts = [];
    const xr = (z) => Math.sqrt(Math.max(r * r - z * z, 0.2 * r * r));
    for (const q of angles) pts.push([xr(q * h), q * h, 0]);
    const plat = (s) => [[gl + 0.018 * W, 0], [gl, fond], [-gl, fond], [-gl - 0.018 * W, 0]].map(([x, f]) => [x * s, s * (h - f), f ? 1 : 2]);
    pts.push(...plat(1));
    for (const q of [...angles].reverse()) pts.push([-xr(q * h), q * h, 0]);
    pts.push(...plat(-1));
    for (const [x, z, face] of pts) {
      const th = x > 0 ? Math.atan2(z, x) / (2 * Math.PI) : 0.5 - Math.atan2(z, -x) / (2 * Math.PI);
      const dec = face ? 0.25 : th;                                     // méplat : à mi-chemin, faces planes
      P.push(c.xs + x, y - (ph ? dec * p * Math.min(1, ph * 1.5) : 0), z);
      C.push(face === 1 ? 0.45 : v ? 0.95 : 0.1, face ? (face === 2 ? 0.45 : 0) : v ? 0 : 0.75, 0);
    }
  });
  const m = rangs.length;
  for (let j = 1; j < m; j++) for (let q = 0; q < nb; q++) { const A = (j - 1) * nb + q, B = (j - 1) * nb + ((q + 1) % nb), D = j * nb + q, E = j * nb + ((q + 1) % nb); I.push(A, B, D, B, E, D); }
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
  const n = 11, p = (x1 - x0) / n, dent = 0.42 * p, pts = [];
  for (let i = 0; i < n; i++) pts.push([x0 + i * p + 0.03 * p, y - sens * dent], [x0 + (i + 0.56) * p, y - sens * dent * 0.08], [x0 + (i + 0.7) * p, y - sens * dent * 0.08]);
  pts.push([x1, y - sens * dent], [x1, y - sens * h], [x0 + talon, y - sens * h], [x0, y - sens * (h - talon * 0.8)]);
  if (sens > 0) pts.reverse();
  const f = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b))), b = 0.05 * p;
  const g = new THREE.ExtrudeGeometry(f, { depth: larg - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 6 });
  g.translate(0, 0, -larg / 2 + b);
  // Crasse au fond des dents, sommets polis.
  const o = finir(g, 0.3), q = o.attributes.position.array, E = o.attributes.aEtat.array;
  for (let i = 0; i < q.length; i += 3) { const e = ((q[i + 1] - y) * -sens) / dent; if (e < 1.2) { E[i] = Math.min(1, Math.max(0, e)) * 0.95; E[i + 1] = Math.max(0, 1 - 1.6 * Math.abs(e)); } }
  return o;
}

/** Écrou moleté : deux bandes de cannelures arrondies séparées par une gorge, bords chanfreinés, alésage fileté en prise. */
function ecrou(c, dents) {
  const R = c.T / 2, h = c.hn, rm = (c.xs1 - c.xs0) / 2, ri = rm - 0.024 * c.W, a = 0.055 * R, pf = 0.078 * c.W, P = [], I = [], C = [], n = dents * 4;
  // [rayon, hauteur, cannelé, creux]
  const prof = [[rm, 0, 0, 0.3], [0.87 * R, 0, 0, 0.1], [0.955 * R, 0.05 * h, 0, 0], [R, 0.1 * h, 1, 0], [R, 0.43 * h, 1, 0], [0.92 * R, 0.465 * h, 0, 0.8], [0.92 * R, 0.535 * h, 0, 0.8], [R, 0.57 * h, 1, 0], [R, 0.9 * h, 1, 0], [0.955 * R, 0.95 * h, 0, 0], [0.87 * R, h, 0, 0.1], [rm, h, 0, 0.3]];
  for (let y = h - 0.3 * pf; y > 0.3 * pf; y -= pf / 2) prof.push([Math.round((h - y) / pf * 2) % 2 ? ri : rm, y, 0, 0.9]);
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
  const pts = [[0.5, -0.03], [0.905, -0.03], [0.905, -0.19], [0.7, -0.29], [0.5, -0.29]].map(([x, y]) => new THREE.Vector2(x * W, y1 + y * W));
  for (const s of [1, -1]) {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: e, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 2 });
    if (s < 0) g.rotateY(Math.PI).translate(2 * 0.7025 * W, 0, 0);
    g.translate(0, 0, s * (c.hz - e * 0.55));
    if (s < 0) { const q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setX(i, 1.405 * W - (1.405 * W - q.getX(i))); }
    out.push(finir(g, 0.7));
  }
  return mergeGeometries(out);
}
function goupille(c) {
  const r = 0.034 * c.W, h = c.hz + 0.02 * c.W;
  const g = new THREE.LatheGeometry([[0, -h], [r * 0.75, -h], [r, -h + r * 0.2], [r, h - r * 0.2], [r * 0.75, h], [0, h]].map(([a, b]) => new THREE.Vector2(a, b)), 20);
  g.rotateX(Math.PI / 2).translate(0.8 * c.W, c.y1 - 0.14 * c.W, 0);
  return finir(g, 0.5);
}

function lettres(c) {
  const { W, T, yb } = c, s = Math.sqrt(c.k), h = 0.135 * W * s, r = 0.016 * W, z = 0.5 * c.hm, out = [];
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

const faits = new Map();
/**
 * Géométries d'une clé : { corps, crochet, ecrou, fixe, goupille, c, dy }. ouverture (m) entre les plans de dents ;
 * null : mâchoires entrouvertes, à la longueur de la fiche. fin : 1 = pleine finesse, plus petit = moins de triangles.
 */
export function geometries(taille, ouverture = null, fin = 1, k, e) {
  const cle = `${taille}|${ouverture}|${fin}|${k}|${e}`;
  if (faits.has(cle)) return faits.get(cle);
  const c = cotes(taille, k, e), { W, T, L } = c;
  c.bcr = ouverture == null ? c.y1 - 0.12 * W : c.yb + 0.055 * W;   // bas du corps du crochet : jusqu'au filet quand les mâchoires sont ouvertes
  const p = (0.027 * W) / fin, pz = Math.min(p * 1.1, (0.055 * T) / fin), dy = ouverture == null ? 0 : ouverture - c.jeu;
  const yh = c.yb - c.hn - 0.62 * W, Y = [...pas(-0.01 * W, 0.72 * W, p * 1.15), ...pas(0.72 * W, 0.94 * W, p * 1.5).slice(1), ...pas(0.94 * W, yh, Math.min(0.13 * W, p * 5)).slice(1), ...pas(yh, c.y1 + 0.03 * W, p).slice(1)];
  // Demi-pièce symétrique : la grille est symétrique en Z.
  const Z = pas(-c.hz - 0.055 * W, c.hz + 0.055 * W, pz);
  const corps = mailler(distanceCorps(c), pas(-0.012 * W, 0.95 * W, p), Y, Z, 0.09 * W, 0.055 * W);
  const crochet = mailler(distanceCrochet(c), pas(c.xs0 - 0.01 * W, 1.01 * W, p), pas(c.bcr - 0.02 * W, L + 0.01 * W, p), pas(-c.zs * 1.06, c.zs * 1.06, c.zs / Math.round(5 * fin + 1)), 0.05 * W, 0.04 * W);
  const dentsC = blocDents(0.47 * W, 0.99 * W, c.ycr, -1, 0, 0.17 * W, 1.4 * c.hz, 0.05 * W), tige = tigeFiletee(c);
  const mobile = mergeGeometries([crochet.toNonIndexed(), dentsC, tige]);
  mobile.translate(0, dy, 0);
  const r = { c, dy, corps, joues: mergeGeometries([joues(c), lettres(c)]), mobile, ecrou: ecrou(c, fin < 0.6 ? 22 : 34), fixe: blocDents(0.455 * W, 0.93 * W, c.y0, 1, 0, 0.19 * W, 1.64 * c.hz), goupille: goupille(c),
    parts: { crochet, dentsC, tige } };
  // Graine propre à la grandeur : aucune clé ne porte les mêmes éclats qu'une autre.
  for (const g of Object.values(r)) if (g?.isBufferGeometry) { g.userData.edgeAngle = 180; etat(g, 1 + taille * 0.37); }
  faits.set(cle, r);
  return r;
}

/** Masse (kg) et centre de gravité d'une clé. */
export function masse(g) {
  let m = 0; const s = [0, 0, 0];
  for (const [q, rho] of [[g.corps, FONTE], [g.mobile, ACIER], [g.ecrou, ACIER], [g.fixe, ACIER]]) { const v = volume(q); m += v.v * rho; v.m.forEach((x, i) => { s[i] += x * rho; }); }
  return { kg: m, lb: m / LB, cg: s.map((x) => x / m) };
}
