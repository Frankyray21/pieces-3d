// Boyaux de la Diamec U6 : d'un seul tenant d'une prise à l'autre, même quand ils passent dans une gaine, un guide ou la
// chaîne. Les bouts viennent de la bibliothèque commune (adaptateur, écrou, coude, douille sertie).
//   flexible(A, B, r, { via: [tronçon tenu, …], libres: [réglages de chaque portée libre] })
//   toron(axe, brins, …) : plusieurs boyaux réunis sous une gaine, chacun gardant son départ et son arrivée.
// Repère : celui des prises données ; la pesanteur est −Y, sauf « pes » (vecteur, repère incliné du manipulateur).
import * as THREE from 'three';
import * as S from '../../viewer/shapes.js';
import { mat as matiere, matBoyau } from '../../viewer/materials.js';
import { prise, prisePosee, raccord, corde } from '../_commun/raccords.js';
import { M } from './base.js';

/** Raccord de la bibliothèque commune, en zingué terne (le zinc clair faisait des bouts presque blancs). */
const monter = (q, r, o = {}) => raccord(q, r, { mat: M.raccord, ...o });

export { prise, prisePosee, monter };
const V = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));
const Y = new THREE.Vector3(0, 1, 0), BAS = new THREE.Vector3(0, -1, 0);

/** Points régulièrement espacés sur une courbe qui passe par pts. */
export function semis(pts, pas) {
  const c = new THREE.CatmullRomCurve3(pts.map(V), false, 'centripetal');
  return c.getSpacedPoints(Math.max(2, Math.round(c.getLength() / pas)));
}
export const longueur = (pts) => pts.reduce((s, p, i) => s + (i ? p.distanceTo(pts[i - 1]) : 0), 0);
/** Courbe tendue (Bézier) entre deux bouts { p, d } dont d pointe vers la portée ; k : longueur des poignées. */
export function pont(X, Z, pas, k = 0.4) {
  const a = V(X.p), b = V(Z.p), h = a.distanceTo(b) * k;
  const c = new THREE.CubicBezierCurve3(a, a.clone().addScaledVector(V(X.d).normalize(), h), b.clone().addScaledVector(V(Z.d).normalize(), h), b);
  return c.getSpacedPoints(Math.max(4, Math.round(c.getLength() / pas)));
}
/** Portée libre : corde pesante, Bézier si o.k est donné, courbe par les points o.par. o.L : longueur voulue. */
export function portee(X, Z, r, o = {}) {
  if (o.k) return pont(X, Z, Math.max(0.012, r * 1.6), o.k);
  if (o.par) { const a = V(X.p), b = V(Z.p); return semis([a, a.clone().addScaledVector(V(X.d).normalize(), 2 * r), ...o.par, b.clone().addScaledVector(V(Z.d).normalize(), 3.5 * r), b], Math.max(0.01, r * 1.3)); }
  const { L, pes, ...q } = o;
  let A = { p: V(X.p), d: V(X.d).normalize() }, B = { p: V(Z.p), d: V(Z.d).normalize() }, R = null;
  if (pes) {
    R = new THREE.Quaternion().setFromUnitVectors(V(pes).normalize(), BAS);
    const t = (e) => ({ p: e.p.clone().applyQuaternion(R), d: e.d.clone().applyQuaternion(R) });
    A = t(A); B = t(B); q.sol = null;
    for (const c of ['via', 'colliers']) if (q[c]) q[c] = q[c].map((p) => V(p).applyQuaternion(R));
    const e = new THREE.Vector3(1, 0, 0).applyQuaternion(R), an = Math.atan2(e.y, e.x); // repère incliné autour de Z : obstacles tournés
    if (q.boites) q.boites = q.boites.map((b) => ({ b, c: [0, 0], a: an }));
  }
  if (L) {
    const t = 4 * r, c = new THREE.CatmullRomCurve3([A.p, A.p.clone().addScaledVector(A.d, t), ...(q.via || []).map(V), B.p.clone().addScaledVector(B.d, t), B.p], false, 'centripetal');
    q.mou = Math.max(1, L / c.getLength());
  }
  const P = corde(A, B, r, q);
  if (R) { R.invert(); P.forEach((p) => p.applyQuaternion(R)); }
  return P;
}
/** Enchaîne portées libres et tronçons tenus, du raccord a1 au raccord b1. */
export function trace(a1, b1, r, { via = [], libres = [] } = {}) {
  const out = []; let X = a1;
  const ajouter = (l) => { for (const p of l) if (!out.length || out.at(-1).distanceTo(p) > r * 0.25) out.push(p.clone()); };
  via.forEach((t, i) => {
    const G = t.map(V), e = { p: G[0], d: G[0].clone().sub(G[1]).normalize() };
    ajouter(portee(X, e, r, libres[i])); ajouter(G);
    X = { p: G.at(-1), d: G.at(-1).clone().sub(G.at(-2)).normalize() };
  });
  ajouter(portee(X, b1, r, libres[via.length] || {}));
  return out;
}
/** Courbe lue à des abscisses choisies (parts de la longueur) : TubeGeometry y pose ses anneaux. */
class Reperee extends THREE.Curve {
  constructor(c, u) { super(); this.c = c; this.u = u; }
  getPointAt(t, o) { return this.c.getPointAt(this.u[Math.round(t * (this.u.length - 1))], o); }
  getTangentAt(t, o) { return this.c.getTangentAt(this.u[Math.round(t * (this.u.length - 1))], o); }
}
/**
 * Assouplit une ligne : nulle part plus serrée que le rayon R. Les plis trop vifs s'étalent sur leurs voisins ; les deux bouts
 * gardent leur place et leur direction, et rien ne descend plus bas que le point le plus bas d'origine (boyau posé).
 */
