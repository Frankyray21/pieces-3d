// Surface des petits outils moulés du groupe « niveaux » : grain net à toute distance, poussière dans les creux et sur les
// dessus, rayures isolées, arêtes frottées. Le bruit est calculé (aucune texture, donc aucun carreau qui se répète) dans le
// repère de la pièce, en millimètres ; chaque motif s'efface dès qu'il devient plus fin que le pixel.
//
// salir(matière, { champ, cle, … }) : `champ` est un morceau de GLSL propre à la pièce, qui lit M (position, mm) et sN
// (normale) et remplit creux (0 à 1), bord (mm jusqu'à l'arête qui frotte), poli (0 à 1, là où la main passe) et
// raie (densité de rayures). `apres` retouche la couleur à la fin.
import * as THREE from 'three';
import { withFinish } from '../../viewer/materials.js';

const PARS = /* glsl */`
uniform vec4 uNa;   // poussière des dessus, crasse des creux, usure des arêtes (mm), rayures
uniform vec4 uNb;   // relief du grain, grains par mm, teinte, rugosité
uniform vec4 uNc;   // matière sous la peinture (rgb), métal (0 ou 1)
varying vec2 vFil;
float nH( vec3 p ) { p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.x + p.y ) * p.z ); }
float nB( vec3 p ) {
  vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( mix( nH( i ), nH( i + vec3( 1, 0, 0 ) ), f.x ), mix( nH( i + vec3( 0, 1, 0 ) ), nH( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
    mix( mix( nH( i + vec3( 0, 0, 1 ) ), nH( i + vec3( 1, 0, 1 ) ), f.x ), mix( nH( i + vec3( 0, 1, 1 ) ), nH( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z );
}
// Une rayure au plus par case de c mm, jamais coupée par le bord de sa case ; case tournée de t.
float nRaie( vec2 q, float c, float t, float part, float px ) {
  q = mat2( cos( t ), sin( t ), - sin( t ), cos( t ) ) * q / c + t * 7.3;
  vec2 i = floor( q ), f = fract( q ) - 0.5;
  float a = nH( vec3( i, 1.7 ) ), b = nH( vec3( i, 5.3 ) ), k = nH( vec3( i, 9.1 ) );
  if ( a > part ) return 0.0;
  float an = b * 6.283, l = 0.08 + 0.34 * k * k; vec2 u = vec2( cos( an ), sin( an ) );
  f -= ( vec2( nH( vec3( i, 3.1 ) ), nH( vec3( i, 7.7 ) ) ) - 0.5 ) * ( 0.96 - 2.0 * l );
  float x = dot( f, u ), y = ( dot( f, vec2( - u.y, u.x ) ) + x * x * ( k - 0.5 ) * 0.7 ) * c, w = 0.035 + 0.05 * b;
  return ( 1.0 - smoothstep( w, w + px, abs( y ) ) ) * min( 1.0, 2.2 * w / px ) * smoothstep( l, l * 0.4, abs( x ) ) * ( 0.35 + 0.65 * k );
}
float nVu( float f, float px ) { return 1.0 - smoothstep( 0.3, 0.9, f * px ); }
float nArr( vec2 p, vec2 b, float r ) { vec2 q = abs( p ) - b + r; return length( max( q, 0.0 ) ) + min( max( q.x, q.y ), 0.0 ) - r; }
// Pente 3D (repère pièce)`;

