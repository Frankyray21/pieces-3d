// Matières des clés à tuyau et de leur support : fonte émaillée et acier forgé, neufs et un peu sales. Bruits calculés au
// point (aucune image, donc aucune tache répétée), à l'échelle réelle : grain de coulée de 1 à 4 mm, éclats sur les
// arêtes, crasse dans les creux et aux joints, éraflures fines. Chaque détail plus fin que le pixel s'efface.
//
//   peinture(…) / laque(nom, params, reglages) : tôle peinte du support ; / metal(nom, params, reglages) : matières en cache ;
//   etat(geometrie, graine, fn)  : attribut aEtat = creux (0 à 1), relief exposé (0 à 1 ; −1 : jamais écaillé), graine.
// Les arêtes vives et angles rentrants viennent aussi de `preparer` (patine-outils : aVif, aCreux).
import * as THREE from 'three';
import { mat, withFinish } from '../../viewer/materials.js';

const DEFAUT = {
  usure: 0.08,    // part des arêtes écaillées (peinture) ou polies (métal)
  bord: 0.0014,    // largeur (m) de l'arête touchée
  grain: 0.1,      // relief du grain de coulée
  gros: 1,         // taille du grain (1 : 1 à 4 mm)
  crasse: 0.5, poussiere: 0.12, rayures: 0.4,
  fond: 0x5e544d,  // sous la peinture : fonte ternie ; métal : acier poli
  sale: 0x15110d, terre: 0x6d675e,
};
const VERT_PARS = /* glsl */`
attribute vec3 aEtat;
attribute vec3 aVif;
attribute vec3 aCreux;
varying vec3 vEtat;
varying vec3 vClVif;
varying vec3 vClCreux;`;
const VERT = /* glsl */`
vEtat = aEtat; vClVif = aVif; vClCreux = aCreux;`;
const PARS = /* glsl */`
varying vec3 vEtat;
varying vec3 vClVif;
varying vec3 vClCreux;
uniform vec4 uClA;   // usure, bord, grain, taille du grain
uniform vec3 uClB;   // crasse, poussière, rayures
uniform float uClSol; // 1 : la pièce pose au sol à y = 0 (laque)
uniform vec3 uClFond;
uniform vec3 uClSale;
uniform vec3 uClTerre;
float clH( vec3 p ) { p = fract( p * vec3( 0.1031, 0.11369, 0.13787 ) ); p += dot( p, p.yzx + 19.19 ); return fract( ( p.x + p.y ) * p.z ); }
// Bruit de valeur et sa pente.
vec4 clB( vec3 x ) {
  vec3 i = floor( x ), w = x - i, u = w * w * w * ( w * ( w * 6.0 - 15.0 ) + 10.0 ), du = 30.0 * w * w * ( w * ( w - 2.0 ) + 1.0 );
  float a = clH( i ), b = clH( i + vec3( 1, 0, 0 ) ), c = clH( i + vec3( 0, 1, 0 ) ), d = clH( i + vec3( 1, 1, 0 ) );
  float e = clH( i + vec3( 0, 0, 1 ) ), f = clH( i + vec3( 1, 0, 1 ) ), g = clH( i + vec3( 0, 1, 1 ) ), h = clH( i + 1.0 );
  float k1 = b - a, k2 = c - a, k3 = e - a, k4 = a - b - c + d, k5 = a - c - e + g, k6 = a - b - e + f, k7 = - a + b + c - d + e - f - g + h;
  return vec4( a + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z,
    du * vec3( k1 + k4 * u.y + k6 * u.z + k7 * u.y * u.z, k2 + k5 * u.z + k4 * u.x + k7 * u.z * u.x, k3 + k6 * u.x + k5 * u.y + k7 * u.x * u.y ) );
}`;
const DEBUT = /* glsl */`
float clCC = 1.0;
if ( gl_FrontFacing ) {
  float px = max( length( fwidth( sP ) ), 1e-6 );
  vec3 q = sP + fract( vEtat.z * vec3( 0.731, 0.417, 0.913 ) ) * 9.0;
  // Repères obliques, un par échelle : les mailles du bruit ne s'alignent jamais sur une face.
  const mat3 R1 = mat3( 0.36, 0.48, -0.8, -0.8, 0.6, 0.0, 0.48, 0.64, 0.6 ), R2 = mat3( 0.6, -0.64, 0.48, 0.0, 0.6, 0.8, -0.8, -0.48, 0.36 );
  vec3 qa = R1 * q, qb = R2 * q, qc = R1 * qb;
  float f1 = 1.0 - smoothstep( 0.25, 0.8, px * 420.0 / uClA.w ), f2 = 1.0 - smoothstep( 0.25, 0.8, px * 1100.0 / uClA.w );
  vec4 b1 = clB( qa * 41.0 ), b2 = clB( qb * 137.0 + 1.3 * b1.x ), b3 = clB( qc * 420.0 / uClA.w + 0.9 * b2.x ), b4 = clB( qa * 1100.0 / uClA.w );
  b3.yzw = ( b3.yzw * R1 ) * R2; b4.yzw = b4.yzw * R1;   // pentes ramenées au repère de la pièce
  float n1 = b1.x, n2 = b2.x, n3 = mix( 0.5, b3.x, f1 ), n4 = mix( 0.5, b4.x, f2 );
  float dVif = ( 1.0 - max( max( vClVif.x, vClVif.y ), vClVif.z ) ) * 0.02;
  float dCreux = ( 1.0 - max( max( vClCreux.x, vClCreux.y ), vClCreux.z ) ) * 0.02;
  float couvert = step( vEtat.y, -0.5 );                     // lettres : jamais écaillées
  // Arête vive : pleine usure seulement là où la pièce porte (vEtat.y), discrète ailleurs.
  float porte = clamp( vEtat.y, 0.0, 1.0 );
  float vif = max( smoothstep( 0.35, 1.0, vEtat.y ), exp( - dVif / uClA.y ) * mix( 0.7, 1.0, porte ) * ( 1.0 - couvert ) );
  float creux = max( clamp( vEtat.x, 0.0, 1.0 ), 0.9 * exp( - dCreux / 0.0028 ) );
  // Relief du grain, dans le plan de la surface.
  vec3 gr = ( b3.yzw * f1 * 0.06 + b4.yzw * f2 * 0.55 ) * uClA.z;
  // Éraflures : bruit très étiré le long de la pièce, deux directions, par plages.
  float fr = 1.0 - smoothstep( 0.3, 1.0, px * 900.0 );
  float r1 = clB( vec3( ( q.x + 0.3 * q.y ) * 1000.0, ( q.y - 0.3 * q.x ) * 26.0, q.z * 1000.0 ) ).x, r2 = clB( vec3( ( q.x - 0.55 * q.y ) * 850.0, ( q.y + 0.55 * q.x ) * 34.0, q.z * 850.0 ) ).x;
  float raie = max( smoothstep( 0.86, 0.93, r1 ) * smoothstep( 0.5, 0.62, n1 ), smoothstep( 0.88, 0.94, r2 ) * smoothstep( 0.5, 0.38, n1 ) ) * fr * uClB.z;`;
