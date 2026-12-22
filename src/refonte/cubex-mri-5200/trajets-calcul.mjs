// Calcul des trajets de boyaux (hors ligne ; le navigateur ne lit que trajets.js).
//   node src/refonte/cubex-mri-5200/trajets-calcul.mjs [motif] : recalcule tous les boyaux, ou ceux dont l'identifiant contient le motif.
// 1. machine sans boyaux, mais avec tous les raccords : champ de distance (cellules de 12,5 mm) ;
// 2. chemin le plus court de raccord à raccord, qui longe les tôles et les boyaux déjà posés (faisceaux) ;
// 3. corde : longueur fixe, courbure limitée, gravité, contact exact avec les triangles de la machine et entre boyaux.
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildProcedural } from '../../viewer/assembly.js';
import B from './index.js';
import { liste, bouts, trace, LIENS } from './boyaux.js';
import { TRAJETS } from './trajets.js';

const motif = process.argv[2] ? new RegExp(process.argv[2]) : /./, T0 = Date.now(), dit = (...a) => console.log(`${((Date.now() - T0) / 1000).toFixed(1)} s`, ...a);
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
  [-2.0, 1.9, 0, 0.66, 0.3, 1.05], [-2.0, 1.9, 0, 0.66, -1.05, -0.62], [-0.98, 0.34, 0.85, 1.62, -0.87, -0.69], [-1.75, 0.55, 1.6, 3.2, -0.6, 0.6]];
const gC = new Float32Array(NG), de = new Int32Array(NG), vu = new Uint8Array(NG), barre0 = new Uint8Array(NG);
for (let k = 0; k < NA[2]; k++) for (let j = 0; j < NA[1]; j++) for (let i = 0; i < NA[0]; i++) { const X = centre(i, 0), Y = centre(j, 1), Z = centre(k, 2); for (const e of interdit) if (X > e[0] && X < e[1] && Y > e[2] && Y < e[3] && Z > e[4] && Z < e[5]) { barre0[ia(i, j, k)] = 1; break; } }
/** Case de départ : la plus dégagée autour du point (un raccord occupe parfois le centre de la case). */
const celLibre = (p, r) => { const c = cel(p); let m = -1, q = c; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const x = c[0] + i, y = c[1] + j, z = c[2] + k; if (x < 1 || y < 1 || z < 1 || x > NA[0] - 2 || y > NA[1] - 2 || z > NA[2] - 2) continue; const n = Math.min(libre[ia(x, y, z)], r + 0.012) - 0.25 * Math.hypot(centre(x, 0) - p[0], centre(y, 1) - p[1], centre(z, 2) - p[2]); if (n > m) { m = n; q = [x, y, z]; } } return q; };
const tasN = new Int32Array(8e6), tasF = new Float32Array(8e6), dV = VO.map(([a, b, c]) => a + NA[0] * (b + NA[1] * c));
function chemin(a, b, r, o = {}) {
  // recherche bornée à la boîte des deux bouts, élargie
  gC.fill(1e9); vu.fill(0); const ca = celLibre(a, r), cb = celLibre(b, r), s = ia(...ca), t = ia(...cb), marge = Math.round((o.large ?? 0.4) / G2), l0 = [0, 1, 2].map((v) => Math.max(1, Math.min(ca[v], cb[v]) - marge)), l1 = [0, 1, 2].map((v) => Math.min(NA[v] - 2, Math.max(ca[v], cb[v]) + marge)); let L = 0;
  const push = (n, c) => { let i = L++; while (i) { const p = (i - 1) >> 1; if (tasF[p] <= c) break; tasN[i] = tasN[p]; tasF[i] = tasF[p]; i = p; } tasN[i] = n; tasF[i] = c; };
  const pop = () => { const n = tasN[0]; L--; if (L) { const x = tasN[L], c = tasF[L]; let i = 0; for (;;) { let q = 2 * i + 1; if (q >= L) break; if (q + 1 < L && tasF[q + 1] < tasF[q]) q++; if (tasF[q] >= c) break; tasN[i] = tasN[q]; tasF[i] = tasF[q]; i = q; } tasN[i] = x; tasF[i] = c; } return n; };
  const hh = (i, j, k) => 0.8 * G2 * Math.hypot(i - cb[0], j - cb[1], k - cb[2]), mini = r + (o.jeu ?? 0.004), pr = (0.05 + r) / G2;
  gC[s] = 0; de[s] = -1; push(s, hh(...ca));
  while (L) {
    const n = pop(); if (vu[n]) continue; vu[n] = 1; if (n === t) break;
    const i = n % NA[0], j = Math.floor(n / NA[0]) % NA[1], k = Math.floor(n / (NA[0] * NA[1])), g0 = gC[n];
    if (i < l0[0] || j < l0[1] || k < l0[2] || i > l1[0] || j > l1[1] || k > l1[2]) continue;
    for (let v = 0; v < 26; v++) {
      const q = n + dV[v]; if (vu[q]) continue; const d = libre[q]; if (d < r * 0.45) continue;
      const V = VO[v], x = i + V[0], y = j + V[1], z = k + V[2];
      if (d < mini || barre0[q]) { const da2 = Math.hypot(x - ca[0], y - ca[1], z - ca[2]), db2 = Math.hypot(x - cb[0], y - cb[1], z - cb[2]); if (Math.min(da2, db2) > pr) continue; }
      let w = d < r + 0.012 ? 1.35 : d < r + 0.05 ? 1 : d < r + 0.12 ? 1.25 : 1.7;            // longe les tôles
      const e = occ[q]; if (e < r) w *= 3; else if (e < r + 0.035) w *= 0.5;                     // faisceaux
      const c = g0 + V[3] * w; if (c < gC[q]) { gC[q] = c; de[q] = n; push(q, c + hh(x, y, z)); }
    }
  }
  if (!vu[t]) return null;
  const pts = []; for (let n = t; n >= 0; n = de[n]) pts.push([centre(n % NA[0], 0), centre(Math.floor(n / NA[0]) % NA[1], 1), centre(Math.floor(n / (NA[0] * NA[1])), 2)]);
  return pts.reverse();
}
const poserOcc = (pts, r) => { for (const p of pts) { const c = cel(p), R = 4; for (let k = -R; k <= R; k++) for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const x = c[0] + i, y = c[1] + j, z = c[2] + k; if (x < 0 || y < 0 || z < 0 || x >= NA[0] || y >= NA[1] || z >= NA[2]) continue; const d = Math.hypot(centre(x, 0) - p[0], centre(y, 1) - p[1], centre(z, 2) - p[2]) - r, q = ia(x, y, z); if (d < occ[q]) occ[q] = d; } } };

