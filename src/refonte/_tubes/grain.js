// Surface vue de près : le relief commun (texture de bruit de 128 points) devient flou quand la caméra s'approche d'un
// outil à main. Ici tout est calculé en millimètres dans le repère de la pièce : grain du métal, piqûres, rayures,
// crasse tassée dans les creux, arêtes frottées, peinture écaillée à bord net. Rien n'est lu dans une image, rien ne se
// répète ; un détail plus fin que le pixel s'efface de lui-même (aucun scintillement de loin).
// Donnée par sommet, aMat (posée par champ.js) : x arête saillante, y creux, z frottement (0 à 1).
import * as THREE from 'three';

const PARS = /* glsl */`
varying vec3 vMat;
uniform vec4 uTb;    // grain, crasse, arêtes, rayures
uniform vec4 uTb2;   // relief, piqûres, taches grasses, sens des traits d'outil (0 : aucun)
uniform vec3 uTbNu, uTbSale, uTbRouille;
float tbH( ivec3 p, uint s ) {
  uvec3 q = uvec3( p ) * uvec3( 1597334677u, 3812015801u, 2798796415u );
  uint n = ( q.x ^ q.y ^ q.z ^ ( s * 2654435769u ) ) * 1597334677u; n ^= n >> 15; n *= 2246822519u; n ^= n >> 13;
  return float( n ) * ( 1.0 / 4294967295.0 );
}
// Bruit continu (0 à 1) et sa pente.
vec4 tbN( vec3 x, uint s ) {
  ivec3 i = ivec3( floor( x ) ); vec3 w = fract( x ), u = w * w * w * ( w * ( w * 6.0 - 15.0 ) + 10.0 ), du = 30.0 * w * w * ( w * ( w - 2.0 ) + 1.0 );
  float a = tbH( i, s ), b = tbH( i + ivec3( 1, 0, 0 ), s ), c = tbH( i + ivec3( 0, 1, 0 ), s ), d = tbH( i + ivec3( 1, 1, 0 ), s ),
    e = tbH( i + ivec3( 0, 0, 1 ), s ), f = tbH( i + ivec3( 1, 0, 1 ), s ), g = tbH( i + ivec3( 0, 1, 1 ), s ), h = tbH( i + ivec3( 1, 1, 1 ), s );
  float k1 = b - a, k2 = c - a, k3 = e - a, k4 = a - b - c + d, k5 = a - c - e + g, k6 = a - b - e + f, k7 = - a + b + c - d + e - f - g + h;
  return vec4( a + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z,
    du * vec3( k1 + k4 * u.y + k6 * u.z + k7 * u.y * u.z, k2 + k5 * u.z + k4 * u.x + k7 * u.z * u.x, k3 + k6 * u.x + k5 * u.y + k7 * u.x * u.y ) );
}
// Même bruit lu dans des axes tournés, deux trames décalées : la grille ne se voit sur aucune face.
const mat3 TBA = mat3( 0.6898, 0.5518, -0.4687, -0.6394, 0.768, -0.0368, 0.3397, 0.3251, 0.8826 );
vec4 tbT( vec3 x, uint s ) {
  vec4 a = tbN( TBA * x, s ), b = tbN( ( x * TBA ).yzx * 1.31 + 7.3, s + 100u );
  return vec4( clamp( 0.5 + ( a.x + b.x - 1.0 ) * 0.72, 0.0, 1.0 ), ( a.yzw * TBA + TBA * ( b.wyz * 1.31 ) ) * 0.6 );
}
// Rayure : au plus une par case de c mm, droite ou à peine courbe, de longueur et de force inégales.
float tbR( vec2 q, float c, uint s, float px, float part, float biais ) {
  vec2 i = floor( q / c ), f = q - ( i + 0.5 ) * c; ivec3 k = ivec3( ivec2( i ), 7 );
  float h = tbH( k, s ), a = biais + ( tbH( k, s + 1u ) - 0.5 ) * ( biais == 0.0 ? 6.2832 : 0.9 ), l = c * ( 0.16 + 0.32 * tbH( k, s + 2u ) );
  vec2 d = vec2( cos( a ), sin( a ) );
  float t = dot( f, d ), n = dot( f, vec2( - d.y, d.x ) ) + ( tbH( k, s + 3u ) - 0.5 ) * c * 0.3 + t * t * ( h - 0.5 ) * 0.02, e = 0.025 + 0.05 * h * h;
  float r = 1.0 - smoothstep( e, e + max( px, 0.03 ), abs( n ) );
  return r * min( 1.0, 2.0 * e / max( px, 1e-4 ) ) * ( 1.0 - smoothstep( 0.55, 1.0, abs( t ) / l ) ) * step( h, part ) * ( 0.35 + 0.65 * tbH( k, s + 4u ) );
}`;

