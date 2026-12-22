# STM-1500, unité 2884 : relevé (refonte Opus 5.6, 22 décembre 2026)

Sources : quatre photos de la machine (60900 à 60903, hors du dépôt), manuel de la STM-1500 (pages 1.01, 1.3, 2.2, 2.3).
Repère : pied du mât vers −X, côté hydraulique vers −Z (celui d'où les photos sont prises), sol à y = 0.

| Objet | Valeur | Source |
|---|---|---|
| Caméra de 60902 | (1,69 ; 1,65 ; −3,30) vers (0,78 ; 1,44 ; 0), champ 94° | calée sur 11 points de la foreuse |
| Mât | horizontal ; avancé de 914 mm (fond de course) | calage : 1,07 à 1,08 m trouvé, borné à la course de 36 po du vérin |
| Table et tête | bout avant (0) | 60901, 60902 |
| Treuil | −1 000 mm | supposé (sur 60902 le tambour paraît plus avancé encore) |
| Console | (2,25 ; −2,85), dos vers −X | 60901 et 60902, à l'œil |
| Groupe hydraulique | derrière la console, comme sur le modèle de type | supposé : sur aucune photo |
| Émerillon (20), jambes (14), rallonge | non posés | photos |

## Boyaux
- Rotation A et B, drain du moteur, mandrin : couchés sur la poutre sous ruban spiralé, repliés par-dessus son bord, ramenés vers l'avant
  (60901) jusqu'à la plaque passe-boyaux à huit trous du manuel (page 1.3). Trou de chacun : supposé.
- Seconde gaine, pendante, qui rentre dans la poutre par l'arrière (60901, 60902) : prise pour les boyaux du vérin d'avance (supposé).
- Drain du moteur : de la plaque au plancher, bouché (aucun orifice de retour connu à la console).
- Gros boyau de WATER PUMP OUT (60903) : bouché au sol, la pompe à eau (repère 18) n'est pas montée.
- Eau (jaunes) : du refroidisseur de la tête au plancher ; leur autre bout n'est sur aucune photo : bouché.
- Inscriptions blanches : 60901 et 60902 ; texte simplifié.

## Boyaux : branchements (schéma hydraulique, page 4.14)
| Ligne | Trajet | Coupleur de la console |
|---|---|---|
| Rotation A et B | console → plaque passe-boyaux → moteur de la tête | ROTATION A, B |
| Avance A et B | console → plaque passe-boyaux → vérin d'avance | AVANCE A, B |
| Treuil, bascule, relevage | console → sélecteur 26A → treuil, ou robinets 27C et 27D → sélecteur 26B → vérins | WIRE LINE et INCL. A (supposé) |
| Mandrin | console → plaque passe-boyaux → mandrin | INCL. B (supposé) |
| Serre-tiges | console → dessus du corps du serre-tiges | SETUP 1 (supposé) ; orifice et boyau absents du manuel |
| Groupe | pression 16, pression 12, retour 20, drain → console | comme le modèle de type |

Le schéma donne des couleurs, pas les étiquettes de la console : les coupleurs marqués « supposé » sont un choix. Chemins au sol : supposés.
EAU : capuchon. SETUP 2 et MUD MIX : bouchés.
Tracés calculés d'avance : `traces.js` ; après un changement, `node src/refonte/stm-1500/refaire-traces.mjs --eq stm1500-2884 --tout`.

## Audit des raccords (P002) : exceptions
- 2 LIBRE : les bouchons des deux boyaux d'eau jaunes, voulus (ci-dessus).

## Écarts connus avec les photos
- Kit de poulie : replié contre la poutre sur la photo, en porte-à-faux au manuel (géométrie du modèle de type gardée).
- Plaque passe-boyaux : à sa place du manuel ; sur la photo elle paraît environ 0,5 m plus près du pied.
- Boîtes à crochets du traîneau, valve de la plaque, davantage de boyaux au sol : non modélisés, branchement inconnu.
