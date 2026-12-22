// Outils propres à la console et au groupe hydraulique de la STM-1500 : fusion par matière, plaques imprimées, raccords
// JIC / ORB / NPT aux cotes SAE, coupleurs rapides, cartouches Sun, bobines, boulonnerie partagée. Mètres, Y vers le haut.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as S from '../../../viewer/shapes.js';
import { withFinish } from '../../../viewer/materials.js';

export const PO = 0.0254;
export const PI = Math.PI;
const { at, box, cyl, lathe, thread, extrude, group } = S;

// ------------------------------------------------------------------ matières
const M = new Map();
const matiere = (nom, p, fin, reglages) => {
  if (!M.has(nom)) {
    const m = p.clearcoat != null ? new THREE.MeshPhysicalMaterial(p) : new THREE.MeshStandardMaterial(p);
    m.name = nom; m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 1;
    M.set(nom, fin ? withFinish(m, fin, reglages) : m);
  }
  return M.get(nom);
};
// Bâti de la console : plaque d'aluminium sablé, un peu plus foncée et mate que les tôles inox qui la ferment.
export const ALU = matiere('stmAluPlaque', { color: 0xa9a9ad, metalness: 0.72, roughness: 0.52 }, 'galva', { fleur: 0, tint: 0.05 });
export const TOLE = matiere('stmToleInox', { color: 0xb9b8b5, metalness: 0.85, roughness: 0.4 }, 'machined', { stretch: 9, fine: 0.02 });
export const BLOC = matiere('stmBlocAcier', { color: 0x8f9092, metalness: 0.9, roughness: 0.42 }, 'machined');
export const BLOC_ALU = matiere('stmBlocAlu', { color: 0xc9cacb, metalness: 0.9, roughness: 0.36 }, 'machined');
export const BLOC_BLEU = matiere('stmBlocBleu', { color: 0x2336a4, metalness: 0.45, roughness: 0.4, clearcoat: 0.3, clearcoatRoughness: 0.3 }, 'paint', { craie: 0, large: 0.05 });
export const VALVE = matiere('stmValveArdoise', { color: 0x56617a, metalness: 0.1, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4 }, 'cast', { fine: 0.07 });
export const GRIS_FONTE = matiere('stmFonteGrise', { color: 0x4b4e52, metalness: 0.25, roughness: 0.55, clearcoat: 0.2, clearcoatRoughness: 0.4 }, 'cast', { fine: 0.05 });
export const MOTEUR = matiere('stmGrisMoteur', { color: 0x565a5d, metalness: 0.1, roughness: 0.52, clearcoat: 0.35, clearcoatRoughness: 0.35 }, 'paintSatin');
export const POMPE = matiere('stmPompeNoire', { color: 0x26282b, metalness: 0.15, roughness: 0.56, clearcoat: 0.3, clearcoatRoughness: 0.35 }, 'cast', { fine: 0.08 });
export const BOITE = matiere('stmBoiteGrise', { color: 0xa3adb0, metalness: 0, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.35 }, 'paintSatin');
export const COFFRET = matiere('stmCoffretGris', { color: 0x7d8184, metalness: 0, roughness: 0.55, clearcoat: 0.3, clearcoatRoughness: 0.35 }, 'paintSatin');
export const LAITON = matiere('stmLaitonZinc', { color: 0xc09a3e, metalness: 1, roughness: 0.38 }, 'machined');
export const IVOIRE = matiere('stmVanneNickel', { color: 0xc6c1a8, metalness: 0.95, roughness: 0.38 }, 'machined');
export const URETHANE = matiere('stmUrethane', { color: 0xd8bf1e, metalness: 0, roughness: 0.55 }, 'plastic');
export const VOYANT = (nom, c) => matiere(`stmVoyant${nom}`, { color: c, metalness: 0, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.15 });
export const DIN = matiere('stmFicheDin', { color: 0xd9d4b4, metalness: 0, roughness: 0.25, transparent: true, opacity: 0.72, clearcoat: 0.7, clearcoatRoughness: 0.2 });
export const CREME = 0xe0d27c;

