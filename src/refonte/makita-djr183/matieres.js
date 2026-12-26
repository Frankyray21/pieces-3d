// Matières de la scie : grain moulé net, rugosité vivante, rayures rares, poussière dans les joints et sur les dessus,
// lustre là où la main tient l'outil. Surface partagée avec les niveaux (_niveaux/surface.js) ; le creux (positif) ou
// l'arête (négatif) vient de la forme de la coque, calculé par sommet (aSale) et passé dans aFil.x.
import * as THREE from 'three';
import { sale } from '../_niveaux/surface.js';
import { MAT as COMMUN, piece as poser } from '../_scies/coque.js';

const CREUX = 'creux = smoothstep( 0.05, 0.8, vFil.x ); if ( vFil.x < 0.0 ) bord = ( 1.0 + vFil.x ) * 1.6 + 0.09;';
// Poignée (axe à 44°) et arrière du carter : la paume lustre le surmoulage, la poussière n'y tient pas.
const MAIN = `${CREUX} { float u = 0.7193 * M.x - 0.6947 * M.y; poli = smoothstep( 188.0, 215.0, u ) * ( 1.0 - smoothstep( 262.0, 292.0, u ) ) * smoothstep( 200.0, 240.0, M.x ); }`;
// Dents : la peinture y part aux premières coupes, l'acier paraît sur un à deux millimètres, inégalement.
const DENTS = `${CREUX} if ( M.x < 9.0 ) bord = M.y + 11.1;`;
// Sciure : poudre pâle prise dans les joints et derrière le sabot, quelques éclats de moins d'un millimètre sur les dessus,
// plus rares vers la poignée ; de loin, chaque case se fond en sa teinte moyenne.
const SCIURE = (part) => /* glsl */`{
  float cS = 1.0 - smoothstep( 20.0, 230.0, M.x ), tas = smoothstep( 0.45, 0.8, 0.6 * nB( MT * 0.09 + 51.0 ) + 0.4 * nB( MT * 0.31 + 17.0 ) );
  float dS = ${part.toFixed(2)} * clamp( ( 0.03 + 0.2 * cS ) * smoothstep( 0.45, 0.95, haut ) * ( 0.25 + 1.5 * tas ) + creux * ( 0.06 + 0.5 * cS ), 0.0, 1.0 ), aS = 0.0;
  for ( int k = 0; k < 2; k ++ ) {
    float tS = k == 0 ? 1.15 : 0.62; vec2 gS = Q / tS + float( k ) * 5.7, iS = floor( gS ), fS = gS - iS - 0.5;
    float hS = nH( vec3( iS, 4.9 ) ), an = hS * 6.283; fS -= 0.42 * ( vec2( nH( vec3( iS, 6.1 ) ), nH( vec3( iS, 8.7 ) ) ) - 0.5 );
    fS = vec2( dot( fS, vec2( cos( an ), sin( an ) ) ), dot( fS, vec2( - sin( an ), cos( an ) ) ) ) / ( vec2( 0.3, 0.15 ) * ( 0.5 + 0.9 * nH( vec3( iS, 1.3 ) ) ) );
    aS = max( aS, mix( 0.14 * dS, step( nH( vec3( iS, 2.3 ) ), dS ) * ( 1.0 - smoothstep( 0.7, 1.0 + 7.0 * px / tS, length( fS ) ) ), nVu( 2.4 / tS, px ) ) );
  }
  float poS = nB( MT * 3.1 + 9.0 );
  aS = max( 0.8 * aS, clamp( 1.5 * dS * dS + 0.5 * dS * ( poS - 0.35 ), 0.0, 0.6 ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.50, 0.38, 0.245 ), aS ); roughnessFactor = mix( roughnessFactor, 0.95, aS ); metalnessFactor *= 1.0 - aS; nCC *= 1.0 - aS;
}`;
const def = (nom, o, r) => () => sale(`djr183-${nom}`, { side: THREE.DoubleSide, ...o }, { fil: true, champ: CREUX, apres: SCIURE(1), ...r });

export const MAT = {
  turquoise: def('turquoise', { color: 0x2c808d, roughness: 0.46, specularIntensity: 0.8 }, { dessus: 0.16, creux: 0.62, usure: 0.1, rayures: 0.36, relief: 0.035, grains: 3.4, teinte: 0.07, rugosite: 0.55, fond: 0x4b9aa6 }),
  gomme: def('gomme', { color: 0x373a3e, roughness: 0.8, specularIntensity: 0.55 }, { champ: MAIN, dessus: 0.17, creux: 0.6, usure: 0.16, rayures: 0.35, relief: 0.3, grains: 2.6, teinte: 0.2, rugosite: 0.18, fond: 0x55575b }),
  noir: def('noir', { color: 0x151618, roughness: 0.34, specularIntensity: 0.85 }, { dessus: 0.16, creux: 0.6, usure: 0.14, rayures: 0.6, relief: 0.03, grains: 3.2, teinte: 0.12, rugosite: 0.6, fond: 0x3c3d40 }),
  // Tôle du patin : peinture satinée, partie par endroits sur le pli qui frotte le bois.
  tole: def('tole', { color: 0x1d1e21, metalness: 0.25, roughness: 0.36, specularIntensity: 1 }, { dessus: 0.14, creux: 0.6, usure: 0.13, rayures: 0.22, relief: 0.03, grains: 2.8, teinte: 0.12, rugosite: 0.5, fond: 0x66696c, metal: 1 }),
  // Lame : peinture satinée, un peu plus pâle que le carter (P01).
  lame: def('lame', { color: 0x37808e, metalness: 0.05, roughness: 0.62, specularIntensity: 0.4 }, { champ: DENTS, apres: SCIURE(0.3), dessus: 0.08, creux: 0.5, usure: 0.75, rayures: 0.55, relief: 0.012, grains: 3, teinte: 0.08, rugosite: 0.5, fond: 0x8c9093, metal: 1 }),
  bleu: def('bleu', { color: 0x3a47b8, roughness: 0.42, specularIntensity: 0.7 }, { dessus: 0.14, creux: 0.6, usure: 0.12, rayures: 0.4, relief: 0.03, grains: 3.2, teinte: 0.08, rugosite: 0.5, fond: 0x7680cc }),
  creux: COMMUN.creux,
  encre: COMMUN.encre,
};

/** Maillage d'une pièce, avec sa saleté par sommet. */
export function piece(geo, m) {
  const a = geo.attributes.aSale;
  if (a && !geo.attributes.aFil) {
    const f = new Float32Array(a.count * 2);
    for (let i = 0; i < a.count; i++) f[i * 2] = a.getX(i);
    geo.setAttribute('aFil', new THREE.BufferAttribute(f, 2));
  }
  return poser(geo, m);
}
