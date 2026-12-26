// Peau de la Cubex 5200 CAO : matières propres à ce modèle et saleté fine, posées par-dessus l'usure commune
// (src/viewer/usure.js) sans la modifier. Voulu : machine neuve et un peu sale, aucune ombre portée.
//   - rouges distincts selon l'assemblage et un peu différents d'une tôle à l'autre ; aciers, fontes, zinc et plastiques
//     séparés, d'après les photos de la 5200 et les couleurs du manuel (F03, F04, F09) ;
//   - arêtes : un tout petit arrondi accroche la lumière (les tôles du modèle CAO ont des arêtes vives parfaites) ;
//   - crasse là où la main et le jet n'entrent pas (creux entre les pièces, d'après l'encombrement réel du modèle), graisse
//     autour des axes et des graisseurs, éclaboussures sur le bas de caisse, marche du panier frottée par les bottes ;
//   - chenilles : crampons blanchis par le roc, boue sèche dans les creux.
// Matières clonées : celles du catalogue ne changent pas.
import * as THREE from 'three';
import { mat, withFinish } from '../../viewer/materials.js';
import { usureCubex } from '../../viewer/usure.js';
import { GROUPES, groupeCao } from './cao.js';

const verni = (r = 0.4, c = 0.75, cr = 0.16) => ({ roughness: r, clearcoat: c, clearcoatRoughness: cr });
// nom : [matière de départ, couleur, propriétés, finition, réglages de la finition, genre]
const DEF = {
  // Rouges Machines Roger : cramoisi franc de la cuve et de la tête, un peu plus sourd sur le châssis et le mât, brun sur le panier.
  rougeCuve: ['red', 0x92191e, verni(0.38, 0.8), 'paint', { craie: 0.05, large: 0.2 }],
  rougeTete: ['red', 0x98171e, verni(0.38, 0.75, 0.18), 'paint', { craie: 0.05, large: 0.2, fine: 0.065, wave: 0.014 }],
  rougeChassis: ['red', 0x81191d, verni(0.42, 0.7), 'paint', { craie: 0.07, large: 0.24 }],
  rougeMat: ['red', 0x7b1c1f, verni(0.44, 0.65, 0.2), 'paint', { craie: 0.09, large: 0.26 }],
  rougePanier: ['red', 0x6a2120, verni(0.5, 0.45, 0.26), 'paint', { craie: 0.1, large: 0.28 }],
  rougeFonte: ['red', 0x8b1a1c, verni(0.5, 0.45, 0.25), 'paint', { craie: 0.08, fine: 0.09, wave: 0.02 }],
  jaune: ['yellow', 0xba9222, verni(0.5, 0.4, 0.3), 'paint', { craie: 0.12, large: 0.32, fine: 0.04 }],
  bleuPompe: ['bleuRoi', 0x1d4688, verni(0.45, 0.6), 'paint', { craie: 0.05, fine: 0.05 }],
  vertMoteur: ['vertMoteur', 0x55635c, verni(0.55, 0.3, 0.3), 'paintSatin', { fine: 0.06, large: 0.2 }],
  orange: ['orange', 0xb5561d, verni(0.6, 0.2, 0.4), 'paint', { craie: 0.1 }],
  coffret: ['lightGrey', 0xc9cbc6, verni(0.45, 0.35, 0.3), 'paintSatin', { large: 0.14 }],
  noir: ['black', 0x26282a, verni(0.46, 0.6, 0.24), 'paintDark', {}],
  noirFonte: ['black', 0x2c2d2e, verni(0.62, 0.2, 0.4), 'paintDark', { fine: 0.1, wave: 0.02 }],
  gris: ['grey', 0x83878a, verni(0.52, 0.35, 0.3), 'paintSatin', {}],
  voyant: ['green', 0x1f8f45, verni(0.25, 1, 0.08), 'paint', { craie: 0 }],
  grisSupport: ['grey', 0xa9acab, verni(0.5, 0.3, 0.32), 'paintSatin', { large: 0.24, craie: 0.06 }],
  toleToit: ['grey', 0x9b9c98, verni(0.62, 0.12, 0.45), 'paintSatin', { large: 0.3, craie: 0.1, fine: 0.03 }],
  collier: ['blue', 0x2c6a8e, verni(0.55, 0.2, 0.4), 'paint', { craie: 0.05 }],
  blanc: ['white', 0xd9d8d0, verni(0.45, 0.4, 0.3), 'paint', { craie: 0.04 }],
  // Métaux : glissières rectifiées, tôle inox brossée des cadrans, zinc bichromaté terni, phosphaté, fontes, aluminium.
  glissiere: ['steel', 0xb0aea7, { roughness: 0.24 }, 'machined', { stretch: 22, fine: 0.024 }, 4],
  inox: ['inox', 0xa9aaa7, { roughness: 0.42 }, 'machined', { stretch: 20, fine: 0.035 }],
  zinc: ['zinc', 0xaaa798, { roughness: 0.46 }, 'machined', {}],
  zincJaune: ['zinc', 0x9f9472, { roughness: 0.45 }, 'machined', {}],
  boulon: ['steel', 0x8d8b85, { roughness: 0.45, metalness: 0.95 }, 'machined', {}],
  phosphate: ['darkSteel', 0x45474a, { roughness: 0.5 }, 'machined', {}],
  fonte: ['castIron', 0x5c4d44, { roughness: 0.62 }, 'cast', {}],
  fonteClaire: ['castIron', 0x7b7e7e, { roughness: 0.6, metalness: 0.7 }, 'cast', {}],
  alu: ['castAlu', 0x9ea09e, { roughness: 0.52 }, 'cast', { fine: 0.09 }],
  laiton: ['brass', 0xb08a48, { roughness: 0.38 }, 'machined', {}],
  chrome: ['chrome', 0xd2d5d8, {}, 'chrome', {}],
  silencieux: ['steel', 0x9b978a, { roughness: 0.55, metalness: 0.75 }, 'machined', { stretch: 6 }],
  tresse: ['steel', 0x9c9a92, { roughness: 0.42, metalness: 0.95 }, 'machined', {}, 2],
  // Chenilles : acier au manganèse brun, blanchi où il frotte.
  maillon: ['darkSteel', 0x5b4f45, { roughness: 0.55, metalness: 0.8 }, 'machined', {}, 1],
  longeron: ['rougeMine', 0x6d2420, verni(0.6, 0.2, 0.4), 'paint', { craie: 0.12, fine: 0.04 }, 3],
  roulement: ['darkSteel', 0x4a4540, { roughness: 0.5, metalness: 0.85 }, 'machined', {}, 1],
  caoutchouc: ['rubber', 0x2a2a29, {}, 'rubber', {}],
};
const TONS = [1, 0.9, 1.08, 0.95];
const FAITES = new Map();
/** Matière du modèle ; ton (0 à 3) : variante à peine plus claire ou plus foncée, pour deux tôles voisines. */
export function peau(nom, ton = 0) {
  const cle = `${nom}${ton}`;
  let m = FAITES.get(cle);
  if (m) return m;
  const [base, c, props, fin, reglages, genre = 0] = DEF[nom];
  m = mat(base).clone();
  m.name = `cx-${nom}`;
  m.color.setHex(c).multiplyScalar(TONS[ton]);
  Object.assign(m, props);
  withFinish(m, fin, reglages);
  m.userData.genre = genre;
  FAITES.set(cle, m);
  return m;
}