const corps = (champ, apres) => /* glsl */`
float nCC = 1.0;
if ( gl_FrontFacing ) {
  vec3 M = sP * 1000.0;
  float px = max( length( fwidth( M ) ) * 0.6, 1e-4 ), creux = 0.0, bord = 99.0, poli = 0.0, raie = 1.0;
  vec2 Q = sW.x > sW.y && sW.x > sW.z ? M.zy : ( sW.y > sW.z ? M.xz : M.xy );
  float haut = dot( normalize( vSurfM * sN ), normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) );
  ${champ}
  // Repère tourné : la grille du bruit ne s'aligne jamais sur les faces de la pièce.
  vec3 MT = vec3( 0.36 * M.x + 0.48 * M.y - 0.8 * M.z, - 0.8 * M.x + 0.6 * M.y, 0.48 * M.x + 0.64 * M.y + 0.6 * M.z );
  float gF = uNb.y, vF = nVu( gF, px ), vM = nVu( gF * 0.4, px );
  float g0 = nB( MT * gF ), g1 = nB( MT.zxy * gF * 0.41 + 13.0 ), g2 = 0.6 * nB( MT.yzx * 0.47 + 5.0 ) + 0.4 * nB( MT * 1.13 + 23.0 ), g3 = 0.65 * nB( MT * 0.083 + 31.0 ) + 0.35 * nB( MT.zxy * 0.19 + 3.0 );
  float gN = ( g0 - 0.5 ) * vF, gM = ( g1 - 0.5 ) * vM;
  // Relief du grain moulé ou de la poudre cuite : pente vraie du bruit, usée là où la main passe.
  if ( vF > 0.0 ) {
    vec3 gP = MT * gF; float e = 0.35;
    vec3 gr = vec3( nB( gP + vec3( e, 0, 0 ) ), nB( gP + vec3( 0, e, 0 ) ), nB( gP + vec3( 0, 0, e ) ) ) - g0;
    gr = vec3( 0.36 * gr.x - 0.8 * gr.y + 0.48 * gr.z, 0.48 * gr.x + 0.6 * gr.y + 0.64 * gr.z, - 0.8 * gr.x + 0.6 * gr.z );
    gr -= sN * dot( gr, sN );
    sDelta -= vSurfM * gr * uNb.x * vF * ( 1.0 - 0.75 * poli );
  }
  diffuseColor.rgb *= 1.0 + uNb.z * ( 0.9 * gN + 0.9 * gM + 0.35 * ( g2 - 0.5 ) + 0.3 * ( g3 - 0.5 ) );
  roughnessFactor = clamp( roughnessFactor * ( 1.0 + uNb.w * ( 0.9 * gM + 0.9 * ( g2 - 0.5 ) + 0.8 * ( g3 - 0.5 ) ) ) * ( 1.0 - 0.3 * poli ), 0.04, 1.0 );
  // Rayures : quelques longues, plus de courtes, orientées au hasard.
  float rR = raie * uNa.w, r = max( max( nRaie( Q, 71.0, 0.4, 0.55 * rR, px ), nRaie( Q, 29.0, 1.3, 0.42 * rR, px ) ), max( nRaie( Q, 11.0, 2.2, 0.3 * rR, px ), nRaie( Q + 4.0, 17.0, 0.9, 0.3 * rR, px ) ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 1.15 + 0.06, r );
  roughnessFactor = mix( roughnessFactor, 0.62, 0.6 * r );
  // Traces de frottement : plus larges, grises, mates, rares.
  float rF = max( nRaie( Q / 3.2 + 9.0, 19.0, 0.7, 0.2 * rR, px / 3.2 ), nRaie( Q / 2.1 - 5.0, 13.0, 1.9, 0.2 * rR, px / 2.1 ) ) * smoothstep( 0.25, 0.6, mix( 0.5, nB( MT * vec3( 3.1 ) + 2.0 ), nVu( 3.1, px ) ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.16, 0.145, 0.125 ), 0.5 * rF );
  roughnessFactor = mix( roughnessFactor, 0.75, 0.6 * rF );
  // Arête frottée : largeur inégale, bord déchiqueté par le grain, jamais un liseré continu.
  float gA = nB( MT * 0.9 + 3.0 ), gB = nB( MT * 4.3 + 17.0 ), gC = nB( MT * 0.11 + 7.0 );
  float larg = uNa.z * ( 0.15 + 2.2 * smoothstep( 0.45, 0.95, gA * 0.5 + gC * 0.6 ) + 0.5 * ( gB - 0.5 ) );
  float use = 1.0 - smoothstep( larg, larg + max( px, 0.03 ), bord );
  if ( uNa.z <= 0.0 ) use = 0.0;
  diffuseColor.rgb = mix( diffuseColor.rgb, uNc.rgb * ( 0.9 + 0.25 * gB ), use );
  roughnessFactor = mix( roughnessFactor, 0.42, use * uNc.w );
  // Poussière : grains nets, serrés dans les creux et clairsemés sur les dessus ; film mince entre eux.
  float vP = nVu( 5.7, px ), pG = nB( MT * 5.7 + 11.0 ) * 0.62 + nB( MT * 12.0 + 19.0 ) * 0.38;
  float dC = clamp( creux, 0.0, 1.0 ) * uNa.y * ( 0.7 + 0.5 * ( nB( MT * 0.31 + 41.0 ) - 0.5 ) + 0.3 * ( g2 - 0.5 ) );
  float dH = uNa.x * smoothstep( 0.35, 0.95, haut ) * ( 0.8 + 0.45 * ( g3 - 0.5 ) + 0.25 * ( g2 - 0.5 ) ) * ( 1.0 - 0.7 * poli );
  float dV = uNa.x * 0.2;
  float d = min( max( dC, 0.0 ) + max( dH, 0.0 ) + dV, 1.0 );
  // De loin, les grains se fondent en leur moyenne : même densité, aucun îlot.
  float grains = mix( 0.75 * d, smoothstep( 0.80 - 0.52 * d, 0.92 - 0.52 * d, pG ), vP );
  float p = clamp( d * 0.42 + 0.5 * grains * min( 1.0, d * 2.5 ), 0.0, 0.86 );
  diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( 0.30, 0.27, 0.23 ), vec3( 0.085, 0.074, 0.062 ), clamp( dC * 1.3 * ( 1.0 - 0.6 * grains ), 0.0, 1.0 ) ), p );
  roughnessFactor = mix( roughnessFactor, 0.93, p );
  metalnessFactor = mix( mix( metalnessFactor, 0.9, use * uNc.w ), 0.0, p );
  nCC = ( 1.0 - use ) * ( 1.0 - min( 1.0, 1.3 * p ) ) * ( 1.0 - 0.6 * r );
  ${apres}
}`;

