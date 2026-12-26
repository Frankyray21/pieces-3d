// Patine : morceaux de shader ajoutés à la finition de materials.js (après son relief : sP, sW, sGrain, sDelta).
//   aPat  xyz : place au repos dans la machine (0 à 1 de l'enveloppe) : l'éclaté n'y change rien ;
//         w   : gras (0 à 15) + 16 × boue (0 à 15), en 1/255 ; pour un pneu, profondeur sous la bande de roulement (÷ 0,12 m) ;
//   uPatN : facultatif, (1, 1) sans réglage. x, nappes de poussière : 1 grandes plages et places essuyées, 0 voile égal qui ne
//         s'épaissit que dans les plis et aux pieds ; y, bas sali : 1 giclées et bord irrégulier, 0 dégradé de la seule hauteur ;
//   aPatA xyz : distance aux arêtes exposées (÷ 4 m) ; absent : (0, 0, 0), pas d'arête.
// Réglages : uPatA = type (0 peinture, 1 métal nu, 2 caoutchouc ou plastique, 3 pneu, 4 chenille, 5 chrome), poussière, bas
// sali, coulures ; uPatB = arêtes usées, rouille, lustre, ton des dépôts ;
// uPatC = voile des faces debout, huile des raccords, charge des dessus, frottements ;
// uPatD = peinture blanchie, acier rouillé mouillé, brillant inégal, arêtes éclaircies par le frottement ;
// uPatH = boue séchée des hauteurs (y de départ, y plein, force, x de départ). Couleurs linéaires.
// Réglages facultatifs, nuls par défaut : uPatE = poussière poussée aux rives (le plat reste à peu près propre), part des boulons
// repeints avec la tôle (teinte uPatF, par groupes voisins), croûte de roc broyé et gravillons sur les plats.
export const VERT_PARS = /* glsl */`#include <common>
attribute vec4 aPat;
attribute vec3 aPatA;
varying vec4 vPat;
varying vec3 vPatA;
varying vec3 vPatN;
uniform vec3 uPatMin;
uniform vec3 uPatTaille;`;
export const VERT = /* glsl */`#include <begin_vertex>
vPat = aPat;
vPatA = aPatA;
#ifdef USE_INSTANCING
  vPat.xyz = ( ( modelMatrix * ( instanceMatrix * vec4( position, 1.0 ) ) ).xyz - uPatMin ) / uPatTaille;
  vPatN = mat3( modelMatrix ) * ( mat3( instanceMatrix ) * objectNormal );
#else
  vPatN = mat3( modelMatrix ) * objectNormal;
#endif`;

export const FRAG_PARS = /* glsl */`#include <common>
varying vec4 vPat;
varying vec3 vPatA;
varying vec3 vPatN;
uniform vec3 uPatMin;
uniform vec3 uPatTaille;
uniform vec3 uPatVMin;
uniform vec3 uPatVInv;
uniform vec2 uPatN;
uniform vec4 uPatA;
uniform vec4 uPatB;
uniform vec4 uPatC;
uniform vec4 uPatD;
uniform vec4 uPatH;
uniform vec4 uPatE;
uniform vec3 uPatF;
uniform highp sampler3D uPatBruit;
uniform highp sampler3D uPatVol;
// Couche posée grain par grain : d = part couverte (0 à 1), g = bruit fin ; de loin (px), les grains se fondent en moyenne.
float patGrain( float d, float g, float flou ) { return d <= 0.0 ? 0.0 : smoothstep( 1.0 - d - flou, 1.0 - d + flou, g ); }
float patTache( float seuil, float flou, float v ) { return smoothstep( seuil - flou, seuil + flou, v ); }`;

