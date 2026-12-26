# Boyaux du châssis, DU311 sur roues : lecture des schémas

`liens.js` donne chaque boyau ; ce fichier dit d'où il vient et ce qui reste douteux. Contrôle :
`node src/refonte/_du311/outils/verifier-liens-std.mjs [--libres]` (prises réelles, aucun orifice servi deux fois même sous un autre nom, grosseurs).

## Sources et zones lues
| Feuille | Contenu | Usage |
|---|---|---|
| P506 | plomberie, feuille 1 et liste CX031235 (numéro, grosseur, longueur) | moteur, pompes, filtres, collecteurs, articulation : « lu » |
| P508 | plomberie, feuille 2 | direction, stabilisateurs, levage du toit, dévidoir, freins des essieux : « lu » |
| P510 | plomberie, feuille 3 | compartiment P234, valve de frein, accumulateurs, manomètres : « lu » |
| P512 | boyaux de translation CX030934 à 37 | 8 part de l'orifice B du moteur, 9 de A |
| P498 | hydraulique, feuille 1 | pompes 100 et 74 cc, filtres P368, LS, retour, aspirations |
| P500 | hydraulique, feuille 2 | **blanche dans le manuel** : tout ce qui en dépend est « déduit » |
| P492 (= P494, P496) | air, eau, graisse | air de forage, commande, eau, graisse, capteurs |
| P204, bas de page et schéma du haut | bloc d'avance | A/B/MA/MB = rotation ; AC1/BC2/C1/C2 = avance |
| P396, P400, P406, P148 | sections des bancs | rôle de chaque section |
| P424 de la version à chenilles | hydraulique complète | modèle pour les parties absentes, jamais preuve |

« lu » : les deux bouts sont sur un schéma. « déduit » : un bout, un sens ou un passage est supposé ; le champ `raison` le dit.

## Prises corrigées
- **P292, collecteurs** : les deux blocs portaient le nom l'un de l'autre. Celui de z = +0,252 est la PRESSION (`colP_*`), celui de z = −0,248 le RETOUR (`colT_*`).
  Les anciens noms `retour_*` et `pression_*` restent, **au sens inverse de leur nom**. Ajout de `colP_mano`. Raccord 82 : la liste dit 12-08, le boyau 98 est de 12 ; nez de 12 retenu.
- **P292, essieux** (P508) : deux tés du même côté (gauche à l'avant, droite à l'arrière), deux raccords nus de l'autre : `essieu_{av,ar}_{service,stationnement}_{a,b,x}`.
  Les orifices `tambour_*` au flanc n'existaient pas ; les noms restent comme alias. Lequel des deux orifices voisins est le service : supposé.
- **P234** : répartition refaite d'après P510 et P236 ; les quantités 23, 24, 27, 29 et 30 tombent juste. `evN_1` bas, `evN_2` avant, `evN_3` haut, `b` = seconde sortie du té.
  | Sélecteur | 1 | 2 | 3 |
  |---|---|---|---|
  | SOL1, SOL2 | té 27 | droit 29 | té 27 |
  | SOL3 | té 27 | droit 29 | coude 24 |
  | SOL4 | droit 29 | bouchon 30 | coude 24 |
  | SOL5 | droit 29 | droit 29 | coude 24 |
  | SOL6 | 29 + navette 1 | coude 24 | té 23 |
  | SOL7 | 24 + navette 2 | coude 24 | coude 24 |

  P238 n'a que deux orifices raccordés (`clapet_p1` bout, `clapet_p2` côté). Bloc de frein : quatre sorties, `frein_4` ajoutée. Blocs de pression : raccord 04-06, nez de 6.
  Non corrigé : les sept sélecteurs restent en ligne ; P510 les montre en trois groupes et les orifices 2 et 3 sur les flancs.
- **P246** : orifices de la pompe de 90 cm³ replacés et nommés d'après P506 (`pompe90_MA, MB, G, T2, S, PS, Z, Fe, Fa, piloteX1, piloteX2`). `pompe90_X1/X2`, anciens noms, sont MA et MB.
  Grosseurs : refoulement 60 cc n° 12, sections du distributeur n° 6, LS et LX n° 6. Clapets 24 et 25 mis aux deux sorties du filtre 2 (P256). T2 : la liste donne 12, le boyau 107 est de 16 ; 16 retenu.
