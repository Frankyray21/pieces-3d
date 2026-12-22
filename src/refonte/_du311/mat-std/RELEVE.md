# Avance de 6 pi, version à roues (mat-std) : relevé

Repère du mât (P058) : mètres ; axe de forage x = z = 0 ; dessous de la semelle y = 0 ; face avant +X ; droite de la machine +Z.
Modèles d'après les planches P058 à P106, P138, P028 et P030 du manuel. Échelle tirée des profilés C de 12 po et des vis cotées.
Élévation de face de P058 : 232,3 px/m ; calque posé dessus, bords confondus (écart ≤ 1 px, soit 4 mm, sauf le bas des quatre vis 12).

## Cotes principales
Mât : face avant x −0,254, face arrière −0,5588, largeur 0,4572, hauteur 3,315 (capot 3,386). Traverses y 2,792 / 2,287 / 1,778 / 1,269 / 0,76.
Barres de guidage : y 0,256 à 3,172, treize vis au pas de 254 mm. Vérin : axe x −0,374, longueur 3,3565. Stinger : 3,45 entre bouts.

## Place des sous-ensembles de P028 (constante `PLACES`, `index.js`)
| Feuille | Origine (x, y, z) | Remarque |
|---|---|---|
| P062 plaque de tête | −0,2177 ; 2,766 ; 0 | haut de course |
| P050 tête | 0 ; 2,766 ; 0 | haut de course |
| P032 centreur | 0 ; 0,0125 ; 0 | |
| P068, P078, P098 | 0 ; 0 ; 0 | déjà dans le repère du mât ; P078 : `dy` déplace l'aimant avec la tête |
| P070 vérin | −0,374 ; −0,0255 ; 0 | `yT` = `yTourillon(y de P062)` = 2,8225 en haut de course (mi-course 1,64 par défaut) |
| P064 droit | −0,4065 ; 1,167 ; 0,5006 | rotation Y = π |
| P064 gauche | −0,655 ; 1,167 ; −0,532 | sans rotation ; porté par le cadre du carrousel |
| P100 | −0,4065 ; 0,471 ; 0,5006 | |
| P102 | −0,067 ; 1,742 ; 0,4157 | |
| P104 (avec P106) | −0,4065 ; 1,801 ; 0,5006 | P106 à +0,52 ; −0,135 ; +0,1295 |
| P138 | 0,04 ; 3,127 ; 0 | face AIR de l'émerillon |
| P108 carrousel (P088, P090) | −0,144 ; 0,357 ; −0,740 | sans rotation ; vérifié au calque de P028 et P030 ; `mors: false` quand P088 est posé |
| P140 banc de soupapes | −0,482 ; 2,457 ; −0,673 | = (−0,338 ; 2,100 ; 0,067) dans P108 |
| P074 bloc | −0,5588 ; 0,130 ; 0,280 | rotation Z = −π/2, contre la barre à chapes ; relu sur P030, ± 2 cm |
| P092 bloc | −0,503 ; 0,232 ; −0,070 | relu sur P030 (u et hauteur sûrs, profondeur ± 3 cm) |
| P076 rampes | 0,0265 ; 0,517 ; −0,4775 | sur la joue de l'ouverture du carrousel, `ecart: 1,632` ; ± 3 cm |

Face arrière qui reçoit P160 : nu arrière des montants x −0,779 ; barres arrière x −0,779 à −0,70, pointe x −0,739, z ±0,259, y 0,26 à 3,176.
Appuis du carrousel (`APPUIS`) : plan z −0,350, x −0,71 à −0,404, y 0,25 à 0,677 et 2,066 à 2,493. Barre à chapes : x −0,559 à −0,584, y 0,101, z ±0,3805.

## Prises (`view.prises`)
- P058 : G1 à G11, D1 à D11 (du haut vers le bas ; option `bouchons`), hautDehors, hautDedans (−8), capteur.
- P070 : haut (−8, vers +Z), bas, bloc1, bloc2, tourillonG, tourillonD. P064 : teteHaut, teteBas, blocHaut, blocBas, R1, R2, E1, E2.
- P104 : boucle1 à boucle7, derive1, derive2, bas1 à bas7, airHaut, airBas, eau, graisse (clapets de P106). P106 : haut, bas, derive1, derive2.
- P138 : air (émerillon), bas (coude de P106). P100 : collier, bride. P102 : cable. P078 : capteur.

Boyaux compris : P070 repère 17, P138 repère 3. P104 et P098 n'en listent aucun : leurs raccords finissent sur des prises.
P138 seul est donné LIBRE aux deux bouts par l'audit (il n'a que ses propres raccords) ; posé avec P104, son bas est branché, son haut attend la tête.
Le boyau dessiné dans P058 (haut du vérin vers le passage 8) n'est pas dans la liste : le brancher au montage de P070 `haut` à P058 `hautDedans`.

## P062 (famille tete)
Les écarts relevés sur la coupe B-B de P080 sont corrigés dans P062 : gorge des coulisseaux à x −0,0779, chapes à z ±0,133, trois trous du support P104-6.

## Supposé ou faible
- P076 : cotes à l'œil (planche sans échelle) ; place sur le carrousel déduite des deux bulles 11 de P028.
- P104 : grosseurs des trous d'entretoise (leur ordre, 8-8-12-12-6-8-6, est celui des raccords de la tablette), direction des coudes sous la tablette, forme exacte du support haut 6 et des sellettes.
- P070 : passage du boyau 17 autour du collier ; dimensions des joints. P064 : intérieur et joints.
- P100 : plis et poignée relevés sur une seule vue. P078 : visserie de l'aimant.
- Lignes « kit » (P064-13, P070-22) : point repère seulement ; leurs joints sont modélisés un à un.
- Deux vis de chapeau du support simple du haut (P068-3) ne figurent dans aucune liste de la famille : absentes.
- `leger.js` : en mode ensemble, pas d'arêtes cassées ni de cordons de soudure.
P138 : boucle élargie vers l'extérieur du mât (sommet à 3,32 m), longueur gardée proche des 82 po de la liste.
