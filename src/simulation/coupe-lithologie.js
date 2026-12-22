// La roche de la carotte (core), la même dans la coupe du trou (coupe.js) et dans la vue « Tête » (tete-carottier.js).
//
// François (2026-12-22) : « doit avoir 3 m de roche dans le tube pour être représentatif », « améliore aussi les
// graphiques, réalisme et détail ». Une carotte de 3 m n'est pas un cylindre au motif uniforme : la teinte et le mica
// changent lentement, une bande de roche sombre et des filons clairs la traversent, des veines de quartz la coupent de
// biais (des plans dans le roc : des ellipses sur la carotte), elle sort en plusieurs morceaux.
//
// Tout est compté en RAYONS DE CAROTTE (R) et dans le repère du ROC, pas de l'écran : le motif appartient au roc. Il monte
// avec la carotte sans glisser, traverse ses cassures et se raccorde à la souche. Les deux vues n'ont pas la même échelle
// (× 7 dans la coupe, vraie grandeur dans la vue « Tête ») : en rayons, c'est la même roche.
//
//  - matiereCarotte({ R }) : matière Standard ; ses réglages par pièce sont dans userData.roc (uniformes) :
//      uCale (place, dans le roc, du x = 0 de la pièce), uSens (+1 : x va vers le fond), uFin (longueur montrée de la
//      carotte étirée par coupe.js ; 0 : pièce simple). Un seul programme pour toutes les pièces ;
//  - geometrieCarotte({ R, L, parM, cotes }) : la carotte entière, x = 0 en haut (bout arrondi), en morceaux ;
//  - matiereOmbre(m) : la même déformation pour la carte d'ombre ;
//  - poserGranite(tuile) : la tuile de granite (coupe-roc.js), une fois dessinée ; MOUILLE : 0 sèche, 1 mouillée.
// Géométrie qui porte cette matière : uv.x = angle autour de l'axe / 2π ; aCasse (facultatif) = [1 : surface cassée (uv en
// tuiles, telles quelles), part d'ombre cuite]. Sans aCasse : surface forée.
import * as THREE from 'three';
import { alea, tuileForee } from './coupe-roc.js';

const N_TUILES = 64; // période de la géologie, en tuiles de granite (une tuile : un tour de carotte)
export const PERIODE = 2 * Math.PI * N_TUILES; // la même, en rayons (402 R : 7,3 m de trou en BQ, 9,6 m en NQ)
const N_CASES = 32, CASE = PERIODE / N_CASES; // veines : une au plus par case de 12,6 R (23 cm en BQ)

// Plan des bandes et de la foliation : s' = s + KF·(y, z) (en R) : 39° de biais. Valeur non validée.
const KF = [0.72, 0.4];
// Toutes les places et épaisseurs qui suivent : valeurs non validées, à l'œil (une passe : 166 R en BQ, 128 R en NQ).
/** Bandes [de, à, genre] (R, le long de s') : 'n' roche sombre à grain fin, 'a' filon clair à grain fin (aplite). */
const BANDES = [
  [28, 29.2, 'n'], [58.6, 61.2, 'n'], [84, 86.6, 'a'], [104, 105.2, 'n'], [120.5, 124, 'a'], [137, 138.4, 'n'],
  [176, 177.4, 'n'], [186, 189, 'a'], [210, 216.5, 'n'], [233, 234.2, 'n'], [251, 254.5, 'a'], [276, 277.5, 'n'],
  [300, 309, 'n'], [340, 342.4, 'a'], [365, 366.6, 'n'],
];
/** Veines [place, pente y, pente z, demi-épaisseur] (R) : quartz ; demi-épaisseur négative : fissure verte (chlorite). */
const VEINES = [
  [8.6, -0.5, 0.35, 0.035], [20.6, 0.7, -0.3, 0.085], [33, -0.9, 0.2, -0.028], [46.2, 0.45, 0.6, 0.05],
  [57.3, KF[0], KF[1], 0.11], [80.4, -0.75, 0.45, 0.13], [94.6, 0.9, 0.3, 0.045], [118, -0.6, -0.5, -0.03],
  [132, 0.55, -0.6, 0.075], [147, -0.8, 0.3, 0.05], [170.6, 0.8, 0.25, 0.1], [182, -0.5, 0.6, 0.04],
];
/** Joints de la carotte : place (m vrais depuis le haut), pentes du plan (y, z), jeu (m vrais), puis le morceau AU-DESSUS :
 *  tourné (rad) et décalé (part du rayon). Morceaux de 0,32 à 0,74 m : valeurs non validées. */
