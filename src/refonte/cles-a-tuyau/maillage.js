// Pièces coulées et forgées : solides décrits par une distance signée (congés fondus, arêtes adoucies), puis maillés sur
// une grille à pas variable (un sommet par case traversée, ramené sur la surface). Normales prises sur la surface même :
// une fonte lisse avec peu de triangles. Chaque sommet porte aEtat = [creux, exposé, graine] : la matière (_cles/matiere.js)
// met la crasse dans les creux et l'usure sur les arrondis exposés.
import * as THREE from 'three';
import { facesPlanes } from '../../viewer/shapes.js';
import GLYPHES from '../_cles/glyphes.js';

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
  let mx = NaN, my = NaN, md = 0;   // dernier point calculé : même contour à toutes les hauteurs z
  return (x, y) => {
    if (x === mx && y === my) return md;
    let d = 1e9, s = 1;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[j];
      const ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay;
      const t = borne((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1), qx = wx - ex * t, qy = wy - ey * t;
      d = Math.min(d, qx * qx + qy * qy);
      const c1 = y >= ay, c2 = y < by, c3 = ex * wy > ey * wx;
      if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
    }
    mx = x; my = y;
    return (md = s * Math.sqrt(d));
  };
}
/** Suite de valeurs de a à b au pas donné. */
export const pas = (a, b, p) => { const n = Math.max(1, Math.round((b - a) / p)); return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n); };
/** Courbe lisse passant par des points du plan, échantillonnée. */
export const courbe = (pts, n) => new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(n).map((p) => [p.x, p.y]);

/** Maille la surface f(x, y, z) = 0 (symétrique en z) sur la grille X × Y × Z. ombre : portée (m) des creux ; expo : portée des arrondis exposés. */
export function mailler(f, X, Y, Z, ombre, expo = ombre * 0.8) {
  const nx = X.length, ny = Y.length, nz = Z.length, id = (i, j, k) => (k * ny + j) * nx + i;
  const V = new Float32Array(nx * ny * nz);
  // Pièces symétriques de part et d'autre de z = 0 : une moitié calculée, l'autre recopiée ; Z en dernier (contours en mémoire).
  // Par blocs de 4 : loin de la surface, une seule valeur au centre suffit.
  const B = 4, moitie = Math.ceil(nz / 2), marge = 0.35 * ombre;
  for (let j0 = 0; j0 < ny; j0 += B) for (let i0 = 0; i0 < nx; i0 += B) for (let k0 = 0; k0 < moitie; k0 += B) {
    const j1 = Math.min(ny, j0 + B) - 1, i1 = Math.min(nx, i0 + B) - 1, k1 = Math.min(moitie, k0 + B) - 1;
    const v0 = f((X[i0] + X[i1]) / 2, (Y[j0] + Y[j1]) / 2, (Z[k0] + Z[k1]) / 2);
    const loin = Math.abs(v0) > 1.1 * Math.hypot(X[i1] - X[i0], Y[j1] - Y[j0], Z[k1] - Z[k0]) / 2 + marge;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (let k = k0; k <= k1; k++) V[id(i, j, k)] = V[id(i, j, nz - 1 - k)] = loin ? v0 : f(X[i], Y[j], Z[k]);
  }
  const e = 1e-5, sommet = new Int32Array(nx * ny * nz).fill(-1), P = [], N = [], C = [], I = [];
  const grad = (x, y, z) => {   // pente (unitaire), sa raideur et la distance au point
    const v = f(x, y, z), a = f(x, y, z + e) - v, b = f(x + e, y, z) - v, c = f(x, y + e, z) - v, l = Math.sqrt(a * a + b * b + c * c) || 1;
    return [b / l, c / l, a / l, l / e, v];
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
    for (let it = 0; it < 3; it++) {
      g = grad(...p);
      const d = g[4] / Math.max(g[3], 0.3);
      p = p.map((q, m) => borne(q - g[m] * d, o[m] - lim[m] * 0.6, o[m] + lim[m] * 0.6));
    }
    g = grad(...p);
    sommet[id(i, j, k)] = P.length / 3;
    P.push(...p); N.push(g[0], g[1], g[2]);
    let c = 0;
    for (const r of [0.35, 0.7, 1]) c += borne(1 - f(p[0] + g[0] * r * ombre, p[1] + g[1] * r * ombre, p[2] + g[2] * r * ombre) / (r * ombre), 0, 1);
    c = borne(c / 3, 0, 1);
    let v2 = 0;
    for (const r of [0.6, 1]) v2 += borne(1 + f(p[0] - g[0] * r * expo, p[1] - g[1] * r * expo, p[2] - g[2] * r * expo) / (r * expo), 0, 1);
    C.push(c, borne(v2 * 1.1, 0, 1), 0);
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

/** Géométrie à partir de listes ; normales calculées si absentes ; C : aEtat. */
export function geometrie(P, I, N = null, C = null) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  if (I) g.setIndex(I);
  if (N) g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); else g.computeVertexNormals();
  g.setAttribute('aEtat', new THREE.Float32BufferAttribute(C || new Float32Array(P.length), 3));
  g.userData.edgeAngle = 180;
  return g;
}

/**
 * Pièce forgée ou découpée : contour fermé [[x, y], …] épaissi à ±h, arêtes arrondies au rayon r en `seg` pas. Normales
 * exactes ; coins francs au-delà de 35°. L'arrondi est noté « exposé » (l'usure s'y met), les faces non.
 */