// ---- boyaux
const L = liste(), cordes = [], perdus = [];
const vers = (p, d, k) => [p.x + d.x * k, p.y + d.y * k, p.z + d.z * k];
const ech = (pts, pas) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), n = Math.max(8, Math.round(c.getLength() / pas)); c.arcLengthDivisions = 400; return c.getSpacedPoints(n).map((v) => [v.x, v.y, v.z]); };
// d'abord les boyaux gardés (déjà calculés), puis les autres, du plus gros au plus petit dans l'ordre de la liste
const aFaire = [], gardes = [];
for (const b of L) (b.points ? gardes : motif.test(b.id) || !TRAJETS[b.id] ? aFaire : gardes).push(b);
for (const b of gardes) { const e = bouts(b), pts = trace(b), p = ech(pts, Math.max(0.018, 1.7 * b.r)); poserOcc(p, b.r); cordes.push({ b, e, fixe: true, p: Float64Array.from(p.flat()), n: p.length }); }
for (const b of aFaire) {
  const e = bouts(b), ka = (b.droitA ?? 5.6) * b.r, kb = (b.droitB ?? 5.6) * b.r, A1 = vers(e.a.p, e.a.d, ka), B1 = vers(e.b.p, e.b.d, kb), pas = [A1, ...(b.via || []), B1], pts = [vers(e.a.p, e.a.d, 0)]; let ok = true;
  for (let i = 0; i < pas.length - 1; i++) { const c = chemin(pas[i], pas[i + 1], b.r, b); if (!c) { ok = false; const di = (q) => `${q.map((v) => v.toFixed(3)).join(',')} jeu ${(libre[ia(...cel(q))] * 1000).toFixed(0)}`; dit(b.id, 'de', di(pas[i]), 'à', di(pas[i + 1])); perdus.push(`${b.id} (étape ${i + 1})`); pts.push(pas[i], pas[i + 1]); continue; } pts.push(pas[i], ...c.slice(1, -1).filter((_, j) => j % 2 === 0)); }
  pts.push(B1, vers(e.b.p, e.b.d, 0));
  if (process.env.DIRE) dit(b.id, ok ? '' : 'SANS PASSAGE');
  const p = ech(pts, Math.max(0.018, 1.7 * b.r)); poserOcc(p, b.r); cordes.push({ b, e, fixe: false, p: Float64Array.from(p.flat()), n: p.length, ok });
}
dit(aFaire.length, 'chemins,', perdus.length, 'sans passage', perdus.join(' ; '));
// ---- corde : contraintes de position
for (const c of cordes) if (!c.fixe) {
  const { p, n, b, e } = c, r = b.r; let l = 0; for (let i = 1; i < n; i++) l += Math.hypot(p[3 * i] - p[3 * i - 3], p[3 * i + 1] - p[3 * i - 2], p[3 * i + 2] - p[3 * i - 1]);
  c.seg = l / (n - 1); c.tenu = new Uint8Array(n); const k = (c.k0 = Math.max(1, Math.round((3.5 * r) / c.seg)));
  for (let i = 0; i <= k; i++) { for (const [j, q] of [[i, e.a], [n - 1 - i, e.b]]) { c.tenu[j] = 1; const v = vers(q.p, q.d, i * c.seg); p.set(v, 3 * j); } }
}
const cle = (i, j, k) => i + 400 * (j + 400 * k), hc = 0.06;
function entreBoyaux(cs, force) {
  const cases = new Map(); cs.forEach((c, ci) => { for (let i = 0; i < c.n; i++) { const q = cle(Math.floor((c.p[3 * i] + 3) / hc), Math.floor((c.p[3 * i + 1] + 1) / hc), Math.floor((c.p[3 * i + 2] + 2) / hc)); let l = cases.get(q); if (!l) cases.set(q, (l = [])); l.push(ci, i); } });
  cs.forEach((c, ci) => { if (c.fixe) return; for (let i = 0; i < c.n; i++) { const x = Math.floor((c.p[3 * i] + 3) / hc), y = Math.floor((c.p[3 * i + 1] + 1) / hc), z = Math.floor((c.p[3 * i + 2] + 2) / hc); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let d = -1; d <= 1; d++) { const l = cases.get(cle(x + a, y + b, z + d)); if (!l) continue; for (let q = 0; q < l.length; q += 2) { const cj = l[q], j = l[q + 1], o = cs[cj]; if (cj < ci && !o.fixe) continue; if (cj === ci && Math.abs(i - j) * c.seg < 5 * c.b.r) continue; if (cj === ci && j < i) continue;
    const dx = c.p[3 * i] - o.p[3 * j], dy = c.p[3 * i + 1] - o.p[3 * j + 1], dz = c.p[3 * i + 2] - o.p[3 * j + 2], R = (c.b.r + o.b.r) * 1.07, l2 = dx * dx + dy * dy + dz * dz; if (l2 >= R * R || l2 < 1e-12) continue; const li = Math.sqrt(l2), f1 = c.tenu?.[i] ? 0 : 1, f2 = o.fixe || o.tenu?.[j] ? 0 : 1; if (!f1 && !f2) continue; const s = (force * (R - li)) / li / (f1 + f2); if (f1) { c.p[3 * i] += dx * s; c.p[3 * i + 1] += dy * s; c.p[3 * i + 2] += dz * s; } if (f2) { o.p[3 * j] -= dx * s; o.p[3 * j + 1] -= dy * s; o.p[3 * j + 2] -= dz * s; } } } } });
}
const actifs = cordes.filter((c) => !c.fixe), TOURS = 400, LIBRE = 130, FIN = 90;
/** Rayon de courbure (en rayons de boyau) au nœud i, mesuré sur deux chaînons de chaque côté. */
function rayon(p, i, r) { const q = (k) => [p[3 * k], p[3 * k + 1], p[3 * k + 2]], a = q(i - 2), m0 = q(i), z = q(i + 2), l1 = Math.hypot(...a.map((v, k) => m0[k] - v)), l2 = Math.hypot(...z.map((v, k) => m0[k] - v)), l3 = Math.hypot(...z.map((v, k) => a[k] - v)), s = (l1 + l2 + l3) / 2, A = Math.sqrt(Math.max(0, s * (s - l1) * (s - l2) * (s - l3))); return A > 1e-9 ? (l1 * l2 * l3) / (4 * A) / r : 1e9; }
const longueur = (c) => { let l = 0; for (let i = 1; i < c.n; i++) l += Math.hypot(c.p[3 * i] - c.p[3 * i - 3], c.p[3 * i + 1] - c.p[3 * i - 2], c.p[3 * i + 2] - c.p[3 * i - 1]); return l; };
/** Liens : près de chaque point de lien, les boyaux qui passent se resserrent en faisceau (ruban des photos). */
function lier() { for (const l of LIENS) { const g = []; for (const c of cordes) { let dm = l.R, i0 = -1; for (let i = 3; i < c.n - 3; i++) { const d = Math.hypot(c.p[3 * i] - l.p[0], c.p[3 * i + 1] - l.p[1], c.p[3 * i + 2] - l.p[2]); if (d < dm) { dm = d; i0 = i; } } if (i0 >= 0 && (!l.sauf || !l.sauf.test(c.b.id)) && (!l.seul || l.seul.test(c.b.id))) g.push([c, i0]); } if (g.length < 2) continue; const m = [0, 1, 2].map((k) => g.reduce((s, [c, i]) => s + c.p[3 * i + k], 0) / g.length); for (const [c, i] of g) if (!c.fixe) for (let e = -2; e <= 2; e++) { const j = i + e; if (c.tenu[j] || j < 0 || j >= c.n) continue; const f = 0.05 * (1 - Math.abs(e) / 3), tx = c.p[3 * i + 3] - c.p[3 * i - 3], ty = c.p[3 * i + 4] - c.p[3 * i - 2], tz = c.p[3 * i + 5] - c.p[3 * i - 1], tl = Math.hypot(tx, ty, tz) || 1, v = [m[0] - c.p[3 * i], m[1] - c.p[3 * i + 1], m[2] - c.p[3 * i + 2]], al = (v[0] * tx + v[1] * ty + v[2] * tz) / tl / tl; c.p[3 * j] += f * (v[0] - al * tx); c.p[3 * j + 1] += f * (v[1] - al * ty); c.p[3 * j + 2] += f * (v[2] - al * tz); } } }
for (let t = 0; t < TOURS; t++) {
  const fin = t > TOURS - FIN, debut = t < LIBRE;
  for (const c of actifs) {
    if (t === LIBRE) c.L0 = (longueur(c) * (c.b.mou ?? 1.015)) / (c.n - 1);
    const { p, n, tenu, b } = c, r = b.r, seg = c.seg, courbe = b.courbe ?? 9.5, lib = debut ? longueur(c) / (n - 1) : c.L0;
    if (t % 12 === 0) { c.tri = []; for (let i = 0; i < n; i++) c.tri.push(tenu[i] ? null : voisins(p[3 * i], p[3 * i + 1], p[3 * i + 2], r + 0.017)); }
    if (!debut && !fin && !b.leger) for (let i = 0; i < n; i++) if (!tenu[i]) p[3 * i + 1] -= 0.0011;
    if (t > LIBRE && t % 14 === 0 && t < TOURS - 40) { let k = 1e9; for (let i = 2; i < n - 2; i++) k = Math.min(k, rayon(p, i, r)); c.k = k; c.Lm ??= c.L0; if (k < Math.min(6.5, courbe * 0.8) && c.L0 < c.Lm * 1.06) c.L0 *= 1.005; }
    for (let it = 0; it < 5; it++) {
      if (!debut) for (let i = 0; i < n - 1; i++) { const a = 3 * i, dx = p[a + 3] - p[a], dy = p[a + 4] - p[a + 1], dz = p[a + 5] - p[a + 2], l = Math.hypot(dx, dy, dz) || 1e-9, f1 = tenu[i] ? 0 : 1, f2 = tenu[i + 1] ? 0 : 1; if (!f1 && !f2) continue; const s = (0.8 * (l - c.L0)) / l / (f1 + f2); if (f1) { p[a] += dx * s; p[a + 1] += dy * s; p[a + 2] += dz * s; } if (f2) { p[a + 3] -= dx * s; p[a + 4] -= dy * s; p[a + 5] -= dz * s; } }
      const w = debut ? 0.6 : 0.4;   // poutre (différences quatrièmes) : lisse sans raccourcir
      for (let i = 1; i < n - 1; i++) if (!tenu[i]) for (let k = 0; k < 3; k++) { const a = 3 * i + k; if (i > 1 && i < n - 2) p[a] += w * ((4 * (p[a - 3] + p[a + 3]) - p[a - 6] - p[a + 6]) / 6 - p[a]) + (t < 95 ? 0.35 : t < LIBRE ? 0.06 : 0) * ((p[a - 3] + p[a + 3]) / 2 - p[a]); else p[a] += w * ((p[a - 3] + p[a + 3]) / 2 - p[a]); }
      if (it === 1 || it === 3) for (let i = 0; i < n; i++) if (!tenu[i]) ecarter(p, 3 * i, r * 1.04 + 0.0008, c.tri[i]);
      for (const e of [13, 9, 6, 4, 3, 2]) { if (e > n - 1) continue; for (let i = 0; i + e < n; i++) { let ar = 0; for (let k = i; k < i + e; k++) ar += tenu[k] && tenu[k + 1] ? seg : lib; const an = ar / (2 * courbe * r); if (an > 1.4) continue; const c0 = 2 * courbe * r * Math.sin(an), a = 3 * i, q = a + 3 * e, dx = p[q] - p[a], dy = p[q + 1] - p[a + 1], dz = p[q + 2] - p[a + 2], l = Math.hypot(dx, dy, dz) || 1e-9; if (l >= c0) continue; const f1 = tenu[i] ? 0 : 1, f2 = tenu[i + e] ? 0 : 1; if (!f1 && !f2) continue; const s = (l - c0) / l / (f1 + f2); if (f1) { p[a] += dx * s; p[a + 1] += dy * s; p[a + 2] += dz * s; } if (f2) { p[q] -= dx * s; p[q + 1] -= dy * s; p[q + 2] -= dz * s; } } }
    }
    for (const [i0, s0, q] of [[c.k0, 1, c.e.a], [n - 1 - c.k0, -1, c.e.b]]) for (let j = 1; j <= 6; j++) {
      const i = i0 + s0 * j; if (i < 0 || i >= n || tenu[i]) break; const R = courbe * r, sa = j * lib, lim = R * (1 - Math.cos(Math.min(1.5, sa / R))), axm = R * Math.sin(Math.min(1.5, sa / R)), v = [0, 1, 2].map((k) => p[3 * i + k] - p[3 * i0 + k]), dd = [q.d.x, q.d.y, q.d.z], ax = v[0] * dd[0] + v[1] * dd[1] + v[2] * dd[2], la = v.map((x, k) => x - ax * dd[k]), l = Math.hypot(...la);
      if (l > lim) for (let k = 0; k < 3; k++) p[3 * i + k] = p[3 * i0 + k] + dd[k] * Math.max(ax, axm) + (la[k] * lim) / l;
    }
    if (!debut) for (let i = 0; i < n; i++) if (!tenu[i]) ecarter(p, 3 * i, r * 1.02 + 0.0005, c.tri[i]);
  }
  if (t > 40) { lier(); if (!debut) lier(); }
  entreBoyaux(cordes, fin ? 0.9 : 0.7);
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
  const dire = (i) => [p[3 * i], p[3 * i + 1], p[3 * i + 2]].map((v) => v.toFixed(2)).join(','), mal = rc < 6 || enf > 0.004 || !c.ok; if (mal) mauvais++;
  console.log(`${mal ? '✕' : ' '} ${b.id.padEnd(14)} r ${(r * 1000).toFixed(1)} L ${L1.toFixed(2)} m  courbe ${rc.toFixed(1)} r${rc < 7 ? ` en ${dire(ou)}` : ''}${enf > 0.002 ? `  touche ${(enf * 1000).toFixed(1)} mm en ${dire(oe)}` : ''}${c.ok ? '' : '  SANS PASSAGE'}`);
  const pas = Math.max(1, Math.round((3.4 * r) / c.seg)), pts = []; for (let i = pas; i < n - pas * 0.6; i += pas) pts.push([0, 1, 2].map((k) => Math.round(p[3 * i + k] * 1000)));
  out[b.id] = pts;
}
for (const k of Object.keys(out)) if (!vivants.has(k)) delete out[k];
const liens = LIENS.filter((l) => !l.ruban || l.ruban !== 'non').map((l) => { const g = []; for (const c of cordes) { let dm = l.R, i0 = -1; for (let i = 3; i < c.n - 3; i++) { const d = Math.hypot(c.p[3 * i] - l.p[0], c.p[3 * i + 1] - l.p[1], c.p[3 * i + 2] - l.p[2]); if (d < dm) { dm = d; i0 = i; } } if (i0 >= 0 && (!l.sauf || !l.sauf.test(c.b.id)) && (!l.seul || l.seul.test(c.b.id))) g.push([c, i0]); } return g.length > 1 ? { c: [0, 1, 2].map((k) => Math.round((1000 * g.reduce((s, [c, i]) => s + c.p[3 * i + k], 0)) / g.length)), ids: g.map(([c]) => c.b.id) } : null; }).filter(Boolean);
dit(liens.length, 'faisceaux liés :', liens.map((l) => l.ids.length).join(' '));
writeFileSync(new URL('./trajets.js', import.meta.url), `// Trajets des boyaux (mm, repère de la machine), calculés par trajets-calcul.mjs : ne pas modifier à la main.\nexport const TRAJETS = {\n${Object.entries(out).map(([k, v]) => `  '${k}': ${JSON.stringify(v)},`).join('\n')}\n};\n/** Faisceaux liés : centre (mm) et boyaux pris dans le ruban. */
export const FAISCEAUX = ${JSON.stringify(liens)};\n`);
dit('écrit', Object.keys(out).length, 'trajets ;', mauvais, 'à revoir');
