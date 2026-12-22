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

**Supposé** : denture (calculée), flasques du vilebrequin, répartition des cales 13, hauteur des vis 29 du milieu de chaque
côté, vis du piston, orifice d'aspiration resté ouvert (celui du milieu, comme la photo), texte de la plaque illisible sur la photo (seuls nom, ville et modèle, écrits au manuel, sont repris ; les cases gravées restent vides),
nervures intérieures du dessous simplifiées. Les blancs du collecteur et du dessus reprennent la photo et la figure 2A.

**Ronde 2**
- Cadre du berceau d'une seule coulée et plaque de visite plus courte (figure 2A) : graisseurs dégagés, plus de lignes parasites.
- Goujons lisses entre la fonte et la bride, filetés au bout seulement (photo) ; vrai trou de centre au bout de l'arbre.
- Hauteur des brides de clapet gardée : la figure 3 et la photo laissent bien près de 1/2 po de goujon sous la bride.
- Émail brillant à grain de fonte, crasse aux joints, peinture usée sur les arêtes et la visserie : `src/refonte/_eau/patine.js`.

**Ronde 2, tour 2**
- Bouchon : chapeau bombé plus large que la goulotte, col fileté visible dessous (photo, sommet de la figure 7 gardé).
- Plaque agrandie (4,5 × 1,75 po, estimée sur la photo), aluminium clair, gravure lisible.
- Crasse fondue et rare dans les creux, grain de fonte régulier, plus d'éclats ocre sur la visserie neuve.

**Ronde 2, tour 3**
- Jour entre la jupe du bloc et le bâti rétabli : 0,315 po (`bloc.x1` = 3,63 ; mesuré 0,33 po sur la figure 3, 0,28 po sur la figure 7). L'intérieur
  reste noir (`CREUX`, option `ombre` de `patine.js`) : la photo de la page 7 n'y laisse voir qu'une ligne sombre.
- Chemises : céramique dans un fourreau d'acier renflé au milieu, les deux hachures de la figure 3 ; l'acier est supposé, la figure ne nomme
  pas la matière du fourreau.
- Flasques : paroi du carter en retrait de 0,16 po derrière la face dressée (0,08 po avant ; la vue de dessous de la figure 7 en montre peu,
  la photo davantage), moyeu de l'arbre à deux gradins (photo), teinte plus profonde au pied des reliefs.
- Bride arrière percée en haut, au droit des trois vis 29 (photo). Les trous des côtés, visibles aussi, tomberaient dans la paroi : non faits.
- Graisseurs : embase à six pans peinte, tête d'acier à collet ; forme courante, la figure 2B n'en montre que le profil.
- Émail plus brillant, grain de fonte plus marqué et inégal d'une zone à l'autre, usure rare aux arêtes.

Contrôle : `node scripts/check-pompe-bean-420.mjs` vise maintenant ce modèle, 104 mesures conformes.
