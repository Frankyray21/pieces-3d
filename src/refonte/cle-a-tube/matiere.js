// Acier forgé de la clé à tube, d'après la photo du client (P01) : peau grenue gris-brun, presque noire et grasse dans le creux du
// manche et la fourche ; arêtes polies par la main, en métal nu qui se fond dans la patine ; rouille par plages rares ; gouttes
// de terre claire séchée. Une seule matière pour toutes les pièces forgées : seul l'endroit change (attribut aLieu).
//   aMat  = arête saillante, angle rentrant, frottement (posé par le mailleur) ;
//   aLieu = gras, rouille, terre, peinture bleue (0 à 1).
import { acier, lin } from '../_tubes/acier.js';

const corps = /* glsl */`
  vec4 nA = hN( HA * P / 34.0, 1u ), nB = hT( P / 8.0 + nA.x, 2u ), nC = hT( P / 2.3, 3u ), nD = hN( HA * P / 0.75, 4u );
  float nE = hN( HA * P / 95.0 + 3.7, 5u ).x, kB = hVu( 8.0, px ), kC = hVu( 2.3, px ), kD = hVu( 0.75, px );
  float gB = ( nB.x - 0.5 ) * kB, gC = ( nC.x - 0.5 ) * kC, gD = ( nD.x - 0.5 ) * kD;
  float gras = vLieu.x, chant = 1.0 - smoothstep( 0.3, 0.8, abs( sN.z ) );
  // Peau de forge : gris-brun sourd, un peu plus clair où la main et le sol l'ont usée, presque noire sous le gras.
  float use = clamp( 0.46 + 0.55 * ( nA.x - 0.5 ) + 0.55 * ( nE - 0.5 ) + 0.2 * gB + 0.2 * gC + 0.25 * gD + 0.14 * chant, 0.0, 1.0 );
  vec3 c = mix( ${lin(0x4b4742)}, ${lin(0x8b867d)}, smoothstep( 0.08, 0.95, use ) );
  c = mix( c, ${lin(0x2a2623)} * ( 0.8 + 0.5 * use ), 0.9 * gras );
  c *= 1.0 + 0.2 * gC + 0.45 * gD + 0.1 * gB;
  float ru = 0.45 - 0.08 * use + 0.1 * ( nA.x - 0.5 ) + 0.2 * gC + 0.25 * gD + 0.03 * ( 1.0 - kC ) + 0.04 * ( 1.0 - kD ), me = mix( 0.92, 0.5, gras );
  hPente = nB.yzw * 0.022 * kB + nC.yzw * 0.055 * kC + ( nD.yzw * HA ) * 0.06 * kD;
  // Rouille : plages rares, brunes, à peine orangées dans le grain, fondues dans une large auréole.
  float cR = 0.5 * nB.x + 0.3 * nE + 0.2 * nA.x + 0.3 * gC + 0.24 * gD + 0.42 * ( vLieu.y - 0.5 );
  float ro = smoothstep( 0.62, 0.84, cR ) * ( 1.0 - 0.6 * gras ), au = smoothstep( 0.44, 0.70, cR ) * ( 1.0 - ro );
  c = mix( c, c * vec3( 0.88, 0.70, 0.52 ), 0.8 * au );
  c = mix( c, mix( ${lin(0x33231a)}, ${lin(0x83542c)}, clamp( 0.45 + 1.1 * gC + 1.0 * gD + 0.7 * gB, 0.0, 1.0 ) ), 0.9 * ro );
  me *= 1.0 - 0.9 * ro; ru = mix( ru, 0.8, max( ro, 0.3 * au ) ); hPente *= 1.0 + 0.6 * ro;
  // Arêtes et portées frottées : d'abord éclaircies en fondu, puis métal nu et lisse, jamais de la même largeur.
  float v = vMat.x * ( 0.25 + 0.75 * nE + 0.5 * nA.x );
  float fondu = smoothstep( 0.05, 0.75, v + 0.12 * gC ), poli = max( smoothstep( 0.5, 1.0, v + 0.22 * gB + 0.2 * gC + 0.15 * gD ), smoothstep( 0.2, 1.0, vMat.z * ( 1.0 + 0.5 * gB + 0.5 * gC ) ) );
  poli *= 1.0 - 0.75 * ro; fondu *= 1.0 - ro;
  c = mix( c, ${lin(0x938c80)}, 0.55 * fondu ); ru = mix( ru, 0.36, 0.55 * fondu );
  c = mix( c, ${lin(0xbdb8ae)} * ( 1.0 + 0.3 * gD + 0.2 * gC ), 0.85 * poli ); ru = mix( ru, 0.27 + 0.1 * gC + 0.1 * gD, poli ); me = mix( me, 1.0, poli );
  hPente *= 1.0 - 0.72 * max( poli, 0.5 * fondu );
  // Rayures de service, surtout en long.
  float ra = max( hRaie( Q, 23.0, 20u, px, 0.6, 0.0, 0.5 ), max( hRaie( Q, 9.0, 40u, px, 0.5, 0.0, 1.5 ), 0.7 * hRaie( Q + 3.0, 5.0, 60u, px, 0.4, 0.4, 3.1 ) ) );
  c = mix( c, ${lin(0xaea99f)}, 0.45 * ra * ( 1.0 - ro ) );
  // Reste de peinture bleue sur une joue (photo), rongé par le grain.
  float bl = smoothstep( 0.5, 0.6, vLieu.w * ( 0.1 + 1.25 * nB.x ) + 0.4 * gC + 0.25 * gD - 0.5 * fondu );
  c = mix( c, ${lin(0x263a56)} * ( 1.0 + 0.5 * gC + 0.4 * gD ), 0.9 * bl ); me *= 1.0 - 0.9 * bl; ru = mix( ru, 0.55, bl );
  // Crasse grasse tassée contre les joints, puis terre claire séchée : voile dans les creux et gouttes.
  float cr = smoothstep( 0.25, 0.95, vMat.y * ( 1.0 + 0.7 * gB + 0.6 * gC ) );
  c = mix( c, ${lin(0x1b1613)}, 0.88 * cr ); me *= 1.0 - 0.85 * cr; ru = mix( ru, 0.62, cr );
  float te = vLieu.z, vo = te * smoothstep( 0.45, 1.05, vMat.y * ( 0.3 + 1.2 * nB.x ) + 0.45 * gC ) * smoothstep( 0.42, 0.72, nE );
  float go = min( hGoutte( P + 1.6 * nB.yzw, 17.0, 21u, 0.62 * te ), hGoutte( P + 5.0 + 0.8 * nB.yzw, 8.0, 31u, 0.4 * te ) );
  float bo = 1.0 - smoothstep( - 0.25 - 0.5 * px, 0.1 + 0.5 * px, go + 0.7 * gC );
  float de = clamp( max( 0.55 * vo, 0.85 * bo ), 0.0, 1.0 );
  c = mix( c, ${lin(0xa3977f)} * ( 0.92 + 0.35 * gC + 0.3 * gD ), de ); me *= 1.0 - de; ru = mix( ru, 0.92, de );
  diffuseColor.rgb = c; roughnessFactor = ru; metalnessFactor = me;
  hEclat = mix( 2.2, 1.0, max( max( ro, 0.7 * poli ), max( de, cr ) ) );
  // Voile gras et poussiéreux des dessus : le contre-jour du studio les blanchissait à côté des flancs.
  float dessus = smoothstep( 0.6, 0.95, vHaut ) * ( 1.0 - 0.8 * poli );
  hGain = mix( 1.0, 0.72, dessus ); hEclat = mix( hEclat, 0.34, dessus ); hDirect = 1.0 - 0.92 * dessus;
  // Lustre des flancs : longues plages polies par la main, cassées par le grain.
  hLustre = chant * smoothstep( 0.2, 0.85, hN( P * vec3( 0.012, 0.03, 0.03 ) + 2.3, 9u ).x + 0.12 * gB + 0.14 * gC + 0.16 * gD ) * ( 1.0 - 0.85 * max( max( ro, bl ), max( de, cr ) ) ) * ( 1.0 - vLieu.x ) * ( 1.0 - 0.8 * fondu );`;
