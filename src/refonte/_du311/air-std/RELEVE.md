# Relevé : pont arrière et installation du surpresseur (air-std, du311-std)

Repère de P416, P420, P430 : celui de la machine (X avant, Y haut, Z droite ; sol y = 0 ; x = 0 au milieu des essieux). À poser à [0, 0, 0].

## Échelles
- P416, vue de côté : 199 px/m, recoupée par la courroie de 100 po et le volant de 20,6 po. P416 isométrique : 332 px/m. P470, encart : 309,6 px/m. P430 : 698 px/m.
- Face avant du châssis x = −2,666 ; dessus de la ceinture y = 0,985 ; dessus du plancher y = 0,415.
- Contrôle : 2 à 4 mm sur trois points de P416. Sur P430, superposition à l'œil seulement. L'échelle de P010 donnée au contrat diffère d'environ 5 % de P416 : P416 suivie.
- P482 est dessiné environ 7,5 cm plus haut sur P430 que sur P416 : hauteur de P416 suivie (colliers du châssis).

## Places dans la machine : `PL`, `DEAU` et `REEL` dans pont.js
## Origines
- P466, P468 : milieu de la face arrière de la plaque, orifices vers −X. P476 : milieu du corps, bride vers +X, arrivées vers −Z. Autres feuilles : voir l'en-tête du builder.

## Prises de P416, P420 et P430
- `air_comprime` (−2,765 ; 1,147 ; −0,096, vers +Y) : bout `tuyau_ar_arriere` de P292, vers le réservoir avant P188.
- `air_mine`, `eau_mine`, `eau_mine_2`, `eau_vers_avant`, `eau_lavage`, `eau_depart_2`, `eau_evacuation`, `purge_filtre`, `purge_separateur`, `purge_auto`, `commande_receveur`, `sonde_eau`. P416 : `moteur_elec`, `devidoir_A`, `devidoir_B`.

## Boyaux
Circuits d'après le schéma P492. P430 dit que les boyaux d'air ne sont pas montrés : les branchements viennent du schéma, les tracés sont supposés.
Hors liste : dérivation nº 20, eau nº 16, pilotage et lectures nº 6. Ils sont tracés par `lien()` (boyaux.js) et non par `brancher()` : même règle (embout dans l'axe de l'orifice aux deux bouts), sans simulation.

Exceptions de l'audit :
- LIBRE, rép. 3, côté châssis : le coude arrive sur le tuyau de P292 (porteur), absent de ces feuilles. À revérifier sur la machine.
- PLI 3,4 r, rép. 22 (culasse gauche au collecteur) : orifice bas orienté vers l'arrière, boyau de 27 po court ; seuil 3,6 r.
- L'audit ne contrôle pas les boyaux entre eux.

## Suppositions
- z du longeron gauche et du bloc P470 ; inclinaison du clapet 2 de P466 (22 à 30°, lue sur P430) ; coude d'aspiration sur la culasse du milieu, ajouté pour passer sous le capot.
- Groupe d'eau de P462 écarté de `DEAU` pour suivre P430 ; teinte rouge de P482 d'après les photos.
- huile_1 et huile_2 bouchonnés ; `amont_haut` sert à la lecture « entrée du filtre » ; alimentation du régulateur avant et évent des déchargeurs non faits.
- P422 et P488 : simples cadres gris tant que capots-std n'a rien livré ; hauteur du capot (1,905 m) supposée.
- Coffret électrique arrière (P552) : hors de ces listes, absent.

## Poids
P416 en mode ensemble : environ 224 000 triangles pour 110 000 prévus. P432 en prend 64 000 et P482 26 000.

## Montage sur la machine
Option `porteur` de P416 (posée par chassis-std) : les boyaux du pont évitent le réservoir et les tôles réels du porteur. Sans l'option, la feuille ne change pas.
