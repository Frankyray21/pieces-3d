// Peinture d'atelier sur tôle du coffre : tôle un peu voilée, grain du pistolet, passes plus ou moins chargées, arêtes
// frottées, éraflures rares, poussière au pied de la caisse et sur les dessus. Tout vient d'un bruit calculé (sans texture) :
// aucun carreau ne se répète sur les grandes faces.
// Données par sommet : distance aux arêtes vives (aVif, posée par `avecPatine`), hauteur au-dessus du sol, numéro de la pièce
// et place dans le coffre (aTole, posées par `situer`).
import { THREE } from '../_racks/coffre.js';

const PARS = /* glsl */`
varying vec4 vTole;   // hauteur, numéro de pièce, x et z dans le coffre (m)
varying vec3 vVif;
uniform vec2 uCoin;   // demi-largeur et demi-profondeur de la caisse (m)
uniform vec4 uTole;   // voile, grain, poussière du bas, arêtes (m)
uniform vec3 uFond;
// Bruit calculé, sans texture : aucun carreau, donc aucun motif répété sur les grandes faces.
float tHas( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float tVal( vec2 p ) {
  vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( tHas( i ), tHas( i + vec2( 1.0, 0.0 ) ), f.x ), mix( tHas( i + vec2( 0.0, 1.0 ) ), tHas( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
}
// Marque de choc ou de frottement : un trait par case, longueur et sens libres, ep fois l'épaisseur d'une rayure ; rend la force du trait.
float tTrait( vec2 uv, float s, float g, float px, float seuil, float ep ) {
  vec2 q = uv / s, c = floor( q ) + g, f = fract( q );
  if ( tHas( c ) > seuil ) return 0.0;
  vec2 a = vec2( tHas( c + 1.3 ), tHas( c + 2.7 ) ) * 0.84 + 0.08, b = vec2( tHas( c + 3.1 ), tHas( c + 4.9 ) ) * 0.84 + 0.08, ba = b - a;
  float h = clamp( dot( f - a, ba ) / max( dot( ba, ba ), 1e-4 ), 0.0, 1.0 ), arc = ( tHas( c + 7.7 ) - 0.5 ) * 0.05 * h * ( 1.0 - h );
  float d = length( f - a - ba * h + arc * vec2( -ba.y, ba.x ) * 4.0 ) * s, l = ( 0.00025 + 0.0006 * tHas( c + 6.1 ) ) * ep;
  return ( 1.0 - smoothstep( l * 0.5, l + px, d ) ) * min( 1.0, 2.4 * l / px ) * smoothstep( 0.0, 0.2, h ) * smoothstep( 1.0, 0.7, h ) * ( 0.45 + 0.55 * tHas( c + 8.8 ) );
}
float tFbm( vec2 p ) { return 0.55 * tVal( p ) + 0.29 * tVal( mat2( 1.62, 1.18, -1.18, 1.62 ) * p + 7.3 ) + 0.16 * tVal( mat2( 1.1, 3.9, -3.9, 1.1 ) * p + 19.1 ); }`;

