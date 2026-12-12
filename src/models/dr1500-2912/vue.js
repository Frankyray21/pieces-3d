// Vue d'ensemble de la DR1500-U MRI 2912 (racine P001) : la machine telle que sur ses photos (docs/unites/dr1500-2912.md).
// Foreuse P002 dans la pose relevée sur la photo vue-ensemble (option `pose` de P002, src/models/dr1500-u/pose.js) ;
// groupe hydraulique P007, waterpack P009 et console P026 aux places du modèle de type (ROOT de layout.js : la photo
// place-de-travail ne permet pas de les mesurer) ; boyaux et câble du modèle de type (parts/_boyaux.js) menés aux
// raccords de la tête et du bloc I/O dans la nouvelle pose ; plancher de planches (hors manuel) sous toute la place.
import { ROOT } from '../dr1500-u/layout.js';
import { matricesPose } from '../dr1500-u/pose.js';
import { boyaux } from '../dr1500-u/parts/_boyaux.js';
import { plancherUnite } from '../unites/plancher.js';

const QUALITY = 0.35; // facettes allégées, comme la vue d'ensemble du modèle de type

/**
 * Pose de la foreuse relevée sur la photo vue-ensemble (caméra et méthode : docs/unites/dr1500-2912.md) :
 *   bascule 25° autour des tourillons avant (arrière levé, bout côté trou vers le bas) ;
 *   table et tête reculées de 0,5 m sur le mât (la tête est vers le tiers bas du mât) ;
 *   kit de poulie basculé de 25° sur son boulon (plaque presque verticale sur la photo) ;
 *   pattes d'extension dans les chapes libres de l'assise (x = −0,32), pieds au plancher vers l'arrière ;
 *   câble du treuil passé dans les deux poulies et mené dans l'axe jusque derrière le mandrin.
 */
export const POSE = {
  bascule: 25, pivot: 'avant', course: 0.5, poulie: 25, cable: true,
  pattes: { haut: [-0.32, 0.66], pied: [-1.1, 0.065], z: 0.46 },
};

// Boucle pendante des boyaux de la tête (repère du monde, côté −Z) : de sous la tête jusqu'au plancher, en arrière
// de la tête, à l'écart des pattes et des vérins de tilt (|z| ≥ 0,66).
const CHUTE = [[-0.78, 1.45], [-0.86, 1.1], [-0.95, 0.75], [-1.05, 0.42], [-1.15, 0.17], [-1.25, 0.05]];

export default function P001(api) {
  const { at } = api.S;
  const place = (id, { pos, yaw }, opts = {}) => at(api.sub(id, { quality: QUALITY, ...opts }), pos, yaw ? [0, yaw, 0] : null);
  const drill = place('P002', ROOT.DRILL, { pose: POSE });
  const pack = place('P007', ROOT.PACK), water = place('P009', ROOT.WATER), cons = place('P026', ROOT.CONSOLE);
  const M = matricesPose(POSE);
  const liens = boyaux(api, { drill, pack, water, cons }, { tete: M.table, assise: M.bascule, chute: CHUTE });
  api.part('1', drill, [0, 0, 1.2]);
  api.part('2', pack, [0.6, 0, -1.2]);
  api.part('3', water, [-1.0, 0, -1.2]);
  api.part('4', cons, [0, 0, 1.2]);
  api.add(api.S.group(liens));
  // 5 — Plancher de planches de la place de travail (hors manuel, d'après les photos : tout y repose).
  api.part('5', plancherUnite(api.S, { x0: -7.0, x1: 2.2, z0: -3.6, z1: 3.3, planches: 'x' }), [0, -0.6, 0]);
  // Vue par défaut : du côté −Z, un peu de l'arrière, comme la photo vue-ensemble (pied du mât à gauche).
  return { view: { dir: [-0.35, 0.35, -1.0] } };
}
