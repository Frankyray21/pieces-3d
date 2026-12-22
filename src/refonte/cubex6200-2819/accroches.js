// Cubex 6200, unité 2819 : points d'accroche des morceaux propres à l'unité sur la machine de type, tous réunis ici.
// Repère de la 5200 refaite (châssis commun) : X vers l'avant (mât), Y vers le haut, +Z à droite ; mètres.
// Valeurs d'attente relevées sur src/refonte/cubex-mri-5200/ : quand la 6200 de type sera refaite, changer ce fichier seul.
export const SOL = -0.02;                       // sol dans ce repère (la 5200 relève toute sa machine de 0,02 m)
export const PLATEAU = { y: 0.843, x0: -1.371, x1: 0.467, z: 0.838 };             // plaque principale, dessus
// Réservoir : flancs, dessus, pan incliné vers l'avant (du haut au bas).
export const RESERVOIR = { x0: -2.352, z0: -0.503, z1: 0.493, y1: 1.586, panHaut: [-1.822, 1.58], panBas: [-1.503, 0.872] };
export const CAGE = { x0: -2.9, x1: -2.37, y: 0.446, z: 0.56, haut: 1.5 };          // plateforme arrière, dessus du caillebotis
export const STAB = [-1.62, -0.98];             // vérin stabilisateur arrière gauche (x, z)
// Mât : pied du repère de la table d'extension, plateau tournant de l'actionneur (centre, face avant), inclinaison.
export const MAT = { pied: [1.9, 0, 0], pivot: [-0.3105, 1.636, -0.008], rPlateau: 0.148, incl: 0 };
export const MADRIERS = 0.25;                   // hauteur du pied du mât au-dessus du sol (photo 1)
export const JONCTION = [1.02, 0.94, -0.66];    // plaque de passage des boyaux, bas du cadre avant, côté gauche (photo 8)
/** Bouts de la rampe du pan incliné : point à la hauteur y. */
export const surPan = (y) => { const { panHaut: h, panBas: b } = RESERVOIR; return h[0] + ((h[1] - y) / (h[1] - b[1])) * (b[0] - h[0]); };
export const INCL_PAN = Math.atan2(RESERVOIR.panBas[1] - RESERVOIR.panHaut[1], RESERVOIR.panBas[0] - RESERVOIR.panHaut[0]);
