# Cubex 6200, unité 2819 : relevé des morceaux propres à l'unité (refonte 2026-12)

État : unité assemblée (`general.js`) sur la 6200 de type refaite (`src/refonte/cubex-mri-6200/`) : châssis, plaque, réservoir, cadre avant,
glissière, berceau du mât, chenilles, console et gyrophare. Repère de travail : X vers l'avant, +Z à droite, mètres ; `TYPE` (accroches.js) y
amène la 6200. Remplacés sur l'unité : réservoir de lubrification et plaque 6 du dessin F10 (par 21 et 27), boyaux 12 et 16, moteur, bancs.

| Fichier | Repères de la liste |
| --- | --- |
| `orion.js` | F14 (mât Orion), 13 (tige), 30 (madriers) |
| `ajouts.js` | 7, 21, 22, 23, 24, 25, 26, 27, 29, 31, F10, F09.10, F09.16, F09.19, F09.20 |
| `boyaux.js` | 28, 12, 32, et les boyaux de F09.16 et de 29 (réunis à leur pièce par `poser`) |
| `general.js` | assemblage P01 ; pièces de la 6200 de type ; 10, F05, F11.15, F09.11 à 13 et F09.18 |

## Sources

- Écrit (fiche du mât Orion, reprise de la fiche de l'unité) : hauteur du mât 4,402 m, tiges de 6 pi (1,829 m).
- Photos 1, 6, 8, 11 à 13 : deux poutres à fenêtre haute, tête à goussets et manilles, glissières beiges, vérin d'avance à deux
  étages chromés, chariot à molettes et poignées, tête à deux moteurs, table à pattes percées, mors à étrier, caisse marquée de beige,
  vérin d'appui rouge puis brun, arrêt d'urgence jaune et gris.
- **Moteur en travers, pas en long** : sur les photos 9 à 12 la grille regarde le flanc gauche, la conduite grise passe devant elle, la
  boîte à bornes est du côté du réservoir ; sur les photos 4 à 6 les pompes sont à droite. `moteur(api, { lacet })` change la pose, mais les
  prises des pompes et leurs boyaux sont tracés pour la pose en travers.
- 27 (« râtelier ») : la photo 2 montre plutôt une rangée de leviers sous un arceau ; dessiné ainsi, titre de la liste inchangé.

## Supposé

- Vérins stabilisateurs arrière écartés de 0,36 m vers l'extérieur (photos 10 et 11) ; leurs deux plats de fixation : forme supposée.
- Électrovalves F09.11 à F09.13 : non visibles sur les photos ; posées sur le plateau, entre le moteur et le portique.
- Hauteur du mât : 4,402 m (fiche de l'unité) ; un dessin simplifié plus ancien disait 3,581 m. À confirmer.
- Section du mât (0,78 × 0,31 m), diamètres, cotes des ajouts : à l'œil sur photos recadrées. Mât droit (`MAT.incl = 0`).
- Bouts cachés des boyaux : plaques de jonction du flanc gauche du mât et du bas du cadre avant (photo 8 : raccords à la file, nombre
  supposé) ; retours de la banque sous le bloc noir ; dos du portique pour la conduite grise.
- Sortie 6 po des déblais, laser : non vus, non modélisés. Cadre vitré du haut du mât : retiré, comme demandé.

## Exceptions de l'audit des raccords

- 29, un bout LIBRE : boyau blanc couché au sol, raccord mâle posé (photo 11 : il part hors de la photo).
- 29, un PLI à 3,1 r : la conduite grise tourne court au-dessus du plateau, comme sur les photos 9 à 12.
