# Relevé : circuits d'eau et d'air (famille `eau-air`)

Modèles refaits de zéro d'après les feuilles du manuel. X avant, Y haut, Z droite, en mètres. Les prises sont celles de
`view.prises` ; « mâle » veut dire qu'elles portent déjà le nez JIC (`raccordA: { adapt: false }`).

## TVK (du311) : origine, place machine (P186), prises

| Feuille | Origine du modèle | Place (m), sans rotation | Prises |
|---|---|---|---|
| P322 tuyauterie d'air | centre du coude de sortie bas, collecteur vers −Z | (1,28 ; 0,88 ; 0,42) ± 8 cm | entreeAir, sortieAir, pressionAir, orificeV30, entreeEau1/2, ouvrir, fermer |
| P392 réservoir | plan de pose, sous le milieu (axe X à 8 cm) | P322 + (−0,463 ; −0,400 ; −0,355) | entreeAir (bout libre du boyau), versTuyauterie, entree2, air8, pressionReservoir, purge, soupape |
| P324 vanne 3 voies | sous la semelle du support | (0,93 ; 0,82 ; −0,60) | pompe, forage, lavage |
| P326 pompe à eau | plan de pose, sous l'arbre | (0,54 ; 0,84 ; −0,63), calque vu de l'arrière gauche | entreeEau, vers3voies, retourMine, mano, moteurA/B, drain |
| P366 arrivée d'eau | centre du détendeur | posée par le porteur P328 : (−2,947 ; 0,488 ; −0,635) | eauMine, eauMine2, derivation, manometre, versPompe |
| P236 clapet navette | milieu, dessous du bloc | (0,79 ; 1,10 ; 0,70) ± 10 cm, sens douteux | verin, pilote, pompe, drain |
| P394 capteurs | milieu, dos du bloc | (−0,52 ; 1,65 ; −0,42) ± 10 cm | un orifice par nom du dessin |
| P396 graissage | orifice du collecteur | sur `orificeV30` de P322 | graisse |

Le boyau 2 po de P322 finit sur le coude 7 de P392 (`entreeAir` contre `versTuyauterie`) : c'est ce raccord qui fixe la
place du réservoir. Les calques du haut et du bas de P186 s'écartent de 13 cm entre eux sur P322 : moyenne retenue.

## Roues (du311-std)

P338, P340 et P382 sont déjà tournés dans le sens de la machine (index.js).

| Feuille | Origine du modèle | Sens dans la machine | Prises |
|---|---|---|---|
| P188 (P190 + P192) | centre du réservoir | réservoir selon Z, soupape vers −Z, départs vers −X | entreeAir (bout libre), sortieForage, sortieRC, airAuxiliaire, pressionForage, ouvrir/fermer (et 2), purges, echappement, decharge |
| P338 (P340 + P346) | plan de pose, sous l'arbre | moteur vers −X, culasse vers −Z (P210) | entreeEau, refoulement, retourMine, mano, moteurA/B, drain, elec |
| P382 capteurs | milieu, dos du bloc | long selon Z, raccords vers −X (P208) | un orifice par nom du dessin |
| P474 arrivée d'eau | milieu des deux vannes | vannes vers l'arrière (P430) | eauMine, eauMine2, lavage, versPompe, depart1/2 |

**À caler au montage** : les feuilles P164, P208 et P210 ne donnent que le sens de ces ensembles ; leur position en mètres
n'est pas établie. P188 : derrière la plaque du châssis de glissière. P338 : plateau avant gauche.

## Raccords

Boyaux de 2 po (P322 rép. 9, P392 rép. 3, P188 rép. 15 et 16) : brides et écrous tournants propres à ces feuilles, tracés sur
place. Trois bouts restent libres sur leur feuille, comme au dessin : P322 vers P392, P392 vers le compresseur, P188 rép. 15 vers le
compresseur. Bouchon posé sur la feuille seule, absent en vue de machine.

## Supposé

- Aucune cote dans ces feuilles : échelle tirée des diamètres de tuyau, des JIC et de la longueur des vis de la liste.
- Intérieur de P340 (excentriques, clapets, coupelles) : ordre et nombre du dessin éclaté, cotes déduites de l'extérieur. Rondelles 48,
  49 et 50 (« 4/8 ») : quatre de chaque. Outil 67, non dessiné : simple cône posé à côté. Trousses 68 à 70 non modélisées.
- P326 : second orifice d'admission montré bouché. P338 : gaine de l'électrovanne tournée à l'opposé du moteur.
- P474 : la plaque d'angle en trait fantôme n'est pas dans la liste, donc absente.
- Matières et couleurs d'après la désignation et les ensembles déjà faits ; corps de pompe noir, culasse inox.

## Retouches au montage (chassis-tvk)
- P392 : `boyau3` et `sansAir` remplacent le boyau rép. 3 débranché par celui du montage ; prise `boyau3`.
