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

- Chemin des 48 boyaux, colliers et brides doubles : aucun schéma hydraulique au manuel. Les bouts sont de vrais
  orifices ; l'attribution des tranches des bancs aux fonctions est supposée.
- Échelle de la chenille (0,93) et du moteur (0,8 de celui de la 5200) : calées sur l'encombrement et sur l'entraxe des pattes.
- Berceau du mât (dans F14) : plaque de liaison entre la table F17 et la glissière, forme estimée d'après photos.
- Coude d'arrivée d'air sur la plaque : une boucle grise est visible sur photo, son départ ne l'est pas.
- Bagues de console du mât (platine 23) : six passages supposés, un par boyau.
- La tige s'arrête au niveau du sol.

## Bancs de valves et organes ajoutés (22 décembre 2026)

- Bancs de la 5200 refaite, orifices A et B **au dos** (`orifice()` de `cubex-mri-5200/plancher.js`) ; tous les tracés sont repris dessus.
- Distributeur de translation (F11.16) sous le capot de la console ; pompe à eau (F11.35), filtre de retour (29, 30) et collecteur (32) : pièces
  des listes de la 5200. Place de la pompe : la console 10061628 soudée au réservoir porte ses huit trous. Place du filtre et du
  collecteur, devant la bague 1 1/4 po : supposée.
- **Couleur du mât** : bâti, tables et tête rouges, rails gris clair, comme sur F01, F03, F14 et F15 ; le bâti de l'unité 2819 est rouge aussi,
  sous la rouille. L'ancien modèle le peignait gris-noir d'après des photos de terrain qui ne sont plus au dossier : à confirmer sur une machine.
- Plaque du moteur : place supposée ; elle ne porte que des valeurs connues (37 kW, bâti 326T, 600 V, 60 Hz), sans marque.

## Laissé sans boyau

- Vérin de fermeture des tables (orifices 20) et vérin de centrage gauche (8) : raccordement absent du manuel. Orifices libres bouchonnés.

## Lignes des boyaux

- `traces.js` contient les lignes moyennes calculées d'avance (corde pesante, 450 tours), en dixièmes de millimètre. Si un
  orifice bouge de plus de 2 mm, la ligne est recalculée à l'ouverture. Après un changement de tracé dans
  `boyaux.js`, regénérer ce fichier : `globalThis.TRACEUR = {}`, construire P01, puis enregistrer l'objet obtenu.

## Contrôle des raccords (P01)

- 48 boyaux, 96 bouts : 96 corrects ; aucun pli, aucune traversée, aucune exception.
