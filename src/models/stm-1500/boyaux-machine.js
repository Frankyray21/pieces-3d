// Boyaux fixes de la foreuse et du groupe, branchés à leurs orifices (retour de François, 21 décembre 2026 : « on voit
// plusieurs raccords hydrauliques mal raccordés ») : écrou tournant, coude là où la place manque, douille sertie aux deux
// bouts (outil commun src/refonte/_commun/raccords.js), boyau dans l'axe de la douille, tracé sans pli.
//
// Le boyau reste UN maillage de tube (TubeGeometry) qui porte UN maillage d'embouts (userData.isTubeEnds) : l'animation
// (userData.skin), les simulateurs et la pose des unités (pose.js) comptent sur cette forme. Ce qu'il faut pour le
// refaire dans une autre pose reste dans userData.branche (prises, points de passage et leur corps).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { raccord, gaine } from '../../refonte/_commun/raccords.js';

const V = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));

/** Rayon de courbure le plus serré d'une suite de points (m). */
export function rayonMini(pts) {
  let m = 1e9;
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i].clone().sub(pts[i - 1]), b = pts[i + 1].clone().sub(pts[i]), an = a.angleTo(b);
    if (an > 1e-5) m = Math.min(m, (a.length() + b.length()) / 2 / an);
  }
  return m;
}

/** Spline cubique C2 par les nœuds K, tangentes unitaires d0 et d1 aux bouts, points tous les « pas » mètres. */
function spline(K, d0, d1, pas, tension = 1) {
  const n = K.length - 1, h = [];
  for (let i = 0; i < n; i++) h.push(Math.max(1e-4, K[i].distanceTo(K[i + 1])) * tension);
  // Tangentes aux nœuds : système tridiagonal (dérivée seconde continue).
  const T = K.map(() => new THREE.Vector3()); T[0].copy(d0); T[n].copy(d1);
  const c = [], D = [];
  for (let i = 1; i < n; i++) {
    const a = h[i], b = 2 * (h[i - 1] + h[i]), e = h[i - 1];
    const s = K[i + 1].clone().sub(K[i]).multiplyScalar((3 * h[i - 1]) / h[i]).add(K[i].clone().sub(K[i - 1]).multiplyScalar((3 * h[i]) / h[i - 1]));
    if (i === 1) s.addScaledVector(T[0], -a);
    if (i === n - 1) s.addScaledVector(T[n], -e);
    const w = i === 1 ? b : b - a * c[i - 1];
    c[i] = e / w; D[i] = (i === 1 ? s : s.addScaledVector(D[i - 1], -a)).multiplyScalar(1 / w);
  }
  for (let i = n - 1; i >= 1; i--) { T[i].copy(D[i]); if (i < n - 1) T[i].addScaledVector(T[i + 1], -c[i]); }
  const pts = [];
  for (let i = 0; i < n; i++) {
    const N = Math.max(2, Math.round(h[i] / pas));
    for (let k = i ? 1 : 0; k <= N; k++) {
      const t = k / N, t2 = t * t, t3 = t2 * t;
      pts.push(new THREE.Vector3().addScaledVector(K[i], 2 * t3 - 3 * t2 + 1).addScaledVector(T[i], (t3 - 2 * t2 + t) * h[i]).addScaledVector(K[i + 1], -2 * t3 + 3 * t2).addScaledVector(T[i + 1], (t3 - t2) * h[i]));
    }
  }
  return pts;
}

/**
 * Tracé entre deux raccords (rendus par raccord()) : droit dans les douilles, puis courbe douce par les points de passage.
 * Sans point de passage, la longueur est choisie pour que la courbe la plus serrée soit la plus ouverte possible.
 * droit : longueur droite au départ, en rayons (3,7 : reste de la douille ; moins pour un boyau emmanché sur un mamelon).
 */
export function trace(a, b, r, { via = [], long = null, pas = 1.6 * r, droit = 3.7 } = {}) {
  const a1 = a.p.clone().addScaledVector(a.d, droit * r), b1 = b.p.clone().addScaledVector(b.d, droit * r), d1 = b.d.clone().negate();
  // Points de passage trop proches du précédent (corps rapprochés par une pose) : écartés, ils feraient un nœud.
  const K = [a1];
  for (const q of via.map(V)) if (q.distanceTo(K[K.length - 1]) > 6 * r && q.distanceTo(b1) > 3 * r) K.push(q);
  K.push(b1);
  let mieux = null, note = -1;
  for (const t of K.length > 2 ? [1, 1.15] : long ? [long] : [0.9, 1.05, 1.2, 1.4, 1.6, 1.85, 2.1, 2.4]) {
    const p = spline(K, a.d, d1, pas, t), R = Math.min(rayonMini(p), 14 * r) - 0.6 * r * (t - 1);
    if (R > note) { note = R; mieux = p; }
  }
  return [a.p.clone(), a.p.clone().addScaledVector(a.d, 0.49 * droit * r), ...mieux, b.p.clone().addScaledVector(b.d, 0.49 * droit * r), b.p.clone()];
}

/** Maillages d'un groupe fondus en un seul (position, normale), matière du premier. */
export function fondu(...objets) {
  const l = []; let mat = null;
  for (const o of objets) { o.updateMatrixWorld(true); o.traverse((c) => { if (!c.isMesh) return; mat ||= c.material; const g = c.geometry.clone().applyMatrix4(c.matrixWorld); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); l.push(g.index ? g.toNonIndexed() : g); }); }
  return new THREE.Mesh(mergeGeometries(l, false), mat);
}

/**
 * Boyau branché. A, B : { p, d, vers, coude, adapt } — bout du raccord mâle de la pièce (ou face de l'orifice si adapt),
 * direction de sortie, direction voulue après le raccord. via : points de passage ; long : longueur voulue / distance.
 * tracer(a, b, r) remplace la courbe douce (corde pesante, par exemple).
 */
export function boyauBranche(A, B, r, { via = [], long = null, mat = 'hose', matRaccord = 'zinc', radial, tracer = null } = {}) {
  // Raccord mâle déjà porté par la pièce : l'écrou tournant le coiffe d'un tiers de rayon (pas de jour entre les deux).
  const bout = (q) => raccord({ p: V(q.p).addScaledVector(V(q.d).normalize(), q.adapt ? 0 : -0.35 * r), d: V(q.d) }, r, { vers: q.vers || null, coude: q.coude ?? null, adapt: !!q.adapt, mat: matRaccord });
  const a = bout(A), b = bout(B);
  const m = gaine(tracer ? tracer(a, b, r) : trace(a, b, r, { via, long }), r, mat, radial ? { radial } : {});
  const e = fondu(a.objet, b.objet); e.userData.isTubeEnds = true; m.add(e);
  m.userData.branche = { A, B, r, via, long, mat, matRaccord, radial };
  return m;
}