// ------------------------------------------------------------------ fusion
/** Fond des objets en un groupe d'un maillage par matière (repère du parent commun). */
export function fondre(...objets) {
  const par = new Map();
  const g = new THREE.Group();
  for (const o of objets.flat(3)) {
    if (!o) continue;
    o.updateMatrixWorld(true);
    o.traverse((m) => {
      if (!m.isMesh) return;
      let geo = m.geometry;
      geo = geo.index ? geo.toNonIndexed() : geo.clone();
      geo.applyMatrix4(m.matrixWorld);
      if (m.matrixWorld.determinant() < 0) retourne(geo);
      for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
      if (!geo.attributes.normal) geo.computeVertexNormals();
      if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
      if (!par.has(m.material)) par.set(m.material, []);
      par.get(m.material).push(geo);
    });
  }
  for (const [mat, l] of par) g.add(new THREE.Mesh(l.length > 1 ? mergeGeometries(l, false) : l[0], mat));
  return g;
}
function retourne(geo) {
  for (const a of Object.values(geo.attributes)) {
    const n = a.itemSize, t = a.array;
    for (let i = 0; i < a.count; i += 3) for (let k = 0; k < n; k++) { const x = t[(i + 1) * n + k]; t[(i + 1) * n + k] = t[(i + 2) * n + k]; t[(i + 2) * n + k] = x; }
  }
}
/** Place un objet dans un groupe neuf (l'objet garde son orientation propre). */
export const pose = (o, p = [0, 0, 0], r = null) => { const g = new THREE.Group(); g.add(o); return at(g, p, r); };
/** Oriente le +Y d'un objet vers une direction. */
export function vers(o, p, d) {
  const g = new THREE.Group(); g.add(o); g.position.set(...p);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d).normalize());
  return g;
}
/** Place un objet : son +Y vers dy, son +Z vers dz. */
export function base(o, p, dy, dz) {
  const Y = new THREE.Vector3(...dy).normalize(), Z = new THREE.Vector3(...dz).normalize(), X = new THREE.Vector3().crossVectors(Y, Z);
  const g = new THREE.Group(); g.add(o); g.position.set(...p); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  return g;
}
/** Marquage à l'encre sur une face (fond transparent), face vers +Z, centré. */
export function encre(cle, w, h, dessin, o = {}) {
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, 0, 0.0003), imprime(cle, w * 1000, h * 1000, null, dessin, { px: 5, ...o }));
}
const memo = new Map();
/** Pièce répétée : géométrie construite une fois, clones partagés. */
export function repete(cle, fab) {
  if (!memo.has(cle)) memo.set(cle, fab());
  return memo.get(cle).clone();
}

// ------------------------------------------------------------------ profils
/** Rectangle à coins arrondis, en points (sens trigonométrique). */
export function arrondi(x0, y0, x1, y1, r, n = 5) {
  const p = [];
  const R = Array.isArray(r) ? r : [r, r, r, r]; // bas droite, haut droite, haut gauche, bas gauche
  const c = [[x1, y0, -PI / 2, R[0], -1, 1], [x1, y1, 0, R[1], -1, -1], [x0, y1, PI / 2, R[2], 1, -1], [x0, y0, PI, R[3], 1, 1]];
  for (const [x, y, a, q, sx, sy] of c) {
    if (!q) { p.push([x, y]); continue; }
    for (let i = 0; i <= n; i++) { const t = a + (i / n) * PI / 2; p.push([x + sx * q + Math.cos(t) * q, y + sy * q + Math.sin(t) * q]); }
  }
  return p;
}
/** Arrondit tous les sommets d'un polygone (rayon par sommet : [x, y, r]). */
export function conges(pts, r0 = 0, n = 4) {
  const out = [], N = pts.length;
  pts.forEach(([x, y, r = r0], i) => {
    const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N];
    if (!r) { out.push([x, y]); return; }
    const la = Math.hypot(a[0] - x, a[1] - y), lb = Math.hypot(b[0] - x, b[1] - y), q = Math.min(r, la * 0.49, lb * 0.49);
    const p0 = [x + ((a[0] - x) * q) / la, y + ((a[1] - y) * q) / la], p1 = [x + ((b[0] - x) * q) / lb, y + ((b[1] - y) * q) / lb];
    for (let k = 0; k <= n; k++) { const t = k / n, u = 1 - t; out.push([u * u * p0[0] + 2 * u * t * x + t * t * p1[0], u * u * p0[1] + 2 * u * t * y + t * t * p1[1]]); }
  });
  return out;
}