export function assouplir(points, r, R) {
  const c = new THREE.CatmullRomCurve3(points.map(V), false, 'centripetal'), L = c.getLength(), n = Math.max(12, Math.round(L / (1.1 * r)));
  c.arcLengthDivisions = Math.min(6000, n * 4); c.updateArcLengths();
  const Q = c.getSpacedPoints(n), F = 3 * (n + 1), bas = Math.min(...Q.map((p) => p.y)); let P = new Float64Array(F), touche = false;
  Q.forEach((p, i) => p.toArray(P, 3 * i));
  let vif = 0; const pas = L / n; // rien à faire si aucune courbe n'est trop vive
  for (let i = 3; i < F - 3; i += 3) vif = Math.max(vif, Math.hypot((P[i - 3] + P[i + 3]) / 2 - P[i], (P[i - 2] + P[i + 4]) / 2 - P[i + 1], (P[i - 1] + P[i + 5]) / 2 - P[i + 2]));
  if (vif < (1.04 * pas * pas) / (2 * R)) return points;
  for (let tour = 0; tour < 40; tour++) {
    let h = 0, pire = 0; for (let i = 3; i < F; i += 3) h += Math.hypot(P[i] - P[i - 3], P[i + 1] - P[i - 2], P[i + 2] - P[i - 1]);
    h /= n; const s = (h * h) / (2 * R);
    for (let k = 0; k < 24; k++) for (let i = 1; i < n; i++) {
      const j = 3 * i, x = (P[j - 3] + P[j + 3]) / 2 - P[j], y = (P[j - 2] + P[j + 4]) / 2 - P[j + 1], z = (P[j - 1] + P[j + 5]) / 2 - P[j + 2], m = Math.hypot(x, y, z);
      if (m <= s) continue;
      if (!k) pire = Math.max(pire, m / s);
      const a = i > 3 ? 1 : 0, b = i > 2 && i < n - 2 ? 1 : 0, d = i < n - 3 ? 1 : 0, l = (1 - s / m) / (b + (a + d) / 4 || 1);
      P[j] += b * l * x; P[j + 1] += b * l * y; P[j + 2] += b * l * z;
      P[j - 3] -= (a * l * x) / 2; P[j - 2] -= (a * l * y) / 2; P[j - 1] -= (a * l * z) / 2; P[j + 3] -= (d * l * x) / 2; P[j + 4] -= (d * l * y) / 2; P[j + 5] -= (d * l * z) / 2;
      if (P[j + 1] < bas) P[j + 1] = bas;
    }
    if (pire < 1.04) break;
    touche = true;
    // points de nouveau à pas égal
    const u = [0]; for (let i = 3; i < F; i += 3) u.push(u.at(-1) + Math.hypot(P[i] - P[i - 3], P[i + 1] - P[i - 2], P[i + 2] - P[i - 1]));
    const N = P.slice(); for (let i = 3, k = 1; i < n - 2; i++) { const t = (u[n] * i) / n; while (u[k] < t) k++; const f = (t - u[k - 1]) / (u[k] - u[k - 1] || 1); for (let q = 0; q < 3; q++) N[3 * i + q] = P[3 * k - 3 + q] + f * (P[3 * k + q] - P[3 * k - 3 + q]); }
    P = N;
  }
  return touche ? Q.map((p, i) => p.fromArray(P, 3 * i)) : points;
}
/** Gaine du boyau : anneaux serrés dans les courbes (7 degrés), espacés dans les parties droites ; doux : courbe la plus serrée, en rayons. */
export function gaine(points, r, mat = 'hose', { radial = r > 0.0125 ? 12 : r > 0.0065 ? 10 : 8, doux = 9 } = {}) {
  const c = new THREE.CatmullRomCurve3((doux ? assouplir(points, r, doux * r) : points).map(V), false, 'centripetal'), L = c.getLength(), n = Math.max(24, Math.round(L / Math.max(0.004, r * 0.7)));
  c.arcLengthDivisions = Math.min(6000, n * 3); c.updateArcLengths();
  const u = [0], a = new THREE.Vector3(), b = new THREE.Vector3(); c.getTangentAt(0, a);
  for (let i = 1; i < n; i++) { c.getTangentAt(i / n, b); if (a.dot(b) < 0.9926 || ((i + 1) / n - u.at(-1)) * L > 9 * r) { u.push(i / n); a.copy(b); } }
  u.push(1);
  const geo = new THREE.TubeGeometry(new Reperee(c, u), u.length - 1, r, radial, false), m = new THREE.Mesh(geo, typeof mat === 'string' ? matBoyau(points, mat) : mat);
  geo.userData.edgeAngle = 70; m.userData.noEdges = true;
  return m;
}
/** Étiquette de l'outil Circuits : [id, nom, départ, arrivée]. */
export const nommer = (m, c) => { if (c) Object.assign(m.userData, { circuit: c[0], circuitLabel: c[1], circuitFrom: c[2], circuitTo: c[3] }); return m; };
/** Boyau complet : raccords aux deux prises, portées libres et tronçons tenus entre les deux. */
export function flexible(A, B, r, { versA = null, versB = null, raccordA = {}, raccordB = {}, circuit = null, radial, mat = 'hose', ...o } = {}) {
  const a1 = monter(A, r, { vers: versA, ...raccordA }), b1 = monter(B, r, { vers: versB, ...raccordB }), g = new THREE.Group();
  g.add(nommer(gaine(trace(a1, b1, r, o), r, mat, radial ? { radial } : {}), circuit), a1.objet, b1.objet);
  return g;
}

