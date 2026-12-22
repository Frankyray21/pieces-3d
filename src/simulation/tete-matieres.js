// Matières, lumière et ombres de contact des pièces de la tête du tube intérieur, de l'overshot et des raccords (vue
// « Tête » et coupe du trou) : François, 2026-12-21, « montrer vue intérieure avec vrais matériaux ».
//
// Un seul programme pour toutes les matières (acier usiné, acier traité noir, laiton, caoutchouc, bille inox, ressort
// peint…), réglé par des uniformes :
//  - traces d'usinage dans le bon sens, calculées dans le repère de la pièce (axe Y, tete-formes.js) : anneaux sur une
//    portée tournée, cercles concentriques sur une face, fines raies en long sur un tube étiré ; lues dans une petite texture
//    à mipmaps : elles s'effacent de loin (ni bruit ni scintillement quand la caméra bouge) ;
//  - arêtes usées, plus claires (attribut aArete : congés et chanfreins) ;
//  - ombres de contact : la vue « Tête » est faite de pièces de révolution autour du même axe ; une petite carte (long de
//    l'axe × rayon) dit où il y a de la matière. Chaque point regarde devant lui dans cette carte (occlusion du ciel et des
//    reflets), puis vers la lampe principale (ombre douce). Pas de passe plein écran, pas de lumière de plus.
import * as THREE from 'three';
import { FORCE_HACHURES, PAS_HACHURES, withFinish } from '../viewer/materials.js';

