# Cubex 6200, unité 2819 : relevé des morceaux propres à l'unité (refonte 2026-12)

État : unité assemblée (`general.js`) sur la 6200 de type refaite (`src/refonte/cubex-mri-6200/`) : châssis, plaque, réservoir, cadre avant,
glissière, berceau du mât, chenilles, console et gyrophare. Repère de travail : X vers l'avant, +Z à droite, mètres ; `TYPE` (accroches.js) y
amène la 6200. Remplacés sur l'unité : réservoir de lubrification et plaque 6 du dessin F10 (par 21 et 27), boyaux 12 et 16, moteur, bancs.

| Fichier | Repères de la liste |
| --- | --- |
| `orion.js` | F14 (mât Orion), 13 (tige) |
| `ajouts.js` | 7, 21, 22, 23, 26, 27, 29, 31, F10, F09.10, F09.16, F09.19, F09.20 |
| `boyaux.js` | 28, 12, 32, et les boyaux de F09.16 et de 29 (réunis à leur pièce par `poser`) |
| `general.js` | assemblage P01 ; pièces de la 6200 de type ; 10, F05, F11.15, F09.11 à 13 et F09.18 |

## Sources

- Écrit (fiche du mât Orion, reprise de la fiche de l'unité) : hauteur du mât 4,402 m, tiges de 6 pi (1,829 m).
- Photos 1, 6, 8, 11 à 13 : deux poutres, tête biseautée à grande fenêtre aux coins coupés ; tôle claire boulonnée en dedans de chaque poutre à mi-hauteur de la
  fenêtre (droite : nette sur les photos 8, 10, 11 et 12 ; gauche : photo 6), âme à jour au-dessus (forme exacte supposée), manilles, boîtier sur poteau au dos, glissières beiges, vérin d'avance à deux
  étages chromés, chariot à molettes et poignées, tête à deux moteurs, table à pattes percées, mors à étrier, caisse marquée de beige,
  vérin d'appui rouge puis brun, arrêt d'urgence jaune et gris.
- **Moteur en travers, pas en long** : sur les photos 9 à 12 la grille regarde le flanc gauche, la conduite grise passe devant elle, la
  boîte à bornes est du côté du réservoir ; sur les photos 4 à 6 les pompes sont à droite. `moteur(api, { lacet })` change la pose, mais les
  prises des pompes et leurs boyaux sont tracés pour la pose en travers.
- 27 (« râtelier ») : la photo 2 montre plutôt une rangée de leviers sous un arceau ; dessiné ainsi, titre de la liste inchangé.

## Supposé

- Vérins stabilisateurs arrière écartés de 0,36 m vers l'extérieur (photos 10 et 11) ; leurs deux plats de fixation : forme supposée.
- Électrovalves F09.11 à F09.13 : non visibles sur les photos ; posées sur le plateau, entre le moteur et le portique.
- Hauteur du mât : 4,402 m (fiche de l'unité) ; un dessin simplifié plus ancien disait 3,581 m. À confirmer.
- Section du mât (0,78 × 0,31 m), diamètres, cotes des ajouts : à l'œil sur photos recadrées. Mât droit (`MAT.incl = 0`).
- Bouts cachés des boyaux : plaques de jonction du flanc gauche du mât et du bas du cadre avant (photo 8 : raccords à la file, nombre
  supposé) ; retours de la banque sous le bloc noir ; dos du portique pour la conduite grise.
- Sortie 6 po des déblais, laser : non vus, non modélisés. Cadre vitré du haut du mât : retiré, comme demandé.

- Boîtier au dos du mât : vu sur quatre photos (6, 8, 10, 12), contenu inconnu. Les deux gros cylindres couchés au-dessus du cadre avant
  (photo 8) ne sont pas modélisés : ni leurs bouts ni leur fixation ne se lisent.
- Boyau blanc : il part du té de la conduite et pend jusqu'au rouleau ; son raccord sur le rouleau est supposé.
- Circuits des boyaux (étiquettes) : déduits des deux bouts visibles ; les voies A et B sont supposées.

## Retiré le 22 décembre 2026

- Objets de chantier : madriers sous le mât (30), planche sous le vérin (24), câble et boyau couchés au sol (25, bout du 29). Le pied du mât
  reste à 0,25 m du sol (`GARDE`, photo 1), porté par son vérin d'extension.
- Colliers bleus du flanc gauche du réservoir (dessin de la 6200) : absents des photos 2, 10 et 11, ils cachaient la plaque du fabricant.

## Tour 2 (22 décembre 2026)

- Dos du mât : cinq boyaux de trois grosseurs (photos 1, 8 et 11), couronnes inégales qui se croisent, puis retombée appuyée au bord de la table
  d'extension. Nombre exact et départ caché : supposés. Tracés à la main (la corde pesante, essayée, repliait les boyaux sur l'étagère de jonction).
- Zone des pompes (photos 4 à 6) : boyaux de 31 à 39 mm, aspirations de 56 et 68 mm en gaine spiralée, boyau blanc de 35 mm. Cinq départs de plus,
  de la seconde colonne de la banque de forage à la plaque du cadre avant ; leur attribution aux sections est supposée.
- Vérin d'avance : le petit boyau descend d'un trait à la plaque de jonction, il ne se referme plus en huit.
- Tête : aplats beiges remplacés par une usure fondue (image calculée, transparente). Tige : acier brun mouillé, stries annulaires.
- Moteur : ailettes de 25 mm en relief, fentes percées sur un fond noir (photo 10). Embouts et boulons en acier clair, couronne du pivot en fonte.

## Tour 3 (22 décembre 2026)

- Écheveau du flanc gauche (photos 1 et 8) : cinq boyaux de 25 à 45 mm, chacun dans son plan, deux avec un tour de plus, sanglés puis presque droits
  jusqu'au bloc du cadre avant. Nombre de tours et place de la sangle : supposés.
- Nappe du distributeur (photos 4 à 6) : grosseurs de 27 à 43 mm, un boyau en gaine spiralée, un blanchâtre, trois à tresse d'acier. Lequel est lequel : supposé.
- Rouleau (photos 2 et 12) : quatorze tours de 47 mm aplatis au crochet, quatorze tours de 18 mm de boyau gris par-dessus.
- Barrette du cadre avant : portée par une platine boulonnée à la joue de la glissière et une équerre soudée (forme supposée). La pointe rouge
  vue dessous est l'œil de la glissière, avec son axe : elle existe, elle reste.
- Tige (photo 1) : acier mouillé à rayures longues et inégales ; les stries annulaires régulières sont retirées.
- Cordons de soudure visibles au mât, au portique et au protège-leviers ; vraies tiges chromées. Chenilles : acier nu et poussière, comme sur les photos.

## Tour 4 (26 décembre 2026)
- **Tête** (photo 3) : gros collier droit sous le carter, ceinture usée percée de trois trous, bride plate boulonnée, moyeu et six-pans.
- **Leviers de la banque de forage** (photo 5) : plats effilés couverts de poussière ; les tiges à bouton se lisaient comme des raccords sans boyau.
- **Écusson du fabricant** : découpe en croix, blanc cassé, noir et rouge, sur les deux flancs de la cuve, à l'arrière et au réservoir d'huile (photos 3 et 11 ; 31 cm au flanc,
  mesuré à 24 à 30 cm sur la photo 11). Il remplace la plaque ovale beige.
- **Moteur** : gris plus clair, sous un voile (photo 10). Toujours en travers.
- Dessus : poussière aux rives et au pied des pièces, plus mince là où l'on marche.

## Contrôle des raccords (P01)

- 47 boyaux, 94 bouts : 94 corrects ; aucun pli, aucune traversée. Le 48e (gros flexible gris arrière) a une matière que l'outil ne suit pas.
