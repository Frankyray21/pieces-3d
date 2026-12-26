// Coques moulées des outils à main (scie Makita, visseuse Milwaukee), refaites par Opus 5.6.
//
// Une coque est une surface implicite f(x, y, z) en millimètres (négative dans la matière) : les volumes se fondent
// avec de vrais congés, la surface est maillée une fois, puis tranchée le long de courbes exactes (limites du
// surmoulage, plaques, ouïes). Chaque morceau reçoit son relief et une arête arrondie : les joints se voient.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { withFinish } from '../../viewer/materials.js';
import { facesPlanes } from '../../viewer/shapes.js';

export const MM = 0.001;
export const borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// ------------------------------------------------------------------ fonctions de distance

/** Union (ou intersection) fondue sur k millimètres. */
export const fond = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - (h * h * k) / 4; };
export const croise = (a, b, k) => -fond(-a, -b, k);

/**
 * Courbe y(x) par des points, sans dépassement (cubique monotone), tabulée tous les 0,25 mm. lisse (mm) : fond les
 * raccords, pour que la courbure soit continue et que les reflets filent sans vague le long du moulage.
 */
export function courbe(pts, lisse = 0) {
  const n = pts.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
  const x0 = pts[0][0], x1 = pts[n - 1][0], N = Math.ceil((x1 - x0) * 4), T = new Float64Array(N + 2);
  let k = 0;
  for (let j = 0; j <= N; j++) {
    const x = Math.min(x1, x0 + j / 4);
    while (k < n - 2 && x > pts[k + 1][0]) k++;
    const h = pts[k + 1][0] - pts[k][0], t = (x - pts[k][0]) / h, a = 1 - t;
    T[j] = pts[k][1] * a * a * (1 + 2 * t) + pts[k + 1][1] * t * t * (3 - 2 * t) + h * m[k] * t * a * a - h * m[k + 1] * a * t * t;
  }
  T[N + 1] = T[N];
  const w = Math.round(lisse * 4);
  if (w > 0) for (let q = 0; q < 3; q++) {
    const S = Float64Array.from(T);
    for (let j = 0; j <= N; j++) {
      const h = Math.min(w, j, N - j); // fenêtre rétrécie aux bouts : les extrémités ne bougent pas
      let v = 0;
      for (let i = -h; i <= h; i++) v += S[j + i];
      T[j] = v / (2 * h + 1);
    }
    T[N + 1] = T[N];
  }
  return (x) => { const u = borne((x - x0) * 4, 0, N), i = Math.floor(u); return T[i] + (T[i + 1] - T[i]) * (u - i); };
}

/** Coins d'un polygone arrondis au rayon r (r par point possible en troisième valeur). */
export function arrondir(pts, r = 0, n = 4) {
  const out = [], N = pts.length;
  pts.forEach((p, i) => {
    const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N], R = p[2] ?? r;
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), k = Math.min(R, la * 0.49, lb * 0.49);
    if (k < 1e-3) { out.push([p[0], p[1]]); return; }
    const A = [p[0] + ((a[0] - p[0]) * k) / la, p[1] + ((a[1] - p[1]) * k) / la], B = [p[0] + ((b[0] - p[0]) * k) / lb, p[1] + ((b[1] - p[1]) * k) / lb];
    for (let j = 0; j <= n; j++) { const t = j / n, u = 1 - t; out.push([u * u * A[0] + 2 * u * t * p[0] + t * t * B[0], u * u * A[1] + 2 * u * t * p[1] + t * t * B[1]]); }
  });
  return out;
}

/** Distance au contour d'un polygone, positive à l'intérieur. */
export function dans(pts) {
  const n = pts.length;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return (x, y) => {
    const loin = Math.max(x0 - x, x - x1, y0 - y, y - y1);
    if (loin > 6) return -loin;
    let d = 1e18, s = -1;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const ex = pts[j][0] - pts[i][0], ey = pts[j][1] - pts[i][1], wx = x - pts[i][0], wy = y - pts[i][1];
      const t = borne((wx * ex + wy * ey) / (ex * ex + ey * ey || 1)), bx = wx - ex * t, by = wy - ey * t;
      d = Math.min(d, bx * bx + by * by);
      if ((pts[i][1] > y) !== (pts[j][1] > y) && x < (ex * wy) / (ey || 1e-12) + pts[i][0]) s = -s;
    }
    return s * Math.sqrt(d);
  };
}
/** Distance (positive) à une ligne brisée. */
export const ligne = (pts) => (x, y) => {
  let d = 1e18;
  for (let i = 0; i < pts.length - 1; i++) {
    const ex = pts[i + 1][0] - pts[i][0], ey = pts[i + 1][1] - pts[i][1], wx = x - pts[i][0], wy = y - pts[i][1];
    const t = borne((wx * ex + wy * ey) / (ex * ex + ey * ey)), bx = wx - ex * t, by = wy - ey * t;
    d = Math.min(d, bx * bx + by * by);
  }
  return Math.sqrt(d);
};

