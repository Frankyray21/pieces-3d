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

## Supposé
- Console et groupe : places communes du lot 6 (groupe mis d'équerre pour alléger le calcul des boyaux), rien sur les photos. Bloc de raccords du longeron : hypothèse commune.
- Autre bout du drain du moteur et de l'ouverture du mandrin : inconnu ; bouchés, posés au sol (repère 5).
- Bout du câble du treuil : arrêté au rouleau du guide de tiges ; la suite n'est pas lisible.
- Faisceau de la tête : couché sur le longeron −z, tenu par deux points d'appui par boyau (aucune attache lisible sur les photos).
- Longueur des gaines grises : deux tronçons par boyau de rotation, d'après l'allure des photos.
- Boyau en U sous le bout arrière du mât (visible sur trois photos) : non modélisé, ses deux branchements sont inconnus.

## Exceptions de l'audit des raccords
- 2 LIBRE, repère 5 : les deux bouts bouchés ci-dessus.
- 1 ÉCART, repère 3 (console, 16/4) : vient de la console du modèle de type.
- 1 PLI à 3,1 r : boyau du moteur du treuil, au départ du bloc du longeron (courbe serrée au-dessus du bloc).
