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
| Bord du plancher | x = −2,0 m : sur `vue-ensemble` les madriers passent sous le bout du traîneau et se perdent derrière la clôture | bout caché : supposé |

Caméras (champ vertical) : vue-ensemble `0.233,1.532,2.573` vers `0.906,1.460,-0.349`, 99,5° ; vue-cote `2.386,2.251,2.608`
vers `0.755,2.053,0.097`, 98,7° ; écart moyen de 5 à 10 px. Vue arrière et tête : approchées à l'œil.

Treuil : moteur, pignons, chaînes, carters, volant, vis-mère et tambour sont retournés par symétrie (triangles réorientés, orifices
suivis) ; bâti, paliers, capots, sigle UM, bras et guide-câble ne changent pas ; le ressort est déplacé, non retourné.

Console : (3,35, −1,2), tournée de 112°, derrière le treuil : panneau gris et gerbe de boyaux de `vue-ensemble`, dont le rayon passe à
4 m de l'objectif ; hors champ des trois autres photos. Groupe : même place par rapport à la console que sur le modèle de type, hors champ partout.

## Boyaux : branchements (schéma hydraulique, page 4.14)
| Ligne | Trajet | Coupleur de la console |
|---|---|---|
| Rotation A et B | moteur de la tête → paquet → console | ROTATION A, B |
| Mandrin | mandrin → paquet → console | INCL. B (supposé) |
| Drain du moteur | dessus du moteur → paquet → console | SETUP 2 (supposé) : le schéma mène à la console la troisième ligne du moteur ; seul coupleur n° 8 libre |
| Eau | émerillon → paquet → bloc d'eau 3 voies de la console | comme le modèle de type ; boyau gainé vu à l'émerillon (`tete-glissiere`) ; aucune pompe ajoutée |
| Avance A et B | console → tas → paquet → U entre les jambes → dans la poutre → vérin d'avance | AVANCE A, B |
| Treuil, bascule, relevage | console → sélecteur 26A → treuil, ou robinets 27C et 27D → sélecteur 26B → vérins | WIRE LINE et INCL. A (supposé) |
| Serre-tiges | console → dessus du corps du serre-tiges | SETUP 1 (supposé) ; orifice et boyau absents du manuel |
| Groupe | pression 16, pression 12, retour 24, drain → console | comme le modèle de type |

Le schéma donne des couleurs, pas les étiquettes de la console : les coupleurs marqués « supposé » sont un choix. Chemins au sol : supposés.
Bouchés : WATER PUMP OUT et MUD MIX OUT (appareils absents de la place).
Tracés calculés d'avance : `traces.js` ; après un changement, `node src/refonte/stm-1500/refaire-traces.mjs --eq stm1500-2885 --tout`.

## D'après la photo de la tête (`tete-glissiere`)
- Paquet serré, première gaine loin au-dessus du moteur, demi-tour, seconde gaine contre le longeron −Z (confirmé par `vue-arriere`).
  Gaine : ruban plat gris-beige d'environ 50 mm, tours inégaux en biais, sali en plages (option `sale` de `_machines/gaines.js`).
  Le demi-tour reste court et près du mât ; de là les boyaux tombent droit (`vue-arriere`).
- Longeron −Z : croûte de boue ; rail +Z : acier nu rayé dans la longueur (`poutre.js`).
- Émerillon : au manuel, bleu et étiqueté (page 1.16) ; sur la photo, bloc d'acier nu jauni, gardé dans cette teinte.
- Arrêt d'urgence à câble : côté +Z (`tete-glissiere`, `vue-ensemble`), comme au modèle de type (pages 1.13 et 1.13.2).

## Supposé
- Groupe : place du modèle de type par rapport à la console, rien sur les photos.
- Boyau en U sous le bout arrière du mât (trois photos) : pris pour les deux boyaux du vérin d'avance, qui ont besoin de ce mou sur la course ;
  une seule boucle se distingue sur les photos. Rayon mini : 5,8 r.
- Nombre de boyaux du paquet : cinq, ceux dont le raccord de la tête est connu ; les photos semblent en montrer davantage.
- Bout du câble du treuil : arrêté au rouleau du guide de tiges ; la suite n'est pas lisible.
- Boyaux du tas : la plupart noirs et gras, un sur quatre gris de poussière, gaines textiles inégales (`vue-arriere`) ; lesquels, supposé.

## Exceptions de l'audit des raccords
- Aucune.

## Patine
Couche de `_machines/patine.js` (volume des plis, pieds, coulures et huile de `_patine/volume.js` ; elle remplace l'usure du site sur les peintures) : rouge foncé encrassé, éclats le long des arêtes, assise et treuil en acier brun-noir gras à arêtes polies, boue sombre à plat (quatre photos). Réglages : `peintures.js`, bois : `ensemble.js`.
Plancher : `_machines/stm-plancher.js`. Madriers plats et serrés, fentes noires bourrées de boue, deux clous par traverse, bois usé clair par plaques, eau et boue
qui passent d'un madrier à l'autre ; tout est peint par le shader. Blond, gris de poussière, presque sec (`vue-ensemble`, `vue-arriere`).
Dosages réglés à l'œil d'après les photos ; console et groupe : même état que la foreuse, supposé là où aucune photo ne les montre.