/** Section en superellipse (demi-axes a, b ; exposant n) : distance approchée. */
export const galbe = (u, v, a, b, n = 2.6) => {
  const p = Math.abs(u) / a, q = Math.abs(v) / b, m = Math.max(p, q), r = Math.min(p, q) / (m || 1);
  // Loin de la surface, ou presque sur un axe : la puissance ne change rien.
  const s = m > 2.5 || r < 0.02 ? m : m * Math.pow(1 + Math.pow(r, n), 1 / n);
  return (s - 1) * Math.min(a, b);
};
/** Boîte arrondie centrée. */
export const boite = (x, y, z, a, b, c, r) => {
  const p = Math.abs(x) - a + r, q = Math.abs(y) - b + r, s = Math.abs(z) - c + r;
  return Math.hypot(Math.max(p, 0), Math.max(q, 0), Math.max(s, 0)) + Math.min(0, Math.max(p, q, s)) - r;
};

// ------------------------------------------------------------------ maillage

const EPS = 0.05;
function gradient(f, x, y, z) {
  const g = [f(x + EPS, y, z) - f(x - EPS, y, z), f(x, y + EPS, z) - f(x, y - EPS, z), f(x, y, z + EPS) - f(x, y, z - EPS)];
  const l = Math.hypot(...g) || 1;
  return [g[0] / l, g[1] / l, g[2] / l, l / (2 * EPS)];
}
/** Ramène un point sur la surface. */
function poser(f, p, max) {
  for (let k = 0; k < 4; k++) {
    const v = f(p[0], p[1], p[2]);
    if (Math.abs(v) < 0.004) break;
    const g = gradient(f, p[0], p[1], p[2]), d = borne(v / Math.max(0.3, g[3]), -max, max);
    p[0] -= g[0] * d; p[1] -= g[1] * d; p[2] -= g[2] * d;
  }
  return p;
}

/**
 * Maille la surface f = 0 dans la boîte [min, max] au pas donné. miroir : f est symétrique en z ; seule la moitié
 * z ≥ 0 est maillée (bord net en z = 0), à compléter par miroir().
 */
export function mailler(f, min, max, pas, { miroir: demi = false, vif = false } = {}) {
  // Marge autour de la boîte : une face à moins d'une maille du bord resterait ouverte.
  const lo = min.map((v) => v - 1.6 * pas), F = demi ? (x, y, z) => f(x, y, Math.abs(z)) : f;
  if (demi) lo[2] = -1.5 * pas;
  max = max.map((v) => v + 0.8 * pas);
  const [nx, ny, nz] = [0, 1, 2].map((i) => Math.ceil((max[i] - lo[i]) / pas) + 1);
  const V = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const v = F(lo[0] + i * pas, lo[1] + j * pas, lo[2] + k * pas);
    V[at(i, j, k)] = v;
    if (v > 4 * pas) { // loin de la matière : on saute
      const s = Math.min(nx - 1 - i, Math.floor((v * 0.5) / pas) - 1);
      for (let q = 1; q <= s; q++) V[at(i + q, j, k)] = v;
      if (s > 0) i += s;
    }
  }
  const ids = new Int32Array(nx * ny * nz).fill(-1), p = [], n = [], t = [];
  const C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const A = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = C.map((c) => V[at(i + c[0], j + c[1], k + c[2])]);
    const neg = v.reduce((s, x) => s + (x < 0 ? 1 : 0), 0);
    if (neg === 0 || neg === 8) continue;
    const q = [0, 0, 0];
    let m = 0;
    for (const [a, b] of A) if ((v[a] < 0) !== (v[b] < 0)) {
      const u = v[a] / (v[a] - v[b]);
      for (let c = 0; c < 3; c++) q[c] += C[a][c] + (C[b][c] - C[a][c]) * u;
      m++;
    }
    // Cellule traversée par une arête vive (la surface n'y est pas plane) : le sommet glisse jusqu'à l'arête.
    let c = q.map((x) => x / m);
    const moyenne = v.reduce((s, x) => s + x, 0) / 8;
    if (vif && Math.abs(F(lo[0] + (i + 0.5) * pas, lo[1] + (j + 0.5) * pas, lo[2] + (k + 0.5) * pas) - moyenne) > 0.045 * pas) {
      const H = [];
      for (const [a, b] of A) if ((v[a] < 0) !== (v[b] < 0)) {
        const u = v[a] / (v[a] - v[b]), h = [0, 1, 2].map((e) => C[a][e] + (C[b][e] - C[a][e]) * u);
        const P = poser(F, [lo[0] + (i + h[0]) * pas, lo[1] + (j + h[1]) * pas, lo[2] + (k + h[2]) * pas], pas * 0.3);
        H.push([(P[0] - lo[0]) / pas - i, (P[1] - lo[1]) / pas - j, (P[2] - lo[2]) / pas - k, ...gradient(F, ...P)]);
      }
      for (let e = 0; e < 14; e++) {
        const d = [0, 0, 0];
        for (const h of H) { const t = (c[0] - h[0]) * h[3] + (c[1] - h[1]) * h[4] + (c[2] - h[2]) * h[5]; for (let o = 0; o < 3; o++) d[o] -= (t * h[3 + o]) / H.length; }
        c = c.map((x, o) => borne(x + 1.4 * d[o], -0.05, 1.05));
      }
      q[0] = c[0] * m; q[1] = c[1] * m; q[2] = c[2] * m;
    }
    const w = poser(F, [lo[0] + (i + q[0] / m) * pas, lo[1] + (j + q[1] / m) * pas, lo[2] + (k + q[2] / m) * pas], pas * 0.5);
    ids[at(i, j, k)] = p.length / 3;
    p.push(...w); n.push(...gradient(F, ...w).slice(0, 3));
  }
  const quad = (a, b, c, d, dir) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (dir) t.push(a, b, c, a, c, d); else t.push(a, c, b, a, d, c);
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = V[at(i, j, k)] < 0;
    if (s !== V[at(i + 1, j, k)] < 0) quad(ids[at(i, j - 1, k - 1)], ids[at(i, j, k - 1)], ids[at(i, j, k)], ids[at(i, j - 1, k)], s);
    if (s !== V[at(i, j + 1, k)] < 0) quad(ids[at(i - 1, j, k - 1)], ids[at(i - 1, j, k)], ids[at(i, j, k)], ids[at(i, j, k - 1)], s);
    if (s !== V[at(i, j, k + 1)] < 0) quad(ids[at(i - 1, j - 1, k)], ids[at(i, j - 1, k)], ids[at(i, j, k)], ids[at(i - 1, j, k)], s);
  }
  let M = { p, n, t, f: F };
  if (demi) {
    M = extraire(fendre(M, (x, y, z) => z), 1);
    for (let i = 2; i < M.p.length; i += 3) if (M.p[i] < 1e-3) { M.p[i] = 0; const l = Math.hypot(M.n[i - 2], M.n[i - 1]) || 1; M.n[i - 2] /= l; M.n[i - 1] /= l; M.n[i] = 0; }
  }
  return M;
}