export function forger(contour, h, r, seg = 3) {
  let c = contour.filter((p, i) => { const q = contour[(i + 1) % contour.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; });
  if (THREE.ShapeUtils.area(c.map(([x, y]) => new THREE.Vector2(x, y))) < 0) c = [...c].reverse();
  const n = c.length, P = [], N = [], E = [], I = [], nor = c.map((a, i) => { const b = c[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; });
  // Côtés qui restent une fois rentrés de r : un pan plus court que l'arrondi disparaît, et ses deux coins se rejoignent où
  // se croisent ses voisins (rentrés chacun de leur côté, ils se croisaient et la face se repliait).
  const reste = c.map((_, i) => i);
  const coin = (i, j) => { // croisement des côtés i et j, rentrés de r
    const u = nor[i], v = nor[j], p = c[j], k = 1 + u[0] * v[0] + u[1] * v[1];
    if (j === (i + 1) % n) return [p[0] - r * (u[0] + v[0]) / k, p[1] - r * (u[1] + v[1]) / k];
    const e = (u[0] * (c[i][0] - p[0]) + u[1] * (c[i][1] - p[1]) - r * (1 - (u[0] * v[0] + u[1] * v[1]))) / (u[1] * v[0] - u[0] * v[1]);
    return [p[0] - r * v[0] - e * v[1], p[1] - r * v[1] + e * v[0]];
  };
  for (let k = 0; k >= 0;) {
    const X = reste.map((e, i) => coin(reste.at(i - 1), e)), long = reste.map((e, i) => { const a = X[i], b = X[(i + 1) % X.length]; return (b[1] - a[1]) * nor[e][0] - (b[0] - a[0]) * nor[e][1]; });
    k = long.reduce((q, l, i) => (l < (q < 0 ? 0 : long[q]) ? i : q), -1);
    if (k >= 0) reste.splice(k, 1);
  }
  const som = c.map((p, i) => {
    const u = nor[(i + n - 1) % n], v = nor[i], q = u[0] * v[0] + u[1] * v[1], l = Math.hypot(u[0] + v[0], u[1] + v[1]), d = [(u[0] + v[0]) / l, (u[1] + v[1]) / l];
    const e = coin(reste.findLast((k) => k < i) ?? reste.at(-1), reste.find((k) => k >= i) ?? reste[0]);
    return { p, m: [(p[0] - e[0]) / r, (p[1] - e[1]) / r], u: q > 0.82 ? d : u, v: q > 0.82 ? d : v };
  });
  const tours = [];
  for (let j = 0; j <= seg; j++) tours.push(-Math.PI / 2 + (j / seg) * (Math.PI / 2));
  for (let j = 0; j <= seg; j++) tours.push((j / seg) * (Math.PI / 2));
  const mettre = (s, a, w, z) => { const co = Math.cos(a), si = Math.sin(a); P.push(s.p[0] - s.m[0] * r * (1 - co), s.p[1] - s.m[1] * r * (1 - co), z * (h - r) + r * si); N.push(w[0] * co, w[1] * co, si); E.push(0, 1.0 * Math.sin(2 * Math.abs(a)), 0); };
  for (let i = 0; i < n; i++) {
    const A = som[i], B = som[(i + 1) % n], b = P.length / 3;
    tours.forEach((a, j) => { const z = j <= seg ? -1 : 1; mettre(A, a, A.v, z); mettre(B, a, B.u, z); });
    for (let j = 0; j < tours.length - 1; j++) { const k = b + 2 * j; I.push(k, k + 1, k + 3, k, k + 3, k + 2); }
  }
  const plat = som.map((s) => new THREE.Vector2(s.p[0] - s.m[0] * r, s.p[1] - s.m[1] * r)), T = THREE.ShapeUtils.triangulateShape(plat, []);
  for (const s of [1, -1]) { const b = P.length / 3; for (const q of plat) { P.push(q.x, q.y, s * h); N.push(0, 0, s); E.push(0, 0, 0); } for (const [a, d, e] of T) I.push(...(s > 0 ? [b + a, b + d, b + e] : [b + a, b + e, b + d])); }
  return geometrie(P, I, N, E).toNonIndexed();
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

/**
 * Marque venue de fonte : lettres en relief à arête adoucie, h de haut, saillie s, centrées, face vers +Z, pied à z = 0.
 * Creux au pied (crasse retenue autour des lettres) ; jamais écaillées (exposé = −1), donc sans liseré.
 */
export function marque(texte, h, s) {
  const k = h / 1013, P = [], E = [], b = Math.min(0.35 * s, 0.03 * h);
  let x = -[...texte].reduce((t, c) => t + GLYPHES[c].ha, 0) * k / 2;
  for (const c of texte) {
    const t = GLYPHES[c].o.split(' '), p = new THREE.ShapePath(), n = () => +t[i++];
    let i = 0;
    while (i < t.length) {
      const q = t[i++];
      if (q === 'm') p.moveTo(n(), n()); else if (q === 'l') p.lineTo(n(), n());
      else { const u = n(), v = n(), a = n(), d = n(); p.quadraticCurveTo(a, d, u, v); }
    }
    const g = facesPlanes(new THREE.ExtrudeGeometry(p.toShapes(), { depth: (1.3 * s - b) / k, bevelEnabled: true, bevelThickness: b / k, bevelSize: b / k, bevelOffset: -b / k / 2, bevelSegments: 1, curveSegments: h < 0.026 ? 2 : 3 }));
    const a = (g.index ? g.toNonIndexed() : g).attributes.position.array;
    for (let j = 0; j < a.length; j += 9) {
      if (Math.max(a[j + 2], a[j + 5], a[j + 8]) < 1e-3) continue;   // dessous noyé
      for (let q = 0; q < 9; q += 3) { const z = a[j + q + 2] * k - 0.3 * s; P.push(a[j + q] * k + x, a[j + q + 1] * k - h / 2, z); E.push(z < 0.4 * s ? 0.9 : 0.05, -1, 0); }
    }
    x += GLYPHES[c].ha * k;
  }
  return geometrie(P, null, null, E);
}
