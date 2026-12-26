# Modèles refaits à neuf par Opus 5.6

Demande de François (2026-12-21) : refaire les 3D à partir de zéro, d'après les documents de référence, et indiquer
clairement les modèles faits par Opus 5.6.

- Un dossier par équipement : `src/refonte/<id>/index.js`. Export par défaut : les builders (`{ P001: (api) => … }`),
  comme dans `src/models/<id>/index.js` ; tous les assemblages que l'ancien modèle montrait doivent y être.
- Export `refonte` : `{ date: 'AAAA-MM-JJ', sources: '…', usure: { vue: 'P001', options: { neuve: true } } }`. `usure`
  (facultatif) : saleté posée sur la vue d'ensemble par `usureCubex` (src/viewer/usure.js).
- Dès que le dossier existe, le catalogue montre ce modèle à la place de l'ancien, avec la mention « Modèle 3D fait par
  Opus 5.6 » (src/data/refonte.js). L'ancien modèle reste dans `src/models/` : les unités réelles et les simulateurs
  s'en servent encore.
- Contrôle : `node scripts/check-models.mjs --eq <id> --qty` prend le modèle refait ; `--ancien` force l'autre.