const COMMUN = /* glsl */`
float tbCC = 1.0;
vec3 tP = sP * 1000.0;
bool tX = sW.x >= sW.y && sW.x >= sW.z, tY = ! tX && sW.y >= sW.z;
vec2 tQ = tX ? tP.zy : ( tY ? tP.xz : tP.xy );
float tPx = max( length( fwidth( tP ) ) * 0.7, 1e-4 );
if ( gl_FrontFacing ) {
  vec4 n1 = tbN( TBA * tP / 13.0, 1u ), n2 = tbT( tP / 3.6 + n1.x, 2u ), n3 = tbT( tP / 1.0, 3u ), n4 = tbN( TBA * tP / 0.32, 4u );
  float g5 = tPx < 0.11 ? ( tbN( TBA * tP / 0.1, 6u ).x - 0.5 ) * ( 1.0 - smoothstep( 0.03, 0.11, tPx ) ) : 0.0;
  float v3 = 1.0 - smoothstep( 0.35, 0.95, tPx ), v4 = 1.0 - smoothstep( 0.1, 0.32, tPx ), v2 = 1.0 - smoothstep( 1.2, 3.2, tPx );
  float g2 = ( n2.x - 0.5 ) * v2, g3 = ( n3.x - 0.5 ) * v3, g4 = ( n4.x - 0.5 ) * v4 + 0.6 * g5;
  vec3 pente = ( n3.yzw * 0.55 * v3 + ( n4.yzw * TBA ) * 0.45 * v4 ) * uTb2.x;
  float raie = ( tbR( tQ, 11.0, 20u, tPx, 0.7, uTb2.w ) + tbR( mat2( 0.8, 0.6, -0.6, 0.8 ) * tQ, 6.0, 40u, tPx, 0.6, 0.0 ) + 0.7 * tbR( mat2( 0.35, -0.94, 0.94, 0.35 ) * tQ, 3.4, 60u, tPx, 0.45, uTb2.w ) ) * uTb.w;`;

const METAL = /* glsl */`
  vec3 base = diffuseColor.rgb;
  // Traits d'outil (meule, laminage) : très fins, en travers ou en long.
  float trait = 0.0;
  if ( uTb2.w > 0.0 ) { vec3 tT = tP * vec3( 0.09, 3.6, 3.6 ); trait = ( tbN( tT, 5u ).x - 0.5 ) * ( 1.0 - smoothstep( 0.12, 0.4, tPx ) ); }
  float fin = 0.7 * g3 + 0.9 * g4;
  diffuseColor.rgb *= 1.0 + uTb.x * ( 0.35 * ( n1.x - 0.5 ) + 0.22 * g2 + fin + 0.8 * trait );
  roughnessFactor *= 1.0 + 0.4 * ( n1.x - 0.5 ) + 0.2 * g2 + 0.35 * g3 + 0.35 * g4 + 0.4 * trait;
  // Taches grasses : film brun, mangé par le grain fin.
  float tache = smoothstep( -0.1, 0.22, n1.x * 0.62 + n2.x * 0.22 + 0.4 * g3 + 0.4 * g4 - 0.45 ) * uTb2.z;
  diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * uTbRouille, tache );
  roughnessFactor += 0.1 * tache;
  // Piqûres : points sombres, serrés par plages.
  float piq = smoothstep( 0.74, 0.86, n4.x * 0.62 + n3.x * 0.38 + 0.3 * ( n1.x - 0.5 ) + 0.1 * g2 ) * v4 * uTb2.y;
  diffuseColor.rgb *= 1.0 - 0.5 * piq; roughnessFactor += 0.2 * piq;
  // Arêtes et zones frottées : métal clair, fondu dans le grain fin, traits fins.
  float vif = smoothstep( 0.22, 0.85, vMat.x * ( 0.75 + 0.5 * n1.x ) + 0.3 * g2 + 0.35 * g3 + 0.3 * g4 ) * uTb.z;
  float poli = clamp( vMat.z * ( 0.9 + 0.5 * g2 + 0.6 * g3 + 0.6 * g4 ), 0.0, 1.0 );
  float clair = max( vif, poli );
  diffuseColor.rgb = mix( diffuseColor.rgb, uTbNu * ( 1.0 + 0.6 * uTb.x * fin ), clair * 0.85 );
  roughnessFactor = mix( roughnessFactor, 0.3 + 0.12 * g3 + 0.12 * g4, clair * 0.75 );
  diffuseColor.rgb = mix( diffuseColor.rgb, uTbNu * 1.05, min( raie, 1.0 ) * 0.55 );
  pente *= 1.0 - 0.6 * clair;
  // Crasse tassée dans les creux et contre les joints : mate, sans éclat de métal.
  float sale = smoothstep( 0.52, 0.74, vMat.y * 1.25 + 0.35 * ( n1.x - 0.5 ) + 0.35 * g2 + 0.45 * g3 + 0.35 * g4 ) * uTb.y * ( 1.0 - 0.8 * vif );
  diffuseColor.rgb = mix( diffuseColor.rgb, uTbSale * ( 1.0 + 1.1 * g3 + 0.9 * g4 ), 0.88 * sale );
  metalnessFactor *= 1.0 - 0.85 * sale;
  roughnessFactor = clamp( mix( roughnessFactor, 0.86, sale ), 0.12, 1.0 );`;

