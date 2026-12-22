# STM-1500, unité 2873 : relevé de la refonte (Opus 5.6)

**Pose** : mât horizontal, relevage 600 mm, avance 1 500 mm, treuil glissé de 1 000 mm sous le support, rallonge non montée
(plaque de poulie boulonnée au connecteur), jambes et émerillon absents. Console en (1,0 ; −3,25), dos vers la foreuse ; groupe à la
place du modèle de type, sa porte électrique vers la console (places supposées).

**Sources** : photos 60909, 60910, 60915, 60917, 60918 (machine), 60920 (contrôleur), 60921 et 60923 (porte du groupe) ; manuel FBRA-002.

| Élément | D'après |
|---|---|
| Rouge vif un peu poussiéreux, traîneau noir gras, moteur gris sali, serre-tiges noir, plaque d'extrémité rouge | photos |
| Pied : deux oreilles en haut, sans les tirants du manuel | 60909, 60917, 60918 |
| Faisceau de la tête sous ruban spiralé, plaque de raccords au coin avant du support | 60918 ; partage des boyaux supposé |
| Tige brun rouille, raccord en trois morceaux et boyau gris derrière la broche | 60915, 60917 ; cotes estimées |
| Deux boyaux jaunes Ø 35 au refroidisseur | 60918 ; diamètre estimé |
| Contrôleur CONSOLE SYSTEM 0,32 × 0,40 m | 60920 ; cotes d'après les manomètres |
| Porte en métal déployé, fenêtre en marche d'escalier à rebord, panneau, sectionneur 600 V | 60921, 60923 |
| Fente du bas 46 × 136 mm et pine Ø 32 à 60° | demandé ; angle et longueur estimés |

## Boyaux : branchements (schéma hydraulique, page 4.14)
| Ligne | Trajet | Coupleur de la console |
|---|---|---|
| Rotation A et B | console → plaque du support → moteur de la tête | ROTATION A, B |
| Avance A et B | console → vérin d'avance | AVANCE A, B |
| Treuil, bascule, relevage | console → sélecteur 26A → treuil, ou robinets 27C et 27D → sélecteur 26B → vérins | WIRE LINE et INCL. A (supposé) |
| Mandrin | console → plaque du support → mandrin | INCL. B (supposé) |
| Serre-tiges | console → dessus du corps du serre-tiges | SETUP 1 (supposé) ; orifice et boyau absents du manuel |
| Groupe | pression 16, pression 12, retour 20, drain → console | comme le modèle de type |

Le schéma donne des couleurs, pas les étiquettes de la console : les coupleurs marqués « supposé » sont un choix. Chemins au sol : supposés.
Coupleur EAU → boyau gris derrière la broche (supposé). SETUP 2, WATER PUMP et MUD MIX : bouchés, sans destination.
Tracés calculés d'avance : `traces.js` ; après un changement, `node src/refonte/stm-1500/refaire-traces.mjs --eq stm1500-2873 --tout`.

**Supposé**
- Plaque à trois raccords sur la traverse du groupe : le manuel laisse sortir les boyaux sans la montrer.
- Capot du treuil rabattu (position basse de la page 8.0) : relevé, il toucherait la poutre.
- Les autres boyaux visibles sur 60918 (drain, petits boyaux bleus) ne sont pas posés : départs et arrivées illisibles.

**Raccords, exceptions** : les deux boyaux jaunes finissent au sol sur un bouchon (autre bout hors champ).
