// Pièces forgées, embouties et soudées du lot « tubes » : chaque pièce est décrite par un champ de distance signée
// (mm, négatif dans la matière), dont on tire un maillage lisse. Les congés, dépouilles et arêtes rondes d'une pièce
// forgée sortent du champ lui-même ; les normales sont son gradient (aucune facette visible) et la teinte de chaque
// sommet (arête frottée, creux encrassé) est lue dans le même champ.
import * as THREE from 'three';

export const MM = 0.001;
export const RAD = Math.PI / 180;
export const borne = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const doux = (a, b, v) => { const u = borne((v - a) / (b - a)); return u * u * (3 - 2 * u); };
export const pol = (r, deg) => [r * Math.cos(deg * RAD), r * Math.sin(deg * RAD)];

// ------------------------------------------------------------------ opérations
/** Union et intersection à congé de rayon k (mm). */
export const unir = (a, b, k = 0) => { if (!k) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const couper = (a, b, k = 0) => -unir(-a, -b, k);
/** Contour plan d (distance signée) épaissi : tranche |z| ≤ h, arêtes arrondies au rayon r. */
export const epaissir = (d, z, h, r = 0) => { const a = d + r, b = Math.abs(z) - h + r; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - r; };
export const disque = (x, y, c, r) => Math.hypot(x - c[0], y - c[1]) - r;
/** Fuseau : enveloppe des cercles (a, ra) et (b, rb). */
export function fuseau(x, y, a, ra, b, rb) {
  const dx = b[0] - a[0], dy = b[1] - a[1], h = Math.hypot(dx, dy), k = (ra - rb) / h, c = Math.sqrt(1 - k * k);
  const u = ((x - a[0]) * dx + (y - a[1]) * dy) / h, v = Math.abs(((y - a[1]) * dx - (x - a[0]) * dy) / h);
  const t = u * c - v * k; // le long du flanc
  if (t < 0) return Math.hypot(u, v) - ra;
  if (t > c * h) return Math.hypot(u - h, v) - rb;
  return v * c + u * k - ra;
}
/** Demi-plan à gauche de a → b : positif à droite (hors matière). */
export const demiPlan = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return -((y - a[1]) * dx - (x - a[0]) * dy) / l; };
/** Secteur d'anneau de centre 0 : rayons r0 à r1, de a0 à a1 degrés (moins de 180° de part et d'autre du milieu). */
export function secteur(x, y, r0, r1, a0, a1) {
  const m = ((a0 + a1) / 2) * RAD, w = ((a1 - a0) / 2) * RAD, r = Math.hypot(x, y);
  let a = Math.atan2(y, x) - m; a -= 2 * Math.PI * Math.round(a / (2 * Math.PI)); a = Math.abs(a);
  const bord = a - w > Math.PI / 2 ? r : r * Math.sin(Math.min(Math.max(a - w, -Math.PI / 2), Math.PI / 2));
  return Math.max(Math.abs(r - (r0 + r1) / 2) - (r1 - r0) / 2, bord);
}
/** Distance signée à un polygone fermé. */
export function polygone(pts) {
  const n = pts.length;
  return (x, y) => {
    let d = Infinity, s = 1;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[j], ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay;
      const t = borne((wx * ex + wy * ey) / (ex * ex + ey * ey)), qx = wx - ex * t, qy = wy - ey * t;
      d = Math.min(d, qx * qx + qy * qy);
      const c1 = y >= ay, c2 = y < by, c3 = ex * wy > ey * wx;
      if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
    }
    return s * Math.sqrt(d);
  };
}
/** Contour [x, y, rayon] aux coins arrondis (arcs de cercle tangents). */
export function conges(pts, pas = 5) {
  const out = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], r = p[2] || 0;
    if (!r) { out.push([p[0], p[1]]); continue; }
    const u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v);
    const q = Math.acos(borne((u[0] * v[0] + u[1] * v[1]) / (lu * lv), -1, 1)) / 2, t = Math.min(r / Math.tan(q), lu * 0.5, lv * 0.5);
    const P0 = [p[0] + (u[0] / lu) * t, p[1] + (u[1] / lu) * t], P1 = [p[0] + (v[0] / lv) * t, p[1] + (v[1] / lv) * t];
    for (let k = 0; k <= pas; k++) { const s = k / pas, m = 1 - s; out.push([m * m * P0[0] + 2 * m * s * p[0] + s * s * P1[0], m * m * P0[1] + 2 * m * s * p[1] + s * s * P1[1]]); }
  }
  return out;
}
/** Courbe lissée (Catmull-Rom) par des points du plan. */
export const courbe = (pts, n = 24) => new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(...p))).getSpacedPoints(n).map((p) => [p.x, p.y]);
/** Repère le long d'une ligne brisée : (x, y) → [abscisse s, écart à gauche, distance]. Hors des bouts, s déborde. */
export function long(pts) {
  const L = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const f = (x, y) => {
    let best = Infinity, r = null;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], l = L[i] - L[i - 1], ex = (pts[i][0] - ax) / l, ey = (pts[i][1] - ay) / l, wx = x - ax, wy = y - ay;
      let t = wx * ex + wy * ey; const nn = ex * wy - ey * wx;
      const c = borne(t, 0, l), d = Math.hypot(t - c, nn);
      if ((i > 1 || t > 0) && (i < pts.length - 1 || t < l)) t = c;
      if (d < best) { best = d; r = [L[i - 1] + t, nn, d]; }
    }
    return r;
  };
  f.L = L[L.length - 1];
  /** Point réel de l'abscisse s, à l'écart n. */
  f.point = (s, n) => {
    let i = 1; while (i < pts.length - 1 && s > L[i]) i++;
    const l = L[i] - L[i - 1], ex = (pts[i][0] - pts[i - 1][0]) / l, ey = (pts[i][1] - pts[i - 1][1]) / l, t = s - L[i - 1];
    return [pts[i - 1][0] + ex * t - ey * n, pts[i - 1][1] + ey * t + ex * n];
  };
  return f;
}

