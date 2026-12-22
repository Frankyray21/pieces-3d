// Patine de la vue d'ensemble : complète l'usure commune (« neuve et un peu sale ») sur les peintures de la Diamec.
// Tôle un peu voilée, arêtes plus claires où la peinture est mince, rares éclats aux coins, poussière de roc qui monte du sol
// et se pose sur les dessus, coulures. Bruits lus à deux échelles et dans deux axes tournés : aucun carreau ne se répète.
// Distances aux arêtes (dBord) et hauteur (haut) : attribut aUsure préparé par src/viewer/usure.js.
import * as THREE from 'three';

const PARS = /* glsl */`
uniform vec4 uPat;   // voile (pente), grain de teinte, saleté, largeur des éclats (m)
vec2 patB( vec2 q, float f, float o ) {
  return 0.5 * ( texture2D( uSurfTex, mat2( 0.83, 0.56, -0.56, 0.83 ) * q * f + o ).ba
    + texture2D( uSurfTex, mat2( 0.31, -0.95, 0.95, 0.31 ) * q * f * 0.618 + o * 2.3 ).ba );
}`;
const FRAG = /* glsl */`
if ( gl_FrontFacing ) {
  bool pX = sW.x >= sW.y && sW.x >= sW.z, pY = ! pX && sW.y >= sW.z;
  vec2 pQ = pX ? sP.zy : ( pY ? sP.xz : sP.xy );
  vec3 pU = pX ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 ), pV = pY ? vec3( 0.0, 0.0, 1.0 ) : vec3( 0.0, 1.0, 0.0 );
  float pPx = max( length( fwidth( pQ ) ), 1e-6 );
  sDelta += vSurfM * ( ( pU * ( sin( pQ.x * 8.3 + pQ.y * 2.9 ) + 0.6 * sin( pQ.x * 16.1 - pQ.y * 5.7 + 2.0 ) )
    + pV * ( sin( pQ.y * 7.1 - pQ.x * 3.1 + 1.0 ) + 0.6 * sin( pQ.y * 14.7 + pQ.x * 4.9 ) ) ) * uPat.x );
  vec2 b0 = patB( pQ, 0.83, 0.13 ) - 0.5, b1 = patB( pQ, 3.9, 0.47 ) - 0.5, b2 = patB( pQ, 19.0, 0.71 ) - 0.5;
  diffuseColor.rgb *= 1.0 + uPat.y * ( 0.7 * b0.x + 0.6 * b1.y + 0.7 * b2.y );
  roughnessFactor = clamp( roughnessFactor + 0.3 * b0.x + 0.3 * b1.x, 0.08, 1.0 );
  // arêtes : peinture mince, un peu plus claire et polie ; éclats rares, surtout vers le bas
  float pA = 1.0 - smoothstep( 0.0, 0.0045 + pPx, dBord );
  diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 1.28 + 0.012, pA * 0.75 );
  roughnessFactor = mix( roughnessFactor, 0.3, pA * 0.6 );
  float pL = uPat.w * smoothstep( 0.17, 0.3, b1.x + 0.5 * b2.y + 0.05 * ( 1.0 - smoothstep( 0.2, 1.1, haut ) ) ) * 2.0;
  float pE = ( 1.0 - smoothstep( pL * 0.7, pL + pPx * 0.6, dBord + b2.y * pL ) ) * smoothstep( 0.0, 0.0002, pL );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.17, 0.16, 0.15 ), pE * 0.85 );
  metalnessFactor = mix( metalnessFactor, 0.5, pE );
  // poussière de roc : dense au ras du sol, bord inégal, puis voile sur les dessus ; coulures sèches sur les flancs
  float pC = texture2D( uSurfTex, vec2( pQ.x * 2.9 + pQ.y * 0.23, pQ.y * 0.29 ) + 0.37 ).b - 0.5;
  float pB = 1.0 - smoothstep( 0.02, 1.15, haut + 0.75 * b0.x + 0.3 * b1.x + 0.35 * pC * vert );
  float pD = pB * pB * ( 0.42 + 0.9 * b1.y + 0.8 * b2.y );
  pD = max( pD, 0.27 * smoothstep( 0.35, 0.95, dessus ) * smoothstep( -0.22, 0.3, b0.x + 0.7 * b1.y + 0.4 * b2.y ) );
  pD = max( pD, 0.17 * vert * smoothstep( 0.13, 0.4, pC + 0.35 * b1.x ) * smoothstep( 0.0, 0.05, dBord ) );
  pD = max( pD, 0.32 * dessous * ( 0.6 + b0.x + b1.y ) );
  pD = clamp( pD * uPat.z, 0.0, 0.6 ) * ( 1.0 - 0.65 * pA );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.16, 0.148, 0.128 ) * ( 1.0 + 0.6 * b2.y ), pD );
  roughnessFactor = mix( roughnessFactor, 0.92, pD );
  usCC *= ( 1.0 - pE ) * ( 1.0 - min( 1.0, 1.4 * pD ) );
}`;

/** voile : pente de la tôle ; grain : teinte inégale ; sale : poussière (0 à 1) ; eclat : largeur des éclats (m). */
export function patiner(m, reglages = {}) {
  const r = { voile: 0.0, grain: 0.13, sale: 0.72, eclat: 0.0009, ...reglages };
  let programme = m.onBeforeCompile, cle = m.customProgramCacheKey;
  const actif = () => !!m.userData.fin?.usure; // seulement où l'usure commune a préparé arêtes et hauteurs
  const suite = (shader, renderer) => {
    programme.call(m, shader, renderer);
    if (!actif()) return;
    shader.uniforms.uPat = { value: new THREE.Vector4(r.voile, r.grain, r.sale, r.eclat) };
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${PARS}\nvoid main() {`)
      .replace('#include <normal_fragment_begin>', `${FRAG}\n#include <normal_fragment_begin>`);
  };
  Object.defineProperty(m, 'onBeforeCompile', { configurable: true, get: () => suite, set: (f) => { programme = f; } });
  const cleSuite = () => `${cle.call(m)}${actif() ? '-diamec' : ''}`;
  Object.defineProperty(m, 'customProgramCacheKey', { configurable: true, get: () => cleSuite, set: (f) => { cle = f; } });
  const clone = m.clone;
  m.clone = function () { return patiner(clone.call(m), r); };
  return m;
}
