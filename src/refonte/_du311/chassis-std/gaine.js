// Gaine des boyaux de la version à roues : même tracé que celle de ../chassis-tvk/reseau.js, finesse réglée à la grosseur du boyau.
import { THREE } from '../outils.js';
import { matBoyau, mat } from '../../../viewer/materials.js';

/** Un anneau dès que le tube a tourné de o.angle (radians) ou que la corde s'écarte de l'axe de plus de o.fleche (part du rayon). Défaut : petits boyaux plus légers que les gros. */
export function gaine(points, r, radial, o = {}) {
  const { angle = r > 0.02 ? 0.26 : r > 0.0125 ? 0.32 : 0.38, fleche = r > 0.02 ? 0.10 : r > 0.0125 ? 0.15 : 0.20, matiere = null } = o;
  const c = new THREE.CatmullRomCurve3(points, false, 'centripetal'), n = Math.max(24, Math.round((c.getLength() / r) * 0.9)), q = [], t = new THREE.Vector3(), u = new THREE.Vector3(), t2 = new THREE.Vector3(), w3 = new THREE.Vector3();
  for (let i = 0; i <= n; i++) q.push(c.getPoint(i / n));
  const ids = [0]; let an = 0, l = 0; t.copy(q[1]).sub(q[0]).normalize();
  const corde = (a, b) => { t2.copy(q[b]).sub(q[a]); const l2 = t2.lengthSq(); for (let j = a + 1; j < b; j++) { w3.copy(q[j]).sub(q[a]); if (w3.lengthSq() - w3.dot(t2) ** 2 / l2 > (fleche * r) ** 2) return true; } return false; };
  for (let i = 1; i < n; i++) { u.copy(q[i + 1]).sub(q[i]).normalize(); l += q[i].distanceTo(q[i - 1]); an += Math.acos(Math.min(1, t.dot(u))); t.copy(u); if (an > angle || l > 22 * r || (l > 3 * r && ids.length < 2) || (i === n - 3) || corde(ids.at(-1), i + 1)) { ids.push(i); an = 0; l = 0; } }
  ids.push(n);
  const N = ids.length, P = new Float32Array(N * (radial + 1) * 3), Q = new Float32Array(N * (radial + 1) * 3), I = new Uint16Array((N - 1) * radial * 6), T = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(); let k = 0;
  for (let j = 0; j < N; j++) {
    const i = ids[j]; T.copy(q[Math.min(n, i + 1)]).sub(q[Math.max(0, i - 1)]).normalize();
    if (!j) A.set(Math.abs(T.y) < 0.8 ? 0 : 1, Math.abs(T.y) < 0.8 ? 1 : 0, 0); A.addScaledVector(T, -A.dot(T)).normalize(); B.crossVectors(T, A);
    for (let m = 0; m <= radial; m++, k += 3) { const a = (m / radial) * 2 * Math.PI, x = Math.cos(a), y = Math.sin(a), nx = A.x * x + B.x * y, ny = A.y * x + B.y * y, nz = A.z * x + B.z * y; Q[k] = nx; Q[k + 1] = ny; Q[k + 2] = nz; P[k] = q[i].x + r * nx; P[k + 1] = q[i].y + r * ny; P[k + 2] = q[i].z + r * nz; }
  }
  k = 0; const w = radial + 1; for (let j = 0; j < N - 1; j++) for (let m = 0; m < radial; m++) { const a = j * w + m, b = a + w; I[k++] = a; I[k++] = a + 1; I[k++] = b; I[k++] = b; I[k++] = a + 1; I[k++] = b + 1; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.userData.edgeAngle = 70;
  const m = new THREE.Mesh(g, matiere ? mat(matiere) : matBoyau(points)); m.userData.noEdges = true; return m;
}