// ---------------------------------------------------------------- encombrement et graisse, dans le volume de la machine
const MIN = new THREE.Vector3(-3.05, -0.05, -1.15), PAS = 0.05, N = [120, 70, 46];
const U = {
  uCaoInv: { value: new THREE.Matrix4() }, uCaoVol: { value: null }, uCaoMin: { value: MIN },
  uCaoInvT: { value: new THREE.Vector3(1 / (N[0] * PAS), 1 / (N[1] * PAS), 1 / (N[2] * PAS)) },
};
// Axes articulés, graisseurs et tiges de vérin : la graisse en sort et retient la poussière.
const GRAISSES = /^PINE#|^pine#|DIN 71412|^CylindreTilt|^IdlerShaft|^Cyl-0027/;
/** Volume 5 cm : r = place occupée autour de chaque point (tout le modèle CAO), g = graisse des axes. Fait une fois. */
export function encombrer() {
  if (U.uCaoVol.value || typeof window === 'undefined') return;
  const [X, Y, Z] = N, occ = new Float32Array(X * Y * Z), gr = new Float32Array(X * Y * Z), M = new THREE.Matrix4(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), q = new THREE.Vector3();
  const case_ = (p) => { const x = Math.floor((p.x - MIN.x) / PAS), y = Math.floor((p.y - MIN.y) / PAS), z = Math.floor((p.z - MIN.z) / PAS); return x < 0 || y < 0 || z < 0 || x >= X || y >= Y || z >= Z ? -1 : x + X * (y + Y * z); };
  const poser = (p) => { const i = case_(p); if (i >= 0) occ[i] = 1; };
  for (const gid of GROUPES) {
    const { geos, lignes } = groupeCao(gid);
    for (const l of lignes) {
      const graisse = GRAISSES.test(l.cle);
      for (const it of l.inst) {
        const e = it.slice(1), P = geos[it[0]].attributes.position, nt = P.count / 3, pas = l.inst.length > 100 ? Math.ceil(nt / 24) : Math.max(1, Math.floor(nt / 9000));
        M.set(e[0], e[1], e[2], e[3], e[4], e[5], e[6], e[7], e[8], e[9], e[10], e[11], 0, 0, 0, 1);
        for (let t = 0; t < nt; t += pas) {
          a.fromBufferAttribute(P, t * 3).applyMatrix4(M);
          if (nt > 9000 || pas > 1) { poser(a); continue; }
          b.fromBufferAttribute(P, t * 3 + 1).applyMatrix4(M); c.fromBufferAttribute(P, t * 3 + 2).applyMatrix4(M);
          const k = Math.min(60, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / 0.04));
          for (let i = 0; i <= k; i++) for (let j = 0; j <= k - i; j++) poser(q.copy(a).multiplyScalar(k - i - j).addScaledVector(b, i).addScaledVector(c, j).multiplyScalar(1 / k));
        }
        if (graisse) { // tache ronde de 10 cm autour du milieu de l'axe et de ses deux bouts
          const G = geos[it[0]]; if (!G.boundingBox) G.computeBoundingBox();
          for (const f of [0, 0.5, 1]) { G.boundingBox.min.toArray().forEach((v, i) => q.setComponent(i, v + f * (G.boundingBox.max.getComponent(i) - v))); q.applyMatrix4(M);
            for (let z = -2; z <= 2; z++) for (let y = -3; y <= 2; y++) for (let x = -2; x <= 2; x++) { const i = case_(a.set(q.x + x * PAS, q.y + y * PAS, q.z + z * PAS)); if (i >= 0) gr[i] = Math.max(gr[i], 1 - Math.hypot(x, y * (y < 0 ? 0.75 : 1), z) / 2.7); } }
        }
      }
    }
  }
  // Part occupée dans une boule floue d'environ 25 cm : deux moyennes glissantes de sept cases sur chaque axe.
  let s = occ, d = new Float32Array(occ.length);
  for (let tour = 0; tour < 2; tour++) for (const [n, saut, autres] of [[X, 1, [[Y, X], [Z, X * Y]]], [Y, X, [[X, 1], [Z, X * Y]]], [Z, X * Y, [[X, 1], [Y, X]]]]) {
    const [[n1, s1], [n2, s2]] = autres;
    for (let i = 0; i < n1; i++) for (let j = 0; j < n2; j++) {
      const o = i * s1 + j * s2; let som = 0;
      for (let k = 0; k < 3; k++) som += s[o + k * saut];
      for (let k = 0; k < n; k++) { if (k + 3 < n) som += s[o + (k + 3) * saut]; if (k - 4 >= 0) som -= s[o + (k - 4) * saut]; d[o + k * saut] = som / 7; }
    }
    [s, d] = [d, s];
  }
  const data = new Uint8Array(occ.length * 2);
  for (let i = 0; i < occ.length; i++) { data[2 * i] = Math.min(255, s[i] * 510); data[2 * i + 1] = Math.max(0, gr[i]) * 255; }
  const t = new THREE.Data3DTexture(data, X, Y, Z);
  t.format = THREE.RGFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
  U.uCaoVol.value = t;
}

