// Atelier commun des deux compresseurs R-55 (refaits à neuf par Opus 5.6) : cotes en pouces, comme les plans, et un
// « lot » par repère, qui range chaque forme par matière et ne donne à la fin qu'un maillage par matière.
// Repère des machines : X = longueur (+X vers le timon), Y = hauteur (0 = dessus du plancher), Z = largeur.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TessellateModifier } from 'three/examples/jsm/modifiers/TessellateModifier.js';
import * as S from '../../viewer/shapes.js';
import { withFinish } from '../../viewer/materials.js';
import { cuireUsure } from '../../viewer/usure.js';
import { prise as orifice, raccord, corde } from '../_commun/raccords.js';

export const PO = 0.0254;
export const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
/** Orifice, en pouces : centre de sa face d'appui et direction de sortie. */
export const prise = (p, d) => orifice(p.map((v) => v * PO), d);

// ------------------------------------------------------------------ matières
const peinture = (color, o = {}, r = {}) => withFinish(new THREE.MeshPhysicalMaterial({
  color, metalness: 0, roughness: 0.44, clearcoat: 0.5, clearcoatRoughness: 0.24, specularIntensity: 1, ...o,
}), 'paint', { tint: 0.13, rough: 0.28, wave: 0.008, ...r });
const metal = (color, metalness, roughness, fin, r = {}) => withFinish(new THREE.MeshStandardMaterial({ color, metalness, roughness }), fin, r);

/** Tresse d'acier inoxydable : fils croisés en losange, dessinés dans une petite texture (lisible aussi dans Node). */
function tresseInox() {
  const N = 64, px = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = ((i + j) / 16) % 1, b = ((i - j + N) / 16) % 1;
    const dessus = (Math.floor((i + j) / 16) + Math.floor((i - j + N) / 16)) % 2 === 0;
    const t = dessus ? a : b, u = dessus ? b : a;
    const fils = 0.66 + 0.34 * Math.abs(Math.sin(t * Math.PI * 4));              // quatre fils par mèche
    const bord = Math.min(1, Math.min(t, 1 - t) * 6 + 0.1) * (0.74 + 0.26 * Math.sin(u * Math.PI));
    const c = 245 * fils * bord;
    px.set([c * 0.955, c * 0.965, c * 0.975, 255], (j * N + i) * 4);
  }
  const t = new THREE.DataTexture(px, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 1.2, metalness: 0.82, roughness: 0.36 });
}

