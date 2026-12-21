// Matières propres au catalogue Epiroc ITH (clones locaux : les matières communes ne changent pas).
// Teintes des images du catalogue : acier bruni olive huilé (DiscovOre, Arrow, Excore II), acier gris (têtes Excore,
// presse-étoupes, émerillons), noir satiné (OWL). Les noirs de la palette étaient si foncés que la forme ne se lisait plus.
import * as THREE from 'three';
import { withFinish } from '../../viewer/materials.js';

const acier = (name, color, metalness, roughness, fin, o) => withFinish(new THREE.MeshStandardMaterial({ color, metalness, roughness, name }), fin, o);
const CLONES = {
  blackOxide: acier('blackOxide', 0x5a594f, 0.88, 0.36, 'oxide', { tint: 0.16, rough: 0.3, wave: 0.001, fine: 0.015, env: 2.2 }),
  gunmetal: acier('gunmetal', 0x5c5f64, 0.88, 0.4, 'oxide', { tint: 0.14, rough: 0.3, wave: 0.001, fine: 0.015, env: 2.2 }),
  black: acier('black', 0x3a3b3d, 0.7, 0.42, 'oxide', { tint: 0.14, rough: 0.28, wave: 0.001, fine: 0.015, env: 2.1 }),
  darkSteel: acier('darkSteel', 0x85868d, 0.88, 0.38, 'machined', { tint: 0.1, rough: 0.24, wave: 0.001 }),
  // Lèvres d'étanchéité DiscovOre : bleu franc au catalogue.
  blue: withFinish(new THREE.MeshPhysicalMaterial({ color: 0x2440b4, roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.4, name: 'blue' }), 'plastic'),
  charcoal: acier('charcoal', 0x6a6c70, 0.85, 0.4, 'machined', { tint: 0.12, rough: 0.24, wave: 0.001 }),
  grey: acier('grey', 0xa4a7ab, 0.85, 0.42, 'machined', { tint: 0.1, rough: 0.24, wave: 0.001 }),
  lightGrey: acier('lightGrey', 0xc6c8ca, 0.85, 0.38, 'machined', { tint: 0.1, rough: 0.24, wave: 0.001 }),
};

function habille(o) {
  o.traverse((m) => {
    if (!m.isMesh || !CLONES[m.material.name]) return;
    if (m.geometry.type === 'TorusGeometry') return; // joints toriques : caoutchouc
    m.material = CLONES[m.material.name];
  });
  return o;
}

/** Enveloppe un assemblage : tout ce qu'il pose prend les matières du catalogue. */
export function enAcier(f) {
  const g = (api, opts) => f({ ...api, part: (r, o, ...a) => api.part(r, habille(o), ...a), add: (o) => api.add(habille(o)) }, opts);
  return Object.assign(g, f); // garde les réglages posés sur la fonction (responsive…)
}
