# Modèle 3D web : compresseur simple R-55 (MRI)

Modèle 3D interactif (Three.js) du compresseur simple R-55, bâti à partir des plans PDF du dossier
`G:\DOCUMENTATION TECHNIQUE\35 COMPRESSEUR SIMPLE R-55`.

## Ouvrir le modèle

En ligne : https://frankyray21.github.io/pieces-3d/compresseur-r55/

La page publiée est `public/compresseur-r55/index.html` (un seul fichier autonome).

## Version 2 : rendu chantier ultraréaliste (2026-11-28)

- `src/salissure.js` : textures procédurales PBR (couleur, ORM, normales) d'après les photos de chantier :
  peinture rouge délavée et farineuse, éclats d'apprêt et d'acier, rouille, huile, coulées de crasse,
  éclaboussures et croûtes de boue grise séchée, poussière de roc.
- Chaque pièce reçoit automatiquement la variante selon sa hauteur : `bas` (sous le frame, boue épaisse),
  `mi` (éclaboussures), `haut` (crasse et poussière) ; le toit a la variante `dessus` (poussière).
- Détails ajoutés : soudures, boulons et rondelles, ailettes du bloc et du moteur, capot de ventilateur,
  pneus à crampons et jantes embouties, grille en métal déployé, manomètres gradués, voyant d'huile,
  soupape de sûreté, purge, presse-étoupes, boyau d'admission annelé, plaque signalétique.
- Aucune pièce nouvelle n'est inventée : seulement l'aspect et la quincaillerie des pièces déjà au modèle.

## Version 3 : d'après la photo de terrain (2026-11-29)

Photo de François (côté moteur) : moteur gris-vert à ailettes profondes avec anneau de levage, bloc rouge
huileux à ailettes serrées, garde-courroie jaune sale, et une ligne d'air (pièce « ligne ») : filtre Parker
(tête jaune, cuve grise), tuyauterie filetée galvanisée avec té et coudes, vanne à bille à actionneur bleu,
boyaux à tresse d'acier inoxydable vers le bloc et le réservoir. Emplacements et cotes approximatifs.

## GLB (mètres, Y en haut, origine au sol, même repère que l'ancien `r55.glb` du jeu)

- `public/compresseur-r55/r55.glb` : pour le jeu navigateur (meshopt + WebP, environ 4 Mo).
- `public/compresseur-r55/SM_Compresseur_R55_Unreal.glb` : pour Unreal (PNG/JPEG, sans compression meshopt).

Régénérer : bouton « GLB (jeu / Unreal) » de la page (ou `window.__scene.exportGLB()`), puis
`npx @gltf-transform/cli@4.1.1 optimize brut.glb r55.glb --compress meshopt --texture-compress webp --texture-size 1024`.

## Contenu de ce dossier (tools/compresseur-r55)

- `src/main.js` : le code du modèle (géométrie, pièces, interface).
- `src/template.html` : la page (mise en page, boutons, styles).
- `build.mjs` et `package.json` : pour régénérer `index.html` après une modification.

## Régénérer après une modification

Il faut Node.js. Dans ce dossier :

    npm install
    node build.mjs

Le nouveau fichier sort dans `dist/index.html` : le copier dans `public/compresseur-r55/index.html`.

## Sources et fidélité

Pièces d'après les plans (cotes reprises des PDF) :

| Pièce | N° | Plan |
|---|---|---|
| Frame R-55 | 351233100 | FRAME/351233100.pdf |
| Structure | 35283110 | FRAME/35283110.pdf |
| Poutres | 35283130, 35283131 | FRAME/35283130.pdf |
| Plaques de toit | 35283132 | FRAME/35283132.pdf |
| Anneaux de levage | 0106037 | FRAME/35283110.pdf |
| Jacks assemblés | 35060501 | PLATE JACK/35060501.pdf |
| Boîte à cadrans | 3110010 | BOITE CADRAN/3110010.pdf |
| Support compresseur | 352100300 | FRAME/SUPPORT COMPRESSEUR PROT/352100300.pdf |

Formes simplifiées (aucun plan dans le dossier R-55, position prise sur la vue générale 35290000) :
bloc compresseur, moteur électrique, garde-courroie, réservoir d'air, boîte électrique 1418N4SSM8,
admission d'air (détail A). Le diamètre des roues (essieu 3110110-ASS) est estimé ; le timon vient
de la vue iso Forcetech P015125.

Unités du code : pouces. X = longueur, Y = hauteur (0 = dessus du frame), Z = largeur.

## Pistes pour la suite

- Remplacer le garde-courroie, le support et la pompe par les plans de `65 COMPRESSEUR`.
- Ajouter le plan de la roue 3115010 pour corriger le diamètre des roues.

