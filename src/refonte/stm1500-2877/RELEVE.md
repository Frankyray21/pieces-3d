# STM-1500, unité 2877 : relevé de la refonte (Opus 5.6)

Repère de la base : pied du mât vers −X, treuil vers +X, côté hydraulique −Z. Sources : cinq photos de la machine (hors dépôt),
manuel (pages 1.x, 2.x, 8.x), `docs/unites/stm1500-2877.md`.

## Pose
Caméras des photos 1, 2 et 3, bascule, relevage, avance, place du treuil et jambes trouvés ensemble par moindres carrés sur
19 repères (douilles du traîneau, réas, plaque de bout, broche de rallonge, table, paliers du treuil) ; écart typique 0,5 % de la
hauteur d'image, 2 % au plus.

| Réglage | Calage | Posé | Ancien modèle |
|---|---|---|---|
| Bascule | 35,6° | 36° | 37° |
| Relevage | 664 mm | 660 mm | 250 mm |
| Avance de la table | 57 mm | 40 mm | 0 |
| Treuil reculé sur le traîneau | 674 mm | 674 mm | 0 |
| Jambes : bas (repère de la foreuse) | x 1 870 à 1 910, y 200 | 1 866, 196, ±190 | devant le treuil, x 950 |
| Jambes : haut (repère du mât) | x 2 120, y 603 | 2 110, 640, ±190 | x 1 450, y 800 |

Tige (repère du mât, axe y 1 235) : rubans bleus à 1 410 et 2 030, tube clair de 2 076 à 2 510 ; bague jaune à 1 160.

## D'après les photos
- Treuil à mécanique inversée (volant côté −Z, photos 2 et 4) : c'est la version UM-032-100A_L de la page 8.0.
- Arrêt d'urgence à câble sur le flanc +Z, interrupteur vers x 1 310 ; son fil fait une boucle au bout du mât et revient dessous.
- Poutre d'avance : deux plats longs de 38 × 9,5 mm au-dessus des traverses, à z ±80 (pages 1.3 et 1.13, photo 5) ; le jour se voit
  par-dessous entre les traverses (photo 4), ce n'est donc ni une auge fermée ni une simple échelle. Coupés sous la table.
- Boyaux de la tête sans gaine : couchés sur la poutre côté −Z en un paquet tordu, serré par quatre sangles brunes et un lien pâle
  (photos 4 et 5), boucle, chute au bout du mât et tas au sol (photos 1, 2 et 4).
- Attelage des jambes (page 1.10) serré sous la poutre, sans repère (la liste de l’unité le donne non monté) ; chapes du bas sur la traverse arrière.
- Capot avant du treuil (page 8.0) : fenêtre de 98 × 356 mm à 32 mm du bord avant, lettres UM sur le pan suivant, derrière le pli ;
  tôle perforée sous la fenêtre et sous les lettres (photos 3 et 4). Le tambour se voit sous le capot (photo 2, pages 8.0 et 8.3).
- Saleté par zones (boue en bas, graisse au passage de la table, ocre sur les dessus) : `teintes.js`, d'après les photos.
- Glissière claire : acier franc sur toute sa longueur, à peine gras (photos 1 et 5). Grosseurs mêlées dans la gerbe : gaines textiles inégales (photo 4).

## Boyaux : branchements (schéma hydraulique, page 4.14)
| Ligne | Trajet | Coupleur de la console |
|---|---|---|
| Rotation A et B | console → moteur de la tête | ROTATION A, B |
| Avance A et B | console → vérin d'avance | AVANCE A, B |
| Treuil, bascule, relevage | console → sélecteur 26A → treuil, ou robinets 27C et 27D → sélecteur 26B → vérins | WIRE LINE et INCL. A (supposé) |
| Mandrin | console → mandrin | INCL. B (supposé) |
| Serre-tiges | console → dessus du corps du serre-tiges | SETUP 1 (supposé) ; orifice et boyau absents du manuel |
| Drain du moteur | moteur → console | SETUP 2 (supposé) : le schéma le mène vers le RPM CONTROL et le collecteur de drain, sans nommer de coupleur |
| Arrêt d'urgence | interrupteur → boîte UM-064-1310S, entrée PULL CORD (pages 1.13 et 1.13.1) → CONSOLE JUNCTION BOX | presse-étoupe libre (supposé) |
| Groupe | pression 16, pression 12, retour 20, drain → console | comme le modèle de type |

Le schéma donne des couleurs, pas les étiquettes de la console : les coupleurs marqués « supposé » sont un choix. Chemins au sol : supposés.
Les quatre boyaux de tête suivent la poutre, la boucle et la chute des photos. EAU : capuchon (aucun boyau visible). Autres coupleurs : bouchés, comme
les entrées GUARD et SPEED 1 de la boîte d'arrêt.
La boucle est calculée comme un boyau pesant entre deux sangles, courte, basse et couchée vers le dehors (photos 4 et 5). Rayon mini : 5,1 r
(rotation B, près de la tête) ; fil d'arrêt : 3,9 r. Au sol : 6,7 r et plus.
Tracés calculés d'avance : `traces.js` ; après un changement, `node src/refonte/stm-1500/refaire-traces.mjs --eq stm1500-2877 --tout`.

## Supposé
- Console, groupe et leurs boyaux : place de `stm-place.js`, non visibles sur les photos ; places du modèle de type.
- Quatre boyaux de tête sur la dizaine visible : ceux dont le raccord est connu. Boîte d'arrêt sur la tablette du flanc −Z : page 1.13.1, non vue. Dessous du capot, chapes du bas : formes estimées.
- Non posés, comme avant : plate-forme de bois, caisse rouge, toile, boyaux pâles du mur (objets de la place, hors machine).

## Raccords : exceptions
Aucune : les deux bouts de chaque boyau et de chaque fil sont branchés.

## Patine
Couche de `_machines/patine.js` (volume des plis, pieds, coulures et huile de `_patine/volume.js` ; elle remplace l'usure du site sur les peintures) : rouge foncé encrassé, graisse brune sur le chariot, le support et le mandrin, châssis en acier brun-noir gras, glissières en acier strié et gras. Réglages : `teintes.js`.
Plancher : `_machines/stm-plancher.js`. Madriers plats et serrés, fentes noires bourrées de boue, deux clous par traverse, bois usé clair par plaques, eau et boue
qui passent d'un madrier à l'autre ; tout est peint par le shader. Brun-jaune mouillé, taché de boue (couleur mesurée sur les photos 1 et 4).
Dosages réglés à l'œil d'après les photos ; console et groupe : même état que la foreuse, supposé là où aucune photo ne les montre.
