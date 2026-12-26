// Peinture d'atelier satinée sur acier, usée là où l'outil sert (core knocker, rack à outils, pince à sertir, coffre).
//
// Chaque sommet porte son état (attribut aEtat, posé par `etat`) : usure (0 à 1 : la peinture part, l'acier paraît), crasse
// (0 à 1 : dépôt sombre au pied des cordons et dans les angles), brillant (pièce qui glisse, main) et abri (pas de
// poussière). Un bruit calculé en 3D, sans image répétée, déchire le bord de ces plages : l'usure suit donc l'arête ou le
// contact que le modèle désigne, par morceaux inégaux, jamais au milieu d'une face. La poussière se pose sur les dessus.
import * as THREE from 'three';
import { outil } from '../../models/patine-outils.js';

const PARS = /* glsl */`
varying vec4 vEtat;
uniform vec4 uKa; // arête usée (m), fréquence des plages (1/m), poussière, grain de la peinture (pente)
uniform vec4 uKb; // acier nu : part métallique, rugosité ; rouille ; éraflures
uniform vec4 uKc; // gain des reflets de l'acier nu, brossage, reflet rasant, crasse des angles rentrants
uniform vec3 uKs; // brossage : étirement
uniform float uKf; // 0 : peinture qui s'écaille ; 1 : acier qui se polit peu à peu (aucun bord)
uniform float uKl; // part du reflet direct des lampes
uniform vec3 uKn; // acier nu
uniform vec3 uKt; // crasse
uniform vec3 uKp; // poussière
float kNu = 0.0, kBas = 0.0;
float kH( vec3 p ) { p = fract( p * vec3( 0.1031, 0.1137, 0.0973 ) ); p += dot( p, p.yzx + 33.33 ); return fract( ( p.x + p.y ) * p.z ); }
// Bruit de valeur : pente en xyz, valeur en w.
vec4 kNd( vec3 p ) {
  vec3 i = floor( p ), f = p - i, u = f * f * f * ( f * ( f * 6.0 - 15.0 ) + 10.0 ), d = 30.0 * f * f * ( f * ( f - 2.0 ) + 1.0 );
  float a = kH( i ), b = kH( i + vec3( 1, 0, 0 ) ), c = kH( i + vec3( 0, 1, 0 ) ), e = kH( i + vec3( 1, 1, 0 ) );
  float g = kH( i + vec3( 0, 0, 1 ) ), h = kH( i + vec3( 1, 0, 1 ) ), j = kH( i + vec3( 0, 1, 1 ) ), k = kH( i + vec3( 1, 1, 1 ) );
  float k1 = b - a, k2 = c - a, k3 = g - a, k4 = a - b - c + e, k5 = a - c - g + j, k6 = a - b - g + h, k7 = -a + b + c - e + g - h - j + k;
  return vec4( d * vec3( k1 + k4 * u.y + k6 * u.z + k7 * u.y * u.z, k2 + k5 * u.z + k4 * u.x + k7 * u.z * u.x, k3 + k6 * u.x + k5 * u.y + k7 * u.x * u.y ),
    a + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z );
}
const mat3 kRot = mat3( 0.0, 0.8, 0.6, -0.8, 0.36, -0.48, -0.6, -0.48, 0.64 );
// Quatre octaves ; f0 : fréquence, px : taille du pixel (une octave plus fine que le pixel s'efface).
float kF( vec3 p, float f0, float px ) {
  float s = 0.0, w = 0.5, t = 0.0; vec3 q = kRot * p * f0;
  for ( int i = 0; i < 4; i++ ) { float k = 1.0 - smoothstep( 0.14, 0.55, f0 * px ); s += w * ( k > 0.0 ? mix( 0.5, kNd( q ).w, k ) : 0.5 ); t += w; q = kRot * q * 2.07 + 7.3; f0 *= 2.07; w *= 0.55; }
  return clamp( ( s / t - 0.5 ) * 1.7 + 0.5, 0.0, 1.0 );
}
// Écailles : valeur propre à chaque cellule (−0,5 à 0,5) ; la peinture saute par petits pans, à bords francs.
float kCel( vec2 q ) {
  vec2 i = floor( q ), f = q - i; float d = 9.0, v = 0.0;
  for ( int y = -1; y <= 1; y++ ) for ( int x = -1; x <= 1; x++ ) {
    vec2 g = vec2( float( x ), float( y ) ); float a = kH( vec3( i + g, 3.7 ) ), b = kH( vec3( i + g, 8.1 ) ); vec2 r = g + vec2( a, b ) - f; float e = dot( r, r );
    if ( e < d ) { d = e; v = fract( a * 7.3 + b * 3.1 ); }
  }
  return v - 0.5;
}
// Éraflures : un trait au hasard par case, longueur et sens libres.
float kRaie( vec2 uv, float s, float g, float px, float seuil ) {
  vec2 q = uv / s, c = floor( q ), f = q - c;
  if ( kH( vec3( c, g ) ) > seuil ) return 0.0;
  vec2 a = vec2( kH( vec3( c, g + 1.3 ) ), kH( vec3( c, g + 2.7 ) ) ) * 0.9 + 0.05, b = vec2( kH( vec3( c, g + 3.1 ) ), kH( vec3( c, g + 4.9 ) ) ) * 0.9 + 0.05;
  vec2 pa = f - a, ba = b - a; float h = clamp( dot( pa, ba ) / dot( ba, ba ), 0.0, 1.0 ), d = length( pa - ba * h ) * s, l = 0.00004 + 0.00011 * kH( vec3( c, g + 6.1 ) );
  return ( 1.0 - smoothstep( l * 0.5, l + px, d ) ) * min( 1.0, 2.5 * l / px ) * ( 0.35 + 0.65 * sin( 3.14 * h ) );
}`;

