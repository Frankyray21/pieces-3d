// Boyaux du DU311 sur roues : tracés à rayon de courbure tenu et raccords complets aux deux bouts (adaptateur, écrou,
// coude au besoin, douille sertie). Fichier préfixé « _ » : pas un assemblage, non inscrit dans parts/index.js.
//
// arrondi() tient le rayon : une ligne brisée dont chaque angle devient un arc de cercle. Un boyau tressé ne plie pas
// sous 6 à 8 fois son rayon ; donner R ≥ 8 r quand la place le permet.
import * as THREE from 'three';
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
