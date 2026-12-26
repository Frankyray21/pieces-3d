# porteur-std : relevé

Repère machine : sol y = 0 ; x = 0 au milieu des essieux ; z = 0 dans l'axe ; X avant, Y haut, Z droite.

## Échelle : écart avec le contrat
Le contrat donne 137 px/m sur P010, essieux à ±1,51 et pneus Ø 1,12. Ce n'est pas tenable : le rapport empattement / pneu mesuré est 2,94 et non 2,70.
P296 et P298 sont à **277,5 px/m**, fixés par la plaque des vérins de calage (9 × 16 po, 7 trous au pas de 2 1/4 po), son tube de 5 po et le tuyau de 2 po.
Donc **essieux à x = ±1,605, pneus Ø 1,092 (moyeu y = 0,546), voie z = ±0,865**, et P010 à environ 130 px/m. Une cote prise sur P010 à 137 px/m est à multiplier par 1,05 environ.
Calque de P292 (193,7 px/m) : résidu de 2 à 3 mm aux moyeux, quelques centimètres à l'arrière.

## Origines
| Feuille | Origine | Pose dans P292 ou P220 | Prises |
|---|---|---|---|
| P292, P220, P214, P216, P312, P314 | repère machine | 0 ; 0 ; 0 | P292 : voir plus bas ; tuyaux : `avant`, `arriere` |
| P224 | milieu du dessous, longueur selon Z (0,573 × 0,307 × 0,73) | −2,335 ; 0,925 ; 0 **(supposé)** | remplissage, event, retour, rechauffeur, vidange, aspiration, jauge |
| P226 | centre du disque | dans P224 | aucune |
| P306 | œil du fût, axe +X, course 0 à 0,381, fermé 0,865 | `POSES` de p292.js | fond, tige, oeil_fut, oeil_tige |
| P308 | centre du frein | 0,517 ; 0,623 ; 0 | ouverture, arbre_av, arbre_ar |
| P310 | face de bride, arbre vers +X | −0,46 ; 0,801 ; 0 | A, B, drain, pilote, regul |

Prises de P292 (reprises par P220) : `moteur_A/B` (brides), `moteur_drain/pilote/regulation/commande`, `retour_1/2`, `retour_bout_ext/int`, `retour_arriere`, `pression_1` à `6`, `pression_P`, `pression_bout`, `soupape_*`, `ventilateur_1` à `4`, `frein_av/ar_d/g_droit/cote`, `frein_stationnement`, `stab_d/g_rentree/sortie`, `direction_d/g_fond/tige`, `tuyau_av/ar_avant/arriere`. Nez JIC mâles (`male: true`) : brancher avec `raccordA: { adapt: false }`.

## Cotes pour les familles suivantes
- **Articulation** : axe vertical à x = 0,018 ; dessus des plaques y = 0,96.
- **Pont avant** : dessus des longerons y = 0,96, z = ±0,378 à ±0,511 ; plaque du milieu y = 0,748, x = 0,558 à 0,962.
- **Plaque avant** (reçoit le bâti de foration) : face x = 1,993, z = ±0,537, y = 0,316 à 0,96 ; deux tenons Ø 0,076 à y = 0,812, z = ±0,337 ; 12 trous à z = ±0,157 et ±0,455, y = 0,45, 0,63 et 0,812.
- **Berceaux du pivot de glissière et attaches des vérins de bascule** : absents de la liste et des dessins de P292. Ils appartiennent au bâti boulonné sur la plaque avant ; aucune cote n'est donnée ici.
- **Pont arrière** : flancs z = ±0,5315, dessus y = 0,92 ; traverses y = 0,80 ; plaque arrière x = −2,633 à −2,666.
- **Moteur** : quatre poteaux à x = −1,25 et −1,95 ; dessus y = 1,36 (z = −0,205) et y = 1,50 (z = +0,259).
- **Ailes arrière** : dessus y = 1,284, puis 1,09 à l'arrière ; z = 0,62 à 0,98.
- **Cabine et compartiment** : oreilles à gauche x = −0,395, −0,50, −0,93 et −1,035 ; à droite x = −0,93 et −1,02 (bras haut jusqu'à y = 1,364) ; trous vers y = 1,05.
- **Vérins de calage** : x = −2,415, y = 0,303, z = ±0,858.

## P220 : autres familles
P228, P234, P240, P246, P278 et P326 sont posées à 0 ; 0 ; 0, avec une boîte grise tant que la feuille manque (`PLACES` dans p220.js, encombrements estimés).
Boyaux 8 à 11 : P246 doit exposer `pompe_A`, `pompe_B`, `pompe_C`, `pompe_D`, `filtre_C`, `filtre_D`. En attendant, les bouts tiennent sur deux blocs gris (`ATTENDUS`, `BLOCS`). Leur tracé suit ces places supposées et n'a pas la longueur exacte du manuel (97, 107, 44,5 et 23,75 po). À revoir quand P246 existera.

## Supposé ou faible
- Place du réservoir : le manuel ne la montre pas clairement ; elle est déduite d'une photo.
- Hauteurs des blocs hydrauliques, de la valve du ventilateur et des supports 57 à 66 ; place de la bouteille 23 (cachée en mode ensemble).
- Embout formé dessiné sur P296 entre l'orifice A et le bloc gauche : absent de la liste de P292, donc non modélisé.
- Moyeux regroupés avec les essieux. Lignes 12 et 14 de P306 : représentées par des cordons de soudure.
- P224 : boyaux de remplissage (6) et d’évent (7) modélisés mais non dessinés sur la feuille (note 1) : tracé supposé, bout d’évent à l’air libre.

## Montage sur la machine (chassis-std)
P224 posé en (−1,6 ; 0,785 ; −0,037) d'après P208 ; oreilles du châssis et deux portées par côté d'essieu (P292) ajoutées ; option `sansTuyauAv` de P292 : le boyau 37 de P208 remplace le tuyau avant.
