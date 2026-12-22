// Peinture d'atelier sur tôle du coffre : tôle un peu voilée, grain du pistolet, passes plus ou moins chargées, arêtes
// frottées, éraflures rares, poussière au pied de la caisse et sur les dessus. Tout vient d'un bruit calculé (sans texture) :
// aucun carreau ne se répète sur les grandes faces.
// Données par sommet : distance aux arêtes vives (aVif, posée par `avecPatine`), hauteur au-dessus du sol et numéro de la
// pièce (aTole, posées par `situer`).
import { THREE } from '../_racks/coffre.js';

const PARS = /* glsl */`
varying vec2 vTole;
varying vec3 vVif;
uniform vec4 uTole;   // voile, grain, poussière du bas, arêtes (m)
uniform vec3 uFond;
// Bruit calculé, sans texture : aucun carreau, donc aucun motif répété sur les grandes faces.
float tHas( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float tVal( vec2 p ) {
  vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( tHas( i ), tHas( i + vec2( 1.0, 0.0 ) ), f.x ), mix( tHas( i + vec2( 0.0, 1.0 ) ), tHas( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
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
  // Gondolement des grandes tôles : creux et bosses doux d'environ 40 cm, sans période, puis peau d'orange de la peinture.
  // (Une seule taille de bosse : avec des bosses dans les bosses, le reflet d'une rampe se défaisait en nuages.)
  float tE0 = tVal( tO * 2.4 ), tE1 = tVal( tO * 420.0 );
  vec2 tGo = ( vec2( tVal( tO * 2.4 + vec2( 0.1, 0.0 ) ), tVal( tO * 2.4 + vec2( 0.0, 0.1 ) ) ) - tE0 ) / 0.1;
  vec2 tPe = ( vec2( tVal( tO * 420.0 + vec2( 0.4, 0.0 ) ), tVal( tO * 420.0 + vec2( 0.0, 0.4 ) ) ) - tE1 ) * ( 1.0 - smoothstep( 0.0006, 0.002, tPx ) );
  sDelta += vSurfM * ( tU * ( 1.3 * uTole.x * tGo.x + 1.6 * uTole.x * tPe.x ) + tV * ( 1.3 * uTole.x * tGo.y + 1.6 * uTole.x * tPe.y ) );
  float n0 = tFbm( tO * 1.7 ) - 0.5, n1 = tFbm( tO * 7.0 + 3.0 ) - 0.5, n2 = tFbm( tO * 55.0 ) - 0.5;
  // Passes du pistolet : larges bandes à peine plus chargées ; le lustre change plus que la teinte.
  float tL = tVal( vec2( tO.x * 0.8, tO.y * 6.5 ) ) - 0.5;
  diffuseColor.rgb *= 1.0 + uTole.y * ( 0.26 * n0 + 0.12 * n1 + 0.1 * tL + 0.08 * n2 );
  roughnessFactor = clamp( roughnessFactor * ( 1.0 + uTole.y * ( 0.7 * n0 + 0.35 * n1 + 0.25 * tL ) ), 0.05, 1.0 );
  // Peinture ternie par plages (photo du coffre fermé) : bords mangés par le grain fin, plus pâle et plus mate.
  float tTe = smoothstep( 0.1, 0.24, tFbm( tO * vec2( 3.1, 2.3 ) + 41.0 ) - 0.5 + 0.22 * n2 + 0.25 * n1 ) * uTole.y;
  diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 1.12 + vec3( 0.022, 0.016, 0.014 ), 0.2 * tTe );
  roughnessFactor = clamp( roughnessFactor + 0.07 * tTe, 0.05, 1.0 );
  // Éraflures : rares, longues de 3 à 12 cm, chacune à sa place (une case sur sept en porte une).
  vec2 tG = mat2( 0.94, 0.34, -0.34, 0.94 ) * tO * vec2( 6.0, 9.0 ), tI = floor( tG ), tF = fract( tG ) - 0.5;
  float tAl = tHas( tI + 5.0 ), tInc = ( tHas( tI + 9.0 ) - 0.5 ) * 0.7;
  float tDi = abs( tF.y - 0.5 * ( tAl * 4.0 - floor( tAl * 4.0 ) - 0.5 ) - tInc * tF.x ) / 9.0;
  float tR = step( 0.86, tHas( tI ) ) * ( 1.0 - smoothstep( 0.0003, 0.0004 + tPx, tDi ) ) * smoothstep( 0.46, 0.2, abs( tF.x ) ) * min( 1.0, 0.0011 / tPx );
  diffuseColor.rgb = mix( diffuseColor.rgb, mix( diffuseColor.rgb * 1.25, uFond, 0.35 ), tR * 0.5 );
  // Arêtes frottées : peinture amincie sur quelques millimètres, puis métal terni par endroits seulement.
  diffuseColor.rgb *= 1.0 + 0.14 * ( 1.0 - smoothstep( 0.0, 0.006, tVif ) );
  float tA = uTole.w * smoothstep( 0.05, 0.3, n1 + 0.4 * n2 ) * 2.4;
  float tNu = ( 1.0 - smoothstep( tA * 0.6, tA + tPx * 0.7, tVif + n2 * tA ) ) * smoothstep( 0.0, 0.0002, tA );
  diffuseColor.rgb = mix( diffuseColor.rgb, uFond * ( 0.95 + 0.4 * n2 ), tNu );
  metalnessFactor = mix( metalnessFactor, 0.4, tNu );
  roughnessFactor = mix( roughnessFactor, 0.45, tNu );
  // Saleté. Bas de caisse : liseré de poussière rejaillie du sol, dense au pied, perdu en 6 à 12 cm. Aucune coulure :
  // la photo du coffre fermé n'en montre pas. Dessus : voile mince posé à plat, essuyé près des arêtes.
  float tMur = 1.0 - smoothstep( 0.55, 0.85, abs( tHaut ) ), tSol = vTole.x - 0.1;
  float tPied = 1.0 - smoothstep( -0.01, 0.075 + 0.07 * n1 + 0.05 * n0, tSol );
  float tD = uTole.z * tMur * 0.55 * tPied * tPied * ( 0.75 + 0.5 * n0 + 0.6 * n2 );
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
    shader.vertexShader = shader.vertexShader
      .replace('varying vec3 vSurfP;', 'varying vec3 vSurfP;\nattribute vec2 aTole;\nattribute vec3 aVif;\nvarying vec2 vTole;\nvarying vec3 vVif;')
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
    const P = o.geometry.attributes.position, a = new Float32Array(P.count * 2);
    for (let i = 0; i < P.count; i++) { a[i * 2] = p.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).y; a[i * 2 + 1] = n; }
    o.geometry.setAttribute('aTole', new THREE.BufferAttribute(a, 2));
  });
  return objet;
}
