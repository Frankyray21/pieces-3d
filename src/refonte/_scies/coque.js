// Coques moulées des outils à main (scie Makita, visseuse Milwaukee), refaites par Opus 5.6.
//
// Une coque est une surface implicite f(x, y, z) en millimètres (négative dans la matière) : les volumes se fondent
// avec de vrais congés, la surface est maillée une fois, puis tranchée le long de courbes exactes (limites du
// surmoulage, plaques, ouïes). Chaque morceau reçoit son relief et une arête arrondie : les joints se voient.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { withFinish } from '../../viewer/materials.js';

export const MM = 0.001;
export const borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// ------------------------------------------------------------------ fonctions de distance

/** Union (ou intersection) fondue sur k millimètres. */
export const fond = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - (h * h * k) / 4; };
export const croise = (a, b, k) => -fond(-a, -b, k);

/** Courbe y(x) par des points, sans dépassement (cubique monotone), tabulée tous les 0,25 mm. */
export function courbe(pts) {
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
  const p = Math.abs(u) / a, q = Math.abs(v) / b, s = Math.pow(Math.pow(p, n) + Math.pow(q, n), 1 / n);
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
export function mailler(f, min, max, pas, { miroir: demi = false } = {}) {
  const lo = [...min], F = demi ? (x, y, z) => f(x, y, Math.abs(z)) : f;
  if (demi) lo[2] = -1.5 * pas;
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
export function raffiner(M, g, lim = 1, passes = 2) {
  for (let k = 0; k < passes; k++) {
    const p = M.p.slice(), n = M.n.slice(), t = [], cache = new Map();
    const v = [];
    for (let i = 0; i < p.length; i += 3) v.push(Math.abs(g(p[i], p[i + 1], p[i + 2])));
    const milieu = (a, b) => {
      const cle = a < b ? a * 1e7 + b : b * 1e7 + a;
      if (cache.has(cle)) return cache.get(cle);
      const l = Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]);
      let id = -1;
      if (l > lim && Math.min(v[a], v[b]) < l) {
        const q = [0, 1, 2].map((c) => (p[a * 3 + c] + p[b * 3 + c]) / 2);
        poser(M.f, q, 0.3);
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
    M = { p, n, t, f: M.f };
  }
  return M;
}

/** Fond d'un trou : le morceau descendu de h millimètres, avec sa paroi. */
export const enfoncer = (M, h) => relief(M, () => 99, -h, 0, -h);

/** Raffine tout un morceau à lim millimètres et le repose sur la surface g (stries d'une poignée, moletage). */
export function reposer(M, g, lim, passes = 2) {
  M = raffiner(M, () => 0, lim, passes);
  const p = M.p.slice(), n = [];
  for (let i = 0; i < p.length; i += 3) {
    const q = poser(g, [p[i], p[i + 1], p[i + 2]], 0.6);
    if (p[i + 2] === 0) q[2] = 0;
    p[i] = q[0]; p[i + 1] = q[1]; p[i + 2] = q[2]; n.push(...gradient(g, ...q).slice(0, 3));
  }
  return { p, n, t: M.t, f: g };
}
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

/** Relief d'un morceau : surface décalée de off, bord arrondi sur r (d = distance au bord, positive dedans), flanc rentré. */
function relief(M, d, off, r, flanc) {
  if (r > 0) for (const k of r > 0.95 ? [0.3 * r, r] : [r * 0.8]) M = fendre(M, d, k);
  const p = M.p.slice(), n = M.n.slice(), N = p.length / 3;
  const e = 0.1;
  for (let i = 0; i < N; i++) {
    const o = i * 3, x = M.p[o], y = M.p[o + 1], z = M.p[o + 2], a = [M.n[o], M.n[o + 1], M.n[o + 2]];
    let h = off;
    if (r > 0) {
      const u = borne(d(x, y, z) / r);
      if (u < 1) {
        h -= r * (1 - Math.sqrt(1 - (1 - u) ** 2));
        const g = [d(x + e, y, z) - d(x - e, y, z), d(x, y + e, z) - d(x, y - e, z), d(x, y, z + e) - d(x, y, z - e)];
        const s = g[0] * a[0] + g[1] * a[1] + g[2] * a[2];
        for (let c = 0; c < 3; c++) g[c] -= s * a[c];
        const l = Math.hypot(...g) || 1, b = Math.min(0.85, 1 - u);
        for (let c = 0; c < 3; c++) n[o + c] = a[c] * Math.sqrt(1 - b * b) - (g[c] / l) * b;
      }
    }
    for (let c = 0; c < 3; c++) p[o + c] += a[c] * h;
    if (z === 0) { p[o + 2] = 0; }
  }
  // Flanc : arêtes libres du morceau (sauf le plan de joint), descendues sous la surface.
  const t = M.t.slice(), bord = new Map();
  for (let i = 0; i < M.t.length; i += 3) for (let k = 0; k < 3; k++) {
    const a = M.t[i + k], b = M.t[i + (k + 1) % 3], inv = b * 1e7 + a;
    if (bord.has(inv)) bord.delete(inv); else bord.set(a * 1e7 + b, [a, b]);
  }
  for (const [a, b] of bord.values()) {
    if (M.p[a * 3 + 2] === 0 && M.p[b * 3 + 2] === 0) continue;
    const c0 = p.length / 3, q = [];
    for (const v of [a, b]) for (const bas of [0, 1]) for (let c = 0; c < 3; c++) q.push(p[v * 3 + c] - (bas ? M.n[v * 3 + c] * flanc : 0));
    const u = [q[6] - q[0], q[7] - q[1], q[8] - q[2]], w = [q[3] - q[0], q[4] - q[1], q[5] - q[2]];
    const m = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]], l = Math.hypot(...m) || 1;
    p.push(...q);
    for (let k = 0; k < 4; k++) n.push(m[0] / l, m[1] / l, m[2] / l);
    t.push(c0, c0 + 1, c0 + 2, c0 + 2, c0 + 1, c0 + 3);
  }
  return { p, n, t, f: M.f };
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
    const morceau = extraire(S, 1);
    M = extraire(S, -1);
    if (morceau.t.length) out[R.nom] = relief(morceau, (x, y, z) => { let v = R.d(x, y, z); for (const g of avant) v = Math.min(v, -g(x, y, z)); return v; }, R.off ?? 0, R.r ?? 0.6, R.flanc ?? 2);
    if (!R.uni) faits.push(R.d); // uni : même surface que les voisins, sans joint
  }
  out.reste = relief(M, (x, y, z) => { let v = 1e3; for (const g of faits) v = Math.min(v, -g(x, y, z)); return v; }, reste.off ?? 0, reste.r ?? 0.6, reste.flanc ?? 2);
  return out;
}

