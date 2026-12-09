// P063 — Siège du passager 628-4041 (manuel 2011076, pages 38 et 39).
// Montage posé sur le porteur : repère du porteur (origine au sol sous l'axe d'articulation, x vers l'avant,
// z vers la droite). Place et orientation du repère 5 de P028 : socle centré en x = -3,20, z = -0,62 sur le
// plancher de la cabine (AR.cab.sol), le passager assis de côté regarde vers +z, dos à la paroi gauche (z ramené à
// −0,49 : à −0,62 le dossier traversait le flanc de la cabine et ses barreaux verts).
// Même socle 625-2089, même visserie et même siège 1013808 (P061) que le siège de l'opérateur (P059) :
// voir l'en-tête de P059 pour les cotes (socle estimé, visserie 5/16 po de la liste).
import { AR } from './P028.js';
import { installationSiege } from './P059.js';

export default function P063(api) {
  const { cab } = AR;
  // Siège (ligne 4) réduit en profondeur pour tenir entre le poteau et les barreaux verts du flanc gauche de la cabine
  // (P055, face intérieure à z = −0,874) et le dos de la console (P057, z = −0,257) : profondeur du coussin et du
  // dossier ramenée de 0,655 à 0,608 m (cotes du siège estimées), siège recentré dans cet intervalle.
  const sieges = [];
  const api2 = Object.create(api);
  api2.part = (ref, obj, ...r) => { const o = api.part(ref, obj, ...r); if (ref === '4') sieges.push(o); return o; };
  installationSiege(api2, { socle: '1', vis: '2', rondelle: '3', siege: '4', ecrou: '6' }, [-3.2, cab.sol, -0.49], -Math.PI / 2); // dossier contre le flanc gauche, coussin au ras du dos de la console
  const { THREE } = api;
  const Z0 = -0.869, Z1 = -0.263;
  for (const o of sieges) {
    const bb = new THREE.Box3().setFromObject(o);
    o.scale.x = (Z1 - Z0) / (bb.max.z - bb.min.z); // x local du siège = z du porteur (siège tourné d'un quart de tour)
    o.updateMatrixWorld(true);
    const b2 = new THREE.Box3().setFromObject(o);
    o.position.z += (Z0 + Z1) / 2 - (b2.min.z + b2.max.z) / 2;
  }
  return { view: { dir: [-1, 0.8, -1.2] } };
}
