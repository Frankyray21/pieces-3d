// Cordons de soudure de la LP12 : filet lisible aux vraies jonctions (6 à 12 mm de jambe sur les flasques du bras et le
// socle, 5 à 8 mm sur les tôles minces), écailles régulières, bouts effilés. Une seule forme pour tous les groupes.
import * as THREE from 'three';
import { mat } from '../../viewer/materials.js';
import { C } from './commun.js';

const matiere = (m) => { const nom = typeof m === 'string' ? m : m.name; return nom === 'red' ? C.cordon : typeof m === 'string' ? mat(m) : m; };
const V = (p) => (p.isVector3 ? p : new THREE.Vector3(...p));

/** Cordon le long d'une ligne brisée ; e : largeur vue ; leger : moins d'écailles (machine entière). */
export function filet(pts, e = 0.008, m = 'red', { leger = false, ferme = false } = {}) {
  if (leger) e = Math.max(e * 1.25, 0.013);   // lisible à la distance où l'on voit la machine
  const c = new THREE.CurvePath(), v = pts.map(V); if (ferme) v.push(v[0]);
  for (let i = 1; i < v.length; i++) c.add(new THREE.LineCurve3(v[i - 1], v[i]));
  const L = c.getLength(), n = Math.max(v.length * 2, Math.min(leger ? 40 : 150, Math.round(L / (e * (leger ? 1.35 : 0.62))))), K = leger ? 4 : 6;
  const g = new THREE.TubeGeometry(c, n, e / 2, K, false), p = g.attributes.position, o = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    c.getPointAt(i / n, o); const k = (i % 2 ? 1.06 : leger ? 0.95 : 0.86) * (ferme ? 1 : Math.min(1, 0.35 + Math.min(i, n - i) * 0.4));
    for (let j = 0; j <= K; j++) { const a = i * (K + 1) + j; q.fromBufferAttribute(p, a).sub(o).multiplyScalar(k).add(o); p.setXYZ(a, q.x, q.y, q.z); }
  }
  g.computeVertexNormals(); g.userData.edgeAngle = 80;
  return new THREE.Mesh(g, matiere(m));
}
/** Cordon autour d'un cercle de rayon R, centré, axe Z. */
export const filetRond = (R, e = 0.008, m = 'red', n = 40, o = {}) => filet(Array.from({ length: n }, (_, i) => [R * Math.cos((2 * Math.PI * i) / n), R * Math.sin((2 * Math.PI * i) / n), 0]), e, m, { ferme: true, ...o });