const PEINT = /* glsl */`
  // Peinture : champ d'usure (arêtes, bouts, mains) contre un bruit à quatre échelles ; bord net, en petites écailles.
  vec4 nL = tbN( tP * vec3( 0.03, 0.24, 0.24 ), 9u );
  float nA = tbN( tP * vec3( 0.075, 0.03, 0.03 ), 11u ).x;   // le long de la barre : passages usés, passages presque intacts
  float f = smoothstep( 0.1, 0.75, vMat.x ) * uTb.z * ( 0.3 + 0.75 * nA + 0.35 * n1.x ) + vMat.z * ( 0.35 + 1.35 * nL.x ) + 0.34 * ( n1.x - 0.5 ) + 0.42 * ( n2.x - 0.5 ) + 0.22 * ( n3.x - 0.5 ) * v3 + 0.1 * g4;
  float bord = 0.012 + 0.07 * smoothstep( 0.1, 1.5, tPx ), nu = smoothstep( 0.5 - bord, 0.5 + bord, f );
  // Éclats isolés, petits.
  float ec = smoothstep( 0.82, 0.845, n2.x * 0.72 + n3.x * 0.28 + 0.12 * ( n1.x - 0.5 ) ) * v2; nu = max( nu, ec );
  vec3 p0 = diffuseColor.rgb;
  // Peau de la peinture : plus ou moins chargée, passée, tachée par les mains et la poussière.
  diffuseColor.rgb *= 1.0 + uTb.x * ( 0.7 * ( n1.x - 0.5 ) + 0.5 * ( nL.x - 0.5 ) + 0.4 * g2 + 0.55 * g3 + 0.5 * g4 );
  roughnessFactor *= 1.0 + 0.5 * ( n1.x - 0.5 ) + 0.4 * ( nL.x - 0.5 ) + 0.5 * g3;
  float haut = dot( normalize( vSurfM * sN ), normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) );
  float film = smoothstep( -0.12, 0.3, 0.5 * n1.x + 0.25 * n2.x + 0.35 * nL.x + 0.6 * g3 + 0.6 * g4 - 0.6 + 0.12 * max( haut, 0.0 ) );
  float sale = clamp( uTb2.z * film * 0.3 + uTb.y * smoothstep( 0.3, 0.75, vMat.y + 0.6 * g2 + 0.5 * g3 ) * 0.7, 0.0, 0.8 );
  diffuseColor.rgb = mix( diffuseColor.rgb, uTbSale * ( 1.0 + 1.2 * g3 + g4 ), sale );
  roughnessFactor = mix( roughnessFactor, 0.85, sale );
  // Rayures : la peinture blanchit ; les plus fortes vont à l'acier.
  diffuseColor.rgb = mix( diffuseColor.rgb, p0 * 1.25 + vec3( 0.1, 0.075, 0.065 ), min( raie, 1.0 ) * 0.6 );
  nu = max( nu, smoothstep( 0.72, 0.9, raie ) * 0.9 );
  // Rouille : auréole mangée sous le bord de la peinture, petits points de piqûre.
  float aur = smoothstep( 0.3, 0.5, f + 0.5 * g3 + 0.2 * g4 ) * smoothstep( 0.42, 0.6, n1.x + 0.4 * g2 );
  float pt = smoothstep( 0.8, 0.86, n3.x + 0.5 * ( n1.x - 0.5 ) + 0.35 * g2 + 0.15 * g4 ) * v3;
  float r = clamp( 0.75 * aur + 0.6 * pt * uTb2.y, 0.0, 0.9 ) * ( 1.0 - nu );
  diffuseColor.rgb = mix( diffuseColor.rgb, uTbRouille * ( 0.75 + 1.0 * g3 + 0.6 * g4 ), r );
  roughnessFactor = mix( roughnessFactor, 0.9, r );
  // Acier découvert : gris bruni, taches de rouille franches, rayé ; poli là où l'on frotte encore (arête, main).
  float ro = smoothstep( 0.42, 0.56, 0.55 * n2.x + 0.3 * n1.x + 0.3 * n3.x - 0.05 - 0.22 * vMat.x + 0.2 * g4 );
  vec3 ac = mix( uTbNu * ( 0.72 + 0.7 * g3 + 0.5 * g4 + 0.25 * vMat.x + 0.5 * min( raie, 1.0 ) ), uTbRouille * ( 1.0 + 1.3 * g3 + g4 ), ro * 0.85 );
  // Tranche de la peinture : liseré sombre d'une fraction de millimètre.
  float tr = smoothstep( 0.47 - bord, 0.5, f ) * ( 1.0 - smoothstep( 0.5, 0.52 + bord, f ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, ac, nu ) * ( 1.0 - 0.3 * tr );
  metalnessFactor = mix( metalnessFactor, 0.88 * ( 1.0 - 0.9 * ro ), nu );
  roughnessFactor = clamp( mix( roughnessFactor, mix( 0.4 + 0.4 * g3, 0.92, ro ), nu ), 0.1, 1.0 );
  pente = pente * mix( 0.35, 1.5, nu ) + tr * ( n2.yzw * 0.5 + n3.yzw * 0.5 * v3 ) * 0.5;
  tbCC = ( 1.0 - nu ) * ( 1.0 - r ) * ( 1.0 - min( 1.0, 1.5 * sale ) );`;