const FABRIQUE = {
  // Quatre rouges : tôle pliée satinée, tube laqué, dessus terni par les bottes et la poussière, pièce achetée (peinture du fabricant).
  rouge: () => voile(peinture(0x9a1115, { roughness: 0.48, clearcoat: 0.4, clearcoatRoughness: 0.3 })),
  rougeTube: () => voile(peinture(0x920d12, { roughness: 0.34, clearcoat: 0.75, clearcoatRoughness: 0.14 }, { tint: 0.07, wave: 0.004 })),
  rougeDessus: () => voile(peinture(0x981316, { roughness: 0.66, clearcoat: 0.1, clearcoatRoughness: 0.5 }, { rough: 0.4, tint: 0.1, large: 0.05, craie: 0.06 })),
  rougeAchat: () => voile(peinture(0xa51a10, { roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.08 }, { fine: 0.03, tint: 0.05, rough: 0.14 })),
  rougeBloc: () => Object.assign(peinture(0x8d120f, { roughness: 0.52, clearcoat: 0.3 }, { fine: 0.42, fs: 40, wave: 0.03, rough: 0.55, tint: 0.3 }), { vertexColors: true }),   // fonte peinte, film d'huile
  rougeCreux: () => peinture(0x4e0d0b, { roughness: 0.6, clearcoat: 0.1 }, { fine: 0.16, fs: 34, tint: 0.25 }),     // fond des ailettes, noirci d'huile
  cordon: () => peinture(0x8b1014, { roughness: 0.46, clearcoat: 0.35 }, { fine: 0.05 }),                    // cordon de soudure peint
  jaune: () => peinture(0xe0a90f),
  gris: () => peinture(0xa7abae, { clearcoat: 0.25 }),
  vertMoteur: () => peinture(0x5c6a60, { roughness: 0.55, clearcoat: 0.25 }, { fine: 0.13, fs: 34, wave: 0.014, rough: 0.4 }),
  bleu: () => peinture(0x1c548c, { clearcoat: 0.45 }, { fine: 0.035 }),
  noir: () => peinture(0x2b2c2f, { roughness: 0.42, clearcoat: 0.55 }, { env: 1.6 }),
  noirFonte: () => peinture(0x303236, { roughness: 0.55, clearcoat: 0.2 }, { env: 1.7, fine: 0.34, fs: 40, wave: 0.024 }),
  fonteGrise: () => peinture(0x4e5155, { roughness: 0.6, clearcoat: 0.12 }, { env: 1.5, fine: 0.2, fs: 34, wave: 0.016 }),  // cylindres : plus clairs que le carter
  charbon: () => peinture(0x3b3e42, { roughness: 0.55, clearcoat: 0.2 }, { env: 1.5 }),
  acier: () => metal(0x8b8e91, 0.9, 0.42, 'machined'),
  boulon: () => metal(0x9a9b98, 0.95, 0.4, 'machined'),
  fonte: () => metal(0x55585b, 0.55, 0.6, 'cast'),
  galva: () => metal(0xaeb3b6, 0.88, 0.5, 'galva'),
  galvaPeint: () => metal(0xa9aeb2, 0.55, 0.5, 'galva'),
  inox: () => metal(0xbcbcb8, 0.95, 0.32, 'machined'),
  alu: () => metal(0xb4b7b9, 0.8, 0.5, 'cast', { fine: 0.05 }),
  laiton: () => metal(0xc49a48, 1, 0.33, 'machined'),
  chrome: () => metal(0xd5d8da, 1, 0.12, 'chrome'),
  larme: () => metal(0x7b7e80, 0.8, 0.48, 'machined', { tint: 0.15, rough: 0.3, stretch: 1, env: 1.6 }),        // relief de la tôle larmée, poli par les bottes
  larmee: () => { const m = metal(0x707273, 0.8, 0.56, 'machined', { tint: 0.2, rough: 0.34, stretch: 1, env: 1.5 }); m.vertexColors = true; return m; },
  caoutchouc: () => metal(0x232426, 0, 0.74, 'rubber'),
  gomme: () => metal(0x252423, 0, 0.9, 'rubber'),
  courroie: () => metal(0x1f2022, 0, 0.7, 'rubber'),
  douille: () => metal(0x232427, 0.45, 0.42, 'machined'),                       // douilles serties noires des boyaux tressés
  plastique: () => metal(0x202124, 0, 0.48, 'plastic'),
  creux: () => metal(0x0c0d0e, 0, 0.95, 'plastic'),
  blanc: () => peinture(0xe9e7de, { clearcoat: 0.2 }),
  rougeVif: () => peinture(0xc4161a),
  bleuVif: () => peinture(0x1f56b0),
  tresse: tresseInox,
  // Saleté posée en relief (depot, coulure) : opacité portée par chaque sommet, bord net, grain de boue sèche.
  boue: () => saletePosee(0x5a4c3f, 0.97, 1), huileSale: () => saletePosee(0x120c08, 0.22, 2), crasse: () => saletePosee(0x2a1712, 0.8, 3), eraflure: () => saletePosee(0x7d3a36, 0.6, 4),
};
const voile = (m) => Object.assign(m, { vertexColors: true });                 // léger voile de poussière sur les dessus (Lot.fin)
let grainSale = null;
/** Grain de la saleté posée : bruit en trois tailles, raccordé aux bords, qui ronge les bords et laisse voir la peinture. */
function grain() {
  if (grainSale) return grainSale;
  const N = 128, px = new Uint8Array(N * N * 4), h = (i, j, n) => hasard(((i + n) % n) * 1.37 + ((j + n) % n) * 57.31 + n);
  const b = (x, y, n) => { const i = Math.floor(x * n), j = Math.floor(y * n), s = (t) => t * t * (3 - 2 * t), u = s(x * n - i), w = s(y * n - j); return (h(i, j, n) * (1 - u) + h(i + 1, j, n) * u) * (1 - w) + (h(i, j + 1, n) * (1 - u) + h(i + 1, j + 1, n) * u) * w; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i / N, y = j / N, v = b(x, y, 7) * 0.34 + b(x, y, 23) * 0.36 + b(x, y, 64) * 0.3, c = 255 * THREE.MathUtils.clamp((v - 0.3) * 3.2, 0.1, 1);
    px.set([c, c, c, 255], (j * N + i) * 4);
  }
  grainSale = new THREE.DataTexture(px, N, N, THREE.RGBAFormat);
  Object.assign(grainSale, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true });
  return grainSale;
}
function saletePosee(color, roughness, rang) {
  const m = metal(color, 0, roughness, 'cast', { fine: roughness > 0.9 ? 0.3 : 0.04, tint: 0.35, fs: 40, env: 1 });
  Object.assign(m, { transparent: true, depthWrite: false, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -rang, polygonOffsetUnits: -rang, side: THREE.DoubleSide });
  if (rang === 1) m.alphaMap = grain();                                        // la boue seulement : l'huile et les coulures restent continues
  m.userData.opaciteUV = true;
  return m;
}
const faites = new Map();
/** Matière partagée par les deux machines, faite à la première demande. */
export function M(nom) {
  if (typeof nom !== 'string') return nom;
  if (!faites.has(nom)) {
    const m = FABRIQUE[nom]();
    m.name = nom === 'gomme' || nom === 'caoutchouc' ? `caoutchouc-${nom}` : nom === 'plastique' || nom === 'creux' ? `plastique-${nom}` : `r55-${nom}`;
    faites.set(nom, m);
  }
  return faites.get(nom);
}

// ------------------------------------------------------------------ chemins et balayages (pouces)
const vec = (p) => (p instanceof THREE.Vector3 ? p : v3(...p));

/** Tuyau cintré : ligne brisée dont chaque angle est arrondi au rayon rb. */
export function cintre(points, rb = 1.5, pas = 9, part = 0.48) {
  const P = points.map(vec), out = [P[0].clone()];
  for (let i = 1; i < P.length - 1; i++) {
    const a = P[i - 1].clone().sub(P[i]), b = P[i + 1].clone().sub(P[i]);
    const la = a.length(), lb = b.length(); a.normalize(); b.normalize();
    const ang = Math.acos(THREE.MathUtils.clamp(a.dot(b), -1, 1));
    if (Math.PI - ang < 0.02) { out.push(P[i].clone()); continue; }
    const r = Math.min(rb, Math.min(la, lb) * part * Math.tan(ang / 2)), d = r / Math.tan(ang / 2);
    const c = P[i].clone().addScaledVector(a.clone().add(b).normalize(), r / Math.sin(ang / 2));
    const p0 = P[i].clone().addScaledVector(a, d).sub(c), p1 = P[i].clone().addScaledVector(b, d).sub(c);
    const axe = p0.clone().cross(p1).normalize(), tour = p0.angleTo(p1);
    for (let k = 0; k <= pas; k++) out.push(p0.clone().applyAxisAngle(axe, (tour * k) / pas).add(c));
  }
  out.push(P[P.length - 1].clone());
  return out;
}

