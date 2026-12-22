// Matières « de près » des outils du groupe serrage : grain, usure, rouille et saleté calculés en 3D dans le repère de la
// pièce (bruit procédural, aucune image répétée), donc nets à toute distance. S'ajoute aux finitions du site
// (materials.js) et réutilise les distances aux arêtes de la patine (patine-outils.js), dont les taches sont coupées.
//
//   vrai(nom, base, params, fini, reglages, v) : matière en cache. Réglages v :
//     f        fréquence des plages (1/m), sens [x, y, z] étirement du brossage (petit = le long de l'axe), brosse force
//     fil      [x, y, z] étirement des plages (petit = longues dans ce sens) ; [1, 1, 1] : rondes
//     grain    relief fin (pente), fg sa fréquence (1/m)
//     marbre   part de la seconde teinte (couleur2), mêlée au grain ; mat : écart de rugosité
//     arete    largeur de l'arête frottée (m), nu : couleur découverte, nuMetal, nuRug
//     rouille  0 à 1 (arêtes, éclats, joints) ; eclats 0 à 1 ; raies 0 à 1
//     salete   0 à 1 (creux et joints), terre : sa couleur ; poussiere 0 à 1 (dessus)
//     lieux    [{ c: [x, y, z], k: [1, 1, 1], r, t }] (m) : k pèse les axes (0 = plan ou droite) ;
//              t : 0 joint sale (et rouillé), 1 plaque de boue séchée, 1.5 voile de boue essuyé, 2 frotté par la main ou par une pièce
import * as THREE from 'three';
import { outil, preparer } from '../../models/patine-outils.js';