const FRAG = /* glsl */`
float tCC = 1.0;
if ( gl_FrontFacing ) {
  bool tX = sW.x >= sW.y && sW.x >= sW.z, tY = ! tX && sW.y >= sW.z;
  vec2 tQ = tX ? sP.zy : ( tY ? sP.xz : sP.xy );
  vec3 tU = tX ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 ), tV = tY ? vec3( 0.0, 0.0, 1.0 ) : vec3( 0.0, 1.0, 0.0 );
  float tN = vTole.y, tPx = max( length( fwidth( tQ ) ), 1e-6 );
  float tVif = ( 1.0 - max( max( vVif.x, vVif.y ), vVif.z ) ) * 0.02;   // m, jusqu'à l'arête vive (2 cm au plus)
  float tHaut = dot( normalize( vSurfM * sN ), normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) );
  // Tôle voilée par les soudures : pentes douces de 25 à 80 cm, propres à chaque pièce.
  vec2 tP = vec2( sin( tQ.x * 9.1 + tQ.y * 2.7 + tN * 5.0 ) + 0.6 * sin( tQ.x * 17.3 - tQ.y * 6.1 + tN * 9.0 ),
    sin( tQ.y * 7.7 - tQ.x * 3.3 + tN * 7.0 ) + 0.6 * sin( tQ.y * 15.1 + tQ.x * 5.2 + tN * 3.0 ) );
  sDelta += vSurfM * ( ( tU * tP.x + tV * tP.y ) * uTole.x );
  vec2 tO = tQ + 37.0 * tN + 11.0;
  // Peau d'orange de la peinture. (Aucune bosse d'une autre taille : le reflet d'une rampe se défaisait en taches de buée.)
  float tE1 = tVal( tO * 420.0 );
  vec2 tPe = ( vec2( tVal( tO * 420.0 + vec2( 0.4, 0.0 ) ), tVal( tO * 420.0 + vec2( 0.0, 0.4 ) ) ) - tE1 ) * ( 1.0 - smoothstep( 0.0006, 0.002, tPx ) );
  sDelta += vSurfM * ( tU * ( 1.6 * uTole.x * tPe.x ) + tV * ( 1.6 * uTole.x * tPe.y ) );
  float n0 = tFbm( tO * 1.7 ) - 0.5, n1 = tFbm( tO * 7.0 + 3.0 ) - 0.5, n2 = tFbm( tO * 55.0 ) - 0.5;
  // Passes du pistolet : larges bandes à peine plus chargées ; le lustre change plus que la teinte.
  float tL = tVal( vec2( tO.x * 0.8, tO.y * 6.5 ) ) - 0.5;
  diffuseColor.rgb *= 1.0 + uTole.y * ( 0.26 * n0 + 0.12 * n1 + 0.1 * tL + 0.08 * n2 );
  roughnessFactor = clamp( roughnessFactor * ( 1.0 + uTole.y * ( 0.7 * n0 + 0.35 * n1 + 0.25 * tL ) ), 0.05, 1.0 );
  // Peinture ternie par plages (photo du coffre fermé) : bords mangés par le grain fin, plus pâle et plus mate.
  float tTe = smoothstep( 0.1, 0.24, tFbm( tO * vec2( 3.1, 2.3 ) + 41.0 ) - 0.5 + 0.22 * n2 + 0.25 * n1 ) * uTole.y;
  diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 1.12 + vec3( 0.022, 0.016, 0.014 ), 0.2 * tTe );
  roughnessFactor = clamp( roughnessFactor + 0.07 * tTe, 0.05, 1.0 );
  // Marques : fourches et chocs. Presque toutes au bas de la caisse et près des angles, dans tous les sens ; acier nu au fond des plus fortes.
  float tSol = vTole.x - 0.1, tBasse = 1.0 - smoothstep( 0.04, 0.5, tSol ), tCoin = 1.0 - smoothstep( 0.0, 0.17, tX ? uCoin.y - abs( vTole.w ) : uCoin.x - abs( vTole.z ) );
  float tMq = uTole.y * ( 0.05 + 0.5 * tBasse * tBasse + 0.24 * tCoin );
  float tR = max( max( tTrait( tO, 0.15, 3.0, tPx, tMq, 1.0 ), tTrait( mat2( 0.8, 0.6, -0.6, 0.8 ) * tO, 0.083, 11.0, tPx, tMq * 1.1, 1.0 ) ), max( tTrait( mat2( 0.28, -0.96, 0.96, 0.28 ) * tO, 0.052, 23.0, tPx, tMq * 1.2, 1.0 ), tTrait( mat2( 0.6, 0.8, -0.8, 0.6 ) * tO, 0.11, 31.0, tPx, tMq * 0.8, 1.0 ) ) );
  // Frottements : bandes de quelques millimètres, longues de 10 à 30 cm, ternes et hachées par le grain de la tôle.
  float tFr = max( tTrait( tO, 0.37, 47.0, tPx, tMq * 0.62, 5.0 ), tTrait( mat2( 0.45, 0.89, -0.89, 0.45 ) * tO, 0.29, 61.0, tPx, tMq * 0.5, 4.0 ) );
  tFr *= smoothstep( 0.34, 0.66, 0.6 * tFbm( tO * 70.0 ) + 0.4 * tVal( tO * 260.0 ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 1.2 + vec3( 0.045, 0.034, 0.03 ), 0.75 * tFr );
  diffuseColor.rgb = mix( diffuseColor.rgb, uFond * 1.1, 0.7 * smoothstep( 0.62, 0.9, tFr ) );
  roughnessFactor = clamp( roughnessFactor + 0.2 * tFr, 0.05, 1.0 );
  diffuseColor.rgb = mix( diffuseColor.rgb, mix( diffuseColor.rgb * 1.35 + 0.015, uFond * 1.25, smoothstep( 0.35, 0.8, tR ) ), 0.8 * tR );
  metalnessFactor = mix( metalnessFactor, 0.25, smoothstep( 0.45, 0.9, tR ) );
  // Arêtes frottées : peinture amincie sur quelques millimètres, puis métal terni par endroits seulement.
  diffuseColor.rgb *= 1.0 + 0.14 * ( 1.0 - smoothstep( 0.0, 0.006, tVif ) );
  float tA = uTole.w * smoothstep( 0.05, 0.3, n1 + 0.4 * n2 + 0.12 * tBasse ) * ( 2.4 + 2.6 * tBasse );
  float tNu = ( 1.0 - smoothstep( tA * 0.6, tA + tPx * 0.7, tVif + n2 * tA ) ) * smoothstep( 0.0, 0.0002, tA );
  diffuseColor.rgb = mix( diffuseColor.rgb, uFond * ( 0.95 + 0.4 * n2 ), tNu );
  metalnessFactor = mix( metalnessFactor, 0.4, tNu );
  roughnessFactor = mix( roughnessFactor, 0.45, tNu );
  // Saleté. Bas de caisse : liseré de poussière rejaillie du sol, dense au pied, perdu en 6 à 12 cm. Aucune coulure :
  // la photo du coffre fermé n'en montre pas. Dessus : voile mince posé à plat, essuyé près des arêtes.
  float tMur = 1.0 - smoothstep( 0.55, 0.85, abs( tHaut ) );
  float tPied = 1.0 - smoothstep( -0.01, 0.13 + 0.12 * n1 + 0.09 * n0, tSol );
  float tD = uTole.z * tMur * 0.72 * tPied * tPied * ( 0.75 + 0.5 * n0 + 0.6 * n2 );
  tD = max( tD, 0.3 * uTole.z * smoothstep( 0.75, 0.97, tHaut ) * smoothstep( 0.0, 0.018, tVif ) * clamp( 0.65 + 1.5 * n0 + 0.6 * n1, 0.0, 1.0 ) );
  tD = clamp( tD, 0.0, 0.6 ) * ( 1.0 - 0.6 * tNu );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.33, 0.255, 0.19 ) * ( 1.0 + 0.3 * n2 ), tD );
  roughnessFactor = mix( roughnessFactor, 0.92, tD );
  tCC = ( 1.0 - tNu ) * ( 1.0 - min( 1.0, 1.3 * tD ) );
}`;

