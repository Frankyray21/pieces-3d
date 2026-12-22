# DU311 refaites à neuf : règles communes des familles

Deux machines, un atelier : `du311` (DU311-TVK sur chenilles) et `du311-std` (sur roues). `FAMILLES.md` donne le lot de chaque
famille. Une famille = un dossier `src/refonte/_du311/<famille>/` ; on n'écrit QUE dans le sien. `index.js` y exporte
`tvk = { P0xx }` et `std = { P0xx }` ; les pièces de même numéro servent aux deux (une fabrique qui reçoit les identifiants des
sous-assemblages). `src/refonte/du311/index.js` et `du311-std/index.js` réunissent tout.

## Qualité voulue
Photo réaliste, machine neuve et un peu sale, aucune ombre dessinée. De vraies formes de fabrication : épaisseur des tôles, plis
à rayon, chanfreins, cordons de soudure, bossages, nervures, brides, boulonnerie, arêtes cassées, orifices filetés, plaques.
Jamais une boîte nue là où le dessin montre une forme. Les PROPORTIONS d'abord. Rien qui n'est ni au manuel ni sur une photo.
« À partir de zéro » : ne pas ouvrir ni copier `src/models/` (géométrie). Sources : les feuilles du manuel en grand,
`public/equipment/<eq>/data.json` (repères, quantités, dimensions dans les désignations), les photos du manuel d'utilisation
(`public/equipment/du311-std/utilisation/U0xx.webp`, surtout U011, U046, U041, U093 à U120).

## Repères et unités
- Mètres, Y vers le haut, X vers l'avant de la machine (côté mât), Z vers la DROITE de la machine (X × Y).
- Chaque assemblage est bâti dans l'orientation qu'il a SUR LA MACHINE (repérer sa place sur P010, P186, P032… avant), près de
  son origine : centre de sa face ou de son axe de montage. Dire l'origine en une ligne en tête du builder.
- Mât, tête, centreurs, bras, carrousel : mât vertical, Y le long du trou ; l'axe de forage est DEVANT le mât (+X) ; les deux
  stingers sont de part et d'autre (±Z). Origine de la tête : sur l'axe de la broche. Origine des centreurs : sur l'axe du trou.
- Roues : P292, P228, P234, P240, P246, P278, P326 (enfants de P220) et P220 sont bâtis DIRECTEMENT dans le repère de la machine, posés à [0,0,0].
  Cotes du châssis qui les reçoit : `porteur-std/RELEVE.md`.
- Machine complète : y = 0 au sol, z = 0 dans l'axe ; TVK, x = 0 au milieu des chenilles ; roues, x = 0 au milieu des essieux
  (essieux à x = ±1,605, pneus 12.00-20 de Ø 1,092 m : mesurés sur P296 et P298, cotes sûres).

## Relever les cotes
Les vues du manuel sont des isométries VRAIES : une longueur parallèle à X, Y ou Z mesure `pixels / (0,8165 × échelle)`, un
diamètre se lit sur le GRAND axe de son ellipse avec `pixels / échelle`. Échelle de P010 (page pleine grandeur, 1556 × 2200) :
183 px/m sur la TVK (149 px/m le long des axes), 130 px/m sur la version à roues (106 px/m). Les autres feuilles ont chacune la
leur : la tirer d'une cote connue (diamètre et course de vérin, filetage, tube, dimension de la désignation, pièce normalisée).
- `python3 src/refonte/_du311/outils/page.py <eq> <page> /tmp/x.png [x0,y0,x1,y1]` : page agrandie, quadrillée en pixels.
- `node src/refonte/_du311/outils/calque.mjs --eq … --vue P0xx --page P0xx --port … --points "x,y,z@px,py;…" --az 45|135|225|315`
  pose les traits de la page SUR le modèle vu au même angle : c'est la preuve des proportions. Sur P010 : dessin du haut de la
  TVK et dessin du bas des roues = az 45 (devant, droite) ; les deux autres = az 225 (derrière, gauche). S'en servir aussi pour
  la taille d'une pièce sur les vues d'ensemble (P010, P186, P328, P032…). Cohérence entre familles = même taille sur P010.

