// Matières et formes communes au support de tiges et à son chantier (profilés à trous réels, chaînes, silhouettes tirées).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mat, withFinish } from '../../viewer/materials.js';
import { creaseNormals, facesPlanes } from '../../viewer/shapes.js';
import { outil } from '../../models/patine-outils.js';

// ------------------------------------------------------------------ matières
const NAVIGATEUR = typeof document !== 'undefined';
const hz = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const mod = (a, n) => ((a % n) + n) % n;
const doux = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const TIRAGE = Float32Array.from({ length: 4096 }, (_, i) => hz(i * 0.917, i * 1.13 + 5));
/** Bruit périodique : nu cases au tour du profilé, nv sur la longueur de la carte. */
function bruit(u, v, nu, nv, g) {
  const x = u * nu, y = v * nv, i = Math.floor(x), j = Math.floor(y), a = doux(0, 1, x - i), b = doux(0, 1, y - j);
  const at = (p, q) => TIRAGE[(mod(p, nu) * 73 + mod(q, nv) * 151 + g * 977) & 4095];
  return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
}
const LONG_CARTE = 2.4, TOUR_CARTE = 0.2032; // m de profilé par carte ; développé d'un tube de 2 po
/**
 * Peinture rouge d'un support qui sert depuis longtemps (photos des étapes 5, 8, 13 et 14) : rouge sombre terni de poussière de
 * roc, parti en longues plages le long des arêtes et là où tiges et chaînes cognent, jusqu'à la rouille brune, avec un peu
 * d'acier gris au plus fort du frottement. use : 0 (cadre) à 1 (sections qui coulissent). Faces centrées en u = 0, 1/4, 1/2, 3/4.
 */
const usures = new Map();
function peintureUsee(m, use) {
  if (!NAVIGATEUR) return m;
  if (!usures.has(use)) {
    const W = 192, H = 1536, toile = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
    const c = toile(), l = toile(), xc = c.getContext('2d'), xl = l.getContext('2d'), ic = xc.createImageData(W, H), il = xl.createImageData(W, H), g = 40 * use, cote = TOUR_CARTE / 4;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const u = i / W, v = 1 - j / H, w = mod(u * 4 - 0.5, 1), d = Math.min(w, 1 - w) * cote, ar = mod(Math.round(u * 4 - 0.5), 4);
      const fin = bruit(u, v, 48, 576, g + 1), moyen = bruit(u, v, 16, 180, g + 2), large = bruit(u, v, 5, 46, g + 3), zone = bruit(ar / 4, v, 4, 11, g + 4) * 0.65 + bruit(ar / 4, v, 4, 31, g + 5) * 0.35;
      // Arêtes : plages de 10 à 40 cm usées sur 3 à 15 mm, séparées de longueurs presque intactes.
      const lar = 0.0008 + (0.017 + 0.006 * use) * doux(0.42 - 0.12 * use, 0.76, zone), bord = lar * (0.35 + 0.8 * moyen + 0.6 * fin) - d;
      const arete = doux(-0.0005, 0.0007, bord);
      // Faces : quelques grandes plaques de rouille aux bords déchiquetés, allongées, plus fréquentes près des arêtes.
      const champ = 0.52 * large + 0.3 * bruit(u, v, 3, 15, g + 6) + 0.22 * moyen + 0.13 * fin + 0.07 * Math.exp(-d / 0.008), seuil = 0.71 - 0.07 * use, plaque = doux(seuil, seuil + 0.02, champ);
      const nu = Math.max(arete, plaque), halo = Math.max(doux(-0.004, 0, bord), doux(seuil - 0.07, seuil, champ)) * (1 - nu);
      const voile = 0.1 + 0.2 * doux(0.35, 0.75, bruit(u, v, 4, 22, g + 7)), k = 0.9 + 0.12 * large + 0.1 * (fin - 0.5);
      let q = [126 * k, 27 * k, 29 * k];
      q = q.map((t, n) => t + ([128, 114, 104][n] - t) * voile * 0.62);
      q = q.map((t, n) => t + ([84, 32, 27][n] - t) * halo * 0.6);
      const r = doux(0.25, 0.8, fin * 0.6 + moyen * 0.4), gris = doux(0.0045, 0.0085, bord) * doux(0.4, 0.7, moyen) * (0.4 + 0.4 * use);
      let f = [70 + 48 * r, 47 + 28 * r, 37 + 16 * r]; f = f.map((t, n) => t + ([126, 119, 112][n] - t) * gris);
      q = q.map((t, n) => t + (f[n] - t) * nu);
      const o = (j * W + i) * 4;
      ic.data.set([q[0], q[1], q[2], 255], o); il.data.set([255 * (1 - nu) * (1 - voile), 255 * (0.82 + 0.16 * nu * (1 - gris) - 0.2 * nu * gris), 0, 255], o);
    }
    xc.putImageData(ic, 0, 0); xl.putImageData(il, 0, 0);
    const tex = (t, s) => { const x = new THREE.CanvasTexture(t); if (s) x.colorSpace = THREE.SRGBColorSpace; x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 8; return x; };
    usures.set(use, { map: tex(c, true), l: tex(l, false) });
  }
  const t = usures.get(use);
  if (m.map !== t.map) { m.map = t.map; m.color.set(0xffffff); m.clearcoatMap = m.roughnessMap = t.l; m.needsUpdate = true; }
  return m;
}
/** Peinture rouge d'atelier d'un support qui sert : ternie, partie par plages jusqu'à la rouille, poudrée de roc. */
const ROUGE = { roughness: 0.72, clearcoat: 0.22, clearcoatRoughness: 0.42 };
const usee = (nom, use) => peintureUsee(outil(nom, 'red', { color: 0x7e1b1d, ...ROUGE }, 'paint', { tint: 0.14, large: 0.14 },
  { arete: 0.0005, eclats: 0, eraflures: 0.7, poussiere: 0.2, crasse: 0.34, f: 4.5, fond: 0x8d8780, fondMetal: 0.6 }), use);