/** Réglages : voile (pente de la tôle), grain (0 à 0,4), bas (poussière, 0 à 1), arete (largeur usée, m), fond (couleur découverte). */
export function peindre(m, reglages = {}) {
  const r = { voile: 0.01, grain: 0.2, bas: 0.7, arete: 0.0008, fond: 0x7d7069, ...reglages };
  let programme = m.onBeforeCompile, cle = m.customProgramCacheKey;
  const actif = () => m.userData.fin && !m.userData.fin.usure;
  const suite = function (shader, renderer) {
    programme.call(m, shader, renderer);
    if (!actif()) return;
    shader.uniforms.uTole = { value: new THREE.Vector4(r.voile, r.grain, r.bas, r.arete) };
    shader.uniforms.uFond = { value: new THREE.Color(r.fond) };
    shader.uniforms.uCoin = { value: new THREE.Vector2(0.6096, 0.50165) }; // caisse de 48 × 39 1/2 po
    shader.vertexShader = shader.vertexShader
      .replace('varying vec3 vSurfP;', 'varying vec3 vSurfP;\nattribute vec4 aTole;\nattribute vec3 aVif;\nvarying vec4 vTole;\nvarying vec3 vVif;')
      .replace('vSurfP = position;', 'vSurfP = position;\nvTole = aTole;\nvVif = aVif;');
    shader.fragmentShader = shader.fragmentShader
      .replace('// Pente 3D (repère pièce)', `${PARS}\n// Pente 3D (repère pièce)`)
      .replace('#include <normal_fragment_begin>', `${FRAG}\n#include <normal_fragment_begin>`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
  material.clearcoat *= tCC;
#endif`);
  };
  Object.defineProperty(m, 'onBeforeCompile', { configurable: true, get: () => suite, set: (f) => { programme = f; } });
  const cleSuite = () => `${cle.call(m)}${actif() ? '-tole' : ''}`;
  Object.defineProperty(m, 'customProgramCacheKey', { configurable: true, get: () => cleSuite, set: (f) => { cle = f; } });
  m.userData.tole = true;
  m.userData.patine = true; // arêtes vives mesurées par avecPatine
  const clone = m.clone;
  m.clone = function () { return peindre(clone.call(m), r); };
  m.needsUpdate = true;
  return m;
}

let numero = 0;
/** Pose hauteur et numéro de pièce sur les maillages peints. L'objet est à sa place dans le coffre (sol à y = 0). */
export function situer(objet) {
  objet.updateMatrixWorld(true);
  const n = (numero = (numero + 0.381966) % 1), p = new THREE.Vector3();
  objet.traverse((o) => {
    if (!o.isMesh || !o.material.userData?.tole) return;
    const P = o.geometry.attributes.position, a = new Float32Array(P.count * 4);
    for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); a[i * 4] = p.y; a[i * 4 + 1] = n; a[i * 4 + 2] = p.x; a[i * 4 + 3] = p.z; }
    o.geometry.setAttribute('aTole', new THREE.BufferAttribute(a, 4));
  });
  return objet;
}
