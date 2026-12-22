# mat-tvk : relevé, places et prises

Sources : feuilles P032, P034 (avance montée), P040 à P048, P118 à P136, P148 à P164 du manuel DU311-TVK ; P096, P390 des roues.
Tout est en mètres. Repère du mât : axe de forage à x = 0, z = 0 ; dessous de la semelle à y = 0 ; ouverture et tête vers +X ; Z = droite.

## Échelles et cotes
- P130 : élévation 30,8° (pas 35,3°), 413 px/m. Recoupée par le fût de 7 po, le tube de 5 po, la tige de 2 1/2 po (à 1 %) et les coulisseaux
  de 26 1/2 po ; hauteur totale trouvée : 3,048 m (10 pi). Calque : écarts de 6 mm au plus aux coins. P032 : 440 px/m, P034 : 307 px/m.
- Mât : 0,425 × 0,29 × 3,048 ; flancs de 1/2 po et doublures de 1/4 po (déduits des jeux 1/2 et 3/4 po cotés sur P136). XF = −0,47 (face
  avant), XB = −0,76 (face arrière), axe du vérin x = −0,58, axe des stingers x = −0,615, z = ±0,4925.
- Colliers de 4 po : 0,0695 de l'axe à la face, boulons à 0,114 ; deux colliers de P152 espacés de 0,118. P118 : bras de 2 po, platine de 8 po.