// Une rampe parallèle au manche ; pour les mâchoires, parallèle au tube : reflet en travers de leur dos, comme sur la photo.
const RAMPES = {
  manche: 'reflectedLight.directSpecular += hSpec * 0.4 * hLustre * hRampe( hN0, hV, normalize( vSurfM * vec3( 1.0, 0.0, 0.0 ) ), hDir( 0.0, - 0.42 ), 0.05, 1.0 );',
  machoire: 'reflectedLight.directSpecular += hSpec * 1.3 * hLustre * smoothstep( 34.0, 38.0, length( vSurfP.xy ) * 1000.0 ) * hRampe( hN0, hV, normalize( vSurfM * vec3( 0.0, 0.0, 1.0 ) ), hDir( 0.75, 0.0 ), 0.04, 0.4 );',
};

// Boulon, rondelle et écrou : acier zingué terni, plus clair que le corps (photo), taches brunes dans le grain, traces de clé.
const vis = /* glsl */`
  vec4 nA = hN( HA * P / 11.0, 1u ), nB = hT( P / 3.2, 2u ), nD = hN( HA * P / 0.6, 4u );
  float gB = ( nB.x - 0.5 ) * hVu( 3.2, px ), gD = ( nD.x - 0.5 ) * hVu( 0.6, px ), dessus = smoothstep( 0.6, 0.95, vHaut );
  vec3 c = mix( ${lin(0x77746e)}, ${lin(0xb3b0a9)}, clamp( 0.5 + 0.9 * ( nA.x - 0.5 ) + 0.5 * gB + 0.4 * gD, 0.0, 1.0 ) );
  float br = smoothstep( 0.56, 0.86, 0.6 * nB.x + 0.4 * nA.x + 0.25 * gD );
  c = mix( c, c * vec3( 0.74, 0.55, 0.40 ), 0.8 * br );
  float ra = max( hRaie( Q, 6.0, 20u, px, 0.7, 0.0, 3.1 ), hRaie( Q, 3.5, 40u, px, 0.5, 0.6, 3.1 ) );
  c = mix( c, ${lin(0xd0cdc6)}, 0.5 * ra );
  diffuseColor.rgb = c; metalnessFactor = 0.95 - 0.5 * br; roughnessFactor = 0.33 + 0.25 * br + 0.2 * gB + 0.2 * gD;
  hPente = nB.yzw * 0.03 * hVu( 3.2, px ) + ( nD.yzw * HA ) * 0.05 * hVu( 0.6, px );
  hEclat = mix( 1.5, 0.5, dessus ); hDirect = 1.0 - 0.85 * dessus;`;
// color ne sert qu'à la tranche des coupes : la teinte des faces est posée plus haut.
export const boulonnerie = () => acier('cle-tube-boulon', { color: 0x9b9890, metalness: 0.95, roughness: 0.35 }, 'machined', 1.9, { corps: vis, attributs: {} });

export const forge = (piece = 'machoire') => acier(`cle-tube-forge-${piece}`, { color: 0x5f5a53, metalness: 0.9, roughness: 0.45 }, 'cast', 2.0, { corps, lumiere: RAMPES[piece], attributs: { aMat: 'vec3', aLieu: 'vec4' } });
