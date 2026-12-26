# Artefacts 3D des foreuses

Une page autonome par foreuse, à publier comme artefact claude.ai : même visionneuse et mêmes modèles que le site
(`src/viewer`, `src/refonte/<id>`), sans le reste du catalogue.

- `foreuses.mjs` : foreuses, vues et noms français des grands ensembles.
- `page.html`, `page.css`, `page.js` : la page commune.
- `LIENS=<liens.json> node scripts/build-artefacts-3d.mjs [<id> ...]` écrit `dist-artefacts-3d/<id>.html`.

Un artefact ne suit pas le site : après un changement de modèle, refaire la page et la publier par-dessus la précédente.