const FIN = /* glsl */`
  gr -= sN * dot( gr, sN );
  sDelta += vSurfM * ( - gr );
}`;
const PEINTURE = /* glsl */`
  // Éclats : quelques millimètres, sur les arêtes qui portent seulement ; jamais de plaque ni de semis en pleine face.
  float ch = vif * 0.85 + ( n3 - 0.5 ) * 0.95 + ( n4 - 0.5 ) * 0.45 + ( n1 - 0.5 ) * 0.4;
  float se = 1.2 - 0.6 * uClA.x + couvert * 4.0, la = clamp( px * 60.0, 0.018, 0.12 );
  float nu = smoothstep( se, se + la, ch );
  float bord = smoothstep( se - 0.06, se - 0.01, ch ) * ( 1.0 - nu );
  // Email : teinte un peu plus profonde dans le grain, lustre inégal là où la main passe.
  diffuseColor.rgb *= 1.0 + 0.02 * ( n3 - 0.5 ) + 0.05 * ( n4 - 0.5 ) + 0.03 * ( n1 - 0.5 );
  roughnessFactor = clamp( roughnessFactor * ( 1.0 + 0.22 * ( n1 - 0.5 ) + 0.08 * ( n3 - 0.5 ) + 0.3 * ( n4 - 0.5 ) ), 0.12, 1.0 );
  diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.42, 0.36, 0.34 ), bord * 0.75 );
  diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 1.2 + vec3( 0.05, 0.035, 0.03 ), raie * 0.6 );
  roughnessFactor = mix( roughnessFactor, 0.7, raie * 0.5 );
  // Là où une pièce porte et glisse : la laque s'amincit en fondu sur l'acier, plus mate, avant de lâcher.
  float use = smoothstep( 0.55, 1.0, porte ) * smoothstep( 0.3, 0.75, n1 * 0.45 + n2 * 0.35 + n4 * 0.25 ) * 0.75;
  diffuseColor.rgb = mix( diffuseColor.rgb, uClFond * vec3( 1.25, 1.0, 0.92 ) * ( 0.8 + 0.5 * n4 ), use );
  metalnessFactor = mix( metalnessFactor, 0.5, use );
  roughnessFactor = mix( roughnessFactor, 0.5, use );
  clCC *= 1.0 - use;
  vec3 fo = uClFond * ( 0.55 + 0.6 * n3 + 0.5 * n4 ) * mix( vec3( 1.0 ), vec3( 1.05, 0.86, 0.72 ), smoothstep( 0.45, 0.7, n2 ) * 0.35 );
  diffuseColor.rgb = mix( diffuseColor.rgb, fo, nu );
  metalnessFactor = mix( metalnessFactor, 0.55, nu );
  roughnessFactor = mix( roughnessFactor, 0.5 + 0.2 * n3, nu );
  clCC *= 1.0 - nu;
  // Crasse grasse dans les creux et les joints seulement.
  float cr = clamp( creux * ( 0.75 + 0.5 * ( n2 - 0.5 ) + 0.4 * ( n4 - 0.5 ) ), 0.0, 1.0 );
  cr = smoothstep( 0.05, 0.85, cr ) * uClB.x;   // dépôt fondu, sans bord net
  diffuseColor.rgb = mix( diffuseColor.rgb, uClSale * ( 0.7 + 0.8 * n4 ), cr * 0.8 );
  roughnessFactor = mix( roughnessFactor, 0.72, cr );
  // Poussière de roc : dans le grain et au bord des creux.
  float po = uClB.y * clamp( 0.25 + creux * 1.5 + 0.5 * ( n4 - 0.5 ) + 0.1 * ( n3 - 0.5 ) + 0.3 * ( n1 - 0.5 ), 0.0, 1.0 );
  diffuseColor.rgb = mix( diffuseColor.rgb, uClTerre, po * 0.7 );
  roughnessFactor = mix( roughnessFactor, 0.9, po );
  clCC *= 1.0 - min( 1.0, cr * 0.9 + po * 0.9 + raie * 0.4 );`;
