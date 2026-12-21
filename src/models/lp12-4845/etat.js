// État de l'unité 4845 (matières locales, les communes ne changent pas) : rouge MRI terni et un peu inégal (photos au
// front : plus sombre et plus terne que le rouge de la palette), pneus en service gris de boue, bas de machine et dessus
// poussiéreux. Peinture intacte : aucune photo ne montre d'éclats ni de rouille sur les tôles peintes.
import * as THREE from 'three';
import { withFinish } from '../../viewer/materials.js';
import { usureCubex } from '../../viewer/usure.js';

export const ROUGE_4845 = withFinish(new THREE.MeshPhysicalMaterial({
  color: 0xa01319, metalness: 0, roughness: 0.48, specularIntensity: 1, clearcoat: 0.42, clearcoatRoughness: 0.3,
  polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, name: 'red',
}), 'paint', { tint: 0.16, rough: 0.32, wave: 0.008 });

/** Rouge de l'unité sur tout ce qui est peint du rouge de la palette. */
export function rougir(o) {
  o.traverse((m) => {
    if (!m.isMesh) return;
    if (Array.isArray(m.material)) m.material = m.material.map((x) => (x.name === 'red' ? ROUGE_4845 : x));
    else if (m.material.name === 'red') m.material = ROUGE_4845;
  });
  return o;
}

/** Saleté de la vue de transport, posée sur les objets déjà placés dans la racine (la vue de forage a son réglage). */
export function salirTransport(objets) {
  for (const o of objets) {
    o.traverse((m) => {
      if (m.isMesh && [].concat(m.material).some((x) => x?.name === 'pneu')) { m.userData.usureProfil = { graisse: 0.05, frotte: 0.6, neuve: false, pneu: true }; m.userData.hautUsure = 0.3; }
    });
    usureCubex(o, { reference: o.parent, neuve: true, solY: 0.2, poussiere: 0.25, ton: 1.2 });
  }
}
