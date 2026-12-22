// Cubex/MRI 5200 refaite à neuf d'après le manuel P15125-MRI (pages F01 à F18), les photos de la vraie machine et la fiche 5200.
import { F05, F06, F07 } from './chenille.js';
import { F08 } from './chassis.js';
import { F09 } from './plancher.js';
import { F10 } from './moteur.js';
import { F11, F12 } from './reservoir.js';
import { F13 } from './toit.js';
import { F14, F15, F16, F17 } from './mat.js';
import { F18 } from './tete.js';
import { F04 as general } from './general.js';
import { avecPatine } from '../_patine/index.js';

// Machine neuve et un peu sale : peinture intacte.
const F04 = avecPatine(general, { cle: '5200', etat: 'neuve' });

export default { F04, F05, F06, F07, F08, F09, F10, F11, F12, F13, F14, F15, F16, F17, F18 };

export const refonte = {
  date: '2026-12-22',
  sources: 'Manuel P15125-MRI (pages F01 à F18), photos de la machine, fiche technique 5200, modèle SolidWorks CUBEX5200 REF (cotes)',
};
