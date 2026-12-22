// Petites formes propres à la cassette : orifices, brides, boyaux couchés en nappe.
import { filet } from '../soudure.js';
import { S, G, T, THREE, fondre, raccordPose, V, C } from '../commun.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mat as matiere } from '../../../viewer/materials.js';

const memo = new Map(), garde = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
const DIR = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], '-x': [-1, 0, 0], '-y': [0, -1, 0], '-z': [0, 0, -1] };
/** Géométrie d'une révolution, position et normale seules. */
const rev = (prof, seg) => { const o = S.lathe(prof, 'zinc', { seg }); let m; o.updateMatrixWorld(true); o.traverse((c) => { if (c.isMesh) m = c; }); const g = m.geometry.clone().applyMatrix4(m.matrixWorld); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g.index ? g.toNonIndexed() : g; };
/** Têtes de vis posées avec leur rondelle, sans la tige cachée dans la tôle : la cassette en porte plus de deux cents. */
export function vis(pts, d = 0.01, { axis = 'y', m = 'zinc' } = {}) {
  const g = garde(`v${d}`, () => mergeGeometries([rev([[d * 1.05, 0], [d * 1.05, d * 0.16], [0, d * 0.16]], 9), rev([[d * 0.95, d * 0.16], [d * 0.95, d * 0.72], [d * 0.83, d * 0.81], [0, d * 0.81]], 6)]));
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...DIR[axis]));
  return new THREE.Mesh(mergeGeometries(pts.map((p) => g.clone().applyQuaternion(q).translate(...(p.isVector3 ? p.toArray() : p)))), matiere(m));
}
/** Écrou ou raccord à six pans chanfreiné, plein (rien ne se voit au travers une fois posé). */
export function ecrou(s, h, m = 'zinc', { axis = 'y', pos } = {}) {
  const g = garde(`e${s},${h}`, () => rev([[0, -h / 2], [s * 0.5, -h / 2], [s * 0.577, -h * 0.36], [s * 0.577, h * 0.36], [s * 0.5, h / 2], [0, h / 2]], 6)), o = new THREE.Mesh(g, matiere(m));
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...DIR[axis])); const w = G(o); if (pos) w.position.set(...pos); return w;
}
/** Cordon de soudure vu de loin : bourrelet lisse. */
export const soud = (pts, e = 0.007, m = 'red') => filet(pts, e * 1.3, m, { leger: true });

/** Bossage d'orifice : du corps (prof mètres en arrière) à la face d'appui. */
export const bossage = (q, m = 'castIron', prof = 0.02, k = 1.5) => S.rod(q.p.clone().addScaledVector(q.d, -prof), q.p, q.r * k, m, q.r > 0.013 ? 14 : 10);
export const bossages = (liste, m, prof, k) => liste.map((q) => bossage(q, m, prof, k));
/** Orifice laissé ouvert pour un boyau d'un autre groupe : bossage, taraudage sombre. */
export function ouvert(q, m = 'castIron', prof = 0.02) {
  const n = S.ring(q.r * 0.95, q.r * 0.6, 0.0016, 'zinc', { seg: 12 }), f = S.cyl(q.r * 0.62, 0.0012, 'black', { seg: 10 });
  const g = G(n, f); g.position.copy(q.p).addScaledVector(q.d, 0.0006); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.d);
  return G(bossage(q, m, prof), g);
}
/** Bouchon à six pans creux sur un orifice sans emploi sur cette machine. */
export function bouchon(q, m = 'castIron', prof = 0.02) {
  const g = G(ecrou(q.r * 2, q.r * 0.7, 'zinc')); g.position.copy(q.p).addScaledVector(q.d, q.r * 0.35); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.d);
  return G(bossage(q, m, prof), g);
}

