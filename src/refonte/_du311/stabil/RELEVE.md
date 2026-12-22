# Stabilisateurs et graissage : relevé

Repère : X vers l'avant, Y vers le haut, Z vers la droite. Mètres.

| Feuille | Origine | Prises (`view.prises`) |
|---|---|---|
| TVK P332 | axe du tube, sol (bas des crampons, `course` 0,39 par défaut, 0 à 0,395) ; jambe droite, face d'appui z = −0,073 ; à gauche : même pièce, `rot.y = π` | E (sortie, haut), R (rentrée, bas), fixation |
| TVK P318 | axe du seau, dessous du support ; support fixé par sa face +X (x = 0,163), dévidoir par la face +Z de sa tôle (z = 0,096) | air, graisse, devidoir : bouts mâles JIC n° 6, `raccord({ adapt: false })` |
| TVK P320 | centre de la face d'appui du socle (normale +X) ; axe du tambour à x = 0,263 ; entrée du moyeu côté +Z | entree, bout |
| roues P324, P316 | axe du tube, bas des crampons JAMBE RENTRÉE ; face d'appui z = −0,073 (P324, droite), +0,073 (P316, gauche) ; `course` 0 à 0,41 descend le pied sous y = 0 ; `orient` tourne le bloc | R, E, capteur, fixation |
| roues P194 | milieu des deux jambes, bas des crampons rentrés ; `ecart` = demi-distance des axes (0,90) | R/E droit et gauche (bouts mâles JIC, `adapt: false`), projecteur, fixation |
| roues P320 | axe, dessous du bloc | R, E |
| roues P322 | comme P324 | aucune |
| roues P196 | centre de la face d'appui de la rampe (normale +X), face arrière du montant droit du cadre | L1 à L10, fixation |
| roues P410 | centre de la face d'appui de la cale (normale −Z) ; place : `POSE410` = −0,28 ; 0,98 ; 0,75 | L1 à L8, fixation |

P196 et P410 acceptent `bouts: { L1: { p, d, v } }` (repère de la rampe) : p, d = orifice réel de la pièce graissée, v = sens
de sortie du boyau. Les œils translucides (pièces en pointillé sur la feuille) disparaissent en mode ensemble et pour chaque ligne reçue par `bouts`.

## Cotes
- Tube Ø 5 po, long. 0,522 ; plaque 9 × 16 × 3/8 po, 14 trous au pas de 2 1/4 po ; semelle Ø 7 po ; bloc de 3 po (0,112 de haut
  sur la TVK, 0,083 sur les roues) ; tige 2 po (désignations P320, P322). Mesures : P316, P322, P194, P010, P328.
- Tube coulissant : 4 po (TVK, P010 et P328), 4 1/2 po (roues, P316).
- Jambes des roues, d'après P010 (± 0,04) : avant x ≈ 2,43, bas du pied rentré à y ≈ 0,41 ; arrière x ≈ −2,22, y ≈ 0,26.
- P318 : échelles 345 px/m (vues d'équerre) et 538 px/m (isométrie), données par le seau de 5 gal ; dévidoir à 1,18 devant le seau, tourné de 25°.

## Écarts avec les feuilles, suppositions
- P332 est une coupe générale (semelle bombée, quatre trous par côté). P010 et P328 montrent une semelle plate et sept trous : c'est
  cette jambe-là qui est faite, avec les pièces internes de la coupe. P322 montre aussi une semelle bombée ; P316 et P194 la font plate.
- Nom des orifices E et R de la TVK supposé (lettres lues sur P316 seulement). Couleurs du bloc, de la pompe et du dévidoir supposées.
- P318 : les boyaux air et pompe-dévidoir ne sont pas dans la liste, donc pas dessinés. Hauteurs justes à 3 cm près.
- P196, P410 : points de graissage placés à partir d'une seule vue, à 5 ou 10 cm près ; hauteurs de P410 supposées. À raccorder par `bouts`.
- Audit des raccords : seule exception, le bout du boyau du dévidoir (LIBRE), qui porte le pistolet à graisse (P318) ou un capuchon (P320).
