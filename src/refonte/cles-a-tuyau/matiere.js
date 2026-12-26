// Matières des clés à tuyau : quatre métaux qu'on ne confond pas. Émail rouge brillant sur grain de fonte ; crochet et tige
// d'acier forgé, bronzés presque noirs ; dents usinées plus claires, vives à la crête et grasses au fond ; écrou d'acier au
// moletage net. Neuf et un peu sale : l'émail ne saute qu'où l'outil porte, par plages, et sur le relief des marques.
//   aEtat = creux, exposé (−1 : lettre en relief ; sur les dents : 1 à la crête, décroît avec la profondeur), graine de la clé ;
//   aProf = distances (mm) au bord du manche, au plat des ailes, à la gorge ; aZone = part du manche, distance à la tige du
//   crochet (mm), rayon des arêtes (mm). Voir forme.js.
import { acier, lin } from '../_tubes/acier.js';

const DEBUT = /* glsl */`
  float creux = clamp( vEtat.x, 0.0, 1.0 ), porte = clamp( vEtat.y, 0.0, 1.0 ), dessus = smoothstep( 0.55, 0.95, vHaut );
  vec3 q = P + fract( vEtat.z * vec3( 0.731, 0.417, 0.913 ) ) * 900.0;`;

const email = /* glsl */`${DEBUT}
  float lettre = step( vEtat.y, - 0.5 ), zone = vZone.x, jt = vZone.y, r = max( vZone.z, 0.4 ), ar = 0.0, rv = r;
  // Manche en I : l'arrondi des ailes est recalculé au pixel (le maillage le noyait sur une case, d'où l'air de plastique).
  if ( zone > 0.01 ) {
    r = max( r, 1.7 * px );   // de loin, l'arrondi couvre au moins le pixel : son filet clair reste continu, et pâlit d'autant
    float a = vProf.x + r, b = vProf.y + r, ai = r - vProf.z, sz = sN.z < 0.0 ? - 1.0 : 1.0;
    vec2 d = sN.xy / max( length( sN.xy ), 1e-4 ); vec3 n = sN; vec2 e = vec2( 0.0 );
    if ( ai > a ) { if ( b > 0.0 && ai < 1.5 * r ) e = vec2( max( ai, 0.0 ), b ); }
    else { e = max( vec2( a, b ), 0.0 ); if ( e.x + e.y <= 0.0 ) e = a > b ? vec2( 1.0, 0.0 ) : vec2( 0.0, 1.0 ); }
    if ( e.x + e.y > 0.0 ) { n = normalize( vec3( d * e.x, sz * e.y ) ); ar = 2.0 * e.x * e.y / dot( e, e ); }
    hNorm = normalize( mix( sN, n, zone ) );
  }
  float fin = rv / r; r = rv;
  vec4 nA = hN( HA * q / 85.0, 1u ), nB = hT( q / 13.0, 2u ), nC = hT( q / 2.7, 3u ), nD = hN( HA * q / 0.95, 4u );
  float kB = hVu( 13.0, px ), kC = hVu( 2.7, px ), kD = hVu( 0.95, px ), gB = ( nB.x - 0.5 ) * kB, gC = ( nC.x - 0.5 ) * kC, gD = ( nD.x - 0.5 ) * kD;
  vec3 c = ${lin(0xa80f12)} * ( 1.0 + 0.05 * ( nA.x - 0.5 ) + 0.03 * gB + 0.07 * gC + 0.08 * gD );
  float ru = 0.5, me = 0.0;
  hPente = nC.yzw * 0.022 * kC + ( nD.yzw * HA ) * 0.016 * kD;   // grain de fonte, adouci par l'émail
  // Ligne de moulage : une couture fine, au milieu du chant.
  hPente.z += zone * 0.35 * smoothstep( 1.1, 0.5, abs( P.z ) ) * sign( P.z ) * hVu( 1.6, px ) * smoothstep( 0.8, 0.95, length( sN.xy ) );
  // Usure : arêtes qui portent (bout du manche, coins de la tête), par plages ; au milieu du manche, presque rien.
  float ln = hN( vec3( q.y / 46.0, q.z / 40.0, q.x / 60.0 ), 8u ).x, ex = mix( porte, ar * porte * 1.15, zone );
  float us = ex * ( 0.35 + 1.0 * ln ) + 0.22 * gB + 0.28 * gC + 0.18 * gD;
  float nu = smoothstep( 0.72, 0.84, us ), bd = smoothstep( 0.62, 0.72, us ) * ( 1.0 - nu );
  float pale = mix( 1.0, fin * fin, zone ); nu *= pale; bd *= pale;   // arête plus fine que le pixel : usure pâlie d'autant, sinon des pointillés
  // Marque et grandeur : le dessus des lettres est frotté, presque partout jusqu'au métal.
  float ht = lettre * ( 1.0 - smoothstep( 0.2, 0.75, vEtat.x ) );
  nu = max( nu, 0.94 * ht * smoothstep( 0.02, 0.24, 0.5 * nA.x + 0.35 * nB.x + 0.35 * gC + 0.2 * gD ) );
  // Boîtier : jeu noir autour de la tige du crochet, lèvre d'émail usée par elle.
  float fe = 1.0 - smoothstep( 0.8 * r, 0.8 * r + max( 0.6 * px, 0.12 * r ), jt );
  nu = max( nu, 0.8 * exp( - pow( ( jt - 1.45 * r ) / ( 0.45 * r ), 2.0 ) ) * smoothstep( 0.35, 0.7, 0.6 * ln + 0.4 * nB.x + 0.3 * gC ) );
  c = mix( c, c * vec3( 0.42, 0.40, 0.42 ), 0.7 * bd );
  c = mix( c, mix( ${lin(0x928e86)}, ${lin(0xd8d4ca)}, ht ) * ( 1.0 + 0.35 * gC + 0.35 * gD ), nu ); me = mix( me, mix( 0.82, 0.45, ht ), nu ); ru = mix( ru, 0.40 + 0.2 * gC, nu );
  // Rayures fines, surtout en long ; crasse au pied des lettres et des congés ; voile de poussière.
  float ra = max( hRaie( P.yx + vEtat.z * 31.0, 38.0, 20u, px, 0.4, 0.0, 0.5 ), hRaie( P.yx + vEtat.z * 17.0, 15.0, 40u, px, 0.22, 0.3, 3.1 ) ) * ( 1.0 - lettre );
  c = mix( c, c * 1.35 + vec3( 0.045, 0.036, 0.034 ), 0.6 * ra );
  float cr = smoothstep( 0.3, 1.0, creux * ( 0.75 + 0.5 * nB.x ) + 0.15 * gC ) * ( 1.0 - ht ) * ( 1.0 - 0.7 * nu );
  c = mix( c, ${lin(0x1d1310)}, 0.62 * cr ); ru = mix( ru, 0.7, cr );
  float po = clamp( ( 0.03 + 0.09 * smoothstep( 0.15, 0.8, creux ) + 0.03 * dessus ) * ( 0.85 + 0.3 * nB.x + 0.5 * gC ), 0.0, 0.5 ) * ( 1.0 - nu );
  c = mix( c, ${lin(0x8f8679)}, po );
  c = mix( c, ${lin(0x0d0a09)}, 0.96 * fe ); me *= 1.0 - fe; ru = mix( ru, 0.85, fe );
  diffuseColor.rgb = c; roughnessFactor = ru; metalnessFactor = me;
  hCC = ( 1.0 - nu ) * ( 1.0 - 0.85 * cr ) * ( 1.0 - 1.6 * po ) * ( 1.0 - fe ) * ( 1.0 - 0.5 * ra );
  hDirect = mix( 1.0, 0.25, dessus ); hGain = ( 1.0 - 0.9 * fe ) * mix( 1.0, 0.4, dessus * ( 1.0 - nu ) ); hVernis = mix( 0.9, 0.30, dessus );
  hLustre = hCC * mix( 1.0, fin, 0.92 );`;