/**
 * Raccord mâle laissé sur la pièce (mêmes cotes que l'adaptateur de la bibliothèque) : { objet, q }. Le boyau s'y visse avec
 * raccord(q, r, { adapt: false }). bouchon : capuchon de plastique sur un raccord sans boyau.
 */
export function male(o, r, { bouchon = false } = {}) {
  const g = new THREE.Group(), d = V(o.d).normalize(), p = V(o.p), seg = r > 0.0125 ? 20 : 14;
  g.add(S.lathe([[0, -0.06 * r], [1.22 * r, -0.06 * r], [1.22 * r, 0.1 * r], [0, 0.1 * r]], M.raccord, { seg }), S.nut(2.35 * r, 0.8 * r, M.raccord, { pos: [0, 0.5 * r, 0] }));
  g.add(S.lathe([[0, 0.85 * r], [0.84 * r, 0.85 * r], [0.84 * r, 1.02 * r], [0.76 * r, 1.06 * r], [0.76 * r, 1.7 * r], [0.7 * r, 1.78 * r], [0.45 * r, 1.78 * r], [0.45 * r, 1 * r], [0, 1 * r]], M.raccord, { seg }));
  if (bouchon) g.add(S.lathe([[0.8 * r, 0.95 * r], [1.05 * r, 0.95 * r], [1.02 * r, 2.15 * r], [0.9 * r, 2.3 * r], [0, 2.3 * r]], 'plastic', { seg }));
  g.position.copy(p); g.quaternion.setFromUnitVectors(Y, d);
  return { objet: g, q: { p: p.addScaledVector(d, 0.95 * r), d } };
}

