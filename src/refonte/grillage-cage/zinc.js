// Zinc de la cage, tel que la photo le montre : tubes gris pâle à peine verts, luisants par endroits et ternis ailleurs,
// coulures brunes sous les attaches et au bout des tubes ; fils clairs qui brillent, soudures piquées de rouille, terre au
// pied. S'ajoute à la surface d'atelier partagée (_racks/surface.js) sans la modifier.
import * as THREE from 'three';
import { ajouter } from '../_racks/suite.js';

const N_ATT = 10;
/**
 * Tubes. bords : { poteau, bas, haut, gauche, droite, dehors } en mètres (|x| où commencent et finissent les poteaux, bouts des
 * tubes ; les poteaux sont derrière le treillis, z négatif, la traverse devant) ;
 * attaches : [x ou côté, y] en mètres, d'où partent les coulures.
 */
export function tube(m, bords, attaches) {
  const T = Array.from({ length: N_ATT }, (_, i) => new THREE.Vector2(...(attaches[i] || [0, -9])));
  return ajouter(m, '-zinc-tube', `uniform vec4 uZa;\nuniform vec2 uZb;\nuniform vec2 uZt[ ${N_ATT} ];\n`, /* glsl */`{
  bool pot = sP.z < 0.0;
  // Long du tube, travers de la face ; chaque tube et chaque face lit ailleurs dans le bruit.
  float lg = pot ? sP.y + 1.7 * sign( sP.x ) : sP.x, tr = pot ? ( abs( sN.x ) > 0.7 ? sP.z : sP.x - sign( sP.x ) * uZa.x ) : ( abs( sN.y ) > 0.7 ? sP.z : sP.y );
  float fa = ( abs( sN.x ) > 0.7 ? 0.31 : 0.0 ) + ( abs( sN.z ) > 0.7 ? 0.57 * step( 0.0, sN.z ) + 0.13 : 0.0 );
  float g1 = 0.55 * sB( vec2( lg * 0.83 + fa, tr * 3.1 + fa ) ) + 0.45 * sB( vec2( lg * 2.27 - fa, tr * 7.0 + 0.4 ) ), g2 = sB( vec2( lg * 11.3, tr * 19.0 + fa ) ), g3 = sA( vec2( lg * 37.0, tr * 41.0 ) ), g4 = sA( vec2( lg * 5.1 + fa, tr * 67.0 ) );
  // Zinc terni : blanc-gris, par longues plages au bord fondu ; le lustre bouge à peine, sinon le reflet se découpe.
  float terne = smoothstep( 0.34, 0.74, 0.7 * g1 + 0.2 * g2 + 0.1 * g3 );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.50, 0.525, 0.485 ) * ( 0.9 + 0.2 * g3 ), 0.75 * terne );
  metalnessFactor = mix( metalnessFactor, 0.42, terne ); roughnessFactor = mix( roughnessFactor, 0.5, terne );
  // Salissure jaunâtre qui traîne le long du tube.
  float jau = smoothstep( 0.5, 0.78, 0.6 * sB( vec2( lg * 1.31 + 0.7 + fa, tr * 11.0 ) ) + 0.4 * g4 );
  // Rouille : bouts coupés, points de frottement ; coulures brunes qui descendent des attaches.
  float bt = pot ? min( sP.y - uZa.y, uZa.z - sP.y ) : min( sP.x - uZa.w, uZb.x - sP.x );
  float ro = ( 0.35 + 0.65 * g2 ) * exp( - max( bt, 0.0 ) / ( 0.006 + 0.022 * g1 * g1 ) ), cl = 0.0;
  float fil = sB( vec2( tr * 27.0 + 0.21, 0.13 * lg + fa ) ) * 0.6 + sA( vec2( tr * 43.0 + 0.6, 0.31 * lg ) ) * 0.4;
  // Le crochet du sommet, hors du tube, reste clair.
  bool cro = pot && ( sP.y > uZa.z + 0.0005 || abs( sP.x ) > uZb.y + 0.0005 );
  for ( int i = 0; i < ${N_ATT}; i ++ ) {
    vec2 a = uZt[ i ]; if ( a.y < -1.0 ) continue;
    if ( pot ? sign( sP.x ) != sign( a.x ) || abs( a.x ) < uZa.x : abs( a.x ) >= uZa.x ) continue;
    float d = a.y - sP.y, pres = pot ? 1.0 : exp( - pow( ( sP.x - a.x ) / 0.012, 2.0 ) ), h = 0.05 + 0.13 * sB( vec2( a.y * 3.7 + 0.3, tr * 13.0 ) );
    cl = max( cl, pres * smoothstep( -0.004, 0.003, d ) * exp( - max( d, 0.0 ) / h ) );
    ro = max( ro, pres * 0.85 * smoothstep( 0.42, 0.62, 0.6 * g2 + 0.4 * g3 ) * exp( - pow( d / 0.011, 2.0 ) ) );
  }
  cl = max( cl, pot ? 0.9 * exp( - max( uZa.z - sP.y, 0.0 ) / 0.16 ) : 0.0 ) * smoothstep( 0.44, 0.72, fil );
  if ( cro ) { cl = 0.0; ro = 0.0; }
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.37, 0.315, 0.20 ), 0.4 * jau );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.23, 0.145, 0.075 ) * ( 0.8 + 0.5 * g3 ), 0.72 * cl );
  float rr = smoothstep( 0.18, 0.6, ro * ( 0.55 + 0.9 * g3 ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( 0.115, 0.05, 0.022 ), vec3( 0.30, 0.13, 0.05 ), g3 ), 0.88 * rr );
  float mat_ = max( max( 0.5 * jau, 0.8 * cl ), rr ); metalnessFactor *= 1.0 - mat_; roughnessFactor = mix( roughnessFactor, 0.88, mat_ );
}`, { uZa: { value: new THREE.Vector4(bords.poteau, bords.bas, bords.haut, bords.gauche) }, uZb: { value: new THREE.Vector2(bords.droite, bords.dehors) }, uZt: { value: T } });
}

