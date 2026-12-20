// Coupe du trou (coupe.js) : les tranches des pièces coupées par le plan de coupe (z = 0). Faces coupées des tubes
// simples (faceCoupee) et tranche des pièces du catalogue (matCatalogue) : acier coupé plus clair et moins brillant,
// hachures à 45° comme sur un dessin technique et trait de contour (encre) à leurs bords.
//
// Exporte ESP_HACHURES, PX_CSS (pixels du rendu par pixel CSS, posé à chaque image par coupe.js), E_TRANCHE, faceCoupee(m,
// hex, sens) et matCatalogue(base, plan, sens, angle, role) ; role : rôle de la pièce dans la coupe ('tete', 'overshot',
// 'couronne', 'alesoir', 'fixe', 'haut' ; coupe.js enCoupe), pas encore utilisé.
import * as THREE from 'three';

// Faces coupées des tubes et des tiges (plan z = 0 de chaque pièce) : acier coupé plus clair et moins brillant, et
// hachures à 45° comme sur un dessin technique, collées à la pièce (elles suivent ses mouvements) ; de loin, trop
// serrées pour se lire, elles s'effacent et la coupe reste unie.
export const ESP_HACHURES = 0.012; // m entre deux hachures, le long d'un bord (la paroi d'un tube extérieur en compte 4)
// Pixels du rendu par pixel CSS (posé à chaque image par la coupe) : le trait de contour et l'effacement des hachures se
// règlent en pixels de l'écran, pas du rendu. Sinon, rendue plus finement (téléphone), la coupe avait des traits deux fois
// plus minces et des hachures gardées deux fois plus serrées, qui se fondaient en gris clair (comme la vue « Tête »).
export const PX_CSS = { value: 1 };
/** Prépare la matière m : teinte de sa face coupée (hex) et sens des hachures (1 ou −1, alterne d'une pièce à l'autre). */
export function faceCoupee(m, hex, sens = 1) {
  m.userData.coupe = new THREE.Color(hex);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uCoupe = { value: m.userData.coupe };
    sh.uniforms.uPxCss = PX_CSS;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vCoupe;\nvarying vec2 vPlan;\nattribute vec2 aBord;\nvarying vec2 vBord;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vCoupe = step(0.9, normal.z) * step(abs(position.z), 1e-4);
  vPlan = position.xy * vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));
  vBord = aBord;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uCoupe;\nuniform float uPxCss;\nvarying float vCoupe;\nvarying vec2 vPlan;\nvarying vec2 vBord;')
      .replace('#include <map_fragment>', `#include <map_fragment>
  // trait de contour de la face coupée (comme l'encre d'un dessin technique) : ses bords (en travers : paroi intérieure
  // et extérieure ; en long : bouts de la pièce) s'assombrissent sur un pixel et demi (pixels CSS) ; il s'efface si la face
  // est trop mince à l'écran (de très loin), pour qu'elle ne devienne pas toute sombre
  vec2 wBord = max(fwidth(vBord), vec2(1e-6)) * uPxCss; // (variation par pixel CSS)
  vec2 pxBord = min(vBord, 1.0 - vBord) / wBord;
  float trait = (1.0 - smoothstep(0.5, 1.5, min(pxBord.x, pxBord.y))) * smoothstep(3.0, 6.0, 1.0 / wBord.x);
  if (vCoupe > 0.5) {
    float tH = (vPlan.x ${sens > 0 ? '+' : '-'} vPlan.y) * ${(1 / ESP_HACHURES).toFixed(3)};
    float wH = length(vec2(dFdx(tH), dFdy(tH))), fH = fract(tH), dH = min(fH, 1.0 - fH); // wH : hachures par pixel
    float ligne = (1.0 - smoothstep(0.16 - 0.7 * wH, 0.16 + 0.7 * wH, dH)) * (1.0 - smoothstep(0.17, 0.3, wH * uPxCss)); // (effacées : en hachures par pixel CSS)
    diffuseColor.rgb = uCoupe * (1.0 - 0.55 * ligne) * (1.0 - 0.55 * trait);
  }`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
  if (vCoupe > 0.5) { metalnessFactor *= 0.3; roughnessFactor = max(roughnessFactor, 0.6); }`);
  };
  m.customProgramCacheKey = () => `coupe-acier-${sens}-bord`;
  return m;
}

// Trait de contour de la tranche des pièces du catalogue (encre de dessin technique, comme les faces coupées des tubes) :
// épaisseur de paroi de référence (m, diamètres agrandis) pour l'effacer de loin : sous 3 à 6 pixels CSS à l'écran, une
// tranche de cette épaisseur deviendrait toute sombre (le tube intérieur simple a 17 mm ; valeur non validée, à l'œil)
export const E_TRANCHE = 0.02;
/** Matière d'une pièce du catalogue (tête du tube intérieur, overshot) dans la coupe : copie propre à chaque pièce
 *  (elle reçoit seule le trait orange quand elle bouge), coupée par le plan (moitié arrière gardée). La tranche (faces
 *  intérieures vues par la coupe) est peinte comme les faces coupées des tubes (faceCoupee) : acier plus clair et moins
 *  brillant, éclairé comme le plan de coupe, hachures à 45° collées à la pièce, qui s'effacent de loin, et trait de
 *  contour à ses bords. angle : rotation du groupe du trou (les hachures suivent son axe). */
export function matCatalogue(base, plan, sens = 1, angle = 0, role = null) {
  const m = base.clone();
  m.userData.catalogue = true; // vraie couleur gardée : pas de teinte de présentation ni de remplissage orange
  m.side = THREE.DoubleSide;
  m.clippingPlanes = [plan];
  m.clipShadows = true;
  if (!base.isMeshStandardMaterial) return m;
  const ca = Math.cos(-angle).toFixed(5), sa = Math.sin(-angle).toFixed(5), cle = base.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    base.onBeforeCompile(sh, r); // relief de surface du catalogue
    sh.uniforms.uPxCss = PX_CSS;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMondeCoupe;\nvarying vec2 vOrigCoupe;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vMondeCoupe = (modelMatrix * vec4(transformed, 1.0)).xyz;
  vOrigCoupe = modelMatrix[3].xy;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uPxCss;\nvarying vec3 vMondeCoupe;\nvarying vec2 vOrigCoupe;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  // tranche : point du plan de coupe (z = 0) vu à travers ce pixel, dans le repère du trou, depuis l'origine de la pièce
  vec3 rCoupe = vMondeCoupe - cameraPosition;
  vec2 pCoupe = cameraPosition.xy + rCoupe.xy * (-cameraPosition.z / (abs(rCoupe.z) > 1e-6 ? rCoupe.z : -1e-6)) - vOrigCoupe;
  pCoupe = vec2(${ca} * pCoupe.x - ${sa} * pCoupe.y, ${sa} * pCoupe.x + ${ca} * pCoupe.y);
  float tH = (pCoupe.x ${sens > 0 ? '+' : '-'} pCoupe.y) * ${(1 / ESP_HACHURES).toFixed(3)};
  float wH = fwidth(tH), fH = fract(tH), dH = min(fH, 1.0 - fH);
  float ligne = (1.0 - smoothstep(0.12 - wH, 0.12 + wH, dH)) * (1.0 - smoothstep(0.1, 0.22, wH * uPxCss)); // (effacées : en hachures par pixel CSS)
  // trait de contour de la tranche (encre) : là où la surface de la pièce traverse un plan de coupe (bords de la tranche),
  // sur un pixel et demi (CSS) de part et d'autre : la distance au plan, divisée par sa variation d'un pixel à l'autre,
  // donne la distance au bord en pixels. Plans de coupe : celui du trou, et ceux qui rognent le overshot à l'alésage (vue
  // éclatée : plan reculé à 100 m, plus de trait). Il s'efface de loin (tranche trop mince à l'écran), comme celui des tubes.
  float encre = 0.0;
  #if NUM_CLIPPING_PLANES > 0
    float pxPlan = 1e4;
    for (int i = 0; i < UNION_CLIPPING_PLANES; i++) {
      float dPlan = clippingPlanes[i].w - dot(vClipPosition, clippingPlanes[i].xyz); // m, ≥ 0 du côté gardé
      pxPlan = min(pxPlan, dPlan / max(fwidth(dPlan) * uPxCss, 1e-7));
    }
    float mPx = max(length(dFdx(pCoupe)), length(dFdy(pCoupe))) * uPxCss; // m du plan de coupe par pixel CSS
    encre = (1.0 - smoothstep(0.5, 1.5, pxPlan)) * smoothstep(3.0, 6.0, ${E_TRANCHE.toFixed(4)} / max(mPx, 1e-7));
  #endif
  if (!gl_FrontFacing) {
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), 0.12) * (1.0 - 0.5 * ligne); // vraie teinte de la pièce, à peine éclaircie : les pièces se distinguent
    normal = normalize((viewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz);
    metalnessFactor *= 0.3; roughnessFactor = max(roughnessFactor, 0.6);
    #ifdef USE_CLEARCOAT
      clearcoatNormal = normal;
    #endif
  }
  diffuseColor.rgb *= 1.0 - 0.55 * encre;`)
      .replace('radiance *= uSurfEnv;', 'radiance *= gl_FrontFacing ? uSurfEnv : 1.0;'); // tranche : reflets du studio sans gain
  };
  m.customProgramCacheKey = () => `${cle}-coupe-trou-${sens}-encre`;
  return m;
}
