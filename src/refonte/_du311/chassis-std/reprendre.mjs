// Reprise des boyaux déjà tracés (boyaux.data.js), un par un, sans rien recalculer d'autre : chaque boyau en défaut est retiré, cherche un
// nouveau chemin entre les pièces et TOUS les autres boyaux, puis n'est gardé que si l'ensemble y gagne. À relancer après un déplacement de pièce :
// les bouts suivent les prises du modèle.   T=<minutes> OUVRIERS=3 node src/refonte/_du311/chassis-std/reprendre.mjs [bilan | '<motif du nom>' …]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { bout, te } from '../chassis-tvk/reseau.js';

const V3 = THREE.Vector3, V = (a) => (a.isVector3 ? a.clone() : new V3(...a)), PAS = 0.02, X0 = -4.5, Y0 = -0.1, Z0 = -1.3, NX = 505, NY = 195, NZ = 130, N = NX * NY * NZ, SX = NY * NZ, SY = NZ;
const idx = (x, y, z) => { const i = Math.floor((x - X0) / PAS), j = Math.floor((y - Y0) / PAS), k = Math.floor((z - Z0) / PAS); return i < 0 || j < 0 || k < 0 || i >= NX || j >= NY || k >= NZ ? -1 : i * SX + j * SY + k; };
const cx = (c) => X0 + (Math.floor(c / SX) + 0.5) * PAS, cy = (c) => Y0 + ((Math.floor(c / SY) % NY) + 0.5) * PAS, cz = (c) => Z0 + ((c % NZ) + 0.5) * PAS;
const ROUES = [1.605, -1.605].flatMap((x) => [1, -1].map((c) => [x - 0.60, x + 0.60, 0, 1.14, c > 0 ? 0.72 : -1.1, c > 0 ? 1.1 : -0.72]));
const DEHORS = [[[-2.4, 2.0, 0, 0.37, -0.72, 0.72], 'y', 0.375], [[-1.08, -0.12, 0.75, 1.6, 0.916, 1.3], 'z', 0.912], [[-1.1, -0.1, 0.3, 0.95, -1.3, -0.665], 'z', -0.66], [[-1.1, -0.1, 0.95, 1.33, -1.3, -0.61], 'z', -0.60], [[0.0, 0.75, 1.64, 2.0, -0.6, 0.3], 'y', 1.63],
  [[0.95, 1.95, 1.503, 1.64, -0.86, 0.86], 'y', 1.498], [[-3.75, -1.05, 2.055, 2.4, -0.9, 0.9], 'y', 2.05], ...[1, -1].map((c) => [[-4, -1.05, 1.05, 2.1, c > 0 ? 0.888 : -1.3, c > 0 ? 1.3 : -0.888], 'z', c * 0.883])];
const dans = (x, y, z, b) => x > b[0] && x < b[1] && y > b[2] && y < b[3] && z > b[4] && z < b[5];
let S, D, tete, rang, plein; // points des pièces, distance au centre de chaque cellule, rangement, dedans des pièces fermées
const v = new V3(), mm = new V3();
/** Pièce la plus proche de q (rang du point, distance) dans un rayon donné. */
const pres = { s: -1, d: 9 };
function exact(q, large) { let m = large * large, r = -1; const a0 = Math.floor((q.x - large - X0) / PAS), a1 = Math.floor((q.x + large - X0) / PAS), b0 = Math.floor((q.y - large - Y0) / PAS), b1 = Math.floor((q.y + large - Y0) / PAS), c0 = Math.floor((q.z - large - Z0) / PAS), c1 = Math.floor((q.z + large - Z0) / PAS);
  for (let a = Math.max(0, a0); a <= Math.min(NX - 1, a1); a++) for (let b = Math.max(0, b0); b <= Math.min(NY - 1, b1); b++) for (let e = Math.max(0, c0); e <= Math.min(NZ - 1, c1); e++) { const c = a * SX + b * SY + e; for (let k = tete[c]; k < tete[c + 1]; k++) { const s = rang[k], x = S[s] - q.x, y = S[s + 1] - q.y, z = S[s + 2] - q.z, l = x * x + y * y + z * z; if (l < m) { m = l; r = s; } } }
  pres.s = r; pres.d = r < 0 ? 9 : Math.sqrt(m); return pres; }