/** Points de soudure : zinc brûlé, mat ; un sur trois est piqué de rouille, plus souvent vers le pied. */
export function soudure(m) {
  return ajouter(m, '-zinc-point', '', /* glsl */`{
  float s1 = aHasard( floor( vec2( sP.x / 0.0500063, sP.y / 0.0508 + 0.6 ) ) ).x, s2 = sA( sP.xy * 97.0 + 0.3 );
  float r = smoothstep( 0.6, 0.86, s1 + 0.2 * exp( - vHaut / 0.35 ) + 0.35 * ( s2 - 0.5 ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( 0.13, 0.06, 0.028 ), vec3( 0.34, 0.16, 0.065 ), s2 ), 0.85 * r );
  metalnessFactor *= 1.0 - r; roughnessFactor = mix( roughnessFactor, 0.9, r );
}`, {});
}

/** Fils : ils brillent, ternis par endroits ; la rouille ne vient que des soudures brûlées et mord un peu sur le fil. niveaux : hauteurs des
 *  fils horizontaux (m) ; pas : écart des fils verticaux (m). */
export function fil(m, niveaux, pas) {
  const n = niveaux.length;
  return ajouter(m, '-zinc-fil', `uniform float uZn[ ${n} ];\nuniform float uZp;\n`, /* glsl */`{
  float t1 = 0.5 * sB( sP.xy * vec2( 1.9, 1.3 ) + 0.17 ) + 0.5 * sB( sP.yx * vec2( 3.7, 4.3 ) + 0.61 ), t2 = sA( sP.xy * 53.0 );
  float te = smoothstep( 0.46, 0.7, 0.75 * t1 + 0.25 * t2 );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.42, 0.42, 0.39 ), 0.55 * te );
  metalnessFactor = mix( metalnessFactor, 0.5, te ); roughnessFactor = mix( roughnessFactor, 0.46, te );
  float dy = 9.0; for ( int i = 0; i < ${n}; i ++ ) dy = min( dy, abs( sP.y - uZn[ i ] ) );
  float d = max( abs( fract( sP.x / uZp ) - 0.5 ) * uZp, dy ), s1 = aHasard( floor( vec2( sP.x / uZp, sP.y / 0.0508 + 0.6 ) ) ).x;
  float r = smoothstep( 0.62, 0.9, s1 + 0.2 * exp( - vHaut / 0.35 ) ) * exp( - pow( max( d - 0.0025, 0.0 ) / ( 0.003 + 0.006 * t2 ), 2.0 ) ) * ( 0.5 + 0.7 * t2 );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.25, 0.125, 0.057 ), 0.75 * r ); metalnessFactor *= 1.0 - r; roughnessFactor = mix( roughnessFactor, 0.9, r );
}`, { uZn: { value: niveaux }, uZp: { value: pas } });
}