## Code
- Outils : `../outils.js` (matières `M`, `PO`, `fondre`, `tz tx ty tole`, `hss`, `pliage`, `bloc`, `cylE`, `verin`, `tuyau`, `soud`,
  `vis`, `repete`, `roulement`, `imprime`, `texte`, `poser`, `prisesDe`…) et `src/viewer/shapes.js`. Lis-les d'abord.
- Structure peinte : `M.rouge` (rouge orangé). Coffrets électriques inox ou gris, moyeux noirs, lettrage blanc, marchepied et
  poignées de sécurité jaunes (photos). Tiges chromées, soupapes et blocs en alu ou acier zingué, moteurs selon les photos.
- Un builder : `(api, opts = {}) => { api.part('12', objet, [éclatement]); … return { view: { prises: {…} } }; }`. TOUTES les
  lignes de la liste, avec leurs quantités (un `api.part` par exemplaire ; une ligne liée à une feuille = `poser(api, 'P0xx', …)`).
  Pièces internes comprises. Vue éclatée lisible : déplacements dans le sens du démontage du dessin.
- `opts.ensemble` vrai = vu dans la machine complète : passe-le aux sous-assemblages, NE construis PAS ce qui est invisible
  (pistons, joints, engrenages, dessous de boulons), un seul maillage par matière (`fondre`), instances pour les répétitions,
  moins de facettes. Le budget de triangles de FAMILLES.md vaut dans ce mode. Seul l'assemblage affiché en propre est complet.
- Construction rapide (machine entière en moins de 3 s) : géométries mises en cache, pas de CSG ni de simulation longue. Une
  corde pesante coûte cher : `tours` réduit, ou points calculés une fois et écrits dans un fichier de données.

## Raccords hydrauliques (le défaut que François a relevé, il le regardera en premier)
- Chaque orifice utile d'un assemblage est donné dans `view.prises` : `{ A: prise([x, y, z], [dx, dy, dz]), … }` (centre de la
  face, sens de sortie, dans le repère de l'assemblage ; noms du dessin : P, T, A1, B1, fond, tige…). Les fils de montage y
  brancheront les boyaux. Mets un vrai bossage ou un raccord sous chaque prise. Pense au dégagement devant elle.
- Un boyau : TOUJOURS `brancher(A, B, r, …)` de `src/refonte/_commun/raccords.js`, entre deux orifices réels et logiques ; boyau que
  la feuille montre débranché : bouchon posé au bout. Tuyau rigide : raccord ou bride aux deux bouts.
- Contrôle : `node scripts/audit-raccords.mjs --eq <eq> <feuilles à boyaux> --json /tmp/<famille>.json`, puis
  `node scripts/planche-raccords.mjs --eq <eq> --json … --port … --sortie /tmp/<famille>` et REGARDER les images. Zéro défaut
  (LIBRE, SANS RACCORD, ÉCART, DÉSAXÉ, TRAVERSE, PLI), sauf exception expliquée.

## Méthode et fin
1. Regarder toutes ses feuilles (images et listes), voir leur place sur la machine, relever les cotes.
2. Tous les builders de la famille en gros volumes justes, contrôle au calque.
3. Détail, matières, puis trois tours rendu → regard critique → correction (`node scripts/rendu.mjs /tmp/<famille> <port>
   "0,22,1;180,22,1;40,15,0.5" <eq>.P0xx`). Les feuilles visibles de l'extérieur sur P010 passent avant les pièces internes.
4. `node scripts/check-models.mjs --eq <eq> --qty P0xx P0yy …` sans ✕ pour toutes ses feuilles, et essai en
   `buildProcedural(builders, id, { ensemble: true })` : triangles et temps notés.
5. `RELEVE.md` dans son dossier (court) : origine et prises de chaque feuille, cotes (source), suppositions, exceptions.
6. Commit en français sur sa branche locale (seulement son dossier), sans pousser. Ne pas toucher à `main`.
Dépôt public : ni photo, ni nom de mine, ni n° de série, ni personne. Textes et commentaires en français. Ne jamais lire
`/mnt/project-files/apk-signature/`. Pas de sous-agents. La machine n'a que 4 cœurs : un seul rendu à la fois par agent, `TAILLE=900x600`,
regrouper les vues en un appel, commandes de moins d'une minute, pas d'attente active.
