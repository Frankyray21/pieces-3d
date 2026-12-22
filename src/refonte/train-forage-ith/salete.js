// Saleté du train de forage : film de crasse, rouille, éraflures et restes de peinture, tous continus (aucune pastille,
// aucune limite nette), posés par-dessus la finition et le réglage « neuve » de usure.js. Chaque pièce a sa graine : elle
// déplace tous les bruits, et deux tiges voisines ne montrent jamais le même motif.
// Attribut aSale : x = graine (0 à 1), y = hauteur dans la pièce (m), z = force de la rouille de la pièce (0 à 1),
// w = frottement local (0 à 1 : bande racée par les mâchoires, bouts de peinture usés).
import * as THREE from 'three';

const PARS = /* glsl */`
varying vec4 vSale;
uniform vec4 uSale;    // teinte inégale, film de crasse, rouille, éraflures
uniform vec4 uSale2;   // arêtes frottées, crasse du bas, restes de peinture, écart de teinte d'une pièce à l'autre
uniform vec4 uSale3;   // nuages, grain, traînées en long, dépôts à bord net
uniform float uPouss;  // poussière diffuse, sans bord, plus dense là où ça frotte
uniform vec3 uTerre;
uniform vec3 uNu;
uniform vec3 uReste;
float saB( vec3 p, vec3 w, float f, float o ) { // deux lectures tournées : le carreau de bruit ne se voit pas
  vec2 x = p.zy, y = p.xz, z = p.xy;
  mat2 a = mat2( 0.83, 0.56, -0.56, 0.83 ) * f, b = mat2( 0.31, -0.95, 0.95, 0.31 ) * f * 0.618;
  return 0.5 * dot( w, vec3( texture2D( uSurfTex, a * x + o ).b + texture2D( uSurfTex, b * x + o * 2.3 ).b,
    texture2D( uSurfTex, a * y + o * 1.7 ).b + texture2D( uSurfTex, b * y + o ).b, texture2D( uSurfTex, a * z + o * 2.9 ).b + texture2D( uSurfTex, b * z + o * 0.6 ).b ) );
}
float saL( vec3 p, vec3 w, vec2 f, float o ) { // traînées le long de la pièce
  return dot( w, vec3( texture2D( uSurfTex, p.zy * f + o ).b, texture2D( uSurfTex, p.xz * f.x * 0.6 + o ).b, texture2D( uSurfTex, p.xy * f + o * 1.9 ).b ) );
}
float saR( vec3 p, vec3 w, float an, vec2 f, float o ) { // rayures fines, inclinées de an
  float c = cos( an ), s = sin( an ); mat2 r = mat2( c, s, - s, c );
  return dot( w, vec3( texture2D( uSurfTex, ( r * p.zy ) * f + o ).a, texture2D( uSurfTex, ( r * p.xz ) * f + o ).a, texture2D( uSurfTex, ( r * p.xy ) * f + o * 1.9 ).a ) );
}
float saH( vec2 p ) { p = 50.0 * fract( p * 0.3183099 + vec2( 0.71, 0.113 ) ); return fract( p.x * p.y * ( p.x + p.y ) ); }
float saK( vec3 p ) { p = fract( p * 0.1031 ); p += dot( p, p.zyx + 31.32 ); return fract( ( p.x + p.y ) * p.z ); }
float saV( vec3 p ) { // bruit calculé, sans carreau : aucune répétition même à très fine échelle
  vec3 i = floor( p ), f = p - i; f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( mix( saK( i ), saK( i + vec3( 1, 0, 0 ) ), f.x ), mix( saK( i + vec3( 0, 1, 0 ) ), saK( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
    mix( mix( saK( i + vec3( 0, 0, 1 ) ), saK( i + vec3( 1, 0, 1 ) ), f.x ), mix( saK( i + vec3( 0, 1, 1 ) ), saK( i + 1.0 ), f.x ), f.y ), f.z );
}
float saT( vec2 q, vec2 c, float o, float part, float px ) { // un trait par case c (m), presque parallèle à y, d'un à cinq dixièmes de large
  q.y += c.y * saH( vec2( floor( q.x / c.x ), o ) ); // cases décalées d'une colonne à l'autre : pas de grille
  vec2 i = floor( q / c ), f = ( fract( q / c ) - 0.5 ) * c;
  float h = saH( i + o ), k = saH( i + o + 17.3 ), l = saH( i + o + 41.7 );
  float L = c.y * ( 0.12 + 0.36 * l ), e = 0.00005 + 0.0002 * k * k * k;
  float d = abs( f.x + ( l - 0.5 ) * 0.4 * c.x + ( k - 0.5 ) * 1.1 * c.x * f.y / c.y + 0.05 * c.x * sin( f.y / c.y * 5.0 + 20.0 * k ) * l );
  return step( h, part ) * ( 1.0 - smoothstep( e, e + px, d ) ) * min( 1.0, e / px + 0.12 ) * ( 0.3 + 0.7 * saH( i + o + 77.1 ) ) * ( 1.0 - smoothstep( L * 0.5, L, abs( f.y ) ) );
}`;