/** Boyau souple : courbe sans boucle, points à pas régulier (po). */
export function souple(points, pas = 0.6) {
  const c = new THREE.CatmullRomCurve3(points.map(vec), false, 'centripetal');
  return c.getSpacedPoints(Math.max(8, Math.round(c.getLength() / pas)));
}

/** Balayage d'un cercle (rayon constant ou fonction de l'abscisse) le long de points rapprochés ; UV en pouces. */
export function balai(P, rayon, radial = 14) {
  const rf = typeof rayon === 'function' ? rayon : () => rayon;
  const n = P.length, pos = [], nor = [], uv = [], idx = [];
  const T = P.map((p, i) => P[Math.min(i + 1, n - 1)].clone().sub(P[Math.max(i - 1, 0)]).normalize());
  const u = v3(0, 1, 0); if (Math.abs(T[0].y) > 0.9) u.set(1, 0, 0);
  u.addScaledVector(T[0], -u.dot(T[0])).normalize();
  const q = new THREE.Quaternion(), w = v3(), d = v3();
  let s = 0;
  for (let i = 0; i < n; i++) {
    if (i) { s += P[i].distanceTo(P[i - 1]); u.applyQuaternion(q.setFromUnitVectors(T[i - 1], T[i])).addScaledVector(T[i], -u.dot(T[i])).normalize(); }
    w.crossVectors(T[i], u);
    const r = rf(s, i), pente = (rf(s + 0.02, i) - rf(s - 0.02, i)) / 0.04;
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      d.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a));
      pos.push(P[i].x + d.x * r, P[i].y + d.y * r, P[i].z + d.z * r);
      d.addScaledVector(T[i], -pente).normalize();
      nor.push(d.x, d.y, d.z);
      uv.push(s, j / radial);
      if (i && j) { const k = i * (radial + 1) + j, m = k - radial - 1; idx.push(m - 1, m, k, m - 1, k, k - 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** Contour convexe rentré de d (sens antihoraire). */
export function rentre(pts, d) {
  const n = pts.length;
  return pts.map((p, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    const n1 = [-(p[1] - a[1]), p[0] - a[0]], n2 = [-(b[1] - p[1]), b[0] - p[0]];
    const l1 = Math.hypot(...n1) || 1, l2 = Math.hypot(...n2) || 1;
    const nx = n1[0] / l1 + n2[0] / l2, ny = n1[1] / l1 + n2[1] / l2, l = (nx * nx + ny * ny) / 2 || 1;
    return [p[0] + (nx * d) / l, p[1] + (ny * d) / l];
  });
}

/** Contour à coins arrondis : points [x, y, rayon]. */
export function arrondi(pts, pas = 7) {
  const n = pts.length, out = [];
  pts.forEach((p, i) => {
    const r = p[2] || 0;
    if (!r) { out.push([p[0], p[1]]); return; }
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    const c = cintre([[a[0], a[1], 0], [p[0], p[1], 0], [b[0], b[1], 0]], r, pas).slice(1, -1);
    c.forEach((q) => out.push([q.x, q.y]));
  });
  return out;
}
export const rect = (x0, y0, x1, y1, r = 0) => arrondi([[x0, y0, r], [x1, y0, r], [x1, y1, r], [x0, y1, r]]);

// ------------------------------------------------------------------ hasard répétable
const hasard = (x) => { const v = Math.sin(x * 127.1 + 31.7) * 43758.5453; return v - Math.floor(v); };
/** Bruit doux à une dimension, 0 à 1. */
const bruit = (x) => { const i = Math.floor(x), f = x - i, t = f * f * (3 - 2 * f); return hasard(i) * (1 - t) + hasard(i + 1) * t; };

// ------------------------------------------------------------------ lot
const E = new THREE.Euler(), Q = new THREE.Quaternion();
const matrice = (p = [0, 0, 0], r = [0, 0, 0]) => new THREE.Matrix4().compose(v3(p[0] * PO, p[1] * PO, p[2] * PO), Q.setFromEuler(E.set(...r)).clone(), v3(1, 1, 1));

export class Lot {
  constructor() { this.m = new THREE.Matrix4(); this.geos = new Map(); this.libres = []; }

  /** Dessine fn dans un repère déplacé (po) et tourné (rad). */
  dans(pos, rot, fn) {
    const avant = this.m;
    this.m = avant.clone().multiply(matrice(pos, rot || undefined));
    fn(this);
    this.m = avant;
    return this;
  }

  _range(matiere, g) {
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    const n = g.attributes.position.count;
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
    if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i));
    g.morphAttributes = {}; g.clearGroups();
    const l = this.geos.get(matiere);
    if (l) l.push(g); else this.geos.set(matiere, [g]);
  }

  /** Géométrie déjà en pouces. */
  geo(matiere, g, pos, rot) {
    g.scale(PO, PO, PO);
    this._range(M(matiere), g.applyMatrix4(this.m.clone().multiply(matrice(pos, rot || undefined))));
    return this;
  }

  /** Objet de shapes.js (mètres), posé en pouces ; matieres : remplace les matières par nom. */
  obj(o, pos, rot, matieres = null) {
    const base = this.m.clone().multiply(matrice(pos, rot || undefined));
    o.updateMatrixWorld(true);
    o.traverse((c) => {
      if (!c.isMesh) return;
      this._range(matieres?.[c.material.name] ? M(matieres[c.material.name]) : c.material, c.geometry.clone().applyMatrix4(base.clone().multiply(c.matrixWorld)));
    });
    return this;
  }

  /** Objet gardé à part (étiquette imprimée) ; null accepté. */
  libre(o, pos, rot) {
    if (!o) return this;
    this.m.clone().multiply(matrice(pos, rot || undefined)).decompose(o.position, o.quaternion, o.scale);
    this.libres.push(o);
    return this;
  }

  /** Bloc w × h × d ; r : arrondi. */
  b(mt, w, h, d, x = 0, y = 0, z = 0, r = 0, rot = null) { return this.obj(S.box(w * PO, h * PO, d * PO, M(mt), { r: r * PO }), [x, y, z], rot); }
  /** Cylindre d'axe donné. */
  c(mt, r, len, axis, x = 0, y = 0, z = 0, o = {}) { return this.obj(S.cyl(r * PO, len * PO, M(mt), { axis, seg: o.seg || 28, ...(o.r2 != null ? { r2: o.r2 * PO } : {}) }), [x, y, z]); }
  /** Pièce tournée, profil [[r, long de l'axe], …]. */
  t(mt, prof, axis, x = 0, y = 0, z = 0, seg = 36) { return this.obj(S.lathe(prof.map(([r, a]) => [r * PO, a * PO]), M(mt), { axis, seg }), [x, y, z]); }
  /** Pièce tournée à flancs doux (pneu, fond bombé). */
  doux(mt, prof, axis, x = 0, y = 0, z = 0, seg = 48) {
    const g = new THREE.LatheGeometry(prof.map(([r, a]) => new THREE.Vector2(r, a)), seg);
    if (axis === 'z') g.rotateX(Math.PI / 2); else if (axis === 'x') g.rotateZ(-Math.PI / 2);
    return this.geo(mt, g, [x, y, z]);
  }
  /** Tôle découpée (contour XY), épaisseur selon Z centrée ; trous : [x, y, r] ou contours. */
  tole(mt, pts, ep, x = 0, y = 0, z = 0, rot = null, trous = [], biseau = 0) {
    const k = (h) => (Array.isArray(h[0]) ? h.map(([a, b]) => [a * PO, b * PO]) : h.map((a) => a * PO));
    return this.obj(S.extrude(pts.map(([a, b]) => [a * PO, b * PO]), ep * PO, M(mt), { holes: trous.map(k), bevel: biseau * PO }), [x, y, z], rot);
  }
  /** Tôle horizontale, contour en plan [x, z] ; y = dessus. */
  dalle(mt, pts, ep, y, trous = []) {
    return this.tole(mt, pts.map(([x, z]) => [x, -z]), ep, 0, y - ep / 2, 0, [-Math.PI / 2, 0, 0], trous.map((h) => (Array.isArray(h[0]) ? h.map(([x, z]) => [x, -z]) : [h[0], -h[1], h[2]])));
  }
  /** Têtes de boulons à rondelles, posées aux points, vers l'axe donné. */
  vis(pts, d, axis, mt = 'boulon', head = 'hex') { return this.obj(S.boltSet(pts.map((p) => p.map((a) => a * PO)), d * PO, d * 0.6 * PO, M(mt), { axis, head })); }
  six(mt, plats, h, axis, x, y, z) { return this.obj(S.cyl((plats / 2 / Math.cos(Math.PI / 6)) * PO, h * PO, M(mt), { axis, seg: 6 }), [x, y, z]); }
  tore(mt, R, r, axis, x, y, z) { return this.obj(S.torus(R * PO, r * PO, M(mt), { axis }), [x, y, z]); }
  /** Cordon de soudure : vagues couchées, largeur et avance un peu inégales, amorce et cratère aux bouts. */
  soude(pts, l = 0.24, mt = 'cordon') {
    const P = pts.map((p) => v3(...p)), r = l * 0.68, pas = Math.max(0.14, l * 0.4), pos = [], idx = [], K = 6;
    const g0 = P[0].x * 3.1 + P[0].y * 1.7 + P[0].z * 2.3, u = v3(), w = v3(), t = v3(), c = v3();
    for (let k = 1; k < P.length; k++) {
      t.subVectors(P[k], P[k - 1]); const long = t.length(); if (long < 0.05) continue; t.divideScalar(long);
      u.set(0, 1, 0); if (Math.abs(t.y) > 0.8) u.set(1, 0, 0); u.addScaledVector(t, -u.dot(t)).normalize(); w.crossVectors(t, u);
      const n = Math.max(4, Math.round(long / pas) * 2), base = pos.length / 3;
      for (let i = 0; i <= n; i++) {
        const s = (i / n) * long, bout = Math.min(1, 0.55 + Math.min(s, long - s) / (l * 1.6));
        const q = r * bout * ((i % 2 ? 1.16 : 0.84) + 0.16 * (bruit(s * 0.55 + g0) - 0.5) + 0.1 * (bruit(s * 2.7 + g0) - 0.5));
        c.copy(P[k - 1]).addScaledVector(t, s);
        for (let j = 0; j < K; j++) {
          const a = (j / K) * Math.PI * 2, x = Math.cos(a) * q, y = Math.sin(a) * q, d = (Math.cos(a) + Math.sin(a)) * r * 0.42 * Math.min(1, Math.min(s, long - s) / l);
          pos.push(c.x + u.x * x + w.x * y + t.x * d, c.y + u.y * x + w.y * y + t.y * d, c.z + u.z * x + w.z * y + t.z * d);
          if (i) { const m = base + i * K + j, o = base + i * K + ((j + 1) % K); idx.push(m - K, o, m, m - K, o - K, o); }
        }
      }
      for (let j = 1, f = base + n * K; j < K - 1; j++) idx.push(base, base + j + 1, base + j, f, f + j, f + j + 1);   // bouts fermés
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return this.geo(mt, g);
  }

  // ---- saleté posée : bandes minces à bord irrégulier, opacité par sommet (uv.x)
  /**
   * Boue tassée dans l'angle d'un plancher et d'une paroi : ligne [[x, z], …] au pied de la paroi, y = plancher, sens = côté du
   * dépôt (+1 : à gauche en regardant le long de la ligne, -1 : à droite) ; l = largeur la plus grande (po) ; haut : 1 contre une paroi, près de 0 au bord libre d'une tôle.
   */
  depot(ligne, y, l = 1.6, sens = 1, { mt = 'boue', graine = 0, plein = 0.5, haut = 1 } = {}) {
    const pos = [], uv = [], idx = [];
    for (let k = 1; k < ligne.length; k++) {
      const [a, b] = [ligne[k - 1], ligne[k]], long = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], nz = [-t[1] * sens, t[0] * sens];
      const n = Math.max(6, Math.round(long / 0.28)), g0 = graine + a[0] * 1.3 + a[1] * 2.9 + 57, base = pos.length / 3;
      for (let i = 0; i <= n; i++) {
        const s = (i / n) * long, coin = Math.max(0, 1 - Math.min(s, long - s) / 5);          // plus épais dans les coins
        const g = bruit(s * 0.16 + g0) * 0.62 + bruit(s * 0.7 + g0 * 1.7) * 0.38, q = Math.max(0, g + coin * 0.35 - (1 - plein) * 0.62);
        const L = l * Math.min(1.5, q * 1.9) * (0.86 + 0.28 * hasard(i + g0)) + 0.08, h = Math.min(0.9, L * 0.32) * haut + 0.02;
        const f = Math.min(1, 0.12 + 1.35 * Math.max(0, bruit(s * 0.31 + g0 * 2.3) - 0.18) + coin * 0.3);        // la boue s'amincit par endroits
        for (const [e, z, o] of [[0, h, 0.92 * f], [0.3 * L, h * 0.42, 0.9 * f], [0.62 * L, 0.035, 0.66 * f], [(1.05 + 0.4 * hasard(i * 3 + g0)) * L, 0.02, 0.26 * f], [1.9 * L + 0.5 + 0.7 * hasard(i * 5 + g0), 0.012, 0]]) {
          pos.push(a[0] + t[0] * s + nz[0] * e, y + z, a[1] + t[1] * s + nz[1] * e); uv.push(o, 0);
        }
        if (i) for (let j = 0; j < 4; j++) { const m = base + i * 5 + j; idx.push(m - 5, m - 4, m, m - 4, m + 1, m); }
      }
    }
    return this._bande(mt, pos, uv, idx);
  }
  /** Dépôt au pied d'une pièce posée : tour du rectangle [x0, x1, z0, z1]. */
  pied([x0, x1, z0, z1], y, l = 1.2, o = {}) { return this.depot([[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]], y, l, -1, o); }

  /** Coulures sur une face verticale : départs p, face tournée vers n (x ou z), longueur et largeur (po). */
  coulures(points, n, long = 5, larg = 0.4, mt = 'crasse', force = 0.5) {
    const pos = [], uv = [], idx = [], N = v3(...n).normalize(), t = v3(0, 1, 0).cross(N).normalize();
    points.forEach((p, k) => {
      const g0 = p[0] * 1.7 + p[1] * 3.1 + p[2] * 2.3 + k, l = long * (0.45 + 0.9 * hasard(g0)), w = larg * (0.6 + 0.8 * hasard(g0 + 4)), base = pos.length / 3;
      for (let i = 0; i <= 12; i++) {
        const f = i / 12, d = (bruit(f * 2 + g0) - 0.5) * w * 0.6, q = w * (0.5 - 0.34 * f + 0.18 * (bruit(f * 7 + g0) - 0.5)) * (i === 12 ? 0.25 : 1), o = force * (1 - f * f) * (0.7 + 0.6 * bruit(f * 5 + g0 + 9));
        for (const [e, a] of [[-q, 0], [-q * 0.45, o], [q * 0.45, o], [q, 0]]) { pos.push(p[0] + t.x * (d + e) + N.x * 0.02, p[1] - f * l, p[2] + t.z * (d + e) + N.z * 0.02); uv.push(Math.min(1, a), 0); }
        if (i) for (let j = 0; j < 3; j++) { const m = base + i * 4 + j; idx.push(m - 4, m, m - 3, m - 3, m, m + 1); }
      }
    });
    return this._bande(mt, pos, uv, idx);
  }
  /** Filet d'huile qui suit une ligne brisée [[x, y, z], …] (faces tournées vers ±Z ou vers le haut), largeur selon X. */
  filet(pts, larg = 0.9, force = 0.8, mt = 'huileSale') {
    const pos = [], uv = [], idx = [], g0 = pts[0][0] * 2.1 + pts[0][2];
    let s = 0, r = 0;
    for (let k = 1; k < pts.length; k++) {
      const a = pts[k - 1], b = pts[k], long = Math.hypot(...b.map((v, i) => v - a[i])), n = Math.max(1, Math.round(long / 0.3));
      for (let i = k === 1 ? 0 : 1; i <= n; i++, r++) {
        const t = i / n, S = s + t * long, q = larg * (0.32 + 0.36 * bruit(S * 0.55 + g0)) * Math.min(1, 0.35 + S * 0.4), d = (bruit(S * 0.3 + g0 + 7) - 0.5) * larg * 0.7;
        for (const [e, o] of [[-q * 1.35, 0], [-q * 0.8, force], [q * 0.8, force], [q * 1.35, 0]]) { pos.push(a[0] + (b[0] - a[0]) * t + d + e, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t); uv.push(o * Math.min(1, 0.3 + S * 0.5), 0); }
        if (r) for (let j = 0; j < 3; j++) { const m = r * 4 + j; idx.push(m - 4, m, m - 3, m - 3, m, m + 1); }
      }
      s += long;
    }
    return this._bande(mt, pos, uv, idx);
  }
  /** Nervure emboutie sur une tôle (face -Z) : dos bombé, flancs doux, bouts qui meurent dans la tôle. */
  nervure(mt, x, y, z, long, larg, haut) {
    const pos = [], idx = [], N = 40, K = 12;
    for (let i = 0; i <= N; i++) for (let j = 0; j <= K; j++) {
      const u = (i / N - 0.5) * (long + larg), w = (j / K - 0.5) * larg, d = Math.hypot(Math.max(0, Math.abs(u) - long / 2), w) / (larg / 2), c = Math.max(0, 1 - d), h = c * c * (3 - 2 * c);
      pos.push(x + u, y + w, z - haut * h);
      if (i && j) { const m = i * (K + 1) + j; idx.push(m - K - 2, m, m - 1, m - K - 2, m - K - 1, m); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return this.geo(mt, g);
  }
  /** Flaque ou plaque mince à bord déchiqueté sur un plan horizontal (huile sous un bloc, boue de bottes). */
  plaque(x, y, z, r, mt = 'boue', force = 0.8) {
    const pos = [x, y, z], uv = [force, 0], idx = [], n = 40, g0 = x * 1.9 + z * 2.7;
    for (let j = 1; j <= 3; j++) for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, b = r * (0.55 + 0.55 * bruit(2 + Math.cos(a) * 1.6 + g0) * 1.2 * bruit(Math.sin(a) * 1.9 + g0 + 20) + 0.1 * hasard(i + g0)) * [0, 0.55, 0.9, 1.05][j];
      pos.push(x + Math.cos(a) * b, y, z + Math.sin(a) * b); uv.push(j === 3 ? 0 : force, 0);
      const m = 1 + (j - 1) * n + i, o = 1 + (j - 1) * n + ((i + 1) % n);
      if (j === 1) idx.push(0, o, m); else idx.push(m - n, o - n, m, o - n, o, m);
    }
    return this._bande(mt, pos, uv, idx);
  }
  _bande(mt, pos, uv, idx) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return this.geo(mt, g);
  }
  soudeRond(R, l, axis, x, y, z, mt = 'cordon') { return this.obj(S.weldRing(R * PO, l * PO, M(mt), { axis }), [x, y, z]); }
  /** Tuyau rigide cintré. */
  tuyau(mt, pts, r, rb = r * 2.2, radial = 16) { return this.geo(mt, balai(cintre(pts, rb), r, radial)); }

  /**
   * Boyau branché entre deux prises : raccords de la bibliothèque commune (adaptateur, écrou, coude au besoin, douille) et
   * corde pesante. r : rayon extérieur (po). tresse : tresse inox à douilles noires (photo des boyaux haute température des
   * compresseurs) ; sinon caoutchouc. via, colliers, boites : en pouces ; autres options : voir corde().
   */
  flexible(A, B, r, { tresse = true, versA = null, versB = null, raccordA = {}, raccordB = {}, radial = 18, ...o } = {}) {
    const R = r * PO, a = raccord(A, R, { vers: versA, ...raccordA }), b = raccord(B, R, { vers: versB, ...raccordB });
    for (const e of [a, b]) { if (tresse) e.objet.children.at(-1).material = M('douille'); this.obj(e.objet); }
    const P = this._corde(a, b, r, o), g = balai(souple(P, Math.min(0.7, r)), r, radial), uv = g.attributes.uv;
    if (tresse) for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / (r * 1.6), uv.getY(i) * 4);
    this.geo(tresse ? 'tresse' : 'caoutchouc', g);
    return P;
  }

  /**
   * Tracé d'un boyau (po) : corde pesante de la bibliothèque commune ; arc : boyau court et raide, courbe douce sans pendre,
   * dont les tangentes aux deux bouts valent arc fois la distance entre eux (2/3 : demi-cercle).
   */
  _corde(a, b, r, { via = [], colliers = [], boites = [], sol = 0, arc = null, ...o } = {}) {
    if (arc) {
      const A = a.p.clone().divideScalar(PO), B = b.p.clone().divideScalar(PO), d = A.distanceTo(B), [ka, kb] = [].concat(arc, arc);
      const u = A.clone().addScaledVector(a.d, r * 1.2), w = B.clone().addScaledVector(b.d, r * 1.2);
      return [A, ...new THREE.CubicBezierCurve3(u, u.clone().addScaledVector(a.d, d * ka), w.clone().addScaledVector(b.d, d * kb), w).getPoints(28), B];
    }
    const m = (l) => l.map((v) => v * PO), boite = (q) => (q.b ? { b: m(q.b), c: m(q.c), a: q.a } : m(q));
    return corde(a, b, r * PO, { via: via.map(m), colliers: colliers.map(m), boites: boites.map(boite), sol: sol === null ? null : sol * PO, courbe: 7, ...o }).map((p) => p.divideScalar(PO));
  }

  /** Câble électrique entre deux prises : presse-étoupe en laiton vissé à chaque bout, câble qui pend. */
  cordon(A, B, r, o = {}) {
    const bout = (q) => {
      const p = q.p.clone().divideScalar(PO);
      this._oriente(p, p.clone().add(q.d), () => {
        this.six('laiton', r * 3.6, r * 1.5, 'y', 0, r * 0.75, 0);
        this.t('laiton', [[0, r * 1.5], [r * 1.7, r * 1.5], [r * 1.6, r * 2.5], [r * 1.12, r * 3.1], [0, r * 3.1]], 'y', 0, 0, 0, 16);
      });
      return { p: q.p.clone().addScaledVector(q.d, r * 2.2 * PO), d: q.d };
    };
    const P = this._corde(bout(A), bout(B), r, { courbe: 8, ...o });
    this.geo('caoutchouc', balai(souple(P, Math.max(0.5, r)), r, 10));
    return P;
  }

  /** Boyau annelé d'admission : manchettes lisses emmanchées sur deux bouts de tube, serrées par des colliers à vis. */
  annele(A, B, r, { amp = 0.11, onde = 0.62, manchette = 2.3, trace = null, rayon = 5, ...o } = {}) {
    const dep = (q) => ({ p: q.p.clone().addScaledVector(q.d, -1.7 * PO), d: q.d });
    // trace : coudes du tracé (po) entre les deux bouts, arrondis au rayon donné, au lieu d'une corde qui pend.
    const po = (q) => q.p.clone().divideScalar(PO), brut = trace ? cintre([po(dep(A)), ...trace, po(dep(B))], rayon, 7, 0.8) : this._corde(dep(A), dep(B), r, { courbe: 5, ...o });
    const P = souple(brut, 0.14), n = P.length - 1, pas = P[0].distanceTo(P[1]);
    this.geo('caoutchouc', balai(P, (s) => {
      const d = Math.min(s, n * pas - s) - manchette;
      return r + (d < 0 ? amp * 0.9 : amp * Math.sin((d / onde) * Math.PI * 2) * Math.min(1, d / onde) + amp * 0.9 * Math.max(0, 1 - d / onde));
    }, 16));
    const k = Math.round(0.95 / pas);
    for (const [i, j] of [[k, k + 3], [n - k, n - k - 3]]) this._oriente(P[i], P[j], () => {
      this.t('inox', [[r, -0.27], [r + 0.17, -0.27], [r + 0.17, 0.27], [r, 0.27]], 'y', 0, 0, 0, 36);
      this.b('inox', 0.42, 0.58, 1.0, r + 0.3, 0, 0, 0.1); this.six('boulon', 0.42, 0.4, 'z', r + 0.32, 0, 0.62);
    });
    return P;
  }

  /** Raccord à compression en laiton au bout d'un petit tube (p : face d'appui, d : direction du tube). */
  compression(p, d, r) {
    const a = v3(...p);
    this._oriente(a, a.clone().add(v3(...d)), () => {
      this.six('laiton', r * 4.6, r * 2.4, 'y', 0, r * 1.2, 0);
      this.t('laiton', [[0, r * 2.4], [r * 1.5, r * 2.4], [r * 1.5, r * 3.2], [0, r * 3.2]], 'y', 0, 0, 0, 14);
      this.six('laiton', r * 4.2, r * 2.2, 'y', 0, r * 4.3, 0);
    });
    return this;
  }

  /** Câble électrique avec presse-étoupe aux bouts, sur un tracé donné. */
  cable(pts, r) {
    const P = souple(pts, 0.9);
    this.geo('caoutchouc', balai(P, r, 10));
    for (const [a, b] of [[P[0], P[2]], [P[P.length - 1], P[P.length - 3]]]) this._oriente(a, b, () => {
      this.six('laiton', r * 3.6, r * 1.6, 'y', 0, r * 0.8, 0);
      this.t('laiton', [[0, r * 1.6], [r * 1.6, r * 1.6], [r * 1.5, r * 2.6], [r * 1.1, r * 3.2], [0, r * 3.2]], 'y', 0, 0, 0, 16);
    });
    return this;
  }

  _oriente(a, b, fn) {
    const q = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), b.clone().sub(a).normalize());
    const e = new THREE.Euler().setFromQuaternion(q);
    return this.dans([a.x, a.y, a.z], [e.x, e.y, e.z], fn);
  }

  /**
   * Groupe fini, posé pour que le sol soit à y = 0 (sol : hauteur du sol dans le repère du lot, po).
   * La saleté du site (usure.js) monte selon une « hauteur » portée par chaque sommet : ici elle est mesurée pour que la boue
   * se dépose où elle tombe, au bas des roues et du châssis, puis au ras du plancher et contre ce qui y est posé.
   * chassis : { bas : y du bas des rives (po), fond : dessous du caisson, z, x : demi-largeur et demi-longueur du caisson } ; graisse : 0 à 1 (bloc huileux) ; lustre(x, z) : clarté du dessus du plancher ; maille : { matière: arête max }.
   */
  fin(sol, { chassis = null, graisse = null, lustre = null, maille = {} } = {}) {
    const g = new THREE.Group(), v = v3();
    for (const [m, l] of this.geos) {
      const nom = m.name.replace('r55-', '');
      let geo = l.length > 1 ? mergeGeometries(l, false) : l[0];
      if (m.userData.opaciteUV) {                                             // saleté posée : opacité lue dans l'UV
        const u = geo.attributes.uv, n = u.count, c = new Float32Array(n * 4).fill(1);
        const Q = geo.attributes.position;
        for (let i = 0; i < n; i++) { c[i * 4 + 3] = u.getX(i); u.setXY(i, (Q.getX(i) + Q.getY(i) * 0.7) / PO / 7, (Q.getZ(i) + Q.getY(i) * 0.7) / PO / 7); }
        geo.setAttribute('color', new THREE.BufferAttribute(c, 4));
        const o = new THREE.Mesh(geo, m); o.userData.noEdges = true; g.add(o); continue;
      }
      if (GRANDES.test(nom)) {                                                // grandes tôles : arêtes essuyées, dépôts dans les fonds
        if (geo.index) geo = geo.toNonIndexed();
        if (maille[nom]) geo = new TessellateModifier(maille[nom] * PO, 7).modify(geo);
      }
      if (!geo.index && !GRANDES.test(nom)) geo.setIndex(Array.from({ length: geo.attributes.position.count }, (_, i) => i));
      cuireUsure(geo);
      const P = geo.attributes.position, N = geo.attributes.normal, u = geo.attributes.aUsure;
      const teinte = m.vertexColors ? new Float32Array(P.count * 3) : null;
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).divideScalar(PO);
        const dessus = v.y > -0.3 && v.y < 0.2 && N.getY(i) > 0.2;
        const h = dessus ? 0.7 : chassis && v.y < -0.01 ? hauteurChassis(v, chassis) : hauteurSale(v.y, sol);
        u.array[i * 4 + 3] = Math.round(THREE.MathUtils.clamp(h / 8, 0, 1) * 65535);
        if (teinte && ROUGES.test(nom)) poudre(teinte, i, m.color, v, N.getY(i));
        else if (teinte) teinte.fill(nom === 'rougeBloc' ? gras(v) : lustre && dessus ? lustre(v.x, v.z) : 0.8, i * 3, i * 3 + 3);
      }
      if (teinte) geo.setAttribute('color', new THREE.BufferAttribute(teinte, 3));
      const o = new THREE.Mesh(geo, m);
      if (nom === 'cordon') o.userData.noEdges = true;                         // pas de trait de contour sur les vagues
      if (graisse != null) o.userData.usureProfil = { graisse };
      g.add(o);
    }
    for (const o of this.libres) g.add(o);
    g.position.y = -sol * PO;
    return g;
  }
}

