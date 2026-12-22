# Options, extinction d'incendie, finition et autocollants : relevé

Même numéro, autre contenu : P012, P014 et P020 ne désignent pas la même chose dans les deux manuels. Repère : X avant, Y haut, Z droite, mètres.

| Feuille | Origine | Prises |
|---|---|---|
| TVK P012, P014, P020 ; roues P020, P022 | milieu du bas de la planche, debout, face +Z | aucune |
| TVK P402 | axe du boulon 12, manche vers +X, broches selon Z | aucune |
| TVK P404 | premier axe de la chaîne, couchée au sol | aucune |
| TVK P406 | sous le milieu du vérin, au sol | fond, tige (faces des orifices) |
| TVK P400, P412 ; roues P012, P014, P016 | milieu du schéma, au sol ; EN MODE ENSEMBLE : repère de la machine | en mode ensemble seulement, voir plus bas |

## Étiquettes : `etiquette(numero)` (exporté par index.js)
Rend l'étiquette à sa taille, dos dans le plan z = 0, face vers +Z ; `userData.taille` = [largeur, hauteur]. Poser à 1 mm de la tôle.
`CATALOGUE` : tous les numéros. P012, P014, P020 et P022 en mode ensemble ne posent que `opts.poses = [[numéro, [x, y, z], [rx, ry, rz], repère]]` (vides sinon).
- Les feuilles de liste d'autocollants disent toutes « NO ILLUSTRATION AVAILABLE » : elles ne montrent aucune place.
- Pictogrammes retracés sur U023 à U028. Étiquettes ISO : 76 mm (3 po), d'après U104 (rond de 72 mm si les leviers sont au pas de 48 mm, supposé).
- Plaques P014 : blanches, 20 × 79 mm, deux trous (U104, même échelle). SANDVIK 0,57 m, DU311 0,22 m de large (U046, ± 5 cm).
- DANGER 85 × 140 mm (désignation). Version anglaise de la TVK : traduite de l'étiquette française de U023, texte réel inconnu.
- Texte inconnu, donc numéro seul : CM19200-284 à 287. Titre seul, corps en traits : CX026499, CX029469, CX029187-ISO.
- CX029194 à 209 et CX003602 : texte de la désignation, taille et cadre supposés. DU311-T : lettres de DU311, tiret et T ajoutés.

### Places lues sur les photos (roues, ± 10 cm)
| Étiquette | Place |
|---|---|
| SANDVIK blanc (CX033296) × 2 | haut des portes arrière, deux côtés : x = -3,40, y = 1,77 |
| DU311 blanc (CX034020) × 2 | dessous : x = -3,45, y = 1,62 |
| Stabilisateur (CX000568-ISO) × 4 | devant de chaque jambe, face extérieure, 15 cm au-dessus du pied (U046) |
| Personnel à l'écart, fuite haute pression | façade de la rangée de soupapes de configuration, sous les leviers (U104) |
| Arrêt d'urgence (CX015559-ISO) | autour des boutons des deux rangées de soupapes (U104) |
| Plaques des leviers | entre les leviers, texte vertical (U104) |
| Deux triangles jaunes (dessin non lisible, haute tension supposée) et jet interdit | porte du panneau principal, en haut à droite et en haut à gauche (U112) |
| Avis de l'auvent et procédure de freins | tôle rouge dans la cabine (U028) |
TVK : aucune photo ; mêmes principes, lettrage à placer par le montage.

## Extinction d'incendie (ANSUL CHECKFIRE 210)
- Schéma étalé au sol, lu à l'endroit ; 2,9 mm par pixel de feuille. Les organes sont à leur taille, les longueurs de câble sont raccourcies.
- Formes : P412, P016 ; couleurs : U054, U060, U068. Tailles supposées : ICM 240 mm, affichage 146 mm, réservoir Ø 236 × 440 mm,
  cartouche Ø 65 × 270 mm. Aucune cote au manuel.
- Dessinés sur la feuille mais absents de la liste TVK, donc sans repère : boyaux, mamelons, tés, coudes, coffret des relais, queue de l'affichage.
- P412 : câble 10 (5 pi) en trois exemplaires (deux actionneurs, coffret).
- P014 roues : la feuille montre l'option en pointillé ; détecteurs 47 (20 pi) et 48 (5 pi) raccourcis en serpentin.

### Mode ensemble
`P412` et `P400` (TVK), `P012` et `P016` (roues) posent les organes dans le repère de la machine d'après P414 et P012 :
`PLACES_TVK` (± 10 cm), `PLACES_STD` (± 15 cm), hauteurs surtout supposées. Le montage corrige avec `opts.poses = { reservoir: [[x, y, z], ry], buse_…: [[x, y, z], [direction du jet]] }`
(null retire). P412 et P414 se contredisent pour la cartouche (marche de gauche / droite du réservoir) : P414 retenue.
Prises : `reservoir_sortie`, `cartouche_gaz`, `reservoir_gaz`, `buse_*` (bouts mâles des buses : `adapt: false`), `icm_*`, `ema_*`, `ecran`, `cartouche_cable`.
Aucun boyau n'est posé dans ce mode, sauf `opts.gaz: true` (cartouche au réservoir) : le chemin dans la machine appartient au montage.

## Outillage
- P010 ne montre ni la clé, ni la chaîne, ni les trousses, ni le seau : P400 ne pose que l'extinction en mode ensemble. Rangement proposé si
  on veut les voir : au sol, à droite derrière la machine TVK, x = -3,6, z = 1,2 (`poser(api, 'P402', …)` un par un).
- P402 : échelle supposée par le boulon 3 pris à 3/4 po ; longueur totale 0,71 m. P404 : pas de 1 1/2 po supposé, onze lames.
- P406 et P400 : pas d'illustration ; vérin (alésage d'environ 2 1/2 po, course) supposé. Repère 14 de P402 et 8 de P404 : quantité 0, pas faits.
- P020 roues : pas d'illustration ; boutons, gaine, tube de rangement et attaches faits d'après la seule désignation.

## Raccords
Audit : zéro défaut, sauf P020 (roues) repère 3, boyau d'air de rechange de 170 po lové, ses deux raccords à griffes libres (LIBRE × 2, voulu).
