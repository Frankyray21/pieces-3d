// Matières du lot « tubes » : acier forgé bruni, acier nu manipulé, zingué terni, carbure, brasure, tube neuf.
// La teinte des sommets (vertexColors) porte l'usure lue dans le champ de la pièce (champ.js).
import * as THREE from 'three';
import { withFinish } from '../../viewer/materials.js';
import { grainer } from './grain.js';

const cache = new Map();
/** Matière du lot, créée une fois : couleur, métal, rugosité, finition et réglages ; grain : réglages de grain.js. */
export function matiere(nom, color, metalness, roughness, fini, reglages = null, plus = {}, grain = null) {
  let m = cache.get(nom);
  if (!m) {
    const C = 'clearcoat' in plus ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
    m = new C({ color, metalness, roughness, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...plus });
    m.name = nom;
    withFinish(m, fini, reglages);
    if (grain) grainer(m, grain);
    cache.set(nom, m);
  }
  return m;
}
const teinte = { vertexColors: true };
// Le relief commun ne garde que les grandes ondes : le grain vient de grain.js.
const ondes = { fine: 0.004, wave: 0.012, fs: 38, cs: 9, stretch: 1, rough: 0.06, tint: 0.03, tache: 0.5 };
export const forge = () => matiere('tubes-forge', 0x6f665b, 0.72, 0.46, 'cast', { ...ondes, env: 1.6 }, teinte, { grain: 0.55, relief: 0.07, crasse: 0.9, tache: 0.8, piq: 0.6, raies: 0.5, nu: 0xb8ad9c, rouille: 0xbba186 });
export const forgeGris = () => matiere('tubes-forge-gris', 0x7f7e7b, 0.92, 0.4, 'cast', { ...ondes, env: 1.8 }, teinte, { grain: 0.42, relief: 0.045, crasse: 0.9, tache: 0.45, piq: 0.4, raies: 0.6, nu: 0xa9a6a1, rouille: 0xb7a186 });
export const acierNu = () => matiere('tubes-acier', 0x8d8b87, 0.95, 0.36, 'machined', { ...ondes, env: 1.8 }, teinte, { grain: 0.34, relief: 0.035, crasse: 0.95, tache: 0.35, piq: 0.25, raies: 0.8, biais: 0.15, nu: 0xb4b2ad, rouille: 0xb7a186 });
export const visserie = () => matiere('tubes-visserie', 0x8f8a81, 0.9, 0.37, 'machined', { ...ondes, env: 1.8 }, {}, { grain: 0.36, relief: 0.03, crasse: 0.8, tache: 0.45, piq: 0.35, raies: 0.7, nu: 0xa8a39a, rouille: 0xb59c80 });
/** Boulon et écrou de la clé à tube : plus clairs et plus usés que le corps (photo du client). */
export const boulonUse = () => matiere('tubes-boulon', 0xaaa499, 0.9, 0.36, 'machined', { ...ondes, env: 1.9 }, {}, { grain: 0.5, relief: 0.05, crasse: 0.8, tache: 0.4, piq: 0.6, raies: 1, nu: 0xc6c1b6, rouille: 0xb59c80 });
export const carbure = () => matiere('tubes-carbure', 0x7f8184, 0.9, 0.38, 'machined', { ...ondes, env: 1.7 }, teinte, { grain: 0.3, relief: 0.04, crasse: 0.8, tache: 0.3, piq: 0.5, arete: 0.45, raies: 0.9, nu: 0xb4b6b8 });
export const brasure = () => matiere('tubes-brasure', 0x4f463a, 0.8, 0.55, 'cast', { ...ondes, env: 1.8 }, teinte, { grain: 0.6, relief: 0.14, crasse: 1, tache: 0.7, piq: 0.8, raies: 0.2, nu: 0x7d6f58, sale: 0x2e2620, rouille: 0xa08262 });
