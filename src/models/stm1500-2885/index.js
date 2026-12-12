import base from '../stm-1500/index.js';
import { foreusePosee, DEG } from '../stm-1500/pose.js';
import { vueEnsembleUnite } from '../stm-1500/ensemble-unite.js';

// STM-1500, unité MRI 2885 — unité réelle du registre, modélisée d'après les photos de la machine elle-même
// (docs/unites/stm1500-2885.md : caméras, pose, écarts). Deuxième STM-1500 du registre, après la 2877 : même
// assistant de pose, valeurs mesurées sur les photos de cette machine-ci.
//   P010 : la foreuse du modèle de type posée comme sur les photos (assistant src/models/stm-1500/pose.js) ;
//   P002 : vue d'ensemble de l'unité (src/models/stm-1500/ensemble-unite.js) : foreuse posée, console et groupe à
//          leur place du modèle de type, boyaux menés aux raccords dans la nouvelle pose, plancher.
// Pose (calage conjoint caméra + pose sur vue-ensemble, vérifié sur vue-cote) : mât basculé de 40° (pied vers le
// bas, ± 3°), relevage de 0,31 m, rallonge du kit de poulie sortie (5608 − 4202 mm, page 1.01 « with extension »),
// jambes UM-064-400D posées entre le traîneau, devant le treuil, et le dessous de la poutre près de son bout arrière.
// Couleurs, comme sur les photos : traîneau (1) et treuil (4) noirs, poutre d'avance (2) noircie (les plats d'usure
// et la table gardent leurs bords rouges), tête, rallonge et poulie rouges, jambes rouge sombre.
export const POSE = {
  valeurs: { basculeBas: 40 * DEG, relevage: 0.31 },
  rallonge: 1.406,
  jambes: { bas: [-0.6, 0.15, 0.44], haut: [-1.5, 0.80, 0.31], matiere: 'redDark' },
  couleurs: { 1: 'blackCast', 2: 'blackCast', 4: 'blackCast' },
};

function P010(api) {
  return foreusePosee(api, base, POSE);
}

function P002(api) {
  return vueEnsembleUnite(api, {
    // Plancher sous toute la place : la foreuse, la console et le groupe hydraulique (disposition du modèle de type)
    // reposent sur les planches. Deux pans jointifs, bord avant à x = 1,45 m, devant lequel descend le pied du mât.
    plancher: [
      { x0: -4.95, x1: 1.45, z0: -3.2, z1: 2.0 },
      { x0: -4.95, x1: 1.45, z0: -8.75, z1: -3.2 },
    ],
  });
}

export default {
  ...base,
  P002,
  P010,
};
