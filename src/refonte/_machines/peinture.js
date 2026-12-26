// Peintures et usure propres à une machine réelle (lot 6) : des clones, les matières communes ne changent pas.
import * as THREE from 'three';
import { mat, withFinish } from '../../viewer/materials.js';

const FAITES = new Map();
/**
 * Matière propre à une unité, gardée sous son nom. base : matière commune clonée ; couleur : 0xrrggbb ;
 * reglages : finition paintRust (rust 0 à 1, rs taille des plaques, rz, re, rh, rc), ou null pour garder la finition de base.
 */
export function peinture(nom, base, couleur, reglages = null, autres = {}) {
  if (!FAITES.has(nom)) {
    const m = mat(base).clone();
    m.name = nom;
    if (couleur != null) m.color.setHex(couleur);
    Object.assign(m, autres);
    if (reglages) withFinish(m, 'paintRust', reglages);
    FAITES.set(nom, m);
  }
  return FAITES.get(nom);
}

const CORDONS = new Map();
/**
 * Variante d'une peinture pour ses cordons de soudure (facultatif ; les STM s'en servent) : même teinte, mate et sourde, la poussière grasse
 * tenant entre les écailles du bourrelet. userData.cordonDe garde le nom de la peinture : repeindre() fait suivre le cordon.
 */
export function cordonDe(m) {
  if (!CORDONS.has(m)) {
    const c = m.clone(); c.name = `${m.name}-cordon`;
    c.color.multiplyScalar(0.5).lerp(new THREE.Color(0x57514a), 0.3); c.roughness = 0.78; if ('clearcoat' in c) c.clearcoat = 0.06;
    withFinish(c, 'cast', { fine: 0.1, wave: 0, rough: 0.2, tint: 0.12, env: 1 }); c.userData.cordonDe = m.name; CORDONS.set(m, c);
  }
  return CORDONS.get(m);
}

/** Remplace les matières d'un objet d'après leur nom : { red: ROUGE, umBlue: ROUGE, black: NOIR }. */
export function repeindre(objet, table) {
  objet.traverse((o) => {
    if (!o.isMesh) return;
    // comme (facultatif) : nom de la matière qu'elle suit ; cordonDe : cordon de la matière repeinte
    const f = (m) => table[m.name] || table[m.userData.comme] || (table[m.userData.cordonDe] ? cordonDe(table[m.userData.cordonDe]) : m);
    o.material = Array.isArray(o.material) ? o.material.map(f) : f(o.material);
  });
  return objet;
}

/** Profil d'usure (src/viewer/usure.js) d'un objet : { graisse: 0 à 1, neuve, frotte } ; haut : hauteur d'usure fixe (m). */
export function user(objet, { haut, ...profil }) {
  objet.traverse((o) => {
    if (!o.isMesh) return;
    o.userData.usureProfil = { ...profil };
    if (haut != null) o.userData.hautUsure = haut;
  });
  return objet;
}

/** Pièces d'un sous-ensemble (api.sub) dont le repère de liste est dans refs. */
export const pieces = (racine, ...refs) => racine.children.filter((o) => refs.map(String).includes(o.userData.partRef));
/** Retire des pièces d'un sous-ensemble (non montées sur la machine réelle). */
export function retirer(racine, ...refs) {
  for (const o of pieces(racine, ...refs)) racine.remove(o);
  if (racine.userData.parts) racine.userData.parts = racine.userData.parts.filter((o) => o.parent === racine);
  return racine;
}

