# STM-1500, unité 2884 : relevé (refonte Opus 5.6, 22 décembre 2026)

Sources : quatre photos de la machine (60900 à 60903, hors du dépôt), manuel de la STM-1500 (pages 1.01, 1.3, 2.2, 2.3).
Repère : pied du mât vers −X, côté hydraulique vers −Z (celui d'où les photos sont prises), sol à y = 0.

| Objet | Valeur | Source |
|---|---|---|
| Caméra de 60902 | (1,69 ; 1,65 ; −3,30) vers (0,78 ; 1,44 ; 0), champ 94° | calée sur 11 points de la foreuse |
| Mât | horizontal ; avancé de 914 mm (fond de course) | calage : 1,07 à 1,08 m trouvé, borné à la course de 36 po du vérin |
| Table et tête | bout avant (0) | 60901, 60902 |
| Treuil | −700 mm, posé sur les cales du traîneau (+50,5 mm), capot baissé de 8° | au plus près des photos sans recouper les poteaux, les fourreaux de fourche ni la poutre du manuel ; sur 60901 et 60902 le tambour paraît entre les poteaux, où le bâti et le capot du manuel (page 8.0) n'entrent pas |
| Console | (2,25 ; −2,85), dos vers −X | 60901 et 60902, à l'œil |
| Groupe hydraulique | derrière la console, comme sur le modèle de type | supposé : sur aucune photo |
| Émerillon (20), jambes (14), rallonge | non posés | photos |

## Boyaux
- Rotation A et B, drain du moteur, mandrin : couchés sur la poutre sous ruban spiralé, repliés par-dessus son bord, ramenés vers l'avant
  (60901) jusqu'à la plaque passe-boyaux à huit trous du manuel (page 1.3). Trou de chacun : supposé.
- Seconde gaine, pendante, qui rentre dans la poutre par l'arrière (60901, 60902) : prise pour les boyaux du vérin d'avance (supposé).
- Faisceau de la tête : couché sur la glissière, replié, puis tenu contre le flanc par deux colliers à patte (un anneau se voit sur 60902 ; leur forme est supposée).
- Eau (jaunes, 60900 et 60902) : du refroidisseur de la tête aux deux sorties du bloc d'eau de la console (celle du bas est bouchée sur le modèle de type). Le chemin
  vers la console est sur les photos, pas le raccord : branchement supposé, et lequel va où aussi.
- WATER PUMP OUT : 60903 y montre un gros boyau, qui mène à la pompe à eau (repère 18 du schéma). La pompe n'est pas modélisée (demande de François) et aucun
  orifice libre du groupe ne peut le recevoir : le coupleur est bouché à la console, sans boyau.
- Rayon mini : 6,4 r (eau du bas). Au sol, les noirs se croisent en méandres et les deux jaunes serpentent jusqu'à la console (60900, 60902).
- Inscriptions blanches : 60901 et 60902 ; texte simplifié.
- Gaines textiles des boyaux noirs du plancher, qui paraissent bien plus gros que le caoutchouc nu (60901, 60902) : surépaisseur estimée (`_machines/stm-boyaux.js`).

## Boyaux : branchements (schéma hydraulique, page 4.14)
| Ligne | Trajet | Coupleur de la console |
|---|---|---|
| Rotation A et B | console → plaque passe-boyaux → moteur de la tête | ROTATION A, B |
| Avance A et B | console → plaque passe-boyaux → vérin d'avance | AVANCE A, B |
| Treuil, bascule, relevage | console → sélecteur 26A → treuil, ou robinets 27C et 27D → sélecteur 26B → vérins | WIRE LINE et INCL. A (supposé) |
| Mandrin | console → plaque passe-boyaux → mandrin | INCL. B (supposé) |
| Petite ligne du moteur (ligne 6, jaune) | plaque passe-boyaux → console | SETUP 2 (supposé) |
| Serre-tiges | console → dessus du corps du serre-tiges | SETUP 1 (supposé) ; orifice et boyau absents du manuel |
| Groupe | pression 16, pression 12, retour 20, drain → console | comme le modèle de type |

Le schéma donne des couleurs, pas les étiquettes de la console : les coupleurs marqués « supposé » sont un choix. Chemins au sol : supposés.
WATER PUMP OUT et MUD MIX OUT : bouchés à la console.
Tracés calculés d'avance : `traces.js` ; après un changement, `node src/refonte/stm-1500/refaire-traces.mjs --eq stm1500-2884 --tout`.

## Audit des raccords (P002)
58 boyaux, 116 bouts, tous branchés : aucun défaut, aucune exception.

## Tête et matières
- Transmission (repère 2 de P048) refaite en fonte pour cette unité (`tete.js`) : dessous arrondi, lèvre et pattes, dôme, lettres venues de fonte (60901). « FUNK MFG CO »
  se lit ; la seconde ligne ne se lit qu'en partie (complétée d'après le fabricant) ; une troisième, illisible, n'est pas posée. Le caisson soudé garde ses arêtes vives, comme sur 60902.
- Boyaux noirs et jaunes teintés sommet par sommet (graisse, poussière dessus, boue), raccords et laitons brunis, croûtes de boue en relief sur les longerons (`matieres.js`).

## Écarts connus avec les photos
- Kit de poulie : replié contre la poutre sur la photo, en porte-à-faux au manuel (géométrie du modèle de type gardée).
- Plaque passe-boyaux : à sa place du manuel ; sur la photo elle paraît environ 0,5 m plus près du pied.
- Treuil : voir la table ; une photo prise de l'autre côté, ou du dessus, dirait où il est vraiment.
- Boîtes à crochets du traîneau, valve de la plaque, davantage de boyaux au sol : non modélisés, branchement inconnu.

## Patine
Couche de `_machines/patine.js` (volume des plis, pieds, coulures et huile de `_patine/volume.js` ; elle remplace l'usure du site sur les peintures) : tête presque toute rouge vif (poussière aux plis et sur les dessus, quelques coulures de graisse), moteur beige taché, poutre et table sombres, châssis brun-noir gras à boue seulement sur les plats du bas ; poulie et guide-tige ocre boueux (60900, 60902). Réglages : `matieres.js`.
Plancher : `_machines/stm-plancher.js`. Madriers plats et serrés, fentes noires bourrées de boue, deux clous par traverse, bois usé clair par plaques, eau et boue
qui passent d'un madrier à l'autre ; tout est peint par le shader. Brun mouillé, usé clair par plaques (60900, 60902).
Dosages réglés à l'œil d'après les photos ; console et groupe : même état que la foreuse, supposé là où aucune photo ne les montre.
