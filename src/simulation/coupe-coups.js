// Coupe du trou : le « coup » de chaque étape. François, 2026-12-21, devant la bille qui force sa bague puis passe d'un
// coup : « j'aime ce genre d'animation, applique aux autres étapes ». La même recette partout :
//   1. l'effort grandit (flèches jaune vers rouge, coupe-pedago.js) ; un mot dit qui pousse et qui résiste ;
//   2. le temps ralentit et la caméra s'approche (RYTHMES) ;
//   3. la pièce cède, bute ou se referme d'un coup : un éclat part du contact (creerEclats), l'image tremble un peu, et un
//      mot le dit (« clac ! », « toc ! », « casse ! » : pastille des noms, coupe-noms.js) ;
//   4. la phrase du haut change : ce que ça donne (IDEES, coupe-pedago.js : une phrase par temps), 0,7 s après l'éclat
//      (RETARD) : l'œil voit, puis il lit ;
//   5. aux plus grands coups (étapes 10, 12, 18 et 19), on le revoit plus lentement (marque v), la phrase ne bouge plus.
// Le temps se compte avec node scripts/check-rythme.mjs : une phrase est lue (signes / 15 + 1 s) avant le coup qu'elle annonce.
// Moments et morceaux sont dans l'unité du chapitre : k (fin de passe et remontée), passe (le tube se remplit) ou, pour les
// autres, u (0 à 1 dans le chapitre). Valeurs non validées, réglées à l'œil.
import { COLLET, DEPART, T_CLAC, T_ENSEMBLES, T_RANGS } from './coupe-trajet.js';
import * as THREE from 'three';
import { FERME, POSE } from './pression-eau.js';
import { GOUTTE } from './eau-front.js';

const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const entre = (k, a, b) => lisse((k - a) / (b - a));

/** Moment du coup de chaque étape (la bille : POSE, pression-eau.js). */
export const COUPS = {
  ferme: FERME, // passe : les soupapes touchent la paroi, l'eau ne passe plus
  fond: 0.058, // k : le tube intérieur s'appuie dans la couronne, son ressort est écrasé
  casse: 0.066, // k : la carotte casse (finDePasse, coupe-prise.js)
  passeLance: 0.354, accroche: 0.3546, // k : la tête de la lance est passée, les cliquets se referment dessous
  libre: 0.391, // k : les verrous sont rentrés, la tête est libre
  toc: 0.85, // k : l'épaulement touche la bague d'appui
  // trajets dans les tiges (k de chaque chapitre : CHAPITRES, coupe.js ; départs et arrêts : DEPART et COLLET, coupe-trajet.js)
  voit: 0.198, // l'overshot freine : la lance est dans l'image, juste devant lui
  decolle: 0.43 + 0.23 * DEPART.ti, // le câble est tendu : le tube plein quitte la bague d'appui
  dehors: 0.66 + 0.02 * COLLET.dehors, trophee: 0.66 + 0.02 * (COLLET.dehors + 0.035), vide: 0.66 + 0.02 * COLLET.pose, repart: 0.66 + 0.02 * COLLET.repart, // le bas du tube plein sort des tiges ; la caméra est au bout cassé de la carotte ; on voit le tube vide ; il y entre
  pousse: 0.68 + 0.12 * DEPART.tv, // la pompe est ouverte, l'eau pousse sur la bille : le tube vide part
  sort: 0.9055, // k : les verrous partent…
  clac: 0.9073, // … et sont sortis sous le raccord
  tourne: 3 / 18, touche: 9.6 / 18, avance: 13 / 18, // u du dernier chapitre (18 s) : on tourne à quelques pouces du fond, la bit descend en tournant et touche le roc, puis on avance (l'eau, elle, coule depuis l'étape 16)
};
/** Jour de la casse (0 → 1) : ce que les tiges montent une fois le core cassé. La fissure s'ouvre AU coup, d'un trait (0,65 en
 *  moins d'une demi-seconde, sous l'éclat), le reste ensuite, avec la levée. Même loi au fond (coupe-prise.js) et dans la tête
 *  (tete-carottier.js), en séquence et en direct. Valeurs non validées, à l'œil. */
