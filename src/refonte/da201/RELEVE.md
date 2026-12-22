# DA201 – relevé des cotes

Repère : +X vers l'avant (grue), +Y en haut, +Z à droite ; x = 0 au milieu des chenilles, sol à y = 0. En mètres.
Le manuel n'offre qu'une nomenclature, sans dessin : les formes viennent des photos de la machine.

**Écrite** = donnée publiée ; **mesurée** = prise sur photo, perspective corrigée (à ± 3 à 5 %) ; **supposée** = à confirmer.

| Élément | Cote | Source |
|---|---|---|
| Grue Hiab T-CLX 018, deux rallonges | 995 kg à 1,2 m ; 920 à 2,0 m ; 610 à 3,0 m | écrite (hiab.com, fiche danoise sawo.dk) |
| Tiges | 16 de 3 1/2 po × 5 pi, 8 par côté | écrite (demande du client) |
| Fixations | diamètres et longueurs des désignations | écrite (nomenclature) |
| Course de la flèche | vérin de 60 po | écrite (nomenclature) |
| Chenille | longueur 2,12 ; hauteur 0,62 ; 36 patins au pas de 125,5 mm | mesurée |
| Largeur de patin, voie | 0,30 ; ± 0,56 | mesurée (vue de face et arrière) |
| Plateau | dessus à 0,72 ; x −1,67 à 1,19 ; demi-largeur 0,75 | mesurée |
| Cassette | x −0,25 à 1,43 ; demi-largeur 0,74 ; y 0,765 à 1,387 | mesurée |
| Module moteur | x −1,20 à −0,40 ; dessus à 1,57 | mesurée |
| Caisson du refroidisseur | x −1,73 à −0,87 ; z 0,10 à 0,74 ; dessus à 1,54 | mesurée |
| Axe du bras | y 1,93 ; tourné de 22° vers la droite | mesurée |
| Pivot de la grue ; tôle avant | x 1,70 ; x 2,00 | mesurée |
| Intérieurs (moteur, pompe, distributeurs, réservoirs), dessous du châssis | gabarits | supposée |
| Pied du pupitre (P09), hauteur 0,80 | — | supposée (seul le pupitre est photographié) |
| Position des raccords cachés, tracé des boyaux sous le plateau et dans le module | — | supposée |

Lecture des photos contre la nomenclature :
- la « flèche » (P13) est une poutre télescopique horizontale sous le plateau ; la grue est posée à son bout ;
- P11 est la cassette amovible, tenue par huit guides boulonnés au plateau (P01, 23 et 24) ;
- le pupitre de translation a sept leviers : six sections du distributeur et l'accélérateur (P04, 9).

Écarts voulus : tout en rouge Machines Roger (la machine photographiée est surtout orangée) ; pas de logo de
l'entrepreneur ; numéro d'unité omis ; extincteur et bonbonnes des photos omis (hors nomenclature) ;
pupitre montré sur P09 seulement ; baie remplie de tiges.
Les batteries, sans repère à la nomenclature, sont montrées sans étiquette derrière leur porte.

## Ronde 2 (matières et finitions, `matieres.js`)

- **Vérifié sur photo** : creux des patins remplis de boue pâle, arêtes polies, cadre sombre sous un voile de boue, rouille en
  points ; gros manchon de l'ombilical et trois descentes du bras en gaine spiralée ; douilles serties lisses et zinc terni ;
  rosace sombre avec ventilateur et trois pastilles ; niche du poste avec jauge et interrupteur à manette rouge.
- **Supposé** : cotes de la niche et de l'interrupteur (absent de la nomenclature), longueur de la lèvre des patins, pas moyen des
  gaines (72 et 85 mm), place exacte des dépôts. Saleté volontairement plus légère que sur les photos (machine neuve).
- **Document contre photo** : le dessus rouge du panneau d'alimentation est le couvercle de la vue d'ensemble (P28, 43,
  « COVER, MAIN POWER PANEL ») ; un bord orangé se voit au-dessus de l'armoire inox. Il reste rouge.
