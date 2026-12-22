// Coupe du trou (coupe.js) : les tranches des pièces coupées par le plan de coupe (z = 0). Faces coupées des tubes
// simples (faceCoupee) et tranche des pièces du catalogue (matCatalogue) : acier coupé plus clair et moins brillant,
// hachures fines comme sur un dessin technique et trait de contour (encre) à leurs bords ; contour net de la section des
// pièces du bas du carottier (creerContours).
//
// Exporte ESP_HACHURES, PX_CSS (pixels du rendu par pixel CSS, posé à chaque image par coupe.js), E_TRANCHE,
// faceCoupee(m, hex, sens), matCatalogue(base, plan, sens, angle, role, part), GABARIT_BAS et creerContours().
// role : rôle de la pièce dans la coupe ('tete', 'overshot', 'couronne', 'alesoir', 'fixe', 'haut' ; coupe.js enCoupe),
// part : son numéro dans son ensemble (fixe : 0 boîtier d'arrache-carotte, 1 arrache-carotte, 2 arrêtoir ; alésoir :
// 0 alésoir, puis le stabilisateur). Les pièces du bas du carottier ont chacune leur teinte de tranche, leur sens et leur
// pas de hachures (TRANCHES) ; les autres gardent la teinte de leur surface, éclaircie. Les surfaces non coupées gardent
// leur vraie couleur (celle du catalogue).
import * as THREE from 'three';
import { GLSL_USINE } from '../viewer/materials.js';

// Hachures des faces coupées : de près comme de loin, des traits fins à 45° À L'ÉCRAN (axes de la caméra), d'un pas
// régulier à l'écran. Pas de base ESP_HACHURES (m de la coupe, diamètres et longueurs agrandis compris : les hachures
// sont calculées sur le point du plan de coupe vu à travers chaque pixel, dans le repère du monde, donc après tous les
// agrandissements) ; de près, quand ce pas dépasse PAS_PX pixels CSS, des hachures deux fois plus serrées s'y ajoutent
// en fondu (puis quatre fois, etc.) : l'écart à l'écran reste entre PAS_PX et 2 × PAS_PX, collé à la pièce (les
// hachures suivent ses mouvements). De loin, sous FONDU_PX pixels, elles s'effacent et la coupe reste unie.
export const ESP_HACHURES = 0.012; // m entre deux hachures (la paroi d'un tube extérieur en compte 4)
const PAS_USINE = 0.0025; // m : pas des traits d'outil sur l'acier coupé (vue « Transparence » ; à l'œil)
const PAS_PX = 7, FONDU_PX = [2, 3.5], LARGEUR_HACH = 1; // pixels CSS (valeurs non validées, à l'œil sur les captures)
// Pixels du rendu par pixel CSS (posé à chaque image par la coupe) : le trait de contour et les hachures se règlent en
// pixels de l'écran, pas du rendu. Sinon, rendue plus finement (téléphone), la coupe avait des traits deux fois plus
// minces et des hachures gardées deux fois plus serrées, qui se fondaient en gris clair (comme la vue « Tête »).
export const PX_CSS = { value: 1 };
// Vue « Transparence » (coupe-verre.js) : 1, les parois gardent leur vrai acier, sans hachures, sans teinte propre et
// presque sans trait ; 0, coupe comme un dessin technique. (Uniforme commun : pas de recompilation en route.)
export const VERRE = { value: 1 };

// Fonction GLSL commune : force du trait de hachure (0 à 1) au point q du plan de coupe (m, axes de l'écran : droite,
// haut ; depuis l'origine de la pièce), pour un sens (±1) et un pas de base (m). mPx : m du plan par pixel CSS.
const GLSL_HACHURES = `${GLSL_USINE}
float hachuresCoupe(vec2 q, float sens, float pas, float pxCss) {
  float d = (q.x + sens * q.y) * 0.70711; // m, en travers des hachures
  float mPx = max(fwidth(d) * 1.41421, 1e-7) * pxCss; // m par pixel CSS (le long des axes de l'écran)
  float L = log2(${PAS_PX.toFixed(1)} * mPx / pas);
  float k = min(ceil(L), 0.0); // de près (L < 0) : pas divisé par 2 autant qu'il faut
  float A = pas * exp2(k), wB = clamp(k - L, 0.0, 1.0); // pas affiché (entre PAS_PX et 2 PAS_PX), poids du pas moitié
  float tA = d / A, pxA = A / mPx; // en hachures ; pixels CSS entre deux hachures
  float dA = min(fract(tA), 1.0 - fract(tA)) * pxA, dB = min(fract(2.0 * tA), 1.0 - fract(2.0 * tA)) * 0.5 * pxA;
  float lA = 1.0 - smoothstep(${(LARGEUR_HACH / 2 - 0.5).toFixed(2)}, ${(LARGEUR_HACH / 2 + 0.5).toFixed(2)}, dA);
  float lB = (1.0 - smoothstep(${(LARGEUR_HACH / 2 - 0.5).toFixed(2)}, ${(LARGEUR_HACH / 2 + 0.5).toFixed(2)}, dB)) * wB;
  // de loin : le pas de base sous FONDU_PX pixels, elles s'effacent
  return max(lA, lB) * smoothstep(${FONDU_PX[0].toFixed(1)}, ${FONDU_PX[1].toFixed(1)}, pas / mPx);
}
// axes de l'écran (droite, haut) dans le repère du monde : rangées de la matrice de vue
vec2 axesEcran(vec3 p) { return vec2(dot(p, vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0])), dot(p, vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]))); }
`;
// force des hachures (part assombrie sur une tranche claire, part de blanc sur une tranche sombre) : discrètes, elles ne
// dominent jamais la pièce (valeurs non validées, à l'œil)
const HACH_SOMBRES = 0.3, HACH_CLAIRES = 0.22;

