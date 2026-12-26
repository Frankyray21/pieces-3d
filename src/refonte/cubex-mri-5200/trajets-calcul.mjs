// Calcul des trajets de boyaux (hors ligne ; le navigateur ne lit que trajets.js).
//   node src/refonte/cubex-mri-5200/trajets-calcul.mjs [motif] : recalcule tous les boyaux, ou ceux dont l'identifiant contient le motif.
//   … --raidir [motif] : garde les trajets en place et ne fait que les assouplir (dernière étape).
//   Le boyau « piston » est attaché à l'air de forage : si celui-ci change, refaire « ^piston$ » seul, en dernier.
//   … --controle : n'écrit rien ; relève, sur les courbes dessinées, les boyaux qui coupent une pièce, s'y enfoncent ou se rentrent dedans.
// 1. machine sans boyaux, mais avec tous les raccords : champ de distance (cellules de 12,5 mm) ;
// 2. chemin le plus court de raccord à raccord, qui longe les tôles et les boyaux déjà posés (faisceaux) ;
// 3. corde : longueur fixe, courbure limitée, gravité, contact exact avec les triangles de la machine et entre boyaux ;
// 4. même corde, longueur rendue libre et sans poids : les ondulations courtes s'effacent, les courbes s'ouvrent.
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildProcedural } from '../../viewer/assembly.js';
import B from './index.js';
import { liste, bouts, trace, LIENS } from './boyaux.js';
import { TRAJETS } from './trajets.js';

