// Compléments de matière de la vue d'ensemble (matieres.js, enrichir) : usure des arêtes par plages, éclaboussures au bas des tôles,
// poussière grise des dessus, traces de main aux loquets, rail gras, trous des grilles. Tout se calcule au fragment et pâlit quand le
// détail devient plus mince que le pixel : rien ne clignote de loin.
import * as THREE from 'three';

// zone : [usure des arêtes, éclaboussures et boue du bas, poussière des dessus, genre (0 tôle, 1 patin, 2 rail, 3 cordon, 4 métal)] ;
// mains : [x, y, z, portée] dans le repère de la pièce (loquets, poignées, volets).
const z = (usure, bas, dessus, genre = 0, mains = []) => ({ v: [usure, bas, dessus, genre], mains });
export const PLUS = {
  zones: {
    mat: z(1, 0.3, 0.75, 0, [[-2.45, 0.95, -0.21, 0.2], [-3.55, 1.0, -0.21, 0.16], [-3.55, 1.0, 0.21, 0.16]]),
    assise: z(0.9, 0.5, 0.9), bati: z(1, 1, 0.9, 1), tete: z(0.7, 0.4, 0.8),
    groupe: z(0.8, 1, 0.8, 0, [[-0.19, 0.42, 0.58, 0.13], [-0.19, 0.42, -0.58, 0.13], [-0.56, 1.17, -0.41, 0.15]]),
    water: z(0.85, 1, 0.8, 0, [[0, 1.42, -0.2, 0.11], [-0.42, 0.62, 0.37, 0.1], [0.36, 0.62, 0.37, 0.1]]),
    cordon: z(0, 0.5, 0.4, 3), rail: z(0, 0, 0.1, 2), metal: z(0, 0.5, 0.6, 4),
    coffret: z(0.35, 0.3, 0.5, 0, [[0.38, 0.83, -0.56, 0.09], [0.49, 0.83, -0.56, 0.09]]),
  },
};

