// Calcul des tracés des boyaux entre la cassette, le bras et la tête (à relancer après un changement d'orifice ou de pièce) :
//   node src/refonte/lp12-4845/porteur/boyaux-calcul.mjs            écrit traces-tete.js (transport et forage)
// 1. la machine entière est mise en cases de 1 cm, avec la distance à la pièce la plus proche ;
// 2. chaque boyau cherche son chemin libre le plus court (le long des pièces et de ses voisins de nappe) ;
// 3. tous les boyaux sont relâchés ensemble : longueur fixe avec un peu de mou, poids, rayon de courbure minimal, contacts
//    exacts avec les triangles des pièces et entre boyaux.
import { writeFileSync, existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildProcedural } from '../../../viewer/assembly.js';
import B from '../index.js';
import { chaine, COUETTE, ESSIEU_AR } from '../commun.js';
import { liaisons, axeCouette, bouts, RC, GAINE } from './boyaux-plan.js';

const args = process.argv.slice(2), VUES = args.filter((a) => /001$/.test(a)), TOURS = +(args.find((a) => /^\d+$/.test(a)) || 420);
const COU = COUETTE.length, V3 = THREE.Vector3, v = (x) => (x.isVector3 ? x.clone() : new V3(...x));
const SORTIE = new URL('./traces-tete.js', import.meta.url), out = existsSync(SORTIE) ? (await import(SORTIE)).TRACES : {};

