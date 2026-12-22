# Soupapes : relevé

Cotes : distributeurs d'après la vue de face de P190, une tranche = 48 mm (norme du type), soit 1,417 px/mm ; corps 111 × 106 mm, entrée 48,
fin 23. Blocs, raccords et P204 : raccords JIC-6 (hexagone 17,5 mm) et vis de la liste. Électrovannes d'air : conduit de 3/8 po, 3,5 px/mm
(P228). P260 : cote « .62 » de la feuille, 30 px/po. Contrôle au calque (az 45) : P214 1151 px/m, P204 1275 px/m, écarts d'un centimètre
au plus ; P328 posé sur P186 (203,6 px/m) : P372 à sa place sur le réservoir.

Prises : `male: true` = nez d'un raccord JIC dessiné, brancher avec `{ raccordA: { adapt: false } }` ; `femelle: true` = écrou tournant à visser
sur un mâle ; sans marque = orifice nu, l'adaptateur vient de `brancher`. Tranches comptées depuis la plaque d'entrée : A1, B1, A2…
Grosseurs : P et T SAE 12, A et B SAE 10, LS, LSA, LSB, LX, jauge SAE 5.

## Distributeurs et bancs
Origine commune : centre de la face de fixation (dos), à mi-hauteur de la pile. Leviers à l'opposé des modules électriques.

| Feuille | Sens | Prises |
|---|---|---|
| P190 (avance), P194 (forage, 6) TVK | pile debout, entrée en haut, orifices −Z, modules vers l'arrière | P T LS jauge, A1 B1…, LSA1 LSB1 (P194 : aussi LSA5 LSB5, LX) |
| P192 (mise en place, 8), P196 (bras, 2) TVK | debout, orifices +Z, modules vers l'avant | P T LS LX jauge, A1 B1… |
| P216 nu, P214 équipé, TVK | couché selon Z, entrée vers −Z, orifices en haut, leviers vers l'arrière | P214 : nez vers l'avant ; 5 et 6 en JIC-12 (translation), les autres en JIC-6, P et T JIC-12, LS JIC-6 ; jauge nue |
| P262 roues | debout, orifices vers −X (le radiateur), leviers −Z | orifices nus |
| P396 nu, P394 équipé, roues | pile selon X, entrée vers l'arrière, orifices −Z, modules en bas | P T A1 B1 JIC-12, LS LSA1 LSB1 jauge JIC-6 |
| P404 nu, P402 équipé, roues | idem | P T A1 B1 JIC-12, A2 à B6 JIC-8, jauge LX LSA1 LSB1 JIC-6, LS1 et LS2 (sélecteur) |
| P400 nu, P398 équipé, roues | pile selon X, entrée vers l'avant, orifices +Z, modules en bas | P T JIC-12, A1 à B10 JIC-6, LS LX JIC-6, jauge nue |

