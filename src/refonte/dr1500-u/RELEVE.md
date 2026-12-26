# Relevé : DR1500-U

Repère de la foreuse : X vers le trou, Y vers le haut, sol à y = 0, axe de forage à z = 0. Le manuel de pièces ne porte
presque aucune cote : l'échelle vient des pièces de cotes connues (roulements, vis, chaînes, moteurs normalisés).
**É** écrite, **M** mesurée sur les vues à l'échelle d'une pièce connue, **S** supposée.

| Élément | Cote retenue | Source |
|---|---|---|
| Chaîne triple de la tête | 46 mailles, pas 1 po, 12 et 24 dents, entraxe 13,86 po | É pour les mailles (p. 12), M pour les dents, entraxe calculé |
| Chaîne du treuil | RS40 de 43 po (86 mailles), 14 et 52 dents, entraxe 12,9 po | É pour 43 po et 14 dents (p. 14), M pour 52 dents, entraxe calculé |
| Corps du mandrin et du serre-tiges | Ø 12,1 po | M (coupes 055A et 055B) |
| Mât MA601 | 3,68 m × 0,456 m, dessus à 1,04 m | M (p. 4 et couverture) |
| Axe de forage | 1,29 m du sol | M (couverture) |
| Traîneau | 2,83 m, patins à z = 0,365 à 0,62 m | M (couverture) |
| Assise, table, plaque de pied, poulie | voir `cotes.js` | M (p. 3 à 6) |
| Visserie, roulements, joints | désignations des listes | É |
| Groupe hydraulique | 2,10 × 1,14 × 1,17 m | S : échelle prise sur le moteur 444TC (p. 7 et 8) |
| Waterpack | 1,00 × 0,72 × 0,99 m | S : échelle prise sur la pompe KF40 (p. 9 et 10) |
| Console | 0,46 m de large, 1,0 m de haut | S : une photo du client |
| Boyaux | 1/2 po (six), 1 po (rotation), 3/4 po (drain et eau), câble Ø 27 mm | S, hors manuel ; prises : voir plus bas |

## Ce que le manuel corrige

- « BLOC I/O MA618 » est un coffret électrique vissé sur la tête (couverture et p. 2), pas un bloc à six raccords
  hydrauliques. Les boyaux arrivent à la plaque perforée de la goulotte de l'assise.
- Pattes d'extension rangées sur les axes de l'assise, passages de fourches dans les patins, bouchons du mandrin vers
  l'arrière, disque à 12 encoches pour compter les tours (repère 24 de la tête).

- Plaque perforée de la goulotte : partie haute du côté extérieur, marche basse et axe rond du côté de l'assise ; quatre
  grands trous, quatre moyens et six petits (p. 3).
- Moteur A6VM160, code d'orifices 52 : brides A et B sur deux côtés opposés, dessus et dessous. Drain du carter du côté +Z,
  en face du bouchon dessiné du côté −Z (p. 11).
- Débitmètre du waterpack : son boyau en C à bout coupé plonge dans le réservoir, il est donc à l'aspiration (p. 9).

## Prises des boyaux de la place de travail

| Boyau | Départ | Arrivée |
|---|---|---|
| Six 1/2 po | Plaque haute du groupe, « côté bulkhead » (p. 8), sorties de la valve M4-12-3 | Six petits trous de la plaque de la goulotte (p. 3) ; ordre supposé |
| Rotation A et B, 1 po | Plaque basse du groupe, pompe hydrostatique | Brides A (dessus) et B (dessous) du moteur de la tête (p. 11) |
| Drain, 3/4 po | Carter du moteur de la tête | Plaque basse du groupe, vers le refroidisseur de drain |
| Eau, 3/4 po | Refoulement de la KF40, petit orifice du haut de la culasse (p. 10) | Grand trou haut extérieur de la plaque de la goulotte (p. 3) ; **supposé** : ni entrée d'eau ni émerillon au manuel |
| Aspiration, 3/4 po | Coude du débitmètre (p. 9) | Gros orifice du bas de la culasse (p. 10) ; liaison supposée |
| Câble de commande | Presse-étoupe au dos de la console (photo) | Prise du coffret électrique du groupe (p. 7) |

Tracés au sol : cordes lourdes lâchées sur les pièces par `_tomber-boyaux.mjs`, points dans `_boyaux-poses.js`. À relancer
si une prise, une pièce ou une place bouge.

Sangles noires des deux faisceaux (descente de la goulotte, descente de la tête) : supposées, demandées pour tenir les boyaux.
Nappe (tour suivant) : une seule trajectoire d'arcs et de droites, rayons de 0,4 m et plus, à plat au sol ; chaque boyau a sa voie
(table `VOIES`) et n'en change qu'une ou deux fois. Mou lové devant le groupe : quatre boyaux y font un tour de plus. Courbure la
plus serrée : 8,5 rayons (rotation A, sous son raccord). Tracé supposé, comme toute la place de travail.

## Ronde 2 (22 décembre 2026), relu sur les pages 1, 2, 7 et 8

- Patins : tôle épaisse creuse, dessus percé Ø 62 mm d'outre en outre (M), rive en biseau, rampe et tranche visibles aux bouts,
  fourreaux de fourches ouverts.
- Montants : un grand gousset effilé côté bout, deux montants étroits et deux tablettes entre eux ; tenons des tablettes dans
  des mortaises du flanc (p. 1). Le montant arrière est l'inverse de l'avant.
- Plaque du fabricant près du treuil, 115 × 80 mm (M, p. 1) : sigle et lignes de texte, texte illisible sur la page.
- Groupe : la tôle du moteur va d'un longeron à l'autre et le cadre du boîtier a sa lisse basse (p. 7). Au dessin, la tôle paraît
  s'arrêter un peu avant le longeron −Z, porté par les traverses : elle le rejoint ici (choix demandé).
