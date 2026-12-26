// Outils de la famille : ceux des DU311, plus les raccords et quelques matières de l'extinction et du papier dorsal.
import * as THREE from 'three';
import { mat as commun } from '../../../viewer/materials.js';
export * from '../outils.js';
export * as R from '../../_commun/raccords.js';
const propres = {
  dorsal: { color: 0x8f9aa1, metalness: 0, roughness: 0.75 },
  rougeAnsul: { color: 0xb91a16, metalness: 0, roughness: 0.38 },
  plastiqueNoir: { color: 0x222326, metalness: 0, roughness: 0.5 },
  gaineCable: { color: 0x1b1c1e, metalness: 0, roughness: 0.55 },
  gaineCableRouge: { color: 0xa82420, metalness: 0, roughness: 0.5 },
  sangle: { color: 0x25262a, metalness: 0, roughness: 0.95 },
  bleuConnecteur: { color: 0x4f86a8, metalness: 0.1, roughness: 0.5 },
  aluCartouche: { color: 0xaeb7a6, metalness: 0.55, roughness: 0.38 },
  toile: { color: 0x3b3f45, metalness: 0, roughness: 0.95 },
  tubeClair: { color: 0xb9c1c4, metalness: 0, roughness: 0.3, transparent: true, opacity: 0.45 },
};
const faits = new Map();
/** Matière propre à la famille, ou matière commune du site. */
export const mat = (n) => { if (typeof n !== 'string') return n; if (!propres[n]) return commun(n); if (!faits.has(n)) { const m = new THREE.MeshStandardMaterial(propres[n]); m.name = n; faits.set(n, m); } return faits.get(n); };
