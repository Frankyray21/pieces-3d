// Matières du niveau. Flancs : poudre cuite jaune sur profilé filé, dont les lignes de filière étirent le reflet en long ;
// traces de mains, éraflures et usure des arêtes posées surtout autour des poignées, différentes sur chaque flanc. Faces de
// mesure : aluminium nu, traits de fraise irréguliers. Noirs : plastique des cadres, caoutchouc des poignées et des embouts.
// Fioles : acrylique dont les reflets restent pleins, quoique transparent.
// Repère (mm) : x le long du niveau, y vers le haut (0 à 60), z en travers.
import { acier, lin } from '../_tubes/acier.js';

const PARS = /* glsl */`
float fArr( vec2 p, vec2 b, float r ) { vec2 q = abs( p ) - b + r; return length( max( q, 0.0 ) ) + min( max( q.x, q.y ), 0.0 ) - r; }
// Éraflure posée : centre, demi-longueur, angle, demi-largeur, flèche.
float fRaye( vec2 p, vec2 c, float l, float a, float e, float k, float px ) {
  vec2 u = vec2( cos( a ), sin( a ) ), f = p - c; float t = dot( f, u ), n = dot( f, vec2( - u.y, u.x ) ) + k * t * t / l;
  return ( 1.0 - smoothstep( e, e + max( px, 0.05 ), abs( n ) ) ) * min( 1.0, 2.0 * e / max( px, 1e-4 ) ) * ( 1.0 - smoothstep( 0.45, 1.0, abs( t ) / l ) );
}
// Trace de doigt : ovale fondu.
float fDoigt( vec2 p, vec2 c, vec2 r, float a ) {
  vec2 u = vec2( cos( a ), sin( a ) ), f = p - c;
  return 1.0 - smoothstep( 0.25, 1.0, length( vec2( dot( f, u ), dot( f, vec2( - u.y, u.x ) ) ) / r ) );
}`;

const n = (v) => (Number.isInteger(v) ? v.toFixed(1) : String(v));
/** Marques posées à la main sur un flanc ; s = 1 devant, −1 derrière ; x de gauche à droite, vu de face. */
const posees = (liste, fn) => liste.map(([s, x, y, ...r]) => fn(`step( 0.0, ${n(s)} * sz )`, `vec2( ${n(x)}, ${n(y)} )`, r.map(n))).join('\n  ');
const DOIGTS = [
  [1, -333, 52.6, 4.6, 6.0, 0.2, 0.9], [1, -314, 53.2, 4.8, 5.4, 0.1, 1], [1, -294, 53.0, 4.7, 5.8, -0.1, 0.8], [1, -276, 52.0, 4.2, 5.2, -0.25, 0.6], [1, -236, 24, 8.5, 12, 0.5, 0.8],
  [1, 262, 8.0, 5, 6.5, 0.3, 0.7], [1, 281, 7.4, 4.8, 5.6, 0.1, 0.8], [1, 372, 38, 8, 11, -0.4, 0.75], [1, 70, 41, 6, 8.5, 0.6, 0.6],
  [-1, -322, 53.0, 4.7, 5.6, 0.15, 0.9], [-1, -303, 53.4, 4.8, 5.2, 0, 0.9], [-1, -283, 52.6, 4.5, 5.8, -0.2, 0.7], [-1, -372, 30, 8, 12, 0.35, 0.8],
  [-1, 288, 52.4, 4.6, 6, 0.2, 0.8], [-1, 308, 53.0, 4.8, 5.4, 0, 0.7], [-1, 236, 22, 8.5, 11, -0.5, 0.8], [-1, -66, 20, 6, 8, 0.4, 0.5],
];
const RAYES = [
  [1, -399, 41, 27, 0.1, 0.42, 0.05], [1, -391, 37, 15, 0.16, 0.14, 0.1], [1, -214, 14, 20, -0.35, 0.2, 0.08], [1, -139, 45, 34, 0.05, 0.16, -0.04], [1, 118, 17, 24, 0.22, 0.38, 0.05], [1, 214, 47, 14, -0.8, 0.2, 0.1], [1, 401, 20, 31, -0.07, 0.4, 0.03], [1, 452, 44, 12, 1.0, 0.16, 0.1],
  [-1, -438, 18, 26, 0.12, 0.42, 0.06], [-1, -221, 44, 21, -0.2, 0.36, 0.08], [-1, -118, 13, 30, 0.04, 0.18, -0.05], [-1, 97, 46, 13, 0.7, 0.18, 0.1], [-1, 171, 25, 27, -0.15, 0.4, 0.05], [-1, 389, 40, 22, 0.3, 0.2, 0.06], [-1, 397, 36, 11, 0.36, 0.14, 0.1],
];