const PARS = /* glsl */`
uniform vec4 uPlus; uniform vec4 uMains[ 3 ];
float drH( vec2 p ) { p = fract( p * vec2( 0.1031, 0.1127 ) + 0.37 ); p += dot( p, p.yx + 33.33 ); return fract( p.x * p.y * 7.13 + p.x ); }
// Gouttes de boue : une par case au plus, taille et place au hasard, un peu étirées vers le bas ; part : proportion de cases garnies.
float drGoutte( vec2 q, float c, float part, float g ) {
  vec2 i = floor( q / c ), f = q / c - i; float h = drH( i + g ), k = drH( i * 1.7 + g + 11.0 ), r = 0.07 + 0.2 * k * k;
  float d = length( ( f - 0.3 - 0.4 * vec2( k, drH( i.yx + g + 5.0 ) ) ) * vec2( 1.0, 0.72 ) );
  return step( h, part ) * ( 1.0 - smoothstep( r * 0.7, r, d ) );
}`;
const FRAG = /* glsl */`
{
  float px = max( length( fwidth( sP ) ), 1e-5 ), hP = max( haut - 1.0, 0.0 ), nez = usFace * usNeuf;
  bool rail = uPlus.w > 1.5 && uPlus.w < 2.5; float patin = uPlus.w > 0.5 && uPlus.w < 1.5 ? 1.0 : 0.0;
  if ( rail ) {
    // Bande d'acier : piste polie par la table au milieu, film de graisse sombre sur les bords et au tour des vis, rives grasses.
    float t = abs( abs( sP.z ) - 0.201 ), lx = texture2D( uSurfTex, vec2( sP.x * 0.55, 0.3 + sP.z * 1.4 ) ).b, fil = texture2D( uSurfTex, vec2( sP.x * 0.9, sP.z * 34.0 ) ).a;
    float piste = ( 1.0 - smoothstep( 0.016 + 0.008 * lx, 0.034, t ) ) * smoothstep( 0.6, 0.9, nW.y );
    float gras = clamp( ( 1.0 - piste ) * ( 0.5 + 0.3 * lx ) + piste * 0.12 * smoothstep( 0.45, 0.75, lx ), 0.0, 1.0 ) * nez;
    diffuseColor.rgb *= mix( 0.86, 1.08, fil );
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.045, 0.040, 0.034 ), gras );
    usRug = mix( usRug, 0.36 + 0.14 * nF, gras ); usMet = metalness * ( 1.0 - 0.75 * gras );
  } else {
    // Éclaboussures : voile de boue à bord perdu, dont la hauteur change le long de la tôle, puis gouttes de plus en plus rares.
    float lx = texture2D( uSurfTex, vec2( ( sP.x + sP.z ) * 0.63 + 0.2, 0.41 ) ).b, ly = texture2D( uSurfTex, vec2( ( sP.x - sP.z ) * 2.9, sP.y * 0.8 + 0.1 ) ).b;
    float lim = 0.07 + 0.34 * lx * lx + 0.1 * ( ly - 0.5 ), v = 1.0 - smoothstep( 0.0, lim, hP );
    float boue = uPlus.y * vert * v * v * ( 0.42 + 0.4 * nT );
    float sem = uPlus.y * vert * exp( - hP / 0.2 ), net = 1.0 - smoothstep( 0.004, 0.012, px );
    float g = max( drGoutte( usQ, 0.047, 0.5 * sem, 3.0 ), max( drGoutte( usQ * mat2( 0.8, 0.6, -0.6, 0.8 ), 0.026, 0.62 * sem, 9.0 ), drGoutte( usQ, 0.013, 0.5 * sem, 21.0 ) * ( 1.0 - smoothstep( 0.001, 0.004, px ) ) ) ) * net + 0.09 * sem * ( 1.0 - net );
    boue = max( boue, 0.72 * g );
    // Patins : terre par paquets le long de la tôle, dessus piétiné et essuyé par endroits.
    if ( patin > 0.5 && hP < 0.16 ) {
      float m = texture2D( uSurfTex, vec2( sP.x * 0.8 + 0.13 * sign( sP.z ), 0.63 ) ).b, m2 = texture2D( uSurfTex, usQ * 3.1 + 0.4 ).b;
      float tas = smoothstep( 0.42, 0.78, m * 0.62 + m2 * 0.45 );
      boue = max( boue * ( 0.35 + 0.65 * tas ), tas * ( 0.55 * dessus + 0.62 * vert * ( 1.0 - smoothstep( 0.02, 0.1, hP ) ) ) * ( 0.75 + 0.4 * nT ) );
    }
    boue = clamp( boue, 0.0, 0.85 ) * nez;
    vec3 tb = mix( vec3( 0.118, 0.107, 0.093 ), vec3( 0.082, 0.07, 0.057 ), 0.6 * nM ) * ( 0.85 + 0.3 * nF ) * usTon;
    // Poussière de roche : grise, mince, sur ce qui regarde vers le haut ; un peu plus le long des bords et des têtes de vis.
    float po = uPlus.z * nez * smoothstep( 0.55, 0.96, nW.y ) * ( 0.10 + 0.17 * usVoile + 0.12 * exp( - pow( ( dBord - 0.022 ) / 0.02, 2.0 ) ) );
    // Arêtes : peinture partie jusqu'au métal gris, par bouts ; lèvre d'apprêt. Plus mince que le pixel, elle pâlit.
    float zo = smoothstep( 0.47, 0.68, nM * 0.62 + nL * 0.38 + 0.1 * patin ), la = uPlus.x * zo * ( 0.002 + 0.011 * nC * nC ), al = clamp( la * 1.6 / px, 0.0, 1.0 );
    float us = usPeint * nez * al * ( 1.0 - smoothstep( la * 0.7, la + max( 0.0012, 0.8 * px ), dBord ) ) * step( 0.0004, la );
    float ap = usPeint * nez * al * ( 1.0 - smoothstep( la * 1.3, la * 1.9 + max( 0.002, px ), dBord ) ) * step( 0.0004, la );
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.085, 0.06, 0.056 ), 0.45 * ap );
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.235, 0.228, 0.218 ) * ( 0.8 + 0.4 * nT ), 0.88 * us );
    usRug = mix( usRug, 0.46, us ); usCC *= 1.0 - us; if ( usPeint > 0.5 && us > 0.01 ) usMet = max( usMet, 0.55 * us );
    // Mains : gras sombre et luisant autour des loquets, en touches qui s'étirent vers le bas.
    float ma = 0.0;
    for ( int i = 0; i < 3; i ++ ) if ( uMains[ i ].w > 0.0 ) { vec3 d = ( sP - uMains[ i ].xyz ) / uMains[ i ].w; d.y *= d.y < 0.0 ? 0.65 : 1.0; ma = max( ma, exp( - 1.7 * dot( d, d ) ) ); }
    ma *= nez * clamp( 0.35 + 1.5 * ( nC * 0.6 + nM * 0.4 - 0.3 ), 0.0, 1.0 );
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.035, 0.018, 0.016 ), 0.42 * ma );
    usRug = mix( usRug, 0.4, 0.5 * ma ); usCC *= 1.0 - 0.6 * ma;
    // Cordon : crasse au pied des écailles.
    if ( uPlus.w > 2.5 && uPlus.w < 3.5 ) diffuseColor.rgb *= 0.86 + 0.28 * nT;
    float d = max( boue, po );
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.128, 0.122, 0.112 ) * ( 0.88 + 0.24 * nF ) * usTon, po );
    diffuseColor.rgb = mix( diffuseColor.rgb, tb, boue );
    usRug = mix( usRug, 0.93, min( 1.0, 1.4 * d ) ); usCC *= 1.0 - min( 1.0, 1.7 * d );
    if ( usMet >= 0.0 ) usMet *= 1.0 - d; else if ( d > 0.005 ) usMet = metalness * ( 1.0 - d );
  }
}
roughnessFactor = clamp( usRug, 0.04, 1.0 );`;

