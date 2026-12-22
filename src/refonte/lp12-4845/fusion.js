// Fusion des maillages d'une même matière : même résultat que fondre() des outils communs, mais écrit d'un trait dans un seul
// tampon (ni copie, ni géométrie intermédiaire) : la machine entière s'ouvre plus vite.
import * as THREE from 'three';
import { G } from '../cubex-mri-5200/outils.js';

const N3 = new THREE.Matrix3();
function fusionner(liste) {
  let n = 0; for (const o of liste) { const g = o.geometry; if (!g.attributes.normal) g.computeVertexNormals(); n += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(3 * n), N = new Float32Array(3 * n); let k = 0;
  for (const o of liste) {
    const g = o.geometry, p = g.attributes.position.array, q = g.attributes.normal.array, ix = g.index?.array, m = ix ? ix.length : g.attributes.position.count, e = o.matrixWorld.elements, f = N3.getNormalMatrix(o.matrixWorld).elements;
    const miroir = o.matrixWorld.determinant() < 0;
    for (let i = 0; i < m; i++) {
      const j = miroir ? i - (i % 3) + [0, 2, 1][i % 3] : i, v = 3 * (ix ? ix[j] : j), x = p[v], y = p[v + 1], z = p[v + 2], a = q[v], b = q[v + 1], c = q[v + 2];
      P[k] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      const u = f[0] * a + f[3] * b + f[6] * c, w = f[1] * a + f[4] * b + f[7] * c, t = f[2] * a + f[5] * b + f[8] * c, l = 1 / (Math.sqrt(u * u + w * w + t * t) || 1);
      N[k] = u * l; N[k + 1] = w * l; N[k + 2] = t * l; k += 3;
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return g;
}
/** Une pièce : tous les maillages d'une même matière réunis. Les étiquettes et les instances restent à part. */
export function fondre(...objets) {
  const src = G(...objets);
  src.updateMatrixWorld(true);
  const par = new Map(), garde = [], out = new THREE.Group();
  src.traverse((o) => { if (!o.isMesh) return; if (o.isInstancedMesh || o.material.map) garde.push(o); else if (par.has(o.material)) par.get(o.material).push(o); else par.set(o.material, [o]); });
  for (const [m, l] of par) out.add(new THREE.Mesh(fusionner(l), m));
  for (const o of garde) { const c = o.clone(); o.matrixWorld.decompose(c.position, c.quaternion, c.scale); out.add(c); }
  return out;
}
/** Géométrie unique d'un objet (une seule matière), pour les pièces répétées. */
export function geoDe(...objets) {
  const src = G(...objets), l = [];
  src.updateMatrixWorld(true); src.traverse((o) => { if (o.isMesh) l.push(o); }); return fusionner(l);
}
