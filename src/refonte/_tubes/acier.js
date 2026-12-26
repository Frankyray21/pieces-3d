// Habillage sur mesure d'une matière du site : chaque outil écrit son propre morceau de GLSL (peau de forge, tube étiré,
// émail…). Ici, seulement ce qui leur est commun : des bruits calculés au millimètre, sans image donc sans motif qui revient ;
// l'effacement de tout détail plus fin que le pixel ; le branchement au programme de la visionneuse et de ses clones
// (survol, sélection, coupe) ; le reflet d'une rampe de studio parallèle à une pièce longue.
import * as THREE from 'three';
import { withFinish } from '../../viewer/materials.js';

/** Couleur écrite en GLSL (linéaire). */
export const lin = (hex) => { const c = new THREE.Color(hex); return `vec3( ${c.r.toFixed(5)}, ${c.g.toFixed(5)}, ${c.b.toFixed(5)} )`; };

const BRUIT = /* glsl */`
float hH( ivec3 p, uint s ) {
  uvec3 q = uvec3( p ) * uvec3( 1597334677u, 3812015801u, 2798796415u );
  uint n = ( q.x ^ q.y ^ q.z ^ ( s * 2654435769u ) ) * 1597334677u; n ^= n >> 15; n *= 2246822519u; n ^= n >> 13;
  return float( n ) * ( 1.0 / 4294967295.0 );
}
// Bruit continu : valeur (0 à 1) en x, pente en yzw.
vec4 hN( vec3 x, uint s ) {
  ivec3 i = ivec3( floor( x ) ); vec3 w = fract( x ), u = w * w * w * ( w * ( w * 6.0 - 15.0 ) + 10.0 ), du = 30.0 * w * w * ( w * ( w - 2.0 ) + 1.0 );
  float a = hH( i, s ), b = hH( i + ivec3( 1, 0, 0 ), s ), c = hH( i + ivec3( 0, 1, 0 ), s ), d = hH( i + ivec3( 1, 1, 0 ), s ),
    e = hH( i + ivec3( 0, 0, 1 ), s ), f = hH( i + ivec3( 1, 0, 1 ), s ), g = hH( i + ivec3( 0, 1, 1 ), s ), h = hH( i + ivec3( 1, 1, 1 ), s );
  float k1 = b - a, k2 = c - a, k3 = e - a, k4 = a - b - c + d, k5 = a - c - e + g, k6 = a - b - e + f, k7 = - a + b + c - d + e - f - g + h;
  return vec4( a + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z,
    du * vec3( k1 + k4 * u.y + k6 * u.z + k7 * u.y * u.z, k2 + k5 * u.z + k4 * u.x + k7 * u.z * u.x, k3 + k6 * u.x + k5 * u.y + k7 * u.x * u.y ) );
}
// Le même dans des axes tournés, deux trames décalées : la grille ne se voit sur aucune face.
const mat3 HA = mat3( 0.6898, 0.5518, -0.4687, -0.6394, 0.768, -0.0368, 0.3397, 0.3251, 0.8826 );
vec4 hT( vec3 x, uint s ) {
  vec4 a = hN( HA * x, s ), b = hN( ( x * HA ).yzx * 1.31 + 7.3, s + 100u );
  return vec4( clamp( 0.5 + ( a.x + b.x - 1.0 ) * 0.72, 0.0, 1.0 ), ( a.yzw * HA + HA * ( b.wyz * 1.31 ) ) * 0.6 );
}
// Part visible d'un motif de t mm quand un pixel couvre px mm.
float hVu( float t, float px ) { return 1.0 - smoothstep( 0.28 * t, 0.85 * t, px ); }
// Rayures : une au plus par case de c mm, droites ou à peine courbes ; biais 0 : au hasard, sinon son sens (radians), à d près.
float hRaie( vec2 q, float c, uint s, float px, float part, float biais, float d ) {
  vec2 i = floor( q / c ), f = q - ( i + 0.5 ) * c; ivec3 k = ivec3( ivec2( i ), 7 );
  float h = hH( k, s ), a = biais + ( hH( k, s + 1u ) - 0.5 ) * 2.0 * d, l = c * ( 0.14 + 0.32 * hH( k, s + 2u ) );
  vec2 u = vec2( cos( a ), sin( a ) );
  float t = dot( f, u ), n = dot( f, vec2( - u.y, u.x ) ) + ( hH( k, s + 3u ) - 0.5 ) * c * 0.3 * min( d, 1.0 ) + t * t * ( h - 0.5 ) * 0.02, e = 0.02 + 0.05 * h * h;
  float r = 1.0 - smoothstep( e, e + max( px, 0.03 ), abs( n ) );
  return r * min( 1.0, 2.0 * e / max( px, 1e-4 ) ) * ( 1.0 - smoothstep( 0.55, 1.0, abs( t ) / l ) ) * step( h, part ) * ( 0.35 + 0.65 * hH( k, s + 4u ) );
}
// Gouttes : au plus une par case de c mm, de tailles très inégales ; distance au bord (mm, négative dedans).
float hGoutte( vec3 p, float c, uint s, float part ) {
  vec3 q = p / c; ivec3 i = ivec3( floor( q ) );
  if ( hH( i, s ) > part ) return 99.0;
  vec3 o = vec3( hH( i, s + 1u ), hH( i, s + 2u ), hH( i, s + 3u ) ) * 0.5 + 0.25;
  float r = hH( i, s + 4u );
  return length( ( fract( q ) - o ) * c ) - c * ( 0.05 + 0.19 * r * r );
}
// Direction du studio vue de l'œil : az radians à droite de la caméra, el au-dessus de l'horizon (repère de la vue).
vec3 hDir( float az, float el ) {
  vec3 h = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ), f = normalize( vec3( 0.0, 0.0, 1.0 ) - h * h.z );
  return h * sin( el ) + cos( el ) * ( f * cos( az ) + cross( h, f ) * sin( az ) );
}
// Rampe de studio parallèle à l'axe a de la pièce, dans la direction d : sur un tube, son reflet est un filet droit et continu
// d'un bout à l'autre. larg, flou : demi-largeur et fondu (radians).
float hRampe( vec3 n, vec3 v, vec3 a, vec3 d, float larg, float flou ) {
  vec3 r = reflect( - v, n ), dp = d - a * dot( d, a ), rp = r - a * dot( r, a );
  float ld = length( dp ), lr = length( rp );
  return ( 1.0 - smoothstep( larg, larg + flou, acos( clamp( dot( dp, rp ) / max( ld * lr, 1e-4 ), -1.0, 1.0 ) ) ) ) * smoothstep( 0.05, 0.3, min( ld, lr ) );
}`;

