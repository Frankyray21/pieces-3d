// Surface de la poubelle : tôle d'acier roulée peinte en noir (demande du client, les plans laissent la couleur en blanc),
// neuve et un peu sale. Tout est calculé dans le repère de la pièce, aucune géométrie ajoutée :
//   virole   : méplats verticaux du roulage et bords du joint restés plus plats (relief dessiné dans la normale : le rayon reste
//              celui du plan) ;
//   parois   : traits verticaux où la jupe du couvercle frotte, poussière qui monte du pied, quelques rayures ;
//   dessus   : fine poussière de roc, essuyée par la main autour de la poignée, retenue au pied des soudures ;
//   poignée  : peinture lustrée là où on la prend ;
//   chants   : arête cassée où le film de peinture est plus mince, trait continu et discret.
import * as THREE from 'three';
import * as K from '../_racks/acier.js';

const PARS = /* glsl */`varying float vHaut;
uniform vec4 uTole;   // genre (0 virole, 1 dessus, 2 jupe, 3 poignée, 4 fond et anneau, 5 soudure), poussière, pied, rayures
vec2 tBruit( vec2 q ) { return texture2D( uSurfTex, q ).ba; }
float tAlea( float n ) { return fract( sin( n * 91.345 + 7.13 ) * 47453.5453 ); }
// Rayures isolées : segments fins, de longueur, de force et de direction inégales. b = étendue (m), a = éventail (rad).
float tRaies( vec2 q, vec2 b, float a0, float a, float g, float px ) {
  float s = 0.0;
  for ( int i = 0; i < 11; i ++ ) {
    float k = float( i ) + g * 17.0, t = a0 + ( tAlea( k ) - 0.5 ) * a, l = 0.006 + 0.03 * tAlea( k + 0.3 ) * tAlea( k + 0.7 );
    vec2 d = q - ( vec2( tAlea( k + 0.1 ), tAlea( k + 0.2 ) ) - 0.5 ) * b, u = vec2( cos( t ), sin( t ) );
    float x = dot( d, u ), y = dot( d, vec2( - u.y, u.x ) ) + x * x * ( tAlea( k + 0.5 ) - 0.5 ) * 1.4;
    float w = 0.00014 + 0.00016 * tAlea( k + 0.6 );
    s = max( s, ( 1.0 - smoothstep( w, w + px, abs( y ) ) ) * min( 1.0, w * 2.5 / px ) * smoothstep( l, l * 0.55, abs( x ) ) * ( 0.2 + 0.5 * tAlea( k + 0.4 ) ) );
  }
  return s;
}
// Pente du roulage : passes de rouleaux inégales, le long de la circonférence a (m) ; fondue d'une passe à l'autre.
float tRouleau( float a ) {
  float s = 0.0;
  for ( int i = 0; i < 3; i ++ ) { float f = i == 0 ? 17.0 : ( i == 1 ? 31.0 : 58.0 ), x = a * f + float( i ) * 3.7, n = floor( x ), t = fract( x ); s += mix( tAlea( n + float( i ) * 53.0 ) - 0.5, tAlea( n + 1.0 + float( i ) * 53.0 ) - 0.5, smoothstep( 0.25, 0.75, t ) ) * ( i == 2 ? 0.45 : 1.0 ); }
  return s;
}
// Pente 3D (repère pièce)`;

