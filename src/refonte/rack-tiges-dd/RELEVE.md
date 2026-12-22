# Support de tiges de forage : relevé

Sources : certification Forcetech P19113 (figure 1, figures 5 et 6), procédure PRO-DD-ST-008, photo du support en service.

| Élément | Valeur | Origine |
|---|---|---|
| Montants, traverses, pieds, bras | cotes de l'ancien modèle, contrôlées sur la figure 1 | `src/models/rack-tiges-dd/support.js` (constantes importées) |
| Haut du pied | 0,18 m | figure 6 |
| Montant | section forte jusqu'à 0,36 m du bas, puis section plus fine | figure 1 |
| Œillet d'ancrage | trou Ø 43 mm, à 48 mm derrière le montant | figures 5 et 6 |
| Angle posé | 78°, lu sur le niveau refait (`niveau-a-degres`) à l'étape 5 | PRO-DD-ST-008 |
| Tiges | tubes d'acier gras, surtout bruns, quelques corps gris-bleu, filets clairs | photos des étapes 13 et 14 |
| Vêtement et gants | rouge orangé, bandes argent lisérées de jaune, gants bleus à poignet clair | photo de l'étape 14 |

Repris de l'ancien modèle, sans changement de fond : étapes, notes, animations, chaînage des étapes, repères d'angles,
poses du travailleur, position des trous. Refait ici : toute la géométrie et les matières (support, tiges, chaînes, tendeur,
outils, travailleur, roche, treillis, boulons, plancher).

La page s'ouvre sur l'installation finie, cadrée sur le support (`view.cadre`) ; le montage se lance par son bouton.

Parois en écorché : paroi ou front de taille ne sont pas dessinés quand la caméra passe derrière eux (`ecorche`, chantier.js),
avec le treillis et les plaques qu'ils portent ; leur dos n'est donc pas modélisé. Treillis : nappe tendue sur les bosses, plaquée
au roc par les plaques seulement (photos des étapes 3, 8 et 13). Bois : une bande de texture par planche, la saleté s'arrête au joint.

Supposé : casque, lunettes, bottes et coupe de la combinaison (non visibles dans les pages) ; forme de la perceuse et du tournevis, épaisseur des tubes, usure, position exacte des trous des montants.
Décor de galerie et travailleur : schématiques, ils situent les étapes et ne reproduisent aucun chantier.