/** Prépare la matière m : teinte de sa face coupée (hex) et sens des hachures (1 ou −1, alterne d'une pièce à l'autre). */
export function faceCoupee(m, hex, sens = 1) {
  m.userData.coupe = new THREE.Color(hex);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uCoupe = { value: m.userData.coupe };
    sh.uniforms.uPxCss = PX_CSS;
    sh.uniforms.uVerre = VERRE;
    sh.uniforms.uSensH = { value: sens > 0 ? 1 : -1 }; // (uniforme : même programme pour les deux sens)
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vCoupe;\nvarying vec3 vMondeF;\nvarying vec3 vOrigF;\nattribute vec2 aBord;\nvarying vec2 vBord;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vCoupe = step(0.9, normal.z) * step(abs(position.z), 1e-4);
  vMondeF = (modelMatrix * vec4(transformed, 1.0)).xyz; vOrigF = modelMatrix[3].xyz;
  vBord = aBord;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform vec3 uCoupe;\nuniform float uVerre;\nuniform float uPxCss;\nuniform float uSensH;\nvarying float vCoupe;\nvarying vec3 vMondeF;\nvarying vec3 vOrigF;\nvarying vec2 vBord;\n${GLSL_HACHURES}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
  // trait de contour de la face coupée (comme l'encre d'un dessin technique) : ses bords (en travers : paroi intérieure
  // et extérieure ; en long : bouts de la pièce) s'assombrissent sur un pixel et demi (pixels CSS) ; il s'efface si la face
  // est trop mince à l'écran (de très loin), pour qu'elle ne devienne pas toute sombre
  vec2 wBord = max(fwidth(vBord), vec2(1e-6)) * uPxCss; // (variation par pixel CSS)
  vec2 pxBord = min(vBord, 1.0 - vBord) / wBord;
  float trait = (1.0 - smoothstep(0.5, 1.5, min(pxBord.x, pxBord.y))) * smoothstep(3.0, 6.0, 1.0 / wBord.x);
  if (vCoupe > 0.5) {
    // hachures fines à 45° à l'écran, sur le point de la face (repère du monde, depuis l'origine de la pièce)
    float ligne = hachuresCoupe(axesEcran(vMondeF - vOrigF), uSensH, ${ESP_HACHURES.toFixed(4)}, uPxCss);
    diffuseColor.rgb = uCoupe * (1.0 - ${HACH_SOMBRES.toFixed(2)} * ligne * (1.0 - uVerre)) * mix(1.0, usineAcier(vMondeF.xy - vOrigF.xy, ${PAS_USINE.toFixed(4)}), uVerre) * (1.0 - 0.6 * trait * (1.0 - 0.5 * uVerre));
  }`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
  if (vCoupe > 0.5) { metalnessFactor *= mix(0.3, 0.8, uVerre); roughnessFactor = max(roughnessFactor, mix(0.6, 0.42, uVerre)); }`);
  };
  m.customProgramCacheKey = () => 'coupe-acier-bord-h2-v';
  return m;
}

