// Cordon de soudure à l'arc (tiges enrobées) : écailles serrées, largeur un peu inégale, reprises tous les 15 à 25 cm.
import { THREE, PI } from '../_racks/coffre.js';

let graine = 1;
const alea = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };

/** Cordon droit de a à b, diamètre s, matière m (THREE.Material). */
export function soudure(a, b, s, m) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), t = B.clone().sub(A), lg = t.length(), r = s / 2, N = 7;
  t.normalize();
  const u = new THREE.Vector3(Math.abs(t.y) > 0.8 ? 1 : 0, Math.abs(t.y) > 0.8 ? 0 : 1, 0).cross(t).normalize(), v = t.clone().cross(u);
  const pas = s * 0.36, n = Math.max(6, Math.round(lg / pas)), P = [], I = [], c = new THREE.Vector3();
  let reprise = Math.round((0.15 + 0.1 * alea()) / pas), large = 1, vise = 1;
  for (let i = 0; i <= n; i++) {
    if (i % 5 === 0) vise = 0.9 + 0.22 * alea();
    large += (vise - large) * 0.3;
    // Une écaille toutes les trois stations : bord raide, dos en pente.
    let k = large * (0.9 + 0.075 * (i % 3) + 0.03 * alea());
    if (--reprise === 0) { reprise = Math.round((0.15 + 0.1 * alea()) / pas); k *= 1.22; } else if (reprise === 1) k *= 0.72;
    k *= Math.min(1, 0.4 + Math.min(i, n - i) * 0.3);
    c.copy(A).addScaledVector(t, (lg * i) / n);
    const dx = (alea() - 0.5) * r * 0.16;
    for (let j = 0; j < N; j++) {
      const q = (j / N) * 2 * PI, x = Math.cos(q) * r * k + dx, y = Math.sin(q) * r * k;
      P.push(c.x + u.x * x + v.x * y, c.y + u.y * x + v.y * y, c.z + u.z * x + v.z * y);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < N; j++) { const p = i * N + j, q = i * N + ((j + 1) % N); I.push(p, q, q + N, p, q + N, p + N); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I); g.computeVertexNormals();
  g.userData.edgeAngle = 75;
  return new THREE.Mesh(g, m);
}