/** Coupe les triangles le long de g = 0 ; M.cote[triangle] vaut 1 (g > 0) ou −1. Les sommets restent partagés. */
export function fendre(M, g, niveau = 0) {
  const p = M.p.slice(), n = M.n.slice(), t = [], cote = [], G = (x, y, z) => g(x, y, z) - niveau;
  const v = [];
  for (let i = 0; i < p.length; i += 3) { const w = G(p[i], p[i + 1], p[i + 2]); v.push(Math.abs(w) < 0.01 ? 0 : w); }
  const cache = new Map();
  const couper = (a, b) => {
    const cle = a < b ? a * 1e7 + b : b * 1e7 + a;
    let id = cache.get(cle);
    if (id !== undefined) return id;
    let lo = 0, hi = 1, va = v[a], vb = v[b], q;
    const P = (u) => [0, 1, 2].map((c) => p[a * 3 + c] + (p[b * 3 + c] - p[a * 3 + c]) * u);
    for (let k = 0; k < 7; k++) {
      const u = k < 2 ? lo + ((hi - lo) * va) / (va - vb) : (lo + hi) / 2;
      q = P(u);
      const w = G(...q);
      if (Math.abs(w) < 0.01) break;
      if (w > 0 === va > 0) { lo = u; va = w; } else { hi = u; vb = w; }
    }
    poser(M.f, q, 0.3);
    id = p.length / 3;
    p.push(...q); n.push(...gradient(M.f, ...q).slice(0, 3)); v.push(0);
    cache.set(cle, id);
    return id;
  };
  const tri = (a, b, c, s) => { t.push(a, b, c); cote.push(s); };
  for (let i = 0; i < M.t.length; i += 3) {
    let T = [M.t[i], M.t[i + 1], M.t[i + 2]];
    const S = T.map((k) => Math.sign(v[k])), pos = S.filter((s) => s > 0).length, neg = S.filter((s) => s < 0).length;
    if (!pos || !neg) { tri(...T, pos ? 1 : -1); continue; }
    if (pos + neg === 2) { // un sommet sur la ligne
      const k = S.indexOf(0); T = [T[k], T[(k + 1) % 3], T[(k + 2) % 3]];
      const m = couper(T[1], T[2]);
      tri(T[0], T[1], m, Math.sign(v[T[1]])); tri(T[0], m, T[2], Math.sign(v[T[2]]));
    } else {
      const seul = pos === 1 ? 1 : -1, k = S.indexOf(seul); T = [T[k], T[(k + 1) % 3], T[(k + 2) % 3]];
      const a = couper(T[0], T[1]), b = couper(T[0], T[2]);
      tri(T[0], a, b, seul); tri(a, T[1], T[2], -seul); tri(a, T[2], b, -seul);
    }
  }
  return { p, n, t, cote, f: M.f };
}

/** Les triangles d'un côté, avec leurs seuls sommets. */
export function extraire(M, s) {
  const neuf = new Map(), p = [], n = [], t = [];
  for (let i = 0; i < M.t.length; i++) {
    if (M.cote[(i / 3) | 0] !== s) continue;
    const k = M.t[i];
    let id = neuf.get(k);
    if (id === undefined) { id = p.length / 3; neuf.set(k, id); p.push(M.p[k * 3], M.p[k * 3 + 1], M.p[k * 3 + 2]); n.push(M.n[k * 3], M.n[k * 3 + 1], M.n[k * 3 + 2]); }
    t.push(id);
  }
  return { p, n, t, f: M.f };
}

