# Relevé : centreurs, déflecteur, blocs (DU311)

Géométrie faite à neuf par Claude Opus 5.6 d'après les planches du manuel. Mètres ; X avant, Y haut, Z droite de la machine.

## Origine
Axe du trou (x = z = 0), dessous du corps du centreur (y = 0). TVK : P092, P098, P102, P116, P096, P104, P106, P044, P146 et P036 ont la **même** origine ; ils se posent au même point. P092 contient déjà P044 et P146. Roues : P032, P046, P048 même origine ; P034 est posé à y = −0,03 dans P032. Blocs : centre du bloc. Vérins : voir l'en-tête du builder.

## Places par rapport à l'axe du trou et au pied du mât
| Assemblage | Place | Source, sûreté |
|---|---|---|
| Pied du mât sur le centreur, TVK | dessus des semelles y = −0,062 ; 4 vis 3/4 po à x = −0,513 et −0,691, z = ±0,144 | P092, sûr |
| Pied du mât sur le centreur, roues | y = −0,0125 ; 4 vis 3/4 po à x = −0,283 et −0,461, z = ±0,144 | P032 roues, sûr |
| Pivots | TVK x −0,541, z ±0,292 ; roues x −0,306, z ±0,292 | P092, P032, sûr |
| Trous des stingers (déflecteur P036) | x = −0,638, z = ±0,504, Ø ≈ 0,119 ; dessus de la tôle support y = −0,309 ; bas des jupes y = −0,635 ; lèvre avant x ≈ 0,55, y ≈ −0,10 | P034 TVK, écart ≤ 2 mm au calque |
| P050 | sur la tôle support, centre ≈ (−0,51, −0,309, −0,545) | P034 TVK, bon |
| P052 | sur la tôle support, centre (−0,745, −0,309, −0,385) | P034 TVK ; reculé de 4,5 cm pour dégager les raccords de P050 |
| P126 | arrière bas du mât, centre ≈ (−0,89, 0,06 à 0,12, 0), cartouches vers −X | P032 TVK, profondeur peu sûre |
| P056 | dans le repère du mât : (−0,595 ; 1,087 ; 0,2126), rot [π/2, −π/2, 0], debout contre le flanc droit | P032 TVK repère 14 |
| P092 roues | bas arrière du mât, orifices vers −X | P030 ; cote non relevée |
| P074 roues | bas côté droit du mât, près de la cornière du centreur | P030 ; cote non relevée |
| Cornière basse de P032 roues | y ≈ −0,247 à −0,317 | P032 roues |

## Prises
Bouts de mâles JIC-6 (`p` au bout du cône, `d` vers l'extérieur) : brancher avec `raccordA/raccordB: { adapt: false }`.
- TVK P092 et P098 : `morsDfond`, `morsDtige`, `morsGfond`, `morsGtige`, `calesAvfond`, `calesAvtige`, `calesArfond`, `calesArtige`, `verrouFond`, `verrouTige`, `sortieDebris` ; P092 ajoute `ouvertureDfond`, `ouvertureDtige`, `ouvertureGfond`, `ouvertureGtige`.
- Blocs : P050 `entree`, `sortieA`, `sortieB` ; P052 `valve1`, `valve2`, `cyl1`, `te`, `coude` ; P056 et P074 `cyl1`, `cyl2`, `valve1`, `valve2` ; P126 `CSP1`, `CSP2`, `CSR1`, `CSR2`, `CLP`, `CLR`, `T`, `PA`, `PB` ; P092 roues `R1`, `R2`, `E1`, `E2`, `PA`, `PB`.
- **Orifices nus**, à garder avec adaptateur : P036 `verinDfond`, `verinDtige`, `verinGfond`, `verinGtige` ; P038, P094 et P114 `fond`, `tige`.
- Sortie des débris : TVK (0, −0,205, −0,25) vers −Z ; roues (0, −0,231, 0,239) vers +Z.

## Cotes et leur source
Corps : 0,156 de haut (coupes de P102, 488 px/m). P092 : az 220,4, él 39,3, environ 980 px/m, écart ≤ 3 mm au calque. P036 : éclaté dessiné **dessous en haut**, modèle bâti dans le sens monté. P114, P094, P106 : cotes en pouces des vues d'équerre. Blocs : proportions du dessin, échelle tirée de la visserie.

## Suppositions
- Couleurs non confirmées par photo : vérins de mors et de cales noirs, vérins P094, P038 et P114 rouges, blocs aluminium.
- Déflecteur : languettes et retours des tôles 2 et 5 interprétés. Corps P102 : cavité intérieure du verrou simplifiée.
- P036 montre deux options de montage ; les vis 13, 15 et 20 sont montées selon une seule.
- P034 roues : les repères 6 et 7 désignent la même pièce dans la liste ; modélisés comme deux anneaux.
- Mors et plaque à cales montrés reculés, comme sur P092.

## Mode ensemble
Facettes réduites (qualité 0,3), sans cordons de soudure, bagues ni rondelles cachées. P092, P036, P050, P052, P056 et P126 réunis : 108 862 triangles. Roues, P032, P046, P048, P074 et P092 réunis : environ 55 000.
Boyaux : aucun dans ces feuilles, ils appartiennent aux trousses.
- P092 `{ sansCales: true }` : cales laissées à P044/P146 quand P032 les monte sous leurs propres repères. `jic` léger sans jeu de 3 mm (raccord creux à l’audit).