// ------------------------------------------------------------------ voile de saleté
const hacher = (x, y, z) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Bruit doux à trois dimensions, 0 à 1 (moyenne 0,5) ; coordonnées en mailles. */
function bruit(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), l = Math.floor(z), s = (t) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - l), m = (a, b, t) => a + (b - a) * t;
  const q = (dy, dz) => m(hacher(i, j + dy, l + dz), hacher(i + 1, j + dy, l + dz), u);
  return m(m(q(0, 0), q(1, 0), v), m(q(0, 1), q(1, 1), v), w);
}
const VOILES = new Map();
/** Peau du voile : l'opacité par sommet donne les grandes plages, un bruit fin dans le shader en ronge le bord et le dessus. */
function matiereVoile(nom, rugosite) {
  const m = Object.assign(new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: rugosite, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { name: nom });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vVoile;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvVoile = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vVoile;
float hV(vec3 p) { p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float bV(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hV(i), hV(i + vec3(1, 0, 0)), f.x), mix(hV(i + vec3(0, 1, 0)), hV(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hV(i + vec3(0, 0, 1)), hV(i + vec3(1, 0, 1)), f.x), mix(hV(i + vec3(0, 1, 1)), hV(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ float px = length(fwidth(vVoile)), q = bV(vVoile * 90.0 + 7.0) * 0.55 + mix(bV(vVoile * 260.0), 0.5, smoothstep(0.002, 0.006, px)) * 0.45;
  q = mix(q, 0.5, smoothstep(0.006, 0.02, px));
  float a = diffuseColor.a; diffuseColor.a = a * smoothstep(0.02, 0.3, a + (q - 0.5) * 0.9) * (0.8 + 0.4 * q);
  diffuseColor.rgb *= 0.7 + 0.6 * q; }`);
  };
  m.customProgramCacheKey = () => 'voile-salete';
  return m;
}
/**
 * Voile de saleté continu (boue séchée, graisse, rouille étalée) déposé sur les faces d'un objet : une peau très mince dont
 * l'épaisseur varie en douceur, au lieu de taches. Rien n'est retiré à l'objet ; la peau lui est ajoutée et le suit.
 *   nom       nom de la matière ; couleurs : [creux, dessus], 0xrrggbb ; rugosite ;
 *   face(n)   faces touchées (normale dans le repère de l'objet) ; boite : [x0, x1, y0, y1, z0, z1] (m), tout par défaut ;
 *   zone(p)   part couverte au point p, 0 à 1 (frottement, bord, bas…) ; force : opacité la plus forte ;
 *   grain     taille des nuages (m), ou [x, y, z] pour des traînées ; maille : finesse (m) ;
 *   mini : largeur (m) sous laquelle une facette (congé, cordon) reste nue ; matieres : test sur le nom de la matière.
 */
export function voile(objet, { nom, couleurs, rugosite = 0.85, face = () => true, boite = null, zone = () => 1, force = 0.9, grain = 0.09, maille = 0.022, mini = 0, matieres = null }) {
  if (!VOILES.has(nom)) VOILES.set(nom, matiereVoile(nom, rugosite));
  const G = [grain].flat(), g = [G[0], G[1] ?? G[0], G[2] ?? G[0]], c0 = new THREE.Color(couleurs[0]), c1 = new THREE.Color(couleurs[1]);
  objet.updateWorldMatrix(true, true);
  const inv = new THREE.Matrix4().copy(objet.matrixWorld).invert(), M = new THREE.Matrix4(), N3 = new THREE.Matrix3(), pos = [], nor = [], col = [], V3 = () => new THREE.Vector3();
  const vu = new Map();
  const sommet = (p) => {
    const cle = `${Math.round(p.x * 2e3)},${Math.round(p.y * 2e3)},${Math.round(p.z * 2e3)}`, deja = vu.get(cle);
    if (deja) return deja;
    const e = (s) => bruit(p.x / (g[0] * s) + 17, p.y / (g[1] * s) + 5, p.z / (g[2] * s) + 31), n = e(1) * 0.55 + e(0.42) * 0.3 + e(0.17) * 0.15;
    const z = Math.min(1, Math.max(0, zone(p))), t = Math.min(1, Math.max(0, (n - (0.74 - 0.62 * z)) / 0.2));
    const q = { a: z <= 0 ? 0 : force * t * t * (3 - 2 * t), t: Math.min(1, Math.max(0, (e(0.31) - 0.25) * 2)) };
    vu.set(cle, q); return q;
  };
  const poser = (A, B, C, na, nb, nc) => {
    if (boite) for (const [i, k] of [[0, 'x'], [2, 'y'], [4, 'z']]) if (Math.max(A[k], B[k], C[k]) < boite[i] || Math.min(A[k], B[k], C[k]) > boite[i + 1]) return;
    const l = [A.distanceTo(B), B.distanceTo(C), C.distanceTo(A)], m = Math.max(...l);
    if (m > maille) {
      const mi = (p, q) => p.clone().add(q).multiplyScalar(0.5);
      if (l[0] === m) { const D = mi(A, B), nd = mi(na, nb); poser(A, D, C, na, nd, nc); poser(D, B, C, nd, nb, nc); }
      else if (l[1] === m) { const D = mi(B, C), nd = mi(nb, nc); poser(A, B, D, na, nb, nd); poser(A, D, C, na, nd, nc); }
      else { const D = mi(C, A), nd = mi(nc, na); poser(A, B, D, na, nb, nd); poser(D, B, C, nd, nb, nc); }
      return;
    }
    const s = [A, B, C].map(sommet);
    if (s.every((q) => q.a < 0.03)) return;
    [[A, na], [B, nb], [C, nc]].forEach(([p, n], i) => { const w = s[i].t; pos.push(p.x + n.x * 4e-4, p.y + n.y * 4e-4, p.z + n.z * 4e-4); nor.push(n.x, n.y, n.z); col.push(c0.r + (c1.r - c0.r) * w, c0.g + (c1.g - c0.g) * w, c0.b + (c1.b - c0.b) * w, s[i].a); });
  };
  const A = V3(), B = V3(), C = V3(), na = V3(), nb = V3(), nc = V3(), f = V3(), e = V3();
  objet.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.isEdges || Array.isArray(o.material) || o.material.transparent || (matieres && !matieres(o.material.name || ''))) return;
    const P = o.geometry.attributes.position, Q = o.geometry.attributes.normal, I = o.geometry.index, n = I ? I.count : P.count, id = (i) => (I ? I.getX(i) : i);
    M.multiplyMatrices(inv, o.matrixWorld); N3.getNormalMatrix(M); const retourne = M.determinant() < 0;
    for (let i = 0; i + 2 < n; i += 3) {
      const [a, b, c] = retourne ? [id(i), id(i + 2), id(i + 1)] : [id(i), id(i + 1), id(i + 2)]; // pièce en miroir : le sens des triangles suit
      A.fromBufferAttribute(P, a).applyMatrix4(M); B.fromBufferAttribute(P, b).applyMatrix4(M); C.fromBufferAttribute(P, c).applyMatrix4(M);
      if (mini && f.subVectors(B, A).cross(e.subVectors(C, A)).length() < mini * Math.max(A.distanceTo(B), B.distanceTo(C), C.distanceTo(A))) continue;
      if (Q) { na.fromBufferAttribute(Q, a).applyMatrix3(N3).normalize(); nb.fromBufferAttribute(Q, b).applyMatrix3(N3).normalize(); nc.fromBufferAttribute(Q, c).applyMatrix3(N3).normalize(); }
      else { f.subVectors(B, A).cross(e.subVectors(C, A)).normalize(); na.copy(f); nb.copy(f); nc.copy(f); }
      if (!face(f.copy(na).add(nb).add(nc).normalize())) continue;
      poser(A.clone(), B.clone(), C.clone(), na.clone(), nb.clone(), nc.clone());
    }
  });
  if (!pos.length) return null;
  const geo = new THREE.BufferGeometry();
  for (const [k, l, s] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 4]]) geo.setAttribute(k, new THREE.Float32BufferAttribute(l, s));
  const m = new THREE.Mesh(geo, VOILES.get(nom));
  m.userData.noEdges = true; m.renderOrder = 1; objet.add(m);
  return m;
}
