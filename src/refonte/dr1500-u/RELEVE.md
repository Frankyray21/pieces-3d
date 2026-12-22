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
| Eau, 3/4 po | Refoulement de la KF40, petit orifice du haut de la culasse (p. 10) | Au sol, bouchonné : l'émerillon n'est pas au manuel |
| Aspiration, 3/4 po | Coude du débitmètre (p. 9) | Gros orifice du bas de la culasse (p. 10) ; liaison supposée |
| Câble de commande | Presse-étoupe au dos de la console (photo) | Prise du coffret électrique du groupe (p. 7) |

Tracés au sol : cordes lourdes lâchées sur les pièces par `_tomber-boyaux.mjs`, points dans `_boyaux-poses.js`. À relancer
si une prise, une pièce ou une place bouge.

## Exceptions de l'audit des raccords

- Pièces 2/1 : joints de rive en caoutchouc des trois cadres du groupe, sous les capots (p. 7). Pas des boyaux : bouts fermés.
- Pièces 3/1 : joncs de caoutchouc sur le bord roulé des flancs du waterpack (p. 9). Pas des boyaux : bouts fermés.
- Boyau d'eau : bout libre couché au sol, fermé par un bouchon six-pans ; seul bout « LIBRE » de l'audit.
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
