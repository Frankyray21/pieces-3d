// Prises de sortie de P028 vers la machine : [nom, prise de la feuille ou du raccord, taille JIC, usage]. Tous les orifices hydrauliques
// sont des nez mâles JIC déjà dessinés : brancher avec raccord { adapt: false }.
export const SORTIES = [
  ['rotation_A', 'P104.bas1', 12, 'moteurs de la tête, A'], ['rotation_B', 'P104.bas2', 12, 'moteurs de la tête, B'],
  ['avance_A', 'P104.bas3', 12, "vérin d'avance, montée"], ['avance_B', 'P104.bas4', 12, "vérin d'avance, descente"],
  ['piston_air', 'P104.bas5', 6, "air du piston cannelé, par le petit tube de l'émerillon"],
  ['air', 'P104.airBas', 24, 'air de forage, boyau de 1 1/2 po (P020, repère 3)'], ['eau', 'P104.eau', 8, 'injection d’eau, clapet de 1/2 po de P106'], ['graisse', 'P104.graisse', 6, 'injection de graisse, clapet de 1/4 po de P106'],
  ...['R1', 'E1', 'R2', 'E2'].map((n) => [`stingerD_${n}`, `P064D.${n}`, 6, `stinger droit, ${n}`]),
  ...['R1', 'E1', 'R2', 'E2'].map((n, i) => [`stingerG_${n}`, `P058.D${i + 1}`, 6, `stinger gauche, ${n}, par le tube ${i + 1} du mât`]),
  ['centreur_PA', 'P092.PA', 6, 'bloc des centreurs P092, PA, dans le bas du mât'], ['centreur_PB', 'P092.PB', 6, 'bloc des centreurs P092, PB, dans le bas du mât'],
  ['cales_1', 'r_femelle1', 6, 'clapet des cales P074, valve 1, par raccord rapide'], ['cales_2', 'r_male2', 6, 'clapet des cales P074, valve 2, par raccord rapide'],
  ['carrousel_P', 'P140.D_P', 8, 'banc du carrousel, pression'], ['carrousel_T', 'P140.D_T', 8, 'banc du carrousel, retour'], ['carrousel_LS', 'P140.D_LS', 6, 'banc du carrousel, détection de charge'], ['carrousel_drain', 'P140.M_T1', 6, 'bloc de séquence P142, retour'],
  ['signal_arret', 'P102.cable', 0, "câble de l'arrêt d'urgence"], ['signal_position', 'P078.capteur', 0, 'câble du capteur de position'], ['signal_rotation', 'P050.CAPTEUR_D', 0, 'capteur de rotation de la tête'],
  ['debris', 'P032.sortieDebris', 0, 'sortie des débris'],
];
