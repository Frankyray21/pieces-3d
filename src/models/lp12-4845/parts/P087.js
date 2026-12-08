// P087 — Pompe à cylindrée variable 1013338 (manuel 2011076, pages 62 et 63) : pompe à pistons axiaux à plateau
// inclinable, circuit ouvert, réunion de ses quatre sections (éclatés des pages 64 à 71).
// Repère (commun aux sections, voir P093) : origine sur l'axe de l'arbre à la face d'appui de la bride de montage
// SAE C ; x = axe de l'arbre, bout cannelé vers +x (côté entraînement), corps vers -x ; y vers le haut (commande et
// vidange dessus) ; orifice de refoulement à +z, aspiration à -z.
// Pose par le parent (P083) : bride contre la sortie d'entraînement, arbre dans l'axe de celle-ci.
// Hors tout : x -0,275 → +0,066 ; y -0,10 → +0,15 ; z -0,11 → +0,10 m. Cotes : voir P093 (bride et arbre SAE C cotés
// par la norme, le reste estimé à l'échelle des éclatés). Corps noirs comme la pompe des photos de la MRI 4845.
import { sousOu } from '../outils.js';
import { carter } from './P093.js';
import { couvercle } from './P091.js';
import { corpsCommande } from './P089.js';

export default function P087(api) {
  const { S } = api;
  const { group } = S;
  // 3 — carter et joint d'arbre (1013338-C, P093).
  api.part('3', group(sousOu(api, 'P093', () => carter(api))), [0.25, 0, 0]);
  // 2 — arbre, bride auxiliaire et couvercle arrière (1013338-B, P091).
  api.part('2', group(sousOu(api, 'P091', () => couvercle(api))), [-0.2, 0, 0]);
  // 1 — section de commande (1013338-A, P089), sur le couvercle.
  api.part('1', group(sousOu(api, 'P089', () => corpsCommande(api))), [-0.2, 0.2, 0]);
  // 4 — limiteur de cylindrée (1013338-D, P095), à l'arrière du couvercle.
  api.part('4', group(sousOu(api, 'P095', () => S.at(S.cyl(0.008, 0.05, 'steel', { axis: 'x' }), [-0.27, 0.055, -0.045]))), [-0.35, 0.05, -0.05]);
  return { view: { dir: [-0.8, 0.6, 0.9] } };
}