const FRAG = /* glsl */`
if ( gl_FrontFacing ) {
  float kPx = max( length( fwidth( sP ) ) * 0.7, 1e-6 );
  vec3 kQ = sP + vec3( 3.17, 5.31, 1.73 );
  float kVif = ( 1.0 - max( max( vPatVif.x, vPatVif.y ), vPatVif.z ) ) * 0.02, kCre = ( 1.0 - max( max( vPatCreux.x, vPatCreux.y ), vPatCreux.z ) ) * 0.02;
  float kHaut = dot( normalize( vSurfM * sN ), normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) );
  kBas = 1.0 - smoothstep( -0.45, 0.0, kHaut );
  float n1 = kF( kQ, uKa.y, kPx ), n2 = kF( kQ + 1.7, uKa.y * 5.3, kPx ), n3 = kF( kQ + 5.1, uKa.y * 29.0, kPx );
  // Peinture : teinte presque égale, grain très fin.
  diffuseColor.rgb *= 1.0 + 0.05 * ( n1 - 0.5 ) + 0.05 * ( n2 - 0.5 ) + 0.05 * ( n3 - 0.5 );
  roughnessFactor *= 1.0 + 0.1 * ( n2 - 0.5 ) + 0.1 * ( n3 - 0.5 );
  // Grain de poussière : points d'un quart de millimètre, fondus en un voile égal dès qu'ils sont plus fins que le pixel.
  float kP = 1.0 - smoothstep( 0.2, 0.7, 3300.0 * kPx ), n4 = kP > 0.0 ? mix( 0.5, smoothstep( 0.42, 0.8, kNd( kRot * kQ * 3300.0 ).w ) * 0.7 + smoothstep( 0.62, 0.8, kNd( kQ * 1500.0 ).w ) * 0.5, kP ) : 0.5;
  // Brossage (acier) : traits d'outil ou de glissement.
  if ( uKc.y > 0.0 ) {
    float fB = 2400.0, kB = 1.0 - smoothstep( 0.3, 1.2, fB * kPx );
    float br = ( ( kNd( kQ * uKs * fB ).w - 0.5 ) * kB + ( kNd( kQ * uKs * fB * 0.21 + 4.1 ).w - 0.5 ) * 0.8 + ( kNd( kQ * uKs * fB * 0.05 + 9.1 ).w - 0.5 ) * 0.5 ) * uKc.y;
    diffuseColor.rgb *= 1.0 + 0.5 * br; roughnessFactor *= 1.0 + 0.8 * br;
  }
  // Éraflures, plus nombreuses près des endroits usés.
  vec2 kUV = sW.x >= sW.y && sW.x >= sW.z ? sP.zy : ( sW.y >= sW.z ? sP.xz : sP.xy );
  float ra = 0.0;
  if ( uKb.w > 0.0 ) {
    float dn = uKb.w * ( 0.4 + 0.8 * smoothstep( 0.4, 0.7, n1 ) + 1.2 * vEtat.x );
    ra = max( max( kRaie( kUV, 0.027, 1.0, kPx, dn ), kRaie( kUV * mat2( 0.8, 0.6, -0.6, 0.8 ), 0.041, 9.0, kPx, dn * 0.8 ) ), kRaie( kUV * mat2( 0.5, -0.87, 0.87, 0.5 ), 0.011, 17.0, kPx, dn * 0.7 ) );
  }
  diffuseColor.rgb = mix( diffuseColor.rgb, mix( diffuseColor.rgb * 1.2 + 0.02, uKn, 0.35 ), ra * 0.45 );
  roughnessFactor = mix( roughnessFactor, 0.6, ra * 0.4 ); patCC *= 1.0 - 0.7 * ra;
  // Usure : champ du modèle, déchiré par le bruit ; arêtes vives en plus, par morceaux.
  float cU = vEtat.x * 1.02 + 0.95 * ( n1 - 0.5 ) + 0.38 * ( n2 - 0.5 ) + 0.2 * ( n3 - 0.5 ), kD = smoothstep( 0.02, 0.2, vEtat.x );
  if ( vEtat.x > 0.02 && uKf < 0.5 ) { vec2 uE = kUV + 0.0011 * vec2( n3 - 0.5, n2 - 0.5 ); cU += 0.24 * kCel( uE * 260.0 ) * ( 1.0 - smoothstep( 0.25, 0.8, 260.0 * kPx ) ) + 0.15 * kCel( uE.yx * 640.0 ) * ( 1.0 - smoothstep( 0.25, 0.8, 640.0 * kPx ) ); }
  float nu = mix( smoothstep( 0.6, 0.63, cU ) * kD, smoothstep( 0.05, 1.1, vEtat.x + ( 0.35 * ( n1 - 0.5 ) + 0.3 * ( n2 - 0.5 ) + 0.2 * ( n3 - 0.5 ) ) * ( 0.25 + 0.75 * smoothstep( 0.0, 0.35, vEtat.x ) ) ), uKf );
  float lA = uKa.x * ( 0.05 + 2.6 * smoothstep( 0.42, 0.68, n1 * 0.7 + n2 * 0.3 ) );
  nu = max( nu, ( 1.0 - smoothstep( lA * 0.75, lA + kPx, kVif + ( n2 - 0.5 ) * lA * 1.3 + ( n3 - 0.5 ) * lA * 0.7 ) ) * step( 1e-6, uKa.x ) * min( 1.0, 1.5 * lA / kPx ) );
  float mince = smoothstep( 0.3, 0.6, cU ) * kD * ( 1.0 - nu ) * ( 1.0 - uKf ), bord = smoothstep( 0.53, 0.6, cU ) * kD * ( 1.0 - nu ) * ( 1.0 - uKf );
  diffuseColor.rgb *= 1.0 - 0.14 * mince - 0.3 * bord;   // film aminci, puis lèvre salie autour de l'éclat
  vec3 cN = uKn * ( 0.8 + 0.4 * n3 ) * ( 0.88 + 0.24 * n2 );
  float ro = uKb.z * smoothstep( 0.5, 0.78, n2 * 0.55 + n3 * 0.25 + 0.25 * ( 1.0 - smoothstep( 0.62, 0.74, cU ) ) );
  cN = mix( cN, mix( vec3( 0.045, 0.02, 0.013 ), vec3( 0.16, 0.06, 0.028 ), n3 ), ro );
  diffuseColor.rgb = mix( diffuseColor.rgb, cN, nu );
  metalnessFactor = mix( metalnessFactor, uKb.x * ( 1.0 - 0.9 * ro ), nu );
  roughnessFactor = mix( roughnessFactor, mix( uKb.y * ( 0.8 + 0.4 * n3 ), 0.9, ro ), nu );
  patCC *= 1.0 - nu;
  // Main, pièce qui glisse : plus lisse et plus sombre.
  roughnessFactor *= 1.0 - 0.3 * vEtat.z; diffuseColor.rgb *= 1.0 - 0.16 * vEtat.z * ( 0.6 + 0.8 * n2 );
  // Crasse grasse au pied des cordons et dans les angles : dense au fond, fondue au bord.
  float cr = max( vEtat.y, uKc.w * exp( - kCre / 0.0022 ) );
  float sa = clamp( cr * ( 0.55 + 0.75 * n2 + 0.35 * ( n3 - 0.5 ) ) + 0.35 * cr * ( n1 - 0.5 ), 0.0, 0.92 ) * ( 1.0 - 0.45 * nu );
  // Poussière de roc : sur les dessus, plus dense dans les creux, essuyée où l'on touche.
  float des = smoothstep( 0.1, 0.95, kHaut );
  float po = uKa.z * des * clamp( 0.62 + 0.35 * ( n1 - 0.5 ) + 0.25 * ( n2 - 0.5 ) + 0.18 * ( n3 - 0.5 ) + 1.1 * ( n4 - 0.5 ), 0.0, 1.6 ) * ( 1.0 - 0.75 * nu ) * ( 1.0 - 0.7 * vEtat.z ) * ( 1.0 - vEtat.w );
  po = clamp( po + 0.4 * sa * des * step( 0.001, uKa.z ), 0.0, 0.7 );
  diffuseColor.rgb = mix( diffuseColor.rgb, uKt * ( 0.7 + 0.6 * n3 ), sa );
  diffuseColor.rgb = mix( diffuseColor.rgb, uKp * ( 0.8 + 0.4 * n3 ), po );
  float voile = 1.0 - ( 1.0 - sa ) * ( 1.0 - po );
  metalnessFactor *= 1.0 - voile; roughnessFactor = clamp( mix( roughnessFactor, 0.93, voile ), 0.05, 1.0 ); patCC *= ( 1.0 - min( 1.0, 1.35 * po ) ) * ( 1.0 - 0.85 * sa );
  kNu = nu * ( 1.0 - voile ) * ( 1.0 - ro );
  // Relief : grain du pistolet (tenu sous un demi-millimètre), marches des éclats.
  float kG = 1.0 - smoothstep( 0.25, 0.9, 1250.0 * kPx );
  if ( kG > 0.0 ) { vec3 vG = ( kNd( kQ * 1250.0 ).xyz + ( kNd( kRot * kQ * 2900.0 ).xyz * kRot ) * 0.6 ) * uKa.w * kG * ( 1.0 + 1.5 * voile ); sDelta -= vSurfM * ( vG - sN * dot( vG, sN ) ); }
  float hE = smoothstep( 0.57, 0.64, cU ) * kD * 0.00006 * ( 1.0 - uKf );
  vec3 eX = dFdx( - vViewPosition ), eY = dFdy( - vViewPosition ), eN = normalize( vSurfM * sN ), r1 = cross( eY, eN ), r2 = cross( eN, eX );
  float eD = dot( eX, r1 );
  if ( abs( eD ) > 1e-14 && kPx < 0.0004 ) { vec3 eG = - ( dFdx( hE ) * r1 + dFdy( hE ) * r2 ) / eD; sDelta -= eG * min( 1.0, 0.45 / max( length( eG ), 1e-5 ) ); }
}
`;

