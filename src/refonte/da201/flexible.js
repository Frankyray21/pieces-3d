// Boyaux du DA201 : lignes guidées par points, toujours branchées de prise à prise avec les raccords de la bibliothèque
// commune. La courbe passe par tous les points (spline cubique à courbure continue) et quitte chaque douille dans l'axe.
import * as THREE from 'three';
import { raccord } from '../_commun/raccords.js';
import * as S from '../../viewer/shapes.js';
import { M, fus } from './outils.js';
import { matBoyau } from '../../viewer/materials.js';

const V = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));

/** Points serrés d'une courbe C2 par les points P, directions imposées aux deux bouts (d0 au départ, d1 à l'arrivée). */
export function lisse(P, d0 = null, d1 = null, pas = 0.006) {
  const p = P.map(V), n = p.length - 1, h = [];
  for (let i = 0; i < n; i++) h.push(Math.max(1e-5, p[i].distanceTo(p[i + 1])));
  const D = p.map((_, i) => (i < n ? p[i + 1].clone().sub(p[i]).divideScalar(h[i]) : null));
  const T0 = d0 ? V(d0).normalize() : null, T1 = d1 ? V(d1).normalize() : null, a = [], b = [], c = [], q = [];
  if (T0) { a.push(0); b.push(1); c.push(0); q.push(T0); } else { a.push(0); b.push(2); c.push(1); q.push(D[0].clone().multiplyScalar(3)); }
  for (let i = 1; i < n; i++) { a.push(h[i]); b.push(2 * (h[i - 1] + h[i])); c.push(h[i - 1]); q.push(D[i - 1].clone().multiplyScalar(3 * h[i]).addScaledVector(D[i], 3 * h[i - 1])); }
  if (T1) { a.push(0); b.push(1); c.push(0); q.push(T1); } else { a.push(1); b.push(2); c.push(0); q.push(D[n - 1].clone().multiplyScalar(3)); }
  for (let i = 1; i <= n; i++) { const w = a[i] / b[i - 1]; b[i] -= w * c[i - 1]; q[i].addScaledVector(q[i - 1], -w); }
  const m = []; m[n] = q[n].divideScalar(b[n]);
  for (let i = n - 1; i >= 0; i--) m[i] = q[i].addScaledVector(m[i + 1], -c[i]).divideScalar(b[i]);
  const out = [p[0].clone()];
  for (let i = 0; i < n; i++) {
    const k = Math.max(3, Math.ceil(h[i] / pas));
    for (let j = 1; j <= k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t;
      out.push(p[i].clone().multiplyScalar(2 * t3 - 3 * t2 + 1).addScaledVector(m[i], (t3 - 2 * t2 + t) * h[i]).addScaledVector(p[i + 1], 3 * t2 - 2 * t3).addScaledVector(m[i + 1], (t3 - t2) * h[i]));
    }
  }
  return out;
}

/** Lignes d'un lot : raccords et boyaux fondus, sauf les boyaux étiquetés, gardés entiers pour l'outil « Circuits ». */
export function lot(lignes, ...autres) {
  const g = new THREE.Group(), reste = [...autres];
  for (const l of lignes) {
    if (!l.circuit) { reste.push(l.objet); continue; }
    const [id, nom, de, vers] = l.circuit;
    reste.push(...l.objet.children.filter((o) => o !== l.tube).map((o) => o.clone()));
    const t = l.tube.clone(); Object.assign(t.userData, { circuit: id, circuitLabel: nom, circuitFrom: de, circuitTo: vers }); g.add(t);
  }
  g.add(fus(...reste));
  return g;
}

