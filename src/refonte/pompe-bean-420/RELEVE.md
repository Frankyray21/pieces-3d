# Pompe Bean 420 (AL0918B) : relevé

Sources : manuel American Manufacturing (figures 1, 2A, 2B, 3, 7 ; tableaux 4, 7, 8) et vue éclatée FMC L09-420 (TIME).

**Cotes écrites** (`COTE` dans `cotes.js`) : 23,219 × 15 × 11,375 po ; refoulement à 8,375 po ; arbre à 8,062 et
11,875 po, bout à 8,75 po, saillie 2,536 po, clavette 1/4 × 1,812 po ; fixation 5 / 12,687 / 8,5 / 8,563 po ; collecteur
12,5 po ; alésage et course 2,25 po ; maneton 2,874, crosse 2,75, axe de pied 1 po ; rapport 3,6:1.

**Mesurées sur les figures** (échelle calée sur ces cotes) : toute la silhouette du bâti, face dressée ondulée et patte
arrière (figure 7), murets et plancher en creux (2B), cuve, brides de palier et d'arbre, couvercle embouti (profil 2B, bouts
arrondis 2A), blocs de bout du refoulement (6,57 à 9,9 po de haut), clapets, culasses, pistons et sièges (figure 3).

**Écarts corrigés par rapport à l'ancien modèle** : brides de culasse penchées dans le bon sens (du bas côté arbre vers le
haut côté borgne : photo de la page 7 et vue TIME, suivies ; la figure 6 du même manuel les dessine à l'inverse) ; plaque signalétique et ses deux vis (21, 28) sur la paroi avant du carter, où les flèches
de la figure 2B les montrent ; robinet de niveau à 2,6 po de l'axe, côté borgne ; bouchon de remplissage bleu comme la photo.
La fiche (`data.json`) dit encore que les vis 28 tiennent la plaque de visite et que la plaque 21 est sur le dessus.

**Supposé** : denture (calculée), flasques du vilebrequin, répartition des cales 13, hauteur des vis 29 du milieu de chaque
côté, vis du piston, orifice d'aspiration resté ouvert (celui du milieu, comme la photo), texte de la plaque non reproduit,
nervures intérieures du dessous simplifiées. Les blancs du collecteur et du dessus reprennent la photo et la figure 2A.

Contrôle : une copie de `scripts/check-pompe-bean-420.mjs` dirigée vers ce modèle donne tout conforme ; le script du dépôt
vise encore `src/models/`.