// ------------------------------------------------------------------ plaques imprimées
const imprimes = new Map();
/**
 * Matière imprimée : dessin(ctx) en millimètres, origine en haut à gauche. Sans navigateur (contrôle dans Node) ou sans
 * canevas : couleur unie.
 */
export function imprime(cle, wmm, hmm, fond, dessin, { px = 2.4, metal = 0, rough = 0.5 } = {}) {
  if (imprimes.has(cle)) return imprimes.get(cle);
  const m = new THREE.MeshStandardMaterial({ color: fond ?? 0x17181a, metalness: metal, roughness: rough });
  if (fond == null) m.visible = typeof document !== 'undefined';
  m.name = `imprime-${cle}`;
  m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 1;
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = Math.max(8, Math.round(wmm * px)); c.height = Math.max(8, Math.round(hmm * px));
    const x = c.getContext('2d');
    if (fond != null) { x.fillStyle = `#${new THREE.Color(fond).getHexString()}`; x.fillRect(0, 0, c.width, c.height); }
    x.scale(c.width / wmm, c.height / hmm);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    dessin(x);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    m.map = t; m.color.set(0xffffff);
    if (fond == null) { m.transparent = true; m.depthWrite = false; }
  }
  imprimes.set(cle, m);
  return m;
}
/** Texte sur une ou plusieurs lignes, hauteur h (mm). */
export function txt(x, s, X, Y, h, { gras = true, coul = '#17181a', al = 'center', inter = 1.18, larg } = {}) {
  x.fillStyle = coul; x.textAlign = al; x.font = `${gras ? 'bold ' : ''}${h}px Arial, Helvetica, sans-serif`;
  String(s).split('\n').forEach((l, i) => x.fillText(l, X, Y + i * h * inter, larg));
}
export const rond = (x, X, Y, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); };
export const cadre = (x, X, Y, w, h, e = 0.6, c = '#17181a') => { x.strokeStyle = c; x.lineWidth = e; x.strokeRect(X, Y, w, h); };
export const fleche = (x, x0, y0, x1, y1, e = 0.8, deux = true, c = '#17181a') => {
  x.strokeStyle = x.fillStyle = c; x.lineWidth = e; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke();
  const a = Math.atan2(y1 - y0, x1 - x0), t = e * 4;
  const bout = (X, Y, b) => { x.beginPath(); x.moveTo(X + Math.cos(b) * t * 0.4, Y + Math.sin(b) * t * 0.4); x.lineTo(X - t * Math.cos(b - 0.45), Y - t * Math.sin(b - 0.45)); x.lineTo(X - t * Math.cos(b + 0.45), Y - t * Math.sin(b + 0.45)); x.fill(); };
  bout(x1, y1, a); if (deux) bout(x0, y0, a + PI);
};
/** Sigle UM (barres à bout de boulon, comme au cartouche du manuel), hauteur h. */
export function sigle(x, X, Y, h, c = '#17181a') {
  x.strokeStyle = c; x.lineWidth = h * 0.17; x.lineJoin = 'round'; x.lineCap = 'butt';
  x.beginPath(); x.moveTo(X - h * 0.85, Y - h / 2); x.lineTo(X - h * 0.85, Y + h * 0.15); x.quadraticCurveTo(X - h * 0.85, Y + h * 0.5, X - h * 0.48, Y + h * 0.5);
  x.quadraticCurveTo(X - h * 0.12, Y + h * 0.5, X - h * 0.12, Y + h * 0.15); x.lineTo(X - h * 0.12, Y - h * 0.32); x.stroke();
  x.beginPath(); x.moveTo(X + h * 0.1, Y + h / 2); x.lineTo(X + h * 0.1, Y - h * 0.32); x.lineTo(X + h * 0.46, Y + h * 0.36); x.lineTo(X + h * 0.82, Y - h * 0.5); x.lineTo(X + h * 0.82, Y + h / 2); x.stroke();
}
/**
 * Plaque rivetée : contour en points (m, centré ou non), face imprimée vers +Z, dos posé à z = 0. Le dessin couvre la
 * boîte du contour.
 */
