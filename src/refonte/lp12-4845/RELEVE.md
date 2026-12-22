# Foreuse BTI LP12 (4845) : relevé de la refonte à neuf (Opus 5.6)

## Sources
Manuels BTI 2011076 (porteur), DR Fab GA035 (mât) et DR-0119, X-Spec 96-200 (tête), dessin 628-2450 (châssis de cassette),
plans hydrauliques et électriques, trois photos de la machine au front. Les photos d'atelier ne sont plus disponibles :
les places et couleurs qu'elles donnaient (écusson, jantes noires, disposition de la cassette, pose de transport) viennent
de la fiche `docs/unites/lp12-4845.md` et des encombrements relevés autrefois sur ces photos.

## Organisation
- `cotes.js` : repère (X vers l'avant, Y vers le haut, Z à droite, origine au sol sous l'articulation), essieux, bras, poses.
- Un dossier par groupe ; `porteur/` assemble P028, P001 (transport) et F001 (forage), les boyaux de tête et la saleté.
- Tracés calculés, à relancer si une tôle ou un orifice bouge : `porteur/boyaux-calcul.mjs` (bras, tête, stabilisateurs),
  `roulage/calcul-traces.mjs 750` (transmission) et `500 electrique`, `cassette/calcul-traces.mjs 340`.

## Règles demandées pour cette machine
Plaque d'ancrage d'un seul morceau à fentes ; pine glissée à travers la fente du bas, qui ressort ; couette de boyaux
qui repose et pend par son poids, jamais en arche libre.

## Supposé, faute de document
- Tracés de tous les boyaux et fils ; passage de la couette par-dessus le mât en transport.
- Ordre des quatre voies du swivel ; lignes des stingers, de l'extension et de la table arrêtées à la plaque de passage
  de la glissière (leurs orifices ne sont pas dessinés au manuel).
- Place de la bouteille d'extinction (aile droite) ; siège du passager sans accoudoirs (la largeur ne le permet pas).
- Orifice droit du refroidisseur d'huile et bouchon 53 du réservoir ; raccord 8 de P083 coudé, blocs 10 et 13 déplacés
  de quelques centimètres pour dégager le capot.
- Hauteur du mât en forage : axe à 1,26 m (environ 1 m estimé sur la photo).