- **P220** : boyaux 8 et 9 croisés au moteur, comme sur P512.

## Carrousel : P148 et P144 (pour le mât)
P507 et P508 ne montrent pas le carrousel : ils ne confirment ni n'infirment rien. Lu sur P148, P144 et le même bloc de P424 (chenilles) :
- P148 : section 1 = bras (« arm unit »), 2 = pinces (« clamp »), 3 = rotation du barillet.
- P144 : A1 → PA, B1 → PB. **CSP** (alimenté par PA) = fond des deux vérins de sortie du bras. **CSR1, CSR2** (par PB, séquence puis diviseur) = tige de chacun.
  **CLP** (par PA, après séquence) = fond du vérin unique de verrouillage. **CLR** (par PB, direct) = tige du même vérin. T = drain des séquences.
- Ordre : PA sort le bras, puis verrouille ; PB déverrouille, puis rentre le bras.
- Le réseau de `avance-std` est donc **bon** : CSP1/CSP2 → `sortieH/B_fond`, CSR1/CSR2 → `sortieH/B_tige`, CLP/CLR → `rotation_fond/tige`. À corriger dans `carrousel/RELEVE.md` : CLP et CLR ne vont **pas** aux pinces (section 2).
  Reste supposé : que le vérin P122 des roues tienne la place du vérin de verrouillage des chenilles.

## Faisceau vers le mât (passe-cloisons de P168)
Le compte 4 × n° 12, 6 × n° 8 avec six réducteurs 08-06 et 23 × n° 6 est lu sur P170 ; **la place de chaque ligne est supposée**.
n° 12 : rotation D3, D4 ; avance G3, G4. n° 8, tous à droite : vanne d'air D5, D6 ; centreurs D7, D8 ; cales D9, D10. n° 6 : le reste ; D13 à D17 libres.
Chaque banc sert les passe-cloisons de son côté (P398 à gauche, P402 à droite) : plus aucun boyau ne traverse la nappe en diagonale (U046, U099).
Places choisies pour que les deux nappes du faisceau (`nappes.js`) partent et arrivent dans le même ordre, sans croisement.
Air 1½ po, eau, pression et retour du carrousel passent hors plaque.

## Points douteux
1. **LS à l'avant** (P362, P398, P402, P408) : appariement déduit, sans schéma ; la navette P408 est la moins sûre.
2. **P378** (P, T, LS) : aucune sortie libre sur P364 ni P366 ; laissé sans boyau.
3. **Drains avant** : quel orifice du réservoir reçoit chaque drain n'est écrit nulle part. `retour_12_g` et `retour_16_g` restent vides.
4. **Sens A/B** des vérins (stabilisateurs, stingers, glissière, bascule, extension, vanne d'air, dévidoir, pompe à eau) : supposé ; une paire peut être inversée.
5. **Extension d'avance** : P200 n'a qu'une sortie C ; le té sur V2 est supposé et absent des listes. Tés sur les vérins de bascule : supposés aussi.
6. **P402.LSB1** devrait rejoindre LSAB2 : aucun té dans la liste, laissé vide.
7. **Dévidoir** : P508 montre la section 4 bouchonnée, P498 la raccorde. Son drain n° 6 n'a pas de prise.
8. **P356** : le té est dessiné sur l'orifice E de l'électrovanne ; sur P492 il est à l'entrée.
9. **P202** : P3 et P6 de P202 n'ont pas de raccord dans la liste alors que le schéma P204 les laisse ouverts.
10. **Refroidisseur** : le bout entre la sortie de P270 et le tube 37 de P240 n'a pas de numéro.
11. **Air de commande** : le boyau HA6-127.75 vient de l'air de mine en amont de la vanne 66 ; P430 n'a pas d'orifice libre à cet endroit.
12. **Accumulateurs** : avant ou arrière, supposé d'après la place des boyaux 58 et 60.
13. **Tés flottants** (`NOEUDS`) : branchements lus sur P510, place proposée.