export function plaque(cle, pts, e, fond, dessin, { trous = [], rivets = null, chant = TOLE, ...o } = {}) {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const g = group(at(extrude(pts, e, chant, { holes: trous }), [0, 0, e / 2]));
  const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const t of trous) { const p = new THREE.Path(); if (Array.isArray(t[0])) p.setFromPoints(t.map(([x, y]) => new THREE.Vector2(x, y))); else p.absarc(t[0], t[1], t[2], 0, PI * 2, true); sh.holes.push(p); }
  const f = new THREE.ShapeGeometry(sh, 16), uv = f.attributes.uv, P = f.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (P.getX(i) - x0) / (x1 - x0), (P.getY(i) - y0) / (y1 - y0));
  f.translate(0, 0, e + 0.0003);
  g.add(new THREE.Mesh(f, imprime(cle, (x1 - x0) * 1000, (y1 - y0) * 1000, fond, dessin, o)));
  const R = rivets || [[x0 + 0.009, y0 + 0.009], [x1 - 0.009, y0 + 0.009], [x0 + 0.009, y1 - 0.009], [x1 - 0.009, y1 - 0.009]];
  for (const [x, y] of R) g.add(at(lathe([[0, 0], [0.0032, 0], [0.0029, 0.0009], [0.0016, 0.0016], [0, 0.0017]], 'steel', { axis: 'z', seg: 10 }), [x, y, e]));
  return g;
}

