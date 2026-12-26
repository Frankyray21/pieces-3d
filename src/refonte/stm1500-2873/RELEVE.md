# STM-1500, unité 2873 : relevé de la refonte (Opus 5.6)

**Pose** : mât horizontal, relevage 600 mm, avance 1 500 mm, treuil avancé de 735 mm (son bâti à 24 mm du tube de fourche arrière), rallonge non montée
(plaque de poulie boulonnée au connecteur), jambes et émerillon absents. Console en (1,0 ; −3,25), dos vers la foreuse ; groupe à la
place du modèle de type, sa porte électrique vers la console (places supposées).

**Sources** : photos 60909, 60910, 60915, 60917, 60918 (machine), 60920 (contrôleur), 60921 et 60923 (porte du groupe) ; manuel FBRA-002.

| Élément | D'après |
|---|---|
| Rouge vif un peu poussiéreux, traîneau noir gras, moteur gris sali, serre-tiges noir, plaque d'extrémité rouge | photos |
| Pied : deux oreilles en haut, sans les tirants du manuel ; plaque éraflée, noircie au bas | 60909, 60917, 60918 |
| Anneau soudé sur le chant du pied, côté hydraulique ; patte percée triangulaire sur l'autre chant | 60918 ; 60909 (cotes et hauteur mesurées à l'œil, à 20 mm près) |
| Faisceau de la tête sous ruban à spires, rotation A et B enrubannées une à une, plaque de raccords au coin avant du support | 60918 ; partage des boyaux supposé |
| Tubes de fourche du traîneau dépassant de 120 mm du patin gauche | 60909, 60915 ; longueur estimée |
| Tige brun rouille, raccord en trois morceaux et boyau gris derrière la broche | 60915, 60917 ; cotes estimées |
| Deux boyaux jaunes Ø 35 au refroidisseur, moutarde sali | 60918, 60915 ; diamètre estimé |
| Inscription blanche des boyaux noirs | 60909, 60918 ; illisible sur les photos : texte type d'un boyau SAE 100R2AT |
| Plancher de larges madriers bruts, 250 mm en moyenne, bruns et mouillés | 60909, 60915 ; largeur estimée d'après le traîneau |
| Gaines textiles des gros boyaux noirs au plancher | 60917, 60918 ; surépaisseur estimée, bouts laissés nus aux raccords |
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
Bloc d'eau à trois voies de la console (UM-020-643P, page 4.3) : sortie du haut → boyau gris derrière la broche ; sortie du bas → embout du haut
du refroidisseur ; té tournant 6602-16-16-16, tourné vers l'extérieur → embout du bas du refroidisseur. Les trois sont supposés : sur 60915 les
deux jaunes filent au ras du sol, ensemble, vers l'arrière, et leur bout est hors champ. SETUP 2, WATER PUMP et MUD MIX : bouchés, sans destination.
Boucle autour du groupe : PRESSION et RETOUR sortent du côté opposé à la console ; ils longent le châssis, serrés, et contournent le bout du moteur.
Tracés calculés d'avance : `traces.js` ; après un changement, `node src/refonte/stm-1500/refaire-traces.mjs --eq stm1500-2873 --tout`.

**Supposé**
- Plaque à trois raccords sur la traverse du groupe : le manuel laisse sortir les boyaux sans la montrer.
- Capot du treuil rabattu (position basse de la page 8.0) : relevé, il toucherait la poutre.
- Les autres boyaux visibles sur 60918 (drain, petits boyaux bleus) ne sont pas posés : départs et arrivées illisibles.
- Boyau d'eau gris : mou étalé en méandre sur le plancher entre la console et le bout de la glissière (allure de 60915 et 60917, chemin supposé).

- Treuil : 60909 et 60915 montrent l'arrière du traîneau vide, et 60918 un tambour sous le support, entre les poteaux. Le treuil du manuel
  (bâti de 813 × 700, tambour Ø 496) ne peut pas y être : ses longerons recouperaient les tubes de fourche (x 197 à 413 mm) et les poteaux
  (x 428 à 540). Il est donc posé à la place libre la plus avancée. Une photo du dessous du support, de près, trancherait.

**Raccords, exceptions** : aucune ; aucun bout libre. Raccords ternis (trois gris mats), ceux de la console et du groupe compris : usure de la console
et du groupe supposée la même. Gaine de la tête : elle retombe sous la glissière et pend en S (60918).

## Patine
Couche de `_machines/patine.js` (volume des plis, pieds, coulures et huile de `_patine/volume.js` ; elle remplace l'usure du site sur les peintures) : foreuse presque neuve, rouge vif : crasse aux plis et aux boulons, traces de gants autour du trou et sur les chants de la plaque de pied, éraflures (60909, 60915, 60917) ; traîneau et treuil noirs gras et humides ; la crasse va au groupe (60921, 60923) : film gras le long des bords, poussière sur les plats, éclats ; laque du groupe sourde, rouge sombre sous une poussière grise. Réglages : `patine.js`.
Plancher : `_machines/stm-plancher.js`. Madriers plats et serrés, fentes noires bourrées de boue, deux clous par traverse, bois usé clair par plaques, eau et boue
qui passent d'un madrier à l'autre ; tout est peint par le shader. Couleur mesurée sur 60909, 60915 et 60917 : brun moyen, noirci par l'eau.
Dosages réglés à l'œil d'après les photos ; console et groupe : même état que la foreuse, supposé là où aucune photo ne les montre.
