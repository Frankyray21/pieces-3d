// Patine des modèles du groupe « eau » : neufs et un peu sales. La crasse va où les surfaces se rejoignent, l'usure sur les
// arrondis saillants. Un petit volume (texture 3D) garde la quantité de surface autour de chaque point ; le shader le lit
// juste devant la face : rien sur un plan nu, beaucoup dans un creux ou contre une pièce voisine. Aucune géométrie ajoutée.
//   patiner(racine, { pas, zone }) : après usureCubex. pas = maille du volume (m) ; zone = boîte où chercher les creux (hors
//   d'elle, seulement la poussière et l'usure) ; ombre = boîte (repère de la racine) d'un intérieur qui reste noir.
// Chaque matière peut porter userData.patine = { crasse, usure, grain, vernis, tole, creux } (voir REGLAGES).
import * as THREE from 'three';
import { withFinish } from '../../viewer/materials.js';

const REGLAGES = { crasse: 1, usure: 0, grain: 0, vernis: 0, tole: 0, creux: 0 };

const VERT = /* glsl */`attribute vec3 aPat;
varying vec3 vPat;`;
const PARS = /* glsl */`varying vec3 vPat;
uniform highp sampler3D uPatS;
uniform vec4 uPatT;   // taille de la boîte (m), distance de lecture (m)
uniform vec3 uPatO;   // coin de la boîte (m)
uniform vec4 uPatR;   // crasse, usure, grain de fonte, tôle à coulures
uniform float uPatV;  // rugosité du vernis (0 : inchangée)
uniform float uPatC;  // teinte retenue au fond des creux (laque épaisse, gras)
uniform vec3 uPatN0, uPatN1; // intérieur fermé, sombre
float paH( float n ) { return fract( sin( n * 91.345 + 7.13 ) * 47453.5453 ); }
// Rares coulures d'eau séchées sous le rebord : voile mince, bords fondus, qui s'efface vers le bas. c : (travers, hauteur
// sous le bord).
float paCoule( vec2 c, float pasC, float seuil, float g ) {
  float k = floor( c.x / pasC ), s = 0.0;
  for ( float i = -1.0; i <= 1.0; i ++ ) {
    float n = k + i + g, h = paH( n ), l = 0.05 + 0.24 * paH( n + 0.3 );
    float x = c.x - ( k + i + 0.5 + 0.7 * ( paH( n + 0.8 ) - 0.5 ) ) * pasC - 0.0012 * sin( c.y * 13.0 + h * 40.0 ) - 0.0004 * sin( c.y * 61.0 + h * 17.0 );
    float w = ( 0.003 + 0.005 * paH( n + 0.2 ) ) * ( 1.0 - 0.45 * smoothstep( 0.0, l, c.y ) );
    s = max( s, step( seuil, h ) * exp( - x * x / ( w * w ) ) * smoothstep( l, l * 0.25, c.y ) * smoothstep( 0.0, 0.012, c.y ) * ( 0.4 + 0.6 * paH( n + 0.5 ) ) );
  }
  return s;
}`;
const CORPS = /* glsl */`
float paCC = 1.0; vec3 paG = vec3( 0.0 );
{
  vec3 pM = vPat * uPatT.xyz;
  vec3 pN = cross( dFdx( pM ), dFdy( pM ) ); float pL = length( pN );
  pN = pL > 0.0 ? pN / pL : vec3( 0.0, 1.0, 0.0 );
  vec3 pA = abs( pN );
  vec2 pq = pA.x > pA.y && pA.x > pA.z ? pM.zy : ( pA.y > pA.z ? pM.xz : pM.xy );
  float g1 = texture2D( uSurfTex, pq * 67.0 + 0.11 ).a, g2 = texture2D( uSurfTex, mat2( 0.8, 0.6, -0.6, 0.8 ) * pq * 17.0 + 0.37 ).a, g3 = texture2D( uSurfTex, mat2( 0.6, -0.8, 0.8, 0.6 ) * pq * 4.7 + 0.71 ).b;
  float pH = clamp( pN.y, 0.0, 1.0 );
  // Creux : surface des voisines, lue devant la face ; le grain fin décide point par point, pas un dégradé.
  float c1 = texture( uPatS, vPat + pN * uPatT.w / uPatT.xyz ).r;
  float cr = clamp( c1 * 1.9, 0.0, 1.6 );
  // Dépôt fondu : fort au fond du creux, nul à son bord, présent par endroits seulement ; le grain ne fait que le nuancer.
  float d = smoothstep( 0.72, 1.4, cr ) * ( 0.06 + 0.94 * smoothstep( 0.42, 0.68, g3 ) ) * ( 0.8 + 0.4 * g1 );
  vec3 cSec = vec3( 0.12, 0.108, 0.092 ), cGras = vec3( 0.03, 0.027, 0.024 );
  if ( uPatR.w > 0.0 ) cGras = cSec * 0.5; // sur le noir, la crasse des joints est une poussière brune
  float kC = uPatR.x;
  diffuseColor.rgb = mix( diffuseColor.rgb, mix( cGras, cSec, 0.25 + 0.6 * pH ), clamp( d * 0.62 * kC, 0.0, 0.8 ) );
  float sale = clamp( d * kC, 0.0, 1.0 );
  // Laque épaisse et film gras au fond des creux : teinte plus profonde, fondue, inégale.
  float fo = uPatC * smoothstep( 0.45, 1.25, cr ) * ( 0.55 + 0.45 * smoothstep( 0.35, 0.65, g3 ) );
  diffuseColor.rgb *= 1.0 - fo; paCC *= 1.0 - 0.7 * fo;
  // Poussière fine des dessus : voile mince, un peu plus dense au pied des parois, sans îlots.
  float po = pH * pH * pH * kC * ( 0.04 + 0.02 * g3 + 0.03 * g1 + 0.12 * smoothstep( 0.05, 0.7, cr ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.2, 0.188, 0.168 ), clamp( po, 0.0, 0.6 ) );
  sale = max( sale * 0.7, po );
  // Arrondis saillants (courbure de la normale) : film plus mince et lustré, rares éclats au métal.
  float kv = 0.0;
  #ifndef FLAT_SHADED
  {
    vec3 nV = normalize( vNormal ), dx = dFdx( vViewPosition ), dy = dFdy( vViewPosition );
    kv = - ( dot( dFdx( nV ), dx ) + dot( dFdy( nV ), dy ) ) / max( dot( dx, dx ) + dot( dy, dy ), 1e-12 ) * ( gl_FrontFacing ? 1.0 : -1.0 );
  }
  #endif
  float ar = smoothstep( 90.0, 380.0, kv ) * step( kv, 4000.0 );
  #ifdef USE_USURE_PAT
  ar = max( ar, 1.0 - smoothstep( 0.0002, 0.0016, dBord ) );
  #endif
  ar *= 1.0 - 0.8 * clamp( cr, 0.0, 1.0 );
  float kU = uPatR.y;
  if ( kU > 0.0 ) {
    diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 1.35 + 0.012, ar * 0.3 * min( kU, 1.0 ) );
    float e = smoothstep( 0.0, 0.03, ar * ( 0.42 + 0.2 * kU ) + ( g2 - 0.5 ) * 0.62 + ( g3 - 0.5 ) * 0.5 + ( g1 - 0.5 ) * 0.16 - 0.615 ) * step( 0.2, ar ) * step( 0.45, kU );
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.23, 0.22, 0.205 ) * ( 0.75 + 0.5 * g1 ), e );
    roughnessFactor = mix( roughnessFactor, 0.42, e ); metalnessFactor = mix( metalnessFactor, 0.75, e ); paCC *= 1.0 - e;
  }
  // Fonte : grain de sable net, laque inégale.
  if ( uPatR.z > 0.0 ) {
    vec4 b1 = texture2D( uSurfTex, pq * 41.0 + 0.53 ), b2 = texture2D( uSurfTex, mat2( 0.8, 0.6, -0.6, 0.8 ) * pq * 23.0 + 0.19 );
    vec2 s = ( b1.rg - 0.5 ) * 0.7 + ( b2.rg - 0.5 ) * 0.5; s *= smoothstep( 0.0, 0.7, abs( dot( normalize( vNormal ), normalize( vViewPosition ) ) ) ) * uPatR.z * ( 0.35 + 0.9 * smoothstep( 0.36, 0.64, g3 ) );
    vec3 sG = pA.x > pA.y && pA.x > pA.z ? vec3( 0.0, s.y, s.x ) : ( pA.y > pA.z ? vec3( s.x, 0.0, s.y ) : vec3( s, 0.0 ) );
    // Le vernis nivelle un peu le grain : son reflet est plus calme que la fonte dessous.
    paG = - mat3( viewMatrix ) * uPatM * sG; sDelta += paG * 1.1;
    diffuseColor.rgb *= 0.95 + 0.1 * g2;
  }
  // Tôle peinte du bac : eau séchée sous le rebord, poussière au bas.
  if ( uPatR.w > 0.0 ) {
    float mur = 1.0 - smoothstep( 0.2, 0.4, pA.y ), y = pM.y + uPatO.y, tr = pA.x > pA.z ? pM.z : pM.x + 7.0, cote = pA.x > pA.z ? sign( pN.x ) * 13.0 : sign( pN.z ) * 29.0;
    vec2 q = vec2( tr, uPatR.w - y );
    float co = ( q.y > 0.0 ? paCoule( q, 0.17, 0.62, cote ) : 0.0 ) * mur;
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.24, 0.228, 0.205 ), co * 0.22 );
    float br = texture2D( uSurfTex, vec2( tr * 2.1, 0.33 ) ).b, bas = exp( - max( y - 0.095, 0.0 ) / ( 0.05 + 0.05 * br ) );
    float pb = mur * ( bas * ( 0.35 + 0.3 * g2 ) ) * ( y < 0.095 ? 0.3 : 1.0 ) + mur * 0.03;
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.165, 0.152, 0.13 ), clamp( pb, 0.0, 0.8 ) );
    sale = max( sale, max( co * 0.5, pb ) );
    roughnessFactor *= 0.92 + 0.16 * g3;
  }
  // Face rasante : reflet du vernis adouci, sinon les chants ronds se hachent de blanc.
  float rasant = smoothstep( 0.05, 0.45, abs( dot( normalize( vNormal ), normalize( vViewPosition ) ) ) );
  paCC *= 0.2 + 0.8 * rasant; roughnessFactor = max( roughnessFactor, mix( 0.6, 0.0, rasant ) );
  // Métal nu : lustre inégal, mains et chiffon.
  if ( metalnessFactor > 0.5 ) { roughnessFactor *= 0.82 + 0.3 * g3 + 0.12 * g1; diffuseColor.rgb *= 0.86 + 0.2 * g2; }
  roughnessFactor = clamp( mix( roughnessFactor, 0.92, clamp( sale * 1.2, 0.0, 1.0 ) ), 0.03, 1.0 );
  metalnessFactor *= 1.0 - 0.8 * clamp( sale, 0.0, 1.0 );
  paCC *= 1.0 - clamp( sale * 1.6, 0.0, 1.0 );
  // Intérieur que la lumière n'atteint pas : à peine lisible.
  if ( uPatN1.x > uPatN0.x ) {
    vec3 pR = pM + uPatO, pI = min( pR - uPatN0, uPatN1 - pR );
    float no = smoothstep( -0.0005, 0.0025, min( pI.x, min( pI.y, pI.z ) ) );
    diffuseColor.rgb *= 1.0 - 0.975 * no; paCC *= 1.0 - no; metalnessFactor *= 1.0 - no; roughnessFactor = mix( roughnessFactor, 1.0, no );
  }
}
#include <normal_fragment_begin>`;