// ------------------------------------------------------------------ raccords (cotes SAE J514)
const JIC = { 4: 7 / 16, 6: 9 / 16, 8: 3 / 4, 10: 7 / 8, 12: 17 / 16, 16: 21 / 16, 20: 13 / 8, 24: 15 / 8, 32: 2.5 };
const NPT = { 4: 0.54, 8: 0.84, 12: 1.05, 16: 1.315, 20: 1.66, 24: 1.9, 32: 2.375, 48: 3.5 };
export const rJic = (n) => (JIC[n] * PO) / 2;
export const rNpt = (n) => (NPT[n] * PO) / 2;
/** Prisme six-pans chanfreiné, surplats af, de y0 à y1. */
export const six = (af, y0, y1, mat = 'zinc') => {
  const R = af / 2 / Math.cos(PI / 6), c = R * 0.1;
  return lathe([[0, y0], [R - c, y0], [R, y0 + c * 0.55], [R, y1 - c * 0.55], [R - c, y1], [0, y1]], mat, { seg: 6 });
};
/** Bout mâle JIC 37° de y0 vers +Y (percé). Longueur : 1,25 × rayon + 8 mm. */
export function boutJic(n, y0, mat = 'zinc') {
  const r = rJic(n), L = r * 1.1 + 0.008, a = r * 0.62;
  return lathe([[a * 0.98, y0], [r * 0.86, y0], ...thread(r, y0 + L * 0.12, y0 + L * 0.72, { pitch: 0.0021, maxTurns: 6, chamferBottom: false }), [r * 0.86, y0 + L * 0.76], [a, y0 + L], [a * 0.86, y0 + L], [a * 0.86, y0 + L * 0.3], [0, y0 + L * 0.3]], mat, { seg: 20 });
}
export const LJic = (n) => rJic(n) * 1.1 + 0.008;
/** Prise d'un bout mâle JIC : nez = bout du mâle, d = sortie. L'écrou du boyau prend au départ du filet (raccord sans adaptateur). */
export const nez = (n, bout, d) => ({ p: bout.map((c, i) => c - d[i] * LJic(n) * 0.9), d, n });
/** Queue filetée (ORB ou NPT) sous y = 0. */
export function queue(r, L, mat = 'zinc') {
  return lathe([[0, -L], ...thread(r * 0.965, -L, -0.001, { r1: r, pitch: 0.0021, maxTurns: 6 }), [0, -0.001]], mat, { seg: 20 });
}
/** Bouchon femelle JIC vissé sur un bout mâle auquel le manuel ne donne pas de boyau. q : prise rendue par nez(). */
export function capuchon(q, mat = 'zinc') {
  const r = rJic(q.n), L = LJic(q.n);
  return vers(fondre(six(r * 2.5, 0, L * 0.92, mat), lathe([[0, L * 0.9], [r * 1.02, L * 0.9], [r * 0.94, L * 1.1], [r * 0.8, L * 1.16], [0, L * 1.16]], mat, { seg: 20 })), q.p, q.d);
}
/** Réduction femelle JIC → mâle JIC n sur la prise q ; rend l'objet et sa nouvelle prise. */
export function reduit(q, n, mat = 'zinc') {
  const r = rJic(q.n), h = LJic(q.n) * 0.95, r2 = rJic(n), H = h + r * 0.55;
  return { o: vers(fondre(six(r * 2.5, 0, h, mat), lathe([[0, h * 0.98], [r * 1.08, h * 0.98], [r2 * 1.35, H], [0, H]], mat, { seg: 24 }), boutJic(n, H, mat)), q.p, q.d), q: nez(n, q.p.map((c, i) => c + q.d[i] * (H + LJic(n))), q.d) };
}
/** Té à écrou tournant vissé sur la prise q : sorties mâles haut (dans l'axe) et cote (vers dir). */
export function teTournant(q, dir, mat = 'zinc') {
  const n = q.n, r = rJic(n), h = LJic(n) * 0.95, a = r * 1.22, y = h + a, o = fondre(six(r * 2.5, 0, h, mat), cyl(r * 0.95, a * 0.6, mat, { pos: [0, h + a * 0.2, 0] }), box(a * 1.86, a * 1.9, a * 1.86, mat, { r: a * 0.28, pos: [0, y, 0] }), boutJic(n, y + a * 0.94, mat), pose(boutJic(n, a * 0.92, mat), [0, y, 0], [PI / 2, 0, 0]));
  const D = new THREE.Vector3(...dir).addScaledVector(new THREE.Vector3(...q.d), -new THREE.Vector3(...dir).dot(new THREE.Vector3(...q.d))).normalize().toArray(), au = (u, v) => q.p.map((c, i) => c + q.d[i] * u + D[i] * v);
  return { o: base(o, q.p, q.d, D), haut: nez(n, au(y + a * 0.94 + LJic(n), 0), q.d), cote: nez(n, au(y, a * 0.92 + LJic(n)), D) };
}
/** Adaptateur droit : queue en −Y dans l'orifice (face à y = 0), six-pans, bout JIC en +Y. */
export function droit(n, { bas = n, npt = false, mat = 'zinc' } = {}) {
  const rb = npt ? rNpt(bas) : rJic(bas), r = Math.max(rb, rJic(n)), h = r * 0.62 + 0.003;
  const g = fondre(queue(rb, r * 0.9 + 0.006, mat), six(r * 2.35, 0, h, mat), boutJic(n, h, mat));
  g.userData.bout = h + LJic(n);
  return g;
}
/** Coude 90° : queue en −Y, sortie JIC vers +Z. pivot : écrou tournant au lieu d'une queue. */
export function coude(n, { bas = n, npt = false, mat = 'zinc', angle = 90 } = {}) {
  const rb = npt ? rNpt(bas) : rJic(bas), r = rJic(n), R = Math.max(r, rb), h = R * 0.6 + 0.003, a = (angle * PI) / 180;
  const c = r * 1.5, k = R * 1.02, pts = [];
  for (let i = 0; i <= 8; i++) { const t = (i / 8) * a; pts.push([0, h + 0.001 + c * Math.sin(t), c * (1 - Math.cos(t))]); }
  const p = pts[8], d = new THREE.Vector3(0, Math.cos(a), Math.sin(a));
  const g = fondre(queue(rb, R * 0.9 + 0.006, mat), six(R * 2.35, 0, h, mat), S.tube(pts, k, mat, { seg: 10, radial: 14 }),
    at(S.ball(k, mat), p), vers(fondre(cyl(k * 1.03, r * 0.5, mat, { seg: 20, pos: [0, r * 0.2, 0] }), boutJic(n, r * 0.4, mat)), p, d.toArray()));
  const L = r * 0.4 + LJic(n);
  g.userData.bout = [0, p[1] + d.y * L, p[2] + d.z * L];
  return g;
}
/** Bouchon six-pans (ORB 6408 / HP) : queue dans l'orifice. */
export const bouchon = (n, { npt = false, mat = 'zinc' } = {}) => {
  const r = npt ? rNpt(n) : rJic(n);
  return fondre(queue(r, r * 0.9 + 0.005, mat), six(r * 2.3, 0, r * 0.62 + 0.002, mat));
};
/** Orifice usiné : lamage clair et trou noir (posé sur une face, vers +Y). */
export const orifice = (r, mat = BLOC_ALU) => fondre(
  lathe([[r * 1.45, 0], [r * 1.45, 0.0006], [r * 1.05, 0.0006], [r * 0.98, 0.0002]], mat, { seg: 24 }),
  lathe([[0, 0.0003], [r, 0.0003], [r, 0.0005], [0, 0.0005]], 'blackOxide', { seg: 24 }));

