// Coupe du trou : le « coup » de chaque étape. François, 2026-12-21, devant la bille qui force sa bague puis passe d'un
// coup : « j'aime ce genre d'animation, applique aux autres étapes ». La même recette partout :
//   1. l'effort grandit (flèches jaune vers rouge, coupe-pedago.js) ; un mot dit qui pousse et qui résiste ;
//   2. le temps ralentit et la caméra s'approche (RYTHMES) ;
//   3. la pièce cède, bute ou se referme d'un coup : un éclat part du contact (creerEclats), l'image tremble un peu, et un
//      mot le dit (« clac ! », « toc ! », « casse ! » : pastille des noms, coupe-noms.js) ;
//   4. la phrase du haut change : ce que ça donne (IDEES, coupe-pedago.js : une phrase par temps).
// Moments et morceaux sont dans l'unité du chapitre : k (fin de passe et remontée), passe (le tube se remplit) ou, pour les
// autres, u (0 à 1 dans le chapitre). Valeurs non validées, réglées à l'œil.
import { COLLET, DEPART } from './coupe-trajet.js';
import * as THREE from 'three';

const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const entre = (k, a, b) => lisse((k - a) / (b - a));

/** Moment du coup de chaque étape (la bille : POSE, pression-eau.js). */
export const COUPS = {
  ferme: 0.9895, // passe : les soupapes touchent la paroi, l'eau ne passe plus
  fond: 0.058, // k : le tube intérieur s'appuie dans la couronne, son ressort est écrasé
  casse: 0.066, // k : la carotte casse (finDePasse, coupe-prise.js)
  passeLance: 0.354, accroche: 0.3546, // k : la tête de la lance est passée, les cliquets se referment dessous
  libre: 0.3945, // k : les verrous sont rentrés, la tête est libre
  toc: 0.85, // k : l'épaulement touche la bague d'appui
  // trajets dans les tiges (k de chaque chapitre : CHAPITRES, coupe.js ; départs et arrêts : DEPART et COLLET, coupe-trajet.js)
  voit: 0.198, // l'overshot freine : la lance est dans l'image, juste devant lui
  decolle: 0.43 + 0.23 * DEPART.ti, // le câble est tendu : le tube plein quitte la bague d'appui
  dehors: 0.66 + 0.02 * COLLET.dehors, trophee: 0.66 + 0.02 * (COLLET.dehors + 0.035), vide: 0.66 + 0.02 * COLLET.vu, repart: 0.66 + 0.02 * COLLET.repart, // le bas du tube plein sort des tiges ; la caméra est au bout cassé de la carotte ; on voit le tube vide ; il y entre
  pousse: 0.68 + 0.12 * DEPART.tv, // la pompe est ouverte, l'eau pousse sur la bille : le tube vide part
  sort: 0.9055, // k : les verrous partent…
  clac: 0.9073, // … et sont sortis sous le raccord
  bute: 0.9366, // k : poussés vers le haut, ils butent sous le raccord
  eau: 0.02, tourne: 0.32, avance: 0.44, // u du dernier chapitre : la pompe, puis la rotation, puis l'avance
};
/** Chapitre de l'écart (u), dans l'ordre de la vidéo Fordia (0:35, 0:45, 0:52) : l'écart au fond, puis, de ECART_U[0] à
 *  ECART_U[1], son réglage à la surface (vue « Tête », pompe et rotation arrêtées), puis l'écart plus petit au fond. */
export const ECART_U = [0.4, 0.74];
/** Avance (0 à 1) dans le réglage à la surface, et moment où le contre-écrou est resserré. */
export const avanceReglage = (u) => (u - ECART_U[0]) / (ECART_U[1] - ECART_U[0]);
export const SERRE = 0.88;
/** Leçon des roulements (u) : les tiges partent. */
export const DEPART_U = 0.13;
/** Leçon des verrous (u) : la carotte pousse le tube vers le haut deux fois, la deuxième au ralenti (0 → 1). */
export const pousseVerrous = (u) => entre(u, 0.28, 0.36) * (1 - entre(u, 0.46, 0.5)) + entre(u, 0.62, 0.7) * (1 - entre(u, 0.88, 0.94));
const BUTE_U = [0.326, 0.666]; // où ils butent, à chaque poussée
/** Leçon des verrous : avance de l'éclat (0 → 1, sinon −1). */
export const eclatVerrous = (u) => { for (const [a, d] of [[BUTE_U[0], 0.07], [BUTE_U[1], 0.05]]) if (u >= a && u < a + d) return (u - a) / d; return -1; };
/** Avance d'un éclat parti en a et fini d plus loin (0 → 1, sinon −1). */
export const avanceEclat = (v, a, d) => (v != null && v >= a && v < a + d ? (v - a) / d : -1);

