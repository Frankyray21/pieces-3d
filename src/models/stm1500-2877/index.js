import base from '../stm-1500/index.js';
import { foreusePosee, DEG } from '../stm-1500/pose.js';
import { vueEnsembleUnite } from '../stm-1500/ensemble-unite.js';

// STM-1500, unité MRI 2877 — unité réelle du registre, modélisée d'après les photos de la machine elle-même.
// (en cours)
export const POSE = {
  valeurs: { basculeBas: 45 * DEG, relevage: 0.25 },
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
