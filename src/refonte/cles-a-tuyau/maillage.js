// Pièces coulées et forgées : solides décrits par une distance signée (congés fondus, arêtes adoucies), puis maillés sur
// une grille à pas variable (un sommet par case traversée, ramené sur la surface). Normales prises sur la surface même :
// une fonte lisse avec peu de triangles. Les creux reçoivent un ton plus sombre (poussière grasse retenue).
import * as THREE from 'three';

export const borne = (v, a, b) => Math.min(b, Math.max(a, v));
/** Passage doux de 0 à 1 entre a et b. */
export const doux = (a, b, v) => { const t = borne((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Réunion et coupe de deux distances, raccordées par un congé d'environ k. */
export const reunir = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const couper = (a, b, k) => -reunir(-a, b, k);   // a moins b
export const croiser = (a, b, k) => -reunir(-a, -b, k);
/** Profil plan de distance d2 épaissi à ±h, arêtes au rayon r. */
export const epaissir = (d2, z, h, r) => {
  const a = d2 + r, b = Math.abs(z) - h + r;
  return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - r;
};
/** Distance signée à un polygone [[x, y], …] (négative dedans). */
export function polygone(pts) {
  const n = pts.length;
  return (x, y) => {
    let d = 1e9, s = 1;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[j];
      const ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay;
      const t = borne((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1), qx = wx - ex * t, qy = wy - ey * t;
      d = Math.min(d, qx * qx + qy * qy);
      const c1 = y >= ay, c2 = y < by, c3 = ex * wy > ey * wx;
      if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
    }
    return s * Math.sqrt(d);
  };
}
/** Suite de valeurs de a à b au pas donné. */
export const pas = (a, b, p) => { const n = Math.max(1, Math.round((b - a) / p)); return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n); };
/** Courbe lisse passant par des points du plan, échantillonnée. */
export const courbe = (pts, n) => new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(n).map((p) => [p.x, p.y]);

/** Maille la surface f(x, y, z) = 0 sur la grille X × Y × Z. ombre : portée (m) du noircissement des creux. */
export function mailler(f, X, Y, Z, ombre) {
  const nx = X.length, ny = Y.length, nz = Z.length, id = (i, j, k) => (k * ny + j) * nx + i;
  const V = new Float32Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[id(i, j, k)] = f(X[i], Y[j], Z[k]);
  const e = 1e-5, sommet = new Int32Array(nx * ny * nz).fill(-1), P = [], N = [], C = [], I = [];
  const grad = (x, y, z) => {
    const g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)];
    const l = Math.hypot(...g) || 1;
    return [g[0] / l, g[1] / l, g[2] / l, l / (2 * e)];
  };
  const AR = [];
  for (let c = 0; c < 8; c++) for (const b of [1, 2, 4]) if (!(c & b)) AR.push([c, c | b]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = [];
    let neg = 0;
    for (let c = 0; c < 8; c++) { v.push(V[id(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]); if (v[c] < 0) neg++; }
    if (!neg || neg === 8) continue;
    const xs = [X[i], X[i + 1]], ys = [Y[j], Y[j + 1]], zs = [Z[k], Z[k + 1]], s = [0, 0, 0];
    let n = 0;
    for (const [a, b] of AR) if ((v[a] < 0) !== (v[b] < 0)) {
      const t = v[a] / (v[a] - v[b]), q = (c) => [xs[c & 1], ys[(c >> 1) & 1], zs[c >> 2]], A = q(a), B = q(b);
      for (let m = 0; m < 3; m++) s[m] += A[m] + (B[m] - A[m]) * t;
      n++;
    }
    let p = s.map((q) => q / n), g;
    const o = [...p], lim = [xs[1] - xs[0], ys[1] - ys[0], zs[1] - zs[0]];
    for (let it = 0; it < 4; it++) {
      g = grad(...p);
      const d = f(...p) / Math.max(g[3], 0.3);
      p = p.map((q, m) => borne(q - g[m] * d, o[m] - lim[m] * 0.6, o[m] + lim[m] * 0.6));
    }
    g = grad(...p);
    sommet[id(i, j, k)] = P.length / 3;
    P.push(...p); N.push(g[0], g[1], g[2]);
    let c = 0;
    for (const r of [0.35, 0.7, 1]) c += borne(1 - f(p[0] + g[0] * r * ombre, p[1] + g[1] * r * ombre, p[2] + g[2] * r * ombre) / (r * ombre), 0, 1);
    c = borne(c / 3, 0, 1);
    C.push(1 - 0.62 * c, 1 - 0.66 * c, 1 - 0.7 * c);
  }
  const face = (a, b, c, d, inv) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    // La plus courte diagonale épouse mieux les congés.
    const l = (p, q) => Math.hypot(P[p * 3] - P[q * 3], P[p * 3 + 1] - P[q * 3 + 1], P[p * 3 + 2] - P[q * 3 + 2]);
    const t = l(a, c) <= l(b, d) ? [a, b, c, a, c, d] : [b, c, d, b, d, a];
    for (let m = 0; m < 6; m += 3) I.push(t[m], inv ? t[m + 2] : t[m + 1], inv ? t[m + 1] : t[m + 2]);
  };
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const s = V[id(i, j, k)] < 0;
    if (j && k && s !== V[id(i + 1, j, k)] < 0) face(sommet[id(i, j - 1, k - 1)], sommet[id(i, j, k - 1)], sommet[id(i, j, k)], sommet[id(i, j - 1, k)], !s);
    if (i && k && s !== V[id(i, j + 1, k)] < 0) face(sommet[id(i - 1, j, k - 1)], sommet[id(i - 1, j, k)], sommet[id(i, j, k)], sommet[id(i, j, k - 1)], !s);
    if (i && j && s !== V[id(i, j, k + 1)] < 0) face(sommet[id(i - 1, j - 1, k)], sommet[id(i, j - 1, k)], sommet[id(i, j, k)], sommet[id(i - 1, j, k)], !s);
  }
  return geometrie(P, I, N, C);
}