/** Boyau complet à partir de ce qui est écrit : échantillons [x, y, z, rayon, bout], plis, longueur, enfoncement dans les pièces. */
function juger(b) {
  const { r } = b, A = bout(b.a, r, b.va, b.na, true), B = bout(b.b, r, b.vb, b.nb, true), q = b.p.map(V); q[0] = A.p; q[q.length - 1] = B.p;
  const c = new THREE.CatmullRomCurve3(q, false, 'centripetal'), L = c.getLength(), n = Math.max(12, Math.ceil(L / Math.max(0.006, 0.55 * r))), p = c.getSpacedPoints(n), seg = L / n, e = [], deb = 3.4 * r;
  let onde = 0, fixe = 0, dehors = 0, pmax = 0, som = 0, rm = 99, pl = 0, ou = null;
  for (const [X, K] of [[b.a, A], [b.b, B]]) { const p0 = V(X.p), d0 = V(X.d).normalize(), co = p0.clone().addScaledVector(d0, (X === b.a ? b.va : b.vb) ? 3.6 * r + (( X === b.a ? b.na : b.nb) ? 0.95 * r : 0) : 1.5 * r), li = [p0.clone().addScaledVector(d0, 0.6 * r), co, K.fin]; for (let i = 1; i < 3; i++) { const l = li[i].distanceTo(li[i - 1]), k = Math.max(1, Math.ceil(l / (0.8 * r))); for (let j = 0; j < k; j++) { v.copy(li[i - 1]).lerp(li[i], j / k); e.push(v.x, v.y, v.z, 1.25 * r, 1); if (i === 2) { const d = exact(v, r).d; if (d < r) fixe += ((r - d) / r) * 0.12; if (DEHORS.some(([t]) => dans(v.x, v.y, v.z, t))) dehors++; } } } }
  for (let i = 0; i <= n; i++) {
    const s = i * seg, t = p[i], b1 = s < deb || s > L - deb; if (b1) continue; e.push(t.x, t.y, t.z, r, s < 6.5 * r || s > L - 6.5 * r ? 2 : 0);
    const k = idx(t.x, t.y, t.z); let pen = k >= 0 && plein[k] ? r : r - exact(t, r).d; if (pen > 0.0008) { som += (pen / r) * (seg / r); if (pen > pmax) { pmax = pen; ou = t; } }
    if (DEHORS.some(([u]) => dans(t.x, t.y, t.z, u)) || ROUES.some((u) => dans(t.x, t.y, t.z, u)) || t.y < 0.03) dehors++;
    if (i > 0 && i < n) onde += v.copy(t).sub(p[i - 1]).angleTo(mm.copy(p[i + 1]).sub(t)); if (i > 1 && i < n - 1) { const an = v.copy(t).sub(p[i - 2]).angleTo(mm.copy(p[i + 2]).sub(t)), R = (2 * seg) / Math.max(an, 1e-4) / r; if (R < rm) rm = R; if (R < 4.1) pl += (4.1 - R) * 0.4 * (seg / r); }
  }
  const bb = [9, 9, 9, -9, -9, -9]; for (let i = 0; i < e.length; i += 5) for (let k = 0; k < 3; k++) { bb[k] = Math.min(bb[k], e[i + k] - e[i + 3]); bb[k + 3] = Math.max(bb[k + 3], e[i + k] + e[i + 3]); }
  return { e: Float32Array.from(e), bb, L, rm, pmax, ou: ou && ou.toArray(), seul: fixe + dehors * 0.3 + som * 0.5 + (pmax > 0.0012 ? 2 + (5 * pmax) / r : 0) + pl + (rm < 3.9 ? 3 + (3.9 - rm) * 4 : 0) + L * 0.9 + onde * 0.16, onde };
}
/** Enfoncement de deux boyaux l'un dans l'autre : [pire, somme]. */
function croise(a, b) {
  for (let k = 0; k < 3; k++) if (a.j.bb[k] > b.j.bb[k + 3] || b.j.bb[k] > a.j.bb[k + 3]) return null;
  const E = a.j.e, F = b.j.e, bb = b.j.bb, pr = Math.hypot(...[0, 1, 2].map((k) => a.a.p[k] - b.a.p[k])), so = [a.a, a.b].some((x) => [b.a, b.b].some((y) => Math.hypot(x.p[0] - y.p[0], x.p[1] - y.p[1], x.p[2] - y.p[2]) < 6 * Math.max(a.r, b.r))); void pr;
  let m = 0, s = 0, ou = null; for (let i = 0; i < E.length; i += 5) { const x = E[i], y = E[i + 1], z = E[i + 2], ra = E[i + 3]; if (x + ra < bb[0] || x - ra > bb[3] || y + ra < bb[1] || y - ra > bb[4] || z + ra < bb[2] || z - ra > bb[5]) continue; let g = 0; for (let j = 0; j < F.length; j += 5) { const R = ra + F[j + 3], dx = F[j] - x; if (dx > R || dx < -R) continue; const dy = F[j + 1] - y, dz = F[j + 2] - z, l = dx * dx + dy * dy + dz * dz; if (l >= R * R) continue; if (so && E[i + 4] && F[j + 4]) continue; const u = R - Math.sqrt(l); if (u > g) g = u; } if (g > 0.0008) { s += g; if (g > m) { m = g; ou = [x, y, z]; } } }
  return m ? { m, s, ou } : null;
}
const prix = (a, b, c) => { const r = Math.min(a.r, b.r); return c ? (c.m > 0.0012 ? 2.5 + (4 * c.m) / r : 0) + (c.s / r) * 0.35 : 0; };

