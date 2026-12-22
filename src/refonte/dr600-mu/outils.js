// Outils et matières du modèle DR600-MU refait à neuf (mètres, Y vers le haut).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as S from '../../viewer/shapes.js';
import { withFinish } from '../../viewer/materials.js';

export { S, THREE };
export const PO = 0.0254;
export const PI = Math.PI;

const matiere = (nom, p, fin) => {
  const m = new THREE.MeshPhysicalMaterial({ metalness: 0, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...p });
  m.name = nom;
  return fin ? withFinish(m, fin) : m;
};
// ---------------------------------------------------------------- saleté propre à la DR600 (vue d'ensemble seulement)
// Le shader d'usure du site trace sur les tôles des coulures à pas fixe (33 cm) : sur les grands panneaux jaunes on n'y voit
// que des stries répétées. La peinture jaune le garde, mais ses coulures sont remplacées par des coulures éparses, chacune
// avec sa place, sa largeur et sa longueur, et la crasse se dépose là où elle se dépose en vrai : bas de caisse éclaboussé,
// poussière sur les dessus, charnières, joints, graisseurs. DEPOTS : segments [a, b, rayon, force] dans le repère de la pièce.
const NDEP = 26;
const SALE_PARS = /* glsl */`uniform vec4 uUsure;
uniform vec4 uDrA[ ${NDEP} ];
uniform vec4 uDrB[ ${NDEP} ];
float drH( float n ) { return fract( sin( n * 91.345 + 0.7 ) * 47453.5453 ); }
float drCoul( float x, float y, float w, float h, float f ) {
  float i = floor( x / w ), a = drH( i + f * 13.7 ), b = drH( i * 1.7 + f * 5.3 + 4.1 );
  float yy = y / h + a * 5.0, j = floor( yy ), v = yy - j, e = drH( j * 3.1 + i * 7.7 + f );
  float t = ( 0.96 - v ) / ( 0.25 + 0.65 * drH( e * 57.0 ) );
  float u = ( fract( x / w ) - 0.5 - 0.24 * ( e - 0.5 ) - 0.015 * sin( y * 11.0 + a * 40.0 ) ) / ( 0.05 + 0.16 * b );
  return step( 0.6, e ) * smoothstep( 0.0, 0.05, t ) * exp( - u * u ) * ( 1.0 - smoothstep( 0.1, 1.0, t ) ) * ( 0.5 + 0.5 * b );
}`;
const SALE_FRAG = /* glsl */`
{
  vec3 dH = normalize( viewMatrix[ 1 ].xyz * vSurfM ), dT = cross( dH, sN );
  float dL = length( dT );
  dT = dL > 0.05 ? dT / dL : vec3( 1.0, 0.0, 0.0 );
  float dX = dot( sP, dT ), dY = dot( sP, dH ), dF = dot( floor( sN * 2.3 + 0.5 ), vec3( 1.0, 7.0, 31.0 ) );
  float dV = smoothstep( 0.6, 0.95, vert );
  float drNoir = 1.0 - smoothstep( 0.05, 0.2, max( diffuseColor.r, diffuseColor.g ) ); // noirs et gomme : boue plus grise, plus mince
  // coulures éparses
  float cou = ( drCoul( dX, dY, 0.173, 0.83, dF ) + 0.8 * drCoul( dX + 3.17, dY + 0.31, 0.067, 0.47, dF + 3.0 ) ) * dV * smoothstep( 0.3, 0.7, nL );
  diffuseColor.rgb *= vec3( 1.0 ) - clamp( cou, 0.0, 1.0 ) * vec3( 0.15, 0.17, 0.2 );
  // crasse aux joints, charnières et graisseurs, et ses coulures
  float dep = 0.0, bav = 0.0;
  float dB = ( nM - 0.5 ) * 0.7 + ( nC - 0.5 ) * 0.75 + ( nF - 0.5 ) * 0.45;
  float dS = smoothstep( 0.45, 0.8, texture2D( uSurfTex, vec2( dX * 3.7 + 0.3, dY * 0.31 ) ).b * 0.6 + mix( drH( floor( dX * 47.0 ) + dF ), drH( floor( dX * 47.0 ) + 1.0 + dF ), smoothstep( 0.0, 1.0, fract( dX * 47.0 ) ) ) * 0.35 );
  for ( int k = 0; k < ${NDEP}; k ++ ) {
    vec4 A = uDrA[ k ], B = uDrB[ k ];
    if ( A.w <= 0.0 ) break;
    vec3 ab = B.xyz - A.xyz, ap = sP - A.xyz;
    vec3 q = ap - ab * clamp( dot( ap, ab ) / max( dot( ab, ab ), 1e-6 ), 0.0, 1.0 );
    float d = length( q );
    if ( d > A.w * 6.0 ) continue;
    dep = max( dep, B.w * ( 1.0 - smoothstep( -0.25, 1.35, d / A.w + dB ) ) );
    float bas2 = - dot( q, dH ), lat = length( q + dH * bas2 );
    bav = max( bav, B.w * step( 0.0, bas2 ) * ( 1.0 - smoothstep( 0.0, A.w * 5.5, bas2 ) ) * ( 1.0 - smoothstep( A.w * 0.3, A.w * 0.8, lat ) ) );
  }
  float cra = clamp( dep * ( 0.8 + 0.35 * ( nT - 0.5 ) ) + bav * dS * dV * 0.36, 0.0, 0.72 ) * usFace;
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.062, 0.05, 0.034 ) * ( 0.8 + 0.5 * nT ), cra );
  usRug = mix( usRug, 0.8, cra ); usCC *= 1.0 - cra;
  // bas de caisse : voile de boue séchée et éclaboussures qui se raréfient vers le haut
  float bb = 1.0 - smoothstep( 0.3, 1.02, haut + ( nL - 0.5 ) * 0.55 + ( nM - 0.5 ) * 0.3 );
  float gou = smoothstep( 0.66 - 0.13 * bb, 0.71 - 0.13 * bb, nT * 0.6 + nF * 0.4 ) * smoothstep( 0.0, 0.35, bb );
  float boub = clamp( max( gou * 0.62, bb * bb * ( 0.12 + 0.4 * smoothstep( 0.35, 0.75, nM * 0.55 + nF * 0.45 ) ) ), 0.0, 0.8 ) * ( 0.35 + 0.65 * vert ) * ( 1.0 - 0.35 * drNoir ) * usFace;
  diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( 0.142, 0.134, 0.118 ), vec3( 0.122, 0.121, 0.117 ), drNoir ) * ( 0.75 + 0.5 * nF ), boub );
  usRug = mix( usRug, 0.95, boub ); usCC *= 1.0 - boub;
  // poussière posée sur les dessus, essuyée par plaques
  float poub = smoothstep( 0.7, 0.97, dessus ) * ( 0.03 + 0.25 * smoothstep( 0.4, 0.74, nL * 0.5 + nM * 0.32 + nF * 0.18 ) ) * ( 0.7 + 0.6 * nT ) * usFace;
  diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( 0.21, 0.18, 0.125 ), vec3( 0.148, 0.146, 0.139 ), drNoir ), clamp( poub, 0.0, 0.5 ) );
  usRug = mix( usRug, 0.88, clamp( poub * 1.6, 0.0, 0.8 ) ); usCC *= 1.0 - clamp( poub * 1.8, 0.0, 0.9 );
}
roughnessFactor = clamp( usRug, 0.04, 1.0 );`;
function souiller(sh, u) {
  if (!sh.fragmentShader.includes('uniform vec4 uUsure;')) return;
  Object.assign(sh.uniforms, u);
  sh.fragmentShader = sh.fragmentShader.replace('uniform vec4 uUsure;', SALE_PARS).replace(/float crasse = smoothstep[^;]*;/, 'float crasse = 0.0;')
    .replace('roughnessFactor = clamp( usRug, 0.04, 1.0 );', SALE_FRAG);
}
/** Greffe la saleté sur une matière et sur toutes ses copies (usure, survol, sélection, coupe). */
function salir(mat, u) {
  let f = mat.onBeforeCompile, k = mat.customProgramCacheKey;
  Object.defineProperties(mat, {
    onBeforeCompile: { configurable: true, get: () => (sh, r) => { f.call(mat, sh, r); souiller(sh, u); }, set: (x) => { f = x; } },
    customProgramCacheKey: { configurable: true, get: () => () => `${k.call(mat)}-dr600`, set: (x) => { k = x; } },
    clone: { configurable: true, value: () => salir(THREE.Material.prototype.clone.call(mat), u) },
  });
  return mat;
}
const jaune = (nom, couleur, depots = []) => {
  if (depots.length > NDEP) throw new Error(`${nom} : ${depots.length} dépôts, ${NDEP} au plus`);
  const A = [], B = [];
  for (let i = 0; i < NDEP; i++) { const [a, b, r, q] = depots[i] || [[0, 0, 0], [0, 0, 0], 0, 0]; A.push(new THREE.Vector4(...a, r)); B.push(new THREE.Vector4(...b, q)); }
  return salir(matiere(nom, { color: couleur, roughness: 0.46, clearcoat: 0.5, clearcoatRoughness: 0.24 }, 'paint'), { uDrA: { value: A }, uDrB: { value: B } });
};
/** Même saleté (boue du bas, poussière, coulures) sans dépôt localisé. */
const vides = () => ({ value: Array.from({ length: NDEP }, () => new THREE.Vector4(0, 0, 0, 0)) });
const poussiere = (mat) => salir(mat, { uDrA: vides(), uDrB: vides() });
/** Jaune dont fus() se sert à la place de JAUNE pendant la construction d'un assemblage (null : JAUNE). */
let TEINTE = null;
export const teinte = (m) => { const avant = TEINTE; TEINTE = m; return avant; };