// ------------------------------------------------------------------ bruit (taches des teintes)
const hash = (i, j, k) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 2147483647 ^ 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Bruit continu 0 à 1, taches de la taille t (mm). */
export function bruit(x, y, z, t = 1) {
  x /= t; y /= t; z /= t;
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = (u) => u * u * (3 - 2 * u), u = s(x - i), v = s(y - j), w = s(z - k), m = (a, b, q) => a + (b - a) * q;
  return m(m(m(hash(i, j, k), hash(i + 1, j, k), u), m(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v), m(m(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), m(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w);
}

// ------------------------------------------------------------------ maillage
/**
 * Maille le champ f(x, y, z) dans la boîte [min, max] (mm) au pas [px, py, pz] ; sommets ramenés sur la surface.
 * teinte({ p, n, vif, creux }) → [r, v, b] multiplie la couleur de la matière : vif et creux (0 à 1) disent l'arête
 * saillante et l'angle rentrant. carte : (s, n, z) → point réel ; la grille suit alors une pièce courbe (tôle pliée,
 * coquille), dont les bords restent nets. Géométrie en mètres.
 */
export function mailler(vrai, min, max, pas, teinte = null, carte = null) {
  const f = carte ? (a, b, c) => vrai(...carte(a, b, c)) : vrai;
  const h = typeof pas === 'number' ? [pas, pas, pas] : pas;
  const o = min.map((v, k) => v - h[k] * 1.27), N = max.map((v, k) => Math.ceil((v - o[k]) / h[k]) + 2), [nx, ny, nz] = N;
  const val = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) val[id(i, j, k)] = f(o[0] + i * h[0], o[1] + j * h[1], o[2] + k * h[2]);
  const som = new Int32Array(nx * ny * nz).fill(-1), P = [], nor = [], idx = [];
  const e = 0.12, pente = (f, x, y, z) => { const g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)], l = Math.hypot(...g) || 1; return [g[0] / l, g[1] / l, g[2] / l, l / (2 * e)]; }, grad = (x, y, z) => pente(f, x, y, z);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let n = 0, sx = 0, sy = 0, sz = 0;
    const v = (a, b, c) => val[id(i + a, j + b, k + c)];
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
      let p = v(0, a, b), q = v(1, a, b); if (p < 0 !== q < 0) { n++; sx += p / (p - q); sy += a; sz += b; }
      p = v(a, 0, b); q = v(a, 1, b); if (p < 0 !== q < 0) { n++; sx += a; sy += p / (p - q); sz += b; }
      p = v(a, b, 0); q = v(a, b, 1); if (p < 0 !== q < 0) { n++; sx += a; sy += b; sz += p / (p - q); }
    }
    if (!n) continue;
    let x = o[0] + (i + sx / n) * h[0], y = o[1] + (j + sy / n) * h[1], z = o[2] + (k + sz / n) * h[2], g;
    for (let t = 0; t < 3; t++) {
      g = grad(x, y, z);
      const d = borne(f(x, y, z) / Math.max(g[3], 0.5), -0.6 * h[0], 0.6 * h[0]);
      x -= g[0] * d; y -= g[1] * d; z -= g[2] * d;
    }
    if (carte) [x, y, z] = carte(x, y, z);
    g = pente(vrai, x, y, z);
    som[id(i, j, k)] = P.length / 3;
    P.push(x, y, z); nor.push(g[0], g[1], g[2]);
  }
  const quad = (a, b, c, d) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    // Diagonale la plus courte, triangles tournés du côté des normales.
    const D = (p, q) => (P[p * 3] - P[q * 3]) ** 2 + (P[p * 3 + 1] - P[q * 3 + 1]) ** 2 + (P[p * 3 + 2] - P[q * 3 + 2]) ** 2;
    for (const [p, q, r] of D(a, c) <= D(b, d) ? [[a, b, c], [a, c, d]] : [[b, c, d], [b, d, a]]) {
      const u = [0, 1, 2].map((m) => P[q * 3 + m] - P[p * 3 + m]), w = [0, 1, 2].map((m) => P[r * 3 + m] - P[p * 3 + m]);
      const c0 = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const s = [0, 1, 2].reduce((t, m) => t + c0[m] * (nor[p * 3 + m] + nor[q * 3 + m] + nor[r * 3 + m]), 0);
      if (s < 0) idx.push(p, r, q); else idx.push(p, q, r);
    }
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = val[id(i, j, k)] < 0;
    if (s !== val[id(i + 1, j, k)] < 0) quad(som[id(i, j - 1, k - 1)], som[id(i, j, k - 1)], som[id(i, j, k)], som[id(i, j - 1, k)]);
    if (s !== val[id(i, j + 1, k)] < 0) quad(som[id(i - 1, j, k - 1)], som[id(i, j, k - 1)], som[id(i, j, k)], som[id(i - 1, j, k)]);
    if (s !== val[id(i, j, k + 1)] < 0) quad(som[id(i - 1, j - 1, k)], som[id(i, j - 1, k)], som[id(i, j, k)], som[id(i - 1, j, k)]);
  }
  const geo = new THREE.BufferGeometry(), n = P.length / 3;
  if (teinte) {
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], m = [nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]];
      const t = Math.abs(m[2]) < 0.8 ? [-m[1], m[0], 0] : [0, -m[2], m[1]], lt = Math.hypot(...t), T = t.map((v) => v / lt);
      const B = [m[1] * T[2] - m[2] * T[1], m[2] * T[0] - m[0] * T[2], m[0] * T[1] - m[1] * T[0]];
      let c = 0; const r = 1.6;
      for (const [q, s] of [[T, r], [T, -r], [B, r], [B, -r]]) c += vrai(p[0] + q[0] * s, p[1] + q[1] * s, p[2] + q[2] * s);
      const loin = vrai(p[0] + m[0] * 5, p[1] + m[1] * 5, p[2] + m[2] * 5) / 5;
      col.set(teinte({ p, n: m, vif: borne(c / 1.9), creux: Math.max(borne(-c / 1.6), borne(1 - loin)) }), i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P.map((v) => v * MM)), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  geo.setIndex(idx);
  geo.userData.edgeAngle = 80;
  return geo;
}