/** Géométrie à partir de listes ; normales et teinte calculées si absentes. */
export function geometrie(P, I, N = null, C = null) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  if (I) g.setIndex(I);
  if (N) g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); else g.computeVertexNormals();
  g.setAttribute('color', new THREE.Float32BufferAttribute(C || new Float32Array(P.length).fill(1), 3));
  g.userData.edgeAngle = 180;
  return g;
}

/** Volume (m³) et moment du premier ordre d'un maillage fermé. */
export function volume(g) {
  const p = g.attributes.position.array, ix = g.index?.array, n = ix ? ix.length : p.length / 3;
  let v = 0; const m = [0, 0, 0];
  for (let t = 0; t < n; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => (ix ? ix[t + k] : t + k) * 3);
    const d = (p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) + p[a + 1] * (p[b + 2] * p[c] - p[b] * p[c + 2]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c])) / 6;
    v += d;
    for (let k = 0; k < 3; k++) m[k] += (d * (p[a + k] + p[b + k] + p[c + k])) / 4;
  }
  return { v, m };
}

// Lettres bâton en lignes brisées, dans une case de 1 de haut ; largeur en dernier.
const LETTRES = {
  R: [[[0, 0], [0, 1], [0.38, 1], [0.55, 0.87], [0.55, 0.64], [0.38, 0.5], [0, 0.5]], [[0.28, 0.5], [0.58, 0]], 0.58],
  I: [[[0, 1], [0, 0]], 0],
  D: [[[0, 0], [0, 1], [0.32, 1], [0.52, 0.86], [0.6, 0.62], [0.6, 0.38], [0.52, 0.14], [0.32, 0], [0, 0]], 0.6],
  G: [[[0.6, 0.82], [0.46, 0.97], [0.28, 1], [0.08, 0.86], [0, 0.5], [0.08, 0.14], [0.28, 0], [0.48, 0.03], [0.6, 0.18], [0.6, 0.45], [0.36, 0.45]], 0.6],
  0: [[[0.28, 1], [0.08, 0.88], [0, 0.5], [0.08, 0.12], [0.28, 0], [0.48, 0.12], [0.56, 0.5], [0.48, 0.88], [0.28, 1]], 0.56],
  1: [[[0, 0.8], [0.2, 1], [0.2, 0]], 0.2],
  2: [[[0, 0.78], [0.1, 0.95], [0.28, 1], [0.48, 0.9], [0.52, 0.7], [0.42, 0.5], [0, 0], [0.55, 0]], 0.55],
  3: [[[0, 0.88], [0.24, 1], [0.48, 0.9], [0.5, 0.68], [0.24, 0.53], [0.52, 0.38], [0.52, 0.14], [0.26, 0], [0, 0.1]], 0.52],
  4: [[[0.42, 0], [0.42, 1], [0, 0.3], [0.58, 0.3]], 0.58],
  6: [[[0.48, 0.95], [0.24, 0.96], [0.05, 0.7], [0, 0.32], [0.1, 0.07], [0.28, 0], [0.48, 0.1], [0.54, 0.32], [0.46, 0.52], [0.26, 0.58], [0.05, 0.44]], 0.54],
  8: [[[0.28, 0.54], [0.06, 0.66], [0.06, 0.88], [0.28, 1], [0.5, 0.88], [0.5, 0.66], [0.28, 0.54], [0.03, 0.4], [0.02, 0.13], [0.28, 0], [0.54, 0.13], [0.53, 0.4], [0.28, 0.54]], 0.56],
  '"': [[[0, 1], [0, 0.72]], [[0.18, 1], [0.18, 0.72]], 0.18],
};
/** Adoucit les coins ouverts d'une ligne brisée (les angles francs restent). */
function adoucir(l) {
  const out = [l[0]], ferme = l.length > 3 && Math.hypot(l[0][0] - l.at(-1)[0], l[0][1] - l.at(-1)[1]) < 1e-9;
  for (let i = 1; i < l.length - 1; i++) {
    const [a, b, c] = [l[i - 1], l[i], l[i + 1]], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]];
    if ((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v)) < 0.15) out.push(b);
    else out.push([b[0] - u[0] / 4, b[1] - u[1] / 4], [b[0] + v[0] / 4, b[1] + v[1] / 4]);
  }
  out.push(ferme ? out[0] : l.at(-1));
  return out;
}
/** Marque venue de fonte : lettres en relief (traits bombés de demi-largeur r), hauteur h, centrée, face vers +Z. */
export function marque(texte, h, r) {
  const P = [], I = [], ecart = 0.3, L = [...texte].map((c) => LETTRES[c]);
  let x0 = -(L.reduce((t, l) => t + l.at(-1) + ecart, -ecart)) / 2;
  for (const l of L) {
    for (const ligne of l.slice(0, -1).map(adoucir)) for (let i = 0; i < ligne.length - 1; i++) {
      const [a, b] = [ligne[i], ligne[i + 1]].map(([x, y]) => [(x0 + x) * h, (y - 0.5) * h]);
      const u = [b[0] - a[0], b[1] - a[1]], n = Math.hypot(...u); u[0] *= r / n; u[1] *= r / n;
      const o = P.length / 3;
      // Trait à dos arrondi, un peu débordant à chaque bout : les coins se recouvrent sans trou.
      for (const [q, s] of [[a, -1], [b, 1]]) for (const [t, z, e] of [[1, -0.3, 0.9], [0.55, 0.8, 0.45], [-0.55, 0.8, 0.45], [-1, -0.3, 0.9]]) P.push(q[0] + s * u[0] * e - u[1] * t, q[1] + s * u[1] * e + u[0] * t, z * r);
      for (let j = 0; j < 3; j++) I.push(o + j, o + j + 1, o + 4 + j, o + j + 1, o + 5 + j, o + 4 + j);
      I.push(o, o + 2, o + 1, o, o + 3, o + 2, o + 4, o + 5, o + 6, o + 4, o + 6, o + 7);
    }
    x0 += l.at(-1) + ecart;
  }
  return geometrie(P, I);
}
