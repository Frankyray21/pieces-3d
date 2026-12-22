// Cubex MRI 5200, unité MRI 2500 : machine réelle refaite à neuf par Opus 5.6 d'après ses photos (RELEVE.md).
import base from '../cubex-mri-5200/index.js';
import { F04 as general } from './general.js';
import { avecPatine } from '../_patine/index.js';

// En service : laque rouge encore vive, poussière sur les dessus, chenilles boueuses, mât gras (photos).
const F04 = avecPatine(general, { cle: '2500', etat: 'service' });

export default { ...base, F04 };
export const refonte = { date: '2026-12-22', sources: 'Photos de la machine (12) ; manuel P15125-MRI pour le modèle de type' };
