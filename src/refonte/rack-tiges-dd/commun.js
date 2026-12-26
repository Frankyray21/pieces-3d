// Matières et formes communes au support de tiges et à son chantier (profilés à trous réels, chaînes, silhouettes tirées).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mat, withFinish } from '../../viewer/materials.js';
import { creaseNormals, facesPlanes } from '../../viewer/shapes.js';
import { outil } from '../../models/patine-outils.js';

// ------------------------------------------------------------------ matières
/** Rouge du support : peinture un peu usée aux arêtes, poussière de roc. */
export const rouge = () => outil('rackn-rouge', 'red', { color: 0xb0161b, roughness: 0.52, clearcoat: 0.4 }, 'paint', null,
  { arete: 0.0005, eclats: 0.12, eraflures: 0.4, poussiere: 0.16, crasse: 0.2, f: 5, fond: 0xb9a9a2 });
/** Sections qui coulissent : peinture rayée par le frottement du manchon. */
export const rougeGlisse = () => outil('rackn-rouge-glisse', 'red', { color: 0xa8151a, roughness: 0.55, clearcoat: 0.3 }, 'paint', null,
  { arete: 0.0008, eclats: 0.24, eraflures: 0.9, poussiere: 0.14, crasse: 0.3, f: 6, fond: 0xb9b3ad });
export const acier = () => outil('rackn-acier', 'steel', { color: 0xaeb0b0, roughness: 0.4 }, 'machined', null, { arete: 0.0004, eclats: 0, eraflures: 0.5, poussiere: 0.12, crasse: 0.5, f: 14 });
export const jaune = () => outil('rackn-jaune', 'safety', { color: 0xd9a013, roughness: 0.52, clearcoat: 0.3 }, 'paint', null, { arete: 0.0008, eclats: 0.4, eraflures: 0.6, poussiere: 0.15, crasse: 0.5, f: 14, fond: 0x8b6d52 });
export const noir = () => outil('rackn-noir', 'plastic', { color: 0x26282b, roughness: 0.55 }, 'plastic', { env: 1.4 }, { arete: 0.0004, eclats: 0, eraflures: 0.5, poussiere: 0.14, crasse: 0, f: 14, fond: 0x606266, fondMetal: 0 });
export const rougeOutil = () => outil('rackn-rouge-outil', 'plastic', { color: 0xb8141b, roughness: 0.42 }, 'plastic', { env: 1.2 }, { arete: 0.0004, eclats: 0, eraflures: 0.4, poussiere: 0.12, crasse: 0.3, f: 14, fond: 0xd07a74, fondMetal: 0 });
const divers = new Map();
const une = (nom, params, fin, reg) => {
  let m = divers.get(nom);
  if (!m) { m = withFinish(new THREE.MeshStandardMaterial({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...params }), fin, reg); m.name = nom; divers.set(nom, m); }
  return m;
};
/** Chaîne d'ancrage : acier brun doré par la rouille (photo de l'étape 8). */
export const rouilleChaine = () => une('rackn-chaine-ancrage', { color: 0x7f6345, metalness: 0.55, roughness: 0.58 }, 'cast', { tint: 0.3, env: 1.5 });
/** Chaîne de retenue : bleu terni (photo de l'étape 13). */
export const bleuChaine = () => une('rackn-chaine-retenue', { color: 0x2f6f98, metalness: 0.45, roughness: 0.5 }, 'cast', { tint: 0.28, env: 1.5 });
/** Boulon à œil forgé, brun doré (photo de l'étape 3). */
export const forge = () => une('rackn-forge', { color: 0xb5854c, metalness: 0.45, roughness: 0.55 }, 'cast', { tint: 0.22, env: 1.4 });
export const galva = () => une('rackn-galva', { color: 0xc3c8ca, metalness: 0.6, roughness: 0.5 }, 'galva');
export const plaqueRouille = () => une('rackn-plaque', { color: 0x6f4a35, metalness: 0.4, roughness: 0.75 }, 'cast', { tint: 0.35 });

