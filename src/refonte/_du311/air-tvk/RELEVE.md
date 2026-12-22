# Relevé : groupe surpresseur (air-tvk)
Feuilles TVK : P274 (+P276), P278, P280, P308, P310, P312, P314, P390. Feuilles roues : P418, P432, P460, P462, P482 (+P484), P486.

## Origines et prises
| Feuille | Origine | Prises |
|---|---|---|
| P274 | repère de la machine (sol, milieu des chenilles, +X avant, +Z droite) | `refoulement` (#32, vers P222), `auxiliaire_sortie`, `auxiliaire_air_auxiliaire`, `admission_air_mine`, `admission_purge…`, `actionneur_…`, `purge_entree/sortie`, `vidange_1`, `vidange_2`, `vidange_robinet` ; ancre `moteur` (place de P390) |
| P278 | axe du volant, milieu des courroies ; moteur vers −Z | ancre `pont` |
| P390 | axe du moteur, milieu des gorges ; ventilateur +X, volant à z = +0,75 | `elec`, ancres `volant`, `pont` |
| P280, P432 | axe du vilebrequin, plan du cylindre du milieu (comme P282) | `aspiration_*`, `refoulement(_*)`, `huile_1..3` ; ancres `pieds`, `volant` / `semelle` |
| P460 | œil gauche, +X vers l'autre œil (0,427 m) | ancres `a`, `b` |
| P314 | centre de la vanne à 3 voies | `air_mine`, `vers_centre/droite/gauche`, `signal_entree`, `lecture_*`, `purge*`, `contact_diff` |
| P308 | face libre du manchon arrière, +X vers l'avant | `air_auxiliaire`, `sortie` |
| P310 | axe de l'arbre, dessus du bloc | `avant_*`, `arriere_*` |
| P312 | face d'appui de la patte | `entree`, `sortie` |
| P482, P486 | centre du papillon, tuyau selon Z | `air_mine`, `vers_compresseur*`, `air_auxiliaire`, `purge_*`, `amont_*`, `aval_haut`, `actionneur_*` / `orifice_1/3/5` |
| P462 | centre de la vanne pilotée, ligne selon X (entrée +X) | `entree_air`, `sortie_air`, `pilote`, `lecture`, `decharge`, `entree_eau`, `sortie_eau` |

Places dans la machine : `PL` de `ensemble.js` (P280 −0,600 ; 1,1975 ; 0,42. P278 −0,891 ; 1,222 ; 0,42. P390 −0,891 ; 1,1975 ; −0,33. P314 −2,40 ; 2,09 ; 0,752).

## Cotes et sources
- P274 et P276 : vues ombrées isométriques vraies, 229,5 et 261 px/m, places triangulées entre les deux ; calque superposé.
- Volant 20,6 po : grand arc de la courroie de P418 mesuré contre la poulie de 10,3 po de la même feuille. La courroie de 100 po donne alors un entraxe de 0,6445 m (0,651 mesuré).
- Compresseur : `leroi()` met P282/P434 à cette taille (rayon des orifices de culasse 0,39 m), quelle que soit la cote de la feuille. Aujourd'hui × 1,075. Si la famille leroi se corrige, le facteur devient 1 tout seul.
- Tubes NPT sch. 40, brides 3 po 150 lb, JIC : cotes normalisées. Tuyau 27 po, boyaux 34 po, mamelons : désignations.

## Suppositions
- P390 : entraxe 0,75 m, tiré de la courroie de 112 po et de la longueur de la garde. La garde est 25 mm plus haut que l'axe du volant.
- P310, électrovanne de P486, vanne et soupape de décharge de P462 : intérieurs et marques non représentés ; volumes d'après les vues, sans cote.
- P462 : manchon-patte du support montré en référence, hors liste (dessiné ainsi au manuel) ; le groupe d'eau est placé à part, sans lien coté avec la ligne d'air.
- P274, détail C : les deux manchons du flanc sont ceux du châssis, ajoutés pour que les purges ne flottent pas.
- P482 : orientation des purges et des coudes lue sur une seule vue.

## Audit des raccords
Tous les bouts sont « ok ». Exception : P280 rép. 19 gauche, PLI à 3,2 r (seuil 3,6). Le manuel dessine cette boucle serrée entre deux orifices distants d'environ 0,2 m.
