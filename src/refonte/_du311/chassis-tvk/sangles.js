// Sangles des faisceaux de boyaux des deux machines : courroies P020 rép. 7 (roues), P012 rép. 4 à 6 (chenilles).
import { THREE, V } from '../outils.js';
import { mat } from '../../../viewer/materials.js';
const lire = (a) => { const q = []; for (let i = 0; i < a.length; i += 3) q.push(new THREE.Vector3(a[i], a[i + 1], a[i + 2])); return q; };
/** Sangles d'un groupe de boyaux, contour et sens calculés par chassis-std/attacher.mjs : une bande de 16 mm, bords fermés. */
export function sangles(attaches, ou) {
  const P = [], n = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (const [g, t, c] of attaches) {
    if (g !== ou) continue; const q = lire(c), T0 = V(t), m = q.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(q.length);
    const ex = q.map((p) => p.clone().addScaledVector(p.clone().sub(m).normalize(), 0.0024)), quad = (a, b, d, e) => { for (const x of [a, b, d, a, d, e]) P.push(x.x, x.y, x.z); };
    q.forEach((p, i) => { const k = (i + 1) % q.length, w = 0.008; n[0].copy(ex[i]).addScaledVector(T0, w); n[1].copy(ex[i]).addScaledVector(T0, -w); n[2].copy(ex[k]).addScaledVector(T0, -w); n[3].copy(ex[k]).addScaledVector(T0, w); quad(n[0], n[1], n[2], n[3]);
      for (const s of [1, -1]) { const a = p.clone().addScaledVector(T0, s * w), b = q[k].clone().addScaledVector(T0, s * w); if (s > 0) quad(a, n[0], n[3], b); else quad(b, n[2], n[1], a); } });
  }
  if (!P.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return new THREE.Mesh(g, mat('black'));
}
