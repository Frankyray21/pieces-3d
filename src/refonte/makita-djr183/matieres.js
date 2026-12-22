// Matières de la scie : grain moulé net, rugosité vivante, rayures rares, poussière dans les joints et sur les dessus,
// lustre là où la main tient l'outil. Surface partagée avec les niveaux (_niveaux/surface.js) ; le creux (positif) ou
// l'arête (négatif) vient de la forme de la coque, calculé par sommet (aSale) et passé dans aFil.x.
import * as THREE from 'three';
import { sale } from '../_niveaux/surface.js';
import { MAT as COMMUN, piece as poser } from '../_scies/coque.js';

const CREUX = 'creux = smoothstep( 0.05, 0.8, vFil.x ); if ( vFil.x < 0.0 ) bord = ( 1.0 + vFil.x ) * 1.6 + 0.09;';
// Poignée (axe à 44°) et arrière du carter : la paume lustre le surmoulage, la poussière n'y tient pas.
const MAIN = `${CREUX} { float u = 0.7193 * M.x - 0.6947 * M.y; poli = smoothstep( 188.0, 215.0, u ) * ( 1.0 - smoothstep( 262.0, 292.0, u ) ) * smoothstep( 200.0, 240.0, M.x ); }`;
const def = (nom, o, r) => () => sale(`djr183-${nom}`, { side: THREE.DoubleSide, ...o }, { fil: true, champ: CREUX, ...r });

export const MAT = {
  turquoise: def('turquoise', { color: 0x22808f, roughness: 0.46, specularIntensity: 0.8 }, { dessus: 0.13, creux: 0.62, usure: 0.1, rayures: 0.5, relief: 0.035, grains: 3.4, teinte: 0.07, rugosite: 0.55, fond: 0x4b9aa6 }),
  gomme: def('gomme', { color: 0x2b2d30, roughness: 0.8, specularIntensity: 0.55 }, { champ: MAIN, dessus: 0.17, creux: 0.6, usure: 0.16, rayures: 0.35, relief: 0.3, grains: 2.6, teinte: 0.2, rugosite: 0.18, fond: 0x4a4b4f }),
  noir: def('noir', { color: 0x151618, roughness: 0.34, specularIntensity: 0.85 }, { dessus: 0.16, creux: 0.6, usure: 0.14, rayures: 0.6, relief: 0.03, grains: 3.2, teinte: 0.12, rugosite: 0.6, fond: 0x3c3d40 }),
  // Tôle du patin : peinture satinée, partie par endroits sur le pli qui frotte le bois.
  tole: def('tole', { color: 0x1d1e21, metalness: 0.25, roughness: 0.36, specularIntensity: 1 }, { dessus: 0.16, creux: 0.7, usure: 0.15, rayures: 0.7, relief: 0.045, grains: 2.8, teinte: 0.16, rugosite: 0.6, fond: 0x707275, metal: 1 }),
  lame: def('lame', { color: 0x2b8798, metalness: 0.25, roughness: 0.36, specularIntensity: 0.9 }, { dessus: 0.1, creux: 0.5, rayures: 1, relief: 0.015, grains: 3, teinte: 0.1, rugosite: 0.7, fond: 0x9da1a3 }),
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
