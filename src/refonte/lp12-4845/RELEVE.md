# Foreuse BTI LP12 (4845) : relevé de la refonte à neuf (Opus 5.6)

## Sources
Manuels BTI 2011076 (porteur), DR Fab GA035 (mât) et DR-0119, X-Spec 96-200 (tête), dessin 628-2450 (châssis de cassette),
plans hydrauliques et électriques, trois photos de la machine au front. Les photos d'atelier ne sont plus disponibles :
les places et couleurs qu'elles donnaient (écusson, jantes noires, disposition de la cassette, pose de transport) viennent
de la fiche `docs/unites/lp12-4845.md` et des encombrements relevés autrefois sur ces photos.

## Organisation
- `cotes.js` : repère (X vers l'avant, Y vers le haut, Z à droite, origine au sol sous l'articulation), essieux, bras, poses.
- Un dossier par groupe ; `porteur/` assemble P028, P001 (transport) et F001 (forage), les boyaux de tête et la saleté.
- Tracés calculés, à relancer si une tôle ou un orifice bouge : `porteur/boyaux-calcul.mjs 900` (4 minutes ; bras, tête, stabilisateurs),
  `roulage/calcul-traces.mjs 750` (transmission) et `500 electrique`, `cassette/calcul-traces.mjs 340`.
  Puis `calcul-cordes.mjs` (35 s) : cordes simulées de `raccords.js`, rangées dans `cordes.js` ; une corde absente du fichier est
  simulée à l'ouverture (juste, mais lente).
- `raccords.js` : raccords sertis JIC aux proportions du catalogue (zinc terni) et boyau dont les anneaux suivent la courbure.
  Mêmes places que `_commun/raccords.js` : les tracés restent bons.
- `tole.js` : tôles chanfreinées (tous les profils extrudés du dossier passent par elle). `soudure.js` : cordons de soudure.
- `habillage.js` : entoure chaque vue ; étiquette les boyaux (`SANS`), réunit les circuits et préfixe par `lp-` ceux que la légende
  de l'outil Circuits prendrait pour ceux d'une autre machine.
- Avant de la tête : mêmes couleurs en transport et en forage (photos) : mandrin rouge, serre-tiges noir terni, plaque en acier brut
  (`N.plaqueUsee` en transport, `N.plaqueBrute` au front). Les feuilles P014, P022, P023 seules gardent la peinture d'atelier.
- Mât, stingers et leur support noircis en transport comme au front (`porteur/forage.js`) : sur les photos, la glissière est une longue pièce
  sombre et la tête rouge est posée dessus. Moteur électrique bleu terne, ailettes empoussiérées ; tôles sans plages plus ou moins vernies (`EGAL`).
- Manchon d'échappement (`moteur/base.js`) : tissu aluminé froissé, plis doux et trame fine (photo du compartiment moteur).
- `raccords.js` donne à chaque boyau `hose` l'une de quatre gommes noires, tirée de sa place, et ouvre les coudes plus serrés que 6,5 rayons.
- Bras et mât allégés à 2 mm dans la machine entière (`allegerObjet`, `porteur/index.js`) ; `soudure.js` : cordons d'au moins 13 mm en vue d'ensemble.
- `porteur/boyaux-formes.js` : couette (bande de textile enroulée en spirale, maillage qui suit les lèvres) et boyaux de la tête.
- `fusion.js` : fusion rapide des maillages ; `commun.js` garde une seule géométrie par forme et cotes identiques (ouverture plus courte).
- Boyaux noirs mats, raccords zingués clairs : `raccords.js` ; `porteur/forage.js` (GOMMES) y retient la poussière.
- Culasse, cache à quadrillage, bossages et portes du bloc : dessin de la page 8 (moteur 3054, « very similar » au C4.4).
- Contrôle : `scripts/audit-raccords.mjs --eq lp12-4845 P001` puis `F001` : 444 bouts sur 444, rien d'autre.

## Règles demandées pour cette machine
Plaque d'ancrage d'un seul morceau à fentes ; pine glissée à travers la fente du bas, qui ressort ; couette de boyaux
qui repose et pend par son poids, jamais en arche libre.

## Supposé, faute de document
- Cadre de fer plat derrière le boîtier électrique arrière (P065) : le manuel ne montre pas sa fixation.
- Tracés de tous les boyaux et fils ; passage de la couette par-dessus le mât en transport.
- Ordre des quatre voies du swivel ; lignes des stingers, de l'extension et de la table arrêtées à la plaque de passage
  de la glissière (leurs orifices ne sont pas dessinés au manuel).
- Câble de la sonde de température du réservoir : contourne la cuve par l'arrière, deux colliers. Fils du côté du turbo : d'après la
  photo pour les couleurs, tracés supposés.
- Place de la bouteille d'extinction (aile droite) ; siège du passager sans accoudoirs (la largeur ne le permet pas).
- Orifice droit du refroidisseur d'huile et bouchon 53 du réservoir ; raccord 8 de P083 coudé, blocs 10 et 13 déplacés
  de quelques centimètres pour dégager le capot.
- Hauteur du mât en forage : axe à 1,26 m (environ 1 m estimé sur la photo).
