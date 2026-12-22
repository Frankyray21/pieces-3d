// Pièces qui ne touchent rien : les triangles de la vue sont groupés en morceaux (sommets communs), puis les morceaux voisins sont réunis
// (cellules de 6 mm qui se touchent). Tout ce qui reste détaché du plus gros groupe est listé avec sa place, sa taille et ses repères.
//   node src/refonte/_du311/outils/flottants.mjs [du311] [P010] [jeu en mm, 6 par défaut]
import * as THREE from 'three';
import { buildProcedural } from '../../../viewer/assembly.js';
const eq = process.argv[2] || 'du311', vue = process.argv[3] || 'P010', H = (+(process.argv[4] || 6)) / 1000, B = (await import(`../../${eq}/index.js`)).default;
const m = buildProcedural(B, vue, { ensemble: true }); m.root.updateMatrixWorld(true);
const pere = [], trouve = (a) => { while (pere[a] !== a) a = pere[a] = pere[pere[a]]; return a; }, unir = (a, b) => { a = trouve(a); b = trouve(b); if (a !== b) pere[b] = a; };
const info = [], G = new Map(), cle = (i, j, k) => (i + 2000) * 16777216 + (j + 500) * 4096 + k + 1000, M = new THREE.Matrix4(), I = new THREE.Matrix4(), t = [0, 1, 2].map(() => new THREE.Vector3());
const nom = (o) => { const c = []; for (let q = o; q; q = q.parent) if (q.userData.partRef) c.unshift(q.userData.partRef); return c.join('/') || '-'; };
m.root.traverse((o) => {
  if (!o.isMesh || !o.geometry.attributes.position) return; const P = o.geometry.attributes.position, X = o.geometry.index?.array, n = X ? X.length : P.count, w = new Map(), id = new Int32Array(P.count);
  for (let i = 0; i < P.count; i++) { const k = `${Math.round(P.getX(i) * 2e4)},${Math.round(P.getY(i) * 2e4)},${Math.round(P.getZ(i) * 2e4)}`; let v = w.get(k); if (v === undefined) w.set(k, v = i); id[i] = v; }
  const f = new Int32Array(P.count).map((_, i) => i), tr = (a) => { while (f[a] !== a) a = f[a] = f[f[a]]; return a; };
  for (let i = 0; i < n; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => tr(id[X ? X[i + k] : i + k])); f[b] = a; f[tr(c)] = a; }
  for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
    M.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(k, I); M.multiply(I); } const num = new Map();
    for (let i = 0; i < n; i += 3) {
      const r = tr(id[X ? X[i] : i]); let g = num.get(r); if (g === undefined) { g = pere.length; pere.push(g); info.push({ nom: nom(o), mat: [].concat(o.material)[0]?.name, b: new THREE.Box3() }); num.set(r, g); }
      t.forEach((v, j) => { v.fromBufferAttribute(P, X ? X[i + j] : i + j).applyMatrix4(M); info[g].b.expandByPoint(v); });
      const e = Math.max(1, Math.ceil(Math.max(t[0].distanceTo(t[1]), t[1].distanceTo(t[2]), t[2].distanceTo(t[0])) / H));
      for (let a = 0; a <= e; a++) for (let b = 0; b <= e - a; b++) { const u = a / e, v = b / e, s = 1 - u - v, c = cle(...['x', 'y', 'z'].map((q) => Math.floor((t[0][q] * u + t[1][q] * v + t[2][q] * s) / H))); const h = G.get(c); if (h === undefined) G.set(c, g); else unir(h, g); }
    }
  }
});
for (const [c, g] of G) for (const d of [1, 4096, 16777216, 4097, 16777217, 16781312, 16781313, 4095, 16777215, 16773120]) { const h = G.get(c + d); if (h !== undefined) unir(g, h); }
const L = new Map(); info.forEach((x, i) => { const r = trouve(i); if (!L.has(r)) L.set(r, { n: 0, b: new THREE.Box3(), noms: new Set() }); const l = L.get(r); l.n++; l.b.union(x.b); l.noms.add(`${x.nom} ${x.mat || ''}`); });
const s = new THREE.Vector3(), c = new THREE.Vector3(), tri = [...L.values()].sort((a, b) => b.b.getSize(s).length() - a.b.getSize(c).length());
console.log(`${info.length} morceaux, ${tri.length - 1} groupes détachés`);
for (const l of tri.slice(1)) { l.b.getSize(s); l.b.getCenter(c); console.log(`${s.toArray().map((v) => (v * 1000).toFixed(0)).join('×')} mm à ${c.toArray().map((v) => v.toFixed(3)).join(' ')} : ${[...l.noms].slice(0, 4).join(' ; ')}`); }
