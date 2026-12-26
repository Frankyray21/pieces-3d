# Relevé : DR1500-U, unité 2912

Repère de la base (`dr1500-u/cotes.js`) : trou vers +X, sol à y = 0, tourillons avant à x −0,39. L'ancien modèle avait son
origine 0,94 m plus en arrière (x nouveau = x ancien − 0,94). Sources : trois photos de l'unité (hors dépôt) et le manuel.

Caméra de `vue-ensemble`, retrouvée par moindres carrés (appareil presque de niveau, écarts de quelques pixels) :
`--cam -2.27,1.45,-3.75 --cible -0.9,1.01,-0.05 --fov 62.7`. L'appareil n'est pas de profil : il vise à 20° vers le trou.

| Grandeur | Valeur | Source |
|---|---|---|
| Bascule du mât | 23,2° (± 2°) | calage 21,8°, puis superposition |
| Mât avancé dans les clamps de l'assise | 0,58 m (± 0,1) | calage ; c'est la course du vérin HCL-2548 de la p. 3 |
| Entraxe des tourillons | 1,15 m (1,64 m au modèle de type) | calage et dessous-glissiere : assise et frame plus courts |
| Hauteur des tourillons avant | 0,575 m (0,665 au type) | calage : le mât n'est plus trop haut |
| Table reculée ; tête en arrière sur la table | 0,76 m ; 0,13 m | superposition |
| Kit de poulie | porté 0,22 m au-delà du mât par un gousset, penché de 7°, grande tôle côté −Z | vue-ensemble |
| Vérins de tilt | fût gris, 0,55 m environ entre axes | rétroprojection des deux bouts |
| Pattes | de la chape arrière de l'assise au plancher, x −1,83 | rétroprojection |
| Mandrin | noir, devant le carter | se voit sur vue-ensemble ; le manuel le met derrière |
| Patte à galet « DR » sur le mât, câble, tête de levage | absents du manuel | vue-ensemble et dessous-glissiere |
| Assise | flanc à triangles et « DR », barre à six trous, bagues de bronze | vue-ensemble, dessous-glissiere |
| Treuil | relevé de 0,195 m : fente au niveau du haut des montants, support rouge à y 0,555 | dessous-glissiere ; rétroprojection de vue-ensemble |
| Capot avant du treuil (P014, rep. 14) | cinq rangées de trous en haut, fente oblongue dessous, six vis, bas plein à lèvre rentrée | dessous-glissiere (le manuel perce le dessus et le bas) |
| Carter de flanc du treuil, côté −Z | tôle arrondie autour du support de moteur rouge ; contour rétroprojeté | vue-ensemble, dessous-glissiere (hors manuel) |
| Fond du mât | fermé par une tôle brune | dessous-glissiere |
| Faisceau de la tête | axe rétroprojeté : (−1,97 ; 1,81), (−2,37 ; 1,46), (−2,17 ; 1,12), (−1,85 ; 1,23) dans le plan z ≈ 0,45 ; au modèle, la boucle pend 0,1 à 0,25 m plus bas et s'écarte de côté (z 0,4 à 1,15), pour garder de grands rayons | vue-ensemble ; dessous-glissiere |
| Tas de boyaux | passe par (−2,4 ; −0,2) et (−2,7 à −3,1 ; −1) ; boucle lovée centrée en (−1,8 ; −1,0) | vue-ensemble, rétroprojeté au sol |

Les feuilles P003 à P026 restent celles du manuel ; seule la foreuse montée (P002, P001) porte les différences de l'unité.

## Usure et boyaux (lu sur les photos)
- `patine.js` : peau mince dessinée par programme sur les tôles peintes. Rouge couvrant, un peu terni, poudré de beige sur les
  dessus ; plaque de poulie pâlie ; peinture amincie puis acier par bouts aux arêtes et au tour des trous ; gras près de la tête (vue-ensemble). Frame et treuil presque noirs, gras ;
  poussière sur les dessus et au ras du plancher ; patte rouge écaillée jusqu'au métal (dessous-glissiere). La place exacte de chaque marque est libre.