export const rouge = () => usee('rackn-rouge', 0);
/** Sections qui coulissent : peinture presque partie sur les arêtes et les faces que le manchon ou les tiges frottent. */
export const rougeGlisse = () => usee('rackn-rouge-glisse', 1);
/** Petites pièces rouges (œillets, crochets), sans développé de tube. */
export const rougePlat = () => outil('rackn-rouge-plat', 'red', { color: 0x7a1b1d, ...ROUGE }, 'paintRust', { rust: 0.42, rs: 14, rz: 0.4, re: 0.8, rh: 0.6, rc: 0.3, tint: 0.18, large: 0.2 },
  { arete: 0.0016, eclats: 0.3, eraflures: 0.8, poussiere: 0.24, crasse: 0.5, f: 9, fond: 0x7a6d63, fondMetal: 0.5 });
/** Cordons de soudure : même rouge, plus sombre dans les creux où la crasse reste. */
export const rougeSoude = () => outil('rackn-rouge-soude', 'red', { color: 0x74191b, ...ROUGE, roughness: 0.55 }, 'paintRust', { rust: 0.36, rs: 26, re: 0.6, rh: 0.4, tint: 0.2, large: 0 },
  { arete: 0, eclats: 0.2, eraflures: 0, poussiere: 0.3, crasse: 0.9, f: 12, fond: 0x8d8780 });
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
export const bleuChaine = () => une('rackn-chaine-retenue', { color: 0x2c6d92, metalness: 0.45, roughness: 0.5 }, 'cast', { tint: 0.42, env: 1.5 });
/** Boulon à œil forgé, brun doré (photo de l'étape 3). */
export const forge = () => une('rackn-forge', { color: 0xb5854c, metalness: 0.45, roughness: 0.55 }, 'cast', { tint: 0.22, env: 1.4 });
export const galva = () => une('rackn-galva', { color: 0xb4babc, metalness: 0.6, roughness: 0.5 }, 'galva');
/** Fil du treillis : zinc terni, un peu bruni aux soudures. */
export const fil = () => une('rackn-fil', { color: 0xa3a9aa, metalness: 0.45, roughness: 0.55 }, 'galva', { tint: 0.2 });
export const plaqueRouille = () => une('rackn-plaque', { color: 0x6f4a35, metalness: 0.4, roughness: 0.75 }, 'cast', { tint: 0.35 });

// ------------------------------------------------------------------ géométrie
export const fusion = (geos, m) => {
  const L = geos.map((g) => { const x = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(x.attributes)) if (!['position', 'normal', 'uv'].includes(k)) x.deleteAttribute(k); return x; });
  return new THREE.Mesh(L.length > 1 ? mergeGeometries(L, false) : L[0], m);
};
let piece = 0;
/** Coordonnées de texture d'un profilé carré le long de Y : u au tour du tube (0 au milieu de la face +x), v en longueur. */
function developper(g, a) {
  const p = g.attributes.position, uv = new Float32Array(p.count * 2), dv = hz(++piece, 3);
  const tour = (x, z) => (Math.abs(x) >= Math.abs(z) ? (x > 0 ? 0 : 4) - z / x : (z < 0 ? 2 : 6) + x / z) / 8;
  for (let i = 0; i < p.count; i += 3) {
    const t = [0, 1, 2].map((k) => mod(tour(p.getX(i + k), p.getZ(i + k)), 1)), m = Math.max(...t);
    for (let k = 0; k < 3; k++) { uv[(i + k) * 2] = m - t[k] > 0.5 ? t[k] + 1 : t[k]; uv[(i + k) * 2 + 1] = p.getY(i + k) / LONG_CARTE + dv; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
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
  developper(o.geometry, a);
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
