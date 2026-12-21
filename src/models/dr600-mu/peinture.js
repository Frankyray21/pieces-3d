// Matières propres à la DR600-MU (clones : les matières communes ne changent pas).
// Jaune chaud de machine de chantier, satiné et inégal, au lieu du jaune citron verni de la palette : c'est le jaune du
// logo DR600 (toutes les pages du manuel). Pneus : gomme en service, pavés lisibles (profil d'usure « pneu »).
import * as THREE from 'three';
import { withFinish } from '../../viewer/materials.js';

export const JAUNE_DR = withFinish(new THREE.MeshPhysicalMaterial({
  color: 0xf4c110, metalness: 0, roughness: 0.46, specularIntensity: 1, clearcoat: 0.55, clearcoatRoughness: 0.24,
  polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, name: 'yellow',
}), 'paint', { tint: 0.14, rough: 0.3, wave: 0.008 });

/** Repeint l'objet et marque ses pneus. */
export function peint(o) {
  o.traverse((m) => {
    if (!m.isMesh) return;
    if (m.material.name === 'yellow') m.material = JAUNE_DR;
    else if (m.material.name === 'pneu') m.userData.usureProfil = { graisse: 0.05, frotte: 0.6, neuve: false, pneu: true };
  });
  return o;
}

/** Enveloppe un assemblage : tout ce qu'il pose est repeint. */
export const enJaune = (f) => (api, opts) => f({ ...api, part: (r, o, ...a) => api.part(r, peint(o), ...a), add: (o) => api.add(peint(o)) }, opts);