/**
 * Pose `corps` (GLSL) sur une matière déjà passée par withFinish, et sur ses clones. Il lit P (mm, repère de la pièce), px (mm
 * par pixel), Q (mm, plan dominant), sN, vHaut (−1 à 1, vers le ciel), les attributs demandés (v + nom sans le « a »), et
 * retouche diffuseColor, roughnessFactor, metalnessFactor, hPente (pente du relief), hNorm (normale de base recalculée au
 * pixel, repère de la pièce ; nulle : celle du maillage), hCC (part du vernis), hGain (gain de tous les reflets du studio),
 * hEclat (gain des seuls reflets vifs), hVernis (gain des reflets du studio dans le vernis) et hDirect (gain du reflet des
 * lampes). `lumiere` s'ajoute après l'éclairage : hN0 (normale), hV (œil), hSpec (couleur du reflet), hLustre (0 à 1, posé
 * par `corps`).
 */
export function habiller(m, o) {
  const { cle, attributs = { aMat: 'vec3' }, pars = '', corps, lumiere = '' } = o;
  let programme = m.onBeforeCompile, clef = m.customProgramCacheKey;
  const actif = () => m.userData.fin && !m.userData.fin.usure, at = Object.entries(attributs), v = (n) => `v${n.slice(1)}`;
  const suite = function (sh, rendu) {
    programme.call(m, sh, rendu);
    if (!actif()) return;
    // Normales et attributs lus au centroïde : sur une facette plus fine que le pixel (flanc de filet, arête cassée), la valeur
    // extrapolée hors de la facette donnait des points noirs ou blancs le long des arêtes.
    sh.vertexShader = sh.vertexShader.replace('#include <normal_pars_vertex>', 'centroid varying vec3 vNormal;').replace('varying vec3 vSurfN;', 'centroid varying vec3 vSurfN;')
      .replace('varying vec3 vSurfP;', `varying vec3 vSurfP;\n${at.map(([n, t]) => `attribute ${t} ${n};\ncentroid varying ${t} ${v(n)};`).join('\n')}`)
      .replace('vSurfP = position;', `vSurfP = position;\n${at.map(([n]) => `${v(n)} = ${n};`).join('\n')}`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_pars_fragment>', 'centroid varying vec3 vNormal;').replace('varying vec3 vSurfN;', 'centroid varying vec3 vSurfN;')
      .replace('// Pente 3D (repère pièce)', `${at.map(([n, t]) => `centroid varying ${t} ${v(n)};`).join('\n')}\n${BRUIT}\n${pars}\n// Pente 3D (repère pièce)`)
      .replace('#include <normal_fragment_begin>', `float hCC = 1.0, hEclat = 1.0, hGain = 1.0, hDirect = 1.0, hLustre = 0.0, hVernis = 1.0; vec3 hNorm = vec3( 0.0 );
if ( gl_FrontFacing ) {
  vec3 P = sP * 1000.0, hPente = vec3( 0.0 );
  float px = max( length( fwidth( P ) ) * 0.7, 1e-4 ), vHaut = dot( normalize( vSurfM * sN ), normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) );
  vec2 Q = sW.x >= sW.y && sW.x >= sW.z ? P.zy : ( sW.y >= sW.z ? P.xz : P.xy );
  ${corps}
  hPente -= sN * dot( hPente, sN );
  sDelta -= vSurfM * hPente;
  roughnessFactor = clamp( roughnessFactor, 0.06, 1.0 );
}
#include <normal_fragment_begin>
if ( dot( hNorm, hNorm ) > 0.1 ) { normal = normalize( vSurfM * hNorm ); nonPerturbedNormal = normal; }`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\n  material.clearcoat *= hCC;\n#endif')
      // La visionneuse écrête les reflets vifs (tôles nues) : sur un acier presque noir, ils s'éteignaient. hEclat les rend.
      .replace('#include <lights_fragment_end>', `{ float hPic = max( radiance.r, max( radiance.g, radiance.b ) ); radiance *= hGain * mix( 1.0, hEclat, smoothstep( 0.35, 1.6, hPic ) ); }
#ifdef USE_CLEARCOAT
  clearcoatRadiance *= hVernis;
#endif
#include <lights_fragment_end>
{ vec3 hN0 = normal, hV = geometryViewDir, hSpec = material.specularColor;
  reflectedLight.directSpecular *= hDirect;
#ifdef USE_CLEARCOAT
  clearcoatSpecularDirect *= hDirect;
#endif
  ${lumiere} }`);
  };
  Object.defineProperty(m, 'onBeforeCompile', { configurable: true, get: () => suite, set: (f) => { programme = f; } });
  const suiteClef = () => `${clef.call(m)}${actif() ? `-habit-${cle}` : ''}`;
  Object.defineProperty(m, 'customProgramCacheKey', { configurable: true, get: () => suiteClef, set: (f) => { clef = f; } });
  const cloner = m.clone;
  m.clone = function () { return habiller(cloner.call(m), o); };
  m.needsUpdate = true;
  return m;
}

const cache = new Map();
/** Matière habillée, nommée, créée une fois. fini : 'cast', 'machined'… ; env : gain des reflets ; le relief commun est coupé. */
export function acier(nom, params, fini, env, habit) {
  if (!cache.has(nom)) {
    const C = 'clearcoat' in params ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
    const m = new C({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...params });
    m.name = nom;
    withFinish(m, fini, { fine: 0, wave: 0, tint: 0, rough: 0, large: 0, craie: 0, env });
    cache.set(nom, habiller(m, { cle: nom, ...habit }));
  }
  return cache.get(nom);
}

/** Pose un attribut par sommet : fn([x, y, z] mm, [nx, ny, nz]) → n valeurs. */
export function poser(g, nom, n, fn) {
  const p = g.attributes.position, q = g.attributes.normal, a = new Float32Array(p.count * n);
  for (let i = 0; i < p.count; i++) a.set(fn([p.getX(i) * 1000, p.getY(i) * 1000, p.getZ(i) * 1000], [q.getX(i), q.getY(i), q.getZ(i)], i), i * n);
  g.setAttribute(nom, new THREE.BufferAttribute(a, n));
  return g;
}
