// Audit d'un assemblage : chaque pièce doit toucher une autre pièce ou le sol.
//   node scripts/audit-modele.mjs --eq cubex-mri-6200 P01 [--tol 0.01]
// Pour chaque pièce (enfant direct de l'assemblage), les sommets situés dans la boîte d'une autre
// pièce lancent de courts rayons (6 directions, départ 5 cm en retrait pour compter une pièce
// encastrée) contre cette pièce. La pièce est « fixée » si une surface est à moins de tol.
// Sinon elle est signalée FLOTTE, avec l'écart mesuré depuis ses sommets extrêmes.
import * as THREE from 'three';
import { buildProcedural } from '../src/viewer/assembly.js';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const eq = opt('eq');
const id = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--')) || 'P01';
const tol = Number(opt('tol', 0.01));
const { default: B } = await import(`../src/models/${eq}/index.js`);
if (B.preload) await B.preload();
const m = buildProcedural(B, id);
m.root.updateMatrixWorld(true);
// Les rayons doivent aussi toucher les faces vues de l'intérieur (pièce encastrée dans une autre).
m.root.traverse((o) => { if (o.isMesh) o.material = [].concat(o.material).map((x) => { const c = x.clone(); c.side = THREE.DoubleSide; return c; }).reduce((a, x, i, all) => (all.length === 1 ? x : all), null); });

const parts = m.root.children.map((c, i) => {
  const meshes = []; c.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) meshes.push(o); });
  return { nom: `${c.userData.partRef}#${i}`, obj: c, meshes, box: new THREE.Box3().setFromObject(c) };
});
const rc = new THREE.Raycaster();
const v = new THREE.Vector3();
const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((d) => new THREE.Vector3(...d));

function extremes(p, d, n = 5) {
  const best = [];
  for (const o of p.meshes) {
    const pos = o.geometry.attributes.position; if (!pos) continue;
    const step = Math.max(1, Math.floor(pos.count / 4000));
    for (let i = 0; i < pos.count; i += step) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      const s = v.dot(d);
      if (best.length < n || s > best[best.length - 1].s) { best.push({ s, p: v.clone() }); best.sort((a, b) => b.s - a.s); if (best.length > n) best.pop(); }
    }
  }
  return best.map((b) => b.p);
}

// Sommets échantillonnés d'une pièce (au plus n).
function sommets(p, n = 3000) {
  const out = [];
  let total = 0; for (const o of p.meshes) total += o.geometry.attributes.position?.count || 0;
  const step = Math.max(1, Math.floor(total / n));
  for (const o of p.meshes) {
    const pos = o.geometry.attributes.position; if (!pos) continue;
    for (let i = 0; i < pos.count; i += step) out.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld));
  }
  return out;
}

let flottent = 0;
for (const p of parts) {
  // Maillons instanciés (chenilles) : la boîte englobante suffit pour le contact au sol.
  let min = p.box.min.y <= tol ? Math.max(0, p.box.min.y) : Infinity, quoi = min < Infinity ? 'sol' : '';
  const pts = sommets(p);
  // 1) Contact cherché autour des sommets situés dans la boîte (élargie) d'une autre pièce.
  for (const q of parts) {
    if (q === p || min <= tol) continue;
    const bq = q.box.clone().expandByScalar(tol + 0.002);
    const cand = pts.filter((P) => bq.containsPoint(P));
    if (!cand.length) continue;
    const cibles = []; q.obj.traverse((o) => { if (o.isMesh) cibles.push(o); });
    const pas = Math.max(1, Math.floor(cand.length / 60));
    for (let i = 0; i < cand.length && min > tol; i += pas) {
      for (const d of DIRS) {
        const R = 0.05, o = cand[i].clone().addScaledVector(d, -R);
        rc.set(o, d); rc.far = R + 0.03;
        const h = rc.intersectObjects(cibles, false)[0];
        if (h) { const g = Math.max(0, h.distance - R); if (g < min) { min = g; quoi = q.nom; } }
        if (min <= tol) break;
      }
    }
  }
  // 2) Sinon, écart vers l'extérieur depuis les sommets extrêmes (pour chiffrer le jeu).
  if (min > tol) {
    const autres = [];
    for (const q of parts) if (q !== p) q.obj.traverse((o) => { if (o.isMesh) autres.push(o); });
    for (const d of DIRS) for (const P of extremes(p, d)) {
      if (d.y < 0 && P.y < min) { min = Math.max(0, P.y); quoi = 'sol'; }
      rc.set(P, d); rc.far = 0.5;
      const h = rc.intersectObjects(autres, false)[0];
      if (h && h.distance < min) { min = h.distance; let q = h.object; while (q.parent && q.parent !== m.root) q = q.parent; quoi = parts.find((x) => x.obj === q)?.nom || '?'; }
    }
  }
  const ok = min <= tol;
  if (!ok) flottent++;
  console.log(`${ok ? '✓' : '✕'} ${p.nom.padEnd(10)} ${ok ? 'fixée à' : 'FLOTTE, plus proche :'} ${quoi} (${Number.isFinite(min) ? (min * 1000).toFixed(0) + ' mm' : 'rien à 0,5 m'})`);
}
console.log(flottent ? `${flottent} pièce(s) sans appui` : 'Toutes les pièces sont fixées.');