/** Tube rigide d'acier : tronçons droits, coudes cintrés de rayon R, écrou à chaque bout (faux : sans écrou). */
export function tubeRigide(pts, r, { R = 4 * r, mat = 'zinc', ecrous = [true, true] } = {}) {
  const P = pts.map(V), l = [P[0]], g = new THREE.Group();
  for (let i = 1; i < P.length - 1; i++) {
    const a = P[i - 1].clone().sub(P[i]), b = P[i + 1].clone().sub(P[i]), c = Math.min(R, a.length() * 0.48, b.length() * 0.48);
    const u = P[i].clone().addScaledVector(a.normalize(), c), w = P[i].clone().addScaledVector(b.normalize(), c);
    for (let k = 0; k <= 5; k++) { const t = k / 5; l.push(u.clone().multiplyScalar((1 - t) ** 2).addScaledVector(P[i], 2 * t * (1 - t)).addScaledVector(w, t * t)); }
  }
  l.push(P.at(-1));
  const cb = new THREE.CatmullRomCurve3(l, false, 'centripetal'), geo = new THREE.TubeGeometry(cb, Math.max(8, l.length * 2), r, 8, false);
  g.add(new THREE.Mesh(geo, matiere(mat)));
  for (const [k, i, j] of [[0, 0, 1], [1, l.length - 1, l.length - 2]]) if (ecrous[k]) {
    const d = l[j].clone().sub(l[i]).normalize(), n = S.lathe([[0, 0], [1.7 * r, 0], [1.9 * r, 0.3 * r], [1.9 * r, 1.7 * r], [1.5 * r, 2.1 * r], [1.5 * r, 2.9 * r], [1.02 * r, 3.1 * r]], mat, { seg: 6 });
    n.position.copy(l[i]); n.quaternion.setFromUnitVectors(Y, d); g.add(n);
  }
  return g;
}

// ------------------------------------------------------------------ câbles
/** Presse-étoupe vissé sur une face : embase six-pans, chapeau, lèvre ; le câble (rayon r) sort dans l'axe. */
export function presseEtoupe(q, r, mat = 'plastic') {
  const g = new THREE.Group(), d = V(q.d).normalize(), p = V(q.p);
  g.add(S.nut(4.2 * r, 1.3 * r, mat, { pos: [0, 0.6 * r, 0] }), S.lathe([[0, 1.2 * r], [1.75 * r, 1.2 * r], [1.75 * r, 2.1 * r], [1.9 * r, 2.2 * r], [1.9 * r, 3.6 * r], [1.25 * r, 4.6 * r], [1.02 * r, 4.6 * r], [1.02 * r, 2.4 * r]], mat, { seg: 14 }));
  g.position.copy(p); g.quaternion.setFromUnitVectors(Y, d);
  return { objet: g, p: p.clone().addScaledVector(d, 3.2 * r), d };
}
/** Câble électrique entre deux presse-étoupes, ou deux bouts { p, d } déjà montés (A.objet absent). */
export function filer(A, B, r, { mat = 'rubber', circuit = null, radial = 8, ...o } = {}) {
  const g = new THREE.Group(); g.add(nommer(gaine(trace(A, B, r, o), r, mat, { radial }), circuit));
  for (const e of [A, B]) if (e.objet) g.add(e.objet);
  return g;
}