// ------------------------------------------------------------------ géométrie
export const fusion = (geos, m) => {
  const L = geos.map((g) => { const x = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(x.attributes)) if (!['position', 'normal', 'uv'].includes(k)) x.deleteAttribute(k); return x; });
  return new THREE.Mesh(L.length > 1 ? mergeGeometries(L, false) : L[0], m);
};
/**
 * Profilé carré creux (HSS) de côté a le long de Y, centré : coins arrondis dehors et dedans, trous de goupille percés pour
 * vrai. trous : [axe ('x' ou 'z'), hauteur, rayon]. axe : direction finale du profilé.
 */
export function hss(a, long, m, { trous = [], axe = 'y', t = 0.0048 } = {}) {
  const r = t * 2, ri = r - t, plat = a - 2 * r, geos = [];
  // Faces cachées à la jonction d'un plat et d'un coin : retirées (elles feraient une arête vive au milieu de l'arrondi).
  const net = (g, cache) => {
    const p = g.attributes.position, garde = [];
    for (let i = 0; i < p.count; i += 3) if (!cache([0, 1, 2].map((k) => [p.getX(i + k), p.getY(i + k)]))) garde.push(i, i + 1, i + 2);
    const o = new THREE.BufferGeometry();
    for (const [nom, at] of Object.entries(g.attributes)) o.setAttribute(nom, new THREE.Float32BufferAttribute(garde.flatMap((i) => Array.from({ length: at.itemSize }, (_, c) => at.array[i * at.itemSize + c])), at.itemSize));
    return o;
  };
  const E = 1e-7;
  for (let k = 0; k < 4; k++) {
    const s = new THREE.Shape([[-plat / 2, -long / 2], [plat / 2, -long / 2], [plat / 2, long / 2], [-plat / 2, long / 2]].map((p) => new THREE.Vector2(...p)));
    for (const [ax, y, rt] of trous) if ((ax === 'z') === (k % 2 === 0)) { const c = new THREE.Path(); c.absarc(0, y, rt, 0, Math.PI * 2, true); s.holes.push(c); }
    const g = net(new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 9 }), (v) => v.every(([x]) => Math.abs(x - plat / 2) < E) || v.every(([x]) => Math.abs(x + plat / 2) < E));
    geos.push(g.translate(0, 0, a / 2 - t).rotateY((k * Math.PI) / 2));
    const q = new THREE.Shape(); // coin : quart d'anneau tiré sur la longueur
    q.absarc(0, 0, r, 0, Math.PI / 2, false); q.absarc(0, 0, ri, Math.PI / 2, 0, true);
    geos.push(net(new THREE.ExtrudeGeometry(q, { depth: long, bevelEnabled: false, curveSegments: 5 }), (v) => v.every(([x]) => Math.abs(x) < E) || v.every(([, y]) => Math.abs(y) < E)).translate(plat / 2, plat / 2, -long / 2).rotateX(-Math.PI / 2).rotateY((k * Math.PI) / 2));
  }
  const o = fusion(geos, m);
  o.geometry = creaseNormals(o.geometry, 0.6);
  if (axe === 'x') o.geometry.rotateZ(-Math.PI / 2);
  if (axe === 'z') o.geometry.rotateX(Math.PI / 2);
  return o;
}
/** Contour [u, v] tiré en épaisseur e (centrée), arêtes arrondies b ; plan 'xy' (défaut) ou 'zy' (u le long de Z). */
export function tire(pts, e, m, { trous = [], b = 0.001, plan = 'xy', n = 2 } = {}) {
  const V = (l) => l.map((p) => new THREE.Vector2(p[0], p[1])), c0 = V(pts);
  if (THREE.ShapeUtils.isClockWise(c0)) c0.reverse(); // contour horaire : ExtrudeGeometry laisserait la paroi des trous à l'envers
  const s = new THREE.Shape(c0);
  for (const t of trous) { if (Array.isArray(t[0])) s.holes.push(new THREE.Path(V(t))); else { const c = new THREE.Path(); c.absarc(t[0], t[1], t[2], 0, Math.PI * 2, true); s.holes.push(c); } }
  const g = facesPlanes(new THREE.ExtrudeGeometry(s, { depth: Math.max(1e-5, e - 2 * b), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: n, curveSegments: 10 })).translate(0, 0, -(e - 2 * b) / 2);
  if (plan === 'zy') g.rotateY(-Math.PI / 2);
  return new THREE.Mesh(creaseNormals(g, 0.6), mat(m));
}
/** Polygone aux coins arrondis : [x, y, r]. */
export function conges(S, n = 6) {
  return S.flatMap(([x, y, r = 0], i) => {
    if (!r) return [[x, y]];
    const v = new THREE.Vector2(x, y), a = new THREE.Vector2(...S.at(i - 1)).sub(v), b = new THREE.Vector2(...S[(i + 1) % S.length]).sub(v);
    const la = a.length(), lb = b.length();
    a.normalize(); b.normalize();
    const demi = Math.acos(a.dot(b)) / 2, d = Math.min(r / Math.tan(demi), la * 0.49, lb * 0.49), q = d * Math.tan(demi);
    const c = a.clone().add(b).normalize().multiplyScalar(Math.hypot(q, d)).add(v);
    const a0 = Math.atan2(y + a.y * d - c.y, x + a.x * d - c.x);
    let da = Math.atan2(y + b.y * d - c.y, x + b.x * d - c.x) - a0;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    return Array.from({ length: n + 1 }, (_, k) => [c.x + q * Math.cos(a0 + (da * k) / n), c.y + q * Math.sin(a0 + (da * k) / n)]);
  });
}