const poudre = /* glsl */`
  float sz = P.z < 0.0 ? - 1.0 : 1.0, h = P.y - 30.0, ax = abs( P.x ), face = step( 0.7, abs( sN.z ) ) * step( 14.5, abs( P.z ) );
  vec2 p = vec2( P.x * sz, P.y );
  float dP = fArr( vec2( ax - 300.0, h ), vec2( 60.0, 16.0 ), 16.0 ) - 2.5;
  float dF = min( fArr( vec2( ax, h ), vec2( 48.0, 17.0 ), 6.0 ), fArr( vec2( ax - 522.6, h ), vec2( 23.0, 20.0 ), 6.0 ) ) - 2.5;
  vec4 nA = hN( vec3( p.x / 190.0, p.y / 60.0, sz * 3.3 ), 1u ), nB = hT( vec3( p, sz * 40.0 ) / 13.0, 2u ), nC = hT( P / 2.4, 3u ), nD = hN( HA * P / 0.8, 4u );
  float kB = hVu( 13.0, px ), kC = hVu( 2.4, px ), kD = hVu( 0.8, px ), gB = ( nB.x - 0.5 ) * kB, gC = ( nC.x - 0.5 ) * kC, gD = ( nD.x - 0.5 ) * kD;
  // Lignes de filière : elles filent d'un bout à l'autre du profilé, sous la peinture.
  vec4 f1 = hN( vec3( p.x / 1400.0, p.y / 8.5, sz * 9.3 ), 11u ), f2 = hN( vec3( p.x / 900.0, p.y / 2.3, sz * 5.7 ), 12u );
  float k2 = hVu( 2.3, px ), filiere = ( f1.x - 0.5 ) + 0.45 * ( f2.x - 0.5 ) * k2;
  hPente = nC.yzw * 0.010 * kC + ( nD.yzw * HA ) * 0.012 * kD; hPente.y += - 0.0009 * h + 0.004 * f1.z + 0.004 * f2.z * k2;
  vec3 c = ${lin(0xf7cf12)} * ( 1.0 + 0.05 * ( nA.x - 0.5 ) + 0.02 * filiere + 0.03 * gB + 0.05 * gC + 0.06 * gD );
  float ru = 0.46 + 0.05 * gB + 0.10 * gC, me = 0.0;
  // Mains : voile gris autour des trous de main, doigts au-dessus et sur les côtés.
  float dg = 0.0;
  ${posees(DOIGTS, (s, c, [rx, ry, a, f]) => `dg = max( dg, ${s} * ${f} * fDoigt( p, ${c}, vec2( ${rx}, ${ry} ), ${a} ) );`)}
  dg *= 0.75 + 0.5 * nB.x;
  float ma = exp( - pow( max( dP, 0.0 ) / 17.0, 1.5 ) ) * smoothstep( 0.2, 0.8, 0.5 * nB.x + 0.5 * hT( vec3( p, sz * 17.0 ) / 31.0, 5u ).x );
  float sal = clamp( 0.55 * dg + 0.55 * ma, 0.0, 1.0 );
  // Poussière : au pied des cadres et des embouts, au ras de la semelle du bas.
  float d = max( min( dP, dF ), 0.0 ), w = max( 0.5, 0.75 * px ), pied = exp( - d / w ) * 0.5 / w + 0.26 * exp( - d / 6.0 ) * ( 0.5 + nB.x );
  float bout = ( ${(584.6).toFixed(1)} - ax ), bas = exp( - ( P.y - 2.5 ) / 5.0 ) * ( 0.4 + 0.9 * nB.x );
  pied = max( pied, 0.7 * exp( - max( bout, 0.0 ) / max( 0.9, 0.75 * px ) ) + 0.2 * exp( - max( bout, 0.0 ) / 7.0 ) );
  // Éraflures : quelques-unes posées, plus nombreuses près des mains ; de très fines, au hasard.
  float ra = 0.0;
  ${posees(RAYES, (s, c, [l, a, e, k]) => `ra = max( ra, ${s} * fRaye( p, ${c}, ${l}, ${a}, ${e}, ${k}, px ) );`)}
  float rf = max( hRaie( p + sz * 71.0, 47.0, 31u, px, 0.35, 0.05, 0.5 ), hRaie( p - sz * 37.0, 17.0, 32u, px, 0.10 + 0.22 * ma, 0.4, 3.1 ) );
  // Arêtes : la poudre s'use contre la semelle, par plages irrégulières.
  float b = 27.5 - abs( h ), ct = h > 0.0 ? 1.0 : 2.0;
  float e1 = hN( vec3( p.x / 67.0, ct * 7.3, sz * 3.7 ), 21u ).x, e2 = hN( vec3( p.x / 9.0, ct * 5.3 + p.y / 12.0, sz * 3.7 ), 22u ).x, e3 = hN( vec3( p / 1.6, sz * 9.7 ), 23u ).x;
  float larg = 0.05 + 1.9 * smoothstep( 0.60, 0.86, 0.6 * e1 + 0.4 * e2 ) * ( 0.3 + e2 ) + 0.5 * ( e3 - 0.5 ) * hVu( 1.6, px );
  // Une usure plus étroite que le pixel s'efface au lieu de se couper en tirets.
  float pb = max( fwidth( P.y ), 1e-3 ), nu = face * ( 1.0 - smoothstep( larg, larg + max( 0.8 * pb, 0.06 ), b ) ) * smoothstep( 0.25, 1.0, larg / max( pb, 0.02 ) );
  sal *= face; pied *= face; bas *= face; ra *= face; rf *= face; nu = max( nu, 1.0 - step( 13.5, abs( P.z ) ) );   // dedans du caisson : aluminium brut
  c = mix( c, vec3( 0.42, 0.36, 0.18 ), 0.42 * sal );
  c = mix( c, ${lin(0x9c8a5a)}, clamp( 0.55 * pied + 0.22 * bas, 0.0, 0.7 ) * ( 0.85 + 0.6 * gC ) );
  c = mix( c, ${lin(0xffe98a)}, 0.35 * rf ); c = mix( c, ${lin(0xe6d9a8)}, 0.55 * ra ); ru = mix( ru, 0.62, max( ra, max( 0.6 * sal, pied ) ) );
  c = mix( c, ${lin(0xc9cbcc)} * ( 0.85 + 0.3 * e3 ), nu ); me = 0.25 * nu; ru = mix( ru, 0.42, nu );
  diffuseColor.rgb = c; roughnessFactor = ru; metalnessFactor = me;
  hCC = ( 1.0 - nu ) * ( 1.0 - 0.6 * sal ) * ( 1.0 - 0.8 * min( pied, 1.0 ) ) * ( 1.0 - 0.6 * ra );
  // Le profilé est à peine bombé : une seule bande claire, large et douce, que la filière raie en long.
  float bd = ( h - 5.0 ) / 13.0;
  hLustre = face * hCC * ( 0.30 + 0.70 * exp( - bd * bd ) ) * ( 1.0 + 0.55 * filiere + 0.3 * ( nA.x - 0.5 ) );
  totalEmissiveRadiance += c * 0.10 * face * ( 1.0 - 0.5 * nu );`;
