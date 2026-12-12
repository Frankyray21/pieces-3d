import base from '../dr1500-u/index.js';
import P001 from './vue.js';

// DR1500-U, unité MRI 2912 — unité réelle du registre, modélisée d'après les photos de la machine elle-même.
// Les listes de pièces et les pages du manuel sont celles du modèle de base (dr1500-u) : fiche de l'unité dans
// tools/unites/dr1500-2912.json, data.json écrit par `node tools/unites/genere.mjs dr1500-2912`.
// Les assemblages du manuel gardent les builders du modèle de base ; seule la vue d'ensemble (racine P001, vue.js) est
// propre à l'unité : la machine telle que photographiée (pose, configuration, ce que les photos montrent en plus ou en
// moins). Méthode, photos utilisées et écarts relevés : docs/unites/dr1500-2912.md.
// Contrôle : node scripts/check-models.mjs --eq dr1500-2912 --qty --max-tris 150000
export default {
  ...base,
  P001,
};
