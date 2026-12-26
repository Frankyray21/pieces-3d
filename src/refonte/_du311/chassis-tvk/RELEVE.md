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
- Autocollants de P012 : place supposée.
- 5, 8, 14, 20 : formes relevées sur P186 et P188, épaisseurs supposées.
- Passe-cloisons (P088) : P010 (dessin du bas) et P168 montrent deux plaques percées de part et d'autre de la bride ronde de l'actionneur, 20 et 18 trous ;
  les 26 raccords y sont vissés (`PLACE88`, avance-tvk/reseau.js), 12 trous restent vides. Quel raccord dans quel trou : supposé. L'ancienne tôle debout
  était inventée, retirée. Joints JIC de P090 : unions en ligne dans la nappe (« JOINER »), place supposée.

- P414 ne cote pas les buses d'incendie : avant posées sur l'arceau et la traverse basse, contre leur support (`PLACES_TVK`).
- Boyau d'air du mât (P032 42 et 46) : S et boucle basse calés sur P010 (az 45).
- P218 relevé de 85 mm (ses entrées tombaient dans le réservoir P370), P224 reculé de 45 mm (son entrée d'eau butait dans le montant de l'arceau).
- Boucle vers la tête (P058) : manuel « hose kits not shown ». Elle passe devant le coude d'air 45 : derrière, le bras de P046 et ce coude barrent la place.
- Pictogrammes : seuls quatre autocollants, tous différents, sont posés sur la machine ; les autres restent sur leurs planches, sans place connue.

## Reprendre un boyau (sans tout recalculer)
- `tendre.mjs perimes` : boyaux dont une prise a bougé ; `tendre.mjs '<départ>arrivée>|x,y,z;…|coude départ|coude arrivée'` repose un boyau nommé.
- `nappes.mjs` refait les deux nappes chariot-châssis (perd leur polissage : relancer `polir.mjs`) ; `nappes.mjs copier` reporte P088 et P090 sur leurs feuilles.
- `S=30 retoucher.mjs '<id>'` pour un boyau coincé, puis regarder son trajet : il peut choisir un détour en l'air. `outils/flottants.mjs du311 P010` liste les pièces détachées.
- `polir.mjs 8 6000` ensuite (deux minutes) : les 268 boyaux ensemble, par petites bosses. Il ne fait pas passer un boyau de l'autre côté d'une
  tôle : donner alors des passages à `tendre.mjs`. Puis `contacts.mjs P010` et l'audit. `calculer.mjs` réécrit tout et perd ce travail.
- `gaine()` pose un anneau dès que la corde s'écarte de l'axe de 8 % du rayon : avant, les courbes étaient coupées et les boyaux dessinés se touchaient
  alors que leurs tracés étaient dégagés.
- Aspiration P212 rép. 6 (pompe 2) : le coude regarde le châssis, le boyau rentre sous le longeron et monte au réservoir (1,2 m) ; passage supposé, le manuel ne le montre pas.
- P222 : place relevée sur P186 (x 0,09) ; les boyaux de 28 po du manuel (CP41018-28) ne sont pas tous tenus, P308 vers P392 reste plus long.

- `calculer.mjs refaire '<départ>arrivée>'` retrace les seuls boyaux nommés, par l'intérieur du châssis. `defroisser.mjs` ôte ensuite les ondulations de
  polir.mjs (poutre souple, tous ensemble ; `MOU=1` : une seule fois, donne leur mou aux boyaux du mât, de la table et des vérins de calage).
  Ordre : refaire, defroisser, polir 3 5000, contacts, audit.
- Mou : le manuel (P054 à P084) donne jusqu'à 1,4 m de plus que la corde ; la longueur posée est bornée à 1,13 fois la corde, sans quoi il faut une boucle.
- `habillage.js` : quatre triangles « vérin stabilisateur » (P020 rép. 14, U099 rép. 14), un par fût.

## Audit des raccords (P010) : ce qui reste
- 562 bouts, 554 corrects, 7 LIBRE, 1 DÉSAXÉ, 6 PLI (2,8 à 3,6 rayons : Le Roi, évent P250, carburant, P214.B5), aucune TRAVERSE.
- LIBRE ouverts d'après le manuel : 4/22/7/2 (P250, « VENT HOSE »), 4/26/5/3 (graisse, au bout de son pistolet ; DÉSAXÉ : son autre bout, au tourillon du dévidoir).
- LIBRE raccordés, pièce hors de la boule de recherche de l'outil (chaîne de contacts relevée morceau par morceau) : P214 A1 à A4 (coude, joint, bloc P214) ;
  P214.LS vers P386 (coude, écrou, té P386) ; P350.sortie1 vers P346.P (coude, raccord 6 du bloc P346) ; 4/22/7/9, remplissage du carburant, serré sur le
  manchon rouge du support P242 rép. 12. Corrigés : P376.T vers P224 (coude 3 à sa vraie grosseur JIC 20), P224.eauSortie, 2/16/6.
- `contacts.mjs`, plus sévère : aucun contact entre boyaux ; 7 boyaux de plus d'un tiers de rayon dans une pièce : 4/26/5/3 et 4/22/7/2 (leurs embouts), deux du filtre
  du compresseur (son couvercle, 11 mm), 4/22/11/10/7 (8 mm, 4/30/22), P236.drain (3 mm).
- Patine de P010 : `../patine.js` (elle remplace `boue.js`) : poussière sur les dessus et dans les plis, boue sur les longerons, gras des glissières, boulonnerie ternie.
- `sangles.js`, `attaches.data.js` : sangles des faisceaux (P012 rép. 4 à 6 ; 23 posées sur 39), places calculées par `../chassis-std/attacher.mjs chassis-tvk`.
- Supposés : autocollant « gaz diesel » (P012 rép. 2) sur le capot arrière du tableau de puissance ; armoire du pupitre sous le capot P232 rép. 4 (dessinée sans repère sur P232, teinte grise supposée) ; bourrelet de graisse autour des brides de pivot.
- Soudures : matière à part `M.cordon`, que `simplifier.js` ne touche pas ; elles restent dans la vue d'ensemble. Tôles percées : `figer()`.

## Orifices du schéma sans boyau
P214 A7/B7 (enrouleur : aucune prise sur P198), P204 selecteur_LS, navette, verrou_retenue_1, retenue_te2/te3, P226 v2_P, P218 sortieStd,
P318 graisse et air, P220 coupleP/T, airReservoir, hydraulique, P394 rotation1/2, translation, huileCompresseur, P326 mano, P312 entree,
P314 autres signaux, P322 entreeEau2, P392 purge, autres vérins de P168. P350.aspiration_pompe est libre par nature (remplissage au baril).