const FRAG = /* glsl */`
float saCC = 1.0;
if ( gl_FrontFacing ) {
  float xg = vSale.x, fin = min( 1.0, uSale3.y * 1.4 );
  float A = ( ( saB( sP, sW, 1.3, 0.2 ) - 0.5 ) * 0.7 + ( saB( sP, sW, 9.7, 0.6 ) - 0.5 ) * 0.4 ) * uSale3.x + ( saB( sP, sW, 31.0, 0.9 ) - 0.5 ) * 0.7 * fin;
  float b17 = saB( sP, sW, 17.0, 0.05 ) - 0.5;
  float B = ( ( saB( sP, sW, 1.9, 0.45 ) - 0.5 ) * 0.6 + b17 * 0.5 ) * uSale3.x + ( saB( sP, sW, 53.0, 0.77 ) - 0.5 ) * 0.7 * fin;
  float G = ( usA( sP, sW, 37.0, 0.7 ) + usA( sP, sW, 97.0, 0.33 ) ) * 0.5 - 0.5;
  G *= uSale3.y;
  float L = ( saL( sP, sW, vec2( 7.0, 0.43 ), 0.21 ) + saL( sP, sW, vec2( 19.0, 0.9 ), 0.67 ) ) * 0.5 - 0.5;
  L *= uSale3.z;
  // champ des dépôts : allongé en long, cassé par le grain ; seuil franc, donc des bords nets et de toutes tailles
  vec3 pe = sP * vec3( 1.0, 0.42, 1.0 );
  float D = ( saB( pe, sW, 5.3, 0.31 ) - 0.5 ) * 0.9 + ( saB( pe, sW, 23.0, 0.83 ) - 0.5 ) * 0.7 + ( saB( sP, sW, 71.0, 0.12 ) - 0.5 ) * 0.6 + ( usA( sP, sW, 61.0, 0.4 ) - 0.5 ) * 0.35;
  // teinte propre à la pièce, puis inégale sur toute la longueur
  float ecart = uSale2.w * fract( xg * 7.31 );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( dot( diffuseColor.rgb, vec3( 0.3, 0.55, 0.15 ) ) ) * vec3( 1.1, 1.0, 0.66 ), ecart );
  diffuseColor.rgb *= max( 0.3, 1.0 + uSale.x * ( 1.3 * A + 1.1 * L + 0.7 * G ) );
  roughnessFactor = clamp( roughnessFactor * ( 1.0 + uSale.x * ( 1.3 * B + 0.8 * G - 0.6 * L ) ), 0.12, 1.0 );
  // arêtes frottées (métal poli ou peinture amincie), inégales
  float ar = uSale2.x * ( 1.0 - smoothstep( 0.0, 0.0022 * ( 1.0 + 2.5 * ( B + 0.2 ) ), dBord ) ) * clamp( 0.65 + 2.0 * A + G, 0.0, 1.0 );
  // rouille : film qui monte et descend avec le bruit, le grain fin décide point par point
  float rou = uSale.z * vSale.z;
  rou = clamp( rou * ( 1.0 + 1.7 * B + 1.0 * L ) + ( rou > 0.0 ? 1.1 * G * rou : 0.0 ), 0.0, 1.0 ) * ( 1.0 - 0.7 * ar );
  vec3 rc = mix( vec3( 0.062, 0.03, 0.019 ), vec3( 0.24, 0.098, 0.043 ), clamp( 0.42 + 1.3 * A + 1.1 * G, 0.0, 1.0 ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, rc, rou * 0.88 );
  // restes de peinture : lambeaux fondus dans le grain
  float re = uSale2.z * smoothstep( 0.03, 0.09, D + 0.5 * b17 );
  diffuseColor.rgb = mix( diffuseColor.rgb, uReste * ( 1.0 + 0.8 * G ), re );
  // éraflures : traits fins par plages, en long et en travers
  float px = max( 1e-5, length( fwidth( sP ) ) );
  float e1 = smoothstep( 0.62, 0.78, saR( sP, sW, 0.13, vec2( 57.0, 1.3 ), 0.19 ) ), e2 = smoothstep( 0.72, 0.86, saR( sP, sW, 0.62, vec2( 2.1, 63.0 ), 0.51 ) ) * smoothstep( 0.02, 0.14, B );
  float er = uSale.w * max( e1, e2 ) * smoothstep( -0.12, 0.12, A + 0.6 * L ) * ( 1.0 - 0.5 * smoothstep( 0.0006, 0.003, px ) );
  vec3 q0 = sP - xg * vec3( 7.3, 11.9, 5.7 );
  vec2 qc = vec2( atan( q0.z, q0.x ) * 0.06, q0.y ) + xg * 3.0;
  float pa = 0.16 + 0.6 * vSale.w, tr = max( saT( qc, vec2( 0.011, 0.075 ), 3.0, pa, px ), saT( qc.yx + 0.7, vec2( 0.017, 0.05 ), 9.0, pa, px ) );
  tr = max( tr, saT( qc + 0.31, vec2( 0.0045, 0.028 ), 5.0, pa, px ) ) * ( 1.0 - sW.y ) * min( uSale3.z, 1.0 );
  // éraflures plus longues et plus larges (jusqu'à 0,6 mm), rares hors des zones de frottement
  float pl = 0.08 + 0.6 * vSale.w;
  tr = max( tr, max( saT( qc * 0.42 + 0.13, vec2( 0.0105, 0.06 ), 13.0, pl, px * 0.3 ), 0.7 * saT( qc.yx * 0.42 + 0.29, vec2( 0.016, 0.021 ), 21.0, pl * 0.6, px * 0.42 ) ) * ( 1.0 - sW.y ) * min( uSale3.z, 1.0 ) );
  er = max( er, clamp( uSale.w * 1.3, 0.0, 1.0 ) * tr );
  diffuseColor.rgb = mix( diffuseColor.rgb, uNu * ( 1.0 + 0.6 * G ), max( er, ar * 0.75 ) );
  // crasse et boue séchée : film sur tout, plus dense dans les traînées et vers le bas de la pièce, jamais de bord net
  float bas = uSale2.y * exp( - vSale.y / ( 0.09 * ( 1.0 + 2.0 * ( A + 0.25 ) ) ) );
  float cr = clamp( ( uSale.y + bas ) * ( 0.75 + 1.7 * B + 2.6 * L + 2.2 * G ), 0.0, 0.88 ) * ( 1.0 - 0.6 * max( er, ar ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, uTerre * ( 1.0 + 0.9 * G + 0.5 * A ), cr );
  // poussière diffuse : le grain fin la porte, aucun contour
  float po = uPouss * ( 0.3 + 0.7 * vSale.w ) * clamp( 0.42 + 0.7 * L + 1.0 * ( saV( pe * 130.0 ) - 0.5 ) + 1.1 * ( saV( pe * 620.0 ) - 0.5 ) + 0.6 * ( saV( sP * 1700.0 ) - 0.5 ), 0.0, 1.0 );
  diffuseColor.rgb = mix( diffuseColor.rgb, uTerre, po * ( 1.0 - 0.7 * er ) );
  cr = max( cr, po );
  // boue séchée : plaques minces à bord net, grain pâle
  float de = smoothstep( 0.0, 0.035, D - mix( 0.42, -0.02, uSale3.w ) - 0.1 + 0.5 * bas ) * step( 0.001, uSale3.w ) * ( 1.0 - 0.8 * tr );
  diffuseColor.rgb = mix( diffuseColor.rgb, uTerre * ( 1.15 + 0.9 * ( usA( sP, sW, 83.0, 0.2 ) - 0.5 ) ), 0.72 * de );
  cr = max( cr, 0.8 * de );
  roughnessFactor = mix( mix( mix( roughnessFactor, 0.36, max( er, ar ) ), 0.88, max( rou * 0.9, re * 0.7 ) ), 0.93, cr );
  metalnessFactor *= ( 1.0 - 0.9 * rou ) * ( 1.0 - re ) * ( 1.0 - cr );
  saCC = ( 1.0 - cr ) * ( 1.0 - rou ) * ( 1.0 - max( er, ar ) );
  sDelta *= 1.0 + 1.5 * max( cr, rou );
}`;

