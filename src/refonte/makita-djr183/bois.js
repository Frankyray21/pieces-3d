// Bois des scènes de sciage : madriers bruts (3 × 8, 6 × 6 de calage) et 2 × 4 raboté.
//
// Le bois est débité dans un tronc : le programme calcule, au point vu, la distance au cœur de l'arbre ; les cernes se
// lisent donc juste sur toutes les faces, y compris celles que la scie vient d'ouvrir. Le fil est une couleur, jamais un
// relief : cernes de largeur et de force inégales, fondus des deux côtés, brouillés par la fibre, qui contournent les
// nœuds ; tronc ni rond ni droit. Bois brut : traits de la scie de moulin en travers ; bouts plus foncés, gercés.
import * as THREE from 'three';
import { withFinish } from '../../viewer/materials.js';

const MOYENNE = [0.62, 0.47, 0.29]; // teinte moyenne du bois (linéaire) : la matière la porte, le programme la module

const SOMMET_PARS = 'varying vec3 vSurfP;\nattribute vec3 aGrain;\nattribute vec3 aTronc;\nvarying vec3 vBois;\nvarying vec3 vFilB;';
const SOMMET = `vSurfP = position;
{ // Repère du tronc (mm) : deux axes en travers depuis le cœur, le troisième le long du fil.
  vec3 bA = normalize( aGrain ), bE = normalize( cross( bA, abs( bA.y ) < 0.9 ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 ) ) ), bQ = position * 1000.0 - aTronc;
  vBois = vec3( dot( bQ, bE ), dot( bQ, cross( bA, bE ) ), dot( bQ, bA ) ); vFilB = bA;
}`;

const PARS = /* glsl */`
varying vec3 vBois;
varying vec3 vFilB;
uniform vec4 uBa;   // cerne moyen (mm), force des cernes, traits de scie, saleté
uniform vec3 uBb;   // teinte (r, v, b)
float bH( vec3 p ) { p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.x + p.y ) * p.z ); }
float bB( vec3 p ) {
  vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( mix( bH( i ), bH( i + vec3( 1, 0, 0 ) ), f.x ), mix( bH( i + vec3( 0, 1, 0 ) ), bH( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
    mix( mix( bH( i + vec3( 0, 0, 1 ) ), bH( i + vec3( 1, 0, 1 ) ), f.x ), mix( bH( i + vec3( 0, 1, 1 ) ), bH( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z );
}
float bL( float x, float s ) { float i = floor( x ), f = x - i; return mix( bH( vec3( i, s, 1.7 ) ), bH( vec3( i + 1.0, s, 1.7 ) ), f * f * ( 3.0 - 2.0 * f ) ); }
float bVu( float f, float px ) { return 1.0 - smoothstep( 0.25, 0.8, f * px ); }
// Pente 3D (repère pièce)`;

