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
| `public/equipment/index.json` | une entrée avec le champ `unite` (`numero`, `base`, `type`, `photos`), écrite par le même script : c'est elle qui inscrit la machine au registre (voir « Où le registre paraît dans le site ») |

Identifiant : `<modèle>-<numéro d'unité>` (`stm1500-2877`, `dr1500-2912`, `lp12-4845`). Le dossier
`src/models/<id>/` s'inscrit de lui-même (`src/data/modeles.js`), sans autre ligne à ajouter.

La BTI LP12 MRI 4845 (`lp12-4845`) est à la fois le modèle et l'unité : sa 3D a été faite d'emblée d'après les
manuels et les photos de la machine. Elle porte le champ `unite` dans l'index, sans modèle de base. Elle a deux
vues : la position de transport (vue d'ensemble P001) et la position de forage (vue F001, d'après ses photos au
front ; `docs/unites/lp12-4845.md`).

## Où le registre paraît dans le site

Une entrée de `public/equipment/index.json` qui porte `unite` suffit : rien d'autre à inscrire. Les fonctions communes
(liste des unités, type court, numéro, secteur) sont dans `src/data/registre.js`.

| Endroit | Ce qu'on y voit | Code |
| --- | --- | --- |
| Page « Registre » (`#registre`) | une fiche par unité : image du catalogue (`vitrine.webp`, repli sur la vignette), numéro (« MRI 2877 »), type, fabricant, « Voir la machine » (`#<id>.equipement`) et, quand l'unité a un modèle de base, « Modèle du manuel » (`#<base>.equipement`) ; rangement par secteur (celui du modèle de base dans `SECTEURS`, `src/data/vitrine.js`) dès qu'il y en a plus d'un | `src/ui/features/registre.js`, `registre.css` |
| En-tête | bouton « Registre » à droite de « Équipements » (icône seule au téléphone) | `registre.js` |
| Accueil | section « Registre : machines réelles », après les secteurs, mêmes cartes | `renderCatalogue`, `src/main.js` |
| Page `#equipements` | puce « Registre : machines réelles » avec le nombre d'unités | `src/ui/features/vitrine.js` |
| Vue « équipement seul » d'une unité | barre : « Unité réelle », « MRI 2877 » et le type, bouton « Modèle du manuel », retour au registre ; titre de la fenêtre « MRI 2877 · STM-1500 · Catalogue équipement 3D » ; elle se ferme dès qu'on passe à un autre équipement (lien, recherche) | `vitrine.js` |
| Outils de la vue 3D d'une unité | les mêmes que son modèle de base : Systèmes, Données, Entretien, Procédures, bulles des pages, schémas… ; fichiers lus dans le dossier du modèle (voir plus bas) ; leurs liens (assemblage, page du manuel) ouvrent l'assemblage ou la page **de l'unité** ; la page Données dit en tête que ses valeurs, identification comprise, sont celles de la machine du manuel | `src/data/extras.js`, `donnees.js` |
| Vue « équipement seul » d'un modèle qui a des unités | bouton « MRI 2877 » (une unité) ou « Unités réelles » (plusieurs, vers le registre) | `vitrine.js` |
| Recherche | l'unité se trouve comme machine par « 2877 », « MRI 2877 », son type, « registre » ; ses pièces ne sont pas fouillées à part (elles doubleraient celles du modèle de base), sauf quand l'unité est affichée : c'est alors son modèle de base qui cède la place | `src/ui/features/recherche.js` |
| Hors ligne et applis | `data.json` et `vitrine.webp` de chaque unité gardés d'avance par le service worker, donc copiés dans les applis Android et ordinateur | `vite.config.js` (greffon `horsLigne`), `scripts/apk-www.mjs` |

Champ `extras` de l'entrée d'index d'une unité, écrit par le même script : les fichiers des outils de son modèle de
base, par leur chemin dans le dossier du modèle (`["stm-1500/bulles", "stm-1500/donnees", …]`, recopié du champ
`extras` du modèle). `src/data/extras.js` les lit dans `public/equipment/stm-1500/` et les range sous leur nom court
pour l'unité : aucun fichier n'est copié dans le dossier de l'unité, et le service worker les garde déjà avec le
modèle de base (il est dans `SECTEURS`). Quand le modèle de base gagne un outil, relancer
`node tools/unites/genere.mjs` pour ses unités. Limite connue : le manuel de l'utilisateur (`utilisation`) cherche
ses images dans le dossier de l'équipement affiché ; aucun modèle de base d'une unité n'en a aujourd'hui.

Champ `unite` de l'entrée d'index, écrit par `tools/unites/genere.mjs` : `{ numero, base, type, photos }`. `type` est
le nom du modèle de base sans son fabricant (« STM-1500 », « DR1500-U ») ; `photos` le nombre de photos de la machine
qui ont servi. L'image `public/equipment/<id>/vitrine.webp` est attendue : sans elle (ni vignette), la place de
l'image reste vide sur l'accueil et au registre.

**Autres vues d'une unité.** Une machine photographiée dans une autre position que celle de sa vue d'ensemble peut
avoir d'autres vues : champs `vues` et `vueRacine` de `unite` (`vuesDe`, `src/data/registre.js`). La BTI LP12 MRI 4845
a ainsi `"vueRacine": { "nom": "Position de transport", "court": "Transport" }` et
`"vues": [{ "id": "F001", "nom": "Position de forage", "court": "Forage", "adresse": "forage" }]` : `id` est
l'assemblage de la vue dans `data.json`, `adresse` le jeton de son adresse en vue « équipement seul »
(`#lp12-4845.forage`). La fiche du registre gagne un bouton « Position de forage » ; la barre de la vue « équipement
seul » nomme la position affichée et donne accès à l'autre sans quitter cette vue (`vitrine.js`). La vue elle-même est
un assemblage ordinaire (`#lp12-4845.F001`), décrit dans `docs/unites/lp12-4845.md`.

Lien à mettre dans Airtable pour chaque machine du registre : `https://frankyray21.github.io/pieces-3d/#<id>.equipement`.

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
   Peinture rouillée d'une unité : une peinture propre à l'unité (clone d'une matière de la bibliothèque, finition
   `paintRust` de `src/viewer/materials.js`), avec les réglages `rz` (rouille rassemblée en grandes plages), `re`
   (bords déchiquetés), `rh` (peinture ternie autour) et `rc` (rouille plus claire) : sans eux, la rouille fait des
   taches réparties également, qui se lisent comme un motif. Exemple : `src/models/stm1500-2877/index.js`.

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
3. Créer `src/models/<id>/index.js` : `export default { ...base, <racine>: vueDeLUnite }`. La vue renvoie
   `view: { dir, cadre: { min, max } }` : `cadre` est la boîte cadrée par défaut (la foreuse photographiée), pour que
   la vue et l'image du registre montrent la machine de près ; le reste de la place se retrouve en reculant.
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