// ------------------------------------------------------------------ pièces : triangles, cases, distances
/** Triangle loin des boyaux (hors des deux zones de calcul). */
const horsZone = (l, i) => Math.max(l[i], l[i + 3], l[i + 6]) < -2.8 || Math.max(l[i + 1], l[i + 4], l[i + 7]) < 0.15 || Math.max(l[i], l[i + 3], l[i + 6]) > 7.5 && Math.min(l[i], l[i + 3], l[i + 6]) > 7.5;
function pieces(vue) {
  const m = buildProcedural(B, vue); let l = new Float32Array(2e7), c = 0; m.root.updateMatrixWorld(true);
  const M = new THREE.Matrix4(), I = new THREE.Matrix4(), p = new V3();
  m.root.traverse((o) => {
    if (!o.isMesh || o.userData.isEdges || !o.geometry?.attributes?.position) return;
    for (let q = o; q; q = q.parent) if (q.userData.brasTete) return;
    const P = o.geometry.attributes.position, X = o.geometry.index, n = X ? X.count : P.count;
    for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
      M.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(k, I); M.multiply(I); }
      for (let i = 0; i < n; i++) { p.fromBufferAttribute(P, X ? X.getX(i) : i).applyMatrix4(M); if (c + 9 > l.length) { const g = new Float32Array(l.length * 1.5); g.set(l); l = g; } l[c++] = p.x; l[c++] = p.y; l[c++] = p.z; if (c % 9 === 0 && horsZone(l, c - 9)) c -= 9; }
    }
  });
  // Débattement des roues arrière : rien ne passe devant ni contre elles (cloisons fictives, 1 cm sous l'aile).
  const mur = [];
  for (const s of [-1, 1]) {
    const x = [ESSIEU_AR - 0.63, ESSIEU_AR + 0.63], y = [0, 1.13], z = [s * 0.7, s * 1.2], P = (a, b, k) => [x[a], y[b], z[k]], quad = (a, b, d, e) => mur.push(...a, ...b, ...d, ...a, ...d, ...e);
    for (const k of [0, 1]) { quad(P(0, 0, k), P(1, 0, k), P(1, 1, k), P(0, 1, k)); quad(P(k, 0, 0), P(k, 1, 0), P(k, 1, 1), P(k, 0, 1)); }
    quad(P(0, 1, 0), P(1, 1, 0), P(1, 1, 1), P(0, 1, 1));
  }
  const t = new Float32Array(c + mur.length); t.set(l.subarray(0, c)); t.set(mur, c); return t;
}
class Champ { // distance à la pièce la plus proche, cases de pas h
  constructor(T, lo, hi, h) {
    this.lo = lo; this.h = h; const n = this.n = [0, 1, 2].map((k) => Math.ceil((hi[k] - lo[k]) / h)), [nx, ny, nz] = n, D = this.D = new Float32Array(nx * ny * nz).fill(1e6);
    for (let t = 0; t < T.length; t += 9) {
      let hors = false; for (let k = 0; k < 3 && !hors; k++) hors = Math.max(T[t + k], T[t + 3 + k], T[t + 6 + k]) < lo[k] || Math.min(T[t + k], T[t + 3 + k], T[t + 6 + k]) > hi[k];
      if (hors) continue;
      const L = Math.max(Math.hypot(T[t] - T[t + 3], T[t + 1] - T[t + 4], T[t + 2] - T[t + 5]), Math.hypot(T[t] - T[t + 6], T[t + 1] - T[t + 7], T[t + 2] - T[t + 8]), Math.hypot(T[t + 3] - T[t + 6], T[t + 4] - T[t + 7], T[t + 5] - T[t + 8])), s = Math.max(1, Math.ceil(L / (h * 0.8)));
      for (let i = 0; i <= s; i++) for (let j = 0; j <= s - i; j++) {
        const a = i / s, b = j / s, c = 1 - a - b, x = Math.floor((T[t] * a + T[t + 3] * b + T[t + 6] * c - lo[0]) / h), y = Math.floor((T[t + 1] * a + T[t + 4] * b + T[t + 7] * c - lo[1]) / h), z = Math.floor((T[t + 2] * a + T[t + 5] * b + T[t + 8] * c - lo[2]) / h);
        if (x >= 0 && y >= 0 && z >= 0 && x < nx && y < ny && z < nz) D[(x * ny + y) * nz + z] = 0;
      }
    }
    const pas = (o, s, m) => { // enveloppe des paraboles, une ligne
      const f = pas.f, w = pas.w, g = pas.g; for (let q = 0; q < m; q++) f[q] = D[o + q * s];
      let k = 0; w[0] = 0; g[0] = -1e9; g[1] = 1e9;
      for (let q = 1; q < m; q++) { let e = (f[q] + q * q - f[w[k]] - w[k] * w[k]) / (2 * q - 2 * w[k]); while (e <= g[k]) { k--; e = (f[q] + q * q - f[w[k]] - w[k] * w[k]) / (2 * q - 2 * w[k]); } k++; w[k] = q; g[k] = e; g[k + 1] = 1e9; }
      k = 0; for (let q = 0; q < m; q++) { while (g[k + 1] < q) k++; D[o + q * s] = (q - w[k]) ** 2 + f[w[k]]; }
    };
    const mx = Math.max(...n) + 2; pas.f = new Float64Array(mx); pas.w = new Int32Array(mx); pas.g = new Float64Array(mx);
    for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) pas((x * ny + y) * nz, 1, nz);
    for (let x = 0; x < nx; x++) for (let z = 0; z < nz; z++) pas(x * ny * nz + z, nz, ny);
    for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++) pas(y * nz + z, ny * nz, nx);
    for (let i = 0; i < D.length; i++) D[i] = Math.sqrt(D[i]) * h;
  }
  a(x, y, z) { const { lo, h, n } = this, i = Math.floor((x - lo[0]) / h), j = Math.floor((y - lo[1]) / h), k = Math.floor((z - lo[2]) / h); return i < 0 || j < 0 || k < 0 || i >= n[0] || j >= n[1] || k >= n[2] ? 1 : this.D[(i * n[1] + j) * n[2] + k]; }
}
class Triangles { // cases de 3 cm vers les triangles
  constructor(T, lo, hi) {
    this.T = T; this.c = new Map(); const h = this.h = 0.03, q = [0, 0, 0];
    for (let t = 0; t < T.length; t += 9) {
      const a = [], b = []; let hors = false; for (let k = 0; k < 3; k++) { const m = Math.min(T[t + k], T[t + 3 + k], T[t + 6 + k]), M = Math.max(T[t + k], T[t + 3 + k], T[t + 6 + k]); if (M < lo[k] || m > hi[k]) hors = true; a.push(Math.floor((Math.max(m, lo[k]) - 0.012) / h)); b.push(Math.floor((Math.min(M, hi[k]) + 0.012) / h)); }
      if (hors) continue; const gros = (b[0] - a[0]) * (b[1] - a[1]) * (b[2] - a[2]) > 8;
      for (let x = a[0]; x <= b[0]; x++) for (let y = a[1]; y <= b[1]; y++) for (let z = a[2]; z <= b[2]; z++) {
        if (gros && this.pres(t, (x + 0.5) * h, (y + 0.5) * h, (z + 0.5) * h, q) > h * 0.87 + 0.012) continue;
        const k = (x + 500) * 1e6 + (y + 500) * 1e3 + z + 500; let l = this.c.get(k); if (!l) this.c.set(k, l = []); l.push(t);
      }
    }
  }
  /** Point le plus proche du triangle t ; rend la distance. */
  pres(t, px, py, pz, q) {
    const T = this.T, ax = T[t], ay = T[t + 1], az = T[t + 2], abx = T[t + 3] - ax, aby = T[t + 4] - ay, abz = T[t + 5] - az, acx = T[t + 6] - ax, acy = T[t + 7] - ay, acz = T[t + 8] - az, apx = px - ax, apy = py - ay, apz = pz - az;
    const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; let u = 0, w = 0;
    if (!(d1 <= 0 && d2 <= 0)) {
      const bpx = apx - abx, bpy = apy - aby, bpz = apz - abz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
      if (d3 >= 0 && d4 <= d3) u = 1; else {
        const vc = d1 * d4 - d3 * d2;
        if (vc <= 0 && d1 >= 0 && d3 <= 0) u = d1 / (d1 - d3 || 1); else {
          const cpx = apx - acx, cpy = apy - acy, cpz = apz - acz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
          if (d6 >= 0 && d5 <= d6) w = 1; else {
            const vb = d5 * d2 - d1 * d6;
            if (vb <= 0 && d2 >= 0 && d6 <= 0) w = d2 / (d2 - d6 || 1); else {
              const va = d3 * d6 - d5 * d4;
              if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { w = (d4 - d3) / (d4 - d3 + d5 - d6 || 1); u = 1 - w; } else { const d = 1 / (va + vb + vc || 1e-12); u = vb * d; w = vc * d; }
            }
          }
        }
      }
    }
    q[0] = ax + abx * u + acx * w; q[1] = ay + aby * u + acy * w; q[2] = az + abz * u + acz * w;
    return Math.hypot(px - q[0], py - q[1], pz - q[2]);
  }
  plusPres(x, y, z, R, q) { // dans R ≤ 12 mm au-delà de la case ; les gros rayons regardent les cases voisines
    const h = this.h, n = Math.ceil(Math.max(0, R - 0.012) / h), X = Math.floor(x / h), Y = Math.floor(y / h), Z = Math.floor(z / h), w = [0, 0, 0]; let m = R;
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (let k = -n; k <= n; k++) { const l = this.c.get((X + i + 500) * 1e6 + (Y + j + 500) * 1e3 + Z + k + 500); if (l) for (const t of l) { const d = this.pres(t, x, y, z, w); if (d < m) { m = d; q[0] = w[0]; q[1] = w[1]; q[2] = w[2]; } } }
    return m;
  }
}

