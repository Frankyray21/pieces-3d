import parts from './parts/index.js';

// Foreuse BTI LP12, unité MRI 4845. Listes : public/equipment/lp12-4845/data.json ; pages : pages/P001 à P088.
// Repère commun et cotes d'interface : dim.js (origine au sol sous l'axe d'articulation, x vers la foreuse).
//
// Assemblages en 3D (un fichier par assemblage dans parts/, identifiant = première page de son dessin) :
//   P001 racine : la machine complète en position de transport (porteur, bras, glissière, équipement de la
//        cassette relevé sur les photos) ;
//   P028 porteur LP12 (liste principale 2011076, 31 lignes) ; P003 cadre avant 628-2450 (coté d'après son dessin) ;
//   P004 bras de positionnement GA035 ; P014 glissière en « V » DR-0119-A-00001 ; P024 unité de rotation XHS 96-200.
// Les listes des sous-ensembles (pages du manuel 2011076, GA035 p. 3 à 10, DR-0119 p. 3 à 10) sont des documents
// ouverts par les renvois des lignes ; leurs pièces sont modélisées au niveau de la ligne qui les porte.
//
// Contrôles : node scripts/check-models.mjs --eq lp12-4845 --qty
export default {
  ...parts,
};