- « Zigzag » des panneaux de bout : c'est l'éclair découpé des repères 2 et 9 (p. 8), complet ; un fond noir mat derrière lui
  figure le dedans sombre du groupe. Les trois trous hauts de la plaque des passe-cloisons sont libres au dessin (p. 7).

## Ronde 3 (26 décembre 2026), petits défauts vus de près

- Cordons de soudure : plus clairs et plus brillants que la tôle (sombres et mats, ils se confondaient avec le joint). Ajoutés là où
  deux tôles se touchaient sans rien : plaques de bout du mât, bossage de l'axe du vérin d'avance, caisson de la poulie, pivot à
  fourche, nervures de la plaque d'ancrage. Le manuel dessine les tôles assemblées sans coter les soudures : place et grosseur
  (6 à 9 mm) **supposées**.
- Plaque des passe-cloisons : peinte avec les panneaux du groupe, et vissée. Les deux trous de vis du bas sont au dessin (p. 7) ; les
  deux du haut sont **supposés**. Les trois passages libres restent ouverts sur la feuille P007, comme au dessin ; un bouchon six pans
  les ferme dans la place de travail (**supposé**).
- Boyaux de la place de travail : trois âges de caoutchouc mieux séparés, noir brillant, anthracite, gris terreux (**supposé**).
  Leurs tracés n'ont pas changé.
- L'unité 2912 reprend ces pièces : elle reçoit aussi les cordons et les vis, peints ou zingués comme elle, mais pas les bouchons.

## Finitions (`matieres.js`)

- Le manuel ne donne aucune couleur ni aucun fini de peinture (dessins au trait) : le rouge vient du client. Mât, assise, traîneau,
  tête, groupe et waterpack gardent ce rouge, avec un lustre, un grain et une salissure propres à chacun (**supposé**).
- Treuil X-Spec en noir satiné : gris foncé sur le dessin de son fabricant (p. 14), noir sur la seule DR1500-U photographiée (unité
  2912) ; sa pièce 20 reste rouge, comme là-bas (**supposé** pour la machine neuve).
- Bandes d'usure du mât (repère 2, « PL USURE MÂT », p. 4) en acier poli en long ; axes, tourillons et paliers en acier usiné.
- Seule étiquette du manuel sur la machine : la plaque près du treuil (couverture). Aucun autocollant ajouté sur les feuilles.
- Salissure : calcul au fragment, plus dense vers le sol, dans l'angle patin et flanc et sur les dessus, essuyée aux arêtes ; sans tache.
  Elle ne joue que sur la machine neuve (vue P001), pas sur les feuilles ni sur l'unité 2912.

## Ronde 4 (26 décembre 2026), vue d'ensemble (P001) seulement

Option `fin` des feuilles P002, P004, P007, P008 et P009, passée par P001, et matières de `salete.js` posées par `enrichir`. Les feuilles
du manuel et l'unité 2912 n'en reçoivent rien.

- Groupe : jeu de 8 mm entre panneaux et capots, joint noir au fond ; portes 5 et 12 en caisson, avec les deux charnières et le seul
  loquet que la p. 8 dessine. Largeur du jeu, retours de tôle et forme du loquet **supposés**.
- Coffret électrique : gris moyen, deux portes à poignée verticale (référence du site) ; poignées et charnières **supposées**.
- Grilles : la p. 8 perce directement les panneaux 3 et 4 ; la photo d'un groupe de la même famille montre un treillis sombre dans une
  fenêtre. Ici, tôle perforée grise derrière une fenêtre à bord roulé (cotes **supposées**), trous calculés au fragment.
- Affiche blanche à droite de la grille : place et format d'après la même photo, texte illisible donc suggéré par des traits.
- Waterpack : ourlets, joues du couvercle, charnière et cordons par bouts **supposés**. Marque du volet : la p. 9 montre un petit sigle
  illisible ; il est lu « DR », comme le sigle du fabricant en tête des pages (**supposé**).
- Mât et patins : cordons de 12 à 14 mm par-dessus ceux de 6 à 10 mm. Bande d'usure en acier gras, piste polie au milieu, vis grises.
- Nappe au sol : dix sangles beiges (**supposées**) ; aucun tracé ni raccord n'a bougé.
- Aucune étiquette de danger : ni le manuel ni les photos n'en montrent.

## Exceptions de l'audit des raccords

- Pièces 2/1 : joints de rive en caoutchouc des trois cadres du groupe, sous les capots (p. 7). Pas des boyaux : bouts fermés.
- Pièces 3/1 : joncs de caoutchouc sur le bord roulé des flancs du waterpack (p. 9). Pas des boyaux : bouts fermés.
- Aucun bout libre dans la place de travail : 24 bouts sur 24 bons.
- Boyau en C du débitmètre : bout coupé nu, immergé dans le réservoir, comme au dessin.
- Bouts intérieurs des traversées de cloison (groupe et goulotte) laissés nus : aucun document ne montre le boyautage interne.

## Reste supposé

- Perçages du bout du groupe, prise du coffret, tracé et affectation des boyaux, passage du boyau d'aspiration dans le couvercle
  du réservoir, entrée des petits câbles sous le boîtier de la console.
- Dos et dessous de la console, tablette de la télécommande.
- Position de la valve de dérivation 49 (tête), passage sous le carter de tête pour les oreilles de table.
- Teintes du coffret électrique (gris clair) et du moteur électrique (gris).
- Échangeur 45 de la tête non tracé : ligne rayée en rouge au manuel (retiré). Couvercle P024 montré seul : c'est une variante.
- Moteur HA-028 du waterpack : ses boyaux d'huile ne figurent sur aucun document, ils ne sont pas tracés.