const JOINTS = [
  { m: 0.42, k: [0.28, -0.2], jeu: 0.0007, tour: 0.16, dy: -0.018, dz: 0.012 },
  { m: 0.98, k: [KF[0] * 0.8, KF[1] * 0.8], jeu: 0.0005, tour: -0.1, dy: 0.016, dz: -0.01 },
  { m: 1.72, k: [-0.12, 0.1], jeu: 0.0009, tour: 0.22, dy: -0.02, dz: -0.008 },
  { m: 2.1, k: [-0.5, 0.35], jeu: 0.0005, tour: 0.07, dy: 0.012, dz: 0.014 },
  { m: 2.71, k: [0.16, 0.22], jeu: 0.0007, tour: -0.13, dy: -0.014, dz: 0.01 },
];

/** Eau sur la carotte (0 : sèche, 1 : mouillée), commune à toutes les pièces d'une vue (réglée par coupe-carotte.js). */
export const MOUILLE = { value: 1 };

// ------------------------------------------------------------------ textures communes (petites ; faites au premier usage)
const uGranite = { value: null }, uBruit = { value: null }, uGeo = { value: null }, uTraces = { value: null };
const uVeines = { value: null };
/** Bruit lissé à deux canaux, 128 × 128, sans couture (deux tailles de taches), avec mipmaps. */
function faireBruit() {
  const N = 128, h = alea(41), d = new Uint8Array(N * N * 4);
  const grille = (n) => { const t = new Float32Array(n * n); for (let i = 0; i < t.length; i++) t[i] = h(); return (x, y) => {
    const a = x * n, b = y * n, i = Math.floor(a), j = Math.floor(b), l = (v) => v * v * (3 - 2 * v), u = l(a - i), v = l(b - j);
    const g = (p, q) => t[(((q % n) + n) % n) * n + (((p % n) + n) % n)];
    return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v;
  }; };
  const a1 = grille(8), a2 = grille(20), b1 = grille(8), b2 = grille(20);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const o = (y * N + x) * 4, u = x / N, v = y / N;
    d[o] = 255 * (0.68 * a1(u, v) + 0.32 * a2(u, v)); d[o + 1] = 255 * (0.68 * b1(u, v) + 0.32 * b2(u, v)); d[o + 3] = 255;
  }
  const t = new THREE.DataTexture(d, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
/** Géologie le long du trou (1024 × 1, sans couture) : distance signée aux bandes sombres (r) et claires (g), en R,
 *  0,5 au contact, 8 R sur toute l'échelle ; clarté (b) et teinte (a) qui changent lentement. */
function faireGeo() {
  const N = 1024, h = alea(57), d = new Uint8Array(N * 4);
  const lent = (n) => { const t = Array.from({ length: n }, h); return (x) => { const a = x * n, i = Math.floor(a), f = a - i, u = f * f * (3 - 2 * f); return t[i % n] * (1 - u) + t[(i + 1) % n] * u; }; };
  const c1 = lent(20), c2 = lent(64), t1 = lent(14), t2 = lent(40);
  for (let i = 0; i < N; i++) {
    const s = ((i + 0.5) / N) * PERIODE, dist = { n: -4, a: -4 };
    for (const [a, b, g] of BANDES) for (const p of [s - PERIODE, s, s + PERIODE]) dist[g] = Math.max(dist[g], Math.min(p - a, b - p));
    const x = i / N, o = i * 4, v = (q) => Math.round(255 * Math.min(1, Math.max(0, q)));
    d[o] = v(0.5 + dist.n / 8); d[o + 1] = v(0.5 + dist.a / 8);
    d[o + 2] = v(0.65 * c1(x) + 0.35 * c2(x)); d[o + 3] = v(0.6 * t1(x) + 0.4 * t2(x));
  }
  const t = new THREE.DataTexture(d, N, 1);
  t.wrapS = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}
/** Traces de la couronne : pente le long du trou (512 × 1 sur une demi-tuile ; 0,5 : à plat), mipmaps : de loin, lisse. */
function faireTraces() {
  const N = 512, h = alea(73), haut = new Float32Array(N), d = new Uint8Array(N * 4);
  for (let p = 0; p < N;) { const f = 0.25 + 0.75 * h() * h(), l = 0.8 + 1.6 * h(); for (let k = -5; k <= 5; k++) haut[(Math.round(p) + k + N) % N] -= f * Math.exp(-((k / l) ** 2)); p += 5 + 26 * h(); }
  for (let i = 0; i < N; i++) { const v = 128 + 100 * Math.max(-1, Math.min(1, haut[(i + 1) % N] - haut[(i + N - 1) % N])); d.fill(v, i * 4, i * 4 + 3); d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, N, 1);
  t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
function faireVeines() {
  const h = alea(91), l = Array.from({ length: N_CASES }, () => new THREE.Vector4(0, 0, 0, 0));
  const poser = (s, ky, kz, e) => { // (tenue dans sa case : la veine ne passe pas dans la case d'à côté)
    const i = Math.floor(s / CASE), m = Math.hypot(ky, kz) + Math.abs(e) + 0.25;
    l[i].set(Math.min((i + 1) * CASE - m, Math.max(i * CASE + m, s)), ky, kz, e);
  };
  for (const v of VEINES) poser(...v);
  for (let i = Math.ceil(188 / CASE); i < N_CASES; i++) {
    if (h() < 0.35) continue;
    const a = h() * 2 * Math.PI, p = 0.4 + 0.6 * h();
    poser((i + 0.2 + 0.6 * h()) * CASE, p * Math.cos(a), p * Math.sin(a), h() < 0.25 ? -0.03 : 0.03 + 0.1 * h() * h());
  }
  return l;
}
/** Textures communes : faites une seule fois (petites, sauf le granite, rendu par coupe-roc.js). */
export function poserGranite(basse) {
  uBruit.value ||= faireBruit(); uGeo.value ||= faireGeo(); uTraces.value ||= faireTraces(); uVeines.value ||= faireVeines();
  if (basse !== undefined || !uGranite.value) uGranite.value = tuileForee(!!basse); // (vue « Tête » : la tuile de la coupe)
}

// ------------------------------------------------------------------ nuanceur
const DECL_SOMMETS = `
attribute vec2 aCasse;
attribute vec4 aPiece;
uniform float uR;
uniform float uCale;
uniform float uSens;
uniform float uFin;`;
// carotte étirée par coupe.js (scale.x = uFin) : ses sommets sont en vraie longueur, arrêtés à uFin ; chaque morceau
// (aPiece : place de son joint du bas, tour, décalages) se dégage un peu dès que la couronne a dépassé son joint
const NORMALE = `
vec2 tourP = vec2(1.0, 0.0);
float kP = 0.0;
if (uFin > 0.0) {
  kP = aPiece.x > 0.0 ? smoothstep(0.0, 6.0 * uR, uFin - aPiece.x) : 0.0;
  tourP = vec2(cos(aPiece.y * kP), sin(aPiece.y * kP));
}`;
const PLACE = `
vec3 posRoc = position;
if (uFin > 0.0) {
  posRoc.x = min(position.x, uFin);
  transformed = vec3(posRoc.x / uFin, tourP.x * position.y - tourP.y * position.z, tourP.y * position.y + tourP.x * position.z);
  transformed.yz += aPiece.zw * kP;
}`;

const DECL_FRAG = `
varying vec3 vRoc;
varying vec2 vGrain;
varying vec2 vCasse;
varying vec3 vAxe;
uniform sampler2D uGranite;
uniform sampler2D uBruit;
uniform sampler2D uGeo;
uniform sampler2D uTraces;
uniform vec4 uVeines[${N_CASES}];
uniform float uMouille;
vec2 hasardRoc(float i) { return fract(sin(vec2(12.9898, 78.233) * (i + 1.0)) * 4375.5453); }
`;
const MATIERE = `
float rocRug = 0.5, rocPente = 0.0, rocH = 0.0, rocCasse = smoothstep(0.4, 0.6, vCasse.x);
{
  vec2 gx = dFdx(vGrain), gy = dFdy(vGrain);
  float px = length(fwidth(vRoc)); // un pixel, en rayons de carotte : ce qui est plus fin s'efface
  float sT = vRoc.x / 6.2831853; // le long du trou, en tours de carotte
  float sF = sT + dot(vec2(${KF[0].toFixed(3)}, ${KF[1].toFixed(3)}), vRoc.yz) / 6.2831853; // le long de la foliation
  vec2 b1 = texture2D(uBruit, vec2(vGrain.x, sT * 0.25)).rg, b2 = texture2D(uBruit, vec2(vGrain.x * 2.0, sT * 2.0)).rg;
  // granite sans répétition : deux lectures de la même tuile, décalées au hasard, dont le partage suit les cristaux
  float l = b1.x * 7.0 + sT * 0.375, i0 = floor(l), fl = l - i0;
  // (une lecture pour les cases paires, une pour les impaires : chacune ne saute de place que là où elle ne compte pas ;
  // les dérivées de l'écran suffisent, sans textureGrad, bien plus lente)
  float pair = step(mod(i0, 2.0), 0.5);
  vec4 g0 = texture2D(uGranite, vGrain + hasardRoc(mod(i0 + 1.0 - pair, 24.0))), g1 = texture2D(uGranite, vGrain + hasardRoc(mod(i0 + pair, 24.0)));
  vec4 ga = mix(g1, g0, pair), gb = mix(g0, g1, pair);
  vec4 g = mix(ga, gb, smoothstep(0.4, 0.6, fl + 0.5 * dot(gb.rgb - ga.rgb, vec3(0.333))));
  // grains de deux tailles : gros cristaux dans une pâte plus fine, plus ou moins selon l'endroit
  vec4 gf = texture2D(uGranite, vGrain * 2.0 + 0.37);
  g = mix(g, gf, smoothstep(0.36, 0.64, 0.5 + 1.2 * (b1.y - 0.5) + 0.7 * (g.a - gf.a)));
  vec3 c = g.rgb;
  float lustre = g.a;
  rocH = g.a * 0.5 + dot(g.rgb, vec3(0.3));
  // la roche change lentement : clarté, teinte (gris à rosé) et lits de mica le long de la foliation
  vec4 geo = texture2D(uGeo, vec2(sF / ${N_TUILES.toFixed(1)}, 0.5));
  c *= 0.8 + 0.42 * geo.b;
  c *= mix(vec3(0.93, 0.99, 1.04), vec3(1.07, 0.98, 0.9), smoothstep(0.2, 0.8, geo.a));
  float lit = 0.6 * texture2D(uBruit, vec2(vGrain.x + 0.13, sF * 2.0)).g + 0.4 * texture2D(uBruit, vec2(vGrain.x * 2.0, sF * 5.0)).r;
  c *= 1.0 - 0.42 * smoothstep(0.5, 0.78, lit) + 0.1 * smoothstep(0.5, 0.25, lit);
  // bandes : roche sombre et filons clairs, à grain plus fin, contacts nets un peu ondulés
  float onde = b2.x - 0.5;
  float dN = (geo.r - 0.5) * 8.0 + 0.32 * onde, dA = (geo.g - 0.5) * 8.0 + 0.4 * onde;
  float mN = smoothstep(-px - 0.01, px + 0.01, dN), mA = smoothstep(-px - 0.01, px + 0.01, dA);
  if (mN + mA > 0.0) {
    float f = dot(textureGrad(uGranite, vGrain * 3.0 + 0.37, gx * 3.0, gy * 3.0).rgb, vec3(0.333));
    c = mix(c, mix(vec3(0.075, 0.085, 0.078), vec3(0.3, 0.31, 0.275), smoothstep(0.05, 0.75, f)), mN);
    c = mix(c, mix(vec3(0.42, 0.29, 0.22), vec3(0.82, 0.68, 0.57), smoothstep(0.02, 0.6, f)), mA);
    lustre = mix(lustre, 0.5, max(mN, mA));
  }
  // veines : un plan incliné par case
  float sC = mod(vRoc.x, ${PERIODE.toFixed(5)});
  vec4 v = uVeines[int(clamp(sC / ${CASE.toFixed(6)}, 0.0, ${(N_CASES - 1).toFixed(1)}))];
  float e = abs(v.w);
  if (e > 0.0) {
    float dV = abs(sC - v.x + dot(v.yz, vRoc.yz) + (0.05 + 0.5 * e) * onde);
    float w = e * (0.55 + 0.9 * b2.y), aa = 0.8 * px + 0.004;
    float mV = 1.0 - smoothstep(w - aa, w + aa, dV);
    c = mix(c, c * vec3(1.12, 0.92, 0.82), 0.6 * (1.0 - smoothstep(0.0, 0.3 + 3.0 * e, dV)) * step(0.0, v.w)); // roche rosie au bord
    c *= 1.0 - 0.35 * (1.0 - smoothstep(w, w + 0.05 + aa, dV)); // bord sombre et mince
    c = mix(c, v.w > 0.0 ? vec3(0.7, 0.685, 0.65) * (0.72 + 0.5 * b2.y) : vec3(0.05, 0.08, 0.055), mV);
    lustre = mix(lustre, v.w > 0.0 ? 1.0 : 0.4, mV);
  }
  // cassure : cristaux écrasés, plus clairs et mats ; ombre cuite dans le creux
  c = mix(c, mix(vec3(dot(c, vec3(0.3, 0.59, 0.11))), c, 0.7) * 1.1 + 0.05, rocCasse);
  // mouillée : plus foncée, plus saturée, luisante (le quartz surtout)
  float m = uMouille * (1.0 - 0.6 * rocCasse);
  c = mix(c, c * (0.72 + 0.32 * c), m);
  diffuseColor.rgb *= c * (1.0 - vCasse.y);
  rocRug = mix(mix(mix(0.66, 0.44, lustre), mix(0.34, 0.17, lustre), m), mix(0.95, 0.7, uMouille), rocCasse);
  // fines traces de rotation, plus ou moins marquées autour de la carotte
  rocPente = (texture2D(uTraces, vec2(sT * 2.0, 0.5)).r - 0.5) * (0.25 + 0.55 * b1.y) + 0.05 * (b2.y - 0.5);
}`;
const RELIEF = `
if (rocCasse > 0.01) { // cassure : relief des grains (dérivées d'écran)
  vec3 sx = normalize(dFdx(-vViewPosition)), sy = normalize(dFdy(-vViewPosition));
  vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
  float dt0 = dot(sx, r1);
  normal = normalize(abs(dt0) * normal - 1.6 * rocCasse * sign(dt0) * faceDirection * (dFdx(rocH) * r1 + dFdy(rocH) * r2));
}
normal = normalize(normal - normalize(vAxe) * rocPente * (1.0 - rocCasse));`;

/** Matière de la carotte (R : rayon, dans l'unité de la vue). Réglages propres à la pièce : userData.roc. */
export function matiereCarotte({ R, mouille = MOUILLE, ...opts } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0, transparent: true, ...opts });
  const u = m.userData.roc = { uR: { value: R }, uCale: { value: 0 }, uSens: { value: 1 }, uFin: { value: 0 } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u, { uGranite, uBruit, uGeo, uTraces, uVeines, uMouille: mouille });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>${DECL_SOMMETS}\nvarying vec3 vRoc;\nvarying vec2 vGrain;\nvarying vec2 vCasse;\nvarying vec3 vAxe;`)
      .replace('#include <beginnormal_vertex>', `${NORMALE}
vec3 objectNormal = uFin > 0.0 ? vec3(normal.x * uFin, tourP.x * normal.y - tourP.y * normal.z, tourP.y * normal.y + tourP.x * normal.z) : normal;`)
      .replace('#include <begin_vertex>', `vec3 transformed = position;${PLACE}
vRoc = vec3(uSens * posRoc.x + uCale, posRoc.yz) / uR;
vCasse = aCasse;
vGrain = aCasse.x > 0.5 ? uv : vec2(uv.x, vRoc.x / 6.2831853);
vAxe = mat3(modelViewMatrix) * vec3(uSens, 0.0, 0.0);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>${DECL_FRAG}`)
      .replace('#include <map_fragment>', MATIERE)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rocRug;')
      .replace('#include <normal_fragment_maps>', RELIEF);
  };
  m.customProgramCacheKey = () => 'roche-carotte';
  return m;
}
/** Carte d'ombre de la carotte étirée (mêmes sommets que la matière m). */
export function matiereOmbre(m) {
  const o = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  o.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, m.userData.roc);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>${DECL_SOMMETS}`)
      .replace('#include <begin_vertex>', `vec3 transformed = position;${NORMALE}${PLACE}`);
  };
  o.customProgramCacheKey = () => 'roche-carotte-ombre';
  return o;
}