// ------------------------------------------------------------------ dépôts
const GRANDES = /^(rouge|rougeTube|rougeDessus|rougeAchat|jaune|gris|noir|larmee)$/, ROUGES = /^rouge(Tube|Dessus|Achat)?$/;
/** Voile de poussière de roche : rien sur les faces debout, léger sur les dessus (part mêlée à la peinture, 7 à 10 %). */
const poudre = (t, i, c, p, ny) => {
  const k = THREE.MathUtils.smoothstep(ny, 0.45, 0.95) * (0.075 + 0.025 * bruit(p.x * 0.11 + p.z * 0.07 + 40));
  t[i * 3] = 1 - k + (k * 0.17) / c.r; t[i * 3 + 1] = 1 - k + (k * 0.14) / c.g; t[i * 3 + 2] = 1 - k + (k * 0.115) / c.b;
};
/** Hauteur de saleté (m) : la boue couvre le bas des roues et des vérins ; au-dessus du plancher, juste le pied des pièces. */
const hauteurSale = (y, sol) => { const t = (y - sol) * PO; return y >= -0.01 ? 0.17 + y * PO * 6 : t < 0.39 ? t * 0.52 : 0.203 + (t - 0.39) * 0.34; };
/** Bas du châssis : bande de boue mince et droite au bas des rives et du caisson, sans vague au-dessus des roues. */
const hauteurChassis = (v, { bas, fond, z, x, k = 8 }) => Math.max(0.01, 0.03 + (v.y - (Math.abs(v.z) < z + 0.2 && Math.abs(v.x) < x ? fond : bas)) * PO * k);
/** Bloc huileux : fonte assombrie par l'huile vers le bas, par grandes coulées douces. */
const gras = (p) => { const k = THREE.MathUtils.clamp((p.y - 2) / 17, 0, 1); return 0.5 + 0.5 * k * (2 - k) * (0.88 + 0.12 * Math.sin(p.x * 0.7 + p.z * 1.1)); };
/** Dessus de tôle larmée : plus clair et poli sur le passage des bottes, terni ailleurs. */
export const usurePas = (passage) => (x, z) => { const k = THREE.MathUtils.clamp(passage(x, z), 0, 1); return 0.8 + 0.34 * k * k * (3 - 2 * k); };

// ------------------------------------------------------------------ étiquettes imprimées
/** Plaque imprimée (plan face à +Z) dessinée par fn(ctx, w, h) ; null dans Node (pas d'images hors du navigateur). */
export function imprime(w, h, fn, { px = 512, transparent = false, rugosite = 0.5, metal: mtl = 0 } = {}) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = px; c.height = Math.round((px * h) / w);
  const x = c.getContext('2d');
  fn(x, c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w * PO, h * PO), new THREE.MeshStandardMaterial({ map: t, transparent, roughness: rugosite, metalness: mtl, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  m.userData.noEdges = true;
  return m;
}
