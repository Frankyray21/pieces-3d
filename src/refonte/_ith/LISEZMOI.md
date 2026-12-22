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
