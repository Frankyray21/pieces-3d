# moteur-std : relevé (DU311 sur roues, P246 à P277)

Échelles : P248 (cinq vues d'équerre) 294 px/m, calées sur les quatre poteaux du moteur ; P252 (plan) 257 px/m. Calque de P246 sur P248 (vues +X et −Z) : contours superposés à l'œil, sans écart visible sur les grands ensembles.

| Feuille | Origine (repère de la machine) | Prises |
|---|---|---|
| P246 | machine, à poser en [0, 0, 0] | voir plus bas |
| P266 | centre du ventilateur, face avant du radiateur [−2,424 ; 1,404 ; 0] | eauHaut, eauBas, event, pointeau, airHaut, airBas |
| P268 | axe du vilebrequin, plan de la garde [−1,6 ; 1,512 ; 0,585] | aucune |
| P270 | centre du refroidisseur [−2,0 ; 1,655 ; 0,872] | entree, sortie |
| P272 | centre du silencieux [−2,134 ; 0,626 ; 0,18] | turbo, sortie |
| P274 | centre du filtre à air [−2,092 ; 1,798 ; −0,6] | admission, moteurAir, turboAir |
| P276 | centre du bloc 21 [−1,594 ; 1,85 ; −0,755] | boyaux déjà raccordés |

P260, P262 et P264 (deux fois) sont posés par `POSE` et `M260` de `hydro.js`.

Prises de P246 : `pompe_A`, `pompe_B` = brides A et B de P260 ; `filtre_C`, `filtre_D` = 1A et 1B de P260 ; `pompe_C`, `pompe_D` = orifices A et B de la pompe de 90 cm3 (noms attendus par P220). Aussi : aspiration, pompe60_*, pompe90_*, pompeEng_P/S, distributeur_*, translation_*, filtre1_E/S, filtre2_E/S/a, retour_E/S, ventilateur_E/S/D, vidangeHuile, remplissage, event. Ce sont des bouts mâles, sauf brides, aspiration, remplissage et event : `raccordA: { adapt: false }`.

## Trajets proposés pour P220 (essayés, non déposés : fichier de porteur-std)
- 8 : sans versB, via [−0,98 0,93 −0,25] [−1,25 1,0 −0,42] [−1,6 1,12 −0,47] [−1,87 1,27 −0,58]
- 9 : sans versB, via [−0,98 0,9 −0,14] [−1,25 0,93 −0,36] [−1,6 1,03 −0,45] [−1,87 1,18 −0,57]
- 10 : via [−1,25 1,44 −0,555] [−1,24 1,29 −0,53] [−1,40 1,19 −0,55] [−1,65 1,20 −0,65] [−1,90 1,32 −0,73]
- 11 : sans versA ni via

P220 branche 8 sur moteur_A et 9 sur moteur_B, le schéma P506 dit l'inverse (8 : B ; 9 : A) : à croiser dans P220.

## Suppositions
- Réservoir de carburant : la coupe A-A de P252 le met entre les poteaux, sous le moteur, vers [−1,6 ; 0,785 ; −0,037], et non à la place retenue par porteur-std.
- Petits orifices des pompes, du collecteur et du bloc 21 : place exacte non cotée ; chaque raccord est sur un bossage.
- P276 : bouts d'après P510 et P512 ; les boyaux sont plus courts que la liste (30, 25, 40, 44 et 45 po), le mou réel n'est pas dessiné.
- Teintes d'après U105. Boyau de remplissage et évent : pièces de P224, dessinées en contexte hors du mode ensemble, d'où un bout LIBRE à l'audit.
- P276 seule : raccords d'arrivée montrés en contexte ; l'audit les compte en partie LIBRES, tous sont branchés dans P246.
Filtre à air (P274) et refroidisseur (P270) reculés de 4 cm : ils sortaient de la tôle ajourée du capot (U011, U099).