// Laque sur tôle soudée (support) : lustre inégal, micro-rayures, voile de poussière sur les dessus et dans les angles,
// arêtes ternies par endroits, frottement au sol. Rien n'est semé en pleine face.
const LAQUE = /* glsl */`
  float haut = smoothstep( 0.75, 0.98, sN.y ), g0 = 0.6 * n4 + 0.4 * n3;
  // Lustre : passes larges et douces, plus un grain net très fin.
  float lus = 0.6 * n1 + 0.4 * n2;
  diffuseColor.rgb *= 1.0 + 0.06 * ( n1 - 0.5 ) + 0.03 * ( n2 - 0.5 ) + 0.1 * ( n4 - 0.5 );
  roughnessFactor = clamp( roughnessFactor * ( 1.0 + 0.28 * ( lus - 0.5 ) + 0.35 * ( n4 - 0.5 ) ), 0.16, 1.0 );
  clCC *= clamp( 1.0 - 0.3 * smoothstep( 0.25, 0.85, lus ), 0.0, 1.0 );
  // Micro-rayures : fines, longues, surtout visibles dans le reflet.
  float mr = smoothstep( 0.7, 0.9, r1 ) * smoothstep( 0.35, 0.65, n2 ) * fr;
  float tr = max( raie, mr * 0.45 * uClB.z );
  diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 1.1 + vec3( 0.045, 0.03, 0.026 ), tr * 0.6 );
  roughnessFactor = mix( roughnessFactor, 0.72, tr * 0.6 );
  clCC *= 1.0 - 0.7 * tr;
  // Arête : partout un peu ternie ; à nu par bouts seulement, davantage là où la clé ou le sol frotte.
  float sol = uClSol * exp( - max( sP.y, 0.0 ) / 0.0045 );
  float ar = exp( - dVif / uClA.y ) * ( 1.0 - couvert );
  float bout = smoothstep( 0.52, 0.82, 0.55 * n1 + 0.45 * n2 + 0.3 * porte );
  float nu = smoothstep( 0.34, 0.6, ar * ( 0.25 + bout ) * ( 0.55 + 0.9 * g0 ) * ( 0.6 + uClA.x ) + 0.45 * sol * bout * g0 );
  float ap = smoothstep( 0.16, 0.36, ar * ( 0.25 + bout ) * ( 0.55 + 0.9 * g0 ) * ( 0.6 + uClA.x ) ) * ( 1.0 - nu );
  // Siège : la laque s'use en fondu, dans le sens du glissement, jusqu'à l'acier.
  float use = smoothstep( 0.5, 1.0, porte ) * smoothstep( 0.32, 0.72, 0.4 * n1 + 0.3 * n2 + 0.3 * r1 );
  ap = max( ap, use * ( 1.0 - use ) * 2.0 );
  nu = max( nu, use * 0.9 );
  roughnessFactor = mix( roughnessFactor, 0.6, ar * 0.7 );
  clCC *= 1.0 - 0.75 * ar;
  diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.5, 0.42, 0.4 ), ap * 0.7 );
  diffuseColor.rgb = mix( diffuseColor.rgb, uClFond * ( 0.75 + 0.6 * n4 ) * mix( vec3( 1.0 ), vec3( 0.95, 0.66, 0.5 ), smoothstep( 0.45, 0.7, n2 ) * 0.5 ), nu );
  metalnessFactor = mix( metalnessFactor, 0.6, nu );
  roughnessFactor = mix( roughnessFactor, 0.44 + 0.16 * n3, nu );
  clCC *= 1.0 - nu;
  // Crasse au pied des cordons et dans les angles : étroite, fondue, inégale le long du joint.
  float cr = creux * creux * ( 0.35 + 0.9 * smoothstep( 0.25, 0.75, 0.5 * n1 + 0.5 * n2 ) ) * ( 0.8 + 0.4 * g0 ) * uClB.x;
  cr = clamp( cr, 0.0, 0.85 );
  diffuseColor.rgb = mix( diffuseColor.rgb, uClSale * ( 0.8 + 0.7 * n4 ), cr );
  // Poussière de roc : voile sur les dessus, plus dense vers les angles ; trace de sol au bas de la base.
  float bas = uClSol * smoothstep( 0.03 + 0.03 * n1, 0.0, sP.y ) * ( 0.6 + 0.4 * n2 );
  float po = uClB.y * ( haut * ( 0.42 + 0.25 * ( lus - 0.5 ) ) + 1.3 * creux * ( 1.0 - creux ) * 2.0 + 0.12 ) + 0.4 * bas;
  po = clamp( po * ( 0.3 + 1.4 * g0 ), 0.0, 0.7 );
  diffuseColor.rgb = mix( diffuseColor.rgb, uClTerre * ( 0.85 + 0.3 * n4 ), po );
  roughnessFactor = mix( roughnessFactor, 0.88, min( 1.0, po * 1.6 + cr ) );
  metalnessFactor *= 1.0 - max( po, cr );
  clCC *= 1.0 - min( 1.0, cr + po * 1.8 );`;