// Tôle perforée : trous ronds en quinconce, bord fondu sur un pixel, moyenne unie quand le pas devient plus petit que lui.
const TROUS = /* glsl */`
{
  vec2 u = vSurfP.xy / uPerfo.x, s = vec2( 1.0, 1.7320508 ); float px = max( length( fwidth( u ) ) * 0.75, 1e-4 ), R = uPerfo.y / uPerfo.x;
  vec4 hc = floor( vec4( u, u - vec2( 0.5, 0.8660254 ) ) / s.xyxy ) + 0.5, h = vec4( u - hc.xy * s, u - ( hc.zw + 0.5 ) * s );
  float d = min( length( h.xy ), length( h.zw ) ), trou = mix( clamp( ( R - d ) / px + 0.5, 0.0, 1.0 ), 3.6276 * R * R, smoothstep( 0.45, 0.95, px ) );
  material.diffuseColor = mix( material.diffuseColor, vec3( 0.006 ), trou ); material.specularColor *= 1.0 - trou; material.roughness = mix( material.roughness, 1.0, trou );
  #ifdef USE_CLEARCOAT
    material.clearcoat *= 1.0 - trou;
  #endif
}
#include <lights_fragment_begin>`;

export const avecPlus = {
  cle: (m) => `${m.userData.plus ? '|plus' : ''}${m.userData.perfo ? '|perfo' : ''}`,
  perfore(s, m) {
    if (!m.userData.perfo || !s.fragmentShader.includes('varying vec3 vSurfP')) return;
    s.uniforms.uPerfo = { value: new THREE.Vector2(...m.userData.perfo) };
    s.fragmentShader = s.fragmentShader.replace('varying vec3 vSurfP;', 'varying vec3 vSurfP; uniform vec2 uPerfo;').replace('#include <lights_fragment_begin>', TROUS);
  },
  salir(s, m) {
    const p = m.userData.plus; if (!p) return;
    s.uniforms.uPlus = { value: new THREE.Vector4(...p.v) };
    s.uniforms.uMains = { value: [0, 1, 2].map((i) => new THREE.Vector4(...(p.mains[i] ?? [0, 0, 0, 0]))) };
    s.fragmentShader = s.fragmentShader.replace('uniform vec4 uSale;', `${PARS}\nuniform vec4 uSale;`).replace('roughnessFactor = clamp( usRug, 0.04, 1.0 );', FRAG);
  },
};
