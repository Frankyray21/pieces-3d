# Niveau à bulle de 4 pi (type Stabila 196-2, n° 37448) : relevé

Le dossier n'a ni photo ni plan de l'appareil : `pages/P01.webp` est une page de cotes tirée de données publiées et de
cotes supposées (marquées *). Géométrie neuve ; rien ne vient de `src/models/niveau-4-pi/`.

**Publié** : longueur de 48 po, caisson d'aluminium, une fiole horizontale et deux d'aplomb, deux poignées, embouts
amortisseurs ; section d'environ 60 × 30 mm (détaillants, arrondie au centimètre).
Relu le 2026-12-22, en texte seulement, les photos n'ayant pas pu être ouvertes :
- https://www.atlas-machinery.com/stabila/stab-37448 : revêtement époxy jaune, fioles d'acrylique lisibles de tous les
  côtés, traits de lecture d'acier, grandes poignées de caoutchouc, embouts de caoutchouc amovibles, trou d'accrochage ;
- https://www.toolnut.com/products/stabila-37448-48-levels : caisson nervuré, faces de mesure fraisées, poudre cuite,
  poignées caoutchoutées, embouts à deux composants, trou d'accrochage de métal, 2,6 lb.

**Repris de la page de cotes, supposé (\*)** : fenêtres 96 × 34, 46 × 40 et 120 × 32 mm et leur place, flancs de 2 mm,
semelles de 2,5 mm, âme de 1,5 mm, fiole Ø 13 mm, traits à ±8,5 mm, plaque de 6 mm, embouts de 25 mm.

**Ajusté pour le dessin, supposé** : arêtes des faces de mesure cassées de 0,5 mm ; stries de fraise (arc très ouvert de 160 mm,
avance inégale d'environ 1 mm) ; arrondis des rebords (1,4 mm dedans, 0,6 mm dehors) ; lèvre de 3 mm, gorge de 0,85 mm, coins et bout
arrondis des embouts ; forme et taille des bulles (environ 14 mm, centrée entre les traits ; au bout du haut pour les fioles
d'aplomb) ; teintes ; toutes les traces d'usage.

**Non modélisé** : trou d'accrochage et nervures internes (publiés, place inconnue), logo et marquages (aucune source vue).

**Ronde 2 (juges, 22 décembre)** : peinture à grain fin, crasse au pied des cadres et contre les embouts, rayures et traces de
frottement, écaillage étroit des arêtes ; faces de mesure à traits de fraise ; jonction flanc et semelle en arrondi continu ;
liquide clair au milieu et foncé au bord, bulle cernée d'un ménisque ; embouts à lèvre et gorge. Bruit calculé dans
`_niveaux/surface.js` : aucun motif ne se répète.

**Tour 2 (22 décembre)** : fioles transparentes (acrylique, liquide et bulle sont trois volumes distincts), ménisque au bord de la bulle,
bagues de lecture noires de 0,9 mm lisibles au travers ; stries fines et régulières, qui s'effacent de loin au lieu de faire des
vagues ; noir des manchons débarrassé de son voile brun ; écaillage des arêtes retiré (liseré crénelé) ; rayures rares.
Forme de la bulle et largeur des bagues : supposées.

**Tour 3 (26 décembre)** : matières propres au niveau dans `matiere.js`.
- Semelles d'aluminium nu sur les 30 mm de large et les 2,5 mm d'épaisseur, flancs peints entre les deux, comme sur la section
  de la page de cotes : le filet jaune au bord des faces de mesure (arrondi peint, supposé au tour précédent) a disparu.
- Stries de fraise d'espacement inégal, à trois tailles ; chacune s'efface avant de passer sous le pixel, donc plus de moiré.
- Jaune moins orangé ; une bande claire et douce file le long des flancs, à peine rayée par les lignes de filière ; poudre usée
  jusqu'à l'aluminium par plages contre les semelles ; doigts, voile gris et éraflures posés un à un près des poignées, différents
  sur chaque flanc.
- Rebords des cadres et des poignées à bords ronds, qui prennent la lumière ; embouts plus ronds, lèvre et gorge plus marquées.
- Acrylique : l'opacité suit la force du reflet, la plaque se voit donc par ses reflets ; liquide jaune-vert qui garde sa teinte
  de biais. Bulle et bagues de lecture inchangées.
- Vérifié : aluminium 404,6 cm³ (403 sur la page de cotes), volumes fermés sauf les bagues et le tube des fioles (surfaces de
  révolution sans face intérieure, comme avant).
