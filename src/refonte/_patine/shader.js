// Patine : morceaux de shader ajoutés à la finition de materials.js (après son relief : sP, sW, sGrain, sDelta).
//   aPat  xyz : place au repos dans la machine (0 à 1 de l'enveloppe) : l'éclaté n'y change rien ;
//         w   : gras (0 à 15) + 16 × boue (0 à 15), en 1/255 ; pour un pneu, profondeur sous la bande de roulement (÷ 0,12 m) ;
//   aPatA xyz : distance aux arêtes exposées (÷ 4 m) ; absent : (0, 0, 0), pas d'arête.
// Réglages : uPatA = type (0 peinture, 1 métal nu, 2 caoutchouc ou plastique, 3 pneu, 4 chenille, 5 chrome), poussière, bas
// sali, coulures ; uPatB = arêtes usées, rouille, lustre, ton des dépôts. Couleurs linéaires.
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
uniform vec4 uPatA;
uniform vec4 uPatB;
uniform highp sampler3D uPatBruit;
uniform highp sampler3D uPatVol;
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
  vec4 a0 = texture( uPatBruit, Q * 0.37 + 0.13 ), a1 = texture( uPatBruit, O * 1.07 + 0.41 ), a2 = texture( uPatBruit, Q.zxy * 3.7 + 0.77 ), a3 = texture( uPatBruit, O.yzx * 11.3 + 0.29 );
  float nL = a0.r * 0.6 + a1.g * 0.4, nL2 = a0.g * 0.55 + a1.r * 0.45;    // plages de 0,3 à 1 m
  float nM = a1.b * 0.45 + a2.r * 0.55;                                    // 3 à 15 cm
  float nF = a2.a * 0.45 + a3.b * 0.55, nG = a3.a;                         // 2 mm à 1 cm
  // Encombrement devant la face (à 3 et 8 cm) : zéro au milieu d'une tôle, un au fond d'un pli.
  vec3 V = ( P - uPatVMin ) * uPatVInv;
  vec2 v1 = texture( uPatVol, V + N * uPatVInv * 0.036 ).rg, v2 = texture( uPatVol, V + N * uPatVInv * 0.085 ).rg;
  float creux = clamp( smoothstep( 0.26, 0.62, v1.r ) * 0.75 + smoothstep( 0.04, 0.4, v2.r ) * 0.45, 0.0, 1.0 );
  // Coulures : la charge vient du volume, le dessin de filets fins étirés vers le bas.
  float fil = texture( uPatBruit, vec3( P.x * 13.0, P.y * 0.5, P.z * 13.0 ) + 0.19 ).r * 0.65 + texture( uPatBruit, vec3( ( P.x + 0.7 * P.z ) * 31.0, P.y * 0.9, ( P.z - 0.7 * P.x ) * 31.0 ) ).g * 0.35;
  float coul = vert * max( v1.g, v2.g * 0.7 ) * patTache( 0.62, 0.1, fil + 0.4 * ( nL2 - 0.5 ) + 0.2 * ( nM - 0.5 ) ) * uPatA.w;
  float dA = vPatA.x + vPatA.y + vPatA.z > 0.0 ? min( min( vPatA.x, vPatA.y ), vPatA.z ) * 4.0 : 4.0;
  float ton = uPatB.w;
  vec3 cPoud = vec3( 0.185, 0.176, 0.15 ) * ton * ( 0.86 + 0.28 * nM ), cBoue = mix( vec3( 0.105, 0.1, 0.086 ), vec3( 0.165, 0.158, 0.138 ), patTache( 0.5, 0.14, nM * 0.6 + nL * 0.4 ) ) * ton;
  vec3 cCrasse = vec3( 0.026, 0.022, 0.018 );
  vec3 cRouille = mix( vec3( 0.032, 0.0135, 0.008 ), vec3( 0.12, 0.043, 0.018 ), clamp( nF * 0.9 + nG * 0.5 - 0.25, 0.0, 1.0 ) );
  vec3 col = diffuseColor.rgb;

  // 1. Matière de base : laque lustrée à peine inégale, métal un peu terni, gomme grisée.
  if ( peint > 0.5 ) {
    paRug = clamp( mix( paRug, mix( 0.5, 0.3, uPatB.z ), 0.85 ) * ( 0.88 + 0.24 * nL ), 0.05, 1.0 );
    float terni = ( 1.0 - uPatB.z ) * ( 0.5 + nL2 );   // peinture qui a servi : plus sourde, jamais plus pâle
    col *= ( 0.94 + 0.12 * nL2 ) * mix( vec3( 1.0 ), vec3( 0.6, 0.72, 0.74 ), clamp( terni + 0.07, 0.0, 1.0 ) );
    col = mix( col, vec3( dot( col, vec3( 0.3, 0.55, 0.15 ) ) ) + vec3( 0.012, 0.007, 0.005 ), 0.3 * clamp( terni, 0.0, 1.0 ) );
    paCC = uPatB.z;
  }
  if ( nu > 0.5 && chrome < 0.5 ) {
    float t = uPatB.y;
    col *= mix( 1.0, 0.72 + 0.3 * nM, 0.35 + 0.65 * t );
    paRug = mix( paRug, paRug * 1.2 + 0.1 * nM, 0.5 );
    float use = ( 1.0 - uPatB.z ) * 2.4;   // en service : zinc et acier gris terne, brunis par endroits
    col *= mix( vec3( 1.0 ), mix( vec3( 0.5, 0.48, 0.45 ), vec3( 0.42, 0.33, 0.26 ), patTache( 0.52, 0.12, nM * 0.5 + nL * 0.5 ) ), clamp( use, 0.0, 1.0 ) );
    paRug = mix( paRug, max( paRug, 0.5 + 0.2 * nM ), clamp( use, 0.0, 1.0 ) );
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
    float e = ( 1.0 - smoothstep( larg * 0.75, larg + 0.0004, dA + ( nG - 0.5 ) * 0.003 ) ) * step( 0.0005, larg );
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

  // 4. Crasse tassée dans les plis et autour de ce qui dépasse (le nettoyage n'y va pas).
  float mainP = uPatA.y;
  float crasse = creux * ( 0.35 + 0.9 * nM ) * ( 1.0 - chrome );
  float kCr = clamp( crasse * ( 0.3 + 0.55 * mainP ), 0.0, 0.85 );
  col = mix( col, mix( cCrasse, cBoue * 0.6, 0.35 + 0.4 * mainP ), kCr );
  paRug = mix( paRug, 0.85, kCr ); paCC *= 1.0 - kCr;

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

  // 7. Poussière minérale : posée sur les dessus, épaisse au pied des tôles et autour des pièces, essuyée ailleurs. Sous une
  // couche mince la peinture fonce avant de pâlir (sinon le rouge tournait au rose).
  float bal = texture( uPatBruit, vec3( dot( P.xz, vec2( 0.94, 0.34 ) ) * 0.8, P.y * 0.4, dot( P.xz, vec2( -0.34, 0.94 ) ) * 6.1 ) + 0.6 ).g;   // traces de passage
  float nD = nL * 0.5 + nM * 0.25 + bal * 0.16 + nF * 0.09, grain = 0.92 + 0.55 * ( nF - 0.5 ) + 0.75 * ( nG - 0.5 );
  float depot = mainP * ( dessus * clamp( 0.3 + 1.9 * ( nD - 0.47 ) + 0.85 * creux, 0.0, 1.0 )
    + ( 1.0 - dessus ) * ( 1.0 - dessous ) * ( 0.05 + 0.2 * creux + 0.28 * smoothstep( 0.15, 0.7, N.y ) + 0.3 * patTache( 0.55, 0.12, nL2 * 0.7 + fil * 0.3 ) ) );
  depot *= 1.0 - 0.65 * chrome; depot *= 1.0 - 0.5 * gras;
  float film = clamp( depot * grain, 0.0, 0.92 );
  col = mix( col, col * 0.62, smoothstep( 0.0, 0.3, depot ) * 0.6 * ( 1.0 - 0.5 * caou ) );
  col = mix( col, cPoud, film );
  paRug = mix( paRug, 0.92, clamp( depot * 1.3, 0.0, 1.0 ) ); paCC *= 1.0 - clamp( depot * 1.4, 0.0, 1.0 ); paMet *= 1.0 - film;

  // 8. Bas sali : éclaboussures serrées au ras du sol, isolées plus haut ; boue tassée des chenilles.
  float hB = uPatA.z;
  if ( hB > 0.0 || boueM > 0.0 ) {
    float niv = 1.0 - smoothstep( 0.05, 1.0, haut / ( hB * ( 0.55 + 0.9 * nL ) + 0.001 ) );
    float voile = niv * niv * ( 0.45 + 0.85 * nM );
    float gicl = patTache( 0.77 - 0.29 * niv, 0.07, nF * 0.5 + nG * 0.34 + nM * 0.24 ) * smoothstep( 0.0, 0.12, niv ) * ( 0.35 + 0.65 * vert );
    float tasse = boueM * clamp( ( 0.12 + 1.25 * creux + 1.6 * ( nM * 0.6 + nF * 0.4 - 0.45 ) ) * smoothstep( 0.002, 0.03, dA + 0.012 * nF ), 0.0, 1.0 );
    float b = clamp( max( max( voile, gicl * 0.85 ), tasse ), 0.0, 0.96 ) * ( 1.0 - 0.7 * chrome );
    col = mix( col, cBoue * ( 0.8 + 0.4 * nF ), b ); paRug = mix( paRug, 0.95, b ); paCC *= 1.0 - b; paMet *= 1.0 - b;
    sDelta *= 1.0 + 2.5 * b;
  }

  // 9. Pneu : crampons polis par le roc, boue tassée entre eux, flancs grisés par couronnes.
  if ( pneu > 0.5 ) {
    float prof = vPat.w * 0.12, crete = 1.0 - smoothstep( 0.002, 0.007, prof + 0.003 * ( nF - 0.5 ) ), rain = smoothstep( 0.008, 0.026, prof ) * ( 1.0 - smoothstep( 0.05, 0.085, prof ) );
    float plein = clamp( rain * ( 0.45 + 1.1 * ( nM - 0.3 ) + 0.4 * ( nL - 0.5 ) ) * hB * 1.6 + 0.6 * max( 0.0, hB - 1.0 ) * ( 1.0 - crete ) * ( 0.5 + nM ) + ( 1.0 - rain ) * ( 1.0 - crete ) * ( 0.1 + 0.5 * mainP ) * ( 0.3 + 1.0 * nL * grain ), 0.0, 0.94 );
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
