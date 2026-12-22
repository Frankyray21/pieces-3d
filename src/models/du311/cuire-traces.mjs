// Cuit les tracés des boyaux de la DU311-TK (parts/_boyaux.js) dans parts/_traces.js : chaque boyau est posé par
// parts/_corde.js au contact des vrais triangles de la machine (et des boyaux déjà posés), dans l'assemblage le plus
// complet où il paraît, puis ramené dans son repère. À relancer après tout changement de prise, de via ou de pièce voisine.
//   node src/models/du311/cuire-traces.mjs            tous les boyaux
//   node src/models/du311/cuire-traces.mjs P264 P412  seulement les clés qui commencent ainsi
import { readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildProcedural } from '../../viewer/assembly.js';
import MODELES from './index.js';
import { latte } from './parts/_corde.js';

const ICI = new URL('./parts/_traces.js', import.meta.url);
const args = process.argv.slice(2), voulu = (k) => !args.length || args.some((a) => k.startsWith(a));
const TRACES = (await import(`./parts/_traces.js?${Date.now()}`)).TRACES;
const neuf = { ...TRACES }, faits = new Set();
// Du plus complet au plus simple : une clé n'est cuite qu'une fois, là où toutes ses voisines sont présentes.
const CADRES = (process.env.CADRES || 'P010,P186,P032,P242,P274,P168,P024,P400').split(',').concat(Object.keys(MODELES).filter((k) => /^P\d+$/.test(k)));
globalThis.CUISSON_DU311 = {};

