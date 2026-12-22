# Cubex/MRI 6200 : relevé de la vue d'ensemble P01 (refonte 2026-12)

Repère : X vers le mât, Y vers le haut, Z positif à droite (réservoir de lubrification) ; sol à y = 0. La moitié « structure »
(P02, P03, P04, châssis, glissière, stabilisateurs, console) a son relevé dans `RELEVE-structure.md`.

| Pièce | Cote ou pose | Source |
| --- | --- | --- |
| Moteur 37 kW (F10) | pattes 12 1/2 × 12 po sur les bossages 6 : x 1,111, z -0,2015 ; ventilateur à gauche, pompes à droite | bossages du dessin F07 ; photos |
| Banc de forage (F09.x, droite) | x 1,900, z 0,511, tourné de 21,6° ; quatre bossages 2 (3 1/4 po) | F07 ; photos |
| Banc de mise en place (F09.x, gauche) | x 1,956, z -0,454, tourné de 153,4° ; quatre bossages 2 | F07 ; photos |
| Mât (F14 à F18) | pièces de la 5200 ; vertical, axe des glissières x 3,7165 ; tables fermées sur la tige | P15125-MRI ; photos |
| Chenilles (F05) | pièces de la 5200 à l'échelle 0,93 ; barbotin dans la découpe ronde du flanc (x 0,883) | longueur de la fiche 6200 ; modèle SolidWorks |

## Écarts avec l'ancien modèle

- Le moteur et les deux bancs suivent les bossages de la plaque (F07) et les photos, et non les positions de l'ancien modèle.

## Supposé

- Chemin des 40 boyaux, colliers et brides doubles : aucun schéma hydraulique au manuel. Les bouts sont de vrais
  orifices ; l'attribution des tranches des bancs aux fonctions est supposée.
- Échelle de la chenille (0,93) et du moteur (0,8 de celui de la 5200) : calées sur l'encombrement et sur l'entraxe des pattes.
- Berceau du mât (dans F14) : plaque de liaison entre la table F17 et la glissière, forme estimée d'après photos.
- Coude d'arrivée d'air sur la plaque : une boucle grise est visible sur photo, son départ ne l'est pas.
- Bagues de console du mât (platine 23) : six passages supposés, un par boyau.
- La tige s'arrête au niveau du sol.

## Bancs de valves

- `banc.js` : banc à orifices sur le flanc, celui pour lequel les lignes ont été tracées. La 5200 refaite a depuis ses
  orifices A et B au dos (photo de l'arrière) : reprendre ici ce banc et ses tracés (`orifice()` de plancher.js).

## Laissé sans boyau

- Vérin de fermeture des tables (orifices 20), vérin de centrage gauche (8) et moteurs de chenille : raccordement
  absent du manuel et des photos. Pompe triplex : aucun repère à la vue P01, donc non modélisée.

## Lignes des boyaux

- `traces.js` contient les lignes moyennes calculées d'avance (corde pesante, 450 tours), en dixièmes de millimètre. Si un
  orifice bouge de plus de 2 mm, la ligne est recalculée à l'ouverture. Après un changement de tracé dans
  `boyaux.js`, regénérer ce fichier : `globalThis.TRACEUR = {}`, construire P01, puis enregistrer l'objet obtenu.

## Contrôle des raccords (P01)

- 40 boyaux, 80 bouts : 80 corrects ; aucune exception.
