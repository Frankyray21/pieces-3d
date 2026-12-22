// Carte de travail « Forage au diamant sous-terre » (MA4657078), refaite à neuf : feuille lettre imprimée des deux côtés et
// pliée en deux ; les faces sont les deux pages du PDF. Relevé : RELEVE.md.
// Contrat avec src/ui/features/carte-forage.js et carte-forage/lecture.js : repère 1 = le pli (rotation.y = angle,
// userData.couverture, enfants à userData.sommets) ; repère 2 = le volet arrière ; pli sur l'axe Y, bas à y = 0.
import * as THREE from 'three';
import { feuille } from '../_racks/plastique-papier.js';
import { lisse } from '../_racks/plastique.js';

const IN = 0.0254, EQ = 'carte-forage-dd';
export const VOLET = { w: 5.5 * IN, h: 8.5 * IN, t: 0.00025 };
export const ANGLE = { ouverte: 0.32, fermee: Math.PI - 0.055 };
const COURBE = 0.035;

/** Couverture à un angle, bord libre courbé (−1 à 1) : même geste que le panneau. */
export function poser(pli, angle, courbure = 0) {
  pli.rotation.y = angle;
  for (const m of pli.userData.couverture.children) {
    const g = m.geometry, p = g.attributes.position, b = m.userData.sommets;
    for (let i = 0; i < p.count; i++) { const s = 0.5 - b[3 * i] / VOLET.w; p.setXYZ(i, b[3 * i], b[3 * i + 1], b[3 * i + 2] - courbure * COURBE * s * s); }
    p.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
  }
}

/** Carton manipulé : le bord libre s'écarte de l'autre volet, plus en bas ; coin du bas qui rebique ; rien ne bouge au pli. */
const forme = (pli, coin) => (u, v) => {
  const s = (1 - u * pli) / 2, b = (1 - v) / 2;
  const mou = 0.0006 * Math.sin(v * 3.1 + 0.6) * s + 0.0004 * Math.sin(u * 4 + v * 2.2) * s;
  return -(0.0030 * s * s * (0.3 + 0.7 * b) + coin * lisse(1.62, 2, s + b) ** 1.4 + 0.0012 * lisse(1.8, 2, s + 1 - b)) + mou;
};

function carte(api, angle) {
  const { w, h, t } = VOLET, commun = { ...VOLET, eq: EQ };
  const arriere = feuille({ ...commun, recto: ['P02', 1], verso: ['P01', 0], pli: -1, forme: forme(-1, 0.0035), graine: 11 });
  arriere.position.set(w / 2, h / 2, 0);
  const couverture = feuille({ ...commun, recto: ['P02', 0], verso: ['P01', 1], pli: 1, forme: forme(1, 0.006), graine: 23 });
  couverture.position.set(-w / 2, 0, -t / 2);
  const pli = new THREE.Group();
  pli.position.set(0, h / 2, t / 2); pli.rotation.y = angle; pli.add(couverture); pli.userData.couverture = couverture;
  const ouverte = angle < Math.PI / 2;
  api.part('1', pli, ouverte ? [-0.03, 0, 0.04] : [0, 0, 0.05]);
  api.part('2', arriere, ouverte ? [0.03, 0, 0] : [0, 0, -0.03]);
}

/** P01 : carte fermée, couverture dessus, qui bâille de 3°. */
export function P01(api) { carte(api, ANGLE.fermee); return { view: { dir: [0.35, 0.25, 1] } }; }
/** P02 : carte ouverte, comme on la tient pour la lire. */
export function P02(api) { carte(api, ANGLE.ouverte); return { view: { dir: [0.1, 0.15, 1] } }; }

export default { P01, P02 };
export const refonte = { date: '2026-12-22', sources: 'Les deux pages du formulaire MA4657078 (PDF), posées telles quelles sur la carte' };
