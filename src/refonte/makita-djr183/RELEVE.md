# Relevé : scie alternative Makita DJR183Z

Sources : P01 (photo de trois quarts, sans batterie) et P02 (vue de côté, avec batterie, coupée en bas). Aucun plan coté.

- **Écrit (données publiées)** : 398 mm hors tout, course de 13 mm, 0 à 3 000 courses/min, 50 mm de capacité.
- **Échelle** : 0,522 mm par pixel de P02 (patin à 163 px, bout de la batterie à 925 px = 398 mm ; hypothèse : la longueur
  publiée comprend la batterie). Axe du coulisseau à 126 px.
- **Mesuré sur P02** : profils haut et bas du corps, bouche du nez en creux, limites nez/carter/arrière, cadre et panneau du
  flanc, ouïes, patte du levier, bouton, poignée (axe à 44°, 44 mm de haut), bande, dessus de l'embase, manchon, patin
  (88 mm de haut, 16 à 19 px de profondeur vu de chant, donc aile de 9 mm repliée tout autour ; bas qui recule de 7 à 10 mm et
  finit en languette de 15 px, encore profonde de 6 mm), collerette du nez (9 mm, en saillie, arête franche),
  renflement du carter autour du cadre (pli doux moulé, sans joint : P01 et P02), trois plis du flanc du nez.
- **Mesuré sur P01** : ergot bleu, jupe turquoise en équerre, médaillon du dessus de l'embase, inclinaison de l'embase :
  **32° environ, arrière relevé** (P01 et P02 concordent ; fiche corrigée, elle disait 15°).
- **Supposé** : largeurs (carter 64 mm, nez 51 mm, collerette 66 mm, patin 44 mm, tôle de 2 mm et pli avant au rayon de 3 mm, poignée 35 mm, embase 76 mm), lame de 6 po, boulon du patin, lampe,
  levier de sécurité, forme de la gâchette, dessous de l'embase (glissières, bornier), flanc opposé symétrique.
- **Absent** : l'intérieur, la batterie, la clé ; la marque n'est pas écrite (demande de François).
- **Marquage de la lame** : illisible sur P01. Même place et même mise en page (gros mot près du patin, deux petites lignes,
  carré, trait), mais on n'y écrit que ce que dit la fiche : 6 po, 152 mm, soie 1/2 po. Imprimé une seule fois par flanc,
  en image à niveaux de détail : il ne scintille plus de loin.
- **Patin vu de face** (P01, agrandi) : sommet étroit, pans, pleine largeur au quart de la hauteur, bas resserré en lèvre qui
  s'enroule ; fente de 58 mm sur 14 (largeur supposée), le reste plein. Bouche du nez : ovale carré, et non rectangle.
- **Embase** : pans coupés aux coins avant et sous l'avant (P01), profondeur des pans supposée.
- **Joints** : congés balayés le long de la ligne de joint (`relief` de `_scies/coque.js`), indépendants du maillage.
- **Couleurs** : gomme gris foncé neutre (78, 80, 84 sur P02), lame un peu plus pâle que le carter (81, 155, 167 sur P01).
- **Matières** (`matieres.js`, surface calculée de `_niveaux/surface.js`) : grain moulé net du surmoulage, plastique satiné, tôle
  peinte ; poussière dans les joints et sur les dessus, rayures rares, arêtes frottées par endroits, poignée lustrée ; sciure dans les joints et sur les dessus, peinture partie à la pointe des dents. Aucune image copiée.
- **Bois** (`bois.js`) : débité dans un tronc calculé ; le fil est une couleur, sans relief ; cernes inégaux, bouts gercés.

Scènes P02 et P03 : bois, avance, cadence ralentie, sciure et chutes sont des mises en scène. L'interface lue par
`src/ui/features/decoupe.js` est `view.decoupe` = { surface, rayon, apercu, couper, exemple, neuve, avancer, occupe, message }.
