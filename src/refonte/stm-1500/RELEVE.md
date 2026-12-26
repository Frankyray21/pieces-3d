# STM-1500, foreuse : relevé (équipe stm)

Repère de P010 : mm, x = 0 au milieu des poteaux du traîneau, y = 0 au sol, z = 0 dans le plan médian ; pied vers −x, treuil vers +x,
côté hydraulique vers −z. Tous les sous-assemblages (sauf treuil, malaxeur, pompe, roue, plateforme) sont construits dans ce repère.
É = cote écrite au manuel, M = mesurée sur la vue du manuel à l'échelle, S = supposée.

| Objet | Cote | Source |
|---|---|---|
| Axe de la broche | y 1 235 (48,6 po) | É, p. 1.01 |
| Vue de côté à 0° | 3,267 mm par pixel sur la page 1.01 | M, calée sur l'axe de broche et la longueur du traîneau |
| Pivot avant du support | (−482, 597) ; arrière (482, 597) | M, p. 1.01 / 1.1 |
| Encombrement à 45° vers le bas | 4 288 × 4 361 | É, p. 1.01 ; le modèle tourne le support autour de (−482, 597) |
| Vérin de bascule | base (0, 168), œil de tige (−328, 575), z ±465 | M, p. 1.01 |
| Vérin de relevage HBU 2536 | axe de (−432, 683) à (1 480, 682) ; course 914 (36 po) | course É, axe relevé de ~20 pour dégager le tube de 3 po |
| Vérin d'avance | axe y 852, deux tiges de 2 po | M, p. 1.11 |
| Jambes + attelage | attelage serré à x ≈ 1 872 sous la poutre ; ~1 960 entre axes | M, p. 1.01 (45°) ; réglage S |
| Treuil : bâti | 813 long ; capot relevé 642 haut, 1 055 long capot baissé ; 427 / 530 de part et d'autre de l'axe | É, p. 8.0 |
| Treuil : tambour, vis-mère | axe (546, 245) ; vis à 400 de l'axe ; flasques Ø 500 | M, p. 8.0 |
| Treuil dans le traîneau | décalage (1 172, 57) entre les patins | M, p. 1.01 |
| Malaxeur | 17 × 12 ½ × 13 ⅞ po | É, p. du malaxeur |
| Pompe à eau 435 | proportions de la vue éclatée | M ; détails de fonderie S |
| Raccords de la tête | tracé de la page 2.3 ; longueurs de boyau listées | É pour la liste, M pour le tracé |

## Couleurs
- Traîneau et treuil noirs, poutre / support / tête rouges, boyaux de graissage de la tête blancs : photos de vraies machines.
- Le manuel montre le treuil en bleu : les photos l'emportent. Même règle pour le mât : tout bleu en couverture (P001, P002), rouge
  sur les quatre machines photographiées, plaque d'extrémité comprise. Cette plaque, restée seule bleue, est maintenant rouge elle aussi.
