// Orifices et bornes du groupe moteur, repère propre de chaque assemblage (P028 les décale de +0,26 m en x).
import { prise } from '../commun.js';

export const VILEBREQUIN = [1.38, 0];              // y, z de l'axe du moteur
export const VENT = [1.56, 0];                     // y, z de l'axe du ventilateur
export const PRISES = {
  P031: {
    // Face du carter de volant et cloche de pompe (P051) : la pompe s'y boulonne (patron 4 x 3/4 po à ±0,09 m).
    pompe: prise([-1.3, 1.38, 0], [1, 0, 0]),
    demarreurPlus: prise([-1.8, 1.512, 0.262], [-1, 0, 0]),   // borne B+ du démarreur, cosse de câble r 0,006
    masse: prise([-1.7, 1.24, 0.181], [0, 0, 1]),             // vis de masse du bloc, r 0,006
    pressionHuile: prise([-2.0, 1.42, 0.181], [0, 0, 1]),     // manocontact 1/8 NPT, fil
    temperature: prise([-2.05, 1.8, -0.128], [0, 0, -1]),     // sonde d'eau, fil
  },
  P041: { event: prise([0.332, 0.137, -0.115], [0, 0, -1]), appoint: prise([-0.249, 0.032, -0.1375], [0, 0, -1]) },
  P067: { bPlus: prise([-1.979, 1.69, 0.29], [1, 0, 0]), masse: prise([-1.979, 1.6, 0.29], [1, 0, 0]) },   // cosses r 0,006
  P037: { reserveA: prise([-0.055, 0.21, 0.391], [0, 0, 1]), reserveB: prise([-0.055, 0.105, 0.391], [0, 0, 1]) },   // voyants
};
