// Interférences des boyaux et câbles d'une pièce avec le reste de l'assemblage.
//   node scripts/audit-boyaux.mjs --eq cubex-mri-6200 P01 16
// Les maillages « souples » (gaines, sans contours) de la pièce repérée sont échantillonnés ;
// un sommet est dans une autre pièce si un rayon qui en part coupe un nombre impair de fois
// un même maillage. Les amas sont listés par pièce, matériau et position (à 0,1 m près).
import * as THREE from 'three';
import { buildProcedural } from '../src/viewer/assembly.js';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const libres = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
const [id = 'P01', cible] = libres;
const { default: B } = await import(`../src/models/${opt('eq')}/index.js`);
if (B.preload) await B.preload();
const m = buildProcedural(B, id);
m.root.updateMatrixWorld(true);
const me = m.root.children.filter((c) => c.userData.partRef === cible);
const autres = [];
m.root.children.forEach((c) => {
  if (me.includes(c)) return;
  c.traverse((o) => { if (o.isMesh) { o.material = [].concat(o.material)[0].clone(); o.material.side = THREE.DoubleSide; autres.push(o); } });
});
const rc = new THREE.Raycaster(), v = new THREE.Vector3(), dir = new THREE.Vector3(0.123, 1, 0.071).normalize();
const amas = {};
for (const c of me) c.traverse((o) => {
  if (!o.isMesh || !o.userData.noEdges) return;
  const pos = o.geometry.attributes.position;
  for (let i = 0; i < pos.count; i += 37) {
    v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
    rc.set(v, dir); rc.far = 10;
    const n = new Map();
    for (const h of rc.intersectObjects(autres, false)) n.set(h.object, (n.get(h.object) || 0) + 1);
    for (const [ob, k] of n) if (k % 2) {
      let q = ob; while (q.parent && q.parent !== m.root) q = q.parent;
      const cle = `${q.userData.partRef} : ${ob.name || ob.material.name} @ ${v.toArray().map((x) => x.toFixed(1)).join(', ')}`;
      amas[cle] = (amas[cle] || 0) + 1;
    }
  }
});
const e = Object.entries(amas).sort((a, b) => b[1] - a[1]);
console.log(e.length ? e.map(([k, n]) => `${String(n).padStart(3)} ${k}`).join('\n') : 'Aucune interférence.');