- Tête et transmission (`carters()` d'`ensemble.js`) : même rouge, un peu plus sourd, mat et grenu que les tôles du mât. Supposé.
- Façade de la console dans P002 (`console/facade.js`, machine de type seulement) : couverture P001 pour l'inox brossé, les blocs bleu nuit, les
  corps de distributeurs sombres, le fond noir derrière les manomètres et le logo Usinage Marcotte ; disposition gardée de la page 4.1 (la
  couverture montre une autre révision). Supposés : la profondeur du fond noir (trous relevés page 4.1) et la place du logo sur la plaque
  UM-064-CA1, dont le texte est illisible page 4.1. P078, P079 et les quatre unités gardent leurs matières.

## Boyaux
Branchements d'après le schéma hydraulique de la page 4.14 (`pages/P096.webp`), le seul du manuel ; les raccords sont ceux des listes.

| Ligne | Trajet | Source |
|---|---|---|
| Pression 16 (bleu) | pompe 4 (A11VO130) → console, PRESSION | schéma |
| Pression 12 (gris) | pompe 3 (A10VO45K) → console, PRESSION 3 | schéma |
| Vanne de démarrage 36 | entre la pression et le LS de la pompe 3 | schéma ; té, réduction et place de l'orifice LS supposés |
| Aspirations | vanne 34A → pompe 2 (N), 34B → pompe 3 (K), 35 (3 po) → pompe 4 | schéma ; places des vannes : petite vue de la page 3.6 ; sens des coudes : page 3.2 ; orifices de la pompe N : page 3.3 |
| Retour et drains | console → refroidisseurs 8 → filtre 7B ; pompes et console → collecteur 43A → réservoir | schéma et liste 3.5 |
| Pompe à main | pompe 41 → clapet 42 → filtre 7A | schéma ; réduction 24 → 8 supposée |
| Rotation A et B, avance A et B | console → moteur de la tête ; console → vérin d'avance | schéma |
| Treuil, bascule, relevage | console → sélecteur 26A → treuil, ou par les deux robinets → sélecteur 26B → vérins de bascule et de relevage | schéma |
| Mandrin | console → coude 2501-8-6 | schéma (vert 8) ; coupleur choisi supposé |
| Eau | bloc à trois voies de la console → émerillon | listes 4.3 et 1.16 |
| Graissage de la tête, de la table | treize boyaux de la page 2.3, deux de la page 1.8 | listes, tracé de la page 2.3 |

- Tracés calculés une fois et rangés dans `traces.js` (boyau lourd entre deux raccords, obstacles et sol). Après un changement de bout, d'angle
  ou de chemin : `node src/refonte/stm-1500/refaire-traces.mjs P068` (ou P078, P010, P002). Un tracé dont un bout a bougé de plus de 1,2 mm est
  recalculé à l'ouverture de la vue : lent, mais juste.
- Les quatre machines réelles (`stm1500-2873`, `-2877`, `-2884`, `-2885`) reprennent ces branchements : `boyauxForeuse` et `liaisonsGroupe`, posés par
  `../_machines/stm.js` et `stm-place.js` ; tracés de chacune dans son `traces.js`, refaits par `refaire-traces.mjs --eq <id>` (`--tout` si seul un
  obstacle a changé).
- Bouchés, faute de boyau au manuel ou de coupleur connu : refoulement de la pompe N (bleu 12, bloc 66 de la pompe à eau et du malaxeur), LS de
  la pompe A11 (vert), sorties WATER PUMP, MUD MIX, SETUP 1 et 2 de la console, sortie d'eau du bas, coude 2501-06-04 du mandrin, bouts des
  tiges du vérin d'avance, raccord 2404-12-12 du support de l'interrupteur.
- Quatre boyaux de la tête (rotation A et B, mandrin, eau) en faisceau, tenus à la plaque passe-boyaux à huit trous du flanc −Z (page 1.3 ; vue par
  la tranche, cette plaque a l'air d'une tige pointue). Rayon mini du faisceau : 6 r (mandrin).
- Arrêt d'urgence : interrupteur vissé à plat sur sa plaque du flanc +Z, presse-étoupe dans l'encoche, câble jusqu'à la plaque UM-064-960G sous
  les vis du pied (pages 1.13 et 1.13.2, photos d'unités). Le support UM-064-907GG porte la serrure du garde-corps : dans P025 seulement.
- Lettrage « STM - 1500 » et logo UM de la couverture : machine de type seulement (`lettrage()`), pas sur les quatre unités.
- Garde-corps non posé (page 1.13, UM-064-1200GG, pourtant bien documenté) : retiré à la demande de l'utilisateur, à ne remettre que s'il le demande ; la couverture montre aussi une autre révision que la page 1.13 (peinture bleue,
  garde différent, pas d'arrêt à câble visible).
- Diagonales de la poutre tracées d'une âme à l'autre et cordons aux bouts des traverses.
- Audit des raccords, deux faux défauts gardés : ROTATION A sur la tête (LIBRE : l'embout coudé à chaînette et le coude 290T sont plus longs que la
  fenêtre de l'outil) ; câble coupé du coffret de sécurité dans P079 et P084 seules (la page 4.6 le dessine coupé).

- Pose des boyaux (`pose-boyau.js`) : lame élastique pesante entre deux raccords (système résolu d'un coup, donc sans dents de scie aux colliers),
  de la longueur du chemin souhaité, frottement au plancher, obstacles à arêtes rondes ; un boyau déjà posé est enjambé. Un boyau ne se tient seul
  que sur 14 r (`raide`) : au-delà il pend, sans boucle dressée. Rayon visé 6,5 r, `trace()` réessaie sous 5,6 r. `toron()` donne à chaque boyau d'un tas son chemin, qui croise les
  autres. `alleger()` espace les points sans créer d'angle. `refaire-traces.mjs` affiche le rayon mini de chaque tracé et l'endroit ;
  `verifie-traces.mjs` contrôle que les cinq modèles s'ouvrent sans aucun calcul de boyau. P068 et P078
  gardent leurs tracés d'avant.
- Plancher : aucun sommet de boyau sous le dessus des madriers (y = 0) dans P002, pour le type et les quatre unités ; le plus bas est à 0,6 mm au-dessus.
- Groupe → console : les quatre boyaux traînent au sol jusqu'au pied de la console, la longent et tournent derrière elle (`VERS_CONSOLE`) ; PRESSION 3
  ne quitte le plancher que là, pour monter droit à son coupleur. Bouts et diamètres inchangés.

## Supposé
- Les deux sangles du faisceau de tête et la boucle de réserve au-dessus. Lettrage du flanc −Z : une seule photo d'unité en montre un bout.
- Chemin des boyaux, au sol comme sur la machine : aucune page ne le dessine. Écart entre la foreuse, la console et le groupe : non coté.
- Bascule : les deux vérins en parallèle, tés sur le bloc du vérin droit (le schéma ne montre qu'une paire de lignes). Vannes des sélecteurs
  à z ±226. INCL. A et WIRE LINE vers le sélecteur 26A, INCL. B vers le mandrin : le schéma donne des couleurs, pas ces étiquettes.
- Boyaux du vérin d'avance sur les coudes du fût (page 1.11 : quatre coudes 6801-12-12, deux au fût, deux au bout des tiges).
- Coudes orientables tournés pour laisser passer leur boyau : repère 8 de P072, 24 de P068, second 6400-6-6 de la vanne 36 (vers +X).
- Drain 6400-12-12 de la pompe A11 sur le dessus ; la page 3.3 le montre plutôt sur le flanc de l'aspiration.
- Pas faits, faute de document : boyau du serre-tiges, drain et pilotage du moteur de rotation, lignes LS vers la console, boyaux à l'intérieur
  de la console, boîte BJ-08 de la page 1.13.1 et ses gaines (absente de la liste de la foreuse).
- Câble enroulé sur le tambour : diamètre ¼ po, un seul rang visible.
- Rails en V à nu, rayés dans l'axe et un peu gras (`railsPolis()`, foreuse de type seulement) : le manuel les dessine sans dire leur fini ; les photos des
  unités montrent que la table use la peinture à nu.
- Cordons de soudure : au côté du relevé, le bourrelet déborde d'un quart ; peints comme la tôle mais plus sourds, la poussière grasse y tient
  (`cordonDe()` de `_machines/peinture.js` ; `repeindre()` les fait suivre la tôle sur les unités).

## Patine
Machine neuve, un peu sale : lustre inégal, crasse au fond des plis et le long des cordons, bas des patins gras, graisse au serre-tiges, au mandrin, aux
presse-étoupes du vérin d'avance et au pivot du mât (`index.js`, couche de `_machines/patine.js`). Supposé.
Par-dessus, `_machines/stm-fini.js` pose sur les cinq STM un film de poussière grise égal sur les dessus (essuyé aux rives, plus épais au pied de ce qui se
dresse) et borne le reflet des détails plus minces que le pixel : sans cela, chanfreins et têtes de vis des longerons noirs faisaient des points blancs.
Sur les quatre unités, la même couche salit la boulonnerie zinguée (`vis`) ; dose réglée à l'œil d'après les photos de chacune.