// ---------------------------------------------------------------- shader
const VERT_PARS = 'attribute vec4 aUsure;\nvarying vec3 vCaoW;';
const VERT = `vUsure = aUsure;
{ vec4 caoW = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  caoW = instanceMatrix * caoW;
#endif
  vCaoW = ( modelMatrix * caoW ).xyz; }`;
const FRAG_PARS = `uniform vec4 uUsure;
varying vec3 vCaoW;
uniform mat4 uCaoInv;
uniform highp sampler3D uCaoVol;
uniform vec3 uCaoMin;
uniform vec3 uCaoInvT;
uniform float uCaoGenre;`;
const FRAG = /* glsl */`{
vec3 cP = ( uCaoInv * vec4( vCaoW, 1.0 ) ).xyz, cN = normalize( mat3( uCaoInv ) * nW );   // place dans la machine (m)
vec4 cV = texture( uCaoVol, ( cP + cN * 0.07 - uCaoMin ) * uCaoInvT );
float cPx = length( fwidth( vCaoW ) ) * 0.6;                                                  // m par pixel
float cG = usA( sP, sW, 2.7, 0.23 ), cH = usA( sP, sW, 6.3, 0.57 );                           // grains de 6 à 12 mm, de 3 à 5 mm
float cChaine = step( 0.5, uCaoGenre ) * ( 1.0 - step( 1.5, uCaoGenre ) );
float cMetal = 1.0 - usPeint;
// Arête arrondie : la normale bascule vers l'arête sur 2 à 4 mm (au moins un pixel, plus faible de loin).
{
  float r = 0.0022 + 0.0012 * nC, R = max( r, 1.1 * cPx ), k = clamp( 1.0 - dBord / R, 0.0, 1.0 ) * min( 1.0, 1.6 * r / R );
  if ( k > 0.0 ) {
    vec3 e1 = dFdx( - vViewPosition ), e2 = dFdy( - vViewPosition ), n0 = normalize( vNormal );
    vec3 r1 = cross( e2, n0 ), r2 = cross( n0, e1 );
    float dt = dot( e1, r1 );
    vec3 g = sign( dt ) * ( dFdx( dBord ) * r1 + dFdy( dBord ) * r2 ) / max( abs( dt ), 1e-10 );
    sDelta -= g / max( length( g ), 1.0 ) * tan( 0.85 * k );
  }
}
// Crasse des creux : là où les pièces se serrent, brun gris mat, inégale.
float cCreux = smoothstep( 0.42, 1.0, cV.r ) * ( 1.0 - 0.75 * cChaine );
float cSale = clamp( cCreux * ( 0.78 + 0.9 * ( nM - 0.5 ) + 0.5 * ( cG - 0.5 ) ), 0.0, 1.0 );
diffuseColor.rgb = mix( diffuseColor.rgb * ( 1.0 - 0.42 * cSale ), vec3( 0.066, 0.058, 0.05 ) * usTon, 0.42 * cSale );
usRug = mix( usRug, 0.88, 0.7 * cSale ); usCC *= 1.0 - 0.85 * cSale;
// Poussière tombée : dessus des tôles, plus dense dans les fonds, essuyée aux arêtes ; coulures pâles sous les bords.
float cPose = smoothstep( 0.55, 0.95, dessus ) * usVoile * ( 0.25 + 0.5 * cCreux + 0.28 * smoothstep( 0.35, 0.7, nM + 0.4 * ( cH - 0.5 ) ) + 0.3 * smoothstep( 1.55, 1.62, cP.y ) * ( 1.0 - smoothstep( 1.72, 1.78, cP.y ) ) ) * ( 1.0 - cChaine );
float cX = cP.x * abs( cN.z ) + cP.z * abs( cN.x );
float cFil = texture2D( uSurfTex, vec2( cX * 7.3, cP.y * 0.31 ) + 0.43 ).b * 0.4 + texture2D( uSurfTex, vec2( cX * 33.0, cP.y * 0.62 ) + 0.17 ).b * 0.6;
float cCoul = smoothstep( 0.5, 0.8, cFil ) * vert * smoothstep( 0.3, 0.62, nL * 0.6 + nM * 0.4 ) * usPeint * 0.17;
diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.2, 0.19, 0.172 ) * usTon, clamp( max( 0.62 * cPose, cCoul ), 0.0, 0.75 ) * usFace );
usRug = mix( usRug, 0.93, max( cPose, cCoul ) ); usCC *= 1.0 - max( cPose, cCoul );
// Bas de caisse : voile de boue séchée jetée par les chenilles, plus dense en bas, et gouttes fines groupées par jets.
float cBas = ( 1.0 - smoothstep( 0.24, 1.0, cP.y + 0.32 * ( nL - 0.5 ) ) ) * ( 1.0 - 0.85 * cChaine );
float cJet = 0.3 + smoothstep( 0.35, 0.72, nM * 0.6 + nL * 0.4 );
float cFilm = cBas * cBas * clamp( 0.34 + 0.95 * ( nM - 0.42 ) + 0.35 * ( nC - 0.5 ) + 0.3 * ( cH - 0.5 ), 0.0, 1.0 );
float cGou = max( smoothstep( 0.0, 0.04, cH - ( 0.94 - 0.16 * cBas * cJet ) ), smoothstep( 0.0, 0.035, cG - ( 0.95 - 0.12 * cBas * cJet ) ) ) * step( 0.02, cBas );
float cMou = max( 0.9 * cGou, 0.85 * cFilm ) * mix( 0.45, 1.0, vert ) * usFace;
diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.158, 0.143, 0.12 ) * ( 0.75 + 0.5 * nF ) * usTon, cMou * 0.82 );
usRug = mix( usRug, 0.95, cMou ); usCC *= 1.0 - cMou; usBosse = max( usBosse, 0.7 * cMou );
if ( usMet >= 0.0 ) usMet *= 1.0 - cMou; else if ( cMou > 0.01 ) usMet = metalness * ( 1.0 - cMou );
// Marche et plancher du panier : bottes (boue tassée, peinture amincie aux bords).
float cMarche = smoothstep( -2.9, -2.84, cP.x ) * ( 1.0 - smoothstep( -2.24, -2.18, cP.x ) ) * ( 1.0 - smoothstep( 0.5, 0.56, cP.y ) ) * smoothstep( 0.4, 0.44, cP.y ) * smoothstep( 0.7, 0.95, dessus );
float cPas = cMarche * clamp( 0.25 + 0.9 * smoothstep( 0.35, 0.65, nM * 0.6 + nL * 0.3 + 0.3 * ( cG - 0.3 ) ), 0.0, 1.0 );
diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.14, 0.13, 0.115 ) * ( 0.8 + 0.4 * cH ) * usTon, 0.72 * cPas );
usRug = mix( usRug, 0.92, cPas ); usCC *= 1.0 - cPas;
// Graisse des axes et des graisseurs : bourrelet brun luisant, puis poussière collée autour.
float cGra = cV.g * ( 0.8 + 0.5 * nC ) + 0.28 * ( nM - 0.5 ) + 0.18 * ( cG - 0.5 );
float cGras = smoothstep( 0.6, 0.92, cGra ) * smoothstep( 0.05, 0.3, cV.g ) * usFace, cHalo = smoothstep( 0.12, 0.62, cGra ) * smoothstep( 0.02, 0.25, cV.g ) * ( 1.0 - cGras ) * usFace;
diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.075, 0.066, 0.055 ) * usTon, 0.55 * cHalo );
diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.03, 0.022, 0.014 ), 0.7 * cGras );
usRug = mix( mix( usRug, 0.85, 0.6 * cHalo ), 0.3, cGras ); usCC *= 1.0 - max( cGras, 0.7 * cHalo );
if ( usMet >= 0.0 ) usMet *= 1.0 - cGras;
// Glissières du mât : film de graisse doré, en longues traînées.
if ( uCaoGenre > 3.5 ) {
  float cFi = smoothstep( 0.3, 0.75, texture2D( uSurfTex, vec2( ( sP.x + sP.z ) * 9.0, sP.y * 0.5 ) + 0.3 ).b * 0.7 + 0.45 * nM );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.2, 0.15, 0.085 ), 0.55 * cFi ); usRug = mix( usRug, 0.34, cFi );
}
// Tresse d'acier des flexibles d'air : fils croisés de 4 mm, noircis entre les brins (visible de près seulement).
if ( uCaoGenre > 1.5 && uCaoGenre < 2.5 ) {
  vec2 t = usQ * 900.0; float f = 1.0 - smoothstep( 0.0009, 0.0026, cPx );
  float br = sin( t.x + 0.7 * t.y ) * sin( t.x - 0.7 * t.y );
  diffuseColor.rgb *= 1.0 + f * 0.42 * br - 0.12; usRug = clamp( usRug * ( 1.0 - 0.25 * f * br ), 0.2, 0.9 );
}
// Chenille : boue sèche tassée dans les creux, crampons et arêtes blanchis par le roc, brun de l'acier entre les deux.
if ( cChaine > 0.5 ) {
  float cCr = smoothstep( 0.002, 0.016, dBord ) * smoothstep( 0.34, 0.78, nM * 0.5 + nL * 0.25 + 0.18 * cG + 0.12 * cH );
  diffuseColor.rgb = diffuseColor.rgb * mix( vec3( 0.8, 0.7, 0.6 ), vec3( 1.12, 0.98, 0.86 ), cG );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.17, 0.153, 0.126 ) * ( 0.7 + 0.55 * cH ) * usTon, 0.62 * cCr );
  usRug = mix( 0.72, 0.96, cCr ); usBosse = max( usBosse, cCr );
  float cPol = ( 1.0 - smoothstep( 0.0, max( 0.0022 + 0.0045 * nC, 0.8 * cPx ), dBord ) ) * ( 0.35 + 0.65 * smoothstep( 0.35, 0.6, nM + 0.4 * ( cG - 0.5 ) ) ) * usFace;
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.46, 0.44, 0.41 ), 0.8 * cPol );
  usRug = mix( usRug, 0.3, cPol ); usMet = mix( 0.12, 0.95, cPol );
}
}
roughnessFactor = clamp( usRug, 0.04, 1.0 );`;

