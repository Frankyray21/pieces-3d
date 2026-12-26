// Aciers du boulon d'ancrage, lus sur la photo TIME (P01) : corps en tube étiré presque noir et lisse, traversé d'un bout à
// l'autre par un filet de lumière blanc et droit, marqué seulement en long ; nez et filet tournés, gris d'acier, graisse brune
// au fond des spires ; portée à six pans plus claire, un peu verdâtre, aux reflets inégaux ; tige du bout sombre.
// Les marques d'atelier du corps sont posées une à une : aucun motif ne revient. aUsi = [creux, arête] (voir formes.js).
import { acier, lin } from '../_tubes/acier.js';

const attributs = { aUsi: 'vec2' };
const PARS = /* glsl */`
// Repère d'une marque : u le long du trait, v en travers.
vec2 bMk( vec2 U, float x, float y, float a ) { vec2 q = U - vec2( x, y ); float s = sin( a ), k = cos( a ); return vec2( k * q.x + s * q.y, k * q.y - s * q.x ); }
// Trait effilé de demi-longueur l et de demi-largeur e (mm), jamais plus vif que ce qu'un pixel en voit.
float bTrait( vec2 q, float l, float e, float px ) {
  return ( 1.0 - smoothstep( e, e + max( px, 0.05 ), abs( q.y ) ) ) * min( 1.0, 2.2 * e / max( px, 1e-4 ) ) * ( 1.0 - smoothstep( 0.55, 1.0, abs( q.x ) / l ) );
}`;

// Filet de lumière : reflet d'une rampe parallèle au boulon. Cœur mince et blanc, qui se fond de part et d'autre dans l'acier ;
// un peu plus vif à mi-longueur (photo). bas : second reflet, plus bas et plus mince (nez tourné).
const filet = (coeur, larg, halo, bas = 0) => /* glsl */`{
  vec3 bA = normalize( vSurfM * vec3( 1.0, 0.0, 0.0 ) ), bD = hDir( 0.0, 1.0 ); float bX = ( vSurfP.x * 1000.0 - 800.0 ) / 560.0;
  float bL = ${coeur.toFixed(3)} * ( 0.4 + 0.6 * exp( - 1.7 * bX * bX ) ) * hRampe( hN0, hV, bA, bD, ${larg.toFixed(3)}, 0.20 ) + ${halo.toFixed(3)} * hRampe( hN0, hV, bA, bD, 0.0, 0.55 ) + ${(halo * 0.3).toFixed(3)} * hRampe( hN0, hV, bA, bD, 0.0, 1.25 );
  ${bas ? `bL += ${bas.toFixed(3)} * hRampe( hN0, hV, bA, hDir( 0.0, 0.25 ), 0.03, 0.22 );` : ''}
  reflectedLight.directSpecular += hLustre * vec3( 0.97, 0.98, 1.0 ) * bL;
  // Bouts dressés au tour : le reflet s'ouvre en éventail, en travers des sillons.
  if ( abs( sN.x ) > 0.9 && vUsi.x < 0.3 ) {
    vec3 bH = normalize( hV + hDir( - 0.5, 0.75 ) ), bT = normalize( vSurfM * vec3( 0.0, - vSurfP.z, vSurfP.y ) ); float bE = dot( bH, bT ) / 0.2;
    reflectedLight.directSpecular += hSpec * 0.9 * exp( - bE * bE ) * smoothstep( 0.1, 0.9, dot( bH, hN0 ) );
  }
}`;

