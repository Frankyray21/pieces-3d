// Cubex MRI 5200, unité MRI 2500 : machine réelle refaite à neuf par Opus 5.6 d'après ses photos (RELEVE.md).
import base from '../cubex-mri-5200/index.js';
import { F04 as general } from './general.js';
import { ZINCS } from '../cubex-mri-5200/embouts.js';
import { avecPatine } from '../_patine/index.js';

// En service : laque rouge encore vive, poussière sur les dessus, chenilles boueuses, mât gras (photos).
const F04 = avecPatine(general, { cle: '2500', etat: 'service', poussiere: 1, charge: 1.6, guide: 0.3, hauts: [1.75, 3.35, 1, 0.75],
  matieres: { ...ZINCS, 'rouge-mat': { couleur: 0x614a41, voile: 0.42, blanchi: 0.5 }, 'rouge-vif': { voile: 0.2, blanchi: 0.22, aretes: 1.2 }, 'armoire-noire': { couleur: 0x2b2b2a, voile: 0.2, charge: 1.45 }, 'acier-gras': { couleur: 0x74603f, metal: 0.95, rugosite: 0.24, lustre: 1, poussiere: 0.15, coulures: 0 }, 'brun-pied': { aretes: 1.6, poussiere: 0.65 } } });

export default { ...base, F04 };
export const refonte = { date: '2026-12-22', sources: 'Photos de la machine (12) ; manuel P15125-MRI pour le modèle de type' };
