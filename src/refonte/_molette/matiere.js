// Matières des outils à main de ce groupe : cartes carrelables calculées une fois (couleur, rugosité et métal, normales), à
// un dixième de millimètre par point, pour que rayures, piqûres et pores restent nets en gros plan. Aucun fichier image.
import * as THREE from 'three';

const { abs, min, max, hypot, floor, sin, cos, PI } = Math;
const N = 1024, M = N - 1;

const hasard = (g) => () => { g = (g + 0x6d2b79f5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Bruit carrelable (p mailles par carreau), ajouté à la carte A avec le poids w. */
function bruit(A, p, w, r) {
  const L = new Float32Array(p * p).map(() => r() - 0.5), q = new Float32Array(N), i0 = new Int32Array(N), i1 = new Int32Array(N);
  for (let i = 0; i < N; i++) { const f = (i / N) * p, a = floor(f), t = f - a; i0[i] = a; i1[i] = (a + 1) % p; q[i] = t * t * (3 - 2 * t) * 1; }
  for (let j = 0; j < N; j++) { const a = i0[j] * p, b = i1[j] * p, v = q[j]; for (let i = 0; i < N; i++) { const s = i0[i], e = i1[i], u = q[i], h = L[a + s] + (L[a + e] - L[a + s]) * u, k = L[b + s] + (L[b + e] - L[b + s]) * u; A[j * N + i] += w * (h + (k - h) * v); } }
}
/** Trait fin de (x, y), longueur l, angle a, courbure c : ajoute v le long du trait, fondu aux deux bouts. */
function trait(A, x, y, l, a, c, v) {
  for (let s = 0; s < l; s++) { const f = v * sin((PI * (s + 0.5)) / l); x += cos(a); y += sin(a); a += c; const i = floor(x), j = floor(y), u = x - i, w = y - j;
    A[(j & M) * N + (i & M)] += f * (1 - u) * (1 - w); A[(j & M) * N + ((i + 1) & M)] += f * u * (1 - w); A[((j + 1) & M) * N + (i & M)] += f * (1 - u) * w; A[((j + 1) & M) * N + ((i + 1) & M)] += f * u * w; }
}
const texture = (data, srgb = false) => { const t = new THREE.DataTexture(new Uint8Array(data.buffer), N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; return t; };
function normales(H, force) {
  const D = new Uint8ClampedArray(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, gx = (H[j * N + ((i + 1) & M)] - H[j * N + ((i - 1) & M)]) * force, gy = (H[((j + 1) & M) * N + i] - H[((j - 1) & M) * N + i]) * force, l = 1 / Math.sqrt(gx * gx + gy * gy + 1); D[k * 4] = 255 * (0.5 - 0.5 * gx * l); D[k * 4 + 1] = 255 * (0.5 - 0.5 * gy * l); D[k * 4 + 2] = 255 * (0.5 + 0.5 * l); D[k * 4 + 3] = 255; }
  return texture(D);
}
/** Coordonnées de matière : chaque triangle est projeté sur le plan qu'il regarde ; mm : côté du carreau ; d : décalage. */
export function projeter(geo, mm = 100, d = [0, 0]) {
  const P = geo.attributes.position.array, V = geo.attributes.normal.array, C = geo.attributes.color.array, I = geo.index.array, pos = [], nor = [], col = [], uv = [], J = new (P.length / 3 > 21000 ? Uint32Array : Uint16Array)(I.length), vus = new Int32Array(P.length).fill(-1), k = 1000 / mm;
  for (let t = 0; t < I.length; t += 3) {
    const n = [0, 1, 2].map((c) => abs(V[I[t] * 3 + c] + V[I[t + 1] * 3 + c] + V[I[t + 2] * 3 + c])), ax = n[1] > n[0] * 0.8 && n[1] > n[2] * 0.8 ? 1 : n[0] > n[2] ? 0 : 2;
    for (let s = 0; s < 3; s++) {
      const i = I[t + s], c = i * 3 + ax;
      if (vus[c] < 0) { vus[c] = pos.length / 3; const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; pos.push(x, y, z); nor.push(V[i * 3], V[i * 3 + 1], V[i * 3 + 2]); col.push(C[i * 3], C[i * 3 + 1], C[i * 3 + 2]); uv.push(...(ax === 1 ? [x * k + d[0], z * k + d[1]] : ax === 0 ? [y * k + d[0] + 0.31, z * k + d[1] + 0.17] : [x * k + d[0] + 0.73, y * k + d[1] + 0.59])); }
      J[t + s] = vus[c];
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(J, 1)); Object.assign(g.userData, geo.userData); g.computeBoundingBox();
  return g;
}

/**
 * Acier chromé qui a servi. rayures : nombre ; piqures : nombre de points de rouille ; voile : pellicule de poussière grasse
 * (0 à 1). Le roughness du matériau multiplie la carte (0,5 = chrome nu).
 */
export function acier({ graine = 1, rayures = 900, piqures = 0, voile = 0.5, relief = 1 } = {}) {
  const r = hasard(graine), n = N * N, H = new Float32Array(n), R = new Float32Array(n), F = new Float32Array(n), G = new Float32Array(n), S = new Float32Array(n), Z = new Float32Array(n);
  bruit(F, 5, 0.7, r); bruit(F, 13, 0.5, r); bruit(F, 41, 0.4, r); bruit(F, 140, 0.4, r); bruit(G, 512, 0.6, r); bruit(G, 256, 0.6, r);
  for (let i = 0; i < rayures; i++) { const v = r() ** 3, l = 25 + 260 * r() * r(); trait(R, r() * N, r() * N, l, r() * PI * 2, (r() - 0.5) * 0.006, 0.25 + 0.75 * v); }
  bruit(Z, 4, 1, r); bruit(Z, 9, 0.7, r); bruit(Z, 23, 0.4, r);
  for (let i = 0; i < piqures; i++) {
    let x = r() * N, y = r() * N; for (let t = 0; t < 7 && Z[floor(y) * N + floor(x)] < 0.26; t++) { x = r() * N; y = r() * N; }
    const a = 0.6 + 3.2 * r() ** 5, e = 0.7 + 0.6 * r(), b = floor(a * 2.2 + 2), g0 = r() * 6;
    for (let j = -b; j <= b; j++) for (let k = -b; k <= b; k++) { const t = Math.atan2(j, k), d = hypot(k * e, j / e) / (a * (1 + 0.22 * sin(3 * t + g0) + 0.15 * sin(5 * t + 2 * g0))), q = ((floor(y) + j) & M) * N + ((floor(x) + k) & M); const v = d < 1 ? 1 : max(0, 1.9 - d) * 0.32; if (v > S[q]) S[q] = v; }
  }
  const D = new Uint8ClampedArray(n * 4), O = new Uint8ClampedArray(n * 4);
  for (let k = 0; k < n; k++) {
    const film = voile * max(0, min(1, 0.42 + F[k] * 1.5 + G[k] * 0.5)), rs = S[k], ry = min(1, R[k]), t = 0.985 - 0.13 * film + 0.03 * G[k] - 0.1 * ry, w = 0.85 + G[k];
    D[k * 4] = 255 * (t * (1 - rs) + rs * 0.42 * w); D[k * 4 + 1] = 255 * (t * (1 - 0.012 * film) * (1 - rs) + rs * 0.27 * w); D[k * 4 + 2] = 255 * (t * (1 - 0.05 * film) * (1 - rs) + rs * 0.18 * w); D[k * 4 + 3] = 255;
    O[k * 4 + 1] = 255 * (min(1, 0.42 + 0.42 * film + 0.35 * ry + 0.12 * G[k] + 0.6 * rs)); O[k * 4 + 2] = 255 * (1 - 0.12 * film - 0.85 * rs); O[k * 4 + 3] = 255;
    H[k] = 0.08 * G[k] - 0.5 * ry - 0.85 * rs;
  }
  const orm = texture(O);
  return { map: texture(D, true), roughnessMap: orm, metalnessMap: orm, normalMap: normales(H, 0.35 * relief) };
}

/** Cuir : pores et cellules du grain, plis fins, éraflures claires, poussière. */
export function cuir({ graine = 5, cellule = 11, eraflures = 260 } = {}) {
  const r = hasard(graine), n = N * N, H = new Float32Array(n), F = new Float32Array(n), G = new Float32Array(n), E = new Float32Array(n), W = new Float32Array(n), c = floor(N / cellule), px = new Float32Array(c * c).map(r), py = new Float32Array(c * c).map(r), ph = new Float32Array(c * c).map(r);
  bruit(F, 7, 0.5, r); bruit(F, 19, 0.45, r); bruit(F, 60, 0.35, r); bruit(G, 512, 1, r); bruit(W, 48, 1, r); bruit(W, 90, 0.6, r);
  for (let i = 0; i < eraflures; i++) { const a = r() * PI * 2; trait(E, r() * N, r() * N, 14 + 120 * r() * r(), a, (r() - 0.5) * 0.02, 0.3 + 0.7 * r() ** 2); }
  const D = new Uint8ClampedArray(n * 4), O = new Uint8ClampedArray(n * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i, x = ((i + 5 * W[k]) / N) * c, y = ((j - 5 * W[(k + 33333) % n]) / N) * c, ix = floor(x), iy = floor(y); let d1 = 9, d2 = 9, id = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const q = ((iy + b + c) % c) * c + ((ix + a + c) % c), dx = ix + a + px[q] - x, dy = iy + b + py[q] - y, d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; id = q; } else if (d < d2) d2 = d; }
    const s = min(1, (Math.sqrt(d2) - Math.sqrt(d1)) * 3.2), sillon = 1 - s, e = min(1, E[k]), po = max(0, min(1, 0.3 + 1.3 * F[k])), t = (0.88 + 0.05 * ph[id] + 0.12 * F[k] + 0.1 * G[k]) * (1 - 0.17 * sillon * (0.5 + F[k])) + 0.3 * e;
    H[k] = (0.5 + 0.5 * F[k]) * s + 0.2 * ph[id] + 0.3 * G[k] - 0.35 * e;
    const g = 0.1 * po * (0.5 + sillon);                                        // poussière grise, surtout dans les sillons
    D[k * 4] = 255 * (t * (1 - g) + 0.62 * g); D[k * 4 + 1] = 255 * (t * (1 - g) + 0.62 * g + 0.02 * g); D[k * 4 + 2] = 255 * (t * (1 - g) + 0.66 * g); D[k * 4 + 3] = 255;
    O[k * 4 + 1] = 255 * (0.7 + 0.2 * sillon + 0.12 * F[k] + 0.15 * po + 0.1 * e); O[k * 4 + 2] = 0; O[k * 4 + 3] = 255;
  }
  const orm = texture(O);
  return { map: texture(D, true), roughnessMap: orm, normalMap: normales(H, 0.5) };
}
