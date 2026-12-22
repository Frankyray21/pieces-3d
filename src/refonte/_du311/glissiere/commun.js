// Petites aides de la famille « glissière » : boulonnerie par exemplaire, raccords JIC, poses.
import * as O from '../outils.js';
import { S, THREE, PI, V, T, G, fondre, geoDe, versAxe, repete, tourne, cylE, tuyau, M } from '../outils.js';
import { mat } from '../../../viewer/materials.js';

export const F = fondre;
export const pr = (p, d, male = false) => ({ p: V(p), d: V(d).normalize(), ...(male ? { male: true } : {}) });
const cache = new Map();
/** Vues d'ensemble : facettes réduites, rondelles omises, boulons en prismes simples. */
let LEG = false;
export const allege = (B) => Object.fromEntries(Object.entries(B).map(([id, b]) => [id, (api, o = {}) => {
  if (!o.ensemble || LEG) return b(api, o);
  const q = S.setQuality(0.45); LEG = true;
  try { return b(api, o); } finally { S.setQuality(q); LEG = false; }
}]));
// Tôles, blocs et bagues : arêtes cassées dans les feuilles ; en vue d'ensemble, contours simplifiés (2,5 mm) et arêtes vives.
const TOL = 0.0025;
function dp(p) {
  if (p.length < 3) return p;
  const [a, b] = [p[0], p[p.length - 1]], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); let m = 0, k = 0;
  for (let i = 1; i < p.length - 1; i++) { const d = l < 1e-9 ? Math.hypot(p[i][0] - a[0], p[i][1] - a[1]) : Math.abs((p[i][0] - a[0]) * dy - (p[i][1] - a[1]) * dx) / l; if (d > m) { m = d; k = i; } }
  return m < TOL ? [a, b] : [...dp(p.slice(0, k + 1)).slice(0, -1), ...dp(p.slice(k))];
}
const simple = (p) => { const q = p.map(([x, y]) => [x, y]); if (q.length < 7) return q; const r = dp([...q, q[0]]); r.pop(); return r.length > 2 ? r : q; };
function vive(pts, ep, m, trous) {
  const v2 = (l) => l.map(([x, y]) => new THREE.Vector2(x, y)), sh = new THREE.Shape(v2(simple(pts)));
  for (const h of trous) {
    if (Array.isArray(h[0])) { sh.holes.push(new THREE.Path(v2(simple(h)))); continue; }
    if (h[2] < 0.012) continue;
    const n = h[2] > 0.05 ? 16 : 10; sh.holes.push(new THREE.Path(v2(Array.from({ length: n }, (_, i) => [h[0] + h[2] * Math.cos((-i / n) * 2 * PI), h[1] + h[2] * Math.sin((-i / n) * 2 * PI)]))));
  }
  const g = new THREE.ExtrudeGeometry(sh, { depth: ep, bevelEnabled: false }); g.translate(0, 0, -ep / 2); return new THREE.Mesh(S.creaseNormals(g, 0.7), mat(m));
}
export const tz = (pts, ep, m = 'rougeMRI', o = {}) => (LEG ? T(vive(pts, ep, m, o.trous || []), [0, 0, o.z || 0]) : O.tz(pts, ep, m, o));
export const tx = (pts, ep, m = 'rougeMRI', o = {}) => (LEG ? T(vive(pts, ep, m, o.trous || []), [o.x || 0, 0, 0], [0, -PI / 2, 0]) : O.tx(pts, ep, m, o));
export const ty = (pts, ep, m = 'rougeMRI', o = {}) => (LEG ? T(vive(pts, ep, m, o.trous || []), [0, o.y || 0, 0], [PI / 2, 0, 0]) : O.ty(pts, ep, m, o));
export const tole = (n, pts, c, t, m = 'rougeMRI', trous = []) => (n === 'z' ? tz(pts, t, m, { z: c, trous }) : n === 'x' ? tx(pts, t, m, { x: c, trous }) : ty(pts, t, m, { y: c, trous }));
export const bloc = (x0, x1, y0, y1, z0, z1, m = 'rougeMRI', r) => (LEG ? T(new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)), mat(m)), [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]) : O.bloc(x0, x1, y0, y1, z0, z1, m, r));
export const hss = O.hss;
export const soud = (...a) => (LEG ? G() : O.soud(...a));
export const bague = (rE, rI, c0, c1, m = 'steel', axe = 'y', pos = [0, 0, 0], seg = 48) => (LEG ? S.lathe([[rI, c0], [rE, c0], [rE, c1], [rI, c1], [rI, c0]], m, { axis: axe, pos, seg }) : O.bague(rE, rI, c0, c1, m, axe, pos, seg));
export const disque = (r, c0, c1, m = 'steel', axe = 'y', pos = [0, 0, 0], seg = 48) => (LEG ? S.lathe([[0, c0], [r, c0], [r, c1], [0, c1]], m, { axis: axe, pos, seg }) : O.disque(r, c0, c1, m, axe, pos, seg));
export const ecr6 = (af, h, m, o = {}) => {
  if (!LEG) return S.nut(af, h, m, o);
  const n = new THREE.Mesh(new THREE.CylinderGeometry(af * 0.577, af * 0.577, h, 6), mat(m));
  if (o.axis === 'x') n.rotation.z = -PI / 2; else if (o.axis === 'z') n.rotation.x = PI / 2;
  return o.pos ? T(G(n), o.pos) : G(n);
};
export const cube = (w, h, d, m, o = {}) => (LEG ? T(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(m)), o.pos, o.rot) : S.box(w, h, d, m, o));
export const memo = (k, f) => { if (LEG) k = `~${k}`; if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };

/** Boulon le long de +Y : dessous de tête à l'origine, tige vers -Y. */
export const geoVis = (d, L, tete = 'hex') => memo(`v${d}|${L}|${tete}`, () => {
  if (LEG) return geoDe(S.cyl(d * (tete === 'hex' ? 0.86 : 0.75), d * 0.7, 'steel', { seg: 6, pos: [0, d * 0.35, 0] }), S.cyl(d / 2, L, 'steel', { seg: 5, pos: [0, -L / 2, 0] }));
  if (tete === 'cy') { // six pans creux
    const r = d * 0.75; return geoDe(S.lathe([[0, -L], [d * 0.42, -L], [d / 2, -L + d * 0.12], [d / 2, 0], [r, 0], [r, d * 0.92], [r * 0.92, d], [d * 0.42, d], [d * 0.42, d * 0.45], [0, d * 0.45]], 'steel', { seg: 16 }));
  }
  if (tete === '12p') { // douze pans à embase (TPFS)
    return geoDe(S.lathe([[0, -L], [d / 2, -L], [d / 2, 0], [d * 0.85, 0], [d * 0.85, d * 0.22], [d * 0.62, d * 0.34], [d * 0.62, d * 0.95], [d * 0.55, d], [0, d]], 'steel', { seg: 12 }), cube(d * 1.05, d * 0.6, d * 0.3, 'steel', { pos: [0, d * 0.66, 0] }), cube(d * 0.3, d * 0.6, d * 1.05, 'steel', { pos: [0, d * 0.66, 0] }));
  }
  if (tete === 'carre') return geoDe(S.cyl(d / 2, L, 'steel', { seg: 14, pos: [0, -L / 2, 0] }), cube(d * 0.98, d * 0.8, d * 0.98, 'steel', { r: 0.0015, pos: [0, d * 0.42, 0] }));
  return geoDe(S.bolt(d, L, 'steel', {}));
});
export const geoRond = (d, e = d * 0.16, k = 1.05) => memo(`r${d}|${e}|${k}`, () => { const g = geoDe(bague(d * k, d * 0.54, 0, e, 'steel', 'y', [0, 0, 0], 18)); g.userData.rondelle = true; return g; });
export const geoEcrou = (d, h = d * 0.55) => memo(`e${d}|${h}`, () => geoDe(T(ecr6(d * 1.5, h, 'steel'), [0, h / 2, 0])));
/** Un objet par exemplaire (ou instances si leger) : pts = [[p, dir], …], recul le long de dir. */
export function poses(api, ref, geo, m, pts, ecl, { leger = false, recul = 0 } = {}) {
  if (LEG && geo.userData.rondelle) return;
  const mats = pts.map(([p, d]) => versAxe(V(p).addScaledVector(V(d).normalize(), recul), d));
  const e = typeof ecl === 'function' ? ecl : typeof ecl === 'number' ? (i) => V(pts[i][1]).normalize().multiplyScalar(ecl).toArray() : ecl;
  repete(api, ref, geo, m, mats, e, { leger });
}
/** Raccord JIC : hexagone et bout conique, le long de +Y (r : rayon de passage). */
const droitGeo = (r) => memo(`d${r}`, () => geoDe(T(ecr6(r * 2.7, r * 1.0, 'zinc'), [0, r * 0.5, 0]), S.lathe([[0, r * 0.9], [r * 0.95, r * 0.9], [r * 0.95, r * 2.3], [r * 0.62, r * 2.75], [r * 0.45, r * 2.75], [r * 0.45, r * 2.3], [0, r * 2.3]], 'zinc', { seg: 14 })));
const coudeGeo = (r) => memo(`c${r}`, () => geoDe(T(ecr6(r * 2.7, r * 1.0, 'zinc'), [0, r * 0.5, 0]), S.cyl(r * 0.95, r * 1.6, 'zinc', { seg: 12, pos: [0, r * 1.7, 0] }), cube(r * 2.05, r * 2.05, r * 2.05, 'zinc', { r: r * 0.35, pos: [0, r * 2.6, 0] }),
  S.lathe([[0, 0], [r * 0.95, 0], [r * 0.95, r * 2.2], [r * 0.62, r * 2.65], [r * 0.45, r * 2.65], [0, r * 2.2]], 'zinc', { axis: 'x', seg: 14, pos: [r * 0.6, r * 2.6, 0] })));
