// Saleté du train de forage : film de crasse, rouille, éraflures et restes de peinture, tous continus (aucune pastille,
// aucune limite nette), posés par-dessus la finition et le réglage « neuve » de usure.js. Chaque pièce a sa graine : elle
// déplace tous les bruits, et deux tiges voisines ne montrent jamais le même motif.
// Attribut aSale : x = graine (0 à 1), y = hauteur dans la pièce (m), z = force de la rouille de la pièce (0 à 1).
import * as THREE from 'three';

const PARS = /* glsl */`
varying vec3 vSale;
uniform vec4 uSale;    // teinte inégale, film de crasse, rouille, éraflures
uniform vec4 uSale2;   // arêtes frottées, crasse du bas, restes de peinture, écart de teinte d'une pièce à l'autre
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
}`;

const FRAG = /* glsl */`
float saCC = 1.0;
if ( gl_FrontFacing ) {
  float xg = vSale.x;
  float A = ( saB( sP, sW, 1.3, 0.2 ) - 0.5 ) * 0.7 + ( saB( sP, sW, 9.7, 0.6 ) - 0.5 ) * 0.4 + ( saB( sP, sW, 31.0, 0.9 ) - 0.5 ) * 0.7;
  float B = ( saB( sP, sW, 1.9, 0.45 ) - 0.5 ) * 0.6 + ( saB( sP, sW, 17.0, 0.05 ) - 0.5 ) * 0.5 + ( saB( sP, sW, 53.0, 0.77 ) - 0.5 ) * 0.7;
  float G = ( usA( sP, sW, 37.0, 0.7 ) + usA( sP, sW, 97.0, 0.33 ) ) * 0.5 - 0.5;
  float L = ( saL( sP, sW, vec2( 7.0, 0.43 ), 0.21 ) + saL( sP, sW, vec2( 19.0, 0.9 ), 0.67 ) ) * 0.5 - 0.5;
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
  float re = uSale2.z * smoothstep( -0.04, 0.26, 0.8 * B + 0.8 * G + 0.5 * A );
  diffuseColor.rgb = mix( diffuseColor.rgb, uReste * ( 1.0 + 0.8 * G ), re );
  // éraflures : traits fins par plages, en long et en travers
  float px = length( fwidth( sP ) );
  float e1 = smoothstep( 0.62, 0.78, saR( sP, sW, 0.13, vec2( 57.0, 1.3 ), 0.19 ) ), e2 = smoothstep( 0.72, 0.86, saR( sP, sW, 0.62, vec2( 2.1, 63.0 ), 0.51 ) ) * smoothstep( 0.02, 0.14, B );
  float er = uSale.w * max( e1, e2 ) * smoothstep( -0.12, 0.12, A + 0.6 * L ) * ( 1.0 - 0.5 * smoothstep( 0.0006, 0.003, px ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, uNu, max( er, ar * 0.75 ) );
  // crasse et boue séchée : film sur tout, plus dense dans les traînées et vers le bas de la pièce, jamais de bord net
  float bas = uSale2.y * exp( - vSale.y / ( 0.09 * ( 1.0 + 2.0 * ( A + 0.25 ) ) ) );
  float cr = clamp( ( uSale.y + bas ) * ( 0.75 + 1.7 * B + 2.6 * L + 2.2 * G ), 0.0, 0.88 ) * ( 1.0 - 0.6 * max( er, ar ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, uTerre * ( 1.0 + 0.9 * G + 0.5 * A ), cr );
  roughnessFactor = mix( mix( mix( roughnessFactor, 0.36, max( er, ar ) ), 0.88, max( rou * 0.9, re * 0.7 ) ), 0.93, cr );
  metalnessFactor *= ( 1.0 - 0.9 * rou ) * ( 1.0 - re ) * ( 1.0 - cr );
  saCC = ( 1.0 - cr ) * ( 1.0 - rou ) * ( 1.0 - max( er, ar ) );
  sDelta *= 1.0 + 1.5 * max( cr, rou );
}`;

export function salir(m, o = {}) {
  const r = { teinte: 0.3, crasse: 0.15, rouille: 0, rayures: 0.2, aretes: 0.4, bas: 0.25, reste: 0, ecart: 0, terre: 0x7f7464, nu: 0x9a958c, peinture: 0xb98a22, ...o };
  let programme = m.onBeforeCompile, cle = m.customProgramCacheKey;
  const actif = () => !!m.userData.fin?.usure;
  const suite = function (sh, rendu) {
    programme.call(m, sh, rendu);
    if (!actif()) return;
    sh.uniforms.uSale = { value: new THREE.Vector4(r.teinte, r.crasse, r.rouille, r.rayures) };
    sh.uniforms.uSale2 = { value: new THREE.Vector4(r.aretes, r.bas, r.reste, r.ecart) };
    sh.uniforms.uTerre = { value: new THREE.Color(r.terre) };
    sh.uniforms.uNu = { value: new THREE.Color(r.nu) };
    sh.uniforms.uReste = { value: new THREE.Color(r.peinture) };
    sh.vertexShader = sh.vertexShader.replace('varying vec3 vSurfP;', 'varying vec3 vSurfP;\nattribute vec3 aSale;\nvarying vec3 vSale;')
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