// Trait de contour de la tranche des pièces du catalogue (encre de dessin technique, comme les faces coupées des tubes) :
// épaisseur de paroi de référence (m, diamètres agrandis) pour l'effacer de loin : sous 3 à 6 pixels CSS à l'écran, une
// tranche de cette épaisseur deviendrait toute sombre (le tube intérieur simple a 17 mm ; valeur non validée, à l'œil)
export const E_TRANCHE = 0.02;
// Tranche des pièces sombres sans teinte propre (valeurs non validées, à l'œil sur les captures) : noirceur mesurée sur la
// teinte de la surface en racine (≈ comme l'œil) ; sous TR_SOMBRE, pièce sombre (oxyde noir 0x2c2e33 ≈ 0,16 ; charbon
// 0x3c3f44 ≈ 0,21 ; acier sombre 0x4f545a ≈ 0,28) ; au-dessus de TR_CLAIR, pièce claire (acier 0xb9bdc2 ≈ 0,70, jaune
// ≈ 0,73), éclaircie de 0,12 comme avant. Pièce sombre : teinte à l'œil portée à LEVE_SOMBRE + PENTE_SOMBRE × teinte.
const TR_SOMBRE = 0.36, TR_CLAIR = 0.62, LEVE_SOMBRE = 0.14, PENTE_SOMBRE = 1.6, ENCRE_CLAIRE = 0.5;
// Teintes de tranche des pièces du bas du carottier (valeurs non validées, choisies à l'œil sur les captures) : chaque
// pièce se détache de ses voisines (tube extérieur gris clair 0xaeb1b3 et tube intérieur 0xc9cbcd des tubes simples) ;
// teinte proche de la vraie couleur de la pièce (acier sombre : gris moyen, un peu bleuté pour le boîtier, neutre pour
// l'alésoir ; oxyde noir : gris sombre ; jaune : jaune pâle). Sens et pas des hachures : différents d'une pièce à sa
// voisine, comme sur un dessin (pas : × ESP_HACHURES). Clé : rôle:numéro:couleur du catalogue, ou rôle:numéro.
const TRANCHES = {
  'couronne:0': { teinte: 0xd9c760, sens: 1 }, // corps de la couronne (bit), acier peint jaune
  'couronne:0:3c3f44': { matrice: true, teinte: 0x5d6168, sens: -1, pas: 0.6 }, // matrice diamantée de la couronne
  'alesoir:0:4f545a': { teinte: 0x70757b, sens: -1 }, // alésoir (reaming shell)
  'alesoir:0:3c3f44': { matrice: true, teinte: 0x565a61, sens: 1, pas: 0.6 }, // ses pastilles diamantées
  'alesoir:1': { teinte: 0xc3c7cb, sens: 1 }, // stabilisateur
  'fixe:0': { teinte: 0x88a1bd, sens: 1 }, // boîtier d'arrache-carotte (core lifter case)
  'fixe:1': { teinte: 0x4a4e57, sens: -1, pas: 0.7 }, // arrache-carotte (core lifter)
  'fixe:2': { teinte: 0xd0d3d6, sens: 1, pas: 1.6 }, // arrêtoir (stop ring)
};
/** Réglages de la tranche d'une pièce (TRANCHES), ou null. */
function trancheDe(role, part, hex) {
  if (role == null || part == null) return null;
  const h = hex.toString(16).padStart(6, '0');
  return TRANCHES[`${role}:${part}:${h}`] || TRANCHES[`${role}:${part}`] || null;
}
/** Luminance à l'œil (0 à 1) d'une teinte sRGB. */
const lumOeil = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;

// Scintillement des tranches (François, 2026-12-20 : « beaucoup de flicker » en zoomant dans la tête) : la tranche d'une
// pièce du catalogue est sa surface intérieure, vue par la coupe. Là où deux pièces se touchent (un axe dans son
// alésage, un verrou contre sa fente), la tranche de l'une et la surface ou la tranche de l'autre sont à la même
// profondeur : l'écran prenait l'une ou l'autre d'un pixel à l'autre, et ça changeait dès que la caméra bougeait. La
// tranche est donc tirée vers la caméra de TIRE_TRANCHE (m, diamètres agrandis ; × la distance au-delà de 1 m, où la
// profondeur est moins fine) : elle passe toujours devant la surface qu'elle touche. Chaque matière a son rang
// (TIRE_RANG de plus, 12 rangs) : de deux tranches au même endroit, c'est toujours la même qui gagne.
const TIRE_TRANCHE = 0.0003, TIRE_RANG = 0.00005;
let rangTranche = 0;
/** Matière d'une pièce du catalogue (tête du tube intérieur, overshot, bas du carottier) dans la coupe : copie propre à
 *  chaque pièce (elle reçoit seule le trait orange quand elle bouge), coupée par le plan (moitié arrière gardée). La
 *  tranche (faces intérieures vues par la coupe) est peinte comme les faces coupées des tubes (faceCoupee) : acier plus
 *  clair et moins brillant (ou teinte propre de la pièce, TRANCHES), éclairé comme le plan de coupe, hachures fines à 45°
 *  à l'écran collées à la pièce, qui s'effacent de loin, et trait de contour à ses bords. angle : rotation du groupe du
 *  trou (gardé pour l'appel ; les hachures suivent maintenant les axes de l'écran). */
