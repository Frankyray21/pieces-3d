# Train de forage ITH : relevé

Repère : pièces debout, Y vers le haut, sol à y = 0. Dessinées en mm le long de X (= hauteur), mises debout par `piece()`.

| Pièce | Cote | Source |
|---|---|---|
| Tiges | Ø 88,9 et 139,7 ; 1219 / 1524 / 1829 mm d'épaulement à épaulement ; méplats à 76,2 et 114,3 mm | fiche (data.json), F11 |
| Entailles du haut | deux étages de méplats opposés séparés par un nerf ; 3 1/2 po : 44 + 12 + 44 = 100 mm ; 5 1/2 po : 58 + 14 + 58 = 130 mm | F11 (deux entailles étagées visibles), longueur totale de la fiche |
| Entaille du bas | un seul étage, 58 et 72 mm, à 70 et 84 mm du bout ; une seule entaille : vérifié sur F11 | hauteur mesurée sur F11 (environ 0,6 Ø), à 20 % près : le bas des tiges est vu de haut et petit |
| Soudure par friction, bord de peinture | à 158 et 190 mm, 176 et 212 mm du bout | mesuré sur F11, à 15 % près |
| Filets REG | 2 3/8 : Ø 68,3, 76,2 mm, 5 filets/po ; 3 1/2 : Ø 95,3, 95,3 mm, 4 filets/po ; cône 1/6, hélice à droite | fiche |
| Marteaux | Ø 82 / 100 / 142 ; 847 / 943 / 1123 mm à l'épaulement | fiche, docs Unreal |
| Raccord de tête du marteau | joint à 0,92 Ø sous l'épaulement, méplats de 0,46 Ø de haut | mesuré sur F02 |
| Driver subs | 119 / 145 / 206 mm dont 78 / 95 / 135 visibles ; 8, 8 et 12 cannelures ; Ø 79 / 97 / 139 | fiche, docs ; Ø du filet = 0,89 Ø mesuré sur F08 ; pas de 5, 6 et 8 mm d'après F08 |
| Queue du bit | Ø 57 / 69 / 98 × 158 / 188 / 265 ; cannelures sur 0,55 de la longueur, cou, collet | fiche ; proportions mesurées sur F04 |
| Tête du bit | 89 à 157 mm ; 2, 4, 8 ou 12 rainures de la fiche, plus les encoches entre boutons de calibre vues sur F08 et F09 | fiche, F08, F09 |
| Boutons | Ø de la fiche ; 8 de calibre (3 5/8 à 6 1/2), 16 (8 po), 24 (10 po), inclinés à 35° | nombre et disposition supposés |
| Canaux et trous de soufflage | 2 (petits bits) ou 4 | supposés |
| Casse-bits | octogone 204 / 217 / 255 / 306 × 95, poche de 72, fût Ø 139,7 × 170, quatre ergots ; coins, bord et fond fondus et bosselés (± 1,2 mm) | fiche ; méplats du fût et aspect fondu d'après F03 ; les ergots, cités par la fiche, ne se voient pas sur F03 |
| Saver subs | six pans de 110 et 130 à coins cassés, épaulement tourné, filet mâle presque cylindrique à 22 filets fins, entrée d'alésage conique ; hauteurs 110 et 130 | forme et proportions mesurées sur F18 du manuel de la Cubex 5200 (n° 2216208) ; échelle supposée (cote des six pans de la fiche). Le filet API conique (1/6) est le bout femelle : F18 ne montre PAS de filet API au bout mâle. Les .glb Unreal gardent l'ancienne forme (287 et 306 mm) |
| Collet de la queue et anneaux | collet de 8 / 9 / 17 mm, anneaux de 13 / 15 / 22 mm juste dessous, 18 à 20 mm au-dessus du chuck | place vérifiée sur F08 (étapes 7 et 8) ; hauteurs ajustées pour garder la longueur de queue de la fiche |
| Chariot | 560 × 1166 × 427, montants Ø 25,4 à 330 d'entraxe, pied 300 × 210, roues Ø 254 | fiche ; hauteurs des traverses mesurées sur F02 |
| Chaîne | maillons de fil de 6 mm, pas de 18,5 mm | fiche ; pas supposé |

Saleté : `salete.js`, réglage « neuve » du site (ni pastilles de rouille ni éclats) plus des films continus : teinte inégale, crasse
en long, rouille, éraflures, restes de peinture. Chaque pièce a sa graine, tirée de sa clé : aucun motif ne se répète d'une tige à
l'autre. Rouille plus forte sur les bits du marteau de 6 po (F04) que sur les petits (F08). L'appel du site sur P01 ne double rien.
Non modélisés, car hors de la liste de pièces : protecteurs de filets jaunes (F11), pièces internes des marteaux.