const N = 10;
const PARS = /* glsl */`
uniform vec4 uVA; uniform vec4 uVB; uniform vec4 uVC; uniform vec4 uVD; uniform vec4 uVE;
uniform vec3 uVSens; uniform vec3 uVCoul2; uniform vec3 uVNu; uniform vec3 uVTerre; uniform vec3 uVBoue;
uniform vec4 uVLc[${N}]; uniform vec4 uVLk[${N}];
float vH( vec3 p ) { p = fract( p * vec3( 0.1031, 0.1137, 0.0973 ) ); p += dot( p, p.yzx + 33.33 ); return fract( ( p.x + p.y ) * p.z ); }
// Bruit de valeur : pente en xyz, valeur en w.
vec4 vNd( vec3 p ) {
  vec3 i = floor( p ), f = p - i, u = f * f * f * ( f * ( f * 6.0 - 15.0 ) + 10.0 ), d = 30.0 * f * f * ( f * ( f - 2.0 ) + 1.0 );
  float a = vH( i ), b = vH( i + vec3( 1, 0, 0 ) ), c = vH( i + vec3( 0, 1, 0 ) ), e = vH( i + vec3( 1, 1, 0 ) );
  float g = vH( i + vec3( 0, 0, 1 ) ), h = vH( i + vec3( 1, 0, 1 ) ), j = vH( i + vec3( 0, 1, 1 ) ), k = vH( i + vec3( 1, 1, 1 ) );
  float k1 = b - a, k2 = c - a, k3 = g - a, k4 = a - b - c + e, k5 = a - c - g + j, k6 = a - b - g + h, k7 = -a + b + c - e + g - h - j + k;
  return vec4( d * vec3( k1 + k4 * u.y + k6 * u.z + k7 * u.y * u.z, k2 + k5 * u.z + k4 * u.x + k7 * u.z * u.x, k3 + k6 * u.x + k5 * u.y + k7 * u.x * u.y ),
    a + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z );
}
const mat3 vRot = mat3( 0.0, 0.8, 0.6, -0.8, 0.36, -0.48, -0.6, -0.48, 0.64 );
// Somme d'octaves ; f0 : fréquence, px : taille du pixel ; une octave plus fine que le pixel s'efface.
float vF( vec3 p, float f0, float px ) {
  float s = 0.0, w = 0.5, t = 0.0; vec3 q = p * f0;
  for ( int i = 0; i < 5; i++ ) { float k = 1.0 - smoothstep( 0.3, 1.0, f0 * px ); s += w * mix( 0.5, vNd( q ).w, k ); t += w; q = vRot * q * 2.07 + 7.3; f0 *= 2.07; w *= 0.56; }
  return clamp( ( s / t - 0.5 ) * 1.7 + 0.5, 0.0, 1.0 );
}
// Éraflures : un trait au hasard par case, longueur et sens libres.
float vRaie( vec2 uv, float s, float g, float px, float seuil ) {
  vec2 q = uv / s, c = floor( q ), f = q - c;
  if ( vH( vec3( c, g ) ) > seuil ) return 0.0;
  vec2 a = vec2( vH( vec3( c, g + 1.3 ) ), vH( vec3( c, g + 2.7 ) ) ) * 0.9 + 0.05, b = vec2( vH( vec3( c, g + 3.1 ) ), vH( vec3( c, g + 4.9 ) ) ) * 0.9 + 0.05;
  vec2 pa = f - a, ba = b - a; float h = clamp( dot( pa, ba ) / dot( ba, ba ), 0.0, 1.0 ), d = length( pa - ba * h ) * s, l = 0.00004 + 0.00009 * vH( vec3( c, g + 6.1 ) );
  return ( 1.0 - smoothstep( l * 0.5, l + px, d ) ) * min( 1.0, 2.5 * l / px ) * ( 0.35 + 0.65 * sin( 3.14 * h ) );
}`;
const FRAG = /* glsl */`
if ( gl_FrontFacing ) {
  float vPx = max( length( fwidth( sP ) ), 1e-6 );
  vec3 vQ = sP + vec3( 3.17, 5.31, 1.73 );
  float vVif = ( 1.0 - max( max( vPatVif.x, vPatVif.y ), vPatVif.z ) ) * 0.02, vCre = ( 1.0 - max( max( vPatCreux.x, vPatCreux.y ), vPatCreux.z ) ) * 0.02;
  vec3 vM = vQ * uVE.xyz; // plages étirées dans le sens du laminage
  float n1 = vF( vM, uVA.x, vPx ), n2 = vF( vM + 1.7, uVA.x * 6.3, vPx );
  float kG = 1.0 - smoothstep( 0.25, 0.9, uVA.z * vPx );
  vec4 g1 = vNd( vQ * uVA.z ), g2 = vNd( vRot * vQ * uVA.z * 2.3 );
  float n3 = mix( 0.5, 0.6 * g1.w + 0.4 * g2.w, kG );
  // Joints, plaques de boue, endroits frottés.
  float jS = 0.0, jB = 0.0, jV = 0.0, jM = 0.0;
  for ( int i = 0; i < ${N}; i++ ) {
    if ( uVLc[i].w <= 0.0 ) continue;
    float d = length( ( sP - uVLc[i].xyz ) * uVLk[i].xyz ) / uVLc[i].w;
    if ( uVLk[i].w < 0.5 ) jS = max( jS, exp( - d * 1.2 ) );
    else if ( uVLk[i].w < 1.6 ) { jV = max( jV, 1.0 - d ); if ( uVLk[i].w < 1.2 ) jB = max( jB, 1.0 - d ); }
    else jM = max( jM, 1.0 - smoothstep( 0.3, 1.0, d + ( n1 - 0.5 ) * 0.9 ) );
  }
  // Brossage ou traits d'outil : bruit étiré.
  float fB = uVA.z * 1.3, kB = 1.0 - smoothstep( 0.3, 1.2, fB * vPx );
  vec4 b1 = vNd( vQ * uVSens * fB ), b2 = vNd( vQ * uVSens * fB * 0.23 + 4.1 );
  float bro = ( ( b1.w - 0.5 ) * kB + ( b2.w - 0.5 ) * 0.7 ) * uVB.x;
  // Teinte : seconde couleur mêlée jusqu'au grain ; matité inégale.
  float mb = smoothstep( 0.24, 0.76, n1 * 0.28 + n2 * 0.42 + n3 * 0.3 );
  diffuseColor.rgb = mix( diffuseColor.rgb, uVCoul2, mb * uVA.w );
  diffuseColor.rgb *= 1.0 + bro * 0.5 + ( n3 - 0.5 ) * 0.22;
  roughnessFactor *= 1.0 + uVB.y * ( ( n1 - 0.5 ) * 0.9 + ( n2 - 0.5 ) * 0.9 + ( n3 - 0.5 ) * 0.5 ) + bro * 0.6;
  // Frotté (main, pièce qui glisse) : un peu plus lisse et sombre.
  roughnessFactor *= 1.0 - 0.3 * jM; diffuseColor.rgb *= 1.0 - 0.12 * jM; patCC *= 1.0 - 0.55 * jM * n2;
  // Éraflures.
  vec2 vUV = sW.x >= sW.y && sW.x >= sW.z ? sP.zy : ( sW.y >= sW.z ? sP.xz : sP.xy );
  float ra = 0.0;
  if ( uVC.z > 0.0 ) {
    float dn = uVC.z * ( 0.35 + 0.9 * smoothstep( 0.4, 0.7, n1 ) + 0.8 * jM );
    ra = max( max( vRaie( vUV, 0.021, 1.0, vPx, dn ), vRaie( vUV * mat2( 0.8, 0.6, -0.6, 0.8 ), 0.034, 9.0, vPx, dn * 0.8 ) ), vRaie( vUV * mat2( 0.5, -0.87, 0.87, 0.5 ), 0.009, 17.0, vPx, dn * 0.7 ) );
  }
  diffuseColor.rgb = mix( diffuseColor.rgb, mix( diffuseColor.rgb * 1.3 + 0.03, uVNu, 0.3 ), ra * 0.4 );
  roughnessFactor = mix( roughnessFactor, 0.55, ra * 0.5 ); patCC *= 1.0 - 0.7 * ra;
  // Arêtes frottées et éclats, avec leur bord bruni.
  float lA = uVB.z * ( 0.1 + 2.3 * smoothstep( 0.38, 0.7, n1 * 0.5 + n2 * 0.5 ) + 1.2 * jM );
  float dA = vVif + ( n2 - 0.5 ) * lA * 1.4 + ( n3 - 0.5 ) * lA * 0.8;
  float nu = ( 1.0 - smoothstep( lA * 0.75, lA + vPx, dA ) ) * step( 1e-6, uVB.z ) * min( 1.0, 1.4 * lA / vPx ); // de loin, l'usure plus fine que le pixel s'atténue
  float cE = n2 + ( n1 - 0.5 ) * 0.55 + ( n3 - 0.5 ) * 0.28 + 0.16 * jS + 0.1 * exp( - vVif / 0.004 ), sE = 1.16 - 0.36 * uVC.y;
  float ec = smoothstep( sE, sE + 0.015, cE ) * step( 0.001, uVC.y );
  float bE = smoothstep( sE - 0.05, sE, cE ) * step( 0.001, uVC.y ) * ( 1.0 - ec );
  nu = max( nu, ec );
  diffuseColor.rgb *= 1.0 - 0.35 * bE;
  diffuseColor.rgb = mix( diffuseColor.rgb, uVNu * ( 0.75 + 0.5 * n3 ), nu );
  metalnessFactor = mix( metalnessFactor, uVB.w, nu ); roughnessFactor = mix( roughnessFactor, uVC.w, nu ); patCC *= 1.0 - nu;
  // Rouille : dans le métal mis à nu, puis aux joints ; piquée, du brun foncé à l'orangé.
  if ( uVC.x > 0.0 ) {
    float pR = uVC.x * ( 1.7 * nu + 1.3 * jS + 0.5 * exp( - vCre / 0.002 ) + 0.25 * exp( - vVif / 0.0015 ) ) * ( 0.35 + 1.1 * n1 );
    float ro = smoothstep( 0.42, 0.62, pR + ( n2 - 0.5 ) * 0.7 + ( n3 - 0.5 ) * 0.5 ) * smoothstep( 0.02, 0.2, pR );
    float au = smoothstep( 0.16, 0.6, pR + ( n2 - 0.5 ) * 0.5 ) * ( 1.0 - ro );
    diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.66, 0.5, 0.42 ) + vec3( 0.02, 0.008, 0.003 ), au * 0.6 );
    diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( 0.032, 0.012, 0.008 ), vec3( 0.17, 0.045, 0.014 ), smoothstep( 0.3, 0.75, n3 * 0.6 + n2 * 0.4 ) ), ro );
    metalnessFactor *= 1.0 - 0.9 * ro; roughnessFactor = mix( roughnessFactor, 0.92, max( ro, 0.4 * au ) ); patCC *= 1.0 - max( ro, 0.5 * au ); sDelta *= 1.0 + 1.5 * ro;
  }
  // Saleté : dépôt dans les creux et aux joints, bord net rongé par le grain ; poussière en points sur les dessus.
  float pA = exp( - vCre / 0.0028 ) + 0.35 * exp( - vCre / 0.011 );
  float dS = uVD.x * ( 0.95 * pA + 0.85 * jS + 0.3 * smoothstep( 0.5, 0.8, n1 ) );
  float sa = smoothstep( 0.36, 0.66, dS * ( 0.5 + n1 ) + ( n2 - 0.5 ) * 0.55 + ( n3 - 0.5 ) * 0.35 ) * smoothstep( 0.03, 0.25, dS ) * ( 1.0 - 0.8 * nu );
  float vHt = max( dot( normalize( vSurfM * sN ), normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) ), 0.0 );
  float po = clamp( uVD.y * ( 0.25 + 0.75 * vHt ) * ( 0.62 + 0.25 * n1 + 0.35 * n2 ) * ( 0.45 + 1.1 * smoothstep( 0.35, 0.65, n3 ) ), 0.0, 0.85 ) * ( 1.0 - 0.7 * jM ) * ( 1.0 - 0.9 * nu ) * smoothstep( -0.001, 0.0025, vVif );
  po = max( po, 0.85 * sa );
  vec3 cT = uVTerre * ( 0.7 + 0.6 * n3 ) * ( 0.85 + 0.3 * n2 );
  diffuseColor.rgb = mix( diffuseColor.rgb, cT, po ); metalnessFactor *= 1.0 - po; roughnessFactor = mix( roughnessFactor, 0.95, po ); patCC *= 1.0 - min( 1.0, po * 1.5 );
  // Boue séchée : dépôt épais et pâle au milieu, aminci puis fondu dans la gomme, un peu plus sombre à la lisière.
  vec3 qB = vQ * vec3( 1.0, 0.45, 1.0 ) + 9.1; // étirée de haut en bas : l'eau l'a fait couler
  float n4 = jV > 0.0 ? vF( qB, uVA.x * 2.6, vPx ) : 0.5, n5 = jV > 0.0 ? vF( qB + 3.3, uVA.x * 11.0, vPx ) : 0.5;
  float cB = ( jB * 1.25 + ( n4 - 0.5 ) * 1.3 + ( n5 - 0.5 ) * 0.8 + ( n3 - 0.5 ) * 0.3 ) * smoothstep( 0.0, 0.3, jB );
  float ha = smoothstep( 0.0, 0.8, jV * 1.2 + ( n4 - 0.5 ) * 0.5 ) * ( 0.36 + 0.3 * n3 ) * smoothstep( 0.0, 0.25, jV ), bo = smoothstep( 0.5, 0.95, cB ) * ( 0.25 + 0.75 * smoothstep( 0.3, 0.6, n5 ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, uVBoue * 0.7, ha );
  diffuseColor.rgb = mix( diffuseColor.rgb, uVBoue * ( 0.62 + 0.5 * n5 + 0.2 * n3 ), bo );
  metalnessFactor *= 1.0 - bo; roughnessFactor = mix( roughnessFactor, 0.9, max( bo, ha ) ); patCC *= 1.0 - max( bo, ha );
  // Relief : grain et brossage (pente), éclats en creux.
  vec3 vG = ( g1.xyz + ( g2.xyz * vRot ) * 0.6 ) * uVA.y * kG * ( 1.0 + 1.6 * max( sa, bo ) ) + uVSens * b1.xyz * uVB.x * 0.05 * kB;
  vG -= sN * dot( vG, sN );
  sDelta -= vSurfM * vG;
  roughnessFactor = clamp( roughnessFactor, 0.05, 1.0 );
}
`;