/** Ajoute la surface à une matière et à ses clones (survol, sélection, coupe). `fil` : les maillages portent aFil (mm). */
export function salir(m, o) {
  const r = { cle: '', champ: '', apres: '', dessus: 0.2, creux: 0.7, usure: 0, rayures: 0.6, relief: 0.08, grains: 2.4, teinte: 0.08, rugosite: 0.25, fond: 0x8f9294, metal: 0, fil: false, ...o };
  let programme = m.onBeforeCompile, cle = m.customProgramCacheKey;
  const cloner = m.clone, actif = () => m.userData.fin;
  const suite = function (sh, rendu) {
    programme.call(m, sh, rendu);
    if (!actif()) return;
    const c = new THREE.Color(r.fond);
    sh.uniforms.uNa = { value: new THREE.Vector4(r.dessus, r.creux, r.usure, r.rayures) };
    sh.uniforms.uNb = { value: new THREE.Vector4(r.relief, r.grains, r.teinte, r.rugosite) };
    sh.uniforms.uNc = { value: new THREE.Vector4(c.r, c.g, c.b, r.metal) };
    sh.vertexShader = sh.vertexShader.replace('varying vec3 vSurfP;', `varying vec3 vSurfP;\nvarying vec2 vFil;${r.fil ? '\nattribute vec2 aFil;' : ''}`)
      .replace('vSurfP = position;', `vSurfP = position;\nvFil = ${r.fil ? 'aFil' : 'vec2( 0.0 )'};`);
    sh.fragmentShader = sh.fragmentShader.replace('// Pente 3D (repère pièce)', PARS)
      .replace('#include <normal_fragment_begin>', `${corps(r.champ, r.apres)}\n#include <normal_fragment_begin>`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\n  material.clearcoat *= nCC;\n#endif');
  };
  Object.defineProperty(m, 'onBeforeCompile', { configurable: true, get: () => suite, set: (f) => { programme = f; } });
  const cleSuite = () => `${cle.call(m)}${actif() ? `-niveaux-${r.cle}` : ''}`;
  Object.defineProperty(m, 'customProgramCacheKey', { configurable: true, get: () => cleSuite, set: (f) => { cle = f; } });
  m.clone = () => salir(cloner.call(m), r);
  m.needsUpdate = true;
  return m;
}

const faites = new Map();
/** Matière sale, nommée et partagée. Le relief de bruit du site est coupé : il faisait des bosses et des nuages. */
export function sale(nom, o, reglages, env = 1.2) {
  if (!faites.has(nom)) {
    const m = withFinish(new THREE.MeshPhysicalMaterial({ metalness: 0, ...o }), 'plastic', { fine: 0, wave: 0, rough: 0, tint: 0, fs: 30, cs: 3, env, ...(reglages.fin || {}) });
    m.name = nom; m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 1;
    faites.set(nom, salir(m, { cle: nom, ...reglages }));
  }
  return faites.get(nom);
}
