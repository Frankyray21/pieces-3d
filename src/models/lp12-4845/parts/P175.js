// P175 — Extincteur 20 lb (option FE-20) (manuel 2011076, pages 150 et 151) : une ligne, l'extincteur 625-9464
// (P177) posé à sa place sur le porteur.
// Repère du porteur (dim.js) : origine au sol sous l'axe d'articulation, x vers l'avant, z vers la droite.
// Place relevée sur la photo du côté droit (et reprise du bloc du repère 11 de P028) : bouteille couchée sur la
// tablette du garde-boue droit, devant l'ouverture du capot, platine du support posée sur la tablette, tête vers
// la cabine. Pied du support à x = -1,24 m, tablette à y = 1,49 m, axe à z = 0,83 m.
// Hors tout ≈ 0,62 × 0,20 × 0,16 m.
import { AR } from './P028.js';
import { EXT } from './P177.js';
import { sousOu } from '../outils.js';

export default function P175(api) {
  const { S, THREE } = api;
  const { aile, ZE } = AR;
  const t = 0.006; // tôle de la tablette

  // Repère du composant : y (axe de la bouteille) → -x du porteur ; x (normale de la platine) → -y ;
  // z → -z.
  const pose = (o) => {
    const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, -1));
    o.quaternion.setFromRotationMatrix(m);
    o.position.set(-1.24, aile.haut + t / 2, ZE - 0.14);
    return o;
  };
  const secours = () => {
    const { R, h } = EXT;
    return S.group(
      S.at(S.cyl(R, h, 'red', { axis: 'y', seg: 32 }), [-R - 0.012, 0.02 + h / 2, 0]),
      S.box(0.004, 0.36, 0.075, 'red', { pos: [-0.002, 0.18, 0] }),
    );
  };
  api.part('1', pose(S.group(sousOu(api, 'P177', secours))), [0, 0.3, 0.3]);
  return { view: { dir: [0.4, 0.6, 1] } };
}