// ------------------------------------------------------------------ chemin libre (A*), cases de 2 cm
function chemin(F, occ, r, pts, fam, h = 0.02) {
  const lo = F.lo, n = F.n.map((x) => Math.floor((x * F.h) / h)), [nx, ny, nz] = n, N = nx * ny * nz, G = chemin.G?.length >= N ? chemin.G.fill(1e9) : (chemin.G = new Float32Array(N).fill(1e9)), de = chemin.de?.length >= N ? chemin.de : (chemin.de = new Int32Array(N));
  const ind = (p) => [0, 1, 2].map((k) => Math.max(0, Math.min(n[k] - 1, Math.floor((p[k] - lo[k]) / h)))), id = (i) => (i[0] * ny + i[1]) * nz + i[2], ctr = (c) => { const z = c % nz, y = ((c - z) / nz) % ny, x = ((c - z) / nz - y) / ny; return [lo[0] + (x + 0.5) * h, lo[1] + (y + 0.5) * h, lo[2] + (z + 0.5) * h]; };
  const vois = []; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) if (x || y || z) vois.push([x, y, z, Math.hypot(x, y, z) * h]);
  const sortie = [pts[0]];
  for (let e = 1; e < pts.length; e++) {
    const A = pts[e - 1].toArray(), Z = pts[e].toArray(), a = id(ind(A)), z = id(ind(Z)); G.fill(1e9); let tas = [[0, a]]; G[a] = 0; de[a] = -1; const H = (x, y, w) => 0.5 * Math.hypot(x - Z[0], y - Z[1], w - Z[2]);
    const push = (f, c) => { let i = tas.length; tas.push([f, c]); while (i) { const p = (i - 1) >> 1; if (tas[p][0] <= f) break; tas[i] = tas[p]; i = p; } tas[i] = [f, c]; };
    const pop = () => { const t = tas[0], l = tas.pop(); if (tas.length) { let i = 0; for (;;) { let j = 2 * i + 1; if (j >= tas.length) break; if (j + 1 < tas.length && tas[j + 1][0] < tas[j][0]) j++; if (tas[j][0] >= l[0]) break; tas[i] = tas[j]; i = j; } tas[i] = l; } return t; };
    let ok = false; const ferme = new Uint8Array(N);
    while (tas.length) {
      const [, c] = pop(); if (c === z) { ok = true; break; } if (ferme[c]) continue; ferme[c] = 1;
      const cz = c % nz, cy = ((c - cz) / nz) % ny, cx = ((c - cz) / nz - cy) / ny;
      for (const [dx, dy, dz, l] of vois) {
        const X = cx + dx, Y = cy + dy, W = cz + dz; if (X < 0 || Y < 0 || W < 0 || X >= nx || Y >= ny || W >= nz) continue;
        const q = (X * ny + Y) * nz + W; if (ferme[q]) continue; const x = lo[0] + (X + 0.5) * h, y = lo[1] + (Y + 0.5) * h, w = lo[2] + (W + 0.5) * h, pres = Math.min(Math.hypot(x - A[0], y - A[1], w - A[2]), Math.hypot(x - Z[0], y - Z[1], w - Z[2])) < 0.07;
        const d = F.a(x, y, w); let k = d > 0.1 ? 1.25 : 1; if (d < 0.0105 && (Math.min(Math.hypot(x - A[0], y - A[1], w - A[2]), Math.hypot(x - Z[0], y - Z[1], w - Z[2])) > 0.035)) continue; if (d < r + 0.006) k += pres ? 1.5 : 14; else if (d < r + 0.018) k += 0.8; if (y < 0.3) k += (0.3 - y) * 30;
        const o = occ.get(q); if (o) { if (o[0] < r) k += pres ? 2 : 9; else if (o[1] === fam) k *= 0.62; }
        const g = G[c] + l * k; if (g < G[q]) { G[q] = g; de[q] = c; push(g + H(x, y, w), q); }
      }
    }
    if (!ok) { console.log('   ! pas de chemin'); sortie.push(pts[e]); continue; }
    const l = []; for (let c = de[z]; c >= 0 && c !== a; c = de[c]) l.push(new V3(...ctr(c))); sortie.push(...l.reverse(), pts[e]);
  }
  return sortie;
}
/** Marque les cases près d'un boyau posé : [jeu restant, famille]. */
function marquer(F, occ, P, r, fam, h = 0.02) {
  const lo = F.lo, n = F.n.map((x) => Math.floor((x * F.h) / h)), R = r + 0.045, k = Math.ceil(R / h);
  for (const p of P) { const c = [0, 1, 2].map((i) => Math.floor((p.getComponent(i) - lo[i]) / h));
    for (let x = -k; x <= k; x++) for (let y = -k; y <= k; y++) for (let z = -k; z <= k; z++) { const X = c[0] + x, Y = c[1] + y, Z = c[2] + z; if (X < 0 || Y < 0 || Z < 0 || X >= n[0] || Y >= n[1] || Z >= n[2]) continue; const d = Math.hypot(lo[0] + (X + 0.5) * h - p.x, lo[1] + (Y + 0.5) * h - p.y, lo[2] + (Z + 0.5) * h - p.z) - r; if (d > 0.045) continue; const q = (X * n[1] + Y) * n[2] + Z, o = occ.get(q); if (!o || d < o[0]) occ.set(q, [d, fam]); } }
}
const longueur = (P) => { let L = 0; for (let i = 1; i < P.length; i++) L += P[i].distanceTo(P[i - 1]); return L; };
function regulier(P, n) { const L = longueur(P), o = []; let k = 1, s = 0; for (let i = 0; i <= n; i++) { const c = (L * i) / n; while (k < P.length - 1 && s + P[k].distanceTo(P[k - 1]) < c) s += P[k].distanceTo(P[k++ - 1]); o.push(P[k - 1].clone().lerp(P[k], Math.min(1, (c - s) / (P[k].distanceTo(P[k - 1]) || 1)))); } return o; }