/** Géométrie three.js (mètres) d'un ou plusieurs morceaux. cotes : [1], [−1] ou [1, −1] (flanc +Z, −Z, les deux). */
export function geometrie(morceaux, cotes = [1, -1]) {
  const P = [], N = [], T = [];
  for (const M of [morceaux].flat().filter(Boolean)) for (const s of cotes) {
    const b = P.length / 3;
    for (let i = 0; i < M.p.length; i += 3) { P.push(M.p[i] * MM, M.p[i + 1] * MM, M.p[i + 2] * MM * s); N.push(M.n[i], M.n[i + 1], M.n[i + 2] * s); }
    for (let i = 0; i < M.t.length; i += 3) T.push(b + M.t[i], b + M.t[i + (s > 0 ? 1 : 2)], b + M.t[i + (s > 0 ? 2 : 1)]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setIndex(T);
  return g;
}

/** Maillage d'une coque (sans contours dessinés : la surface est lisse). */
export function piece(geo, matiere) {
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
  const g = new THREE.ExtrudeGeometry(s, { depth: ep - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 8 });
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

// ------------------------------------------------------------------ matières

const M = new Map();
const matiere = (nom, o, fin, reg) => {
  if (!M.has(nom)) {
    const m = withFinish(new THREE.MeshPhysicalMaterial({ metalness: 0, side: THREE.DoubleSide, ...o }), fin, reg);
    m.name = `scies-${nom}`;
    M.set(nom, m);
  }
  return M.get(nom);
};
export const MAT = {
  turquoise: () => matiere('turquoise', { color: 0x1b7583, roughness: 0.42, specularIntensity: 0.7, clearcoat: 0.18, clearcoatRoughness: 0.4 }, 'plastic', { fine: 0.02, wave: 0.002 }),
  rouge: () => matiere('rouge', { color: 0xbd151b, roughness: 0.4, specularIntensity: 0.7, clearcoat: 0.18, clearcoatRoughness: 0.4 }, 'plastic', { fine: 0.02, wave: 0.002 }),
  gomme: () => matiere('gomme', { color: 0x2b2c2e, roughness: 0.72, specularIntensity: 0.5 }, 'rubber', { fine: 0.05, wave: 0.003, tint: 0.05 }),
  noir: () => matiere('noir', { color: 0x1d1e20, roughness: 0.45, specularIntensity: 0.6 }, 'plastic', { fine: 0.02, wave: 0.002 }),
  creux: () => matiere('creux', { color: 0x08090a, roughness: 0.95, specularIntensity: 0.1 }, 'plastic', { fine: 0.02, wave: 0 }),
  lame: () => matiere('lame', { color: 0x2a7f8c, metalness: 0.3, roughness: 0.38, specularIntensity: 0.9 }, 'paintSatin', { fine: 0.01, wave: 0.002 }),
  tole: () => matiere('tole', { color: 0x232427, metalness: 0.25, roughness: 0.5, specularIntensity: 0.7 }, 'paintSatin', { fine: 0.01, wave: 0.001 }),
  nez: () => matiere('nez', { color: 0x9a9da0, metalness: 0.55, roughness: 0.46 }, 'cast', { fine: 0.02, wave: 0.003 }),
  bleu: () => matiere('bleu', { color: 0x3b46b4, roughness: 0.4, specularIntensity: 0.7 }, 'plastic', { fine: 0.02, wave: 0.002 }),
};
