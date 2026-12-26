# avance-tvk : relevé, places et boyaux

Feuilles P032 (vues P032 et P034) et trousses P054, P058, P060, P064, P084, P088, P090. Repère du mât, mètres.
Calques : P032 à l'azimut 135, 434,8 px/m ; P034 à 315, 307 px/m (tête, tablette d'air et té à 1 ou 2 cm) ;
P010 à 45, 191 px/m en se calant sur les hauts de stingers (la fiche dit 183) : bavette, tête et bras à quelques centimètres,
haut du mât environ 5 cm trop haut ; le boyau d'air 46 descend 20 cm plus bas sur P010, où il rejoint le châssis.

## Fichiers
- `montage.js` : `PLACES`, `POS160`, `POS162`, `prisesMat`. `pieces.js` : petites pièces propres à P032.
- `reseau.js` : raccords, `LIENS` (117 boyaux : trousse, repère, prise A, prise B, taille, longueur du manuel en pouces, passages), volumes pleins
  `BOITES`, trajet. `boyaux.data.js` : prises et points calculés. **Après tout changement de place, de prise ou de passage :**
  `node src/refonte/_du311/avance-tvk/calculer.mjs` (75 s ; `longueurs` liste les écarts avec le manuel), puis `contacts.mjs`
  (boyau contre boyau, 0,6 s, tolérance 0,4 mm), puis `audit-raccords`.
- `alleger.js` : en mode ensemble, replie les détails de moins de 3 mm (P032 : 379 000 triangles au lieu de 480 000).
- `trousses.js` : une feuille par trousse, avec les organes en contexte. P032 pose les 117 boyaux.

- `calculer.mjs seuls <motif>` : ne refait que ces boyaux. La boucle P058 (motif `boucle`) passe droit dans les brides P156 rép. 7, aux trous du
  diamètre des boyaux.

## Prises libres pour la machine (`P032.view.prises`)
`cloison1` à `cloison26` (face châssis), `air` (boyau 46, 2 po), `P042_MA1`, `P042_MA2`, `P042_VA1`, `P042_VA2` (vérins d'avance P028 : MA au vérin droit,
au bout des tubes D7 et D8 du mât, car les orifices MA du clapet portent les boyaux 11 et 13 ; VA au vérin gauche),
`P154_cable`, `P040_capteur`, `P092_sortieDebris`, `P138_CAPTEUR_D`, `P138_CAPTEUR_G`.

## Circuits (schéma P424 et suivants, dessins de P064 à P068)
- P126 CLP/CLR : vérin de verrou (9). P042 MA1/MA2 : tés 3 sur G9/G10 (11, 13), mors gauche (19, 20) et, par les tubes du mât, mors droit (17, 18).
- P056 : tés 5 (9, 10), puis quatre boyaux (8) vers les vérins de cales. P042 VA1T/VA2T : G8/G7 (14, 15), puis D8/D7 vers le vérin d'avance droit.
- Cloison : P088.5 vers P056 valve1/2 ; P088.10 vers le sélecteur P152 PA/PB ; P152 S vers P162 puis P126 PA/PB (P054.6). P060 9 et 10 : EB, EA.

## Suppositions
- P162 et unions PA, PB, T à z = −0,47 et −0,52 : à leur ancienne place, elles étaient dans la tôle de P024. Dans la machine (P010), les boyaux P054 3, 5, 6,
  P058 14, P064 11 à 16 et 21 à 24, P084 4 et 12 suivent les tracés de `chassis-tvk/boyaux.data.js`.
- Boyaux des stingers entre les deux côtés (G1/G2, D1/D2) : non prouvés, le schéma montre un tiroir par stinger.
- Tés des cales debout, alors que le dessin les couche le long des vérins. Raccords rapides de P060 : 1/4 NPT au kit, 3/8 au schéma.
- P054, P088 et P090 : « NO ILLUSTRATION AVAILABLE ». Trajets déduits des longueurs, des tailles et de la logique hydraulique.
- Les 26 passe-cloisons sont dans les deux plaques percées du chariot (trous de `glissiere/cadre.js`) ; contexte affiché hors mode ensemble (`opts.cloison`). Répartition supposée.
- P162 vissé sur les unions PA et PB, P160 sur les boyaux du déflecteur : places supposées.
- Longueurs différentes du manuel : surtout P064 repère 8 (7 po au manuel, 0,8 à 1,1 m ici) et 24, P060 repère 3, P088/P090 (plus courts), 45 à 47.
- P052 reculé de 4,5 cm ; coude 43 tourné de 22° vers le bas pour un boyau d'air 45 sans pli.

## Exceptions de l'audit
- P032 : le bout du boyau 46 est libre (arrivée d'air du châssis). Seules, P064 (3), P084 (4) et P088 (5) ont des bouts sur une union dont la
  suite appartient à une autre trousse ; tous sont branchés dans P032.
- Deux plis à 3,5 rayons : P054 repère 1 (près de P148) et boyau d'air 45 (20 po entre le té et le coude 43, sans place pour mieux).
- P064 repères 9 et 10 : bouts coudés au vérin de cales avant, dont les deux orifices se font face à 8 cm (coudes supposés).
