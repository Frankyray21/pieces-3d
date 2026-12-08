// P053 — Cabine ROPS/FOPS (option OPS-011-001) (manuel 2011076, pages 28 et 29) : une ligne, l'installation
// de la cabine 628-0596 (P055), construite dans le repère du porteur et insérée telle quelle.
// Repère du porteur (dim.js) : origine au sol sous l'axe d'articulation, x vers l'avant, z vers la droite.
// Cabine de x = -4,25 à -2,68 m, z = ±0,95 m, plancher à 0,66 m, toit à 2,50 m (cotes AR de P028).
import { AR } from './P028.js';
import { sousOu } from '../outils.js';

export default function P053(api) {
  const { S } = api;
  const { x0, x1, z, sol, haut } = AR.cab;
  const secours = () => S.box(x1 - x0, haut - sol, 2 * z, 'red', { pos: [(x0 + x1) / 2, (sol + haut) / 2, 0] });
  api.part('1', S.group(sousOu(api, 'P055', secours)), [-0.3, 0.6, 0]);
  return { view: { dir: [-1, 0.6, 0.9] } };
}
