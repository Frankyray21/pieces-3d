# Vidéo explicative de la Simulation (STM-1500 et DR1500-U) : sécurité de l'enceinte et récupération de la carotte

Vidéo sans son, 1280×720, H.264, faite image par image à partir de la Simulation (version b53ac7a), sans filmer en
temps réel : l'horloge de la page est pilotée (`performance.now` et `requestAnimationFrame` remplacés, voir
`commun.cjs`), chaque image avance l'heure de la page d'un pas fixe puis la page est capturée en JPEG. Une machine
lente ou chargée ne change donc rien au mouvement, seulement au temps de rendu.

Contenu, dans l'ordre :
1. Étape 1 de la STM-1500, vue « Porte » : le foreur dit à l'aide-foreur de sortir, l'aide-foreur sort, ferme la porte
   et pousse le verrou (voyant vert) ; vue « Ensemble » : la rotation démarre.
2. Coupe du trou agrandie pendant le forage : la carotte entre dans le tube intérieur.
3. Séquence de la coupe : chapitres 11 à 14 (overshot qui descend et accroche la lance, verrous qui se replient, tube
   plein qui remonte), puis 17 à 19 (tube vide posé sur la bague d'appui et verrouillé).

## Faire la vidéo

```
npm run build && npx vite preview --port 4173            # dans le dépôt
NODE_PATH=/opt/node-tools/node_modules node rendu.cjs    # images dans /tmp/video-simulation/img (+ journal)
./montage.sh /tmp/video-simulation sortie.mp4            # titres (titres.py), cartes de début et de fin, encodage
python3 planche.py sortie.mp4 /tmp/video-simulation/titres.ass dossier/   # 6 images-clés et planche
```

Variables de `rendu.cjs` : `PORT`, `OUT`, `W`/`H` (fenêtre, 960×540 par défaut, agrandie à 1280×720 au montage),
`FPS` (12), `SEGS` (segments à faire, ex. `1` ou `2,3`), `LIMITE` (heure limite du rendu, en ms depuis 1970 : la
cadence de chaque plan est alors ajustée au temps qui reste, 3 images/s au moins ; la durée de chaque image est notée
dans le journal et respectée au montage), `ESSAI=1` (images fixes de contrôle, puis attente du fichier `OUT/GO`).
`fusion.py` réunit des segments faits par plusieurs rendus (ex. segment 1 refait à 12 images/s).

`MACHINE=dr1500-u` (variable lue par `rendu.cjs`, `titres.py`, `montage.sh` et `planche.py`) fait la même vidéo pour
la DR1500-U (carottier NQ) : page `#dr1500-u`, nom sur la carte de début, foreur à la télécommande, règle de la carte
de fin avec l'exception du dead man (mettre `FIN=5.5` pour la lire). `rendu.cjs` lit la chronologie de l'étape 1 dans
la page (`m.chrono` et changements de la ligne « en ce moment », fichier `OUT/chrono.json`) : la durée des plans et
les titres de l'étape 1 s'y calent. `PLAN_SEQ` (JSON) choisit les chapitres de la Séquence et leur durée.

```
MACHINE=dr1500-u OUT=/tmp/videodr PLAN_SEQ='[[11,0.35,4],[12,0.2,6],[13,0.25,6],[14,0.15,4.5],[17,0.2,5],[18,0.3,5.5],[19,0.3,6]]' \
  NODE_PATH=/opt/node-tools/node_modules node rendu.cjs
MACHINE=dr1500-u FIN=5.5 ./montage.sh /tmp/videodr dr1500-u-securite-enceinte-et-carotte.mp4
MACHINE=dr1500-u python3 planche.py dr1500-u-securite-enceinte-et-carotte.mp4 /tmp/videodr/titres.ass dossier/
```

Les titres (en bas de l'image, termes anglais entre parenthèses pour les pièces du trou) sont dans `titres.py`.
Aucune image de la vidéo Fordia n'est utilisée.