// Deux longues rampes parallèles aux manches : un filet clair sur l'arête de chaque aile, continu de l'œil à la tête.
const filets = /* glsl */`{
  vec3 a = normalize( vSurfM * vec3( 0.0, 1.0, 0.0 ) );
  reflectedLight.directSpecular += vec3( 0.27, 0.25, 0.25 ) * hLustre * ( hRampe( hN0, hV, a, hDir( - 1.2, 0.55 ), 0.05, 0.42 ) + 0.55 * hRampe( hN0, hV, a, hDir( 1.25, 0.6 ), 0.04, 0.36 ) );
}`;

// Acier forgé bronzé : presque noir, un peu brun ou bleu selon la trempe, peau grenue ; arêtes et sommets du filet polis.
const machoire = /* glsl */`${DEBUT}
  vec4 nA = hN( HA * q / 52.0, 1u ), nB = hT( q / 8.0, 2u ), nC = hT( q / 2.0, 3u ), nD = hN( HA * q / 0.7, 4u );
  float kB = hVu( 8.0, px ), kC = hVu( 2.0, px ), kD = hVu( 0.7, px ), gB = ( nB.x - 0.5 ) * kB, gC = ( nC.x - 0.5 ) * kC, gD = ( nD.x - 0.5 ) * kD;
  vec3 c = mix( ${lin(0x3a3632)}, ${lin(0x645e56)}, clamp( 0.4 + 0.8 * ( nA.x - 0.5 ) + 0.4 * gB + 0.3 * gC + 0.3 * gD, 0.0, 1.0 ) );
  c *= mix( vec3( 1.08, 0.99, 0.90 ), vec3( 0.93, 0.99, 1.07 ), smoothstep( 0.3, 0.7, hN( HA * q / 70.0 + 4.0, 6u ).x ) );
  float ru = 0.40 + 0.08 * ( nA.x - 0.5 ) + 0.12 * gC + 0.14 * gD, me = 0.9;
  hPente = nB.yzw * 0.010 * kB + nC.yzw * 0.045 * kC + ( nD.yzw * HA ) * 0.035 * kD;
  float v = porte * ( 0.45 + 0.75 * nA.x + 0.3 * gB ), fo = smoothstep( 0.1, 0.8, v ), po = smoothstep( 0.52, 0.95, v + 0.25 * gC + 0.15 * gD );
  c = mix( c, ${lin(0x8a857b)}, 0.5 * fo ); c = mix( c, ${lin(0xbab6ad)}, 0.8 * po ); ru = mix( ru, 0.28, max( po, 0.5 * fo ) ); me = mix( me, 1.0, po ); hPente *= 1.0 - 0.7 * po;
  float ra = max( hRaie( Q + vEtat.z * 13.0, 21.0, 20u, px, 0.5, 0.0, 1.0 ), hRaie( Q + vEtat.z * 29.0, 9.0, 40u, px, 0.35, 0.5, 3.1 ) );
  c = mix( c, ${lin(0xa7a39b)}, 0.45 * ra );
  float cr = smoothstep( 0.2, 0.9, creux * ( 0.8 + 0.4 * nB.x ) );
  c = mix( c, ${lin(0x14110f)}, 0.88 * cr ); me *= 1.0 - 0.7 * cr; ru = mix( ru, 0.58, cr );
  diffuseColor.rgb = c; roughnessFactor = ru; metalnessFactor = me;
  hEclat = mix( mix( 2.0, 1.0, max( po, cr ) ), 0.7, dessus ); hGain = mix( 1.0, 0.8, dessus ); hDirect = 1.0 - 0.8 * dessus;`;

