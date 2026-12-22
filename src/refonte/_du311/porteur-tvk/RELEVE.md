# Porteur TVK : relevé

Base : les trois vues d'équerre de P330 (dessus, côté droit, arrière), 170 px/m (châssis « 39 × 162 po » : 170 px entre faces,
700 px de long ; pas de chaîne 154 mm). `base.js` : `X(px)`, `Y(px)`, `Z(px)` donnent le repère de la machine. Contrôle au calque :
P328 haut (az 225, 235 px/m), P328 bas (az 45, 197 px/m), P330, P010 haut (az 45, 184 px/m) : écarts de l'ordre du centimètre.

## Repère de la machine (m) : cotes pour les autres familles
| Repère | x | y | z |
|---|---|---|---|
| Dessous des patins (sol) | | 0 | |
| Chenilles : axe barbotin / roue folle | -0,935 / +0,924 | 0,386 | ±0,70 (patin 318 mm) |
| Dessus de la tôle du châssis (P328 rép. 19) | -1,006 à +0,935 | **0,824** | ±0,906 |
| Flancs du châssis (faces extérieures) | -2,51 à +1,63 | 0,176 à 1,00 | ±0,496 |
| Dessus des berceaux du pivot de glissière (deux, 1 vis de 1 po à chaque coin) | 1,41 (1,19 à 1,63) | **1,035** | ±0,70 |
| **Axe du pivot de la glissière** (parallèle à Z ; déduit de P010) | **1,41** | **1,17** | bout extérieur ±0,88 |
| **Attaches des vérins de bascule** (alésage 63,5, deux chapes par vérin) | **0,233** | **0,479** | **±0,323** (chapes à ±0,047) |
| Gros tube avant 10 × 10 po | 1,46 | 0,83 | ±0,63 |
| Stabilisateurs avant : milieu de la face boulonnée | 1,453 | 0,66 | ±0,748 |
| Stabilisateurs arrière : idem | -1,688 | 0,66 | ±0,748 |
| Plots du moteur diesel (4 trous Ø 62) | -1,70 et -1,094 | 0,85 | -0,276 et +0,412 |
| Longerons d'appui (dessus) derrière le portique | -0,682 et -0,459 | 0,98 | 0,17 à 0,62 |
| Plaque du moteur électrique 60 HP (face extérieure) | -2,28 à -1,77 | 0,58 à 1,65 | 0,531 |
| Support du refroidisseur d'huile (dessus) | -1,99 à -1,89 | 1,98 | -0,095 à +0,495 |
| Collier d'appui sur la potence des filtres (Ø 89, axe X) | -1,28 | 1,52 | 0,75 |
| Réservoir hydraulique, dessous / couvercle | -2,77 à -1,92 | 0,965 / 1,73 | ±0,50 |
| Caillebotis de la passerelle | -3,12 à -2,78 | 0,50 | -0,51 à +0,51 |

`view.anchors` de P328 reprend le pivot, la bascule, les stabilisateurs et les plots. Les pieds des stabilisateurs descendent à
y = -0,18 sur P328 : la machine y est levée de 18 cm.

Lu au passage sur P186 (203,6 px/m, plus ou moins 5 cm) : moteur électrique 60 HP vertical, axe x = -2,03, z = +0,76, milieu de la
carcasse y = 1,51, pompes dessous ; moteur diesel sur ses quatre plots, milieu x = -1,40, z = +0,07 ; dévidoir de câble à axe Z,
x = -1,87, y = 1,75, moyeu de z = -0,68 à -0,96 ; moteur 75 HP, ventilateur vers l'avant, environ x = 0, y = 1,23, z = -0,28
(hauteur supposée, donc x et z incertains).

## Origines et pose dans P328
Tout nez de raccord mâle porte `male: true` : le brancher avec `brancher(A, B, r, { raccordA: { adapt: false } })`. Les autres prises
sont des faces d'orifice ou de bride. P328 redonne toutes les prises avec un préfixe : `moteur_A_d`, `reservoir_retour`,
`pression_P`, `retour_T`, `filtres_entree1`, `pompe_graisse_graisse`, `air_graisse_air_entree`, `cloison_P`…

