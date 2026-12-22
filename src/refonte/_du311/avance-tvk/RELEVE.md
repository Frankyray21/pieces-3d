# avance-tvk : relevé, places et boyaux

Feuilles P032 (vues P032 et P034) et trousses P054, P058, P060, P064, P084, P088, P090. Repère du mât, mètres.
Calques : P032 à l'azimut 135, 434,8 px/m ; P034 à 315, 307 px/m. P010 n'a pas été calé.

## Fichiers
- `montage.js` : `PLACES`, `POS160`, `POS162`, `prisesMat`. `pieces.js` : petites pièces propres à P032.
- `reseau.js` : raccords, `LIENS` (117 boyaux : trousse, repère, prise A, prise B, taille, longueur du manuel en pouces, passages), volumes pleins
  `BOITES`, trajet. `boyaux.data.js` : prises et points calculés. **Après tout changement de place, de prise ou de passage :**
  `node src/refonte/_du311/avance-tvk/calculer.mjs` (15 s ; `longueurs` liste les écarts avec le manuel), puis `audit-raccords`.
- `trousses.js` : une feuille par trousse, avec les organes en contexte. P032 pose les 117 boyaux.

## Prises libres pour la machine (`P032.view.prises`)
`cloison1` à `cloison26` (face châssis), `air` (boyau 46, 2 po), `P042_MA1`, `P042_MA2`, `P042_VA1`, `P042_VA2` (vérin d'extension P028),
`P154_cable`, `P040_capteur`, `P092_sortieDebris`, `P138_CAPTEUR_D`, `P138_CAPTEUR_G`.

## Suppositions
- P054, P088 et P090 : « NO ILLUSTRATION AVAILABLE ». Trajets déduits des longueurs, des tailles et de la logique hydraulique.
- Cloison (26 raccords, x = −1,32) et plaque des joints JIC (12, x = −2,55) : contexte supposé, affiché hors mode ensemble (`opts.cloison`).
- P162 vissé sur les unions PA et PB, P160 sur les boyaux du déflecteur : places supposées.
- Longueurs différentes du manuel : surtout P064 repère 8 (7 po au manuel, 0,8 à 1,1 m ici) et 24, P060 repère 3, P088/P090 (plus courts), 45 à 47.
- P052 reculé de 4,5 cm ; coude 43 tourné de 22° vers le bas pour un boyau d'air 45 sans pli.
- Écarts au calque : té et tablette d'air de P046 (≈ 14 cm en x, 8 en y, 15 en z), émerillon de P138 (≈ 6 cm trop haut).

## Exceptions de l'audit
- P032 : le bout du boyau 46 est libre (arrivée d'air du châssis). Seules, P064 (3), P084 (4) et P088 (5) ont des bouts sur une union dont la
  suite appartient à une autre trousse ; tous sont branchés dans P032.
- P088 : ses boyaux voyagent en faisceau serré et s’interpénètrent encore par endroits (`faisceau`, non écartés). Hors P088, 14 contacts entre
  boyaux restent marqués ; le pire : P058 repères 8 et 10, au ras de P046.
- P064 repères 9 et 10 : bouts coudés au vérin de cales avant, dont les deux orifices se font face à 8 cm (coudes supposés).
