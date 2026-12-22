# Modèle 3D web : surcompresseur R-55 Booster (Cubex) — version 2

Modèle 3D interactif (Three.js) du **CUBEX/MRI R-55 BOOSTER RECIPROCATING** : le surcompresseur alternatif
(moteur 75 HP, bloc à deux cylindres en V, garde-courroie, réservoir) monté dans sa remorque R-55.

En ligne : https://frankyray21.github.io/pieces-3d/surcompresseur/

## Source

Manuel de pièces ForceTech / Machines Roger P15125-MRI, section 2 « Booster reciprocating »
(`G:\DOCUMENTATION TECHNIQUE\10 FOREUSES ITH(CUBEX)\Cubex MRI R55 Booster Reciprocating….pdf`, 11 p.).
Captures des pages F02 à F05 dans `/mnt/project-files/dessins-ith/captures/` (R55Booster_PartsManual_*).

- F03 : cotes hors-tout 3928,05 x 1541,45 (2056,25 aux manivelles) x 2018,22 mm ; timon → essieu 2653,45 mm ;
  essieu → arrière 1274,60 mm ; voie 1463,23 mm ; moteur 1000 V 50 Hz 75 HP ; 700 pi³/min à 90 psi ;
  350 psi max ; 4600 lb vide ; numéro de série sur la plaque (non publié).
- F04 : cadre 5000084, plancher 5000082, vérins 3112815 + manivelles 3110908, essieu 5000205,
  moyeux 35270204-2, pneus 5002608, timon, œil 0100100, cales 5000189, boîtier de commande 0300030-ASS.
- F05 : admission 5000020, boyaux tressés, bloc booster, volant, garde moteur/compresseur, support,
  réservoir, soupape, vannes 1 po et 2 po, moteur 75 HP, poulie, régulateur d'eau, bloc de distribution,
  extincteur.

Les autres cotes (position des pièces dans la cage, diamètres) sont mesurées à l'échelle sur les vues
F03 ; pastille orange = forme simplifiée. Pages pas encore copiées : F06 échappement, F07 cadre,
F08 schéma d'air, F09 schéma électrique (à lire pour la v3).

## Fichiers

- `src/main.js` : géométrie (pouces ; X = longueur, +X = bout du timon ; Y = 0 au dessus du plancher ;
  côté -Z = garde-courroie). Textures d'usure : `src/salissure.js` (reprises du R-55).
- `public/surcompresseur/index.html` : page publiée ; `public/surcompresseur/SM_Surcompresseur_R55_Booster.glb` :
  GLB en mètres, Y en haut, origine au sol (Unreal et jeu).
- La v1 (patin ouvert, sans plans) est archivée : `tools/surcompresseur-v1-archive`,
  `public/surcompresseur/archive-v1/`.

## Régénérer

    ln -s ../../node_modules node_modules   # ou npm install
    node build.mjs
    cp dist/index.html ../../public/surcompresseur/index.html

GLB : bouton « GLB (jeu / Unreal) » de la page, ou `window.__scene.exportGLB()`.
