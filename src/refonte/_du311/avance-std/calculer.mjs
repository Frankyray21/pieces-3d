// Refait boyaux.data.js : cherche un passage libre pour chaque boyau de P028, puis tend tous les boyaux ensemble.
//   node src/refonte/_du311/avance-std/calculer.mjs
// 1. toutes les pièces posées, sans boyaux, sont piquées de points (4 mm) : distance au métal en tout lieu, à 8 cm près ;
// 2. chaque boyau suit le chemin le moins cher (A*, maille de 2 cm) hors du métal, des autres boyaux et des zones interdites, collé aux pièces ;
//    ses bouts sont droits ou coudés selon ce que coûte le chemin ; 3. poutre encastrée pour tous ensemble, sans contact ; 4. attaches des faisceaux.
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildProcedural } from '../../../viewer/assembly.js';
import B from '../../du311-std/index.js';
import { poser } from '../outils.js';
import { PLACES, prisesMat } from './montage.js';
import { ecarter } from '../avance-tvk/reseau.js';
import { LIENS, RB, raccords, bout, NU } from './reseau.js';
import { arretEmerillon } from './pieces.js';

const V = (a) => new THREE.Vector3(...a), t0 = Date.now(), dit = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s', ...a);
// ---------------------------------------------------------------- 1. métal
let P, racine = new THREE.Group();
buildProcedural({ ...B, X: (api) => {
  P = prisesMat(api);
  for (const [, f, , pos, r, o] of PLACES) racine.add(poser(api, f, pos, r || null, { ...(o || {}), ensemble: true }));
  const R = raccords(P, true); Object.assign(P, R.q); R.o.forEach((x) => racine.add(x)); racine.add(arretEmerillon(true)); return {};
} }, 'X');
racine.updateMatrixWorld(true);
const O = [-1.1, -0.45, -1.3], H = 0.01, N = [210, 420, 230], cel = (x, y, z) => ((x * N[1] + y) * N[2]) + z, RAY = 8;
const dist = new Float32Array(N[0] * N[1] * N[2]).fill(0.09), pres = new Int32Array(dist.length).fill(-1), pts = [];
{
  const vus = new Set(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), q = 0.004;
  const mettre = (x, y, z) => { const k = Math.round((x + 2) / q) * 4194304 + Math.round((y + 2) / q) * 2048 + Math.round((z + 2) / q); if (vus.has(k)) return; vus.add(k); pts.push(x, y, z); };
  const inst = new THREE.Matrix4(), M = new THREE.Matrix4();
  racine.traverse((o) => { if (!o.isMesh || !o.visible) return; const g = o.geometry, p = g.attributes.position, I = g.index, n = I ? I.count : p.count, nb = o.isInstancedMesh ? o.count : 1;
    for (let w = 0; w < nb; w++) { M.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(w, inst); M.multiply(inst); }
      for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(p, I ? I.getX(i) : i).applyMatrix4(M); b.fromBufferAttribute(p, I ? I.getX(i + 1) : i + 1).applyMatrix4(M); c.fromBufferAttribute(p, I ? I.getX(i + 2) : i + 2).applyMatrix4(M);
        const l = Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)), m = Math.max(1, Math.ceil(l / q)); for (let u = 0; u <= m; u++) for (let v = 0; v <= m - u; v++) { const s = u / m, t = v / m, r = 1 - s - t; mettre(a.x * r + b.x * s + c.x * t, a.y * r + b.y * s + c.y * t, a.z * r + b.z * s + c.z * t); } } } });
  dit(pts.length / 3, 'points de métal');
  for (let i = 0; i < pts.length; i += 3) { const x = (pts[i] - O[0]) / H, y = (pts[i + 1] - O[1]) / H, z = (pts[i + 2] - O[2]) / H, cx = Math.round(x), cy = Math.round(y), cz = Math.round(z); const k = cel(cx, cy, cz); if (cx < 0 || cy < 0 || cz < 0 || cx >= N[0] || cy >= N[1] || cz >= N[2]) continue; const d = Math.hypot(x - cx, y - cy, z - cz) * H; if (d < dist[k]) { dist[k] = d; pres[k] = i; } }
  // propagation du point le plus proche, de proche en proche
  let front = []; for (let k = 0; k < pres.length; k++) if (pres[k] >= 0) front.push(k);
  for (let it = 0; it < RAY && front.length; it++) { const suiv = new Set(); for (const k of front) { const z = k % N[2], r = (k - z) / N[2], y = r % N[1], x = (r - y) / N[1], i = pres[k]; for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) { const X = x + dx, Y = y + dy, Z = z + dz; if (X < 0 || Y < 0 || Z < 0 || X >= N[0] || Y >= N[1] || Z >= N[2]) continue; const j = cel(X, Y, Z), d = Math.hypot(O[0] + X * H - pts[i], O[1] + Y * H - pts[i + 1], O[2] + Z * H - pts[i + 2]); if (d < dist[j] - 1e-7) { dist[j] = d; pres[j] = i; suiv.add(j); } } } front = [...suiv]; }
  dit('distances');
}
const dedans = (p) => { const x = Math.round((p.x - O[0]) / H), y = Math.round((p.y - O[1]) / H), z = Math.round((p.z - O[2]) / H); return x < 0 || y < 0 || z < 0 || x >= N[0] || y >= N[1] || z >= N[2] ? -1 : cel(x, y, z); };
/** Distance d'un point au métal (au plus proche des points piqués autour), et ce point. */
const libre = (p) => { const k = dedans(p); if (k < 0) return { d: 0.09, i: -1 }; const i = pres[k]; return i < 0 ? { d: 0.09, i } : { d: Math.hypot(p.x - pts[i], p.y - pts[i + 1], p.z - pts[i + 2]), i }; };
/** Zones interdites : trou de forage et course de la tête, barillet et ses tiges, plaque de mât derrière le cadre. */
const AX = [-0.144, -0.74];
const interdit = (x, y, z) => (x > -0.36 && x < 0.2 && Math.abs(z) < 0.37 && y > 0.56 && y < 2.45) || (x > -0.24 && x < 0.2 && Math.abs(z) < 0.27 && y > 0.3 && y < 2.56) || (Math.hypot(x, z) < 0.17 && y < 0.35) || (Math.hypot(x - AX[0], z - AX[1]) < 0.31 && y > 0.38 && y < 2.36) || (x < -0.8 && Math.abs(z) < 0.33);
// ---------------------------------------------------------------- 2. passages
const G2 = 0.02, n2 = N.map((v) => v >> 1), c2 = (x, y, z) => (x * n2[1] + y) * n2[2] + z, dGaine = new Float32Array(n2[0] * n2[1] * n2[2]).fill(1);
const pose = (p, r) => { for (const q of p) { const [cx, cy, cz] = [q.x - O[0], q.y - O[1], q.z - O[2]].map((v) => Math.round(v / G2)); for (let x = cx - 4; x <= cx + 4; x++) for (let y = cy - 4; y <= cy + 4; y++) for (let z = cz - 4; z <= cz + 4; z++) { if (x < 0 || y < 0 || z < 0 || x >= n2[0] || y >= n2[1] || z >= n2[2]) continue; const d = Math.hypot(O[0] + x * G2 - q.x, O[1] + y * G2 - q.y, O[2] + z * G2 - q.z) - r, k = c2(x, y, z); if (d < dGaine[k]) dGaine[k] = d; } } };
const VOIS = []; for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (x || y || z) VOIS.push([x, y, z, Math.hypot(x, y, z) * G2]);
const couloir = (S) => { let n = 0; for (let i = 1; i < S.length; i++) n += S[i].distanceTo(S[i - 1]); return n; };
/** Bouts possibles d'un raccord : droit, 45° ou 90° dans huit sens ; ne garde que ceux qui ont la place. */
function bouts(q, r, nu, force, angle) {
  const out = [], D = q.d, U = new THREE.Vector3(Math.abs(D.x) < 0.8 ? 1 : 0, Math.abs(D.x) < 0.8 ? 0 : 1, 0).cross(D).normalize(), W = U.clone().cross(D), axes = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(V);
  const essai = (vers, ang, prix) => {
    const b = bout(q, r, vers, ang, nu, true), tete = b.p.clone().addScaledVector(b.d, 6.2 * r); // fin de la douille et 3 rayons droits
    const L = [q.p.clone().addScaledVector(q.d, 1.6 * r)]; if (vers) L.push(q.p.clone().addScaledVector(q.d, (nu ? 0.95 : 0) * r + (ang === 90 ? 3.4 : 2.6) * r)); L.push(tete);
    let pire = 1; for (let i = 1; i < L.length; i++) { const n = Math.ceil(L[i].distanceTo(L[i - 1]) / 0.006); for (let k = 0; k <= n; k++) { const p = L[i - 1].clone().lerp(L[i], k / n); if (p.distanceTo(q.p) < 3.0 * r) continue; const g = libre(p).d - (p.distanceTo(tete) < 3.2 * r ? r : 1.36 * r); pire = Math.min(pire, g); const z = dedans(p); void z; const [cx, cy, cz] = [p.x - O[0], p.y - O[1], p.z - O[2]].map((v) => Math.round(v / G2)); const h = dGaine[c2(cx, cy, cz)]; if (h !== undefined && h < 1.3 * r - 0.004) pire = Math.min(pire, h - 1.3 * r); } }
    out.push({ vers, ang, prix: prix + (pire < 0.001 ? 0.6 + Math.min(1, -pire * 40) : 0), p: b.p, d: b.d, tete, pire });
  };
  if (force) { essai(force, angle, 0); return out; } // sens imposé par la liste
  essai(null, 0, 0);
  const dirs = axes.filter((a) => Math.abs(a.dot(D)) < 0.4); for (const s of [1, -1]) for (const u of [1, -1]) dirs.push(U.clone().multiplyScalar(s).add(W.clone().multiplyScalar(u)).normalize());
  for (const v of dirs) { const pl = v.clone().addScaledVector(D, -v.dot(D)).normalize(); essai(pl.clone().add(D).normalize().toArray(), 45, 0.07); essai(pl.toArray(), 90, 0.1); }
  return out.filter((o) => o.prix < 1.7);
}
const ouvert = new Float32Array(dGaine.length), vient = new Int32Array(dGaine.length), clos = new Uint8Array(dGaine.length);
/** Chemin le moins cher d'un jeu de départs vers un jeu d'arrivées. */
function chemin(S, F, r) {
  ouvert.fill(1e9); clos.fill(0); vient.fill(-1);
  const tas = [], push = (f, k) => { let i = tas.length; tas.push([f, k]); while (i) { const j = (i - 1) >> 1; if (tas[j][0] <= tas[i][0]) break; [tas[i], tas[j]] = [tas[j], tas[i]]; i = j; } }, pop = () => { const a = tas[0], b = tas.pop(); if (tas.length) { tas[0] = b; let i = 0; for (;;) { let j = 2 * i + 1; if (j >= tas.length) break; if (j + 1 < tas.length && tas[j + 1][0] < tas[j][0]) j++; if (tas[i][0] <= tas[j][0]) break; [tas[i], tas[j]] = [tas[j], tas[i]]; i = j; } } return a; };
  const ar = (p) => [p.x - O[0], p.y - O[1], p.z - O[2]].map((v) => Math.round(v / G2)), but = new Map(), dep = new Map();
  for (const f of F) { const c = ar(f.tete), k = c2(...c); if (!but.has(k) || but.get(k).prix > f.prix) but.set(k, f); }
  const B0 = [...but.values()].map((f) => f.tete), h = (x, y, z) => { let m = 9; for (const b of B0) m = Math.min(m, Math.hypot(O[0] + x * G2 - b.x, O[1] + y * G2 - b.y, O[2] + z * G2 - b.z)); return m * 0.58; };
  for (const s of S) { const c = ar(s.tete), k = c2(...c); if (s.prix < ouvert[k]) { ouvert[k] = s.prix; dep.set(k, s); push(s.prix + h(...c), k); } }
  let fin = null, mf = 1e9;
  while (tas.length) {
    const [f, k] = pop(); if (f >= mf) break; if (clos[k]) continue; clos[k] = 1;
    if (but.has(k)) { const c = ouvert[k] + but.get(k).prix; if (c < mf) { mf = c; fin = k; } }
    const z = k % n2[2], q = (k - z) / n2[2], y = q % n2[1], x = (q - y) / n2[1], pk = vient[k];
    let dx0 = 0, dy0 = 0, dz0 = 0; if (pk >= 0) { const z0 = pk % n2[2], q0 = (pk - z0) / n2[2], y0 = q0 % n2[1], x0 = (q0 - y0) / n2[1]; dx0 = x - x0; dy0 = y - y0; dz0 = z - z0; } else if (dep.has(k)) { const d = dep.get(k).d; dx0 = d.x; dy0 = d.y; dz0 = d.z; } const n0 = Math.hypot(dx0, dy0, dz0) || 1;
    for (const [dx, dy, dz, l] of VOIS) {
      const X = x + dx, Y = y + dy, Z = z + dz; if (X < 1 || Y < 1 || Z < 1 || X >= n2[0] - 1 || Y >= n2[1] - 1 || Z >= n2[2] - 1) continue; const j = c2(X, Y, Z); if (clos[j]) continue;
      const D = dist[cel(X * 2, Y * 2, Z * 2)], g = dGaine[j], wx = O[0] + X * G2, wy = O[1] + Y * G2, wz = O[2] + Z * G2;
      let m = 0.7; if (D < r + 0.004) m += 50 + (r + 0.004 - D) * 3000; if (g < r + 0.001) m += 8 + (r - g) * 250; else if (g < r + 0.022) m -= 0.12; else m += 0.12;
      if (D > 0.05) m += 0.35; if (interdit(wx, wy, wz)) m += 12;
      const cs = (dx * dx0 + dy * dy0 + dz * dz0) / (n0 * Math.hypot(dx, dy, dz)), c = ouvert[k] + l * m + (cs > 0.99 ? 0 : cs > 0.65 ? 0.012 : cs > 0.4 ? 0.05 : 0.2);
      if (c < ouvert[j]) { ouvert[j] = c; vient[j] = k; push(c + h(X, Y, Z), j); }
    }
  }
  if (fin === null) return null;
  const l = []; for (let k = fin; k >= 0; k = vient[k]) { const z = k % n2[2], q = (k - z) / n2[2], y = q % n2[1], x = (q - y) / n2[1]; l.push(new THREE.Vector3(O[0] + x * G2, O[1] + y * G2, O[2] + z * G2)); if (dep.has(k) && vient[k] < 0) { l.reverse(); return { l, s: dep.get(k), f: but.get(fin), prix: mf }; } }
  return null;
}
const point = (p, d) => ({ vers: null, ang: 0, prix: 0, p, d, tete: p });
const lot = {}, gaines = {};
const reposer = (sauf) => { dGaine.fill(1); for (const [k, L] of Object.entries(gaines)) if (k !== sauf) for (const [p, r] of L) pose(p, r); };
const ordre = [...LIENS].sort((a, b) => (b.opt.tunnel ? 1 : 0) - (a.opt.tunnel ? 1 : 0) || P[a.a].p.distanceTo(P[a.b].p) - P[b.a].p.distanceTo(P[b.b].p));
for (const tour of [0, 1, 2]) for (const l of ordre) {
  if (tour) reposer(l.id); // chacun cherche de nouveau, les autres en place
  const r = RB[l.t], A = bouts(P[l.a], r, NU.test(l.a), l.opt.va, l.opt.ca), Z = bouts(P[l.b], r, NU.test(l.b), l.opt.vb, l.opt.cb); let s, f, via = [], tenus = [], prix = 0;
  if (l.opt.tunnel) { // la boucle : bouts cherchés, milieu tenu par les entretoises
    const T = l.opt.tunnel, a = T[0], z = T.at(-1), av = V(a.p).addScaledVector(V(a.d), -0.07), ap = V(z.p).addScaledVector(V(z.d), 0.05);
    const c1 = chemin(A, [point(av, V(a.d))], r), c3 = chemin([point(ap, V(z.d))], Z, r); s = c1.s; f = c3.f; via = [...c1.l.slice(1), ...T.map((q) => V(q.p)), ...c3.l.slice(0, -1)]; tenus = T.filter((q) => q.d); prix = c1.prix + c3.prix;
  } else { const c = chemin(A, Z, r); if (!c) { dit('PAS DE CHEMIN', l.id); continue; } s = c.s; f = c.f; via = c.l.slice(1, -1); prix = c.prix; }
  lot[l.id] = { l, r, s, f, via, tenus };
  const L = [s.p, s.tete, ...via, f.tete, f.p], ech = []; for (let i = 1; i < L.length; i++) { const n = Math.ceil(L[i].distanceTo(L[i - 1]) / 0.01); for (let k = 0; k < n; k++) ech.push(L[i - 1].clone().lerp(L[i], k / n)); }
  gaines[l.id] = [[ech, r], ...[[P[l.a], s], [P[l.b], f]].map(([q, x]) => [[0.2, 0.5, 0.8].map((t) => q.p.clone().lerp(x.tete, t)), 1.3 * r])]; if (!tour) for (const [p, x] of gaines[l.id]) pose(p, x);
  if (tour === 2) dit(l.id.padEnd(12), `${l.a} → ${l.b}`.padEnd(42), `${couloir(L).toFixed(2)} m`, `prix ${prix.toFixed(2)}`, `bouts ${s.ang} ${f.ang}`, s.pire < 0 || f.pire < 0 ? `BOUT SERRÉ ${[s.pire, f.pire].map((v) => ((v ?? 0) * 1000).toFixed(0))}` : '');
}
// ---------------------------------------------------------------- 3. tension de tous les boyaux ensemble
function tendre(b) {
  const { r, s, f, via, tenus } = b, c = new THREE.CatmullRomCurve3([s.p, s.tete, ...via, f.tete, f.p], false, 'centripetal'), L = c.getLength(), n = Math.max(10, Math.min(260, Math.round(L / Math.max(0.011, 1.1 * r)))), p = c.getSpacedPoints(n), o = p.map((v) => v.clone()), seg = L / n, fixe = new Set([0, n]), k = Math.max(1, Math.round((3 * r) / seg));
  for (let j = 1; j <= k; j++) { p[j].copy(s.p).addScaledVector(s.d, seg * j); p[n - j].copy(f.p).addScaledVector(f.d, seg * j); fixe.add(j); fixe.add(n - j); }
  for (const t of tenus) { let i = 0, m = 9; p.forEach((q, j) => { const e = q.distanceTo(V(t.p)); if (e < m) { m = e; i = j; } }); for (const j of [-2, -1, 0, 1, 2]) { p[i + j].copy(V(t.p)).addScaledVector(V(t.d), j * seg); fixe.add(i + j); } }
  // la boucle garde l'ampleur du dessin entre les entretoises ; ailleurs, un peu de tension
  const ti = tenus.map((t) => p.reduce((a, q, j) => (q.distanceTo(V(t.p)) < p[a].distanceTo(V(t.p)) ? j : a), 0)), libreA = ti.length > 1 ? ti[0] : n, libreB = ti.length > 1 ? ti.at(-1) : 0;
  const m = new THREE.Vector3(), v = new THREE.Vector3(), courbe = r < 0.012 ? 6.5 : 5.2, w = tenus.length ? 0.02 : 0.012;
  const pas = (it) => {
    for (let i = 2; i <= n - 2; i++) if (!fixe.has(i)) { m.copy(p[i - 1]).add(p[i + 1]).multiplyScalar(4).sub(p[i - 2]).sub(p[i + 2]).multiplyScalar(1 / 6); p[i].lerp(m, it < 700 ? 0.85 : 0.25).lerp(o[i], it < 150 ? 0.05 : it < 600 ? w * 0.5 : 0); }
    if (it > 60) for (let i = 1; i < n; i++) if (!fixe.has(i) && (i < libreA || i > libreB)) { m.copy(p[i - 1]).add(p[i + 1]).multiplyScalar(0.5); p[i].lerp(m, 0.06); } // un peu de tension
    for (const e of [2, 4, 7]) { const an = (e * seg) / (2 * courbe * r); if (an > 1.3 || e > n) continue; const c0 = 2 * courbe * r * Math.sin(an); for (let i = 0; i + e <= n; i++) { v.copy(p[i + e]).sub(p[i]); const l = v.length() || 1e-6; if (l >= c0) continue; const a = fixe.has(i), z = fixe.has(i + e); if (a && z) continue; const q = ((l - c0) / l) * (a || z ? 0.9 : 0.45); if (!a) p[i].addScaledVector(v, q); if (!z) p[i + e].addScaledVector(v, -q); } }
    for (let i = 2; i <= n - 2; i++) if (!fixe.has(i)) { const { d, i: j } = libre(p[i]), mini = r + 0.0035; if (j >= 0 && d < mini && d > 1e-5) { v.set(p[i].x - pts[j], p[i].y - pts[j + 1], p[i].z - pts[j + 2]).multiplyScalar((mini - d) / d); p[i].add(v); } }
  };
  // deux nœuds voisins glissent l'un vers l'autre avec la tension : on les répartit de nouveau de temps en temps
  return { p, r, seg, fixe, pas, id: b.l.id };
}
const bras3 = (p, q, r) => { const n = Math.max(3, Math.ceil(p.distanceTo(q) / (0.9 * r))), A = [...Array(n + 1)].map((_, i) => p.clone().lerp(q, i / n)); return { p: [A[0], ...A, A[n]], r: 1.3 * r, fixe: { has: () => true } }; };
const B3 = Object.values(lot).map(tendre), emb = Object.values(lot).flatMap((b) => [[P[b.l.a], b.s], [P[b.l.b], b.f]].map(([q, x]) => bras3(q.p, x.p, b.r)));
for (let it = 0; it < 860; it++) { for (const b of B3) b.pas(it); if (it > 30) for (let k = it > 720 ? 3 : 1; k--;) ecarter([...B3, ...emb]); }
// la boucle monte sans vague de la tablette au premier trou : une seule courbe tangente aux deux bouts
for (const b of B3) { const { tenus } = lot[b.id]; if (tenus.length < 2) continue; let z = 0; b.p.forEach((q, j) => { if (q.distanceTo(V(tenus[0].p)) < b.p[z].distanceTo(V(tenus[0].p))) z = j; }); const a = 2; z -= 2; const A = b.p[a].clone(), Z = b.p[z].clone(), l = A.distanceTo(Z) * 0.9, da = b.p[a].clone().sub(b.p[a - 1]).setLength(l), dz = V(tenus[0].d).setLength(l);
  for (let i = a + 1; i < z; i++) { const t = (i - a) / (z - a), t2 = t * t, t3 = t2 * t; b.p[i].copy(A).multiplyScalar(2 * t3 - 3 * t2 + 1).addScaledVector(da, t3 - 2 * t2 + t).addScaledVector(Z, 3 * t2 - 2 * t3).addScaledVector(dz, t3 - t2); } }
