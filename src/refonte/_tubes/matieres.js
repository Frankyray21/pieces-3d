// Matières du lot « tubes » : acier forgé bruni, acier nu manipulé, zingué terni, carbure, brasure, tube neuf.
// La teinte des sommets (vertexColors) porte l'usure lue dans le champ de la pièce (champ.js).
import * as THREE from 'three';
import { withFinish } from '../../viewer/materials.js';

const cache = new Map();
/** Matière du lot, créée une fois : couleur, métal, rugosité, finition et réglages. */
export function matiere(nom, color, metalness, roughness, fini, reglages = null, plus = {}) {
  let m = cache.get(nom);
  if (!m) {
    const C = 'clearcoat' in plus ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
    m = new C({ color, metalness, roughness, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...plus });
    m.name = nom;
    withFinish(m, fini, reglages);
    cache.set(nom, m);
  }
  return m;
}
const teinte = { vertexColors: true };
export const forge = () => matiere('tubes-forge', 0x7b746c, 0.86, 0.43, 'cast', { fine: 0.07, wave: 0.03, fs: 42, cs: 9, rough: 0.34, tint: 0.16, env: 1.9 }, teinte);
export const forgeGris = () => matiere('tubes-forge-gris', 0x8d8b87, 0.92, 0.38, 'cast', { fine: 0.045, wave: 0.022, fs: 38, cs: 10, rough: 0.34, tint: 0.14, env: 1.8 }, teinte);
export const acierNu = () => matiere('tubes-acier', 0xa09c96, 0.95, 0.35, 'machined', { fine: 0.022, wave: 0.012, fs: 24, cs: 11, stretch: 1, rough: 0.34, tint: 0.13, env: 1.8, tache: 0.8 }, teinte);
export const visserie = () => matiere('tubes-visserie', 0x77736c, 0.92, 0.4, 'machined', { fine: 0.03, fs: 40, cs: 20, stretch: 1, rough: 0.35, tint: 0.2, env: 1.8, tache: 0.9 });
export const carbure = () => matiere('tubes-carbure', 0xc9ccd0, 0.95, 0.3, 'machined', { fine: 0.02, fs: 60, stretch: 1, env: 2.1 });
export const brasure = () => matiere('tubes-brasure', 0x8a6d3c, 0.85, 0.5, 'cast', { fine: 0.1, fs: 60, cs: 20, tint: 0.3 });