// Jaune DR Fabrication (le manuel de pièces est en noir et blanc ; jaune des photos du manuel d'opération).
export const JAUNE = jaune('jauneDR', 0xf8c40a);
const deux = (l) => l.flatMap(([a, b, r, q]) => [[a, b, r, q], [[a[0], a[1], -a[2]], [b[0], b[1], -b[2]], r, q]]);
export const JAUNE_CAISSE = jaune('jauneDR caisse', 0xf8c40a, [
  [[-2.025, 1.16, 0.765], [-2.025, 2.03, 0.765], 0.032, 0.6], [[-0.892, 1.16, 0.765], [-0.892, 2.03, 0.765], 0.032, 0.6], [[-1.433, 1.142, 0.8], [-1.433, 2.05, 0.8], 0.016, 0.5],
  [[-2.085, 1.14, 0.785], [-0.855, 1.14, 0.785], 0.026, 0.55], [[-2.04, 0.735, 0.765], [-1.585, 0.47, 0.765], 0.055, 0.7], [[-1.585, 0.468, 0.765], [-0.875, 0.468, 0.765], 0.055, 0.7],
  [[-2.171, 0.735, 0.76], [-1.545, 0.414, 0.76], 0.035, 0.65], [[-1.545, 0.414, 0.76], [-0.715, 0.414, 0.76], 0.035, 0.65], [[-2.171, 2.02, -0.65], [-2.171, 2.02, 0.65], 0.014, 0.4],
  [[-2.171, 1.29, -0.66], [-2.171, 1.29, 0.66], 0.024, 0.6], [[-2.156, 0.86, -0.33], [-2.156, 1.24, -0.33], 0.014, 0.55], [[-2.15, 0.93, 0.41], [-2.15, 0.93, 0.41], 0.075, 0.6],
  [[-2.175, 0.67, -0.68], [-2.175, 0.67, 0.68], 0.035, 0.65], [[-2.0, 2.045, -0.765], [-0.92, 2.045, -0.765], 0.024, 0.55], [[-2.0, 1.13, -0.765], [-0.92, 1.13, -0.765], 0.03, 0.6],
  [[-2.055, 1.618, -0.8], [-0.862, 1.618, -0.8], 0.012, 0.5], [[-0.36, 2.02, 0.757], [-0.36, 2.02, 0.757], 0.06, 0.6], [[-0.36, 1.49, 0.757], [-0.36, 1.49, 0.757], 0.06, 0.6],
  [[-2.04, 0.735, -0.765], [-1.585, 0.47, -0.765], 0.055, 0.7], [[-1.585, 0.468, -0.765], [-0.875, 0.468, -0.765], 0.055, 0.7], [[-0.71, 2.21, -0.09], [-0.71, 2.21, 0.15], 0.1, 0.45],
  [[-2.0, 2.19, -0.12], [-2.0, 2.19, 0.12], 0.05, 0.5], [[-2.171, 2.1, -0.75], [-2.171, 2.1, 0.75], 0.012, 0.35], [[-0.36, 1.31, -0.7], [-0.36, 1.31, 0.17], 0.03, 0.5],
  [[-0.86, 1.735, 0.757], [-0.36, 1.475, 0.757], 0.034, 0.55], [[-0.862, 2.13, 0.757], [-0.34, 2.13, 0.757], 0.03, 0.5]]);