export function salir(m, o = {}) {
  const r = { teinte: 0.3, crasse: 0.15, rouille: 0, rayures: 0.2, aretes: 0.4, bas: 0.25, reste: 0, ecart: 0, nuage: 0.25, grain: 0.7, long: 1, plaques: 0, poussiere: 0, terre: 0x7f7464, nu: 0x9a958c, peinture: 0xb98a22, ...o };
  let programme = m.onBeforeCompile, cle = m.customProgramCacheKey;
  const actif = () => !!m.userData.fin?.usure;
  const suite = function (sh, rendu) {
    programme.call(m, sh, rendu);
    if (!actif()) return;
    sh.uniforms.uSale = { value: new THREE.Vector4(r.teinte, r.crasse, r.rouille, r.rayures) };
    sh.uniforms.uSale2 = { value: new THREE.Vector4(r.aretes, r.bas, r.reste, r.ecart) };
    sh.uniforms.uSale3 = { value: new THREE.Vector4(r.nuage, r.grain, r.long, r.plaques) };
    sh.uniforms.uPouss = { value: r.poussiere };
    sh.uniforms.uTerre = { value: new THREE.Color(r.terre) };
    sh.uniforms.uNu = { value: new THREE.Color(r.nu) };
    sh.uniforms.uReste = { value: new THREE.Color(r.peinture) };
    sh.vertexShader = sh.vertexShader.replace('varying vec3 vSurfP;', 'varying vec3 vSurfP;\nattribute vec4 aSale;\nvarying vec4 vSale;')
      .replace('vSurfP = position;', 'vSurfP = position + aSale.x * vec3( 7.3, 11.9, 5.7 );\nvSale = aSale;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <normal_fragment_begin>', `${FRAG}\n#include <normal_fragment_begin>`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
  material.clearcoat *= saCC;
#endif`)
      .replace('void main() {', `${PARS}\nvoid main() {`);
  };
  Object.defineProperty(m, 'onBeforeCompile', { configurable: true, get: () => suite, set: (f) => { programme = f; } });
  const cleSuite = () => `${cle.call(m)}${actif() ? '-train' : ''}`;
  Object.defineProperty(m, 'customProgramCacheKey', { configurable: true, get: () => cleSuite, set: (f) => { cle = f; } });
  const clone = m.clone;
  m.clone = function () { return salir(clone.call(m), r); };
  return m;
}