const DEF = {
  f: 22, sens: [1, 1, 1], fil: [1, 1, 1], brosse: 0, grain: 0.05, fg: 1500, marbre: 0, couleur2: 0x777777, mat: 0.3, arete: 0.0003, nu: 0x8f8c87, nuMetal: 0.8, nuRug: 0.42,
  rouille: 0, eclats: 0, raies: 0.2, salete: 0.5, terre: 0x6d6456, poussiere: 0.1, boue: 0xa98a57, lieux: [],
};
function uniformes(p) {
  const v4 = (...a) => ({ value: new THREE.Vector4(...a) }), c = (x) => ({ value: new THREE.Color(x) });
  const L = Array.from({ length: N }, (_, i) => p.lieux[i]);
  return {
    uVA: v4(p.f, p.grain, p.fg, p.marbre), uVB: v4(p.brosse, p.mat, p.arete, p.nuMetal), uVC: v4(p.rouille, p.eclats, p.raies, p.nuRug), uVD: v4(p.salete, p.poussiere, 0, 0), uVE: v4(...p.fil, 0),
    uVSens: { value: new THREE.Vector3(...p.sens) }, uVCoul2: c(p.couleur2), uVNu: c(p.nu), uVTerre: c(p.terre), uVBoue: c(p.boue),
    uVLc: { value: L.map((l) => (l ? new THREE.Vector4(...l.c, l.r) : new THREE.Vector4(0, 0, 0, 0))) },
    uVLk: { value: L.map((l) => (l ? new THREE.Vector4(...(l.k || [1, 1, 1]), l.t || 0) : new THREE.Vector4(0, 0, 0, 0))) },
  };
}
/** Ajoute la couche à une matière déjà patinée, et à ses clones (survol, coupe). */
function attacher(m, p) {
  const prog = Object.getOwnPropertyDescriptor(m, 'onBeforeCompile'), cle = Object.getOwnPropertyDescriptor(m, 'customProgramCacheKey'), copie = m.clone;
  const suite = function (shader, renderer) {
    prog.get.call(m).call(m, shader, renderer);
    if (!shader.fragmentShader.includes('vPatVif')) return; // fantôme : ni relief ni patine
    Object.assign(shader.uniforms, uniformes(p));
    shader.fragmentShader = shader.fragmentShader.replace('// Pente 3D (repère pièce)', `${PARS}\n// Pente 3D (repère pièce)`).replace('#include <normal_fragment_begin>', `${FRAG}\n#include <normal_fragment_begin>`);
  };
  Object.defineProperty(m, 'onBeforeCompile', { configurable: true, get: () => suite, set: (f) => prog.set.call(m, f) });
  const k = () => `${cle.get.call(m).call(m)}-vrai`;
  Object.defineProperty(m, 'customProgramCacheKey', { configurable: true, get: () => k, set: (f) => cle.set.call(m, f) });
  m.clone = () => attacher(copie.call(m), p);
  return m;
}
const faites = new Set();
export function vrai(nom, base, params, fini, reglages, v = {}) {
  const m = outil(nom, base, params, fini, { tint: 0, large: 0, craie: 0, wave: 0, rough: 0.05, fine: 0, ...reglages }, { arete: 0, eclats: 0, eraflures: 0, poussiere: 0, crasse: 0, f: 0.02 });
  if (!faites.has(m)) { faites.add(m); attacher(m, { ...DEF, ...v }); m.needsUpdate = true; }
  return m;
}

