# Films des foreuses (30 s chacun)

1. `export.mjs` (avec `page.js` et `vite.config.js`) exporte chaque modèle du catalogue en GLB, pièce par pièce.
2. `blender/` tourne dans Blender 5.3 : `prep.py` prépare l'équipement, `film.py <id>` bâtit la scène (réglages par
   foreuse dans `config.py`), `rendu.py` rend les images, `lance.py` enchaîne le tout.
3. `musique.py <id> sortie.wav` synthétise la musique et les effets, calés sur les images.
4. `montage.py <id> images.mp4 musique.wav sortie.mp4` ajoute l'étalonnage, les titres et les compteurs.

Les images et les films ne sont pas versionnés.
