// Surface dessinée par un bruit calculé (aucune texture, donc aucun motif qui se répète), partagée par la boîte à lunch et
// le niveau à degrés. Le code reçu lit sP (position dans la pièce, m), gQ (deux coordonnées dans le plan de la face), gU et
// gV (leurs axes), gPx (taille d'un pixel, m) ; il règle diffuseColor, roughnessFactor, metalnessFactor, sDelta et gCC.
import { THREE } from './coffre.js';

const PARS = /* glsl */`
float gHas( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float gVal( vec2 p ) {
  vec2 i = floor( p ), f = fract( p ); f = f * f * f * ( f * ( f * 6.0 - 15.0 ) + 10.0 );
  return mix( mix( gHas( i ), gHas( i + vec2( 1.0, 0.0 ) ), f.x ), mix( gHas( i + vec2( 0.0, 1.0 ) ), gHas( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
}
float gFbm( vec2 p ) { return 0.55 * gVal( p ) + 0.29 * gVal( mat2( 1.62, 1.18, -1.18, 1.62 ) * p + 7.3 ) + 0.16 * gVal( mat2( 1.1, 3.9, -3.9, 1.1 ) * p + 19.1 ); }
/** Pente d'un relief de bosses de taille 1. */
vec2 gPente( vec2 p ) { float a = gFbm( p ); return vec2( gFbm( p + vec2( 0.12, 0.0 ) ) - a, gFbm( p + vec2( 0.0, 0.12 ) ) - a ) / 0.12; }
/** Éraflures rares, chacune à sa place : part des cases touchées, demi-largeur (m), taille de case (1/m). */
float gRaies( vec2 q, float a, float part, float e, vec2 f, float px ) {
  vec2 r = mat2( cos( a ), sin( a ), -sin( a ), cos( a ) ) * q * f, i = floor( r ), t = fract( r ) - 0.5;
  float h = gHas( i + 5.0 ), d = abs( t.y - 0.5 * ( fract( h * 7.0 ) - 0.5 ) - ( gHas( i + 9.0 ) - 0.5 ) * 0.7 * t.x ) / f.y;
  return step( 1.0 - part, gHas( i ) ) * ( 1.0 - smoothstep( e * 0.4, e + px, d ) ) * smoothstep( 0.46, 0.15, abs( t.x ) ) * min( 1.0, 2.5 * e / px );
}`;

const PLAN = /* glsl */`
float gCC = 1.0;
if ( gl_FrontFacing ) {
  bool gX = sW.x >= sW.y && sW.x >= sW.z, gY = ! gX && sW.y >= sW.z;
  vec2 gQ = gX ? sP.zy : ( gY ? sP.xz : sP.xy );
  vec3 gU = gX ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 ), gV = gY ? vec3( 0.0, 0.0, 1.0 ) : vec3( 0.0, 1.0, 0.0 );
  float gPx = max( length( fwidth( sP ) ), 1e-6 );`;

/**
 * Ajoute `code` (GLSL) à une matière à finition et à ses clones ; `cle` nomme la variante. `reflet` (facultatif) : GLSL placé juste
 * après la lecture du studio (radiance), pour un métal qui ne renvoie pas la lumière en rond.
 */
export function grain(m, cle, code, reflet = '') {
  let programme = m.onBeforeCompile, cleDe = m.customProgramCacheKey;
  const actif = () => m.userData.fin && !m.userData.fin.usure;
  const suite = function (shader, renderer) {
    programme.call(m, shader, renderer);
    if (!actif()) return;
    shader.fragmentShader = shader.fragmentShader
      .replace('// Pente 3D (repère pièce)', `${PARS}\n// Pente 3D (repère pièce)`)
      .replace('#include <normal_fragment_begin>', `${PLAN}\n${code}\n}\n#include <normal_fragment_begin>`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
  material.clearcoat *= gCC;
#endif`);
    if (reflet) shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>\n${reflet}`);
  };
  Object.defineProperty(m, 'onBeforeCompile', { configurable: true, get: () => suite, set: (f) => { programme = f; } });
  const cleSuite = () => `${cleDe.call(m)}${actif() ? `-grain-${cle}` : ''}`;
  Object.defineProperty(m, 'customProgramCacheKey', { configurable: true, get: () => cleSuite, set: (f) => { cleDe = f; } });
  m.clone = function () { return grain(new m.constructor().copy(m), cle, code, reflet); };
  m.needsUpdate = true;
  return m;
}
export { THREE };
