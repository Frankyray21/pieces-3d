import base from '../stm-1500/index.js';

// STM-1500, unité MRI 2877 — unité réelle du registre, modélisée d'après les photos de la machine elle-même.
// Les listes de pièces et les pages du manuel sont celles du modèle de base (stm-1500) : fiche de l'unité dans
// tools/unites/stm1500-2877.json, data.json écrit par `node tools/unites/genere.mjs stm1500-2877`.
// Les assemblages du manuel gardent les builders du modèle de base ; seule la vue d'ensemble (racine) est propre à
// l'unité : la machine telle que photographiée (pose, configuration, ce que les photos montrent en plus ou en moins).
// Méthode, photos utilisées et écarts relevés : docs/unites/stm1500-2877.md.
// Contrôle : node scripts/check-models.mjs --eq stm1500-2877 --qty
export default {
  ...base,
};
