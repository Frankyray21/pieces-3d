# Tête RH6230-A, émerillon, plaque de tête : relevé

## Origines, repères, montage
- **Tête (P138, P050, P142 = P054)** : x = z = 0 sur l'axe de la broche, y = 0 au plan de joint des deux demi-carters. X à l'opposé du mât.
  Appui de la semelle arrière sur la plaque : **x = -0,2177** (distance axe de broche / face avant de la plaque P134 ou P062).
- **Émerillon (P140 = P052)** : axe de broche, y = 0 à l'épaulement posé sur le bout de l'arbre (y = +0,1154 de la tête).
- **Plaque (P134, P062)** : x = 0 sur sa face avant, z = 0 au milieu, y = 0 à la hauteur du plan de joint de la tête (trous du bas).
  Plaque de 31,8 mm : face arrière x = -0,0318 ; donc **axe de broche / face arrière de la plaque = 0,2495**.
- Pose, roues : tête à [0,2177 ; 0 ; 0] dans le repère de P062 (vérifié de face sur P028, « install top drive on lowest hole set »).
- Pose, chenilles : même hauteur, mais P032 met une **entretoise (P032-28, « V30 top drive spacer ») entre la plaque et la tête** :
  environ 0,30 m de plus en X d'après P032 (à confirmer par mat-tvk ; la tête va à [0,2177 + entretoise ; 0 ; 0]).
- Trous de la semelle : z = ±0,183, y = -0,1595 / -0,1151 / -0,0706 / -0,0262 / +0,0183 (pas de 44,45 mm) ; huit rangées sur les plaques.
- Mât : gorge des coulisseaux (barres de guidage) à z = ±0,2645 (fond de la gorge), x = -0,0688 ; coulisseaux de 673 mm centrés à
  y = +0,029 (chenilles) et +0,036 (roues) ; blocs d'usure en appui sur le mât à x = -0,0375 (chenilles), -0,036 (roues), z = ±0,18 à 0,19.
- Chapes du vérin d'avance : z = ±0,131 (chenilles), ±0,12 (roues) ; de x = -0,032 à -0,215 ; lumière centrée à x = -0,120, y = -0,007 / +0,031.
- Tige de forage : bas du raccord d'usure à y = -0,3093.

## Hauteurs de la tête (repère de la tête)
Bas du raccord d'usure -0,309 ; chapeau de palier -0,229 ; dessus du carter +0,064 ; dessus des moteurs +0,267 (ME18), +0,261 (ME12) ;
carré de l'émerillon +0,409 ; bout du petit tube +0,435. **Hauteur totale 0,744 m** ; largeur 0,54 ; profondeur 0,43.

## Prises (`view.prises` de P138 et P050)
| nom | place | sens |
|---|---|---|
| A_D, B_D (moteur droit, +Z) | [0,066 ; 0,128 ; 0,172], [0,066 ; 0,128 ; 0,219] | +X |
| A_G, B_G (moteur gauche, -Z) | [0,066 ; 0,128 ; -0,219], [0,066 ; 0,128 ; -0,172] | +X |
| AIR (entrée 2 po de l'émerillon) | [0,040 ; 0,361 ; 0] | +X |
| CAPTEUR_D, CAPTEUR_G (M12) | [-0,051 ; 0,146 ; 0,247], [-0,051 ; 0,146 ; -0,144] | arrière droite |
| GRAISSE (graisseur 1/8 NPT) | [0 ; 0,185 ; 0,096] | +Z, tourne avec la broche |
| REMPLISSAGE, NIVEAU, VIDANGE (réducteur) | voir rh6230.js | |

Entraxe A-B : 47 mm, donc boyau de rayon 0,015 au plus (3/4 po) pour que les écrous passent. Les deux moteurs tournent dans le même
sens : A avec A, B avec B. **Pas de drain** : ni dessin ni liste n'en montre sur ces moteurs, aucune prise n'est donnée.
La famille ne contient aucun boyau : rien à auditer ici, tout se joue au montage (P054 de du311, P028, P032).

## Échelles et sources
- P144 (coupe) : 0,5577 mm par point, sur la cuvette de 247,65 mm (6 1/2 x 9 3/4 po) et les roulements 45 x 100 x 25 (6309).
- P140 (coupe) : 0,3403 mm par point, sur les roulements 75 x 130 x 25 ; recoupé par le boulon 3/8 et l'écrou 7/8.
- P138 : dessin du bas, isométrie vraie vue de l'avant gauche (az 315), 830 px/m ; calque de P138 : écarts de moins de 3 mm sur les
  carters, les vis, l'émerillon et les orifices. Largeurs et hauteurs recoupées de face sur P028 (340 px/m).
- P134 : petite vue du bas (az 45), 466 px/m, tirée de la longueur 26 1/2 po des coulisseaux ; calque à 5 mm près environ.
- P062 : calque de face sur P028, 5 mm près ; largeur et fenêtre tirées de l'isométrie couchée ; gorge, chapes et trois trous du support tirés de la coupe B-B de P080.

## Suppositions
- Tête, émerillon et moteurs peints en noir : d'après les seules photos où la tête est visible (petites, vues de loin).
- Nombre de dents de la grande roue (74, pour 15 aux pignons) : calculé de l'entraxe 195,7 mm, à peu près le compte du dessin.
- Nom des roulements déduit des proportions, pas du manuel. Intérieur des moteurs non modélisé (le manuel ne le montre pas).
- Position des bouchons 1/8 et 3/8 du dessous, de la vis sans tête (P142-14) : approchée.
- P408 : la feuille dit « no illustration available ». Les cinq outils sont des formes plausibles, taillées sur les pièces qu'ils servent.
- P140 : les trousses 27 et 28 (doubles des joints et roulements) sont posées à côté.
- Hauteur de la tête sur la plaque des chenilles : supposée sur les trous du bas, cohérente avec P032 à 2 cm près.
- Filets n° 28 et n° 24 : profil suggéré, seul le diamètre d'entrée change.