/** Raffine les arêtes plus longues que lim près de la ligne g = 0 (petits détails : ouïes, coins de plaque). */
export function raffiner(M, g, lim = 1, passes = 2, angle = 0, ou = null) {
  for (let k = 0; k < passes; k++) {
    const p = M.p.slice(), n = M.n.slice(), t = [], cache = new Map();
    const v = [];
    const ca = Math.cos(angle);
    if (!angle) for (let i = 0; i < p.length; i += 3) v.push(Math.abs(g(p[i], p[i + 1], p[i + 2])));
    const vise = (a, b, l) => (angle ? n[a * 3] * n[b * 3] + n[a * 3 + 1] * n[b * 3 + 1] + n[a * 3 + 2] * n[b * 3 + 2] < ca && (!ou || ou(p[a * 3], p[a * 3 + 1], p[a * 3 + 2])) : Math.min(v[a], v[b]) < 0.55 * l);
    const milieu = (a, b) => {
      if (!angle && Math.min(v[a], v[b]) > 5) return -1; // loin de la ligne (aucune arête ne dépasse 9 mm)
      const cle = a < b ? a * 1e7 + b : b * 1e7 + a;
      if (cache.has(cle)) return cache.get(cle);
      const l = Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]);
      let id = -1;
      if (l > lim && vise(a, b, l)) {
        const q = [0, 1, 2].map((c) => (p[a * 3 + c] + p[b * 3 + c]) / 2);
        poser(M.f, q, angle ? l * 0.35 : 0.3);
        if (p[a * 3 + 2] === 0 && p[b * 3 + 2] === 0) q[2] = 0;
        id = p.length / 3; p.push(...q); n.push(...gradient(M.f, ...q).slice(0, 3));
      }
      cache.set(cle, id);
      return id;
    };
    for (let i = 0; i < M.t.length; i += 3) {
      const T = [M.t[i], M.t[i + 1], M.t[i + 2]], m = [milieu(T[0], T[1]), milieu(T[1], T[2]), milieu(T[2], T[0])];
      const nb = m.filter((x) => x >= 0).length;
      if (nb === 0) t.push(...T);
      else if (nb === 3) t.push(T[0], m[0], m[2], m[0], T[1], m[1], m[2], m[1], T[2], m[0], m[1], m[2]);
      else if (nb === 1) { const j = m.findIndex((x) => x >= 0), a = T[j], b = T[(j + 1) % 3], c = T[(j + 2) % 3]; t.push(a, m[j], c, m[j], b, c); }
      else { const j = m.findIndex((x) => x < 0), a = T[j], b = T[(j + 1) % 3], c = T[(j + 2) % 3], mb = m[(j + 1) % 3], mc = m[(j + 2) % 3]; t.push(a, b, mb, a, mb, mc, mc, mb, c); }
    }
    if (p.length === M.p.length) break;
    M = { p, n, t, f: M.f };
  }
  return M;
}

/** ou(x, y, z) : zone visée. Raffine là où la surface tourne de plus de a radians d'un sommet à l'autre : congés et arêtes nets, plats économes. */
export const affiner = (M, a = 0.2, lim = 0.6, passes = 3, ou = null) => raffiner(M, null, lim, passes, a, ou);

/** Fond d'un trou : le morceau descendu de h millimètres, avec sa paroi. */
export const enfoncer = (M, h) => relief(M, () => 99, -h, 0, -h);

/** Paroi intérieure d'une demi-coque : la surface rentrée de ep, retournée, et la tranche du plan de joint. */
export function paroi(M, ep) {
  const p = [], n = [], t = [];
  for (let i = 0; i < M.p.length; i++) { p.push(M.p[i] - M.n[i] * ep); n.push(-M.n[i]); }
  for (let i = 2; i < p.length; i += 3) if (M.p[i] === 0) p[i] = 0;
  for (let i = 0; i < M.t.length; i += 3) t.push(M.t[i], M.t[i + 2], M.t[i + 1]);
  const bord = new Map();
  for (let i = 0; i < M.t.length; i += 3) for (let k = 0; k < 3; k++) {
    const a = M.t[i + k], b = M.t[i + (k + 1) % 3], inv = b * 1e7 + a;
    if (bord.has(inv)) bord.delete(inv); else bord.set(a * 1e7 + b, [a, b]);
  }
  for (const [a, b] of bord.values()) {
    const plat = M.p[a * 3 + 2] === 0 && M.p[b * 3 + 2] === 0, c = p.length / 3, v = plat ? [0, 0, -1] : [-M.n[a * 3 + 1], M.n[a * 3], 0];
    for (const k of [a, b]) for (const s of [0, 1]) { for (let j = 0; j < 3; j++) p.push(M.p[k * 3 + j] - M.n[k * 3 + j] * (s ? ep : 0.35 * ep)); n.push(...v); }
    t.push(c, c + 2, c + 1, c + 2, c + 3, c + 1);
  }
  return { p, n, t, f: M.f };
}

/**
 * Relief d'un morceau : surface décalée de off, bord arrondi au rayon r, flanc rentré (d = distance au bord, positive
 * dedans). Le morceau est coupé le long de d = r, distance mesurée SUR la surface ; le congé est ensuite balayé le long
 * de cette ligne, quart de rond à normales exactes. Il ne dépend plus du maillage de la coque : joint droit et régulier.
 * bosse(x, y, z) : relief fin ajouté au plein du morceau (stries), nul au bord ; sale(x, y, z) : sa poussière.
 */