// ------------------------------------------------------------------ toron : boyaux réunis sous une gaine
const lisse = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
/** Écarte les disques qui se chevauchent (rayons R) ; tirer : rappel vers le centre. */
function ecarter(q, R, jeu, tours, tirer = 0) {
  for (let t = 0; t < tours; t++) {
    if (tirer) for (const p of q) { p.x *= 1 - tirer; p.y *= 1 - tirer; }
    for (let i = 0; i < q.length; i++) for (let j = i + 1; j < q.length; j++) {
      let x = q[j].x - q[i].x, y = q[j].y - q[i].y, l = Math.hypot(x, y); const m = R[i] + R[j] + jeu;
      if (l >= m) continue;
      if (l < 1e-6) { x = 1; y = 0.3 * (j - i); l = Math.hypot(x, y); }
      const e = ((m - l) / l) * 0.5; q[i].x -= x * e; q[i].y -= y * e; q[j].x += x * e; q[j].y += y * e;
    }
  }
  return q;
}
/**
 * axe : ligne centrale { p[] } dense, du plan de départ au plan d'arrivée ; brins : [{ a, b, r }] où a, b sont les bouts
 * { p, d } de chaque boyau (déjà dans la douille ou sur leur guide) ; t0, t1 : part de la longueur où la gaine commence et
 * finit. Rend { lignes : points de chaque brin, R : rayon de la gaine, coeur : axe de la partie gainée, fin : rang du point où elle finit }.
 */
