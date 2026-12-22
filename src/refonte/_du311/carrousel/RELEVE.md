# Carrousel de 6 pi (version à roues) : relevé

Sources : feuilles P088, P090, P108 à P116, P118, P120, P122 à P152 du manuel. Élévation de P108 : 300 px/m ; plan de P118 : 349 px/m ;
coupe de P122 : 3,19 px/mm ; boîte P150 : 0,79 mm/px. Contrôle au calque (P108, az 90, el 0) : plaques, brides, colliers, pinces et vérins
à moins d'un centimètre. Profondeurs (Z) du cadre lues sur les deux isométries de P136 : ± 3 cm.

| Feuille | Origine (sens monté : X avant, Y haut, Z vers le mât) |
|---|---|
| P108, P136, P114, P116, P090 | axe du barillet, dessous de la plaque du bas |
| P112 | centre de la face sensible, corps vers −Y |
| P122 | œil de fond, tige vers +X, orifices −Z ; `sortie`, `bouchons: false` |
| P126 | axe de l'arbre du bras, mi-hauteur du moyeu |
| P128, P130, P132 | axe du moyeu côté barillet, mi-hauteur ; X le long du bras |
| P088 | seule : cadre de la feuille ; dans la machine (ou `monte: true`) : origine de P108 |
| P140 | centre des quatre vis du support de P136, dessous de l'étrier |
| P142, P144 | milieu du bloc en Z, face des orifices X = 0, dessous Y = 0 |
| P146, P148 | face arrière X = 0, mi-hauteur, entrée en bas |
| P150 | centre du dos, Z vers la porte ; seule : porte ouverte ; `monte: true` : fermée |

## Places
- P108 dans le repère du mât : (−0,144 ; 0,357 ; −0,740), sans rotation. Face d'appui à z local +0,390 (plan des appuis de mat-std).
- P140 dans P108 : (−0,338 ; 2,100 ; 0,067), donc (−0,482 ; 2,457 ; −0,673) dans le mât. P090 dans P108 : sans décalage.
- Si P088 est posé dans la machine, passer `mors: false` à P108 pour ne pas doubler les mors.

## Prises
Tout est un nez JIC déjà dessiné (`raccordA: { adapt: false }`), sauf moteurA et moteurB, orifices nus.
- P108 : moteurA, moteurB ; sortieH et sortieB (vérins P124), rotation (P122), pinceH et pinceB : chacun `_fond` et `_tige` ;
  cloisonH1 à H5 et B1 à B5 (plateau de P126) ; serrage1, serrage2, retour, pilote (clapet de serrage doux, noms supposés) ; capteur.
- P140 : `D_` + P, T (JIC-8), LS, A1 à B3 (JIC-6) ; `M_` + CSR1, CSR2, CSP1, CSP2, CLR, CLP, PA, PB, T1, T2 (JIC-6).

## Hydraulique
Aucun boyau n'est listé sur ces feuilles, et la feuille du schéma qui montrerait l'avance et le carrousel (P500) est blanche dans le manuel :
rien n'a été branché. Ce que disent P144 et P148 : tranche 1 = bras, 2 = pinces, 3 = rotation du barillet (vers moteurA et moteurB) ;
sur le bloc, PA et PB = alimentation, CSR1, CSR2 et CSP = vérins des bras, CLP et CLR = pinces, T = retour.

## Supposé
Phase des étoiles et des brides ; forme des plaques d'usure et des pinces (repère 13, sans feuille propre) ; place des colliers P108-3 et -5 ;
place des trois raccords en Y, des contacts et bouchons de P150 (listés, non dessinés) ; intérieur du vérin P122.
- Montage dans P028 : place confirmée au calque sur P028, P030 et P010. Montant 2 du cadre et ses platines à z = −0,268 (6,8 cm plus en arrière qu'au premier relevé). Les jours du capot et de l'étrier de P140 restent percés en vue d'ensemble.