export function matCatalogue(base, plan, sens = 1, angle = 0, role = null, part = null) {
  const m = base.clone();
  const tire = { value: TIRE_TRANCHE + TIRE_RANG * (rangTranche++ % 12) };
  m.userData.catalogue = true; // vraie couleur gardée : pas de teinte de présentation ni de remplissage orange
  m.side = THREE.DoubleSide;
  m.clippingPlanes = [plan];
  m.clipShadows = true;
  if (!base.isMeshStandardMaterial) return m;
  const tr = trancheDe(role, part, base.color.getHex());
  if (tr?.sens) sens = tr.sens;
  // teinte propre de la tranche (linéaire, poids 1) ; sans : celle de la surface, éclaircie (poids 0)
  const tTeinte = tr ? new THREE.Color(tr.teinte) : new THREE.Color(0, 0, 0);
  const uTranche = { value: new THREE.Vector4(tTeinte.r, tTeinte.g, tTeinte.b, tr ? 1 : 0) };
  // marques claires (hachures, encre) sur une tranche sombre : selon la luminance de la teinte propre (sRGB)
  const uClairT = { value: tr ? (lumOeil(new THREE.Color(tr.teinte).convertLinearToSRGB()) > 0.42 ? 1 : 0) : -1 };
  // vue « Transparence » : acier à nu sur la tranche (la peinture et l'oxyde noir ne sont qu'en surface), une clarté par
  // pièce d'après sa teinte, pour la détacher de sa voisine ; matrice diamantée : la sienne
  const uNu = { value: tr?.matrice ? 0 : tr ? 0.78 + 0.42 * lumOeil(new THREE.Color(tr.teinte).convertLinearToSRGB()) : 1 };
  const uPasH = { value: ESP_HACHURES * (tr?.pas || 1) };
  m.userData.tranche = tr ? { teinte: tr.teinte, clair: uClairT.value } : null;
  const cle = base.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    base.onBeforeCompile(sh, r); // relief de surface du catalogue
    sh.uniforms.uPxCss = PX_CSS;
    sh.uniforms.uVerre = VERRE;
    sh.uniforms.uTranche = uTranche;
    sh.uniforms.uClairT = uClairT;
    sh.uniforms.uNu = uNu;
    sh.uniforms.uPasH = uPasH;
    sh.uniforms.uSensH = { value: sens > 0 ? 1 : -1 }; // (uniforme : même programme pour les deux sens)
    sh.uniforms.uTire = tire;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMondeCoupe;\nvarying vec2 vOrigCoupe;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vMondeCoupe = (modelMatrix * vec4(transformed, 1.0)).xyz;
  vOrigCoupe = modelMatrix[3].xy;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uPxCss;\nuniform float uVerre;\nuniform vec4 uTranche;\nuniform float uClairT;\nuniform float uNu;\nuniform float uPasH;\nuniform float uSensH;\nuniform float uTire;\nuniform mat4 projectionMatrix;\nvarying vec3 vMondeCoupe;\nvarying vec2 vOrigCoupe;\n${GLSL_HACHURES}`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
  // tranche tirée un peu vers la caméra (voir TIRE_TRANCHE) : sa profondeur est recalculée à cette distance ; les
  // surfaces non coupées gardent la leur
  float zTire = max(vViewPosition.z - uTire * max(1.0, vViewPosition.z), 1e-4);
  gl_FragDepth = gl_FrontFacing ? gl_FragCoord.z
    : clamp(0.5 + 0.5 * (projectionMatrix[3][2] - projectionMatrix[2][2] * zTire) / zTire, 0.0, 1.0);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  // tranche : point du plan de coupe (z = 0) vu à travers ce pixel, repère du monde, depuis l'origine de la pièce
  vec3 rCoupe = vMondeCoupe - cameraPosition;
  vec2 pCoupe = cameraPosition.xy + rCoupe.xy * (-cameraPosition.z / (abs(rCoupe.z) > 1e-6 ? rCoupe.z : -1e-6)) - vOrigCoupe;
  // hachures fines à 45° à l'écran (axes de la caméra), pas borné en pixels (hachuresCoupe)
  float ligne = hachuresCoupe(axesEcran(vec3(pCoupe, 0.0)), uSensH, uPasH, uPxCss);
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
    // tranche : teinte propre de la pièce (bas du carottier, TRANCHES), unie comme sur un dessin ; sinon, pièce claire :
    // sa vraie teinte à peine éclaircie (0,12) ; pièce sombre : relevée à l'œil et contrastée (pente > 1)
    vec3 tClaire = mix(diffuseColor.rgb, vec3(1.0), 0.12);
    vec3 tSombre = min(${LEVE_SOMBRE.toFixed(3)} + ${PENTE_SOMBRE.toFixed(3)} * cOeil, vec3(1.0)); tSombre *= tSombre;
    diffuseColor.rgb = mix(mix(tSombre, tClaire, clair), uTranche.rgb, uTranche.a * (1.0 - uVerre));
    if (uClairT >= 0.0 && uVerre < 0.5) clair = uClairT;
    ligne *= 1.0 - uVerre;
    float usine = usineAcier(pCoupe, ${PAS_USINE.toFixed(4)});
    if (uVerre > 0.5) {
      float hautC = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), basC = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
      float nu = uTranche.a > 0.5 ? step(0.01, uNu) : step(0.25, metalnessFactor) * step(hautC - basC, 0.25 * hautC + 0.01);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.56, 0.57, 0.58) * uNu, nu) * usine;
    }
    // hachures : sombres sur une tranche claire, claires sur une tranche sombre ; discrètes
    diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - ${HACH_SOMBRES.toFixed(2)} * ligne), mix(diffuseColor.rgb, vec3(1.0), ${HACH_CLAIRES.toFixed(2)} * ligne), 1.0 - clair);
    normal = normalize((viewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz);
    metalnessFactor *= mix(0.3, 0.55, uVerre); roughnessFactor = max(roughnessFactor, mix(0.6, 0.42, uVerre));
    #ifdef USE_CLEARCOAT
      clearcoatNormal = normal;
    #endif
  }
  encre *= 1.0 - 0.7 * uVerre;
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
  m.customProgramCacheKey = () => `${cle}-coupe-trou-encre-noirceur-h2-tire-sans-ombre-v`;
  return m;
}

// ---------------------------------------------------------------- contour de la section (bas du carottier)
// Trait net et fin tout autour de la section de chaque pièce du bas du carottier, comme sur un dessin technique, y compris
// là où deux pièces se touchent et aux bouts de la pièce (là, la tranche, vue de face, n'a pas de bord que le programme de
// la matière puisse voir) : la section exacte de la pièce par le plan de coupe (z = 0), calculée sur ses triangles
// (repère de la pièce), dessinée en rubans d'épaisseur constante à l'écran. Section recalculée seulement quand la pièce
// tourne autour de l'axe du trou (couronne, alésoir pendant le forage) : une pièce qui glisse le long du trou garde sa
// section, seule sa place change. Sombre sur une tranche claire, claire sur une tranche sombre. Toutes les pièces en un
// seul dessin (repère du monde) : un programme et un appel de dessin de plus.
const LARGEUR_CONTOUR = 2; // pixels CSS (valeur non validée, à l'œil)
const ENCRE = { sombre: 0x1b1e22, claire: 0xeef0f2 }; // (valeurs non validées, à l'œil)

const matContour = new THREE.ShaderMaterial({
  uniforms: { uLarg: { value: LARGEUR_CONTOUR }, uPxCss: PX_CSS, uEcran: { value: new THREE.Vector2(1, 1) } },
  vertexShader: `attribute vec3 aAutre;
attribute vec2 aCote;
attribute vec4 aCouleur;
uniform float uLarg;
uniform float uPxCss;
uniform vec2 uEcran;
varying vec4 vCouleur;
void main() {
  // rapproché de la caméra de 0,3 % : devant la tranche qu'il borde (elle est dans le plan ou derrière), mais toujours
  // derrière ce qui est devant le plan (la carotte entière)
  vec4 ma = modelViewMatrix * vec4(position, 1.0), mb = modelViewMatrix * vec4(aAutre, 1.0);
  ma.xyz *= 0.997; mb.xyz *= 0.997;
  vec4 a = projectionMatrix * ma, b = projectionMatrix * mb;
  vec2 sa = a.xy / a.w * 0.5 * uEcran, sb = b.xy / b.w * 0.5 * uEcran; // pixels du rendu
  vec2 d = sa - sb; float l = length(d);
  d = l > 1e-4 ? d / l : vec2(1.0, 0.0);
  float w = uLarg * uPxCss * 0.5;
  // demi-largeur de part et d'autre (aCote.x), et autant au-delà du bout (jointure des segments)
  sa += (vec2(-d.y, d.x) * aCote.x + d * aCote.y) * w;
  a.xy = sa / (0.5 * uEcran) * a.w;
  gl_Position = a;
  // de loin (section de quelques pixels) : il s'efface, comme l'encre des tranches (E_TRANCHE sous 3 à 6 pixels CSS)
  float mPx = a.w / max(projectionMatrix[1][1] * 0.5 * uEcran.y, 1e-6) * uPxCss;
  vCouleur = vec4(aCouleur.rgb, aCouleur.a * smoothstep(3.0, 6.0, ${E_TRANCHE.toFixed(4)} / max(mPx, 1e-7)));
}`,
  fragmentShader: `varying vec4 vCouleur;
void main() {
  if (vCouleur.a < 0.01) discard;
  gl_FragColor = vCouleur;
  #include <colorspace_fragment>
}`,
  transparent: true, depthTest: true, depthWrite: false, toneMapped: false,
});

// Place des sections dans le tampon de gabarit (stencil, bit GABARIT_BAS) : l'eau bleue y passe plus discrète (coupe.js),
// pour ne pas voiler les pièces. Éventail de triangles depuis un même point vers chaque segment de la section, dessiné sans
// couleur ni profondeur, gabarit inversé à chaque passage : un pixel couvert un nombre impair de fois est dans la section
// (règle pair-impair, sans avoir à refermer les contours). Seule la section compte : par l'écart ou entre les tubes, on voit
// le fond des pièces (leur moitié arrière), qui ne doit pas éteindre l'eau. Un programme et un appel de dessin de plus.
export const GABARIT_BAS = 1;
const matPlace = new THREE.MeshBasicMaterial({
  colorWrite: false, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
  stencilWrite: true, stencilRef: GABARIT_BAS, stencilWriteMask: GABARIT_BAS, stencilFunc: THREE.AlwaysStencilFunc,
  stencilFail: THREE.KeepStencilOp, stencilZFail: THREE.KeepStencilOp, stencilZPass: THREE.InvertStencilOp,
});

/** Section de la pièce suivie s par le plan z = 0 du monde : s.n segments à la suite dans s.seg, [ax, ay, az, bx, by, bz]
 *  (repère de la pièce). Tableau gardé d'une image à l'autre : la couronne qui tourne refait la sienne à chaque image. */
let _z = new Float64Array(0); // z du monde des sommets de la pièce en cours
function section(s) {
  const e = s.mesh.matrixWorld.elements;
  // z du monde d'un point de la pièce : az x + bz y + cz z + dz ; plan pris à 0,1 mm devant z = 0 : les pièces de
  // révolution ont des sommets juste dans le plan (méridiens à 0 et 180°), où le signe ne se décide pas
  const az = e[2], bz = e[6], cz = e[10], dz = e[14] - 1e-4;
  const pos = s.mesh.geometry.attributes.position.array, idx = s.mesh.geometry.index?.array, nV = pos.length / 3, nT = (idx ? idx.length : nV) / 3;
  if (_z.length < nV) _z = new Float64Array(nV);
  const z = _z;
  for (let v = 0, k = 0; v < nV; v++, k += 3) z[v] = az * pos[k] + bz * pos[k + 1] + cz * pos[k + 2] + dz;
  s.n = 0;
  for (let t = 0; t < 3 * nT; t += 3) {
    const a = idx ? idx[t] : t, b = idx ? idx[t + 1] : t + 1, c = idx ? idx[t + 2] : t + 2, sa = z[a] > 0, sb = z[b] > 0, sc = z[c] > 0;
    if (sa === sb && sb === sc) continue;
    const q = 6 * s.n++; // (deux côtés du triangle, jamais un ni trois, passent le plan)
    if (q + 6 > s.seg.length) { const g = new Float64Array(Math.max(96, 2 * s.seg.length)); g.set(s.seg); s.seg = g; }
    let k = q;
    if (sa !== sb) { couper(s.seg, k, pos, 3 * a, 3 * b, z[a] / (z[a] - z[b])); k += 3; }
    if (sb !== sc) { couper(s.seg, k, pos, 3 * b, 3 * c, z[b] / (z[b] - z[c])); k += 3; }
    if (sc !== sa) couper(s.seg, k, pos, 3 * c, 3 * a, z[c] / (z[c] - z[a]));
  }
}
function couper(seg, k, pos, i, j, f) { for (let c = 0; c < 3; c++) seg[k + c] = pos[i + c] + (pos[j + c] - pos[i + c]) * f; }

/** Contours des sections : ajouter(mesh) pour chaque pièce du bas (matière de catalogue avec teinte de tranche) ;
 *  objets : le trait et la place (à mettre dans la scène, repère du monde) ; maj(renderer, traits) à chaque image, avant le
 *  rendu (traits : le trait de contour se voit ; sinon, vue « Transparence », seule la place est remplie). Rien d'alloué par image. */
export function creerContours() {
  const suivis = [], parMesh = new Map();
  const gTrait = new THREE.BufferGeometry(), gPlace = new THREE.BufferGeometry();
  const trait = new THREE.Mesh(gTrait, matContour), place = new THREE.Mesh(gPlace, matPlace);
  for (const o of [trait, place]) { o.frustumCulled = false; o.matrixAutoUpdate = false; o.userData.contour = true; o.visible = false; }
  trait.renderOrder = 6; // après l'eau (renderOrder 5, sans test de profondeur) : le contour reste net par-dessus
  let cap = 0, traitJuste = false; // (traitJuste : les tampons du trait vont avec ceux de la place)
  const ecran = new THREE.Vector2();
  const PETIT = 5e-6; // plus petit changement qui compte (unités)
  /** mesh : pièce coupée (son contour suit ses mouvements) ; passe : l'eau la traverse (rainures du stabilisateur) : son trait, pas sa place. */
  function ajouter(mesh, passe = false) {
    const tr = mesh.material?.userData?.tranche;
    if (!tr || !mesh.geometry?.attributes.position) return;
    const c = new THREE.Color(tr.clair ? ENCRE.sombre : ENCRE.claire);
    // seg, n : section (repère de la pièce) ; coupe : termes du plan pour lesquels elle est juste ; place : dernière matrice du
    // monde ; w : segments dans le plan de coupe (pour dedans)
    suivis.push({ mesh, passe, couleur: [c.r, c.g, c.b], seg: new Float64Array(0), n: 0, coupe: new Float64Array(4).fill(NaN), place: new Float64Array(16).fill(NaN), opacite: NaN, vu: false, w: new Float32Array(0) });
    parMesh.set(mesh, suivis[suivis.length - 1]);
  }
  /** Vrai si le point p (repère du monde, dans le plan de coupe) tombe dans la section vue d'une pièce de obj
   *  (règle pair-impair sur les segments de la dernière image ; faux si aucune pièce de obj n'est suivie et vue). */
  function dedans(obj, p) {
    let ok = false;
    obj.traverse((m) => {
      const s = !ok && parMesh.get(m);
      if (!s || !s.vu) return;
      let n = 0;
      const w = s.w;
      for (let j = 0; j < 4 * s.n; j += 4) {
        const ay = w[j + 1], by = w[j + 3];
        if ((ay > p.y) === (by > p.y)) continue;
        if (w[j] + ((p.y - ay) * (w[j + 2] - w[j])) / (by - ay) > p.x) n++;
      }
      if (n % 2) ok = true;
    });
    return ok;
  }
  /** Agrandit les tampons à n segments au moins. */
  function capacite(n) {
    if (n <= cap) return;
    cap = Math.ceil(n * 1.3) + 16;
    const dyn = (k) => new THREE.BufferAttribute(new Float32Array(cap * k), k === 16 ? 4 : 3).setUsage(THREE.DynamicDrawUsage);
    gTrait.setAttribute('position', dyn(12));
    gTrait.setAttribute('aAutre', dyn(12));
    gTrait.setAttribute('aCouleur', dyn(16));
    const cote = new Float32Array(cap * 8), ix = new Uint32Array(cap * 6);
    for (let i = 0; i < cap; i++) {
      cote.set([1, 1, -1, 1, 1, 1, -1, 1], i * 8); // (bout : vers le dehors du segment, aCote.y = 1 aux deux bouts)
      ix.set([4 * i, 4 * i + 1, 4 * i + 2, 4 * i + 1, 4 * i + 3, 4 * i + 2], i * 6);
    }
    gTrait.setAttribute('aCote', new THREE.BufferAttribute(cote, 2));
    gTrait.setIndex(new THREE.BufferAttribute(ix, 1));
    gPlace.setAttribute('position', dyn(9));
  }
  /** Envoie seulement les n segments du tampon (k nombres par segment). */
  const plages = new Map();
  function envoyer(at, n, k) {
    let p = plages.get(at);
    if (!p) plages.set(at, p = { start: 0, count: 0 });
    p.start = 0; p.count = n * k;
    at.updateRanges.length = 0; at.updateRanges.push(p);
    at.needsUpdate = true;
  }
  /** À chaque image : sections des pièces vues (recalculées si la pièce a tourné), placées dans le repère du monde. */
  function maj(renderer, traits = true) {
    let n = 0, bouge = false;
    for (const s of suivis) {
      const m = s.mesh.material;
      let vu = m.visible !== false && m.opacity > 0.01;
      for (let o = s.mesh; o && vu; o = o.parent) if (!o.visible) vu = false;
      if (vu !== s.vu) { s.vu = vu; bouge = true; }
      if (!vu) continue;
      s.mesh.updateWorldMatrix(true, false);
      const e = s.mesh.matrixWorld.elements, c = s.coupe, q = s.place;
      // section inchangée tant que la pièce ne tourne pas (le plan, vu de la pièce, ne dépend que de ces termes)
      if (!(Math.abs(e[2] - c[0]) < PETIT && Math.abs(e[6] - c[1]) < PETIT && Math.abs(e[10] - c[2]) < PETIT && Math.abs(e[14] - c[3]) < PETIT)) {
        c[0] = e[2]; c[1] = e[6]; c[2] = e[10]; c[3] = e[14];
        section(s);
        if (s.w.length < 4 * s.n) s.w = new Float32Array(4 * Math.ceil(1.3 * s.n));
        bouge = true;
      }
      for (let i = 0; i < 16; i++) if (!(Math.abs(e[i] - q[i]) < PETIT)) { q.set(e); bouge = true; break; }
      if (!(Math.abs(m.opacity - s.opacite) < 0.005)) { s.opacite = m.opacity; bouge = true; }
      n += s.n;
    }
    trait.visible = n > 0 && traits; // (vue « Transparence » : vraies matières, sans trait de dessin)
    place.visible = n > 0;
    if (traits) { renderer.getDrawingBufferSize(ecran); matContour.uniforms.uEcran.value.copy(ecran); }
    if (!n || (!bouge && (traitJuste || !traits))) { if (bouge) traitJuste = false; return; } // rien n'a bougé : tampons gardés
    capacite(n);
    const p = gTrait.attributes.position.array, o = gTrait.attributes.aAutre.array, col = gTrait.attributes.aCouleur.array, q = gPlace.attributes.position.array;
    let i = 0;
    for (const s of suivis) {
      if (!s.vu) continue;
      const M = s.place, g = s.seg, w = s.w;
      let cx = 0, cy = 0, cz = 0;
      for (let j = 0; j < s.n; j++, i++) {
        const u = 6 * j, x0 = g[u], y0 = g[u + 1], z0 = g[u + 2], x1 = g[u + 3], y1 = g[u + 4], z1 = g[u + 5];
        const ax = M[0] * x0 + M[4] * y0 + M[8] * z0 + M[12], ay = M[1] * x0 + M[5] * y0 + M[9] * z0 + M[13], az = M[2] * x0 + M[6] * y0 + M[10] * z0 + M[14];
        const bx = M[0] * x1 + M[4] * y1 + M[8] * z1 + M[12], by = M[1] * x1 + M[5] * y1 + M[9] * z1 + M[13], bz = M[2] * x1 + M[6] * y1 + M[10] * z1 + M[14];
        w[4 * j] = ax; w[4 * j + 1] = ay; w[4 * j + 2] = bx; w[4 * j + 3] = by; // (pour dedans)
        // éventail : depuis le premier point de la pièce (chaque pièce a le sien : parité propre à chaque section)
        if (!j) { cx = ax; cy = ay; cz = az; }
        const v = 9 * i;
        q[v] = cx; q[v + 1] = cy; q[v + 2] = cz; q[v + 3] = ax; q[v + 4] = ay; q[v + 5] = az; q[v + 6] = bx; q[v + 7] = by; q[v + 8] = bz;
        if (s.passe) { q[v + 3] = q[v + 6] = cx; q[v + 4] = q[v + 7] = cy; q[v + 5] = q[v + 8] = cz; }
        if (!traits) continue;
        for (let k = 0; k < 4; k++) { // les quatre coins du trait : deux au bout a, deux au bout b
          const a = k < 2, t = 12 * i + 3 * k, c = 16 * i + 4 * k;
          p[t] = a ? ax : bx; p[t + 1] = a ? ay : by; p[t + 2] = a ? az : bz;
          o[t] = a ? bx : ax; o[t + 1] = a ? by : ay; o[t + 2] = a ? bz : az;
          col[c] = s.couleur[0]; col[c + 1] = s.couleur[1]; col[c + 2] = s.couleur[2]; col[c + 3] = s.opacite;
        }
      }
    }
    traitJuste = traits;
    envoyer(gPlace.attributes.position, n, 9);
    gPlace.setDrawRange(0, n * 3);
    if (!traits) return;
    envoyer(gTrait.attributes.position, n, 12); envoyer(gTrait.attributes.aAutre, n, 12); envoyer(gTrait.attributes.aCouleur, n, 16);
    gTrait.setDrawRange(0, n * 6);
  }
  /** Contour de la section d'une pièce dans une autre couleur (THREE.Color ; null : la sienne). Étape 10 : la bague qui serre (coupe-cerne.js). */
  function teinter(mesh, c) {
    const s = parMesh.get(mesh);
    if (!s) return;
    s.sienne ||= s.couleur; s.couleur = c ? [c.r, c.g, c.b] : s.sienne; s.opacite = NaN; // (NaN : les tampons se refont à la prochaine image)
  }
  return { ajouter, maj, dedans, teinter, objets: [trait, place], get nombre() { return suivis.length; } };
}
