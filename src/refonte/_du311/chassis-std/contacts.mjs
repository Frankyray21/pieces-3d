// Machine montée : boyau contre boyau et boyau dans une pièce, sur les maillages eux-mêmes (toutes les feuilles, pas seulement les tracés calculés).
//   node src/refonte/_du311/chassis-std/contacts.mjs [P010|P208|P164|P028…] [jeu en mm, 1,5 par défaut]
// Boyau contre boyau : distance entre axes plus petite que la somme des rayons. Boyau dans une pièce : l'axe perce la surface (« perce »), ou une
// surface entre dans la gaine (« mord »). Les bouts (quatre rayons) et les boyaux du même té ne comptent pas.
import * as THREE from 'three';
import { buildProcedural } from '../../../viewer/assembly.js';
import B from '../../du311-std/index.js';
const vue = process.argv[2] || 'P010', jeu = (+(process.argv[3] ?? 1.5)) / 1000, SOUPLE = /hose|boyau|rubber|caoutchouc|gaine|flex|tresse|pushlok/i;
const m = buildProcedural(B, vue, { ensemble: true }); m.root.updateMatrixWorld(true);
const boy = [], tri = [], M = new THREE.Matrix4(), I = new THREE.Matrix4(), v = new THREE.Vector3();
const nom = (o) => { const c = []; let id = ''; for (let q = o; q; q = q.parent) { if (q.userData.circuitFrom) id = ` ${q.userData.circuitFrom}>${q.userData.circuitTo ?? ''}`; if (q.userData.partRef) c.unshift(q.userData.partRef); } return c.join('/') + id; };
/** Morceaux d'un tuyau : lignes centrales, couche par couche. */
function tubes(P, X, n, piece) {
  const cle = new Map(), W = [], S = []; for (let i = 0; i < P.length; i += 3) { const k = [P[i], P[i + 1], P[i + 2]].map((x) => Math.round(x * 5e4)).join(); let w = cle.get(k); if (w === undefined) { w = S.length; cle.set(k, w); S.push([P[i], P[i + 1], P[i + 2]]); } W.push(w); }
  const A = S.map(() => new Set()), E = new Map();
  for (let i = 0; i < n; i += 3) for (let k = 0; k < 3; k++) { const a = W[X ? X[i + k] : i + k], b = W[X ? X[i + (k + 1) % 3] : i + (k + 1) % 3]; if (a === b) continue; A[a].add(b); A[b].add(a); const c = a < b ? `${a},${b}` : `${b},${a}`; E.set(c, (E.get(c) || 0) + 1); }
  const bord = new Map(); for (const [c, q] of E) if (q === 1) { const [a, b] = c.split(',').map(Number); for (const [x, y] of [[a, b], [b, a]]) { if (!bord.has(x)) bord.set(x, []); bord.get(x).push(y); } }
  const vu = new Set(), faits = new Set();
  for (const s of bord.keys()) {
    if (vu.has(s)) continue; const l = [], pile = [s]; vu.add(s); while (pile.length) { const x = pile.pop(); l.push(x); for (const y of bord.get(x)) if (!vu.has(y)) { vu.add(y); pile.push(y); } }
    if (l.length < 3 || faits.has(s)) continue;
    const cen = (t) => t.reduce((a, w) => a.map((x, k) => x + S[w][k] / t.length), [0, 0, 0]), ligne = [], fait = new Set(l); let co = l;
    while (co.length) { ligne.push(new THREE.Vector3(...cen(co))); const su = []; for (const a of co) for (const b of A[a]) if (!fait.has(b)) { fait.add(b); su.push(b); } co = su; }
    for (const w of fait) faits.add(w);
    const r = l.reduce((a, w) => a + v.set(...S[w]).distanceTo(ligne[0]), 0) / l.length; let L = 0; ligne.forEach((q, i) => { if (i) L += q.distanceTo(ligne[i - 1]); });
    if (ligne.length > 2 && L > 5 * r && r < 0.09 && r > 0.003) boy.push({ piece, r, L, p: ligne });
  }
}
m.root.traverse((o) => {
  if (!o.isMesh || !o.geometry.attributes.position) return; const g = o.geometry, Q = g.attributes.position, X = g.index?.array, n = X ? X.length : Q.count, mat = [].concat(o.material)[0]?.name || '', sou = SOUPLE.test(mat);
  for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
    M.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(k, I); M.multiply(I); }
    const P = new Float64Array(Q.count * 3); for (let i = 0; i < Q.count; i++) { v.fromBufferAttribute(Q, i).applyMatrix4(M); P[3 * i] = v.x; P[3 * i + 1] = v.y; P[3 * i + 2] = v.z; }
    if (sou) tubes(P, X, n, nom(o)); else tri.push({ P, X, n, piece: nom(o), mat });
  }
});
// ------------------------------------------------ échantillons des axes, grille de 5 cm
const T0 = 0.05, G = new Map(), cl = (x, y, z) => Math.floor(x / T0 + 200) * 1048576 + Math.floor(y / T0 + 200) * 1024 + Math.floor(z / T0 + 200);
boy.forEach((b, i) => { b.s = []; let s = 0; b.p.forEach((q, j) => { if (!j) return; const a = b.p[j - 1], l = a.distanceTo(q), n = Math.max(1, Math.ceil(l / Math.min(0.006, b.r * 0.5))); for (let k = 0; k < n; k++) { const x = a.clone().lerp(q, k / n), t = s + (l * k) / n; b.s.push({ x, t, i, bout: t < 6.5 * b.r || t > b.L - 6.5 * b.r }); } s += l; }); for (const e of b.s) { const k = cl(e.x.x, e.x.y, e.x.z); if (!G.has(k)) G.set(k, []); G.get(k).push(e); } });
const pire = new Map(), noter = (t, k, e, x) => { const o = t.get(k); if (!o || e > o.e) t.set(k, { e, x }); };
const ext = (b) => [b.p[0], b.p.at(-1)];
boy.forEach((b, i) => { for (const e of b.s) for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (let d = -1; d <= 1; d++) for (const f of G.get(cl(e.x.x + a * T0, e.x.y + c * T0, e.x.z + d * T0)) || []) {
  if (f.i <= i) continue; const o = boy[f.i], p = b.r + o.r - e.x.distanceTo(f.x); if (p <= jeu) continue;
  if (e.bout && f.bout && ext(b).some((x) => ext(o).some((y) => x.distanceTo(y) < 5 * Math.max(b.r, o.r)))) continue; noter(pire, `${i},${f.i}`, p, e.x);
} });
console.log(`${vue} : ${boy.length} boyaux, ${pire.size} contacts entre boyaux`);
for (const [k, o] of [...pire].sort((a, b) => b[1].e - a[1].e)) { const [i, j] = k.split(',').map(Number); console.log(`  ${(o.e * 1000).toFixed(1).padStart(5)} mm  ${boy[i].piece} × ${boy[j].piece}  à ${o.x.toArray().map((x) => x.toFixed(3)).join(' ')}`); }
// ------------------------------------------------ pièces : triangles contre axes
const dans = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), T = new THREE.Triangle(), q = new THREE.Vector3(), ray = new THREE.Ray(), h = new THREE.Vector3();
for (const t of tri) for (let i = 0; i < t.n; i += 3) {
  const f = (w, k) => { const j = 3 * (t.X ? t.X[i + k] : i + k); return w.set(t.P[j], t.P[j + 1], t.P[j + 2]); }; f(a, 0); f(b, 1); f(c, 2); T.set(a, b, c);
  const lo = [0, 1, 2].map((k) => Math.floor((Math.min(a.getComponent(k), b.getComponent(k), c.getComponent(k)) - 0.04) / T0)), hi = [0, 1, 2].map((k) => Math.floor((Math.max(a.getComponent(k), b.getComponent(k), c.getComponent(k)) + 0.04) / T0));
  for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) for (const e of G.get(cl((x + 0.5) * T0, (y + 0.5) * T0, (z + 0.5) * T0)) || []) {
    if (e.bout) continue; const o = boy[e.i], p = o.r - T.closestPointToPoint(e.x, q).distanceTo(e.x); if (p > jeu) noter(dans, `${e.i}|${t.piece}|${t.mat}`, p, e.x);
  }
}
const L = [...dans].map(([k, o]) => { const [i, p, mt] = k.split('|'); return { b: boy[+i], p, mt, ...o }; }).sort((x, y) => y.e / y.b.r - x.e / x.b.r);
console.log(`${L.length} boyaux dans une pièce, dont ${L.filter((x) => x.e > 0.35 * x.b.r).length} de plus d'un tiers de rayon`);
for (const x of L) console.log(`  ${(x.e * 1000).toFixed(1).padStart(5)} mm (${(x.e / x.b.r).toFixed(2)} r)  ${x.b.piece} → ${x.p} ${x.mt}  à ${x.x.toArray().map((u) => u.toFixed(3)).join(' ')}`);
