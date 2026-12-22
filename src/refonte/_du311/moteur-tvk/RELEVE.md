# Famille moteur-tvk : relevé

Modèles refaits à neuf par Opus 5.6 d'après les pages du manuel (P222 à P268).
Mètres, Y en haut, X vers l'avant (mât), Z à droite. Échelles des planches : P242 et P256 388 px/m,
P260 956 px/m, P186 204 px/m.

## Origines
- P260, P256, P242, P262, P264, P266, P268 : axe du vilebrequin sur la face du carter de volant.
  Volant et pompe vers −Z, courroies +Z, injection et soufflante −X, échappement et admission +X.
- P222 : milieu de la face avant de la plaque, tubulures +X, long selon Z. P224 : axe et milieu de la calandre, long selon X.
- P246, P250 : milieu du fond. P248 : dessus de l'isolateur. P254 : milieu du dessous.

## Prises (`view.prises`)
- P242 : pompeAspiration, pompeRefoulement1, pompeRefoulement2, refroidisseurHaut, refroidisseurBas,
  carburantAlimentation, carburantRetour, reservoirAspiration, reservoirRetour, reservoirRemplissage,
  sortieGaz, cablesPanneau.
- P222 : airChaud, airRefroidi, eauEntree, eauSortie, eauPointeau. P224 : huileEntree, huileSortie, eauEntree, eauSortie.

## Place sur P186 (sol y = 0, axe z = 0, x = 0 au milieu des chenilles)
- P242 : (−1,04 ; 1,37 ; −0,235), à quelques cm près, lue sur les deux vues.
- P222 : (0,30 ; 1,25 ; 0,0) et P224 : (−0,5565 ; 0,976 ; 0,818), reculé de 45 mm pour que l'entrée d'eau dégage le montant de l'arceau ; lues sur une seule vue ; hauteurs supposées.

## Bouts LIBRE admis à l'audit
- P242 : mise à l'air du réservoir (boyau 3/8 po ouvert).
- P250 seule : bouche de remplissage, tenue par le support 12 de P242.
- P222 : boyaux d'air 2 po dessinés débranchés, bouchonnés ; à brancher sur la machine.
- P262 seule : bouts à banjo dessinés débranchés ; raccordés dans P256 et P242.

## Supposé
- Gris du moteur ; dos et côtés non dessinés ; culasses, cloisons, démarreur et alternateur simplifiés.
- Disque de pompe percé à 0,40 m ; longeron de 25 mm sous les isolateurs.
- Bandage d'échappement, câble d'accélérateur et jauge : construits dans P256 seule, place supposée.
- Branche du té côté −Z (coude et clapet) : le dessin peut aussi se lire +Z.
- Tracé de la mise à l'air ; boyau de remplissage plus court que les 43,5 po de la liste.
- Éléments filtrants internes non modélisés ; plaques signalétiques génériques.
- Coffret de commande (P260 n° 6) dans P260 seule. P252 : boîte simple tant que la famille soupapes manque.

## Retouches au montage (chassis-tvk)
- P222 : `boyaux6` et `sansAir` remplacent le boyau rép. 6 débranché par celui du montage ; prises `boyau6a`, `boyau6b`.