/**
 * Cordon d'angle : pour chaque point de la boucle fermée, `coin(i)` rend { c, a, b } : le coin, puis les deux pieds du
 * congé (sur chacune des deux pièces). Congé creux, tangent aux deux pièces à ses pieds (donc fondu, sans arête) ; les
 * vagues, serrées et inégales, n'ont que quelques centièmes de millimètre et s'éteignent avant les pieds.
 */
export function congeSoude(n, coin, { rides = 40, seg = 12, plein = 0.1, vague = 0.014, graine = 1 } = {}) {
  const h = (k) => { const x = Math.sin(k * 127.1 + graine * 311.7) * 43758.5453; return x - Math.floor(x); };
  const lent = (t, m) => { const x = t * m, i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return h(i % m) * (1 - u) + h((i + 1) % m) * u; };
  return Array.from({ length: n + 1 }, (_, ii) => {
    const i = ii % n, t = i / n, { c, a, b } = coin(i);
    const C = new THREE.Vector3(...c), k = 0.94 + 0.12 * lent(t, 7), A = new THREE.Vector3(...a).sub(C).multiplyScalar(k), B = new THREE.Vector3(...b).sub(C).multiplyScalar(0.94 + 0.12 * lent(t, 5));
    const leg = (A.length() + B.length()) / 2, N0 = A.clone().add(B).normalize(), out = [];
    for (let j = 0; j <= seg; j++) {
      const v = j / seg, m = Math.sin(Math.PI * v) ** 2, ph = t * rides + 0.45 * m + 0.8 * lent(t, 13);
      const q = C.clone().addScaledVector(A, (1 - v) ** 2 + 2 * v * (1 - v) * plein).addScaledVector(B, v * v + 2 * v * (1 - v) * plein);
      q.addScaledVector(N0, leg * (m * vague * Math.cos(ph * Math.PI * 2) * (0.35 + 0.9 * lent(t, 19)) - 0.006));
      out.push([q.x, q.y, q.z]);
    }
    const q = C.clone().addScaledVector(N0, -leg * 0.25); out.push([q.x, q.y, q.z]);
    return out;
  });
}

