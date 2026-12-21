// Coupe du trou (coupe.js) : les tranches des pièces coupées par le plan de coupe (z = 0). Faces coupées des tubes
// simples (faceCoupee) et tranche des pièces du catalogue (matCatalogue) : acier coupé plus clair et moins brillant,
// hachures à 45° comme sur un dessin technique et trait de contour (encre) à leurs bords.
//
// Exporte ESP_HACHURES, PX_CSS (pixels du rendu par pixel CSS, posé à chaque image par coupe.js), E_TRANCHE, faceCoupee(m,
// hex, sens) et matCatalogue(base, plan, sens, angle, role) ; role : rôle de la pièce dans la coupe ('tete', 'overshot',
// 'couronne', 'alesoir', 'fixe', 'haut' ; coupe.js enCoupe), pas encore utilisé. La tranche d'une pièce sombre est
// éclaircie davantage, avec hachures et trait clairs ; les surfaces non coupées gardent leur vraie couleur.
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
// Tranche des pièces sombres (valeurs non validées, à l'œil sur les captures) : noirceur mesurée sur la teinte de la
// surface en racine (≈ comme l'œil) ; sous TR_SOMBRE, pièce sombre (oxyde noir 0x2c2e33 ≈ 0,16 ; charbon 0x3c3f44 ≈ 0,21 ;
// acier sombre 0x4f545a ≈ 0,28) ; au-dessus de TR_CLAIR, pièce claire (acier 0xb9bdc2 ≈ 0,70, jaune ≈ 0,73), éclaircie de
// 0,12 comme avant. Pièce sombre : teinte à l'œil portée à LEVE_SOMBRE + PENTE_SOMBRE × teinte (oxyde noir ≈ 0,39,
// charbon ≈ 0,48, acier sombre ≈ 0,59 : l'écart entre deux pièces sombres est agrandi ; le catalogue, lui, mélange ses
// coupes à 0,45 de blanc), hachures et trait de contour clairs (part de blanc).
const TR_SOMBRE = 0.36, TR_CLAIR = 0.62, LEVE_SOMBRE = 0.14, PENTE_SOMBRE = 1.6, HACH_CLAIRES = 0.4, ENCRE_CLAIRE = 0.5;
// Scintillement des tranches (François, 2026-12-20 : « beaucoup de flicker » en zoomant dans la tête) : la tranche d'une
// pièce du catalogue est sa surface intérieure, vue par la coupe. Là où deux pièces se touchent (un axe dans son
// alésage, un verrou contre sa fente), la tranche de l'une et la surface ou la tranche de l'autre sont à la même
// profondeur : l'écran prenait l'une ou l'autre d'un pixel à l'autre, et ça changeait dès que la caméra bougeait. La
// tranche est donc tirée vers la caméra de TIRE_TRANCHE (m, diamètres agrandis ; × la distance au-delà de 1 m, où la
// profondeur est moins fine) : elle passe toujours devant la surface qu'elle touche. Chaque matière a son rang
// (TIRE_RANG de plus, 12 rangs) : de deux tranches au même endroit, c'est toujours la même qui gagne.
const TIRE_TRANCHE = 0.0003, TIRE_RANG = 0.00005;
let rangTranche = 0;
/** Matière d'une pièce du catalogue (tête du tube intérieur, overshot) dans la coupe : copie propre à chaque pièce
 *  (elle reçoit seule le trait orange quand elle bouge), coupée par le plan (moitié arrière gardée). La tranche (faces
 *  intérieures vues par la coupe) est peinte comme les faces coupées des tubes (faceCoupee) : acier plus clair et moins
 *  brillant, éclairé comme le plan de coupe, hachures à 45° collées à la pièce, qui s'effacent de loin, et trait de
 *  contour à ses bords. angle : rotation du groupe du trou (les hachures suivent son axe). */