const CORPS = /* glsl */`{
  vec3 T = vBois; float L = T.z, px = max( length( fwidth( T ) ) * 0.6, 1e-3 );
  float bout = smoothstep( 0.55, 0.9, abs( dot( sN, normalize( vFilB ) ) ) );
  // Cœur qui serpente, tronc un peu conique, cernes ovales et bossus.
  vec2 c = T.xy + 16.0 * ( vec2( bL( L / 260.0, 1.0 ), bL( L / 310.0 + 5.0, 2.0 ) ) - 0.5 );
  c.x *= 1.0 + 0.16 * ( bL( L / 900.0, 4.0 ) - 0.5 );
  float r = length( c ) + 0.012 * L + 9.0 * ( bB( vec3( c * 0.022, L * 0.0026 ) ) - 0.5 ) + 2.4 * ( bB( vec3( c * 0.09 + 7.0, L * 0.008 ) ) - 0.5 );
  // Nœud : une branche au plus par tronçon de 44 cm, partie du cœur ; les cernes la contournent.
  float nK = L / 440.0, nI = floor( nK ), nA = 6.2832 * bH( vec3( nI, 2.0, 9.0 ) ); vec2 nD = vec2( cos( nA ), sin( nA ) );
  float nS = dot( c, nD ), nR = 4.0 + 7.0 * bH( vec3( nI, 5.0, 3.0 ) ) + 0.03 * max( nS, 0.0 );
  float nQ = length( vec2( ( fract( nK ) - 0.25 - 0.5 * bH( vec3( nI, 7.0, 1.0 ) ) ) * 440.0 - 0.25 * nS, dot( c, vec2( - nD.y, nD.x ) ) ) ) + 1.2 * ( bB( T * 0.3 ) - 0.5 );
  float nY = step( 0.0, nS ) * step( 0.45, bH( vec3( nI, 1.0, 6.0 ) ) ) * ( 1.0 - bout );
  r += nY * 0.9 * nR * exp( - ( nQ * nQ ) / ( 3.2 * nR * nR ) );
  float noeud = nY * ( 1.0 - smoothstep( nR - 1.2, nR + 0.4, nQ ) ), autour = nY * smoothstep( 3.0 * nR, nR, nQ ) * ( 1.0 - noeud );
  // Cernes : largeur, force et finesse propres à chaque année.
  float t = r / uBa.x + 1.25 * bL( r / ( uBa.x * 3.3 ), 5.0 ) + 0.3 * bL( r / ( uBa.x * 1.5 ), 6.0 ), an = floor( t ), f = t - an;
  float fo = bH( vec3( an, 3.1, 7.7 ) ), la = 0.09 + 0.13 * bH( vec3( an, 8.3, 2.1 ) );
  float ete = exp( - ( f - 0.6 ) * ( f - 0.6 ) / ( la * la ) ) * ( 0.22 + 0.78 * fo * fo ), voit = 1.0 - smoothstep( 0.22, 0.7, fwidth( t ) );
  // Fibres : bruit très allongé dans le fil, à trois finesses.
  float f1 = ( bB( vec3( T.xy * 2.3, L * 0.05 ) ) - 0.5 ) * bVu( 2.3, px ), f2 = ( bB( vec3( T.xy * 0.75 + 7.0, L * 0.013 ) ) - 0.5 ) * bVu( 0.75, px );
  float f3 = bB( vec3( T.xy * 0.13 + 3.0, L * 0.0046 ) ) - 0.5, g1 = bB( vec3( T.xy * 0.024, L * 0.0021 ) + 13.0 ) - 0.5;
  if ( bout > 0.0 ) { f1 = mix( f1, ( bB( T * 2.1 ) - 0.5 ) * bVu( 2.1, px ), bout ); f2 = mix( f2, 0.6 * ( bB( T * 0.55 + 2.0 ) - 0.5 ), bout ); f3 *= 1.0 - bout; }
  ete = mix( 0.13, ete * clamp( 0.8 + 1.7 * f2 + 0.9 * f1, 0.0, 1.4 ), voit ) * ( 1.0 - 0.25 * bout );
  // Bois de printemps pâle, bois d'été roux ; cœur de l'arbre un peu plus chaud que l'aubier.
  vec3 k = mix( vec3( 1.10, 1.115, 1.13 ), vec3( 0.70, 0.565, 0.40 ), clamp( uBa.y * ete, 0.0, 1.0 ) );
  k *= mix( vec3( 1.0 ), vec3( 0.97, 0.90, 0.80 ), 0.75 * ( 1.0 - smoothstep( 52.0, 66.0, r + 14.0 * f3 ) ) );
  k *= 1.0 + 0.16 * f1 + 0.2 * f2 + 0.17 * f3 + 0.2 * g1;
  k = mix( k, k * vec3( 0.93, 0.85, 0.74 ), 0.8 * autour );
  float nC = 0.5 + 0.5 * sin( nQ * 2.6 + 2.0 * f1 );
  k = mix( k, vec3( 0.47, 0.30, 0.185 ) * ( 0.75 + 0.35 * nC * bVu( 0.5, px ) + 0.5 * f1 ) * ( 1.0 - 0.45 * smoothstep( nR - 2.2, nR - 0.3, nQ ) ), noeud );
  // Traits de la scie du moulin : en travers, un peu de biais, de pas inégal, par plages.
  float sc = L + 0.16 * T.x + 0.05 * T.y + 3.0 * f3, tr = ( bL( sc * 0.42, 11.0 ) - 0.5 ) * bVu( 0.42, px ) + 0.8 * ( bL( sc * 0.12, 12.0 ) - 0.5 );
  k *= 1.0 + uBa.z * tr * ( 0.35 + 1.1 * smoothstep( 0.35, 0.75, bB( T * vec3( 0.02, 0.02, 0.006 ) + 21.0 ) ) ) * ( 1.0 - bout );
  // Bout : la fibre coupée boit la lumière ; gerces en rayons, plus ouvertes près du cœur.
  if ( bout > 0.0 ) {
    float gz = 0.0;
    for ( int j = 0; j < 3; j ++ ) {
      float ja = float( j ), a = 1.9 * ( ja + 1.6 * bH( vec3( ja, floor( L / 900.0 ), 4.0 ) ) ); vec2 d = vec2( cos( a ), sin( a ) );
      float s = dot( c, d ), y = dot( c, vec2( - d.y, d.x ) ) + 2.6 * ( bL( s * 0.09, ja ) - 0.5 ) + 0.6 * ( bL( s * 0.5, ja + 9.0 ) - 0.5 );
      float s1 = 12.0 + 75.0 * pow( bH( vec3( ja, 3.0, floor( L / 900.0 ) ) ), 1.6 ), w = 0.3 * ( 1.0 - smoothstep( 0.25 * s1, s1, s ) );
      gz = max( gz, step( 2.0, s ) * ( 1.0 - smoothstep( w, w + px, abs( y ) ) ) * min( 1.0, 2.0 * w / px ) );
    }
    k *= mix( vec3( 1.0 ), vec3( 0.80, 0.755, 0.70 ), bout );
    k = mix( k, vec3( 0.24, 0.17, 0.11 ), 0.62 * gz * bout );
  }
  // Un peu sale : mains, bottes, poussière ; traînées dans le fil, jamais un nuage lisse.
  float s1 = bB( T * vec3( 0.016, 0.016, 0.007 ) + 31.0 ), s2 = bB( T * vec3( 0.12, 0.12, 0.035 ) + 5.0 ), s3 = bB( T * 0.7 );
  float sale = uBa.w * smoothstep( 0.5, 0.78, 0.5 * s1 + 0.32 * s2 + 0.18 * mix( 0.5, s3, bVu( 0.7, px ) ) );
  k = mix( k, vec3( 0.36, 0.38, 0.42 ), sale );
  diffuseColor.rgb *= k * uBb;
  roughnessFactor = clamp( roughnessFactor * ( 1.0 + 0.12 * f2 - 0.1 * ete + 0.1 * bout ), 0.4, 1.0 );
}`;

