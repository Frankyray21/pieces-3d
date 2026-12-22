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
- Bilan de `reprendre.mjs` : croisements entre boyaux 271 → 8 (12 mm au pire), passages dans une pièce 104 → 20, coudes sous 3,9 r 61 → 21, sur 378 boyaux.
- Audit de P010 : 378 boyaux, 756 bouts, 741 raccordés, 11 LIBRE, 4 DÉSAXÉ, 6 PLI, 4 TRAVERSE. LIBRE 11/7/1/7 = évent de P224, à l'air libre (note de la fiche).
  Huit autres LIBRE sont le bout d'un raccord coudé que l'outil ne suit pas : la prise est posée sur sa pièce.
- Supposé : sangles, tracé des câbles de P374 (`accessoires.js`), encoche de la tablette de P234 pour P238, bavette P332/6 relevée, P382 avancé de 3,5 cm.

## Allègement (P010 seulement)
`simplifier` : 4 mm partout, 8,5 mm sous les capots, 6,5 mm sur le mât et les bancs. Les feuilles gardent leurs facettes.

## Points faibles
- Dos de P180 : les trous ne tombent pas en face de ceux de P292 (caché par le contact).
- Certains boyaux restent serrés dans le compartiment moteur et sous les bancs (voir `reprendre.mjs bilan`).
