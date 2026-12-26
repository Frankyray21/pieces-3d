# Poubelle DD : relevé

Sources : plans 154011700 (P01, 1:5) et 0103001 (P02, 1:4).

- Écrites, poubelle : rayon de 7 1/8 po, 27 po de haut, fond en retrait de 3/16 po, cordon de 1/8 po des deux côtés du fond
  tout le tour. Couvercle : Ø 15 po, jupe de Ø int. 14 5/8 po, 1/8 po entre l'anneau et le dessus, poignée à 2 1/2 po du bord et
  4 1/2 po des bouts, soudures de 1/16 po.
- Mesurées : virole et fond de 1/8 po, joint de 1/32 po, encoches de 5/16 po, tenons de 3/16 po sortant de 1/16 po ; couvercle
  en 1/16 po, jupe de 4 po, anneau de Ø int. 13 7/8 po, poignée de 1 × 6 × 2 po.
- Supposées : profondeur cachée des encoches (5/16 po), bords du joint meulés de 0,028 po, méplats du roulage (dessinés dans la
  normale : rayon et planéité restent ceux des plans). Noir : demande du client (couleur en blanc aux plans).
- Joint de la virole laissé ouvert, comme au plan et dans la note de la page (l'ancien modèle y mettait un cordon).

Masses calculées sur les maillages, sans les cordons (acier à 0,2836 lb/po³) : poubelle 47,87 lb pour 47,9 ; couvercle 6,86 lb
pour 6,9.

Finition : les cases « couleur de surface » et « description du matériel » des deux plans sont vides ; `data.json` dit noir, à la
demande du client. La pièce est donc peinte (pas de calamine nue, qu'aucun document ne montre). Surface dans `tole.js` : peinture
satinée, poussière au pied et sur le dessus, essuyée autour de la poignée, traits de frottement de la jupe en haut de la virole,
rayures fines. Cette salissure est une interprétation (« neuf et un peu sale »), sans géométrie ajoutée.

Ronde 2 : faux-rond et voile retirés de la géométrie ; encoches raccordées sans arête libre ; soudures de la poignée à 1/16 po tout
le tour des pieds (cercle du symbole) ; terre haute d'un seul côté du pied. `check-poubelle-dd.mjs` contrôle maintenant ce modèle, avec les
cotes des plans écrites dans le script ; l'épaisseur de la poignée s'y lit sur la face plane, hors des arêtes adoucies de 0,014 po.