function habiller(m) {
  if (m.userData.caoFait || !m.userData.usee) return;
  const base = m.onBeforeCompile, cle = m.customProgramCacheKey(), genre = { value: m.userData.genre || 0 };
  m.onBeforeCompile = (sh, r) => {
    base(sh, r);
    Object.assign(sh.uniforms, U, { uCaoGenre: genre });
    sh.vertexShader = sh.vertexShader.replace('attribute vec4 aUsure;', VERT_PARS).replace('vUsure = aUsure;', VERT);
    sh.fragmentShader = sh.fragmentShader.replace('uniform vec4 uUsure;', FRAG_PARS).replace('roughnessFactor = clamp( usRug, 0.04, 1.0 );', FRAG);
  };
  m.customProgramCacheKey = () => `${cle}-cao`;
  m.userData.caoFait = true;
}
// Repère de la machine : relevé une fois par image sur la racine affichée (la saleté suit la machine, pas la caméra).
let image = -1;
function suivre(rendu) {
  if (rendu.info.render.frame === image) return;
  image = rendu.info.render.frame;
  let o = this; while (o.parent && !o.parent.isScene) o = o.parent;
  U.uCaoInv.value.copy(o.matrixWorld).invert();
}

const SOL = new THREE.Object3D();
// Voile général de poussière, par assemblage (par quarts) ; la saleté fine, elle, est placée par le shader ci-dessus.
const POUDRE = { toit: 0.5, plaque: 0.25, support: 0.25, mat: 0.36, reservoir: 0.25, panier: 0.25, panierC: 0.25, boyaux: 0.25 };
const GRAISSE = { mat: 0.4, plaque: 0.3, reservoir: 0.25 };
/**
 * Très gros maillage (compresseur numérisé, 635 000 triangles) : hauteur seulement. Un scan n'a pas d'arête franche, et la
 * recherche des arêtes y prenait à elle seule le tiers de la construction de la machine.
 */
