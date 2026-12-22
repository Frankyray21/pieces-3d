# Relevé : capots de la DU311 sur roues (P240, P422, P424, P426, P428, P488)

Modèles 3D refaits à neuf par Opus 5.6, d'après les pages du manuel et les photos de référence.

**Origine de toutes les feuilles** : repère de la machine (m ; X avant, Y haut, sol y = 0, Z droite, x = 0 au milieu des essieux). Pose à [0, 0, 0].
P424, P426, P428 sont bâties en place dans P422. Portes fermées ; `ouvert: true` les ouvre comme au dessin (angles approchés).

## Prises
`P240` : radiateur_haut, pivot_haut, pivot_bas, tube_bas, poteau_haut, poteau_bas (voir `moteur.js`).

## Cotes et sources
| Cote | Valeur | Source |
|---|---|---|
| Capot moteur, x | −2,66 à −1,19 | P010, plan de P220 |
| Capot compresseur, x | −3,96 à −2,66 | P422 (218,3 px/m) |
| Demi-largeur ; pli arrière | 0,90 ; x = −3,40 → z 0,862 | P422 dessus |
| Toit, y | 2,103 avant ; 2,066 au joint ; 1,963 arrière (4,5°) | P422, P010 |
| Bas des portes | compresseur 1,122 ; moteur 1,096 / 1,291 | P422 ; P010 |
| Trou du ventilateur (gauche) | x −3,241, y 1,371, r 0,2965 | P424 |
| Carénage P488 | x −3,25, y 1,348 | P488, vues 1 et 2 |
| Grille de la porte droite | x −3,318 à −2,727, y 1,227 à 1,735 | P428 |
| Grilles du moteur | D x −2,43 à −1,60, y 1,392 à 1,832 ; G x −2,52 à −1,255, y 1,345 à 1,872 | P240, P010 |
| Fente du toit | z 0,386 à 0,676 | P422, P010 |

Surfaces laissées libres pour SANDVIK / DU311 (famille options) : flancs z = ±0,90 au-dessus des grilles du compresseur, bande y > 1,88 des portes moteur.

## Suppositions
- Bas des portes moteur relevé d'environ 4 cm sur P010 pour dégager l'aile.
- Panneau arrière 22 (P240) plein ; raccords 6, 36 à 38, 41 à 43 placés d'après P244.
- P488 : place exacte de 2, 4, 7, 16, 17, 19 et des isolateurs du bas.
- P422 : épaisseur et découpe des isolants, petits supports.
- Plaques près des poignées des portes moteur : vues sur P010 seulement.

## Exceptions
- Pare-chocs latéral tubulaire : P420 (famille air), pas ici. Gyrophares : absents de la liste de P488, seul leur support est fait.
- Cadre rectangulaire du toit moteur vu sur P010 : absent de P240, non modélisé.
- Mode `ensemble` : isolants, loquets et vis cachés allégés ou omis.
