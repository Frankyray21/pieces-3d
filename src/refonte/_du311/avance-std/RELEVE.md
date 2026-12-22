# avance-std : mât équipé de la version à roues (P028, dessins P028 et P030)

Repère du mât : axe du trou x = z = 0, dessous de la semelle y = 0, X vers l'avant, Z vers la droite de la machine. Mètres.

## Prises de sortie vers la machine (`P028.view.prises`, liste dans `sorties.js`)
Toutes sont des nez mâles JIC déjà dessinés (`raccordA: { adapt: false }`), au collet.
| Nom | JIC | Usage |
|---|---|---|
| `rotation_A`, `rotation_B` | 12 | moteurs de la tête |
| `avance_A`, `avance_B` | 12 | vérin d'avance |
| `piston_air` | 6 | air du piston cannelé (schéma d'air P492, soupape 22) |
| `air` | 24 | air de forage : boyau de 1 1/2 po, 170 po, P020 repère 3 |
| `eau`, `graisse` | 8, 6 | clapets d'injection de P106 (schéma d'air, repères 49 et 50) |
| `stingerD_R1`, `_E1`, `_R2`, `_E2` | 6 | bloc du stinger droit |
| `stingerG_R1`, `_E1`, `_R2`, `_E2` | 6 | stinger gauche, au flanc droit du mât (tubes 1 à 4) |
| `centreur_PA`, `centreur_PB` | 6 | entrées du bloc P092, au bas du mât, entre les deux montants (accès par l'arrière) |
| `cales_1`, `cales_2` | 6 | clapet P074 des cales |
| `carrousel_P`, `carrousel_T`, `carrousel_LS`, `carrousel_drain` | 8, 8, 6, 6 | banc du carrousel, côté mât ; passer par le collier du poteau P136-7 |
| `signal_arret`, `signal_position`, `signal_rotation` | câble | arrêt d'urgence, capteur de position, capteur de rotation |
| `debris` | | sortie des débris du centreur |

## Fichiers
`montage.js` places des 24 feuilles ; `avance.js` la vue P028 ; `pieces.js` repère 20 ; `sorties.js` prises vers la machine ; `reseau.js` liste des
boyaux (`LIENS`), tés et adaptateurs, pose ; `boyaux.data.js` trajets calculés ; `calculer.mjs` refait les trajets (4 à 5 min) après tout
déplacement d'une pièce ; `contacts.mjs` contrôle boyau contre boyau (sort 1 s'il en reste).
Contrôles : `check-models.mjs --eq du311-std --qty P028`, `audit-raccords.mjs --eq du311-std P028`, `contacts.mjs`.

## Boyaux : 52, tous branchés aux deux bouts
Le manuel n'en liste que DEUX sur le mât : P070-17 et P138-3. Les cinquante autres sont SUPPOSÉS : la feuille 2 du schéma hydraulique (avance et
carrousel, P500) est blanche, et P506 à P509 ne montrent que le porteur. Ils suivent les noms d'orifices des feuilles et les schémas des blocs
(P064, P144, P148), puis la version à chenilles pour le reste.
| Circuit | Nombre | Trajet |
|---|---|---|
| rotation de la tête | 4 | boucle 1 et 2 de P104 → tés du moteur gauche → moteur droit |
| vérin d'avance | 5 | boucle 3 et 4 → bloc de P070 ; dérivations → haut (par P058) et bas du vérin |
| air du piston cannelé | 1 | boucle 5 → coude en haut de la tête |
| stingers | 8 | blocs P064 → têtes des vérins (4) ; tubes de P058 → bloc gauche (4) |
| centreurs | 4 | bloc P092 → deux vérins des mors |
| cales | 8 | raccords rapides P096 → clapet P074 → tés → deux vérins |
| barillet | 2 | tranche 3 du distributeur P148 → moteur |
| bras du carrousel | 8 | tranche 1 → bloc P142 → deux vérins de sortie et vérin de rotation |
| pinces du bras | 10 | tranche 2 → cloisons du poteau → clapet de serrage doux → deux pinces, retour au bloc |

Supposé en particulier :
- P142 : CSP et CSR aux vérins de sortie, CLP et CLR au vérin de rotation ; pinces sur la tranche 2, barillet sur la tranche 3 ;
- clapet de serrage doux du bras : « pilote » pris comme alimentation, deux sorties vers les fonds des pinces, retour par la cloison 4 vers T2 ;
- tés des moteurs, des cales et de la sortie B2 : absents des listes, dessinés pour fermer les circuits ;
- places de P074, P076, P092 et P096, que P028 ne montre pas nettement ;
- attaches des faisceaux : courroies P020-7, posées là où deux boyaux au moins filent côte à côte.
Bouchonnés, faute de destination connue : raccords 6 et 7 de la tablette P104 (haut et bas), cloison 5 du poteau du bras.

## Accord avec les dessins
- P028 (az 315) et P030 (az 135) : mât, tête, centreur, stingers et carrousel confondus à 2 ou 3 mm près aux points de cale. Montant 2 du carrousel
  reculé de 6,8 cm d'après ces deux vues ; P100 à 3 cm près ; colliers du montant 2 à d'autres hauteurs ; boyau d'air un peu moins ample qu'au dessin.
- P010 : vue du haut az 225, isométrie vraie, 133,6 px/m : confondus. Vue du bas az 45 : élévation de 31,5° et non 35,3°, sinon tout paraît 4 % trop court.
- Les vues P028, P030 et P010 ne montrent presque aucun petit boyau : leur trajet ne peut pas être vérifié au calque.
