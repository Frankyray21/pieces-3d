# Relevé : clés à tuyau droites, 6 à 60 po

Sources : fiche P001 (cotes par grandeur), `data.json`, textures de référence de la clé de 18 po (contours, matières, marque).

| Cote | Origine |
|---|---|
| Longueur, largeur de tête, épaisseur à l'écrou, poids, capacité | écrites sur la fiche (la fiche dit lesquelles y sont estimées : 6 po, épaisseur de la 8 po, longueur de la 60 po) |
| Contour du crochet, tige à gorge ovale, joue et goupille, manche creusé, œil en goutte, écrou à deux bandes | formes relevées sur la texture de référence |
| Proportions des pièces entre elles (dents à 0,112 L du bout, tige 0,26 W, boîtier 0,5 W, écrou 0,27 W) | mesurées à l'œil sur la référence, supposées pour les autres grandeurs |
| Longueur de la tige filetée | supposée : elle reste dans l'écrou à la capacité maximale (diamètre extérieur normalisé du tuyau) |
| Pas du filet (0,052 W), 11 dents par mâchoire, cannelures de l'écrou | supposés |
| Chape sous l'écrou : deux joues venues du manche, de part et d'autre de la tige ; l'écrou est pris entre elles et le boîtier | principe de l'outil ; forme et épaisseur supposées (P001 ne donne que des cotes) |

- **Masse** : fonte 7,1, acier 7,85 g/cm³. Pour chaque grandeur, `k` (section du manche) et `e` (épaisseur de la tête) de
  `forme.js` sont réglés pour rejoindre le poids de la fiche : écart de 1 % au plus (la tige est comptée une seule fois : le corps est maillé plein autour d'elle dans la tête).
- **Mâchoires** : P001 les montre entrouvertes de 0,07 W pour qu'on voie les dents ; la longueur de la fiche est tenue
  dans cette position. `geometries(taille, ouverture)` écarte réellement la mâchoire mobile.
- **Marques** : « RIDGID » et la grandeur en relief dans la gorge du manche. Le fabricant et la grandeur sont au dossier ;
  l'emplacement et le dessin des lettres sont supposés.
- Le maillage et les textures de Poly Haven ne servent plus : aucune image chargée. Il n'y a pas de clé de 12 po au dossier.
- **Filet** : hélicoïdal, sur une barre ronde aplatie ; l'écrou est fileté au même pas et engagé.
- **Crochet** : contour exact à arêtes arrondies (`forger`), sans grille. Les pièces coulées restent maillées sur grille.
- **Matières** : `../_cles/matiere.js` (bruits calculés, sans image) ; éclats de quelques millimètres, seulement où l'outil porte
  (bout du manche, œil, coins de la tête, bord de la fenêtre de l'écrou) ; chaque grandeur a sa graine.
- L'export pour moteur de jeu (`unreal/`) et la fiche P001 (« Limites ») parlent encore de l'ancien modèle.
