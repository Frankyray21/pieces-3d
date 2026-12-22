// Formes communes au groupe « niveaux » (petits outils moulés refaits à neuf par Opus 5.6). Cotes en millimètres,
// géométries rendues en mètres.
import * as THREE from 'three';
import { creaseNormals } from '../../viewer/shapes.js';
import { withFinish } from '../../viewer/materials.js';

export const MM = 0.001;

/** Interpolation douce entre des paliers [[t, v], …] rangés par t. */
export function palier(cles, t) {
  if (t <= cles[0][0]) return cles[0][1];
  for (let i = 1; i < cles.length; i++) {
    const [a, u] = cles[i - 1], [b, v] = cles[i];
    if (t <= b) { const k = (t - a) / (b - a); return u + (v - u) * k * k * (3 - 2 * k); }
  }
  return cles[cles.length - 1][1];
}
/** Interpolation droite, pour les profils relevés point par point. */
export function droite(cles, t) {
  if (t <= cles[0][0]) return cles[0][1];
  for (let i = 1; i < cles.length; i++) {
    const [a, u] = cles[i - 1], [b, v] = cles[i];
    if (t <= b) return u + (v - u) * (t - a) / (b - a);
  }
  return cles[cles.length - 1][1];
}

/** Courbe lisse qui passe par les points d'un profil relevé, sans dépasser (cubique monotone). */
export function courbe(cles) {
  const n = cles.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((cles[i + 1][1] - cles[i][1]) / (cles[i + 1][0] - cles[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return (t) => {
    if (t <= cles[0][0]) return cles[0][1];
    if (t >= cles[n - 1][0]) return cles[n - 1][1];
    let i = 0; while (t > cles[i + 1][0]) i++;
    const h = cles[i + 1][0] - cles[i][0], k = (t - cles[i][0]) / h, q = 1 - k;
    return (1 + 2 * k) * q * q * cles[i][1] + k * q * q * h * m[i] + k * k * (3 - 2 * k) * cles[i + 1][1] - k * k * q * h * m[i + 1];
  };
}

/** Géométrie à partir de triangles [[x, y, z] × 3, …] en mm, normales lissées sous l'angle donné (radians). */
export function deTriangles(tri, angle = 0.6) {
  const g = new THREE.BufferGeometry();
  const p = new Float32Array(tri.length * 9);
  tri.forEach((t, i) => t.forEach((q, k) => p.set([q[0] * MM, q[1] * MM, q[2] * MM], i * 9 + k * 3)));
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  return creaseNormals(g, angle);
}

/** Peau tendue entre des anneaux de points de même nombre (mm), fermés ou non ; bouts bouchés en éventail. */
export function peau(anneaux, { ferme = true, bouts = true, angle = 0.6, inverse = false } = {}) {
  const tri = [], n = anneaux[0].length;
  const pousse = (a, b, c) => { if (a !== b && b !== c && a !== c) tri.push(inverse ? [a, c, b] : [a, b, c]); };
  for (let i = 1; i < anneaux.length; i++) for (let j = 0; j < (ferme ? n : n - 1); j++) {
    const k = (j + 1) % n, A = anneaux[i - 1], B = anneaux[i];
    pousse(A[j], A[k], B[k]); pousse(A[j], B[k], B[j]);
  }
  if (bouts) for (const [R, s] of [[anneaux[0], 1], [anneaux[anneaux.length - 1], 0]]) {
    const c = [0, 1, 2].map((q) => R.reduce((t, p) => t + p[q], 0) / n);
    for (let j = 0; j < n; j++) { const k = (j + 1) % n; if (s) pousse(c, R[k], R[j]); else pousse(c, R[j], R[k]); }
  }
  return deTriangles(tri, angle);
}

/** Section promenée le long d'un trajet de Vector3 (m) : section(i) = [[u, v], …] en mm dans le repère transporté. */
export function balayage(pts, section, { bouts = true, angle = 0.7, haut = null } = {}) {
  const n = pts.length, ann = [], T = new THREE.Vector3(), U = new THREE.Vector3(), V = new THREE.Vector3();
  const N = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) {
    T.subVectors(pts[Math.min(i + 1, n - 1)], pts[Math.max(i - 1, 0)]).normalize();
    if (haut) N.copy(haut(i));
    U.copy(N).addScaledVector(T, -N.dot(T));
    if (U.lengthSq() < 1e-8) U.set(1, 0, 0).addScaledVector(T, -T.x);
    U.normalize(); if (!haut) N.copy(U);
    V.crossVectors(T, U);
    ann.push(section(i).map(([u, v]) => [0, 1, 2].map((k) => {
      const c = 'xyz'[k]; return pts[i][c] / MM + U[c] * u + V[c] * v;
    })));
  }
  return peau(ann, { bouts, angle });
}

export const rond = (r, n = 12) => Array.from({ length: n }, (_, k) => [r * Math.cos(k / n * 2 * Math.PI), r * Math.sin(k / n * 2 * Math.PI)]);

const cache = new Map();
/** Matière propre au groupe, nommée et partagée. */
export function matiere(nom, o, fini, reglages) {
  if (!cache.has(nom)) {
    const m = withFinish(new THREE.MeshPhysicalMaterial({ metalness: 0, ...o }), fini, reglages);
    m.name = nom; cache.set(nom, m);
  }
  return cache.get(nom);
}

/** Image dessinée (étiquette, marquage) ; couleur unie dans Node, où il n'y a pas de document. */
export function image(l, h, dessin) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = l; c.height = h;
  dessin(c.getContext('2d'), l, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
