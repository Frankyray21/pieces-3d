# Clé à tube N : relevé

- Écrit (fiche, P02) : tube Ø 55,6 mm ; articulations à 59,1 et 51,0 mm du centre ; crochet 22 mm, joues 8, fourche 23,
  liaison 39, manche 19 × 35 mm (31 au bout), âme de 8 ; sabot de 124° × 16 mm ; crochet de 157° × 19 mm ; ergot 13 × 8 mm.
- Mesuré sur P02 (0,17 mm par pixel, à l'échelle du tube) : contour de la tête du manche, coche et sa dent, trou d'accrochage.
- Vu sur la photo du client (P01) : boulon, rondelle, écrou et filet qui dépasse, axe à tête ronde, arêtes de forge rondes,
  creux du manche à bouts arrondis, pion rond (Ø 8 mm, saillie de 3,8 mm) sur la face du manche, 25 mm sous l'axe, du côté de
  l'écrou. Le pion fait partie du repère 1 ; son rôle est inconnu.
- Supposé : longueur du manche (450 mm de l'axe au bout), dos de la clé, bout maté de l'axe, forme de la coche, nombre et place
  des dents de carbure, congés et dépouilles, 13 filets au pouce. Marque et trace de peinture bleue : non faites.
- Creux du manche : bout oblique côté tête (P02), arêtes franches ; tête de l'axe basse et ronde (Ø 22 mm) ; dents en saillie de
  0,9 mm dans une brasure débordante. Boulon, rondelle et écrou plus clairs que le corps, mâchoires plus claires et luisantes que
  le manche (P01) ; tête et écrou à six pans chanfreinés, de grandeur courante pour 1/2 po (19 mm sur plats, supposé).
- Surface placée à l'œil d'après P01 (`_tubes/grain.js`, réglage `forge`, propre à cette clé) : peau de forge inégale, film
  d'huile, arêtes usées partout mais jamais pareil, faces de prise striées autour du tube, graisse sombre dans les angles.
- Mécanisme : `scripts/check-cle-a-tube.mjs` contrôle ce modèle ; les contours sont lus dans les champs des pièces
  (`mesures.js`). Il a fait corriger le fond de la coche (jeu de 0,15 mm, maintenant en contact), le haut du nez du manche (passait à
  0,7 mm du tube) et le début de l'arc du crochet (16° au lieu de 14).
- Masse du modèle : 2,8 kg (la page P02, une image, dit encore 2,7 kg).
