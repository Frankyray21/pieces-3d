// Teintes de l'unité 2819 d'après ses photos : rouge terni, bâti bruni, poussière de roc.
import * as THREE from 'three';
import { peinture } from '../_machines/peinture.js';

const R = (rust, rs = 11) => ({ rust, rs });
export const C = {
  get bati() { return peinture('bati-2819', 'redRust', 0x5e2a26, R(0.2, 7), { roughness: 0.62, clearcoat: 0.12 }); },
  get rouge() { return peinture('rouge-2819', 'redRust', 0x98201f, R(0.1, 6), { roughness: 0.56, clearcoat: 0.2 }); },
  get vif() { return peinture('rouge-vif-2819', 'redRust', 0xb01a1c, R(0.12, 7), { roughness: 0.48, clearcoat: 0.35 }); },
  get table() { return peinture('table-2819', 'redRust', 0x633a33, R(0.55, 8), { roughness: 0.68, clearcoat: 0.05 }); },
  get fut() { return peinture('fut-2819', 'redRust', 0x4b2f2a, R(0.4), { roughness: 0.6, clearcoat: 0.1 }); },
  get brun() { return peinture('stinger-2819', 'redRust', 0x6e5650, R(0.4), { roughness: 0.62, clearcoat: 0.1 }); },
  get patine() { return peinture('patine-2819', 'redRust', 0xa1877c, R(0.45, 7), { roughness: 0.5, clearcoat: 0 }); },
  get beige() { return peinture('glissiere-2819', 'cream', 0xb3a17f, R(0.1, 4), { roughness: 0.6 }); },
  get gris() { return peinture('gris-moteur-2819', 'lightGrey', 0x9da4ab, null, { roughness: 0.74, clearcoat: 0.04 }); },
  get claire() { return peinture('tole-claire-2819', 'cream', 0xa99c85, R(0.12, 5), { roughness: 0.72, clearcoat: 0 }); },
  get boite() { return peinture('beige-boite-2819', 'cream', 0xc9c3a4, null, { roughness: 0.7 }); },
  get noir() { return peinture('noir-poudreux-2819', 'blackCast', 0x474747, null, { roughness: 0.74, clearcoat: 0 }); },
  get conduite() { return peinture('conduite-2819', 'lightGrey', 0xa09d96, null, { roughness: 0.75, clearcoat: 0 }); },
  get tole() { return peinture('tole-usee-2819', 'redRust', 0x9a8a86, R(0.4, 9), { roughness: 0.6, clearcoat: 0 }); },
  get canard() { return peinture('bleu-vert-2819', 'redRust', 0x2f6c74, R(0.35, 8), { roughness: 0.6, clearcoat: 0.1 }); },
  get acierB() { return peinture('acier-brun-2819', 'castIron', 0x6b5f54); },
  // Embouts et boulons clairs (photos 4 et 5), couronne du pivot en fonte ; la tige a son image à elle (orion.js)
  get embout() { return peinture('embout-2819', 'zinc', 0xb0aba0, null, { roughness: 0.4 }); },
  get boulon() { return peinture('boulon-2819', 'zinc', 0x9a958a, null, { roughness: 0.45 }); },
  get fonte() { return peinture('fonte-2819', 'castIron', 0x55585a); },
  get soudure() { return peinture('soudure-2819', 'redRust', 0xb07d72, R(0.25, 6), { roughness: 0.5, clearcoat: 0 }); },
  get boyau() { return peinture('boyau-noir-2819', 'hose', 0x343433, null, { roughness: 0.72, clearcoat: 0.08 }); },
  get boyauP() { return peinture('boyau-poudreux-2819', 'hose', 0x5d5b57, null, { roughness: 0.85, clearcoat: 0 }); },
  get boyauB() { return peinture('boyau-blanc-2819', 'hose', 0xc4bda8, null, { roughness: 0.8, clearcoat: 0 }); },
  // Nappe du distributeur (photos 4 à 6) : caoutchouc neuf, tresse d'acier apparente, gris clair passé
  get boyauN() { return peinture('boyau-neuf-2819', 'hose', 0x1f2021, null, { roughness: 0.5, clearcoat: 0.25 }); },
  get tresse() { return peinture('tresse-2819', 'zinc', 0x8a8c8b, null, { roughness: 0.5, metalness: 0.65 }); },
  get boyauG() { return peinture('boyau-gris-2819', 'hose', 0x6a6c69, null, { roughness: 0.8, clearcoat: 0 }); },
  get cable() { return peinture('cable-gris-2819', 'plastic', 0x6b6d6b, null, { roughness: 0.75 }); },
  get cableN() { return peinture('cable-noir-2819', 'plastic', 0x2d2d2c, null, { roughness: 0.75 }); },
};
/** Un morceau : repère de la liste, objet, déplacement en vue éclatée, options d'api.part. */
export const piece = (ref, objet, eclat = [0, 0, 0], opt) => ({ ref, objet, eclat, opt });
/** Enregistre une suite de morceaux (même repère : une seule pièce) ; dy : relèvement (la vue d'ensemble pose la machine à y = 0). */
export function poser(api, morceaux, dy = 0) {
  const par = new Map();
  for (const p of morceaux.flat()) { const q = par.get(p.ref); if (q) q.objet.add(p.objet); else { const g = new THREE.Group(); g.add(p.objet); g.position.y = dy; par.set(p.ref, { ...p, objet: g }); } }
  for (const { ref, objet, eclat, opt } of par.values()) api.part(ref, objet, eclat, opt);
}