const vues = new Map();
let nVol = 0;
/** Matière patinée (gardée en mémoire) : la matière de base, plus la lecture du volume. */
function matiere(base, vol, rot) {
  // Une copie (clone) perd le programme de sa finition : le remettre, sinon le nuanceur ne compile pas.
  if (!Object.hasOwn(base, 'onBeforeCompile')) { const f = base.userData.fin; withFinish(base, typeof f === 'string' ? f : base.metalness >= 0.5 ? 'machined' : 'paint', typeof f === 'object' ? { ...f } : null); }
  const cle = `${base.uuid}|${vol.id}|${rot.cle}`;
  if (vues.has(cle)) return vues.get(cle);
  const R = { ...REGLAGES, ...base.userData.patine }, v = base.clone(), us = !!base.userData.fin?.usure;
  v.name = base.name; v.userData.patinee = true;
  v.onBeforeCompile = (s, r) => {
    base.onBeforeCompile(s, r);
    Object.assign(s.uniforms, { uPatS: { value: vol.tex }, uPatT: { value: vol.T }, uPatO: { value: vol.O }, uPatR: { value: new THREE.Vector4(R.crasse, R.usure, R.grain, R.tole) }, uPatV: { value: R.vernis }, uPatC: { value: R.creux }, uPatN0: { value: vol.ombre.min }, uPatN1: { value: vol.ombre.max }, uPatM: { value: rot.m } });
    s.vertexShader = s.vertexShader.replace('void main() {', `${VERT}\nvoid main() {\nvPat = aPat;`);
    s.fragmentShader = s.fragmentShader.replace('void main() {', `${us ? '#define USE_USURE_PAT\n' : ''}uniform mat3 uPatM;\n${PARS}\nvoid main() {`)
      .replace('#include <normal_fragment_begin>', CORPS)
      .replace('#include <lights_fragment_begin>', `#ifdef USE_CLEARCOAT
  material.clearcoat *= paCC; clearcoatNormal = normalize( clearcoatNormal - faceDirection * paG * 0.35 );
  if ( uPatV > 0.0 ) material.clearcoatRoughness = clamp( uPatV * ( uPatR.w > 0.0 ? 1.05 : 0.9 + 0.3 * texture2D( uSurfTex, vPat.xy * uPatT.xy * 3.1 + vPat.z * uPatT.z * 2.3 ).b ), 0.03, 1.0 );   // grande tôle : lustre égal
#endif
#include <lights_fragment_begin>`);
  };
  const k = base.customProgramCacheKey;
  v.customProgramCacheKey = () => `${k.call(base)}-eau${us ? 'u' : ''}`;
  vues.set(cle, v);
  return v;
}