if (!isMainThread) {
  ({ S, D, tete, rang, plein } = workerData);
  const H = new Float32Array(N), G = new Float32Array(N), DE = new Int32Array(N), FAIT = new Uint8Array(N), MV = [], B = new Map(); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let e = -1; e <= 1; e++) if (a || b || e) MV.push([a * SX + b * SY + e, Math.hypot(a, b, e) * PAS]);
  const AXES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], OBL = []; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) for (const c of [-1, 0, 1]) if (Math.abs(a) + Math.abs(b) + Math.abs(c) === 2) OBL.push([a, b, c].map((x) => +(x * Math.SQRT1_2).toFixed(4))); let bruit = 0, sel = 1;
  const hasard = (c) => { let x = Math.imul((Math.floor(c / SX) >> 3) * 73856093 ^ ((Math.floor(c / SY) % NY) >> 3) * 19349663 ^ ((c % NZ) >> 3) * 83492791, sel); x ^= x >>> 13; x = Math.imul(x, 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
  const cout = (c, r) => { const d = D[c] - r, h = H[c] - r, x = cx(c), y = cy(c), z = cz(c); let w = 1; if (plein[c]) w += 500; if (d < 0.002) w += d < -0.6 * r ? 420 : 150; else if (d < 0.008) w += 8; else if (d < 0.016) w += 1.2; else if (D[c] > 0.045 + r) w += Math.min(2.2, (D[c] - 0.045 - r) * 22);
    if (h < 0) w += h < -0.5 * r ? 160 : 60; else if (h < 0.004) w += 5; else if (h < 0.025) w = Math.max(0.55, w * 0.55); if (Math.abs(z) > 0.9) w += 4; if (y < 0.22) w += 6; if (y > 1.95 && x < 3) w += 2; if (x > 4.0) w += 0.6; if (ROUES.some((b) => dans(x, y, z, b)) || DEHORS.some(([b]) => dans(x, y, z, b))) w += 300; return bruit ? w * (1 + bruit * hasard(c)) : w; };
  const departs = (q, r, nue, vers) => { const l = []; const court = bruit ? 1 + 2.2 * Math.random() : 3.2; for (const v0 of [null, ...AXES.filter((a) => Math.abs(V(a).dot(V(q.d))) < 0.5), ...(bruit ? OBL.filter((a) => { const d = V(a).dot(V(q.d)); return d > -0.1 && d < 0.8; }) : [])]) { const b = bout(q, r, v0, nue), a = b.fin.clone().addScaledVector(b.d, court * r); let w = (v0 ? 0.35 : 0) + 0.2 * (1 - vers.clone().sub(a).normalize().dot(b.d)); for (let i = 1; i <= 8; i++) { const p = b.p.clone().lerp(a, i / 8), c = idx(p.x, p.y, p.z); if (c < 0) { w += 9; continue; } const d = exact(p, r + 0.002).d - r; if (d < 0) w += 0.1 + Math.min(1, -d / r) * 0.35; if (H[c] < r) w += 0.3; if (DEHORS.some(([u]) => dans(p.x, p.y, p.z, u)) || ROUES.some((u) => dans(p.x, p.y, p.z, u))) w += 0.6; } l.push({ v: v0, b, a, w: w * (1 + bruit * Math.random()), c: idx(a.x, a.y, a.z) }); } return l.filter((x) => x.c >= 0); };
  const chemin = (DA, DB, r) => { G.fill(1e9); FAIT.fill(0); const hk = [], hv = []; let nb = 0;
    const pousser = (c, k) => { let i = nb++; while (i) { const p = (i - 1) >> 1; if (hk[p] <= k) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; } hk[i] = k; hv[i] = c; }, tirer = () => { const v0 = hv[0], k = hk[--nb], c = hv[nb]; let i = 0; for (;;) { let s = 2 * i + 1; if (s >= nb) break; if (s + 1 < nb && hk[s + 1] < hk[s]) s++; if (hk[s] >= k) break; hk[i] = hk[s]; hv[i] = hv[s]; i = s; } hk[i] = k; hv[i] = c; return v0; };
    const but = DB[0].a, heur = (c) => Math.max(0, Math.hypot(cx(c) - but.x, cy(c) - but.y, cz(c) - but.z) - 0.15) * 1.3, fins = new Map(); let best = 1e9, bf = null, tours = 0;
    DA.forEach((d) => { if (d.w < G[d.c]) { G[d.c] = d.w; DE[d.c] = -1; pousser(d.c, d.w + heur(d.c)); } }); DB.forEach((d) => { const e = fins.get(d.c); if (!e || d.w < e.w) fins.set(d.c, d); });
    while (nb && tours++ < 9e6) { const k0 = hk[0], c = tirer(); if (FAIT[c]) continue; if (k0 >= best) break; FAIT[c] = 1; const e = fins.get(c); if (e && G[c] + e.w < best) { best = G[c] + e.w; bf = e; } const z = c % NZ, y = Math.floor(c / SY) % NY; if (z < 1 || z > NZ - 2 || y < 1 || y > NY - 2) continue; for (const [dn, l] of MV) { const n = c + dn; if (n < 0 || n >= N || FAIT[n]) continue; const g = G[c] + l * cout(n, r); if (g < G[n]) { G[n] = g; DE[n] = c; pousser(n, g + heur(n)); } } }
    if (!bf) return null; const p = []; for (let c = bf.c; c >= 0; c = DE[c]) p.push(new V3(cx(c), cy(c), cz(c))); p.reverse(); const c0 = idx(p[0].x, p[0].y, p[0].z); return { p, da: DA.reduce((a, d) => (d.c === c0 && (!a || d.w < a.w) ? d : a), null), db: bf }; };
  const T0 = 0.05, cle = (x, y, z) => Math.floor((x + 5) / T0) * 1e6 + Math.floor((y + 5) / T0) * 1e3 + Math.floor((z + 5) / T0);
  /** Assouplit une ligne entre deux bouts, seule contre les pièces et les autres boyaux (gr : grille de leurs points). */
  const souple = (A, Z, pts, r, gr, lourd, jeu) => {
    let q = pts; for (let t = 0; t < 3; t++) q = q.map((p, i) => (i && i < q.length - 1 ? p.clone().multiplyScalar(2).add(q[i - 1]).add(q[i + 1]).multiplyScalar(0.25) : p));
    let c = new THREE.CatmullRomCurve3([A.p, A.fin, ...q.filter((_, i) => i % 2 === 0 || i === q.length - 1), Z.fin, Z.p].filter((p, i, t) => !i || p.distanceTo(t[i - 1]) > 0.004), false, 'centripetal'), p; const R0 = r > 0.03 ? 4.5 : r > 0.018 ? 5 : r > 0.012 ? 6 : 7.5;
    for (const [ech, TOURS] of [[4, 90], [2.4, 110], [1.4, 260]]) {
      const n = Math.max(8, Math.round(c.getLength() / Math.min(0.07, Math.max(0.011, ech * r)))), seg = c.getLength() / n; p = c.getSpacedPoints(n); const k = Math.max(1, Math.round((3.8 * r) / seg)), fx = (i) => i <= k || i >= n - k; for (let j = 0; j <= k; j++) { p[j].copy(A.p).addScaledVector(A.d, seg * j); p[n - j].copy(Z.p).addScaledVector(Z.d, seg * j); }
      let sg = seg; for (let it = 0; it < TOURS; it++) {
        if (it % 8 === 0) sg = Math.min(p.reduce((x, u, i) => (i ? x + u.distanceTo(p[i - 1]) : 0), 0) / n, seg * 1.05);
        for (let i = k + 1; i < n - k; i++) { mm.copy(p[i - 1]).add(p[i + 1]).multiplyScalar(4).sub(p[i - 2]).sub(p[i + 2]).multiplyScalar(1 / 6); p[i].lerp(mm, 0.75); }
        for (let i = k + 1; i < n - k; i++) { mm.copy(p[i + 1]).sub(p[i - 1]); const l2 = mm.lengthSq() || 1e-9; v.copy(p[i - 1]).add(p[i + 1]).multiplyScalar(0.5).sub(p[i]); p[i].addScaledVector(mm, (v.dot(mm) / l2) * 0.6); }
        for (const [o, s, d] of [[k, 1, A.d], [n - k, -1, Z.d]]) for (const [j, w2] of [[1, 0.75], [2, 0.4], [3, 0.2]]) { const u = p[o + s * j]; if (!u || fx(o + s * j)) continue; u.lerp(mm.copy(p[o]).addScaledVector(d, u.distanceTo(p[o])), w2); }
        for (const e of [2, 3, 5, 8, 3, 2]) { if (e > n) continue; const an = (e * sg * 0.97) / (2 * R0 * r); if (an > 1.3) continue; const c0 = 2 * R0 * r * Math.sin(an); for (let i = 0; i + e <= n; i++) { v.copy(p[i + e]).sub(p[i]); const l = v.length() || 1e-6; if (l >= c0) continue; const f = fx(i), h = fx(i + e); if (f && h) continue; const w = ((c0 - l) / l) * (f || h ? 0.8 : 0.4); if (!f) p[i].addScaledVector(v, -w); if (!h) p[i + e].addScaledVector(v, w); } }
        const fin = it > TOURS - 40, vise = r + (fin ? 0.002 + 0.4 * jeu : 0.004 + jeu);
        for (let i = k + 1; i < n - k; i++) {
          const u = p[i], ci = idx(u.x, u.y, u.z); if (ci < 0) continue; const libre = D[ci] > 0.07;
          if (lourd && libre && !fin) u.y -= lourd;
          const g = gr.get(cle(u.x, u.y, u.z)); if (g) { let px = 0, py = 0, pz = 0, m = 0; for (let j = 0; j < g.length; j += 4) { const x = u.x - g[j], y = u.y - g[j + 1], z = u.z - g[j + 2], R = r + g[j + 3] + 0.0012, l2 = x * x + y * y + z * z; if (l2 >= R * R) continue; const l = Math.sqrt(l2) || 1e-5, w = R - l; if (w > m) { m = w; px = x / l; py = y / l; pz = z / l; } } if (m) { u.x += px * m * 0.9; u.y += py * m * 0.9; u.z += pz * m * 0.9; } }
          if (D[ci] < vise + 0.02) { exact(u, vise); if (pres.s >= 0) { v.set(u.x - S[pres.s], u.y - S[pres.s + 1], u.z - S[pres.s + 2]); const l = v.length() || 1e-5; u.addScaledVector(v, (vise - l) / l); } }
          for (const [b, ax, val] of DEHORS) if (dans(u.x, u.y, u.z, b)) u[ax] += (val - u[ax]) * 0.6;
          for (const b of ROUES) if (dans(u.x, u.y, u.z, b)) { const s = b[4] < 0, w = [[u.y - (b[3] + 0.01), 'y', b[3] + 0.01], [s ? b[5] - u.z : u.z - b[4], 'z', s ? b[5] + 0.005 : b[4] - 0.005]].sort((x, y) => Math.abs(x[0]) - Math.abs(y[0]))[0]; u[w[1]] += (w[2] - u[w[1]]) * 0.6; }
        }
      }
      c = new THREE.CatmullRomCurve3(p.map((x) => x.clone()), false, 'centripetal');
    }
    const n = p.length - 1; return p.filter((_, i) => i % 2 === 0 || i === n || i === 1 || i === n - 1).map((x) => x.toArray().map((w) => Math.round(w * 1e4) / 1e4));
  };
  parentPort.on('message', ({ maj, id, essais }) => {
    for (const b of maj) { b.j = juger(b); B.set(b.id, b); } if (!id) return;
    const b = B.get(id), { r } = b, autres = [...B.values()].filter((o) => o !== b), gr = new Map(); H.fill(9);
    for (const o of autres) { const e = o.j.e; for (let i = 0; i < e.length; i += 5) { const R = e[i + 3], x = e[i], y = e[i + 1], z = e[i + 2]; const kx = Math.floor((x + 5) / T0), ky = Math.floor((y + 5) / T0), kz = Math.floor((z + 5) / T0); for (let a = -1; a <= 1; a++) for (let q = -1; q <= 1; q++) for (let c = -1; c <= 1; c++) { const ck = (kx + a) * 1e6 + (ky + q) * 1e3 + kz + c; let l = gr.get(ck); if (!l) gr.set(ck, (l = [])); l.push(x, y, z, R); }
      if (i % 15 === 0 || e[i + 4]) for (let a = -3; a <= 3; a++) for (let q = -3; q <= 3; q++) for (let c = -3; c <= 3; c++) { const k = idx(x + a * PAS, y + q * PAS, z + c * PAS); if (k < 0) continue; const d = Math.hypot(cx(k) - x, cy(k) - y, cz(k) - z) - R; if (d < H[k]) H[k] = d; } } }
    const note = (o) => { o.j = juger(o); let s = o.j.seul; for (const x of autres) { const c = croise(o, x); if (c) s += prix(o, x, c); } return s; };
    const lourd = b.ou === 'c' ? 0 : 0.0004; let best = { ...b, n: note(b) }; const n0 = best.n;
    const essai = (o) => { o.n = note(o); if (o.n < best.n) best = o; };
    // d'abord le tracé présent, assoupli sur place ; puis des chemins neufs, chacun avec une autre marge et un autre hasard
    { const A = bout(b.a, r, b.va, b.na, true), Z = bout(b.b, r, b.vb, b.nb, true); essai({ ...b, p: souple(A, Z, b.p.slice(1, -1).map(V), r, gr, lourd, 0.002) }); }
    for (let t = 0; t < essais && best.n > 1.2 * best.j.L + 0.16 * Math.min(6, best.j.onde) + 0.4; t++) { bruit = t ? 0.5 + 0.7 * Math.random() : 0; sel = 1 + Math.floor(Math.random() * 1e9); const marge = [0.004, 0.001, 0.008, 0.002][t % 4], DA = departs(b.a, r, b.na, V(b.b.p)), DB = departs(b.b, r, b.nb, V(b.a.p)), x = DA.length && DB.length && chemin(DA, DB, r + marge); if (!x) continue; essai({ ...b, va: x.da.v, vb: x.db.v, p: souple(x.da.b, x.db.b, x.p, r, gr, lourd, marge) }); }
    const { j, ...o } = best; void j; parentPort.postMessage({ id, n0, n: best.n, b: o });
  });
} else {
  const { buildProcedural } = await import('../../../viewer/assembly.js'), { default: MOD } = await import('../../du311-std/index.js'), { surfaces } = await import('../chassis-tvk/voxels.mjs'), { toutesPrises } = await import('./montage.js'), { prisesRetraces, retracer } = await import('./retraces.js'), { noeud } = await import('./reseau.js'), { DATA } = await import('./boyaux.data.js');
  const t0 = Date.now(), dire = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(5), ...a), args = process.argv.slice(2), FICHIER = new URL('./boyaux.data.js', import.meta.url), RB = DATA.rayons;
  const m = buildProcedural(MOD, 'P010', { ensemble: true, sansBoyaux: true }); retracer(m.root, true); m.root.updateMatrixWorld(true);
  const P = toutesPrises(m.root); prisesRetraces(P); const plus = [];
  for (const [k, n] of Object.entries(DATA.noeuds)) { const x = noeud(n, RB[n.t]); x.q.forEach((q, i) => { P[`${k}/${i + 1}`] = q; }); plus.push(x.objet); }
  for (const x of DATA.tes) { const q0 = P[x.k]; if (q0) x.q = [...V(q0.p).toArray(), ...V(q0.d).toArray()].map((w) => Math.round(w * 1e4) / 1e4); const y = te({ p: x.q.slice(0, 3), d: x.q.slice(3) }, x.t, x.dirs, x.nue); y.q.forEach((q, i) => { P[`${x.k}/${i + 1}`] = q; }); plus.push(...y.objet); }
  // points des surfaces, un seul par cube de 5,5 mm
  const QX = 1840, QY = 720, QZ = 480, bits = new Uint8Array(Math.ceil((QX * QY * QZ) / 8)); let pts = new Float32Array(6e7), np = 0;
  const fin = (x, y, z) => { const a = Math.floor((x - X0) * 182), b = Math.floor((y - Y0) * 182), c = Math.floor((z - Z0) * 182); if (a < 0 || b < 0 || c < 0 || a >= QX || b >= QY || c >= QZ) return; const k = (a * QY + b) * QZ + c, o = 1 << (k & 7); if (bits[k >> 3] & o) return; bits[k >> 3] |= o; pts[np++] = x; pts[np++] = y; pts[np++] = z; };
  surfaces(m.root, 0.006, fin); plus.forEach((o) => surfaces(o, 0.006, fin)); 
  const part = (T, n) => new T(new SharedArrayBuffer(n * T.BYTES_PER_ELEMENT)); S = part(Float32Array, np); S.set(pts.subarray(0, np)); const NP = np / 3; pts = null; D = part(Float32Array, N); D.fill(9); tete = part(Int32Array, N + 1); rang = part(Int32Array, NP); plein = part(Uint8Array, N);
  { const ou = new Int32Array(NP); for (let s = 0; s < NP; s++) { ou[s] = idx(S[3 * s], S[3 * s + 1], S[3 * s + 2]); if (ou[s] >= 0) tete[ou[s] + 1]++; } for (let c = 0; c < N; c++) tete[c + 1] += tete[c]; const pl = tete.slice(); for (let s = 0; s < NP; s++) if (ou[s] >= 0) rang[pl[ou[s]]++] = 3 * s; }
  { const pr = new Int32Array(N).fill(-1), file = []; for (let s = 0; s < 3 * NP; s += 3) { const c = idx(S[s], S[s + 1], S[s + 2]); if (c < 0) continue; const d = Math.hypot(S[s] - cx(c), S[s + 1] - cy(c), S[s + 2] - cz(c)); if (d < D[c]) { if (pr[c] < 0) file.push(c); D[c] = d; pr[c] = s; } }
    for (let h = 0; h < file.length; h++) { const c = file[h]; if (D[c] > 0.16) continue; const x = cx(c), y = cy(c), z = cz(c), s = pr[c]; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let e = -1; e <= 1; e++) { if (!a && !b && !e) continue; const n = idx(x + a * PAS, y + b * PAS, z + e * PAS); if (n < 0) continue; const d = Math.hypot(S[s] - cx(n), S[s + 1] - cy(n), S[s + 2] - cz(n)); if (d < D[n] - 1e-6) { D[n] = d; pr[n] = s; file.push(n); } } } }
  // dedans des pièces fermées, sans prise
  { const lab = new Uint8Array(N), file = new Int32Array(N), utiles = new Set(Object.values(P).flatMap((q) => [0.03, 0.06, 0.1].map((t) => { const p = V(q.p).addScaledVector(V(q.d), t); return idx(p.x, p.y, p.z); }))); let nb = 0;
    for (let c0 = 0; c0 < N; c0++) { if (lab[c0] || D[c0] < 0.0115) continue; let h = 0, t = 0, sert = c0 === 0; lab[c0] = 1; file[t++] = c0; while (h < t) { const c = file[h++]; if (utiles.has(c)) sert = true; const z = c % NZ, y = Math.floor(c / SY) % NY, x = Math.floor(c / SX); for (const [ok, e] of [[z > 0, -1], [z < NZ - 1, 1], [y > 0, -SY], [y < NY - 1, SY], [x > 0, -SX], [x < NX - 1, SX]]) if (ok && !lab[c + e] && D[c + e] >= 0.0115) { lab[c + e] = 1; file[t++] = c + e; } } if (!sert && t < 60000) { for (let i = 0; i < t; i++) plein[file[i]] = 1; nb += t; } } 
    // réservoirs et caissons percés de petits trous seulement (moins de 5 cm) : dedans interdit aussi
    lab.fill(0); const gros = []; for (let c0 = 0; c0 < N; c0++) { if (lab[c0] || D[c0] < 0.024) continue; let h = 0, t = 0; const sert = []; lab[c0] = 1; file[t++] = c0; while (h < t) { const c = file[h++]; if (utiles.has(c)) sert.push(c); const z = c % NZ, y = Math.floor(c / SY) % NY, x = Math.floor(c / SX); for (const [ok, e] of [[z > 0, -1], [z < NZ - 1, 1], [y > 0, -SY], [y < NY - 1, SY], [x > 0, -SX], [x < NX - 1, SX]]) if (ok && !lab[c + e] && D[c + e] >= 0.024) { lab[c + e] = 1; file[t++] = c + e; } }
      if (c0 && t > 700 && t < 60000) { const bb = [9, 9, 9, -9, -9, -9]; for (let i = 0; i < t; i++) [cx(file[i]), cy(file[i]), cz(file[i])].forEach((w, k) => { bb[k] = Math.min(bb[k], w); bb[k + 3] = Math.max(bb[k + 3], w); }); gros.push(`${t} (${sert.length} prises) ${bb.map((w) => w.toFixed(2)).join(' ')}`); if (!sert.length || [[0.3, 1.3, 0], [-1.6, 0.94, 0], [0.7, 1.4, 0.7]].some((q) => dans(...q, [bb[0], bb[3], bb[1], bb[4], bb[2], bb[5]]))) /* réservoirs P328 et P224, coffret électrique : jamais dedans */ for (let i = 0; i < t; i++) for (const e of [0, 1, -1, SY, -SY, SX, -SX]) plein[file[i] + e] = 1; } }
    if (args[0] === 'bilan') console.log(gros.join('\n')); dire(`${NP} points, ${nb} cellules pleines`); }
  // ------------------------------------------------ état : les boyaux du fichier, bouts remis sur les prises du modèle
  const B = new Map(), force = new Set(), f4 = (a) => a.map((w) => Math.round(w * 1e4) / 1e4);
  for (const [id, x] of Object.entries(DATA.boyaux)) { const [ka, kb] = id.split('>'), q = [ka, kb].map((k, i) => { const o = P[k], a = i ? x.b : x.a; if (!o) { if (!/^P(410|196)\./.test(k)) dire('prise absente', k); return { p: a.slice(0, 3), d: a.slice(3) }; } const n = { p: f4(V(o.p).toArray()), d: f4(V(o.d).normalize().toArray()) }; if (Math.hypot(...n.p.map((w, j) => w - a[j])) > 0.001) { force.add(id); } return n; }); const p = []; for (let i = 0; i < x.p.length; i += 3) p.push(x.p.slice(i, i + 3)); B.set(id, { id, ou: x.ou, c: x.c, t: x.t, r: RB[x.t], a: q[0], b: q[1], va: x.va, vb: x.vb, na: x.na, nb: x.nb, nappe: x.nappe, p }); }
  if (force.size) dire('prises déplacées :', [...force].join(' ; ')); for (const b of B.values()) b.j = juger(b);
  const X = new Map(), kk = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`), L = [...B.values()], lier = (b) => { for (const o of B.values()) if (o.id !== b.id) { const c = croise(b, o); if (c) X.set(kk(b.id, o.id), c); else X.delete(kk(b.id, o.id)); } }; L.forEach((a, i) => { for (let k = i + 1; k < L.length; k++) { const c = croise(a, L[k]); if (c) X.set(kk(a.id, L[k].id), c); } });
  const defauts = () => { const d = new Map(); for (const b of B.values()) { let s = 0; if (b.j.pmax > 0.0012) s += 1 + b.j.pmax / b.r; if (b.j.rm < 3.9) s += 1; s += Math.max(0, b.j.onde - 5) * 0.04; if (s) d.set(b.id, s); } for (const [k, c] of X) if (c.m > 0.0012) for (const i of k.split('|')) d.set(i, (d.get(i) || 0) + 1 + c.m * 50); return d; };
  const bilan = (tout) => { const pc = [...B.values()].filter((b) => b.j.pmax > 0.0012), cr = [...X].filter(([, c]) => c.m > 0.0012), pl = [...B.values()].filter((b) => b.j.rm < 3.9); dire(`${cr.length} croisements, ${pc.length} dans une pièce, ${pl.length} plis, ${[...B.values()].reduce((s, b) => s + b.j.L, 0).toFixed(0)} m`); if (tout) { for (const [k, c] of cr.sort((a, b) => b[1].m - a[1].m)) console.log('  croise', (c.m * 1000).toFixed(1), 'mm', k, c.ou.map((w) => w.toFixed(3)).join(' ')); for (const b of pc.sort((x, y) => y.j.pmax / y.r - x.j.pmax / x.r)) console.log('  pièce', (b.j.pmax * 1000).toFixed(1), 'mm', b.id, b.j.ou.map((w) => w.toFixed(3)).join(' ')); for (const b of pl) console.log('  pli', b.j.rm.toFixed(1), 'r', b.id); } };
  const ecrire = () => { const o = {}; for (const id of Object.keys(DATA.boyaux)) { const b = B.get(id), A = bout(b.a, b.r, b.va, b.na, true), Z = bout(b.b, b.r, b.vb, b.nb, true), p = b.p.map((x) => x.slice()); p[0] = A.p.toArray(); p[p.length - 1] = Z.p.toArray(); o[id] = { ou: b.ou, c: b.c, t: b.t, a: f4([...b.a.p, ...b.a.d]), b: f4([...b.b.p, ...b.b.d]), va: b.va, vb: b.vb, na: b.na, nb: b.nb, ...(b.nappe && { nappe: 1 }), p: f4(p.flat()) }; }
    writeFileSync(FICHIER, `// Écrit par calculer.mjs, repris par reprendre.mjs : bouts et points des boyaux, repère de la machine (m).\nexport const DATA = {\nrayons: ${JSON.stringify(RB)},\ncircuits: ${JSON.stringify(DATA.circuits)},\nnoeuds: ${JSON.stringify(DATA.noeuds)},\ntes: ${JSON.stringify(DATA.tes)},\nboyaux: {\n${Object.entries(o).map(([k, x]) => `${JSON.stringify(k)}: ${JSON.stringify(x)}`).join(',\n')}\n} };\n`); };
  bilan(args[0] === 'bilan'); if (args[0] === 'bilan') process.exit(0);
  const NO = +(process.env.OUVRIERS || 3), butoir = t0 + (+process.env.T || 8) * 60000, W = Array.from({ length: NO }, () => new Worker(new URL(import.meta.url), { workerData: { S, D, tete, rang, plein } })), nu = ({ j, n, ...b }) => { void j; void n; return b; }, vu = new Map(), encours = new Map(); let gagne = 0, der = Date.now();
  const motif = args.map((a) => new RegExp(a));
  await new Promise((ok) => {
    let finis = 0; const enAttente = W.map(() => new Map([...B].map(([k, b]) => [k, nu(b)])));
    const suivant = (w, i) => { const d = defauts(); let bid = null, bs = -1; for (const [id, s0] of motif.length ? [...B.keys()].filter((k) => motif.some((r) => r.test(k))).map((k) => [k, (d.get(k) || 0) + 0.1]) : [...d, ...[...force].map((k) => [k, 50])]) { if (B.get(id).nappe || [...encours.values()].includes(id)) continue; const n = vu.get(id) || 0; if (n > (motif.length ? 2 : 7)) continue; const s = (s0 + 1) / (1 + 2.5 * n) * (0.7 + 0.6 * Math.random()); if (s > bs) { bs = s; bid = id; } }
      if (!bid || Date.now() > butoir) { encours.delete(i); if (++finis === NO) ok(); return; } encours.set(i, bid); vu.set(bid, (vu.get(bid) || 0) + 1); w.postMessage({ maj: [...enAttente[i].values()], id: bid, essais: +(process.env.ESSAIS || 2) + 2 * vu.get(bid) }); enAttente[i].clear(); };
    W.forEach((w, i) => { w.on('error', (e) => { console.log(e); process.exit(1); }); w.on('message', (r) => { const a = B.get(r.id), prixDe = (b) => { let s = b.j.seul; for (const o of B.values()) if (o.id !== b.id) { const c = croise(b, o); if (c) s += prix(b, o, c); } return s; }; const b = nu(r.b); b.j = juger(b);
      if (prixDe(b) < prixDe(a) - 0.01) { B.set(r.id, b); lier(b); gagne++; force.delete(r.id); enAttente.forEach((e) => e.set(r.id, nu(b))); } if (Date.now() - der > 60000) { der = Date.now(); bilan(false); if (process.env.SUIVRE) ecrire(); } suivant(w, i); }); suivant(w, i); });
  });
  ecrire(); dire(`${gagne} boyaux repris`); bilan(true); process.exit(0);
}
void readFileSync;