/** Tube étiré, presque noir ; r : rayon (mm), marques : GLSL propre au corps. */
const etire = (r, marques) => /* glsl */`
  float th = atan( P.z, P.y ), creux = vUsi.x, arete = vUsi.y; vec2 U = vec2( P.x, th * ${r.toFixed(3)} ); vec3 tg = vec3( 0.0, - sin( th ), cos( th ) );
  vec4 nL = hN( HA * ( P * vec3( 0.0032, 0.03, 0.03 ) ), 1u ), nM = hN( HA * ( P * vec3( 0.011, 0.11, 0.11 ) ), 2u );
  // Stries d'étirage : droites, en long ; elles s'effacent avant de passer sous le pixel.
  vec4 s1 = hN( vec3( P.x * 0.0045, U.y * 0.62, 2.0 ), 3u ), s2 = hN( vec3( P.x * 0.011, U.y * 2.6, 5.0 ), 4u );
  float k1 = hVu( 2.4, px ), k2 = hVu( 0.6, px ), g1 = ( s1.x - 0.5 ) * k1, g2 = ( s2.x - 0.5 ) * k2, gr = ( hN( HA * P / 0.42, 6u ).x - 0.5 ) * hVu( 0.42, px );
  vec3 c = mix( ${lin(0x2a2724)}, ${lin(0x4f4842)}, clamp( 0.42 + 0.75 * ( nL.x - 0.5 ) + 0.4 * ( nM.x - 0.5 ) + 0.55 * g1 + 0.35 * g2, 0.0, 1.0 ) );
  c *= 1.0 + 0.16 * gr;
  float ru = 0.33 + 0.07 * g1 + 0.09 * g2 + 0.05 * gr, me = 0.78, raye = 0.0, terni = 0.0;
  hPente = tg * ( s1.z * 0.62 * 0.010 * k1 + s2.z * 2.6 * 0.004 * k2 );
  // Poussière d'atelier : à peine un voile sur le dessus.
  c = mix( c, ${lin(0x8b8478)}, 0.05 * smoothstep( 0.25, 1.0, vHaut ) * ( 0.4 + nL.x ) );
  ${marques}
  c = mix( c, ${lin(0xa7a49d)}, clamp( raye, 0.0, 0.85 ) ); ru = mix( ru, 0.36, raye );
  // Lèvre et chanfreins : métal nu, frotté, qui rejoint la calamine en fondu ; au fond du jeu, noir et gras.
  float v = arete * ( 0.75 + 0.5 * nM.x );
  c = mix( c, ${lin(0x8a867f)}, 0.7 * smoothstep( 0.05, 1.0, v ) ); ru = mix( ru, 0.30, v ); me = mix( me, 0.95, v );
  float loin = smoothstep( 0.7, 1.9, px ), cr = smoothstep( 0.3, 1.0, creux );
  c = mix( c, mix( ${lin(0x100e0c)}, ${lin(0x211e1b)}, loin ), 0.94 * cr ); me *= 1.0 - 0.8 * cr; ru = mix( ru, 0.6, cr );
  diffuseColor.rgb = c; roughnessFactor = ru; metalnessFactor = me;
  hDirect = 0.25; hGain = 0.8 * ( 1.0 - 0.9 * cr ); hEclat = 1.2;
  hLustre = ( 1.0 - 0.92 * terni ) * ( 1.0 + 0.6 * g1 + 0.5 * g2 ) * mix( 0.5, 1.12, smoothstep( 0.3, 0.62, 0.45 * nL.x + 0.55 * nM.x ) ) * ( 1.0 - cr );`; // reflet cassé par la calamine (photo)

// Cinq marques en tout, deux ou trois par côté, toutes différentes (la photo en montre autant) ; x depuis le nez, y sur le tour.
const MARQUES = /* glsl */`
  { vec2 q = bMk( U, 1238.0, 9.0, 0.42 ); // frottement gris pâle près de la lèvre, en brins couchés
    float d = length( q / vec2( 21.0, 5.5 ) ), b = hN( vec3( q.x * 0.05, q.y * 1.3, 1.0 ), 11u ).x;
    raye += 0.55 * ( 1.0 - smoothstep( 0.2, 1.0, d + 0.5 * ( nM.x - 0.5 ) ) ) * mix( 0.6, smoothstep( 0.3, 0.75, b ), hVu( 0.8, px ) ); }
  raye += 0.75 * bTrait( bMk( U, 742.0, 41.0, 0.010 ), 92.0, 0.16, px ) * ( 0.5 + 0.5 * s1.x ); // longue rayure de glissement
  { vec2 q = bMk( U, 455.0, 11.0, - 0.7 ); // coup sec : métal nu d'un côté, bourrelet de l'autre
    float d = length( q / vec2( 5.2, 2.1 ) );
    raye += 0.9 * ( 1.0 - smoothstep( 0.55, 1.05, d ) ); terni += 0.4 * ( 1.0 - smoothstep( 0.8, 1.6, d ) ); }
  { vec2 q = bMk( U, 1012.0, - 13.0, 0.1 ); // point de rouille isolé, auréole étirée en long
    float d = length( q / vec2( 7.0, 3.4 ) ) + 0.7 * ( nM.x - 0.5 ) + 0.5 * gr, o = 1.0 - smoothstep( 0.6, 3.0, d ), n = 1.0 - smoothstep( 0.5, 1.0, d );
    c = mix( c, c * vec3( 1.10, 0.90, 0.70 ), 0.8 * o ); c = mix( c, ${lin(0x50382a)} * ( 1.0 + 0.6 * gr ), 0.8 * n ); me *= 1.0 - 0.8 * n; ru = mix( ru, 0.75, max( n, 0.3 * o ) ); terni += 0.7 * n + 0.15 * o; }
  raye += 0.7 * max( bTrait( bMk( U, 402.0, - 41.0, 0.33 ), 15.0, 0.22, px ), 0.8 * bTrait( bMk( U, 409.0, - 37.5, 0.40 ), 9.0, 0.17, px ) );`;