// Dents taillées : acier nu, stries d'outil en travers, crête vive et brillante, graisse noire au fond.
const taille = /* glsl */`${DEBUT}
  vec4 nB = hT( q / 6.0, 2u ), nD = hN( HA * q / 0.6, 4u ); float gB = ( nB.x - 0.5 ) * hVu( 6.0, px ), gD = ( nD.x - 0.5 ) * hVu( 0.6, px );
  float st = ( hN( vec3( P.x * 0.02, P.y * 0.02, P.z ) * 2.6 + vEtat.z, 7u ).x - 0.5 ) * hVu( 0.7, px );
  vec3 c = mix( ${lin(0x95928a)}, ${lin(0xcfccc3)}, clamp( 0.35 + 0.6 * porte + 0.2 * gB, 0.0, 1.0 ) ) * ( 1.0 + 0.25 * st + 0.15 * gD );
  float ru = 0.34 - 0.10 * porte + 0.12 * st + 0.05 * gB, me = 0.97;
  // e : profondeur sous la crête, en hauteurs de dent. Graisse au fond, moins sur les flancs ; plus loin de la denture, le bloc
  // garde la peau bronzée de la mâchoire.
  float e = ( 1.0 - vEtat.y ) / 1.6, cr = smoothstep( 0.45, 1.0, e + 0.3 * gB ) * ( 1.0 - smoothstep( 1.0, 1.7, e ) ) * mix( 1.0, 0.35, smoothstep( 0.5, 0.9, abs( sN.z ) ) );
  float br = smoothstep( 1.4, 2.6, e + 0.8 * gB );
  c = mix( c, mix( ${lin(0x3a3632)}, ${lin(0x5d574f)}, 0.5 + 0.4 * gB + 0.3 * gD ), 0.95 * br ); ru = mix( ru, 0.42, br );
  c = mix( c, ${lin(0x1c1815)}, 0.88 * cr ); me *= 1.0 - 0.6 * cr; ru = mix( ru, 0.55, cr );
  diffuseColor.rgb = c; roughnessFactor = ru; metalnessFactor = me;
  hEclat = 1.4; hGain = mix( 1.05, 0.9, dessus ); hDirect = 1.0 - 0.6 * dessus;`;

