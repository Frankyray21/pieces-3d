# Pont avant du DU311 sur roues (`avant-std`) : relevé

Repère machine : mètres, X avant, Y haut, Z droite, sol à 0, x = 0 au milieu des essieux. Places exportées par `index.js` (`PLACES`, fichier `places.js`).

## Échelles
| Page | Échelle | Contrôle |
|---|---|---|
| P230 (P228), 4 vues d'équerre | 252 px/m, axe machine à 434 px | contours superposés au calque, face avant |
| P212, dessus de la machine | 228,9 px/m | essieu avant 1,604, articulation 0,018 |
| P326, vue de face | 512 px/m | écart 1 mm sur les deux points |
| P328, vue de droite | 472,5 px/m | |
| P210, isométrie az 315 | 483 px/m | ensemble posé en entier : contours superposés, 1 à 5 cm |
| P208, vue du bas, az 45 | 280 px/m | deux points, 18 mm |

## Feuilles
| Feuille | Origine (sens) | Prises |
|---|---|---|
| P228 | repère machine | eau_1, eau_2, huile_ar, huile_av (orifices nus), remplissage_aspiration, remplissage_refoulement, panneau |
| P328 | repère machine | orifices nus ; `trou_<nom>` de la cloison |
| P326 | repère machine | reservoirs, retour_16_m, retour_16_g, retour_12_d, retour_12_g, desaeration, prelevement_d/_g, drain_d/_g, aspiration_haut/_bas, niveau ; `cloison_av_<nom>`, `cloison_ar_<nom>` (réservoir), `equerre_av_<nom>`, `equerre_ar_<nom>` (châssis arrière) |
| P332 | axe, x = 1,50, dessus du bâti | aucune |
| P330 | centre du dos, porte +Z | conduit_haut, conduit_moteur |
| P348 | trou du milieu de l'aile arrière, face du panneau, cadrans −Z | pression, avance, rotation, retenue, abaissement, eau |
| P350 | centre de l'embase haute, sorties +X | aspiration_haut (2 po), aspiration_bas (2 1/2 po), et `_embase` |
| P356 | milieu du dessous du réservoir | graisse, pompe_air, pompe_air2, air_arrivee, air_regle, injecteur_air, injecteur_graisse, ev_a, ev_b, ev_p, ev_te, ev_te2, niveau |
| P364 | milieu du dessous du bloc, long selon Z | P_arrivee, P_8, P_12, P_haut |
| P366 | idem | T_depart, T_6, T_8, T_12a, T_12b, T_haut |
| P368 | milieu des deux axes, hauteur des boulons | entree_ar, entree_av, sortie_ar, sortie_ar_12, sortie_av, sortie_av2 |
| P372 | centre du dos du support, porte −Z | alim, can, antenne |
| P380 | comme P376 (axe des pompes, bride de la 100 cm³) | aspiration_100, aspiration_74, drain_100, drain_74, ls_100, ls_74 |
| P392 | axe du refroidisseur, face des orifices d'eau | huile_av, huile_ar, eau_sortie, eau_6, eau_arriere, eau_8 |

Nez JIC (`male: true`, `taille` en seizièmes) : brancher avec `{ adapt: false }`. Noms de la cloison : feu_4, feu_8, feu_12, ev3_pompe100, lx_ls, ev2_ev1, air_mine, pression_avance, pression, desaeration, eau, retour, reservoirs, frein_service, frein_stationnement, frein_transmission.

## Places dans la machine
| Feuille | Place | Rotation | Source, sûreté |
|---|---|---|---|
| P228, P326 | 0 ; 0 ; 0 | | P230, P212 ; bon |
| P332 | 1,5 ; 1,5215 ; 0 | | P212 ; bon en plan |
| P348 | 0,29 ; 1,354 ; −0,532 | | P230, P210 ; bon |
| P350 | 0,535 ; 1,2725 ; 0,297 | | P326 ; bon |
| P356 | 0,553 ; 0,545 ; −0,766 | | P212, P210 ; bon |
| P364 / P366 | 1,848 ; 0,96 ; 0,44 / 1,846 ; 0,96 ; −0,44 | | P212 ; ± 5 cm |
| P368 | 0,7775 ; 1,44 ; −0,29 | | étriers de P228 |
| P392 | 1,555 ; 1,113 ; −0,323 | | refroidisseur de P228 |
| P334 | 1,08 ; 1,005 ; 0 | | P208, P210 ; ± 3 cm (la queue du moteur loge dans l'échancrure du réservoir) |
| P376, P380 | 1,28 ; 1,005 ; 0 | | P334 + 0,2 |
| P338 | 1,46 ; 1,136 ; 0,36 | | P210 ; ± 6 cm, posée sur la tablette (y = 1,133) |
| P394 / P402 | 1,21 / 1,52 ; 1,34 ; 0,785 | | P210 ; ± 4 cm |
| P398 | 1,48 ; 1,36 ; −0,785 | | P208 ; ± 4 cm |
| P352 | 1,09 ; 1,47 ; 0 | | P210 ; ± 4 cm |
| P362 | 1,10 ; 1,30 ; 0,30 | | P210 ; ± 4 cm |
| P408 | 1,10 ; 1,25 ; 0,525 | 0 ; π/2 ; 0 | P210 ; ± 5 cm |
| P382 | 0,565 ; 1,66 ; 0,02 | | P212, P208 ; ± 5 cm |
| P378 | 1,85 ; 1,38 ; −0,826 | −π/2 ; π/2 ; 0 | P210 ; ± 4 cm, prises l'une sous l'autre |
| P410 | 0,957 ; 1,25 ; 0,27 (barre selon Z) | | x et z sur P212 ; **y supposé** |
| P330 | 0,698 ; 1,2 ; 0,27 | | x sur P212 ; **y et z supposés** |
| P372 | −0,35 ; 1,72 ; −0,56 | | P208, une seule vue : **supposé**, à caler sur la cabine |
| P214, P216 | 0 ; 0 ; 0 | | déjà dans le repère machine (porteur-std) |
| Mannequin | non dessiné sur ces planches | | à placer d'après la cabine |

## Exceptions et suppositions
- P326 : les deux boyaux dessinés (désaération 3/8, réservoirs 1 po) sont modélisés sans repère, car absents de la liste. Les 14 autres sont à brancher par le châssis. Plaques d'obturation CP005527 non modélisées (P350 les remplace).
- P326 : inclinaison de l'équerre 2 (23°) lue sur P212 ; P326 la montre d'équerre.
- P328 : quantité des rondelles 16 illisible dans la liste ; 16 posées.
- P332 : hauteur du tapis 5 (0,97) supposée.
- P356 : orifices d'air de l'électrovanne répartis d'après P360 ; la planche les montre sur les deux flancs. Les quatre boulons 21 sont sur la patte avant (P212 montre aussi une patte arrière, absente de P358). Clapets CP18039 sans repère.
- P348 : le panneau (pièce 18 de P228) n'est ajouté que dans la feuille vue seule ; de même les pompes de P380 et le refroidisseur de P392.
- P372 : antenne au poteau arrière droit du toit, câble le long de la cloison, du montant et sous le marchepied jusqu'à un passe-fil du coffret : supposés.
- P332 rép. 6 : bavette relevée de 8 cm au passage des trois gros boyaux (supposé).
- P330 : cotes d'après un raccord de 1 po (boîte de 6 × 8 × 4 po).