// Reflet d'une longue rampe, bas devant le niveau : il s'étire sur le flanc et s'éteint vers le bout éloigné.
const reflet = /* glsl */`{
  vec3 a = normalize( vSurfM * vec3( 1.0, 0.0, 0.0 ) ), r = reflect( - hV, hN0 ); float l = abs( dot( r, a ) ) - 0.14;
  reflectedLight.directSpecular += vec3( 0.105, 0.098, 0.066 ) * hLustre * hRampe( hN0, hV, a, hDir( 0.6, - 0.38 ), 0.03, 0.46 ) * ( 0.22 + 0.78 * exp( - l * l / 0.085 ) );
}`;

const fraisee = /* glsl */`
  float hs = P.y > 30.0 ? 1.0 : - 1.0, sz = P.z < 0.0 ? - 1.0 : 1.0, q = 30.0 - abs( P.y - 30.0 ), e = 15.0 - abs( P.z );
  float mes = step( 0.9, abs( sN.y ) ) * step( q, 1.0 ), cote = step( 0.9, abs( sN.z ) );
  // Arête cassée de 0,5 mm. De près, l'arrondi se voit ; de loin, le chant entier de la semelle porte un ton clair et égal, et
  // seulement du côté tourné vers l'œil : ni pointillé, ni liseré sombre derrière.
  float te = mes > 0.5 ? e : q, tp = max( fwidth( te ), 1e-3 ), pr = cote + mes > 0.5 ? 1.0 - smoothstep( 0.0, max( 1.6 * tp, 0.4 ), te - 0.5 ) : 1.0;
  float vis = smoothstep( 0.05, 0.4, dot( normalize( vSurfM * vec3( 0.0, hs, sz ) ), normalize( vViewPosition ) ) );
  float loin = smoothstep( 0.45, 1.1, tp ), casse = ( 1.0 - cote - mes ) * loin, lu = mix( pr * min( 1.0, 0.9 / max( 1.6 * tp, 0.4 ) ), 0.42 * cote, loin );
  float inc = cote + mes > 0.5 ? mix( cote, 0.5, pr * hVu( 1.1, tp ) ) : 0.5;
  // Traits de fraise : arc très ouvert, avance inégale ; chaque taille s'efface avant de passer sous le pixel.
  float u = P.x + P.z * P.z / 320.0, pu = max( fwidth( u ), 1e-4 ), k1 = hVu( 1.0, pu ), k2 = hVu( 3.4, pu ), k3 = hVu( 12.0, pu );
  vec4 m1 = hN( vec3( u, P.z / 70.0, hs * 3.3 ), 41u ), m2 = hN( vec3( u / 3.4, P.z / 90.0, hs * 5.3 ), 42u ), m3 = hN( vec3( u / 12.0, P.z / 110.0, hs * 7.3 ), 43u );
  float m4 = hN( vec3( u / 83.0, P.z / 60.0, hs * 9.3 ), 44u ).x;
  float st = mes * ( ( m1.x - 0.5 ) * 0.42 * k1 + ( m2.x - 0.5 ) * 0.34 * k2 + ( m3.x - 0.5 ) * 0.22 * k3 ) + ( m4 - 0.5 ) * 0.12;
  vec3 c = ${lin(0xbcc3c9)} * ( 1.0 + st );
  float ru = 0.40 + 0.10 * st, me = mix( 0.80, 0.55, cote );
  vec3 pe = vec3( mes * ( m1.y * 0.030 * k1 + m2.y * 0.014 * k2 + m3.y * 0.008 * k3 ), 0.0, 0.0 );
  // Frottement sur l'ouvrage : fines rayures en long ; coups sur les arêtes, rares et inégaux.
  float ra = max( hRaie( vec2( P.x, P.z + hs * 90.0 ), 57.0, 45u, px, 0.55, 0.0, 0.05 ), hRaie( vec2( P.x, P.z - hs * 40.0 ), 23.0, 46u, px, 0.3, 0.0, 0.35 ) ) * mes;
  c *= 1.0 - 0.22 * ra; ru += 0.08 * ra;
  float ca = P.x / 96.0 + hs * 13.1 + sz * 37.7; ivec3 ic = ivec3( int( floor( ca ) ), 5, 9 ); float h3 = hH( ic, 53u ), r0 = 0.7 + 1.8 * h3 * h3;
  float dx = ( fract( ca ) - 0.25 - 0.5 * hH( ic, 52u ) ) * 96.0, ch = ( 1.0 - smoothstep( 0.5, 1.0, length( vec2( dx, 1.3 * ( e * mes + q * cote ) ) ) / r0 ) ) * step( hH( ic, 51u ), 0.5 ) * hVu( 2.4, px );
  c *= 1.0 - 0.35 * ch; ru += 0.15 * ch;
  // Voile gris de manutention, un peu plus fort aux bouts ; crasse contre les embouts.
  float bt = max( 584.6 - abs( P.x ), 0.0 ), cr = 0.75 * exp( - bt / max( 0.8, 0.7 * px ) ) + 0.12 * exp( - bt / 30.0 ) + 0.05;
  c = mix( c, ${lin(0x6d6c6a)}, cr ); me *= 1.0 - 0.7 * cr; ru = mix( ru, 0.62, cr );
  if ( abs( sN.x ) < 0.5 && q < 2.4 ) { float an = inc * 1.5708; hNorm = normalize( vec3( 0.7 * ch * sign( dx ), hs * cos( an ), sz * sin( an ) ) - pe ); }
  diffuseColor.rgb = c; roughnessFactor = ru; metalnessFactor = me;
  float plat = mes * smoothstep( 0.5, 0.95, vHaut ) * ( 1.0 - 2.0 * inc );
  hLustre = max( step( q, 2.4 ), cote ) * step( abs( sN.x ), 0.5 ) * lu * vis * step( 0.0, hs ) * ( 1.0 - 0.6 * ch ); hDirect = mix( 1.0, 0.30, plat ) * ( 1.0 - 0.8 * casse ); hGain = mix( 1.0, 0.72, plat ) * ( 1.0 - 0.5 * casse );`;
