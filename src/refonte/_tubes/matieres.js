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
export const forge = () => matiere('tubes-forge', 0x766f66, 0.86, 0.45, 'cast', { ...ondes, env: 1.9 }, teinte, { grain: 0.62, relief: 0.13, crasse: 0.95, tache: 0.75, piq: 0.8, raies: 0.5, nu: 0xa1998c, rouille: 0xb08f70 });
export const forgeGris = () => matiere('tubes-forge-gris', 0x7f7e7b, 0.92, 0.4, 'cast', { ...ondes, env: 1.8 }, teinte, { grain: 0.5, relief: 0.07, crasse: 0.95, tache: 0.45, piq: 0.7, raies: 0.6, nu: 0xa9a6a1, rouille: 0xb7a186 });
export const acierNu = () => matiere('tubes-acier', 0x8d8b87, 0.95, 0.36, 'machined', { ...ondes, env: 1.8 }, teinte, { grain: 0.34, relief: 0.035, crasse: 0.95, tache: 0.4, piq: 0.4, raies: 0.8, biais: 0.15, nu: 0xb4b2ad, rouille: 0xb7a186 });
export const visserie = () => matiere('tubes-visserie', 0x7e7a73, 0.92, 0.38, 'machined', { ...ondes, env: 1.8 }, {}, { grain: 0.45, relief: 0.05, crasse: 0.95, tache: 0.5, piq: 0.6, raies: 0.7, nu: 0xa8a39a, rouille: 0xb59c80 });
export const carbure = () => matiere('tubes-carbure', 0x9a9da1, 0.92, 0.34, 'machined', { ...ondes, env: 2 }, teinte, { grain: 0.3, relief: 0.04, crasse: 0.8, tache: 0.3, piq: 0.5, raies: 0.9, nu: 0xd5d7da });
export const brasure = () => matiere('tubes-brasure', 0x7d6440, 0.85, 0.5, 'cast', { ...ondes, env: 1.8 }, teinte, { grain: 0.6, relief: 0.14, crasse: 1, tache: 0.7, piq: 0.8, raies: 0.2, nu: 0xa88b58, sale: 0x2e2620, rouille: 0xa08262 });
