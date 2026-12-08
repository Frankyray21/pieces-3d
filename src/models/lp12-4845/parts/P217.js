// P217 — Cales de roue (option WC-001-MPV) (manuel 2011076, pages 192 et 193) : une ligne, l'installation des
// cales 628-3121 (P219), construite dans le repère du porteur et insérée telle quelle.
// Repère du porteur (dim.js) : origine au sol sous l'axe d'articulation, x vers l'avant, z vers la droite.
// Les deux porte-cales sont sur la face arrière de la cabine (x = -4,25 m), à z = ±0,48 m (photos).
// Le dessin de la page 192 montre la machine MPV (malaxeur) : seule la ligne est reprise.
import { AR } from './P028.js';
import { sousOu } from '../outils.js';

export default function P217(api) {
  const { S } = api;
  const secours = () => {
    const g = S.group();
    for (const s of [-1, 1]) g.add(S.box(0.25, 0.3, 0.17, 'grey', { pos: [AR.cab.x0 - 0.13, 1.05, s * 0.48] }));
    return g;
  };
  api.part('1', S.group(sousOu(api, 'P219', secours)), [-0.4, 0, 0]);
  return { view: { dir: [-1, 0.5, 0.8] } };
}
