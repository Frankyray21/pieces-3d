# DU311 sur roues : relevé général

Refaite à neuf le 22 décembre 2026 d'après le manuel de pièces 10703 (feuilles P010 à P488, schémas P492 à P512) et les
photos du manuel d'utilisation. Un dossier par famille dans `../_du311/`, chacun avec son `RELEVE.md` ; règles communes
dans `../_du311/CONTRAT.md`. Montage : `../_du311/chassis-std/` (P208, P164, P010) et `avance-std/` (P028).

- Boyaux : liste du châssis dans `chassis-std/liens.js`, sources page par page dans `chassis-std/SCHEMA.md` (146 liens lus,
  114 déduits). La feuille P500 (schéma avance et carrousel) est blanche dans le manuel : les boyaux du mât sont déduits
  des orifices et de la version à chenilles.
- Audit P010 : 378 boyaux, 744 bouts sur 756, aucune traversée ; 10 LIBRE, 2 DÉSAXÉ, 7 PLI. Distance de chaque LIBRE à sa
  pièce dans `chassis-std/RELEVE.md` (outil `outils/preuve-bouts.mjs`) ; seul le collier d'accumulateur P234 reste à 13,8 mm.
- Encore visible : 7 croisements entre boyaux (25 mm au pire), P380.drain_100 et P292.ventilateur_3 dans une pièce voisine,
  gaine du mât trop régulière (diamètre et contenu supposés), boucles inégales à l'articulation.
- Supposé : trajets des boyaux, affectation des tranches du banc P140, sens A/B de plusieurs vérins, LS du pont avant,
  place de P390 et de quelques petits ensembles.