// Écrou : acier plus clair, cannelures polies par la main, gorge et fond du moletage gras.
const molete = /* glsl */`${DEBUT}
  vec4 nB = hT( q / 7.0, 2u ), nD = hN( HA * q / 0.7, 4u ); float gB = ( nB.x - 0.5 ) * hVu( 7.0, px ), gD = ( nD.x - 0.5 ) * hVu( 0.7, px );
  vec3 c = mix( ${lin(0x8f8c85)}, ${lin(0xd2cfc7)}, clamp( 0.25 + 0.75 * porte + 0.5 * gB, 0.0, 1.0 ) ) * ( 1.0 + 0.2 * gD );
  float ru = 0.31 - 0.08 * porte + 0.12 * gB + 0.1 * gD, me = 1.0, cr = smoothstep( 0.45, 1.0, creux + 0.3 * gB );
  hPente = nB.yzw * 0.01 * hVu( 7.0, px ) + ( nD.yzw * HA ) * 0.02 * hVu( 0.7, px );
  c = mix( c, ${lin(0x26211c)}, 0.9 * cr ); me *= 1.0 - 0.6 * cr; ru = mix( ru, 0.55, cr );
  diffuseColor.rgb = c; roughnessFactor = ru; metalnessFactor = me;
  hEclat = 1.4; hGain = mix( 1.1, 0.95, dessus ); hDirect = 1.0 - 0.5 * dessus;`;

// color ne sert qu'à la tranche des coupes (la teinte des faces est posée plus haut) : les pièces s'y distinguent.
const E = { aEtat: 'vec3' };
export const matieres = () => ({
  email: acier('cles-email', { color: 0xa80f12, metalness: 0, roughness: 0.5, clearcoat: 0.8, clearcoatRoughness: 0.15 }, 'paint', 1.05, { corps: email, lumiere: filets, attributs: { ...E, aProf: 'vec3', aZone: 'vec3' } }),
  forge: acier('cles-machoire', { color: 0x4a4540, metalness: 0.9, roughness: 0.4 }, 'cast', 1.7, { corps: machoire, attributs: E }),
  dents: acier('cles-dents', { color: 0xb2afa6, metalness: 0.97, roughness: 0.32 }, 'machined', 1.7, { corps: taille, attributs: E }),
  ecrou: acier('cles-ecrou', { color: 0xb0ada5, metalness: 1, roughness: 0.3 }, 'machined', 1.7, { corps: molete, attributs: E }),
});