const args = process.argv.slice(2), CONTROLE = args.includes('--controle'), RAIDIR = args[0] === '--raidir' && !!args.shift(), motif = args[0] ? new RegExp(args[0]) : /./, T0 = Date.now(), dit = (...a) => console.log(`${((Date.now() - T0) / 1000).toFixed(1)} s`, ...a);
const SOL = 0.02;
const m = buildProcedural(B, 'F04', { boyaux: 'raccords' }); m.root.updateMatrixWorld(true);
// ---- triangles de la machine (repère de la machine, sans le relevé SOL)
let nT = 0; const meshes = [];
m.root.traverse((o) => { if (!o.isMesh) return; const g = o.geometry; meshes.push(o); nT += ((g.index ? g.index.count : g.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1); });
const P = new Float32Array(nT * 9); { let q = 0; const v = new THREE.Vector3(), M = new THREE.Matrix4(); for (const o of meshes) { const g = o.geometry, p = g.attributes.position, ix = g.index, N = ix ? ix.count : p.count; for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) { if (o.isInstancedMesh) { o.getMatrixAt(k, M); M.premultiply(o.matrixWorld); } else M.copy(o.matrixWorld); for (let i = 0; i < N; i++) { v.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(M); P[q++] = v.x; P[q++] = v.y - SOL; P[q++] = v.z; } } } }
dit(nT, 'triangles');
// ---- champ de distance
const O = [-2.45, -0.05, -1.15], g = 0.0125, N = [420, 264, 188], NC = N[0] * N[1] * N[2];
const idx = (i, j, k) => i + N[0] * (j + N[1] * k), D = new Float32Array(NC).fill(1e6);
const marque = (x, y, z) => { const i = Math.floor((x - O[0]) / g), j = Math.floor((y - O[1]) / g), k = Math.floor((z - O[2]) / g); if (i >= 0 && j >= 0 && k >= 0 && i < N[0] && j < N[1] && k < N[2]) D[idx(i, j, k)] = 0; };
for (let t = 0; t < nT; t++) { const a = 9 * t, l1 = Math.hypot(P[a + 3] - P[a], P[a + 4] - P[a + 1], P[a + 5] - P[a + 2]), l2 = Math.hypot(P[a + 6] - P[a], P[a + 7] - P[a + 1], P[a + 8] - P[a + 2]), l3 = Math.hypot(P[a + 6] - P[a + 3], P[a + 7] - P[a + 4], P[a + 8] - P[a + 5]), n = Math.max(1, Math.ceil(Math.max(l1, l2, l3) / (g * 0.7))); for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) { const u = i / n, v = j / n, w = 1 - u - v; marque(P[a] * w + P[a + 3] * u + P[a + 6] * v, P[a + 1] * w + P[a + 4] * u + P[a + 7] * v, P[a + 2] * w + P[a + 5] * u + P[a + 8] * v); } }
{ // transformée de distance exacte (Felzenszwalb), axe par axe
  const nm = Math.max(...N), f = new Float64Array(nm), v = new Int32Array(nm), z = new Float64Array(nm + 1);
  const passe = (n, base, pas) => { for (let q = 0; q < n; q++) f[q] = D[base + q * pas]; let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20; for (let q = 1; q < n; q++) { let s; do { const r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; } k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = v[k]; D[base + q * pas] = (q - r) * (q - r) + f[r]; } };
  for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) passe(N[0], idx(0, j, k), 1);
  for (let k = 0; k < N[2]; k++) for (let i = 0; i < N[0]; i++) passe(N[1], idx(i, 0, k), N[0]);
  for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) passe(N[2], idx(i, j, 0), N[0] * N[1]);
  for (let i = 0; i < NC; i++) D[i] = Math.sqrt(D[i]) * g;
}
const champ = (x, y, z) => { const i = Math.floor((x - O[0]) / g), j = Math.floor((y - O[1]) / g), k = Math.floor((z - O[2]) / g); return i < 0 || j < 0 || k < 0 || i >= N[0] || j >= N[1] || k >= N[2] ? 0.3 : D[idx(i, j, k)]; };
dit('champ de distance');
if (process.env.COUPE) { for (const q of process.env.COUPE.split('|')) { const [axe, val, a0, a1, b0, b1] = q.split(',').map((v, i) => (i ? +v : v)), [u, w] = axe === 'y' ? [0, 2] : axe === 'x' ? [2, 1] : [0, 1]; console.log(q); for (let b = b1; b >= b0; b -= g) { let l = ''; for (let a = a0; a <= a1; a += g) { const p = [0, 0, 0]; p[axe === 'y' ? 1 : axe === 'x' ? 0 : 2] = val; p[u] = a; p[w] = b; const d = champ(...p); l += d < g ? '#' : d < 0.02 ? '+' : d < 0.04 ? '.' : ' '; } console.log(b.toFixed(3).padStart(7), l); } } process.exit(0); }   // vérification : tranche du champ, « axe,valeur,a0,a1,b0,b1 »
// ---- triangles rangés par cellules de 30 mm
const h = 0.03, H = [Math.ceil((N[0] * g) / h), Math.ceil((N[1] * g) / h), Math.ceil((N[2] * g) / h)], hid = (i, j, k) => i + H[0] * (j + H[1] * k), tete = new Uint32Array(H[0] * H[1] * H[2] + 1);
const boiteT = (t, f) => { const a = 9 * t, lo = [], hi = []; for (let c = 0; c < 3; c++) { lo.push(Math.max(0, Math.floor((Math.min(P[a + c], P[a + 3 + c], P[a + 6 + c]) - O[c] - 0.001) / h))); hi.push(Math.min(H[c] - 1, Math.floor((Math.max(P[a + c], P[a + 3 + c], P[a + 6 + c]) - O[c] + 0.001) / h))); } for (let k = lo[2]; k <= hi[2]; k++) for (let j = lo[1]; j <= hi[1]; j++) for (let i = lo[0]; i <= hi[0]; i++) f(hid(i, j, k)); };
for (let t = 0; t < nT; t++) boiteT(t, (c) => tete[c + 1]++);
for (let i = 0; i < tete.length - 1; i++) tete[i + 1] += tete[i];
const rangT = new Uint32Array(tete[tete.length - 1]), cur = tete.slice(); for (let t = 0; t < nT; t++) boiteT(t, (c) => { rangT[cur[c]++] = t; });
dit('triangles rangés', rangT.length);
/** Point le plus proche du triangle t (Ericson) ; rend la distance, résultat dans C. */
const C = [0, 0, 0];
function proche(t, x, y, z) {
  const a = 9 * t, ax = P[a], ay = P[a + 1], az = P[a + 2], abx = P[a + 3] - ax, aby = P[a + 4] - ay, abz = P[a + 5] - az, acx = P[a + 6] - ax, acy = P[a + 7] - ay, acz = P[a + 8] - az, px = x - ax, py = y - ay, pz = z - az;
  const d1 = abx * px + aby * py + abz * pz, d2 = acx * px + acy * py + acz * pz; let u = 0, v = 0;
  if (d1 <= 0 && d2 <= 0) { u = v = 0; } else {
    const bx = px - abx, by = py - aby, bz = pz - abz, d3 = abx * bx + aby * by + abz * bz, d4 = acx * bx + acy * by + acz * bz;
    if (d3 >= 0 && d4 <= d3) { u = 1; } else {
      const vc = d1 * d4 - d3 * d2;
      if (vc <= 0 && d1 >= 0 && d3 <= 0) { u = d1 / (d1 - d3 || 1e-12); } else {
        const cx = px - acx, cy = py - acy, cz = pz - acz, d5 = abx * cx + aby * cy + abz * cz, d6 = acx * cx + acy * cy + acz * cz;
        if (d6 >= 0 && d5 <= d6) { v = 1; } else {
          const vb = d5 * d2 - d1 * d6;
          if (vb <= 0 && d2 >= 0 && d6 <= 0) { v = d2 / (d2 - d6 || 1e-12); } else {
            const va = d3 * d6 - d5 * d4;
            if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { v = (d4 - d3) / (d4 - d3 + d5 - d6 || 1e-12); u = 1 - v; } else { const q = 1 / (va + vb + vc || 1e-18); u = vb * q; v = vc * q; }
          }
        }
      }
    }
  }
  C[0] = ax + abx * u + acx * v; C[1] = ay + aby * u + acy * v; C[2] = az + abz * u + acz * v;
  return Math.hypot(x - C[0], y - C[1], z - C[2]);
}
const vuT = new Uint32Array(nT); let tampon = 0;
/** Triangles à moins de R du point. */
function voisins(x, y, z, R) {
  if (champ(x, y, z) > R + 0.022) return null;
  const l = [], lo = [], hi = [], q = [x, y, z]; tampon++;
  for (let c = 0; c < 3; c++) { lo.push(Math.max(0, Math.floor((q[c] - R - O[c]) / h))); hi.push(Math.min(H[c] - 1, Math.floor((q[c] + R - O[c]) / h))); }
  for (let k = lo[2]; k <= hi[2]; k++) for (let j = lo[1]; j <= hi[1]; j++) for (let i = lo[0]; i <= hi[0]; i++) { const c = hid(i, j, k); for (let e = tete[c]; e < tete[c + 1]; e++) { const t = rangT[e]; if (vuT[t] === tampon) continue; vuT[t] = tampon; if (proche(t, x, y, z) < R) l.push(t); } }
  return l;
}
/** Le segment AB traverse-t-il un des triangles ? */
function coupe(ax, ay, az, bx, by, bz, tri) {
  const dx = bx - ax, dy = by - ay, dz = bz - az; if (dx * dx + dy * dy + dz * dz < 1e-14) return false;
  for (const t of tri) {
    const a = 9 * t, e1x = P[a + 3] - P[a], e1y = P[a + 4] - P[a + 1], e1z = P[a + 5] - P[a + 2], e2x = P[a + 6] - P[a], e2y = P[a + 7] - P[a + 1], e2z = P[a + 8] - P[a + 2];
    const hx = dy * e2z - dz * e2y, hy = dz * e2x - dx * e2z, hz = dx * e2y - dy * e2x, det = e1x * hx + e1y * hy + e1z * hz; if (Math.abs(det) < 1e-16) continue;
    const f = 1 / det, sx = ax - P[a], sy = ay - P[a + 1], sz = az - P[a + 2], u = f * (sx * hx + sy * hy + sz * hz); if (u < 0 || u > 1) continue;
    const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = f * (dx * qx + dy * qy + dz * qz); if (v < 0 || u + v > 1) continue;
    const w = f * (e2x * qx + e2y * qy + e2z * qz); if (w >= 0 && w <= 1) return true;
  }
  return false;
}
/** Écarte le point p (tableau, décalage o) des triangles à la distance R ; rend l'enfoncement trouvé. */
function ecarter(p, o, R, tri) {
  if (!tri || !tri.length) return 0;
  let x = p[o], y = p[o + 1], z = p[o + 2], pire = 0;
  for (let tour = 0; tour < 2; tour++) {
    let dm = R, cx = 0, cy = 0, cz = 0;
    for (const t of tri) { const d = proche(t, x, y, z); if (d < dm) { dm = d; cx = C[0]; cy = C[1]; cz = C[2]; } }
    if (dm >= R || dm < 1e-6) break;
    if (tour === 0) pire = R - dm;
    const s = (R - dm) / dm; x += (x - cx) * s; y += (y - cy) * s; z += (z - cz) * s;
  }
  p[o] = x; p[o + 1] = y; p[o + 2] = z; return pire;
}
// ---- chemin le plus court sur une grille de 25 mm
const G2 = 2 * g, NA = [N[0] >> 1, N[1] >> 1, N[2] >> 1], NG = NA[0] * NA[1] * NA[2], ia = (i, j, k) => i + NA[0] * (j + NA[1] * k);
const centre = (i, a) => O[a] + (i + 0.5) * G2, cel = (p) => p.map((v, a) => Math.max(0, Math.min(NA[a] - 1, Math.floor((v - O[a]) / G2))));
const libre = new Float32Array(NG); for (let k = 0; k < NA[2]; k++) for (let j = 0; j < NA[1]; j++) for (let i = 0; i < NA[0]; i++) libre[ia(i, j, k)] = champ(centre(i, 0), centre(j, 1), centre(k, 2));
const occ = new Float32Array(NG).fill(9);   // distance au boyau posé le plus proche, moins son rayon
const VO = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) if (a || b || c) VO.push([a, b, c, Math.hypot(a, b, c) * G2]);
const interdit = [ // zones où un boyau ne passe pas : chenilles, volant et courroies, au-dessus du toit
  [-2.0, 1.35, 0, 0.66, 0.3, 1.05], [-2.0, 1.35, 0, 0.66, -1.05, -0.62], [-0.98, 0.34, 0.85, 1.62, -0.87, -0.69], [-1.75, 0.55, 1.6, 3.2, -0.6, 0.6], [-0.24, 0.42, 1.2, 1.6, -0.46, 0.33, 2], [-1.33, -0.39, 0.7, 0.856, -0.2, 0.32, 3]];