export function matCatalogue(base, plan, sens = 1, angle = 0, role = null) {
  const m = base.clone();
  const tire = { value: TIRE_TRANCHE + TIRE_RANG * (rangTranche++ % 12) };
  m.userData.catalogue = true; // vraie couleur gardée : pas de teinte de présentation ni de remplissage orange
  m.side = THREE.DoubleSide;
  m.clippingPlanes = [plan];
  m.clipShadows = true;
  if (!base.isMeshStandardMaterial) return m;
  const ca = Math.cos(-angle).toFixed(5), sa = Math.sin(-angle).toFixed(5), cle = base.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    base.onBeforeCompile(sh, r); // relief de surface du catalogue
    sh.uniforms.uPxCss = PX_CSS;
    sh.uniforms.uTire = tire;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMondeCoupe;\nvarying vec2 vOrigCoupe;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vMondeCoupe = (modelMatrix * vec4(transformed, 1.0)).xyz;
  vOrigCoupe = modelMatrix[3].xy;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uPxCss;\nuniform float uTire;\nuniform mat4 projectionMatrix;\nvarying vec3 vMondeCoupe;\nvarying vec2 vOrigCoupe;')
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
  // tranche tirée un peu vers la caméra (voir TIRE_TRANCHE) : sa profondeur est recalculée à cette distance ; les
  // surfaces non coupées gardent la leur
  float zTire = max(vViewPosition.z - uTire * max(1.0, vViewPosition.z), 1e-4);
  gl_FragDepth = gl_FrontFacing ? gl_FragCoord.z
    : clamp(0.5 + 0.5 * (projectionMatrix[3][2] - projectionMatrix[2][2] * zTire) / zTire, 0.0, 1.0);`)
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
  // donne la distance au bord en pixels. Plans de coupe : celui du trou, et ceux qui rognent l'overshot à l'alésage (vue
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
  // noirceur de la pièce (teinte de sa surface, en racine : à peu près comme l'œil) : 0 pour une pièce sombre (oxyde noir,
  // charbon, acier sombre : arrache-carotte, boîtier, matrice de la couronne, alésoir), 1 pour une pièce claire
  vec3 cOeil = sqrt(max(diffuseColor.rgb, vec3(0.0)));
  float clair = smoothstep(${TR_SOMBRE.toFixed(3)}, ${TR_CLAIR.toFixed(3)}, dot(cOeil, vec3(0.2126, 0.7152, 0.0722)));
  if (!gl_FrontFacing) {
    // tranche : pièce claire, sa vraie teinte à peine éclaircie (0,12, comme avant) ; pièce sombre, relevée à l'œil et
    // contrastée (pente > 1) : éclaircie sans écraser ce qui la sépare de ses voisines (l'oxyde noir de l'arrache-carotte
    // reste nettement plus sombre que l'acier sombre de son boîtier et de l'alésoir, le charbon de la matrice entre les deux)
    vec3 tClaire = mix(diffuseColor.rgb, vec3(1.0), 0.12);
    vec3 tSombre = min(${LEVE_SOMBRE.toFixed(3)} + ${PENTE_SOMBRE.toFixed(3)} * cOeil, vec3(1.0)); tSombre *= tSombre;
    diffuseColor.rgb = mix(tSombre, tClaire, clair);
    // hachures : sombres sur une tranche claire, claires sur une tranche sombre
    diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.5 * ligne), mix(diffuseColor.rgb, vec3(1.0), ${HACH_CLAIRES.toFixed(3)} * ligne), 1.0 - clair);
    normal = normalize((viewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz);
    metalnessFactor *= 0.3; roughnessFactor = max(roughnessFactor, 0.6);
    #ifdef USE_CLEARCOAT
      clearcoatNormal = normal;
    #endif
  }
  // trait de contour : encre sombre autour d'une pièce claire, claire autour d'une pièce sombre (sans reflet métallique,
  // pour qu'elle reste claire sous le dôme sombre du studio)
  diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.55 * encre), mix(diffuseColor.rgb, vec3(1.0), ${ENCRE_CLAIRE.toFixed(3)} * encre), 1.0 - clair);
  metalnessFactor *= 1.0 - encre * (1.0 - clair);`)
      .replace('radiance *= uSurfEnv;', 'radiance *= gl_FrontFacing ? uSurfEnv : 1.0;') // tranche : reflets du studio sans gain
      // tranche sans ombre portée : la carte d'ombre du soleil y était lue au fond de la pièce (sa surface intérieure),
      // pas dans le plan de coupe ; elle y dessinait des raies qui bougeaient avec la caméra (l'autre moitié du
      // scintillement). La tranche reste unie, comme en qualité basse.
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replaceAll('receiveShadow', '( receiveShadow && gl_FrontFacing )'));
  };
  m.customProgramCacheKey = () => `${cle}-coupe-trou-${sens}-encre-noirceur-tire-sans-ombre`;
  return m;
}
