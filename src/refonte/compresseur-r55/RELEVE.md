# Relevé : compresseur simple R-55 (35290000)

Aucune page de plan n'est dans le dépôt : `pages/P01.webp` est un rendu de l'ancien modèle. Les cotes viennent de
`data.json`, de `docs/equipements-simules.md` et des cotes de plans notées dans `tools/compresseur-r55/`. Unités : pouces.

| Cote | Valeur | Source |
|---|---|---|
| Hors tout (sans roues ni timon) | 113 3/8 × 57 × 67 1/4 | écrite, 35290000 |
| Cage | 95 × 56 3/4, 54 1/8 de haut ; chanfrein à 78 3/8 du bout arrière | écrite, 35283110 |
| Frame | 94 7/8 de long, 38 au ventre ; rives de 9 | écrite, 351233100 ; rives relevées |
| Ventre | 13 1/8 sous le plancher = 67 1/4 − 54 1/8 | déduite |
| Poutres | 77 3/8 × 6 1/2, dessous à 24 1/2 | écrite, 35283130 |
| Toit | 4 plaques 39 11/16 × 28 1/4, 16 boulons | écrite, 35283132 |
| Boîte à cadrans | 19 × 18 1/2 × 8, 4 manomètres | écrite, 3110010 |
| Support du bloc | 17 1/8 × 10 3/4, barres rondes | écrite, 352100300 |
| Plaque d'admission | 14 5/16, 4 trous Ø 0,3437 | écrite, détail A |
| Arbre d'essieu | 56 1/8 | écrite, 3110110-ASS |
| Garde-courroie | 50 × 24, grille devant le volant | relevée sur la vue générale |
| Réservoir | Ø 16, bout arrière | relevé sur la vue générale |
| Roue Ø 27, sol à 28 1/2 sous le plancher, timon de 43 | | supposés |
| Plancher en deux feuilles larmées, joint soudé à x = −0,9 ; passage usé côté ligne d'air | | supposés |
| Bloc à trois cylindres en W, moteur, ligne d'air | aspect décrit d'après la photo de terrain | formes supposées |

Corrigé par rapport à l'ancien modèle : ventre à 13 1/8 (hors tout respecté), courroies et volant dans le garde (ils
étaient derrière), sélecteur, compteur et voyant de la boîte à cadrans retirés (pas dans la liste), cylindres qui ne se
traversent plus.

## Boyaux et câbles (audit : 10 bouts, 10 corrects)

Le plan de tuyauterie n'est pas dans le dépôt : la photo de terrain montre des boyaux tressés vers le bloc et le réservoir, un
filtre, des tuyaux galvanisés et une vanne à actionneur. Aspect des boyaux : photo de boyaux tressés haute température d'une
procédure d'entretien (tresse inox claire, douilles serties noires, coudes 45° et écrous zingués). Trajets supposés.

| Boyau | De → à | Grosseur |
|---|---|---|
| Refoulement | bout droit du collecteur avant → coude de la vanne ; il pend entre les deux | 3/4 po, supposée (seule grosseur écrite : 3446039 du surcompresseur) |
| Air au réservoir | té de la ligne d'air → bossage de côté du réservoir, coude 45° | 3/4 po, supposée |
| Admission | adaptateur 45° du filtre → tubulure du collecteur arrière, en crosse puis au-dessus du bout d'arbre du moteur (avant : au plancher, contre le garde) | annelé 3 po |
| Câble du moteur | boîte à bornes → trous des deux tablettes → boîtier électrique, presse-étoupe aux deux bouts | |
| Câble du solénoïde | actionneur → poutre et tablettes → boîtier électrique, presse-étoupe aux deux bouts | |

Tubes des manomètres : quatre, raccords à compression aux deux bouts ; deux au réservoir, un à la pression d'huile du carter, un à la
température du refoulement (affectation et trajets supposés). Courroies : bandes fermées, matière « courroie », pour que l'audit
ne les prenne plus pour des boyaux.

## Ronde 2 (22 décembre 2026)

- Saleté : `poussiere` à 0,25 et hauteur de saleté propre à chaque sommet (`Lot.fin`, `_r55/lot.js`) : boue au bas des roues et
  du châssis, dépôts du plancher contre les rives et au pied des pièces, passage plus clair, huile sur le bloc. Vérifié en cliché.
- Bloc : cylindres plus gros, ailettes plus espacées sur un fût sombre, collecteurs à 14,1 po de l'axe : supposé.
- Cordons : coins des rives et des ceintures, ceintures aux montants, bouts des poutres : place logique, non relevée sur plan.

## Ronde 2, tour 2 (22 décembre 2026)

- Roues : le modèle portait les pneus à 74 1/2 po de large. Les cotes écrites ne le permettent pas (hors tout 57, structure
  56 3/4, arbre d'essieu 56 1/8 d'un bout à l'autre) : les roues logent donc sous le plancher, entre le ventre (38) et les
  rives (55), comme au surcompresseur. Déduits : voie 46 1/2, pneu de 6 1/2 po de large (7 au tour 2), aile basse des rives coupée au droit des
  roues. Le chapeau de moyeu finit à 28 1/16 de l'axe, au bout de l'arbre. Les cotes ne se contredisent plus.
- Admission : réducteur et coude remontés, crosse à 6 po du plancher, rayon de cintrage de l'audit respecté ; trajet toujours supposé.
- Câble du solénoïde : colliers vissés sous l'aile de la poutre de côté (ils étaient 1 po à côté, dans le vide).
- Saleté : plus de voile de poussière ; boue franche au bas des rives (`hauteurChassis`), dépôts en relief dans les angles du
  plancher et au pied des pièces (`Lot.depot`, `Lot.pied`), huile en coulures et en flaques sous le bloc. Emplacements supposés.
- Cordons : vagues couchées, largeur un peu inégale (`Lot.soude`) ; grain de fonte plus marqué sur le bloc et le moteur.

## Ronde 2, tour 3 (22 décembre 2026)

- Passage de roue : pas de découpe dans la rive. La rive de 9 po relevée est droite et la roue loge derrière ; une arche serait
  inventée. La boue ne monte plus en vague au-dessus du pneu : bande mince au bas de la rive. Pneu à 1/2 po de la rive (supposé).
- Rouges : quatre peintures de lustre différent (tôle, tube, dessus, pièce achetée) et voile de poussière sur les dessus. Supposé.
- Huile : une seule coulée, du regard du bloc à la flaque du plancher, en passant par la semelle et le support ; les taches isolées
  sont retirées. Emplacement supposé.
- Dépôts : bord rongé par un grain, largeur et épaisseur variables. Cordons ajoutés autour des tablettes et au pied des goussets,
  place logique, non relevée sur plan. Vérifié en cliché.
