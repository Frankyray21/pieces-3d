// Saleté et usure propres au DA201, d'après les photos : dépôt au bas des tôles et sous les rebords, peinture partie où passent
// les tiges, patins polis sur les arêtes et boueux dans les creux, gaines spiralées, tiges toutes différentes. Le dessin est
// calculé sur la pièce (repère de la machine pour les tôles), sans image ni motif répété.
import * as THREE from 'three';

const FONCTIONS = /* glsl */`
uniform vec4 uCr;            // x : dessin, y : graine
varying vec2 vCrUv;
varying vec3 vCrM;
float crB( vec3 p, vec3 w, float f, float o ) { return dot( w, vec3( texture2D( uSurfTex, p.zy * f + o ).b, texture2D( uSurfTex, p.xz * f + o * 1.7 ).b, texture2D( uSurfTex, p.xy * f + o * 2.3 ).b ) ); }
float crA( vec3 p, vec3 w, float f, float o ) { return dot( w, vec3( texture2D( uSurfTex, p.zy * f + o ).a, texture2D( uSurfTex, p.xz * f + o * 1.7 ).a, texture2D( uSurfTex, p.xy * f + o * 2.3 ).a ) ); }
float net( float k, float s ) { return smoothstep( s - 0.022, s + 0.022, k ); }
void main() {`;
const DESSIN = /* glsl */`
float crCC = 1.0;
{
  int crQ = int( uCr.x + 0.5 );
  vec3 crN = inverseTransformDirection( normalize( vNormal ) * ( gl_FrontFacing ? 1.0 : - 1.0 ), viewMatrix );
  vec3 crP = sP + uCr.y * vec3( 0.371, 0.113, 0.237 );
  if ( crQ == 3 ) crP = vCrM;
  float n1 = crB( crP, sW, 1.3, 0.21 ), n2 = crB( crP, sW, 5.3, 0.47 ), n3 = crB( crP, sW, 17.0, 0.83 ), g1 = crA( crP, sW, 27.0, 0.35 ), g2 = crA( crP, sW, 71.0, 0.59 );
  float a1 = crA( crP, sW, 2.1, 0.13 ), a2 = crA( crP, sW, 6.7, 0.71 ), pt = crA( crP, sW, 13.0, 0.27 );
  float nn = n1 * 0.4 + n2 * 0.35 + n3 * 0.25, haut = clamp( crN.y, 0.0, 1.0 ), vt = 1.0 - abs( sN.y );
  float fr = n2 * 0.34 + a1 * 0.3 + a2 * 0.2 + g1 * 0.16 + ( crB( crP.yzx, sW.yzx, 0.43, 0.6 ) - 0.5 ) * 0.24;   // contour déchiqueté : seuillé par net(), il donne des plaques aux bords francs
  vec3 pale = vec3( 0.235, 0.222, 0.198 ) * ( 0.7 + 0.5 * g1 ), brun = vec3( 0.052, 0.041, 0.033 ) * ( 0.7 + 0.6 * g1 ), rouil = mix( vec3( 0.06, 0.025, 0.015 ), vec3( 0.145, 0.06, 0.028 ), g1 );
  vec3 col = diffuseColor.rgb; float ru = roughnessFactor, me = metalnessFactor;
  #define CR_POSE( c, k, r, m ) { float kk = clamp( k, 0.0, 1.0 ); col = mix( col, c, kk ); ru = mix( ru, r, kk ); me = mix( me, m, kk ); crCC *= 1.0 - kk; }
  if ( crQ == 1 ) {            // tôle rouge (repère de la machine)
    float y = sP.y, cas = step( - 0.27, sP.x ) * step( sP.x, 1.45 ) * step( 0.74, y ) * step( y, 1.42 ) * step( abs( sP.z ), 0.8 ), mod_ = step( sP.x, - 0.38 ) * step( 0.74, y ) * step( y, 1.5 ) * ( 1.0 - step( sP.x, - 0.868 ) * step( 0.095, sP.z ) );
    // bas des tôles : voile mince, puis poussière de roc collée dans l'angle, en plaques aux bords francs
    float y0 = sP.x > 1.55 ? y - 0.34 : y > 0.6 ? y - 0.735 : y - 0.05, pres = ( 1.0 - smoothstep( 0.0, 0.11, y0 ) ) * vt;
    CR_POSE( pale, ( 1.0 - smoothstep( 0.0, 0.3, y0 ) ) * vt * 0.13, 0.8, 0.0 )
    CR_POSE( pale, net( fr + 0.27 * pres, 0.67 ) * vt * step( y0, 0.3 ) * ( 0.5 + 0.35 * a2 ), 0.96, 0.0 )
    CR_POSE( brun, net( fr + 0.2 * ( 1.0 - smoothstep( 0.0, 0.03, y0 ) ), 0.7 ) * vt * step( y0, 0.05 ) * 0.7, 0.9, 0.0 )
    // coins de la cassette : flancs contre les murs, et pourtour du fond
    float coin = 1.0 - smoothstep( 0.0, 0.06, min( abs( abs( sP.z ) - 0.727 ) + 10.0 * abs( sN.z ), min( abs( sP.x + 0.225 ), abs( sP.x - 1.395 ) ) + 10.0 * abs( sN.x ) ) );
    CR_POSE( pale, cas * net( fr + 0.25 * coin * ( 1.0 - smoothstep( 0.85, 1.3, y ) ), 0.69 ) * step( 0.01, coin ) * 0.75, 0.96, 0.0 )
    CR_POSE( pale, cas * step( 0.6, haut ) * step( y, 0.87 ) * ( 0.14 + 0.62 * net( fr, 0.53 ) ), 0.96, 0.0 )
    // sous les rebords : crasse grasse, puis coulures fines qui en partent
    float r0 = cas > 0.5 ? 1.386 - y : 1.465 - y, sous = step( 0.0, r0 ) * vt * max( cas, mod_ );
    CR_POSE( brun, sous * net( fr + 0.3 * ( 1.0 - smoothstep( 0.0, 0.05, r0 ) ), 0.7 ) * step( r0, 0.05 ) * 0.7, 0.8, 0.0 )
    float cu = sP.x * 1.0 + sP.z * 0.83, cl = texture2D( uSurfTex, vec2( cu * 4.3, y * 0.16 + 0.13 ) ).a, cl2 = texture2D( uSurfTex, vec2( cu * 1.9 + 0.4, 0.37 ) ).b;
    CR_POSE( brun, sous * smoothstep( 0.68, 0.73, cl ) * ( 1.0 - smoothstep( 0.0, 0.04 + 0.42 * cl2 * cl2, r0 ) ) * 0.5, 0.75, 0.0 )
    col *= 1.0 - 0.07 * smoothstep( 0.3, 0.95, n1 );
    // dessus : voile mince, plaques de poussière tassée
    CR_POSE( pale, haut * haut * ( 0.11 + ( 0.12 + 0.24 * a2 ) * net( fr, 0.62 ) * step( 0.87, y ) ), 0.95, 0.0 )
    // passage des tiges : râteliers, bord du flanc, haut des montants ; éclats aux arêtes, éraflures fines
    float rat = ( 1.0 - smoothstep( 0.012, 0.02, min( min( abs( sP.x + 0.09 ), abs( sP.x - 0.548 ) ), abs( sP.x - 1.27 ) ) ) ) * step( abs( sP.z ), 0.6 ) * smoothstep( 0.893, 0.905, y ) * step( y, 0.968 ) * smoothstep( - 0.1, 0.25, sN.y );
    float ecl = net( a2 * 0.5 + g1 * 0.25 + n2 * 0.25, 0.57 ) * step( 0.68, abs( sP.z ) ) * max( step( 0.898, y ) * step( y, 0.9165 ), step( 1.374, y ) * step( y, 1.4 ) );
    vec2 qe = vec2( cu, y + sP.z * abs( sN.y ) );
    float r1 = smoothstep( 0.79, 0.83, texture2D( uSurfTex, vec2( qe.x * 1.3 + qe.y * 0.5, qe.y * 29.0 - qe.x * 6.0 ) + 0.19 ).a ), r2 = smoothstep( 0.81, 0.85, texture2D( uSurfTex, vec2( qe.y * 1.7 - qe.x * 0.4, qe.x * 23.0 + qe.y * 9.0 ) + 0.63 ).a );
    float ray = ( r1 * step( 0.5, n2 ) + r2 * step( n2, 0.42 ) ) * smoothstep( 0.4, 0.6, n1 ) * ( cas + 0.45 * mod_ );
    CR_POSE( mix( brun, vec3( 0.3, 0.27, 0.25 ), step( 0.5, a1 ) ), ray * 0.7, 0.6, 0.1 )
    CR_POSE( mix( vec3( 0.33, 0.32, 0.3 ), rouil, smoothstep( 0.5, 0.6, n3 ) * 0.8 ), cas * max( rat * 0.95, ecl * 0.85 ), 0.45, 0.6 )
  } else if ( crQ == 2 ) {     // tige : graine par tige, axe X
    float an = atan( sP.z, sP.y ) * 0.1591549, bout = smoothstep( 0.5, 0.74, abs( sP.x ) );
    vec2 q = vec2( sP.x * 0.55 + uCr.y * 0.37, an * 3.0 + uCr.y * 0.61 );
    float lo = texture2D( uSurfTex, q ).b, fi = texture2D( uSurfTex, q * vec2( 2.0, 9.0 ) ).a, tr = texture2D( uSurfTex, vec2( an * 2.0 + uCr.y * 0.3, sP.x * 21.0 ) ).a;
    CR_POSE( col * 1.75 + 0.05, smoothstep( 0.52, 0.8, lo ) * ( 0.35 + 0.5 * fi ), 0.28, 0.95 )
    float ro = texture2D( uSurfTex, vec2( sP.x * 1.7 + uCr.y * 0.43, an * 2.0 + uCr.y * 0.29 ) ).b * 0.6 + texture2D( uSurfTex, vec2( sP.x * 7.3 + uCr.y * 0.17, an * 6.0 + 0.4 ) ).b * 0.15 + g1 * 0.15 + g2 * 0.1;
    CR_POSE( rouil * 0.9, smoothstep( 0.48, 0.85, ro + 0.1 * bout + ( fract( uCr.y * 0.618 ) - 0.5 ) * 0.2 ) * 0.55, 0.75, 0.35 )
    CR_POSE( vec3( 0.36, 0.35, 0.33 ), smoothstep( 0.7, 0.8, tr ) * bout * 0.6, 0.3, 0.9 )
    CR_POSE( pale * 0.8, smoothstep( 0.15, 0.95, crN.y ) * ( 0.08 + 0.42 * smoothstep( 0.4, 0.75, nn + ( g2 - 0.5 ) * 0.3 ) ), 0.95, 0.0 )
    CR_POSE( brun, smoothstep( 0.0, - 0.9, crN.y ) * 0.55, 0.8, 0.1 )
  } else if ( crQ == 3 ) {     // patin : Y vers le sol, arêtes à 67 mm, creux à 53 mm
    CR_POSE( rouil * 0.8, 0.12 + 0.6 * net( fr, 0.58 ), 0.85, 0.15 )
    float creux = 1.0 - smoothstep( 0.0535, 0.0615, sP.y );
    CR_POSE( pale * 1.1, 0.18 + 0.72 * net( fr + 0.1 * creux, 0.56 ), 0.97, 0.0 )
    CR_POSE( vec3( 0.5, 0.49, 0.465 ) * ( 0.75 + 0.4 * g1 ), smoothstep( 0.0615, 0.066, sP.y ) * ( 0.65 + 0.35 * smoothstep( 0.3, 0.5, n3 ) ), 0.3, 0.9 )
  } else if ( crQ == 4 ) {     // maillons : acier gris, rouille en points et en filets, boue tassée
    CR_POSE( rouil, 0.55 * net( pt * 0.7 + n2 * 0.3, 0.63 ) + 0.35 * net( 1.0 - fr, 0.6 ), 0.88, 0.1 )
    CR_POSE( pale, 0.24 + 0.6 * net( fr + 0.05 * haut, 0.53 ), 0.97, 0.0 )
  } else if ( crQ == 5 ) {     // barbotin et roue folle : dents et bandes de roulement polies, boue au pied du moyeu
    float rb = length( sP.xy - vec2( - 0.757, 0.31 ) ), rf = length( sP.xy - vec2( 0.763, 0.31 ) );
    CR_POSE( rouil, 0.6 * net( pt * 0.72 + n2 * 0.28, 0.68 ), 0.88, 0.1 )
    CR_POSE( pale, 0.17 + 0.6 * net( fr + 0.1 * ( 1.0 - smoothstep( 0.0, 0.05, min( abs( rb - 0.13 ), abs( rf - 0.17 ) ) ) ), 0.59 ), 0.97, 0.0 )
    CR_POSE( vec3( 0.47, 0.46, 0.44 ), max( smoothstep( 0.222, 0.236, rb ) * step( rb, 0.26 ), smoothstep( 0.203, 0.206, rf ) * step( rf, 0.23 ) ) * ( 0.6 + 0.4 * g1 ), 0.28, 0.92 )
  } else if ( crQ == 6 ) {     // cadre et capot : noir terni sous un voile de poussière, boue en plaques, rouille en piqûres
    CR_POSE( pale * 0.8, 0.2 + 0.1 * a1 + 0.3 * haut, 0.93, 0.0 )
    CR_POSE( pale * 1.1, net( fr + 0.2 * haut + 0.12 * ( 1.0 - smoothstep( 0.0, 0.03, abs( sP.y - 0.268 ) ) ), 0.62 ) * 0.72, 0.97, 0.0 )
    CR_POSE( vec3( 0.03 ), smoothstep( 0.8, 0.84, texture2D( uSurfTex, vec2( sP.x * 1.4 + sP.y * 0.8, sP.y * 21.0 - sP.x * 5.0 ) ).a ) * step( 0.5, n1 ) * 0.6, 0.6, 0.0 )
    CR_POSE( rouil, net( pt * 0.74 + n2 * 0.26 + 0.05 * step( 0.655, abs( sP.z ) ) * step( 0.3, sP.y ), 0.7 ) * 0.85, 0.9, 0.0 )
  } else if ( crQ == 7 ) {     // boyau : empreinte du bandage de vulcanisation, poussière dessus
    float f = fract( vCrUv.x / 0.44 + vCrUv.y );
    col *= 1.0 - 0.3 * ( 1.0 - smoothstep( 0.03, 0.07, abs( f - 0.5 ) ) );
    CR_POSE( pale * 0.66, 0.12 + 0.25 * haut + 0.27 * net( fr + 0.12 * crN.y, 0.57 ), 0.95, 0.0 )
  } else if ( crQ == 8 ) {     // gaine spiralée : joint noir en hélice, bords de bande frottés
    float f = fract( vCrUv.x + vCrUv.y ), v8 = fr;
    CR_POSE( pale * 0.7, ( 0.14 + 0.3 * haut ) + 0.32 * net( v8 + 0.1 * crN.y, 0.55 ), 0.95, 0.0 )
    CR_POSE( vec3( 0.17, 0.165, 0.155 ), ( 1.0 - smoothstep( 0.075, 0.17, abs( f - 0.16 ) ) ) * 0.5 * smoothstep( 0.25, 0.6, n3 ), 0.7, 0.0 )
    CR_POSE( vec3( 0.004 ), ( 1.0 - smoothstep( 0.086, 0.098, f ) ), 1.0, 0.0 )
  } else if ( crQ == 10 ) {    // tôle rouge de la pince (repères propres) : graisse noircie en plaques, arêtes usées
    CR_POSE( brun, 0.26 + 0.42 * net( fr, 0.52 ), 0.72, 0.0 )
    CR_POSE( pale, haut * ( 0.12 + 0.4 * net( fr, 0.57 ) ), 0.95, 0.0 )
    CR_POSE( rouil, 0.7 * net( pt * 0.72 + n2 * 0.28, 0.7 ), 0.85, 0.1 )
    CR_POSE( vec3( 0.33, 0.32, 0.3 ), 0.75 * smoothstep( 0.79, 0.83, texture2D( uSurfTex, vec2( sP.x + sP.z, sP.y * 21.0 + sP.x * 8.0 ) * 1.7 + 0.19 ).a ) * smoothstep( 0.4, 0.55, n2 ), 0.4, 0.7 )
  } else if ( crQ == 11 ) {    // sangle : côtes du tissage, crasse incrustée, bords noircis
    col *= 0.86 + 0.14 * sin( ( sP.x - 0.33 ) * 1000.0 );
    CR_POSE( brun * 1.6, 0.22 + 0.5 * net( fr + 0.16 * smoothstep( 0.024, 0.038, abs( sP.x - 0.33 ) ), 0.58 ), 0.95, 0.0 )
    CR_POSE( pale, 0.1 + 0.4 * net( a1 * 0.5 + n2 * 0.5, 0.62 ), 0.97, 0.0 )
  } else if ( crQ == 12 ) {    // moyeu moulé et galets : gris clair, boue par plaques, quelques piqûres
    CR_POSE( pale, 0.15 + 0.6 * net( fr, 0.6 ), 0.96, 0.0 )
    CR_POSE( brun, 0.5 * net( 1.0 - fr, 0.62 ), 0.9, 0.0 )
    CR_POSE( rouil, 0.7 * net( pt * 0.72 + n2 * 0.28, 0.71 ), 0.88, 0.1 )
  } else if ( crQ == 13 ) {    // boue séchée en épaisseur
    col *= 0.62 + 0.45 * a2 + 0.3 * ( g1 - 0.5 );
  } else if ( crQ == 14 ) {    // cordon de soudure peint, crasse dans les écailles
    CR_POSE( brun, 0.25 + 0.5 * net( fr, 0.54 ), 0.85, 0.0 )
  } else if ( crQ == 9 ) {     // raccords : zinc terni
    CR_POSE( pale * 0.75, 0.2 + 0.45 * net( fr, 0.54 ), 0.9, 0.1 )
  }
  diffuseColor.rgb = col; roughnessFactor = clamp( ru, 0.05, 1.0 ); metalnessFactor = me;
}
#include <normal_fragment_maps>`;

