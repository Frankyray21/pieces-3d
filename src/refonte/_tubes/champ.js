// Pièces forgées, embouties et soudées du lot « tubes » : chaque pièce est décrite par un champ de distance signée
// (mm, négatif dans la matière), dont on tire un maillage lisse. Les congés, dépouilles et arêtes rondes d'une pièce
// forgée sortent du champ lui-même ; les normales sont son gradient (aucune facette visible) et la teinte de chaque
// sommet (arête frottée, creux encrassé) est lue dans le même champ.
import * as THREE from 'three';

export const MM = 0.001;
/** Longueur d'un vecteur ; bien plus rapide que Math.hypot, appelé ici des millions de fois. */
export const hyp = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c);
export const RAD = Math.PI / 180;
export const borne = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const doux = (a, b, v) => { const u = borne((v - a) / (b - a)); return u * u * (3 - 2 * u); };
export const pol = (r, deg) => [r * Math.cos(deg * RAD), r * Math.sin(deg * RAD)];

// ------------------------------------------------------------------ opérations
/** Union et intersection à congé de rayon k (mm). */
export const unir = (a, b, k = 0) => { if (!k) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const couper = (a, b, k = 0) => -unir(-a, -b, k);
/** Contour plan d (distance signée) épaissi : tranche |z| ≤ h, arêtes arrondies au rayon r. */
export const epaissir = (d, z, h, r = 0) => { const a = d + r, b = Math.abs(z) - h + r; return Math.min(Math.max(a, b), 0) + hyp(Math.max(a, 0), Math.max(b, 0)) - r; };
export const disque = (x, y, c, r) => hyp(x - c[0], y - c[1]) - r;
/** Fuseau : enveloppe des cercles (a, ra) et (b, rb). */
export function fuseau(x, y, a, ra, b, rb) {
  const dx = b[0] - a[0], dy = b[1] - a[1], h = hyp(dx, dy), k = (ra - rb) / h, c = Math.sqrt(1 - k * k);
  const u = ((x - a[0]) * dx + (y - a[1]) * dy) / h, v = Math.abs(((y - a[1]) * dx - (x - a[0]) * dy) / h);
  const t = u * c - v * k; // le long du flanc
  if (t < 0) return hyp(u, v) - ra;
  if (t > c * h) return hyp(u - h, v) - rb;
  return v * c + u * k - ra;
}
/** Demi-plan à gauche de a → b : positif à droite (hors matière). */
export const demiPlan = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = hyp(dx, dy); return -((y - a[1]) * dx - (x - a[0]) * dy) / l; };
/** Secteur d'anneau de centre 0 : rayons r0 à r1, de a0 à a1 degrés (moins de 180° de part et d'autre du milieu). */
export function secteur(x, y, r0, r1, a0, a1) {
  const m = ((a0 + a1) / 2) * RAD, w = ((a1 - a0) / 2) * RAD, r = hyp(x, y);
  let a = Math.atan2(y, x) - m; a -= 2 * Math.PI * Math.round(a / (2 * Math.PI)); a = Math.abs(a);
  const bord = a - w > Math.PI / 2 ? r : r * Math.sin(Math.min(Math.max(a - w, -Math.PI / 2), Math.PI / 2));
  return Math.max(Math.abs(r - (r0 + r1) / 2) - (r1 - r0) / 2, bord);
}
/** Distance signée à un polygone fermé. */
export function polygone(pts) {
  const n = pts.length, X = new Float64Array(n), Y = new Float64Array(n), EX = new Float64Array(n), EY = new Float64Array(n), I = new Float64Array(n), Y2 = new Float64Array(n);
  pts.forEach(([x, y], i) => { const q = pts[(i + 1) % n], ex = q[0] - x, ey = q[1] - y; X[i] = x; Y[i] = y; EX[i] = ex; EY[i] = ey; I[i] = 1 / (ex * ex + ey * ey || 1); Y2[i] = q[1]; });
  return (x, y) => {
    let d = Infinity, dedans = false;
    for (let i = 0; i < n; i++) {
      const wx = x - X[i], wy = y - Y[i], ex = EX[i], ey = EY[i];
      let t = (wx * ex + wy * ey) * I[i]; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = wx - ex * t, qy = wy - ey * t, c = qx * qx + qy * qy;
      if (c < d) d = c;
      if (wy >= 0 !== y - Y2[i] >= 0 && ex * wy > ey * wx === ey > 0) dedans = !dedans;
    }
    return dedans ? -Math.sqrt(d) : Math.sqrt(d);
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
  const L = [0], m = pts.length - 1, X = new Float64Array(m), Y = new Float64Array(m), EX = new Float64Array(m), EY = new Float64Array(m), S = new Float64Array(m);
  for (let i = 0; i < m; i++) {
    const dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1], l = hyp(dx, dy);
    X[i] = pts[i][0]; Y[i] = pts[i][1]; EX[i] = dx / l; EY[i] = dy / l; S[i] = l; L.push(L[i] + l);
  }
  const f = (x, y) => {
    let best = Infinity, rs = 0, rn = 0;
    for (let i = 0; i < m; i++) {
      const wx = x - X[i], wy = y - Y[i], l = S[i], n = EX[i] * wy - EY[i] * wx;
      if (n * n >= best) continue;
      let t = wx * EX[i] + wy * EY[i];
      const c = t < 0 ? 0 : t > l ? l : t, d = (t - c) * (t - c) + n * n;
      if (d >= best) continue;
      if ((i > 0 || t > 0) && (i < m - 1 || t < l)) t = c;
      best = d; rs = L[i] + t; rn = n;
    }
    return [rs, rn, Math.sqrt(best)];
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
 * Maille le champ f(x, y, z) dans la boîte [min, max] (mm) au pas [px, py, pz]. Les sommets sont ramenés sur la surface,
 * puis étalés le long d'elle : bords de tôle et congés réguliers, sans marches. teinte({ p, n, vif, creux }) → [r, v, b]
 * multiplie la couleur de la matière (4e valeur, facultative : frottement, 0 à 1) ; vif et creux (0 à 1) disent l'arête
 * saillante, lue sur la courbure du maillage, et l'angle rentrant ; tous vont dans aMat, que grain.js dessine de près.
 * carte : (s, n, z) → point réel ; la grille suit alors une pièce courbe (tôle pliée, coquille). Géométrie en mètres.
 */
export function mailler(vrai, min, max, pas, teinte = null, carte = null) {
  const f = carte ? (a, b, c) => vrai(...carte(a, b, c)) : vrai;
  const h = typeof pas === 'number' ? [pas, pas, pas] : pas;
  const o = min.map((v, k) => v - h[k] * 1.27), N = max.map((v, k) => Math.ceil((v - o[k]) / h[k]) + 2), [nx, ny, nz] = N;
  const val = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  // Le champ n'est lu point par point que près de la surface : ailleurs, la valeur au centre d'un bloc suffit.
  const Q = 4, loin = 1.35 * Math.hypot(...h) * Q * 0.5;
  for (let K = 0; K < nz; K += Q) for (let J = 0; J < ny; J += Q) for (let I = 0; I < nx; I += Q) {
    const c = f(o[0] + (I + 1.5) * h[0], o[1] + (J + 1.5) * h[1], o[2] + (K + 1.5) * h[2]), plein = Math.abs(c) > loin;
    for (let k = K; k < Math.min(nz, K + Q); k++) for (let j = J; j < Math.min(ny, J + Q); j++) for (let i = I; i < Math.min(nx, I + Q); i++) val[id(i, j, k)] = plein ? c : f(o[0] + i * h[0], o[1] + j * h[1], o[2] + k * h[2]);
  }
  const som = new Int32Array(nx * ny * nz).fill(-1), P = [], quads = [];
  // Pente par quatre lectures (tétraèdre) : [gx, gy, gz, norme, valeur moyenne].
  const e = 0.07, pente = (x, y, z) => {
    const a = vrai(x + e, y - e, z - e), b = vrai(x - e, y - e, z + e), c = vrai(x - e, y + e, z - e), d = vrai(x + e, y + e, z + e);
    const gx = a - b - c + d, gy = c - a - b + d, gz = b - a - c + d, l = hyp(gx, gy, gz) || 1;
    return [gx / l, gy / l, gz / l, l / (4 * e), (a + b + c + d) / 4];
  };
  const hm = Math.min(...h);
  const ramener = (i) => {
    const q = i * 3, g = pente(P[q], P[q + 1], P[q + 2]), d = borne(g[4] / Math.max(g[3], 0.5), -0.6 * hm, 0.6 * hm);
    P[q] -= g[0] * d; P[q + 1] -= g[1] * d; P[q + 2] -= g[2] * d;
    return g;
  };
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let n = 0, sx = 0, sy = 0, sz = 0;
    const c0 = id(i, j, k), dy = nx, dz = nx * ny, v000 = val[c0];
    const neg = v000 < 0;
    if (neg === val[c0 + 1] < 0 && neg === val[c0 + dy] < 0 && neg === val[c0 + dz] < 0 && neg === val[c0 + 1 + dy] < 0 && neg === val[c0 + 1 + dz] < 0 && neg === val[c0 + dy + dz] < 0 && neg === val[c0 + 1 + dy + dz] < 0) continue;
    const v = (a, b, c) => val[c0 + a + dy * b + dz * c];
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
      let p = v(0, a, b), q = v(1, a, b); if (p < 0 !== q < 0) { n++; sx += p / (p - q); sy += a; sz += b; }
      p = v(a, 0, b); q = v(a, 1, b); if (p < 0 !== q < 0) { n++; sx += a; sy += p / (p - q); sz += b; }
      p = v(a, b, 0); q = v(a, b, 1); if (p < 0 !== q < 0) { n++; sx += a; sy += b; sz += p / (p - q); }
    }
    const x = [o[0] + (i + sx / n) * h[0], o[1] + (j + sy / n) * h[1], o[2] + (k + sz / n) * h[2]];
    som[c0] = P.length / 3;
    P.push(...(carte ? carte(...x) : x));
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = val[id(i, j, k)] < 0;
    const quad = (a, b, c, d) => { if (a >= 0 && b >= 0 && c >= 0 && d >= 0) quads.push(a, b, c, d); };
    if (s !== val[id(i + 1, j, k)] < 0) quad(som[id(i, j - 1, k - 1)], som[id(i, j, k - 1)], som[id(i, j, k)], som[id(i, j - 1, k)]);
    if (s !== val[id(i, j + 1, k)] < 0) quad(som[id(i - 1, j, k - 1)], som[id(i, j, k - 1)], som[id(i, j, k)], som[id(i - 1, j, k)]);
    if (s !== val[id(i, j, k + 1)] < 0) quad(som[id(i - 1, j - 1, k)], som[id(i, j - 1, k)], som[id(i, j, k)], som[id(i - 1, j, k)]);
  }
  const n = P.length / 3, nor = new Float32Array(n * 3), voisins = new Float32Array(n), somme = new Float32Array(n * 3);
  const arete = (fn) => { for (let q = 0; q < quads.length; q += 4) for (let m = 0; m < 4; m++) fn(quads[q + m], quads[q + ((m + 1) & 3)]); };
  arete((a, b) => { voisins[a]++; voisins[b]++; });
  for (let i = 0; i < n; i++) ramener(i);
  for (let t = 0; t < 2; t++) {
    somme.fill(0);
    arete((a, b) => { for (let m = 0; m < 3; m++) { somme[a * 3 + m] += P[b * 3 + m]; somme[b * 3 + m] += P[a * 3 + m]; } });
    for (let i = 0; i < n; i++) if (voisins[i]) for (let m = 0; m < 3; m++) P[i * 3 + m] += 0.55 * (somme[i * 3 + m] / voisins[i] - P[i * 3 + m]);
    for (let i = 0; i < n; i++) ramener(i);
  }
  for (let i = 0; i < n; i++) { const g = ramener(i); nor.set([g[0], g[1], g[2]], i * 3); }
  const idx = [];
  for (let q = 0; q < quads.length; q += 4) {
    const [a, b, c, d] = [quads[q], quads[q + 1], quads[q + 2], quads[q + 3]];
    const ecart = (p, r) => nor[p * 3] * nor[r * 3] + nor[p * 3 + 1] * nor[r * 3 + 1] + nor[p * 3 + 2] * nor[r * 3 + 2];
    // Diagonale entre les sommets dont les normales s'accordent : elle suit l'arête au lieu de la couper.
    for (const [p, u, r] of ecart(a, c) >= ecart(b, d) ? [[a, b, c], [a, c, d]] : [[b, c, d], [b, d, a]]) {
      const U = [0, 1, 2].map((m) => P[u * 3 + m] - P[p * 3 + m]), W = [0, 1, 2].map((m) => P[r * 3 + m] - P[p * 3 + m]);
      const c0 = [U[1] * W[2] - U[2] * W[1], U[2] * W[0] - U[0] * W[2], U[0] * W[1] - U[1] * W[0]];
      const s = [0, 1, 2].reduce((t, m) => t + c0[m] * (nor[p * 3 + m] + nor[u * 3 + m] + nor[r * 3 + m]), 0);
      if (s < 0) idx.push(p, r, u); else idx.push(p, u, r);
    }
  }
  const geo = new THREE.BufferGeometry();
  if (teinte) {
    // Courbure : écart des normales entre voisins, puis une passe de lissage.
    let k1 = new Float32Array(n);
    arete((a, b) => {
      let c = 0, d = 0; for (let m = 0; m < 3; m++) { const x = P[b * 3 + m] - P[a * 3 + m]; c += (nor[b * 3 + m] - nor[a * 3 + m]) * x; d += x * x; }
      c /= Math.max(d, 0.04); k1[a] += c / voisins[a]; k1[b] += c / voisins[b];
    });
    const k2 = k1.map((v) => v * 1.2); arete((a, b) => { k2[a] += (0.8 * k1[b]) / voisins[a]; k2[b] += (0.8 * k1[a]) / voisins[b]; }); k1 = k2;
    const col = new Float32Array(n * 3), mat = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], m = [nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]];
      const vide = vrai(p[0] + m[0] * 4, p[1] + m[1] * 4, p[2] + m[2] * 4) / 4;
      const vif = borne(k1[i] * 1.5), creux = Math.max(borne(-k1[i] * 2.6), borne(1 - vide)), t = teinte({ p, n: m, vif, creux });
      col.set(t.slice(0, 3), i * 3); mat.set([vif, creux, borne(t[3] || 0)], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aMat', new THREE.BufferAttribute(mat, 3));
  }
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P.map((v) => v * MM)), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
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
/** Tige filetée : filet en hélice à 60°, crêtes et fonds plats, arêtes nettes, bouts chanfreinés. */
export function filet(r, p, z0, z1, na = 24) {
  // Le long du pas : fond, flanc, crête, flanc. Chaque facette a ses sommets (arête franche) et sa crasse (aMat).
  const fond = r - 0.6 * p, u = [0, 0.13, 0.44, 0.63, 0.94, 1], R = [fond, fond, r, r, fond, fond], pos = [], mat = [], idx = [];
  const cone = (z, q) => Math.min(q, r - 0.8 * p + Math.max(0, Math.min(z - z0, z1 - z)) * 1.1);
  const T = Math.ceil(((z1 - z0) / p + 1) * na);
  for (let c = 0; c < 5; c++) {
    const base = pos.length / 3;
    for (let i = 0; i <= T; i++) {
      const a = (i / na) * 2 * Math.PI;
      for (const k of [c, c + 1]) {
        const z = borne(z0 - p + (i / na + u[k]) * p, z0, z1), q = cone(z, R[k]);
        pos.push(q * Math.cos(a) * MM, q * Math.sin(a) * MM, z * MM); mat.push(R[k] === r ? 0.75 : 0, R[k] === r ? 0 : 0.8, c === 1 || c === 3 ? 0.35 : 0);
      }
    }
    for (let i = 0; i < T; i++) { const a = base + 2 * i; idx.push(a, a + 2, a + 1, a + 2, a + 3, a + 1); }
  }
  for (const [z, s] of [[z0, -1], [z1, 1]]) {
    const c = pos.length / 3, q = cone(z, r); pos.push(0, 0, z * MM); mat.push(0, 0, 0.2);
    for (let j = 0; j <= na; j++) { const a = (j / na) * 2 * Math.PI; pos.push(q * Math.cos(a) * MM, q * Math.sin(a) * MM, z * MM); mat.push(0.5, 0, 0.2); }
    for (let j = 0; j < na; j++) if (s > 0) idx.push(c, c + j + 1, c + j + 2); else idx.push(c, c + j + 2, c + j + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aMat', new THREE.Float32BufferAttribute(mat, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(idx); g.computeVertexNormals();
  g.userData.edgeAngle = 80;
  return g;
}
/**
 * Pièce tournée puis martelée (rivet, tête d'axe) : profil [r, z] (mm) lissé, normales continues ; coup(a, r) déplace la
 * surface (mm) : aucune tête n'est tout à fait ronde.
 */
export function martelee(pts, na = 36, coup = () => 0) {
  const pos = [], mat = [], idx = [], n = pts.length;
  for (let i = 0; i < n; i++) for (let j = 0; j <= na; j++) {
    const a = ((j % na) / na) * 2 * Math.PI, [r, z, vif = 0, creux = 0] = pts[i], d = r > 0.01 ? coup(a, r, z) : 0, q = Math.max(0, r + d);
    pos.push(q * Math.cos(a) * MM, q * Math.sin(a) * MM, z * MM); mat.push(vif, creux, 0);
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < na; j++) { const a = i * (na + 1) + j, b = a + na + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aMat', new THREE.Float32BufferAttribute(mat, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(idx); g.computeVertexNormals();
  // Couture du tour : mêmes normales des deux côtés.
  const N = g.attributes.normal, v = new THREE.Vector3(), w = new THREE.Vector3();
  for (let i = 0; i < n; i++) { const a = i * (na + 1), b = a + na; v.fromBufferAttribute(N, a).add(w.fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); }
  g.userData.edgeAngle = 80;
  return g;
}
/** Bouton moleté en losanges, arêtes cassées, gorge facultative. */
export const molete = (r, z0, z1, n = 34) => tour((s, a) => {
  const k = (n * (s - z0)) / r, t = (v) => Math.abs((((v / (2 * Math.PI)) % 1) + 1) % 1 - 0.5) * 2;
  const bord = Math.min(s - z0, z1 - s);
  return Math.min(r - 0.55 * Math.max(t(n * a + k), t(n * a - k)) * borne(bord - 0.6), r - 1.1 + bord * 0.9);
}, z0, z1, 20, n * 5);
