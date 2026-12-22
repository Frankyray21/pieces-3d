# Montage de la DU311 à chenilles : P186 (P188) et P010

Repère de la machine : sol y = 0, x = 0 au milieu des chenilles, X avant (le mât), Z droite. Mètres.

## Fichiers
- `montage.js` : `PLACES` des lignes de P186, `toutesPrises(racine)` ; `chassis.js` : P186 et ses quatre lignes propres (5, 8, 14, 20) ;
  `machine.js` : P010 ; `simplifier.js` : détails de moins de 3 mm fondus dans P010 seulement.
- `liens.js` : les boyaux (prise de départ, prise d'arrivée, grosseur, circuit) et les tés ; `boyaux.data.js` : tracés, écrits par
  `calculer.mjs`. **Après tout changement de place, de prise ou de lien : `node src/refonte/_du311/chassis-tvk/calculer.mjs`** (deux minutes),
  puis `audit-raccords --eq du311 P010`. `collisions.mjs [P186|P010]` : lignes qui se touchent (cellules de 1 cm).

## Cotes et sources
- Calque de P186 : **203,6 px/m** en vraie grandeur (et non 196). Dessin du haut (az 45) : px = 1057,5 + 144 (x − z), py = 1048 − 166,2 y + 83 (x + z) ;
  dessin du bas (az 225) : px = 431 + 144 (z − x), py = 1528 − 166,2 y − 83 (x + z). Les places de P186 en viennent.
- P010 : 183 px/m (az 45 : origine à 776 ; 867 ; az 225 : 706 ; 1702). La feuille montre la machine levée de 0,20 m sur ses stabilisateurs (`LEVEE`),
  vérins P028 sortis de 0,50 m (`EXT`), chariot au milieu (`DZ` = 0).
- Glissière : pivot (1,41 ; 1,17 ; 0), pieds des vérins de bascule sur les attaches du châssis.
- Volant du Le Roi : 20,6 po retenu (longueur de courroie de P418) ; la famille leroi reste à l'échelle de P282, `air-tvk` corrige (× 1,075).

## Boyaux
Aucune feuille ne donne le tracé des boyaux du châssis : départs, arrivées et grosseurs viennent des schémas P418 et P424, le chemin est calculé
(près des tôles, en faisceaux, hors des pièces). P222 rép. 6, P392 rép. 3 et P032 rép. 46 sont dessinés débranchés sur leurs feuilles ; ici, ils
vont à leurs vrais orifices.

## Suppositions
- Affectation des ports de la cloison (P088, P090) aux sections des distributeurs ; tés sur six orifices là où le schéma réunit deux lignes.
- Ligne de réduction du frein (schéma, rép. 44) et robinet grande / petite vitesse (rép. 67) : pièces sans feuille, reliées directement.
- Cloison du mât (tôle) : nommée par P088, jamais dessinée. Autocollants de P012 : place supposée.
- 5, 8, 14, 20 : formes relevées sur P186 et P188, épaisseurs supposées.
