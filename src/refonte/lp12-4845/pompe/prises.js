// Orifices du groupe « pompe » (LP12 4845), chacun dans le repère propre de son assemblage : centre de la face d'appui,
// direction de sortie. En commentaire : filetage et rayon extérieur du boyau attendu (m).
import * as THREE from 'three';
import { prise, prisePosee, pose } from '../commun.js';
import { reservoirDroit, POSE_P157 } from '../roulage/prises.js';
import { COLONNE } from '../roulage/reservoirs.js';

/** Pose de chaque sous-ensemble dans P083 (repère de la machine, comme P117 et P187). */
export const POSES = {
  P087: { pos: [-0.74, 1.38, 0], rot: [0, Math.PI, 0] },
  P099: { pos: [-0.79, 1.86, 0.75], rot: [0, Math.PI / 2, 0] },
  P101: { pos: [-0.83, 1.632, 0.2], rot: [0, Math.PI / 2, 0] },
  P097: { pos: [-0.86, 1.29, 0.572], rot: [0, 0, 0] },
};

export const PRISES = {
  // Pompe : arbre selon X, plan de joint en x = 0 ; refoulement et aspiration sur les flancs du fond.
  P087: {
    refoulement: prise([-0.224, -0.01, 0.093], [0, 0, 1]),   // bride SAE 1 po (code 61) ; boyau 0,019
    aspiration: prise([-0.224, -0.01, -0.093], [0, 0, -1]),  // bride SAE 2 po (code 61) ; boyau 0,032
    drainL1: prise([-0.09, 0.0835, 0], [0, 1, 0]),           // SAE 10 ; boyau 0,015
    drainL2: prise([-0.05, -0.0835, 0], [0, -1, 0]),         // SAE 10, bouché
    pilotageX: prise([-0.257, 0.135, 0.02], [-1, 0, 0]),     // SAE 4 ; boyau 0,009
    mesureM2: prise([-0.212, -0.0825, 0.05], [0, -1, 0]),    // SAE 6 ; boyau 0,007
  },
  // Valve logique : 1 entrée, 2 sortie, 3 pilotage (chiffres gravés sur le bloc du dessin).
  P097: {
    1: prise([0.046, 0.026, 0], [1, 0, 0]),                  // SAE 12 ; boyau 0,015
    2: prise([-0.046, 0.026, 0], [-1, 0, 0]),                // SAE 12 ; boyau 0,015
    3: prise([0.046, 0.08, 0], [1, 0, 0]),                   // SAE 5 ; boyau 0,007
  },
  P099: {
    entree: prise([0.075, -0.052, 0], [1, 0, 0]),            // SAE 20 ; boyau 0,019 (côté pompe)
    sortie: prise([-0.075, -0.052, 0], [-1, 0, 0]),          // SAE 20 ; boyau 0,015
  },
  // Distributeur PVG : orifices de travail et d'entrée sur la face +Z.
  P101: {
    P: prise([0.0485, 0.036, 0.054], [0, 0, 1]),             // SAE 12 ; boyau 0,015
    T: prise([0.0485, -0.036, 0.054], [0, 0, 1]),            // SAE 12 ; boyau 0,015
    A: prise([0.005, 0.0195, 0.056], [0, 0, 1]),             // SAE 10 ; boyau 0,011
    B: prise([-0.005, -0.0195, 0.056], [0, 0, 1]),           // SAE 10 ; boyau 0,011
    LS: prise([0.0485, -0.055, 0.02], [0, -1, 0]),           // SAE 5 ; boyau 0,007
    LSY: prise([-0.049, -0.022, -0.006], [-1, 0, 0]),        // SAE 5, plaque d'extrémité : retour de pilotage ; 0,007
  },
};

/** Orifice d'un sous-ensemble, dans le repère de P083. */
export const dans83 = (id, nom) => prisePosee(PRISES[id][nom], pose(POSES[id].pos, POSES[id].rot));

/**
 * Orifices du réservoir P157 posé dans la machine (repère de P083) : ceux de roulage/prises.js, et les bossages libres de la
 * face oblique. s2 : place du bouchon 53, sans bossage visible au manuel, supposée près de la vidange.
 */
const col = (i) => prisePosee(prise(COLONNE[i].p, COLONNE[i].d), POSE_P157);
export const RESERVOIR = {
  aspiration: reservoirDroit('aspiration'), filtreRetour: reservoirDroit('retourFiltre'), f1: reservoirDroit('a1'), f2: reservoirDroit('a2'), f3: reservoirDroit('a3'), f4: reservoirDroit('a4'),
  vidange: reservoirDroit('vidange'), b1: col(2), b2: col(3), b3: col(4), s1: col(5), s2: prisePosee(prise([0.02, 0.068, -0.153], [0, 0, -1]), POSE_P157),
};
/** Demi-raccords rapides de la cloison 626-5408, face avant (vers les boyaux de l'outil), repère de P083. */
export const COUPLEURS = {
  pression: prise([-0.6, 1.42, 0.6], [0, 0, 1]), retour: prise([-0.6, 1.3, 0.6], [0, 0, 1]),
  drain: prise([-0.53, 1.3, 0.6], [0, 0, 1]), pilotage: prise([-0.53, 1.42, 0.6], [0, 0, 1]),
};
export const V3 = (...a) => new THREE.Vector3(...a);