const FIN = /* glsl */`
  pente -= sN * dot( pente, sN );
  sDelta -= vSurfM * pente;
}`;

const coul = (c) => ({ value: new THREE.Color(c) });
/**
 * Donne à une matière (déjà passée par withFinish) son grain au millimètre. Réglages : grain, crasse, arete, raies,
 * relief, piq, tache (0 à 1 environ), biais (sens des rayures et des traits d'outil, 0 : au hasard, sans traits),
 * nu, sale, rouille (couleurs ; pour un métal, rouille multiplie la teinte sous les taches grasses), peinte.
 */
export function grainer(m, reglages = {}) {
  const r = { grain: 0.5, crasse: 0.9, arete: 1, raies: 0.6, relief: 0.05, piq: 0.6, tache: 0.5, biais: 0, nu: 0xbdb8b0, sale: 0x3a2f26, rouille: 0xb49a82, peinte: false, ...reglages };
  const u = {
    uTb: { value: new THREE.Vector4(r.grain, r.crasse, r.arete, r.raies) }, uTb2: { value: new THREE.Vector4(r.relief, r.piq, r.tache, r.biais) },
    uTbNu: coul(r.nu), uTbSale: coul(r.sale), uTbRouille: coul(r.rouille),
  };
  let programme = m.onBeforeCompile, cle = m.customProgramCacheKey;
  // Une variante « usure de chantier » (simulateurs) garde son propre habillage.
  const actif = () => m.userData.fin && !m.userData.fin.usure;
  const suite = function (shader, renderer) {
    programme.call(m, shader, renderer);
    if (!actif()) return;
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace('varying vec3 vSurfP;', 'varying vec3 vSurfP;\nattribute vec3 aMat;\nvarying vec3 vMat;')
      .replace('vSurfP = position;', 'vSurfP = position;\nvMat = aMat;');
    shader.fragmentShader = shader.fragmentShader
      .replace('// Pente 3D (repère pièce)', `${PARS}\n// Pente 3D (repère pièce)`)
      .replace('#include <normal_fragment_begin>', `${COMMUN}${r.peinte ? PEINT : METAL}${FIN}\n#include <normal_fragment_begin>`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
  material.clearcoat *= tbCC;
#endif`);
  };
  Object.defineProperty(m, 'onBeforeCompile', { configurable: true, get: () => suite, set: (f) => { programme = f; } });
  const cleSuite = () => `${cle.call(m)}${actif() ? `-tube${r.peinte ? '-peint' : ''}` : ''}`;
  Object.defineProperty(m, 'customProgramCacheKey', { configurable: true, get: () => cleSuite, set: (f) => { cle = f; } });
  const clone = m.clone;
  m.clone = function () { return grainer(clone.call(m), r); };
  m.needsUpdate = true;
  return m;
}