const DEF = {
  arete: 0.0003, f: 34, poussiere: 0.3, grain: 0.012, nuMetal: 0.85, nuRug: 0.42, rouille: 0.12, raies: 0.12, gain: 2, brosse: 0, sens: [1, 1, 1], rasant: 1, creux: 0, fondu: 0, lampes: 1,
  nu: 0x8b8b8a, terre: 0x2c2520, poudre: 0x7b6e60, loin: false,
};

function attacher(m, p) {
  const prog = Object.getOwnPropertyDescriptor(m, 'onBeforeCompile'), cle = Object.getOwnPropertyDescriptor(m, 'customProgramCacheKey'), copie = m.clone;
  const v4 = (...a) => ({ value: new THREE.Vector4(...a) }), c = (x) => ({ value: new THREE.Color(x) });
  const suite = function (sh, renderer) {
    prog.get.call(m).call(m, sh, renderer);
    if (!sh.fragmentShader.includes('vPatVif')) return; // fantôme : ni relief ni patine
    Object.assign(sh.uniforms, {
      uKa: v4(p.arete, p.f, p.poussiere, p.grain), uKb: v4(p.nuMetal, p.nuRug, p.rouille, p.raies), uKc: v4(p.gain, p.brosse, p.rasant, p.creux),
      uKs: { value: new THREE.Vector3(...p.sens) }, uKf: { value: p.fondu }, uKl: { value: p.lampes }, uKn: c(p.nu), uKt: c(p.terre), uKp: c(p.poudre),
    });
    // Tube ou rond : studio à l'infini. À distance finie, une rampe se reflète en fuseau oblique qui meurt en pleine paroi ;
    // à l'infini, son reflet court d'un bout à l'autre, parallèle à l'axe, comme sur une photo de tube.
    if (p.loin) sh.uniforms.uStudio = { value: new THREE.Vector4(0, 0, 0, 0) };
    sh.vertexShader = sh.vertexShader.replace('varying vec3 vSurfP;', 'varying vec3 vSurfP;\nattribute vec4 aEtat;\nvarying vec4 vEtat;').replace('vSurfP = position;', 'vSurfP = position;\nvEtat = aEtat;');
    sh.fragmentShader = sh.fragmentShader.replace('// Pente 3D (repère pièce)', `${PARS}\n// Pente 3D (repère pièce)`)
      .replace('#include <normal_fragment_begin>', `${FRAG}\n#include <normal_fragment_begin>`)
      .replace('radiance *= uSurfEnv;', 'radiance *= uSurfEnv * mix( 1.0, uKc.x, kNu );')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularF90 *= uKc.z;\n#ifdef USE_CLEARCOAT\n  material.clearcoatF90 *= uKc.z;\n#endif')
      // Dessous d'un tube : le reflet des lampes du sol s'y réduit à un filet blanc, lu comme un trait de contour ; il s'efface.
      .replace('#include <lights_fragment_end>', () => { const k = `uKl${p.loin ? ' * ( 1.0 - 0.9 * kBas )' : ''}`; return `#include <lights_fragment_end>\nreflectedLight.directSpecular *= ${k};\n#ifdef USE_CLEARCOAT\n  clearcoatSpecularDirect *= ${k};\n#endif`; });
  };
  Object.defineProperty(m, 'onBeforeCompile', { configurable: true, get: () => suite, set: (f) => prog.set.call(m, f) });
  const k = () => `${cle.get.call(m).call(m)}-atelier4${p.loin ? 't' : ''}`;
  Object.defineProperty(m, 'customProgramCacheKey', { configurable: true, get: () => k, set: (f) => cle.set.call(m, f) });
  m.clone = () => attacher(copie.call(m), p);
  return m;
}
const faites = new Map();
/** Matière en cache. nom, matière de la palette, propriétés, finition et réglages de withFinish, réglages d'atelier (DEF). */
export function couche(nom, base, params, fini, reglages, v = {}) {
  let m = faites.get(nom);
  if (m) return m;
  m = outil(nom, base, params, fini, { tint: 0, large: 0, craie: 0, wave: 0, rough: 0.02, fine: 0, ...reglages }, { arete: 0, eclats: 0, eraflures: 0, poussiere: 0, crasse: 0, f: 0.02 });
  attacher(m, { ...DEF, ...v });
  m.needsUpdate = true;
  faites.set(nom, m);
  return m;
}
/** Peinture satinée d'atelier (bombe ou pistolet) : large reflet doux, sans vernis de carrosserie. */
export const peinture = (nom, couleur, v = {}, params = {}) => couche(nom, 'red', { color: couleur, roughness: 0.55, clearcoat: 0.5, clearcoatRoughness: 0.5, ...params }, 'paint', null, v);

