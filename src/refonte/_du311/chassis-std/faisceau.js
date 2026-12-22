// Gros faisceau noir gainé entre le chariot et le mât (U046, vue de droite, à côté du boyau bleu) : dix boyaux dans une gaine de nylon noire,
// en U sous le chariot puis le long du mât. LIGNE : axe de la gaine ; chaque boyau y garde sa place dans la section (PLACE), sans en croiser un autre.
import * as THREE from 'three';
const V = (a) => new THREE.Vector3(...a);
export const LIGNE = [[3.84, 0.575, -0.075], [3.91, 0.53, 0.05], [4.00, 0.495, 0.20], [4.10, 0.485, 0.345], [4.175, 0.55, 0.455], [4.21, 0.68, 0.497], [4.215, 0.85, 0.50], [4.215, 1.05, 0.487], [4.222, 1.24, 0.468]];
export const RAYON = 0.053;
export const PLACE = [[0.016, 0], [-0.016, 0], ...Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * 2 * Math.PI; return [0.0412 * Math.cos(a), 0.0412 * Math.sin(a)]; })];
/** Repères le long de l'axe, transportés sans torsion : [centre, tangente, u, v]. */
export function reperes(n = 26) {
  const c = new THREE.CatmullRomCurve3(LIGNE.map(V), false, 'centripetal'), o = []; let U = null;
  for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), t = c.getTangentAt(i / n); U = (U || V([0, 1, 0])).clone().addScaledVector(t, -(U || V([0, 1, 0])).dot(t)).normalize(); o.push([p, t, U.clone(), t.clone().cross(U)]); }
  return o;
}
/** Points du boyau k dans la gaine, avec 5 cm tout droits avant et après. */
export const dedans = (k, n = 14) => { const R = reperes(n), P = R.map(([p, , u, v]) => p.clone().addScaledVector(u, PLACE[k][0]).addScaledVector(v, PLACE[k][1])); P.unshift(P[0].clone().addScaledVector(R[0][1], -0.05)); P.push(P.at(-1).clone().addScaledVector(R[n][1], 0.05)); return P.map((p) => p.toArray()); };
