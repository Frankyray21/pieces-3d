// Clé à tuyau droite, dessinée une fois en proportions puis bâtie aux cotes de chaque grandeur : longueur, largeur de tête
// et diamètre de l'écrou de la fiche ; section du manche réglée pour que la masse égale le poids du catalogue.
// Repère d'une clé (m) : X du dos vers l'ouverture des mâchoires (0 à la largeur de tête), Y du bout du manche vers la
// tête (0 à la longueur), Z l'épaisseur, centrée. Voir RELEVE.md.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { creaseNormals } from '../../viewer/shapes.js';
import { reunir, couper, epaissir, polygone, pas, courbe, mailler, geometrie, volume, marque, doux } from './maillage.js';

export const IN = 0.0254;
const LB = 0.45359237, FONTE = 7100, ACIER = 7850;

// Grandeur (po) : n° de catalogue, longueur, largeur, épaisseur à l'écrou (po), poids (lb), diamètre extérieur du plus gros
// tuyau (po, dimension normalisée de la capacité), réglages k de la section du manche et e
// de l'épaisseur de la tête (calculés une fois : voir RELEVE.md).
export const FICHE = {
  6: { pn: '31000', L: 5.6, W: 1.89, T: 0.77, lb: 0.5, od: 1.05, k: 0.691, e: 0.8 },
  8: { pn: '31005', L: 7.4, W: 2.0, T: 0.85, lb: 0.75, od: 1.315, k: 0.803, e: 0.88 },
  10: { pn: '31010', L: 9.8, W: 2.65, T: 1.2, lb: 1.75, od: 1.9, k: 0.728, e: 0.8 },
  14: { pn: '31020', L: 13.0, W: 3.37, T: 1.3, lb: 3.5, od: 2.375, k: 0.822, e: 0.96 },
  18: { pn: '31025', L: 16.0, W: 3.8, T: 1.8, lb: 5.75, od: 2.875, k: 0.722, e: 0.8 },
  24: { pn: '31030', L: 22.3, W: 4.15, T: 1.95, lb: 9.75, od: 3.5, k: 0.841, e: 0.96 },
  36: { pn: '31035', L: 31.0, W: 5.92, T: 2.35, lb: 19, od: 5.563, k: 0.703, e: 0.72 },
  48: { pn: '31040', L: 41.25, W: 6.5, T: 2.5, lb: 34.25, od: 6.625, k: 0.816, e: 1.04 },
  60: { pn: '31045', L: 51.5, W: 8.0, T: 2.82, lb: 51.25, od: 8.625, k: 0.803, e: 0.8 },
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

/** Corps coulé : manche en I, œil d'accrochage, boîtier qui guide la tige du crochet, logement de l'écrou. */
function distanceCorps(c) {
  const { W, T, y1, yb, hn, k } = c, h1 = c.hz, xc = 0.7 * W;
  const s = Math.sqrt(k), larg = (y) => { const f = doux(0.15 * W, 1.1 * W, y); return W * (0.41 * (1 - f) + s * (0.33 * f + 0.1 * doux(yb - 1.6 * W, yb, y))); };   // bout du manche élargi autour de l'œil
  const hz = c.hm, r0 = larg(0) / 2;
  const boitier = polygone([[0.1, 0.02], [0.44, 0.015], [0.47, -0.005], [0.935, -0.005], [0.935, -0.38], [0.74, -0.62], [0.5, -0.62], [0.12, -0.51], [0.045, -0.46], [0.008, -0.39], [0, -0.3], [0.004, -0.2], [0.03, -0.08]].map(([x, y]) => [x * W, y1 + y * W]));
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
  const { W, ycr } = c, h = c.L - ycr, e = 0.1 * W, bas = c.y1 - 0.12 * W;
  const dos = courbe([[c.xs0, ycr - 0.02 * W], [0.155 * W, ycr + 0.3 * h], [0.225 * W, ycr + 0.68 * h], [0.36 * W, ycr + 0.94 * h], [0.51 * W, ycr + h], [0.69 * W, ycr + 0.92 * h], [0.86 * W, ycr + 0.68 * h], [0.965 * W, ycr + 0.4 * h], [W, ycr + 0.14 * h + 0.04 * W]], 40);
  return [[c.xs0, bas], ...dos, [W, ycr + e * 0.7], [0.985 * W, ycr + e], ...courbe([[0.52 * W, ycr + e], [0.45 * W, ycr + 0.075 * W], [0.41 * W, ycr + 0.02 * W], [c.xs1, ycr - 0.06 * W]], 10), [c.xs1, bas]];
}
function distanceCrochet(c) {
  const { W, T } = c, prof = polygone(contourCrochet(c)), h = c.zs, bas = c.y1 - 0.12 * W, y2 = c.ycr - 0.12 * W;
  return (x, y, z) => {
    let d = epaissir(prof(x, y), z, h, 0.03 * W);
    // coupe nette en bas (la tige filetée prend la suite), gorge ovale des faces
    d = Math.max(d, bas - y);
    const g = Math.max(Math.hypot(x - c.xs, y - Math.min(y, y2)) - 0.075 * W, 0.8 * h - Math.abs(z));
    return couper(d, g, 0.02 * W);
  };
}

/** Tige filetée du crochet : section plate, filet trapézoïdal sur les deux chants, gorge ovale jusque près du bout. */
function tigeFiletee(c, fin) {
  const { W } = c, haut = c.y1 - 0.1 * W, bas = c.ytige, p = 0.062 * W, a = 0.026 * W, n = Math.floor((haut - bas) / p);
  const P = [], I = [], C = [], rangs = [];
  const zz = [-1, -0.78, -0.34, 0.34, 0.78, 1];     // sur les chants (±X)
  const xf = [0.76, 0.5, 0.36, -0.36, -0.5, -0.76]; // sur les faces (±Z)
  for (let i = 0; i <= n; i++) for (const [t, v] of [[0, 0], [0.16, 1], [0.5, 1], [0.66, 0]]) rangs.push([haut - (i + t) * p, v]);
  rangs.push([bas - p * 0.4, 0.4]);
  const m = zz.length + xf.length, nb = 2 * m;
  rangs.forEach(([y, v], j) => {
    const bout = doux(bas - p * 0.4, bas + 1.4 * p, y), xr = (c.xs1 - c.xs0) / 2, gl = doux(bas + 0.09 * W, bas + 0.17 * W, y);
    const ring = [];
    const R = xr - a * v - (1 - bout) * a * 1.2;
    for (const z of zz) ring.push([R - (Math.abs(z) === 1 ? 0.012 * W : 0), z * c.zs]);
    for (const x of xf) ring.push([x * xr, c.zs * (1 - 0.2 * gl * (Math.abs(x) < 0.4 ? 1 : 0))]);
    for (const z of [...zz].reverse()) ring.push([-R + (Math.abs(z) === 1 ? 0.012 * W : 0), z * c.zs]);
    for (const x of [...xf].reverse()) ring.push([x * xr, -c.zs * (1 - 0.2 * gl * (Math.abs(x) < 0.4 ? 1 : 0))]);
    for (const [x, z] of ring) { P.push(c.xs + x, y + (Math.sign(x) * z * 0.12) * (j === rangs.length - 1 ? 0 : 1), z); const s = Math.abs(x) >= R - 1e-9 && v ? 0.55 : 1; C.push(s, s * 0.95, s * 0.9); }
    if (j) for (let q = 0; q < nb; q++) { const A = (j - 1) * nb + q, B = (j - 1) * nb + ((q + 1) % nb), D = j * nb + q, E = j * nb + ((q + 1) % nb); I.push(A, B, D, B, E, D); }
  });
  const o = P.length / 3, f = (rangs.length - 1) * nb;
  for (const [base, y, s] of [[0, haut, 1], [f, bas - p * 0.4, -1]]) {
    const q0 = P.length / 3; P.push(c.xs, y, 0); C.push(1, 1, 1);
    for (let q = 0; q < nb; q++) I.push(q0, base + (s > 0 ? (q + 1) % nb : q), base + (s > 0 ? q : (q + 1) % nb));
  }
  return finir(geometrie(P, I, null, C), 0.5);
}

/** Normales vives au-delà de l'angle, sommets propres, teinte gardée. */
function finir(g, angle) {
  const o = creaseNormals(g, angle);
  for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'color'].includes(k)) o.deleteAttribute(k);
  if (!o.attributes.color) o.setAttribute('color', new THREE.BufferAttribute(new Float32Array(o.attributes.position.count * 3).fill(1), 3));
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
  const o = finir(g, 0.3), q = o.attributes.position.array, C = o.attributes.color.array;
  for (let i = 0; i < q.length; i += 3) { const e = Math.min(1, Math.max(0, ((q[i + 1] - y) * -sens) / dent)); const s = e > 1.05 ? 1 : 1.12 - 0.5 * e * (e <= 1 ? 1 : 0); C[i] = s; C[i + 1] = s * 0.98; C[i + 2] = s * 0.95; }
  for (let i = 0; i < q.length; i += 3) if ((q[i + 1] - y) * -sens > dent * 1.2) C[i] = C[i + 1] = C[i + 2] = 1;
  return o;
}

