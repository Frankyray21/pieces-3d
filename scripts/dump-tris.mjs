// Encombrement d'un assemblage pour scripts/trajets-boyaux.py : triangles (repère de l'assemblage).
//   node scripts/dump-tris.mjs cubex-mri-5200 F04 /tmp/f04
// Écrit <base>.pos (float32, 9 par triangle), <base>.lab (int32 : indice de la pièce, enfant
// direct de l'assemblage) et <base>.json (repère de chaque pièce).
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildProcedural } from '../src/viewer/assembly.js';

const [eq = 'cubex-mri-5200', id = 'F04', base = '/tmp/f04'] = process.argv.slice(2);
const { default: B } = await import(`../src/models/${eq}/index.js`);
if (B.preload) await B.preload();
const m = buildProcedural(B, id);
m.root.updateMatrixWorld(true);
const pos = [], lab = [], noms = [];
const v = new THREE.Vector3();
m.root.children.forEach((c, i) => {
  noms.push(String(c.userData.partRef ?? c.name ?? i));
  c.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      v.fromBufferAttribute(p, k).applyMatrix4(o.matrixWorld);
      pos.push(v.x, v.y, v.z);
    }
    for (let k = 0; k < p.count / 3; k++) lab.push(i);
  });
});
writeFileSync(`${base}.pos`, Buffer.from(new Float32Array(pos).buffer));
writeFileSync(`${base}.lab`, Buffer.from(new Int32Array(lab).buffer));
writeFileSync(`${base}.json`, JSON.stringify(noms));
console.log(`${lab.length} triangles, ${noms.length} pièces`);