/**
 * Coupleur rapide à visser (traversée de cloison) : face de tôle à y = 0, sortie vers +Y ; douille moletée, bague de
 * couleur. bout : hauteur où le boyau se branche.
 */
export function coupleur(n, bague = 'red', { bouchonne = false } = {}) {
  const r = rJic(n) * 1.12;
  const y = [0, r * 0.75, r * 1.35, r * 3.1, r * 3.5, r * 4.3];
  const l = [
    six(r * 3.1, 0, y[1], 'zinc'),
    lathe([[0, y[1]], [r * 1.28, y[1]], [r * 1.28, y[2] - r * 0.1], [r * 1.12, y[2]], [r * 1.12, y[2] + r * 0.12], [0, y[2] + r * 0.12]], 'zinc', { seg: 28 }),
    // Douille : gorges et bandes moletées.
    lathe([[0, y[2] + r * 0.1], [r * 1.44, y[2] + r * 0.1], [r * 1.5, y[2] + r * 0.18], [r * 1.5, y[2] + r * 0.6], [r * 1.38, y[2] + r * 0.66], [r * 1.38, y[2] + r * 0.78], [r * 1.5, y[2] + r * 0.84], [r * 1.5, y[2] + r * 1.26], [r * 1.38, y[2] + r * 1.32], [r * 1.38, y[2] + r * 1.42], [r * 1.5, y[2] + r * 1.48], [r * 1.46, y[3]], [0, y[3]]], 'steel', { seg: 28 }),
    S.gear(r * 1.485, r * 1.53, 36, r * 0.34, 'zinc', { axis: 'y', pos: [0, y[2] + r * 0.39, 0] }),
    S.gear(r * 1.485, r * 1.53, 36, r * 0.34, 'zinc', { axis: 'y', pos: [0, y[2] + r * 1.05, 0] }),
    lathe([[0, y[3]], [r * 1.36, y[3]], [r * 1.4, y[3] + r * 0.04], [r * 1.4, y[4] - r * 0.04], [r * 1.36, y[4]], [0, y[4]]], bague, { seg: 28 }),
    bouchonne ? lathe([[0, y[4]], [r * 1.42, y[4]], [r * 1.42, y[5] - r * 0.2], [r * 1.3, y[5]], [0, y[5]]], 'steel', { seg: 28 })
      : six(r * 2.35, y[4], y[5], 'zinc'),
  ];
  const g = fondre(l);
  g.userData.bout = y[5]; g.userData.r = r;
  return g;
}

// ------------------------------------------------------------------ cartouches Sun et commandes
/** Bouton moleté noir : bas à y = 0. */
export const bouton = (r, h) => fondre(
  S.gear(r * 0.955, r, 24, h * 0.62, 'plastic', { axis: 'y', pos: [0, h * 0.52, 0] }),
  lathe([[0, 0], [r * 0.6, 0], [r * 0.62, h * 0.18], [r * 0.95, h * 0.21], [r * 0.95, h * 0.83], [r * 0.99, h * 0.85], [r * 0.99, h * 0.94], [r * 0.9, h], [0, h]], 'plastic', { seg: 24 }));
/** Gros bouton cannelé (DMDM / DBAM). */
export const selecteur = (r, h) => fondre(
  S.gear(r * 0.9, r, 12, h * 0.6, 'plastic', { axis: 'y', pos: [0, h * 0.55, 0] }),
  lathe([[0, 0], [r * 0.72, 0], [r * 0.8, h * 0.06], [r * 0.8, h * 0.2], [r * 0.98, h * 0.25], [r * 0.9, h * 0.3], [r * 0.9, h * 0.84], [r, h * 0.86], [r, h * 0.95], [r * 0.88, h], [0, h]], 'plastic', { seg: 24 }),
  lathe([[r * 0.5, h], [r * 0.62, h], [r * 0.62, h + 0.0004], [r * 0.5, h + 0.0004]], 'zinc', { seg: 20 }));