/** Ligne brisée adoucie : chaque coin devient une courbe aussi large que les droites le permettent, au plus rc. */
function adoucir(pts, rc) {
  const v = pts.map(V), out = [v[0]];
  for (let i = 1; i < v.length - 1; i++) {
    const a = v[i - 1].clone().sub(v[i]), b = v[i + 1].clone().sub(v[i]), la = a.length(), lb = b.length();
    if (la < 1e-6 || lb < 1e-6) continue;
    const an = Math.PI - a.angleTo(b);
    if (an < 0.03) { out.push(v[i]); continue; }
    const e = Math.min(rc * Math.tan(an / 2) * 1.6 + rc * 0.3, la * 0.5, lb * 0.5), p = v[i].clone().addScaledVector(a.normalize(), e), q = v[i].clone().addScaledVector(b.normalize(), e), n = Math.max(3, Math.min(9, Math.round(an * 6)));
    for (let k = 0; k <= n; k++) { const t = k / n, s = 1 - t; out.push(p.clone().multiplyScalar(s * s).addScaledVector(v[i], 2 * s * t).addScaledVector(q, t * t)); }
  }
  out.push(v[v.length - 1]);
  return out.filter((p, i) => !i || p.distanceTo(out[i - 1]) > 1e-5);
}
/**
 * Rayon de courbure : le tracé, rééchantillonné, se détend là seulement où il tourne plus court que 7 rayons ; les bouts
 * serrés dans les douilles ne bougent pas. Puis on retire les points inutiles des droites.
 */
