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

/**
 * Ajoute le liseré au programme de la matière m (Standard, Physical ou Lambert), par-dessus le onBeforeCompile qu'elle a
 * déjà (faces coupées hachurées de coupe.js, relief et capuchon de coupe du catalogue) : on le compose, on ne le
 * remplace pas. Force du liseré : m.userData.lisere.value (0 : rien ; force : valeur de départ). Rend m.
 */
export function lisereBouge(m, force = 0) {
  if (m.userData.lisere) return m;
  const avant = m.onBeforeCompile, cle = m.customProgramCacheKey;
  const propre = avant !== PROTO.onBeforeCompile;
  m.userData.lisere = { value: force };
  m.onBeforeCompile = function (sh, r) {
    if (propre) avant.call(this, sh, r);
    sh.uniforms.uLisere = m.userData.lisere;
    sh.uniforms.uLisereC = { value: C_LISERE };
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uLisere;\nuniform vec3 uLisereC;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  if (uLisere > 0.0 && gl_FrontFacing) { // pas sur la tranche des pièces coupées : elle garde sa couleur
    float rase = 1.0 - abs(dot(nonPerturbedNormal, normalize(vViewPosition)));
    totalEmissiveRadiance += uLisereC * uLisere * pow(clamp(rase, 0.0, 1.0), ${PUISSANCE.toFixed(2)});
  }`);
  };
  // clé du programme : celle du programme d'avant (programmes différents, clés différentes), plus le liseré
  const base = !propre ? '' : cle !== PROTO.customProgramCacheKey ? cle.call(m) : avant.toString();
  m.customProgramCacheKey = () => `${base}|lisere`;
  m.needsUpdate = true;
  return m;
}