export const FRAG = /* glsl */`
float paRug = roughnessFactor, paMet = 1.0, paCC = 1.0;
{
  vec3 P = uPatMin + vPat.xyz * uPatTaille, N = normalize( vPatN );
  float face = gl_FrontFacing ? 1.0 : 0.0;
  if ( face < 0.5 ) N = -N;
  float ty = uPatA.x, peint = 1.0 - step( 0.5, ty ), chrome = step( 4.5, ty ), chen = step( 3.5, ty ) * ( 1.0 - chrome ), pneu = step( 2.5, ty ) * ( 1.0 - step( 3.5, ty ) );
  float caou = step( 1.5, ty ) * ( 1.0 - step( 3.5, ty ) ), nu = 1.0 - peint - caou;
  float pack = floor( vPat.w * 255.0 + 0.5 ), boueM = floor( pack / 16.0 ) / 15.0, gras = ( pack - 16.0 * floor( pack / 16.0 ) ) / 15.0;
  if ( pneu > 0.5 ) { boueM = 0.0; gras = 0.0; }
  float haut = P.y;                                            // la machine est posée à y = 0
  float dessus = smoothstep( 0.45, 0.97, N.y ), dessous = smoothstep( 0.3, 0.9, - N.y ), vert = 1.0 - smoothstep( 0.35, 0.8, abs( N.y ) );
  // Bruit : cinq échelles, chacune dans un repère tourné autrement (aucune face ne longe la période) et sans commune mesure.
  vec3 Q = mat3( 0.36, 0.48, -0.8, -0.8, 0.6, 0.0, 0.48, 0.64, 0.6 ) * P, O = mat3( 0.7717, 0.6172, 0.1543, -0.1543, 0.4166, -0.8959, -0.6172, 0.6676, 0.4166 ) * P;
  vec4 a0 = texture( uPatBruit, Q * 0.37 + 0.13 ), a1 = texture( uPatBruit, O * 1.07 + 0.41 ), a2 = texture( uPatBruit, Q.zxy * 3.7 + 0.77 ), a3 = texture( uPatBruit, O.yzx * 11.3 + 0.29 ), a4 = texture( uPatBruit, Q.yxz * 27.0 + 0.53 );
  float nL = a0.r * 0.6 + a1.g * 0.4, nL2 = a0.g * 0.55 + a1.r * 0.45;    // plages de 0,3 à 1 m
  float nM = a1.b * 0.45 + a2.r * 0.55;                                    // 3 à 15 cm
  float nF = a2.a * 0.45 + a3.b * 0.55, nG = a3.a;                         // 2 mm à 1 cm
  // Encombrement devant la face (à 3 et 8 cm) : zéro au milieu d'une tôle, un au fond d'un pli.
  vec3 V = ( P - uPatVMin ) * uPatVInv;
  vec4 v1 = texture( uPatVol, V + N * uPatVInv * 0.036 ), v2 = texture( uPatVol, V + N * uPatVInv * 0.085 );
  float creux = clamp( smoothstep( 0.26, 0.62, v1.r ) * 0.75 + smoothstep( 0.04, 0.4, v2.r ) * 0.45, 0.0, 1.0 );
  // Voile égal : on lit au-dessus de la couche de cubes que la tôle occupe elle-même (sinon une tôle en pente se zèbre).
  vec3 uCube = 1.0 / vec3( textureSize( uPatVol, 0 ) );
  if ( uPatN.x < 0.999 ) creux = mix( smoothstep( 0.08, 0.42, texture( uPatVol, V + N * uCube * 2.6 ).r ), creux, uPatN.x );
  // Sur un plat, près de ce qui s'y dresse : amas du côté où le nettoyage et le vent poussent, large ici, mince ou absent là.
  float nP = a1.r * 0.5 + a2.g * 0.5, nQ = a0.b * 0.35 + a1.a * 0.3 + a1.b * 0.35;
  vec3 aval = vec3( 0.045, 0.0, 0.03 ) * uPatVInv;
  float cote = clamp( ( texture( uPatVol, V + N * uPatVInv * 0.036 - aval ).b - texture( uPatVol, V + N * uPatVInv * 0.036 + aval ).b ) * 2.2, -1.0, 1.0 );
  float pied = max( v1.b, v2.b * 0.9 ), part = clamp( smoothstep( 0.4, 0.62, nQ ) + 0.45 * cote, 0.0, 1.0 );
  pied = mix( uPatN.x < 0.999 ? 0.8 * smoothstep( 0.12, 1.0, texture( uPatVol, V + N * uCube * 1.75 ).b ) * ( 0.75 + 0.5 * nM ) : 0.0, part * smoothstep( 0.98 - 0.72 * part, 1.12 - 0.35 * part, pied + 0.55 * ( nP - 0.5 ) + 0.22 * ( nF - 0.5 ) ), uPatN.x );
  float px = max( length( dFdx( P ) ), length( dFdy( P ) ) ), flou = clamp( 0.09 + px * 55.0, 0.09, 0.5 );
  float g5 = texture( uPatBruit, O.zxy * 71.0 + 0.37 ).a;
  float gr = clamp( 0.5 + mix( 0.2 * ( nF - 0.5 ) + 0.3 * ( nG - 0.5 ) + 0.4 * ( a4.a - 0.5 ) + 0.42 * ( g5 - 0.5 ), 0.34 * ( nF - 0.5 ) + 0.42 * ( nG - 0.5 ) + 0.5 * ( a4.a - 0.5 ), patTache( 0.56, 0.12, nP ) ), 0.0, 1.0 );   // farine ici, grains de 1 à 5 mm là
  // Coulures : rares, d'un point du volume (boulon, raccord, rebord), le dessin de filets fins étirés vers le bas.
  float fil = texture( uPatBruit, vec3( P.x * 13.0, P.y * 0.5, P.z * 13.0 ) + 0.19 ).r * 0.65 + texture( uPatBruit, vec3( ( P.x + 0.7 * P.z ) * 31.0, P.y * 0.9, ( P.z - 0.7 * P.x ) * 31.0 ) ).g * 0.35;
  float coul = vert * uPatA.w * smoothstep( 0.1, 0.34, max( v1.g, v2.g * 0.8 ) * ( 0.25 + 1.3 * smoothstep( 0.36, 0.7, fil ) ) );
  float dA = vPatA.x + vPatA.y + vPatA.z > 0.0 ? min( min( vPatA.x, vPatA.y ), vPatA.z ) * 4.0 : 4.0;
  float ton = uPatB.w;
  vec3 cPoud = vec3( 0.215, 0.205, 0.178 ) * ton * ( 0.76 + 0.2 * nG + 0.2 * a4.a + 0.1 * nM ), cBoue = mix( vec3( 0.105, 0.1, 0.086 ), vec3( 0.165, 0.158, 0.138 ), patTache( 0.5, 0.14, nM * 0.6 + nL * 0.4 ) ) * ton;
  vec3 cCrasse = vec3( 0.026, 0.022, 0.018 );
  vec3 cRouille = mix( vec3( 0.032, 0.0135, 0.008 ), vec3( 0.12, 0.043, 0.018 ), clamp( nF * 0.9 + nG * 0.5 - 0.25, 0.0, 1.0 ) );
  vec3 col = diffuseColor.rgb;

  // 1. Matière de base : laque lustrée à peine inégale, métal un peu terni, gomme grisée.
  if ( peint > 0.5 ) {
    paRug = clamp( mix( paRug, mix( 0.5, 0.3, uPatB.z ), 0.85 ) * ( 0.94 + 0.12 * nL ), 0.05, 1.0 );
    float terni = ( 1.0 - uPatB.z ) * ( 0.75 + 0.5 * nL2 );   // peinture qui a servi : plus sourde, jamais plus pâle
    col *= ( 0.97 + 0.06 * nL2 ) * mix( vec3( 1.0 ), vec3( 0.6, 0.72, 0.74 ), clamp( terni + 0.07, 0.0, 1.0 ) );
    col = mix( col, vec3( dot( col, vec3( 0.3, 0.55, 0.15 ) ) ) + vec3( 0.012, 0.007, 0.005 ), 0.3 * clamp( terni, 0.0, 1.0 ) );
    paCC = uPatB.z;
    // Brillant à grande échelle : places essuyées, places mates d'une pellicule de poussière fine, passages gras.
    float bri = a0.r * 0.5 + a1.g * 0.35 + a2.b * 0.15, mat_ = patTache( 0.55, 0.13, bri + 0.12 * ( nF - 0.5 ) ), film_ = patTache( 0.62, 0.05, 0.14 * ( nF - 0.5 ) + a0.g * 0.45 + a1.b * 0.4 + a2.r * 0.15 );
    col = mix( col, col * 0.86 + vec3( 0.024, 0.0225, 0.019 ) * clamp( 0.3 + 6.0 * dot( col, vec3( 0.3, 0.55, 0.15 ) ), 0.0, 1.0 ), mat_ * uPatD.z * 0.8 ); paRug = mix( paRug, 0.62, mat_ * uPatD.z ); paCC *= 1.0 - 0.72 * mat_ * uPatD.z;
    col *= 1.0 - 0.17 * film_ * uPatD.z * ( 1.0 - smoothstep( 0.25, 0.5, col.g ) ); paRug = mix( paRug, 0.24, film_ * uPatD.z * 0.8 );
    // Frottement aux arêtes : la laque y pâlit, sans partir.
    float fro = uPatD.w * ( 1.0 - smoothstep( 0.0005, 0.0025 + 0.006 * nM + px, dA ) ) * smoothstep( 0.3, 0.62, nP ) * face;
    fro *= mix( clamp( 0.004 / max( px, 0.00001 ), 0.0, 1.0 ), 1.0, uPatN.x );   // idem : de loin, une maille ou un chant d'un pixel garde sa teinte
    col = mix( col, col * 1.35 + vec3( 0.045, 0.04, 0.036 ), fro * 0.55 ); paRug = mix( paRug, 0.5, fro );
    // Peinture blanchie : plages crayeuses au bord franc, parties des arêtes, et ce qu'elles ont laissé couler.
    if ( uPatD.x > 0.0 ) {
      float champ = nM * 0.5 + nF * 0.24 + nL * 0.26 + 0.2 * exp( - dA * 38.0 ) * step( dA, 3.9 );
      float bl = patTache( 0.8 - 0.24 * uPatD.x, 0.035, champ ) * face * ( 0.6 + 0.4 * nG );
      float cb = vert * uPatD.x * uPatD.x * patTache( 0.68 - 0.04 * uPatD.x, 0.06, fil * 0.62 + nL2 * 0.38 );
      col = mix( col, mix( col, vec3( 0.23, 0.2, 0.175 ) * ( 0.7 + 0.5 * nG ), 0.62 ), max( bl, cb * 0.7 ) ); paRug = mix( paRug, 0.8, max( bl, cb ) ); paCC *= 1.0 - max( bl, cb );
    }
  }
  // Acier rouillé et mouillé (tige de forage) : longues traînées inégales, brun orangé ou noir, sous un film d'eau.
  if ( uPatD.y > 0.0 ) {
    float t1 = texture( uPatBruit, vec3( P.x * 17.0, P.y * 0.55, P.z * 17.0 ) + 0.31 ).g, t2 = texture( uPatBruit, vec3( P.z * 47.0, P.y * 1.7, P.x * 47.0 ) + 0.67 ).a, t3 = texture( uPatBruit, vec3( P.x * 5.0, P.y * 1.3, P.z * 5.0 ) + 0.11 ).r;
    float t = t1 * 0.45 + t3 * 0.3 + t2 * 0.25;
    vec3 cT = mix( mix( vec3( 0.03, 0.0165, 0.01 ), vec3( 0.13, 0.058, 0.026 ), smoothstep( 0.32, 0.6, t ) ), vec3( 0.27, 0.15, 0.08 ), 0.8 * patTache( 0.64, 0.06, t1 * 0.35 + t2 * 0.45 + nM * 0.2 ) );
    cT *= 0.8 + 0.4 * nF;
    float sec = patTache( 0.56, 0.1, t3 * 0.6 + nM * 0.4 );   // là où l'eau n'a pas coulé : mat
    float ray = patTache( 0.68, 0.03, texture( uPatBruit, vec3( ( P.x + P.z ) * 71.0, P.y * 0.9, ( P.x - P.z ) * 71.0 ) + 0.5 ).a * 0.7 + t3 * 0.3 );
    col = mix( col, mix( cT, vec3( 0.34, 0.3, 0.26 ), 0.55 * ray ), uPatD.y ); paRug = mix( paRug, mix( 0.24 + 0.2 * t2, 0.62, sec ), uPatD.y ); paMet = mix( paMet, 0.45 + 0.5 * ray, uPatD.y );
  }
  float manie = 0.0;
  if ( nu > 0.5 && chrome < 0.5 ) {
    float t = uPatB.y;
    col *= mix( 1.0, 0.72 + 0.3 * nM, 0.35 + 0.65 * t );
    paRug = mix( paRug, paRug * 1.2 + 0.1 * nM, 0.5 );
    manie = patTache( 0.58, 0.05, nL2 * 0.7 + nM * 0.3 );   // raccords resserrés depuis peu : métal encore clair
    float use = ( 1.0 - uPatB.z ) * 2.4 * ( 1.0 - 0.8 * manie );   // en service : zinc et acier gris terne, brunis par endroits
    col *= mix( vec3( 1.0 ), mix( vec3( 0.5, 0.48, 0.45 ), vec3( 0.42, 0.33, 0.26 ), patTache( 0.52, 0.12, nM * 0.5 + nL * 0.5 ) ), clamp( use, 0.0, 1.0 ) );
    paRug = mix( paRug, max( paRug, 0.5 + 0.2 * nM ), clamp( use, 0.0, 1.0 ) );
    if ( uPatE.y > 0.0 ) {   // boulons peints avec la tôle, par groupes ; la clé en a remis quelques-uns à nu
      float pb = patTache( 0.9 - 0.72 * uPatE.y, 0.015, a1.r );
      col = mix( col, uPatF * ( 0.82 + 0.3 * nM ), pb ); paMet *= 1.0 - pb; paRug = mix( paRug, 0.5, pb ); manie *= 1.0 - pb;
    }
  }

  // 2. Rouille des peintures fatiguées et de l'acier nu : par grandes zones, piquée au bord, plus forte au creux et en bas.
  float bas = 1.0 - smoothstep( 0.0, 1.0, haut / ( 0.55 + 0.9 * nL ) );
  float champR = nL * 0.42 + nM * 0.33 + nF * 0.25 + 0.16 * creux + 0.1 * bas + 0.04 * ( nG - 0.5 );
  float rou = uPatB.y > 0.01 && chrome < 0.5 && caou < 0.5 ? patTache( 0.8 - 0.42 * uPatB.y, 0.05, champR ) * face : 0.0;
  col = mix( col, col * vec3( 0.62, 0.55, 0.5 ) + vec3( 0.006, 0.003, 0.002 ), rou > 0.0 ? 0.5 * patTache( 0.7 - 0.42 * uPatB.y, 0.08, champR ) : 0.0 );
  col = mix( col, cRouille, rou * 0.88 );
  paRug = mix( paRug, 0.9, rou ); paMet *= 1.0 - rou; paCC *= 1.0 - rou;

  // 3. Arêtes exposées : la peinture manque par bouts, larges d'un cheveu à un centimètre, puis plus rien sur un mètre.
  if ( uPatB.x > 0.01 && face > 0.5 && pneu < 0.5 ) {
    float zone = patTache( 0.6 - 0.2 * uPatB.x, 0.09, nL2 * 0.45 + nM * 0.55 );
    float larg = uPatB.x * zone * ( 0.0015 + 0.013 * nF * nF * ( 0.4 + 1.6 * a1.b * a1.b ) );
    float e = ( 1.0 - smoothstep( larg * 0.75 - 0.4 * px, larg + 0.0004 + 0.6 * px, dA + ( nG - 0.5 ) * 0.003 ) ) * step( 0.0005, larg );
    e *= mix( clamp( larg / max( 0.7 * px, 0.00001 ), 0.0, 1.0 ), 1.0, uPatN.x );   // voile égal : un éclat plus mince que le pixel pâlit, il ne fait pas un tiret sombre
    // Quelques coups en plein panneau, groupés, jamais semés partout.
    float coup = patTache( 0.79 - 0.05 * uPatB.x, 0.012, nF * 0.5 + a2.b * 0.28 + nL * 0.22 + 0.03 * ( nG - 0.5 ) ) * step( 0.5, nL ) * peint;
    float us = max( e, coup );
    if ( peint > 0.5 ) {
      vec3 mis = mix( vec3( 0.17, 0.16, 0.15 ) * ( 0.7 + 0.6 * nG ), cRouille * 1.15, patTache( 0.47, 0.1, nL * 0.5 + nM * 0.5 ) );
      col = mix( col, mis, us * 0.92 ); paRug = mix( paRug, 0.55, us ); paCC *= 1.0 - us;
    } else if ( nu > 0.5 && chrome < 0.5 ) {
      float poli = max( e, chen * ( 1.0 - smoothstep( 0.0, 0.004 + 0.012 * nF, dA ) ) );
      col = mix( col, vec3( 0.42, 0.41, 0.39 ), poli * 0.75 ); paRug = mix( paRug, 0.25, poli ); paMet = mix( paMet, 1.0, poli );
    }
  }

  // 3 bis. Frottements de manutention : faisceaux de rayures mates, par endroits seulement, peinture en place dessous.
  if ( uPatC.w > 0.01 && peint > 0.5 && face > 0.5 ) {
    float ou = patTache( 0.68 - 0.1 * uPatC.w - 0.12 * exp( - dA * 14.0 ) * step( dA, 3.9 ), 0.03, nL2 * 0.4 + a2.g * 0.6 );
    vec3 tr = vec3( dot( P, vec3( 0.55, 0.75, 0.37 ) ), dot( P, vec3( -0.8, 0.36, 0.48 ) ), dot( P, vec3( 0.23, -0.56, 0.8 ) ) );
    float raie = texture( uPatBruit, tr * vec3( 1.7, 26.0, 26.0 ) ).a * 0.62 + nF * 0.38;   // traits d'un demi à un millimètre
    float f = ou * patTache( 0.66, 0.045 + 0.3 * flou, raie ) * ( 1.0 - 0.5 * flou );
    col = mix( col, col * 0.72 + vec3( 0.045, 0.042, 0.038 ), f * 0.8 ); paRug = mix( paRug, 0.62, max( f, ou * 0.4 ) ); paCC *= 1.0 - 0.8 * max( f, ou * 0.3 );
  }

  // 4. Crasse tassée dans les plis et autour de ce qui dépasse (le nettoyage n'y va pas).
  float mainP = uPatA.y;
  float crasse = creux * creux * ( 0.5 + 0.5 * nM ) * ( 1.0 - chrome );
  float kCr = 0.85 * patGrain( clamp( crasse * ( 0.35 + 0.6 * mainP ), 0.0, 0.9 ), gr, flou + 0.3 );
  col = mix( col, mix( cCrasse, cBoue * 0.6, 0.35 + 0.4 * mainP ), kCr );
  paRug = mix( paRug, 0.85, kCr ); paCC *= 1.0 - kCr;

  // 4 bis. Huile autour des raccords : auréole sombre et luisante à bord net, qui retient un peu de poussière.
  float hu = max( v1.a, v2.a * 0.8 ) * uPatC.y, kH = 0.0;
  if ( hu > 0.02 ) {
    kH = patTache( 0.5, 0.07 + 0.2 * flou, hu + 0.55 * ( nM - 0.5 ) + 0.2 * ( nF - 0.5 ) ) * ( 1.0 - 0.6 * nu ) * ( 1.0 - chrome );
    col = mix( col, col * 0.22 + vec3( 0.007, 0.0055, 0.004 ), kH * 0.85 ); paRug = mix( paRug, 0.3 + 0.2 * nF, kH ); paCC *= 1.0 - 0.5 * kH;
  }

  // 5. Coulures sous les boulons, raccords et rebords : brunes, ou huileuses et luisantes par endroits.
  if ( coul > 0.0 ) {
    float k = coul * ( 1.0 - 0.7 * chrome ) * ( 1.0 - 0.6 * caou ), hui = patTache( 0.56, 0.06, nL2 );
    vec3 cC = mix( mix( vec3( 0.05, 0.036, 0.026 ), cRouille, 0.5 * patTache( 0.5, 0.1, nM ) ), vec3( 0.016, 0.012, 0.009 ), hui );
    col = mix( col, cC, clamp( k * 0.95, 0.0, 0.85 ) );
    paRug = mix( paRug, mix( 0.75, 0.28, hui ), clamp( k, 0.0, 1.0 ) ); paCC *= 1.0 - 0.8 * clamp( k, 0.0, 1.0 );
  }

  // 6. Gras des glissières et des pièces mobiles : film brun foncé qui luit, empâté au creux, cuttings collés par plaques.
  if ( gras > 0.0 ) {
    float g = gras * clamp( 0.25 + 1.1 * creux + 1.5 * ( nM * 0.6 + nL * 0.4 - 0.42 ), 0.0, 1.0 ) * ( 1.0 - 0.75 * chrome );
    float colle = patTache( 0.6, 0.06, nF * 0.55 + nM * 0.45 ) * g * mainP;
    col = mix( col, col * 0.16 + vec3( 0.013, 0.0095, 0.006 ), g * 0.9 );
    paRug = mix( paRug, 0.2 + 0.22 * nF, g ); paCC = mix( paCC, 0.8, g * peint );
    col = mix( col, cBoue * 0.55, colle * 0.6 ); paRug = mix( paRug, 0.8, colle );
  }

  // 7. Poussière minérale, grain par grain : sur les dessus, serrée au pied des pièces, autour des boulons et contre les
  // bords, claire au milieu où l'on passe la main ou la botte ; quelques places essuyées à bord net. Les tôles debout restent
  // franches. Sous une couche mince la peinture fonce avant de pâlir (sinon le rouge tournait au rose).
  float bord = dA < 3.9 ? exp( - dA * 22.0 ) : 0.0;
  float bal = texture( uPatBruit, vec3( dot( P.xz, vec2( 0.94, 0.34 ) ) * 0.9, P.y * 0.4, dot( P.xz, vec2( -0.34, 0.94 ) ) * 3.7 ) + 0.6 ).g;   // passages de botte et de main, allongés
<<<<<<< /tmp/o
  float essuye = patTache( 0.64, 0.05 + 0.1 * flou, bal * 0.3 + nL2 * 0.7 + 0.14 * ( nF - 0.5 ) ) * ( 1.0 - 0.8 * smoothstep( 0.2, 0.6, pied ) );
  float nappe = patTache( 0.52, 0.17, nL * 0.34 + nL2 * 0.28 + nP * 0.26 + nM * 0.12 + 0.3 * ( nF - 0.5 ) + 0.14 * ( nG - 0.5 ) ), epais = smoothstep( 1.0, 1.3, uPatC.z );   // voile en grandes plages, presque rien entre elles
  float dPlat = ( mix( 0.17 + 0.25 * nappe, 0.34 + 0.16 * nappe, epais ) + 0.5 * pied + 0.34 * creux + 0.2 * bord * nP + 0.12 * ( nM - 0.5 ) ) * ( 1.0 - ( 0.75 - 0.5 * epais ) * essuye );
  if ( uPatE.x > 0.0 ) {   // la botte et le vent la poussent aux rives, aux boulons et aux joints : large ici, mince là
    float lg = 0.3 + 1.1 * smoothstep( 0.3, 0.72, nQ ), rv = dA < 3.9 ? exp( - dA * ( 15.0 / lg ) ) : 0.0;
    float dR = 0.12 + 0.05 * ( nF - 0.5 ) + 0.62 * rv * smoothstep( 0.16, 0.6, nP * 0.6 + nM * 0.4 + 0.3 * rv ) + 0.62 * pied + 0.34 * creux;
    dPlat = mix( dPlat, dR, uPatE.x );
  }
  float nette = 0.0, amas = 0.0;
  if ( uPatE.z > 0.0 ) {   // la croûte cache la tôle ; elle s'amoncelle aux bords et aux pieds, et s'en va par plages là où l'on s'appuie
    amas = clamp( nM * 0.22 + a2.a * 0.34 + nF * 0.44 + 0.2 * bord + 0.25 * pied - 0.04, 0.0, 1.0 );
    nette = patTache( 0.66, 0.06, bal * 0.42 + nL2 * 0.36 + nF * 0.22 ) * ( 1.0 - 0.8 * smoothstep( 0.15, 0.5, pied ) );
    dPlat = mix( dPlat, 0.7 + 0.4 * ( amas - 0.45 ) - 0.42 * nette, uPatE.z );
  }
=======
  float essuye = uPatN.x * patTache( 0.64, 0.05 + 0.1 * flou, bal * 0.3 + nL2 * 0.7 + 0.14 * ( nF - 0.5 ) ) * ( 1.0 - 0.8 * smoothstep( 0.2, 0.6, pied ) );
  float nappe = mix( 0.5 + 0.15 * ( nL - 0.5 ), patTache( 0.52, 0.17, nL * 0.34 + nL2 * 0.28 + nP * 0.26 + nM * 0.12 + 0.3 * ( nF - 0.5 ) + 0.14 * ( nG - 0.5 ) ), uPatN.x ), epais = smoothstep( 1.0, 1.3, uPatC.z );   // voile en grandes plages, presque rien entre elles
  float dPlat = ( mix( 0.17 + 0.25 * nappe, 0.34 + 0.16 * nappe, epais ) + 0.5 * pied + 0.34 * creux + 0.2 * bord * nP + mix( 0.04, 0.12, uPatN.x ) * ( nM - 0.5 ) ) * ( 1.0 - ( 0.75 - 0.5 * epais ) * essuye );
>>>>>>> /tmp/t
  float dDebout = ( uPatC.x + 0.22 * creux * creux + 0.12 * ( nM - 0.5 ) * step( 0.01, uPatC.x ) ) * ( peint > 0.5 ? 1.0 : 1.7 ) * ( 0.35 + 1.1 * nappe ) + 0.3 * smoothstep( 0.12, 0.6, N.y ) * ( 0.3 + 0.9 * nappe );
  float dens = mainP * mix( dDebout * ( 1.0 - dessous ), dPlat * uPatC.z, dessus );
  dens *= ( 1.0 - 0.65 * chrome ) * ( 1.0 - 0.5 * gras ) * ( 1.0 - 0.75 * kH ) * ( 1.0 - 0.6 * manie );
  float depot = patGrain( clamp( dens, 0.0, 0.96 ), gr, flou + 0.06 ), film = max( depot * ( 0.3 + 0.62 * smoothstep( 0.18, 0.62, dens ) ), 0.5 * smoothstep( 0.02, 0.85, dens ) );   // fleur de poussière, puis grains
  col *= 1.0 - 0.22 * smoothstep( 0.0, 0.4, dens ) * ( 1.0 - 0.5 * caou );
  col = mix( col, cPoud, film );
  // croûte épaisse : grumeaux clairs et petits cratères sombres, de quelques millimètres
  float croute = dessus * smoothstep( 0.4, 0.75, dens ) * ( 1.0 - 0.8 * flou ), gros = patTache( 0.5, 0.14, nP * 0.6 + nM * 0.4 );
  col *= 1.0 + croute * ( mix( 0.6, 1.25, gros ) * ( 0.5 * ( a4.a - 0.5 ) + 0.55 * ( nG - 0.5 ) + 0.35 * ( nF - 0.5 ) ) + 0.3 * ( nQ - 0.5 ) - 0.5 * patTache( 0.71 - 0.16 * ( gros - 0.3 ), 0.05, nG * 0.5 + a4.a * 0.3 + nF * 0.2 ) );
  sDelta *= 1.0 + 5.0 * croute * gros;
  if ( uPatE.z > 0.0 ) {   // gravillons de 5 à 20 mm, gris clair ou sombres, semés en traînées ; creux plus foncés entre les amas
    float k = dessus * uPatE.z * ( 1.0 - 0.75 * nette ), semis = smoothstep( 0.38, 0.62, nP * 0.55 + nL2 * 0.45 + 0.18 * bord );
    float g1 = texture( uPatBruit, O.yzx * 5.9 + 0.71 ).b * 0.4 + texture( uPatBruit, Q.zxy * 8.3 + 0.23 ).a * 0.6, g2 = texture( uPatBruit, Q.yxz * 6.7 + 0.37 ).a;
    col *= mix( 1.0, ( 0.8 + 0.46 * smoothstep( 0.28, 0.66, amas ) ) * ( 0.94 + 0.14 * nL2 ), k );
    float cl = patTache( 0.67 - 0.1 * semis, 0.03, g1 ), so = patTache( 0.69 - 0.09 * semis, 0.03, g2 );
    col = mix( col, vec3( 0.33, 0.325, 0.305 ) * ( 0.7 + 0.6 * nG ), cl * k * 0.8 ); col = mix( col, vec3( 0.045, 0.043, 0.04 ), so * k * 0.7 );
    paRug = mix( paRug, 0.95, k ); sDelta *= 1.0 + 4.0 * k * max( cl, so );
  }
  paRug = mix( paRug, 0.92, clamp( max( depot, dens ), 0.0, 1.0 ) ); paCC *= 1.0 - clamp( max( depot, dens * 1.3 ), 0.0, 1.0 ); paMet *= 1.0 - film;
  sDelta *= 1.0 + 1.5 * depot;

  // 7 bis. Boue beige séchée en haut du mât : plaques épaisses au bord franc, éclaboussures plus bas.
  if ( uPatH.z > 0.0 && P.x > uPatH.w ) {
    float ht = smoothstep( uPatH.x, uPatH.y, haut + 0.5 * ( nL - 0.5 ) ) * uPatH.z;
    float ep = nM * 0.38 + nP * 0.3 + nF * 0.2 + nG * 0.12 + 0.14 * creux + 0.12 * dessus, bo = patTache( 0.84 - 0.4 * ht, 0.035, ep ) * smoothstep( 0.02, 0.15, ht ) * ( 1.0 - 0.85 * chrome );
    col = mix( col, mix( vec3( 0.12, 0.105, 0.082 ), vec3( 0.33, 0.275, 0.2 ), smoothstep( 0.0, 0.26, ep - 0.84 + 0.4 * ht ) ) * ( 0.55 + 0.5 * nG + 0.4 * a4.a ), bo * ( 0.7 + 0.25 * nF ) ); paRug = mix( paRug, 0.95, bo ); paCC *= 1.0 - bo; paMet *= 1.0 - bo; sDelta *= 1.0 + 2.0 * bo;
  }

  // 8. Bas sali : éclaboussures serrées au ras du sol, isolées plus haut ; boue tassée des chenilles.
  float hB = uPatA.z;
  if ( hB > 0.0 || boueM > 0.0 ) {
    float niv = 1.0 - smoothstep( 0.05, 1.0, haut / ( hB * mix( 1.0, 0.55 + 0.9 * nL, uPatN.y ) + 0.001 ) );
    float voile = 0.92 * patGrain( clamp( niv * niv * ( 0.6 + 0.6 * nM ), 0.0, 1.0 ), gr, flou + 0.06 );
    float gicl = uPatN.y * patTache( 0.77 - 0.29 * niv, 0.07, nF * 0.5 + nG * 0.34 + nM * 0.24 ) * smoothstep( 0.0, 0.12, niv ) * ( 0.35 + 0.65 * vert );
    float tasse = boueM * clamp( ( 0.12 + 1.25 * creux + 1.6 * ( nM * 0.6 + nF * 0.4 - 0.45 ) ) * smoothstep( 0.002, 0.03, dA + 0.012 * nF ), 0.0, 1.0 );
    float b = clamp( max( max( voile, gicl * 0.85 ), tasse ), 0.0, 0.96 ) * ( 1.0 - 0.7 * chrome );
    col = mix( col, cBoue * ( 0.8 + 0.4 * nF ), b ); paRug = mix( paRug, 0.95, b ); paCC *= 1.0 - b; paMet *= 1.0 - b;
    sDelta *= 1.0 + 2.5 * b;
  }

  // 9. Pneu : crampons polis par le roc, boue tassée entre eux, flancs grisés par couronnes.
  if ( pneu > 0.5 ) {
    float prof = vPat.w * 0.12, crete = 1.0 - smoothstep( 0.002, 0.007, prof + 0.003 * ( nF - 0.5 ) ), rain = smoothstep( 0.008, 0.026, prof ) * ( 1.0 - smoothstep( 0.05, 0.085, prof ) );
    float plein = clamp( rain * ( 0.45 + 1.1 * ( nM - 0.3 ) + 0.4 * ( nL - 0.5 ) ) * hB * 1.6 + 0.6 * max( 0.0, hB - 1.0 ) * ( 1.0 - crete ) * ( 0.5 + nM ) + ( 1.0 - rain ) * ( 1.0 - crete ) * ( 0.1 + 0.5 * mainP ) * ( 0.3 + nL * ( 0.5 + gr ) ), 0.0, 0.94 );
    col = mix( vec3( 0.021, 0.0205, 0.0195 ), vec3( 0.036, 0.034, 0.031 ), nM );
    col = mix( col, cBoue * ( 0.75 + 0.5 * nF ), plein ); paRug = mix( 0.82, 0.96, plein );
    float frot = crete * ( 1.0 - 0.55 * hB * patTache( 0.52, 0.08, nM ) );
    col = mix( col, mix( vec3( 0.04, 0.039, 0.037 ), cBoue, 0.3 * mainP + 0.25 * nF * hB ), frot * 0.8 ); paRug = mix( paRug, 0.58, frot * 0.8 );
    paMet = 0.0; paCC = 0.0;
  }
  diffuseColor.rgb = col;
}
roughnessFactor = clamp( paRug, 0.04, 1.0 );`;
export const METAL = /* glsl */`#include <metalnessmap_fragment>
metalnessFactor *= clamp( paMet, 0.0, 1.0 );`;
export const VERNIS = /* glsl */`#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
  material.clearcoat *= clamp( paCC, 0.0, 1.0 );
#endif`;
// Reflets d'une peinture ou d'une gomme : une tôle plane face à un réflecteur du studio renvoyait un blanc brûlé, déchiré au
// bord par la poussière et les éclats. Au-delà d'un seuil, le reflet se tasse au lieu de monter.
export const REFLETS = /* glsl */`#include <lights_fragment_end>
{
  vec3 pS = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
  #ifdef USE_CLEARCOAT
    pS += ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
  #endif
  float pM = max( pS.r, max( pS.g, pS.b ) ), pK = mix( pM > 0.08 ? ( 0.08 + 0.15 * ( 1.0 - exp( ( 0.08 - pM ) / 0.15 ) ) ) / pM : 1.0, 1.0, metalnessFactor );
  reflectedLight.directSpecular *= pK; reflectedLight.indirectSpecular *= pK;
  #ifdef USE_CLEARCOAT
    clearcoatSpecularDirect *= pK; clearcoatSpecularIndirect *= pK;
  #endif
}`;