function detendre(pts, r) {
  let L = 0; const c = [0]; for (let i = 1; i < pts.length; i++) c.push(L += pts[i].distanceTo(pts[i - 1]));
  const n = Math.max(12, Math.min(260, Math.round(L / Math.max(0.011, r)))), h = L / n, p = [];
  for (let i = 0, k = 1; i <= n; i++) { const s = i * h; while (k < c.length - 1 && c[k] < s) k++; p.push(pts[k - 1].clone().lerp(pts[k], Math.min(1, (s - c[k - 1]) / (c[k] - c[k - 1] || 1)))); }
  const tenu = Math.max(1, Math.ceil((3.6 * r) / h)), libre = (i) => i > tenu && i < n - tenu, w = new Float32Array(n + 1), m = new THREE.Vector3(), Q = 7 * r;
  for (let t = 0; t < 260; t++) {
    w.fill(0); let pire = 0;
    for (let i = 1; i < n; i++) {
      const a = p[i].clone().sub(p[i - 1]), b = p[i + 1].clone().sub(p[i]), k = a.angleTo(b) / ((a.length() + b.length()) / 2 || 1);
      if (k * Q > 1) { pire = Math.max(pire, k * Q); for (let j = -4; j <= 4; j++) if (i + j > 0 && i + j < n) w[i + j] = Math.max(w[i + j], 0.5 * (1 - Math.abs(j) / 5)); }
    }
    if (pire < 1.02) break;
    for (let i = 1; i < n; i++) if (w[i] && libre(i)) { m.copy(p[i - 1]).add(p[i + 1]).multiplyScalar(0.5); p[i].lerp(m, w[i]); }
  }
  const out = [p[0]]; let dir = p[1].clone().sub(p[0]).normalize(), dernier = 0;
  for (let i = 1; i < n; i++) { const d = p[i + 1].clone().sub(p[i]).normalize(); if (d.angleTo(dir) > 0.13 || p[i].distanceTo(p[dernier]) > 0.14 || i === tenu || i === n - tenu) { out.push(p[i]); dernier = i; dir = d; } }
  out.push(p[n]); return out;
}
/** Gaine ouverte à ses deux bouts le long de points : anneaux aux seuls points donnés, donc peu de triangles. */
function nappe(P, r, seg, mat) {
  const pos = [], nor = [], I = [], n = P.length, tan = P.map((p, i) => P[Math.min(n - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize());
  let u = Math.abs(tan[0].y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  P.forEach((p, i) => {
    u = u.clone().addScaledVector(tan[i], -u.dot(tan[i])).normalize(); const w = new THREE.Vector3().crossVectors(tan[i], u);
    for (let j = 0; j < seg; j++) { const a = (j / seg) * 2 * Math.PI, k = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a)); pos.push(p.x + k.x * r, p.y + k.y * r, p.z + k.z * r); nor.push(k.x, k.y, k.z); }
    if (i) for (let j = 0; j < seg; j++) { const a = (i - 1) * seg + j, b = (i - 1) * seg + ((j + 1) % seg), c = a + seg, d = b + seg; I.push(a, b, c, c, b, d); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(I);
  g.userData.edgeAngle = 70;
  const m = new THREE.Mesh(g, matiere(mat)); m.userData.noEdges = true; return m;
}
/** Départ du tracé d'un boyau : raccords posés, coins arrondis, plis détendus. */
export function traceDe(A, B, { r = A.r, via = [], versA = null, versB = null, rc = r * 9, droit = 0.4 } = {}) {
  const a = raccordPose(A, r, { vers: versA }), b = raccordPose(B, r, { vers: versB });
  return { a, b, r, pts: detendre(adoucir([a.p, a.p.clone().addScaledVector(a.d, (3.6 + droit) * r), ...via.map(V), b.p.clone().addScaledVector(b.d, (3.6 + droit) * r), b.p], rc), r) };
}
/**
 * Boyau rangé : mêmes raccords que brancher(), mais couché sur un tracé donné au lieu d'être simulé à chaque chargement.
 * o.trace : points calculés d'avance (traces.js) ; circuit : [id, nom, départ, arrivée].
 */
export function boyauRange(A, B, { circuit, mat = 'hose', trace, ...o } = {}) {
  const { a, b, r, pts } = traceDe(A, B, o), P = trace ? trace.map(V) : pts;
  if (trace) { P[0] = a.p.clone(); P[P.length - 1] = b.p.clone(); }
  // Un anneau de plus dans les coudes marqués, sur la courbe qui passe par les points voisins.
  for (let i = P.length - 3; i >= 1; i--) {
    const u = P[i].clone().sub(P[i - 1]), v = P[i + 1].clone().sub(P[i]), w = P[i + 2].clone().sub(P[i + 1]);
    if (u.angleTo(v) < 0.11 && v.angleTo(w) < 0.11 || v.length() < 0.8 * r) continue;
    const l = v.length(); u.normalize(); w.normalize(); v.normalize(); const t0 = u.add(v).normalize(), t1 = w.add(v).normalize();
    P.splice(i + 1, 0, P[i].clone().add(P[i + 1]).multiplyScalar(0.5).addScaledVector(t0.sub(t1), l / 8));
  }
  const m = nappe(P, r, r > 0.02 ? 12 : r > 0.0125 ? 10 : 7, mat);
  if (circuit) { const [id, nom, de, vers] = circuit; Object.assign(m.userData, { circuit: id, circuitLabel: nom, circuitFrom: de, circuitTo: vers }); }
  const g = new THREE.Group(); g.add(m, a.objet, b.objet); g.userData.axe = P; g.userData.r = r; return g;
}
/** Collier de nappe à l'abscisse x : bride pliée serrée sur les boyaux donnés, vissée sur l'appui y. */
export function collier(x, y, boyaux) {
  let z0 = 1e9, z1 = -1e9, h = 0;
  for (const { axe, r } of boyaux.map((b) => b.userData)) for (const u of [x - 0.013, x, x + 0.013]) for (let i = 1; i < axe.length; i++) {
    const a = axe[i - 1], b = axe[i]; if ((a.x - u) * (b.x - u) > 0 || a.x === b.x) continue;
    const p = a.clone().lerp(b, (u - a.x) / (b.x - a.x)); if (p.y > y + 0.13) continue; z0 = Math.min(z0, p.z - r); z1 = Math.max(z1, p.z + r); h = Math.max(h, p.y + r - y);
  }
  h += 0.0005;
  return fondre(
    T(S.box(0.026, 0.004, z1 - z0 + 0.012, C.noir), [x, y + h + 0.002, (z0 + z1) / 2]),
    ...[[z0 - 0.004, -1], [z1 + 0.004, 1]].flatMap(([z, s]) => [T(S.box(0.026, h, 0.004, C.noir), [x, y + h / 2, z]), T(S.box(0.026, 0.004, 0.024, C.noir), [x, y + 0.002, z + s * 0.011]), vis([[x, y + 0.004, z + s * 0.013]], 0.007)]),
  );
}