function sansAretes(m) {
  const g = m.geometry, P = g.attributes.position;
  if (g.userData.usure || P.count < 9e5) return;
  const e = m.matrix.elements, us = new Uint16Array(P.count * 4).fill(65535), p = P.array;
  for (let i = 0; i < P.count; i++) us[4 * i + 3] = Math.min(65535, Math.max(0, ((e[1] * p[3 * i] + e[5] * p[3 * i + 1] + e[9] * p[3 * i + 2] + e[13] + 0.01) / 8) * 65535));
  g.setAttribute('aUsure', new THREE.BufferAttribute(us, 4, true));
  g.userData.usure = true;
}
/** Usure commune (machine neuve et un peu sale, chenilles en service), puis peau propre à ce modèle. */
export function salir(o, gid) {
  o.children.forEach((m) => m.isMesh && !m.isInstancedMesh && sansAretes(m));
  if (gid === 'chenille') { o.traverse((m) => { if (m.isMesh) m.userData.usureProfil = { graisse: 0.25, frotte: 1, neuve: m.material.userData?.genre === 3 }; }); usureCubex(o, { solY: -0.01, reference: SOL }); }
  else usureCubex(o, { solY: -0.01, reference: SOL, neuve: true, poussiere: POUDRE[gid], graisse: GRAISSE[gid] ?? 0.12 });
  if (typeof window === 'undefined') return;
  o.traverse((m) => { if (m.isMesh && m.material.userData?.usee) { habiller(m.material); m.onBeforeRender = suivre; } });
}
