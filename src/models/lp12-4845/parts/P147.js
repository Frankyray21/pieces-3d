// P147 — Extinction d'incendie 6 buses LP12, option FS-005-001 (manuel 2011076, pages 122 et 123) : une seule ligne,
// l'installation 626-4704 (P149), posée telle quelle.
// Repère du porteur (dim.js) : origine au sol sous l'axe d'articulation, x vers l'avant, z vers la droite ; la
// bouteille est au coin avant droit de la cabine (place du repère 8 de P028), les buses sous le capot moteur et
// au-dessus des caissons avant. Hors tout ≈ 2,5 × 1,4 × 1,6 m (de x = -3,2 à -0,7 m).
import { AR } from './P028.js';
import { sousOu } from '../outils.js';

export default function P147(api) {
  const { S } = api;
  const secours = () => {
    // Bouteille rouge debout et boyau de décharge vers l'avant (forme simplifiée).
    const xa = AR.cab.x1 - 0.2, za = 0.72, y0 = AR.cab.sol;
    return S.group(
      S.at(S.cyl(0.085, 0.5, 'red', { axis: 'y' }), [xa, y0 + 0.26, za]),
      S.hose([[xa - 0.1, y0 + 0.07, za], [AR.cab.x1, y0 + 0.1, 0.9], [-2.3, 0.9, 0.47], [-1.5, 1.6, 0], [-0.75, 1.32, 0]], 0.012),
    );
  };
  // 1 — installation de l'extinction d'incendie 6 buses 626-4704 (P149).
  api.part('1', S.group(sousOu(api, 'P149', secours)), [0, 0.4, 0.3]);
  return { view: { dir: [0.6, 0.7, 1] } };
}
// APERCU-TEMPORAIRE
import { buildProcedural as _bp } from '../../../viewer/assembly.js';
import _B from '../index.js';
export function apercuL11({ THREE }) {
  const g = new THREE.Group();
  const p = _bp(_B, 'P028');
  for (const o of p.parts) if (['8', '9', '25'].includes(o.userData.partRef)) o.visible = false;
  g.add(p.root);
  for (const id of ['P155', 'P143', 'P147']) g.add(_bp(_B, id).root);
  return g;
}