const filet = /* glsl */`
  reflectedLight.directSpecular += vec3( 0.32, 0.325, 0.33 ) * hLustre;`;

/** Plastique ou caoutchouc noir : grain moulé, poussière sur les dessus et au pied des rebords, arrondis qui prennent la lumière. */
const noir = (teinte, ru, propre) => /* glsl */`
  vec4 nB = hT( P / 9.0, 2u ), nC = hT( P / 1.7, 3u ), nD = hN( HA * P / 0.55, 4u );
  float kC = hVu( 1.7, px ), kD = hVu( 0.55, px ), gB = ( nB.x - 0.5 ) * hVu( 9.0, px ), gC = ( nC.x - 0.5 ) * kC, gD = ( nD.x - 0.5 ) * kD, frotte = 0.0, po = 0.0, ombre = 0.0;
  vec3 c = ${lin(teinte)} * ( 1.0 + 0.2 * gB + 0.25 * gC + 0.25 * gD );
  float ru = ${n(ru)} + 0.1 * gB + 0.1 * gC;
  hPente = nC.yzw * 0.018 * kC + ( nD.yzw * HA ) * 0.030 * kD;
  ${propre}
  float ra = hRaie( Q, 23.0, 61u, px, 0.4, 0.2, 3.1 );
  c = mix( c, ${lin(0x6c6d6e)}, clamp( 0.35 * frotte + 0.25 * ra, 0.0, 0.6 ) ); c *= 1.0 - 0.7 * ombre;
  po = clamp( po + 0.025 + 0.05 * smoothstep( 0.45, 0.95, vHaut ) * ( 0.85 + 0.3 * nB.x ), 0.0, 0.7 );
  c = mix( c, ${lin(0x7f8388)}, po * ( 0.8 + 0.5 * gC ) ); ru = mix( ru, 0.8, 0.8 * po );
  float gr = smoothstep( 0.45, 0.95, vHaut ); hGain *= 1.0 - 0.45 * gr; hDirect = 1.0 - 0.45 * gr;   // dessus vus en rasant : pas de voile clair
  diffuseColor.rgb = c; roughnessFactor = ru;`;