/**
 * Cartouche vissée, assise à y = 0. genre : 'ecrou' (six-pans), 'reglage' (vis et contre-écrou), 'chapeau' (six-pans et
 * capuchon rond), 'bouton', 'selecteur', 'double' (six-pans large et petit).
 */
export function cartouche(genre, af = 0.0222) {
  const r = af / 2;
  return repete(`cart-${genre}-${af}`, () => {
    const joint = lathe([[0, 0], [r * 1.32, 0], [r * 1.32, 0.0008], [0, 0.0008]], 'zinc', { seg: 24 });
    if (genre === 'ecrou') return fondre(joint, six(af, 0, r * 1.1));
    if (genre === 'double') return fondre(joint, six(af * 1.15, 0, r * 1.5), cyl(r * 0.95, r * 0.35, 'steel', { pos: [0, r * 1.62, 0], seg: 20 }), six(af * 0.8, r * 1.75, r * 2.7, 'steel'));
    if (genre === 'reglage') return fondre(joint, six(af, 0, r * 1.7), lathe([[0, r * 1.7], [r * 0.82, r * 1.7], [r * 0.74, r * 2.9], [r * 0.6, r * 3.1], [0, r * 3.1]], 'steel', { seg: 20 }), six(af * 0.5, r * 3.1, r * 3.5, 'darkSteel'), lathe([[0, r * 3.5], ...thread(r * 0.24, r * 3.5, r * 4.4, { maxTurns: 5 }), [0, r * 4.4]], 'darkSteel', { seg: 12 }));
    if (genre === 'chapeau') return fondre(joint, six(af, 0, r * 2.3), lathe([[0, r * 2.3], [r * 0.86, r * 2.3], [r * 0.86, r * 4.5], [r * 0.7, r * 4.75], [0, r * 4.75]], 'steel', { seg: 24 }));
    if (genre === 'bouton') return fondre(joint, six(af, 0, r * 1.6), cyl(r * 0.8, r * 0.9, 'steel', { pos: [0, r * 2.05, 0], seg: 20 }), six(af * 0.62, r * 2.5, r * 2.9, 'darkSteel'), pose(bouton(r * 1.12, r * 1.9), [0, r * 2.9, 0]));
    return fondre(joint, six(af, 0, r * 1.1), cyl(r * 0.8, r * 0.5, 'steel', { pos: [0, r * 1.3, 0], seg: 20 }), pose(selecteur(r * 1.32, r * 3.4), [0, r * 1.5, 0]));
  });
}
/** Fiche DIN translucide, posée sur une face (vers +Y), presse-étoupe vers +X. */
export const ficheDin = () => repete('din', () => fondre(
  box(0.031, 0.004, 0.031, 'plastic', { pos: [0, 0.002, 0] }),
  box(0.028, 0.026, 0.028, DIN, { pos: [0, 0.017, 0], r: 0.003 }),
  box(0.018, 0.012, 0.02, 'plastic', { pos: [0, 0.011, 0] }), box(0.004, 0.012, 0.004, 'red', { pos: [-0.004, 0.02, 0.004] }), box(0.004, 0.012, 0.004, 'umBlue', { pos: [0.004, 0.02, -0.004] }),
  at(lathe([[0, 0], [0.0095, 0], [0.0095, 0.006], [0.008, 0.008], [0.0088, 0.009], [0.0088, 0.016], [0.006, 0.018], [0, 0.018]], 'plastic', { axis: 'x', seg: 12 }), [0.014, 0.016, 0]),
  at(S.bolt(0.003, 0.004, 'steel', { head: 'button' }), [0, 0.03, 0])));
/** Bobine de cartouche (axe Y), base à y = 0. */
export const bobine = (r = 0.0185, h = 0.05) => fondre(
  lathe([[0, 0], [r * 0.96, 0], [r, 0.002], [r, h - 0.002], [r * 0.96, h], [0, h]], POMPE, { seg: 28 }),
  box(r * 1.3, h * 0.72, r * 1.1, POMPE, { pos: [0, h * 0.5, r * 0.85], r: 0.002 }));