export function toron(axe, brins, { t0 = 0.22, t1 = 0.8, jeu = 0.0012 } = {}) {
  const P = axe.map(V), n = P.length - 1, T = P.map((p, i) => P[Math.min(n, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize());
  T[0].copy(V(brins[0].a.d).normalize()); T[n].copy(V(brins[0].b.d).normalize().negate());
  // repère transporté sans torsion
  const U = [new THREE.Vector3()], q = new THREE.Quaternion();
  U[0].crossVectors(T[0], Math.abs(T[0].y) > 0.8 ? new THREE.Vector3(1, 0, 0) : Y).normalize();
  for (let i = 1; i <= n; i++) U.push(U[i - 1].clone().applyQuaternion(q.setFromUnitVectors(T[i - 1], T[i])).addScaledVector(T[i], 0).normalize());
  const W = U.map((u, i) => new THREE.Vector3().crossVectors(T[i], u));
  const plan = (p, i) => { const v = V(p).sub(P[i]); return { x: v.dot(U[i]), y: v.dot(W[i]) }; };
  const R = brins.map((b) => b.r), A = brins.map((b) => plan(b.a.p, 0)), B = brins.map((b) => plan(b.b.p, n));
  const M = ecarter(A.map((p) => ({ x: p.x * 0.35, y: p.y * 0.35 })), R, jeu, 260, 0.035); ecarter(M, R, jeu, 60);
  // centre du paquet ramené sur l'axe
  const cx = (Math.min(...M.map((p, i) => p.x - R[i])) + Math.max(...M.map((p, i) => p.x + R[i]))) / 2, cy = (Math.min(...M.map((p, i) => p.y - R[i])) + Math.max(...M.map((p, i) => p.y + R[i]))) / 2;
  M.forEach((p) => { p.x -= cx; p.y -= cy; });
  // rotation du paquet qui l'amène au plus près de la disposition d'arrivée, répartie sur toute la longueur
  let phi = 0, note = 1e9;
  for (let k = -18; k <= 18; k++) { const f = (k * Math.PI) / 18, c = Math.cos(f), s = Math.sin(f); const e = M.reduce((z, p, i) => z + (p.x * c - p.y * s - B[i].x) ** 2 + (p.x * s + p.y * c - B[i].y) ** 2, 0) + 0.00012 * Math.abs(k); if (e < note) { note = e; phi = f; } }
  const cum = [0]; for (let i = 1; i <= n; i++) cum.push(cum[i - 1] + P[i].distanceTo(P[i - 1]));
  const Q = [];
  for (let i = 0; i <= n; i++) {
    const t = cum[i] / cum[n], f = phi * lisse(t), c = Math.cos(f), s = Math.sin(f), wa = 1 - lisse(t / t0), wb = lisse((t - t1) / (1 - t1));
    Q.push(M.map((p, k) => { const m = { x: p.x * c - p.y * s, y: p.x * s + p.y * c }; return { x: m.x + (A[k].x - m.x) * wa + (B[k].x - m.x) * wb, y: m.y + (A[k].y - m.y) * wa + (B[k].y - m.y) * wb }; }));
  }
  // éventails des deux bouts : tour à tour on écarte ce qui se touche et on adoucit le long du boyau
  for (let j = 0; j < 36; j++) {
    for (let i = 1; i < n; i++) ecarter(Q[i], R, jeu, 3);
    for (let e = j < 35 ? 5 : 2; e > 0; e--) for (let k = 0; k < brins.length; k++) for (let i = 1; i < n; i++) for (const x of ['x', 'y']) Q[i][k][x] += ((Q[i - 1][k][x] + Q[i + 1][k][x]) / 2 - Q[i][k][x]) * 0.6;
  }
  const lignes = brins.map((b, k) => Q.map((o, i) => P[i].clone().addScaledVector(U[i], o[k].x).addScaledVector(W[i], o[k].y)));
  lignes.forEach((l, k) => { l[0].copy(V(brins[k].a.p)); l[n].copy(V(brins[k].b.p)); });
  const i0 = cum.findIndex((c) => c / cum[n] >= t0), i1 = cum.findIndex((c) => c / cum[n] >= t1);
  return { lignes, R: Math.max(...M.map((p, i) => Math.hypot(p.x, p.y) + R[i])) + 0.0015, coeur: P.slice(i0 + 2, i1 - 3), fin: i1 };
}
/**
 * Boyaux de même parcours, côte à côte sans se croiser : une portée commune au centre (libre : réglages de portee), chacun à
 * son rang. brins : [{ a, b, r }], bouts { p, d } déjà dans leur douille ou sur leur bride. Rend les points de chaque brin.
 */
export function nappe(brins, { libre = {}, t0 = 0.3, t1 = 0.7, jeu = 0.003 } = {}) {
  const bout = (k) => { // plan commun, au-delà de tous les bouts
    const d = V(brins[0][k].d).normalize(), c = brins.map((b) => V(b[k].p)), s = Math.max(...c.map((p) => p.dot(d))), m = new THREE.Vector3();
    c.forEach((p) => m.add(p).addScaledVector(d, s - p.dot(d))); return { p: m.divideScalar(c.length), d };
  };
  const r = Math.max(...brins.map((b) => b.r));
  return toron(semis(portee(bout('a'), bout('b'), r * 1.4, libre), Math.max(0.012, r * 1.8)), brins, { t0, t1, jeu }).lignes;
}
/** Gaine spiralée : bande plate enroulée, fin sillon entre les spires ; colliers de serrage aux deux bouts. */
export function gaineSpiralee(pts, r, mat, { pas = 0.03, bande = 0.88, collier = 'plastic' } = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map(V), false, 'centripetal'), L = c.getLength(), radial = 16, n = Math.min(620, Math.round((L / pas) * 7));
  const geo = new THREE.TubeGeometry(c, n, r, radial, false), p = geo.attributes.position, o = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    c.getPointAt(i / n, o);
    for (let j = 0; j <= radial; j++) {
      const f = (((i / n) * L) / pas + j / radial) % 1, k = f > bande ? 0.93 : 1 + 0.012 * Math.sin((f / bande) * Math.PI), id = i * (radial + 1) + j;
      v.fromBufferAttribute(p, id).sub(o).multiplyScalar(k).add(o); p.setXYZ(id, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals(); geo.userData.edgeAngle = 80;
  const g = new THREE.Group(); g.add(new THREE.Mesh(geo, typeof mat === 'string' ? matiere(mat) : mat));
  if (collier) for (const t of [0.012 / L, 1 - 0.012 / L]) {
    const b = S.ring(r * 1.07, r * 0.96, 0.014, collier, { seg: 24 }); b.position.copy(c.getPointAt(t)); b.quaternion.setFromUnitVectors(Y, c.getTangentAt(t)); g.add(b);
  }
  return g;
}