function salir(sh, c) {
  if (!sh.fragmentShader.includes('uSurfTex')) return;   // variante sans finition (vue estompée)
  sh.uniforms.uCr = { value: new THREE.Vector4(c[0], c[1] || 0, 0, 0) };
  sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec2 vCrUv;\nvarying vec3 vCrM;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCrUv = uv;\nvCrM = ( modelMatrix * vec4( position, 1.0 ) ).xyz;');
  sh.fragmentShader = sh.fragmentShader.replace('void main() {', FONCTIONS).replace('#include <normal_fragment_maps>', DESSIN)
    .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= crCC;\n#endif');
}
/** Matière physique qui garde son dessin de saleté à travers les clones et les variantes de la visionneuse. */
export class Sali extends THREE.MeshPhysicalMaterial {
  constructor(p) { super(); this.sali = [0, 0]; if (p) this.setValues(p); }
  copy(s) { super.copy(s); this.sali = [...s.sali]; return this; }
  get onBeforeCompile() { return (sh, r) => { this.avant?.(sh, r); salir(sh, this.sali); }; }
  set onBeforeCompile(f) { this.avant = f; }
  get customProgramCacheKey() { return () => `${this.cle ? this.cle() : ''}-da201`; }
  set customProgramCacheKey(f) { this.cle = f; }
}
