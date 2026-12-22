# cabine-std : relevé

Repère machine (sol y = 0, x = 0 au milieu des essieux, z = 0 dans l'axe). **La cabine est posée EN TRAVERS** : le conducteur
regarde la gauche (−Z), le mur des manomètres est contre le capot du moteur (−X), le tableau de bord et le panneau 21 sont vers
l'articulation (+X). Preuve : P010 (le grand côté du toit suit Z) et photos U099, U116.

## Échelles
| Feuille | px/m | D'où |
|---|---|---|
| P280 (côté, dessous) | 297 | écart des oreilles du châssis (0,535 m en X), vérin 2 1/2 po ; les brides de P284 et P010 donnent 304 à 310 |
| P282 (dessus) | 324 | rapport à P280 |
| P278, P286 (isométries) | 293 | calque : écart de 16 mm au plus sur quatre points |
| P288 | 243 | broches de 6 à 6 1/4 po, largeur du toit |
| P284 | 429 | bride SAE 2 po et contenance (443 par les seuls boulons : 3 % près) |
| P234 | 470,6 | batteries groupe 31, longueur du coffre sur P010 ; calque : 4 mm au plus |

P010, dessin du bas : ce n'est pas une isométrie vraie, l'élévation est de 30 degrés environ (pentes mesurées 0,49 à 0,52).
Calque : `--az 45 --el 30 --ech 130.7 --points "0,0,0@689.6,1582.6"` ; dessin du haut : `--az 225 --ech 130.7 --points "0,0,0@767.4,951"`.
Largeurs justes ; le haut de la cabine et le toit sortent environ 5 cm plus haut que sur P010 (toit jusqu'à 10 cm sur la vue du haut).

## Origines
| Feuille | Origine | Pose |
|---|---|---|
| P278, P286, P234 | repère machine | 0 ; 0 ; 0 |
| P288 | milieu du dessous de la semelle | −0,771 ; 1,534 ; 0,885 |
| P290 | milieu des supports, au plancher | −0,734 ; 1,15 ; 0,42 |
| P284 | centre du réservoir, couvercle vers +X | −0,596 ; 0,595 ; −0,579 |
| P238 | centre du corps, cartouche vers +Y | dans P234 |

## Cotes utiles
- Pivots de la cabine : y = 1,053 ; z = +0,515 (arbre 31) et −0,542 (axes 30) ; bossages à x = −0,4435 et −0,9705, donc ENTRE les
  oreilles du châssis en X. En Z, les oreilles de porteur-std sont à ±0,605 : 9 cm d'écart à l'arrière, 6 cm à l'avant.
  Le pas entre pivots mesuré sur P280 est de 1,06 m ; à trancher au montage (déplacer les oreilles plutôt que la cabine).
- Encombrement : x −1,18 à −0,10 ; z −0,90 à +1,00 (toit +1,07) ; mur 2,133, flanc 1,992 ; toit 2,73.
- Compartiment : x −1,21 à −0,09 ; y 0,40 à 1,52 ; z 0,605 à 1,00 ; équerres 50 jusqu'à z = 0,205, y = 0,935. La cabine s'emboîte dessus à y = 1,5276.
- Vérin de bascule : fût en (−1,067 ; 1,375 ; −0,40), tige en (−1,067 ; 1,222 ; 0,364) : l'attache de la tige revient au châssis.

## Prises
Mâles JIC (`male: true`, brancher avec `raccordA: { adapt: false }`) sauf mention « bossage ».
- P278 : `mano_1` à `mano_9` (JIC 4 ; 1 = circuit hydraulique, à l'arrière ; ordre de U119) ; `valve_P` (12), `valve_T` (8), `valve_X`, `valve_BS1`,
  `valve_BS2`, `valve_BR1`, `valve_BR2`, `valve_S1`, `valve_S2`, `valve_S3` (6) ; `valve_BR1_mano`, `BR2`, `S1`, `S2` `_mano` (4) ; `collecteur_*` ;
  bossages : `bascule_fond`, `bascule_tige`, `toit_av_fond`, `toit_av_tige`, `toit_ar_fond`, `toit_ar_tige` ; `collier` (passage de boyau).
- P284 (noms du manuel) : `drain_moteur`, `retour_filtre`, `drain_pompe`, `drain_pompe_60cc`, `reservoir` (16), `drain_accu_frein` (12), `desaeration` (6),
  `pompe_ventilateur` (16), `pompe_charge` (20), `pompe_60cc` (embout cannelé de 2 po : collier, pas d'écrou), `sonde` (électrique).
- P234 : `ev1` à `ev7` `_haut`, `_avant`, `_bas` (un « 2 » de plus pour la seconde sortie d'un té), `navette1` à `3` `_a`, `_b`, `clapet_1`, `clapet_12`, `clapet_2`, `clapet_3`,
  `vanne_av`, `frein_1` à `3`, `accu_1` et `2` `_haut`, `_cote` (6) ; `frein_accu` (12) ; `bloc_pression_1` à `8` (4) ; `mesure_*`, `pressostat_*` (ni boyau ni écrou).
- P238 : `1`, `2`, `3` (bossages).
- Aucun boyau dans les listes de ces feuilles. L'audit compte le flexible de l'extincteur.

## Supposé ou faible
- Direction : pas de volant ; manche de P290 (« manche de conduite », U116). Ses fils et le tableau de bord ne sont dans aucune liste : pupitre dessiné d'après U118 et rattaché au repère 25.
- Pédale d'accélérateur : dessinée sur P282 et photographiée, sans repère ; rattachée à 28.
- P234 : place exacte des sept sélecteurs, leurs raccords et les orifices sont répartis pour respecter les quantités (la feuille ne les cote pas). Vis 38 : la liste donne 0, dix sont montrées sans repère.
- Repère 13 à 15 des étiquettes de manomètres : texte d'après la photo de P282.
- P288 dessine les montants sortis ; ils sont rentrés d'un cran (`BAISSE`, 76 mm) pour P010.
- Extincteur : diamètre 148 mm (le dessin en montre 120, trop peu pour 20 lb).
- Repères 3, 34, 42, 43 et support 38 : formes simplifiées.