/** Mots des coups pendant les trajets : [moment et durée (k), ensemble (ti : tube plein, tv : tube vide), mot]. */
const MOTS = { remonte: [[COUPS.decolle, 0.012, 'ti', 'décolle !']], surface: [[COUPS.dehors, 0.0012, 'ti', 'dehors !'], [COUPS.repart, 0.0014, 'tv', 'repart !']], pompe: [[COUPS.pousse, 0.0075, 'tv', 'part !']] };
/** Mot du coup d'un trajet au moment k : { objet, mot }, ou null. */
export function motTrajet(id, k) {
  const m = MOTS[id]?.find(([a, d]) => k >= a && k < a + d);
  return m ? { objet: m[2], mot: m[3] } : null;
}

// ------------------------------------------------------------------ rythme des chapitres
/** Vitesse de ce qui est montré, par marque : r, ralenti ; v, le coup revu encore plus lentement. */
export const VITESSES = { r: 0.3, v: 0.12 };
// Morceaux d'un chapitre : [de, à, durée (s), marque] ; les autres chapitres avancent à vitesse égale. Un morceau peut
// revenir en arrière (la bille, revue plus lentement : l'image d'avant s'efface dans la nouvelle, coupe.js).
const RYTHMES = {
  roulements: [[0, 0.13, 1.7], [0.13, 0.45, 3.6], [0.45, 1, 5.2]],
  ecart: [[0, 0.4, 11.6], [0.4, 0.685, 7.4], [0.685, 0.715, 1.9, 'r'], [0.715, 0.74, 1], [0.74, 1, 6.6]],
  verrous: [[0, 0.28, 2.6], [0.28, 0.5, 2.4], [0.5, 0.62, 1], [0.62, 0.88, 4, 'r'], [0.88, 1, 1.6]],
  appui: [[0, 0.3, 2], [0.3, 0.6, 3, 'r'], [0.6, 1, 3]],
  plein: [[0.964, 0.972, 2.6], [0.972, 0.988, 4.6, 'r'], [0.988, 0.9935, 2, 'r'], [0.9935, 1, 4]],
  leve: [[0, 0.005, 0.6], [0.005, 0.03, 3], [0.03, 0.055, 2.8], [0.055, 0.0595, 1.8, 'r'], [0.0595, 0.066, 3]],
  casse: [[0.005, 0.024, 3], [0.024, 0.056, 3.2], [0.056, 0.0655, 3, 'r'], [0.0655, 0.0695, 1.6, 'r'], [0.0695, 0.1, 3.5]],
  accroche: [[0.22, 0.325, 4.2], [0.325, 0.34, 1.2], [0.34, 0.354, 4, 'r'], [0.354, 0.36, 2.5]],
  replie: [[0.36, 0.376, 2.6], [0.376, 0.395, 4.5, 'r'], [0.395, 0.4195, 3.2]],
  arrive: [[0.8, 0.842, 5.5], [0.842, 0.8495, 2.2, 'r'], [0.8495, 0.852, 1.6, 'r'], [0.852, 0.86, 2.4]],
  pression: [[0.86, 0.8615, 0.6], [0.8615, 0.8835, 5.2], [0.8835, 0.8885, 3.8, 'r'], [0.8842, 0.8876, 5, 'v'], [0.8876, 0.9, 3.4]],
  verrouille: [[0.9, 0.9025, 1.2], [0.9025, 0.912, 3.2, 'r'], [0.912, 0.93, 2], [0.93, 0.952, 4.6, 'r'], [0.952, 0.958, 0.9], [0.958, 1, 3.4]],
};
/** Pose le rythme d'un chapitre (c.rythme : ses morceaux en u et en secondes ; c.d : sa durée). */
export function poserRythme(c) {
  const R = RYTHMES[c.id];
  if (!R) return;
  const [a, b] = c.k || c.passe || [0, 1], u = (v) => (v - a) / (b - a);
  let t = 0;
  c.rythme = R.map(([v0, v1, s, marque = '']) => { const q = { t0: t, t1: t + s, u0: u(v0), u1: u(v1), marque }; t += s; return q; });
  c.d = t;
}
/** Morceau d'un chapitre au temps t (s) ; null : vitesse égale. */
export function morceauA(c, t) {
  if (!c.rythme) return null;
  for (const q of c.rythme) if (t < q.t1) return q;
  return c.rythme[c.rythme.length - 1];
}
/** Avance u (0 à 1) d'un chapitre au temps t (s) ; D : sa durée. */
export function avanceA(c, t, D) {
  const q = morceauA(c, t);
  return Math.min(1, q ? q.u0 + (q.u1 - q.u0) * Math.min(1, Math.max(0, (t - q.t0) / (q.t1 - q.t0))) : t / D);
}
/** Temps (s) où un chapitre passe en u pour la première fois. */
export function tempsA(c, u, D) {
  if (!c.rythme) return u * D;
  for (const q of c.rythme) if (u <= q.u1 + 1e-9 && u >= q.u0 - 1e-9) return q.t0 + ((q.t1 - q.t0) * (u - q.u0)) / (q.u1 - q.u0 || 1);
  return D;
}
/** Le temps est-il au ralenti, à marge près (s : la caméra s'approche un peu avant) ? */
export const presDuCoup = (c, t, avant = 0.5, apres = 0.3) => !!c.rythme?.some((q) => q.marque && t >= q.t0 - avant && t <= q.t1 + apres);

