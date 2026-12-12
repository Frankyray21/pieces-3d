// Boyaux console → sélecteurs du traîneau d'une STM-1500 réelle au mât basculé (unités 2877 et 2885).
//
// Le modèle de type trace ces boyaux pour le mât au repos (SLED_VIA de drill.js) : le dernier boyau du sélecteur droit
// (raccord extérieur) traverse devant le traîneau à 0,32 m du sol, à x 1,30. Mât basculé pied vers le bas, le boyau
// d'avance du vérin, qui descend de la plaque de pied, passe là (y 0,30 à 0,38, z −0,21 à −0,13) : les deux boyaux
// s'entraient de 12 à 13 mm (sonde de jeu). Pour les unités, ce boyau garde son tracé jusqu'au-dessus du longeron
// gauche, puis traverse plus bas (y 0,235) et 1 cm plus en arrière, sous le boyau d'avance, avant de rejoindre son
// tracé vers le raccord. Le modèle de type ne change pas (option traineau de ensemble-unite.js).
import { SLED_PORTS } from '../stm-1500/drill.js';

/** Tracé du boyau i (points du sol vers le raccord) pour le mât basculé ; les autres gardent celui du modèle de type. */
export function viaTraineauBascule(i, via) {
  if (i !== 3) return via;
  const z = SLED_PORTS[3][2];
  // via : 4 points de descente (sol → dessus du longeron gauche, z −0,5), traversée, puis 4 points vers le raccord.
  return [via[0], via[1], [1.295, 0.25, -0.575], [1.29, 0.235, -0.48], [1.29, 0.235, 0.2], [1.23, 0.245, z], ...via.slice(-3)];
}
