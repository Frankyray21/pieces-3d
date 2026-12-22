// Pièce qui bouge (coupe du trou et vue « Tête ») : au lieu de noyer la pièce dans l'orange (émissif fort : quand tout
// bouge, tout l'écran devenait orange et on ne voyait plus les matières), un liseré orange sur ses bords (reflet rasant,
// effet fresnel : là où la surface fuit le regard, au bord des tubes et des alésages) et un remplissage faible. Les noms
// orange disent toujours quelle pièce bouge.
import * as THREE from 'three';

export const BOUGE = 0xff8a00; // orange des pièces qui bougent (même teinte que la sélection du catalogue)
export const REMPLI_BOUGE = 0.12; // émissif orange de la pièce entière (valeur non validée, réglée à l'œil)
// vue « Tête » et pièces du catalogue : pas de remplissage, le liseré seul ; les pièces gardent leur vraie couleur (demande
// de François, 2026-12-17 : « Utilise les vrai couleur des pièces de backend » ; même 0,04 rendait l'oxyde noir brun)
export const REMPLI_BOUGE_TETE = 0;
export const LISERE_BOUGE = 1.6; // force du liseré au bord (valeur non validée, réglée à l'œil)
const PUISSANCE = 3.5; // finesse du liseré : plus grand, plus mince (valeur non validée)
const C_LISERE = new THREE.Color(BOUGE);
const PROTO = THREE.Material.prototype;

// Vue « Tête » (règle de François : seule la pièce qui bouge, ou dont on parle, est soulignée ; les autres gardent leur
// vraie couleur) : un trait fin au bord apparent de la pièce, de largeur constante à l'écran, sans remplissage. Le reflet rasant
// (ci-dessus) allumait aussi les cônes et les chanfreins vus de biais (la lance, le bout du piston) et les alésages des
// tubes coupés : quand tout bougeait, la vue était orange. Le trait suit l'endroit où la surface passe derrière la pièce
// (normale perpendiculaire au regard) : là, l'angle change très vite d'un pixel à l'autre ; ailleurs (faces planes,
// cônes vus de face), il ne change presque pas et rien ne s'allume.
export const LISERE_TRAIT = 1.8; // force du trait (valeur non validée, réglée à l'œil)
// teinte du trait avant le rendu des tons (ACES) : plus rouge que BOUGE, pour qu'à l'écran il ait l'orange des noms
// (#ff8a00) ; BOUGE tel quel y devenait jaune ambré (valeur non validée, réglée à l'œil)
const C_TRAIT = new THREE.Color().setRGB(1, 0.13, 0, THREE.LinearSRGBColorSpace);
/** Largeur du trait, en pixels du rendu : posée par la vue (TRAIT_PX × rapport de pixels du rendu). */
export const LARGEUR_TRAIT = { value: 2 };
/** Largeur du trait voulue à l'écran, en pixels CSS (valeur non validée, réglée à l'œil). */
export const TRAIT_PX = 3;

/**
 * Géométrie pour le trait aux arêtes vives (pièces à faces planes de la vue « Tête » : verrous, cliquets, profils
 * extrudés, sans bord courbe où le trait se poserait) : triangles séparés ; pour chaque sommet, son coin du triangle
 * (aCoin : 1,0,0 / 0,1,0 / 0,0,1) et, pour tout le triangle, quels côtés sont des arêtes vives (aVive : côté opposé au
 * coin 0, 1, 2 ; 1 : entre deux faces à plus de 35°, ou au bord d'une surface ouverte). Faite une fois par géométrie ;
 * les autres matières l'ignorent.
 */
const geoAretes = new WeakMap(); // géométrie d'origine → sa copie ; copie → elle-même (pas recopiée au soulignement suivant)
export function geometrieAretes(g) {
  if (geoAretes.has(g)) return geoAretes.get(g);
  if (g.attributes.aCoin) { geoAretes.set(g, g); return g; } // déjà une copie avec les arêtes
  const out = g.index ? g.toNonIndexed() : g.clone();
  const p = out.attributes.position, nT = Math.floor(p.count / 3);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const normales = [];
  for (let t = 0; t < nT; t++) {
    a.fromBufferAttribute(p, 3 * t); b.fromBufferAttribute(p, 3 * t + 1); c.fromBufferAttribute(p, 3 * t + 2);
    const n = new THREE.Vector3().subVectors(c, b).cross(new THREE.Vector3().subVectors(a, b));
    normales.push(n.lengthSq() > 1e-30 ? n.normalize() : null);
  }
  const cle = (i) => `${p.getX(i).toFixed(5)},${p.getY(i).toFixed(5)},${p.getZ(i).toFixed(5)}`;
  const cotes = new Map(); // côté (deux sommets, sans ordre) → [[triangle, coin opposé]…]
  for (let t = 0; t < nT; t++) {
    for (let j = 0; j < 3; j++) {
      const u = cle(3 * t + ((j + 1) % 3)), v = cle(3 * t + ((j + 2) % 3));
      const k = u < v ? `${u}|${v}` : `${v}|${u}`;
      if (!cotes.has(k)) cotes.set(k, []);
      cotes.get(k).push([t, j]);
    }
  }
  const vive = new Float32Array(nT * 3);
  const COS = Math.cos(THREE.MathUtils.degToRad(35));
  for (const L of cotes.values()) {
    let v = L.length === 1;
    for (let i = 0; i < L.length && !v; i++) for (let k = i + 1; k < L.length && !v; k++) {
      const n1 = normales[L[i][0]], n2 = normales[L[k][0]];
      if (n1 && n2 && Math.abs(n1.dot(n2)) < COS) v = true; // (abs : deux triangles du même plan, l'un tourné à l'envers, ne font pas une arête : ils couvraient les cliquets d'un éventail de traits)
    }
    if (v) for (const [t, j] of L) vive[3 * t + j] = 1;
  }
  const coin = new Float32Array(nT * 9), viveV = new Float32Array(nT * 9);
  for (let t = 0; t < nT; t++) for (let k = 0; k < 3; k++) {
    coin[9 * t + 3 * k + k] = 1;
    for (let j = 0; j < 3; j++) viveV[9 * t + 3 * k + j] = vive[3 * t + j];
  }
  out.setAttribute('aCoin', new THREE.BufferAttribute(coin, 3));
  out.setAttribute('aVive', new THREE.BufferAttribute(viveV, 3));
  geoAretes.set(g, out);
  geoAretes.set(out, out);
  return out;
}

