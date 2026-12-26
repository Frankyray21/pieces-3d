// Plancher des STM-1500 réelles (hors manuel, d'après leurs photos) : madriers de 3 po posés à plat et serrés sur des traverses 6 × 6,
// dessus à y = 0. Sur les photos les joints sont des fentes noires bourrées de boue, les bouts se suivent par groupes de quelques
// madriers, le bois est blond ou brun, usé clair par plaques où les cernes ressortent, noirci où il est mouillé, et la boue des bottes
// passe d'un madrier à l'autre sans s'arrêter au joint. Tout est peint par le shader, au mètre : le dessus reste plat, sans jour ni
// bord gauchi, et un détail plus fin que le pixel s'efface au lieu de clignoter.
import * as THREE from 'three';
import { bruit } from '../_patine/volume.js';

const PO = 0.0254, EP = 3 * PO, MAD = 6 * PO, ENTRAXE = 32 * PO;
const alea = (graine) => { let s = (graine * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
const FAITS = new Map(), C = (h) => new THREE.Color(h);

const VERT_PARS = /* glsl */`#include <common>
attribute vec4 aMad;
attribute float aLarg;
varying vec3 vBois, vBoisN;
varying vec4 vMad;
varying float vLarg;`;
const VERT = /* glsl */`#include <begin_vertex>
vBois = position; vBoisN = normal; vMad = aMad; vLarg = aLarg;`;
const FRAG_PARS = /* glsl */`#include <common>
varying vec3 vBois, vBoisN;
varying vec4 vMad;      // madrier (hasard 0 à 1), travers depuis l'axe (m), distances aux deux bouts (m)
varying float vLarg;    // demi-largeur (m)
uniform highp sampler3D uBoisB;
uniform vec3 uBoisT, uBoisR, uBoisU, uBoisS, uBoisO;   // bois : teinte, madrier roux, usé clair, boue, miettes
uniform vec4 uBoisA;     // contraste d'un madrier à l'autre, part usée, part boueuse, part mouillée
uniform vec4 uBoisP[ 4 ]; // pieds de machine (x, z, demi-longueurs) : plus de boue autour
uniform vec2 uBoisZ;     // z de la première traverse, pas des traverses (m)
float boisEau = 0.0, boisSale = 0.0, boisH = 0.0, boisFin = 0.5;
float boisS( float a, float b, float v ) { return smoothstep( a - b, a + b, v ); }
float boisX( float n ) { return fract( sin( n * 127.1 + 311.7 ) * 43758.5453 ); }`;
const FRAG = /* glsl */`
{
  float h = vMad.x, t = vMad.y, s = vMad.z + h * 41.0, w = vLarg, e = w - abs( t ), b = min( vMad.z, vMad.w );
  vec2 c = vBois.xz; float px = max( length( dFdx( vBois ) ), length( dFdy( vBois ) ) ), fl = clamp( 0.03 + px * 9.0, 0.03, 0.24 );
  float flanc = 1.0 - smoothstep( 0.3, 0.7, abs( vBoisN.y ) );
  // Bruits : dans le fil du madrier (f0 à f2), puis au plancher, tournés, sans égard aux joints (b0 à b4).
  vec4 f0 = texture( uBoisB, vec3( t * 5.3 + h * 7.0, s * 0.31, h * 3.0 ) ), f1 = texture( uBoisB, vec3( t * 21.0, s * 0.8, h * 5.0 ) ), f2 = texture( uBoisB, vec3( t * 47.0, s * 3.1, h * 9.0 ) );
  vec2 q = mat2( 0.83, 0.557, -0.557, 0.83 ) * c;
  vec4 b0 = texture( uBoisB, vec3( q * 0.17, 0.2 ) ), b1 = texture( uBoisB, vec3( q.yx * 0.61, 0.45 ) ), b2 = texture( uBoisB, vec3( q * 2.3, 0.7 ) ), b3 = texture( uBoisB, vec3( q.yx * 8.7, 0.1 ) ), b4 = texture( uBoisB, vec3( q * 27.0, 0.6 ) );
  float fibre = f1.a * 0.45 + f2.a * 0.55, grain = b3.a * 0.5 + b4.a * 0.5; boisFin = grain;
  // Noeud : un sur deux mètres et demi à peu près ; les cernes le contournent.
  float ck = floor( s / 0.9 ), kn = 0.0, dk = 9.0;
  if ( boisX( ck + h * 53.0 ) < 0.36 ) {
    vec2 k = vec2( s - ( ck + 0.2 + 0.6 * boisX( ck * 1.7 + h * 71.0 ) ) * 0.9, t - ( boisX( ck * 2.3 + h * 19.0 ) - 0.5 ) * 1.5 * w );
    dk = length( k * vec2( 0.62, 1.0 ) ) / ( 0.006 + 0.008 * boisX( ck * 3.1 + h ) );
  }
  // Débit sur dosse : le coeur passe sous la face, les cernes y font des flammes au milieu et des traits serrés aux rives.
  vec4 l0 = texture( uBoisB, vec3( s * 0.043, h * 13.0, 0.3 ) );
  float cx = ( fract( h * 17.3 ) - 0.5 ) * 1.5 * w + 0.03 * ( l0.r - 0.5 ), cy = 0.01 + 0.05 * fract( h * 29.1 ) + 0.09 * ( l0.g - 0.5 );
  float r = sqrt( ( t - cx ) * ( t - cx ) + cy * cy ) + 0.006 * ( f0.b - 0.5 ) + 0.012 * exp( - dk * dk * 0.09 );
  float R = r * 205.0, fw = fwidth( R ), va = 1.0 - smoothstep( 0.22, 0.75, fw ), fr = fract( R );
  float veine = mix( 0.3, smoothstep( 0.35, 0.9, fr ) * ( 1.0 - smoothstep( 0.92, 1.0, fr ) ), va * step( fw, 1.5 ) );
  // Bois : chaque madrier a son ton, blond ou roux ; le fil le raye doucement.
  float k1 = fract( h * 7.31 ), k2 = fract( h * 13.7 ), k3 = fract( h * 23.9 );
  vec3 bois = mix( uBoisT, uBoisR, smoothstep( 0.35, 1.0, k1 ) ) * ( 1.0 + uBoisA.x * ( k2 - 0.5 ) );
  bois *= ( 0.82 + 0.36 * f0.r ) * ( 0.9 + 0.2 * f1.g ) * ( 0.84 + 0.32 * fibre ) * ( 1.0 - 0.34 * veine );
  // Usé clair par plaques couchées dans le fil : fibre lavée, cernes en creux bien lisibles.
  float us = f0.g * 0.34 + b0.b * 0.2 + b1.a * 0.12 + texture( uBoisB, vec3( t * 6.0, s * 0.62, h * 11.0 ) ).b * 0.34;
  us = uBoisA.y * boisS( 0.6, 0.11 + 0.5 * fl, us + 0.09 * ( k3 - 0.5 ) + 0.03 * ( fibre - 0.5 ) );
  bois = mix( bois, uBoisU * ( 0.86 + 0.28 * fibre ) * ( 1.12 - 0.42 * veine ), clamp( us, 0.0, 0.9 ) );
  // Noeud, gerces fines dans le fil.
  kn = 1.0 - smoothstep( 0.75, 1.15 + px * 60.0, dk );
  bois = mix( bois, uBoisS * 0.45, 0.8 * kn );
  float ge = boisS( 0.9, 0.03, texture( uBoisB, vec3( t * 13.0 + 0.4, s * 0.22, h * 17.0 ) ).b ) * ( 1.0 - smoothstep( 0.0015, 0.005, px ) );
  bois *= 1.0 - 0.6 * ge;
  // Boue des bottes : film brun continu d'un madrier à l'autre, tassé aux joints, autour des machines et dans les creux du fil.
  float pied = 0.0;
  for ( int i = 0; i < 4; i ++ ) { vec2 d = max( abs( c - uBoisP[ i ].xy ) - uBoisP[ i ].zw, 0.0 ); pied = max( pied, exp( - dot( d, d ) * 9.0 ) * step( 0.001, uBoisP[ i ].z ) ); }
  float bo = b0.r * 0.14 + b1.g * 0.1 + f0.b * 0.2 + b2.b * 0.1 + grain * 0.14 + ( 1.0 - fibre ) * 0.14 + 0.03 + 0.12 * fract( h * 41.3 ) + 0.13 * pied + 0.1 * exp( - e * 42.0 ) - 0.1 * us;
  boisSale = uBoisA.z * boisS( 0.56, 0.17, bo );
  bois = mix( bois, uBoisS * ( 0.72 + 0.56 * grain ) * ( 0.85 + 0.3 * f1.b ), clamp( boisSale, 0.0, 0.88 ) );
  // Miettes : fibres arrachées et boue écrasée, groupées le long des joints et des passages.
  float mi = boisS( 0.72 - 0.09 * b1.r - 0.05 * exp( - e * 30.0 ), 0.02 + 0.3 * fl, b3.b * 0.4 + b2.g * 0.18 + b4.a * 0.42 ) * uBoisA.z;
  bois = mix( bois, uBoisO * ( 0.6 + 0.7 * b4.a ), clamp( mi, 0.0, 0.75 ) );
  // Eau : nappes qui passent les joints, plus ou moins bues par chaque madrier ; le bois y fonce et y luit.
  float eau = b0.g * 0.2 + b1.b * 0.2 + f0.a * 0.12 + b2.r * 0.12 + 0.13 + 0.1 * k3 + 0.1 * pied;
  boisEau = uBoisA.w * boisS( 0.545, 0.1 + 0.4 * fl, eau );
  bois *= mix( vec3( 1.0 ), vec3( 0.5, 0.46, 0.42 ), boisEau );
  // Clous : deux par madrier et par traverse, tête rouillée au ras du bois.
  float dz = ( fract( ( vBois.z - uBoisZ.x ) / uBoisZ.y + 0.5 ) - 0.5 ) * uBoisZ.y, sg = sign( t );
  float dn = length( vec2( dz + 0.02 * ( boisX( h * 31.0 + sg ) - 0.5 ), abs( t ) - 0.62 * w + 0.014 * ( boisX( h * 37.0 + sg * 2.0 ) - 0.5 ) ) );
  float cv = min( 1.0, 2.0e-4 / ( px * px + 1.0e-7 ) );
  bois = mix( bois, uBoisS * 0.55, 0.45 * cv * ( 1.0 - smoothstep( 0.005, 0.022, dn ) ) );
  bois = mix( bois, vec3( 0.035, 0.026, 0.02 ) * ( 0.7 + 0.7 * grain ), cv * ( 1.0 - smoothstep( 0.0062 - 0.5 * px, 0.0068 + 0.5 * px, dn ) ) );
  // Joints : fente noire de 5 à 12 mm entre deux madriers, plus large aux bouts, où le bois est écorné. Plus mince que le pixel, il pâlit.
  float jl = 0.0028 + 0.0035 * f1.r * f1.r, jo = ( 1.0 - smoothstep( jl, jl + 0.0016 + 0.8 * px, e ) ) * clamp( ( jl + 0.0075 ) / ( px + 0.0008 ), 0.0, 1.0 );
  float bl = 0.0035 + 0.007 * k2 + 0.016 * boisS( 0.66, 0.05, f1.b * 0.5 + b3.r * 0.5 ), jb = ( 1.0 - smoothstep( bl, bl + 0.003 + 0.8 * px, b ) ) * clamp( ( bl + 0.004 ) / ( px + 0.0008 ), 0.0, 1.0 );
  float jn = max( jo, jb ) * ( 1.0 - flanc );
  bois = mix( bois, vec3( 0.012, 0.0095, 0.007 ), 0.94 * jn );
  // Tranche et dessous : bois de bout gris de boue.
  bois = mix( bois, mix( uBoisS, bois, 0.35 ) * ( 0.62 + 0.3 * fibre ), flanc );
  boisEau *= ( 1.0 - 0.7 * flanc ) * ( 1.0 - jn ) * ( 1.0 - 0.5 * clamp( mi, 0.0, 1.0 ) );
  boisH = ( 0.0007 * fibre - 0.0005 * veine * va + 0.0016 * mi + 0.0007 * grain * boisSale - 0.004 * jn ) * ( 1.0 - 0.75 * boisEau ) * ( 1.0 - smoothstep( 0.003, 0.012, px ) );
  diffuseColor.rgb = bois;
}`;
const RELIEF = /* glsl */`#include <normal_fragment_maps>
{ vec3 bx = dFdx( - vViewPosition ), by = dFdy( - vViewPosition ), b1 = cross( by, normal ), b2 = cross( normal, bx );
  float bd = dot( bx, b1 ); normal = normalize( abs( bd ) * normal - sign( bd ) * ( dFdx( boisH ) * b1 + dFdy( boisH ) * b2 ) ); }`;
// Reflet borné : sec, le bois reste mat ; mouillé, il luit sans blanchir.
const REFLET = /* glsl */`#include <lights_fragment_end>
{ vec3 bR = reflectedLight.directSpecular + reflectedLight.indirectSpecular; float bM = max( bR.r, max( bR.g, bR.b ) ), bP = mix( 0.011, 0.2 + 0.5 * boisFin * boisFin, boisEau );
  float bK = bM > bP * 0.5 ? ( bP * 0.5 + bP * 0.5 * ( 1.0 - exp( ( bP * 0.5 - bM ) / ( bP * 0.5 ) ) ) ) / bM : 1.0;
  reflectedLight.directSpecular *= bK; reflectedLight.indirectSpecular *= bK; }`;

function matiere({ nom, teinte, roux, use, crasse, ocre, contraste, usure, boue, eau, pieds }, z, pas) {
  if (FAITS.has(nom)) return FAITS.get(nom);
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0 });
  m.name = nom; m.userData.usee = true;   // l'usure du site ne le reprend pas
  if (typeof document === 'undefined') m.color.setHex(teinte);
  const u = { uBoisB: { value: bruit() }, uBoisT: { value: C(teinte) }, uBoisR: { value: C(roux) }, uBoisU: { value: C(use) }, uBoisS: { value: C(crasse) }, uBoisO: { value: C(ocre) }, uBoisA: { value: new THREE.Vector4(contraste, usure, boue, eau) },
    uBoisP: { value: Array.from({ length: 4 }, (_, i) => new THREE.Vector4(...(pieds[i] || [0, 0, 0, 0]))) }, uBoisZ: { value: new THREE.Vector2(z, pas) } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', VERT_PARS).replace('#include <begin_vertex>', VERT);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', FRAG_PARS).replace('#include <color_fragment>', FRAG)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( roughnessFactor, 0.2 + 0.24 * boisFin, boisEau );')
      .replace('#include <normal_fragment_maps>', RELIEF).replace('#include <lights_fragment_end>', REFLET);
  };
  m.customProgramCacheKey = () => 'planches-stm';
  FAITS.set(nom, m);
  return m;
}

