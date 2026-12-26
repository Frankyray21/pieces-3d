# Relevé : carottiers complets (19 planches) et présentoir P002

Construits par `carottiers.js` et `presentoir.js`. Têtes, overshots, émerillons, presse-étoupes et outils : `api.sub` de leur page.

## Cotes
| Cote | Source |
|---|---|
| Diamètres des tubes, tiges, trou et carotte (B, N, H, P ; N3, H3, P3) | normes publiées des séries Q (`TAILLES`), hors catalogue |
| Série P : tube intérieur 95,3 / 88,9 et tige 114,3 / 101,6 mm | norme publiée ; remplace la valeur de `TAILLES`, trop étroite pour une carotte de 85 mm |
| Tubes OWL de 1,5 m entiers ; tubes DiscovOre et Excore rompus | catalogue (longueur au tableau, forme au dessin) |
| Longueurs couronne, alésoir, raccord de verrouillage, languette | mesurées sur P018, P021 et P076 (rapport au diamètre), arrondies |
| Longueur du raccord d'adaptation, et du tube extérieur OWL (dessiné entier) | calculées : épaulement de la tête sur la bague, cliquets sous le raccord de verrouillage |
| Tubes extérieurs et tiges rompus : 5,5 diamètres | mesuré sur P018 (longueur du dessin, pas de la pièce) |
| Alésoir DiscovOre et OWL : corps lisse, bande basse au diamètre du trou sur 40 % de la longueur | mesuré sur P018 et P043 ; diamètre supposé |
| Raccord OWL : trois étages de patins oblongs soudés, espacés, au diamètre du trou, colonnes décalées | vérifié sur P043 et sur les raccords « Welded » de P054 ; six par tour, longueur 0,36 et largeur 0,15 diamètre estimées |
| Hauteur de la bague d'atterrissage et du stabilisateur : 0,38 (DiscovOre), 0,42 (Excore), 0,5 diamètre (OWL) | mesurée sur P018, P009 et P043 |
| Émerillon DiscovOre de surface : corps Ø 82, œil plat à lumière oblongue, prise d'eau oblique à droite, filetage intérieur en bas | formes vérifiées sur P018, cotes estimées à l'échelle du bouchon de levage voisin ; filetage de la prise non dessiné |
| Filets : 3 filets au pouce (tubes, tiges), 6 (tube intérieur), profondeurs 0,4 à 0,9 mm | supposés, trapézoïdaux et sans cône (sauf AW et BW, repris des émerillons P056 et P058) |
| Bouchon de levage BNHP : Ø 77 × 165 mm, anneau Ø 102 | mesuré au dessin par rapport à la boîte NW ; intérieur supposé |
| Trousse de presse-étoupe | nez du corps P100 (Ø 28,1) et planche P073 |
| Voies d'eau : 8 (B), 10 (N, H), 12 (P) ; 6 spires d'alésoir (Excore souterrain) | supposées (le catalogue renvoie aux outils diamantés) |

## Ce qui change d'une planche à l'autre
- DiscovOre : cassure en dents, alésoir à bande lisse, raccord plein trou à longues cannelures avec languette (surface) ou sans (souterrain).
- Excore : cassure en éclair, étiquette dorée sur la couronne, bande striée (surface) ou plaquettes en spirale (souterrain).
- OWL : tubes gris entiers, stabilisateur bronze, raccord gris à patins en relief, extracteur à créneaux larges, pas de couronne (non dessinée).
- N, H et P (DiscovOre, Excore) : montés en triple tube (N3, H3, P3), seule version où toutes les pièces du dessin existent.

## Ajustement automatique (`ajuster`)
Le modèle de la tête est coupé par des plans pour trouver la boîte (ou le bout mâle) du chapeau, le haut des cliquets sortis, un
angle libre pour la languette et le point où l'épaulement touche la bague. Le chapeau Excore n'a pas de filet pour le tube : le tube
s'appuie dessous (sauf quand la planche montre un bout mâle).

## Présentation (ronde 2)
- Pièces côte à côte et désemboîtées, comme sur la page : train extérieur, outils de levage et tube fendu, train intérieur, repêcheur
  (OWL : intérieur à gauche, extérieur à droite). Ainsi la tête, le tube intérieur et les petites bagues se voient sans éclater.
  Écran en hauteur : planche debout, couronne en bas ; écran large : planche couchée. L'éclaté écarte davantage.
- Contrepartie : le carottier emboîté (tête dans le tube extérieur) n'est plus montré ; les pièces gardent les cotes de cet emboîtement.
- Têtes, repêcheurs et émerillons sont argentés ici (P018, P076), joints de couleur gris compris ; seuls les joints jaunes des Excore souterrains restent jaunes, comme au dessin. Ils gardent à leur propre page la teinte et le décor de cette page.
- Matières des planches (`teinte`) : lues sur la paroi déroulée (grain, éraflures dans l'axe, dépôt contre les épaulements), pour ne plus dessiner de spirale à pas régulier sur les longs tubes.

## Écarts assumés
- Repêcheur de surface dans sa propre file, à droite, ramené à la longueur de la tête (comme sur la page) par des cassures dans ses fûts de section constante (`rompre`) : la P009 dessine ces cassures, la P018 raccourcit sans les montrer. Vraie longueur, 1,98 m : page P030.
- Émerillon DiscovOre de surface : celui de la planche d'ensemble (argenté, d'une pièce), différent du modèle jaune de la P056 que cite la liste ; le lien de la liste mène toujours à la P056. Excore de surface : modèle de la page P056 ou P058, argenté comme au dessin.
- Tête H DiscovOre (P034, P082) : corps renflé de sa page P035, alors que la planche d'ensemble redessine une tête droite.
- Adaptateur de série P (P030, repère 23, « N/A » en N et H) retiré des planches N et H ; outil de déblocage engagé dans le corps (P018).
- L'adaptateur dessiné entre l'émerillon Pro 18+ et la tige (DiscovOre souterrain seulement ; absent des planches Excore) n'a pas de ligne au catalogue : il porte le repère de l'émerillon.
- Goupille de sûreté DiscovOre : sortie de la tête, à gauche de son trou, comme au dessin (elle s'enlève avant la descente).
- Presse-étoupe : la trousse du sous-assemblage P100 (N) est remplacée par celle à la taille de la tige (DK, 5).

## Ronde 2, tour 3 (22 décembre 2026)
- P018 et planches DiscovOre de surface : repêcheur d'un seul tenant, raccourci au milieu de ses fûts sans cassure (vérifié : aucune sur ces
  planches) ; les cassures restent sur la P009 et les Excore, où elles sont dessinées.
- Bouchon de levage : patte épaisse (30 mm) fondue dans le corps, présentée de trois quarts ; forme vérifiée sur la P018, cotes supposées.
- Manchon 1 « Full Hole » : rainures à flancs vifs, profondes de 3 mm (supposé).
- P043 : bague 10 en laiton clair, cannelures plus creuses ; corps du manchon 6 dégagé de 1,1 mm entre ses collets pour que les patins
  ressortent de 3 mm (rapport mesuré sur la silhouette, dégagement supposé) ; filets en gris satiné.
- P105 (48TT) : joint des deux moitiés du boîtier 14 à x = 113, dans le cylindre lisse (place supposée : la planche n'en montre pas).
