// Boyaux du DU311 sur roues : tracés à rayon de courbure tenu et raccords complets aux deux bouts (adaptateur, écrou,
// coude au besoin, douille sertie). Fichier préfixé « _ » : pas un assemblage, non inscrit dans parts/index.js.
//
// arrondi() tient le rayon : une ligne brisée dont chaque angle devient un arc de cercle. Un boyau tressé ne plie pas
// sous 6 à 8 fois son rayon ; donner R ≥ 8 r quand la place le permet.
import * as THREE from 'three';
import * as S from '../../../viewer/shapes.js';
import { raccord, prise, corde, gaine } from '../../../refonte/_commun/raccords.js';

export { raccord, prise, corde, gaine };
export const V3 = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));

/**
 * Ligne brisée à angles arrondis au rayon R (réduit seulement si les segments sont trop courts), points régulièrement
 * espacés de « pas » : [Vector3, …]. R peut être un nombre ou une liste, un rayon par sommet intérieur.
 */
export function arrondi(points, R, pas = 0.03) {
  const P = points.map(V3).filter((p, i, t) => !i || p.distanceTo(t[i - 1]) > 1e-5);
  const n = P.length, U = [], L = [], T = Array(n).fill(0), an = Array(n).fill(0), k = Array(n).fill(1);
  for (let i = 0; i < n - 1; i++) { U[i] = P[i + 1].clone().sub(P[i]); L[i] = U[i].length(); U[i].divideScalar(L[i]); }
  for (let i = 1; i < n - 1; i++) { an[i] = U[i - 1].angleTo(U[i]); T[i] = (Array.isArray(R) ? R[i - 1] : R) * Math.tan(Math.min(an[i], 2.9) / 2); }
  for (let i = 0; i < n - 1; i++) { const s = T[i] + T[i + 1]; if (s > L[i]) { k[i] = Math.min(k[i], L[i] / s); k[i + 1] = Math.min(k[i + 1], L[i] / s); } }
  const out = [P[0]];
  for (let i = 1; i < n - 1; i++) {
    const t = T[i] * k[i];
    if (t < 1e-5 || an[i] < 0.01) { out.push(P[i]); continue; }
    const r = t / Math.tan(an[i] / 2), a = P[i].clone().addScaledVector(U[i - 1], -t);
    const N = U[i].clone().addScaledVector(U[i - 1], -Math.cos(an[i])).normalize(), m = Math.max(3, Math.ceil(an[i] / 0.2));
    for (let j = 0; j <= m; j++) { const q = (an[i] * j) / m; out.push(a.clone().addScaledVector(U[i - 1], r * Math.sin(q)).addScaledVector(N, r * (1 - Math.cos(q)))); }
  }
  out.push(P[n - 1]);
  return regulier(out, pas);
}

/** Suite de points reprise à pas régulier (courbe centripète), bouts compris. */
export function regulier(points, pas = 0.03) {
  const P = points.filter((p, i, t) => !i || p.distanceTo(t[i - 1]) > 1e-4);
  const c = new THREE.CatmullRomCurve3(P, false, 'centripetal');
  c.arcLengthDivisions = Math.max(200, P.length * 24);
  return c.getSpacedPoints(Math.max(4, Math.round(c.getLength() / pas)));
}

/** Longueur d'une suite de points (m). */
export const longueur = (pts) => pts.reduce((s, p, i) => s + (i ? p.distanceTo(pts[i - 1]) : 0), 0);

/** Points repris aux fractions données de la longueur (0 à 1) : flexible articulé dessiné avec peu de points de passage. */
export function reprise(points, fractions) {
  const c = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  c.arcLengthDivisions = Math.max(200, points.length * 24);
  return fractions.map((f) => c.getPointAt(f));
}

const HAUT = new THREE.Vector3(0, 1, 0);
const pose = (o, p, d) => { o.position.copy(p); o.quaternion.setFromUnitVectors(HAUT, d); return o; };

/**
 * Embout à tête de bride code 61 (SAE J518), serrée sous les demi-brides de l'orifice q : tête, col, tube, coude à 90°
 * au besoin (coude = direction de sortie), douille sertie. Rend { objet, p, d } : le boyau part de p dans la direction d.
 */