const gC = new Float32Array(NG), de = new Int32Array(NG), vu = new Uint8Array(NG), barre0 = new Uint8Array(NG);
for (let k = 0; k < NA[2]; k++) for (let j = 0; j < NA[1]; j++) for (let i = 0; i < NA[0]; i++) { const X = centre(i, 0), Y = centre(j, 1), Z = centre(k, 2); for (const e of interdit) if (X > e[0] && X < e[1] && Y > e[2] && Y < e[3] && Z > e[4] && Z < e[5]) { barre0[ia(i, j, k)] = e[6] || 1; break; } }
/** Case de départ : la plus dégagée autour du point (un raccord occupe parfois le centre de la case). */
const celLibre = (p, r) => { const c = cel(p); let m = -1, q = c; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const x = c[0] + i, y = c[1] + j, z = c[2] + k; if (x < 1 || y < 1 || z < 1 || x > NA[0] - 2 || y > NA[1] - 2 || z > NA[2] - 2) continue; const n = Math.min(libre[ia(x, y, z)], r + 0.012) - 0.25 * Math.hypot(centre(x, 0) - p[0], centre(y, 1) - p[1], centre(z, 2) - p[2]); if (n > m) { m = n; q = [x, y, z]; } } return q; };
const tasN = new Int32Array(8e6), tasF = new Float32Array(8e6), dV = VO.map(([a, b, c]) => a + NA[0] * (b + NA[1] * c));
const deN = Array.from({ length: 8 }, () => new Int32Array(NG)), murs = new Set();   // murs : pas de grille qui coupent une tôle
/** Chemin de a à b en passant par des portes (boîtes [x0, x1, y0, y1, z0, z1]) : chaque boyau y prend la place la moins chère. */
function chemin(a, b, r, o = {}) {
  for (let essai = 0; essai < 14; essai++) {
    const p = cherche(a, b, r, o); if (!p) return null; let mal = 0;
    for (let i = 1; i < p.length; i++) { const u = p[i - 1], v = p[i], m0 = [0, 1, 2].map((k) => (u[k] + v[k]) / 2); if (champ(...m0) > 0.045) continue; const l = voisins(...m0, 0.03); if (l?.length && coupe(...u, ...v, l)) { murs.add(ia(...cel(u)) * 100000000 + ia(...cel(v))); murs.add(ia(...cel(v)) * 100000000 + ia(...cel(u))); mal++; } }
    if (!mal || essai === 13) return p;
  }
}
function cherche(a, b, r, o) {
  const portes = o.portes || [], ca = celLibre(a, r), cb = celLibre(b, r), mini = r + (o.jeu ?? 0.004), pr = (0.05 + r) / G2, marge = Math.round((o.large ?? 0.4) / G2);
  let sources = [[ia(...ca), 0]];
  const cellules = (q) => { const l = [], lo = cel([q[0], q[2], q[4]]), hi = cel([q[1], q[3], q[5]]); for (let k = lo[2]; k <= hi[2]; k++) for (let j = lo[1]; j <= hi[1]; j++) for (let i = lo[0]; i <= hi[0]; i++) if (libre[ia(i, j, k)] >= mini) l.push(ia(i, j, k)); return l; };
  const tous = [ca, cb, ...portes.flatMap((q) => [cel([q[0], q[2], q[4]]), cel([q[1], q[3], q[5]])])], l0 = [0, 1, 2].map((v) => Math.max(1, Math.min(...tous.map((q) => q[v])) - marge)), l1 = [0, 1, 2].map((v) => Math.min(NA[v] - 2, Math.max(...tous.map((q) => q[v])) + marge));
  for (let et = 0; et <= portes.length; et++) {
    const de = deN[et], but = et < portes.length ? new Set(cellules(portes[et])) : new Set([ia(...cb)]), bo = et < portes.length ? [cel([portes[et][0], portes[et][2], portes[et][4]]), cel([portes[et][1], portes[et][3], portes[et][5]])] : [cb, cb]; if (!but.size) return null;
    gC.fill(1e9); vu.fill(0); let L = 0, reste = but.size, borne = 1e9;
    const push = (n, c) => { let i = L++; while (i) { const p = (i - 1) >> 1; if (tasF[p] <= c) break; tasN[i] = tasN[p]; tasF[i] = tasF[p]; i = p; } tasN[i] = n; tasF[i] = c; };
    const pop = () => { const n = tasN[0]; L--; if (L) { const x = tasN[L], c = tasF[L]; let i = 0; for (;;) { let q = 2 * i + 1; if (q >= L) break; if (q + 1 < L && tasF[q + 1] < tasF[q]) q++; if (tasF[q] >= c) break; tasN[i] = tasN[q]; tasF[i] = tasF[q]; i = q; } tasN[i] = x; tasF[i] = c; } return n; };
    const ec = (i, u) => Math.max(bo[0][u] - i, 0, i - bo[1][u]), hh = (i, j, k) => 0.8 * G2 * Math.hypot(ec(i, 0), ec(j, 1), ec(k, 2));
    for (const [n, c] of sources) { gC[n] = c; de[n] = -1; push(n, c + hh(n % NA[0], Math.floor(n / NA[0]) % NA[1], Math.floor(n / (NA[0] * NA[1])))); }
    while (L) {
      const n = pop(); if (vu[n]) continue; vu[n] = 1; if (gC[n] > borne) break; if (but.has(n)) { if (et === portes.length) break; if (borne > 1e8) borne = gC[n] + 0.25; if (!--reste) break; }
      const i = n % NA[0], j = Math.floor(n / NA[0]) % NA[1], k = Math.floor(n / (NA[0] * NA[1])), g0 = gC[n];
      if (i < l0[0] || j < l0[1] || k < l0[2] || i > l1[0] || j > l1[1] || k > l1[2]) continue;
      for (let v = 0; v < 26; v++) {
        const q = n + dV[v]; if (vu[q]) continue; const d = libre[q]; if (d < r * 0.45 || (murs.size && d < 0.05 && murs.has(n * 100000000 + q))) continue;
        const V = VO[v], x = i + V[0], y = j + V[1], z = k + V[2];
        if (d < mini || barre0[q] === 1 || (barre0[q] === 2 && !o.dessus) || (barre0[q] === 3 && !o.sous)) { const da2 = Math.hypot(x - ca[0], y - ca[1], z - ca[2]), db2 = Math.hypot(x - cb[0], y - cb[1], z - cb[2]); if (Math.min(da2, db2) > pr) continue; }
        if (d < 0.05) { const mi = champ(centre(i, 0) + V[0] * g, centre(j, 1) + V[1] * g, centre(k, 2) + V[2] * g); if (mi < Math.min(d, r) * 0.8 || mi < g) continue; }
        let w = d < r + 0.012 ? 1.35 : d < r + 0.05 ? 1 : d < r + 0.12 ? 1.25 : 1.7;            // longe les tôles
        const e = occ[q]; if (e < r) w *= 3; else if (e < r + 0.035) w *= 0.5;                     // faisceaux
        const c = g0 + V[3] * w; if (c < gC[q]) { gC[q] = c; de[q] = n; push(q, c + hh(x, y, z)); }
      }
    }
    sources = [...but].filter((n) => vu[n] && gC[n] < 1e8).map((n) => [n, gC[n]]); if (!sources.length) return null;
  }
  const pts = []; let n = sources[0][0]; for (let et = portes.length; et >= 0; et--) { while (deN[et][n] >= 0) { pts.push(n); n = deN[et][n]; } } pts.push(n);
  return pts.reverse().map((n) => [centre(n % NA[0], 0), centre(Math.floor(n / NA[0]) % NA[1], 1), centre(Math.floor(n / (NA[0] * NA[1])), 2)]);
}
const poserOcc = (pts, r) => { for (const p of pts) { const c = cel(p), R = 4; for (let k = -R; k <= R; k++) for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const x = c[0] + i, y = c[1] + j, z = c[2] + k; if (x < 0 || y < 0 || z < 0 || x >= NA[0] || y >= NA[1] || z >= NA[2]) continue; const d = Math.hypot(centre(x, 0) - p[0], centre(y, 1) - p[1], centre(z, 2) - p[2]) - r, q = ia(x, y, z); if (d < occ[q]) occ[q] = d; } } };

