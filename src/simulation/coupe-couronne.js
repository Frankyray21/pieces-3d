// Coupe du trou (coupe.js) : matières de la couronne imprégnée (impregnated bit), de l'alésoir (reaming shell), du
// boîtier d'arrache-carotte (core lifter case), de l'arrache-carotte (core lifter) et de l'arrêtoir (stop ring), sur les
// formes affinées de couronne-detail.js.
//
// creerCouronne(ctx) rend { detail(mat, role, base, part), dessiner(tex), maj(etat), liberer() } :
//  - detail(mat, role, base, part) : appelé pour chaque matière d'une pièce du catalogue dans la coupe (coupe.js enCoupe,
//    accroche A5), juste après matCatalogue et avant relief.preparer et lisereBouge ; le programme de la matière est
//    composé avec celui d'avant (clé complétée, jamais remplacée) ;
//  - dessiner(tex) : petite texture de bruit 64 × 64 (une seule fois, à la première ouverture de la coupe) ;
//  - maj(etat) : à chaque image (accroche A12) : éclairage du creux et lueur des diamants selon la vue (etat.bit).
//
// Matrice (couronne et plages de l'alésoir) : poudre de métal frittée, gris bronze ; diamants de synthèse dans toute son
// épaisseur (surface et tranche : quand la matrice s'use, d'autres apparaissent), cristaux à facettes qui renvoient la
// lumière à leur tour quand la couronne tourne, chacun avec sa queue de matrice derrière lui (à l'abri du diamant, côté
// opposé à la rotation) et un petit creux devant ; traces concentriques sur la face de coupe ; arêtes des passages d'eau
// adoucies (normale calculée d'après la forme) et fond des passages plus sombre.
// Acier : peinture seulement au dehors (usée aux bords et rayée), acier tourné au dedans et dans les filets ; joint net
// entre la matrice et l'acier.
// Les coordonnées de texture de ces pièces sont nulles : tout est calculé dans le repère de la pièce (il tourne avec
// elle), en mètres réels. Tailles et teintes : valeurs non validées, à l'œil (diamants de 0,45 à 0,75 mm).
import * as THREE from 'three';
import { PASSAGES, fendre } from './couronne-detail.js';
import { VERRE } from './coupe-tranches.js';

const ROLES = { couronne: 1, alesoir: 0, fixe: 2 };
const MATRICE = 'charcoal';
const PAS_GRAIN = 0.0002, N_BRUIT = 64; // m (vraie grandeur) : grain de la poudre frittée
// diamants : une case de 1,35 × 1,15 mm (le long de la rotation, en travers), remplie à 66 % ; rayon 0,14 à 0,37 mm,
// les gros plus rares
const CASE = [0.00135, 0.00115], REMPLI = 0.66, R_DIA = [0.00014, 0.00037];
const PAS_TRACES = 0.00042; // m : traces concentriques de la face
const SENS = -1; // sens où avance la matière autour de l'axe y de la pièce (rotation à droite, coupe.js : angle décroissant)