export const JAUNE_CAPOTS = jaune('jauneDR capots', 0xf6bf10, [...deux([
  [[-0.25, 1.266, 0.058], [0.49, 1.266, 0.058], 0.04, 0.6], [[-0.285, 1.262, 0.03], [-0.285, 1.262, 0.43], 0.014, 0.5], [[-0.285, 1.1, 0.585], [-0.285, 0.85, 0.585], 0.016, 0.55],
  [[-0.8, 0.85, 0.585], [0.52, 0.85, 0.585], 0.05, 0.6], [[0.26, 1.01, 0.586], [0.4, 1.01, 0.586], 0.035, 0.5]]),
  [[1.09, 1.078, 0.42], [1.64, 1.078, 0.42], 0.045, 0.6], [[0.99, 1.402, -0.332], [1.935, 1.402, -0.332], 0.032, 0.6], [[1.0, 1.095, -0.75], [1.935, 1.095, -0.75], 0.05, 0.6],
  [[1.1, 1.39, 0.42], [1.935, 1.39, 0.42], 0.012, 0.45], [[1.93, 1.1, 0.42], [1.93, 1.39, 0.42], 0.014, 0.45], [[0.7, 1.213, -0.32], [0.7, 1.213, 0.4], 0.03, 0.55]]);
export const JAUNE_CHASSIS = jaune('jauneDR châssis', 0xf4bc0c, [...deux([
  [[0.29, 0.822, 0.762], [1.085, 0.822, 0.762], 0.02, 0.5], [[0.43, 0.25, 0.757], [0.95, 0.25, 0.757], 0.09, 0.7], [[-0.6, 0.3, 0.4], [1.9, 0.3, 0.4], 0.12, 0.7]]),
  [[0.6, 0.62, -0.761], [0.76, 0.62, -0.761], 0.035, 0.5], [[0.68, 0.832, -0.57], [0.68, 0.832, -0.57], 0.1, 0.8], [[0.42, 0.6, 0.762], [0.97, 0.6, 0.762], 0.035, 0.55]]);
// Ailes, dans le repère de l'essieu (le même pour les quatre) : flasque au-dessus du pneu, bord roulé, bouts bas de la tôle.
const surArc = (r, z, angles, ray, q) => angles.slice(1).flatMap((a, i) => [-1, 1].map((c) => [[Math.cos(angles[i]) * r, Math.sin(angles[i]) * r, c * z], [Math.cos(a) * r, Math.sin(a) * r, c * z], ray, q]));
export const JAUNE_AILES = jaune('jauneDR ailes', 0xf4bc0c, [
  ...surArc(0.385, 0.374, [0.45, 0.95, 1.57, 2.2, 2.7], 0.05, 0.62), ...surArc(0.424, 0.79, [0.3, 0.8, 1.3, 1.85, 2.35, 2.85], 0.022, 0.5),
  ...[0.12, 0.42, PI - 0.42, PI - 0.12].map((a) => [[Math.cos(a) * 0.424, Math.sin(a) * 0.424, -0.79], [Math.cos(a) * 0.424, Math.sin(a) * 0.424, 0.79], 0.055, 0.6])]);
