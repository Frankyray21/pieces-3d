// Petites formes communes au moteur de la DU311-TVK et à ses circuits (moteur-tvk).
import * as THREE from 'three';
import { S, M, G, T, V, PI, fondre, rr, conge, tz, tx, ty, tuyau as tuyau0, tourne as tourne0, versAxe, vis as vis0 } from '../outils.js';
import { mat, withFinish } from '../../../viewer/materials.js';

/** Gris du moteur Deutz (supposé : le manuel est au trait). */
let _gris; export const gris = () => (_gris ||= (() => { const m = new THREE.MeshPhysicalMaterial({ color: 0x7e8488, metalness: 0, roughness: 0.56, clearcoat: 0.3, clearcoatRoughness: 0.4, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }); m.name = 'grisDeutz'; return withFinish(m, 'paintSatin'); })());
let _alum; /** Tôle d'acier aluminé de l'échappement, un peu bleuie. */
export const alumine = () => (_alum ||= (() => { const m = new THREE.MeshStandardMaterial({ color: 0x9c9791, metalness: 0.85, roughness: 0.48, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }); m.name = 'tubeAlumine'; return withFinish(m, 'galva'); })());

/** Enregistre une pièce fondue ; cache : invisible dans la machine complète. */
export const atelier = (api, opts) => (ref, objet, ecl, { cache = false, ...o } = {}) => (opts.ensemble && cache ? null : api.part(ref, fondre(objet), ecl, o));
/** Une ligne répétée : un objet par position. */
export const chacun = (pt, ref, positions, f, ecl, o = {}) => positions.forEach((p, i) => pt(ref, f(p, i), typeof ecl === 'function' ? ecl(p, i) : ecl, { noLabel: i > 0, ...o }));