/** Raccord droit posé à p vers d ; rend { o, q } : q = prise au bout mâle. */
export function droit(p, d, r = 0.0055, m = 'zinc') {
  const o = new THREE.Mesh(droitGeo(r), mat(m)), D = V(d).normalize(); versAxe(p, D).decompose(o.position, o.quaternion, o.scale);
  return { o, q: { p: V(p).addScaledVector(D, r * 2.1), d: D, male: true } };
}
/** Coude à 90° : visé à p selon d, sortie selon v. */
export function coude90(p, d, v, r = 0.0055, m = 'zinc') {
  const o = new THREE.Mesh(coudeGeo(r), mat(m)), Y = V(d).normalize(), X = V(v); X.addScaledVector(Y, -X.dot(Y)).normalize();
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, new THREE.Vector3().crossVectors(X, Y))); o.position.copy(V(p));
  return { o, q: { p: V(p).addScaledVector(Y, r * 2.6).addScaledVector(X, r * 2.6), d: X, male: true } };
}
/** Bouchon affleurant à six pans creux, face à p, vers d. */
const bouchonGeo = (r) => memo(`b${r}`, () => geoDe(S.lathe([[r * 0.42, 0], [r * 0.42, -r * 0.3], [r * 1.05, -r * 0.3], [r * 1.35, -r * 0.3], [r * 1.35, r * 0.22], [r * 1.22, r * 0.34], [r * 0.5, r * 0.34], [r * 0.42, r * 0.2], [r * 0.42, 0]], 'zinc', { seg: 16 }), S.cyl(r * 0.5, r * 0.1, 'zinc', { seg: 6, pos: [0, r * 0.02, 0] })));
export function bouchon(p, d, r = 0.0072, m = 'zinc') { const o = new THREE.Mesh(bouchonGeo(r), mat(m)); versAxe(p, d).decompose(o.position, o.quaternion, o.scale); return o; }
/** Graisseur. */
const graisseurGeo = () => memo('g', () => geoDe(T(ecr6(0.0105, 0.005, 'zinc'), [0, 0.0025, 0]), S.lathe([[0, 0.005], [0.0035, 0.005], [0.003, 0.009], [0.0034, 0.012], [0.002, 0.0145], [0, 0.0145]], 'zinc', { seg: 10 })));
export function graisseur(p, d) { const o = new THREE.Mesh(graisseurGeo(), mat('zinc')); versAxe(p, d).decompose(o.position, o.quaternion, o.scale); return o; }
/** Cartouche de soupape : six-pans, corps, vis de réglage, le long de d. */
const cartoucheGeo = (r) => memo(`k${r}`, () => geoDe(T(ecr6(r * 2.1, r * 1.3, 'zinc'), [0, r * 0.65, 0]), S.lathe([[0, r * 1.3], [r * 0.82, r * 1.3], [r * 0.78, r * 2.0], [r * 0.4, r * 2.1], [r * 0.4, r * 3.0], [0, r * 3.0]], 'zinc', { seg: 14 }), T(ecr6(r * 1.05, r * 0.45, 'zinc'), [0, r * 2.35, 0])));
export function cartouche(p, d, r = 0.0125, m = 'zinc') { const o = new THREE.Mesh(cartoucheGeo(r), mat(m)); versAxe(p, d).decompose(o.position, o.quaternion, o.scale); return o; }
/** Bossage d'orifice percé, sortie vers d. */
export function orifice(p, d, r = 0.0095, h = 0.004, m = 'rougeMRI') {
  const g = G(bague(r * 1.5, r * 0.8, -0.002, h, m, 'y', [0, 0, 0], 18), disque(r * 0.82, -0.004, -0.001, 'black', 'y', [0, 0, 0], 14)); versAxe(p, d).decompose(g.position, g.quaternion, g.scale); return g;
}
/** Matrice d'une pièce dont l'axe local X va de a à b, l'axe local Z gardé au plus près de z. */
export function axeX(o, a, b, z = [0, 0, 1]) {
  const X = V(b).sub(V(a)).normalize(), Z = V(z).addScaledVector(X, -V(z).dot(X)).normalize();
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, new THREE.Vector3().crossVectors(Z, X), Z)); o.position.copy(V(a)); return o;
}
/** Arc de cercle en points, degrés. */
export const arcs = (cx, cy, r, a0, a1, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * PI) / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
export { S, THREE, PI, V, T, G, geoDe, tourne, cylE, tuyau, M };
