# Relevé : carottiers complets (19 planches) et présentoir P002

Construits par `carottiers.js` et `presentoir.js`. Têtes, overshots, émerillons, presse-étoupes et outils : `api.sub` de leur page.

## Cotes
| Cote | Source |
|---|---|
| Diamètres des tubes, tiges, trou et carotte (B, N, H, P ; N3, H3, P3) | normes publiées des séries Q (`TAILLES`), hors catalogue |
| Série P : tube intérieur 95,3 / 88,9 et tige 114,3 / 101,6 mm | norme publiée ; remplace la valeur de `TAILLES`, trop étroite pour une carotte de 85 mm |
| Tubes OWL de 1,5 m entiers ; tubes DiscovOre et Excore rompus | catalogue (longueur au tableau, forme au dessin) |
| Longueurs couronne, alésoir, raccord de verrouillage, languette | mesurées sur P018, P021 et P076 (rapport au diamètre), arrondies |
| Longueur du tube extérieur et du raccord d'adaptation | calculées : épaulement de la tête sur la bague, cliquets sous le raccord de verrouillage |
| Filets : 3 filets au pouce (tubes, tiges), 6 (tube intérieur), profondeurs 0,4 à 0,9 mm | supposés, trapézoïdaux et sans cône (sauf AW et BW, repris des émerillons P056 et P058) |
| Bouchon de levage BNHP : Ø 77 × 165 mm, anneau Ø 102 | mesuré au dessin par rapport à la boîte NW ; intérieur supposé |
| Trousse de presse-étoupe | nez du corps P100 (Ø 28,1) et planche P073 |
| Voies d'eau : 8 (B), 10 (N, H), 12 (P) ; 12 plaquettes d'alésoir | supposées (le catalogue renvoie aux outils diamantés) |

## Ce qui change d'une planche à l'autre
- DiscovOre : cassure en dents, alésoir à bande, raccord plein trou à longues cannelures avec languette (surface) ou sans (souterrain).
- Excore : cassure en éclair, étiquette dorée sur la couronne, bande striée (surface) ou plaquettes en spirale (souterrain).
- OWL : tubes gris entiers, stabilisateur bronze, raccord à pastilles de carbure, extracteur à créneaux larges, pas de couronne (non dessinée).
- N, H et P (DiscovOre, Excore) : montés en triple tube (N3, H3, P3), seule version où toutes les pièces du dessin existent.

## Ajustement automatique (`ajuster`)
Le modèle de la tête est coupé par des plans pour trouver la boîte (ou le bout mâle) du chapeau, le haut des cliquets sortis, un
angle libre pour la languette et le point où l'épaulement touche la bague. Le chapeau Excore n'a pas de filet pour le tube : le tube
s'appuie dessous (sauf quand la planche montre un bout mâle).

## Écarts assumés
- L'adaptateur dessiné entre l'émerillon Pro 18+ et la tige n'a pas de ligne au catalogue : il porte le repère de l'émerillon.
- Goupille de sûreté DiscovOre : sortie de la tête et posée à côté, comme au dessin (elle s'enlève avant la descente).
- Presse-étoupe : la trousse du sous-assemblage P100 (N) est remplacée par celle à la taille de la tige (DK, 5).