/**
 * Ajoute le liseré au programme de la matière m (Standard, Physical ou Lambert), par-dessus le onBeforeCompile qu'elle a
 * déjà (faces coupées hachurées de coupe.js, relief et capuchon de coupe du catalogue) : on le compose, on ne le
 * remplace pas. Force du liseré : m.userData.lisere.value (0 : rien ; force : valeur de départ). trait : trait fin de
 * largeur constante à l'écran (LARGEUR_TRAIT, vue « Tête ») au lieu du reflet rasant. Rend m.
 */
export function lisereBouge(m, force = 0, { trait = false, aretes = false } = {}) {
  if (m.userData.lisere) return m;
  const avant = m.onBeforeCompile, cle = m.customProgramCacheKey;
  const propre = avant !== PROTO.onBeforeCompile;
  m.userData.lisere = { value: force };
  const bord = trait
    // d : 0 au bord apparent ; fwidth(d) : sa variation d'un pixel à l'autre (grande au bord d'une surface courbe,
    // presque nulle sur une face plane). Près du bord d'un cylindre, d ≈ √(2s/R) à s pixels du bord : d < 2·fwidth(d)·L
    // jusqu'à s ≈ L pixels, quel que soit le rayon R. Trait plein sur L/2, qui s'efface jusqu'à L ; sur une pièce fine à
    // l'écran (fil du ressort : moins de 4 largeurs de trait), il s'efface : il la couvrait, le ressort vert devenait une
    // échelle orange. Pièces à faces planes (verrous, cliquets : profils extrudés, aretes) : rien ne varie sur une face ;
    // leurs côtés, vus presque de profil (d < 0,03, puis jusqu'à 0,1), font le trait (pas sur les pièces rondes : les faces
    // du bout, vues de profil, y faisaient des dents). Sous le trait, la pièce s'assombrit (couleur et reflets du métal,
    // calculés après) : le trait reste orange franc sur l'acier clair comme sur l'oxyde noir.
    ? `float dBord = abs(dot(nonPerturbedNormal, normalize(vViewPosition)));
    float wBord = 2.0 * fwidth(dBord) * uLisereL;
    float aBord = (1.0 - smoothstep(0.5 * wBord, wBord + 0.001, dBord)) * (1.0 - smoothstep(0.9, 1.8, wBord));
    ${aretes ? `aBord = max(aBord, 1.0 - smoothstep(0.03, 0.1, dBord));
    // arêtes vives (geometrieAretes) : distance au côté j en largeurs de trait ≈ coin j / (variation par pixel) ;
    // les deux faces de l'arête en font chacune la moitié
    vec3 dVive = vCoin / max(fwidth(vCoin) * uLisereL, vec3(1e-5));
    aBord = max(aBord, max(vVive.x * (1.0 - smoothstep(0.25, 0.5, dVive.x)), max(vVive.y * (1.0 - smoothstep(0.25, 0.5, dVive.y)), vVive.z * (1.0 - smoothstep(0.25, 0.5, dVive.z)))));` : ''}
    diffuseColor.rgb *= 1.0 - 0.85 * aBord;
    totalEmissiveRadiance += uLisereC * uLisere * aBord;`
    : `float rase = 1.0 - abs(dot(nonPerturbedNormal, normalize(vViewPosition)));
    totalEmissiveRadiance += uLisereC * uLisere * pow(clamp(rase, 0.0, 1.0), ${PUISSANCE.toFixed(2)});`;
  m.onBeforeCompile = function (sh, r) {
    if (propre) avant.call(this, sh, r);
    sh.uniforms.uLisere = m.userData.lisere;
    sh.uniforms.uLisereC = { value: trait ? C_TRAIT : C_LISERE };
    if (trait) sh.uniforms.uLisereL = LARGEUR_TRAIT;
    if (aretes) {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 aCoin;\nattribute vec3 aVive;\nvarying vec3 vCoin;\nvarying vec3 vVive;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCoin = aCoin;\nvVive = aVive;');
    }
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uLisere;\nuniform vec3 uLisereC;${trait ? '\nuniform float uLisereL;' : ''}${aretes ? '\nvarying vec3 vCoin;\nvarying vec3 vVive;' : ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  if (uLisere > 0.0 && gl_FrontFacing) { // pas sur la tranche des pièces coupées : elle garde sa couleur
    ${bord}
  }`);
  };
  // clé du programme : celle du programme d'avant (programmes différents, clés différentes), plus le liseré
  const base = !propre ? '' : cle !== PROTO.customProgramCacheKey ? cle.call(m) : avant.toString();
  m.customProgramCacheKey = () => `${base}|lisere${trait ? '-trait' : ''}${aretes ? '-aretes' : ''}`;
  m.needsUpdate = true;
  return m;
}
