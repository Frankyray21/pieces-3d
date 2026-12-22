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
- Boyaux de la tête sans gaine : couchés sur la poutre côté −Z, liés par une cordelette, boucle, chute au bout du mât ; deux
  d'entre eux reviennent s'appuyer au bout du support (photos 1, 2 et 4).
- Attelage des jambes (page 1.10) serré sous la poutre, sans repère (la liste de l’unité le donne non monté) ; chapes du bas sur la traverse arrière.
- Capot avant du treuil : ouverture de 98 × 356 mm du manuel, tôle perforée dessous, lettres UM.

## Boyaux : branchements (schéma hydraulique, page 4.14)
| Ligne | Trajet | Coupleur de la console |
|---|---|---|
| Rotation A et B | console → moteur de la tête | ROTATION A, B |
| Avance A et B | console → vérin d'avance | AVANCE A, B |
| Treuil, bascule, relevage | console → sélecteur 26A → treuil, ou robinets 27C et 27D → sélecteur 26B → vérins | WIRE LINE et INCL. A (supposé) |
| Mandrin | console → mandrin | INCL. B (supposé) |
| Serre-tiges | console → dessus du corps du serre-tiges | SETUP 1 (supposé) ; orifice et boyau absents du manuel |
| Groupe | pression 16, pression 12, retour 20, drain → console | comme le modèle de type |

Le schéma donne des couleurs, pas les étiquettes de la console : les coupleurs marqués « supposé » sont un choix. Chemins au sol : supposés.
Les quatre boyaux de tête suivent la poutre, la boucle et la chute des photos. EAU : capuchon (aucun boyau visible). Autres coupleurs : bouchés.
Tracés calculés d'avance : `traces.js` ; après un changement, `node src/refonte/stm-1500/refaire-traces.mjs --eq stm1500-2877 --tout`.

## Supposé
- Console, groupe et leurs boyaux : place de `stm-place.js`, non visibles sur les photos ; places du modèle de type.
- Quatre boyaux de tête sur la dizaine visible : ceux dont le raccord est connu. Dessous du capot, chapes du bas : formes estimées.
- Non posés, comme avant : plate-forme de bois, caisse rouge, toile, boyaux pâles du mur (objets de la place, hors machine).

## Raccords : exceptions
- LIBRE (−0,34 ; 0,02 ; −2,17) : fil de l'arrêt d'urgence, autre bout inconnu, bouchon posé au sol. Le drain du moteur finit de
  même par un bouchon.