export const jourCasse = (k) => 0.65 * entre(k, COUPS.casse, COUPS.casse + 0.0012) + 0.35 * entre(k, 0.0695, 0.095);
/** Les tiges levées redescendent (0 → 1) : départ doux, vitesse constante, arrêt net quand la bit touche le roc. x : 0 à 1. */
const redescend = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x < 0.3 ? (x * x) / 0.51 : (2 * x - 0.3) / 1.7);
/** … en direct : une fois le tube verrouillé (k 0,955 à 0,995 ; coupe-prise.js au fond, tete-carottier.js dans la tête). */
export const redescente = (k) => redescend((k - 0.955) / 0.04);
/** … dans la séquence : au début du dernier chapitre (u), de 6,2 s (la bit tourne déjà) jusqu'au contact (COUPS.touche). */
export const reposeBit = (u) => redescend((u - 6.2 / 18) / (COUPS.touche - 6.2 / 18));
/** Étape 8 (passe) : le core pousse le tube, qui écrase les soupapes (0 → 1) ; elles touchent la paroi en route (COUPS.ferme). */
export const ecraseSoupapes = (passe) => entre(passe, 0.96, 1);
/** Étape 9 : les tiges montent et le ressort de la tête s'écrase (0 → 1), jusqu'à l'arrêt net (COUPS.fond). */
export const ecraseRessort = (k) => Math.min(1, Math.max(0, (k - 0.005) / (COUPS.fond - 0.005))) ** 1.4;
/** Étape 13 : le câble tire la lance et la latch retracting case (douille), qui rentre les verrous (0 → 1). */
export const tireDouille = (k) => entre(k, 0.3635, 0.395);
/** Chapitre de l'écart (u), dans l'ordre de la vidéo Fordia (0:35, 0:45, 0:52) : l'écart au fond, puis, de ECART_U[0] à
 *  ECART_U[1], son réglage à la surface (vue « Tête », pompe et rotation arrêtées), puis l'écart plus petit au fond. */
export const ECART_U = [0.4, 0.74];
/** Avance (0 à 1) dans le réglage à la surface, et moment où le contre-écrou est resserré. */
export const avanceReglage = (u) => (u - ECART_U[0]) / (ECART_U[1] - ECART_U[0]);
export const SERRE = 0.88;
/** Contre-écrou (0 : serré, 1 : desserré) pendant le réglage : v, son avance (0 → 1). Il s'arrête de tourner au coup (SERRE). */
export const ecrouDesserre = (v) => entre(v, 0.24, 0.36) - entre(v, 0.76, SERRE);
/** Leçon des roulements (u) : les tiges partent. */
export const DEPART_U = 0.13;
/** Leçon des verrous (u) : la carotte pousse le tube vers le haut deux fois, la deuxième au ralenti (0 → 1 ; à 0,6, ils butent). La
 *  première poussée se voit dès que la phrase la dit (u 0,16) et grandit pendant qu'on lit, jusqu'au choc. */
export const BUTE_U = [0.326, 0.6653]; // où ils butent, à chaque poussée
export const pousseVerrous = (u) => (0.6 * Math.max(0, Math.min(1, (u - 0.16) / (BUTE_U[0] - 0.16))) ** 0.6 + 0.4 * entre(u, BUTE_U[0], 0.36)) * (1 - entre(u, 0.46, 0.5)) + entre(u, 0.62, 0.7) * (1 - entre(u, 0.88, 0.94));
/** Leçon des verrous : avance de l'éclat (0 → 1, sinon −1). */
export const eclatVerrous = (u) => { for (const [a, d] of [[BUTE_U[0], 0.07], [BUTE_U[1], 0.05]]) if (u >= a && u < a + d) return (u - a) / d; return -1; };
/** Avance d'un éclat parti en a et fini d plus loin (0 → 1, sinon −1). */
export const avanceEclat = (v, a, d) => (v != null && v >= a && v < a + d ? (v - a) / d : -1);

/** Mots des coups pendant les trajets : [moment et durée (k), ensemble (ti : tube plein, tv : tube vide), mot]. */
const MOTS = { remonte: [[COUPS.decolle, 0.012, 'ti', 'décolle !']], surface: [[COUPS.dehors, 0.0012, 'ti', 'dehors !'], [COUPS.repart, 0.0014, 'tv', 'repart !']], pompe: [[COUPS.pousse, 0.0094, 'tv', 'part !']] };
/** Mot du coup d'un trajet au moment k : { objet, mot }, ou null. */
export function motTrajet(id, k) {
  const m = MOTS[id]?.find(([a, d]) => k >= a && k < a + d);
  return m ? { objet: m[2], mot: m[3] } : null;
}

// ------------------------------------------------------------------ rythme des chapitres
/** Vitesse de ce qui est montré, par marque : r, ralenti ; v, le coup revu encore plus lentement ; d (à la vraie vitesse) :
 *  « Au même moment », d'un autre endroit, ce que l'étape d'avant vient de montrer. (a : « Accéléré », le forage, coupe.js.) */