export function creerCouronne(ctx) {
  const uBruit = { value: null }; // texture de bruit, posée par dessiner (avant la compilation des pièces du catalogue)
  const uVue = { value: 0 }; // 1 : vue « Couronne » (creux éclairé, éclats des diamants)
  const uCotes = { value: new THREE.Vector4(0.0182, 0.02995, 0.07, 0) }; // rayon intérieur, rayon extérieur, haut du corps (m)
  const f = (v, n = 6) => v.toFixed(n);
  const { n: NP, demi: DP, haut: HP, matrice: HM, arrondi: AR } = PASSAGES;

  const DECL_V = /* glsl */`
varying vec3 vCourP;
varying vec3 vCourN;
varying mat3 vCourM;
varying vec3 vCourO;`;
  const DECL_F = /* glsl */`
uniform sampler2D uCourBruit;
uniform float uCourRole;
uniform float uCourPart;
uniform float uCourVue;
uniform vec4 uCourCotes;
varying vec3 vCourP;
varying vec3 vCourN;
varying mat3 vCourM;
varying vec3 vCourO;
// grain du catalogue (materials.js) : lu dans la vue de près seulement ; ailleurs, il ne change pas un pixel
#define SURF_LUE ( uCourVue > 0.0 )
vec3 courLueur = vec3( 0.0 );
vec4 courHasard( vec2 p ) {
  vec4 q = fract( vec4( p.xyx, p.y ) * vec4( 0.1031, 0.1030, 0.0973, 0.1099 ) + 0.37 );
  q += dot( q, q.wzxy + 33.33 );
  return fract( ( q.xxyz + q.yzzw ) * q.zywx );
}
// une case à diamant : q (m) depuis le milieu de la case, x dans le sens où avance la matière ; px : m par pixel.
// d : x couverture du diamant, y queue de matrice, z creux devant ; pente : inclinaison de la surface (x, y)
vec3 courDiamant( vec2 q, vec4 h, float px, float queue, out vec2 pente, out float teinte ) {
  float R = mix( ${f(R_DIA[0])}, ${f(R_DIA[1])}, h.z * h.z * 0.7 + 0.3 * h.z );
  vec2 place = vec2( ${f(CASE[0] / 2)}, ${f(CASE[1] / 2)} ) - R; // (jamais à cheval sur deux cases)
  vec2 d = q - vec2( mix( h.x * 2.0 - 1.0, 0.25 + 0.75 * h.x, queue ), h.y * 2.0 - 1.0 ) * max( place, 0.0 );
  float la = step( h.w, ${f(REMPLI, 2)} );
  float cotes = h.x > 0.62 ? 4.0 : 6.0, sec = 6.28318 / cotes, tour = h.y * 6.28318;
  float a = atan( d.y, d.x ) + tour, m = mod( a, sec ) - 0.5 * sec, l = length( d ), D = l * cos( m );
  float couv = la * ( 1.0 - smoothstep( R - 0.7 * px, R + 0.7 * px, D ) );
  float table = 1.0 - smoothstep( 0.5 * R - 0.5 * px, 0.5 * R + 0.5 * px, D );
  float af = a - m - tour; // milieu du côté : direction de sa facette
  vec2 pf = mix( vec2( cos( af ), sin( af ) ) * ( 0.62 + 0.5 * h.z ), ( h.zw - 0.5 ) * 0.7, table );
  float derr = max( -d.x, 0.0 ), lq = 3.4 * R, larg = R * mix( 0.95, 0.35, min( derr / lq, 1.0 ) );
  float bosse = la * queue * step( 0.0, -d.x ) * smoothstep( 0.0, 0.00012, q.x + ${f(CASE[0] / 2)} ) * ( 1.0 - smoothstep( 0.55, 1.0, derr / lq ) ) * exp( -d.y * d.y / ( larg * larg ) );
  float creux = la * queue * smoothstep( 2.1 * R, 1.1 * R, l ) * smoothstep( 0.0, 0.8 * R, d.x );
  pente = mix( vec2( 0.0, bosse * d.y / larg * 1.5 ), pf, couv );
  teinte = fract( h.x * 7.13 + h.w * 3.7 );
  return vec3( couv, bosse * ( 1.0 - couv ), creux * ( 1.0 - couv ) );
}
// lueur d'une facette (n) vue de v : trois lampes, étroites : la facette s'allume d'un coup quand elle est bien tournée
float courEclat( vec3 n, vec3 v ) {
  vec3 e = vec3( max( dot( n, normalize( v + vec3( -0.42, 0.78, 0.46 ) ) ), 0.0 ), max( dot( n, normalize( v + vec3( 0.66, 0.3, 0.69 ) ) ), 0.0 ), max( dot( n, normalize( v + vec3( 0.1, -0.62, 0.78 ) ) ), 0.0 ) );
  return dot( pow( e, vec3( 260.0 ) ), vec3( 1.0, 0.9, 0.7 ) );
}
vec3 courCristal( float t ) { return mix( vec3( 0.23, 0.215, 0.15 ), vec3( 0.80, 0.76, 0.56 ), t * t * t ); } // synthèse : translucides, gris jaune ; quelques-uns clairs`;
  const CORPS_V = /* glsl */`
  vCourP = position;
  vCourN = normal;
  vCourM = normalMatrix;
  vCourO = ( inverse( modelViewMatrix ) * vec4( 0.0, 0.0, 0.0, 1.0 ) ).xyz; // caméra, dans le repère de la pièce`;
  // point du plan de coupe vu à travers ce pixel (repère de la pièce) : rayon caméra → fond, arrêté au premier plan
  const TRANCHE_P = /* glsl */`
    vec3 tP = vCourP;
    #if NUM_CLIPPING_PLANES > 0
      { vec4 pl = clippingPlanes[ 0 ]; float den = dot( vClipPosition, pl.xyz ); float k = abs( den ) > 1e-6 ? clamp( pl.w / den, 0.0, 1.0 ) : 1.0; tP = mix( vCourO, vCourP, k ); }
    #endif`;
  const BRUIT_F = /* glsl */`
    vec3 cP = vCourP, cN = normalize( vCourN );
    float cR = max( length( cP.xz ), 1e-5 );
    vec3 cEr = vec3( cP.x, 0.0, cP.z ) / cR, cEt = vec3( cEr.z, 0.0, -cEr.x ); // rayon, sens de l'angle croissant
    float cAng = atan( cP.x, cP.z );
    vec3 cDx = fwidth( cP );
    float cPx = max( length( cDx ) * 0.6, 1e-7 ); // m par pixel
`;
  // grain (cB) et larges nuages (cG), en trois plans ; un plan qui compte pour moins de 2 % n'est pas lu (coordonnées
  // calculées hors des tests : la finesse lue reste juste au bord)
  const GRAIN_F = /* glsl */`
    vec4 cB = vec4( 0.0 ), cG = vec4( 0.0 );
    vec3 cW = pow( abs( cN ), vec3( 4.0 ) ); cW /= cW.x + cW.y + cW.z + 1e-5;
    vec3 cPb = cP * ${f(1 / (PAS_GRAIN * N_BRUIT), 2)}, cPg = cP * 11.0;
    if ( cW.x > 0.02 ) { cB += cW.x * texture2D( uCourBruit, cPb.zy ); cG += cW.x * texture2D( uCourBruit, cPg.zy ); }
    if ( cW.y > 0.02 ) { cB += cW.y * texture2D( uCourBruit, cPb.xz ); cG += cW.y * texture2D( uCourBruit, cPg.xz ); }
    if ( cW.z > 0.02 ) { cB += cW.z * texture2D( uCourBruit, cPb.xy ); cG += cW.z * texture2D( uCourBruit, cPg.xy ); }`;

  // ---- matrice diamantée (couronne : uCourRole 1 ; plages de l'alésoir : 0)
  const MATRICE_F = /* glsl */`
  if ( gl_FrontFacing ) {${BRUIT_F}${GRAIN_F}
    float cRI = uCourCotes.x, cRE = uCourCotes.y, cRm = 0.5 * ( cRI + cRE ), cHw = 0.5 * ( cRE - cRI );
    vec3 nB = cN;
    float cPasse = 0.0, cFace = 0.0, cFond = 0.0, cS = 0.0, cRg = cR, cMur = 0.0;
    vec3 cTb = vec3( 0.0, 1.0, 0.0 ); // en travers, le long du profil
    if ( uCourRole > 0.5 ) {
      // passage le plus proche : c (m) de part et d'autre de son milieu ; e : distance à ses parois (fond arrondi)
      float pas = ${f(2 * Math.PI / NP)}, a = cAng - pas * floor( cAng / pas + 0.5 ), c = cR * sin( a ), a0 = cAng - a;
      float w0 = ${f(DP)} * cRm, yC = ${f(HP)} - w0, haut = max( cP.y - yC, 0.0 );
      float dl = length( vec2( c, haut ) ), e = dl - w0;
      vec3 et0 = vec3( cos( a0 ), 0.0, -sin( a0 ) );
      vec3 nS = -normalize( et0 * c + vec3( 0.0, haut, 0.0 ) + 1e-9 );
      // anneau à arêtes rondes (r, y)
      vec2 q = vec2( abs( cR - cRm ) - ( cHw - ${f(AR)} ), ${f(AR)} - cP.y ), qp = max( q, vec2( 0.0 ) );
      float dA = length( qp ) + min( max( q.x, q.y ), 0.0 ) - ${f(AR)};
      cMur = 1.0 - smoothstep( 0.00002, 0.00006, abs( e ) ); // paroi d'un passage
      cMur *= step( dA, -0.00004 );
      // arêtes adoucies (0,7 mm) : la normale tourne vers l'autre face
      const float B = 0.0007;
      if ( cMur > 0.5 ) {
        vec3 nA = q.x > 0.0 && q.y > 0.0 ? normalize( vec3( cEr * sign( cR - cRm ) * qp.x + vec3( 0.0, -qp.y, 0.0 ) ) ) : q.x > q.y ? cEr * sign( cR - cRm ) : vec3( 0.0, -1.0, 0.0 );
        float k = 1.0 - clamp( -dA / B, 0.0, 1.0 );
        nB = normalize( cN + nA * k * k * 1.0 );
        cPasse = 1.0;
        cFond = smoothstep( 0.001, ${f(HP)}, cP.y ) * ( 0.55 + 0.45 * smoothstep( 0.0, 0.004, min( cR - cRI, cRE - cR ) ) );
      } else {
        float k = 1.0 - clamp( e / B, 0.0, 1.0 );
        nB = normalize( cN + nS * k * k );
        cFace = smoothstep( 0.6, 0.95, -cN.y ) ;
      }
      // place le long du profil (m) : 0 au milieu de la face
      float sg = sign( cR - cRm ), plat = cHw - ${f(AR)};
      cS = q.x < 0.0 ? cR - cRm : q.y > 0.0 ? sg * ( plat + ${f(AR)} * atan( qp.x, qp.y ) ) : sg * ( plat + ${f(AR * Math.PI / 2)} + cP.y - ${f(AR)} );
      cTb = normalize( cross( cN, cEt ) ); cTb *= sign( dot( cTb, cEr * sg * max( qp.y, 1e-4 ) * ( q.x < 0.0 ? 0.0 : 1.0 ) + ( q.x < 0.0 ? cEr : vec3( 0.0, sg, 0.0 ) ) ) + 1e-6 );
      cRg = q.x < 0.0 ? cRm + ( floor( cS / ${f(CASE[1])} ) + 0.5 ) * ${f(CASE[1])} : sg > 0.0 ? cRE - 0.0006 : cRI + 0.0006;
    } else {
      cS = cP.y; cRg = cRE;
    }
    // grain de la poudre frittée, et larges nuages
    vec3 cMat = mix( vec3( 0.106, 0.108, 0.109 ), vec3( 0.085, 0.087, 0.088 ), cPasse );
    if ( uCourRole < 0.5 ) cMat = vec3( 0.070, 0.070, 0.071 );
    cMat *= 1.0 + 0.55 * ( cB.r - 0.5 ) * ( 1.0 - smoothstep( 0.00012, 0.0004, cPx ) ) + 0.30 * ( cG.r - 0.5 );
    float cRug = 0.56 + 0.3 * ( cB.g - 0.5 ) + 0.1 * cPasse;
    float cMet = 0.55;
    // traces concentriques de la face (et des arrondis) : fines, irrégulières, effacées sous le pixel
    float cT = ( cS + 0.00010 * ( cG.b - 0.5 ) ) / ${f(PAS_TRACES)}, cFl = floor( cT );
    float cTr = ( courHasard( vec2( cFl, 3.0 ) ).x - 0.5 ) * smoothstep( 0.0, 0.25, 0.5 - abs( fract( cT ) - 0.5 ) );
    float cUse = uCourRole > 0.5 ? smoothstep( 0.25, 0.8, -cN.y ) * ( 1.0 - cPasse ) : 0.35;
    float cVu = 1.0 - smoothstep( 0.3, 0.8, cPx / ${f(PAS_TRACES)} );
    cMat *= 1.0 + cUse * ( 0.22 + 0.55 * cTr * cVu );
    cRug -= cUse * ( 0.10 + 0.14 * cTr * cVu );
    nB = normalize( nB + cTb * cUse * cTr * cVu * 0.22 );
    // diamants
    vec2 q2; vec2 cel; float queue = 1.0; vec3 tA = cEt * ${f(SENS, 1)};
    if ( cPasse > 0.5 ) { q2 = vec2( cP.y, cR ) / vec2( ${f(CASE[0] * 0.7)}, ${f(CASE[1])} ); cel = floor( q2 ); q2 = ( q2 - cel - 0.5 ) * vec2( ${f(CASE[0] * 0.7)}, ${f(CASE[1])} ); cel += vec2( 91.0, 7.0 + 13.0 * floor( cAng * 5.1 ) ); queue = 0.0; tA = vec3( 0.0, 1.0, 0.0 ); cTb = cEr; }
    else {
      float rang = floor( cS / ${f(CASE[1])} ), nb = floor( 6.28318 * cRg / ${f(CASE[0])} );
      float u = ( cAng * ${f(SENS, 1)} / 6.28318 + 0.5 ) * nb + fract( rang * 0.618 );
      cel = vec2( floor( u ), rang );
      q2 = vec2( ( u - cel.x - 0.5 ) * 6.28318 * cR / nb, ( cS / ${f(CASE[1])} - rang - 0.5 ) * ${f(CASE[1])} );
      queue = uCourRole > 0.5 ? clamp( 0.35 + 0.65 * cUse, 0.0, 1.0 ) : 0.6;
    }
    vec2 cPe; float cTe;
    vec3 cD = courDiamant( q2, courHasard( cel + 17.0 ), cPx, queue, cPe, cTe );
    float cLoin = 1.0 - smoothstep( 0.00028, 0.0007, cPx ); // trop petits à l'écran : fondus dans la teinte
    vec3 cNd = normalize( nB + ( tA * cPe.x + cTb * cPe.y ) * cLoin );
    cMat *= 1.0 + cLoin * ( 0.30 * cD.y - 0.45 * cD.z );
    cRug = mix( cRug, cRug - 0.08, cD.y );
    cMat = mix( cMat, courCristal( cTe ), cD.x * mix( 0.10, 0.90, cLoin ) * ( 1.0 - 0.45 * cPasse ) * ( uCourRole < 0.5 ? 0.6 : 1.0 ) );
    cRug = mix( cRug, 0.09, cD.x * cLoin );
    cMet = mix( cMet, 0.12, cD.x * cLoin );
    nB = cNd;
    // creux des passages d'eau, plus sombre vers le fond
    cMat *= 1.0 - 0.45 * cFond;
    // joint net avec l'acier : filet de liant cuivré au haut de la matrice
    if ( uCourRole > 0.5 ) { float j = smoothstep( ${f(HM - 0.0007)}, ${f(HM - 0.0005)}, cP.y ); cMat = mix( cMat, vec3( 0.42, 0.25, 0.13 ), j * 0.8 ); cMet = mix( cMet, 0.85, j ); cRug = mix( cRug, 0.36, j ); }
    diffuseColor.rgb = cMat;
    roughnessFactor = clamp( cRug, 0.06, 1.0 );
    metalnessFactor = cMet;
    normal = normalize( vCourM * nB ) * faceDirection;
    vec3 cV = normalize( vViewPosition );
    courLueur = vec3( 1.0, 0.95, 0.78 ) * courEclat( normal, cV ) * cD.x * cLoin * ( 1.0 - 0.7 * cPasse ) * ( 0.5 + 1.6 * uCourVue ) + cMat * 0.10 * uCourVue;
  }`;
  // tranche de la matrice : des diamants dans toute l'épaisseur (diamant neuf sous la surface usée)
  const MATRICE_T = /* glsl */`
  if ( !gl_FrontFacing && uVerre > 0.5 ) {${TRANCHE_P}
    float tR = length( tP.xz ) * sign( tP.x + 1e-6 ), px = max( length( fwidth( vec2( tR, tP.y ) ) ) * 0.6, 1e-7 );
    vec2 g = vec2( tP.y, tR + 0.0004 * floor( mod( tP.y / ${f(CASE[0])}, 3.0 ) ) ) / vec2( ${f(CASE[0])}, ${f(CASE[1])} ), cel = floor( g );
    vec4 h = courHasard( cel + vec2( 41.0, 300.0 ) );
    vec2 pe; float te;
    vec3 d = courDiamant( ( g - cel - 0.5 ) * vec2( ${f(CASE[0])}, ${f(CASE[1])} ), h, px, 0.0, pe, te );
    float loin = 1.0 - smoothstep( 0.00028, 0.0008, px );
    float gr = texture2D( uCourBruit, vec2( tP.y, tR ) * ${f(1 / (PAS_GRAIN * N_BRUIT), 2)} ).r - 0.5;
    diffuseColor.rgb = vec3( 0.185, 0.178, 0.170 ) * ( 1.0 + 0.5 * gr * loin );
    roughnessFactor = 0.5; metalnessFactor = 0.45;
    diffuseColor.rgb = mix( diffuseColor.rgb, courCristal( te ) * 1.15, d.x * mix( 0.15, 0.95, loin ) );
    roughnessFactor = mix( roughnessFactor, 0.12, d.x * loin ); metalnessFactor = mix( metalnessFactor, 0.1, d.x );
    vec3 nT = normalize( normal + ( vCourM * vec3( 0.0, pe.x, 0.0 ) * 0.14 + vec3( pe.y, 0.0, 0.0 ) ) * d.x * loin * 0.8 );
    courLueur = vec3( 1.0, 0.95, 0.78 ) * courEclat( nT, normalize( vViewPosition ) ) * d.x * loin * 1.4;
    normal = mix( normal, nT, 0.6 );
  }`;

  // ---- acier : corps de la couronne (peint au dehors), fût de l'alésoir, boîtier, arrache-carotte, arrêtoir
  const ACIER_F = /* glsl */`
  if ( gl_FrontFacing ) {${BRUIT_F}
    float dedans = smoothstep( -0.15, -0.45, dot( cN, cEr ) ); // face tournée vers l'axe
    // traits d'outil : fines rainures de tour, le long de l'axe
    float cT = cP.y / 0.00034, cFl = floor( cT ), cTr = ( courHasard( vec2( cFl, 5.0 ) ).x - 0.5 ) * ( 1.0 - smoothstep( 0.3, 0.9, cPx / 0.00034 ) );
    float tour = cTr * ( 1.0 - abs( cN.y ) );
    vec3 acier = vec3( 0.50, 0.505, 0.51 );
    if ( uCourPart < 0.5 && uCourRole > 0.5 && uCourRole < 1.5 ) {
      // corps de la couronne : peinture au dehors seulement ; acier tourné au dedans, dans le filet et au joint (seule
      // pièce d'acier qui se sert du grain : les six lectures étaient faites pour toutes)${GRAIN_F}
      float use = smoothstep( 0.0, 0.0016, cP.y - ${f(HM)} ) * smoothstep( 0.0, 0.0022, uCourCotes.z - 0.0042 - cP.y );
      float eraf = texture2D( uCourBruit, vec2( cAng * 0.159155, cP.y * 58.0 ) ).r; // rayures le long de la rotation
      float eclat = smoothstep( 0.30, 0.42, use * ( 0.62 + 0.9 * ( cG.r - 0.25 ) ) + 0.10 * ( cB.r - 0.5 ) );
      float ray = smoothstep( 0.70, 0.80, eraf ) * smoothstep( 0.42, 0.62, cG.b );
      float peint = ( 1.0 - smoothstep( -0.05, 0.25, -dot( cN, cEr ) ) ) * step( 0.5, dot( cN, cEr ) + 0.35 ) * eclat * ( 1.0 - 0.85 * ray );
      diffuseColor.rgb = mix( acier * ( 1.0 + 0.45 * tour ), diffuseColor.rgb * ( 0.82 + 0.14 * ( cG.g - 0.5 ) ), peint );
      metalnessFactor = mix( 0.92, metalnessFactor, peint );
      roughnessFactor = mix( 0.36 + 0.2 * tour, roughnessFactor + 0.08, peint );
      #ifdef USE_CLEARCOAT
        courVernis = peint;
      #endif
    } else if ( uCourRole < 0.5 ) {
      // fût de l'alésoir : acier sombre, bagué par le tour et poli par la paroi
      float eraf = texture2D( uCourBruit, vec2( cAng * 0.159155, cP.y * 40.0 ) ).r;
      diffuseColor.rgb = mix( diffuseColor.rgb * 1.35, acier, dedans * 0.9 + ( 1.0 - dedans ) * 0.35 * smoothstep( 0.72, 0.9, eraf ) ) * ( 1.0 + 0.35 * tour );
      roughnessFactor = mix( 0.42, 0.34, dedans ) + 0.18 * tour; metalnessFactor = 0.9;
    } else if ( uCourPart < 0.5 ) { // boîtier d'arrache-carotte : cône de serrage poli
      diffuseColor.rgb = mix( vec3( 0.20, 0.225, 0.26 ), vec3( 0.42, 0.45, 0.49 ), dedans ) * ( 1.0 + 0.4 * tour );
      roughnessFactor = 0.33 + 0.2 * tour; metalnessFactor = 0.9;
    } else if ( uCourPart < 1.5 ) { // arrache-carotte : acier à ressort bruni ; dedans, stries qui mordent la carotte
      float strie = cP.y / 0.0011, st = abs( fract( strie ) - 0.5 ) * 2.0, vs = ( 1.0 - smoothstep( 0.25, 0.6, cPx / 0.0011 ) ) * dedans;
      diffuseColor.rgb = mix( vec3( 0.17, 0.175, 0.185 ) * ( 1.0 + 0.3 * tour ), vec3( 0.30, 0.28, 0.25 ), dedans * 0.8 ) * ( 1.0 - 0.45 * vs * smoothstep( 0.55, 1.0, st ) );
      normal = normalize( normal + vCourM * vec3( 0.0, 1.0, 0.0 ) * vs * ( fract( strie ) - 0.5 ) * 0.1 );
      roughnessFactor = 0.42 + 0.10 * tour; metalnessFactor = 0.85;
    } else { diffuseColor.rgb = vec3( 0.62, 0.62, 0.61 ) * ( 1.0 + 0.3 * tour ); roughnessFactor = 0.26; metalnessFactor = 0.95; }
    normal = normalize( normal + vCourM * vec3( 0.0, 1.0, 0.0 ) * tour * 0.012 );
    courLueur = diffuseColor.rgb * ( 0.05 + 0.13 * dedans ) * uCourVue;
  }`;
  // tranche des pièces d'acier : acier coupé net, une clarté par pièce (elles se détachent l'une de l'autre)
  const ACIER_T = /* glsl */`
  if ( !gl_FrontFacing && uVerre > 0.5 ) {${TRANCHE_P}
    vec3 t = uCourRole > 1.5 ? ( uCourPart < 0.5 ? vec3( 0.33, 0.375, 0.43 ) : uCourPart < 1.5 ? vec3( 0.55, 0.50, 0.43 ) : vec3( 0.80, 0.80, 0.78 ) ) : uCourRole > 0.5 ? vec3( 0.60, 0.585, 0.54 ) : vec3( 0.40, 0.41, 0.425 );
    float gr = texture2D( uCourBruit, vec2( tP.y * 160.0, tP.x * 9.0 ) ).r - 0.5;
    diffuseColor.rgb = mix( diffuseColor.rgb, t * ( 1.0 + 0.16 * gr ), 0.35 + 0.65 * uCourVue );
    metalnessFactor = mix( metalnessFactor, 0.35, uCourVue ); roughnessFactor = mix( roughnessFactor, 0.5, uCourVue );
    courLueur = t * 0.10 * uCourVue;
    #ifdef USE_CLEARCOAT
      courVernis = 0.0;
    #endif
  }`;

  /** Ajoute après le premier repère trouvé (texte du shader d'autres modules : on ne dépend d'aucun en particulier). */
  function apres(src, reperes, code) {
    for (const r of reperes) if (src.includes(r)) return src.replace(r, `${r}\n${code}`);
    return null;
  }

  // Arrache-carotte entier (vue « Transparence ») : sa paroi intérieure n'est pas une tranche. Tirée vers la caméra comme les autres
  // (TIRE_TRANCHE, coupe-tranches.js), elle passait de loin (téléphone) devant sa paroi mince : une tache claire en dents de peigne.
  const uTireBague = { value: 0 };
  function detail(mat, role, base, part = 0) {
    if (!(role in ROLES) || !mat.isMeshStandardMaterial) return;
    if (role === 'alesoir' && part > 0) return; // (stabilisateur : acier du catalogue)
    const matrice = base?.name === MATRICE;
    const avant = mat.onBeforeCompile, cle = mat.customProgramCacheKey;
    const propre = avant !== THREE.Material.prototype.onBeforeCompile;
    const valeurRole = ROLES[role], valeurPart = part || 0;
    mat.onBeforeCompile = function (sh, r) {
      if (propre) avant.call(this, sh, r);
      if (role === 'fixe' && part === 1 && sh.uniforms.uTire) sh.uniforms.uTire = uTireBague;
      const v = apres(sh.vertexShader, ['#include <common>'], DECL_V);
      const v2 = v && apres(v, ['#include <project_vertex>'], CORPS_V);
      const g = apres(sh.fragmentShader, ['#include <common>'], `${DECL_F}${matrice ? '' : '\nfloat courVernis = 1.0;'}`);
      let g2 = g && apres(g, ['#include <normal_fragment_maps>'], matrice ? MATRICE_F : ACIER_F);
      if (!v2 || !g2 || !g2.includes('#include <lights_physical_fragment>')) return; // repères absents : la pièce garde son aspect
      g2 = g2.replace('#include <lights_physical_fragment>', `${matrice ? MATRICE_T : ACIER_T}
  totalEmissiveRadiance += courLueur;
  #include <lights_physical_fragment>${matrice ? '' : `
  #ifdef USE_CLEARCOAT
    material.clearcoat *= courVernis;
  #endif`}`);
      sh.vertexShader = v2;
      sh.fragmentShader = g2;
      sh.uniforms.uCourBruit = uBruit;
      sh.uniforms.uCourVue = uVue;
      sh.uniforms.uCourCotes = uCotes;
      sh.uniforms.uCourRole = { value: valeurRole };
      sh.uniforms.uCourPart = { value: valeurPart };
    };
    const base0 = cle !== THREE.Material.prototype.customProgramCacheKey ? cle.call(mat) : '';
    mat.customProgramCacheKey = () => `${base0}|couronne-${matrice ? 'matrice' : 'acier'}`;
  }

  /** Cotes de la couronne (couronne-detail.js affinerBas : rayons, haut du corps), pour la matière. */
  let fentes = [], tourne = false;
  const OUVERTE = 1.02, REPOS = 0.985 / OUVERTE, lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k)); // (échelles de la bague : ECHELLES_ARRACHE, tete-carottier.js)
  function cotes(c) { if (c) { uCotes.value.set(c.rI, c.rE, c.bit1, 0); fentes = c.fentes; } }

  // bruit 64 × 64, raccordé aux bords : r grain doux (somme de deux octaves lissées), g rugosité, b phase des traces,
  // a diamants (bruit blanc) ; rgb sert aussi d'orientation des facettes (valeurs non validées)
  function dessiner() {
    if (uBruit.value) return;
    const n = N_BRUIT, hasard = ctx.alea(21);
    const blanc = () => Float32Array.from({ length: n * n }, () => hasard());
    const lisse = (a, rayon) => {
      const out = new Float32Array(n * n);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        let s = 0, w = 0;
        for (let dy = -rayon; dy <= rayon; dy++) for (let dx = -rayon; dx <= rayon; dx++) {
          const p = Math.exp(-(dx * dx + dy * dy) / (rayon * rayon + 0.5));
          s += p * a[((y + dy + n) % n) * n + ((x + dx + n) % n)]; w += p;
        }
        out[y * n + x] = s / w;
      }
      return out;
    };
    const etale = (a) => { // remis sur 0 à 1 autour de 0,5
      let m = 0, e = 0;
      for (const v of a) m += v;
      m /= a.length;
      for (const v of a) e = Math.max(e, Math.abs(v - m));
      return a.map((v) => 0.5 + (0.5 * (v - m)) / (e || 1));
    };
    const r1 = etale(lisse(blanc(), 1)), r2 = etale(lisse(blanc(), 3)), g = etale(lisse(blanc(), 1)), b = etale(lisse(blanc(), 2)), a = blanc();
    const data = new Uint8Array(n * n * 4);
    for (let i = 0; i < n * n; i++) {
      data[4 * i] = Math.round(255 * (0.65 * r1[i] + 0.35 * r2[i]));
      data[4 * i + 1] = Math.round(255 * g[i]);
      data[4 * i + 2] = Math.round(255 * b[i]);
      data[4 * i + 3] = Math.round(255 * a[i]);
    }
    const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.colorSpace = THREE.NoColorSpace;
    t.needsUpdate = true;
    uBruit.value = t;
  }

  /** etat.bit : vue de la couronne (0 à 1) ; etat.fente : fente de l'arrache-carotte côté gardé. */
  function maj(etat) {
    uVue.value = Math.max(etat.bit || 0, etat.basPres || 0); // (bas du carottier vu de près : même finesse)
    uTireBague.value = VERRE.value > 0.5 ? 0 : 0.0005;
    // fente de l'arrache-carotte tournée vers l'œil : devant quand il est entier, au fond quand il est ouvert
    if (tourne !== !!etat.fente) { tourne = !!etat.fente; for (const m of fentes) m.rotateY(Math.PI); } // (demi-tour autour de l'axe de la pièce)
    // bague fendue : sans carotte, elle est au repos, un peu refermée ; la carotte qui la traverse l'écarte, elle glisse autour ;
    // puis elle serre (etat.prise, coupe-prise.js). Sa fente suit (tube plein : fentes[0] ; tube vide : fentes[1], sans carotte)
    for (let i = 0; i < fentes.length; i++) {
      const haut = etat.xBasCarotte - etat.lgCarotte; // (bout du haut de la carotte)
      const dedans = i || etat.vide ? 0 : lisse((-0.4 - haut) / 0.16), e = i ? REPOS : REPOS + (1 - REPOS) * Math.max(dedans, etat.prise?.serre ?? 0);
      if (fentes[i].scale.x !== e) fentes[i].scale.set(e, 1, e);
      fendre(fentes[i].geometry, e * (i ? OUVERTE : etat.prise?.echelle ?? OUVERTE));
    }
  }

  function liberer() {
    uBruit.value?.dispose();
    uBruit.value = null;
  }
  return { detail, cotes, dessiner, maj, liberer };
}