// ------------------------------------------------------------------ relâchement
/**
 * Barre souple et pesante : flexion (différences quatrièmes), légère tension, poids ; la longueur s'ajuste d'elle-même pour que
 * les boucles restent larges. H : { nom, r, p, kA, kB (nœuds tenus à chaque bout), creux (rayon du ventre, m), fige }
 */
function relacher(H, F, T, tours, { entre = true } = {}) {
  const C = 0.05, m = new V3(), d = new V3(), q = [0, 0, 0], tg = new V3(), bouge = (h, i) => !h.fige && i > h.kA && i < h.n - h.kB && !h.tenus?.has(i);
  const J = 0.0009, WB = 0.6;
  for (const h of H) { h.n = h.p.length - 1; h.h = longueur(h.p) / h.n; }
  for (let t = 0; t < tours; t++) {
    const fin = t > tours - 60;
    if (t && t % 50 === 0) for (const h of H) if (!h.fige && !h.tenus) { h.h = longueur(h.p) / h.n; const but = Math.max(0.011, 1.35 * h.r); if (h.h > 1.25 * but || h.h < 0.75 * but) { const a = h.p.slice(0, h.kA + 1), z = h.p.slice(h.n - h.kB), corps = h.p.slice(h.kA, h.n - h.kB + 1), n = Math.max(8, Math.round(longueur(corps) / but)); h.p = [...a, ...regulier(corps, n).slice(1, -1), ...z]; h.n = h.p.length - 1; } }
    for (const h of H) if (!h.fige) {
      const t0 = (WB * h.h * h.h) / (3 * (h.raide || 10) ** 2 * h.r * h.r), g = (t0 * h.h * h.h) / (2 * (h.creux || 0.5));
      // Trop plié près d'un raccord : la tension baisse, le boyau prend du mou et s'ouvre.
      if (t % 10 === 0) { h.f ??= 1; const k = courbure(h)[0] / h.r; h.L0 ??= h.n * h.h; const lon = h.n * h.h > h.L0 + Math.max(0.16, 28 * h.r); h.f = lon ? 1 : Math.max(-3, Math.min(1, h.f + (k < 5.4 || h.n * h.h < h.L0 * (h.mou || 1) ? -0.2 : k > 6.5 ? 0.06 : 0))); }
      const ten = t0 * h.f;
      for (let it = 0; it < 14; it++) for (let s = 1; s < h.n; s++) {
        const i = it % 2 ? h.n - s : s; if (!bouge(h, i)) continue; const p = h.p[i];
        d.copy(h.p[i - 1]).add(h.p[i + 1]).multiplyScalar(0.5).sub(p); tg.copy(h.p[i + 1]).sub(h.p[i - 1]).normalize(); const a = d.dot(tg);
        if (i >= 2 && i <= h.n - 2) { m.copy(h.p[i - 1]).add(h.p[i + 1]).multiplyScalar(4).sub(h.p[i - 2]).sub(h.p[i + 2]).multiplyScalar(1 / 6).sub(p); m.addScaledVector(tg, -m.dot(tg)); p.addScaledVector(m, WB); }
        p.addScaledVector(d, ten).addScaledVector(tg, a * 0.5); p.y -= g;
      }
    }
    if (entre) for (let u = 0; u < 2; u++) {
      const G = new Map(); H.forEach((h, a) => h.p.forEach((p, i) => { const k = (Math.floor(p.x / C) + 200) * 1e6 + (Math.floor(p.y / C) + 200) * 1e3 + Math.floor(p.z / C) + 200; let l = G.get(k); if (!l) G.set(k, l = []); l.push(a, i); }));
      H.forEach((h, a) => { if (h.fige && h.gros) return; h.p.forEach((p, i) => {
        const X = Math.floor(p.x / C), Y = Math.floor(p.y / C), Z = Math.floor(p.z / C), n = h.r > 0.03 ? 2 : 1;
        for (let x = -n; x <= n; x++) for (let y = -n; y <= n; y++) for (let z = -n; z <= n; z++) { const l = G.get((X + x + 200) * 1e6 + (Y + y + 200) * 1e3 + Z + z + 200); if (l) for (let s = 0; s < l.length; s += 2) {
          const b = l[s], j = l[s + 1]; if (b < a || (b === a && Math.abs(i - j) * h.h < 8 * h.r) || (b === a && j < i)) continue; const o = H[b]; if (o.gros) continue;
          const w = o.p[j], L = p.distanceTo(w), D = h.r + o.r + J; if (L >= D) continue; const f = bouge(h, i), g = bouge(o, j); if (!f && !g) continue;
          d.copy(p).sub(w); if (L < 1e-5) d.set(0, 1, 0); else d.divideScalar(L); // glisse : on garde surtout la part en travers
          const e = ((D - L) * 0.7) / (f && g ? 2 : 1); if (f) p.addScaledVector(d, e); if (g) w.addScaledVector(d, -e); } }
      }); });
      for (const g of H) if (g.gros) for (const h of H) if (h !== g && h.gaine !== g) h.p.forEach((p, i) => { if (!bouge(h, i)) return; let l = 1e9, w; for (const c of g.p) { const e = p.distanceTo(c); if (e < l) { l = e; w = c; } } const D = g.r + h.r + 0.002; if (l < D) p.addScaledVector(d.copy(p).sub(w).divideScalar(l || 1), (D - l) * 0.7); });
    }
    for (const h of H) if (!h.fige) for (let i = h.kA + 1; i < h.n - h.kB; i++) {
      const p = h.p[i]; if (!bouge(h, i)) continue; if (p.y < h.r + 0.002) p.y = h.r + 0.002; const R = h.r + J; if (F.a(p.x, p.y, p.z) > R + 0.03) continue;
      for (let u = 0; u < 2; u++) { const l = T.plusPres(p.x, p.y, p.z, R, q); if (l >= R || l < 1e-6) break; d.set(p.x - q[0], p.y - q[1], p.z - q[2]).multiplyScalar(((R - l) / l) * 0.9); p.add(d); }
    }
  }
}
/** Plus petit rayon de courbure et sa place. */
function courbure(h) { const e = Math.max(1, Math.round((2 * h.r) / h.h)), a = new V3(), b = new V3(); let rc = 1e9, o = null; for (let i = e; i <= h.n - e; i++) { a.copy(h.p[i]).sub(h.p[i - e]); b.copy(h.p[i + e]).sub(h.p[i]); const s = Math.sin(a.angleTo(b)), k = s > 1e-3 ? h.p[i + e].distanceTo(h.p[i - e]) / (2 * s) : 1e9; if (k < rc) { rc = k; o = h.p[i]; } } return [rc, o]; }
/** Mesures d'un tracé : rayon de courbure en rayons, enfoncement dans les pièces et dans les autres boyaux (mm). */
function mesurer(H, T) {
  const q = [0, 0, 0]; for (const h of H) {
    if (h.gros && h.muet) continue; let rc = 1e9, dans = 0, ou = '', autre = 0, qui = '', bas = 1e9; const e = Math.max(1, Math.round((2 * h.r) / h.h)), P3 = (p) => p.toArray().map((x) => x.toFixed(2)).join(' ');
    let ouR = ''; for (let i = e; i <= h.n - e; i++) { const a = h.p[i].clone().sub(h.p[i - e]), b = h.p[i + e].clone().sub(h.p[i]), s = Math.sin(a.angleTo(b)), k = s > 1e-3 ? h.p[i + e].distanceTo(h.p[i - e]) / (2 * s) : 1e9; if (k < rc) { rc = k; ouR = P3(h.p[i]); } }
    h.p.forEach((p, i) => { bas = Math.min(bas, p.y - h.r); if (i <= h.kA + 1 || i >= h.n - h.kB - 1) return; const l = T.plusPres(p.x, p.y, p.z, h.r, q); if (h.r - l > dans) { dans = h.r - l; ou = P3(p); }
      for (const o of H) if (o !== h && h.gaine !== o && o.gaine !== h && !(o.gaine && o.gaine === h.gaine && i > h.g0 && i < h.g1)) o.p.forEach((w) => { const c = p.distanceTo(w), D = Math.sqrt(Math.max(0, c * c - (o.h * o.h) / 16)); if (h.r + o.r - D > autre) { autre = h.r + o.r - D; qui = `${o.nom} ${P3(p)}`; } }); });
    const mal = rc / h.r < 5 || dans > 0.0015 || autre > 0.003;
    console.log(`${mal ? '✕' : ' '} ${h.nom.padEnd(12)} L ${longueur(h.p).toFixed(2)}  courbure ${(rc / h.r).toFixed(1)} r (${ouR})  pièces ${(dans * 1e3).toFixed(1)} mm ${dans > 0.001 ? ou : ''}  boyaux ${(autre * 1e3).toFixed(1)} mm ${autre > 0.002 ? qui : ''}  bas ${bas.toFixed(2)}`);
  }
}
/** Repère qui suit l'axe sans tourner. */
export function reperes(A) { let u = new V3(0, 1, 0); return A.map((p, i) => { const t = A[Math.min(A.length - 1, i + 1)].clone().sub(A[Math.max(0, i - 1)]).normalize(); if (!i && Math.abs(t.y) > 0.9) u.set(1, 0, 0); u = u.clone().addScaledVector(t, -u.dot(t)).normalize(); return { p, t, u, w: t.clone().cross(u) }; }); }