export const VITESSES = { r: 0.3, v: 0.12 };
// Morceaux d'un chapitre : [de, à, durée (s), marque] ; les autres chapitres avancent à vitesse égale. Le premier morceau part
// du début du chapitre (k[0] ou passe[0], coupe.js). Un morceau peut revenir en arrière (le coup revu plus lentement : l'image
// d'avant s'efface dans la nouvelle, coupe.js) ou sauter un passage où rien ne bouge. Marque r : les pièces vont pour de vrai
// environ 0,3 fois comme juste avant (sinon, pas de marque) ; contrôle : node scripts/check-rythme.mjs.
const RYTHMES = {
  roulements: [[0, 0.13, 1.7], [0.13, 0.47, 4.9], [0.47, 1, 6.2]],
  ecart: [[0, 0.4, 8.8], [0.4, 0.68, 5.8], [0.68, 0.715, 2.5, 'r'], [0.715, 0.74, 0.8], [0.74, 1, 6]],
  verrous: [[0, 0.15, 5.4], [0.15, 0.28, 3.5], [0.28, 0.5, 2.3], [0.5, 0.62, 1.2], [0.62, 0.7, 2.7, 'r'], [0.7, 0.88, 1.2], [0.88, 1, 0.9]],
  appui: [[0, 0.3, 3.6], [0.3, 0.6, 2.2], [0.6, 1, 1.4]],
  plein: [[0.964, 0.98, 3.1], [0.98, 0.9905, 5.2, 'r'], [0.9905, 0.9945, 2.3, 'r'], [0.9945, 1, 3.8]],
  leve: [[0, 0.005, 1.5], [0.005, 0.044, 5.7], [0.044, 0.0595, 5.4, 'r'], [0.0595, 0.066, 1.6]],
  casse: [[0.005, 0.024, 5.28, 'd'], [0.024, 0.056, 4.2, 'd'], [0.056, 0.0655, 4.68, 'r'], [0.0655, 0.0695, 1.8, 'r'], [0.0643, 0.0695, 5.28, 'v'], [0.0695, 0.1, 3.12]],
  accroche: [[0.278, 0.325, 2.4], [0.325, 0.34, 1.2], [0.34, 0.3585, 5.6, 'r'], [0.3525, 0.3562, 3, 'v'], [0.3562, 0.36, 3]], // (0,3585 : « clac ! » se lit avant qu'on revoie le coup)
  replie: [[0.36, 0.361, 2.6], [0.361, 0.3755, 1.5], [0.3755, 0.3965, 5, 'r'], [0.3965, 0.4195, 3.9]],
  arrive: [[0.8, 0.834, 3], [0.834, 0.852, 4.4, 'r'], [0.852, 0.86, 6.1]],
  pression: [[0.86, 0.8615, 0.6], [0.8615, 0.8835, 5.2], [0.8835, 0.8885, 3.8, 'r'], [0.8842, 0.8876, 5, 'v'], [0.8876, 0.9, 3.4]],
  verrouille: [[0.9, 0.9025, 2.7], [0.9025, 0.9055, 1], [0.9055, 0.9082, 3, 'r'], [0.9056, 0.9078, 4.5, 'v'], [0.9078, 0.9155, 1], [0.9155, 0.9549, 1]],
};
const TOUT_U = [0, 1];
/** Bornes d'un chapitre dans l'unité de ses moments : k, passe ou, sinon (et à la reprise du forage), u. */
export const bornes = (c) => c.k || (c.passe && c.id !== 'reprise' ? c.passe : TOUT_U);
/** Pose le rythme d'un chapitre (c.rythme : ses morceaux en u et en secondes ; c.d : sa durée). */
export function poserRythme(c) {
  const R = RYTHMES[c.id];
  if (!R) return;
  const [a, b] = bornes(c), u = (v) => (v - a) / (b - a);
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
  for (const q of c.rythme) if (q.u0 >= u) return q.t0; // (dans un passage sauté : à la suite)
  return D;
}
/** La phrase d'un résultat arrive RETARD s après son éclat, pas à la même image (l'œil devait choisir). */
export const RETARD = 0.7;
const ECLATS = new Set([COUPS.ferme, COUPS.casse, COUPS.accroche, COUPS.libre, COUPS.decolle, COUPS.dehors, COUPS.repart, COUPS.pousse, COUPS.toc, POSE.cede, COUPS.clac]);
/** Temps (s) où arrive la phrase du moment m (IDEES, coupe-pedago.js) dans le chapitre c, long de D : une seule fois, même si
 *  le temps revient en arrière pour revoir le coup. */