/** Volume de surface : triangles semés de points, flou de deux mailles. */
function volume(l, boite, pas) {
  const d = 3 * pas, O = boite.min.clone().subScalar(d), T = boite.max.clone().addScalar(d).sub(O), n = [T.x, T.y, T.z].map((v) => Math.ceil(v / pas));
  T.set(n[0] * pas, n[1] * pas, n[2] * pas);
  const [nx, ny, nz] = n, A = new Float32Array(nx * ny * nz);
  let r = 0.5;
  for (const { g, m } of l) {
    // Sommets en mailles, puis triangles semés de points.
    const P = g.attributes.position, X = g.index?.array, nb = X ? X.length : P.count, e = m.elements, W = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      W[3 * i] = (e[0] * x + e[4] * y + e[8] * z + e[12] - O.x) / pas; W[3 * i + 1] = (e[1] * x + e[5] * y + e[9] * z + e[13] - O.y) / pas; W[3 * i + 2] = (e[2] * x + e[6] * y + e[10] * z + e[14] - O.z) / pas;
    }
    for (let i = 0; i < nb; i += 3) {
      const a = 3 * (X ? X[i] : i), b = 3 * (X ? X[i + 1] : i + 1), c = 3 * (X ? X[i + 2] : i + 2), ax = W[a], ay = W[a + 1], az = W[a + 2];
      const ux = W[b] - ax, uy = W[b + 1] - ay, uz = W[b + 2] - az, wx = W[c] - ax, wy = W[c + 1] - ay, wz = W[c + 2] - az;
      const aire = Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) / 2; if (!(aire > 0)) continue;
      const k = Math.ceil(aire * 1.4), p = aire / k;
      for (let j = 0; j < k; j++) {
        r += 1; let s = (r * 0.7548776662) % 1, t = (r * 0.569840291) % 1; if (s + t > 1) { s = 1 - s; t = 1 - t; }
        const x = Math.floor(ax + ux * s + wx * t), y = Math.floor(ay + uy * s + wy * t), z = Math.floor(az + uz * s + wz * t);
        if (x >= 0 && y >= 0 && z >= 0 && x < nx && y < ny && z < nz) A[(z * ny + y) * nx + x] += p;
      }
    }
  }
  const li = new Float32Array(Math.max(nx, ny, nz) + 4);
  const flou = (st, nn) => { // noyau 1-2-3-2-1 le long d'un axe, ligne par ligne
    for (let base = 0; base < A.length; base += st * nn) for (let q = base; q < base + st; q++) {
      let plein = 0;
      for (let j = 0, i = q; j < nn; j++, i += st) plein += li[j + 2] = A[i];
      if (!plein) continue;
      li[nn + 2] = li[nn + 3] = 0;
      for (let j = 0, i = q; j < nn; j++, i += st) A[i] = (li[j] + 2 * li[j + 1] + 3 * li[j + 2] + 2 * li[j + 3] + li[j + 4]) / 9;
    }
  };
  flou(1, nx); flou(nx, ny); flou(nx * ny, nz);
  const D = new Uint8Array(A.length); for (let i = 0; i < D.length; i++) D[i] = Math.min(255, A[i] * 255);
  const tex = new THREE.Data3DTexture(D, nx, ny, nz);
  tex.format = THREE.RedFormat; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.unpackAlignment = 1; tex.needsUpdate = true;
  return { id: ++nVol, tex, O, T: new THREE.Vector4(T.x, T.y, T.z, 2.5 * pas) };
}

