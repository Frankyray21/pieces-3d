# Porte 1801020 : relevé

Sources : plans 1801020 (P01, 1:16, coupe A-A 1:4) et 15250402 (P02, 1:10) ; couleur du boîtier : photo P01 / P03 de
`grillage-cage`, où le cadre de cette porte est repéré « F ».

| Cote | Valeur | Nature |
| --- | --- | --- |
| Hors tout | 42 × 88 3/8 po, pieds de 36 po | écrite |
| Joints des pentures | 13 1/8, 48 3/8, 81 po du dessus des pieds | écrite |
| Butées 15250417 | à 1/4 po de la face arrière, soudure 1/8 po deux côtés | écrite |
| Trépied | 7 3/8, 17 1/4, 1 1/2, 9/16 po | écrite |
| Tubes 1 1/2 et 1 po, paroi 1/8 po, coins ronds | coupe A-A | mesurée |
| Treillis 3/16 po au pas de 2 po, anneaux 2 × 1 1/4 po, poignée, patte, barrure | P01 | mesurée |

Les cotes fonctionnelles viennent de `src/models/porte-1801020/plan.js` (contrat de l'animation), revérifiées par sondage
sur la page (anneaux, joints, traverse, poignée, barrure).

Supposé : peinture noire (choix du catalogue, couleur en blanc aux plans) ; relief en profondeur de la barrure (le plan n'en
donne que la face et le côté) ; couvercle de la glissière et ses glissières ; fils horizontaux devant les verticaux (le
plan les dessine dans le même plan, un treillis soudé les superpose : ± 0,08 po) ; course du verrou de 1 po ; répartition des
moitiés de penture.

Masse calculée sur le maillage, sans les cordons, à la densité des cartouches (1 g/cm³) : porte 19,88 lb pour 19,74 ;
trépied 5,41 lb pour 5,42. En acier : 156 lb dont 42 pour le trépied.

Mouvement contrôlé maillage contre maillage, de 0 à 107,2° et sur la course du verrou : le battant ne touche que ses plaques de
butée, à plat, porte fermée (coupe A-A) ; le verrou ne traverse ni le cadre ni le battant. Supposé pour cela : onglets du dos du
battant arasés côté loquet, et glissières de la barrure un peu sous le dessus de la barre (le bouton passe au-dessus).

Ronde 2 : arêtes des plats du trépied cassées de 0,025 po (au lieu de 1/16) ; dessus des moitiés basses de penture aux joints cotés ;
fils du treillis arrêtés à la face des tubes ; boîtier au rouge terni de la photo ; une seule peinture du cadre aux pieds. `check-porte.mjs`
contrôle maintenant ce modèle.

Ronde 3 (peinture.js) : une seule peinture noire tendue, sans peau d'orange ; poussière grise du roc en film mince sur les dessus, plus
épaisse au pied du montant et des goussets (elle teintait les pieds en brun, on y lisait du bois) ; métal gris aux arêtes et aux coins
par plages inégales ; cordons plus clairs, le film y est mince. Grillage : fils plus brillants, métal refoulé aux 756 croisements, poussière
sur les fils couchés. Penture et barrure ramenées au ton du reste. Vernis usé par les bottes sur le dessus des pieds : ils
ne renvoient plus tout le plafond clair et restent noirs. Supposés : place de l'usure et de la poussière, aspect des croisements
(les plans ne montrent que les fils en double trait). Le fil reste à 3/16 po, mesuré à la coupe A-A.