/** Ajoute le programme à une matière et à ses clones (survol, sélection, coupe), à la suite de celui du site. */
function debiter(m, o) {
  let programme = m.onBeforeCompile, cle = m.customProgramCacheKey;
  const cloner = m.clone, actif = () => m.userData.fin;
  const suite = function (sh, rendu) {
    programme.call(m, sh, rendu);
    if (!actif()) return;
    sh.uniforms.uBa = { value: new THREE.Vector4(o.cerne, o.force, o.scie, o.sale) };
    sh.uniforms.uBb = { value: new THREE.Vector3(...o.teinte) };
    sh.vertexShader = sh.vertexShader.replace('varying vec3 vSurfP;', SOMMET_PARS).replace('vSurfP = position;', SOMMET);
    sh.fragmentShader = sh.fragmentShader.replace('// Pente 3D (repère pièce)', PARS).replace('#include <normal_fragment_begin>', `${CORPS}\n#include <normal_fragment_begin>`);
  };
  Object.defineProperty(m, 'onBeforeCompile', { configurable: true, get: () => suite, set: (f) => { programme = f; } });
  const cleSuite = () => `${cle.call(m)}${actif() ? '-djr183-bois' : ''}`;
  Object.defineProperty(m, 'customProgramCacheKey', { configurable: true, get: () => cleSuite, set: (f) => { cle = f; } });
  m.clone = () => debiter(cloner.call(m), o);
  m.needsUpdate = true;
  return m;
}

const faits = new Map();
const bois = (nom, rugosite, o) => () => {
  if (!faits.has(nom)) {
    const m = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(...MOYENNE), metalness: 0, roughness: rugosite, specularIntensity: 0.4, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    m.name = `djr183-${nom}`;
    faits.set(nom, debiter(withFinish(m, 'woodPlaned', { grain: 0, large: 0, craie: 0, tint: 0, rough: 0, wave: 0, fine: 0.02, env: 0.5 }), o));
  }
  return faits.get(nom);
};
export const BOIS = {
  /** 3 × 8 brut, pris près du cœur. */
  madrier: bois('madrier', 0.84, { cerne: 4.2, force: 0.8, scie: 0.045, sale: 0.16, teinte: [1.0, 0.99, 0.97] }),
  /** 6 × 6 de calage : bois plus vieux, plus gris. */
  cale: bois('cale', 0.9, { cerne: 3.4, force: 0.7, scie: 0.07, sale: 0.42, teinte: [0.84, 0.82, 0.8] }),
  /** 2 × 4 raboté. */
  rabote: bois('rabote', 0.7, { cerne: 3.6, force: 0.75, scie: 0, sale: 0.08, teinte: [1.03, 1.04, 1.05] }),
};