| Feuille | Origine (sens) | Pose dans P328 | Prises |
|---|---|---|---|
| P336 | celle de la machine | 0 | A, B (3/4 po code 62), drain, pilote, frein, `_d` et `_g` : faces des moteurs |
| P338 (P340) | bride boulonnée au longeron, tambour vers +Z | (-0,935 ; 0,386 ; ±0,598), demi-tour à gauche | les mêmes |
| P344 | milieu de l'essieu des moteurs (`montage: true` écarte les deux jeux) | (-0,935 ; 0,386 ; 0) | nez des raccords, mêmes noms |
| P346 | dessous du bloc, long selon Z | (-0,118 ; 0,824 ; -0,182) | P (1 po), P1, P2, P3 (3/4) |
| P376 | dessous du bloc, long selon Z | (-0,315 ; 0,824 ; 0,135) | T (1 1/4), T1 (1), T3, T4 (3/4), T2, T5, T6, T7 (3/8) |
| P350 | dessous du pied du poteau | (-0,976 ; 0,824 ; 0,794) | entree1/2 (1), pont1/2 (1), sortie1 (1), sortie2 (3/4), arret_A/B (3/4), aspiration_pompe et remplissage (1/2) |
| P352 (P264, P370 roues) | face des deux bossages, axe à x = 0,082 | dans P350 | entree (-Z), sortie (+Z) |
| P354 / P356 (P232 roues) | plaque de la pompe / bride du moteur, moteur vers -Y | dans P350 | aspiration, refoulement |
| P360 | rabat de l'équerre | (-2,738 ; 1,229 ; 0,594) | air_entree, air_regle, ev_entree, ev_sortie, ev_sortie2, ev_echappement |
| P368 / P370 (P358 roues) | milieu du dessous du réservoir | (-2,932 ; 0,588 ; 0,724) | graisse, air, air2 ; niveau |
| P342 (P218 roues) | portée du six-pans, sonde vers -X | (-2,726 ; 0,658 ; 0,634) | |
| P378 / P380 | milieu du dessous du réservoir | (-2,347 ; 0,965 ; 0) | aspiration, aspiration_d/_g (brides), retour1/2_d/_g, retour_te (1 1/4), retour (1), remplissage (1/2) |
| P388 (P378 roues) | dessous de la semelle, bouchons vers +Z | (0,70 ; 1,082 ; 0,753) | P, T (3/4), LS (3/8) |
| P348 | point d'accrochage du haut | (-3,20 ; 1,641 ; 0,506) | |

Feuilles d'autres familles : boîte grise tant que le builder manque (`sousOuBoite`). Origine attendue, milieu de la face de fixation :
P332 bâti pour le CÔTÉ DROIT, colonne vers +Z (demi-tour autour de Y à gauche) aux quatre places ci-dessus ; P372 (-2,624 ; 1,741 ; 0),
posé, vers le haut ; P358 (-1,629 ; 0,74 ; 0) et P386 (-1,629 ; 0,74 ; 0,20), posés sur la traverse ; P362 (-1,447 ; 0,36 ; +0,47), contre le flanc
droit, corps vers -Z ; P364 (z = -0,47), corps vers +Z ; P366 (-2,947 ; 0,488 ; -0,635), posé ; P374 (-2,912 ; 0,806 ; -0,524), corps vers +Z ;
P382 (-2,671 ; 1,141 ; -0,565), corps vers -Z.

## Lecture des listes
- P336 « 1 SET » : longerons droit et gauche = lignes 1 et 2 ; chaque autre exemplaire est la paire (une pièce par chenille), sauf les
  280 boulons de patin, comptés pour les deux (35 patins × 4 × 2). La vue d'ensemble enlève rondelles, tiges et boulons cachés.
- P338, rép. 43 : 114 rouleaux libres répartis dans les trois grands satellites, sur deux rangs.
- P350, P352, P356, P388 : la tête du filtre, le corps de la pompe et la cloison ne sont pas des lignes ; ils sont montrés sans repère.
- P354 : l'élément 1.1 et la ligne 1 de P356 sont le même élément filtrant.

## Supposé
- P344 n'a pas de dessin (« no illustration available ») : raccords posés d'après leurs désignations sur la face du bout des moteurs.
- Place et forme de la boîte à orifices du moteur de chenille : P338 la montre petite ; ports sur la face intérieure.
- Intérieur de P338 : ordre du dessin éclaté juste, cotes déduites du carter (Ø 372, longueur 275 mm).
- Hauteurs de la traverse des chapes, des contreventements bas et de la tôle basse avant (seulement entrevues sur P328).
- P386 (rép. 41) et P374 (rép. 36) : places approchées ; rép. 41 n'est pas repérée sur les dessins.
- Fonction des orifices (P, T, retour…) : d'après la grosseur et le nom de la pièce, le manuel ne les nomme pas.

## Boyaux
Aucun boyau dans les listes de la famille : l'audit trouve 0 boyau, 0 bout, donc rien à y prouver. Contrôle fait à la place :
rayon lancé vers le nez de chaque prise de P328. Deux prises ont peu de place devant elles : `air_graisse_ev_sortie2` (58 mm, un
poteau) et `pression_P2` (14 cm, la tôle de dessus) ; y prévoir une sortie coudée.

## Retouches au montage (chassis-tvk)
- P332 posé à y = 0 (`levee` allonge la course) ; platine de P330 posée sur le châssis ; place de P382 (câble d'antenne) revue.
