# Relevé : surcompresseur R-55 Booster (manuel P15125-MRI)

Les pages F03 à F05 ne sont pas dans le dépôt (`pages/P01.webp` est un rendu de l'ancien modèle). Les cotes viennent de
`data.json` et des cotes de plans notées dans `tools/surcompresseur/`.

| Cote | Valeur | Source |
|---|---|---|
| Hors tout | 3928,05 × 1541,45 (2056,25 aux manivelles) × 2018,22 mm | écrite, F03 |
| Essieu | 2653,45 mm du bout de l'œil, 1274,60 mm du bout arrière | écrite, F03 |
| Voie | 1463,23 mm, prise hors tout des pneus (roues sous le plancher) | écrite, F03 ; lecture supposée |
| Plancher à 705 mm du sol, caisson de 787 mm entre les roues, roues Ø 600 | | mesurés à l'échelle, F03 |
| Lisse à 640 mm du plancher, montants, garde 1118 × 635, disque du volant | | mesurés à l'échelle, F03 |
| Réservoir Ø 420, admission, filtres, bloc de distribution | | mesurés à l'échelle, F03 et F05 |
| Boyau 2 po × 20 po (3446026), boyaux 3/4 (3446039) | | liste, F05 |
| Bloc, support, moteur 365T (Ø 19 po), boîtier de commande | | estimés d'après la vue éclatée |
| Raccordement de l'air et de l'eau | | supposé (schéma F08 absent) |

Corrigé par rapport à l'ancien modèle : hauteur et longueur calées sur les cotes écrites, orifices du bloc de distribution
vers l'extérieur (vue de côté F03), boyau de 2 po en boucle de 20 po, cylindres qui ne se traversent plus, cales au contact.

## Boyaux et câbles (audit : 10 bouts, 10 corrects)

Schéma F08 absent : trajets supposés. Aspect des boyaux : photo de boyaux tressés haute température d'une procédure d'entretien
(tresse inox claire, douilles serties noires, écrous et coudes zingués).

| Boyau | De → à |
|---|---|
| 2 po × 20 po (3446026) | coude du bout conique 5000020 → prise avant du collecteur d'admission ; boucle ouverte de 4,8 rayons (23 po de gaine ; la longueur écrite de 20 po empêche de l'ouvrir plus) (la photo montre un cintrage de 4 rayons environ pour cette grosseur) |
| 3/4 po (3446039) | collecteur de refoulement, coude 45° → tuyau du dessus du réservoir, coude 45° |
| 3/4 po (3446039) | dessous du bloc de distribution → bossage de côté du réservoir ; il pend librement |
| Câble du moteur | boîte à bornes → dos du boîtier de commande, deux colliers vissés, entrée par raccord coudé (supposé) |
| Boyau d'extincteur | valve → buse tenue par une pince sur la bouteille |

Bloc de distribution : la vue de côté F03 montre six orifices ; bouchons filetés supposés (raccordement à la page F08, absente).

## Ronde 2 (22 décembre 2026)

- Saleté : comme le compresseur (`Lot.fin`, `_r55/lot.js`). Vérifié en cliché.
- Garde-courroie : couvercle en deux tôles à recouvrement, bord replié, deux plis, disque gris nervuré sans bouton : le disque et le
  contour sont de F03 et F05, le reste est supposé.
- Boîtier de commande : étiquette « Danger 1000 V » (tension écrite, F03), larmier et panneaux de côté vissés supposés.
- Cylindre d'admission : cordons en long supposés.

## Ronde 2, tour 2 (22 décembre 2026)

- Saleté et cordons : comme le compresseur (`_r55/lot.js`). Plancher : tôle peinte franche, dépôts dans les angles seulement.
- Cylindres : fonte un peu plus claire que le carter, ailettes plus espacées, fût sombre, pour lire le V ; teinte supposée.
- Ouïes du boîtier : lames embouties à rebord, bouts fermés, ouvertes d'un seul côté ; nombre et place d'après F03, profil supposé.
- Tuyaux galvanisés : coudes filetés à collets et filets apparents (`coude`, `ligneFiletee`) au lieu de tubes cintrés.

## Ronde 2, tour 3 (22 décembre 2026)

- Pneus 5002608 : la fiche, tirée du manuel, dit « pneus pleins » ; la page F04 n'est pas dans le dépôt pour le revérifier. Les
  crampons agricoles, sans source, sont remplacés par des pavés courts et droits de pneu industriel. Dessin supposé.
- Garde-courroie : les deux raidisseurs sont des nervures embouties à bouts fondus, non des barrettes ; toujours supposés.
- Cales : arêtes chanfreinées, encombrement inchangé (chanfrein supposé).
- Rouges, dépôts, coulée d'huile, cordons des goussets : comme le compresseur. Vérifié en cliché.
