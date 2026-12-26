# Cubex/MRI 5200 : relevé des cotes (refonte 2026-12)

Repère : X vers l'avant (mât), Y vers le haut, Z positif du côté des distributeurs ; mètres. Le sol du modèle SolidWorks est
à y = -0,02 : la vue F04 relève toute la machine de 0,02.

| Cote | Valeur | Source |
| --- | --- | --- |
| Longueur hors tout | 5,76 m (modèle : 5,71) | écrite, figure cotée F03 et fiche |
| Largeur hors tout | 1,762 m | écrite, F03 et fiche |
| Hauteur mât levé | 3,30 m (modèle : 3,31) | écrite, F03 et fiche |
| Hauteur du châssis | 1,826 m, au sommet du filtre à air | écrite, fiche ; position lue au modèle SolidWorks |
| Inclinaison du mât | 5,88°, pied à x = 1,90 | mesurée au modèle SolidWorks, contrôlée sur F03 |
| Plaque principale | 1,838 × 1,676 × 0,025 m, dessus à y = 0,843 | mesurée au modèle SolidWorks |
| Châssis, glissière (30°), support, actionneur | bornes de chaque pièce | mesurées au modèle SolidWorks |
| Moteur, lanterne, pompes | axe x = 0,112, y = 1,112 | mesurées au modèle SolidWorks ; ailettes et boîte à bornes d'après F10 et photos |
| Compresseur 99AX | vilebrequin (-0,572 ; 1,172), culasses à 0 et ±57° | mesurées au modèle SolidWorks ; formes d'après F09 et photos |
| Réservoir, pompe à eau, toit | bornes de chaque pièce | mesurées au modèle SolidWorks ; formes d'après F11, F12, F13 |
| Mât, tables, chariot, tête | bornes de chaque pièce | mesurées au modèle SolidWorks ; formes d'après F14 à F18 |
| Visserie | diamètres 1/4, 1/2, 3/4 et 1 po | écrite aux listes F16 et F18 ; ailleurs supposée |

Le modèle SolidWorks n'a servi qu'aux cotes ; aucune de ses surfaces n'est reprise.

## Supposé

- Couleurs : celles des dessins F03, F04, F06 et F09 : patins jaunes, bras, toit, réservoir d'huile, supports de bancs
  (F09, 14 et 19) et surpresseur (21) noirs. Les photos sont celles d'une unité repeinte : elles ne commandent pas la machine
  de type. Quatre noirs distincts : bras peint mat, carter de fonte, collecteur laqué, caoutchouc (`M` de `outils.js`).
- Panier en tôle perforée peinte gris clair (F04) dans un cadre rouge : les dessins F03 et F04 le montrent en gris uni, mais ils dessinent aussi en gris uni la
  grille ronde du surpresseur (F09, 29), que les photos montrent perforée. L'aplat gris est donc lu comme un trou non dessiné.
- Panneau électrique (F11, 18) : en saillie de 0,22 m derrière le réservoir, comme sur les petites vues de F11 (noyé dans
  la cuve au modèle SolidWorks). Voyants et boutons d'après les photos, disposition supposée.
- F15 : rep. 5 et 10 (même pièce, 4 + 4) montés de part et d'autre de chaque chape ; rep. 17 et 27 en deux demi-axes par
  vérin ; bagues 18, 19, 28 réparties sur l'axe inférieur. Jeu 5 1/2 po (rep. 2 et 4) posé à côté dans F15 seulement.