/**
 * Plancher x0..x1, z0..z1 (m), madriers selon z. larg : largeur moyenne ; rangs : longueur d'un madrier (m) ; bois : { nom, teinte, roux
 * (madriers les plus foncés), use (bois usé clair), crasse (boue), ocre (miettes), contraste, usure, boue, eau : 0 à 1,
 * pieds : [[x, z, demi-long, demi-large], …] quatre au plus, là où la boue s'amasse }.
 */
export function plancherStm({ x0, x1, z0, z1, larg = 0.2, rangs = 3.66, graine = 1, bois }) {
  const r = alea(graine + 77), P = [], N = [], M = [], L = [], n = Math.max(1, Math.round((x1 - x0) / larg)), m = Math.max(2, Math.round((z1 - z0 - MAD) / ENTRAXE) + 1), pas = (z1 - z0 - MAD) / (m - 1), za = z0 + MAD / 2;
  r(); r();
  // Rives : largeurs inégales, remises à l'échelle de la place.
  const l = Array.from({ length: n }, () => 0.86 + 0.28 * r()), tot = l.reduce((a, b) => a + b, 0), rive = [x0]; for (const v of l) rive.push(rive.at(-1) + (v / tot) * (x1 - x0));
  const quad = (p, nor, h, ax, za0, zb0, w) => { for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...p[i]); N.push(...nor); M.push(h, p[i][0] - ax, p[i][2] - za0, zb0 - p[i][2]); L.push(w); } };
  const boite = (u0, u1, y0, y1, a, b, h, fil = 'z') => {
    const ax = (u0 + u1) / 2, w = (u1 - u0) / 2;
    if (fil === 'x') { // traverse : le fil suit x ; travers et longueur échangés
      const q = (p, nor) => { for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...p[i]); N.push(...nor); M.push(h, (p[i][1] - (y0 + y1) / 2) + (p[i][2] - (a + b) / 2) * 0.5, p[i][0] - u0 + 0.05, u1 - p[i][0] + 0.05); L.push(MAD); } };
      q([[u0, y0, a], [u0, y1, a], [u1, y1, a], [u1, y0, a]], [0, 0, -1]); q([[u0, y0, b], [u1, y0, b], [u1, y1, b], [u0, y1, b]], [0, 0, 1]);
      q([[u0, y0, a], [u0, y0, b], [u0, y1, b], [u0, y1, a]], [-1, 0, 0]); q([[u1, y0, a], [u1, y1, a], [u1, y1, b], [u1, y0, b]], [1, 0, 0]); q([[u0, y0, a], [u1, y0, a], [u1, y0, b], [u0, y0, b]], [0, -1, 0]); q([[u0, y1, a], [u0, y1, b], [u1, y1, b], [u1, y1, a]], [0, 1, 0]);
      return;
    }
    quad([[u0, y1, a], [u0, y1, b], [u1, y1, b], [u1, y1, a]], [0, 1, 0], h, ax, a, b, w);
    quad([[u0, y0, a], [u1, y0, a], [u1, y0, b], [u0, y0, b]], [0, -1, 0], h, ax, a, b, w);
    quad([[u0, y0, a], [u0, y1, a], [u1, y1, a], [u1, y0, a]], [0, 0, -1], h, ax, a - 0.05, b + 0.05, w); quad([[u0, y0, b], [u1, y0, b], [u1, y1, b], [u0, y1, b]], [0, 0, 1], h, ax, a - 0.05, b + 0.05, w);
    if (u0 <= x0 + 1e-6) quad([[u0, y0, a], [u0, y0, b], [u0, y1, b], [u0, y1, a]], [-1, 0, 0], h, ax - 0.03, a - 0.05, b + 0.05, w * 2);
    if (u1 >= x1 - 1e-6) quad([[u1, y0, a], [u1, y1, a], [u1, y1, b], [u1, y0, b]], [1, 0, 0], h, ax + 0.03, a - 0.05, b + 0.05, w * 2);
  };
  // Bouts : sur une traverse, la même pour trois à sept madriers voisins, puis elle change.
  const tr = Math.max(1, Math.round(rangs / pas)); let reste = 0, dep = 0;
  for (let i = 0; i < n; i++) {
    if (reste-- <= 0) { reste = 2 + Math.floor(r() * 5); const a = dep; do dep = 1 + Math.floor(r() * tr); while (dep === a && tr > 1); }
    let a = z0 + r() * 0.035;
    for (let k = dep; ; k += tr) { const fin = k >= m - 1, b = fin ? z1 - r() * 0.035 : za + k * pas; boite(rive[i], rive[i + 1], -EP, 0, a, b, r()); if (fin) break; a = b; }
  }
  for (let k = 0; k < m; k++) boite(x0 + 0.02, x1 - 0.02, -EP - 0.002 - MAD, -EP - 0.002, za + k * pas - MAD / 2, za + k * pas + MAD / 2, r(), 'x');
  const g = new THREE.BufferGeometry();
  for (const [k, a, s] of [['position', P, 3], ['normal', N, 3], ['aMad', M, 4], ['aLarg', L, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
  const o = new THREE.Mesh(g, matiere({ contraste: 0.3, usure: 0.6, boue: 0.5, eau: 0, pieds: [], ...bois }, za, pas));
  o.userData.noEdges = true;
  const G = new THREE.Group(); G.add(o);
  return G;
}