Fonctions, P400 (schéma de la feuille, depuis l'entrée) : stabilisateur avant gauche, avant droit, extension d'avance, rotation (swing),
glissière, saut (jump), stinger haut gauche, bas gauche, haut droit, bas droit. Elles manquent sur les feuilles de la TVK, sauf l'étiquette
de P372 : LF, RF, LR, RR jack, left tram, right tram.

## Autres feuilles
| Feuille | Origine (sens) | Prises |
|---|---|---|
| P204 TVK | dos de la grande tôle, à l'aplomb de la tôle perpendiculaire, mi-hauteur ; tôle selon X, blocs vers +Z | `selecteur_LS_1/2/3`, `selecteur_1/2/3`, `verrou_retenue_1/2/3`, `forage_inverse_1/2/3`, `avance_rapide_1/2`, `navette_1/2/3`, `selecteur_pompe_1/2/3`, `tirage_haut/flanc`, `retenue_haut/te1/te2/te3` (tout JIC-6) |
| P226 TVK | plan de pose (haut), entre les deux vannes alignées selon Z, bobines +X | `v1_P v1_A v2_P navette_1 navette_2` JIC-6 |
| P228, P230, P354 | plan des deux bossages de fixation ; bobine +X, conduit pendant | E P A nus (1/4 NPT) |
| P352 roues | milieu du dos de l'aile verticale (face −X), dessous de l'aile horizontale ; cornière selon Z | A P JIC-6, E nu |
| P360 roues | centre de la face arrière ; CYLA et CYLB vers +Z, conduit vers +X | CYLA CYLB P E nus |
| P464 roues | centre du passage ; tuyauterie selon Z, bobine en haut | entree, sortie (3/4 NPT) |
| P260 roues | centre du bloc, dans le sens de la feuille (soupapes +Z, réglages +Y, brides −Y) | 1A 1B A B (brides 1 po code 62), 2A 2B P1 P2 P3 DRAIN PILOTE nus |
| P252 TVK | dos du sélecteur, corps vers +Z | 1, 2a, 2b, 3 JIC-6 |
| P362 roues / P408 roues | dos du bloc, corps vers +Z | 1, 2, 3 JIC-6 |
| P362 TVK (droit), P364 (gauche) | dos du bloc contre le flanc, corps vers −Z / +Z | C1 C2 V1 V2 JIC-12, pilote1 pilote2 JIC-6 |
| P358 / P386 TVK | point bas, posé ; P358 en chaîne selon Z | entree1 à 4, sortie1, sortie2 / LS_forage (femelle), LS_translation, sortie |
| P374 TVK | dos, corps vers +Z | 1, 2a, 2b, 3 JIC-6 |
| P372 TVK | dessous des pattes, au centre ; façade vers −X | aucune |

## Pose dans le repère de la machine TVK (P186)
Déduites des supports de P328 (répères 3 à 6) et des pixels de P186 (vue du haut : px = 1057,5 + 144 (x − z) ; py = 1048 − 203,6 (0,8165 y − 0,4082 (x + z))).

| Feuille | x, y, z | Sûreté |
|---|---|---|
| P190 | 0,83 ; 0,95 ; 0,865 | x à 5 cm (par symétrie), y à 3 cm |
| P192 | −0,10 ; 1,09 ; −0,865 | relevé, 3 cm |
| P194 | 0,16 ; 1,055 ; 0,767 | x par symétrie, 5 cm |
| P196 | 0,54 ; 0,96 ; −0,865 | relevé, 4 cm |
| P214 | −2,64 ; 1,741 ; 0 | sous P372, 2 cm |
| P226 | −0,15 ; 1,56 ; −0,23 | sous la traverse du portique, 8 cm ; sens des bobines supposé |
| P204 | −0,63 ; 1,42 ; −0,567 | derrière le coffret gauche, à demi caché : 15 cm, à revoir au calque |

Dans P328 : P358, P362, P364, P372, P374, P386 tombent aux places du porteur sans retouche. L'antenne de l'autre famille (P382) traverse
le toit de P372 : la feuille la montre au coin avant droit, vers (−2,57 ; 2,11 ; +0,20).

## Pose sur les roues (P208, environ 315 px/m, vue du bas : px = 513 + 222,7 (x − z) ; py = 1600 − 315 (0,8165 y − 0,4082 (x + z)))
P398 : 1,22 ; 1,22 ; −0,95 (relevé, 10 cm). P402 : vers 1,15 ; 1,2 ; +0,95 et P394 : vers 0,85 ; 1,2 ; +0,95 (P210, par symétrie, 15 cm).
P352 : vers 0,81 ; 1,3 ; −0,36 (15 cm). P362 et P408 (P210), P260 et P262 (P246) : places non relevées, à prendre au montage.

## Supposé
- Position des orifices P et E de P360 (la feuille ne montre que CYLA et CYLB) ; matière et couleur des blocs (aucune photo).
- Conduits de 12 po : la feuille les dessine droits, ils pendent ici ; P226 et P352 ne les dessinent pas, mais leur sous-feuille les a.
- P404, tranche 5 : ses deux orifices LS arrière sont bouchés, comme P402 les montre. Tiroirs et joints : forme type.
- P402 : l'axe du sélecteur est incliné de 45 degrés pour passer entre l'entrée et le premier module (dessin serré à cet endroit).
- P352 : la seconde vanne du dessin est celle d'un autre ensemble (graissage), hors liste, donc non montrée. P372 : boîtiers et commandes entre
  parenthèses, hors liste, non montrés.
- P204 : le nom des soupapes vient de P206.

## Raccords
Aucun boyau dans ces listes : l'audit trouve 0 boyau, 0 bout. Contrôle à la place : un rayon devant chaque prise (12 cm libres) et un vers
l'arrière (matière à moins de 3 cm).
