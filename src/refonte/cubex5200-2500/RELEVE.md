# Cubex 5200, unité 2500 : relevé

Modèle fait à neuf avec Opus 5.6, à partir du manuel (sous-ensembles de `../cubex-mri-5200/`) et de douze photos de la machine.

## Pose (`pose.js`)
- Mât basculé de 28° (haut vers la machine ; 20° aux tours 1 et 2), vérins de bascule et leviers recalculés ; support poussé de 0,2 m à droite.
- Tête au bas de la course que permet le vérin d'avance du modèle de type (0,615 m sous sa pose d'origine).
- Tables du pied fermées de 56,6° autour des axes 21 (photos 1 et 12 ; le dessin F15 les montre ouvertes) : l'alésage des
  fourrures tombe à 2 mm de l'axe du mandrin. Vérins de table refaits à cette course ; vérin d'appui au sol ; console et trépied devant la machine, tournés de 45°.

## Relevé sur photos
Bancs de leviers et leurs quatorze orifices, collecteur de retour et son faisceau rubané, aspirations et refoulements des
pompes, faisceau gainé châssis-mât, col gainé et arceaux blancs de la tête, gros boyau d'air pendu en U entre le clapet et la tête, boucles des
moteurs, boyaux du pied, silencieux kaki et boyau tressé, voyants verts, écussons et ronds de commande des coffrets, peintures.
Tête du mât en tôle pliée à coins coupés, goussets et boulons (`corps(tete)` de `../cubex-mri-5200/mat.js`, option de l'unité).
Pied (`pied.js`) : fourreaux des axes d'articulation, cadres boulonnés sur les vérins, couvre-joints.
Trois rouges : vif et lustré (tête, chariot, vérin d'avance, réservoir), franc mais passé (châssis), terni (corps du mât).
Glissières en acier à reflet doré sous la graisse. Toit à bord roulé, un peu affaissé entre ses appuis, et grille ronde ouverte
(`tolerie.js`) ; armoire 18 noire à porte claire.

## Supposé
- Tracé exact et fonction de chaque boyau : seuls les faisceaux se lisent sur les photos, la correspondance orifice-vérin suit
  le schéma du manuel. Boyaux du bras (15) : cachés sur les photos, valves d'équilibrage alimentées en parallèle.
- Septième tranche du banc de mise en place : fonction inconnue, orifices bouchés.
- Vérin d'extension monté fût en bas ; pièces 11, 12, 23, 26 et 27 de F09 absentes des photos ou remplacées (ligne 12).
- Cadres, fourreaux et goussets du pied et de la tête : formes lues sur les photos, cotes estimées.
- Sangles du gros boyau d'air (jambe du toit et faisceau) : points d'attache supposés. Lignes d'huile et d'air reprises de la
  machine de type et câbles d'électrovannes (`complements.js`) : parcours supposés.
- Cotes des ajouts estimées par comparaison avec des pièces connues.

## Non modélisé
Objets du chantier : madriers sous le pied, boyaux bleu et crème d'alimentation (vannes bouchées), tapis de caoutchouc, crochet blanc, outils posés, éclairage de chantier ajouté au toit.

## Boyaux
Chaque boyau porte son circuit (`etiquette` et `duDistributeur` de `boyaux.js`), lu par l'outil « Circuits ».
Audit : 99 boyaux, 198 bouts raccordés sur 198, aucune traversée.

## Tour 3
- Bascule du mât : caméra calée sur des points du châssis (`scripts/photo-vue.mjs`). Photo 1 : 21 à 32° selon les points retenus ;
  photo 2 : 27 à 31° ; photo 3 inexploitable. Retenu : 28°, à ± 4° près (écart des points : 5 à 20 pixels).
- Gros boyau d'air : texture sans couture, trois rubans et quatre colliers à vis (place exacte supposée).
- Bout des tourillons : moyeu gris, rondelles et boulon. Boyaux blancs : caoutchouc noir blanchi, sans anneaux.
- Pied du mât : parois d'acier brun, capots rouges, charnons noirs de graisse, entailles polies.
- `alleger` (`gaines.js`) : moins d'anneaux là où une gaine file droit. F04 : 1 295 086 triangles.
- Boulons des barres 26, soudures et tubes sombres : voir le relevé de la 5200 (`finitions.js`).

## Tour 4 (26 décembre 2026)
- **Tête de rotation** (`tete.js`) : carter à trois lobes en deux moitiés boulonnées, aussi large que le mât, couvercle à boulons serrés, un gros boulon debout
  dans chaque creux, tambour et joint noir dessous, col rouge à platine carrée dessus, moteurs gris pâle (photos de l'unité). Remplace le carter rond de la
  feuille F18 : la photo de l'unité l'emporte. Le contour des lobes et le nombre de boulons cachés derrière le mât sont supposés.
- **Matières** : intérieur du mât gris-rose sous les cuttings, glissières dorées de graisse, carter de courroie et réservoir d'air rosés et piqués, boulons à
  demi repeints. **Toit** : croûte de roc broyé et gravillons, plus mince par plages (réglage `gravier` de `_patine`).
- **Boucles au-dessus de la console** : arches rondes, de grosseurs et de teintes mêlées.
- **Non montrés** : les madriers et les rouleaux de boyau bleu et crème posés au pied du mât sur les photos. Ce sont des objets du chantier, absents du
  manuel ; ils ont été retirés le 22 décembre. Question à poser au client.
