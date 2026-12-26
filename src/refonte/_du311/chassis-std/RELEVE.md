# Montage de la DU311 sur roues : P208, P164, P010

Repère unique, celui de la machine : m, X avant, Y haut, Z droite ; sol y = 0, x = 0 au milieu des essieux (±1,605), z = 0 dans l'axe.
Boyaux : lecture des schémas dans `SCHEMA.md` et `liens.js`, tracé par `calculer.mjs` (résultat : `boyaux.data.js`).

## Places (`montage.js`)
- À l'origine : P220, P214, P216, P416 (contient P420, P430). Autres lignes de P208 : `avant-std/places.js` ; P410 (−0,28 ; 0,98 ; 0,61), contre P234 ;
  P218 sur la prise `niveau` de P356 ; P390 (1,70 ; 1,02 ; −0,70) **supposé**, aucune vue ne le montre.
- P164 : pivot (3,413 ; 0,905 ; 0). Plaque P156 au chariot (4,057 ; 1,778 ; 0). Mât P028 à (4,909 ; ≈0,38 ; 0), vérin sorti de 0,86 m.
- Lignes propres de P208 : 1, 36, 35 au bout du tuyau d'air arrière ; 37 par-dessus l'articulation ; 2, 6, 10, 19, 25, 26 relevées sur P208 à P213.
- P010 : coffrets (1), roue (3), câble (4) et télécommande (5) d'après la planche et U046, U099, U112. Lignes 2 et 13 : schémas, sans 3D.

## Contrôle au calque de P010
- Vue du haut : isométrie vraie, `--az 225 --ech 130 --points "0,0,0@773,956.7"`. Vue du bas : `--az 45 --el 30 --ech 130.7 --points "0,0,0@689.6,1582.6"`.
- Écarts : porteur, cabine, capots, roues à quelques centimètres ; haut du cadre de glissière 5 à 13 cm plus bas que le dessin ;
  mât 17 cm plus haut que le dessin (sinon la goulotte passe sous le sol). Pas de cause commune : le mât dépend de la course choisie pour le vérin d'avance (0,86 m), le cadre du pivot imposé par le porteur ; les deux dessins de P010 ne s'accordent pas entre eux.

## Boyaux
- `node src/refonte/_du311/chassis-std/calculer.mjs prises` vérifie les prises ; sans argument, recalcule tout (environ dix minutes,
  `CACHE=fichier` garde les chemins). Cellules de 2 cm, faisceaux, assouplissement, puis reprises des boyaux encore serrés.
- Groupe : `c` dans P208, `g` dans P164, `m` dans P010, `r` = boyaux de P220, P276 et P326 retracés (`retraces.js`), graissage de P410 et P196 (`reglages.js`).
- Points de graissage posés sur les vraies pièces (relevés au rayon) ; P196 L7 à L10 : choix du point supposé.
- Té flottants : place proposée par `liens.js`. Chaque choix marqué « déduit » dans `liens.js` reste une supposition.

- **Reprise** : `T=<min> OUVRIERS=4 ESSAIS=3 node …/reprendre.mjs ['<motif>']` déroute les boyaux gênés un par un contre tous les autres et écrit `boyaux.data.js` ;
  `reprendre.mjs bilan` ne fait que mesurer. Ensuite, toujours `node …/attacher.mjs` (sangles des faisceaux, `attaches.data.js`). `contacts.mjs` compte les contacts.
  `calculer.mjs` écraserait toutes ces reprises : ne plus le lancer sans repasser `reprendre.mjs`.
