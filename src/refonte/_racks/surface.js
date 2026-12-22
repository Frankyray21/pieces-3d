// Surface d'atelier des petits assemblages en acier : peinture ou zinc neufs et un peu sales. Chaque trace a une cause :
//   poussière : ce qui se dépose sur les faces tournées vers le haut, reste au pied des soudures et remonte du plancher ;
//   usure     : film mince sur l'arête, éclats rares, métal frotté là où l'outil porte (réglage « contact ») ;
//   zinc      : fleurage fin, en cellules, à peine contrasté, le même sur toutes les faces d'un tube.
// Aucune géométrie ajoutée ; distances aux arêtes de patine-outils.js, hauteur au-dessus du sol de acier.js.
import * as THREE from 'three';
import * as K from './acier.js';

const PARS = /* glsl */`varying float vHaut;
uniform vec4 uAcA;   // poussière : dessus, angles, pied ; hauteur du pied (m)
uniform vec4 uAcB;   // arête (m), contact, rayures, variation de teinte
uniform vec4 uAcM;   // fond : métal, rugosité ; fleurage ; éclats
uniform vec4 uAcV;   // voile de poussière sur les parois, coulures, bord fondu de la portée, éclaboussures (tous nuls par défaut)
uniform float uAcR;  // part du fleurage dans la rugosité (1,6 par défaut)
uniform float uAcE;  // échelle des grandes plages (1 = pièce de deux mètres)
uniform vec3 uAcFond;
uniform vec3 uAcTerre;
#define aTri( f, o ) ( sW.x * texture2D( uSurfTex, sP.zy * ( f ) + ( o ) ).ba + sW.y * texture2D( uSurfTex, sP.xz * ( f ) + ( o ) * 1.7 ).ba + sW.z * texture2D( uSurfTex, sP.xy * ( f ) + ( o ) * 2.3 ).ba )
vec2 aHasard( vec2 p ) { return fract( sin( vec2( dot( p, vec2( 127.1, 311.7 ) ), dot( p, vec2( 269.5, 183.3 ) ) ) ) * 43758.5453 ); }
// Fleurage : une valeur par cristal (cellules de Voronoï de 6 à 12 mm).
float aFleur( vec2 q ) {
  vec2 n = floor( q ), f = q - n; float d = 9.0, v = 0.0;
  for ( int j = -1; j <= 1; j ++ ) for ( int i = -1; i <= 1; i ++ ) {
    vec2 g = vec2( float( i ), float( j ) ), r = g + aHasard( n + g ) - f; float e = dot( r, r );
    if ( e < d ) { d = e; v = aHasard( n + g + 7.0 ).x; }
  }
  return v - 0.5;
}
// Rayures isolées, une chance sur trois par case de 9 cm : segment fin, longueur et direction inégales.
float aRaies( vec2 q, float px ) {
  vec2 c = floor( q / 0.09 ), h = aHasard( c ), k = aHasard( c + 31.0 );
  if ( h.x > 0.34 ) return 0.0;
  vec2 d = q - ( c + 0.3 + 0.4 * k ) * 0.09; float t = h.y * 6.283, l = 0.006 + 0.02 * k.x;
  float x = dot( d, vec2( cos( t ), sin( t ) ) ), y = dot( d, vec2( - sin( t ), cos( t ) ) ) + x * x * ( k.y - 0.5 ) * 3.0, w = 0.00016;
  return ( 1.0 - smoothstep( w, w + px, abs( y ) ) ) * min( 1.0, w * 2.5 / px ) * smoothstep( l, l * 0.5, abs( x ) ) * ( 0.35 + 0.5 * k.y );
}
// Pente 3D (repère pièce)`;