const METAL = /* glsl */`
  // Peau de forge sombre, polie sur les arêtes et là où les pièces frottent ; piqûres et graisse noire dans les creux.
  float ch = vif * 0.95 + ( n1 - 0.5 ) * 0.2 + ( n2 - 0.5 ) * 0.1 + ( n3 - 0.5 ) * 0.15 + ( n4 - 0.5 ) * 0.2;
  float poli = smoothstep( 0.72 - 0.75 * uClA.x, 1.05 - 0.6 * uClA.x, ch );
  diffuseColor.rgb *= 0.88 + 0.06 * n2 + 0.05 * ( n3 - 0.5 ) + 0.13 * ( n4 - 0.5 ) + 0.12 * n1;
  roughnessFactor = clamp( roughnessFactor * ( 0.88 + 0.24 * n1 + 0.12 * ( n3 - 0.5 ) + 0.35 * ( n4 - 0.5 ) ), 0.16, 1.0 );
  diffuseColor.rgb = mix( diffuseColor.rgb, uClFond * ( 0.86 + 0.28 * n4 ), max( poli, raie * 0.55 ) );
  roughnessFactor = mix( roughnessFactor, 0.32 + 0.14 * n3, poli );
  float piq = smoothstep( 0.68, 0.8, n3 * 0.65 + n2 * 0.2 + n4 * 0.17 ) * ( 1.0 - 0.7 * poli );
  float cr = max( smoothstep( 0.1, 0.85, creux * ( 0.85 + 0.4 * ( n2 - 0.5 ) + 0.4 * ( n4 - 0.5 ) ) ), piq * 0.12 ) * uClB.x;
  diffuseColor.rgb = mix( diffuseColor.rgb, uClSale * ( 0.8 + 1.4 * n4 ), cr * 0.88 );
  metalnessFactor *= 1.0 - 0.75 * cr;
  roughnessFactor = mix( roughnessFactor, 0.62, cr );
  float po = uClB.y * clamp( creux * 1.4 + 1.5 * ( n4 - 0.5 ) + 0.9 * ( n1 - 0.4 ), 0.0, 1.0 );
  diffuseColor.rgb = mix( diffuseColor.rgb, uClTerre, po * 0.7 );
  metalnessFactor *= 1.0 - po;
  roughnessFactor = mix( roughnessFactor, 0.9, po );`;

