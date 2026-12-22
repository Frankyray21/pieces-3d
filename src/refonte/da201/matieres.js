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
void main() {`;
const DESSIN = /* glsl */`
float crCC = 1.0;
{
  int crQ = int( uCr.x + 0.5 );
  vec3 crN = inverseTransformDirection( normalize( vNormal ) * ( gl_FrontFacing ? 1.0 : - 1.0 ), viewMatrix );
  vec3 crP = sP + uCr.y * vec3( 0.371, 0.113, 0.237 );
  if ( crQ == 3 ) crP = vCrM;
  float n1 = crB( crP, sW, 1.3, 0.21 ), n2 = crB( crP, sW, 5.3, 0.47 ), n3 = crB( crP, sW, 17.0, 0.83 ), g1 = crA( crP, sW, 27.0, 0.35 ), g2 = crA( crP, sW, 71.0, 0.59 );
  float nn = n1 * 0.4 + n2 * 0.35 + n3 * 0.25, haut = clamp( crN.y, 0.0, 1.0 ), vt = 1.0 - abs( sN.y );
  vec3 pale = vec3( 0.235, 0.222, 0.198 ) * ( 0.75 + 0.4 * g1 ), brun = vec3( 0.052, 0.041, 0.033 ) * ( 0.7 + 0.6 * g1 ), rouil = mix( vec3( 0.07, 0.026, 0.014 ), vec3( 0.2, 0.075, 0.03 ), g1 );
  vec3 col = diffuseColor.rgb; float ru = roughnessFactor, me = metalnessFactor;
  #define CR_POSE( c, k, r, m ) { float kk = clamp( k, 0.0, 1.0 ); col = mix( col, c, kk ); ru = mix( ru, r, kk ); me = mix( me, m, kk ); crCC *= 1.0 - kk; }
  if ( crQ == 1 ) {            // tôle rouge (repère de la machine)
    float y = sP.y, cas = step( - 0.27, sP.x ) * step( sP.x, 1.45 ) * step( 0.74, y ) * step( y, 1.42 ) * step( abs( sP.z ), 0.8 ), mod_ = step( sP.x, - 0.38 ) * step( 0.74, y ) * step( y, 1.5 ) * ( 1.0 - step( sP.x, - 0.868 ) * step( 0.095, sP.z ) );
    float bord = nn + ( g2 - 0.5 ) * 0.35;
    // bas des tôles : poussière de roc collée, plus épaisse dans l'angle
    float bas = ( 1.0 - smoothstep( 0.0, 0.05 + 0.3 * n1, y - 0.745 ) ) * step( 0.73, y ) + ( 1.0 - smoothstep( 0.02, 0.08 + 0.4 * n1, y ) ) * step( y, 0.6 );
    CR_POSE( pale, bas * vt * ( 0.36 + 0.45 * smoothstep( 0.1, 0.9, bord ) ), 0.95, 0.0 )
    CR_POSE( brun, bas * bas * vt * 0.4 * smoothstep( 0.2, 0.8, n2 ), 0.9, 0.0 )
    // sous les rebords : crasse grasse
    float reb = cas * smoothstep( 1.385 - 0.05 - 0.11 * n1, 1.385, y ) * step( y, 1.3862 ) + mod_ * smoothstep( 1.464 - 0.035 - 0.06 * n1, 1.464, y ) * step( y, 1.4665 );
    CR_POSE( brun, reb * vt * ( 0.35 + 0.5 * smoothstep( 0.3, 0.7, bord ) ), 0.8, 0.0 )
    // coulures fines sous les rebords, frottis épars
    float cl = smoothstep( 0.62, 0.86, texture2D( uSurfTex, vec2( ( sP.x + sP.z ) * 3.7, y * 0.31 ) + 0.13 ).b ) * vt * ( cas * smoothstep( 0.95, 1.35, y ) + mod_ * smoothstep( 1.0, 1.45, y ) );
    CR_POSE( brun, cl * 0.3 * smoothstep( 0.2, 0.9, bord ), 0.85, 0.0 )
    col *= 1.0 - 0.14 * smoothstep( 0.3, 0.95, n1 ) - 0.06 * smoothstep( 0.3, 0.9, n2 );
    // dessus : poussière en voile continu
    CR_POSE( pale, haut * haut * ( 0.1 + 0.28 * smoothstep( 0.2, 0.8, bord ) ), 0.95, 0.0 )
    // passage des tiges : râteliers, bord du flanc, haut des montants
    float rat = ( 1.0 - smoothstep( 0.012, 0.02, min( min( abs( sP.x + 0.09 ), abs( sP.x - 0.548 ) ), abs( sP.x - 1.27 ) ) ) ) * step( abs( sP.z ), 0.6 ) * smoothstep( 0.893, 0.905, y ) * step( y, 0.968 ) * smoothstep( - 0.1, 0.25, sN.y );
    float bordF = step( 0.68, abs( sP.z ) ) * smoothstep( 0.904, 0.912, y ) * step( y, 0.9165 );
    float hautM = smoothstep( 1.3835, 1.3865, y ) * step( y, 1.4 ) * smoothstep( 0.5, 0.68, texture2D( uSurfTex, sP.xz * mat2( 0.9, 0.44, - 0.44, 0.9 ) * 1.9 + 0.3 ).b * 0.6 + g1 * 0.25 + g2 * 0.15 );
    float ray = smoothstep( 0.72, 0.8, texture2D( uSurfTex, vec2( ( sP.x + sP.z ) * 2.1 + y * 0.7, y * 31.0 ) + 0.19 ).a ) * smoothstep( 0.5, 0.72, n1 * 0.5 + n2 * 0.5 ) * step( y, 1.37 ) * step( 0.86, y );
    float us = cas * max( max( rat * 0.95, bordF * 0.6 * smoothstep( 0.45, 0.7, n1 * 0.6 + g1 * 0.4 ) ), max( hautM * 0.45, ray * 0.6 ) );
    CR_POSE( mix( vec3( 0.33, 0.32, 0.3 ), rouil, smoothstep( 0.55, 0.75, n3 ) * 0.7 ) , us, 0.42, 0.75 * us )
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
    CR_POSE( rouil * 0.8, 0.25 + 0.5 * smoothstep( 0.4, 0.7, n2 ), 0.85, 0.15 )
    float creux = 1.0 - smoothstep( 0.0535, 0.0615, sP.y );
    CR_POSE( pale, creux * ( 0.3 + 0.7 * smoothstep( 0.3, 0.58, nn + ( g2 - 0.5 ) * 0.3 ) ), 0.97, 0.0 )
    CR_POSE( vec3( 0.5, 0.49, 0.465 ) * ( 0.75 + 0.4 * g1 ), smoothstep( 0.0615, 0.066, sP.y ) * ( 0.65 + 0.35 * smoothstep( 0.3, 0.5, n3 ) ), 0.3, 0.9 )
  } else if ( crQ == 4 ) {     // maillons, galets : acier bruni, boue par plaques
    CR_POSE( rouil, 0.2 + 0.5 * smoothstep( 0.45, 0.7, n2 * 0.6 + n3 * 0.4 ), 0.88, 0.1 )
    CR_POSE( pale, 0.75 * smoothstep( 0.42, 0.62, nn * 0.75 + n3 * 0.25 + 0.16 * haut + ( g2 - 0.5 ) * 0.25 ), 0.97, 0.0 )
  } else if ( crQ == 5 ) {     // barbotin et roue folle : dents et bandes de roulement polies
    float rb = length( sP.xy - vec2( - 0.757, 0.31 ) ), rf = length( sP.xy - vec2( 0.763, 0.31 ) );
    CR_POSE( rouil, 0.55 * smoothstep( 0.45, 0.68, nn + ( g2 - 0.5 ) * 0.3 ), 0.88, 0.1 )
    CR_POSE( pale, ( 0.12 + 0.6 * smoothstep( 0.45, 0.68, nn ) ) * ( 1.0 - smoothstep( 0.17, 0.2, min( rb, rf ) ) * 0.5 ), 0.97, 0.0 )
    CR_POSE( vec3( 0.47, 0.46, 0.44 ), max( smoothstep( 0.222, 0.236, rb ) * step( rb, 0.26 ), smoothstep( 0.203, 0.206, rf ) * step( rf, 0.23 ) ) * ( 0.6 + 0.4 * g1 ), 0.28, 0.92 )
  } else if ( crQ == 6 ) {     // cadre et capot : noir sous un voile de boue pâle, rouille en points
    CR_POSE( pale * 0.85, 0.07 + 0.42 * smoothstep( 0.46, 0.72, nn + ( g2 - 0.5 ) * 0.22 ), 0.95, 0.0 )
    CR_POSE( pale, smoothstep( 0.25, 0.8, crN.y ) * ( 0.35 + 0.6 * smoothstep( 0.32, 0.6, nn + ( g2 - 0.5 ) * 0.25 ) ), 0.97, 0.0 )
    CR_POSE( rouil, smoothstep( 0.66, 0.72, n3 * 0.55 + g1 * 0.35 + n2 * 0.25 - 0.08 ) * smoothstep( 0.4, 0.6, n1 * 0.4 + n2 * 0.6 ) * 0.6, 0.9, 0.0 )
  } else if ( crQ == 7 ) {     // boyau : empreinte du bandage de vulcanisation, poussière dessus
    float f = fract( vCrUv.x / 0.44 + vCrUv.y );
    col *= 1.0 - 0.3 * ( 1.0 - smoothstep( 0.03, 0.07, abs( f - 0.5 ) ) );
    CR_POSE( pale * 0.62, ( 0.1 + 0.5 * smoothstep( 0.0, 0.9, crN.y ) ) * ( 0.25 + 0.75 * smoothstep( 0.32, 0.66, nn + ( g2 - 0.5 ) * 0.3 ) ), 0.95, 0.0 )
  } else if ( crQ == 8 ) {     // gaine spiralée : joint noir en hélice, bords de bande frottés
    float f = fract( vCrUv.x + vCrUv.y ), j = min( f, 1.0 - f );
    CR_POSE( pale * 0.7, ( 0.12 + 0.55 * smoothstep( - 0.1, 0.9, crN.y ) ) * ( 0.2 + 0.8 * smoothstep( 0.35, 0.65, nn + ( g2 - 0.5 ) * 0.35 ) ), 0.95, 0.0 )
    CR_POSE( vec3( 0.17, 0.165, 0.155 ), ( 1.0 - smoothstep( 0.075, 0.17, abs( f - 0.13 ) ) ) * 0.55 * smoothstep( 0.25, 0.6, n3 ), 0.7, 0.0 )
    CR_POSE( vec3( 0.004 ), 1.0 - smoothstep( 0.045, 0.075, j ), 1.0, 0.0 )
  } else if ( crQ == 10 ) {    // tôle rouge de la pince (repères propres) : crasse légère, poussière dessus
    CR_POSE( brun, 0.4 * smoothstep( 0.42, 0.85, nn + ( g2 - 0.5 ) * 0.3 ), 0.85, 0.0 )
    CR_POSE( pale, smoothstep( 0.3, 1.0, crN.y ) * ( 0.1 + 0.25 * smoothstep( 0.2, 0.8, nn ) ), 0.95, 0.0 )
    CR_POSE( vec3( 0.33, 0.32, 0.3 ), 0.7 * smoothstep( 0.7, 0.78, texture2D( uSurfTex, vec2( sP.x + sP.z, sP.y * 13.0 + sP.x * 5.0 ) * 1.7 + 0.19 ).a ) * smoothstep( 0.5, 0.7, n2 ), 0.4, 0.7 )
  } else if ( crQ == 9 ) {     // raccords : zinc terni
    CR_POSE( pale * 0.7, 0.18 + 0.45 * smoothstep( 0.42, 0.7, nn + ( g2 - 0.5 ) * 0.4 ), 0.9, 0.1 )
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
