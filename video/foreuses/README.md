# Films des foreuses (30 s chacun)

1. `export.mjs` (avec `page.js` et `vite.config.js`) exporte chaque modèle du catalogue en GLB, pièce par pièce.
2. `blender/` tourne dans Blender 5.3 : `prep.py` prépare l'équipement, `film.py <id>` bâtit la scène (réglages par
   foreuse dans `config.py`), `rendu.py` rend les images, `lance.py` enchaîne le tout.
3. `musique.py <id> sortie.wav` synthétise la musique et les effets, calés sur les images.
4. `montage.py <id> images.mp4 musique.wav sortie.mp4` ajoute l'étalonnage, les titres et les compteurs.

Les images et les films ne sont pas versionnés.

## Version « comment ça marche » (STM-1500)

Cinq plans en coupe (moteur et pompes, circuit d'huile, vérin d'avance, tête, mandrin) remplacent l'assemblage et la galerie.

1. `export.mjs` : sous-ensembles P069, P010, P048 et P052, nommés `stm-pompes`, `stm-foreuse`, `stm-tete`, `stm-mandrin` ; puis `prep.py`.
2. `blender/meca.py` : scène (images 49 à 504) et repères des libellés (`films/stm-1500-meca.json`) ; `rendu.py` pour les images.
3. Film intermédiaire : images 1-48 du premier film, 49-504 de `meca.py`, puis 481-696 du premier film.
4. `reperes_stm.py`, `musique_meca.py`, `montage_meca.py`.

Schémas de principe (absents du manuel) : dedans du moteur, des pompes, de la boîte de vitesses et du moteur hydraulique ; sens « les ressorts serrent, l'huile desserre » du mandrin.

## Films longs (82 s, sans aucun texte)

Images 1 à 384 du premier film, 1 248 images de mécanismes (six tableaux, deux angles chacun), puis images 385 à 720 du premier film.

1. `blender/meca_<id>.py` bâtit `films/<id>-long.blend` avec les outils de `blender/atelier.py` (coupes, engrenages, vérins, pompes, huile). La Cubex 5200 et
   la DU311 sur roues passent par le script de la 6200 et de la DU311. En tête de chaque script : les feuilles du manuel utilisées et les schémas de principe.
2. `blender/rendu.py` rend les images (`rendus/<id>-long`) ; `sh enc-long.sh <id>` les assemble avec celles du premier film.
3. `musique_longue.py <id> sortie.wav`, puis `montage_long.py <id> images.mp4 musique.wav sortie.mp4 1,217,457,649,889,1057,1248`.

La STM-1500 garde son propre `blender/meca.py`.