let pasAngle = 0.2;
/** Pas angulaire des anneaux dans les courbes (rad) : serré pour la vue d'ensemble, plus lâche pour les planches seules. */
export const finesse = (v) => { pasAngle = v; };
/** Tube ouvert le long de points serrés : anneaux rapprochés dans les courbes, espacés dans les droits. */
export function tuyau(P, r, mat = 'hose', { radial = r > 0.02 ? 12 : r > 0.0125 ? 10 : 8, angle = pasAngle, long = 0.09 } = {}) {
  const T = P.map((p, i) => P[Math.min(i + 1, P.length - 1)].clone().sub(P[Math.max(i - 1, 0)]).normalize());
  const I = [0]; let s = 0;
  for (let i = 1; i < P.length - 1; i++) { s += P[i].distanceTo(P[i - 1]); const j = I[I.length - 1]; if (s > 1.2 * r && (T[i].angleTo(T[j]) > angle || s > long)) { I.push(i); s = 0; } }
  I.push(P.length - 1);
  const pos = [], nor = [], uv = [], idx = [], N = new THREE.Vector3(0, 1, 0), B = new THREE.Vector3(), q = new THREE.Vector3(); let l = 0;
  if (Math.abs(T[0].y) > 0.9) N.set(1, 0, 0);
  I.forEach((i, k) => {
    if (k) l += P[i].distanceTo(P[I[k - 1]]);
    N.addScaledVector(T[i], -N.dot(T[i])).normalize(); B.crossVectors(T[i], N);
    for (let j = 0; j <= radial; j++) { const a = (j / radial) * 2 * Math.PI; q.copy(N).multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a)); nor.push(q.x, q.y, q.z); pos.push(P[i].x + q.x * r, P[i].y + q.y * r, P[i].z + q.z * r); uv.push(l * 8, j / radial); }
  });
  const w = radial + 1;
  for (let i = 0; i < I.length - 1; i++) for (let j = 0; j < radial; j++) { const a = i * w + j; idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.userData.edgeAngle = 80;
  return new THREE.Mesh(g, mat === 'hose' ? matBoyau(P) : M(mat));
}

const profils = new Map();
/** Douille des photos : jupe lisse et longue, trois fines gorges au bout, lèvre rabattue sur la gaine (remplace la douille à anneaux). */
function lisser(x, r) {
  if (!profils.has(r)) { let g; S.lathe([[0.66 * r, -0.15 * r], [0.66 * r, 0.45 * r], [1.0 * r, 0.52 * r], [1.24 * r, 0.75 * r], [1.24 * r, 1.25 * r], [1.33 * r, 1.4 * r], [1.33 * r, 4.05 * r],
    ...[4.1, 4.42, 4.74].flatMap((y) => [[1.33 * r, y * r], [1.25 * r, (y + 0.06) * r], [1.25 * r, (y + 0.14) * r], [1.33 * r, (y + 0.2) * r]]), [1.33 * r, 5.1 * r], [1.24 * r, 5.24 * r], [1.03 * r, 5.34 * r], [0.94 * r, 5.36 * r], [0.94 * r, 5.0 * r]], M('zincTerni'), { seg: r > 0.0125 ? 20 : 14 }).traverse((o) => { g ??= o.geometry; }); profils.set(r, g); }
  x.objet.children.at(-1).geometry = profils.get(r);
}

/**
 * Boyau de A à B par les points via. A, B : prises { p, d }, avec au besoin vers (direction de sortie du coude), adapt, coude.
 * Rend { nom, r, mat, objet, ligne, bouts } ; bouts sert à la sonde de contrôle.
 */
export function flexible(nom, A, B, r, via = [], mat = 'hose') {
  const g = new THREE.Group(), R = [A, B].map((q) => { const x = raccord(q, r, { vers: q.vers || null, coude: q.coude ?? null, adapt: q.adapt ?? true, mat: M('zincTerni') }); lisser(x, r); g.add(x.objet); return x; });
  const [a, b] = R, k = 4.2 * r, a1 = a.p.clone().addScaledVector(a.d, k), b1 = b.p.clone().addScaledVector(b.d, k);
  const ligne = [a.p.clone(), ...lisse([a1, ...via, b1], a.d, b.d.clone().negate()), b.p.clone()];
  const tube = tuyau(ligne, r, mat); g.add(tube);
  return { nom, r, mat, objet: g, tube, ligne, bouts: [{ q: A, x: a }, { q: B, x: b }] };
}