- **Outil « Circuits »** : seuls les lots nommés par la liste P25 sont étiquetés, 34 (fonctions lues sur la plaque des leviers,
  ordre des sections supposé) et 36 (ombilical). Module, chenilles et stabilisateurs : tracés supposés, sans étiquette.

### Tour 2

- **Vérifié sur photo** : boue séchée en épaisseur sur le dos du capot, le longeron et les patins du bas ; moyeu de réducteur moulé
  gris clair avec son inscription en cercle ; galets gris sous le longeron ; marchepied en dents de scie ; gaine en bande épaisse à
  joint creux, bouts coupés net ; pince encrassée de graisse ; grilles perforées bordées de métal plein ; passages de fourches à lèvre.
- **Supposé** : relief exact de la boue (tiré d'un bruit fixe), pas irrégulier des gaines (± 17 %), épaisseur des flasques de la pince
  (17,5 mm), diamètre des lèvres roulées (13 à 17 mm), boucle à cliquet de la sangle, balancement de chaque boyau de la boucle du bras.

### Tour 3

- Les plaques à bord franc du tour 2 sont retirées : voiles continus, sans seuil. Dépôt au bas des tôles et dans les angles, filet de
  crasse et coulures fines sous les rebords, arêtes de la cassette à peine frottées. **Écart voulu** : bien plus propre que les
  photos (machine presque neuve, demande du client).
- Gaines noires unies, poussière grise plus claire dessus. Longeron noir, capot voilé, chaîne brunie, patins gris polis aux arêtes,
  moyeu clair ; la boue en relief garde sa forme, son bord mince prend la teinte du capot.
- Pince : graisse sombre autour des trois axes de la mâchoire seulement.
- **Supposé** : ganse, barre et crochet plat au bout de la sangle (la nomenclature ne donne que la sangle) ; cordons des bouchons
  (noirs, 7 mm ; ce ne sont pas des boyaux, l'audit ne les compte pas) ; intensité de tous les dépôts.

## Circuit hydraulique (`circuit.js`)

Le manuel ne donne que la nomenclature du schéma (P25), sans plan de tuyauterie. Chaque ligne va d'un orifice à l'autre ;
« photo » = arrivées visibles, « supposé » = à confirmer sur la machine.

| Lignes | Trajet | Source |
|---|---|---|
| Bras (34), 16 boyaux de 3/8 po | sept sections du distributeur Hiab → couronne, levage, rallonges, rotateur, poignets, pince | photo pour les arrivées ; ordre des sections lu sur la plaque, côtés A et B supposés |
| Ombilical (36) : pression, retour, ligne pilote | distributeur Hiab → coupleurs de la cloison, enroulé sur les deux crochets du flanc gauche | photo ; nombre de tours et cloison inclinée supposés |
| Module : aspiration, pression, retours, accumulateur | réservoir → pompe → filtre → collecteur → coupleurs et distributeur du poste ; retour par le refroidisseur | supposé |
| Chenilles et stabilisateurs, 12 boyaux | six sections du distributeur du poste → moteurs et têtes des vérins | photo aux stabilisateurs (deux boyaux à l'horizontale vers le dessous du plateau) ; suite et affectation des sections supposées |
| Vérin de la flèche (P13) | non tracé | rien au manuel ni sur les photos ne dit qui l'alimente |

Écarts avec les photos : la gaine des rallonges passe à gauche de celle de la pince (à droite sur la machine) ; les
orifices du moteur de couronne sont tournés vers la droite pour dégager la vis sans fin ; le rebord incliné de droite de la
tôle avant est raccourci là où passe la grande boucle.
Sur les planches seules (P05, P25, P28), les blocs gris clair sont des gabarits d'organes d'autres planches : ils montrent où
arrive chaque boyau et disparaissent de la vue d'ensemble. Audit des raccords : aucune exception.