/** Écrou moleté : deux bandes de stries séparées par une gorge, alésage lisse. */
function ecrou(c, dents) {
  const R = c.T / 2, h = c.hn, ri = Math.hypot((c.xs1 - c.xs0) / 2, c.zs) * 0.96, a = 0.035 * R;
  const prof = [[ri, 0, 0], [0.88 * R, 0, 0], [0.965 * R, 0.07 * h, 0], [R, 0.1 * h, 1], [R, 0.44 * h, 1], [0.93 * R, 0.47 * h, 0], [0.93 * R, 0.53 * h, 0], [R, 0.56 * h, 1], [R, 0.9 * h, 1], [0.965 * R, 0.93 * h, 0], [0.88 * R, h, 0], [ri, h, 0]];
  const P = [], I = [], C = [], n = dents * 4, m = prof.length;
  prof.forEach(([r, y, k]) => { for (let i = 0; i < n; i++) { const creux = k && i % 4 < 2, t = (i / n) * 2 * Math.PI, q = r - (creux ? a : 0); P.push(q * Math.cos(t), y, q * Math.sin(t)); const s = creux ? 0.45 : 1; C.push(s, s * 0.95, s * 0.88); } });
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const A = j * n + i, B = j * n + ((i + 1) % n), D = ((j + 1) % m) * n + i, E = ((j + 1) % m) * n + ((i + 1) % n); I.push(A, D, B, B, D, E); }
  const g = finir(geometrie(P, I, null, C), 0.45);
  g.translate(c.xs, c.yb - h - 0.012 * c.W, 0);
  return g;
}

