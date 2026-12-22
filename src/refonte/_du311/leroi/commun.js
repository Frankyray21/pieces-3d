// Aides et cotes communes du compresseur Le Roi. Repère : axe du vilebrequin selon X (volant à −X, pompe à huile à +X),
// Y vers le haut, x = 0 dans le plan du cylindre du milieu. Cotes de P282/P434 (1 px = 1,54 mm) et de la coupe de P432.
import * as THREE from 'three';
import { S as S0, PI, G, M, T, V, fondre, tole, versAxe, rosace } from '../outils.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

/** Formes communes ; ici at() pose par-dessus la pose que l'objet a déjà. */
export const S = { ...S0, at: (o, p, r) => S0.at(G(o), p, r) };
export { PI, G, M, T, V, fondre, tole };
/** Fonte à formes rondes : normales lissées d'une facette à l'autre, arêtes vives gardées. */
export const lisse = (o, a = 0.75) => { o.geometry = toCreasedNormals(o.geometry, a); return o; };
export const F = () => NOIRE;                      // fonte peinte en noir satiné (photo U113)
/** Hauteurs selon l'axe d'un cylindre, depuis l'axe du vilebrequin. */
export const T0 = 0.1486, DECK = 0.330, HC = DECK - T0;
/** Les trois cylindres : milieu, droite (+Z), gauche (−Z) ; bielles côte à côte sur le même maneton. */
export const POSES = [{ a: 0, x: 0 }, { a: PI / 3, x: -0.035 }, { a: -PI / 3, x: 0.035 }];
export const dirCyl = (i) => [0, Math.cos(POSES[i].a), Math.sin(POSES[i].a)];
/** Pose un objet bâti cylindre vertical sur le cylindre i, à la hauteur t. */
export function surCyl(o, i, t = 0) { const { a, x } = POSES[i], g = G(o); g.position.set(x, t * Math.cos(a), t * Math.sin(a)); g.rotation.x = a; return g; }
export const versCyl = (i, d) => dirCyl(i).map((v) => v * d);
export const COURSE2 = 0.0381, BIELLE = 0.228, X_ARBRE = [-0.2927, 0.186];

const cache = new Map();
/** Objet fondu une seule fois ; les exemplaires suivants partagent la géométrie. */
export function memo(cle, f) { if (!cache.has(cle)) cache.set(cle, fondre(f())); return G(cache.get(cle).clone()); }
/** Enregistre une pièce, sauf si le parent la fournit lui-même (opts.hors : repères laissés au parent). */
export const poseur = (api, opts) => (ref, o, d, i = 0) => {
  if (opts.hors && opts.hors.includes(String(ref))) return null;
  return api.part(ref, typeof o === 'function' ? o() : o, d, { noLabel: i > 0 });
};
export function surAxe(o, pos, dir) { const g = G(o); versAxe(pos, dir).decompose(g.position, g.quaternion, g.scale); return g; }
export const rond = (r, n = 48, cx = 0, cy = 0, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * 2 * PI; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
export const visH = (d, L, m = 'zinc') => S.bolt(d, L, m);
/** Rondelle frein fendue, axe Y, portée à y = 0. */
export const grower = (d, m = 'zinc') => {
  const ri = d * 0.53, re = d * 0.86, n = 26, p = [];
  for (let i = 0; i <= n; i++) { const a = 0.09 + (i / n) * (2 * PI - 0.18); p.push([Math.cos(a) * re, Math.sin(a) * re]); }
  for (let i = n; i >= 0; i--) { const a = 0.09 + (i / n) * (2 * PI - 0.18); p.push([Math.cos(a) * ri, Math.sin(a) * ri]); }
  return tole('y', p, d * 0.11, d * 0.22, m);
};
/** Contour enveloppant des cercles [x, y, r] vus d'un centre : rayon le plus long de chaque direction. */
export function lobes(cercles, n = 72, cx = 0, cy = 0) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 2 * PI, u = [Math.cos(a), Math.sin(a)]; let R = 0.004;
    for (const [x, y, r] of cercles) { const X = x - cx, Y = y - cy, b = X * u[0] + Y * u[1], d = b * b - (X * X + Y * Y - r * r); if (d > 0) R = Math.max(R, b + Math.sqrt(d)); }
    return [cx + u[0] * R, cy + u[1] * R];
  });
}
/** Fente en arc (contour) entre deux rayons, extrémités arrondies par quelques points. */
export function fente(r0, r1, a0, a1, n = 7) {
  const p = []; const rm = (r0 + r1) / 2, da = ((r1 - r0) / 2 / rm) * 0.8;
  for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; p.push([Math.cos(a) * r1, Math.sin(a) * r1]); }
  p.push([Math.cos(a1 + da) * rm, Math.sin(a1 + da) * rm]);
  for (let i = n; i >= 0; i--) { const a = a0 + ((a1 - a0) * i) / n; p.push([Math.cos(a) * r0, Math.sin(a) * r0]); }
  p.push([Math.cos(a0 - da) * rm, Math.sin(a0 - da) * rm]);
  return p;
}
const TR = { I: [[0.5, 0, 0.5, 1]], N: [[0, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 1]], L: [[0, 0, 0, 1], [0, 0, 0.9, 0]], E: [[0, 0, 0, 1], [0, 0, 0.9, 0], [0, 0.5, 0.75, 0.5], [0, 1, 0.9, 1]], T: [[0.5, 0, 0.5, 1], [0, 1, 1, 1]], O: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0, 1, 0], [0, 1, 1, 1]], V: [[0, 1, 0.5, 0], [0.5, 0, 1, 1]], U: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0, 1, 0]], ' ': [] };
/** Lettres venues de fonderie, dans le plan XY, centrées, saillie e vers +Z. */
export function moule(txt, h, m, e = 0.0012) {
  const o = [], L = txt.length * h * 0.85;
  [...txt].forEach((c, i) => TR[c].forEach(([a, b, c2, d]) => {
    const w = h * 0.55, x0 = i * h * 0.85 + a * w, x1 = i * h * 0.85 + c2 * w, y0 = b * h, y1 = d * h, l = Math.hypot(x1 - x0, y1 - y0);
    o.push(S.at(S.box(l + h * 0.12, h * 0.14, e, m), [(x0 + x1) / 2 - L / 2, (y0 + y1) / 2 - h / 2, e / 2], [0, 0, Math.atan2(y1 - y0, x1 - x0)]));
  }));
  return G(o);
}
export { rosace };
import { withFinish } from '../../../viewer/materials.js';
const mat2 = (name, color, roughness, fin, metalness = 0) => { const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }); m.name = name; return withFinish(m, fin); };
/** Papier à joint, feutre, boîtier blanc du filtre, bronze des coussinets. */
export const PAPIER = mat2('papierJointLR', 0x5f5642, 0.85, 'plastic'), FEUTRE = mat2('feutreLR', 0xb9ac8f, 0.95, 'plastic');
export const BLANC = mat2('boitierFiltreLR', 0xf0f0ec, 0.38, 'plastic'), REGULE = mat2('reguleLR', 0xa9a7a0, 0.32, 'machined', 0.9);
/** Matrice de pose : position, rotation autour de X. */
export const m4p = (p, a) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), a), new THREE.Vector3(1, 1, 1));
const NOIRE = (() => { const m = new THREE.MeshPhysicalMaterial({ color: 0x3e4044, metalness: 0.05, roughness: 0.5, clearcoat: 0.4, clearcoatRoughness: 0.38, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }); m.name = 'fonteNoireLR'; return withFinish(m, 'paintDark'); })();
