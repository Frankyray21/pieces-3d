# Modèle 3D web : compresseur double R-110 (MRI)

Modèle 3D interactif (Three.js) du compresseur double R-110, bâti sur le modèle du R-55
(`tools/compresseur-r55`) et sur les plans du dossier `G:\DOCUMENTATION TECHNIQUE\40 COMPRESSEUR DOUBLE R-110`.

En ligne : https://frankyray21.github.io/pieces-3d/compresseur-r110/

## Version 1 (2026-11-30)

Le dossier R-110 ne contient que deux sous-dossiers, FRAME et TOIT R110 (aucune vue d'ensemble) :

| Pièce | N° | Plan | Au modèle |
|---|---|---|---|
| Toit R110 complet | 403112200 | TOIT R110/403112200.pdf | 6 plaques de 41 1/2 x 27 9/32 po, 1/8 po, bande de 6 po au joint pliée à 3°, chanfrein avant, encoches |
| Plaques du toit | 403112201 à 403112205 (203 en double) | TOIT R110/4031122xx.pdf | idem |
| Plaque à fente | 404082856 | FRAME/404082856.pdf | 52 1/2 x 5 1/4 x 1/2 po, fente oblongue, 4 trous 3/8-16 (emplacement estimé) |
| Plaque pliée en U | 404082857 | FRAME/404082857.pdf | 50 po, ailes de 4 3/4 po, 2 7/8 po de large, 1/4 po (emplacement estimé) |
| Plat | 404082858 | FRAME/404082858.pdf | 53 1/8 x 2 7/8 x 1/4 po (emplacement estimé) |

Repris du R-55 (points orange dans la page) : frame, cage (hauteur 54 1/8 po), poutres, anneaux, jacks,
boîte à cadrans, réservoir, ligne d'air, boîte électrique, admissions (une par compresseur), essieu et
timon. Les deux groupes compresseur + moteur + garde-courroie sont ceux du R-55, placés l'un derrière
l'autre (positions estimées). Longueur et largeur de la cage = empreinte du toit (124 1/2 x 55 1/4 po).

Rendu : peinture usée, graisse et boue sombres, sans poussière (`src/salissure.js`, couleurs de boue
assombries par rapport au R-55).

Unités du code : pouces. X = longueur (+X = bout avant, boîte électrique), Y = hauteur (0 = dessus du
frame), Z = largeur (-Z = côté garde-courroie et cadrans).

## GLB pour Unreal

`public/compresseur-r110/SM_Compresseur_R110_Unreal.glb` : mètres, Y en haut, origine au sol (même repère
que le R-55), textures JPEG (PNG pour la grille et le logo transparents). Régénérer : bouton
« GLB (jeu / Unreal) » de la page ou `window.__scene.exportGLB()`.

## Régénérer la page

    npm install
    node build.mjs

puis copier `dist/index.html` dans `public/compresseur-r110/index.html`.

## Pour aller plus loin

- Une photo du R-110 ou la vue d'ensemble (si elle existe ailleurs) pour placer les deux groupes,
  la boîte électrique et le réservoir, et confirmer la hauteur.