for (const vue of VUES.length ? VUES : ['P001', 'F001']) {
  const t0 = Date.now(), dit = (s) => console.log(`${vue} ${((Date.now() - t0) / 1000).toFixed(0)} s : ${s}`), ch = vue === 'F001' ? chaine() : null, L = liaisons(ch), tris = pieces(vue);
  const LO = [2.3, 0, -1.95], HI = [7.45, 2.5, 1.45], LR = [-2.75, 0.2, -1.05]; let F = new Champ(tris, LO, HI, 0.01);
  dit(`${tris.length / 9} triangles, champ calculé`);
  if (args.includes('--coupe')) { for (const z of ch ? [-1, -1.1, -1.2, -1.25, -1.3, -1.35, -1.4, -1.5] : [0.6, 0.7, 0.8, 0.9, 1.0, 1.1]) { console.log(`z ${z}`); for (let y = 2; y > (ch ? 1.2 : 0); y -= 0.04) { let s = `${y.toFixed(2)} `; for (let x = ch ? 5.2 : 3.8; x < (ch ? 7.3 : 6.4); x += 0.025) { let d = 1; for (const e of [0, 0.01, 0.02]) for (const f of [0, 0.02, 0.04]) d = Math.min(d, F.a(x + e, y + f, z)); s += d < 0.012 ? '#' : d < 0.075 ? '.' : ' '; } console.log(s); } } continue; }
  // Raccords posés : ils deviennent des obstacles.
  const R = Object.fromEntries(Object.entries(L).map(([n, l]) => [n, bouts(l)])), rac = [], pt = new V3();
  for (const b of Object.values(R)) for (const o of [b.a?.objet, b.b?.objet, l0(b)]) if (o) { o.updateMatrixWorld(true); o.traverse((c) => { if (!c.isMesh) return; const P = c.geometry.attributes.position, X = c.geometry.index, n = X ? X.count : P.count; for (let i = 0; i < n; i++) { pt.fromBufferAttribute(P, X ? X.getX(i) : i).applyMatrix4(c.matrixWorld); rac.push(pt.x, pt.y, pt.z); } }); }
  function l0(b) { return b.plus; }
  const tout = new Float32Array(tris.length + rac.length); tout.set(tris); tout.set(rac, tris.length);
  const T = new Triangles(tout, [-2.75, 0, -1.95], HI), TP = new Triangles(tris, LO, HI), F2 = new Champ(tout, LO, HI, 0.01), deja = vue === 'F001' && out.P001, FR2 = deja ? null : new Champ(tout, LR, [3, 2, 1.05], 0.01); // stabilisateurs arrière : même tracé dans les deux positions
  // Couette.
  const c0 = axeCouette(ch), g = { nom: 'couette', r: GAINE.r + GAINE.ep, gros: true, rc: 0.3, p: regulier(new THREE.CatmullRomCurve3(c0.map(v), false, 'centripetal').getSpacedPoints(300), Math.round(longueur(c0.map(v)) / 0.02)), kA: 2, kB: 2 };
  g.p = regulier(g.p, Math.round(longueur(g.p) / 0.02)); g.n = g.p.length - 1; g.h = longueur(g.p) / g.n;
  if (args.includes('--profil')) { const q = [0, 0, 0]; g.p.forEach((p, i) => { if (i % 4 === 0) { const l = TP.plusPres(p.x, p.y, p.z, 0.13, q); console.log(i, p.toArray().map((x) => x.toFixed(3)).join(' '), 'jeu mm', ((l - g.r) * 1e3).toFixed(0), q.map((x) => x.toFixed(2)).join(' ')); } }); }
  mesurer([g], TP); F = null; dit(`couette : ${longueur(g.p).toFixed(2)} m, sommet ${Math.max(...g.p.map((p) => p.y)).toFixed(3)}, bas ${Math.min(...g.p.map((p) => p.y)).toFixed(3)}`);
  if (args.includes('--profil')) continue;
  g.fige = true; g.muet = true; const rep = reperes(g.p), occ = new Map(), occR = new Map(); marquer(F2, occ, g.p, g.r, 'couette');
  const H = [];
  const troncon = (nom, l, a, b, via, ka = true, kb = true) => { // a, b : { p, d } ; bouts tenus dans l'axe
    const r = l.r, arr = l.arriere, A = a.p.clone().addScaledVector(a.d, 6 * r), Z = b.p.clone().addScaledVector(b.d, 6 * r), FF = arr ? FR2 : F2, oc = arr ? occR : occ, c = [a.p, ...chemin(FF, oc, r, [A, ...via.map(v), Z], l.fam), b.p], n = Math.max(14, Math.round(longueur(c) / Math.max(0.012, 1.35 * r)));
    marquer(FF, oc, regulier(c, Math.round(longueur(c) / 0.015)), r, l.fam);
    const p = regulier(c, n), h = longueur(c) / n, k = Math.max(1, Math.ceil((3.9 * r) / h)); for (let i = 1; i <= k; i++) { p[i].copy(a.p).addScaledVector(a.d, i * h); p[n - i].copy(b.p).addScaledVector(b.d, i * h); }
    const o = { nom, r, p, kA: k, kB: k, mou: l.mou, creux: l.creux, raide: l.raide, tenus: null }; H.push(o); return o;
  };
  const morceaux = {};
  for (const [n, l] of Object.entries(L)) {
    const b = R[n]; if (l.arriere && deja) continue;
    if (l.gaine) { // plaque → bouche de la gaine → long de la couette → orifice
      const { de, a: fin, u, w, ang, rad } = l.gaine, i0 = Math.round(de * g.n), i1 = Math.round(fin * g.n), sur = rep.slice(i0, i1 + 1).map((q, i) => { let U = u, W = w; if (ang) { const s = (i0 + i) / g.n, k = Math.max(1, ang.findIndex((e) => e[0] >= s)), [a, b] = [ang[k - 1], ang[k]], t = (s - a[0]) / (b[0] - a[0]), z = ((a[1] + (b[1] - a[1]) * t * t * (3 - 2 * t)) * Math.PI) / 180; U = rad * Math.sin(z); W = rad * Math.cos(z); } return q.p.clone().addScaledVector(q.u, U).addScaledVector(q.w, W); }), tg = (i, j) => sur[j].clone().sub(sur[i]).normalize();
      const m = { a: troncon(`${n}<`, l, b.a, { p: sur[0], d: tg(1, 0) }, l.viaA || []), sur, b: troncon(`${n}>`, l, { p: sur.at(-1), d: tg(sur.length - 2, sur.length - 1) }, b.b, l.viaB || []) };
      m.a.mou = 1; m.a.gaine = l.gaine.dehors ? null : g; m.b.gaine = m.a.gaine;
      const s = { nom: `${n}=`, r: l.r, p: sur, kA: 1e9, kB: 0, fige: true, gaine: g }; H.push(s); m.s = s; morceaux[n] = m;
      if (!l.gaine.dehors) { for (const x of [m.a, m.b]) { x.g0 = -1; x.g1 = -1; } }
    } else morceaux[n] = { a: troncon(n, l, b.a, b.b, l.via || []) };
  }
  dit('chemins trouvés');
  // Champ commun : avant et arrière.
  const FF = { a: (x, y, z) => (x < 2.35 && FR2 ? FR2.a(x, y, z) : F2.a(x, y, z)) };
  relacher([...H, g], FF, T, TOURS); dit('relâché');
  mesurer([...H, g], T);
  // Points utiles seulement.
  const utiles = (P, r) => { const o = [P[0]]; let dir = P[1].clone().sub(P[0]).normalize(), s = 0; for (let i = 1; i < P.length - 1; i++) { s += P[i].distanceTo(P[i - 1]); const u = P[i + 1].clone().sub(P[i - 1]).normalize(); if ((u.angleTo(dir) > 0.18 && s > 0.9 * r) || s > 0.13 || (i < 3) || i > P.length - 4) { o.push(P[i]); s = 0; dir = u; } } o.push(P.at(-1)); return o.map((p) => p.toArray().map((x) => +x.toFixed(4))); };
  const bx = (b) => (b ? [...b.p.toArray(), ...b.d.toArray()].map((x) => +x.toFixed(5)) : null);
  out[vue] = { couette: utiles(g.p, 0.02), boyaux: Object.fromEntries(Object.entries(morceaux).map(([n, m]) => { const P = m.b ? [...m.a.p, ...m.sur.slice(1), ...[...m.b.p].slice(1)] : m.a.p; return [n, { a: bx(R[n].a), b: bx(R[n].b), p: utiles(P, L[n].r) }]; })) };
  if (deja) for (const [n, l] of Object.entries(L)) if (l.arriere) out[vue].boyaux[n] = out.P001.boyaux[n];
  dit(`${Object.values(out[vue].boyaux).reduce((s, b) => s + b.p.length, 0)} points`);
}
if (!args.includes('--coupe') && !args.includes('--profil')) { for (const [k, o] of Object.entries(existsSync(SORTIE) ? (await import(`${SORTIE}?${Date.now()}`)).TRACES : {})) if (VUES.length && !VUES.includes(k)) out[k] = o; ecrire(); }
function ecrire() { writeFileSync(SORTIE, `// Axes des boyaux vers le bras et la tête (m, repère de la machine), écrits par boyaux-calcul.mjs : ne pas retoucher à la\n// main. a, b : bouts (point, direction) au moment du calcul ; boyaux.js recale le tracé si un orifice a bougé depuis.\nexport const TRACES = {\n${Object.entries(out).map(([k, o]) => `  ${k}: {\n    couette: ${JSON.stringify(o.couette)},\n    boyaux: {\n${Object.entries(o.boyaux).map(([n, b]) => `      ${n}: ${JSON.stringify(b)},`).join('\n')}\n    },\n  },`).join('\n')}\n};\n`); }