function relief(M, d, off, r, flanc, { bosse = null, sale: poudre = null } = {}) {
  const e = 0.1;
  /** Direction de sortie dans la surface, et pente de d le long de la surface. */
  const sortie = (x, y, z, a) => {
    const g = [d(x + e, y, z) - d(x - e, y, z), d(x, y + e, z) - d(x, y - e, z), z === 0 ? 0 : d(x, y, z + e) - d(x, y, z - e)];
    const s = g[0] * a[0] + g[1] * a[1] + g[2] * a[2];
    for (let c = 0; c < 3; c++) g[c] -= s * a[c];
    const l = Math.hypot(...g);
    return [-g[0] / (l || 1), -g[1] / (l || 1), -g[2] / (l || 1), l / (2 * e)];
  };
  const G = (x, y, z) => {
    const v = d(x, y, z);
    if (v > r || v < 0.12 * r) return v - r;
    return v / Math.max(0.15, sortie(x, y, z, gradient(M.f, x, y, z))[3]) - r;
  };
  if (r > 0) { const S = extraire(fendre(M, G), 1); if (S.t.length) M = S; else r = 0; }
  const p = M.p.slice(), n = M.n.slice(), N = p.length / 3, sale = new Array(N).fill(0);
  for (let i = 0; i < N; i++) {
    const o = i * 3, x = M.p[o], y = M.p[o + 1], z = M.p[o + 2], a = [M.n[o], M.n[o + 1], M.n[o + 2]];
    let h = off;
    if (bosse) {
      const v = bosse(x, y, z), g = [bosse(x + e, y, z) - bosse(x - e, y, z), bosse(x, y + e, z) - bosse(x, y - e, z), bosse(x, y, z + e) - bosse(x, y, z - e)].map((q) => q / (2 * e));
      const s = g[0] * a[0] + g[1] * a[1] + g[2] * a[2], m = [0, 1, 2].map((c) => a[c] - g[c] + s * a[c]), l = Math.hypot(...m);
      for (let c = 0; c < 3; c++) n[o + c] = m[c] / l;
      h += v;
    }
    if (poudre) sale[i] = poudre(x, y, z);
    for (let c = 0; c < 3; c++) p[o + c] += a[c] * h;
    if (z === 0) { p[o + 2] = 0; }
  }
  // Arêtes libres du morceau (sauf le plan de joint) : congé balayé puis flanc, descendus sous la surface.
  const t = M.t.slice(), fin = t.length, dur = [], bord = new Map();
  for (let i = 0; i < M.t.length; i += 3) for (let k = 0; k < 3; k++) {
    const a = M.t[i + k], b = M.t[i + (k + 1) % 3], inv = b * 1e7 + a;
    if (bord.has(inv)) bord.delete(inv); else bord.set(a * 1e7 + b, [a, b]);
  }
  const K = 3, rangs = new Map(), suivant = new Map(), arrivee = new Set();
  const surBord = (v) => Math.abs(G(M.p[v * 3], M.p[v * 3 + 1], M.p[v * 3 + 2])) < 0.3;
  /** Sommets du profil au point v du bord : quart de rond, puis pied du flanc. */
  const rang = (v) => {
    if (rangs.has(v)) return rangs.get(v);
    const o = v * 3, x = M.p[o], y = M.p[o + 1], z = M.p[o + 2], a = [M.n[o], M.n[o + 1], M.n[o + 2]];
    const s = sortie(x, y, z, a), id = p.length / 3;
    for (let k = 0; k <= K + 1; k++) {
        const q = (Math.min(k, K) / K) * Math.PI * 0.5, w = r * Math.sin(q), h = off - r * (1 - Math.cos(q)) - (k > K ? flanc : 0);
        for (let c = 0; c < 3; c++) { p.push(M.p[o + c] + s[c] * w + a[c] * h); n.push(a[c] * Math.cos(q) + s[c] * Math.sin(q)); }
        sale.push(k > K ? 0.7 : k === K ? 0.3 : 0);
    }
    rangs.set(v, id);
    return id;
  };
  for (const [a, b] of bord.values()) {
    if (M.p[a * 3 + 2] === 0 && M.p[b * 3 + 2] === 0) continue;
    if (r > 0 && surBord(a) && surBord(b) && !suivant.has(a)) { suivant.set(a, b); arrivee.add(b); } else dur.push([a, b]);
  }
  // Le bord est suivi de proche en proche ; les points alignés à 0,04 mm près sont sautés.
  const P = (v) => [M.p[v * 3], M.p[v * 3 + 1], M.p[v * 3 + 2]], pareil = (a, b) => M.n[a * 3] * M.n[b * 3] + M.n[a * 3 + 1] * M.n[b * 3 + 1] + M.n[a * 3 + 2] * M.n[b * 3 + 2] > 0.985;
  const droit = (L) => {
    const a = P(L[0]), b = P(L[L.length - 1]), u = b.map((v, c) => v - a[c]), l = Math.hypot(...u);
    if (l > 6 || l < 1e-6 || !pareil(L[0], L[L.length - 1])) return false;
    return L.every((v) => { const w = P(v).map((q, c) => q - a[c]), s = (w[0] * u[0] + w[1] * u[1] + w[2] * u[2]) / l; return s > -0.02 && s < l + 0.02 && w[0] ** 2 + w[1] ** 2 + w[2] ** 2 - s * s < 0.0016; });
  };
  const balayer = (a, b) => { const u = rang(a), v = rang(b); for (let k = 0; k <= K; k++) t.push(u + k, u + k + 1, v + k, v + k, u + k + 1, v + k + 1); };
  for (const depart of [...[...suivant.keys()].filter((v) => !arrivee.has(v)), ...suivant.keys()]) {
    let L = [depart], v = depart;
    while (suivant.has(v)) {
      const s = suivant.get(v); suivant.delete(v);
      if (L.length > 1 && !droit([...L, s])) { balayer(L[0], v); L = [v]; }
      L.push(s); v = s;
    }
    if (L.length > 1) balayer(L[0], v);
  }
  const doux = [fin, t.length];
  for (const [a, b] of dur) {
    const c0 = p.length / 3, q = [];
    for (const v of [a, b]) for (const bas of [0, 1]) for (let c = 0; c < 3; c++) q.push(p[v * 3 + c] - (bas ? M.n[v * 3 + c] * flanc : 0));
    const u = [q[6] - q[0], q[7] - q[1], q[8] - q[2]], w = [q[3] - q[0], q[4] - q[1], q[5] - q[2]];
    const m = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]], l = Math.hypot(...m) || 1;
    p.push(...q); sale.push(0.2, 0.7, 0.2, 0.7);
    for (let k = 0; k < 4; k++) n.push(m[0] / l, m[1] / l, m[2] / l);
    t.push(c0, c0 + 1, c0 + 2, c0 + 2, c0 + 1, c0 + 3);
  }
  return { p, n, t, sale, f: M.f, doux: bosse ? [0, t.length] : doux };
}

