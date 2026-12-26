// Groupe « electrique » de la foreuse BTI LP12 : électricité 24 V, batteries, extinction d'incendie, graissage automatique.
import { T, S, G, fondre, bloc, soud, C, sous } from '../commun.js';
import { P069 } from './tableau.js';
import { P073, POSE_BOITIER } from './boitier.js';
import { P077, POSE_TABLEAU } from './faisceau.js';
import { P079 } from './composants.js';
import { P213, P215 } from './batteries.js';
import { P147, P149, P151, P153 } from './extinction.js';
import { P161, P163, P165, P167, P169, P173 } from './graisse.js';

/**
 * P065 : tout le groupe, dans le repère de la machine (à poser en [0, 0, 0] dans P028, sans décalage de 0,26 m).
 * machine: true : sans les batteries de P079, déjà posées par P213, ni l'alternateur P067, déjà sur le moteur (P031).
 */
function P065(api, { machine = false } = {}) {
  const { part } = api;
  if (!machine) part('1', sous(api, 'P067', [0.26, 0, 0], null, {}, [-2.267, -1.951, 1.01, 1.808, -0.094, 0.374]), [0, 0.3, 0]);
  part('4', sous(api, 'P069', POSE_TABLEAU, null, { ferme: true }), [0, 0.35, 0]);
  part('5', sous(api, 'P073', POSE_BOITIER.p, POSE_BOITIER.r, { ferme: true }), [0.35, 0, 0]);
  // Cadre de fer plat derrière le coffret (le manuel ne le détaille pas) : deux traverses aux pattes, montant extérieur,
  // pied sur la paroi du réservoir 628-2444 et sur la tour du cadre.
  const f = (y0, y1, z0, z1) => bloc(-0.1225, -0.1165, y0, y1, z0, z1, C.rouge, 0.001), xs = -0.1125;
  api.add(fondre(f(1.06, 1.105, -0.995, -0.424), f(1.44, 1.485, -0.995, -0.352), f(1.105, 1.44, -0.995, -0.945), f(1.105, 1.44, -0.47, -0.43), soud([[-0.1235, 1.06, -0.43], [-0.1235, 1.105, -0.43]], 0.006), soud([[-0.123, 1.107, -0.99], [-0.123, 1.107, -0.948]], 0.006),
    ...[1.082, 1.462].flatMap((y) => [-0.98, -0.34].map((z) => T(S.lathe([[0.0065, 0], [0.0065, 0.004], [0.0055, 0.005], [0, 0.005]], 'zinc', { seg: 6, axis: 'x' }), [xs, y, z])))));
  part('6', sous(api, 'P077'), [0, 0, 0]);
  part('7', sous(api, 'P079', [0, 0, 0], null, { machine }), [0, 0.15, 0]);
  return { view: { dir: [0.7, 0.75, 1] } };
}
export default { P065, P069, P073, P077, P079, P213, P215, P147, P149, P151, P153, P161, P163, P165, P167, P169, P173 };