/** Maillage d'une géométrie faite une seule fois (les pages P01 et P02 la partagent). */
const cache = new Map();
export function piece(cle, faire, matiere) {
  if (!cache.has(cle)) cache.set(cle, faire());
  const m = new THREE.Mesh(cache.get(cle), matiere);
  m.userData.noEdges = true;
  return m;
}

// ------------------------------------------------------------------ surfaces tournées : filet, moletage
/** Surface de révolution le long de z (mm) : rayon(s, angle), de z0 à z1, fermée par deux disques. */
export function tour(rayon, z0, z1, ns, na) {
  const pos = [], idx = [];
  for (let i = 0; i <= ns; i++) for (let j = 0; j <= na; j++) { const s = z0 + ((z1 - z0) * i) / ns, a = (j / na) * 2 * Math.PI, r = rayon(s, a); pos.push(r * Math.cos(a) * MM, r * Math.sin(a) * MM, s * MM); }
  for (let i = 0; i < ns; i++) for (let j = 0; j < na; j++) { const a = i * (na + 1) + j, b = a + na + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  for (const [i, s] of [[0, 1], [ns, -1]]) {
    const c = pos.length / 3, d = c + 1; pos.push(0, 0, (i ? z1 : z0) * MM);
    for (let j = 0; j <= na; j++) { const q = (i * (na + 1) + j) * 3; pos.push(pos[q], pos[q + 1], pos[q + 2]); }
    for (let j = 0; j < na; j++) if (s > 0) idx.push(c, d + j + 1, d + j); else idx.push(c, d + j, d + j + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(idx); g.computeVertexNormals();
  g.userData.edgeAngle = 80;
  return g;
}
/** Tige filetée (filet en hélice à 60°, bout chanfreiné). */
export const filet = (r, p, z0, z1, na = 24) => tour((s, a) => {
  let u = s / p - a / (2 * Math.PI); u -= Math.floor(u);
  const creux = 0.6 * p * borne(1.25 * (1 - 2 * Math.abs(u - 0.5)) - 0.1);
  return Math.min(r - creux, r - 0.75 * p + Math.min(s - z0, z1 - s) * 1.1);
}, z0, z1, Math.round(((z1 - z0) / p) * 6), na);
/** Bouton moleté en losanges, arêtes cassées, gorge facultative. */
export const molete = (r, z0, z1, n = 34) => tour((s, a) => {
  const k = (n * (s - z0)) / r, t = (v) => Math.abs((((v / (2 * Math.PI)) % 1) + 1) % 1 - 0.5) * 2;
  const bord = Math.min(s - z0, z1 - s);
  return Math.min(r - 0.55 * Math.max(t(n * a + k), t(n * a - k)) * borne(bord - 0.6), r - 1.1 + bord * 0.9);
}, z0, z1, 26, n * 6);