## Origines et places dans le repère du mât (constantes `MAT`, `SUPPORTS` exportées)
| Feuille | Origine | Place (x, y, z), rotation |
|---|---|---|
| P130 | repère du mât | 0 ; `sansTete: true` retire P134 |
| P132 | dessous de la bride basse | −0,58 ; 0 ; 0 (dans P130) |
| P134 (tete) | milieu de la face avant de la plaque | −0,42 ; 2,549 ; 0 (dans P130, haut de course) |
| P136 avant (P130) | bas de la barre, contre le flanc | −0,474 ; 0,2725 ; ±0,2125 (dans P130) |
| P124 arrière (P032, 29) | la même | droite : −0,756 ; 2,9525 ; 0,2125, rot [0, 0, π], `inverse: true` ; gauche : −0,756 ; 0,2725 ; −0,2125, rot [0, π, 0] |
| P164 | milieu du stinger | −0,615 ; 1,556 ; ±0,4925 (gauche : rot [0, −π/2, 0], orifices vers l'arrière) |
| P118, P120, P122 | axe du stinger, dessus du bras | −0,615 ; y ; ±0,4925 (gauche : rot [0, π, 0]). Gauche : P118 à 2,672 et 1,89, P122 à 1,694 et 0,677, P120 à 0,499 ; droite : P118 à 2,672, P122 à 1,694, P120 à 0,499 |
| P148 | axe du stinger, collier | −0,615 ; 1,88 ; 0,4925 |
| P150 | face de portée du bloc | −0,774 ; 1,64 ; −0,576 (contre la plaque du bras à tiges) |
| P152 | axe du stinger, entre les colliers | −0,615 ; 0,98 ; 0,4925 |
| P154 | axe du stinger, collier | −0,615 ; 0,613 ; 0,4925, rot [0, −0,372, 0], `pied: 1.096` : l'équerre tombe sur les deux trous de la tablette de P156 |
| P156 | axe du stinger droit, vis du chapeau | −0,615 ; 1,6685 ; 0,4925 ; ses vis remplacent celles des chapeaux : `sansVis: true` au P118 du haut et au P122 du milieu, à droite |
| P046 | milieu des quatre vis de 3/4 po | −0,2177 ; 2,6556 ; 0,045, `sansFourche: true` (avance-tvk/montage.js ; monte et descend avec la tête) |
| P040 | repère du mât | 0 ; `yAimant` suit la tête (2,5 en haut de course) |
| P042 | face arrière du bloc | −0,655 ; 1,07 ; −0,2125, rot [0, 0, −π/2] (flanc gauche, tés en bas) |
| P048 | face arrière | sur la colonne du bras à tiges (famille bras-tvk) |
| P160, P162, P096, P390 | sous les deux paires | P162 : −0,804 ; 1,1625 ; −0,345 ; P160 : −0,66 ; 0,635 ; 0,665 (place supposée, non montrés sur P034) |
- Face arrière qui reçoit P026 : plan x = −0,76, barres P124 de y = 0,2725 à 2,9525, trous x = −0,73, pas de 0,2425. Barre à chapes
  du bas : dehors, x = −0,786 à −0,76, axes à y = 0,1, z = ±0,347, bagues de 19 mm.
- Oreilles des pivots (centreurs) : x = −0,527, z = ±0,265, trous de 53 mm, dessus à y = 0,041 et 0,208.

## Prises (`view.prises`)
Toutes les prises posées sur un bout mâle JIC se branchent avec `raccordA: { adapt: false }` (l'écrou couvre le filet). Rayons : -6 0,009 ;
-8 0,011 ; -12 0,015 ; -32 0,034.
- P130 : `G1` à `G10` (flanc gauche) et `D1` à `D10` (droit), du haut vers le bas, reliés deux à deux par les tubes 3 ; `verinHaut`,
  `verinFutHaut`, `verinFutBas`, `verinBas` (-12).
- P132 (orifices nus, sans `adapt: false`) : `hautAvant`, `bas`, `futHaut`, `futBas` ; `tourillonG`, `tourillonD` pour la plaque de tête.
- P164 (orifices nus) : `teteHaut`, `teteBas`, `fondHaut`, `fondBas`. P048 (nus) : `PA1` à `PA10`.
- P148, P150 : `1A 1B 2A 2B 3A 3B`, P150 ajoute `2AT…` (sortie de côté des tés). P152 : `EA EB SA SB PA PB`. P042 : `MA1…`, `VB2…`, `…T`.
- P156 : `boucle1` à `boucle6` (vers le haut), `bas1` à `bas5`, `derive1`, `derive2`, `airHaut`, `airBas` (-32).
- P046 : `boucle1` à `boucle6` (coudes vers l'avant), `tete1` à `tete5`, `air` (femelle 2 po, orifice nu), `airTete` (-32).
- P160 et P162 : `male1`, `femelle1`, `male2`, `femelle2` (femelles NPT, orifices nus). P040 `capteur`, P154 `cable`.

## Suppositions et exceptions
- P156 et les autres feuilles ne contiennent AUCUN boyau : la boucle elle-même vient des trousses P058, P060, P088, P090. Les deux
  « tuyaux » de P156 sont les câbles anti-fouet de 96 po, bouts libres comme sur le dessin ; à l'avance montée ils se pincent dans
  les deux blocs percés de P046.
- P156, émerillon : une vue isométrique seule laissait deux places ; la bonne (x +0,026, z +0,209 du stinger) vient du croisement avec les
  détails B et C, vus par-dessous, et tombe où P032 le montre.
- P046 : fond et tablette relevés à environ 15 mm ; hauteur du gousset courbe supposée.
- Barre de guidage : 32 mm de profondeur sur le détail A, 46 mm sur les vues en perspective ; 46 retenu.
- Intérieur de P132 et de P164 : diamètres d'après les coupes, longueurs coupées au dessin donc supposées.
- Couleur : tubes des stingers rouges, brides du vérin noires, corps du sélecteur en fonte noire (non dit au manuel).
- Plaque P134 : tant que la famille tete n'est pas réunie, une plaque simple la remplace dans P130. Leurs rainures en V sont à z = 0,283 ;
  l'arête des barres est ici à 0,258 et leurs chapes tombent 4 cm devant l'axe du vérin : à accorder au montage.
- Mode ensemble : 163 928 triangles pour les pièces de l'avance (P160 et P162 non comptées), soit 9 % de plus que les 150 000 prévus.
  Les plus lourdes : P130 (43 994, P132 compris, avec la plaque simple au lieu de P134 : la vraie pèsera plus), P156 (26 818), P046 (18 366), P040 (11 764).
- P156, goulotte : haut fuselé peu incliné puis rabat au-dessus de la bride, relu sur le dessin ; l'ancien pan à 31° coupait les six boyaux
  de la boucle. En mode ensemble, tout `tvk` passe par `leger(q = 0,52)`.