const CORPS = /* glsl */`{
  float px = max( length( fwidth( sP ) ) * 0.7, 1e-5 );
  float haut = dot( normalize( vSurfM * sN ), normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) );
  float vif = ( 1.0 - max( max( vPatVif.x, vPatVif.y ), vPatVif.z ) ) * 0.02, creux = ( 1.0 - max( max( vPatCreux.x, vPatCreux.y ), vPatCreux.z ) ) * 0.02;
  float large = 0.5 * ( aTri( 0.93 * uAcE, 0.21 ).x + texture2D( uSurfTex, vec2( sP.x + 0.7 * sP.z, sP.y - 0.4 * sP.z ) * 0.61 * uAcE + 0.4 ).b ), moy = aTri( 7.3, 0.47 ).y, fin = aTri( 43.0, 0.13 ).y;
  vec2 q = sW.x >= sW.y && sW.x >= sW.z ? sP.zy : ( sW.y >= sW.z ? sP.xz : sP.xy );
  diffuseColor.rgb *= 1.0 + uAcB.w * ( large - 0.5 );
  roughnessFactor = clamp( roughnessFactor * ( 1.0 + 1.3 * uAcB.w * ( large - 0.5 ) + 0.25 * uAcB.w * ( fin - 0.5 ) ), 0.05, 1.0 );
  if ( uAcM.z > 0.0 ) {
    float z = aFleur( q * 118.0 ) * ( 1.0 - smoothstep( 0.0015, 0.006, px ) );
    diffuseColor.rgb *= 1.0 + uAcM.z * z;
    roughnessFactor = clamp( roughnessFactor * ( 1.0 - uAcR * uAcM.z * z ), 0.05, 1.0 );
  }
  // Arête : le film tire et laisse un liseré clair, continu ; l'acier ne paraît que par éclats, rares et petits.
  float w = uAcB.x * ( 0.5 + large ), lis = uAcB.x > 0.0 ? ( 1.0 - smoothstep( w, w + px, vif ) ) * min( 1.0, 2.0 * w / px ) : 0.0;
  diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 1.25 + uAcFond * 0.12, 0.6 * lis );
  float ecl = aTri( 19.0, 0.71 ).y * 0.6 + moy * 0.4 - vif * 45.0;
  float nu = uAcM.w * smoothstep( 0.735, 0.76, ecl );
  // Portée de l'outil : la peinture s'amincit puis laisse voir l'acier, au milieu de la face tournée vers le haut.
  float port = uAcB.y * smoothstep( 0.75, 0.97, haut );
  nu = max( nu, smoothstep( 0.5 - 0.12 * uAcV.z, 0.72 + 0.3 * uAcV.z, port * 0.85 + ( moy - 0.5 ) * 0.55 + ( fin - 0.5 ) * 0.4 ) );
  nu = max( nu, 0.55 * uAcB.z * aRaies( q, px ) );
  // Poussière de roc.
  float des = smoothstep( 0.25, 0.9, haut ) * ( 0.72 + 0.7 * ( large - 0.5 ) + 0.28 * ( moy - 0.5 ) + 0.3 * ( fin - 0.5 ) ) * mix( 0.45, 1.0, smoothstep( 0.0, 0.004, vif ) );
  float ang = exp( - creux / 0.0022 ) * ( 0.35 + 0.9 * large );
  float bord = texture2D( uSurfTex, vec2( sP.x * 1.31 + sP.z * 0.83, 0.37 + sP.y * 0.11 ) ).b;
  float pied = exp( - vHaut / max( uAcA.w * ( 0.3 + 1.4 * bord ), 1e-4 ) ) * ( 0.75 + 0.5 * ( fin - 0.5 ) + 0.4 * ( moy - 0.5 ) );
  float p = clamp( uAcA.x * des * ( 1.0 - 0.8 * port ) + uAcA.y * ang + uAcA.z * pied + 0.3 * uAcA.x * smoothstep( 0.35, 0.8, large + 0.25 * ( moy - 0.5 ) ) * ( 0.6 + 0.8 * fin ), 0.0, 0.88 );
  // Parois : film de poussière grenu, traînées de l'eau qui a coulé, gouttes séchées projetées du sol.
  if ( uAcV.x + uAcV.y + uAcV.w > 0.0 ) {
    float deb = 1.0 - smoothstep( 0.4, 0.8, abs( haut ) ), hz = sP.x + 0.83 * sP.z;
    float cl = texture2D( uSurfTex, vec2( hz * 5.3 * uAcE, sP.y * 0.31 * uAcE + 0.3 ) ).a * 0.6 + texture2D( uSurfTex, vec2( hz * 17.0 * uAcE, sP.y * 0.9 * uAcE + 0.7 ) ).a * 0.4;
    float vo = uAcV.x * ( 0.3 + 0.9 * smoothstep( 0.35, 0.7, 0.6 * large + 0.4 * moy ) ) * ( 0.3 + 1.4 * fin );
    vo += uAcV.y * smoothstep( 0.57, 0.76, cl ) * smoothstep( 0.4, 0.62, large ) * ( 0.55 + 0.9 * fin );
    vo += uAcV.w * smoothstep( 0.6, 0.72, 0.65 * aTri( 27.0, 0.39 ).y + 0.35 * fin ) * exp( - vHaut / 0.22 );
    p = clamp( p + deb * vo, 0.0, 0.88 );
  }
  if ( ! gl_FrontFacing ) { nu = 0.0; p = 0.0; }
  diffuseColor.rgb = mix( diffuseColor.rgb, uAcFond * ( 0.8 + 0.4 * fin ), nu );
  metalnessFactor = mix( metalnessFactor, uAcM.x, nu );
  roughnessFactor = mix( roughnessFactor, uAcM.y, nu );
  diffuseColor.rgb = mix( diffuseColor.rgb, uAcTerre * ( 0.88 + 0.24 * fin ), p );
  roughnessFactor = mix( roughnessFactor, 0.94, p );
  metalnessFactor *= 1.0 - p;
  patCC *= ( 1.0 - nu ) * ( 1.0 - min( 1.0, 1.2 * p ) );
}
#include <lights_physical_fragment>`;

