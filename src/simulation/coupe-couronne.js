// Coupe du trou (coupe.js) : détail de la couronne diamantée imprégnée et des plots de l'alésoir du catalogue (matrice
// frittée à diamants, au lieu d'un aplat charbon).
//
// creerCouronne(ctx) rend { detail(mat, role, base), dessiner(tex), maj(etat), liberer() } :
//  - detail(mat, role, base) : appelé pour chaque matière d'une pièce du catalogue dans la coupe (coupe.js enCoupe,
//    accroche A5), juste après matCatalogue et avant relief.preparer et lisereBouge. Seules les matières 'charcoal' de la
//    couronne et de l'alésoir sont touchées : leur programme reçoit la matrice (composé avec l'onBeforeCompile d'avant,
//    clé du programme complétée, jamais remplacée) ;
//  - dessiner(tex) : petite texture de bruit 64 × 64 (une seule fois, à la première ouverture de la coupe) ;
//  - maj(etat) : à chaque image (accroche A12) ; ne fait quelque chose que si PASSAGE_DANS_COUPE est allumé.
//
// Ce que la matrice montre (géométrie du catalogue, barrels.js 112–123, inchangée ; couleur de base inchangée) :
//  - grain fin de la poudre frittée : clarté ± 10 %, rugosité variable ;
//  - rares diamants : petits points plus clairs, à facette lisse qui renvoie le soleil quand elle est bien tournée
//    (gardés en qualité basse : DIAMANTS_EN_BASSE) ;
//  - sur la face de coupe de la couronne : fines traces d'usure concentriques (s'effacent quand elles deviennent plus
//    fines qu'un pixel) ;
//  - passages d'eau (waterways) de la couronne plus sombres vers le fond.
// Les coordonnées de texture de ces pièces sont nulles : le motif est calculé dans le repère de la pièce (il tourne avec
// elle), en mètres réels, l'axe grossi comme les diamètres (AGRANDI) pour que le grain reste rond à l'écran. Rien sur la
// tranche (faces arrière) : elle reste celle de coupe-tranches.js.
import * as THREE from 'three';

// Option (choix non validé, éteinte) : à l'arrêt de la rotation, la couronne et l'alésoir (du même angle : ils sont
// vissés) tournent doucement jusqu'à la position où un passage d'eau de la couronne est dans le plan de coupe ; la
// tranche montre alors le passage (et un plot de l'alésoir).
export const PASSAGE_DANS_COUPE = false;

// Couronne du catalogue (barrels.js:114) : 8 passages d'eau, tous les π/4, larges de 0,18 rad, de la face (y = 0 dans le
// repère de la pièce, axe y) jusqu'à 9 mm. Repris ici pour les assombrir ; la géométrie reste celle du catalogue.
const N_PASSAGES = 8, DEMI_PASSAGE = 0.09, H_PASSAGE = 0.009;
const ROLES = { couronne: 1, alesoir: 0 };
const MATRICE = 'charcoal';

// Tailles à l'écran (mètres de scène, × AGRANDI déjà compris) : valeurs non validées, réglées à l'œil. Grain de la
// poudre : cellule de 1,4 mm ; diamants : un sur ~9 cellules de 2,2 mm (diamants de 0,3 mm réels grossis 7 fois) ;
// traces concentriques : pas de 1,3 mm.
const PAS_GRAIN = 0.0014, PAS_DIAMANT = 0.0022, PAS_TRACES = 0.0013;
const SEUIL_DIAMANT = 0.89; // part des cellules sans diamant (valeur non validée)

const N_BRUIT = 64;
const DIAMANTS_EN_BASSE = true;