/**
 * La patine ne donne à un triangle que ses propres arêtes ; son voisin, dans la même face plane, l'ignore, d'où un bord en
 * dents de scie. Ici, chaque triangle reçoit aussi la distance à l'arête de son voisin (même face, donc même mesure).
 */
function etendre(g) {
  if (!g.attributes.aVif || g.userData.etendu) return;
  g.userData.etendu = true;
  const p = g.attributes.position.array, nv = p.length / 3, nt = nv / 3, ids = new Uint32Array(nv), vus = new Map();
  for (let v = 0; v < nv; v++) {
    const k = `${Math.round(p[v * 3] * 2e4)},${Math.round(p[v * 3 + 1] * 2e4)},${Math.round(p[v * 3 + 2] * 2e4)}`;
    let id = vus.get(k); if (id === undefined) vus.set(k, (id = vus.size)); ids[v] = id;
  }
  const bords = new Map(), cle = (a, b) => (a < b ? a * 67108864 + b : b * 67108864 + a);
  const bout = (t, k) => [t * 3 + ((k + 1) % 3), t * 3 + ((k + 2) % 3)];
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) { const [a, b] = bout(t, k); if (ids[a] === ids[b]) continue; const c = cle(ids[a], ids[b]), l = bords.get(c); if (l) l.push(t * 3 + k); else bords.set(c, [t * 3 + k]); }
  const A = new THREE.Vector3(), B = new THREE.Vector3(), Q = new THREE.Vector3();
  for (const nom of ['aVif', 'aCreux']) {
    const d = g.attributes[nom].array, o = d.slice(), libre = (t, k) => o[t * 9 + k] < -8 && o[t * 9 + 3 + k] < -8 && o[t * 9 + 6 + k] < -8;
    for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) {
      if (!libre(t, k)) continue;
      const [a, b] = bout(t, k), l = bords.get(cle(ids[a], ids[b])); let mieux = Infinity;
      for (const u3 of l || []) {
        const u = Math.floor(u3 / 3); if (u === t) continue;
        for (let m = 0; m < 3; m++) {
          if (libre(u, m)) continue;
          const [e, f] = bout(u, m); A.fromArray(p, e * 3); B.fromArray(p, f * 3).sub(A); const lon = B.length(); B.divideScalar(lon || 1);
          const r = [0, 1, 2].map((j) => { Q.fromArray(p, (t * 3 + j) * 3).sub(A); return Q.addScaledVector(B, -Math.min(lon, Math.max(0, Q.dot(B)))).length(); }), som = r[0] + r[1] + r[2];
          if (som < mieux) { mieux = som; for (let j = 0; j < 3; j++) d[(t * 3 + j) * 3 + k] = 1 - r[j] / 0.02; }
        }
      }
    }
  }
}
/** Page dont chaque pièce est préparée (arêtes, creux) au moment où elle est posée. */
export const avecVrai = (builder) => (api, ...reste) => builder({ ...api, part: (ref, obj, ...r) => { preparer(obj); obj.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) etendre(o.geometry); }); return api.part(ref, obj, ...r); } }, ...reste);