// ------------------------------------------------------------------ forme
/** Carotte entière de longueur L (x : 0 en haut, + vers le fond du trou), R : rayon, parM : unités de la vue par mètre
 *  vrai, cotes : côtés du cylindre (sommets en t = k·2π/cotes, y = −R sin t, z = R cos t, comme CylinderGeometry couché). */
export function geometrieCarotte({ R, L, parM = 1, cotes = 48 }) {
  const pos = [], nor = [], uvs = [], casse = [], piece = [];
  const js = JOINTS.filter((j) => j.m * parM < L - 0.2 * parM).map((j) => ({ ...j, s: j.m * parM, g: (j.jeu * parM) / 2 }));
  const h = alea(37), T = Array.from({ length: cotes + 1 }, (_, i) => (i / cotes) * 2 * Math.PI);
  const cy = T.map((t) => -Math.sin(t)), cz = T.map((t) => Math.cos(t));
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  // bande entre deux anneaux a et b (chacun : { s(i), r(i) }) ; n : normale lissée (i, 0 : a, 1 : b), sinon à facettes
  const bande = (a, b, p, { n = null, cs = 0, sa = 0, sb = 0, uv = null } = {}) => {
    for (let i = 0; i < cotes; i++) {
      const P = [[a, i, 0], [a, i + 1, 0], [b, i, 1], [b, i + 1, 1]].map(([an, k, q]) => {
        const s = an.s(k), r = an.r(k);
        return { x: s, y: cy[k] * r * R, z: cz[k] * r * R, k, q, u: uv ? uv(k, q) : [k / cotes, s / (2 * Math.PI * R)] };
      });
      for (const tri of [[0, 1, 2], [1, 3, 2]]) {
        const [p0, p1, p2] = tri.map((q) => P[q]);
        A.set(p0.x, p0.y, p0.z); B.set(p1.x, p1.y, p1.z).sub(A); C.set(p2.x, p2.y, p2.z).sub(A); B.cross(C);
        if (B.lengthSq() < 1e-18) continue;
        B.normalize();
        for (const o of [p0, p1, p2]) {
          pos.push(o.x, o.y, o.z); uvs.push(...o.u); casse.push(cs, o.q ? sb : sa); piece.push(...p);
          if (n) nor.push(...n(o.k, o.q)); else nor.push(B.x, B.y, B.z);
        }
      }
    }
  };
  const radiale = (k) => [0, cy[k], cz[k]];
  // éclats d'un bord : longueur mangée (en R) selon l'angle ; un liseré écaillé partout, deux à quatre vrais éclats
  const eclats = () => {
    const l = Array.from({ length: 2 + Math.floor(h() * 3) }, () => ({ t: h() * 2 * Math.PI, w: 0.16 + 0.3 * h(), e: 0.05 + 0.17 * h() * h() }));
    const fin = T.map(() => 0.012 + 0.022 * h()); fin[cotes] = fin[0];
    return T.map((t, i) => { let q = fin[i]; for (const { t: c, w, e } of l) { const d = Math.abs(((t - c + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) / w; if (d < 1) q = Math.max(q, e * Math.sqrt(1 - d * d)); } return q; });
  };
  const morceau = (i) => { const j = js[i]; return j ? [j.s, j.tour, j.dy * R, j.dz * R] : [0, 0, 0, 0]; };
  // haut de la carotte : bout usé et arrondi (il a frotté dans le tube), à peine penché, un peu bosselé
  const RO = 0.3, bosse = T.map((t) => 0.035 * Math.sin(2 * t + 0.7) + 0.02 * Math.sin(5 * t + 2)); bosse[cotes] = bosse[0];
  const profil = [[0, 0.02], [0.35, 0.05], [1 - RO, 0]]; // [r, s] en R
  for (let q = 1; q <= 5; q++) { const f = (q / 5) * (Math.PI / 2); profil.push([1 - RO + RO * Math.sin(f), RO * (1 - Math.cos(f))]); }
  let arc = 0;
  const an = profil.map(([r, s], q) => {
    if (q) arc += Math.hypot(r - profil[q - 1][0], s - profil[q - 1][1]);
    const f = q < 2 ? 0 : ((q - 2) / 5) * (Math.PI / 2), l = arc;
    return { l, f, r: () => r, s: (k) => R * (s + (q === profil.length - 1 ? 0 : bosse[k] * r) + 0.1 * r * cy[k] * (1 - f / (Math.PI / 2)) + 0.06) };
  });
  for (let q = 0; q < an.length - 1; q++) {
    const de = an[q], a = an[q + 1];
    // (anneaux du centre vers le bord : la face regarde vers le collet, −x)
    bande(de, a, morceau(0), { cs: 1, sa: 0, sb: 0, uv: (k, w) => { const l = (w ? a : de).l / (2 * Math.PI); return [cy[k] * l, cz[k] * l]; },
      n: (k, w) => { const f = (w ? a : de).f; return [-Math.cos(f), cy[k] * Math.sin(f), cz[k] * Math.sin(f)]; } });
  }
  let haut = an[an.length - 1];
  js.forEach((j, i) => {
    const plan = T.map((t, k) => j.s - R * (j.k[0] * cy[k] + j.k[1] * cz[k])), c1 = eclats(), c2 = eclats(), p = morceau(i), q = morceau(i + 1);
    const a0 = { s: (k) => plan[k] - j.g - R * c1[k], r: () => 1 }, a1 = { s: (k) => plan[k] - j.g, r: (k) => 1 - 0.45 * c1[k] };
    const fond = { s: (k) => plan[k], r: () => 0.86 };
    const b1 = { s: (k) => plan[k] + j.g, r: (k) => 1 - 0.45 * c2[k] }, b0 = { s: (k) => plan[k] + j.g + R * c2[k], r: () => 1 };
    bande(haut, a0, p, { n: radiale });
    bande(a0, a1, p, { cs: 1, sa: 0, sb: 0.12 });
    bande(a1, fond, p, { cs: 1, sa: 0.55, sb: 0.93 });
    bande(fond, b1, q, { cs: 1, sa: 0.93, sb: 0.55 });
    bande(b1, b0, q, { cs: 1, sa: 0.12, sb: 0 });
    haut = b0;
  });
  bande(haut, { s: () => L, r: () => 1 }, morceau(js.length), { n: radiale });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setAttribute('aCasse', new THREE.Float32BufferAttribute(casse, 2));
  g.setAttribute('aPiece', new THREE.Float32BufferAttribute(piece, 4));
  return g;
}