const CORPS = /* glsl */`{
  float tG = uTole.x, tPx = max( length( fwidth( sP ) ) * 0.7, 1e-5 );
  float tParoi = 1.0 - smoothstep( 0.35, 0.6, abs( sN.y ) ), tHaut = smoothstep( 0.6, 0.9, sN.y ), tR = length( sP.xz );
  // Paroi déroulée ; la coupure de l'angle tombe sur le joint de la virole (−Z).
  vec2 tQ = tG == 3.0 ? ( abs( sN.y ) > 0.6 ? sP.xz : sP.xy ) : ( tParoi > 0.5 ? vec2( atan( sP.x, sP.z ) * 0.181, sP.y ) : sP.xz );
  float gFin = tBruit( tQ * 37.0 + 0.21 ).y, gMoy = tBruit( tQ * 9.7 + 0.43 ).y, gLarge = tBruit( tQ * 1.13 + 0.17 ).x;
  float tUse = 0.0, tPous = 0.0, tPoli = 0.0;
  if ( tParoi > 0.5 && tG != 3.0 ) {
    // Frottement de la jupe à la pose du couvercle : traits verticaux, par paquets, sur les quatre derniers pouces.
    if ( tG == 0.0 ) {
      float tB = smoothstep( 0.575, 0.60, sP.y + 0.03 * ( tBruit( vec2( tQ.x * 5.3, 0.37 ) ).x - 0.5 ) ) * step( 0.17, length( vec2( tR, 0.0 ) ) );
      float tV = tBruit( vec2( tQ.x * 21.0, sP.y * 0.8 ) + 0.3 ).y;
      tUse += 0.16 * tB * smoothstep( 0.4, 0.95, tV ) * smoothstep( 0.42, 0.66, tBruit( vec2( tQ.x * 3.1, 0.81 ) ).x );
    }
    // Terre du sol : haute d'un côté (celui qui faisait face au passage), presque absente de l'autre ; bord inégal, fondu.
    float tA = atan( sP.x, sP.z ), tCote = 0.5 + 0.32 * sin( tA + 0.9 ) + 0.18 * sin( 2.0 * tA + 2.6 );
    float tB1 = tBruit( vec2( tQ.x * 2.7, 0.11 ) ).x, tB2 = tBruit( vec2( tQ.x * 8.3, vHaut * 1.1 + 0.3 ) ).x;
    float tH = vHaut / ( 0.012 + 0.14 * tCote * ( 0.45 + 0.75 * tB1 + 0.35 * ( tB2 - 0.5 ) ) );
    tPous += uTole.z * exp( - tH * tH * 0.9 ) * ( 0.35 + 0.65 * tCote ) * ( 0.86 + 0.22 * ( gMoy - 0.5 ) + 0.16 * ( gFin - 0.5 ) );
    // Quelques éclaboussures séchées, seulement du côté sale.
    tPous += uTole.z * 0.45 * smoothstep( 0.86, 0.9, tBruit( tQ * 4.3 + 0.67 ).y ) * smoothstep( 0.55, 0.8, tCote ) * exp( - vHaut / 0.1 );
    if ( tG == 0.0 ) {
      // Un peu de terre dans le joint ouvert ; crasse sous le bord de la jupe du couvercle, qui la garde de l'essuyage (bas de la jupe à 3 13/16 po du bord du haut).
      float tJ = abs( atan( sP.x, - sP.z ) ) * 0.181;
      tPous += 0.1 * ( 1.0 - smoothstep( 0.0009, 0.0022 + tPx, tJ ) ) * step( sP.z, 0.0 ) * step( tJ, 0.0011 );
      diffuseColor.rgb *= 1.0 - 0.75 * smoothstep( 0.578, 0.5868, sP.y );
    }
    // Voile très léger partout : la peinture n'est jamais tout à fait nette.
    tPous += uTole.y * 0.10 * ( 0.7 + 0.6 * gFin );
    tUse += uTole.w * tRaies( vec2( tQ.x, sP.y - ( tG == 0.0 ? 0.33 : - 0.045 ) ), vec2( 1.12, tG == 0.0 ? 0.6 : 0.09 ), 0.25, 2.2, tG, tPx );
  }
  if ( tHaut > 0.0 && tG != 5.0 ) {
    float tD = uTole.y * ( 0.62 + 0.30 * ( gFin - 0.5 ) + 0.34 * ( gMoy - 0.5 ) + 0.22 * ( gLarge - 0.5 ) );
    if ( tG == 1.0 ) {
      // Poignée : pieds à x = −0,1143 m, z = ± 0,0754 m. La main passe dessous et essuie ; la poussière reste aux soudures.
      vec2 tM = ( sP.xz - vec2( - 0.1143, 0.0 ) ) * vec2( 17.0, 13.5 );
      float tE = exp( - dot( tM, tM ) * ( 0.75 + 0.5 * tBruit( sP.xz * vec2( 2.3, 17.0 ) ).y ) );
      tD *= 1.0 - 0.72 * tE;
      vec2 tP = vec2( max( abs( sP.x + 0.1143 ) - 0.0127, 0.0 ), abs( abs( sP.z ) - 0.0754 ) );
      tD += uTole.y * 0.5 * exp( - length( tP ) / 0.0035 ) * ( 0.5 + gFin );
      // Traces de glissement d'un gant, du bord vers la poignée.
      float tS = smoothstep( 0.55, 0.8, tBruit( vec2( sP.x * 1.3, sP.z * 23.0 ) + 0.4 ).y ) * exp( - pow( ( sP.x + 0.155 ) / 0.028, 2.0 ) ) * smoothstep( 0.075, 0.02, abs( sP.z ) );
      tD *= 1.0 - 0.22 * tS;
      tUse += uTole.w * tRaies( sP.xz, vec2( 0.31 ), 0.6, 3.6, 4.0, tPx );
    }
    if ( tG == 4.0 && tR < 0.176 ) tD = uTole.y * ( 1.0 + 0.8 * ( gMoy - 0.5 ) + 0.5 * ( gFin - 0.5 ) ) * ( 0.75 + 0.6 * smoothstep( 0.13, 0.178, tR ) );
    tPous += tHaut * max( tD, 0.0 );
  }
  if ( tG == 3.0 ) { tPoli = smoothstep( 0.035, 0.0, abs( sP.z ) - 0.028 ) * smoothstep( 0.04, 0.052, sP.y ); tPous *= 1.0 - 0.85 * tPoli; }
  if ( tG == 5.0 ) { tPous = uTole.y * ( 0.35 + 0.7 * smoothstep( 0.4, 0.8, gFin ) ) + uTole.z * exp( - vHaut / 0.05 ) * 0.5; }
  // Chants : la peinture tire sur l'arête, filet gris continu et inégal.
  float tVif = ( 1.0 - max( max( vPatVif.x, vPatVif.y ), vPatVif.z ) ) * 0.02;
  float tF = 0.00022 + 0.0003 * tBruit( tQ * 3.3 + 0.9 ).x;
  if ( tG != 5.0 ) tUse += 0.42 * ( 1.0 - smoothstep( tF, tF + tPx, tVif ) ) * min( 1.0, tF * 2.0 / tPx ) * ( 0.55 + 0.6 * gMoy );
  tUse = clamp( tUse, 0.0, 0.75 ); tPous = clamp( tPous, 0.0, 0.85 );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.23, 0.232, 0.236 ), tUse );
  roughnessFactor = mix( roughnessFactor, 0.5, tUse );
  roughnessFactor = mix( roughnessFactor, roughnessFactor * 0.72, tPoli );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.265, 0.245, 0.215 ) * ( 0.88 + 0.24 * gFin ), tPous );
  roughnessFactor = mix( roughnessFactor, 0.95, tPous );
  patCC *= ( 1.0 - min( 1.0, tPous * 1.15 ) ) * ( 1.0 - 0.6 * tUse );
}
#include <lights_physical_fragment>`;