/** Profil de révolution remis dans le sens direct (l'axe d'abord, du bas vers le haut), sinon la pièce se voit par l'intérieur. */
const direct = (q) => (q.length > 2 && q.reduce((s, a, i) => { const b = q[(i + 1) % q.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) < 0 ? [...q].reverse() : q);
export const tourne = (q, ...r) => tourne0(direct(q), ...r);
export const dir = (p, d, ...objets) => { const g = G(...objets); versAxe(p, d).decompose(g.position, g.quaternion, g.scale); return G(g); };
/** Six-pans, tête ou écrou, de surplat s et hauteur h, posé en p vers d. */
export const hexa = (p, d, s, h, m = 'zinc') => LEGER ? dir(p, d, S.lathe([[s * 0.577, 0], [s * 0.577, h], [0, h]], m, { seg: 6 })) : dir(p, d, T(S.nut(s, h, m), [0, h / 2, 0]));
export const plein6 = (p, d, s, h, m = 'zinc') => dir(p, d, S.lathe([[0, 0], [s * 0.55, 0], [s * 0.577, h * 0.12], [s * 0.577, h * 0.86], [s * 0.5, h], [0, h]], m, { seg: 6 }));
export const cylD = (p, d, r, h, m = 'steel', seg = 20) => dir(p, d, T(S.cyl(r, h, m, { seg }), [0, h / 2, 0]));
export const rond = (p, d, prof, m, seg = 28) => dir(p, d, S.lathe(direct(prof), m, { seg }));
export const vis1 = (p, d, D, L, m = 'zinc') => LEGER ? tete6(p, d, D, m) : dir(p, d, S.bolt(D, L, m));
export const rondelle = (p, d, D, m = 'zinc') => dir(p, d, T(S.ring(D * 1.05, D * 0.54, D * 0.2, m, { seg: 18 }), [0, D * 0.1, 0]));
export const ecrou = (p, d, D, m = 'zinc') => LEGER ? tete6(p, d, D, m) : dir(p, d, T(S.nut(D * 1.5, D * 0.85, m), [0, D * 0.42, 0]));

/** Nappe de tôle réglée entre deux contours (mêmes nombres de points), deux faces. */
export function nappe(A, B, m, ep = 0.003, n = 6) {
  const a = A.map(V), b = B.map(V), N = a.length, pos = [];
  const q = (i, j) => a[i].clone().lerp(b[i], j / n);
  const cen = new THREE.Vector3(); [...a, ...b].forEach((p) => cen.add(p)); cen.divideScalar(2 * N);
  const G1 = new THREE.BufferGeometry(), I = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i < N; i++) { const p = q(i, j); pos.push(p.x, p.y, p.z); }
  for (let j = 0; j < n; j++) for (let i = 0; i < N - 1; i++) { const k = j * N + i; I.push(k, k + 1, k + N, k + 1, k + N + 1, k + N); }
  G1.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G1.setIndex(I); G1.computeVertexNormals();
  const G2 = G1.clone(), P2 = G2.attributes.position, N2 = G1.attributes.normal;
  for (let i = 0; i < P2.count; i++) P2.setXYZ(i, P2.getX(i) - N2.getX(i) * ep, P2.getY(i) - N2.getY(i) * ep, P2.getZ(i) - N2.getZ(i) * ep);
  G2.setIndex(I.map((_, i) => I[i - (i % 3) + [0, 2, 1][i % 3]])); G2.computeVertexNormals();
  const mm = typeof m === 'string' ? mat(m) : m;
  return G(new THREE.Mesh(G1, mm), new THREE.Mesh(G2, mm));
}
/** Collier à boulon en T autour d'un axe d ; r : rayon serré. */
export const collierT = (p, d, r, l = 0.019, m = 'zinc') => dir(p, d,
  S.lathe([[r, -l / 2], [r + 0.0015, -l / 2], [r + 0.0015, l / 2], [r, l / 2], [r, -l / 2]], m, { seg: 36 }),
  T(S.box(0.008, l * 0.8, 0.013, m, { r: 0.002 }), [r + 0.006, 0, 0.015]), T(S.box(0.008, l * 0.8, 0.013, m, { r: 0.002 }), [r + 0.006, 0, -0.015]),
  T(S.cyl(0.003, 0.055, m, { axis: 'z', seg: 10 }), [r + 0.008, 0, 0]), T(S.nut(0.011, 0.007, m, { axis: 'z' }), [r + 0.008, 0, 0.026]));
/** Collier en U : étrier rond, selle, deux écrous ; axe du tuyau d, tiges vers « bas ». */
export function collierU(p, d, r, bas = [0, -1, 0]) {
  const D = V(d).normalize(), B = V(bas).normalize(), L = new THREE.Vector3().crossVectors(D, B), q = r + 0.004, c = V(p);
  const w = (a, b) => c.clone().addScaledVector(L, a).addScaledVector(B, b), pts = [];
  pts.push(w(q, r * 1.75)); for (let i = 0; i <= 10; i++) { const a = (PI * i) / 10; pts.push(w(q * Math.cos(a), -q * Math.sin(a))); } pts.push(w(-q, r * 1.75));
  const selle = tuyau([w(q * 1.35, r * 1.1), w(q * 0.7, r * 1.1), w(-q * 0.7, r * 1.1), w(-q * 1.35, r * 1.1)], 0.0055, 'zinc', { rc: 0.003, radial: 8 });
  return G(tuyau(pts, 0.004, 'zinc', { rc: 0.008, radial: 8 }), selle, ...[1, -1].map((s) => hexa(w(s * q, r * 1.28), bas, 0.013, 0.008)));
}
/** Tubulure mâle JIC (adaptateur) : six-pans, filetage, cône ; p : portée, d : sortie. Rend l'objet et sa prise. */
export function jic(p, d, r, m = 'zinc') {
  const o = rond(p, d, [[0, -r * 0.5], [r * 0.85, -r * 0.5], [r * 0.85, 0], [0, 0]], m, 14);
  return G(o, hexa(p, d, r * 2.35, r * 0.95, m), rond(p, d, [[r * 0.5, r * 0.9], [r * 0.86, r * 0.9], [r * 0.86, r * 1.0], [r * 0.95, r * 1.06], [r * 0.95, r * 1.7], [r * 0.7, r * 1.95], [r * 0.5, r * 1.95], [r * 0.5, r * 0.9]], m, 18));
}
/** Coude forgé : de p (portée, sens d) vers e, sortie JIC. Rend { o, p, d } : bout du mâle. */
export function coudeJ(p, d, e, r, { h = 2.6, m = 'zinc' } = {}) {
  const P = V(p), D = V(d).normalize(), E = V(e).normalize(), C = P.clone().addScaledVector(D, r * h), F = C.clone().addScaledVector(E, r * 2.6);
  return { o: G(hexa(p, d, r * 2.35, r * 0.9, m), tuyau([P, C, F], r * 1.02, m, { rc: r * 1.3, radial: 14 }), rond(C.clone().addScaledVector(E, r * 1.5), e, [[r * 1.0, 0], [r * 1.2, 0], [r * 1.2, r * 0.35], [r * 0.95, r * 0.4], [r * 0.95, r * 1.5], [r * 0.7, r * 1.75], [r * 0.5, r * 1.75], [r * 0.5, 0]], m, 18)), p: C.clone().addScaledVector(E, r * 3.0), d: E };
}
export const ellipse = (cx, cy, a, b, n = 48) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * PI; return [cx + a * Math.cos(t), cy + b * Math.sin(t)]; });
export const cercleV = (R, n, z, c = [0, 0], ph = 0) => Array.from({ length: n }, (_, i) => { const a = ph + (i / n) * 2 * PI; return [c[0] + R * Math.cos(a), c[1] + R * Math.sin(a), z]; });
/** Vue de la machine complète : têtes de vis simples, sans tige ni rondelle, tubes à moins de pans. */
let LEGER = false; export const allege = (v) => { const p = LEGER; LEGER = v; return p; };
const AXES = { x: [1, 0, 0], '-x': [-1, 0, 0], y: [0, 1, 0], '-y': [0, -1, 0], z: [0, 0, 1], '-z': [0, 0, -1] };
const tete6 = (p, d, D, m = 'zinc') => dir(p, d, S.lathe([[D * 0.86, 0], [D * 0.86, D * 0.7], [0, D * 0.75]], m, { seg: 6 }));
export const vis = (pts, d = 0.0127, o = {}) => (LEGER ? G(pts.map((p) => tete6(p, AXES[o.axis || 'y'], d, o.m || 'zinc'))) : vis0(pts, d, o));
export const tuyau = (pts, r, m, o = {}) => tuyau0(pts, r, m, LEGER ? { ...o, radial: Math.min(o.radial ?? 14, r > 0.02 ? 14 : r > 0.006 ? 8 : 5) } : o);
export { S, M, G, T, V, PI, fondre, rr, conge, tz, tx, ty, versAxe };
