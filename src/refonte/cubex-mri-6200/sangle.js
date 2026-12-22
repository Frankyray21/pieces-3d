// Sangle de caoutchouc serrée sur un paquet de boyaux (6200 et unité 2819) : elle épouse l'enveloppe de leurs sections.
import { S, THREE, G, T, ty } from '../cubex-mri-5200/outils.js';

/** Point d'une ligne le plus proche d'une cible, et sa tangente : un collier se pose sur le boyau, pas à côté. */
export const surLigne = (l, cible) => { const c = cible.isVector3 ? cible : new THREE.Vector3(...cible); let i = 1; l.forEach((v, j) => { if (j && j < l.length - 1 && v.distanceTo(c) < l[i].distanceTo(c)) i = j; }); return { p: l[i].clone(), d: l[i + 1].clone().sub(l[i - 1]).normalize() }; };
/** Enveloppe convexe de points du plan. */
function enveloppe(P) {
  P.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const demi = (Q) => { const o = []; for (const q of Q) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (q[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (q[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(q); } o.pop(); return o; };
  return [...demi(P), ...demi([...P].reverse())];
}
/** l : [[ligne moyenne, rayon], …] ; cible : point du paquet ; h : largeur de la sangle ; boucle : matière de la boucle. */
export function sangle(l, cible, h = 0.034, boucle = 'zinc') {
  const q = l.map(([p, r]) => ({ ...surLigne(p, cible), r })), D = q.reduce((a, b) => a.addScaledVector(b.d, b.d.dot(q[0].d) < 0 ? -1 : 1), new THREE.Vector3()).normalize(), c = q.reduce((a, b) => a.add(b.p), new THREE.Vector3()).divideScalar(q.length);
  const X = new THREE.Vector3(Math.abs(D.x) > 0.9 ? 0 : 1, 0, Math.abs(D.x) > 0.9 ? 1 : 0).addScaledVector(D, -(Math.abs(D.x) > 0.9 ? D.z : D.x)).normalize(), Z = new THREE.Vector3().crossVectors(X, D);
  const pts = (e) => q.flatMap(({ p, r }) => { const w = p.clone().sub(c), x = w.dot(X), z = w.dot(Z); return Array.from({ length: 20 }, (_, k) => { const a = (k / 20) * 2 * Math.PI; return [x + (r + e) * Math.cos(a), z + (r + e) * Math.sin(a)]; }); });
  const ext = enveloppe(pts(0.0045)), int = enveloppe(pts(0.0008)), b = ext.reduce((a, k) => (k[1] < a[1] ? k : a), ext[0]);
  const g = G(ty(ext, h, 'rubber', { trous: [int.reverse()], bevel: 0 }), T(S.box(0.026, h * 0.8, 0.01, boucle, { r: 0.002 }), [b[0], 0, b[1] - 0.002]));
  g.applyMatrix4(new THREE.Matrix4().makeBasis(X, D, Z).setPosition(c));
  return G(g);
}