/** État de chaque sommet : f([x, y, z], [nx, ny, nz]) rend [usure, crasse, brillant, abri] ; ech : unité de l'appelant (m). */
export function etat(g, f, ech = 1) {
  const p = g.attributes.position, n = g.attributes.normal, a = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) {
    const r = f([p.getX(i) / ech, p.getY(i) / ech, p.getZ(i) / ech], [n.getX(i), n.getY(i), n.getZ(i)]);
    for (let j = 0; j < 4; j++) a[i * 4 + j] = Math.min(1, Math.max(0, r[j] || 0));
  }
  g.setAttribute('aEtat', new THREE.BufferAttribute(a, 4));
  return g;
}
/** Dernière main avant la pose : toute géométrie sans état reçoit un état neuf (un attribut absent vaudrait [0, 0, 0, 1]). */
export function finir(o) {
  o.traverse((m) => { if (m.isMesh && !m.geometry.attributes.aEtat) m.geometry.setAttribute('aEtat', new THREE.BufferAttribute(new Float32Array(m.geometry.attributes.position.count * 4), 4)); });
  return o;
}
/** Coupe les triangles jusqu'à ce qu'aucun côté ne dépasse max (m) : une grande face plane peut alors porter un état local.
 *  max peut dépendre du lieu : fonction (x, y, z) du milieu du côté, en mètres.
 *  Un côté est coupé en son milieu selon sa seule longueur, donc pareil des deux côtés : aucun trou. */
