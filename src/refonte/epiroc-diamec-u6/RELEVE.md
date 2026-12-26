# Relevé : Epiroc Diamec Smart 6 (U6) avec manipulateur RHS

Repère : X le long du forage, le trou vers −X ; Y vers le haut ; Z vers la gauche de la machine (côté du manipulateur).
« s » : distance le long de la glissière depuis son flasque avant.

| Cote | Valeur | Source |
| --- | --- | --- |
| Patin, longueur | 2 700 mm | écrite (P07, C) |
| Hauteur de l'axe, glissière à plat | 1 422 mm | mesure du client (data.json) |
| Groupe PU6E | 1 845 × 790 × 1 250 mm | écrite (P14) |
| Tubes de rallonge, étais | Ø 50 mm | écrite (P15 / data.json) |
| Tige N | Ø 70 mm × 3 m | data.json |
| Patin du modèle avec RHS : largeur 1 200 mm, lisses de 180 mm, traverses de 235 mm | | mesurée, P13 vue de dessus, à l'échelle du patin (2,38 mm/px) |
| Capot des vannes 890 × 400 × 580 mm, dessous à 196 mm | | mesurée, P07 et P13 |
| Bras du positionneur, entre axes | 1 190 à 1 220 mm | mesurée, P07 et P10 |
| Axe du forage au-dessus de l'axe de bascule | 524 mm | mesurée, P07 |
| Glissière | 2 830 mm × 360 mm | mesurée, P07 et P13 |
| Rotation : mandrin 240, boîte 300, moteur 320 mm | | mesurée, P13 |
| RHS : poutrelle 2 860 mm à 490 mm de l'axe ; axe du bras à 720 mm ; tubes à 270 et 470 mm ; préhenseurs à s = 1,99 et 2,39 m ; support de tige à s = 3,86 m | | mesurée, P13 |
| RHS : hauteurs (tubes au niveau de l'axe, barre −80 mm, pivot −370 mm, poutrelle −500 mm) | | mesurée, P01 (vue oblique) |
| Pupitre, commande à deux mains, pédale | | supposée (figures P05, P06 sans cote) |
| Guide-flexibles gris au bout du bac de la chaîne : 0,41 m, fentes par paires, bord arrière roulé vers le bas | | mesurée, P02, P07 et P10 |
| Platine à six raccords sur le fourreau du manipulateur ; pression et retour à l'avant du coffret de valves | | mesurée, P03 |
| Place du groupe et des deux pupitres autour du patin (groupe à 2,02 m derrière le pont, pour que le faisceau porte au sol sans pli) | | supposée (zones de la figure 4.1.1) |

## Matières et couleurs

| Élément | Choix | État |
| --- | --- | --- |
| Vérins de relevage et de bascule : fûts jaunes | P01 (relevage jaune) | vérifié ; bascule : supposé pareil |
| Commande à deux mains : bac et boîtier jaunes, capots et pied gris | P06 | vérifié sur la figure ; data.json signalait un boîtier noir sur la machine du client |
| Bout avant du pivot du bras : manchon jaune lisse à fond plat, Ø 131 × 92 mm (les ailettes sombres d'avant étaient une mauvaise lecture du disque noir de P03) | P13 (vue 3D et vue de dessus), P01 | vérifié, mesuré sur la vue de dessus ; P03 n'en montre que le fond, dessiné en noir |
| Tôle extérieure du chariot : grande fenêtre et douze vis en cercle | P01 | vérifié ; place le long du chariot supposée (en P01 elle est derrière la place du commutateur, qui la cacherait) |
| Berceau du support de tige (F) : demi-lune grise qui coiffe la tige par-dessus, rebords, lèvre côté libre, joue à trois vis | P03, P13 | vérifié (P13 vue de dessus : il cache la tige) ; rayon calé sur la tige N |
| Poutrelle du RHS : âme extérieure fendue presque jusqu'aux bouts, ferrure en H à chaque bout ; dans la fente, le vérin de translation : tige claire à l'avant, fût jaune ensuite | P11 (tige et fût bien visibles), P01, P03 | vérifié (corrige « vérin non visible ») ; places mesurées sur P11, à ± 5 cm ; largeur de fente et diamètres supposés |
| Manchon du bout avant du bras : bord chanfreiné, couvercle à joint, sans vis | P01, P11, P13 (aucune vis visible) | forme vérifiée ; chanfrein et joint supposés |
| Préhenseurs : brides jumelles vers la tige, entretoise sur le vérin, platine de renfort, galet gris à moyeu, bielle grise et sa chape | P03, P11, P13 | présence vérifiée ; cotes supposées |
| Plaques du RHS : levage et écrasement sur la console et la poutrelle ; « MAX 100 kg » sous la console, car P11 la vise d'un trait pointillé (face cachée) | P11 | vérifié ; grandeur supposée |
| Ressort de la poulie supérieure : de la queue du bras à une patte de la traverse | P02 | vérifié ; cotes supposées |
| Écran du pupitre : dalle allumée ; bandeau, colonne d'icônes, trois cadrans, barres et touches (`ecran.js`) | P05 (dalle à la bonne place, contenu illisible) | dalle vérifiée ; affichage suggéré, sans mesure ni texte tirés du manuel |
| Dedans des tubes du patin : noir, vu par les perçages | P01, P13 (perçages) | supposé (on ne voit pas au travers sur les figures) |
| Graisse : mince anneau noir où les tubes entrent dans leurs colliers (`suint`) ; cordon de la poutre contre son flasque | | supposé |
| Cordons du patin : autour des bouts de traverse et de la tôle du pont tournant | formes de P01 | supposé |
| Pompes A et B : corps à pans, bride carrée, coude d'aspiration, bride à quatre vis ; réservoir au-dessus | P14 | vérifié ; grandeur mesurée au large de l'ouverture |
| Pédale | manuel RHS 7.3 (texte) et photo du client (data.json) | gardée ; absente des 16 pages publiées |
| Grilles de protection (P02, P07, P09, P12) | demande du client notée dans data.json | volontairement non modélisées |
| Trois jaunes : tôle pliée lustrée ; pièce moulée mate et grenue (boîte, mandrin, porte-tige, plateau, bossages, tête du bras) ; pièce tournée satinée (fourreau, brides, manchon, fûts) | | supposé (nature des pièces lue sur les formes) |
| Vis : petites brunies (P01, P03 les montrent sombres), grosses zinguées | | supposé |
| Saleté : voile continu sous 0,5 m, gris sur l'anthracite, film égal sur les dessus essuyé aux arêtes, dépôts nets au pied des tôles, des joints, des rails et des cordons (`depot`), coulures sous les loquets et les joints du groupe (`coulure`), éraflures ; crasse au pied des vis | | supposé : machine neuve un peu sale |

## Boyaux et câbles

Chaque boyau est d'un seul tenant d'un raccord à l'autre, même sous gaine ou dans la chaîne (`boyaux.js`) ; il marche dans
les deux poses (à plat, au travail). Les documents montrent les raccords et la chaîne, pas les boyaux ; la liste (data.json)
donne les faisceaux et leurs bouts. Tracés, diamètres et rang des prises sur la plaque du capot sont **supposés**.

| Faisceau | Départ → arrivée | Document |
| --- | --- | --- |
| Gaine jaune : P1, T (1 po), LS (1/4), eau (1/2), câble | cloison du groupe → plaque arrière du capot | liste P01 repère 6, cloison P14 |
| Gaine noire, guide, chaîne : A et B (3/4), drain, cylindrée, mandrin | capot → moteur de rotation, mandrin | liste P02 repère 15 ; P02, P07, P10, P13 |
| Même gaine, puis le long de la poutre : un boyau de 3/8 | capot → porte-tige (ouverture hydraulique, fermeture au gaz) | liste P02 repère 15 |
| Deux boyaux de 1/2 sous la poutre | capot → fond du vérin d'avance | P07 (orifices au flasque arrière) |
| Deux boyaux de 1/2 | capot → moteur du palan | liste P02 repère 15 |
| Trois paires de 3/8 | flanc du capot → bloc de retenue de chaque vérin (tube rigide vers le fond) | P07, vues de côté et de face |
| RHP1, RHT1 (1/2) et câble, bridés sur la tôle du patin | capot → support sous le chariot du manipulateur | liste P02 repère 17, P01 |
| Pression, retour, trois câbles | support et commutateur → coffret de valves | P03 |
| Six flexibles de 1/4, puis six tubes rigides | coffret → platine du fourreau → préhenseurs, vérin de translation | liste P03 repère J, P03, P13 |
| Deux flexibles de 1/4 sur le rail de l'entretoise | coffret → pince à cordon | liste P03 repère J |
| Deux flexibles de 1/4 en boucle pendante | dessous du coffret → actionneur de pivotement | liste P03 repère J |
| Câbles | pupitre → capot ; pédale → commande à deux mains → support du manipulateur | P05, P06 |
| Dans le groupe : trois flexibles | pompe principale → P1 ; T et pompe de service → bloc du filtre | supposé, P14 |

Bouchonnés, faute d'usage connu ici : WD, CI, CO et la seconde prise d'eau (cloison), un presse-étoupe du commutateur, un du
pupitre. À confirmer sur photo : la liste (P02 repère 15) fait passer la gaine noire « le long du bras » jusqu'au berceau ; ici
elle va du capot au guide gris de P02, P07 et P10, à côté du bras. Le câble de la commande à deux mains finit à la boîte
grise du support, reliée au commutateur par deux câbles.

Outil Circuits : étiquetés P1, T, LS, eau (cloison) ; RHP1, RHT1 (manuel RHS, section 9) ; et, par organe seulement, rotation,
vérin d'avance, porte-tige, palan, positionneur (sens A/B et rang supposés). Non étiquetés, faute de repère au manuel : drain,
cylindrée, mandrin, flexibles du bloc de valves vers les préhenseurs, la pince et le pivot, flexibles intérieurs du groupe.

Le faisceau tombe du capot au plancher, y fait sa réserve en épingle, à plat, et revient au groupe (longueur et dessin de la réserve supposés) ; la gaine
jaune couvre la partie posée, jusque devant la cloison. RHP1, RHT1 et leur câble
font le tour du pont tournant sur la tôle, sous trois brides (supposé).

Exception de l'audit des raccords : P06 seule, un bout « LIBRE » : fiche du câble principal posée au sol (dans P01, le câble
continue jusqu'au manipulateur).

Chaîne : bout mobile à 200 mm derrière l'avant du mandrin (et non 60) : sans cela, chariot avancé, le brin du haut repartait en
arrière et la chaîne se repliait sur elle-même.

Écarts entre documents : à l'échelle du patin, la longueur hors tout de la figure 9.1 donne 4,3 m et non 3,8 m (tubes
télescopiques, figure commune aux deux châssis). Le patin de P02/P07 (bouts en tube rond, 0,9 m) n'est pas celui de la
machine avec manipulateur (P01/P13 : deux traverses en tube, 1,2 m) : c'est ce dernier qui est modélisé. Glissière à
1 422 mm : le bras descend à 29° (42° sur P07) ; le palan est rapproché d'environ 0,1 m du bras pour rester dessous.
