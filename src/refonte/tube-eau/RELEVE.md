# Tube à l'eau 1524010812 : relevé

Sources : plan du bac et de la flotte 152042600, manuel de la pompe Bean 420 (figure 6, section 4), photo du catalogue TIME.
La pompe et ses cotes viennent de `src/refonte/pompe-bean-420/`, jamais de `src/models/`.

**Cotes écrites** (`cotes.js`) : bac 45,375 × 35,25 × 33,9375 po, tôle de 3/16 po, plis à 3/16 po ; pieds 8 × 3,75 po ;
rebord 2,1875 × 1,1875 po ; traverse de 17,4375 po, ajours et trous de 2 po ; barres de 17,375 po ; demi-manchons de 1 po ;
bride de vidange 3,6875 po.

**Mesurées sur le plan** : flotte (cylindre, joues, bras), à l'échelle 1:3.

**Supposé**
- position de la flotte dans le bac ; vis 9 placées sur les barres (interprétation du plan) ;
- embase de la pompe : proposition, elle ne figure sur aucun plan ;
- toute la page P03 (moteur orbital, cloche, accouplement, soupape, té, manomètre, aspiration, boyaux, raccords) :
  montage indicatif, dimensions choisies d'après la photo TIME et la figure 6 ;
- teinte noire du bac : demande du client, pas une donnée du plan.

**Contrôle** : une copie de `scripts/check-tube-eau.mjs` dirigée vers ce modèle donne 63 mesures conformes ; le script du
dépôt vise encore `src/models/`. Masse calculée : bac 444,5 lb environ (cartouche 443,9), flotte 8,8 lb (cartouche 8,9).

**Bouts LIBRE de l'audit des raccords, voulus** (P01 : 6 ; P03 seule : 7)
- repère 7, pression : raccord rapide capuchonné au sol, le groupe hydraulique ne fait pas partie de l'équipement ;
- repère 7, retour : même raison ;
- repère 8, drain : même raison, vers le réservoir hydraulique ;
- repère 16, refoulement : raccord rapide capuchonné au sol, la foreuse ne fait pas partie de l'équipement ;
- repère 22, arrivée d'eau : raccord rapide capuchonné au sol, le réseau d'eau ne fait pas partie de l'équipement ;
- repère 12, retour de la soupape : bout serti qui se déverse dans le bac, sans raccord à y visser ;
- repère 22 au bac, dans P03 seulement : le demi-manchon qui le reçoit appartient à la page P01, où ce bout est correct.
