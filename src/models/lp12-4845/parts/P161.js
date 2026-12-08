// P161 — Graissage automatique du porteur, option CGS-001-LP12 (manuel 2011076, pages 136 et 137) : une seule
// ligne, l'installation 628-2192 (P163).
// Montage posé sur le porteur : repère du porteur (dim.js), origine au sol sous l'axe d'articulation, x vers
// l'avant, y vers le haut, z vers la droite ; l'installation est insérée telle quelle (pompe sur le cadre motorisé,
// côté gauche, à la place du bloc du repère 10 de P028 ; répartiteur et boyaux vers l'essieu oscillant, les
// vérins de direction et l'articulation). Cotes hors tout : 2,7 × 1,25 × 1,0 m (x × y × z).
import { sousOu } from '../outils.js';

export default function P161(api) {
  const { S } = api;
  // 1 — installation 628-2192 (P163) ; à défaut, la pompe simplifiée du bloc 10 de P028.
  api.part('1', sousOu(api, 'P163', () => S.group(
    S.box(0.2, 0.16, 0.16, 'blackCast', { r: 0.01, pos: [-2.4, 1.3, -0.5] }),
    S.at(S.cyl(0.07, 0.18, 'plastic', { axis: 'y' }), [-2.4, 1.47, -0.5]),
  )), [0, 0, 0]);
  return { view: { dir: [-0.7, 0.6, -1] } };
}
