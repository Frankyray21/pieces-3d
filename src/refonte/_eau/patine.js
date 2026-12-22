// Patine des modèles du groupe « eau » : neufs et un peu sales. La crasse va où les surfaces se rejoignent, l'usure sur les
// arrondis saillants. Un petit volume (texture 3D) garde la quantité de surface autour de chaque point ; le shader le lit
// juste devant la face : rien sur un plan nu, beaucoup dans un creux ou contre une pièce voisine. Aucune géométrie ajoutée.
//   patiner(racine, { pas, zone }) : après usureCubex. pas = maille du volume (m) ; zone = boîte où chercher les creux (hors
//   d'elle, seulement la poussière et l'usure).
// Chaque matière peut porter userData.patine = { crasse, usure, grain, vernis, tole } (voir REGLAGES).
import * as THREE from 'three';

const REGLAGES = { crasse: 1, usure: 0, grain: 0, vernis: 0, tole: 0 };

const VERT = /* glsl */`attribute vec3 aPat;
varying vec3 vPat;`;
const PARS = /* glsl */`varying vec3 vPat;
uniform highp sampler3D uPatS;
uniform vec4 uPatT;   // taille de la boîte (m), distance de lecture (m)
uniform vec3 uPatO;   // coin de la boîte (m)
uniform vec4 uPatR;   // crasse, usure, grain de fonte, tôle à coulures
uniform float uPatV;  // rugosité du vernis (0 : inchangée)
float paH( float n ) { return fract( sin( n * 91.345 + 7.13 ) * 47453.5453 ); }
// Coulures d'eau séchées sous le rebord : filets de largeur, de longueur et de force inégales. c : (travers, hauteur sous le bord).
float paCoule( vec2 c, float pasC, float seuil, float g ) {
  float k = floor( c.x / pasC ), s = 0.0;
  for ( float i = -1.0; i <= 1.0; i ++ ) {
    float n = k + i + g, h = paH( n ), l = 0.05 + 0.5 * paH( n + 0.3 ) * paH( n + 0.6 );
    float x = c.x - ( k + i + 0.5 + 0.7 * ( paH( n + 0.8 ) - 0.5 ) ) * pasC - 0.0009 * sin( c.y * 17.0 + h * 40.0 ) - 0.0005 * sin( c.y * 61.0 + h * 17.0 );
    float w = ( 0.0012 + 0.0034 * paH( n + 0.2 ) ) * ( 1.0 + 0.5 * smoothstep( l * 0.8, l, c.y ) ), px = max( fwidth( c.x ), 1e-5 );
    float bord = smoothstep( w + px, w, abs( x ) );
    // Trace minérale : plus pâle au bord du filet et à son bout qu'en son milieu.
    s = max( s, step( seuil, h ) * bord * ( 0.72 + 0.28 * smoothstep( w * 0.4, w, abs( x ) ) ) * smoothstep( l + 0.004, l - 0.004, c.y ) * ( 0.35 + 0.65 * smoothstep( 0.0, l, c.y ) ) * ( 0.35 + 0.65 * paH( n + 0.5 ) ) );
  }
  return s;
}`;
const CORPS = /* glsl */`
float paCC = 1.0;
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
  float d = smoothstep( 0.42, 0.72, cr * 0.62 + ( g2 - 0.5 ) * 0.42 + ( g3 - 0.5 ) * 0.5 + ( g1 - 0.5 ) * 0.62 ) * smoothstep( 0.1, 0.35, cr );
  float ds = smoothstep( 0.75, 1.1, cr + ( g2 - 0.5 ) * 0.6 + ( g1 - 0.5 ) * 0.4 );
  vec3 cSec = vec3( 0.135, 0.118, 0.096 ) * ( 0.7 + 0.6 * g1 ), cGras = vec3( 0.036, 0.031, 0.025 ) * ( 0.7 + 0.7 * g1 );
  if ( uPatR.w > 0.0 ) cGras = cSec * 0.55; // sur le noir, la crasse des joints est une poussière brune
  float kC = uPatR.x;
  diffuseColor.rgb = mix( diffuseColor.rgb, mix( cGras, cSec, 0.35 + 0.6 * pH ), clamp( d * 0.66 * kC, 0.0, 0.9 ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, cGras, clamp( ds * ( 0.5 - 0.25 * pH ) * kC, 0.0, 0.9 ) );
  float sale = clamp( d * kC, 0.0, 1.0 );
  // Poussière fine des dessus : voile mince, essuyé par endroits, et grains isolés nets.
  float po = pH * pH * kC * ( 0.03 + 0.2 * smoothstep( 0.45, 0.75, g1 ) * smoothstep( 0.3, 0.7, g3 ) + 0.5 * smoothstep( 0.80, 0.87, g1 ) * smoothstep( 0.45, 0.7, g2 ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.2, 0.188, 0.168 ), clamp( po, 0.0, 0.6 ) );
  sale = max( sale, po );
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
    diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 1.35 + 0.012, ar * 0.4 * min( kU, 1.0 ) * ( 0.4 + g2 ) );
    float e = smoothstep( 0.0, 0.03, ar * ( 0.42 + 0.2 * kU ) + ( g2 - 0.5 ) * 0.62 + ( g3 - 0.5 ) * 0.5 + ( g1 - 0.5 ) * 0.16 - 0.615 ) * step( 0.2, ar );
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.23, 0.22, 0.205 ) * ( 0.75 + 0.5 * g1 ), e );
    roughnessFactor = mix( roughnessFactor, 0.42, e ); metalnessFactor = mix( metalnessFactor, 0.75, e ); paCC *= 1.0 - e;
  }
  // Fonte : grain de sable net, laque inégale.
  if ( uPatR.z > 0.0 ) {
    vec4 b1 = texture2D( uSurfTex, pq * 52.0 + 0.53 ), b2 = texture2D( uSurfTex, mat2( 0.8, 0.6, -0.6, 0.8 ) * pq * 23.0 + 0.19 );
    vec2 s = ( b1.rg - 0.5 ) * 0.7 + ( b2.rg - 0.5 ) * 0.5; s *= uPatR.z * ( 0.25 + 1.5 * smoothstep( 0.3, 0.75, g3 ) );
    vec3 sG = pA.x > pA.y && pA.x > pA.z ? vec3( 0.0, s.y, s.x ) : ( pA.y > pA.z ? vec3( s.x, 0.0, s.y ) : vec3( s, 0.0 ) );
    sDelta -= mat3( viewMatrix ) * uPatM * sG;
    diffuseColor.rgb *= 0.9 + 0.2 * g2;
  }
  // Tôle peinte du bac : eau séchée sous le rebord, éclaboussures au bas, frottements horizontaux.
  if ( uPatR.w > 0.0 ) {
    float mur = 1.0 - smoothstep( 0.2, 0.4, pA.y ), y = pM.y + uPatO.y, tr = pA.x > pA.z ? pM.z : pM.x + 7.0, cote = pA.x > pA.z ? sign( pN.x ) * 13.0 : sign( pN.z ) * 29.0;
    vec2 q = vec2( tr, uPatR.w - y );
    float co = ( q.y > 0.0 ? max( paCoule( q, 0.031, 0.58, cote ) * 0.8, paCoule( q + vec2( 0.013, 0.0 ), 0.083, 0.45, cote + 50.0 ) ) : 0.0 ) * mur;
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.24, 0.228, 0.205 ), co * 0.34 );
    float br = texture2D( uSurfTex, vec2( tr * 2.1, 0.33 ) ).b, bas = exp( - max( y - 0.095, 0.0 ) / ( 0.035 + 0.13 * br ) );
    float pb = mur * ( bas * ( 0.3 + 0.55 * smoothstep( 0.3, 0.7, g2 * 0.6 + g1 * 0.4 ) ) ) * ( y < 0.095 ? 0.3 : 1.0 ) + mur * ( 0.7 * smoothstep( 0.78, 0.83, g2 ) * exp( - max( y - 0.095, 0.0 ) / 0.15 ) + 0.02 + 0.08 * smoothstep( 0.5, 0.8, g1 ) );
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.165, 0.152, 0.13 ), clamp( pb, 0.0, 0.8 ) );
    float ra = smoothstep( 0.86, 0.9, texture2D( uSurfTex, vec2( tr * 1.1 + y * 0.07, y * 47.0 + tr * 0.9 ) ).a ) * smoothstep( 0.6, 0.72, texture2D( uSurfTex, vec2( tr, y ) * 1.7 + 0.21 ).b );
    diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 1.5 + 0.045, ra * 0.55 * mur );
    sale = max( sale, max( co * 0.5, pb ) );
    roughnessFactor *= 0.8 + 0.4 * g3;
  }
  // Métal nu : lustre inégal, mains et chiffon.
  if ( metalnessFactor > 0.5 ) { roughnessFactor *= 0.82 + 0.3 * g3 + 0.12 * g1; diffuseColor.rgb *= 0.86 + 0.2 * g2; }
  roughnessFactor = clamp( mix( roughnessFactor, 0.92, clamp( sale * 1.2, 0.0, 1.0 ) ), 0.03, 1.0 );
  metalnessFactor *= 1.0 - 0.8 * clamp( sale, 0.0, 1.0 );
  paCC *= 1.0 - clamp( sale * 1.6, 0.0, 1.0 );
}
#include <normal_fragment_begin>`;

