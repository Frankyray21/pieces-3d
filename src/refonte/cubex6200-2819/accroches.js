// Cubex 6200, unité 2819 : points d'accroche des morceaux propres à l'unité sur la machine de type, tous réunis ici.
// Repère de travail des morceaux : X vers l'avant (mât), Y vers le haut, +Z à droite ; mètres. TYPE = décalage qui y amène la 6200
// de type (src/refonte/cubex-mri-6200/, sol à y = 0) ; les autres valeurs sont relevées sur elle.
export const TYPE = [-2.047, 0.0626, 0];
export const SOL = TYPE[1];                     // sol dans ce repère
export const PLATEAU = { y: 0.843, x0: -1.371, x1: 0.467, z: 0.838 };             // plaque principale, dessus
// Réservoir : flancs, dessus, pan incliné vers l'avant (du haut au bas).
export const RESERVOIR = { x0: -2.341, z0: -0.503, z1: 0.493, y1: 1.6, panHaut: [-1.822, 1.58], panBas: [-1.503, 0.872] };
export const CAGE = { x0: -2.9, x1: -2.37, y: 0.446, z: 0.56, haut: 1.5 };          // plateforme arrière, dessus du caillebotis
export const STAB = [-1.68, -0.99], DZ_STAB = 0.36;   // vérin stabilisateur arrière gauche (x, z) ; écart vers l'extérieur par rapport au type (photos 10 et 11)
// Mât : pied du repère de la table d'extension, plateau tournant de l'actionneur (centre, face avant), inclinaison.
export const MAT = { pied: [1.7108, 0, 0], pivot: [-0.3105, 1.2506, -0.008], rPlateau: 0.148, incl: 0 };
export const GARDE = 0.25;                      // hauteur du pied du mât au-dessus du sol (photo 1)
export const JONCTION = [1.33, 0.94, -0.66];    // plaque de passage des boyaux, sur la joue gauche du cadre avant (photo 8)
/** Bouts de la rampe du pan incliné : point à la hauteur y. */
export const surPan = (y) => { const { panHaut: h, panBas: b } = RESERVOIR; return h[0] + ((h[1] - y) / (h[1] - b[1])) * (b[0] - h[0]); };
export const INCL_PAN = Math.atan2(RESERVOIR.panBas[1] - RESERVOIR.panHaut[1], RESERVOIR.panBas[0] - RESERVOIR.panHaut[0]);
export const BANC_G = { x: 0.1, y: 1.403, z: -0.5 };     // dessus du capot de la banque de mise en place (F09.20)