// ---- boyaux
const L = liste(), cordes = [], perdus = []; for (const b of L) if (b.arche || b.crosse) trace(b);
const vers = (p, d, k) => [p.x + d.x * k, p.y + d.y * k, p.z + d.z * k];
/** Points à pas constant sur la ligne brisée, légèrement adoucie. */
const echL = (pts, pas) => {
  let q = pts.map((p) => [...p]); q = q.filter((p, i) => !i || Math.hypot(...p.map((v, k) => v - q[i - 1][k])) > 1e-5);
  const s = [0]; for (let i = 1; i < q.length; i++) s.push(s[i - 1] + Math.hypot(...q[i].map((v, k) => v - q[i - 1][k])));
  const n = Math.max(8, Math.round(s.at(-1) / pas)), l = []; let j = 1; for (let i = 0; i <= n; i++) { const t = (s.at(-1) * i) / n; while (j < s.length - 1 && s[j] < t) j++; const f = (t - s[j - 1]) / (s[j] - s[j - 1] || 1); l.push(q[j].map((v, k) => q[j - 1][k] + (v - q[j - 1][k]) * f)); } return l;
};
const ech = (pts, pas) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), n = Math.max(8, Math.round(c.getLength() / pas)); c.arcLengthDivisions = 400; return c.getSpacedPoints(n).map((v) => [v.x, v.y, v.z]); };
if (CONTROLE) {
  const F = (v) => v.map((x) => x.toFixed(2)).join(','), T = L.map((b) => { const c = new THREE.CatmullRomCurve3(trace(b).map((v) => new THREE.Vector3(...v)), false, 'centripetal'); c.arcLengthDivisions = 1200; return { b, q: c.getSpacedPoints(Math.round(c.getLength() / (0.6 * b.r))).map((v) => [v.x, v.y, v.z]) }; });
  let nT = 0, nP = 0; const serre = [];
  for (const { b, q } of T) { const r = b.r, tv = []; let enf = 0, oe = null, rc = 1e9, or = null;
    for (let i = 10; i < q.length - 11; i++) { const l = voisins(...q[i], r + 0.02); if (l?.length) { if (coupe(...q[i], ...q[i + 1], l)) tv.push(q[i]); const e = ecarter([...q[i]], 0, r, l); if (e > enf) { enf = e; oe = q[i]; } } }
    for (let i = 4; i < q.length - 4; i++) { const d = (u, v) => Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]), l1 = d(q[i - 4], q[i]), l2 = d(q[i], q[i + 4]), l3 = d(q[i - 4], q[i + 4]), s = (l1 + l2 + l3) / 2, A = Math.sqrt(Math.max(0, s * (s - l1) * (s - l2) * (s - l3))), R = A > 1e-10 ? (l1 * l2 * l3) / (4 * A) / r : 1e9; if (R < rc) { rc = R; or = q[i]; } }
    serre.push(rc); if (tv.length) nT++; if (tv.length || enf > 0.3 * r || rc < 6) console.log(tv.length ? '✕' : ' ', b.id.padEnd(14), `r ${(r * 1000).toFixed(1)}`, tv.length ? ` TRAVERSE en ${F(tv[0])}` : '', enf > 0.3 * r ? ` enfoncé de ${(enf * 1000).toFixed(1)} mm en ${F(oe)}` : '', rc < 6 ? ` courbe ${rc.toFixed(1)} r en ${F(or)}` : ''); }
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) { const A = T[i], C = T[j], R = A.b.r + C.b.r; let m = 1e9, o = null; for (let u = 9; u < A.q.length - 9; u += 2) for (let v = 9; v < C.q.length - 9; v += 2) { const x = A.q[u], y = C.q[v]; if (Math.abs(x[0] - y[0]) > R || Math.abs(x[1] - y[1]) > R) continue; const d = Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); if (d < m) { m = d; o = x; } } if (m < 0.72 * R) { nP++; console.log('✕', A.b.id, 'dans', C.b.id, `de ${((R - m) * 1000).toFixed(1)} mm en ${F(o)}`); } }
  dit(T.length, 'boyaux ;', nT, 'traversent ;', nP, 'paires se rentrent dedans ; courbe d’au moins 8 rayons :', serre.filter((x) => x >= 8).length, '; de 6 à 8 :', serre.filter((x) => x >= 6 && x < 8).length, '; moins de 6 :', serre.filter((x) => x < 6).length); process.exit(0);
}
/** Points d'un trajet en place, gardés tels quels, avec des points de la même courbe entre eux. */
const entre = (pts, pas) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), N = pts.length - 1, l = []; for (let i = 0; i < N; i++) { const k = Math.max(1, Math.round(Math.hypot(...pts[i].map((v, j) => v - pts[i + 1][j])) / pas)); for (let j = 0; j < k; j++) l.push(c.getPoint((i + j / k) / N).toArray()); } l.push([...pts[N]]); return l; };
// d'abord les boyaux gardés (déjà calculés), puis les autres, du plus gros au plus petit dans l'ordre de la liste
const aFaire = [], gardes = [];
for (const b of L) (b.points ? gardes : motif.test(b.id) || !TRAJETS[b.id] ? aFaire : gardes).push(b);
aFaire.sort((a, b) => !!b.nappe - !!a.nappe);   // les faisceaux ordonnés d'abord : les autres les longent
for (const b of gardes) { const e = bouts(b), pts = trace(b), p = ech(pts, Math.max(0.018, 1.7 * b.r)); poserOcc(p, b.r); cordes.push({ b, e, fixe: true, p: Float64Array.from(p.flat()), n: p.length }); }
/** Ligne attachée le long de deux gros boyaux qui se suivent (b.suit) : décalage transporté sans torsion depuis leur jonction. */
function lelong(b) {
  const [t1, t2] = b.suit.map((id) => { const o = L.find((x) => x.id === id); return { o, q: echL(trace(o), 0.03) }; });
  const suivre = (q, o) => { let n = [0, 0, -1]; const s = []; for (let i = 0; i < q.length; i++) { const a = q[Math.max(0, i - 1)], z = q[Math.min(q.length - 1, i + 1)], t = z.map((v, k) => v - a[k]), l = Math.hypot(...t) || 1, u = t.map((v) => v / l), d = n[0] * u[0] + n[1] * u[1] + n[2] * u[2]; n = n.map((v, k) => v - d * u[k]); const m = Math.hypot(...n); n = n.map((v) => v / m); const bout = Math.max(0, 1 - i / 6), e = o.r + b.r + 0.001 + 0.011 * bout; s.push(q[i].map((v, k) => v + n[k] * e)); } return s; };
  const l1 = suivre([...t1.q].reverse(), t1.o).reverse(), l2 = suivre(t2.q, t2.o); return [...l1.slice(7), ...l2.slice(0, -8)];
}
for (const b of aFaire) {
  if (b.nappe && !RAIDIR) { const p = b.nappe.map((v) => [...v]), e = bouts(b), q = echL([vers(e.a.p, e.a.d, 0), ...p, vers(e.b.p, e.b.d, 0)], Math.max(0.018, 1.7 * b.r)); poserOcc(q, b.r); cordes.push({ b, e, fixe: false, p: Float64Array.from(q.flat()), n: q.length, ok: true }); continue; }   // faisceau ordonné (nappes.js)
  if (RAIDIR && TRAJETS[b.id]) {
    const e = bouts(b), pas = Math.max(0.018, 1.7 * b.r); let p = entre(trace(b), pas), ok = true;
    for (let essai = 0; essai < 5; essai++) { // un tronçon qui coupe une tôle est repris par le calcul de chemin
      let i0 = -1, i1 = -1; for (let i = 3; i < p.length - 5; i++) { const l = voisins(...p[i], 0.04); if (l?.length && coupe(...p[i], ...p[i + 1], l)) { if (i0 < 0) i0 = i; if (i - i0 < 24) i1 = i; } }
      if (i0 < 0) break; const a = Math.max(3, i0 - 8 - 3 * essai), z = Math.min(p.length - 4, i1 + 9 + 3 * essai), c = chemin(p[a], p[z], b.r, { large: 0.3 }); dit(b.id, 'repris de', p[a].map((v) => v.toFixed(2)).join(','), 'à', p[z].map((v) => v.toFixed(2)).join(','), c ? '' : 'SANS PASSAGE'); if (!c) { ok = false; continue; }
      ok = true; p = echL([...p.slice(0, a + 1), ...c.slice(1, -1), ...p.slice(z)], pas);
    }
    cordes.push({ b, e, fixe: false, p: Float64Array.from(p.flat()), n: p.length, ok, attache: b.suit ? lelong(b) : null }); continue;
  }
  const e = bouts(b), ka = (b.droitA ?? 5.6) * b.r, kb = (b.droitB ?? 5.6) * b.r, A1 = vers(e.a.p, e.a.d, ka), B1 = vers(e.b.p, e.b.d, kb), pas = [A1, ...(b.via || []), B1], pts = [vers(e.a.p, e.a.d, 0)]; let ok = true;
  for (let i = 0; i < pas.length - 1; i++) { const c = chemin(pas[i], pas[i + 1], b.r, b); if (!c) { ok = false; const di = (q) => `${q.map((v) => v.toFixed(3)).join(',')} jeu ${(libre[ia(...cel(q))] * 1000).toFixed(0)}`; dit(b.id, 'de', di(pas[i]), 'à', di(pas[i + 1])); perdus.push(`${b.id} (étape ${i + 1})`); pts.push(pas[i], pas[i + 1]); continue; } if (!i) pts.push(A1); pts.push(...c.slice(i ? 1 : 2, i === pas.length - 2 ? -2 : undefined)); }
  pts.push(B1, vers(e.b.p, e.b.d, 0)); let attache = null;
  if (b.suit) { attache = lelong(b); const u = chemin(A1, attache[0], b.r, b), v = chemin(attache.at(-1), B1, b.r, { large: 0.4 }); if (!u || !v) { ok = false; perdus.push(b.id); } pts.splice(0, pts.length, vers(e.a.p, e.a.d, 0), A1, ...(u || []).slice(2, -2), ...attache, ...(v || []).slice(2, -2), B1, vers(e.b.p, e.b.d, 0)); }
  if (process.env.VOIR && new RegExp(process.env.VOIR).test(b.id)) console.log(b.id, 'étapes', pas.map((q) => q.map((v) => v.toFixed(2)).join(',')).join(' | '), '\n   ', pts.map((q) => q.map((v) => v.toFixed(2)).join(',')).join('  '));
  if (process.env.DIRE) dit(b.id, ok ? '' : 'SANS PASSAGE');
  const p = echL(pts, Math.max(0.018, 1.7 * b.r)); poserOcc(p, b.r); p.forEach((v, i) => { if (i > 3 && i < p.length - 4) for (let k = 0; k < 3; k++) v[k] += 0.0012 * Math.sin(12.9 * cordes.length + 7.3 * k); });
  cordes.push({ b, e, fixe: false, p: Float64Array.from(p.flat()), n: p.length, ok, attache });
}
if (process.env.VOIR) process.exit(0);
dit(aFaire.length, 'chemins,', perdus.length, 'sans passage', perdus.join(' ; '));
// ---- corde : contraintes de position
for (const c of cordes) if (!c.fixe) {
  const { p, n, b, e } = c, r = b.r; let l = 0; for (let i = 1; i < n; i++) l += Math.hypot(p[3 * i] - p[3 * i - 3], p[3 * i + 1] - p[3 * i - 2], p[3 * i + 2] - p[3 * i - 1]);
  c.seg = l / (n - 1); c.tenu = new Uint8Array(n); const k = (c.k0 = Math.max(1, Math.round((3.5 * r) / c.seg)));
  for (let i = 0; i <= k; i++) { for (const [j, q] of [[i, e.a], [n - 1 - i, e.b]]) { c.tenu[j] = 1; const v = vers(q.p, q.d, i * c.seg); p.set(v, 3 * j); } }
  if (c.attache) for (let i = 0; i < n; i++) if (c.attache.some((q, m) => m > 2 && m < c.attache.length - 3 && Math.hypot(q[0] - p[3 * i], q[1] - p[3 * i + 1], q[2] - p[3 * i + 2]) < 0.017)) c.tenu[i] = 1;
}
const cle = (i, j, k) => i + 400 * (j + 400 * k), hc = 0.06;
function entreBoyaux(cs, force) {
  const cases = new Map(); cs.forEach((c, ci) => { for (let i = 0; i < c.n; i++) { const q = cle(Math.floor((c.p[3 * i] + 3) / hc), Math.floor((c.p[3 * i + 1] + 1) / hc), Math.floor((c.p[3 * i + 2] + 2) / hc)); let l = cases.get(q); if (!l) cases.set(q, (l = [])); l.push(ci, i); } });
  cs.forEach((c, ci) => { if (c.fixe) return; for (let i = 0; i < c.n; i++) { const x = Math.floor((c.p[3 * i] + 3) / hc), y = Math.floor((c.p[3 * i + 1] + 1) / hc), z = Math.floor((c.p[3 * i + 2] + 2) / hc); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let d = -1; d <= 1; d++) { const l = cases.get(cle(x + a, y + b, z + d)); if (!l) continue; for (let q = 0; q < l.length; q += 2) { const cj = l[q], j = l[q + 1], o = cs[cj]; if (cj < ci && !o.fixe) continue; if (cj === ci && Math.abs(i - j) * c.seg < 5 * c.b.r) continue; if (cj === ci && j < i) continue;
    let dx = c.p[3 * i] - o.p[3 * j], dy = c.p[3 * i + 1] - o.p[3 * j + 1], dz = c.p[3 * i + 2] - o.p[3 * j + 2], s1 = 0; if (j + 1 < o.n) { const ex = o.p[3 * j + 3] - o.p[3 * j], ey = o.p[3 * j + 4] - o.p[3 * j + 1], ez = o.p[3 * j + 5] - o.p[3 * j + 2]; s1 = Math.max(0, Math.min(1, (dx * ex + dy * ey + dz * ez) / (ex * ex + ey * ey + ez * ez || 1e-12))); dx -= s1 * ex; dy -= s1 * ey; dz -= s1 * ez; }   // point le plus proche du chaînon j
    const R = (c.b.r + o.b.r) * 1.07, l2 = dx * dx + dy * dy + dz * dz; if (l2 >= R * R || l2 < 1e-12) continue; const li = Math.sqrt(l2), f1 = c.tenu?.[i] ? 0 : 1, f2 = o.fixe || o.tenu?.[j] ? 0 : 1; if (!f1 && !f2) continue; const s = (force * (R - li)) / li / (f1 + f2); if (f1) { c.p[3 * i] += dx * s; c.p[3 * i + 1] += dy * s; c.p[3 * i + 2] += dz * s; } if (f2) for (const [jj, u] of [[j, 1 - s1], [j + 1, s1]]) { if (!u || o.tenu?.[jj]) continue; o.p[3 * jj] -= dx * s * u; o.p[3 * jj + 1] -= dy * s * u; o.p[3 * jj + 2] -= dz * s * u; } } } } });
}
const actifs = cordes.filter((c) => !c.fixe), TOURS = 320, LIBRE = 110, FIN = 70, RAIDE = +(process.env.RAIDE ?? 160);
/** Rayon de courbure (en rayons de boyau) au nœud i, mesuré sur deux chaînons de chaque côté. */
function rayon(p, i, r) { const q = (k) => [p[3 * k], p[3 * k + 1], p[3 * k + 2]], a = q(i - 2), m0 = q(i), z = q(i + 2), l1 = Math.hypot(...a.map((v, k) => m0[k] - v)), l2 = Math.hypot(...z.map((v, k) => m0[k] - v)), l3 = Math.hypot(...z.map((v, k) => a[k] - v)), s = (l1 + l2 + l3) / 2, A = Math.sqrt(Math.max(0, s * (s - l1) * (s - l2) * (s - l3))); return A > 1e-9 ? (l1 * l2 * l3) / (4 * A) / r : 1e9; }
const longueur = (c) => { let l = 0; for (let i = 1; i < c.n; i++) l += Math.hypot(c.p[3 * i] - c.p[3 * i - 3], c.p[3 * i + 1] - c.p[3 * i - 2], c.p[3 * i + 2] - c.p[3 * i - 1]); return l; };
/** Liens : près de chaque point de lien, les boyaux qui passent se resserrent en faisceau (ruban des photos). */
function lier() { for (const l of LIENS) { const g = []; for (const c of cordes) { let dm = l.R, i0 = -1; for (let i = 3; i < c.n - 3; i++) { const d = Math.hypot(c.p[3 * i] - l.p[0], c.p[3 * i + 1] - l.p[1], c.p[3 * i + 2] - l.p[2]); if (d < dm) { dm = d; i0 = i; } } if (i0 >= 0 && (!l.sauf || !l.sauf.test(c.b.id)) && (!l.seul || l.seul.test(c.b.id))) g.push([c, i0]); } if (g.length < 2) continue; const m = [0, 1, 2].map((k) => g.reduce((s, [c, i]) => s + c.p[3 * i + k], 0) / g.length); for (const [c, i] of g) if (!c.fixe) for (let e = -2; e <= 2; e++) { const j = i + e; if (c.tenu[j] || j < 0 || j >= c.n) continue; const f = 0.05 * (1 - Math.abs(e) / 3), tx = c.p[3 * i + 3] - c.p[3 * i - 3], ty = c.p[3 * i + 4] - c.p[3 * i - 2], tz = c.p[3 * i + 5] - c.p[3 * i - 1], tl = Math.hypot(tx, ty, tz) || 1, v = [m[0] - c.p[3 * i], m[1] - c.p[3 * i + 1], m[2] - c.p[3 * i + 2]], al = (v[0] * tx + v[1] * ty + v[2] * tz) / tl / tl; c.p[3 * j] += f * (v[0] - al * tx); c.p[3 * j + 1] += f * (v[1] - al * ty); c.p[3 * j + 2] += f * (v[2] - al * tz); } } }
for (let t = RAIDIR ? TOURS : 0; t < TOURS + RAIDE; t++) {
  const raide = t >= TOURS, fin = t > TOURS - FIN, debut = t < LIBRE;   // raide : longueur rendue libre, les ondulations courtes s'effacent
  for (const c of actifs) {
    if (t === LIBRE) c.L0 = (longueur(c) * (c.b.mou ?? 1.015)) / (c.n - 1);
    if (raide) { c.L0 = longueur(c) / (c.n - 1); c.Lr ??= c.L0 * 1.01; }   // un boyau peut raccourcir, pas s'allonger
    const { p, n, tenu, b } = c, r = b.r, seg = c.seg, courbe = b.courbe ?? 9.5, lib = debut ? seg * 0.97 : c.L0;
    if (t % 6 === 0 || !c.tri) { c.sain ??= Float64Array.from(p); c.tri = []; for (let i = 0; i < n; i++) c.tri.push(tenu[i] ? null : voisins(p[3 * i], p[3 * i + 1], p[3 * i + 2], r + 0.017)); }
    if (!debut && !fin && !b.leger) for (let i = 0; i < n; i++) if (!tenu[i]) p[3 * i + 1] -= 0.0011;
    if (t > LIBRE && t % 14 === 0 && t < TOURS - 40) { let k = 1e9; for (let i = 2; i < n - 2; i++) k = Math.min(k, rayon(p, i, r)); c.k = k; c.Lm ??= c.L0; if (k < Math.min(6.5, courbe * 0.8) && c.L0 < c.Lm * 1.06) c.L0 *= 1.005; }
    c.av ??= new Float64Array(p.length);
    for (let it = 0; it < 4; it++) {
      c.av.set(p);
      if (!debut && (!raide || c.L0 > c.Lr)) for (let i = 0; i < n - 1; i++) { const a = 3 * i, dx = p[a + 3] - p[a], dy = p[a + 4] - p[a + 1], dz = p[a + 5] - p[a + 2], l = Math.hypot(dx, dy, dz) || 1e-9, f1 = tenu[i] ? 0 : 1, f2 = tenu[i + 1] ? 0 : 1; if (!f1 && !f2) continue; const s = (0.8 * (l - (raide ? c.Lr : c.L0))) / l / (f1 + f2); if (f1) { p[a] += dx * s; p[a + 1] += dy * s; p[a + 2] += dz * s; } if (f2) { p[a + 3] -= dx * s; p[a + 4] -= dy * s; p[a + 5] -= dz * s; } }
      const w = debut || raide ? 0.6 : 0.4;   // poutre (différences quatrièmes) : lisse sans raccourcir
      for (let i = 1; i < n - 1; i++) if (!tenu[i]) for (let k = 0; k < 3; k++) { const a = 3 * i + k; if (i > 1 && i < n - 2) p[a] += w * ((4 * (p[a - 3] + p[a + 3]) - p[a - 6] - p[a + 6]) / 6 - p[a]) + (t < 80 ? 0.3 : t < LIBRE ? 0.06 : 0) * ((p[a - 3] + p[a + 3]) / 2 - p[a]); else p[a] += w * ((p[a - 3] + p[a + 3]) / 2 - p[a]); }
      for (const e of [13, 9, 6, 4, 3, 2]) { if (e > n - 1) continue; for (let i = 0; i + e < n; i++) { let ar = 0; for (let k = i; k < i + e; k++) ar += tenu[k] && tenu[k + 1] ? seg : lib; const an = ar / (2 * courbe * r); if (an > 1.4) continue; const c0 = 2 * courbe * r * Math.sin(an), a = 3 * i, q = a + 3 * e, dx = p[q] - p[a], dy = p[q + 1] - p[a + 1], dz = p[q + 2] - p[a + 2], l = Math.hypot(dx, dy, dz) || 1e-9; if (l >= c0) continue; const f1 = tenu[i] ? 0 : 1, f2 = tenu[i + e] ? 0 : 1; if (!f1 && !f2) continue; const s = (l - c0) / l / (f1 + f2); if (f1) { p[a] += dx * s; p[a + 1] += dy * s; p[a + 2] += dz * s; } if (f2) { p[q] -= dx * s; p[q + 1] -= dy * s; p[q + 2] -= dz * s; } } }
      for (const [i0, s0, q] of [[c.k0, 1, c.e.a], [n - 1 - c.k0, -1, c.e.b]]) for (let j = 1; j <= 6; j++) {
        const i = i0 + s0 * j; if (i < 0 || i >= n || tenu[i]) break; const R = courbe * r, sa = j * lib, lim = R * (1 - Math.cos(Math.min(1.5, sa / R))), axm = R * Math.sin(Math.min(1.5, sa / R)), v = [0, 1, 2].map((k) => p[3 * i + k] - p[3 * i0 + k]), dd = [q.d.x, q.d.y, q.d.z], ax = v[0] * dd[0] + v[1] * dd[1] + v[2] * dd[2], la = v.map((x, k) => x - ax * dd[k]), l = Math.hypot(...la);
        if (l > lim) for (let k = 0; k < 3; k++) p[3 * i + k] = p[3 * i0 + k] + dd[k] * Math.max(ax, axm) + (la[k] * lim) / l;
      }
      for (let i = 0; i < n; i++) { if (tenu[i]) continue; const a = 3 * i, dx = p[a] - c.av[a], dy = p[a + 1] - c.av[a + 1], dz = p[a + 2] - c.av[a + 2], l = Math.hypot(dx, dy, dz), m = 0.35 * r; if (l > m) { p[a] = c.av[a] + (dx * m) / l; p[a + 1] = c.av[a + 1] + (dy * m) / l; p[a + 2] = c.av[a + 2] + (dz * m) / l; } if (!b.sous && p[a + 1] < 0.8445 + r && p[a + 1] > 0.78 && p[a] > -1.36 && p[a] < 0.46 && Math.abs(p[a + 2] + 0.005) < 0.82) p[a + 1] = 0.8445 + r; const zm = (b.gabarit ?? 0.878) - r; p[a + 2] = Math.max(-zm, Math.min(zm, p[a + 2]));   // largeur hors tout 1,762 m
        if (c.tri[i]) ecarter(p, a, r * 1.03 + 0.0006, c.tri[i]); }
    }
  }
  if (t > 40) { lier(); if (!debut) lier(); }
  entreBoyaux(cordes, fin ? 0.9 : 0.7);
  // aucun nœud ne passe au travers d'une tôle : retour à la dernière position saine
  for (const c of actifs) { const { p, n, tenu, sain, tri } = c, pris = new Uint8Array(n);
    for (let i = 0; i < n; i++) if (!tenu[i] && tri[i]?.length && coupe(sain[3 * i], sain[3 * i + 1], sain[3 * i + 2], p[3 * i], p[3 * i + 1], p[3 * i + 2], tri[i])) pris[i] = 1;
    for (let i = 0; i < n; i++) if (pris[i]) for (let k = 0; k < 3; k++) p[3 * i + k] = sain[3 * i + k];
    for (let passe = 0, neuf = 1; neuf && passe < 12; passe++) { neuf = 0; for (let i = 0; i < n - 1; i++) { if ((tenu[i] || pris[i]) && (tenu[i + 1] || pris[i + 1])) continue; const l = tri[i]?.length ? tri[i] : tri[i + 1]; if (l?.length && coupe(p[3 * i], p[3 * i + 1], p[3 * i + 2], p[3 * i + 3], p[3 * i + 4], p[3 * i + 5], l)) for (const j of [i, i + 1]) if (!tenu[j] && !pris[j]) { pris[j] = 1; neuf = 1; for (let k = 0; k < 3; k++) p[3 * j + k] = sain[3 * j + k]; } } }
    for (let i = 0; i < 3 * n; i++) sain[i] = p[i]; }
}
dit('cordes posées');
// ---- contrôle et écriture
const out = {}; for (const b of L) if (TRAJETS[b.id]) out[b.id] = TRAJETS[b.id];
const vivants = new Set(L.map((b) => b.id)); let mauvais = 0;
if (process.env.PROFIL) for (const c of actifs) if (new RegExp(process.env.PROFIL).test(c.b.id)) console.log(c.b.id, 'seg', (c.seg / c.b.r).toFixed(2), 'L0', (c.L0 / c.b.r).toFixed(2), Array.from({ length: c.n - 4 }, (_, i) => { const l = Math.hypot(c.p[3 * i + 6] - c.p[3 * i + 3], c.p[3 * i + 7] - c.p[3 * i + 4], c.p[3 * i + 8] - c.p[3 * i + 5]) / c.b.r; return `${c.tenu[i + 2] ? 'T' : ''}${Math.min(99, rayon(c.p, i + 2, c.b.r)).toFixed(0)}/${l.toFixed(1)}`; }).join(' '));
for (const c of actifs) {
  const { p, n, b, tenu } = c, r = b.r; let rc = 1e9, ou = 0, enf = 0, oe = 0, L1 = 0;
  for (let i = 2; i < n - 2; i++) { const R = rayon(p, i, r); if (R < rc) { rc = R; ou = i; } }
  const t = [0, 0, 0]; for (let i = 0; i < n; i++) { if (i) L1 += Math.hypot(p[3 * i] - p[3 * i - 3], p[3 * i + 1] - p[3 * i - 2], p[3 * i + 2] - p[3 * i - 1]); if (tenu[i]) continue; t[0] = p[3 * i]; t[1] = p[3 * i + 1]; t[2] = p[3 * i + 2]; const e = ecarter(t, 0, r, voisins(t[0], t[1], t[2], r + 0.01)); if (e > enf) { enf = e; oe = i; } }
  const dire = (i) => [p[3 * i], p[3 * i + 1], p[3 * i + 2]].map((v) => v.toFixed(2)).join(',');
  let tv = 0; for (let i = 0; i < n - 1; i++) { const l = voisins(p[3 * i], p[3 * i + 1], p[3 * i + 2], 0.04); if (l && !(tenu[i] && tenu[i + 1]) && coupe(p[3 * i], p[3 * i + 1], p[3 * i + 2], p[3 * i + 3], p[3 * i + 4], p[3 * i + 5], l)) tv = i; }
  const mal = rc < 6 || enf > 0.004 || !c.ok || tv; if (mal) mauvais++;
  console.log(`${mal ? '✕' : ' '} ${b.id.padEnd(14)} r ${(r * 1000).toFixed(1)} L ${L1.toFixed(2)} m  courbe ${rc.toFixed(1)} r${rc < 7 ? ` en ${dire(ou)}` : ''}${enf > 0.002 ? `  touche ${(enf * 1000).toFixed(1)} mm en ${dire(oe)}` : ''}${tv ? `  TRAVERSE en ${dire(tv)}` : ''}${c.ok ? '' : '  SANS PASSAGE'}`);
  const pas = Math.max(1, Math.round((3.4 * r) / c.seg)), pts = []; for (let i = pas; i < n - pas * 0.6; i += pas) pts.push([0, 1, 2].map((k) => Math.round(p[3 * i + k] * 1000)));
  out[b.id] = pts;
}
for (const k of Object.keys(out)) if (!vivants.has(k)) delete out[k];
const liens = LIENS.filter((l) => !l.ruban || l.ruban !== 'non').map((l) => { const g = []; for (const c of cordes) { let dm = l.R, i0 = -1; for (let i = 3; i < c.n - 3; i++) { const d = Math.hypot(c.p[3 * i] - l.p[0], c.p[3 * i + 1] - l.p[1], c.p[3 * i + 2] - l.p[2]); if (d < dm) { dm = d; i0 = i; } } if (i0 >= 0 && (!l.sauf || !l.sauf.test(c.b.id)) && (!l.seul || l.seul.test(c.b.id))) g.push([c, i0]); } return g.length > 1 ? { c: [0, 1, 2].map((k) => Math.round((1000 * g.reduce((s, [c, i]) => s + c.p[3 * i + k], 0)) / g.length)), ids: g.map(([c]) => c.b.id) } : null; }).filter(Boolean);
dit(liens.length, 'faisceaux liés :', liens.map((l) => l.ids.length).join(' '));
writeFileSync(new URL('./trajets.js', import.meta.url), `// Trajets des boyaux (mm, repère de la machine), calculés par trajets-calcul.mjs : ne pas modifier à la main.\nexport const TRAJETS = {\n${Object.entries(out).map(([k, v]) => `  '${k}': ${JSON.stringify(v)},`).join('\n')}\n};\n/** Faisceaux liés : centre (mm) et boyaux pris dans le ruban. */
export const FAISCEAUX = ${JSON.stringify(liens)};\n`);
dit('écrit', Object.keys(out).length, 'trajets ;', mauvais, 'à revoir');