// color ne sert qu'à la tranche des coupes : la teinte des faces est posée plus haut.
export const corps = () => acier('ancrage-tube', { color: 0x3d3833, metalness: 0.78, roughness: 0.33 }, 'oxide', 1.7, { corps: etire(34.925, MARQUES), pars: PARS, attributs, lumiere: filet(0.80, 0.03, 0.13) });
export const tige = () => acier('ancrage-tige', { color: 0x3d3833, metalness: 0.78, roughness: 0.33 }, 'oxide', 1.7, { corps: etire(13, ''), pars: PARS, attributs, lumiere: filet(0.40, 0.02, 0.12) });

// Nez et filet : acier tourné, traits d'outil en travers ; patine olive et graisse brune, sommets de spires frottés.
const tourne = /* glsl */`
  float th = atan( P.z, P.y ), creux = vUsi.x, arete = vUsi.y;
  vec4 nA = hN( HA * ( P * vec3( 0.02, 0.055, 0.055 ) ), 1u ), nB = hT( P / 4.2, 2u );
  float kB = hVu( 4.2, px ), gB = ( nB.x - 0.5 ) * kB, k3 = hVu( 0.55, px ), k4 = hVu( 0.2, px );
  vec4 t3 = hN( vec3( P.x * 3.6, th * 1.1, 3.0 ), 5u ), t4 = hN( vec3( P.x * 9.0, th * 2.0, 7.0 ), 6u );
  float gT = 0.65 * ( t3.x - 0.5 ) * k3 + 0.45 * ( t4.x - 0.5 ) * k4;
  float pat = clamp( 0.45 + 0.9 * ( nA.x - 0.5 ) + 0.35 * gB, 0.0, 1.0 );
  vec3 c = mix( ${lin(0x9c9a92)}, ${lin(0x68645a)}, pat ) * ( 1.0 + 0.3 * gT );
  float ru = 0.25 + 0.12 * pat + 0.10 * gT + 0.08 * gB, me = 0.97;
  hPente = vec3( 1.0, 0.0, 0.0 ) * ( t3.y * 3.6 * 0.0045 * k3 + t4.y * 9.0 * 0.0012 * k4 ) * ( abs( sN.x ) < 0.9 ? 1.0 : 0.0 );
  float v = arete * ( 0.8 + 0.6 * gB + 0.3 * nA.x );
  c = mix( c, ${lin(0xd2cfc6)}, 0.75 * smoothstep( 0.2, 0.95, v ) ); ru = mix( ru, 0.24, v );
  float ra = max( hRaie( vec2( P.x, th * 33.0 ), 11.0, 20u, px, 0.5, 0.0, 0.5 ), hRaie( vec2( P.x, th * 33.0 ), 6.0, 40u, px, 0.35, 0.9, 3.1 ) );
  c = mix( c, ${lin(0xc9c6bd)}, 0.45 * ra * ( 1.0 - creux ) );
  // De loin, les flancs du filet passent sous le pixel : pente et contraste s'y moyennent, sans pointillé.
  float loin = smoothstep( 0.7, 1.9, px ); if ( abs( sN.x ) < 0.9 ) hPente.x += 0.6 * loin * sN.x;
  float cr = smoothstep( 0.12, 0.85, creux * ( 1.0 + 0.35 * gB ) ) * ( 1.0 - 0.4 * loin );
  c = mix( c, ${lin(0x3a352e)}, 0.85 * cr ); me *= 1.0 - 0.4 * cr; ru = mix( ru, 0.45, cr );
  diffuseColor.rgb = c; roughnessFactor = ru; metalnessFactor = me;
  hDirect = 0.25; hGain = mix( 0.78, 0.6, cr ); hEclat = 1.15;
  hLustre = ( 1.0 - 0.85 * cr ) * ( 1.0 - 0.35 * pat ) * ( 1.0 + 0.5 * gT );
  // Face du bout dressée au tour : sillons en rond.
  if ( abs( sN.x ) > 0.9 ) { float rr = length( P.yz ), s5 = hN( vec3( rr * 2.4, 1.0, 4.0 ), 7u ).x - 0.5; diffuseColor.rgb *= 1.0 + 0.35 * s5 * hVu( 0.8, px ); roughnessFactor = 0.36; hLustre = 0.0; }`;