export function arriveePhrase(c, m, D) {
  const [a, b] = bornes(c);
  return tempsA(c, (m - a) / (b - a), D) + (ECLATS.has(m) ? RETARD : 0);
}
/** Moments des éclats de chaque étape, dans l'unité du chapitre (aussi : scripts/check-rythme.mjs). */
export const ECLATS_DE = {
  ensembles: [(T_RANGS + T_CLAC) / T_ENSEMBLES], eau: [GOUTTE.bute], ecart: [ECART_U[0] + SERRE * (ECART_U[1] - ECART_U[0])], verrous: BUTE_U, plein: [COUPS.ferme], leve: [COUPS.fond], casse: [COUPS.fond, COUPS.casse],
  accroche: [COUPS.accroche], replie: [COUPS.libre], remonte: [COUPS.decolle], surface: [COUPS.dehors, COUPS.repart], pompe: [COUPS.pousse], arrive: [COUPS.toc], pression: [POSE.cede], verrouille: [COUPS.clac], reprise: [COUPS.touche],
};
/** Secondes avant le prochain éclat de l'étape c (longue de D), au temps t (1e9 : plus aucun). */
export function avantEclat(c, t, D) {
  const [a, b] = bornes(c);
  let r = 1e9;
  for (const m of ECLATS_DE[c.id] || []) { const d = tempsA(c, (m - a) / (b - a), D) - t; if (d >= 0 && d < r) r = d; }
  return r;
}
/** Le temps est-il au ralenti, à marge près (s : la caméra s'approche un peu avant) ? */
export const presDuCoup = (c, t, avant = 0.5, apres = 0.3) => !!c.rythme?.some((q) => VITESSES[q.marque] && t >= q.t0 - avant && t <= q.t1 + apres);

// ------------------------------------------------------------------ « Revoir le coup » (bouton, touche R, barre orange)
export const AVANT_COUP = 0.5; // s avant le ralenti (valeur à l'œil)
/** Coups des étapes sans ralenti, dans l'unité du chapitre : « Revoir » les rejoue au ralenti (LENT : s de l'étape avant et
 *  après le coup, à l'œil). */
const SIMPLES = {
  ensembles: [(T_RANGS + T_CLAC) / T_ENSEMBLES], eau: [GOUTTE.bute], remonte: [COUPS.decolle], surface: [COUPS.dehors, COUPS.repart],
  pompe: [COUPS.pousse], reprise: [COUPS.touche],
}, LENT = [0.5, 0.7];
/** Débuts (s) des coups d'une étape longue de D : ses ralentis, ou juste avant ses coups quand elle n'en a pas. */
export function coupsDe(c, D) {
  if (c.rythme) return c.rythme.filter((q, i, l) => VITESSES[q.marque] && !VITESSES[l[i - 1]?.marque]).map((q) => q.t0); // (étape 10 : pas « Au même moment », 11 s avant la cassure)
  const [a, b] = bornes(c);
  return (SIMPLES[c.id] || []).map((m) => tempsA(c, (m - a) / (b - a), D) - LENT[0]);
}
/** Où reprendre dans l'étape c (longue de D), au temps t, pour revoir son coup : un peu avant le dernier commencé, ou avant le
 *  premier. Deux appuis de suite : le coup d'avant. Rend { t, lent : [de, à] à passer au ralenti (null : il est déjà dans le
 *  rythme) }, ou null : pas de coup dans cette étape. */
export function coupARevoir(c, D, t = 0) {
  const debuts = coupsDe(c, D), d = debuts.filter((x) => t > x + 1).at(-1) ?? debuts[0];
  return d == null ? null : { t: Math.max(0, d - AVANT_COUP), lent: c.rythme ? null : [d, d + LENT[0] + LENT[1]] };
}

// ------------------------------------------------------------------ éclats
/** Durée d'un éclat à l'écran (s ; valeur non validée, à l'œil), la même dans la séquence et en direct. */
export const DUREE_ECLAT = 0.95;
/** Éclats : un anneau et des rayons qui s'ouvrent autour du contact, face à la caméra, par-dessus les pièces (aide visuelle,
 *  comme les flèches). Un seul dessin par scène (instances). A.iA : centre (xyz), rayon (m) ; A.iB : avance (0 → 1), force
 *  (opacité), plus petit rayon à l'écran (demi-largeurs de flèche), part de ce rayon d'où part l'anneau (0,36 au moins ; plus
 *  grande quand il entoure deux contacts) ; il finit à 0,72. */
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
varying vec2 vP; varying vec3 vE;
void main() {
  vP = position.xy; vE = iB.xyw;
  vec4 c = modelViewMatrix * vec4(iA.xyz, 1.0);
  c.xy += position.xy * max(iA.w, iB.z * uW * -c.z / (projectionMatrix[1][1] * 0.5 * uEcran.y));
  gl_Position = projectionMatrix * c;
}`,
    fragmentShader: `varying vec2 vP; varying vec3 vE;
const float TAU = 6.2831853, N = 20.0;
void main() {
  float r = length(vP), a = atan(vP.y, vP.x), s = 1.0 - pow(1.0 - vE.x, 3.0); // vite, puis lentement
  float l = fwidth(r) * 1.2;
  float an = mix(vE.z, 0.72, s), ep = 0.022 * (1.0 - s) + 0.004;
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
