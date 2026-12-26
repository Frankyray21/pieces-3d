# Relevé : clés à tuyau droites, 6 à 60 po

Sources : fiche P001 (cotes par grandeur), `data.json`, textures de référence de la clé de 18 po (contours, matières, marque).

| Cote | Origine |
|---|---|
| Longueur, largeur de tête, épaisseur à l'écrou, poids, capacité | écrites sur la fiche (la fiche dit lesquelles y sont estimées : 6 po, épaisseur de la 8 po, longueur de la 60 po) |
| Contour du crochet, tige à gorge ovale, joue et goupille, manche creusé, œil en goutte, écrou à deux bandes | formes relevées sur la texture de référence |
| Proportions des pièces entre elles (dents à 0,112 L du bout, tige 0,26 W, boîtier 0,5 W, écrou 0,27 W) | mesurées à l'œil sur la référence, supposées pour les autres grandeurs |
| Longueur de la tige filetée | supposée : elle reste dans l'écrou à la capacité maximale (diamètre extérieur normalisé du tuyau) |
| Pas du filet (0,052 W), 13 dents par mâchoire, cannelures de l'écrou | supposés |
| Manche en I : ailes à bord net (arrondi de 0,24 fois la demi-épaisseur), gorge aux deux tiers de la profondeur, parois en dépouille, couture de moulage au milieu du chant | principe d'une pièce de fonte ; valeurs supposées (la fiche ne donne que des cotes hors tout) |
| Jeu noir et lèvre usée autour de la tige, au-dessus du boîtier | principe de l'outil (la tige coulisse) ; largeur supposée ; dessiné par la matière, pas creusé. Le ressort du boîtier n'est pas au dossier : il n'est pas montré |
| Chape sous l'écrou : deux joues venues du manche, de part et d'autre de la tige ; l'écrou est pris entre elles et le boîtier | principe de l'outil ; forme et épaisseur supposées (P001 ne donne que des cotes) |

- **Masse** : fonte 7,1, acier 7,85 g/cm³. Pour chaque grandeur, `k` (section du manche) et `e` (épaisseur de la tête) de
  `forme.js` sont réglés pour rejoindre le poids de la fiche : écart de 1 % au plus (la tige est comptée une seule fois : le corps est maillé plein autour d'elle dans la tête).
- **Mâchoires** : chaque clé de P001 est à sa propre ouverture (0,07 à 0,34 W, voir `OUVERTE` dans `index.js`), toujours en deçà de
  sa capacité ; la fiche donne la longueur « fermée », tenue à 0,07 W (clés de 8, 14 et 48 po) et dépassée d'autant par les autres. `geometries(taille, ouverture)` écarte réellement la mâchoire mobile.
- **Marques** : « RIDGID » et la grandeur en relief dans la gorge du manche. Le fabricant et la grandeur sont au dossier ;
  l'emplacement et le dessin des lettres sont supposés.
- Le maillage et les textures de Poly Haven ne servent plus : aucune image chargée. Il n'y a pas de clé de 12 po au dossier.
- **Filet** : hélicoïdal, sur une barre ronde aplatie ; l'écrou est fileté au même pas et engagé.
- **Crochet** : contour exact à arêtes arrondies (`forger`), sans grille. Les pièces coulées restent maillées sur grille.
- **Matières** (`matiere.js`, bruits calculés, sans image) : émail rouge brillant sur grain de fonte ; crochet et tige forgés, bronzés
  presque noirs ; dents usinées plus claires ; écrou d'acier au moletage net. L'émail saute par plages où l'outil porte (œil, bout du
  manche, coins de la tête, lèvre du boîtier) ; le dessus des lettres est frotté jusqu'au métal, donc lisible. Couleurs supposées : la
  fiche n'a pas de photo. L'arrondi des ailes est recalculé au pixel (attributs aProf et aZone) : le maillage n'a pas grossi.
- Le support à clés (`support-pipewrench`) montre les mêmes clés : il change avec elles.
- L'export pour moteur de jeu (`unreal/`) et la fiche P001 (« Limites ») parlent encore de l'ancien modèle.