// ------------------------------------------------------------------ éclats
/** Éclats : un anneau et des rayons qui s'ouvrent autour du contact, face à la caméra, par-dessus les pièces (aide visuelle,
 *  comme les flèches). Un seul dessin par scène (instances). A.iA : centre (xyz), rayon (m) ; A.iB : avance (0 → 1), force
 *  (opacité), plus petit rayon à l'écran (demi-largeurs de flèche). */
export function creerEclats(max, communs) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const A = {};
  for (const n of ['iA', 'iB']) { A[n] = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, A[n]); }
  g.instanceCount = 0;
  const m = new THREE.ShaderMaterial({
    uniforms: { ...communs }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 iA; attribute vec4 iB;
uniform float uW; uniform vec2 uEcran;
varying vec2 vP; varying vec2 vE;
void main() {
  vP = position.xy; vE = iB.xy;
  vec4 c = modelViewMatrix * vec4(iA.xyz, 1.0);
  c.xy += position.xy * max(iA.w, iB.z * uW * -c.z / (projectionMatrix[1][1] * 0.5 * uEcran.y));
  gl_Position = projectionMatrix * c;
}`,
    fragmentShader: `varying vec2 vP; varying vec2 vE;
const float TAU = 6.2831853, N = 20.0;
void main() {
  float r = length(vP), a = atan(vP.y, vP.x), s = 1.0 - pow(1.0 - vE.x, 3.0); // vite, puis lentement
  float l = fwidth(r) * 1.2;
  float an = 0.36 + 0.36 * s, ep = 0.022 * (1.0 - s) + 0.004;
  float anneau = 1.0 - smoothstep(ep, ep + l, abs(r - an));
  float halo = exp(-pow((r - an) / 0.07, 2.0)) * 0.42 * (1.0 - s);
  float f = a * N / TAU, c = (fract(f) - 0.5) * TAU / N, lg = mod(floor(f), 2.0) < 0.5 ? 1.0 : 0.62; // un long, un court
  float r0 = an + 0.05, r1 = r0 + (0.1 + 0.2 * s) * lg, t = clamp((r - r0) / (r1 - r0), 0.0, 1.0);
  float w = 0.017 * (1.0 - t) * (1.0 - 0.45 * s) + 0.002;
  float rayons = step(r0, r) * step(r, r1) * (1.0 - smoothstep(w, w + l, abs(sin(c) * r)));
  float net = max(anneau, rayons), v = max(net, halo) * (1.0 - smoothstep(0.45, 1.0, vE.x)) * vE.y;
  if (v < 0.01) discard;
  gl_FragColor = vec4(mix(vec3(1.0, 0.95, 0.78), vec3(1.0, 0.55, 0.08), clamp(s * 1.1 - 0.15, 0.0, 1.0)), v);
  #include <colorspace_fragment>
}`,
  });
  const o = new THREE.Mesh(g, m);
  o.frustumCulled = false; o.renderOrder = 60; o.raycast = () => {}; o.visible = false;
  return { objet: o, A, max };
}