const rebord = /* glsl */`
  float z = abs( sN.z ), dehors = step( 14.0, abs( P.z ) ), ar = dehors * smoothstep( 0.10, 0.35, z ) * ( 1.0 - smoothstep( 0.90, 0.995, z ) );
  frotte = ar * ( 0.35 + 0.9 * nB.x ); po = 0.55 * exp( - max( abs( P.z ) - 15.0, 0.0 ) / max( 0.18, 0.3 * px ) ) * step( 14.99, abs( P.z ) ) * ( 1.0 - smoothstep( 0.2, 0.5, z ) );
  hLustre = ar; hGain = 1.0 + 0.9 * ar;`;
const gomme = /* glsl */`
  float x = abs( P.x ) - 584.6, ez = 16.0 - abs( P.z ), ey = 29.5 - abs( P.y - 30.0 ), ex = 25.0 - x;
  float ar = max( 1.0 - smoothstep( 1.5, 5.0, ez + ey ), 1.0 - smoothstep( 2.0, 6.0, ex + min( ez, ey ) ) );
  frotte = ar * ( 0.25 + 1.0 * nB.x ); ombre = max( smoothstep( 3.2, 3.6, x ) * ( 1.0 - smoothstep( 4.6, 5.0, x ) ), 1.0 - smoothstep( 0.1, 0.45, x ) );
  po = 0.10 * ( 1.0 - smoothstep( 5.0, 9.0, x ) ) * nB.x; hLustre = 0.35 + 0.65 * ar; hGain = 1.0 + 0.5 * ar;`;
// Lumière douce du dessus, de face : un filet sur chaque arrondi tourné vers elle.
const doux = (f) => /* glsl */`{ float t = max( dot( hN0, hDir( 0.25, 0.95 ) ), 0.0 ); reflectedLight.directSpecular += vec3( ${n(f)} ) * hLustre * t * t * t; }`;