const vues = new Map();
let nVol = 0;
/** Matière patinée (gardée en mémoire) : la matière de base, plus la lecture du volume. */
function matiere(base, vol, rot) {
  const cle = `${base.uuid}|${vol.id}|${rot.cle}`;
  if (vues.has(cle)) return vues.get(cle);
  const R = { ...REGLAGES, ...base.userData.patine }, v = base.clone(), us = !!base.userData.fin?.usure;
  v.name = base.name; v.userData.patinee = true;
  v.onBeforeCompile = (s, r) => {
    base.onBeforeCompile(s, r);
    Object.assign(s.uniforms, { uPatS: { value: vol.tex }, uPatT: { value: vol.T }, uPatO: { value: vol.O }, uPatR: { value: new THREE.Vector4(R.crasse, R.usure, R.grain, R.tole) }, uPatV: { value: R.vernis }, uPatM: { value: rot.m } });
    s.vertexShader = s.vertexShader.replace('void main() {', `${VERT}\nvoid main() {\nvPat = aPat;`);
    s.fragmentShader = s.fragmentShader.replace('void main() {', `${us ? '#define USE_USURE_PAT\n' : ''}uniform mat3 uPatM;\n${PARS}\nvoid main() {`)
      .replace('#include <normal_fragment_begin>', CORPS)
      .replace('#include <lights_fragment_begin>', `#ifdef USE_CLEARCOAT
  material.clearcoat *= paCC;
  if ( uPatV > 0.0 ) material.clearcoatRoughness = clamp( uPatV * ( 0.75 + 0.8 * texture2D( uSurfTex, vPat.xy * uPatT.xy * 3.1 + vPat.z * uPatT.z * 2.3 ).b ), 0.03, 1.0 );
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

export function patiner(racine, { pas = 0.005, zone = null } = {}) {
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