/** Joue peinte, un peu en relief, qui tient la mâchoire fixe ; goupille de chaque côté. */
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
  const r = 0.032 * c.W, h = 0.43 * c.T + 0.014 * c.W;
  const g = new THREE.LatheGeometry([[0, -h], [r * 0.75, -h], [r, -h + r * 0.25], [r, h - r * 0.25], [r * 0.75, h], [0, h]].map(([a, b]) => new THREE.Vector2(a, b)), 20);
  g.rotateX(Math.PI / 2).translate(0.8 * c.W, c.y1 - 0.14 * c.W, 0);
  return finir(g, 0.5);
}

function lettres(c) {
  const { W, T, yb } = c, s = Math.sqrt(c.k), h = 0.15 * W * s, r = 0.013 * W, z = 0.5 * c.hm + r * 0.15, out = [];
  // Marque du fabricant et grandeur, venues de fonte au fond de la gorge, lues tête à gauche.
  const milieu = (0.8 * W + yb - 0.32 * W) / 2;
  for (const f of [1, -1]) for (const [t, y] of [['RIDGID', milieu + 0.42 * W], [`${c.taille}"`, milieu - 0.55 * W]]) {
    const g = marque(t, h, r);
    g.rotateZ(-Math.PI / 2 * 1).translate(0, 0, z);
    if (f < 0) g.rotateY(Math.PI);
    g.translate(0.7 * W, y, 0);
    out.push(finir(g, 0.6));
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
  const c = cotes(taille, k, e), { W, T, L } = c, p = (0.027 * W) / fin, pz = Math.min(p * 1.1, (0.055 * T) / fin), dy = ouverture == null ? 0 : ouverture - c.jeu;
  const yh = c.yb - c.hn - 0.2 * W, Y = [...pas(-0.01 * W, 0.72 * W, p * 1.15), ...pas(0.72 * W, 0.94 * W, p * 1.5).slice(1), ...pas(0.94 * W, yh, Math.min(0.13 * W, p * 5)).slice(1), ...pas(yh, c.y1 + 0.03 * W, p).slice(1)];
  // Demi-pièce symétrique : la grille est symétrique en Z.
  const Z = pas(-c.hz - 0.055 * W, c.hz + 0.055 * W, pz);
  const corps = mailler(distanceCorps(c), pas(-0.012 * W, 0.95 * W, p), Y, Z, 0.07 * W);
  const crochet = mailler(distanceCrochet(c), pas(c.xs0 - 0.01 * W, 1.01 * W, p), pas(c.y1 - 0.14 * W, L + 0.01 * W, p), pas(-c.zs * 1.06, c.zs * 1.06, c.zs / Math.round(5 * fin + 1)), 0.05 * W);
  const dentsC = blocDents(0.47 * W, 0.99 * W, c.ycr, -1, 0, 0.17 * W, 1.4 * c.hz, 0.05 * W), tige = tigeFiletee(c, fin);
  const mobile = mergeGeometries([crochet.toNonIndexed(), dentsC, tige]);
  mobile.translate(0, dy, 0);
  const r = { c, dy, corps, joues: mergeGeometries([joues(c), lettres(c)]), mobile, ecrou: ecrou(c, Math.round(26 * Math.sqrt(fin))), fixe: blocDents(0.455 * W, 0.93 * W, c.y0, 1, 0, 0.19 * W, 1.64 * c.hz), goupille: goupille(c),
    parts: { crochet, dentsC, tige } };
  for (const g of Object.values(r)) if (g?.isBufferGeometry) g.userData.edgeAngle = 180;
  faits.set(cle, r);
  return r;
}

/** Masse (kg) et centre de gravité d'une clé. */
export function masse(g) {
  let m = 0; const s = [0, 0, 0];
  for (const [q, rho] of [[g.corps, FONTE], [g.mobile, ACIER], [g.ecrou, ACIER], [g.fixe, ACIER]]) { const v = volume(q); m += v.v * rho; v.m.forEach((x, i) => { s[i] += x * rho; }); }
  return { kg: m, lb: m / LB, cg: s.map((x) => x / m) };
}
