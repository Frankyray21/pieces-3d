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
- Départ de la boucle d'air grise : sortie du filtre à air du réservoir (F11 rep. 7) ; la photo ne montre pas ce départ.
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

## Tour 2 (22 décembre 2026) : choix et raisons

- **Toit** : tôles et trappe noires, cadre et support de flèche rouges. Le constructeur montre ce partage sur la 5200 (couverture F01, vues F03) ;
  les dessins de la 6200 sont au trait et aucune photo ne dit le contraire. Tube carré, onglets, pattes et semelles : déjà au modèle (`toit.js`).
- **Moteur bleu**, comme au manuel (F01, F03, F09, F10). Le gris-bleu de l'unité 2819 est ce bleu sous la poussière : la photo 10 le montre là où
  elle est frottée. Bout d'arbre arrière retiré (pas de surcompresseur sur la 6200), capot à fentes couchées et pastille pleine (photo 10).
- **Colliers bleus** : ils tiennent la ligne d'air de la 5200 (F11 rep. 1, 3, 5, 6, 7, 8). Même entraxe à 5 mm près (490 et 495 mm).
  L'arrivée d'air inventée sur la plaque est retirée ; la boucle grise part du filtre.
- **Réservoir d'huile de foration** : noir (F01, F03, F11 rep. 26) ; pompe verticale 20 à la place de l'évent, place supposée. Régulateur 21,
  manomètre 23 et clapet 27 non montés : leur raccordement sur la 6200 n'est pas documenté.
- **Boyaux** : grosseurs de 17 à 48 mm au lieu de 14 et 18 mm presque partout ; ruban spiralé lisse sur le faisceau. Le nombre reste celui des
  orifices connus (48 boyaux) : l'avant droit du pont reste donc plus dégagé que sur la photo 5 de la 2819.

## Tour 3 (22 décembre 2026)

- **Chenilles** : patins, maillons, axes et bagues jaunes, le reste noir, comme sur F03, F04, F05 et F06 du manuel P15125-MRI et sur la 5200 de type
  (mêmes pièces). Le brun-gris d'avant venait des photos d'une machine usée ; l'unité 2819 le garde.
- **Panneaux de la nacelle** : tôle perforée gris clair dans un cadre rouge, même décision que pour la 5200 (F03 et F04).
- **Boyaux de tête** : rotation en 1/2 po (23 mm), avance en 3/8 po (18 mm), air de 48 mm ; une seule courbe chacun, sanglés à la sortie de la platine.
- **Air** : deux colliers à garniture sur la plaque, puis une chaise soudée sur la traverse haute du cadre avant (forme supposée) ; il passe hors du
  faisceau jusqu'à l'anneau de la platine 23. Le collier supposé du flanc du mât est retiré.
- **Bas du mât** : retenue bridée à la poutre gauche ; centrage et bas de l'appui sanglés au fût du vérin d'appui. Colliers et chemins supposés.
- **Stabilisateurs avant** : le boyau du bas suit celui du haut par-dessus la chenille et tombe derrière le fût, en dehors du plan de la chenille, sur un coude.
- **Chrome** (`chrome.js`) : les tiges portent leur propre décor de reflets ; le studio presque uni du site les rendait gris mat.

## Tour 4 (26 décembre 2026) : les photos passent avant le manuel de la 5200

- **Chenilles** : patins et maillons d'acier nu, gris-brun, polis à la crête, boue entre les barrettes (photos 3 et 10 à 12 de l'unité 2819, la seule 6200
  photographiée). Remplace le jaune du tour 3, tiré du manuel de la 5200, qui le garde. À confirmer par le client pour une machine neuve.
- **Réservoir d'huile de foration** : rouge, gros bouchon noir cannelé, étiquette « ROCK DRILL OIL », écusson du fabricant presque aussi large que la face
  (photo 3). Le manuel de la 5200 le montre noir (F11 rep. 26) : les deux sources se contredisent, la photo d'une 6200 l'emporte.
- **Écusson** : découpe en croix, crème, noir et rouge (photos 3 et 11), aussi sur le flanc gauche de la cuve.
- **Conduite d'air** : tuyau rigide de 2 po au bord du tablier, dans trois colliers Stauff en deux moitiés posés sur les six appuis 2843019 du dessin F07
  (rep. 8) ; manchon et réduction à chaque bout (photo 10). Le boyau du filtre et celui du mât s'y vissent ; longueur prise entre les appuis, départ supposé.
- **Tige** : acier brun, huileux et rayé (photo 1), plus de jaune.
- **Boulons** : aux deux tiers repeints avec la tôle, par groupes, les autres ternis (photos 3 et 10).
- **Moteur** : même bleu, pâli et voilé de poussière (photo 10). **Toit** : la poussière va aux rives, au joint et aux boulons ; le plat reste noir.
- Boyaux de rotation laissés en 1/2 po (dessin) : plus gros, leurs coudes ne tombent plus sur les orifices des moteurs.

## Laissé sans boyau

- Vérin de fermeture des tables (orifices 20) et vérin de centrage gauche (8) : raccordement absent du manuel. Orifices libres bouchonnés.

## Lignes des boyaux

- `traces.js` contient les lignes moyennes calculées d'avance (corde pesante, 450 tours), en dixièmes de millimètre. Si un
  orifice bouge de plus de 2 mm, la ligne est recalculée à l'ouverture. Après un changement de tracé dans
  `boyaux.js`, regénérer ce fichier : `globalThis.TRACEUR = {}`, construire P01, puis enregistrer l'objet obtenu.

## Contrôle des raccords (P01)

- 49 boyaux, 98 bouts : 98 corrects ; aucun pli, aucune traversée, aucune exception.