const TR = 128; // côté de la texture de grain
let GRAIN = null;
/** Grain périodique : R fin, G moyen, B taches larges (0 à 1, moyenne 0,5). */
function texGrain() {
  if (GRAIN) return GRAIN;
  let s = 0x51f3a7;
  const alea = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const couche = (n) => {
    const g = Float32Array.from({ length: n * n }, alea), o = new Float32Array(TR * TR), f = (t) => t * t * (3 - 2 * t);
    for (let j = 0; j < TR; j++) for (let i = 0; i < TR; i++) {
      const x = (i / TR) * n, y = (j / TR) * n, a = Math.floor(x), b = Math.floor(y), u = f(x - a), v = f(y - b), a1 = (a + 1) % n, b1 = (b + 1) % n;
      o[j * TR + i] = (g[b * n + a] * (1 - u) + g[b * n + a1] * u) * (1 - v) + (g[b1 * n + a] * (1 - u) + g[b1 * n + a1] * u) * v;
    }
    return o;
  };
  const a = couche(64), a2 = couche(32), b = couche(16), b2 = couche(32), c = couche(4), c2 = couche(8), d = new Uint8Array(TR * TR * 4);
  for (let k = 0; k < TR * TR; k++) {
    d[4 * k] = 255 * (0.6 * a[k] + 0.4 * a2[k]); d[4 * k + 1] = 255 * (0.65 * b[k] + 0.35 * b2[k]); d[4 * k + 2] = 255 * (0.65 * c[k] + 0.35 * c2[k]); d[4 * k + 3] = 255;
  }
  const t = new THREE.DataTexture(d, TR, TR, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true;
  return (GRAIN = t);
}

// Matières (couleurs proches de celles du catalogue ; rugosités et forces à l'œil, valeurs non validées).
// c : couleur ; m : métal ; r : rugosité ; env : gain des reflets ; tr : force des traces ; f : traces par mètre ;
// long : traces en long (tube étiré) ; use : arêtes usées ; taches : variation large de la rugosité
const MATIERES = {
  steel: { c: 0xc6c8c9, m: 1, r: 0.27, env: 1.5, tr: 0.07, f: 70, use: 0.25, taches: 0.07 }, // acier usiné
  darkSteel: { c: 0x3d4147, m: 0.9, r: 0.38, env: 1.75, tr: 0.05, f: 60, use: 0.5, taches: 0.1 }, // acier traité noir du corps
  blackOxide: { c: 0x2b2e32, m: 0.85, r: 0.37, env: 1.85, tr: 0.045, f: 56, use: 0.5, taches: 0.1 },
  gunmetal: { c: 0x34383d, m: 0.88, r: 0.39, env: 1.85, tr: 0.045, f: 56, use: 0.5, taches: 0.1 },
  brass: { c: 0xd69a2c, m: 1, r: 0.42, env: 1.0, tr: 0.02, f: 70, use: 0.3, taches: 0.08 },
  rubber: { c: 0x242528, m: 0, r: 0.62, env: 1.1, tr: 0, f: 20, use: 0, taches: 0.12 }, // caoutchouc mat
  chrome: { c: 0xdfe2e5, m: 1, r: 0.07, env: 1.6, tr: 0, f: 20, use: 0, taches: 0 }, // bille inox polie
  green: { c: 0x1f8340, m: 0, r: 0.34, env: 1.1, tr: 0, f: 20, use: 0.12, taches: 0.12, usure: 0x9fb5a4 }, // ressort peint
  lightGrey: { c: 0xc4c7ca, m: 0.15, r: 0.44, env: 1, tr: 0.03, f: 60, use: 0.1, taches: 0.08 }, // bague indicatrice
  acierClair: { c: 0xb2b6ba, m: 0.95, r: 0.38, env: 1.5, tr: 0.04, f: 60, use: 0.35, taches: 0.1 }, // cliquets de l'overshot
  tubeClair: { c: 0xb4b8bc, m: 0.92, r: 0.34, env: 1.4, tr: 0.06, f: 0.8, long: 1, use: 0.2, taches: 0.1 }, // tube intérieur
  tubeNoir: { c: 0x34383d, m: 0.88, r: 0.4, env: 1.85, tr: 0.06, f: 0.8, long: 1, use: 0.45, taches: 0.1 }, // tiges, tube extérieur
  // pièces de la tête, teintes des planches P010 (B) et P022 (N), celles du catalogue refait (src/refonte/_ith/outils.js) :
  acierTourne: { c: 0xa9abad, m: 0.95, r: 0.34, env: 1.45, tr: 0.07, f: 70, use: 0.3, taches: 0.09 }, // B : lance, sa base, épaulement, corps inférieur
  usine: { c: 0xb7b8be, m: 0.9, r: 0.42, env: 1.35, tr: 0.05, f: 60, use: 0.25, taches: 0.1 }, // B : boîtier des roulements
  acierFonce: { c: 0x74777c, m: 0.9, r: 0.38, env: 1.5, tr: 0.05, f: 60, use: 0.4, taches: 0.1 }, // B : rondelles de réglage
  grisBleu: { c: 0x718290, m: 0.85, r: 0.42, env: 1.5, tr: 0.045, f: 60, use: 0.4, taches: 0.1, usure: 0xb4c0c8 }, // B : douille, corps supérieur
  grisBleuClair: { c: 0x93a4b0, m: 0.92, r: 0.34, env: 1.5, tr: 0.06, f: 70, use: 0.3, taches: 0.08 }, // B : piston, guide, petites pièces
  verrou: { c: 0xb4c0c8, m: 0.9, r: 0.38, env: 1.5, tr: 0.04, f: 60, use: 0.35, taches: 0.08 }, // B : verrous, plus clairs que la douille
  verrouN: { c: 0xb9babc, m: 0.9, r: 0.38, env: 1.5, tr: 0.04, f: 60, use: 0.35, taches: 0.08 }, // N : la seule grande pièce claire de la planche
  bruni: { c: 0x4b4c50, m: 0.9, r: 0.34, env: 1.75, tr: 0.045, f: 60, use: 0.5, taches: 0.1 }, // N : tout le corps
  bruniClair: { c: 0x74767b, m: 0.92, r: 0.32, env: 1.65, tr: 0.06, f: 70, use: 0.4, taches: 0.09 }, // N : pièces du dedans (un peu plus claires que la planche, pour les voir)
  ressortNoir: { c: 0x2a2c30, m: 0.55, r: 0.34, env: 1.6, tr: 0, f: 20, use: 0.2, taches: 0.1 }, // N : ressort de compression
  yellow: { c: 0xd3b01c, m: 0, r: 0.42, env: 1, tr: 0, f: 20, use: 0.2, taches: 0.2 },
  black: { c: 0x232427, m: 0.2, r: 0.5, env: 1.2, tr: 0, f: 20, use: 0.2, taches: 0.2 },
};
const DE_TETE = new Set(['acierTourne', 'usine', 'acierFonce', 'grisBleu', 'grisBleuClair', 'verrou', 'verrouN', 'bruni', 'bruniClair', 'ressortNoir']);
/** Matière d'une forme du catalogue : cliquets de l'overshot en acier clair, le reste par son nom. */
function nomDe(nom, forme) {
  if (forme === 'tube') return nom === 'lightGrey' || nom === 'steel' ? 'tubeClair' : MATIERES[nom] ? 'tubeNoir' : null;
  if (nom === 'lightGrey') return forme === 'lathe' ? 'lightGrey' : 'acierClair';
  return MATIERES[nom] ? nom : null;
}

const VERT_PARS = `#include <common>
attribute float aArete;
varying vec3 vPiece;
varying vec3 vPieceN;
varying vec3 vAxeV;
varying vec3 vRadV;
varying float vArete;
varying vec3 vTrain;
varying vec3 vTrainN;
uniform mat4 uTrainInv;`;
const VERT = `#include <begin_vertex>
vPiece = position; vPieceN = objectNormal; vArete = aArete;
vAxeV = normalMatrix * vec3(0.0, 1.0, 0.0);
vRadV = normalMatrix * vec3(position.x, 0.0, position.z);
{ mat4 versTrain = uTrainInv * modelMatrix;
  vTrain = (versTrain * vec4(transformed, 1.0)).xyz;
  vTrainN = mat3(versTrain) * objectNormal; }`;
const FRAG_PARS = `#include <common>
varying vec3 vPiece;
varying vec3 vPieceN;
varying vec3 vAxeV;
varying vec3 vRadV;
varying float vArete;
varying vec3 vTrain;
varying vec3 vTrainN;
uniform sampler2D uGrain;
uniform vec4 uTraces;   // force, traces par mètre, en long, taches
uniform vec4 uUsure;    // couleur de l'arête usée, part
uniform float uSurfEnv; // gain des reflets
uniform sampler2D uMatiere;  // R : matière entière, G : pièce ouverte (moitié du fond seulement)
uniform vec4 uCadreM;   // x du bord, 1 / longueur, 1 / rayon, force (0 : pas de carte)
uniform vec3 uLampeM;   // vers la lampe principale (repère du train)
uniform vec2 uCoteM;    // côté ouvert de la coupe (y, z du repère du train : il tourne avec la vue)
uniform vec2 uTexelM;
uniform float uCapuchon; // 1 : pièce coupée sans tranche à part : l'intérieur vu par la coupe est peint comme une tranche
uniform float uHach;
uniform float uPasHach;
float gTeteCiel = 1.0, gTeteLampe = 1.0;
// matière au point q (repère du train), adoucie (lod)
float matiereEn(vec3 q, float lod) {
  float r = length(q.yz);
  vec2 uv = vec2((q.x - uCadreM.x) * uCadreM.y, r * uCadreM.z);
  vec2 k = textureLod(uMatiere, uv, lod).rg * step(uv.y, 1.0);
  return max(k.r, k.g * (1.0 - smoothstep(-0.0015, 0.0015, dot(q.yz, uCoteM))));
}`;
// Traces d'usinage : pente d'une rayure en travers (normale), rugosité et clarté.
const FRAG_ROUGH = `
vec3 pN = normalize(vPieceN);
float pR = max(length(vPiece.xz), 1e-5), pFace = smoothstep(0.55, 0.8, abs(pN.y));
vec2 pT = vPiece.xz / pR; // tour de la pièce, sans couture
vec2 uvPortee = mix(vec2(vPiece.y * uTraces.y, 0.12 * pT.x + 0.31 * pT.y), pT * uTraces.y + vec2(0.0, vPiece.y * 0.7), uTraces.z);
vec4 gA = texture2D(uGrain, mix(uvPortee, vec2(pR * uTraces.y * 1.4, 0.10 * pT.x + 0.2 * pT.y), pFace));
vec4 gB = texture2D(uGrain, vec2(vPiece.y * 3.1 + 0.21 * pT.x, 0.33 * pT.y + 0.7 * pR * 20.0));
float pTrace = (gA.r - 0.5) * 1.4 + (gA.g - 0.5) * 0.8;
vec3 pDir = mix(mix(normalize(vAxeV), normalize(cross(vAxeV, vRadV) + vec3(1e-6)), uTraces.z), normalize(vRadV + vec3(1e-6)), pFace);
vec3 pPente = pDir * pTrace * uTraces.x;
float pArete = smoothstep(0.15, 0.9, vArete) * (0.75 + 0.5 * gB.g) * (1.0 - 0.6 * smoothstep(0.7, 1.8, fwidth(vArete))); // (de loin, plus fine qu'un pixel : elle s'efface au lieu de scintiller)
diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 + 0.5 * uTraces.x * pTrace + 0.10 * uTraces.w * (gB.b - 0.5)), uUsure.rgb, clamp(uUsure.a * pArete, 0.0, 1.0));
#include <roughnessmap_fragment>
roughnessFactor = clamp(roughnessFactor * (1.0 + 1.1 * uTraces.x * pTrace + uTraces.w * (gB.b - 0.5) * 1.2) * mix(1.0, 0.85, uUsure.a * pArete), 0.03, 1.0);
bool capT = uCapuchon > 0.5 && !gl_FrontFacing;
if (capT) { diffuseColor.rgb = mix(vec3(0.52, 0.53, 0.54), diffuseColor.rgb, uHach); roughnessFactor = 0.42; pPente = vec3(0.0); }
if (uCadreM.w > 0.0 && !capT) {
  vec3 tN = normalize(vTrainN);
  // ciel : la matière devant la surface, de tout près à 14 mm (échelle de la carte : 1 texel ≈ 0,8 mm)
  float o1 = matiereEn(vTrain + tN * 0.0016, 0.6), o2 = matiereEn(vTrain + tN * 0.0036, 1.6), o3 = matiereEn(vTrain + tN * 0.0080, 2.6);
  gTeteCiel = mix(1.0, clamp(1.0 - (0.34 * smoothstep(0.25, 1.0, o1) + 0.36 * o2 + 0.32 * o3), 0.12, 1.0), uCadreM.w);
  // lampe principale : ombre douce des pièces voisines
  vec3 p0 = vTrain + tN * 0.0009;
  float l = max(matiereEn(p0 + uLampeM * 0.0028, 0.8), max(matiereEn(p0 + uLampeM * 0.0065, 1.4), max(matiereEn(p0 + uLampeM * 0.0125, 2.0), 0.9 * matiereEn(p0 + uLampeM * 0.0210, 2.6))));
  gTeteLampe = 1.0 - 0.8 * uCadreM.w * smoothstep(0.35, 0.85, l);
}`;

/** Ajoute les traces, l'usure et les ombres de contact au programme d'une matière Standard. omb : ombrage ou null. */
function injecter(sh, u, omb, capuchon) {
  sh.uniforms.uCapuchon = { value: capuchon };
  sh.uniforms.uHach = FORCE_HACHURES; sh.uniforms.uPasHach = PAS_HACHURES;
  sh.uniforms.uGrain = { value: texGrain() };
  sh.uniforms.uTraces = u.traces; sh.uniforms.uUsure = u.usure; sh.uniforms.uSurfEnv = u.env;
  Object.assign(sh.uniforms, omb || SANS_OMBRE);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', VERT_PARS).replace('#include <begin_vertex>', VERT);
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', FRAG_PARS)
    .replace('#include <roughnessmap_fragment>', FRAG_ROUGH)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
normal = normalize(normal + faceDirection * pPente);
if (capT) normal = normalize((viewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz);`) // (plan de coupe : z = 0)
    .replace('#include <opaque_fragment>', `if (capT && uHach > 0.5) {
  vec3 capC = mix(diffuseColor.rgb, vec3(1.0), 0.45);
  outgoingLight = mix(capC, capC * 0.4, step(0.72, fract((gl_FragCoord.x + gl_FragCoord.y) * 0.12 / uPasHach)));
}
#include <opaque_fragment>`)
    .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
#if defined( RE_IndirectSpecular )
  radiance *= uSurfEnv;
#endif`)
    .replace('#include <aomap_fragment>', `#include <aomap_fragment>
reflectedLight.indirectDiffuse *= gTeteCiel;
reflectedLight.indirectSpecular *= mix(gTeteCiel, 1.0, 0.15);
reflectedLight.directDiffuse *= gTeteLampe * mix(gTeteCiel, 1.0, 0.45);
reflectedLight.directSpecular *= gTeteLampe * mix(gTeteCiel, 1.0, 0.45);`);
}
const unBlanc = () => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t; };
const SANS_OMBRE = {
  uTrainInv: { value: new THREE.Matrix4() }, uMatiere: { value: unBlanc() }, uCadreM: { value: new THREE.Vector4(0, 1, 1, 0) },
  uLampeM: { value: new THREE.Vector3(0, 0, 1) }, uCoteM: { value: new THREE.Vector2(0, 1) }, uTexelM: { value: new THREE.Vector2(1, 1) },
};

/**
 * Registre des matières d'une vue. ombrage : creerOmbrage() (vue « Tête ») ou null (coupe du trou, qui a les siennes).
 * de(nom, forme) : matière d'une forme du catalogue (nom de la palette du catalogue, gardé tel quel s'il n'est pas ici).
 */
export function creerMatieres(ombrage = null) {
  const faites = new Map();
  const de = (nom, forme = null) => {
    const n = nomDe(nom, forme);
    if (!n) return nom;
    if (faites.has(n)) return faites.get(n);
    const d = MATIERES[n];
    const m = new THREE.MeshStandardMaterial({ color: d.c, metalness: d.m, roughness: d.r });
    m.name = `tete-${n}`;
    const us = new THREE.Color(d.usure ?? (d.m > 0.5 ? 0xb9bcbf : 0x8a8d90));
    const u = { traces: { value: new THREE.Vector4(d.tr, d.f, d.long || 0, d.taches) }, usure: { value: new THREE.Vector4(us.r, us.g, us.b, d.use) }, env: { value: d.env } };
    m.userData.reel = true;
    m.onBeforeCompile = (sh) => injecter(sh, u, ombrage?.uniformes, 0);
    m.userData.capuchon = (sh) => injecter(sh, u, ombrage?.uniformes, 1); // (pièce coupée sans tranche : tete-reel.js)
    m.customProgramCacheKey = () => 'tete-reel-1';
    faites.set(n, m);
    return m;
  };
  return { de, get toutes() { return [...faites.values()]; } };
}

// verrous dans le trou : sous le dôme sombre de son studio, un acier trop miroir y paraissait noir (valeurs à l'œil)
const AU_TROU = { verrou: { m: 0.45, r: 0.48 }, verrouN: { m: 0.45, r: 0.48 } };
const auTrou = new Map();
/** Les mêmes teintes dans la coupe du trou (tete-reel.js modelesFins) : le programme du catalogue (relief de l'acier usiné), que
 *  coupe.js copie pour chaque pièce ; un nom de la palette du catalogue passe tel quel. */
export function matiereTrou(nom) {
  if (!DE_TETE.has(nom)) return nom;
  if (!auTrou.has(nom)) {
    const d = { ...MATIERES[nom], ...AU_TROU[nom] }, m = withFinish(new THREE.MeshStandardMaterial({ color: d.c, metalness: d.m, roughness: d.r }), 'machined');
    m.name = nom;
    auTrou.set(nom, m);
  }
  return auTrou.get(nom);
}

// ------------------------------------------------------------------ tranches (pièces coupées)

const GLSL_TRANCHE = `#include <common>
varying float vBordT;
varying vec3 vLongT;
uniform sampler2D uGrain;
uniform float uHach;
uniform float uPasHach;
uniform float uSurfEnv;
uniform vec3 uTeinteT;
uniform float uSensT;`;
// Teinte de la tranche de chaque pièce (linéaire ; valeurs à l'œil, non validées) : comme sur une planche, deux pièces qui se
// touchent n'ont pas la même. Ce qui tourne avec les tiges : gris neutre, plus sombre ; la tête : sa douille et son corps
// supérieur gris-bleu (planche P010), le reste clair. Les mêmes en B et en N (tout bruni : seule la tranche y distingue les pièces).
const TEINTES = {
  tige: 0x85878a, exterieur: 0x929497, raccordA: 0x75777b, raccordV: 0x7e8084, bague: 0xe0d5bb,
  douille: 0x94b0c6, corpsHaut: 0x5f7f9b, baseLance: 0xd4d6d8, epaulement: 0xf0f1f2, corpsBas: 0xc0c6cc, indicatrice: 0xf4f3ee,
  boitier: 0xdadce0, bouchon: 0x6b7078, interieur: 0xc9cbcd, overshot: 0xbfc3c7,
};
/** Teinte de tranche de la pièce id (tete-carottier.js : nom ou coque de l'unité). */
export const teinteTranche = (id) => new THREE.Color(TEINTES[id] ?? 0xc4c6c8);
/**
 * Matière de la tranche d'une pièce coupée (tete-formes.js trancheDe) : acier à nu, usiné, fines raies en long, à sa teinte,
 * bord adouci et trait de contour sombre d'un pixel environ, quel que soit le zoom. Bouton « Transparent » éteint : hachures
 * à 45° à l'écran sur une teinte éclaircie, comme la coupe du catalogue (forceHachures, pasHachures : ses uniformes).
 * couleur : celle de la surface ; teinte : celle de la tranche.
 */
export function matiereTranche({ couleur, teinte, sens = 1, forceHachures, pasHachures, train }) {
  const m = new THREE.MeshStandardMaterial({ color: teinte, metalness: 0.45, roughness: 0.46, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uGrain: { value: texGrain() }, uHach: forceHachures, uPasHach: pasHachures, uSurfEnv: { value: 1 }, uTeinteT: { value: couleur.clone().lerp(new THREE.Color(1, 1, 1), 0.45) }, uSensT: { value: sens }, uTrainInv: train });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aBord;\nvarying float vBordT;\nvarying vec3 vLongT;\nuniform mat4 uTrainInv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBordT = aBord; vLongT = (uTrainInv * modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', GLSL_TRANCHE)
      .replace('#include <roughnessmap_fragment>', `
float tR = length(vLongT.yz); // (rayon : les raies ne changent pas quand la vue tourne)
vec4 tA = texture2D(uGrain, vec2(vLongT.x * 1.3, tR * 24.0)), tB = texture2D(uGrain, vec2(vLongT.x * 0.9 + 0.3, tR * 2.0));
float tRaie = (tA.r - 0.5) + 0.6 * (tA.g - 0.5), tNu = 1.0 - uHach;
diffuseColor.rgb *= 1.0 + tNu * (0.16 * tRaie + 0.12 * (tB.b - 0.5));
float tPas = fwidth(vBordT), tEncre = tNu * (1.0 - smoothstep(0.7, 1.7, vBordT / max(tPas, 1e-5))); // (distance au bord en pixels)
float tBord = (1.0 - smoothstep(0.1, 0.7, vBordT)) * (1.0 - smoothstep(0.12, 0.3, tPas)); // bord clair : de près seulement
diffuseColor.rgb = mix(mix(diffuseColor.rgb, vec3(0.8, 0.81, 0.82), 0.6 * tBord * tNu), vec3(0.012, 0.014, 0.018), 0.9 * tEncre);
#include <roughnessmap_fragment>
roughnessFactor = clamp(roughnessFactor * (1.0 + 0.45 * tRaie + 0.5 * (tB.b - 0.5)), 0.1, 1.0);`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
#if defined( RE_IndirectSpecular )
  radiance *= uSurfEnv;
#endif`)
      .replace('#include <opaque_fragment>', `if (uHach > 0.5) {
  float hachT = step(0.72, fract((gl_FragCoord.x + uSensT * gl_FragCoord.y) * 0.12 / uPasHach));
  outgoingLight = mix(uTeinteT, uTeinteT * 0.4, hachT);
}
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'tete-tranche-2';
  return m;
}

// ------------------------------------------------------------------ carte de matière (ombres de contact)

/**
 * Carte de matière autour de l'axe du train : x le long de l'axe (repère de la tête, elle suit la tête), rayon en travers.
 * ajouter(objet, forme) : pièce dessinée dans la carte ; ouverte() : pièce dont on ne voit que la moitié du fond.
 * maj(train, tete) à chaque image avant le rendu : redessinée seulement si une pièce a bougé de plus de 0,2 mm.
 */
export function creerOmbrage({ x0, x1, rayon, basse = false }) {
  const L = basse ? 512 : 1024, H = basse ? 32 : 64;
  const c = typeof document === 'undefined' ? null : document.createElement('canvas');
  if (c) { c.width = L; c.height = H; }
  const g = c?.getContext('2d'), t = c ? new THREE.CanvasTexture(c) : unBlanc();
  t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = true;
  const uniformes = {
    uTrainInv: { value: new THREE.Matrix4() }, uMatiere: { value: t }, uCadreM: { value: new THREE.Vector4(x0, 1 / (x1 - x0), 1 / rayon, 1) },
    uLampeM: { value: new THREE.Vector3(0, 0, 1) }, uCoteM: { value: new THREE.Vector2(0, 1) }, uTexelM: { value: new THREE.Vector2(1 / L, 1 / H) },
  };
  const P = [], _m = new THREE.Matrix4(), _i = new THREE.Matrix4();
  let cle = '';
  /** maille : pièce ; coupes : [[x, r]…] contours fermés dans le repère de la pièce (axe Y : [y, r]) ; plein : part de matière. */
  function ajouter(maille, contours, { ouverte = null, plein = 1 } = {}) { P.push({ maille, contours, ouverte, plein }); }
  function maj(train, dx) {
    uniformes.uTrainInv.value.copy(train.matrixWorld).invert();
    uniformes.uCadreM.value.x = x0 + dx;
    if (!g) return;
    _i.copy(uniformes.uTrainInv.value);
    let k = '';
    for (const p of P) {
      let vu = true;
      for (let o = p.maille; o; o = o.parent) if (!o.visible) { vu = false; break; }
      p.vu = vu;
      if (!vu) { k += '-'; continue; }
      _m.multiplyMatrices(_i, p.maille.matrixWorld);
      const e = _m.elements;
      // axe de la pièce (son Y) le long de l'axe du train : x = a·y + b ; rayon × s
      p.a = e[4]; p.b = e[12] - dx; p.s = Math.hypot(e[1], e[2]) || Math.hypot(e[9], e[10]);
      p.o = p.ouverte ? p.ouverte() : false;
      k += `${Math.round(p.a * 500)},${Math.round(p.b * 5000)},${Math.round(p.s * 200)}${p.o ? 'o' : ''};`;
    }
    if (k === cle) return;
    cle = k;
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#000'; g.fillRect(0, 0, L, H);
    g.globalCompositeOperation = 'lighter';
    const kx = L / (x1 - x0), ky = H / rayon;
    for (const p of P) {
      if (!p.vu) continue;
      const v = Math.round(255 * p.plein);
      g.fillStyle = p.o ? `rgb(0,${v},0)` : `rgb(${v},0,0)`;
      g.beginPath();
      for (const C of p.contours) {
        C.forEach(([r, y], i) => { const X = (p.a * y + p.b - x0) * kx, Y = r * p.s * ky; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); });
        g.closePath();
      }
      g.fill('evenodd');
    }
    t.needsUpdate = true;
  }
  return { uniformes, ajouter, maj, texture: t, get nombre() { return P.length; } };
}

// ------------------------------------------------------------------ studio (reflets)

const parRendu = new WeakMap();
/**
 * Reflets de la vue « Tête » : studio de photo de produit pour des pièces longues et rondes : grande boîte à lumière en
 * haut devant, bandes de contre-jour derrière (elles détachent les bords), débouchage doux en bas, dôme sombre (l'acier noir
 * reste noir). Toutes les lampes sont longues le long de l'axe : un reflet file d'un bout à l'autre du tube.
 */
export function studioTete(renderer) {
  if (parRendu.has(renderer)) return parRendu.get(renderer);
  const sc = new THREE.Scene(), R = 30, dome = new THREE.SphereGeometry(R, 48, 32), p = dome.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / R, z = p.getZ(i) / R;
    const v = 0.085 + 0.26 * Math.pow(Math.max(0, y), 1.4) + 0.07 * Math.max(0, z) + 0.05 * Math.pow(Math.max(0, -y), 0.8);
    col.push(v, v * 1.01, v * 1.03);
  }
  dome.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  sc.add(new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  // [élévation dans le plan (haut, devant) en degrés (0 : devant, 90 : dessus, 180 : derrière), largeur (°), longueur, force, teinte]
  for (const [el, la, lg, k, te] of [
    [52, 30, 34, 5.2, [1, 0.985, 0.96]], // principale : haute, devant
    [96, 16, 30, 1.6, [1, 1, 1]], // dessus
    [138, 9, 36, 4.6, [0.97, 0.985, 1]], // contre-jour haut
    [-16, 26, 26, 0.55, [0.95, 0.97, 1]], // débouchage devant
    [-62, 18, 30, 1.05, [1, 0.98, 0.95]], // renvoi du sol
    [-132, 9, 34, 2.6, [0.97, 0.985, 1]], // contre-jour bas
  ]) {
    const a = THREE.MathUtils.degToRad(el), d = 20, h = 2 * d * Math.tan(THREE.MathUtils.degToRad(la) / 2);
    for (const [f, q] of [[1.25, 0.35], [1, 1]]) { // halo, puis lampe
      const m = new THREE.Mesh(new THREE.PlaneGeometry(lg * (f > 1 ? 1.06 : 1), h * f), new THREE.MeshBasicMaterial({ color: new THREE.Color(k * q * te[0], k * q * te[1], k * q * te[2]), side: THREE.DoubleSide }));
      m.position.set(0, Math.sin(a) * (d + (f > 1 ? 0.2 : 0)), Math.cos(a) * (d + (f > 1 ? 0.2 : 0)));
      m.lookAt(0, 0, 0);
      sc.add(m);
    }
  }
  const pm = new THREE.PMREMGenerator(renderer), tex = pm.fromScene(sc, 0.02).texture;
  pm.dispose();
  sc.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  parRendu.set(renderer, tex);
  tex.addEventListener('dispose', () => parRendu.delete(renderer));
  return tex;
}