export const JAUNE_TABLES = jaune('jauneDR tables', 0xf4bc0c, [...deux([
  [[1.47, 1.01, 0.53], [1.47, 1.01, 0.53], 0.075, 0.8], [[2.23, 1.155, 0.53], [2.23, 1.155, 0.53], 0.075, 0.8], [[2.4, 0.985, 0.53], [2.4, 0.985, 0.53], 0.095, 0.75],
  [[1.0, 0.885, 0.2275], [2.0, 0.885, 0.2275], 0.045, 0.7], [[1.0, 0.885, 0.3275], [2.0, 0.885, 0.3275], 0.045, 0.7], [[1.0, 0.84, 0.5], [1.95, 0.84, 0.5], 0.03, 0.5]]),
  [[2.25, 1.2, 0], [2.25, 1.2, 0], 0.27, 0.6], [[2.24, 1.042, -0.46], [2.24, 1.042, 0.46], 0.04, 0.5]]);
export const JAUNE_MAT = jaune('jauneDR mât', 0xf8c40a, [
  [[-0.205, 0, 0.1], [-0.205, 2.5, 0.1], 0.014, 0.45], [[0.205, 0, 0.1], [0.205, 2.5, 0.1], 0.014, 0.45], [[-0.13, 0.6, 0.09], [-0.13, 2.5, 0.09], 0.02, 0.5], [[0.13, 0.6, 0.09], [0.13, 2.5, 0.09], 0.02, 0.5],
  [[0, -0.03, 0.4], [0, -0.03, 0.5], 0.18, 0.45], [[-0.272, 1.62, -0.045], [-0.272, 1.62, -0.045], 0.07, 0.8], [[-0.272, 0.52, -0.045], [-0.272, 0.52, -0.045], 0.07, 0.8],
  [[-0.215, 0.095, 0], [0.215, 0.095, 0], 0.075, 0.8], [[-0.23, 0.3, -0.12], [-0.23, 1.6, -0.12], 0.035, 0.55], [[0.23, 0.3, -0.12], [0.23, 1.55, -0.12], 0.035, 0.55],
  [[0.13, 0.37, -0.131], [0.13, 1.58, -0.131], 0.02, 0.5], [[0.2, 0.53, -0.131], [0.2, 1.44, -0.131], 0.02, 0.5], [[-0.49, 0.9, 0.25], [-0.49, 0.9, 0.25], 0.17, 0.45], [[-0.18, 2.53, 0], [0.18, 2.53, 0], 0.03, 0.5]]);
// Noir satiné des châssis, tables et supports : moins verni que le noir de la palette.
export const NOIR = poussiere(matiere('noirDR', { color: 0x2b2c2f, roughness: 0.58, clearcoat: 0.3, clearcoatRoughness: 0.35 }, 'paintDark'));
export const GOMME = poussiere(matiere('gommeDR', { color: 0x262829, roughness: 0.92, specularIntensity: 0.32 }, 'rubber'));
export const TEFLON = matiere('teflon', { color: 0xe6e3d8, roughness: 0.6 }, 'plastic');
export const UHMW = matiere('uhmw', { color: 0x35537c, roughness: 0.62 }, 'plastic');
export const COFFRET = matiere('grisCoffret', { color: 0xb4b8b8, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4 }, 'paintSatin');
export const MOTEUR = matiere('grisMoteur', { color: 0x59646b, roughness: 0.55, clearcoat: 0.3, clearcoatRoughness: 0.35 }, 'paintSatin');
export const ECRAN = matiere('ecranEteint', { color: 0x0b1218, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 });
export const NERVURE = matiere('faisceau', { color: 0x1c1d1f, roughness: 0.8, metalness: 0.3 });
export const FIL = matiere('grilleNoire', { color: 0x1d1e20, roughness: 0.6, metalness: 0.25 });

const tous = (l) => l.flat(Infinity).filter(Boolean);
export const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Fusionne des objets en un maillage par matière (moins d'appels de dessin) ; les miroirs sont remis à l'endroit. */
export function fus(...objs) {
  const r = new THREE.Group();
  tous(objs).forEach((o) => r.add(o));
  r.updateMatrixWorld(true);
  const par = new Map();
  let creux = false;
  r.traverse((o) => {
    if (o.userData.hasInterior) creux = true;
    if (!o.isMesh) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(o.matrixWorld);
    if (o.matrixWorld.determinant() < 0) {
      for (const a of Object.values(g.attributes)) {
        const n = a.itemSize, t = a.array;
        for (let i = 0; i < a.count; i += 3) for (let k = 0; k < n; k++) { const x = t[(i + 1) * n + k]; t[(i + 1) * n + k] = t[(i + 2) * n + k]; t[(i + 2) * n + k] = x; }
      }
    }
    const m = o.material === JAUNE && TEINTE ? TEINTE : o.material;
    if (!par.has(m)) par.set(m, []);
    par.get(m).push(g);
  });
  const out = new THREE.Group();
  for (const [m, l] of par) out.add(new THREE.Mesh(l.length > 1 ? mergeGeometries(l) : l[0], m));
  if (creux) out.userData.hasInterior = true;
  return out;
}
/** Exemplaire qui partage les géométries. */
export const copie = (o) => o.clone(true);
/** Pose un objet : position et rotation. */
export const pose = (o, p = [0, 0, 0], r = null) => { const g = new THREE.Group(); g.add(o); g.position.set(...p); if (r) g.rotation.set(...r); return g; };
/** Symétrique par rapport au plan z = 0 (ou x = 0). */
export const miroir = (o, axe = 'z') => { const g = new THREE.Group(); g.add(o); g.scale[axe] = -1; return fus(g); };

/** Contour aux coins arrondis : points [x, y, r?]. */
export function arrondi(pts, r0 = 0, n = 5) {
  const out = [];
  const N = pts.length;
  for (let i = 0; i < N; i++) {
    const [x, y, r = r0] = pts[i];
    if (!r) { out.push([x, y]); continue; }
    const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N];
    const u = [a[0] - x, a[1] - y], v = [b[0] - x, b[1] - y];
    const lu = Math.hypot(...u), lv = Math.hypot(...v);
    u[0] /= lu; u[1] /= lu; v[0] /= lv; v[1] /= lv;
    const c = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1])));
    if (c > 3.1) { out.push([x, y]); continue; }
    const d = Math.min(r / Math.tan(c / 2), lu * 0.49, lv * 0.49), rr = d * Math.tan(c / 2);
    const h = Math.hypot(d, rr), m = [u[0] + v[0], u[1] + v[1]], lm = Math.hypot(...m);
    const cx = x + (m[0] / lm) * h, cy = y + (m[1] / lm) * h;
    const a0 = Math.atan2(y + u[1] * d - cy, x + u[0] * d - cx);
    let da = Math.atan2(y + v[1] * d - cy, x + v[0] * d - cx) - a0;
    while (da > PI) da -= 2 * PI; while (da < -PI) da += 2 * PI;
    for (let k = 0; k <= n; k++) { const t = a0 + (da * k) / n; out.push([cx + Math.cos(t) * rr, cy + Math.sin(t) * rr]); }
  }
  return out;
}
export const rect = (x0, y0, x1, y1, r = 0) => arrondi([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], r);
export const cercle = (cx, cy, r, n = 40, a0 = 0, a1 = 2 * PI) => Array.from({ length: n }, (_, i) => { const a = a0 + ((a1 - a0) * i) / (a1 - a0 > 6.28 ? n : n - 1); return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });

/**
 * Tôle découpée : contour dans le plan voulu, épaisseur t centrée sur la cote c.
 * 'z' : contour [x, y] ; 'x' : contour [z, y] ; 'y' : contour [x, z].
 */
export function tole(n, pts, c, t, m = JAUNE, trous = []) {
  const o = S.extrude(pts, t, m, { holes: trous });
  const g = new THREE.Group();
  g.add(o);
  if (n === 'z') g.position.z = c;
  else if (n === 'x') { g.rotation.y = -PI / 2; g.position.x = c; }
  else { g.rotation.x = PI / 2; g.position.y = c; }
  return g;
}
export const boite = (x0, x1, y0, y1, z0, z1, m = JAUNE, r = 0) => S.box(x1 - x0, y1 - y0, z1 - z0, m, { r, pos: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2] });
/** Cylindre d'axe donné entre deux cotes, centre [a, b] dans les deux autres axes (ordre x, y, z). */
export function cylE(axe, c0, c1, r, a, b, m = 'steel', seg = 32, o = {}) {
  const c = (c0 + c1) / 2, L = c1 - c0;
  return S.cyl(r, L, m, { axis: axe, seg, pos: axe === 'x' ? [c, a, b] : axe === 'y' ? [a, c, b] : [a, b, c], ...o });
}
/** Pièce tournée d'axe donné, profil [[r, cote], …]. */
export const tour = (prof, m = 'steel', axe = 'y', pos = [0, 0, 0], seg = 48) => S.lathe(prof, m, { axis: axe, pos, seg });
/** Bague pleine : rayons, cotes. */
export const bague = (rExt, rInt, c0, c1, m = 'steel', axe = 'y', pos = [0, 0, 0], seg = 48) => {
  const c = Math.min((c1 - c0) * 0.2, (rExt - rInt) * 0.2, 0.0025);
  return tour([[rInt, c0], [rExt - c, c0], [rExt, c0 + c], [rExt, c1 - c], [rExt - c, c1], [rInt, c1], [rInt, c0]], m, axe, pos, seg);
};
export const disque = (r, c0, c1, m = 'steel', axe = 'y', pos = [0, 0, 0], seg = 48) => {
  const c = Math.min((c1 - c0) * 0.2, r * 0.15, 0.0025);
  return tour([[0, c0], [r - c, c0], [r, c0 + c], [r, c1 - c], [r - c, c1], [0, c1]], m, axe, pos, seg);
};
/** Rosace : n positions sur un cercle ; f(angle, i) fabrique l'objet dans le plan perpendiculaire à l'axe Y. */
export const rosace = (n, R, f, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * 2 * PI; return f([Math.cos(a) * R, Math.sin(a) * R], a, i); });
export const trousC = (n, R, r, a0 = 0, cx = 0, cy = 0) => rosace(n, R, ([x, y]) => [cx + x, cy + y, r], a0);

/** Vis à tête creuse (six pans creux) : tête vers +axe, portée à l'origine. */
export function visCreuse(d, L, m = 'blackOxide', axe = 'y') {
  const r = d * 0.75, h = d;
  return tour([[0, -L], [d * 0.42, -L], [d / 2, -L + d * 0.1], [d / 2, 0], [r, 0], [r, h * 0.92], [r * 0.92, h], [d * 0.42, h], [d * 0.42, h * 0.45], [0, h * 0.45]], m, axe, [0, 0, 0], 18);
}
export const boulon = (d, L, axe = 'y', m = 'zinc') => S.bolt(d, L, m, { axis: axe, washer: false });
export const boulons = (pts, d, axe = 'y', m = 'zinc', L = 0.02) => S.boltSet(pts, d, L, m, { axis: axe });

