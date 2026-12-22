// Preuve au sommet près des bouts que audit-raccords.mjs dit LIBRE : depuis l'anneau du bout de la gaine, suit les morceaux qui se touchent (distance
// d'un sommet à un triangle, dans les deux sens) jusqu'à une pièce de la machine, et donne chaque jeu en millimètres (0,0 : les pièces se pénètrent ou se touchent).
//   node src/refonte/_du311/outils/preuve-bouts.mjs <eq> <feuille> [audit.json | "x,y,z;…"] [jeu max en mm, 1 par défaut]
import { readFileSync, existsSync } from 'node:fs';
import * as THREE from 'three';
import { buildProcedural } from '../../../viewer/assembly.js';
const [eq, vue, src, jeu = '1'] = process.argv.slice(2), B = (await import(`../../${eq}/index.js`)).default, V = THREE.Vector3;
const r = buildProcedural(B, vue).root; r.updateMatrixWorld(true);
const pts = existsSync(src) ? (() => { const j = JSON.parse(readFileSync(src, 'utf8')), o = []; (function f(x) { if (Array.isArray(x)) x.forEach(f); else if (x && typeof x === 'object') { if (x.v === 'LIBRE' || x.verdict === 'LIBRE') o.push(x.c || x.p || x.a); else Object.values(x).forEach(f); } })(j); return o; })() : src.split(';').map((p) => p.split(',').map(Number));
const RAY = 0.24, SOUPLE = /hose|boyau/i;
// morceaux d'un seul tenant dans la boule de chaque bout
const lots = pts.map((p) => ({ p: new V(...p), m: [] }));
const t = [new V(), new V(), new V()];
r.traverse((o) => {
  if (!o.isMesh) return; const g = o.geometry, P = g.attributes.position, X = g.index, n = X ? X.count : P.count; let a = o; while (a && !a.userData.assemblyId) a = a.parent;
  const Ms = []; if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { const m = new THREE.Matrix4(); o.getMatrixAt(i, m); Ms.push(m.premultiply(o.matrixWorld)); } else Ms.push(o.matrixWorld);
  for (const M of Ms) { if (!g.boundingSphere) g.computeBoundingSphere(); const s = g.boundingSphere.clone().applyMatrix4(M), ici = lots.filter((l) => s.center.distanceTo(l.p) < s.radius + RAY); if (!ici.length) continue;
    const id = new Map(), pere = [], S = [], T = [], f = (x) => { while (pere[x] !== x) x = pere[x] = pere[pere[x]]; return x; };
    for (let i = 0; i < n; i++) { const q = new V().fromBufferAttribute(P, X ? X.getX(i) : i).applyMatrix4(M), k = `${Math.round(q.x * 5e4)},${Math.round(q.y * 5e4)},${Math.round(q.z * 5e4)}`; let w = id.get(k); if (w === undefined) { w = S.length; id.set(k, w); S.push(q); pere.push(w); } T.push(w); }
    for (let i = 0; i < n; i += 3) { pere[f(T[i])] = f(T[i + 1]); pere[f(T[i + 1])] = f(T[i + 2]); }
    const par = new Map(); for (let i = 0; i < n; i += 3) { if (T[i] === T[i + 1] || T[i + 1] === T[i + 2] || T[i] === T[i + 2]) continue; const k = f(T[i]); if (!par.has(k)) par.set(k, { tri: [], b: new THREE.Box3(), mat: o.material.name, piece: a?.userData.assemblyId, souple: SOUPLE.test(o.material.name) }); const c = par.get(k); c.tri.push([S[T[i]], S[T[i + 1]], S[T[i + 2]]]); for (let q = 0; q < 3; q++) c.b.expandByPoint(S[T[i + q]]); }
    for (const c of par.values()) for (const l of ici) if (c.b.distanceToPoint(l.p) < RAY) l.m.push(c); } });
const tri = new THREE.Triangle(), q = new V(), proche = (p, m, lim) => { let d = lim; for (const [a, b, c] of m.tri) { tri.set(a, b, c); tri.closestPointToPoint(p, q); d = Math.min(d, q.distanceTo(p)); if (!d) break; } return d; };
const ray = new THREE.Ray(), dir = new V();
/** Jeu entre deux morceaux près de p : 0 s'ils se coupent (une arête de l'un traverse un triangle de l'autre). */
function ecart(A, B2, p) {
  let d = 0.02; if (!A.b.clone().expandByScalar(d).intersectsBox(B2.b)) return d;
  for (const [X, Y] of [[A, B2], [B2, A]]) { const bb = Y.b.clone().expandByScalar(d); for (const u of X.tri) for (let i = 0; i < 3; i++) { const a = u[i], b = u[(i + 1) % 3]; if (a.distanceTo(p) > RAY && b.distanceTo(p) > RAY) continue; if (bb.containsPoint(a)) d = Math.min(d, proche(a, Y, d)); dir.copy(b).sub(a); const l = dir.length(); if (l < 1e-6) continue; ray.set(a, dir.multiplyScalar(1 / l)); if (!ray.intersectsBox(Y.b) && !Y.b.containsPoint(a)) continue; for (const w of Y.tri) if (ray.intersectTriangle(w[0], w[1], w[2], false, q) && q.distanceTo(a) <= l) return 0; } }
  return d;
}
let bons = 0;
for (const l of lots) {
  const gaine = l.m.filter((m) => m.souple).map((m) => [proche(l.p, m, 0.05), m]).sort((a, b) => a[0] - b[0])[0]?.[1], vu = new Set([gaine]), file = [[gaine, '', 0, 0]]; let ok = null;
  const debut = (m) => m.tri.some((u) => u.some((s) => s.distanceTo(l.p) < 0.06));
  // toujours le plus petit jeu d'abord : la chaîne trouvée est celle dont le pire jeu est le plus faible
  const reste = l.m.filter((o) => !o.souple), faits = [[gaine, '', 0]], C = [];
  const voisins = (m, ch, n) => { for (const o of reste) { if (vu.has(o) || (!n && !debut(o))) continue; const d = ecart(m, o, l.p) * 1000; if (d <= +jeu) C.push([d, o, ch, n]); } };
  void file; void faits; voisins(gaine, '', 0);
  while (C.length && !ok) { C.sort((a, b) => a[0] - b[0]); const [d, o, ch, n] = C.shift(); if (vu.has(o)) continue; vu.add(o); const T = o.b.getSize(new V()).length(), c = `${ch} → ${o.mat} ${o.piece || ''} ${(T * 1000).toFixed(0)} mm (jeu ${d.toFixed(1)})`; if (T > 0.16 && !(/zinc|brass/i.test(o.mat) && T < 0.25)) ok = c; else voisins(o, c, n + 1); }
  if (ok) bons++; console.log(l.p.toArray().map((v) => v.toFixed(3)).join(' '), ok ? 'TENU' : 'À VOIR', ok || `suivi : ${vu.size - 1} morceaux`);
}
console.log(`${bons} sur ${lots.length} tenus`);