/** Acrylique : la matière ne se voit presque pas, ses reflets si. L'opacité suit la force du reflet. */
const verre = (fond) => /* glsl */`
  float fa = abs( dot( normalize( vSurfM * sN ), normalize( vViewPosition ) ) ), bo = pow( 1.0 - fa, 3.0 ), tr = 1.0 - step( 0.6, abs( sN.z ) );
  ${fond}`;
const plein = (reflet) => /* glsl */`{
  ${reflet}
  vec3 sp = reflectedLight.directSpecular + reflectedLight.indirectSpecular; float a0 = diffuseColor.a, a1 = clamp( a0 + max( sp.r, max( sp.g, sp.b ) ) * ( 1.0 - a0 ), 0.02, 1.0 );
  reflectedLight.directDiffuse *= a0 / a1; reflectedLight.indirectDiffuse *= a0 / a1; reflectedLight.directSpecular /= a1; reflectedLight.indirectSpecular /= a1; diffuseColor.a = a1;
}`;

const nue = { attributs: {}, pars: PARS };
export const jaune = () => acier('niveau-jaune', { color: 0xf6cf10, metalness: 0, roughness: 0.46, clearcoat: 0.45, clearcoatRoughness: 0.32 }, 'paint', 1.0, { ...nue, corps: poudre, lumiere: reflet });
export const fraise = () => acier('niveau-fraise', { color: 0xc3c5c6, metalness: 1, roughness: 0.38 }, 'machined', 1.25, { ...nue, corps: fraisee, lumiere: filet });
export const plastique = () => acier('niveau-plastique', { color: 0x222326, metalness: 0, roughness: 0.48 }, 'plastic', 1.2, { ...nue, corps: noir(0x1f2023, 0.46, rebord), lumiere: doux(0.32) });
export const caoutchouc = () => acier('niveau-caoutchouc', { color: 0x2a2b2d, metalness: 0, roughness: 0.68 }, 'rubber', 1.2, { ...nue, corps: noir(0x26272a, 0.62, rebord), lumiere: doux(0.28) });
export const embouts = () => acier('niveau-embout', { color: 0x2d2e31, metalness: 0, roughness: 0.7 }, 'rubber', 1.2, { ...nue, corps: noir(0x2c2d30, 0.66, gomme), lumiere: doux(0.12) });
const CLAIR = { metalness: 0, roughness: 0.05, transparent: true, depthWrite: false };
export const plaque = () => acier('niveau-plaque', { color: 0xe4f3ec, ...CLAIR }, 'plastic', 1.0, { ...nue,
  corps: verre(`diffuseColor = vec4( mix( vec3( 0.75, 0.90, 0.82 ), vec3( 0.24, 0.52, 0.38 ), tr ), mix( 0.03 + 0.07 * bo, 0.45, tr ) ); hGain = 0.8;`),
  // Une rampe se mire en biais dans la plaque : c'est elle qui montre qu'il y a un « verre ».
  lumiere: plein(`vec3 r = reflect( - hV, hN0 ), d = hDir( 0.62, - 0.30 ); float t = dot( r, normalize( cross( d, hDir( 0.0, 1.3 ) ) ) ) * 6.0 + dot( r, hDir( 0.0, 1.5708 ) ) * 3.0; t = fract( t ); reflectedLight.directSpecular += vec3( 0.13, 0.14, 0.14 ) * smoothstep( 0.30, 0.36, t ) * ( 1.0 - smoothstep( 0.62, 0.68, t ) ) * step( 0.6, abs( dot( hN0, normalize( vSurfM * vec3( 0.0, 0.0, 1.0 ) ) ) ) );`) });
export const tube = () => acier('niveau-tube', { color: 0xe4f3ec, ...CLAIR }, 'plastic', 1.0, { ...nue,
  // Bord du tube : jugé autour de l'axe de la fiole, qui reste ainsi lisible de biais.
  corps: verre(`vec3 A = normalize( vSurfM * vec3( 1.0, 0.0, 0.0 ) ), W = normalize( vViewPosition ); fa = abs( dot( normalize( vSurfM * sN ), normalize( W - A * dot( W, A ) ) ) ); bo = pow( 1.0 - fa, 3.0 ); hGain = 0.6;
    diffuseColor = vec4( mix( vec3( 0.80, 0.92, 0.66 ), vec3( 0.30, 0.48, 0.16 ), bo ), 0.02 + 0.30 * bo );`), lumiere: plein('') });