/**
 * Paquet de boyaux autour d'une ligne centrale : repères transportés sans torsion depuis la normale N0 ; N1 : normale voulue
 * au bout, atteinte par une torsion répartie. Rend (u, v) → points décalés de u selon la normale, de v selon la binormale.
 */
export function paquet(C, N0, tour = null, N1 = null) {
  const c = C.map(V), n = c.length, N = V(N0), out = []; let s = [0];
  for (let i = 1; i < n; i++) s.push(s[i - 1] + c[i].distanceTo(c[i - 1]));
  for (let i = 0; i < n; i++) {
    const T = c[Math.min(i + 1, n - 1)].clone().sub(c[Math.max(i - 1, 0)]).normalize();
    N.addScaledVector(T, -N.dot(T)).normalize();
    out.push({ c: c[i], T, n: N.clone(), b: T.clone().cross(N) });
  }
  let fin = 0;
  if (N1) { const q = out[n - 1], w = V(N1); fin = Math.atan2(w.dot(q.b), w.dot(q.n)); }
  out.forEach((q, i) => { const a = (tour ? tour(s[i] / s[n - 1]) : 0) + (fin * s[i]) / s[n - 1], x = q.n.clone(), y = q.b.clone(); q.n = x.clone().multiplyScalar(Math.cos(a)).addScaledVector(y, Math.sin(a)); q.b = y.multiplyScalar(Math.cos(a)).addScaledVector(x, -Math.sin(a)); });
  return (u, v) => out.map((q) => q.c.clone().addScaledVector(q.n, u).addScaledVector(q.b, v));
}

/** Presse-étoupe : six-pans contre la tôle, chapeau, le câble en sort dans l'axe. */
function presse(q, r, m) {
  const g = new THREE.Group();
  g.add(S.cyl(r * 1.9, r * 1.7, M(m), { axis: 'y', pos: [0, r * 0.85, 0], seg: 6 }), S.lathe([[r * 1.6, r * 1.6], [r * 1.6, r * 2.6], [r * 1.14, r * 3.4], [r * 0.95, r * 3.4], [r * 0.95, r * 2.2]], M(m), { seg: 12 }));
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), V(q.d).normalize()); g.position.copy(V(q.p));
  return g;
}
/** Câble de A à B (p sur la tôle, d vers l'extérieur) : un presse-étoupe à chaque bout. */
export function cable(A, B, r, via = [], mat = 'hose', { pe = 'plastic' } = {}) {
  const g = new THREE.Group(), [a, b] = [A, B].map((q) => ({ d: V(q.d).normalize(), p: V(q.p).addScaledVector(V(q.d).normalize(), r * 2.4) }));
  const u = [a, b].map((q) => q.p.clone().addScaledVector(q.d, r * 1.2));
  g.add(presse(A, r, pe), presse(B, r, pe), tuyau([a.p, ...lisse([u[0], ...via, u[1]], a.d, b.d.clone().negate()), b.p], r, mat, { radial: 7 }));
  return g;
}
/** Durite enfilée sur deux embouts cannelés : A, B = { p : fond de l'emmanchement, d : direction de sortie }. */
export function durite(nom, A, B, r, via = [], mat = 'hose') {
  const [a, b] = [A, B].map((q) => ({ p: V(q.p), d: V(q.d).normalize() })), k = Math.max(0.03, 1.3 * r), u = [a, b].map((q) => q.p.clone().addScaledVector(q.d, k));
  const ligne = [a.p, ...lisse([u[0], ...via, u[1]], a.d, b.d.clone().negate()), b.p], g = new THREE.Group();
  g.add(tuyau(ligne, r, mat));
  return { nom, r, mat, objet: g, ligne, bouts: [] };
}
/** Collier de serrage à vis autour d'une durite de rayon r ; p sur l'axe, d l'axe. */
export function collier(p, d, r) {
  const g = new THREE.Group();
  g.add(S.ring(r + 0.0018, r - 0.0004, 0.012, M('zincTerni'), { seg: 24 }), S.cyl(0.005, 0.02, M('zinc'), { axis: 'x', pos: [0, 0, r + 0.006], seg: 8 }));
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), V(d).normalize()); g.position.copy(V(p));
  return g;
}
