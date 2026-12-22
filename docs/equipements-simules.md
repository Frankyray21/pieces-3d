# Équipements simulés (jeu Chantier Cubex ITH v60) dans le catalogue

Demande de François (2026-12-10) : ajouter au catalogue les équipements simulés du jeu Chantier Cubex v60
(dépôt `Frankyray21/Chantier-Cubex-ITH`), le compresseur R-55 et le surcompresseur R-55 Booster, avec leurs panneaux,
scénarios et démonstration ; rendu ultraréaliste, machine neuve et un peu sale ; une fiche « Simulation interactive »
avec lien vers le jeu pour chacun, et aussi pour les foreuses simulées (Cubex MRI 5200, Sandvik DU311 et DU311-T).

## Fiches du catalogue

- `compresseur-r55` : Compresseur simple R-55 (MRI), 17 lignes (P01).
- `surcompresseur-r55` : Surcompresseur R-55 Booster (Cubex/MRI), 17 lignes (P01).

Données : `public/equipment/<id>/data.json` (lignes tirées des pièces des pages autonomes : numéro, plan, matière,
poids, « d'après les plans » ou « forme simplifiée »). Page P01 et vignette : rendu du modèle (aucune page de plan publiée).

## Modèles 3D

`src/models/glb-pieces.js` charge un GLB dont chaque nœud de premier niveau est une pièce de la liste
(`src/models/compresseur-r55/index.js`, `src/models/surcompresseur-r55/index.js` : repère, nom du nœud, éclaté en po).
Dans Node (`scripts/check-models.mjs`), le GLB est lu sans ses textures.

GLB (`public/equipment/<id>/modele.glb`) : exportés des pages autonomes avec l'adresse `?neuve` (variante « machine neuve
et un peu sale » de `tools/compresseur-r55/src/main.js` et `tools/surcompresseur/src/main.js` : `neuf()` réduit
décoloration, éclats, rouille, huile, poussière et boue des textures dessinées par `salissure.js`). Régénérer :

    cd tools/compresseur-r55 && npm install && node build.mjs
    # ouvrir dist/index.html?neuve dans Chromium, puis await window.__scene.exportGLB() → brut.glb
    node tools/glb-catalogue.mjs brut.glb public/equipment/<id>/modele.glb public/equipment/<id>/modele.glb

`tools/glb-catalogue.mjs` (sans dépendance autre que three) garde un nœud par pièce, réunit les maillages d'une pièce
par matière (environ 90 maillages au lieu de 600), soude et compresse la géométrie (meshopt) et reprend les textures du
GLB actuel par nom de matière : une texture retouchée dans le GLB du catalogue n'est pas perdue. Pour repartir des
textures de `salissure.js`, passer par `npx @gltf-transform/cli optimize` avec `--join false --flatten false`.

## Simulation interactive

`src/ui/features/simulation.js` :

- carte « Simulation interactive » en tête de la page de l'équipement et fiche `#<équipement>.simulation` (ce qui est
  simulé, scénarios, où trouver la simulation, lien) pour `compresseur-r55`, `surcompresseur-r55`, `cubex-mri-5200`
  (jeu Chantier Cubex), `du311-std` et `du311` (simulateur DU, `?modele=du311t` pour la DU311-T) ;
- outil « Simuler » du dock (R-55 et surcompresseur) : panneau de commande du jeu dans le panneau latéral, ligne d'air
  couplée (R-55 → surcompresseur → foreuse, air de la console fermé, soufflage ou forage), scénarios notés,
  démonstration au doigt ; la pièce qui porte la commande de l'étape s'allume sur le modèle 3D.

Logique : `src/ui/features/simulation/machines.js`, copie sans changement de `js/equipements/machines.js` du jeu
(version 80 et les correctifs 7796640 et 529b5cc, à garder identique : quand le jeu le corrige, recopier le fichier sous
l'en-tête, et reprendre dans `simulation.js` ce qui change dans `js/equipements/simulateur.js` du jeu : la note et le
bouton entouré en dépendent). Meilleurs scores : `localStorage` `pieces3d.scoresEquipements.v1`. Le panneau suit celui du jeu : une étape défaite (cadenas retiré,
sectionneur remis à ON) ramène à cette étape, la panne demande l'essai de démarrage, une vérification se refuse machine en
marche, sans cadenas ou sous pression, et le bon bouton ne s'entoure qu'après une erreur ou avec « Montrer le bouton ».
Contrôle : `node scripts/check-equipements-simules.mjs` joue le vrai panneau (démarrer, arrêter, redémarrer, panne, à la
main et en démonstration, et 385 parcours avec une fausse manœuvre) ; avec `JEU=<dépôt du jeu>`, il compare aussi les deux `machines.js`.
Choix à confirmer (repris du jeu, pas dans les documents) : régulation du R-55 100–125 psi, soupape 150 psi ; booster
300–350 psi, soupape 380 psi, arrêt sous 45 psi d'entrée ; ordre des boutons ; temps accéléré environ ×4.
