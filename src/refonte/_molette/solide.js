// Pièces forgées des outils à main (clé à molette, clés mixtes) : chaque pièce est décrite par une fonction de distance
// f(x, y, z), négative dans l'acier, en millimètres ; congés et arrondis de forge en font partie. mailler() en tire une
// peau fermée : un sommet par cellule d'une grille à pas variable, posé sur l'arête ou la surface exacte, normale exacte.
import * as THREE from 'three';

const { max, min, hypot, abs, sqrt, floor } = Math;

// ------------------------------------------------------------------ fonctions de distance
/** Union et intersection avec congé circulaire de rayon r (0 : arête vive). */
export const unir = (a, b, r = 0) => (r > 0 && a < r && b < r ? max(r, min(a, b)) - hypot(max(r - a, 0), max(r - b, 0)) : min(a, b));
export const croiser = (a, b, r = 0) => -unir(-a, -b, r);
export const oter = (a, b, r = 0) => -unir(-a, b, r);
export const lisse = (a, b, v) => { const t = min(1, max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const boite = (x, y, hx, hy, r = 0) => { const a = abs(x) - hx + r, b = abs(y) - hy + r; return min(max(a, b), 0) + hypot(max(a, 0), max(b, 0)) - r; };

/** Contour fermé [[x, y, rayon], …] → polygone fin, coins remplacés par des arcs. */
export function contour(pts, pas = 0.35) {
  const out = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const [x, y, r = 0] = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    const ax = a[0] - x, ay = a[1] - y, bx = b[0] - x, by = b[1] - y, la = hypot(ax, ay), lb = hypot(bx, by);
    const c = (ax * bx + ay * by) / (la * lb), demi = Math.acos(max(-1, min(1, c))) / 2;
    if (!r || demi > Math.PI / 2 - 0.004) { out.push([x, y]); continue; }
    const t = min(r / Math.tan(demi), la * 0.4999, lb * 0.4999), R = t * Math.tan(demi);
    const ux = ax / la + bx / lb, uy = ay / la + by / lb, lu = hypot(ux, uy), k = R / Math.sin(demi) / lu;
    const cx = x + ux * k, cy = y + uy * k, p = [x + (ax / la) * t, y + (ay / la) * t], q = [x + (bx / lb) * t, y + (by / lb) * t];
    const a0 = Math.atan2(p[1] - cy, p[0] - cx); let da = Math.atan2(q[1] - cy, q[0] - cx) - a0;
    da -= Math.round(da / (2 * Math.PI)) * 2 * Math.PI;
    const m = max(2, Math.ceil(min(abs(da) * R / pas, abs(da) / 0.045)));
    for (let k2 = 0; k2 <= m; k2++) out.push([cx + R * Math.cos(a0 + (da * k2) / m), cy + R * Math.sin(a0 + (da * k2) / m)]);
  }
  return out;
}

/**
 * Distance signée à un polygone. Le plan est quadrillé : chaque carreau retient, à sa première lecture, les seuls côtés qui
 * peuvent y être les plus proches, et s'il est tout entier dedans ou dehors. Le dernier point est mémorisé (une colonne de la
 * grille ne coûte qu'un calcul).
 */
export function distance(poly, carreau = 2) {
  const n = poly.length, S = new Float64Array(n * 5), cases = new Map(), demi = carreau * Math.SQRT1_2;
  poly.forEach(([x, y], i) => { const [u, v] = poly[(i + 1) % n], dx = u - x, dy = v - y; S.set([x, y, dx, dy, 1 / (dx * dx + dy * dy || 1)], i * 5); });
  let tour = 0; for (let i = 0; i < n; i++) { const [x, y] = poly[i], [u, v] = poly[(i + 1) % n]; tour += x * v - u * y; } // sens de parcours
  const carre = (x, y, i) => { const px = x - S[i], py = y - S[i + 1], dx = S[i + 2], dy = S[i + 3]; let t = (px * dx + py * dy) * S[i + 4]; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = px - dx * t, ey = py - dy * t; return ex * ex + ey * ey; };
  const dedans = (x, y) => { let o = false; for (let i = 0; i < n * 5; i += 5) { const px = x - S[i], py = y - S[i + 1], dy = S[i + 3]; if ((py < 0) !== (py - dy < 0) && px < (S[i + 2] * py) / dy) o = !o; } return o; };
  let lx = NaN, ly = NaN, ld = 0;
  return (x, y) => {
    if (x === lx && y === ly) return ld;
    const a = floor(x / carreau), b = floor(y / carreau), cle = (a + 2000) * 4096 + b + 2000; let c = cases.get(cle);
    if (!c) {
      const cx = (a + 0.5) * carreau, cy = (b + 0.5) * carreau, D = []; let m = 1e18;
      for (let i = 0; i < n; i++) { D.push(sqrt(carre(cx, cy, i * 5))); m = min(m, D[i]); }
      c = { cotes: D.map((d, i) => (d <= m + 2 * demi + 1e-9 ? i * 5 : -1)).filter((i) => i >= 0), sens: m > demi + 1e-9 ? (dedans(cx, cy) ? -1 : 1) : 0 };
      cases.set(cle, c);
    }
    let d = 1e18, k = 0; for (const i of c.cotes) { const q = carre(x, y, i); if (q < d) { d = q; k = i; } }
    let s = c.sens;
    if (!s) { // le côté le plus proche donne le sens, sauf en face d'un sommet
      const px = x - S[k], py = y - S[k + 1], t = (px * S[k + 2] + py * S[k + 3]) * S[k + 4];
      s = t > 1e-6 && t < 1 - 1e-6 ? ((S[k + 2] * py - S[k + 3] * px) * tour > 0 ? -1 : 1) : dedans(x, y) ? -1 : 1;
    }
    lx = x; ly = y;
    return (ld = sqrt(d) * s);
  };
}

// ------------------------------------------------------------------ maillage
/** Axe à pas variable : [[début, pas], [début, pas], …, [fin]] ; le pas change d'une zone à la suivante. */
export function axe(zones) {
  const out = [];
  for (let i = 0; i < zones.length - 1; i++) {
    const [a, p] = zones[i], b = zones[i + 1][0], n = max(1, Math.round((b - a) / p));
    for (let k = 0; k < n; k++) out.push(a + ((b - a) * k) / n);
  }
  out.push(zones[zones.length - 1][0]);
  return Float64Array.from(out);
}

/**
 * Peau de la pièce f sur la grille X × Y × Z (mm). Retourne une BufferGeometry en mètres, avec normales, couleurs
 * (creux assombris : la crasse y reste) et volume en cm³ dans userData. ombre : force de cet assombrissement.
 * aretes : arrondis entre une face à plat (|y| = h) et une paroi droite, [{ d, h, r, creux }] : d(x, z) distance dans le
 * plan, négative du côté de la face ; les sommets sont rangés sur les deux bords de l'arrondi (reflet net, sans
 * dentelure). teinte(x, y, z) : facteur de couleur.
 * Grille couchée : si f lit x à travers couche(x, z), donner aussi brute, la même pièce sans détour ; les creux se mesurent
 * alors en vrais millimètres.
 * La grille doit déborder la pièce de plus d'une cellule de chaque côté, sinon la peau reste ouverte.
 */
export function mailler(f, X, Y, Z, { ombre = 0.5, aretes = [], teinte = null, brute = f, couche = null } = {}) {
  const nx = X.length, ny = Y.length, nz = Z.length, V = new Float32Array(nx * ny * nz), id = (i, j, k) => (i * nz + k) * ny + j;
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) V[id(i, j, k)] = f(X[i], Y[j], Z[k]);
  const grad = (x, y, z, F = f) => {
    const h = 0.02, a = F(x + h, y - h, z - h), b = F(x - h, y - h, z + h), c = F(x - h, y + h, z - h), d = F(x + h, y + h, z + h);
    const gx = a - b - c + d, gy = -a - b + c + d, gz = -a + b - c + d, l = hypot(gx, gy, gz) || 1;
    return [gx / l, gy / l, gz / l];
  };
  // Croisement de la surface sur chaque arête de la grille, avec sa normale (partagé entre les cellules voisines).
  const vus = new Map();
  const croise = (dir, i, j, k) => {
    const cle = id(i, j, k) * 3 + dir; let h = vus.get(cle);
    if (h) return h;
    const p = [X[i], Y[j], Z[k]], q = [X[i + (dir === 0)], Y[j + (dir === 1)], Z[k + (dir === 2)]];
    let a = p[dir], b = q[dir], va = V[id(i, j, k)], vb = V[id(i + (dir === 0), j + (dir === 1), k + (dir === 2))], t = a;
    for (let n = 0; n < 5; n++) {
      t = a + ((b - a) * va) / (va - vb); t = max(min(a, b) + abs(b - a) * 0.02, min(max(a, b) - abs(b - a) * 0.02, t));
      p[dir] = t; const v = f(p[0], p[1], p[2]);
      if (abs(v) < 1e-3) break;
      if ((v < 0) === (va < 0)) { a = t; va = v; } else { b = t; vb = v; }
    }
    h = [p[0], p[1], p[2], ...grad(p[0], p[1], p[2])];
    vus.set(cle, h);
    return h;
  };
  const P = [], N = [], C = [], K = [], sommet = new Int32Array(nx * ny * nz).fill(-1);
  const poser = (i, j, k) => {
    let s = 0; for (let c = 0; c < 8; c++) if (V[id(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))] < 0) s |= 1 << c;
    if (s === 0 || s === 255) return;
    const H = [];
    for (let c = 0; c < 8; c++) for (let d = 0; d < 3; d++) {
      if (c & (1 << d)) continue;
      const e = c | (1 << d); if (((s >> c) & 1) === ((s >> e) & 1)) continue;
      H.push(croise(d, i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2)));
    }
    let mx = 0, my = 0, mz = 0; for (const h of H) { mx += h[0]; my += h[1]; mz += h[2]; }
    mx /= H.length; my /= H.length; mz /= H.length;
    // Point commun aux plans tangents (moindres carrés, ramené vers le centre) : il tombe sur l'arête s'il y en a une.
    let a = 0.04, b = 0, c = 0, d = 0.04, e = 0, g = 0.04, r0 = 0, r1 = 0, r2 = 0;
    for (const [x, y, z, u, v, w] of H) { const q = u * (x - mx) + v * (y - my) + w * (z - mz); a += u * u; b += u * v; c += u * w; d += v * v; e += v * w; g += w * w; r0 += u * q; r1 += v * q; r2 += w * q; }
    const A = d * g - e * e, B = c * e - b * g, D = b * e - c * d, det = a * A + b * B + c * D;
    let x = mx + (A * r0 + B * r1 + D * r2) / det, y = my + (B * r0 + (a * g - c * c) * r1 + (b * c - a * e) * r2) / det, z = mz + (D * r0 + (b * c - a * e) * r1 + (a * d - b * b) * r2) / det;
    x = max(X[i], min(X[i + 1], x)); y = max(Y[j], min(Y[j + 1], y)); z = max(Z[k], min(Z[k + 1], z));
    let n = grad(x, y, z);
    for (let q = 0; q < 2; q++) { const v = f(x, y, z); if (abs(v) < 5e-4 || abs(v) > 1.5) break; x -= n[0] * v; y -= n[1] * v; z -= n[2] * v; n = grad(x, y, z); }
    for (const { d: d2, h: hf, r: rf, creux } of aretes) {
      const D2 = d2(x, z), cx = X[i + 1] - X[i], cz = Z[k + 1] - Z[k], py = 0.8 * (Y[j + 1] - Y[j]), hh = hf(x, z), r = typeof rf === 'function' ? rf(x, z) : rf, e = 0.02;
      if (D2 > 0.05 || D2 < -r - 2 || abs(y) > hh + (creux ? r + py : 0.05) || abs(y) < hh - (creux ? 0.05 : r + py)) continue;
      if (D2 < -r - 0.98 * max(abs(d2(x + e, z) - D2) * cx, abs(d2(x, z + e) - D2) * cz) / e) continue; // plus d'une cellule du bord
      const s = Math.sign(y), ny = abs(n[1]); let x1 = x, y1 = y, z1 = z, cible = null;
      if (ny > 0.92) cible = -r; else if (ny > 0.38) cible = -0.293 * r;
      if (cible !== null) {
        const gx = (d2(x + e, z) - d2(x - e, z)) / (2 * e), gz = (d2(x, z + e) - d2(x, z - e)) / (2 * e), q = gx * gx + gz * gz; if (q < 0.25) continue;
        x1 += (gx * (cible - D2)) / q; z1 += (gz * (cible - D2)) / q;
        y1 = s * (hf(x1, z1) + (creux ? 1 : -1) * (ny > 0.92 ? 0 : 0.293 * r));
      } else if (ny < 0.38) y1 = s * (hh + (creux ? r : -r));
      if (abs(f(x1, y1, z1)) > 0.12) continue;                                // un autre détail passe là : ne rien ranger
      x = x1; y = y1; z = z1; n = grad(x, y, z);
      const v = f(x, y, z); x -= n[0] * v; y -= n[1] * v; z -= n[2] * v;
      break;
    }
    sommet[id(i, j, k)] = P.length / 3;
    P.push(x / 1000, y / 1000, z / 1000); N.push(n[0], n[1], n[2]);
    // Creux : la surface voisine est plus proche que si la face était seule.
    const X0 = couche ? couche(x, z) : x, n0 = couche ? grad(X0, y, z, brute) : n;
    let o = 0; for (const l of [0.7, 1.8, 4]) o += max(0, 1 - brute(X0 + n0[0] * l, y + n0[1] * l, z + n0[2] * l) / l) / 3;
    // Humidité : elle reste au plus profond des creux, plus ou moins selon l'endroit (attribut lu par rouiller()).
    K.push(min(1, o * 1.9) * (0.62 + 0.38 * Math.sin(x * 0.13 + z * 0.09 + 1.7 * Math.sin(z * 0.045 + 0.8))));
    const t = (1 - ombre * min(1, o * 1.6)) * (teinte ? teinte(x, y, z) : 1);
    C.push(t, t * (0.985 + 0.015 * t), t * (0.95 + 0.05 * t));
  };
  for (let i = 0; i < nx - 1; i++) for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) poser(i, j, k);
  const I = [];
  const face = (p, q, r, s, sens) => {
    const v = [sommet[p], sommet[q], sommet[r], sommet[s]]; if (v.some((t) => t < 0)) return;
    if (!sens) v.reverse();
    // Diagonale qui suit le mieux la surface : celle dont les deux normales se ressemblent.
    const pn = (m, n) => N[m * 3] * N[n * 3] + N[m * 3 + 1] * N[n * 3 + 1] + N[m * 3 + 2] * N[n * 3 + 2];
    if (pn(v[0], v[2]) >= pn(v[1], v[3])) I.push(v[0], v[1], v[2], v[0], v[2], v[3]); else I.push(v[1], v[2], v[3], v[1], v[3], v[0]);
  };
  for (let i = 1; i < nx - 1; i++) for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) {
    const o = V[id(i, j, k)] < 0;
    if (o !== V[id(i + 1, j, k)] < 0) face(id(i, j - 1, k - 1), id(i, j, k - 1), id(i, j, k), id(i, j - 1, k), o);
    if (o !== V[id(i, j + 1, k)] < 0) face(id(i - 1, j, k - 1), id(i - 1, j, k), id(i, j, k), id(i, j, k - 1), o);
    if (o !== V[id(i, j, k + 1)] < 0) face(id(i - 1, j - 1, k), id(i, j - 1, k), id(i, j, k), id(i - 1, j, k), o);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  geo.setAttribute('aCreux', new THREE.Float32BufferAttribute(K, 1));
  geo.setIndex(I);
  geo.userData.edgeAngle = 179; // l'arrondi de forge se lit à ses reflets : pas de contour tracé
  geo.userData.cm3 = volume(geo);
  return geo;
}

/** Volume d'une peau fermée, en cm³. */
export function volume(geo) {
  const p = geo.attributes.position.array, I = geo.index.array; let v = 0;
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
    v += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) + p[a + 1] * (p[b + 2] * p[c] - p[b] * p[c + 2]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]);
  }
  return (v / 6) * 1e6;
}