// ------------------------------------------------------------------ boulonnerie partagée
/** Boulon hexagonal (tête en +Y, sous-tête à l'origine). */
export const boulon = (d, L, mat = 'zinc') => repete(`b-${d}-${L}-${mat}`, () => S.bolt(d, L, mat));
export const rondelle = (d, mat = 'zinc') => repete(`w-${d}-${mat}`, () => S.washer(d * 1.12, d * 0.55, d * 0.17, mat));
export const ecrou = (d, mat = 'zinc') => repete(`n-${d}-${mat}`, () => S.nut(d * 1.5, d * 0.85, mat));
/** Écrou frein : six-pans et collerette de nylon. */
export const ecrouFrein = (d, mat = 'zinc') => repete(`ln-${d}-${mat}`, () => fondre(S.nut(d * 1.5, d * 0.85, mat), at(S.ring(d * 0.66, d * 0.45, d * 0.25, mat), [0, d * 0.5, 0]), at(S.ring(d * 0.52, d * 0.42, d * 0.1, 'umBlue'), [0, d * 0.62, 0])));
/** Vis à six-pans creux (tête en +Y). */
export const visCreuse = (d, L, mat = 'blackOxide') => repete(`s-${d}-${L}`, () => fondre(
  lathe([[0, d * 0.45], [d * 0.42, d * 0.45], [d * 0.42, d], [d * 0.7, d], [d * 0.75, d * 0.95], [d * 0.75, 0], [d * 0.5, 0], [d * 0.5, -L], [0, -L]].reverse(), mat, { seg: 18 })));
/** Étrier en U (branches en +Y, fond à y = 0) : entraxe e, hauteur h, fil d. */
export function etrier(e, h, d, mat = 'zinc') {
  const p = [], r = e / 2, c = Math.min(r, d * 2);
  p.push([-r, h, 0], [-r, h * 0.5, 0]);
  for (let i = 0; i <= 5; i++) { const t = PI + (i / 5) * PI / 2; p.push([-r + c + Math.cos(t) * c, c + Math.sin(t) * c, 0]); }
  for (let i = 0; i <= 5; i++) { const t = -PI / 2 + (i / 5) * PI / 2; p.push([r - c + Math.cos(t) * c, c + Math.sin(t) * c, 0]); }
  p.push([r, h * 0.5, 0], [r, h, 0]);
  return S.tube(p, d / 2, mat, { sharp: true, seg: 60, radial: 10 });
}
/** Vanne à boisseau à corps carré (BKH) : passage selon Y, levier coudé vers +X, centre à l'origine. a : côté. */
export function vanneBkh(a, { npt = 8, levier = 0.13, mat = 'zinc', bras = [0, -1] } = {}) {
  const r = rNpt(npt);
  const g = [box(a, a, a * 0.85, mat, { r: 0.002 }), at(six(r * 2.5, 0, a * 0.42, mat), [0, a / 2, 0]), at(six(r * 2.5, 0, a * 0.42, mat), [0, -a * 0.92, 0]),
    at(cyl(r * 0.7, a * 0.3, 'steel', { axis: 'z' }), [0, 0, a * 0.55]), at(pose(six(r * 1.5, 0, 0.007, mat), [0, 0, 0], [PI / 2, 0, 0]), [0, 0, a * 0.68])];
  const z = a * 0.78, [dx, dy] = bras;
  g.push(...manette([0, 0, z], [dx, dy, 0], levier));
  return fondre(g);
}
/** Manette coulée : moyeu, bras aminci, boule au bout. */
export function manette(p, d, L, mat = 'zinc') {
  const D = new THREE.Vector3(...d).normalize(), P = new THREE.Vector3(...p);
  const bras = lathe([[0, 0], [0.0075, 0], [0.0048, L * 0.35], [0.0042, L * 0.92], [0, L * 0.92]], mat, { seg: 12 });
  const bout = P.clone().addScaledVector(D, L).add(new THREE.Vector3(0, 0, 0.012));
  const dir = bout.clone().sub(P);
  return [at(lathe([[0, -0.007], [0.0125, -0.007], [0.0125, 0.007], [0.009, 0.011], [0, 0.011]], mat, { axis: 'z', seg: 20 }), p),
    vers(bras, p, dir.toArray()), at(S.ball(0.0092, mat), bout.toArray())];
}