// Méplats du roulage, dans la normale : verticaux sur la virole (0) et la jupe (2) ; les rouleaux ne prennent pas les bords,
// la tôle reste plus plate sur environ 1 1/2 po de part et d'autre du joint de la virole.
const ROULAGE = /* glsl */`if ( uTole.x == 0.0 || uTole.x == 2.0 ) {
  float rP = 1.0 - smoothstep( 0.35, 0.6, abs( sN.y ) ), rA = atan( sP.x, - sP.z ), rL = rA * 0.181;
  float rT = 0.12 * tRouleau( rL + 9.0 * uTole.x + 0.002 * sin( sP.y * 7.0 ) + 40.0 );
  if ( uTole.x == 0.0 ) rT += 0.16 * ( rL / 0.038 ) * exp( - pow( rL / 0.038, 2.0 ) ) * -1.0;
  else rT *= 0.7;
  sDelta += vSurfM * ( normalize( vec3( - sP.z, 0.0, sP.x ) + 1e-6 ) * rT * rP );
}
#include <normal_fragment_maps>`;

/** Ajoute la surface à une matière et à ses clones (survol, sélection, coupe) : même mécanique que _racks/acier.js. */
function surface(m, v) {
  let programme = m.onBeforeCompile, cle = m.customProgramCacheKey;
  const cloner = m.clone, actif = () => m.userData.fin;
  const suite = function (sh, r) {
    programme.call(m, sh, r);
    if (!actif()) return;
    sh.uniforms.uTole = { value: new THREE.Vector4(...v) };
    sh.vertexShader = sh.vertexShader.replace('varying vec3 vSurfP;', 'varying vec3 vSurfP;\nattribute float aHaut;\nvarying float vHaut;')
      .replace('vSurfP = position;', 'vSurfP = position;\nvHaut = aHaut;');
    sh.fragmentShader = sh.fragmentShader.replace('// Pente 3D (repère pièce)', PARS).replace('#include <lights_physical_fragment>', CORPS)
      .replace('#include <normal_fragment_maps>', ROULAGE);
  };
  Object.defineProperty(m, 'onBeforeCompile', { configurable: true, get: () => suite, set: (f) => { programme = f; } });
  const cleSuite = () => `${cle.call(m)}${actif() ? '-tole' : ''}`;
  Object.defineProperty(m, 'customProgramCacheKey', { configurable: true, get: () => cleSuite, set: (f) => { cle = f; } });
  m.userData.bas = true; // K.appreter calcule la hauteur au-dessus du sol (aHaut)
  m.clone = () => surface(cloner.call(m), v);
  return m;
}

const GENRES = { virole: [0, 0.3, 0.6, 0.45], dessus: [1, 0.2, 0, 0.5], jupe: [2, 0.3, 0, 0.45], poignee: [3, 0.3, 0, 0], fond: [4, 0.42, 0.5, 0], soudure: [5, 0.3, 0.5, 0] };
const faites = new Map();
/** Peinture noire satinée de la pièce `genre`. */
export function noir(genre) {
  let m = faites.get(genre);
  if (!m) {
    const s = genre === 'soudure';
    // La patine d'outil ne sert ici que de support (distances aux arêtes) : ses taches faisaient des nuages.
    m = surface(K.matiere(`poubelle-${genre}`, 'black', { color: 0x2e3033, roughness: s ? 0.48 : 0.38, clearcoat: s ? 0.5 : 0.85, clearcoatRoughness: s ? 0.35 : 0.2 }, 'paintDark',
      { env: 3.4, fine: 0.014, fs: 30, wave: 0.007, cs: 2.2, tint: 0.02, rough: 0.05, tache: 0.4, large: 0.05, craie: 0 },
      { arete: 0, eclats: 0, eraflures: 0, poussiere: 0, crasse: 0, f: 0.4 }), GENRES[genre]);
    faites.set(genre, m);
  }
  return m;
}
