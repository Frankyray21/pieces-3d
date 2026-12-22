# Lot ITH : règles communes aux auteurs des modèles

Lire aussi `/mnt/project-files/refonte-opus-56/CONSIGNES.md`. Boîte à outils : `src/refonte/_ith/outils.js` (à lire en entier).

- Chaque auteur n'écrit que SON fichier `src/refonte/epiroc-ith/<famille>.js` et son relevé `RELEVE-<famille>.md`. Export par
  défaut : `{ P010: (api) => {…}, … }`. Un manque dans outils.js : l'ajouter dans son propre fichier (préfixe local).
- Repère : axe X, mètres, bas du trou (couronne, chapeau du tube intérieur) à gauche (-X), câble et lance vers +X, axe à y = z = 0.
- Un constructeur par famille, paramétré par la taille, MAIS chaque planche a ses propres détails (nombre et place des trous,
  joints, couleurs, pièces en plus ou en moins) : regarder chaque planche en grand et suivre la sienne.
- Les pièces sont données à leur place assemblée, emboîtées pour vrai (axe dans le roulement, filet dans filet, goupille dans son
  trou), sans traversée visible ni pièce flottante. La vue éclatée suit les rangées du dessin (`eclate`).
- Repères et quantités : ceux de `data.json` (variante « optional » de même repère : une seule 3D).
- Têtes : bas du chapeau du tube intérieur à x = 0 ; `view: { ...VUE, anchors: { shoulder, latch, top } }` en x (m) :
  épaulement d'atterrissage (sa face de portée, côté bas), milieu des cliquets, bout de la lance ou du boîtier.
- Overshots : bouche (nez) à x = 0, câble vers +X ; `anchors: { mouth: 0, top }`.
- Émerillons, presse-étoupes, adaptateurs : bas du filet côté tige à x = 0 ; `anchors: { seat, top }` (seat : épaulement qui
  s'appuie sur la tige).
- Matières : celles de `M()` d'abord ; reprendre les teintes de la planche et des photos p. 5 et 63 (olive, noir, gris).
- Raccords, tubes, têtes : `marque()` seulement pour un marquage visible sur une planche.
- Triangles : tête ou overshot ≤ 150 000, petit outil ≤ 80 000, carottier complet ≤ 500 000. `fondre()` chaque pièce.

## Marche à suivre d'un auteur (un `git worktree` et un serveur vite chacun)

1. Lire `CONSIGNES.md`, ce fichier, `outils.js`, puis TOUTES ses planches (`public/equipment/<id>/pages/Pxxx.webp`, 1700 × 2200 ; les
   recadrer et les agrandir avec Pillow pour lire chaque trou et chaque épaulement) et les lignes de `data.json`.
2. Mesurer les proportions sur la planche (pixels ÷ diamètre connu), les noter court dans `RELEVE-<famille>.md` : cote écrite,
   mesurée, supposée.
3. Une planche complète d'abord, comparée au dessin (vue assemblée, vue éclatée, coupe) ; ensuite seulement les autres tailles.
4. Contrôles : `node scripts/check-models.mjs --eq <id> --qty <ses vues>` sans ✕ ; rendus :
   `node scripts/rendu.mjs /tmp/<famille> <port> "0,22,1;180,22,1;30,15,0.35,x,y,z" epiroc-ith.P010` (une vue = `id.Pxxx`).
   Vue éclatée : dans une page playwright, `viewer.setExplode?.(1)` ou le bouton du site (voir `src/viewer/Viewer.js`).
   `ANCIEN=1` montre l'ancien modèle : le nouveau doit être nettement meilleur et ne rien perdre.
5. Trois tours au moins de rendu, regard, correction. Regarder ses images en vrai (outil Read), en gros plan aussi : pièces qui se
   traversent, scintillement, trous mal placés, pièces flottantes, teintes trop noires ou brûlées.
6. Interdits : ouvrir la géométrie de `src/models/`, écrire hors de ses fichiers, pousser sur GitHub, lancer d'autres agents,
   attendre en boucle dans une commande de plus de 2 minutes, tuer les serveurs ou programmes des autres.
7. Commits en français dans son worktree (branche `ith/<nom>`, déjà créée). Rapport final court : vues faites, check-models, triangles
   max, note /100 ancien et nouveau, ce qui reste supposé, défauts connus. Pas de complaisance.

## Usure (ronde 2)

`fondre()` cherche les arêtes vives convexes de chaque pièce (attribut `aUsure`) et lui donne une variante de sa matière : arêtes
polies, un peu de graisse, teinte et lustre légèrement différents d'une pièce à l'autre. Rien à régler ; une pièce qui ne passe pas par
`fondre()` reste neuve. Laiton, cuivre, billes, carbure, gommes et matières à image ne sont pas touchés.

## Ronde 2, tour 2 (22 décembre 2026)
- `fondre()` : le poli d'arête ne vient que sur les angles saillants de plus de 50°, par touches inégales de 0,1 à 0,4 mm ; filets, gorges,
  plats et chanfreins n'en reçoivent plus. Phosphates (`olive`, `bruni`, `noir`) plus lisses, reflet net. Faces de bout (normale selon X) :
  stries concentriques autour de l'axe X de la pièce, donc construire une pièce tournée centrée sur y = z = 0. Brossage deux fois moins étiré.
- `moletage(x0, x1, R, { n, prof, m })` : bande moletée en croix, pointes en vrai relief, nombre entier de rangs (pas de moiré).

## Bouts des filets et des parois minces
- `filet()` et `brin()` (fil, toron) ferment eux-mêmes leurs deux bouts jusque dans la matière : arrêter un filet au pied du chanfrein,
  sur une âme au ras du fond de filet, jamais au-dessus du vide (on le verrait de dos).
- `perce()` réduit ensemble les chanfreins du dehors et de l'alésage quand ils se croisent sur une paroi mince ; ailleurs, passer les deux
  profils par `bouts(ext, int)`, sinon la face du bout regarde vers l'intérieur.
