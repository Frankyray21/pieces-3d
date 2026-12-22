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

**Contrôle** : `node scripts/check-tube-eau.mjs` (63 mesures) et `node scripts/check-pompe-bean-420.mjs` (104) visent maintenant ce
modèle, tout conforme. Masse calculée : bac 444,5 lb (cartouche 443,9), flotte 8,8 lb (cartouche 8,9).

**Ronde 2**
- Drain (8) : sort vers l'arrière par-dessus le moteur, puis retombe en arc large (rayon d'au moins quinze rayons de boyau visé).
- Retour de la soupape (12) : la photo TIME montre la soupape sans boyau et la figure 6 n'en montre pas non plus ; la section 4.4
  demande seulement un retour au réservoir, jamais à l'aspiration. Le boyau descend donc au fond du bac et s'y couche, bout coupé
  droit, à l'écart de la crépine. Tracé supposé, aucune pièce ajoutée.
- Coins du haut soudés d'un bord à l'autre (plus de fente), cordons inégaux ; coulures sous le rebord, poussière au pied, crasse
  aux joints : `src/refonte/_eau/patine.js`.

**Ronde 2, tour 2**
- Angles et pourtour des bouts : un cordon rempli de part en part dans le joint ouvert de 3/16 po, saillant dehors et dedans.
- Coulures rares et fondues, poussière au pied seulement ; crasse grenue de la flotte et tache du coude retirées.
- Construction allégée : l'usure commune ne sert plus qu'aux boyaux, volume de crasse à maille de 11 mm.

**Bouts LIBRE de l'audit des raccords, voulus** (P01 : 5 ; P03 seule : 7)
- repère 7, pression et retour ; repère 8, drain : raccords rapides capuchonnés au sol, le groupe hydraulique n'est pas compris ;
- repère 16, refoulement : raccord rapide capuchonné au sol, la foreuse ne fait pas partie de l'équipement ;
- repère 22, arrivée d'eau : raccord rapide capuchonné au sol, le réseau d'eau ne fait pas partie de l'équipement ;
- P03 seulement : repère 12, qui repose sur le fond du bac (page P01), et repère 22 au bac, dont le demi-manchon est aussi en P01.
- P01 compte le bout du repère 12 comme « ok » parce qu'il touche le fond : c'est un bout ouvert, sans raccord.