dit('tendus');
// ---------------------------------------------------------------- 4. attaches : là où au moins deux boyaux filent côte à côte
const attaches = [];
{
  const S = B3.map((b) => { const L = [0]; b.p.forEach((q, i) => { if (i) L.push(L[i - 1] + q.distanceTo(b.p[i - 1])); }); return { b, L }; });
  const tg = (b, i) => b.p[Math.min(i + 1, b.p.length - 1)].clone().sub(b.p[Math.max(i - 1, 0)]).normalize();
  for (const { b, L } of S) for (let s = 0.22; s < L.at(-1) - 0.18; s += 0.06) {
    const i = L.findIndex((v) => v >= s), c = b.p[i], d = tg(b, i); if (attaches.some((a) => V(a.c).distanceTo(c) < 0.24)) continue;
    const g = [{ r: b.r, q: c }];
    for (let tour = 0; tour < 3; tour++) for (const o of B3) { if (g.some((x) => x.o === o) || o === b) continue; let k = -1, m = 1; o.p.forEach((q, j) => { const e = Math.abs(q.clone().sub(c).dot(d)); if (e < 0.012 && q.distanceTo(c) < 0.09) { const h = Math.min(...g.map((x) => x.q.distanceTo(q) - x.r - o.r)); if (h < m) { m = h; k = j; } } }); if (k > 0 && m < 0.012 && Math.abs(tg(o, k).dot(d)) > 0.94) g.push({ r: o.r, q: o.p[k], o }); }
    if (g.length < 2 || g.length > 7) continue;
    const cc = g.reduce((a, x) => a.add(x.q), new THREE.Vector3()).multiplyScalar(1 / g.length), x = V(Math.abs(d.y) < 0.9 ? [0, 1, 0] : [1, 0, 0]).cross(d).normalize(), z = x.clone().cross(d), Q = [];
    for (const y of g) { const e = y.q.clone().sub(cc), u = e.dot(x), v = e.dot(z); for (let k = 0; k < 12; k++) { const a = (k / 12) * 2 * Math.PI; Q.push([u + Math.cos(a) * (y.r + 0.0003), v + Math.sin(a) * (y.r + 0.0003)]); } }
    Q.sort((a, e) => a[0] - e[0] || a[1] - e[1]); const cr = (o, a, e) => (a[0] - o[0]) * (e[1] - o[1]) - (a[1] - o[1]) * (e[0] - o[0]), demi = (l) => { const h = []; for (const q of l) { while (h.length > 1 && cr(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
    const h = [...demi(Q), ...demi([...Q].reverse())]; if (h.some(([u, v]) => libre(cc.clone().addScaledVector(x, u).addScaledVector(z, v)).d < 0.002)) continue;
    attaches.push({ c: cc.toArray(), d: d.toArray(), h: h.flat() });
  }
}
// ---------------------------------------------------------------- bilan
const f4 = (v) => Math.round(v * 1e4) / 1e4, D = {};
for (const b of B3) { const x = lot[b.id]; let pire = 1, ou = null, pli = 99; b.p.forEach((q, i) => { if (!b.fixe.has(i)) { const d = libre(q).d - b.r; if (d < pire) { pire = d; ou = q; } } if (i > 1 && i < b.p.length - 2) { const u = b.p[i].clone().sub(b.p[i - 2]), v = b.p[i + 2].clone().sub(b.p[i]), a = u.angleTo(v); if (a > 1e-3) pli = Math.min(pli, (u.length() + v.length()) / 2 / a / b.r); } });
  if (pire < 0 || pli < 4.2) dit(b.id, `métal ${(pire * 1000).toFixed(1)} mm`, pire < 0 ? ou.toArray().map((v) => v.toFixed(2)).join(' ') : '', `rayon ${pli.toFixed(1)} r`);
  D[b.id] = { ...(x.s.vers ? { a: x.s.vers.map(f4), ca: x.s.ang } : {}), ...(x.f.vers ? { b: x.f.vers.map(f4), cb: x.f.ang } : {}), p: b.p.flatMap((q) => q.toArray().map(f4)) }; }
D.attaches = attaches.map((a) => ({ c: a.c.map(f4), d: a.d.map(f4), h: a.h.map(f4) }));
writeFileSync(new URL('./boyaux.data.js', import.meta.url), `// Écrit par calculer.mjs : trajets des boyaux de P028 (p : points ; a, b : sens des coudes ; ca, cb : angles), attaches des faisceaux. Repère du mât (m).\nexport const DATA = ${JSON.stringify(D).replace(/"([a-z]+\d*)":(?=[{[]\s*["{])/g, '\n"$1":')};\n`);
dit(B3.length, 'boyaux,', attaches.length, 'attaches');
