# Glissières DU311 : relevé

Mètres ; Y haut, X avant (côté mât), Z droite de la machine. `tvk` : chenilles (du311) ; `std` : roues (du311-std).

## Origines et face du mât
- **P168, P170 (deux machines), P180 roues** : milieu de l'arbre de pivot du cadre. Paliers à z = ±0,68, semelle à y = -0,125 (`view.pivot`).
- **Face qui porte la plaque de mât** (plateau de l'actionneur rotatif, normale +X) : prise `chariot` = (0,587 ; 0,6505 ; dz) TVK, (0,644 ; 0,8725 ; dz) roues. `dz` : course latérale du chariot (option).
- **P172 / P174** : axe de rotation, à la face du plateau (x = 0). Carter centré à x = -0,357 ; tubes verticaux ±0,771.
- **P024 / P026, P156 / P160** : axe de l'actionneur, face boulonnée au plateau à x = 0. Poser P024 ou P156 à la prise `chariot`.
  Le **mât coulisse devant la plaque** (+X) : gorges des guides à x ≈ 0,113 (TVK) ; repères dans `view.mat`.
  TVK : oreilles de la plaque en haut (y = 0,862 ; z = ±0,355), pieds des deux vérins vers le bas (`view.piedVerins`).
  Roues : chape de la plaque en bas (y = -0,794), pied du vérin unique vers le haut (`view.piedVerin`).
- **Vérins P176, P178, P028, P158** : X du pied vers la tige, origine à l'œil du pied ; option `ext` (sortie de tige).
- **P182/P184 laser** : axe du faisceau +X ; **P180/P182 lasers** : `ecart` = demi-distance des montants.
- **P200, P202, P204** : centre du bloc (P200 : dessous du bloc). Dos des roues : `pivot.dos` = x -1,42.

## Prises (raccords mâles : `male: true`, brancher avec `adapt: false`)
- P168/P170 : `act_hautD1…act_basG2` (actionneur), `coul_haut|bas_sortie|rentree` (coulissement),
  TVK `bascD|G_A|B`, roues `bascD|G_fond|tige` (P168) et passe-cloisons `pcG1…16`, `pcD1…17` (`av` / `ar`).
- P172/P174 `hautD1…basG2` ; P176 `A`, `B` ; P178 `sortie`, `rentree`, `sortie1`, `rentree1` ; P028, P158 `fond`, `tige` ;
  P024 `fondD|G`, `tigeD|G` ; P156 `fond`, `tige`.
- P200 `V1`, `V2`, `C` ; P202 et P204 selon le marquage du bloc : `A B C1 C2 AC1 BC2 MA MB P… LSAB1 LSAB2 CD`.

## Cotes et sources
- Alésages et courses des désignations : Ø3,25×30 (P178), Ø6×23,13 (P176), Ø3×54 (P028), Ø4×54 (P158) ; longueurs rentrées des feuilles.
- P204 : bloc 7 × 6 × 6 po coté sur la feuille. Entraxe des arbres 28 po.
- Le reste mesuré sur les isométries. Calque de P168 : TVK (az 135) 3 mm aux points d'appui ; roues (az 315) de même, pont P180 compris.
  Le dessin du bas de P168 TVK et U098 ne sont pas isométriques vrais (élévation d'environ 31,4°).

## Suppositions
- Dos de la plaque de mât TVK (nervures) : la feuille ne le montre pas, repris de la version à roues P160.
- Plaques de passe-cloisons des roues : 33 raccords aux quantités de la liste ; la place de chaque grosseur est supposée.
- Vérins de bascule des roues (CX000675) : pas de feuille propre, dessinés d'après P168 et U098 ; intérieur non montré.
- P180 roues : épaisseurs de tôle et dessous supposés.
- P204 : la liste compte plus de cartouches que le dessin (9 : neuf contre une ; 6 et 13 aussi). Le surplus est posé à côté du bloc
  dans la feuille P204 seulement (ni dans P202, ni en vue d'ensemble). DMDA-2 et DMDA-3 n'ont pas de repère.
- P178 roues : le fût n'a pas de repère dans la liste, il est montré sans repère.

## Audit des raccords
Aucun boyau souple dans ces feuilles (`audit-raccords` : 0 boyau, 0 bout) : conduites rigides de vérins avec écrous et coudes. L'audit ne juge donc pas ces conduites. Les boyaux de machine se branchent aux prises.

## Vue d'ensemble (`ensemble: true`)
`allege` (commun.js) : facettes réduites, arêtes vives, rondelles, soudures, joints et intérieurs omis, boulons en prismes.
