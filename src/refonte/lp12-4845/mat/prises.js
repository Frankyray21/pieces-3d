// Orifices de la tête, repère de P014 (rayon du boyau attendu en commentaire). mâle = le bout JIC est déjà posé :
// brancher(…, { raccordA: { adapt: false } }).
import { PRISES_P014 as Q } from './glissiere.js';
import { PRISES_TREUIL } from './treuil.js';
export { PLAQUE, pointPlaque } from './plaque.js';
/** Prises dont la pièce porte déjà son mâle. */
export const MALES = ['rotationA', 'rotationB', 'mandrin', 'serreTiges'];
// Treuil : 0,011 (1/2 po) aux deux orifices du moteur WL.
export const PRISES = { P012: PRISES_TREUIL, P014: {
  rotationA: Q.rotationA,        // 0,019 (1 po), mâle : tube coudé du moteur Rexroth, dessus
  rotationB: Q.rotationB,        // 0,019 (1 po), mâle : tube coudé du dessous, sort vers la gauche (haut de la tête en forage)
  drain: Q.drain,                // 0,011 (1/2 po) : drain du carter du moteur
  headspeed1: Q.headspeed1,      // 0,007 (1/4 po) : pilotage de cylindrée X1
  headspeed2: Q.headspeed2,      // 0,007 (1/4 po) : pilotage X2
  mandrin: Q.mandrin,            // 0,009 (3/8 po), mâle : coude 22 du 12HH
  serreTiges: Q.serreTiges,      // 0,009 (3/8 po), mâle : coude 19 du A8287 (option branche : capuchon retiré)
  avanceA: Q.avanceA,            // 0,015 (3/4 po) : vérin d'avance, chambre avant
  avanceB: Q.avanceB,            // 0,015 (3/4 po) : vérin d'avance, fond
  eau: Q.eau,                    // 0,011 à 0,015 : axe du chapeau arrière de la broche ; la tête d'eau se visse sur la tige
  // Circuit de lubrification, déjà branché dans P014 : 0,009.
  lubCarter: Q.lubCarter, lubValve: Q.lubValve, lubPompeEntree: Q.lubPompeEntree, lubPompeSortie: Q.lubPompeSortie,
  lubFiltreEntree: Q.lubFiltreEntree, lubFiltreSortie: Q.lubFiltreSortie, lubRetour: Q.lubRetour,
} };