export function patiner(racine, { pas = 0.005, zone = null, ombre = null } = {}) {
  if (typeof document === 'undefined') return; // rien à voir dans les contrôles
  racine.updateMatrixWorld(true);
  const inv = racine.matrixWorld.clone().invert(), l = [], boite = new THREE.Box3(), q = new THREE.Box3();
  racine.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.decal || !o.material.isMeshStandardMaterial || o.material.transparent) return;
    const m = inv.clone().multiply(o.matrixWorld), g = o.geometry; g.computeBoundingBox();
    boite.union(q.copy(g.boundingBox).applyMatrix4(m)); l.push({ o, g, m });
  });
  if (!l.length) return;
  if (zone) boite.intersect(zone);
  const vol = volume(l, boite, pas), rots = new Map();
  vol.ombre = ombre ?? { min: new THREE.Vector3(), max: new THREE.Vector3() };
  for (const { o, g, m } of l) {
    if (o.material.userData.patinee || !o.material.userData.fin) continue;
    // Géométrie parfois partagée entre pièces : mêmes tampons, place propre.
    const h = new THREE.BufferGeometry(), P = g.attributes.position, a = new Float32Array(P.count * 3), e = m.elements;
    for (const k of Object.keys(g.attributes)) h.setAttribute(k, g.attributes[k]);
    if (g.index) h.setIndex(g.index); h.userData = g.userData; h.groups = g.groups;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      a[3 * i] = (e[0] * x + e[4] * y + e[8] * z + e[12] - vol.O.x) / vol.T.x; a[3 * i + 1] = (e[1] * x + e[5] * y + e[9] * z + e[13] - vol.O.y) / vol.T.y; a[3 * i + 2] = (e[2] * x + e[6] * y + e[10] * z + e[14] - vol.O.z) / vol.T.z;
    }
    h.setAttribute('aPat', new THREE.BufferAttribute(a, 3));
    o.geometry = h;
    if (!rots.size) rots.set(0, { cle: '0', m: new THREE.Matrix3().setFromMatrix4(racine.matrixWorld) });
    o.material = matiere(o.material, vol, rots.get(0));
    if (o.userData.baseMaterial) o.userData.baseMaterial = o.material;
  }
}
