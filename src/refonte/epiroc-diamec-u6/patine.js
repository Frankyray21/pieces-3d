// Patine de la vue d'ensemble : complète l'usure commune (« neuve et un peu sale ») sur les peintures de la Diamec.
// Tôle un peu voilée, arêtes plus claires où la peinture est mince, rares éclats aux coins, poussière de roc qui monte du sol
// et se pose sur les dessus, coulures étroites, éraflures fines. Aucune grande tache : les dépôts des angles (cordons, tour des
// têtes de vis) sont posés là où les pièces se touchent, dans base.js.
// Distances aux arêtes (dBord) et hauteur (haut) : attribut aUsure préparé par src/viewer/usure.js.
import * as THREE from 'three';

const PARS = /* glsl */`
uniform vec4 uPat;   // voile (pente), grain de teinte, saleté, largeur des éclats (m)
uniform float uPatN;   // dépôts ramenés au gris (poussière de roc sur une peinture anthracite)
vec2 patB( vec2 q, float f, float o ) {
  return 0.5 * ( texture2D( uSurfTex, mat2( 0.83, 0.56, -0.56, 0.83 ) * q * f + o ).ba
    + texture2D( uSurfTex, mat2( 0.31, -0.95, 0.95, 0.31 ) * q * f * 0.618 + o * 2.3 ).ba );
}
vec3 patH( vec2 c ) { vec3 h = fract( vec3( c.xyx ) * vec3( 0.1031, 0.1030, 0.0973 ) ); h += dot( h, h.yxz + 33.33 ); return fract( ( h.xxy + h.yzz ) * h.zyx ); }
// éraflures fines : au plus un trait par case, place, angle et longueur au hasard ; jamais plus fin qu'un pixel sans pâlir
float patE( vec2 q, float t, float part, float px ) {
  vec2 c = floor( q / t ), f = q / t - c; vec3 h = patH( c + 71.0 ), k = patH( c * 1.7 + 13.0 );
  float a = ( k.x - 0.5 ) * 2.2 + ( k.y > 0.8 ? 1.57 : 0.0 ), l = 0.08 + 0.24 * k.z * k.z;
  vec2 d = f - 0.34 - 0.32 * h.xy, u = vec2( cos( a ), sin( a ) );
  float s = dot( d, u ), w = 0.00045 / t, p = px / t, n = abs( dot( d, vec2( -u.y, u.x ) ) + 0.12 * s * s );
  return step( h.z, part ) * ( 1.0 - smoothstep( w, w + p, n ) ) * ( 1.0 - smoothstep( l * 0.6, l, abs( s ) ) ) * min( 1.0, 2.2 * w / p + 0.12 );
}
// coulures : filets verticaux étroits, nets en haut, qui se perdent vers le bas
float patC( vec2 q, float t, float part, float px ) {
  float i = floor( q.x / t ); vec2 r = vec2( i, floor( q.y / 0.62 + 7.31 * fract( i * 0.377 ) ) ); vec3 h = patH( r + 5.0 ), k = patH( r + 91.0 );
  float x = ( fract( q.x / t ) - 0.25 - 0.5 * h.x ) * t + 0.0016 * sin( q.y * 31.0 + h.y * 40.0 ), y = 1.0 - fract( q.y / 0.62 + 7.31 * fract( i * 0.377 ) ) - 0.08, l = 0.12 + 0.6 * k.x;
  float w = ( 0.0011 + 0.0028 * k.y ) * ( 1.0 - 0.45 * clamp( y / l, 0.0, 1.0 ) );
  return step( h.z, part ) * ( 1.0 - smoothstep( w * 0.5, w + px, abs( x ) ) ) * smoothstep( 0.0, 0.015, y ) * ( 1.0 - smoothstep( 0.15 * l, l, y ) ) * min( 1.0, 0.2 + w / px );
}`;
const FRAG = /* glsl */`
if ( gl_FrontFacing ) {
  bool pX = sW.x >= sW.y && sW.x >= sW.z, pY = ! pX && sW.y >= sW.z;
  vec2 pQ = pX ? sP.zy : ( pY ? sP.xz : sP.xy );
  vec3 pU = pX ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 ), pV = pY ? vec3( 0.0, 0.0, 1.0 ) : vec3( 0.0, 1.0, 0.0 );
  float pPx = max( length( fwidth( pQ ) ), 1e-6 );
  sDelta += vSurfM * ( ( pU * ( sin( pQ.x * 8.3 + pQ.y * 2.9 ) + 0.6 * sin( pQ.x * 16.1 - pQ.y * 5.7 + 2.0 ) )
    + pV * ( sin( pQ.y * 7.1 - pQ.x * 3.1 + 1.0 ) + 0.6 * sin( pQ.y * 14.7 + pQ.x * 4.9 ) ) ) * uPat.x );
  vec2 b1 = patB( pQ, 3.9, 0.47 ) - 0.5, b2 = patB( pQ, 19.0, 0.71 ) - 0.5, b3 = patB( pQ, 47.0, 0.29 ) - 0.5;
  // teinte : grain fin seulement, aucune grande tache
  diffuseColor.rgb *= 1.0 + uPat.y * ( 0.15 * b1.y + 0.6 * b2.y + 0.6 * b3.x );
  roughnessFactor = clamp( roughnessFactor + 0.12 * b1.x + 0.2 * b2.x, 0.08, 1.0 );
  // arêtes : peinture mince, un peu plus claire et polie ; éclats rares, surtout vers le bas
  float pA = 1.0 - smoothstep( 0.0, 0.0045 + pPx, dBord );
  diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 1.28 + 0.012, pA * 0.75 );
  roughnessFactor = mix( roughnessFactor, 0.3, pA * 0.6 );
  float pL = uPat.w * smoothstep( 0.17, 0.3, b1.x + 0.5 * b2.y + 0.05 * ( 1.0 - smoothstep( 0.2, 1.1, haut ) ) ) * 2.0;
  float pE = ( 1.0 - smoothstep( pL * 0.7, pL + pPx * 0.6, dBord + b2.y * pL ) ) * smoothstep( 0.0, 0.0002, pL );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.17, 0.16, 0.15 ), pE * 0.85 );
  metalnessFactor = mix( metalnessFactor, 0.5, pE );
  // éraflures : deux tailles, un peu plus pâles que la peinture
  float pR = max( patE( pQ, 0.21, 0.42, pPx ), 0.75 * patE( pQ * mat2( 0.8, 0.6, -0.6, 0.8 ) + 3.7, 0.12, 0.3, pPx ) ) * smoothstep( 0.0, 0.004, dBord );
  diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 0.45 + 0.2, 0.75 * pR );
  roughnessFactor = mix( roughnessFactor, 0.62, 0.7 * pR );
  // poussière de roc : voile continu au ras du sol (au-dessous d'un demi-mètre) ; poudre égale sur les dessus, essuyée près des arêtes ;
  // rares coulures étroites sur les flancs (les autres partent d'une pièce : coulure() de base.js) ; dessous gris
  float pB = 1.0 - smoothstep( 0.0, 0.52, haut + 0.05 * b1.x );
  float pG = smoothstep( -0.03, 0.13, b3.y + 0.7 * b2.y + 0.16 * pB - 0.05 );
  float pD = pB * pB * ( 0.5 + 0.35 * b2.y + 0.25 * b1.y );
  // dessus : film égal, un peu plus mince le long des plis et des rives, à peine rayé dans un sens (essuyages) ; pas de moucheté
  float pF = texture2D( uSurfTex, vec2( pQ.x * 0.23 + 0.3, pQ.y * 2.1 ) ).b * 0.6 + texture2D( uSurfTex, vec2( pQ.x * 0.7, pQ.y * 5.3 + 0.2 ) ).a * 0.4 - 0.5;
  pD = max( pD, smoothstep( 0.6, 0.97, dessus ) * smoothstep( 0.0, 0.06, dBord + 0.03 * b1.y ) * ( 0.42 + 0.7 * pF + 0.28 * b1.x + 0.12 * b2.y + 0.06 * pG ) );
  pD = max( pD, 0.42 * vert * patC( pQ, 0.085, 0.13, pPx ) );
  pD = max( pD, 0.32 * dessous * ( 0.7 + b2.y ) );
  pD = clamp( pD * uPat.z, 0.0, 0.6 ) * ( 1.0 - 0.65 * pA );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.16, 0.148, 0.128 ) * ( 1.0 + 0.6 * b2.y ), pD );
  roughnessFactor = mix( roughnessFactor, 0.92, pD );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.91, 1.005, 1.1 ) * dot( diffuseColor.rgb, vec3( 0.3, 0.55, 0.15 ) ), uPatN );
  usCC *= ( 1.0 - pE ) * ( 1.0 - min( 1.0, 1.4 * pD ) ) * ( 1.0 - 0.6 * pR );
}`;

/** voile : pente de la tôle ; grain : teinte inégale ; sale : poussière (0 à 1) ; eclat : largeur des éclats (m) ; neutre : dépôts gris (0 à 1). */
export function patiner(m, reglages = {}) {
  const r = { voile: 0.0, grain: 0.13, sale: 0.72, eclat: 0.0009, neutre: 0, ...reglages };
  let programme = m.onBeforeCompile, cle = m.customProgramCacheKey;
  const actif = () => !!m.userData.fin?.usure; // seulement où l'usure commune a préparé arêtes et hauteurs
  const suite = (shader, renderer) => {
    programme.call(m, shader, renderer);
    if (!actif()) return;
    shader.uniforms.uPat = { value: new THREE.Vector4(r.voile, r.grain, r.sale, r.eclat) };
    shader.uniforms.uPatN = { value: r.neutre };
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
