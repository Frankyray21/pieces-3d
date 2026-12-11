# Registre des équipements réels

Le catalogue présente deux choses :

- les **modèles** (un par type de machine, d'après son manuel de pièces : `stm-1500`, `dr1500-u`…) ;
- les **unités réelles** : une machine précise de la flotte (ex. la STM-1500 MRI 2877), **modélisée d'après les
  photos de la machine elle-même**. Seules ces unités figurent au registre (demande de François, 2026-12-11) : une
  machine sans photos, ou dont la 3D ne vient que du manuel, n'y est pas.

La source du registre (toutes les machines, leur mine, leurs documents d'entretien) est la base Airtable
« Équipements » de François. Elle est privée. **Le site est public** : une unité n'y montre que son numéro d'unité,
son modèle et sa 3D. Jamais la mine, le numéro de série, les responsables, ni les photos elles-mêmes (elles montrent
le chantier et parfois des personnes) : les photos servent à modéliser, elles restent hors du dépôt.

## Ce qu'est une unité dans le dépôt

| Fichier | Rôle |
| --- | --- |
| `tools/unites/<id>.json` | fiche de l'unité : modèle de base, numéro, titre et note de la vue d'ensemble, lignes ajoutées |
| `public/equipment/<id>/data.json` | écrit par `node tools/unites/genere.mjs <id>` : listes et pages du modèle de base + la fiche (champ `unite`) |
| `src/models/<id>/index.js` | builders : ceux du modèle de base, plus la **vue d'ensemble propre à l'unité** (la machine telle que photographiée) |
| `public/equipment/<id>/vitrine.webp` | image du catalogue (`scripts/vitrine-capture.mjs <id>`) |
| `docs/unites/<id>.md` | photos utilisées, caméras retrouvées, ce qui vient des photos, écarts avec le manuel, limites |
| `public/equipment/index.json` | une entrée avec le champ `unite` (`numero`, `base`, `type`), écrite par le même script : c'est elle qui inscrit la machine au registre |

Identifiant : `<modèle>-<numéro d'unité>` (`stm1500-2877`, `dr1500-2912`, `lp12-4845`). Le dossier
`src/models/<id>/` s'inscrit de lui-même (`src/main.js`), sans autre ligne à ajouter.

La BTI LP12 MRI 4845 (`lp12-4845`) est à la fois le modèle et l'unité : sa 3D a été faite d'emblée d'après les
manuels et les photos de la machine. Elle porte le champ `unite` dans l'index, sans modèle de base.

## Ce qu'on modélise d'après les photos

La vue d'ensemble d'une unité montre **la machine telle qu'elle est sur ses photos** :

1. **Pose et configuration** : angle du mât, position de la tête sur l'avance, jambes posées, rallonge et poulie,
   treuil, câble, groupe hydraulique et console s'ils sont visibles. On retrouve la caméra de chaque photo
   (`scripts/photo-vue.mjs`), on rend le modèle du même point de vue et on corrige jusqu'à ce que les deux se
   superposent.
2. **Ce que la machine a en plus ou en moins du manuel** : garde absent, pièce différente, boyaux, tige en place.
   Une pièce du manuel garde son repère ; un ajout hors manuel est une ligne ajoutée à la vue d'ensemble, signalée
   « hors manuel, d'après la photo … » dans sa note.
3. **État** : couleurs relevées sur les photos, usure d'une machine en service (`usure: "service"` dans la fiche :
   peinture écaillée, graisse, boue, poussière).

Limites voulues (consignes du projet) : rien d'inventé. Ce qu'aucune photo ne montre reste comme au manuel. Le
chantier (parois, clôtures, râtelier de tiges, outils, personnes) n'est pas modélisé avec la machine ; seul ce qui
la porte sur ses photos peut l'être : le plancher de planches de la place de travail (planches 3 × 8 sur madriers
6 × 6, comme le modèle `plancher-dd`), posé par `plancherUnite` de `src/models/unites/plancher.js`, dessus à y = 0.
Le dossier `src/models/unites/` ne contient que des assistants communs aux unités (ce n'est pas un équipement).

## Ajouter une unité

1. Ranger les photos hors du dépôt (dossier du projet, un dossier par unité).
2. Écrire `tools/unites/<id>.json`, lancer `node tools/unites/genere.mjs <id>` : le script écrit `data.json` et
   l'entrée de l'unité dans `public/equipment/index.json` (champ `unite`). C'est cette entrée qui fait paraître la
   machine au registre : ne la publier qu'une fois la vue d'ensemble faite d'après les photos.
3. Créer `src/models/<id>/index.js` : `export default { ...base, <racine>: vueDeLUnite }`.
4. Retrouver la caméra de chaque photo : repérer 6 à 12 points à la fois sur le modèle (mètres) et sur la photo
   (pixels), sur des pièces dont la place ne dépend pas de la pose (traîneau, poteaux, treuil), puis
   `node scripts/photo-calage.mjs points.json --marques scratch/photo/<id>-marques.png` donne la position du
   photographe, le champ et l'inclinaison de l'appareil. Comparer ensuite :
   `PW=$(npm root -g)/playwright node scripts/photo-vue.mjs --eq <id> --cam x,y,z --cible x,y,z --fov 65 --photo photo.png`
   (sorties `-cote.png` et `-fondu.png` dans `scratch/photo/`), et corriger la pose jusqu'à ce que le rendu et la
   photo se superposent. Noter caméras et écarts dans `docs/unites/<id>.md`.
5. Contrôles : `node scripts/check-models.mjs --eq <id> --qty`, `npm run build`.
6. Image du catalogue : `PW=… node scripts/vitrine-capture.mjs <id>`.
7. Dans Airtable, mettre le lien `https://frankyray21.github.io/pieces-3d/#<id>.equipement` dans le champ « 3D » de la
   machine : ce champ n'est rempli que pour les machines modélisées d'après leurs photos.