- Bilan de `reprendre.mjs` (quatrième passe) : 7 croisements (19 avant ; 25 mm au pire, P366.T_depart contre P398.A6), 23 passages dans une pièce (autant qu'avant), 20 coudes sous 3,9 r (18 avant : prix de la nappe refaite).
- Audit de P010 : 378 boyaux, 756 bouts, 744 raccordés, 10 LIBRE, 2 DÉSAXÉ, 7 PLI, 0 TRAVERSE. `simplifier` (`machine.js`) grossit les pièces cachées ; ne pas y mettre P416, l'audit y perd cinq raccords.
- **Preuve au sommet près** : `node src/refonte/_du311/outils/preuve-bouts.mjs du311-std P010 "x,y,z;…" 14` suit les morceaux du bout de la gaine jusqu'à une pièce de la machine et donne chaque jeu.
  Un jeu de 1 à 2 mm est celui du nez mâle dans l'écrou tournant (l'écrou le recouvre).

  | Bout LIBRE (x ; y ; z) | rayon | plus grand jeu de la chaîne | pièce atteinte |
  |---|---|---|---|
  | −1,335 ; 1,371 ; −0,450 | 24 | 0,0 (**8,0 avant**, bossage ajouté) | pompe de 90 cm3, P246 |
  | −0,582 ; 0,789 ; −0,287 | 19 | 1,5 (collet dans l'écrou) | P284 |
  | −2,133 ; 1,489 ; 0,153 | 15 | 0,6 | moteur du ventilateur, P246 |
  | 1,625 et 1,585 ; 0,757 ; −0,245 | 9 | 0,2 | essieu avant, P292 |
  | −0,941 ; 0,910 ; 0,666 | 9 | 0,4 | P234 |
  | −0,835 ; 1,184 ; 0,740 | 9 | 1,3 jusqu'à l'accumulateur ; **13,8 entre son collier et le cadre, non corrigé** | P234 |
  | −0,250 ; 1,141 ; 0,724 | 9 | 0,5 | P234 |
  | 1,407 ; 1,287 ; −0,471 | 19 | 1,7 (dans l'écrou) | P392 |
  | −3,374 ; 0,761 ; 0,705 | 9 | 0,0 jusqu'au groupe de laiton de P462 | P462 |
  | *plus LIBRE* : 1,410 ; 0,830 ; −0,056 | 9 | 1,3 (dans l'écrou) | pompe, P334 |
  | *plus LIBRE* : 0,776 ; 0,450 ; −0,745 | 9 | 1,3 (**6,8 avant**, manchon ajouté) | pompe à graisse, P356 |
  | *plus LIBRE* : 1,353 ; 1,417 ; 0,686 | 9 | 1,3 (**3,7 avant**, bossage de jauge) | P402 |
  | *plus LIBRE* : −1,784 ; 1,419 ; −0,455 | 9 | 0,0 (**3,2 avant**, bossage) | pompe de 90 cm3, P246 |

  Sur les 756 bouts, d'autres jeux restent, mesurés et non repris : P470 (raccords de zinc à 8 mm du bloc), tés des cales de P028 (> 20 mm, tenus par leurs boyaux seulement), G4 et D4 de P168 (6 mm), P174 et P178 (3 à 4 mm).
- DÉSAXÉ 21 mm, P276 rép. 4 : l'outil prend l'axe du coude et non celui de la sertissure. DÉSAXÉ 8 mm, P196 L4 : tube de graissage de 4 mm vissé dans un œil dont l'outil lit l'axe.
- À reprendre : P380.drain_100 (15 mm dans la cloche du moteur électrique), P292.ventilateur_3 (12, poteau du capot) : aucun détour trouvé en quatre passes ; il faut déplacer une prise.
  P350.aspiration_haut plie à 2,1 r. Sortis des pièces : P246.filtre2_a et P368.sortie_ar_12 (qui croise maintenant P326.desaeration, 11 mm).
- Supposé : sangles, tracé des câbles de P374 et de la sonde P218 (`accessoires.js`), encoche de la tablette de P234 pour P238, bavette P332/6 relevée, P382 avancé de 3,5 cm.

## Nappes tracées à la main (`nappes.js`, écrites par `nappes.mjs`)
- Bancs P398 et P402 vers les plaques de P168, puis P168 vers P028. La nappe repose sur la bavette (deux couches, axe le plus bas y ≈ 0,975) puis monte au cadre ;
  chaque banc sert les passe-cloisons de son côté (`SCHEMA.md`). `tracer.js` : courbes et écartement mutuel ; aucun croisement dans les nappes.
- **Gros faisceau noir** (`faisceau.js`, `gaineNoire` de `reseau.js`), d'après U046 : gaine de nylon de 106 mm autour de dix boyaux (huit de stingers, deux d'avance), à côté du boyau bleu.
  Diamètre et contenu **supposés** ; elle s'arrête à y ≈ 1,24 alors que la photo la montre plus haut le long du mât.
- Boyau bleu d'air de forage : U libre sous le berceau, plus bas (axe à y = 0,20) et dissymétrique, toile mate, marquage en traits discrets (texte illisible sur les photos).
- Grosseurs des boyaux : celles des comptes de P170 (23 × n° 6, 6 × n° 8, 4 × n° 12) ; rien d'autre n'est inventé pour les varier.
- `reprendre.mjs` ne touche pas aux boyaux marqués `nappe`. Si une prise bouge : `reprendre.mjs`, `nappes.mjs`, `attacher.mjs`, dans cet ordre.
- Té FA01007 des freins (P292 rép. 71) : écrou tournant sur la branche, sorties à l'horizontale ; avant, deux boyaux montaient dans le réservoir de carburant.
  Point de graissage L6 de P410 reculé de 12 cm sur la même traverse, hors du réservoir.

## Habillage (`habillage.js`)
- Autocollants de P022, places lues sur U011, U046, U099 : 21 et 25 à l'articulation, 17 sur les quatre fûts, 3 et 9 sur les caissons, 10 et 23 sur les coffrets.
  Les autres de la trousse ne se lisent sur aucune photo : non posés. Le pictogramme exact derrière chaque triangle ou rond est **supposé** (photos trop petites).
- Plaques blanches des leviers (P014) dans les fentes des bancs : l'ordre des textes est supposé.
- Deux arrêts d'urgence P550 (P542 l. 3.7, U099 rép. 9) ; quatre des six feux à DEL (P542 l. 3.3, U099 rép. 8, pattes P194 rép. 1 et 2). Forme du feu d'après la photo ; les deux derniers ne sont pas situés.
- Coffret avant : inox brossé clair ; flèche rouge et rond de U099, sans aucun texte lisible.

## Allègement (P010 seulement)
`simplifier` : 4 mm partout, 8,5 mm sous les capots, 6,5 mm sur le mât et les bancs. Les feuilles gardent leurs facettes.
Boyaux du réseau : `gaine.js` espace les anneaux selon la grosseur (240 000 → 158 000 triangles).

## Points faibles
- Dos de P180 : les trous ne tombent pas en face de ceux de P292 (caché par le contact).
- Certains boyaux restent serrés dans le compartiment moteur et sous les bancs (voir `reprendre.mjs bilan`).
