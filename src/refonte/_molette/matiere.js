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
  const P = geo.attributes.position.array, V = geo.attributes.normal.array, C = geo.attributes.color.array, K = geo.attributes.aCreux?.array, kr = [], I = geo.index.array, pos = [], nor = [], col = [], uv = [], J = new (P.length / 3 > 21000 ? Uint32Array : Uint16Array)(I.length), vus = new Int32Array(P.length).fill(-1), k = 1000 / mm;
  for (let t = 0; t < I.length; t += 3) {
    const n = [0, 1, 2].map((c) => abs(V[I[t] * 3 + c] + V[I[t + 1] * 3 + c] + V[I[t + 2] * 3 + c])), ax = n[1] > n[0] * 0.8 && n[1] > n[2] * 0.8 ? 1 : n[0] > n[2] ? 0 : 2;
    for (let s = 0; s < 3; s++) {
      const i = I[t + s], c = i * 3 + ax;
      if (vus[c] < 0) { vus[c] = pos.length / 3; const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; pos.push(x, y, z); nor.push(V[i * 3], V[i * 3 + 1], V[i * 3 + 2]); col.push(C[i * 3], C[i * 3 + 1], C[i * 3 + 2]); if (K) kr.push(K[i]); uv.push(...(ax === 1 ? [x * k + d[0], z * k + d[1]] : ax === 0 ? [y * k + d[0] + 0.31, z * k + d[1] + 0.17] : [x * k + d[0] + 0.73, y * k + d[1] + 0.59])); }
      J[t + s] = vus[c];
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (K) g.setAttribute('aCreux', new THREE.Float32BufferAttribute(kr, 1));
  g.setIndex(new THREE.BufferAttribute(J, 1)); Object.assign(g.userData, geo.userData); g.computeBoundingBox();
  return g;
}

/**
 * Acier chromé qui a servi. rayures : nombre, surtout le long de l'outil et rassemblées par endroits ; piqures : nombre de
 * points de rouille, en familles ; voile : pellicule grasse (0 à 1) ; doigts : traces de doigts, grasses, à demi étalées. Le roughness du matériau multiplie la carte (0,42 =
 * chrome nu). Le rouge de la carte de rugosité porte le grain de rouille que rouiller() lit dans les creux.
 */
export function acier({ graine = 1, rayures = 300, piqures = 0, voile = 0.3, relief = 1, doigts = 0 } = {}) {
  const r = hasard(graine), n = N * N, H = new Float32Array(n), R = new Float32Array(n), F = new Float32Array(n), G = new Float32Array(n), S = new Float32Array(n), Z = new Float32Array(n), Q = new Float32Array(n);
  bruit(F, 3, 0.8, r); bruit(F, 7, 0.5, r); bruit(F, 17, 0.2, r); bruit(G, 512, 0.6, r); bruit(G, 256, 0.6, r);
  bruit(Z, 4, 1, r); bruit(Z, 9, 0.7, r); bruit(Z, 23, 0.4, r);
  bruit(Q, 14, 0.55, r); bruit(Q, 37, 0.45, r); bruit(Q, 96, 0.4, r); bruit(Q, 256, 0.35, r); bruit(Q, 512, 0.25, r);
  // Rayures : dans le sens de l'outil (v), de longueurs très inégales, presque toutes à peine visibles.
  for (let i = 0; i < rayures; i++) {
    let x = r() * N, y = r() * N; for (let t = 0; t < 4 && Z[floor(y) * N + floor(x)] > -0.1; t++) { x = r() * N; y = r() * N; }
    trait(R, x, y, 12 + 520 * r() ** 4, PI / 2 + (r() + r() + r() - 1.5) * (r() < 0.25 ? 2.2 : 0.5), (r() - 0.5) * 0.008, 0.12 + 0.6 * r() ** 5);
  }
  for (let i = 0; i < piqures; i++) {
    let x = r() * N, y = r() * N; for (let t = 0; t < 12 && Z[floor(y) * N + floor(x)] < 0.42; t++) { x = r() * N; y = r() * N; }
    const a = 0.35 + 1.5 * r() ** 4, e = 0.7 + 0.6 * r(), b = floor(a * 4 + 2), g0 = r() * 6, f = 0.5 + 0.5 * r();
    for (let j = -b; j <= b; j++) for (let k = -b; k <= b; k++) { const t = Math.atan2(j, k), d = hypot(k * e, j / e) / (a * (1 + 0.22 * sin(3 * t + g0) + 0.15 * sin(5 * t + 2 * g0))), q = ((floor(y) + j) & M) * N + ((floor(x) + k) & M), v = f * (d < 0.6 ? 1 : max(0, min(1, 1.5 - d) * 0.8, 0.22 * (1 - d / 4))); if (v > S[q]) S[q] = v; }
  }
  // Doigt : ovale de 9 × 14 mm environ, crêtes tous les demi-millimètres, à moitié essuyées d'un côté.
  const T = doigts ? new Float32Array(n) : null;
  for (let i = 0; i < doigts; i++) {
    const x = floor(r() * N), y = floor(r() * N), a = r() * PI, ca = cos(a), sa = sin(a), l = 38 + 14 * r(), L = l * 1.5, e = 0.35 + 0.65 * r(), g0 = r() * 9;
    for (let j = -80; j <= 80; j++) for (let k = -80; k <= 80; k++) {
      const u = (k * ca + j * sa) / l, w = (j * ca - k * sa) / L, d = hypot(u, w); if (d >= 1) continue;
      const q = ((y + j) & M) * N + ((x + k) & M), crete = 0.5 + 0.5 * sin(hypot(u * l, (w + 0.35) * L * 0.8) * 1.25 + 1.6 * sin(w * 4 + g0) + 5 * F[q]);
      T[q] = max(T[q], e * min(1, (1 - d) * 3.5) * max(0, min(1, 0.65 + Z[q] + 0.4 * u)) * (0.45 + 0.55 * crete));
    }
  }
  const D = new Uint8ClampedArray(n * 4), O = new Uint8ClampedArray(n * 4);
  for (let k = 0; k < n; k++) {
    const film = min(1, voile * max(0, min(1, 0.4 + F[k])) + (T ? 0.75 * T[k] : 0)), rs = S[k], ry = min(1, R[k]), t = 0.99 - 0.1 * film + 0.012 * G[k] - 0.05 * ry, w = 0.85 + G[k];
    D[k * 4] = 255 * (t * (1 - rs) + rs * 0.36 * w); D[k * 4 + 1] = 255 * (t * (1 - 0.01 * film) * (1 - rs) + rs * 0.25 * w); D[k * 4 + 2] = 255 * (t * (1 - 0.035 * film) * (1 - rs) + rs * 0.18 * w); D[k * 4 + 3] = 255;
    O[k * 4] = 255 * (0.5 + 0.75 * Q[k]); O[k * 4 + 1] = 255 * min(1, 0.42 + 0.3 * film + 0.3 * ry + 0.04 * G[k] + 0.58 * rs); O[k * 4 + 2] = 255 * (1 - 0.06 * film - 0.9 * rs); O[k * 4 + 3] = 255;
    H[k] = -0.4 * ry - 0.6 * rs;
  }
  const orm = texture(O);
  return { map: texture(D, true), roughnessMap: orm, metalnessMap: orm, normalMap: normales(H, 0.35 * relief) };
}

const ATELIERS = [null, null];
/**
 * Ce que le chrome reflète : un atelier clair, avec de grands panneaux lumineux à bord net, une ligne d'horizon sombre et un
 * sol gris. Un miroir ne montre que son entourage : sans ces contrastes, il se lit comme un acier brossé.
 * doux : panneaux à bord fondu, plafond et horizon moins tranchés, pour les longues faces presque planes.
 */
export function atelier(doux = false) {
  if (ATELIERS[+doux]) return ATELIERS[+doux];
  const b1 = doux ? 7 : 0.8, b2 = doux ? 6 : 0.8, b3 = doux ? 9 : 1.2, zenith = doux ? 0.42 : 0.95, noir = doux ? 0.6 : 0.82, eclat = doux ? 0.88 : 1;
  const w = doux ? 512 : 1024, h = w / 2, D = new Uint16Array(w * h * 4), pas = (a, b, v) => { const t = min(1, max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  // Panneaux : azimut du milieu, demi-largeur, bas, haut (degrés), éclat.
  const P = [[-158, 15, 11, 48, 1.05], [-104, 8, 16, 56, 0.85], [-58, 19, 13, 44, 1.1], [4, 11, 10, 52, 0.95], [47, 6, 18, 60, 0.8], [92, 20, 12, 46, 1.05], [143, 7, 15, 54, 0.85]];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const el = ((j + 0.5) / h - 0.5) * 180, az = ((i + 0.5) / w - 0.5) * 360; let v;
    if (el >= 0) {
      v = 0.4 - 0.2 * pas(5, 40, el) + zenith * pas(doux ? 55 : 66, doux ? 82 : 72, el);
      for (const [a, l, b, t, e] of P) { const d = abs(((az - a + 540) % 360) - 180); v += (e * eclat - v) * pas(l + b1, l - b1, d) * pas(b - b2, b + b2, el) * pas(t + b3, t - b3, el); }
    } else {
      v = 0.25 + 0.22 * pas(-10, -42, el) - 0.12 * pas(-50, -85, el);
      for (const [a, l, , , e] of P) { const d = abs(((az - a + 540) % 360) - 180); v += 0.42 * e * pas(l + 5, l - 3, d) * pas(-8, -18, el) * pas(-64, -34, el); }
    }
    v = v * (1 - noir * pas(doux ? -14 : -8, doux ? -5 : -6.5, el) * pas(doux ? 5 : 1.2, doux ? -3 : -0.2, el));
    const k = (j * w + i) * 4, c = el > 0 ? [0.985, 1, 1.03] : [1.01, 1, 0.985];
    for (let q = 0; q < 3; q++) D[k + q] = THREE.DataUtils.toHalfFloat(v * c[q]); D[k + 3] = THREE.DataUtils.toHalfFloat(1);
  }
  const A = new THREE.DataTexture(D, w, h, THREE.RGBAFormat, THREE.HalfFloatType, THREE.EquirectangularReflectionMapping);
  A.magFilter = A.minFilter = THREE.LinearFilter; A.colorSpace = THREE.LinearSRGBColorSpace; A.needsUpdate = true;
  return (ATELIERS[+doux] = A);
}

/** Rouille logée dans les creux : l'attribut aCreux (0 à 1) la place, le grain de la carte de rugosité la découpe et la fond. */
export function rouiller(m) {
  let f = m.onBeforeCompile, cle = m.customProgramCacheKey; const copie = m.clone;
  const poser = (s, r) => {
    f.call(m, s, r);
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute float aCreux;\nvarying float vCreux;\nvoid main() {\n  vCreux = aCreux;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vCreux;\nvoid main() {').replace('#include <lights_physical_fragment>', `#ifdef USE_ROUGHNESSMAP
{
  float cR = texelRoughness.r + 1.15 * vCreux - 1.06, cP = smoothstep( 0.0, 0.3, cR ), cH = smoothstep( -0.4, 0.12, cR ) * smoothstep( 0.02, 0.3, vCreux );
  diffuseColor.rgb = mix( diffuseColor.rgb * mix( vec3( 1.0 ), vec3( 0.62, 0.53, 0.44 ), cH ), vec3( 0.13, 0.058, 0.028 ) * ( 0.4 + 1.1 * texelRoughness.r ), cP );
  roughnessFactor = mix( mix( roughnessFactor, 0.45, 0.6 * cH ), 0.92, cP ); metalnessFactor *= 1.0 - cP;
}
#endif
#include <lights_physical_fragment>`);
  };
  Object.defineProperty(m, 'onBeforeCompile', { get: () => poser, set: (v) => { f = v; }, configurable: true });
  Object.defineProperty(m, 'customProgramCacheKey', { get: () => () => `rouille-${cle.call(m)}`, set: (v) => { cle = v; }, configurable: true });
  m.clone = () => rouiller(copie.call(m));                                       // la visionneuse copie la matière (survol, coupe)
  return m;
}

/**
 * Cuir pleine fleur : petits grains arrondis et inégaux (six dixièmes de millimètre), presque effacés là où il est lustré,
 * pores, éraflures à peine visibles, poussière au fond du grain.
 */
export function cuir({ graine = 5, cellule = 7, eraflures = 210 } = {}) {
  const r = hasard(graine), n = N * N, H = new Float32Array(n), F = new Float32Array(n), G = new Float32Array(n), E = new Float32Array(n), W = new Float32Array(n), c = floor(N / cellule), px = new Float32Array(c * c).map(r), py = new Float32Array(c * c).map(r), ph = new Float32Array(c * c).map(r);
  bruit(F, 5, 0.6, r); bruit(F, 13, 0.4, r); bruit(F, 40, 0.25, r); bruit(G, 512, 0.7, r); bruit(G, 300, 0.7, r); bruit(W, 60, 1, r); bruit(W, 120, 0.7, r);
  for (let i = 0; i < eraflures; i++) trait(E, r() * N, r() * N, 10 + 200 * r() ** 3, r() * PI * 2, (r() - 0.5) * 0.02, 0.15 + 0.6 * r() ** 3);
  const D = new Uint8ClampedArray(n * 4), O = new Uint8ClampedArray(n * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = j * N + i, x = ((i + 6 * W[k]) / N) * c, y = ((j - 6 * W[(k + 33333) % n]) / N) * c, ix = floor(x), iy = floor(y); let d1 = 9, d2 = 9, id = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const q = ((iy + b + c) % c) * c + ((ix + a + c) % c), dx = ix + a + px[q] - x, dy = iy + b + py[q] - y, d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; id = q; } else if (d < d2) d2 = d; }
    // Grain bombé, sans sillon tranché ; il s'efface par plages (cuir lustré).
    const s = min(1, (Math.sqrt(d2) - Math.sqrt(d1)) * 1.5), creux = (1 - s) * (1 - s), vif = max(0.15, min(1, 0.6 + 1.3 * F[k])), e = min(1, E[k]), po = max(0, min(1, 0.35 + F[k])), pore = ph[id] > 0.93 ? max(0, 1 - 2.2 * Math.sqrt(d1)) : 0;
    const t = (0.92 + 0.05 * (ph[id] - 0.5) + 0.17 * F[k] + 0.09 * G[k]) * (1 - 0.13 * creux * vif - 0.22 * pore) + 0.3 * e, g = 0.07 * po * (0.3 + creux);
    H[k] = vif * (0.8 * (1 - creux) + 0.25 * ph[id]) + 0.16 * G[k] - 0.5 * pore - 0.15 * e;
    D[k * 4] = 255 * (t * (1 - g) + 0.62 * g); D[k * 4 + 1] = 255 * (t * (1 - g) + 0.63 * g); D[k * 4 + 2] = 255 * (t * (1 - g) + 0.65 * g); D[k * 4 + 3] = 255;
    O[k * 4 + 1] = 255 * min(1, 0.54 + 0.2 * creux + 0.28 * vif + 0.1 * po + 0.12 * e); O[k * 4 + 2] = 0; O[k * 4 + 3] = 255;
  }
  const orm = texture(O);
  return { map: texture(D, true), roughnessMap: orm, normalMap: normales(H, 0.42) };
}
