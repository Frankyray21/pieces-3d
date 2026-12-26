// Pièce coulée : volume décrit par une fonction de distance (unions à congés), mis en surface par « surface nets ».
// Normales tirées du champ, congés vrais, crasse légère dans les creux (couleur par sommet).
import * as THREE from 'three';
import { MM, borne, fbm } from './outils.js';

const L2 = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c); // bien plus vite que Math.hypot
/** Union lissée de rayon k. */
export const lisse = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
/** Capsule ou cylindre arrondi entre A et B (rayon r, bouts plats à arête e). */
export function cylindre(A, B, r, e = 0.8) {
  const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = L2(...d), u = d.map((v) => v / l);
  return (x, y, z) => {
    const px = x - A[0], py = y - A[1], pz = z - A[2], t = px * u[0] + py * u[1] + pz * u[2];
    const q = L2(px - u[0] * t, py - u[1] * t, pz - u[2] * t) - r + e, w = Math.abs(t - l / 2) - l / 2 + e;
    return Math.min(Math.max(q, w), 0) + L2(Math.max(q, 0), Math.max(w, 0)) - e;
  };
}
/** Barre plate de A à B dans le plan (x, y), demi-hauteurs ha et hb, demi-épaisseur t. */
export function nervure(A, B, ha, hb, t, e = 1.2) {
  const dx = B[0] - A[0], dy = B[1] - A[1], l2 = dx * dx + dy * dy;
  return (x, y, z) => {
    const u = borne(((x - A[0]) * dx + (y - A[1]) * dy) / l2), q = L2(x - A[0] - dx * u, y - A[1] - dy * u) - (ha + (hb - ha) * u) + e, w = Math.abs(z) - t + e;
    return Math.min(Math.max(q, w), 0) + L2(Math.max(q, 0), Math.max(w, 0)) - e;
  };
}
/** Maillage du niveau 0 de f(x, y, z) (mm) dans la boîte [min, max], au pas p. creux(x, y, z) : 0 à 1, salissure. */
export function couler(f, min, max, p, matiere, creux = () => 0) {
  const n = [0, 1, 2].map((i) => Math.ceil((max[i] - min[i]) / p) + 1), [nx, ny, nz] = n, id = (i, j, k) => (i * ny + j) * nz + k;
  const F = new Float32Array(nx * ny * nz), S = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) F[id(i, j, k)] = f(min[0] + i * p, min[1] + j * p, min[2] + k * p);
  const co = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], ar = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let i = 0; i < nx - 1; i++) for (let j = 0; j < ny - 1; j++) for (let k = 0; k < nz - 1; k++) {
    const o = id(i, j, k), g0 = F[o] < 0; // cellule sans surface : on passe, sans rien allouer
    if (F[o + 1] < 0 === g0 && F[o + nz] < 0 === g0 && F[o + nz + 1] < 0 === g0 && F[o + ny * nz] < 0 === g0 && F[o + ny * nz + 1] < 0 === g0 && F[o + ny * nz + nz] < 0 === g0 && F[o + ny * nz + nz + 1] < 0 === g0) continue;
    const v = co.map(([a, b, c]) => F[id(i + a, j + b, k + c)]); let nb = 0, s = [0, 0, 0];
    for (const [a, b] of ar) { if (v[a] < 0 === v[b] < 0) continue; const t = v[a] / (v[a] - v[b]); for (let q = 0; q < 3; q++) s[q] += co[a][q] + (co[b][q] - co[a][q]) * t; nb++; }
    if (!nb) continue;
    S[id(i, j, k)] = pos.length / 3; pos.push(min[0] + (i + s[0] / nb) * p, min[1] + (j + s[1] / nb) * p, min[2] + (k + s[2] / nb) * p);
  }
  const face = (a, b, c, d, inv) => { if (Math.min(a, b, c, d) < 0) return; if (inv) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
  for (let i = 1; i < nx - 1; i++) for (let j = 1; j < ny - 1; j++) for (let k = 1; k < nz - 1; k++) {
    const a = F[id(i, j, k)] < 0;
    if (a !== F[id(i + 1, j, k)] < 0) face(S[id(i, j - 1, k - 1)], S[id(i, j, k - 1)], S[id(i, j, k)], S[id(i, j - 1, k)], !a);
    if (a !== F[id(i, j + 1, k)] < 0) face(S[id(i - 1, j, k - 1)], S[id(i - 1, j, k)], S[id(i, j, k)], S[id(i, j, k - 1)], !a);
    if (a !== F[id(i, j, k + 1)] < 0) face(S[id(i - 1, j - 1, k)], S[id(i, j - 1, k)], S[id(i, j, k)], S[id(i - 1, j, k)], !a);
  }
  const nor = [], col = [], e = 0.25;
  for (let v = 0; v < pos.length; v += 3) {
    let [x, y, z] = [pos[v], pos[v + 1], pos[v + 2]], g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)];
    const l = L2(...g) || 1; g = g.map((q) => q / l);
    const d = f(x, y, z); // ramène le sommet sur la surface
    x -= g[0] * d; y -= g[1] * d; z -= g[2] * d; pos[v] = x * MM; pos[v + 1] = y * MM; pos[v + 2] = z * MM;
    nor.push(...g);
    const m = fbm(x, y, z, 0.2, 3), s = borne(creux(x, y, z) * (0.5 + m)), c = 1.04 - 0.16 * m;
    col.push(c * (1 - 0.62 * s), c * (1 - 0.66 * s), c * (1 - 0.7 * s));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, matiere); m.userData.noEdges = true;
  return m;
}
