// Peinture d'atelier sur tôle du coffre : tôle un peu voilée, grain du pistolet, passes plus ou moins chargées, arêtes
// frottées, éraflures rares, poussière de roc sur les dessus et vers le bas. Tous les motifs sont lus à deux échelles sans
// commune mesure et dans des axes tournés : aucun carreau ne se répète sur les grandes faces.
// Données par sommet : distance aux arêtes vives (aVif, posée par `avecPatine`), hauteur au-dessus du sol et numéro de la
// pièce (aTole, posées par `situer`).
import { THREE } from '../_racks/coffre.js';

const PARS = /* glsl */`
varying vec2 vTole;
varying vec3 vVif;
uniform vec4 uTole;   // voile, grain, poussière du bas, arêtes (m)
uniform vec3 uFond;
// Bruit doux : deux lectures tournées. x : taches larges, y : grain.
vec2 toleBruit( vec2 q, float f, float o ) {
  return 0.5 * ( texture2D( uSurfTex, mat2( 0.83, 0.56, -0.56, 0.83 ) * q * f + o ).ba
    + texture2D( uSurfTex, mat2( 0.31, -0.95, 0.95, 0.31 ) * q * f * 0.618 + o * 2.3 ).ba );
}`;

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
  vec2 b0 = toleBruit( tQ, 0.9, tN ) - 0.5, b1 = toleBruit( tQ, 3.7, tN * 1.7 ) - 0.5, b2 = toleBruit( tQ, 17.0, tN * 0.7 ) - 0.5;
  // Grain du pistolet et passes : teinte et lustre un peu inégaux.
  float tL = texture2D( uSurfTex, vec2( tQ.x * 0.27 + tQ.y * 0.06, tQ.y * 1.3 ) + tN * 0.37 ).b - 0.5;
  float tT = 0.9 * b0.x + 0.5 * b1.y + 0.7 * b2.y + 0.5 * tL;
  diffuseColor.rgb *= 1.0 + uTole.y * tT;
  roughnessFactor = clamp( roughnessFactor * ( 1.0 + uTole.y * ( 1.4 * b0.x + 1.6 * b2.y + 0.8 * tL ) ), 0.05, 1.0 );
  // Éraflures : quelques traits fins et courts, par plages.
  float tR = texture2D( uSurfTex, mat2( 0.94, 0.34, -0.34, 0.94 ) * tQ * vec2( 1.1, 47.0 ) + tN ).a;
  tR = smoothstep( 0.79, 0.88, tR ) * smoothstep( 0.05, 0.16, b0.x + 0.4 * b1.x ) * ( 1.0 - smoothstep( 0.0008, 0.004, tPx ) * 0.7 );
  diffuseColor.rgb = mix( diffuseColor.rgb, mix( diffuseColor.rgb * 1.2, uFond, 0.4 ), tR * 0.4 );
  // Arêtes frottées : peinture amincie sur quelques millimètres, puis métal terni par endroits seulement.
  float tM = 0.5 + 1.6 * b1.x + 0.8 * b2.y;
  diffuseColor.rgb *= 1.0 + 0.16 * ( 1.0 - smoothstep( 0.0, 0.006, tVif ) );
  float tA = uTole.w * smoothstep( 0.42, 0.85, tM ) * 2.2;
  float tNu = ( 1.0 - smoothstep( tA * 0.6, tA + tPx * 0.7, tVif + b2.y * tA ) ) * smoothstep( 0.0, 0.0002, tA );
  diffuseColor.rgb = mix( diffuseColor.rgb, uFond * ( 0.9 + 0.5 * b2.y ), tNu );
  metalnessFactor = mix( metalnessFactor, 0.4, tNu );
  roughnessFactor = mix( roughnessFactor, 0.45, tNu );
  // Poussière de roc : voile sur les dessus ; vers le bas, de plus en plus dense, au bord inégal, en coulures sèches.
  float tC = texture2D( uSurfTex, vec2( tQ.x * 3.1 + tQ.y * 0.2, tQ.y * 0.31 ) + tN ).b - 0.5;
  float tB = 1.0 - smoothstep( 0.04, 0.66, vTole.x + 0.3 * b0.x + 0.16 * b1.x + 0.16 * tC );
  float tE = smoothstep( 0.17, 0.25, b2.y + 0.1 * b1.x ) * smoothstep( 0.0, 0.5, tB );
  float tD = uTole.z * ( tB * ( 0.25 + 0.5 * tB + 0.7 * tC + 0.8 * b1.y + 0.9 * b2.y ) + 0.2 * tE );
  tD = max( tD, 0.45 * uTole.z * smoothstep( 0.4, 0.95, tHaut ) * ( 0.6 + 1.2 * b0.x + 1.0 * b1.y + 0.7 * b2.y ) );
  tD = clamp( tD, 0.0, 0.75 ) * ( 1.0 - 0.6 * tNu ) * mix( 0.6, 1.0, smoothstep( 0.0, 0.006, tVif ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.235, 0.198, 0.165 ) * ( 1.0 + 0.5 * b2.y ), tD );
  roughnessFactor = mix( roughnessFactor, 0.94, tD );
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