const C = 0.02, cleCase = (x, y, z) => (x + 4096) * 67108864 + (y + 4096) * 8192 + (z + 4096);
for (const cadre of [...new Set(CADRES)]) {
  if (!MODELES[cadre]) continue;
  if (args.length && args.every((a) => [...faits].some((k) => k.startsWith(a)))) break;
  const model = buildProcedural(MODELES, cadre);
  model.root.updateMatrixWorld(true);
  const tous = [];
  model.root.traverse((o) => { if (o.userData.axe) tous.push(o); });
  const vus = new Set(), L = tous.filter((o) => { const k = o.userData.axe.cle; if (faits.has(k) || vus.has(k) || !voulu(k)) return false; vus.add(k); return true; });
  if (!L.length) continue;
  // Triangles proches des boyaux à cuire (gaines provisoires exclues), rangés dans une grille.
  const zone = L.map((o) => { const b = new THREE.Box3(); const { a, b: b2, o: op } = o.userData.axe; for (const p of [a.p, b2.p, ...(op.via ?? []).map((v) => new THREE.Vector3(...(v.isVector3 ? v.toArray() : v)))]) b.expandByPoint(p.clone().applyMatrix4(o.matrixWorld)); return b.expandByScalar(0.35); });
  const T = [], grille = new Map(), v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], bt = new THREE.Box3(), bc = new THREE.Box3(), tri = new THREE.Triangle();
  model.root.traverse((o) => {
    if (!o.isMesh || o.userData.isEdges || !o.geometry?.attributes?.position) return;
    let moi = null, saute = false; for (let q = o; q; q = q.parent) { if (q.userData.axe) { moi = q; if (q.userData.axe.gaine === o) saute = true; } }
    if (saute) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const Ms = []; if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { const m = new THREE.Matrix4(); o.getMatrixAt(i, m); Ms.push(m.premultiply(o.matrixWorld)); } else Ms.push(o.matrixWorld);
    const P = o.geometry.attributes.position, I = o.geometry.index, nt = (I ?? P).count / 3;
    for (const M of Ms) {
      bt.copy(o.geometry.boundingBox).applyMatrix4(M); const zs = zone.filter((z) => z.intersectsBox(bt)); if (!zs.length) continue;
      for (let t = 0; t < nt; t++) {
        for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(P, I ? I.getX(t * 3 + k) : t * 3 + k).applyMatrix4(M);
        bt.makeEmpty(); for (const q of v) bt.expandByPoint(q);
        const z1 = zs.filter((z) => z.intersectsBox(bt)); if (!z1.length) continue;
        const id = T.push({ t: new THREE.Triangle(v[0].clone(), v[1].clone(), v[2].clone()), moi }) - 1; tri.set(...v);
        const cases = new Set();
        for (const z of z1) {
          const lo = bt.min.clone().max(z.min).divideScalar(C).floor(), hi = bt.max.clone().min(z.max).divideScalar(C).floor(), gros = hi.x - lo.x + hi.y - lo.y + hi.z - lo.z > 3;
          for (let x = lo.x; x <= hi.x; x++) for (let y = lo.y; y <= hi.y; y++) for (let w = lo.z; w <= hi.z; w++) {
            const k = cleCase(x, y, w); if (cases.has(k)) continue;
            if (gros) { bc.min.set(x * C, y * C, w * C); bc.max.set((x + 1) * C, (y + 1) * C, (w + 1) * C); if (!bc.intersectsTriangle(tri)) continue; }
            cases.add(k); let l = grille.get(k); if (!l) grille.set(k, l = []); l.push(id);
          }
        }
      }
    }
  });
  const poses = new Map(); // boyaux déjà posés dans ce cadre : points dans le monde, rayon
  const q = new THREE.Vector3(), sg = new THREE.Line3();
  // Listes de voisins par nœud, refaites seulement quand le nœud a bougé de plus de la moitié de la marge.
  const MARGE = 0.024;
  const contact = (moi) => { const memoire = new Map(); return (p, R, i) => {
    let m = memoire.get(i);
    if (!m || m.p.distanceToSquared(p) > (MARGE / 2) ** 2) {
      const S = R + MARGE, l = [], vu = new Set(), x0 = Math.floor((p.x - S) / C), x1 = Math.floor((p.x + S) / C), y0 = Math.floor((p.y - S) / C), y1 = Math.floor((p.y + S) / C), z0 = Math.floor((p.z - S) / C), z1 = Math.floor((p.z + S) / C);
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
        const g = grille.get(cleCase(x, y, z)); if (!g) continue;
        for (const id of g) { if (vu.has(id)) continue; vu.add(id); const t = T[id]; if (t.moi === moi) continue; t.t.closestPointToPoint(p, q); if (q.distanceToSquared(p) < S * S) l.push(t.t); }
      }
      memoire.set(i, m = { p: p.clone(), l });
    }
    const pr = [];
    for (const t of m.l) { t.closestPointToPoint(p, q); const d = q.distanceTo(p); if (d < R && d > 1e-6) pr.push({ d, c: q.clone() }); }
    for (const [o, { pts, r }] of poses) { if (o === moi) continue; for (let i = 0; i < pts.length - 1; i++) { if (Math.abs(pts[i].x - p.x) > 0.12 || Math.abs(pts[i].y - p.y) > 0.12 || Math.abs(pts[i].z - p.z) > 0.12) continue; sg.set(pts[i], pts[i + 1]).closestPointToPoint(p, true, q); const d = q.distanceTo(p) - r; if (d < R && d > -r) pr.push({ d, c: q.clone().addScaledVector(p.clone().sub(q).normalize(), r) }); } }
    if (!pr.length) return null;
    pr.sort((a, b) => a.d - b.d);
    const pl = [];
    for (const e of pr) { const n = p.clone().sub(e.c).normalize(); if (pl.every((o) => o.n.dot(n) < 0.8)) pl.push({ c: e.c, n }); if (pl.length > 2) break; }
    return pl;
  }; };
  for (let passe = 0; passe < (L.length > 1 ? 2 : 1); passe++) for (const o of L) {
    const { cle, r, a, b, o: op } = o.userData.axe, M = o.matrixWorld;
    const w = (e) => ({ p: e.p.clone().applyMatrix4(M), d: e.d.clone().transformDirection(M) });
    const via = (op.via ?? []).map((p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p)).applyMatrix4(M)), tenus = (op.tenus ?? []).map((p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p)).applyMatrix4(M));
    const p = latte(w(a), w(b), r, { ...op, via, tenus, contact: contact(o) });
    poses.set(o, { pts: p, r });
    if (passe || L.length === 1) {
      const inv = M.clone().invert(), pts = p.map((e) => e.clone().applyMatrix4(inv));
      const garde = pts.filter((_, i) => i < 5 || i > pts.length - 6 || i % 2 === 0);
      neuf[cle] = garde.flatMap((e) => e.toArray().map((x) => Math.round(x * 1e4)));
      faits.add(cle);
      let lg = 0; for (let i = 1; i < p.length; i++) lg += p[i].distanceTo(p[i - 1]);
      console.log(`${cle.padEnd(16)} ${cadre} L ${lg.toFixed(2)} m, rayon ${p.R.toFixed(1)} r${p.note ? ` — À REVOIR (note ${p.note.toFixed(3)}, étiré ${(p.etire * 100).toFixed(0)} %)` : ''}`);
    }
  }
}
if (!args.length) for (const k of Object.keys(neuf)) if (!faits.has(k)) delete neuf[k];
const txt = readFileSync(ICI, 'utf8').split('export const TRACES')[0];
writeFileSync(ICI, `${txt}export const TRACES = {\n${Object.keys(neuf).sort().map((k) => `  '${k}': [${neuf[k].join(',')}],`).join('\n')}\n};\n`);
console.log(`${faits.size} tracés cuits, ${Object.keys(neuf).length} en tout, ${(readFileSync(ICI).length / 1024).toFixed(0)} ko`);
