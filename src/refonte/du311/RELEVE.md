# DU311-TVK (chenilles) : relevé général

Refaite à neuf le 22 décembre 2026 d'après le manuel de pièces 10680 (feuilles P010 à P414) et les photos du manuel
d'utilisation. Un dossier par famille dans `../_du311/`, chacun avec son `RELEVE.md` (cotes, prises, suppositions) ;
règles communes dans `../_du311/CONTRAT.md`. Montage : `../_du311/chassis-tvk/` (P186, P010) et `avance-tvk/` (P032).

- Boyaux : 281 sur la machine, dont 183 tracés par `chassis-tvk/calculer.mjs` d'après les schémas P418 (air) et P424
  (hydraulique). Après un déplacement de pièce ou de prise : `calculer.mjs`, puis `retoucher.mjs`, puis l'audit.
- Audit P010 : 547 bouts sur 562, aucune traversée. Les 15 LIBRE : 10 raccords coudés posés sur leur orifice que
  l'outil ne suit pas (dévidoir P198, P350, P222, P238), 2 ouverts au manuel (évent P250, pistolet à graisse), 3 à revoir.
- Supposé : le trajet des boyaux du châssis (aucune feuille ne le donne), l'affectation des ports de la cloison, les
  places de P162, P224 et des autocollants, le noir de la tête et des moteurs, le gris du Deutz.
- À reprendre : coude d'huile de P224 dans le longeron, aspiration près de P350, graisse de P368 dans une tôle,
  46 contacts entre boyaux (5 de plus de 6 mm), quelques boucles trop hautes au-dessus du pont.