/** Maillon soudé (ovale à côtés droits), le long de Y : fil de rayon f, pas p. Sommets par maillon : voir SOMMETS_MAILLON. */
const TOUR = 14, FIL = 6;
/** Sommets d'un maillon, triangles séparés : check-rack compte les maillons avec. */
export const SOMMETS_MAILLON = TOUR * FIL * 6;
function maillon(p, f) {
  const R = f * 1.62, h = Math.max(0, p / 2 + f - R), pts = [];
  for (let i = 0; i < TOUR; i++) { const a = ((i + 0.5) / TOUR) * 2 * Math.PI; pts.push(new THREE.Vector3(R * Math.cos(a), R * Math.sin(a) + Math.sign(Math.sin(a)) * h, 0)); }
  const pos = [], idx = [];
  pts.forEach((q, i) => {
    const t = pts[(i + 1) % TOUR].clone().sub(pts[(i + TOUR - 1) % TOUR]).normalize(), n = new THREE.Vector3(t.y, -t.x, 0);
    for (let j = 0; j < FIL; j++) { const a = (j / FIL) * 2 * Math.PI; pos.push(q.x + n.x * Math.cos(a) * f, q.y + n.y * Math.cos(a) * f, Math.sin(a) * f); }
  });
  for (let i = 0; i < TOUR; i++) for (let j = 0; j < FIL; j++) { const a = i * FIL + j, b = i * FIL + ((j + 1) % FIL), c = ((i + 1) % TOUR) * FIL + j, d = ((i + 1) % TOUR) * FIL + ((j + 1) % FIL); idx.push(a, c, b, b, c, d); } // section de dehors vers +z, tour direct : cet ordre regarde dehors
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(TOUR * FIL * 2), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g.toNonIndexed();
}
/** Chaîne à maillons croisés le long d'un tracé lissé, en un maillage ; size : grosseur (1 = fil de 6 mm). */
export function chaine(points, m, size = 1) {
  const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  c.arcLengthDivisions = 600;
  const pas = 0.0245 * size, n = Math.max(2, Math.round(c.getLength() / pas)), base = maillon(pas, 0.003 * size);
  const up = new THREE.Vector3(0, 1, 0), quart = new THREE.Quaternion().setFromAxisAngle(up, Math.PI / 2), q = new THREE.Quaternion(), geos = [];
  const M = new THREE.Matrix4(), un = new THREE.Vector3(1, 1, 1), jeu = new THREE.Quaternion();
  for (let i = 0; i <= n; i++) {
    q.setFromUnitVectors(up, c.getTangentAt(i / n));
    if (i % 2) q.multiply(quart);
    q.multiply(jeu.setFromAxisAngle(up, 0.22 * Math.sin(i * 2.4))); // chaque maillon tourne un peu : aucune chaîne n'est peignée
    geos.push(base.clone().applyMatrix4(M.compose(c.getPointAt(i / n), q, un)));
  }
  return fusion(geos, m);
}