/**
 * Découpe la coque en morceaux : regions = [{ nom, d, off, r, flanc, fin }], servies dans l'ordre ; le reste porte le
 * nom « reste ». d(x, y, z) : distance au bord de la région, positive dedans. fin : finesse des petits détails (mm).
 */
export function decouper(M, regions, reste = {}) {
  const out = {}, faits = [];
  for (const R of regions) {
    if (R.fin) M = raffiner(M, R.d, R.fin, R.passes || 2);
    const S = fendre(M, R.d), avant = faits.slice();
    let morceau = extraire(S, 1);
    if (R.grille) morceau = raffiner(morceau, () => 0, R.grille, 1);
    for (const c of R.coupes || []) morceau = fendre(morceau, c); // arêtes du maillage couchées le long des stries
    M = extraire(S, -1);
    if (morceau.t.length) out[R.nom] = relief(morceau, (x, y, z) => { let v = R.d(x, y, z); for (const g of avant) v = Math.min(v, -g(x, y, z)); return v; }, R.off ?? 0, R.r ?? 0.6, R.flanc ?? 2, R);
    if (R.uni || !morceau.t.length) continue; // uni : même surface que les voisins, sans joint
    // Loin du morceau, inutile de mesurer la distance à son contour.
    const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
    for (let i = 0; i < morceau.p.length; i++) { const c = i % 3; a[c] = Math.min(a[c], morceau.p[i] - 4); b[c] = Math.max(b[c], morceau.p[i] + 4); }
    faits.push((x, y, z) => (x < a[0] || x > b[0] || y < a[1] || y > b[1] || z < a[2] || z > b[2] ? -4 : R.d(x, y, z)));
  }
  out.reste = relief(M, (x, y, z) => { let v = 1e3; for (const g of faits) v = Math.min(v, -g(x, y, z)); return v; }, reste.off ?? 0, reste.r ?? 0.6, reste.flanc ?? 2);
  return out;
}

/**
 * Saleté par sommet (0 à 1) : au bord des morceaux, dans les joints, et là où la surface est creuse ; brouillée le long
 * du joint, jamais en plein panneau. Négative sur les arêtes saillantes, là où la main et l'établi frottent.
 */
function encrasser(M) {
  const out = new Float32Array(M.p.length / 3), h = 2.2, e = 0.08;
  for (let i = 0; i < out.length; i++) {
    const o = i * 3, [x, y, z] = [M.p[o], M.p[o + 1], M.p[o + 2]], [a, b, c] = [M.n[o], M.n[o + 1], M.n[o + 2]];
    let creux = 0;
    if (M.f && !(M.sale?.[i] > 0.7)) {
      const v0 = M.f(x, y, z), g = (M.f(x + a * e, y + b * e, z + c * e) - v0) / e;
      if (g > 0.2) creux = 1.05 - (M.f(x + a * h, y + b * h, z + c * h) - v0) / (h * g), creux = creux > 0.25 ? (creux - 0.25) * 1.3 : creux < -0.35 ? Math.max(-1, (creux + 0.35) * 1.5) : 0;
    }
    const brouille = 0.62 + 0.38 * Math.sin(0.41 * x + 1.7 * Math.sin(0.23 * y + 0.3 * z)) * Math.sin(0.37 * y - 0.29 * z + 0.8);
    out[i] = creux < 0 && !(M.sale?.[i] > 0) ? creux : borne(Math.max(M.sale?.[i] || 0, creux)) * brouille;
  }
  return out;
}

