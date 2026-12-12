import base from '../stm-1500/index.js';
import { foreusePosee, DEG } from '../stm-1500/pose.js';
import { vueEnsembleUnite } from '../stm-1500/ensemble-unite.js';

// STM-1500, unité MRI 2877 — unité réelle du registre, modélisée d'après les photos de la machine elle-même
// (docs/unites/stm1500-2877.md : caméras, pose, écarts).
//   P010 : la foreuse du modèle de type posée comme sur les photos (assistant src/models/stm-1500/pose.js) ;
//   P002 : vue d'ensemble de l'unité (src/models/stm-1500/ensemble-unite.js) : foreuse posée, console et groupe à
//          leur place du modèle de type, boyaux menés aux raccords dans la nouvelle pose, plancher, tige en place.
// Pose : mât basculé de 37° (pied vers le bas, ± 3°), relevage en bout de course, rallonge du kit de poulie sortie
// (5608 − 4202 mm, page 1.01 « with extension »), jambes UM-064-400D posées entre le traîneau et le mât.
// Couleurs : traîneau (1) et treuil (4) noirs, jambes brun rouille, comme sur les photos ; le reste rouge.
// Émerillon d'eau (20) retiré : la tige est en place dans le mandrin (photo-5).
export const POSE = {
  valeurs: { basculeBas: 37 * DEG, relevage: 0.25 },
  rallonge: 1.406,
  jambes: { bas: [-0.95, 0.20, 0.44], haut: [-1.45, 0.80, 0.31], matiere: 'rodRust' },
  couleurs: { 1: 'blackCast', 4: 'blackCast' },
  sans: ['20'],
};

function P010(api) {
  return foreusePosee(api, base, POSE);
}

function P002(api) {
  return vueEnsembleUnite(api, {
    plancher: { x0: -2.8, x1: 1.45, z0: -3.2, z1: 2.0 },
    tige: { x0: -1.85, x1: 1.53, bandes: [-0.6, -1.2] },
  });
}

export default {
  ...base,
  P002,
  P010,
};
