# Montage de la DU311 à chenilles : P186 (P188) et P010

Repère de la machine : sol y = 0, x = 0 au milieu des chenilles, X avant (le mât), Z droite. Mètres.

## Fichiers
- `montage.js` : `PLACES` des lignes de P186, `toutesPrises(racine)` ; `chassis.js` : P186 et ses quatre lignes propres (5, 8, 14, 20) ;
  `machine.js` : P010 ; `simplifier.js` : détails de moins de 3 mm fondus dans P010 seulement.
- `liens.js` : les boyaux (prise de départ, prise d'arrivée, grosseur, circuit) et les tés ; `boyaux.data.js` : tracés, écrits par
  `calculer.mjs`. **Après tout changement de place, de prise ou de lien : `node src/refonte/_du311/chassis-tvk/calculer.mjs`** (cinq minutes ;
  il réécrit tout), puis `retoucher.mjs '<départ>arrivée>' …` pour chaque boyau que `contacts.mjs` ou l'audit met en cause (il ne garde un tracé
  que s'il est meilleur ; ne pas nommer moteur.huile0 et 1, il n'y fait pas mieux). `contacts.mjs [P010]` : boyau contre boyau et boyau contre pièce, sur les triangles ; `audit-raccords --eq du311 P010`. `collisions.mjs [P186|P010]` : lignes qui se touchent (cellules de 1 cm).

## Cotes et sources
- Calque de P186 : **203,6 px/m** en vraie grandeur (et non 196). Dessin du haut (az 45) : px = 1057,5 + 144 (x − z), py = 1048 − 166,2 y + 83 (x + z) ;
  dessin du bas (az 225) : px = 431 + 144 (z − x), py = 1528 − 166,2 y − 83 (x + z). Les places de P186 en viennent.
- P010 : 183 px/m (az 45 : origine à 776 ; 867 ; az 225 : 706 ; 1702). La feuille montre la machine levée d'environ 0,20 m sur ses stabilisateurs ; `LEVEE` = 0,18 : la plaque de P332 est à 0,839 m
  du pied avec 0,39 m de course, celle du châssis à 0,66 m (dessin de P010 : environ 0,14 ± 0,03 m mesuré) ;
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
- Cloison (P088) et joints JIC (P090) : posés derrière la glissière, x ≈ 0,71 et 0,11 ; les boyaux de ces deux feuilles y sont retracés dans P010.

## Audit des raccords (P010) : ce qui reste
- TRAVERSE : aucun.
- LIBRE, faux positifs (10 bouts) : P214 A1 à A4, P350 entrée 1, P222 eauEntree, P238, P376 T1, P392 et l'aspiration du filtre. Le raccord est vissé, mais la pièce est juste
  hors de la boule de recherche de l'outil (0,1 m ou 8 rayons) ; avec une boule 1,8 fois plus grande, dix bouts sur quinze sont corrects.
- LIBRE, ouverts d'après le manuel : 4/22/7/2 (P250, « VENT HOSE »), 4/26/5/3 (boyau de graisse au bout de son pistolet).
- LIBRE sans preuve par l'outil : 4/22/7/9 (sur le bouchon de remplissage 4/22/12), 2/16/6 (bout sur un té), P376.T vers P224 : son coude (P224 rép. 3) est bien
  vissé, mais il passe à travers le longeron 4/30/39, sans trou modélisé.
- PLI : 16, tous entre 2,6 et 3,6 rayons ; les trois sous 3 : filtre à huile du moteur (2,6), P368 (2,9) et l'entrée de P364 (3).
- `contacts.mjs`, plus sévère : 46 contacts entre boyaux, dont 5 de plus de 6 mm ; 23 boyaux entrent de plus d'un tiers de rayon dans une pièce (aspiration P212
  rép. 6 à travers un té près de P350 ; graisse P368 dans 4/30/33 ; les autres sont des bouts de feuilles P044, P058, P084 et P250).

## Orifices du schéma sans boyau
P214 A7/B7 (enrouleur : aucune prise sur P198), P204 selecteur_LS, navette, verrou_retenue_1, retenue_te2/te3, P226 v2_P, P218 sortieStd,
P318 graisse et air, P220 coupleP/T, airReservoir, hydraulique, P394 rotation1/2, translation, huileCompresseur, P326 mano, P312 entree,
P314 autres signaux, P322 entreeEau2, P392 purge, autres vérins de P168. P350.aspiration_pompe est libre par nature (remplissage au baril).
