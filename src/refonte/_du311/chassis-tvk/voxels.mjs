// Grille de volumes occupés (surfaces du modèle échantillonnées), pour le calcul des boyaux et le contrôle des collisions.
import * as THREE from 'three';
export class Grille {
  constructor(b, pas) { this.b = b; this.pas = pas; this.n = [0, 1, 2].map((i) => Math.ceil((b[2 * i + 1] - b[2 * i]) / pas)); this.t = new Uint8Array(this.n[0] * this.n[1] * this.n[2]); }
  idx(x, y, z) { const i = Math.floor((x - this.b[0]) / this.pas), j = Math.floor((y - this.b[2]) / this.pas), k = Math.floor((z - this.b[4]) / this.pas), n = this.n; return i < 0 || j < 0 || k < 0 || i >= n[0] || j >= n[1] || k >= n[2] ? -1 : (i * n[1] + j) * n[2] + k; }
}
/** Parcourt des points serrés de toutes les surfaces d'un objet (repère du monde). */
export function surfaces(o, pas, f) {
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), M = new THREE.Matrix4(), I = new THREE.Matrix4();
  o.updateMatrixWorld(true);
  o.traverse((m) => {
    if (!m.isMesh) return; const g = m.geometry, P = g.attributes.position, X = g.index, n = X ? X.count : P.count;
    for (let k = 0; k < (m.isInstancedMesh ? m.count : 1); k++) {
      M.copy(m.matrixWorld); if (m.isInstancedMesh) { m.getMatrixAt(k, I); M.multiply(I); }
      for (let i = 0; i < n; i += 3) {
        const v = (q, j) => q.fromBufferAttribute(P, X ? X.getX(i + j) : i + j).applyMatrix4(M); v(a, 0); v(b, 1); v(c, 2);
        const u = b.clone().sub(a), w = c.clone().sub(a), nu = Math.max(1, Math.ceil(Math.max(u.length(), w.length(), b.distanceTo(c)) / pas));
        for (let p = 0; p <= nu; p++) for (let q = 0; q <= nu - p; q++) f(a.x + (u.x * p + w.x * q) / nu, a.y + (u.y * p + w.y * q) / nu, a.z + (u.z * p + w.z * q) / nu);
      }
    }
  });
}