export function creerCouronne(ctx) {
  // diamants retirés en qualité basse seulement si DIAMANTS_EN_BASSE est éteint (ils coûtent peu : quelques calculs sur
  // la petite surface de la matrice)
  const sansDiamants = !!ctx.basse && !DIAMANTS_EN_BASSE;
  const uBruit = { value: null }; // texture de bruit, posée par dessiner (avant la compilation des pièces du catalogue)
  const mats = new Set(); // matières détaillées (pour retrouver leurs pièces, option du passage d'eau)

  const DECL_V = /* glsl */`
varying vec3 vCourP;
varying vec3 vCourN;
varying mat3 vCourM;`;
  const DECL_F = /* glsl */`
uniform sampler2D uCourBruit;
uniform float uCourRole;
varying vec3 vCourP;
varying vec3 vCourN;
varying mat3 vCourM;`;
  // repère de la pièce (axe y, comme S.slotted) en mètres réels : échelle lue sur la colonne de l'axe (non grossie)
  const CORPS_V = /* glsl */`
  vCourP = position * length( ( modelMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
  vCourN = normal;
  vCourM = normalMatrix;`;
  const CORPS_F = /* glsl */`
  { // matrice diamantée (coupe-couronne.js) ; calculée partout (dérivées et mipmaps justes), rendue sur la tranche telle quelle
    vec3 c0 = diffuseColor.rgb, n0 = normal;
    float r0 = roughnessFactor, m0 = metalnessFactor;
    vec3 cP = vCourP;
    vec3 cN = normalize( vCourN );
    vec3 cS = vec3( cP.x * ${ctx.AGRANDI.toFixed(1)}, cP.y * ${ctx.AGRANDI.toFixed(1)}, cP.z * ${ctx.AGRANDI.toFixed(1)} ); // m à l'écran
    vec3 cW = pow( abs( cN ), vec3( 4.0 ) );
    cW /= cW.x + cW.y + cW.z + 1e-5;
    // grain de la poudre frittée : clarté ± 10 %, rugosité ± 0,18
    vec4 gX = texture2D( uCourBruit, cS.zy * ${(1 / (PAS_GRAIN * N_BRUIT)).toFixed(3)} );
    vec4 gY = texture2D( uCourBruit, cS.xz * ${(1 / (PAS_GRAIN * N_BRUIT)).toFixed(3)} );
    vec4 gZ = texture2D( uCourBruit, cS.xy * ${(1 / (PAS_GRAIN * N_BRUIT)).toFixed(3)} );
    float cG = dot( cW, vec3( gX.r, gY.r, gZ.r ) ) - 0.5;
    diffuseColor.rgb *= 1.0 + 0.2 * cG;
    roughnessFactor = clamp( roughnessFactor + 0.36 * ( dot( cW, vec3( gX.g, gY.g, gZ.g ) ) - 0.5 ), 0.05, 1.0 );
    float cR = length( cP.xz ); // rayon réel
    // poudre de métal frittée, un peu usée par le roc : gris moyen (le charbon du catalogue cachait les diamants et les
    // passages ; valeur non validée, à l'œil)
    diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 3.0, uCourRole );
    float cPasse = 0.0; // dans un passage d'eau (0 à 1)
    if ( uCourRole > 0.5 ) {
      // passages d'eau : distance angulaire au milieu du passage le plus proche ; plus sombres vers le fond (9 mm)
      float cA = atan( cP.x, cP.z );
      float cD = abs( mod( cA + ${(Math.PI / N_PASSAGES).toFixed(5)}, ${(2 * Math.PI / N_PASSAGES).toFixed(5)} ) - ${(Math.PI / N_PASSAGES).toFixed(5)} );
      cPasse = ( 1.0 - smoothstep( ${(DEMI_PASSAGE + 0.0005).toFixed(4)}, ${(DEMI_PASSAGE + 0.003).toFixed(4)}, cD ) ) * step( 0.0003, cP.y ) * step( cP.y, ${(H_PASSAGE + 0.0003).toFixed(4)} );
      diffuseColor.rgb *= 1.0 - cPasse * ( 0.2 + 0.35 * smoothstep( 0.0, ${H_PASSAGE.toFixed(4)}, cP.y ) );
      roughnessFactor = mix( roughnessFactor, 0.8, cPasse );
      // face de coupe : fines traces d'usure concentriques (rayon grossi), irrégulières, effacées sous le pixel
      float cFace = smoothstep( 0.7, 0.9, -cN.y ) * ( 1.0 - step( 0.001, cP.y ) ) * ( 1.0 - cPasse );
      float cT = cR * ${ctx.AGRANDI.toFixed(1)} / ${PAS_TRACES.toFixed(4)} + 0.8 * gY.b;
      float cTrace = sin( 6.28318 * cT ) * ( 1.0 - smoothstep( 0.25, 0.6, fwidth( cT ) ) );
      diffuseColor.rgb *= 1.0 + cFace * ( 0.07 * cTrace - 0.05 ); // (− 5 % : teinte moyenne de la face gardée malgré les reflets des traces et des diamants)
      roughnessFactor = clamp( roughnessFactor - cFace * ( 0.03 + 0.05 * cTrace ), 0.05, 1.0 );
    }
    #ifndef COURONNE_SANS_DIAMANTS
    // diamants : rares points clairs, un au plus par cellule (hasard par cellule, sur le plan du repère de la pièce le plus
    // face à la surface), facette lisse tournée au hasard (repère de la pièce : elle tourne avec) ; effacés quand la
    // cellule fait moins de 2 à 4 pixels (pas de scintillement)
    vec3 cA3 = abs( cN );
    vec2 cQ = ( cA3.x > cA3.y && cA3.x > cA3.z ? cS.zy : cA3.y > cA3.z ? cS.xz : cS.xy ) / ${PAS_DIAMANT.toFixed(4)};
    vec2 cCel = floor( cQ );
    vec4 cH = fract( sin( vec4( dot( cCel, vec2( 12.9898, 78.233 ) ), dot( cCel, vec2( 39.346, 11.135 ) ), dot( cCel, vec2( 73.156, 52.235 ) ), dot( cCel, vec2( 27.719, 93.989 ) ) ) ) * 43758.5453 );
    float cRd = length( fract( cQ ) - ( 0.3 + 0.4 * cH.xy ) );
    float cPx = fwidth( cQ.x ) + fwidth( cQ.y );
    float cDia = step( ${SEUIL_DIAMANT.toFixed(3)}, cH.w ) * ( 1.0 - smoothstep( 0.2 - cPx, 0.2 + cPx, cRd ) ) * ( 1.0 - smoothstep( 0.5, 1.0, cPx ) ) * ( 1.0 - cPasse );
    vec3 cFacette = normalize( vCourM * normalize( cN + 1.4 * ( cH.xyz - 0.5 ) ) );
    normal = normalize( mix( normal, cFacette * faceDirection, cDia ) );
    diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( 0.26, 0.27, 0.28 ), vec3( 0.95, 0.93, 0.86 ), uCourRole ), cDia );
    roughnessFactor = mix( roughnessFactor, 0.15, cDia );
    metalnessFactor = mix( metalnessFactor, 0.0, cDia );
    #endif
    if ( !gl_FrontFacing ) { diffuseColor.rgb = c0; normal = n0; roughnessFactor = r0; metalnessFactor = m0; } // tranche
  }`;

  /** Ajoute après le premier repère trouvé (texte du shader d'autres modules : on ne dépend d'aucun en particulier). */
  function apres(src, reperes, code) {
    for (const r of reperes) if (src.includes(r)) return src.replace(r, `${r}\n${code}`);
    return null;
  }

  function detail(mat, role, base) {
    if (!(role in ROLES) || base?.name !== MATRICE || !mat.isMeshStandardMaterial) return;
    const avant = mat.onBeforeCompile, cle = mat.customProgramCacheKey;
    const propre = avant !== THREE.Material.prototype.onBeforeCompile;
    const valeurRole = ROLES[role];
    mat.onBeforeCompile = function (sh, r) {
      if (propre) avant.call(this, sh, r);
      const v = apres(sh.vertexShader, ['#include <common>'], DECL_V);
      const v2 = v && apres(v, ['#include <begin_vertex>', '#include <project_vertex>'], CORPS_V);
      const f = apres(sh.fragmentShader, ['#include <common>'], DECL_F);
      const f2 = f && apres(f, ['#include <normal_fragment_maps>', '#include <emissivemap_fragment>'], CORPS_F);
      if (!v2 || !f2) return; // repères absents : la pièce garde son aspect (pas d'erreur de shader)
      sh.vertexShader = v2;
      sh.fragmentShader = (sansDiamants ? '#define COURONNE_SANS_DIAMANTS\n' : '') + f2;
      sh.uniforms.uCourBruit = uBruit;
      sh.uniforms.uCourRole = { value: valeurRole };
    };
    const base0 = cle !== THREE.Material.prototype.customProgramCacheKey ? cle.call(mat) : '';
    mat.customProgramCacheKey = () => `${base0}|couronne${sansDiamants ? '-b' : ''}`;
    mats.add(mat);
  }

  // bruit 64 × 64, raccordé aux bords : r grain doux (somme de deux octaves lissées), g rugosité, b phase des traces,
  // a diamants (bruit blanc) ; rgb sert aussi d'orientation des facettes (valeurs non validées)
  function dessiner() {
    if (uBruit.value) return;
    const n = N_BRUIT, hasard = ctx.alea(21);
    const blanc = () => Float32Array.from({ length: n * n }, () => hasard());
    const lisse = (a, rayon) => {
      const out = new Float32Array(n * n);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        let s = 0, w = 0;
        for (let dy = -rayon; dy <= rayon; dy++) for (let dx = -rayon; dx <= rayon; dx++) {
          const p = Math.exp(-(dx * dx + dy * dy) / (rayon * rayon + 0.5));
          s += p * a[((y + dy + n) % n) * n + ((x + dx + n) % n)]; w += p;
        }
        out[y * n + x] = s / w;
      }
      return out;
    };
    const etale = (a) => { // remis sur 0 à 1 autour de 0,5
      let m = 0, e = 0;
      for (const v of a) m += v;
      m /= a.length;
      for (const v of a) e = Math.max(e, Math.abs(v - m));
      return a.map((v) => 0.5 + (0.5 * (v - m)) / (e || 1));
    };
    const r1 = etale(lisse(blanc(), 1)), r2 = etale(lisse(blanc(), 3)), g = etale(lisse(blanc(), 1)), b = etale(lisse(blanc(), 2)), a = blanc();
    const data = new Uint8Array(n * n * 4);
    for (let i = 0; i < n * n; i++) {
      data[4 * i] = Math.round(255 * (0.65 * r1[i] + 0.35 * r2[i]));
      data[4 * i + 1] = Math.round(255 * g[i]);
      data[4 * i + 2] = Math.round(255 * b[i]);
      data[4 * i + 3] = Math.round(255 * a[i]);
    }
    const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.colorSpace = THREE.NoColorSpace;
    t.needsUpdate = true;
    uBruit.value = t;
  }

  // ----- option : passage d'eau dans le plan de coupe à l'arrêt
  let tournes = null; // groupes des pièces du catalogue qui tournent (couronne, alésoir), retrouvés une fois
  let ecart = 0; // rad, ajouté à leur rotation (gardé quand la rotation reprend : rien ne saute)
  function trouverGroupes() {
    const gs = new Set();
    ctx.tout.traverse((o) => {
      if (!o.isMesh || !mats.has(o.material)) return;
      // la pièce (inst.groupe, celle que coupe.js fait tourner) est l'enfant du groupe grossi (échelle 1, AGRANDI, AGRANDI)
      let p = o;
      while (p.parent && !(p.parent.scale.x === 1 && p.parent.scale.y === ctx.AGRANDI)) p = p.parent;
      if (p.parent) gs.add(p);
    });
    return gs.size ? [...gs] : null;
  }
  function maj(etat) {
    if (!PASSAGE_DANS_COUPE || !mats.size) return;
    if (!tournes) { tournes = trouverGroupes(); if (!tournes) return; }
    const phi = tournes[0].rotation.x; // posée par coupe.js à cette image (−angle · 2π)
    if ((etat.rpm || 0) < 1 && !etat.eclatee) {
      // passage d'eau dans le plan z = 0 (bord haut et bord bas de la tranche) : rotation multiple de 2π / N_PASSAGES
      const pas = (2 * Math.PI) / N_PASSAGES;
      const erreur = Math.round((phi + ecart) / pas) * pas - (phi + ecart);
      const v = 2.5 * Math.min(etat.dtReel || 0, 0.1); // rad par image, temps réel (aussi en pause) : 2,5 rad/s, valeur non validée
      ecart += Math.max(-v, Math.min(v, erreur));
    }
    for (const g of tournes) g.rotation.x = phi + ecart;
  }

  function liberer() {
    uBruit.value?.dispose();
    uBruit.value = null;
    mats.clear();
    tournes = null;
  }
  return { detail, dessiner, maj, liberer };
}