/** Géométrie three.js (mètres) d'un ou plusieurs morceaux. cotes : [1], [−1] ou [1, −1] (flanc +Z, −Z, les deux). */
export function geometrie(morceaux, cotes = [1, -1]) {
  const P = [], N = [], T = [], A = [], doux = [];
  for (const M of [morceaux].flat().filter(Boolean)) for (const s of cotes) {
    if (M.doux) doux.push([T.length + M.doux[0], T.length + M.doux[1]]);
    const b = P.length / 3, sale = (M.crasse ||= encrasser(M));
    for (const v of sale) A.push(v);
    for (let i = 0; i < M.p.length; i += 3) { P.push(M.p[i] * MM, M.p[i + 1] * MM, M.p[i + 2] * MM * s); N.push(M.n[i], M.n[i + 1], M.n[i + 2] * s); }
    for (let i = 0; i < M.t.length; i += 3) T.push(b + M.t[i], b + M.t[i + (s > 0 ? 1 : 2)], b + M.t[i + (s > 0 ? 2 : 1)]);
  }
  const g = new THREE.BufferGeometry();
  // Arêtes vives : un sommet dont la normale s'écarte trop d'une facette est dédoublé, avec la normale de la facette.
  for (let i = 0; i < T.length; i += 3) {
    if (doux.some(([x, y]) => i >= x && i < y)) continue; // relief arrondi (stries)
    const [a, b, c] = [T[i] * 3, T[i + 1] * 3, T[i + 2] * 3];
    const u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], w = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]];
    const m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...m);
    if (l < 1e-12) continue;
    for (let k = 0; k < 3; k++) {
      const o = T[i + k] * 3;
      if ((N[o] * m[0] + N[o + 1] * m[1] + N[o + 2] * m[2]) / l > 0.82) continue;
      T[i + k] = P.length / 3;
      P.push(P[o], P[o + 1], P[o + 2]); N.push(m[0] / l, m[1] / l, m[2] / l); A.push(A[o / 3]);
    }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('aSale', new THREE.Float32BufferAttribute(A, 1));
  g.setIndex(T);
  return g;
}

/** Couleur par sommet d'après la saleté : poussière claire sur la gomme noire, crasse brune sur le plastique vif. */
function teindre(geo, [r, v, b, usure]) {
  if (geo.attributes.color) return;
  const n = geo.attributes.position.count, C = new Float32Array(n * 3).fill(1), a = geo.attributes.aSale;
  if (a) for (let i = 0; i < n; i++) {
    const s = a.getX(i), u = Math.max(0, s), w = 1 + usure * Math.max(0, -s);
    C[i * 3] = w * (1 + (r - 1) * u); C[i * 3 + 1] = w * (1 + (v - 1) * u); C[i * 3 + 2] = w * (1 + (b - 1) * u);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
}

/** Maillage d'une coque (sans contours dessinés : la surface est lisse). */
export function piece(geo, matiere) {
  if (matiere.vertexColors) teindre(geo, matiere.userData.crasse);
  const m = new THREE.Mesh(geo, matiere);
  m.userData.noEdges = true;
  return m;
}
/** Pièce entière d'une seule matière, mise en cache par le module appelant. */
export const bloc = (f, min, max, pas, o) => geometrie(mailler(f, min, max, pas, o), o?.miroir ? [1, -1] : [1]);

/** Solide prismatique dans le plan XY (contour en mm), d'épaisseur ep centrée sur z, arêtes cassées de b. */
export function lame(contour, ep, b = 0, trous = []) {
  const s = new THREE.Shape(contour.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const t of trous) s.holes.push(new THREE.Path(t.map(([x, y]) => new THREE.Vector2(x, y))));
  const g = facesPlanes(new THREE.ExtrudeGeometry(s, { depth: ep - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 8 }));
  return g.translate(0, 0, -ep / 2 + b).scale(MM, MM, MM);
}
export const cercle = (x, y, r, n = 20) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((2 * Math.PI * i) / n), y + r * Math.sin((2 * Math.PI * i) / n)]);