/** Tôle emboutie en saillie sur +Z : bride (contour), pans inclinés, face percée. ins[i] : retrait du côté i (0 : pli droit). */
export function embouti(pts, bride, ins, z0, dz, m, trous = [], ep = 0.004) {
  const N = pts.length;
  const aire = pts.reduce((s, p, i) => { const q = pts[(i + 1) % N]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  if (aire < 0) throw new Error('embouti : contour à donner dans le sens direct');
  const dec = (d) => {
    const L = pts.map((p, i) => {
      const q = pts[(i + 1) % N], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const n = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
      return { p: [p[0] + n[0] * d[i], p[1] + n[1] * d[i]], u: [(q[0] - p[0]) / l, (q[1] - p[1]) / l] };
    });
    return L.map((b, i) => {
      const a = L[(i + N - 1) % N], det = a.u[0] * b.u[1] - a.u[1] * b.u[0];
      const t = ((b.p[0] - a.p[0]) * b.u[1] - (b.p[1] - a.p[1]) * b.u[0]) / det;
      return [a.p[0] + a.u[0] * t, a.p[1] + a.u[1] * t];
    });
  };
  const b1 = dec(bride), b2 = dec(bride.map((b, i) => b + ins[i]));
  const out = [], avec = bride.map((b) => b > 0.002);
  // Bride : cadre complet, sinon une bande par suite de côtés bridés (un cadre de largeur nulle a ses deux chants l'un dans l'autre).
  if (avec.every(Boolean)) out.push(tole('z', pts, z0 + ep / 2, ep, m, [b1]));
  else avec.forEach((oui, i) => {
    if (!oui || avec[(i + N - 1) % N]) return;
    const l = [i]; while (avec[l.at(-1)]) l.push((l.at(-1) + 1) % N);
    out.push(tole('z', [...l.map((k) => pts[k]), ...l.reverse().map((k) => b1[k])], z0 + ep / 2, ep, m));
  });
  // Pans : tôle fermée d'épaisseur ep, dehors et dedans, arrêtée au chanfrein de la face.
  const h = dz - Math.min(ep * 0.16, 0.0016), au = (z, e) => dec(bride.map((b, i) => b + (ins[i] * z) / dz + (e * Math.hypot(ins[i], dz)) / dz)).map((p) => [...p, z0 + z]);
  const tour4 = [au(0, 0), au(h, 0), au(h, ep), au(0, ep)], pos = [];
  tour4.forEach((A, k) => { const B = tour4[(k + 1) % 4]; for (let i = 0; i < N; i++) { const j = (i + 1) % N; pos.push(...A[i], ...A[j], ...B[j], ...A[i], ...B[j], ...B[i]); } });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  out.push(new THREE.Mesh(g, typeof m === 'string' ? S.box(1, 1, 1, m).material : m));
  out.push(tole('z', b2, z0 + dz - ep / 2, ep, m, trous));
  return out;
}

/** Grillage soudé dans le plan XY, contour convexe, maille p, fil d. */
export function grillage(pts, z, p, d, m = FIL) {
  const L = [];
  const coupe = (k, c) => { // bornes du contour sur la droite (axe k) = c
    const o = 1 - k, v = [];
    pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; if ((a[k] - c) * (b[k] - c) < 0) v.push(a[o] + ((b[o] - a[o]) * (c - a[k])) / (b[k] - a[k])); });
    return v.length > 1 ? [Math.min(...v), Math.max(...v)] : null;
  };
  for (const k of [0, 1]) {
    const vs = pts.map((q) => q[k]), lo = Math.min(...vs), hi = Math.max(...vs);
    for (let c = lo + p / 2; c < hi; c += p) {
      const b = coupe(k, c); if (!b) continue;
      const l = b[1] - b[0], g = new THREE.CylinderGeometry(d / 2, d / 2, l, 5, 1, true);
      if (k === 1) g.rotateZ(PI / 2);
      g.translate(k === 0 ? c : (b[0] + b[1]) / 2, k === 0 ? (b[0] + b[1]) / 2 : c, z + (k ? d * 0.4 : -d * 0.4));
      L.push(g);
    }
  }
  const o = new THREE.Mesh(mergeGeometries(L), m);
  o.userData.noEdges = true;
  return o;
}