export function teteBride(q, r, { coude = null, mat = 'steel', rayon = 2.1 * r } = {}) {
  const d = V3(q.d).normalize(), p = V3(q.p), rt = 0.76 * r, o = new THREE.Group();
  const L = coude ? 0.9 * r : 0.75 * r;
  o.add(pose(S.lathe([[0, 0], [1.056 * r, 0], [1.056 * r, 0.24 * r], [0.84 * r, 0.24 * r], [0.84 * r, 0.42 * r], [rt, 0.55 * r], [rt, L], [0, L]], mat, { seg: 28 }), p, d));
  let fin = p.clone().addScaledVector(d, L), dir = d;
  if (coude) {
    const c = V3(coude); c.addScaledVector(d, -c.dot(d)).normalize();
    const pts = Array.from({ length: 9 }, (_, i) => { const a = (Math.PI / 2) * (i / 8); return fin.clone().addScaledVector(d, rayon * Math.sin(a)).addScaledVector(c, rayon * (1 - Math.cos(a))); });
    o.add(S.tube(pts.map((v) => v.toArray()), rt, mat, { seg: 16, radial: 18, ends: 'none' }));
    fin = pts[8]; dir = c;
  }
  o.add(pose(S.lathe([[0, -0.1 * r], [rt, -0.1 * r], [1.1 * r, 0], [1.16 * r, 0.12 * r], [1.16 * r, 1.45 * r], [1.06 * r, 1.7 * r], [0.98 * r, 1.7 * r], [0.98 * r, 1.2 * r]], mat, { seg: 26 }), fin, dir));
  return { objet: o, p: fin.clone().addScaledVector(dir, 1.25 * r), d: dir.clone() };
}

/**
 * Durite emmanchée sur un embout cannelé et serrée par un collier à vis : q = paroi d'où sort l'embout, r = rayon
 * extérieur de la durite. Rend { objet, p, d }.
 */
export function cannele(q, r, { mat = 'brass', nu = 0.5 * r } = {}) {
  const d = V3(q.d).normalize(), p = V3(q.p), o = new THREE.Group(), n = nu, L = n + 3.4 * r;
  o.add(pose(S.lathe([[0, -0.4 * r], [0.95 * r, -0.4 * r], [0.95 * r, 0.1 * r], [0.66 * r, 0.1 * r], [0.66 * r, L], [0, L]], mat, { seg: 16 }), p, d));
  o.add(pose(S.merged([
    S.lathe([[1.0 * r, n + 1.0 * r], [1.14 * r, n + 1.0 * r], [1.14 * r, n + 2.1 * r], [1.0 * r, n + 2.1 * r]], 'zinc', { seg: 20 }),
    S.box(0.9 * r, 0.8 * r, 0.7 * r, 'zinc', { pos: [0, n + 1.55 * r, 1.35 * r] }),
  ], 'zinc'), p, d));
  return { objet: o, p: p.clone().addScaledVector(d, n), d };
}

/**
 * Crosse : le boyau sort de p dans la direction d, tourne au rayon R vers l'horizontale h jusqu'à viser le point k,
 * puis file droit vers lui. Rend les points de l'arc (sans k).
 */
export function crosse(p, d, h, R, k) {
  const a0 = V3(p), D = V3(d).normalize(), H = V3(h); H.addScaledVector(D, -H.dot(D)).normalize();
  const pt = (a) => a0.clone().addScaledVector(D, R * Math.sin(a)).addScaledVector(H, R * (1 - Math.cos(a)));
  const K = V3(k), ecart = (a) => { const v = K.clone().sub(pt(a)); return v.dot(D) * Math.sin(a) - v.dot(H) * Math.cos(a); };
  let a = 0.05;
  while (a < 3.1 && ecart(a) < 0) a += 0.01; // angle où la tangente vise k
  const n = Math.max(4, Math.ceil(a / 0.18));
  return Array.from({ length: n + 1 }, (_, i) => pt((a * i) / n));
}