- Faisceau de la tête : un seul paquet rond de 13 cm environ sous gaine, larges colliers, boucle qui pend sous le mât ; quatre déchirures franches
  montrent les boyaux. L'arc du haut est rétroprojeté ; la remontée et la descente au plancher sont à l'œil.
- Tas au sol : mêmes boyaux qu'avant, serrés et empilés ; quatre portent une gaine (4 à 7 cm de diamètre) sur tout ou partie du trajet ; boue par plaques.
- Plancher : madriers de 11 1/4 po (largeur supposée, 2 × 12), brun-gris, mouillés et luisants par places dans le fil, nappe de boue et
  trois traits de peinture rouge (place-de-travail ; leur place est libre). Réglé par `teindre` dans `place.js`.
- Câble du treuil : fil d'acier de 7 mm, une courbe par portée ; seul le brin qui sort de la fente fait un large S.
- Goulotte : demi-tours des quatre boyaux abaissés de 9 cm, juste au-dessus de la rive de la plaque. Aucune photo ne montre cet endroit.

## Place
Groupe, waterpack et console côté −Z, placés à l'œil sur `place-de-travail` (0,5 m et 15° près). Le groupe du modèle de type
paraît plus long que celui de la photo : cote de la base, non touchée. Couvercle du waterpack rabattu.

## Branchements (supposés, aucun boyau n'a de bout libre)
Les photos montrent les boyaux, pas leurs deux bouts. Chacun va à l'organe existant le plus plausible :

| Boyaux | De | À |
|---|---|---|
| Rotation A et B (1 po), drain (3/4 po) | orifices du moteur de la tête | pompe hydrostatique et retour de drain du groupe (manuel) |
| 1 et 2 | valve du groupe, plaque de la goulotte | vérin de déplacement du mât HCL-2548 ; ils passent sous l'axe arrière de l'assise, là où dessous-glissiere montre un boyau noir |
| 3 et 4 (un bleu) | valve du groupe, plaque de la goulotte | vérin d'avance DR-FE3560H, par la gaine du faisceau |
| 5 et 6 | valve du groupe, plaque carrée du montant arrière (dessous-glissiere) | deux tés, puis les deux vérins de tilt |
| Câble jaune | presse-étoupe du bloc I/O | coffret électrique du groupe |
| Eau | waterpack, pompe KF40 | sortie de côté de la tête d'eau pendue au câble ; sur la photo cette sortie est nue |

La plaque du montant arrière et ses raccords se voient sur dessous-glissiere ; le dessin exact des tés est supposé.

## Supposé
- Itinéraire des boyaux entre z −1,3 m et le groupe (derrière la console) ; ordre des six boyaux de la valve.
- Goulotte côté +Z : gardée du manuel, aucune photo ne la montre de face.
- Dessin exact de la tête d'eau, du gousset et du frame sous l'assise (cachés ou petits sur les photos).
- Moteur du treuil : ni au manuel, ni lisible sur les photos ; non modélisé.
- Non modélisés, car ce ne sont pas des pièces de la machine : marche, garde-corps, cage, support rouge posé au sol, gros
  boyau enrubanné du premier plan de `place-de-travail` (ses deux bouts sont hors champ).

## Raccords
Audit de la vue d'ensemble : 21 boyaux, 42 bouts corrects, aucun défaut. Le câble de commande porte un manchon derrière la
console, là où il prend la suite de l'amorce de P026.

## Ronde 3 (26 décembre 2026)
- Rouge : plus aucune strie étirée le long des pièces ; griffes brèves de tous sens, éclats au bord seulement.
- Bandes d'usure du mât en acier gras et terne : aucune photo ne les montre polies. Mandrin et moteur sans éclats clairs.
- Groupe et waterpack : même patine que la foreuse, boue sèche au ras des planches (place-de-travail). Le waterpack reste celui du
  manuel : la grille, la plaque blanche et la poignée de la photo sont sur le groupe, non sur ce coffre.
- Bout de la gaine : cinquième collier rouillé, et dernier tronçon tourné dans l'axe du tas (supposé, à l'œil).