/** Charnière à piano le long d'un segment d'axe donné. */
export function piano(axe, c0, c1, a, b, r = 0.006, m = 'darkSteel') {
  const n = Math.max(3, Math.round((c1 - c0) / 0.045)), l = (c1 - c0) / n;
  return Array.from({ length: n }, (_, i) => cylE(axe, c0 + i * l + 0.0012, c0 + (i + 1) * l - 0.0012, r * (i % 2 ? 1 : 0.96), a, b, m, 12));
}
/** Poignée en étrier : deux pattes et une barre, le long de l'axe X, saillie +Z. */
export function poignee(L, h = 0.035, r = 0.006, m = NOIR) {
  return [S.tube([[-L / 2, 0, 0], [-L / 2, 0, h * 0.7], [-L / 2 + h * 0.3, 0, h], [L / 2 - h * 0.3, 0, h], [L / 2, 0, h * 0.7], [L / 2, 0, 0]], r, m, { seg: 40, ends: 'none', tension: 0.2 }),
    ...[-1, 1].map((s) => S.box(0.03, 0.022, 0.006, m, { r: 0.002, pos: [s * (L / 2 + 0.004), 0, 0.003] })),
    ...[-1, 1].map((s) => S.bolt(0.006, 0, 'zinc', { axis: 'z', pos: [s * (L / 2 + 0.013), 0, 0.006] }))];
}
/** Roulement à billes ou à rouleaux vu : bagues, cage et corps roulants. */
export function roulement(rExt, rInt, c0, c1, { rouleaux = false, axe = 'y', pos = [0, 0, 0], rangs = 1, etanche = false } = {}) {
  const e = (rExt - rInt), w = c1 - c0, out = [];
  out.push(bague(rExt, rExt - e * 0.24, c0, c1, 'steel', 'y'), bague(rInt + e * 0.24, rInt, c0, c1, 'steel', 'y'));
  const rm = (rExt + rInt) / 2, rb = Math.min(e * 0.25, (w / rangs) * 0.4);
  if (etanche) out.push(bague(rExt - e * 0.24, rInt + e * 0.24, c0 + w * 0.06, c1 - w * 0.06, 'rubber'));
  else {
    const n = Math.max(8, Math.floor((2 * PI * rm) / (rb * 2.5)));
    for (let k = 0; k < rangs; k++) {
      const y = c0 + (w * (k + 0.5)) / rangs;
      out.push(rosace(n, rm, ([x, z]) => (rouleaux ? S.cyl(rb, (w / rangs) * 0.78, 'chrome', { seg: 10, pos: [x, y, z] }) : S.at(new THREE.Mesh(new THREE.SphereGeometry(rb, 10, 7), S.box(1, 1, 1, 'chrome').material), [x, y, z]))));
      out.push(bague(rm + rb * 0.35, rm - rb * 0.35, y - (w / rangs) * 0.42, y - (w / rangs) * 0.34, 'brass'));
    }
  }
  return axeY(out, axe, pos);
}
/** Amène un ensemble bâti autour de Y sur l'axe voulu, puis le pose. */
export function axeY(o, axe, pos = [0, 0, 0]) {
  const i = new THREE.Group(); tous([o]).forEach((x) => i.add(x));
  if (axe === 'x') i.rotation.z = -PI / 2; else if (axe === '-x') i.rotation.z = PI / 2;
  else if (axe === 'z') i.rotation.x = PI / 2; else if (axe === '-z') i.rotation.x = -PI / 2; else if (axe === '-y') i.rotation.x = PI;
  const g = new THREE.Group(); g.add(i); g.position.set(...pos); return g;
}
export const torique = (R, r, y, m = 'rubber', axe = 'y') => S.torus(R, r, m, { axis: axe, pos: axe === 'y' ? [0, y, 0] : [0, 0, y] });
/** Circlip : anneau ouvert avec deux oreilles percées. */
export function circlip(R, e, y, h, { ext = false, m = 'darkSteel' } = {}) {
  const a0 = 0.16, n = 44, pts = [];
  for (let i = 0; i <= n; i++) { const a = a0 + ((2 * PI - 2 * a0) * i) / n; pts.push([Math.cos(a) * R, Math.sin(a) * R]); }
  const r2 = ext ? R + e : R - e;
  for (let i = n; i >= 0; i--) { const a = a0 + ((2 * PI - 2 * a0) * i) / n; pts.push([Math.cos(a) * r2, Math.sin(a) * r2]); }
  const s = ext ? 1 : -1;
  return [tole('y', pts, y, h, m), ...[-1, 1].map((k) => axeY(bague(e * 0.95, e * 0.4, -h / 2, h / 2, m, 'y', [0, 0, 0], 14), 'y', [Math.cos(k * a0) * (R + s * e * 1.0), y, Math.sin(k * a0) * (R + s * e * 1.0)]))];
}
/** Arbre cannelé (dents droites) le long de Y. */
export function cannele(r, y0, y1, n, m = 'steel', creux = 0.12) {
  const p = [];
  for (let i = 0; i < n; i++) { const s = (2 * PI) / n, a = i * s; for (const [k, q] of [[0, 1 - creux], [0.2, 1], [0.5, 1], [0.7, 1 - creux]]) p.push([Math.cos(a + k * s) * r * q, Math.sin(a + k * s) * r * q]); }
  return tole('y', p, (y0 + y1) / 2, y1 - y0, m);
}
/** Pignon extérieur (engrenage droit) d'axe Y, percé. */
export function pignon(r, y0, y1, n, alesage = 0, m = 'darkSteel', pos = [0, 0, 0]) {
  const o = S.gear(r * 0.88, r, n, y1 - y0, m, { axis: 'y', hole: alesage }); o.position.set(pos[0], (y0 + y1) / 2 + pos[1], pos[2]); return o;
}
/** Couronne à denture intérieure. */
export function couronneInt(rExt, r, y0, y1, n, m = 'darkSteel') {
  const p = [];
  for (let i = 0; i < n; i++) { const s = (2 * PI) / n, a = i * s; for (const [k, q] of [[0, 1], [0.25, 1], [0.4, 0.94], [0.75, 0.94]]) p.push([Math.cos(a + k * s) * r * q, Math.sin(a + k * s) * r * q]); }
  return tole('y', cercle(0, 0, rExt, 64), (y0 + y1) / 2, y1 - y0, m, [p]);
}
/** Moteur gérotor (Danfoss / HT C) d'axe Y : arbre vers +Y, bride à l'origine, tranches et distributeur derrière. */
export function gerotor(L = 0.2, r = 0.052, m = NOIR, arbre = 0.045) {
  const o = [];
  const carre = (a, y0, y1, mm) => tole('y', arrondi([[-a, -a], [a, -a], [a, a], [-a, a]], a * 0.34), (y0 + y1) / 2, y1 - y0, mm);
  o.push(tole('y', arrondi([[-r * 1.5, -r * 0.42], [0, -r * 1.18], [r * 1.5, -r * 0.42], [r * 1.5, r * 0.42], [0, r * 1.18], [-r * 1.5, r * 0.42]], r * 0.36), -0.008, 0.016, m, [[-r * 1.22, 0, 0.0065], [r * 1.22, 0, 0.0065]]));
  o.push(disque(r * 0.8, 0, 0.007, 'steel'), cannele(0.0145, 0.007, arbre, 14, 'steel'));
  o.push(cylE('y', -L * 0.34, -0.016, r * 0.93, 0, 0, m, 40));
  o.push(carre(r, -L * 0.4, -L * 0.34, m), carre(r * 0.98, -L * 0.44, -L * 0.405, 'darkSteel'), carre(r, -L * 0.5, -L * 0.445, m), carre(r, -L * 0.62, -L * 0.505, m), carre(r * 1.02, -L, -L * 0.625, m));
  o.push(S.boltSet([[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a * r * 0.7, -L, b * r * 0.7]), 0.008, 0.004, 'zinc', { axis: '-y' }));
  for (const s of [-1, 1]) o.push(axeY([bague(0.014, 0.0085, 0, 0.006, 'steel', 'y', [0, 0, 0], 20), disque(0.009, -0.004, 0.001, 'black')], 'z', [s * r * 0.5, -L * 0.82, r * 1.02]));
  return fus(o);
}
/** Motif de trous fictifs (pastilles sombres) sur une face d'axe Y : perçages non débouchants. */
export const pastilles = (pts, r, axe = 'y', m = 'black') => pts.map((p) => S.cyl(r, 0.0016, m, { axis: axe, seg: 12, pos: p }));
/** Plaque percée d'une grille de trous. */
export const grilleTrous = (x0, y0, x1, y1, nx, ny, r) => { const o = []; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) o.push([x0 + ((x1 - x0) * i) / (nx - 1), y0 + ((y1 - y0) * j) / (ny - 1), r]); return o; };
/** Chaîne à rouleaux le long d'un contour fermé [[a, b], …] (plan perpendiculaire à Y) ; rangs de largeur w, pas p. */
export function chaine(contour, p, w, rangs, y0 = 0, m = 'darkSteel') {
  const c = contour.map(([a, b]) => V(a, 0, b)); c.push(c[0].clone());
  const path = new THREE.CurvePath(); for (let i = 0; i < c.length - 1; i++) path.add(new THREE.LineCurve3(c[i], c[i + 1]));
  const n = Math.round(path.getLength() / p / 2) * 2, P = Array.from({ length: n }, (_, i) => path.getPointAt(i / n));
  const o = [], h = p * 0.42, e = p * 0.11;
  for (let i = 0; i < n; i++) {
    const a = P[i], b = P[(i + 1) % n], l = a.distanceTo(b), ang = Math.atan2(b.z - a.z, b.x - a.x);
    for (let k = 0; k < rangs; k++) o.push(S.cyl(p * 0.3, w * 0.62, 'steel', { seg: 10, pos: [a.x, y0 + (k - (rangs - 1) / 2) * w, a.z] }));
    const pl = [];
    for (let k = 0; k <= 8; k++) { const t = PI / 2 + (PI * k) / 8; pl.push([Math.cos(t) * h, Math.sin(t) * h]); }
    for (let k = 0; k <= 8; k++) { const t = -PI / 2 + (PI * k) / 8; pl.push([l + Math.cos(t) * h, Math.sin(t) * h]); }
    const g = S.at(S.group(...Array.from({ length: rangs }, (_, k) => [-1, 1].map((s) => tole('y', pl, y0 + (k - (rangs - 1) / 2) * w + s * w * (i % 2 ? 0.36 : 0.45), e, m)))), [a.x, 0, a.z], [0, -ang, 0]);
    o.push(g);
    o.push(S.cyl(p * 0.15, w * (rangs + 0.12), 'steel', { seg: 8, pos: [a.x, y0, a.z] }));
  }
  return fus(o);
}
/** Contour d'une courroie autour de deux cercles d'axes sur X. */
export function ovale(x1, r1, x2, r2, n = 18) {
  const d = x2 - x1, b = Math.acos((r1 - r2) / Math.abs(d)), s = Math.sign(d), p = [];
  for (let i = 0; i <= n; i++) { const a = b + ((2 * PI - 2 * b) * i) / n; p.push([x1 + s * Math.cos(a) * r1, Math.sin(a) * r1]); }
  for (let i = 0; i <= n; i++) { const a = -b + ((2 * b) * i) / n; p.push([x2 + s * Math.cos(a) * r2, Math.sin(a) * r2]); }
  return p;
}
/** Texte en barrettes : lettres H, N, B, D, R, chiffres simples (tracé de segments), hauteur h, dans le plan XY. */
const TRAITS = { H: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0.5, 1, 0.5]], N: [[0, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 1]], B: [[0, 0, 0, 1], [0, 1, 0.8, 1], [0, 0.5, 0.9, 0.5], [0, 0, 0.9, 0], [0.9, 0.5, 0.9, 1], [1, 0, 1, 0.5]] };
export function lettres(txt, h, m, e = 0.001) {
  const o = [];
  [...txt].forEach((c, i) => (TRAITS[c] || []).forEach(([a, b, c2, d]) => {
    const w = h * 0.6, x0 = i * h * 0.95 + a * w, x1 = i * h * 0.95 + c2 * w, y0 = b * h, y1 = d * h, l = Math.hypot(x1 - x0, y1 - y0);
    o.push(S.at(S.box(l + h * 0.1, h * 0.1, e, m), [(x0 + x1) / 2, (y0 + y1) / 2, 0], [0, 0, Math.atan2(y1 - y0, x1 - x0)]));
  }));
  return o;
}