export const usine = () => acier('ancrage-tourne', { color: 0x8a877e, metalness: 0.97, roughness: 0.3 }, 'machined', 1.7, { corps: tourne, attributs, lumiere: filet(1.15, 0.08, 0.30, 0.45) });

// Portée à six pans : acier clair fraisé, oxyde mince gris-vert par nuages, reflets inégaux d'une plage à l'autre.
const fraise = /* glsl */`
  vec3 ft = cross( vec3( 1.0, 0.0, 0.0 ), sN ); float y = dot( P, ft ), creux = vUsi.x, arete = vUsi.y, pan = floor( atan( sN.z, sN.y ) * 0.9549 + 3.5 );
  vec4 nA = hT( P * vec3( 0.045, 0.1, 0.1 ) + pan, 1u ), nB = hT( P / 3.0, 2u ), m = hN( vec3( ( P.x + 0.014 * y * y ) * 1.5, pan, 3.0 ), 5u ), m2 = hN( vec3( ( P.x + 0.014 * y * y ) * 5.0, pan, 9.0 ), 6u );
  float gA = nA.x - 0.5, gB = ( nB.x - 0.5 ) * hVu( 3.0, px ), k = hVu( 1.3, px ), k2 = hVu( 0.4, px ), gM = 0.7 * ( m.x - 0.5 ) * k + 0.4 * ( m2.x - 0.5 ) * k2;
  float ox = clamp( 0.45 + 1.1 * gA + 0.35 * gB + 0.3 * gM, 0.0, 1.0 );
  vec3 c = mix( ${lin(0xbfbeb8)}, ${lin(0x8b8d85)}, ox ) * ( 1.0 + 0.28 * gM );
  float ru = mix( 0.27, 0.46, ox ) + 0.1 * gM + 0.08 * gB, me = mix( 0.98, 0.86, ox );
  hPente = vec3( 1.0, 0.0, 0.0 ) * ( m.y * 1.5 * 0.012 * k + m2.y * 5.0 * 0.003 * k2 ) + nB.yzw * 0.012 * hVu( 3.0, px );
  float v = arete * ( 0.8 + 0.6 * gA + 0.5 * gB ) * ( 1.0 - 0.55 * smoothstep( 0.7, 1.9, px ) );
  c = mix( c, ${lin(0xd8d6cf)}, 0.75 * smoothstep( 0.1, 1.0, v ) ); ru = mix( ru, 0.22, v ); me = mix( me, 1.0, v );
  float ra = max( hRaie( vec2( P.x, y ), 13.0, 20u, px, 0.6, 0.0, 0.35 ), hRaie( vec2( P.x, y ), 7.0, 40u, px, 0.4, 0.5, 3.1 ) );
  c = mix( c, ${lin(0xdedcd4)}, 0.5 * ra );
  float cr = smoothstep( 0.35, 1.0, creux + 0.4 * gA );
  c = mix( c, ${lin(0x2a251f)}, 0.85 * cr ); me *= 1.0 - 0.6 * cr; ru = mix( ru, 0.55, cr );
  diffuseColor.rgb = c; roughnessFactor = ru; metalnessFactor = me;
  float dessus = smoothstep( 0.6, 0.95, vHaut );
  hDirect = 0.35; hGain = mix( mix( 1.15, 0.75, dessus ), 0.45, cr );
  hLustre = ( 1.0 - 0.6 * ox ) * ( 1.0 + 0.6 * gM + 0.4 * gB ) * ( 1.0 - cr );`;
// La face tournée vers la lampe s'éclaire par plages, là où l'oxyde est usé ; les autres restent sourdes (photo).
const face = 'reflectedLight.directSpecular += hSpec * 0.8 * hLustre * hRampe( hN0, hV, normalize( vSurfM * vec3( 1.0, 0.0, 0.0 ) ), hDir( 0.0, 0.9 ), 0.25, 0.6 );';
export const portee = () => acier('ancrage-six-pans', { color: 0xa9a9a2, metalness: 0.95, roughness: 0.35 }, 'machined', 1.7, { corps: fraise, attributs, lumiere: face });