- F17 : les bulles du dessin ne suivent pas la liste ; pièces rattachées à la liste d'après leur forme.
- F04 : bulles 6 et 7 inversées par rapport à la liste ; la liste est suivie (6 pied, 7 console).
- F04 rep. 8 (sans numéro sur le dessin, pas un réservoir d'air) : c'est le ballon d'aspiration déjà listé en F09 rep. 25 ; un seul ballon est montré dans la vue générale.
- Mât relevé de 90 mm sur sa table d'extension pour que son pied ne touche pas le sol.

## Boyaux (F04 rep. 9, F09 rep. 17 et 23)

110 boyaux (220 bouts raccordés sur 220) d'orifice à orifice : `boyaux.js` dit qui va où, `trajets.js` donne les parcours. Après un changement de position d'une
pièce : `node src/refonte/cubex-mri-5200/trajets-calcul.mjs` (deux minutes ; un motif ne recalcule que certains boyaux), puis
la même commande avec `--controle` : elle relève ce qui coupe une pièce, s'y enfonce ou rentre dans un autre boyau. État actuel :
aucune traversée, aucun boyau dans un autre ; 93 courbes à 6 rayons ou plus, dont 44 à 8 rayons ou plus, et 13 sous 6 rayons. Les lignes des bancs 19 et 20 partent rangées en deux faisceaux ordonnés
(`nappes.js`), liées et gainées ; chaque boyau porte son circuit (`etiqueter`), lu par l'outil « Circuits ». Lignes de coincement
et de centreurs en 1/4 po, les autres selon l'orifice. Le gros boyau d'air du mât part du dessous de l'anneau 23,
pend en U, passe dans une bride boulonnée au flanc du mât puis se couche sur la première glissière ; cette bride est supposée
(le manuel ne détaille aucun collier de ce boyau). Embouts : `embouts.js`, proportions selon le diamètre.

| Circuit | Source |
| --- | --- |
| Pompe 1 → filtre → banc 20, tête du banc 16, translation ; pompe 2 → filtre → pied du banc 16 | F19 (1, 2, 40, 41) |
| Retours : banc 20 → refroidisseur 34 → banc 16 → collecteur 32 ; translation, fuites des pompes, blocs 13 → collecteur 32 | F19 (3, 5, 29, 45) |
| Rangs du banc 20, de bas en haut : pivotement, glissière, basculement, extension, tables, appui bas, appui haut | F19, étiquettes des photos |
| Rangs du banc 16 : avance lente, plaque de retenue, air, centreur, pompe à eau, avance rapide, rotation | F19, étiquettes des photos |
| Plaque 19 : douze trous = six fonctions du mât à deux lignes ; plaque 20 : quatre trous = avance et rotation | F08, compte exact des trous |
| Valve de séquence 8 en dérivation sur l'avance lente, puis bloc 13 de retenue et réservoir | F19 (44, 45) |
| Refoulement du compresseur (F09 rep. 17) : droit devant chaque culasse, en crosse vers les trois entrées du collecteur 8 de F08 | dessin F09 (trois boyaux dessinés, un seul en liste) |
| Moteurs de rotation en parallèle : arceaux par-dessus le raccord tournant, boucles vers le support 7, console 23, gaine spirale | photo de la tête |
| Air de forage 2 po en deux longueurs : clapet 2 → anneau de la console 23 → raccord tournant | F21 (33, qté 2), photo |
| Piston à cannelures : valve 18 → coude 5 de la tête, attaché au boyau d'air | F21 (2, 9) |
| Marche à vide : valve 18 et soupape 8 du toit → sélecteur 7 → déchargeurs des trois culasses | F21 (3, 4, 5) |
| Huile du marteau : valve 33 → lubrificateur 15 → régulateur 21 et pompe 20 ; clapet 27 → conduite d'air après le clapet 2 | F21 (13, 50, 51, 18, 7) |

Supposé : diamètres ; emplacement des prises d'air de mine (bout du collecteur d'aspiration 25), d'air du réservoir et de pression
d'huile du compresseur (centre du couvercle avant) ; ordre des départs sous le bloc 5 du toit (le quatrième est bouché) ; valves 18
alimentées par l'air du réservoir seul (F21 y met des sélecteurs) ; coudes d'aspiration des pompes à 45° vers l'arrière ;
quatre orifices sur le vérin d'appui 38 ; commande de charge du bloc 13 de poussée. Non faits : tubes des six manomètres, faisceaux
électriques, eau de la pompe à la conduite d'air (F21, 43 et 52).

Audit (`scripts/audit-raccords.mjs`) : F09 garde quatre bouts « LIBRE », sans défaut : le boyau 23 finit sur la bride de F11 et les
trois boyaux 17 sur le collecteur 8 de F08, deux pièces d'autres feuilles. Tous sont raccordés dans F04.

## Tour 3
- `finitions.js` (vues d'ensemble de la 5200 et de la 2500 seulement) : cordons de soudure du mât, du réservoir et de l'actionneur
  rotatif, intérieur sombre des tubes ouverts de la glissière, 18 boulons dans les trous des barres 26. F08 dessine ces trous vides :
  les boulons sont supposés.
- Gros boyau d'air : bride à deux coquilles sur le rail arrière (supposée ; le manuel ne montre pas de support à cet endroit).
- Embouts : écrous et douilles agrandis, zinc terni plus clair. Faisceaux de la cloison : légers croisements entre voisins.
- `trajets.js` recalculé en entier, sauf `refoul-2` (repris du tour 2 : le nouveau traversait une pièce) et le début de `asp-71` (mêlé à l'ancien tracé). F04 : 1 279 686 triangles.

## Tour 4 (26 décembre 2026)
- Boyau d'air du mât (`air-forage-2`) : l'U s'ouvre vers l'extérieur ; ses deux branches se voient de derrière. Vu par la tranche, il semblait coupé
  dans le vide. Le manuel ne donne pas le chemin de la boucle : ouverture supposée.
- Grille du carter et bouchon du toit : tôle percée galvanisée, posée dans un cadre plat (photos des unités) ; poulie sombre derrière.
- Boulons : aux deux tiers repeints avec la tôle, par groupes. Cordons de soudure d'un rouge plus sombre que la tôle.
- Toit : la poussière va aux rives, au joint et aux boulons ; un seul lustre au plat.
- Patins jaunes et coffrets gris : conservés (manuel, F03 à F06). Les 6200 photographiées ont l'acier nu ; la 5200 neuve n'est pas photographiée de près.
