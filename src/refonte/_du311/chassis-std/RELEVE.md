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
- Bilan de `reprendre.mjs` (troisième passe) : 19 croisements (12 mm au pire, dont 11 de moins de 5 mm entre voisins d'une nappe), 17 passages dans une pièce, 18 coudes sous 3,9 r.
- Audit de P010 : 378 boyaux, 756 bouts, 740 raccordés, 13 LIBRE, 3 DÉSAXÉ, 7 PLI, 0 TRAVERSE (5 avant). Ce qui reste signalé :
  - LIBRE, onze bouts de la pièce 11 : la gaine s'arrête à la sertissure d'un raccord coudé ou d'un té que l'outil ne suit pas ; la prise est sur sa pièce (`verifier-liens-std.mjs` : aucun écart).
    Vérifié au sommet près pour les tés de frein avant (1,625 et 1,585 ; 0,757 ; −0,245) : raccord de −0,156 à −0,277, gaine dedans.
  - LIBRE 9/7/3 (−3,374 ; 0,761 ; 0,705) : dans la feuille P430, non repris.
  - DÉSAXÉ 21 mm, P276 rép. 4 : l'outil prend l'axe du coude et non celui de la sertissure (même tracé que ses voisins, prise partagée avec P246 par `raccordsSurp`).
  - DÉSAXÉ 6 et 7 mm, P410 L8 et P196 L4 : tubes de graissage de 4 mm vissés dans un œil dont l'outil lit l'axe.
- À reprendre : P380.drain_100 (16 mm dans la cloche du moteur électrique), P368.sortie_ar_12 (15), P292.ventilateur_3 (13, poteau du capot), P246.filtre2_a (11).
- Supposé : sangles, tracé des câbles de P374 et de la sonde P218 (`accessoires.js`), encoche de la tablette de P234 pour P238, bavette P332/6 relevée, P382 avancé de 3,5 cm.

## Nappes tracées à la main (`nappes.js`, écrites par `nappes.mjs`)
- Bancs P398 et P402 vers les plaques de P168, puis P168 vers P028 : chaque boyau garde son rang et sa colonne d'un bout à l'autre (U046, U099).
  Deux boucles communes sous le chariot : les stingers en bas, rotation et avance en haut. Ordre des passe-cloisons choisi pour cela (`SCHEMA.md`).
- Boyau bleu d'air de forage : une grande boucle libre sous le berceau (U046). Quelques gros boyaux y sont aussi, pour ne pas mordre le pont, la bavette ou un réservoir.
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