/** Programme ajouté à la suite des autres, transmis aux clones (survol, sélection, coupe) ; comme dans acier.js. */
export function habiller(m, cleNom, modifier) {
  let programme = m.onBeforeCompile, cle = m.customProgramCacheKey;
  const cloner = m.clone, actif = () => m.userData.fin;
  const suite = function (sh, r) {
    programme.call(m, sh, r);
    if (!actif()) return;
    sh.vertexShader = sh.vertexShader.replace('varying vec3 vSurfP;', 'varying vec3 vSurfP;\nattribute float aHaut;\nvarying float vHaut;')
      .replace('vSurfP = position;', 'vSurfP = position;\nvHaut = aHaut;');
    modifier(sh);
  };
  Object.defineProperty(m, 'onBeforeCompile', { configurable: true, get: () => suite, set: (f) => { programme = f; } });
  const cleSuite = () => `${cle.call(m)}${actif() ? cleNom : ''}`;
  Object.defineProperty(m, 'customProgramCacheKey', { configurable: true, get: () => cleSuite, set: (f) => { cle = f; } });
  m.userData.bas = true; // appreter calcule la hauteur au-dessus du sol (aHaut)
  m.clone = () => habiller(cloner.call(m), cleNom, modifier);
  return m;
}

const NUE = { arete: 0, eclats: 0, eraflures: 0, poussiere: 0, crasse: 0, f: 0.4 };
const faites = new Map();
/**
 * Matière en surface d'atelier. t : { dessus, angle, pied, hautPied, arete, contact, rayures, variation, fleur, fleurPoli, eclats, echelle,
 * voile, coulures, gouttes, contactDoux, fond, fondMetal, fondRugosite, terre } ; tout est nul par défaut.
 */
export function atelier(nom, base, params, fini, reglages, t = {}) {
  let m = faites.get(nom);
  if (m) return m;
  const c = (h) => ({ value: new THREE.Color(h) });
  m = habiller(K.matiere(nom, base, params, fini, reglages, NUE), '-atelier', (sh) => {
    Object.assign(sh.uniforms, {
      uAcA: { value: new THREE.Vector4(t.dessus || 0, t.angle || 0, t.pied || 0, t.hautPied || 0.08) },
      uAcB: { value: new THREE.Vector4(t.arete || 0, t.contact || 0, t.rayures || 0, t.variation || 0) },
      uAcM: { value: new THREE.Vector4(t.fondMetal ?? 0.8, t.fondRugosite ?? 0.42, t.fleur || 0, t.eclats || 0) },
      uAcV: { value: new THREE.Vector4(t.voile || 0, t.coulures || 0, t.contactDoux || 0, t.gouttes || 0) },
      uAcR: { value: t.fleurPoli ?? 1.6 }, uAcE: { value: t.echelle || 1 }, uAcFond: c(t.fond ?? 0x8d8c8a), uAcTerre: c(t.terre ?? 0x7f7a72),
    });
    sh.fragmentShader = sh.fragmentShader.replace('// Pente 3D (repère pièce)', PARS).replace('#include <lights_physical_fragment>', CORPS);
  });
  faites.set(nom, m);
  return m;
}