function injecter(sh, p, genre) {
  const c = (v) => ({ value: new THREE.Color(v) }), avant = (s, a, b) => { if (!s.includes(a)) throw new Error(`matière des clés : « ${a} » absent du programme`); return s.replace(a, b); };
  Object.assign(sh.uniforms, { uClA: { value: new THREE.Vector4(p.usure, p.bord, p.grain, p.gros) }, uClB: { value: new THREE.Vector3(p.crasse, p.poussiere, p.rayures) }, uClSol: { value: p.sol || 0 }, uClFond: c(p.fond), uClSale: c(p.sale), uClTerre: c(p.terre) });
  sh.vertexShader = avant(avant(sh.vertexShader, 'varying vec3 vSurfP;', `varying vec3 vSurfP;${VERT_PARS}`), 'vSurfP = position;', `vSurfP = position;${VERT}`);
  sh.fragmentShader = avant(avant(avant(sh.fragmentShader, '// Pente 3D (repère pièce)', `${PARS}\n// Pente 3D (repère pièce)`),
    '#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${DEBUT}${{ metal: METAL, laque: LAQUE }[genre] || PEINTURE}${FIN}`),
  '#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\n  material.clearcoat *= clCC;\n#endif');
}
/** Attache le programme à la matière et à ses clones (survol, sélection, coupe : la visionneuse reprogramme le clone). */
function attacher(m, p, genre) {
  let programme = m.onBeforeCompile, cle = m.customProgramCacheKey;
  const actif = () => m.userData.fin && !m.userData.fin.usure;
  const suite = function (sh, r) { programme.call(m, sh, r); if (actif()) injecter(sh, p, genre); };
  Object.defineProperty(m, 'onBeforeCompile', { configurable: true, get: () => suite, set: (f) => { programme = f; } });
  const cleSuite = () => `${cle.call(m)}${actif() ? `-cles-${genre}` : ''}`;
  Object.defineProperty(m, 'customProgramCacheKey', { configurable: true, get: () => cleSuite, set: (f) => { cle = f; } });
  m.userData.patine = true;                                  // `preparer` calcule les distances aux arêtes
  m.clone = function () { return attacher(new m.constructor().copy(m), p, genre); };
  return m;
}
const cache = new Map();
function matiere(nom, base, params, fini, regl, p, genre) {
  if (cache.has(nom)) return cache.get(nom);
  const m = mat(base).clone();
  m.name = nom;
  for (const [k, v] of Object.entries(params)) if (k === 'color') m.color.setHex(v); else m[k] = v;
  withFinish(m, fini, { fine: 0, wave: 0, tint: 0, rough: 0, ...regl });
  attacher(m, { ...DEFAUT, ...p }, genre);
  m.needsUpdate = true;
  cache.set(nom, m);
  return m;
}
export const peinture = (nom, params, p = {}, env = 1.05) => matiere(nom, 'red', params, 'cast', { env }, p, 'peinture');
export const laque = (nom, params, p = {}, env = 1.05) => matiere(nom, 'red', params, 'cast', { env }, p, 'laque');
export const metal = (nom, params, p = {}, env = 1.5) => matiere(nom, 'darkSteel', params, 'cast', { env }, p, 'metal');

/** Pose aEtat (creux, exposé, graine) ; garde ce que la géométrie porte déjà. fn(x, y, z) → [creux, exposé]. */
export function etat(g, graine = 0, fn = null) {
  const p = g.attributes.position, a = g.attributes.aEtat || new THREE.BufferAttribute(new Float32Array(p.count * 3), 3);
  for (let i = 0; i < p.count; i++) {
    if (fn) { const [c, v] = fn(p.getX(i), p.getY(i), p.getZ(i)); a.setX(i, c); a.setY(i, v); }
    a.setZ(i, graine);
  }
  g.setAttribute('aEtat', a);
  return g;
}
