# Relevé : clés mixtes 12 pans, 1/4 à 1 1/4 po

| Cote | Source |
|---|---|
| Longueur, largeur et épaisseur de la fourche, largeur et épaisseur de l'œil, poids de chaque grandeur | écrites, tableau P001 |
| Fourche et 12 pans à la grandeur nominale, jeu de 0,4 % ; œil incliné de 15° ; fini chrome miroir | écrites, P001 |
| Section du manche | calculée pour que la masse (7,85 g/cm³) égale le poids publié : 8,3 × 3,5 mm (1/4 po) à 22 × 9,3 mm (1 1/4 po) |
| Fourche tournée de 15°, sa profondeur, son fond en arc, cols, congés, œil relevé par un pli du col | supposés |
| Gouttière du manche (11 % de l'épaisseur sur chaque face, bords mous, éteinte aux deux bouts), épaisseur du manche = 0,42 fois sa largeur | supposées |
| Grandeur sur le manche | non modélisée : aucune source ne montre de marquage |

- Contrôle : `node scripts/check-cles-mixtes.mjs` mesure les seize peaux finales (176 mesures, tolérances inchangées) ;
  `--manche` écrit les sections. Changer une forme change la masse : recalculer alors la largeur du manche (`COTES`).
- Chrome : il reflète `atelier(true)`, à panneaux fondus, (`src/refonte/_molette/matiere.js`), un atelier clair dessiné pour lui, et non le studio du
  site, dont l'horizon uni donnait des flancs gris-brun. Aucun marquage : ne pas en ajouter sans photo.
- La page P001 (image) décrit encore l'ancien modèle : colonne « Manche (calculé) », « Méthode » et « Limites ».