export function affiner(g, max) {
  let A = g.index ? g.toNonIndexed() : g; const noms = Object.keys(A.attributes).filter((k) => k !== 'uv'), T = noms.map((k) => A.attributes[k].itemSize), u = A.userData;
  let L = noms.map((k) => A.attributes[k].array), n = A.attributes.position.count, ip = noms.indexOf('position');
  const lim = typeof max === 'function' ? max : () => max;
  for (let tour = 0; tour < 9; tour++) {
    const out = noms.map(() => []), P = L[ip]; let coupe = false;
    const lon = (a, b) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]);
    const met = (a, b) => L.forEach((l, k) => { for (let c = 0; c < T[k]; c++) out[k].push(a === b ? l[a * T[k] + c] : (l[a * T[k] + c] + l[b * T[k] + c]) / 2); });
    const tri = (...v) => { for (const [a, b] of v) met(a, b); };
    for (let i = 0; i < n; i += 3) {
      const v = [i, i + 1, i + 2], l = [lon(v[0], v[1]), lon(v[1], v[2]), lon(v[2], v[0])], c = l.map((x, k) => { const a = v[k] * 3, b = v[(k + 1) % 3] * 3; return x > lim((P[a] + P[b]) / 2, (P[a + 1] + P[b + 1]) / 2, (P[a + 2] + P[b + 2]) / 2); }), nb = c.filter(Boolean).length;
      if (!nb) { tri([v[0], v[0]], [v[1], v[1]], [v[2], v[2]]); continue; }
      coupe = true;
      const d = nb === 1 ? c.indexOf(true) : nb === 2 ? (c.indexOf(false) + 1) % 3 : 0, a = v[d], b = v[(d + 1) % 3], e = v[(d + 2) % 3]; // côté a-b toujours coupé
      if (nb === 1) { tri([a, a], [a, b], [e, e]); tri([a, b], [b, b], [e, e]); }
      else if (nb === 2) { tri([a, b], [b, b], [b, e]); tri([a, a], [a, b], [b, e]); tri([a, a], [b, e], [e, e]); }
      else { tri([a, a], [a, b], [e, a]); tri([a, b], [b, b], [b, e]); tri([e, a], [b, e], [e, e]); tri([a, b], [b, e], [e, a]); }
    }
    L = out.map((l) => Float32Array.from(l)); n = L[ip].length / 3;
    if (!coupe) break;
  }
  const q = new THREE.BufferGeometry(); noms.forEach((k, i) => q.setAttribute(k, new THREE.BufferAttribute(L[i], T[i])));
  q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  const N = q.attributes.normal; if (N) for (let i = 0; i < n; i++) { const x = N.getX(i), y = N.getY(i), z = N.getZ(i), l = Math.hypot(x, y, z) || 1; N.setXYZ(i, x / l, y / l, z / l); }
  q.userData = u;
  return q;
}