/** Révolution autour de X d'un profil [[x, r], …] en mm (parcours extérieur, de l'avant vers l'arrière). */
export function tour(profil, seg = 48) {
  const P = [], N = [], T = [];
  for (let i = 0; i < profil.length - 1; i++) {
    const [x0, r0] = profil[i], [x1, r1] = profil[i + 1], l = Math.hypot(x1 - x0, r1 - r0);
    if (l < 1e-6) continue;
    const b = P.length / 3, nx = -(r1 - r0) / l, nr = (x1 - x0) / l;
    for (let j = 0; j <= seg; j++) {
      const a = (2 * Math.PI * j) / seg, c = Math.cos(a), s = Math.sin(a);
      P.push(x0 * MM, r0 * c * MM, r0 * s * MM, x1 * MM, r1 * c * MM, r1 * s * MM); N.push(nx, nr * c, nr * s, nx, nr * c, nr * s);
      if (j < seg) T.push(b + 2 * j, b + 2 * j + 2, b + 2 * j + 1, b + 2 * j + 1, b + 2 * j + 2, b + 2 * j + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setIndex(T);
  return g;
}
export const fusion = (...g) => mergeGeometries(g.flat().map((x) => { const y = x.index ? x.toNonIndexed() : x; for (const k of Object.keys(y.attributes)) if (k !== 'position' && k !== 'normal') y.deleteAttribute(k); return y; }));

// ------------------------------------------------------------------ inscriptions

/** Triangles d'un contour plein, avec ses trous. */
export function aplat(pts, ...trous) {
  const v = (L) => L.map(([x, y]) => new THREE.Vector2(x, y)), tous = [pts, ...trous].flat();
  return THREE.ShapeUtils.triangulateShape(v(pts), trous.map(v)).map((t) => t.map((i) => tous[i]));
}
/** Encre posée sur le flanc d'une pièce : triangles [x, y] (mm), hauteur z(x, y) (mm), face visible du côté cote. */
export function encre(triangles, z, cote = 1, off = 0.06) {
  const P = [], N = [];
  let L = triangles;
  for (let k = 0; k < 4; k++) { // l'encre épouse le galbe : pas de grand triangle
    const S = [];
    for (const t of L) {
      const d = [0, 1, 2].map((i) => Math.hypot(t[i][0] - t[(i + 1) % 3][0], t[i][1] - t[(i + 1) % 3][1])), i = d.indexOf(Math.max(...d));
      if (d[i] < 2.4) { S.push(t); continue; }
      const [a, b, c] = [t[i], t[(i + 1) % 3], t[(i + 2) % 3]], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      S.push([a, m, c], [m, b, c]);
    }
    L = S;
  }
  for (const t of L) {
    const s = (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0]);
    for (const p of s * cote > 0 ? t : [t[0], t[2], t[1]]) {
      const h = z(p[0], p[1]), e = 0.4, n = [-(z(p[0] + e, p[1]) - z(p[0] - e, p[1])) / (2 * e), -(z(p[0], p[1] + e) - z(p[0], p[1] - e)) / (2 * e), 1], l = Math.hypot(...n);
      P.push(p[0] * MM, p[1] * MM, (h + off) * cote * MM); N.push(n[0] / l, n[1] / l, cote / l);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  return g;
}

// ------------------------------------------------------------------ matières
//
// Grain à l'échelle de l'outil : le motif de bruit du catalogue (tuile de 1/fs mètre) est serré jusqu'au dixième de
// millimètre. Le surmoulage est grenu et mat, le plastique tendu et satiné, la fonte peinte entre les deux.
const M = new Map();
const matiere = (nom, o, fin, reg, crasse) => {
  if (!M.has(nom)) {
    const m = withFinish(new THREE.MeshPhysicalMaterial({ metalness: 0, side: THREE.DoubleSide, vertexColors: !!crasse, ...o }), fin, { tache: 0.35, ...reg });
    m.name = `scies-${nom}`;
    if (crasse) m.userData.crasse = crasse;
    M.set(nom, m);
  }
  return M.get(nom);
};
const BRUN = [0.42, 0.4, 0.37, 0.12], POUSSIERE = [1.9, 1.78, 1.6, 0.25];
export const MAT = {
  turquoise: () => matiere('turquoise', { color: 0x1f7e8d, roughness: 0.5, specularIntensity: 0.75 }, 'plastic', { fine: 0.05, wave: 0, fs: 210, cs: 9, rough: 0.35, tint: 0.09 }, BRUN),
  rouge: () => matiere('rouge', { color: 0xbd151b, roughness: 0.46, specularIntensity: 0.75 }, 'plastic', { fine: 0.045, wave: 0, fs: 210, cs: 9, rough: 0.35, tint: 0.08 }, BRUN),
  gomme: () => matiere('gomme', { color: 0x393a3d, roughness: 0.84, specularIntensity: 0.45 }, 'rubber', { fine: 0.34, wave: 0, fs: 170, cs: 7, rough: 0.3, tint: 0.3 }, POUSSIERE),
  noir: () => matiere('noir', { color: 0x151618, roughness: 0.3, specularIntensity: 0.85 }, 'plastic', { fine: 0.03, wave: 0, fs: 240, cs: 9, rough: 0.4, tint: 0.1 }, POUSSIERE),
  lentille: () => matiere('lentille', { color: 0xc3c7c8, roughness: 0.1, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 }, 'plastic', { fine: 0, wave: 0, rough: 0.05, tint: 0.02 }),
  creux: () => matiere('creux', { color: 0x08090a, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6, roughness: 0.95, specularIntensity: 0.1 }, 'plastic', { fine: 0.02, wave: 0 }),
  lame: () => matiere('lame', { color: 0x2a8593, metalness: 0.25, roughness: 0.36, specularIntensity: 0.9 }, 'paintSatin', { fine: 0.02, wave: 0, fs: 190, cs: 11, rough: 0.5, tint: 0.12, large: 0 }),
  plaque: () => matiere('plaque', { color: 0xb4b5b4, metalness: 0.35, roughness: 0.46 }, 'paintSatin', { fine: 0.02, wave: 0, fs: 200, cs: 10, rough: 0.25, tint: 0.06, large: 0 }),
  encre: () => matiere('encre', { color: 0xe8e8e4, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, specularIntensity: 0.6 }, 'plastic', { fine: 0.03, wave: 0, fs: 210, cs: 30, rough: 0.2, tint: 0.12 }),
  tole: () => matiere('tole', { color: 0x2b2c2f, metalness: 0.4, roughness: 0.34, specularIntensity: 1 }, 'paintSatin', { fine: 0.05, wave: 0, fs: 170, cs: 11, rough: 0.5, tint: 0.2, large: 0 }),
  nez: () => matiere('nez', { color: 0xa3a6a9, metalness: 0.55, roughness: 0.44 }, 'cast', { fine: 0.035, wave: 0, fs: 300, cs: 8, rough: 0.35, tint: 0.1 }),
  bleu: () => matiere('bleu', { color: 0x3b46b4, roughness: 0.4, specularIntensity: 0.7 }, 'plastic', { fine: 0.03, wave: 0, fs: 210, rough: 0.3 }),
};
