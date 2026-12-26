# Air, eau et électricité de la place de travail : relevé

Aucun plan. Sources : P01 et P02 (boyaux au sol), P03 (console 600 V de près), cotes de `data.json`.

| Élément | Cote | Source |
| --- | --- | --- |
| Boyaux 2 po basse / haute pression, tressé, eau 1 po | Ø ext. 72 / 76 / 66 / 38 mm | fiche |
| Tronçons jaunes | 4 m chacun | fiche |
| Tressé 1,5 m, haute pression 4 m, eau 2 × 4 m | longueurs | supposées |
| Raccords à joint sphérique | 112 mm entre bouts de boyau (2 po), échelle 0,6 pour 1 po | formes usuelles, supposées |
| Whip checks | câble Ø 9,6 mm, 0,62 m entre boucles (2 po) ; échelle 0,6 pour l'eau | fiche ; eau supposée |
| Câble 600 V, crochets | Ø 48 mm, 2,10 m, entraxe 1,5 m, flèche 140 mm, plaque 150 mm, tige Ø 16 mm | fiche |
| Console, boîtier inox | 1,30 × 1,75 × 0,65 m ; 0,56 × 1,05 × 0,24 m | fiche (estimées sur la photo) |
| Coude, conduit gris Ø 60 mm, câbles armés Ø 31 mm, transformateur 420 × 465 × 230 mm, rail, patte, ferrures à vis fendue | places relatives | mesurées sur la photo P03 |
| Boîte de défaut, arrêt d'urgence, trépieds 1,10 m, bidons 300 × 400 × 180 mm, banderole 75 mm | fiche | formes usuelles, aucune photo |

Supposé : façade de la console ouverte (la photo ne montre aucune porte rouge) et panneau de fond avancé à 0,28 m ;
charnière continue à gauche de la porte vitrée (la photo montre, à droite, deux ferrures et un œillet à cadenas) ;
arrivée du conduit gris au plancher et des câbles armés sous le transformateur, largeur et bas du transformateur (hors cadre) ;
console posée au bout de la paroi (les deux pattes de fixation supposées sont retirées) ;
couleur du boyau haute pression (noir à bande rouge) ; bouchons et capuchons rouges sur les bouts d'air et d'eau débranchés.
Le conduit gris de la photo est arraché de son écrou ; il est montré posé.

Couleurs relevées sur P01 : boyau d'air jaune et boyau d'eau bleu, teints sur tout le tour, sous une boue de forage grise plus
épaisse où ils traînent. La fiche (`data.json`) dit encore « caoutchouc noir à bande bleue » pour l'eau : libellé à corriger en
« caoutchouc bleu » hors de ce dossier.

Vue d'ensemble (`pose.js`) : comme sur P01, à droite, les boyaux pendent à des crochets de tige ronde pris au treillis, tombent
au pied de la paroi et se suivent au sol jusque devant la console. Longueurs des tronçons gardées (4 m, 1,5 m). Place des deux
crochets, feston du jaune et boucle de l'eau : supposés. Sur leurs propres pages, les boyaux restent étalés au sol.

Décor hors liste (`paroi.js`, avec `../_racks/roc-saute.js`) : roc sauté de 30 cm d'épaisseur, qui a son dos ; deux nappes de
treillis à mailles de 100 mm qui se chevauchent, tendues sur les bosses et écrasées par les plaques d'ancrage de 150 mm ; sol de
boue, flaques et ornières, d'après P01 et P02. Relief et place des plaques libres supposés. Tous les objets muraux posent sur le
plan z = 0, où la roche et le treillis affleurent derrière leurs vis. Rien ne s'efface vu de derrière.

Audit des raccords : une exception voulue. LIBRE, pièce 1 de P03 (et 3/1 de P00), x = 3,90 : bout de l'alimentation 600 V ; le
câble part vers la machine et disparaît sous les déblais au bout de la paroi, son bout reste fermé par un capuchon moulé.
