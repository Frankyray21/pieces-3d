# Artefacts 3D des foreuses

Une page autonome par foreuse, à publier comme artefact claude.ai : même visionneuse et mêmes modèles que le site
(`src/viewer`, `src/refonte/<id>`), sans le reste du catalogue.

- `foreuses.mjs` : foreuses, vues et noms français des grands ensembles.
  Aussi : note de réalisme, course de la tête, foreuses réelles (`reelle()`, au numéro de la machine).
- `systemes.js` : range boyaux et pièces par système (eau, air, rotation…), par règles sur leurs noms.
- `mouvement.js` : la tête va et vient sur le mât ; les boyaux accrochés plient, leurs raccords suivent.
- `meca/` : mécanismes intérieurs animés (`liste.js` dit lesquels par foreuse). Schémas de principe, pas des cotes.
  `places.js` dit dans quelle vraie pièce va chacun, `placer.js` l'y pose dans la foreuse transparente ; un mécanisme sans place se montre seul.
- `page.html`, `page.css`, `page.js` : la page commune.
- `LIENS=<liens.json> node scripts/build-artefacts-3d.mjs [<id> ...]` écrit `dist-artefacts-3d/<id>.html`.
  Sans `LIENS`, le menu « Autres foreuses » est vide ; les liens restent hors du dépôt, qui est public.

Un artefact ne suit pas le site : après un changement de modèle, refaire la page et la publier par-dessus la précédente.
