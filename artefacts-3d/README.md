# Artefacts 3D des foreuses

Une page autonome par foreuse, à publier comme artefact claude.ai : même visionneuse et mêmes modèles que le site
(`src/viewer`, `src/refonte/<id>`), sans le reste du catalogue.

- `foreuses.mjs` : foreuses, vues et noms français des grands ensembles.
  Aussi : note de réalisme, course de la tête, foreuses réelles (`reelle()`, au numéro de la machine).
- `systemes.js` : range boyaux et pièces par système (eau, air, rotation…), par règles sur leurs noms.
- `mouvement.js` : la tête va et vient sur le mât ; les boyaux accrochés plient, leurs raccords suivent.
- `meca/` : mécanismes intérieurs animés (`liste.js` dit lesquels par foreuse). Schémas de principe, pas des cotes.
  `places.js` dit dans quelle vraie pièce va chacun, `placer.js` l'y pose dans la foreuse transparente ; un mécanisme sans place se montre seul.
  Champs d'une place : `p` (vraie pièce), `x`/`y` (sens), `morceaux` (moteur sur moteur, chaque pompe sur sa pompe), `ech` (entraxe réel de deux arbres),
  `rond` (arbre sur arbre), `tranche` (un bout d'une pièce d'un seul tenant), `patte` et `oeils` (vérin debout, vérin à deux œillets), `reseau` (circuit complet),
  `libre` ou `haut` (rien au modèle : le mécanisme flotte et la page le dit). L'huile circule dans les boyaux du modèle dont un bout touche la vraie pièce.
  Les commandes ont leur vrai type de banc (centre ouvert, centre fermé, détection de charge) quand le manuel ou la notice le donne (`commandes.js`).
  `complet.js` ajoute les composants hydrauliques des leçons (`lecons/`) et le trajet du fluide, suivi en tronçons, comme dans les boyaux, dans les carters transparents.
  `electricite.js` : alimentation électrique, du vrai coffret au vrai moteur (étapes de la leçon ; 1000 V pour la 5200, selon son manuel).
  `ajouts.js` : pompe à eau de la STM-1500 sur une tub, à la demande de François ; la tub et ses boyaux sont supposés, et montrés seulement en mode Mécanismes.
- `page.html`, `page.css`, `page.js` : la page commune.
- `LIENS=<liens.json> node scripts/build-artefacts-3d.mjs [<id> ...]` écrit `dist-artefacts-3d/<id>.html`.
  Sans `LIENS`, le menu « Autres foreuses » est vide ; les liens restent hors du dépôt, qui est public.

Un artefact ne suit pas le site : après un changement de modèle, refaire la page et la publier par-dessus la précédente.

## Leçons sur les mécanismes

`lecons/` : page éducative « Mécanismes des foreuses » (41 leçons, quiz ; circuit de commande de six foreuses d’après leurs schémas : données dans `meca/schemas.js`, dessin et logique dans `meca/coffrets.js`, leçon dans `lecons/commande.js` ; alimentation 600 V dans `meca/electricite.js` ; pompe de la STM-1500 sur une tub à eau supposée dans `meca/ajouts.js` ; toucher la 3D explique le mécanisme ou la pièce ; passages des bancs de commande dans `meca/commandes.js` ; chaque mécanisme s'ouvre animé à sa place dans la machine pâle, étapes et repères compris ; « Voir seul » l'isole ; « Voir la foreuse 3D » la montre pleine ; « Plein écran » donne toute la place à la 3D, l'étape s'expliquant dans la carte ; `oSur` donne à une leçon la construction propre à une foreuse, `meca/positionneurs.js` et `meca/boite-vitesses.js` compris ; vue d'ouverture : la foreuse entière avec tous ses mécanismes et l'huile de ses vrais boyaux). `node Les catégories (`FAMILLES` de `lecons.js`) se montrent une à la fois sur la foreuse entière : `ouvrirCategorie()` et `trier()` dans `page.js` ; un mécanisme touché reste seul (`habiller()`). Les boyaux qui mènent au choix y coulent : règles par leçon et par foreuse dans `lecons/boyaux.js`, lues dans les étiquettes des boyaux du modèle.
scripts/build-lecons-mecanismes.mjs` écrit `dist-artefacts-3d/mecanismes.html`. Les textes, les statuts (confirmé, probable, à vérifier),
les feuilles et les sources sont dans `lecons/lecons.js` ; les mécanismes 3D viennent de `meca/`, communs aux artefacts des foreuses.
`lecons/ouverture.js` : la foreuse garde ses vraies matières et s'ouvre en coupe entre l'œil et chaque mécanisme (calcul dans le programme graphique, suit la caméra) ; un boyau choisi se devine à travers la tôle. Le bouton « Translucide » rend toute la foreuse transparente (`vetir()` de `page.js`). `lecons/boyaux.js` : boyaux de chaque mécanisme et fiche du boyau touché (contenu, départ, arrivée, dimensions mesurées, rôle).
Le fluide (huile, eau, air) se suit dans le mécanisme rendu transparent (`suivre()` et `vitrer()` de `meca/outils.js`) ; son trajet écrit est dans `TRAJETS` (`lecons.js`).
La place sur la machine est calculée d'après les « link » de `public/equipment/<id>/data.json`, ou donnée à la main dans `lecons.js`.
