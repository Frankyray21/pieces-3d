# STM-1500, unité MRI 2885 : relevé de la refonte

Repère : base commune du lot 6 (pied du mât vers −x, treuil vers +x, côté hydraulique vers −z). Relevé complet des photos :
`docs/unites/stm1500-2885.md` (ancien repère : x et z de signe contraire).

| Objet | Valeur | Source |
|---|---|---|
| Bascule | 41° | calage caméra + pose sur deux photos (17 points) : 41,5° ; ± 3° |
| Relevage | 310 mm | ancien calage ; le nouveau donne 360 mm avec 41,5° |
| Avance | 0 | butée du modèle ; la photo met la tête environ 0,2 m plus près du pied |
| Jambes | pied (1 000, 184, ±388), tête (2 110, 688, ±215) du mât | photos ; rouges en haut, brunes sur les 2/5 du bas |
| Treuil | version « reversed mechanic » (page 8.0), transmission côté −z | photo prise de l'arrière |
| Bord du plancher | x = −1,0 m, le pied du mât le dépasse | photos |

Caméras (champ vertical) : vue-ensemble `0.233,1.532,2.573` vers `0.906,1.460,-0.349`, 99,5° ; vue-cote `2.386,2.251,2.608`
vers `0.755,2.053,0.097`, 98,7° ; écart moyen de 5 à 10 px. Vue arrière et tête : approchées à l'œil.

Treuil : moteur, pignons, chaînes, carters, volant, vis-mère et tambour sont retournés par symétrie (triangles réorientés, orifices
suivis) ; bâti, paliers, capots, sigle UM, bras et guide-câble ne changent pas ; le ressort est déplacé, non retourné.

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
EAU : capuchon (aucun boyau visible). Autres coupleurs : bouchés.
Tracés calculés d'avance : `traces.js` ; après un changement, `node src/refonte/stm-1500/refaire-traces.mjs --eq stm1500-2885 --tout`.

## Supposé
- Console et groupe : places du modèle de type, rien sur les photos.
- Autre bout du drain du moteur : inconnu ; bouché, posé au sol (repère 5).
- Bout du câble du treuil : arrêté au rouleau du guide de tiges ; la suite n'est pas lisible.
- Faisceau de la tête : couché sur le longeron −z, tenu par deux points d'appui par boyau (aucune attache lisible sur les photos).
- Longueur des gaines grises : deux tronçons par boyau de rotation, d'après l'allure des photos.
- Boyau en U sous le bout arrière du mât (visible sur trois photos) : non modélisé, ses deux branchements sont inconnus.

## Exceptions de l'audit des raccords
- 1 LIBRE, repère 5 : le bout bouché du drain, voulu.
