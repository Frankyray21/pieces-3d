// Cubex MRI 5200, unité MRI 2500 : machine réelle refaite à neuf par Opus 5.6 d'après ses photos (RELEVE.md).
import base from '../cubex-mri-5200/index.js';
import { F04 as general } from './general.js';
import { ZINCS } from '../cubex-mri-5200/embouts.js';
import { avecPatine } from '../_patine/index.js';

// En service : laque rouge encore vive, poussière sur les dessus, chenilles boueuses, mât gras (photos).
const F04 = avecPatine(general, { cle: '2500', etat: 'service', poussiere: 1, charge: 1.6, guide: 0.3, hauts: [1.9, 3.35, 0.5, 0.75],
  matieres: { ...ZINCS, 'rouge-mat': { couleur: 0x935a54, voile: 0.6, blanchi: 0.1, frottees: 0.3 }, 'rouge-vif': { voile: 0.2, blanchi: 0.1, aretes: 1.3, frottees: 0.3 }, 'rouge-ecaille': { couleur: 0x8c3a3a, voile: 0.42, blanchi: 0.45, aretes: 2.2, frottees: 0.3 }, 'toit-gris': { gravier: 1, charge: 1.5, aretes: 0.4 }, boulonZinc: { peints: 0.45, teinte: 0x8e1c20, lustre: 0.55, poussiere: 0.8, rouille: 0.1 }, 'moyeu-gris-blanc': { voile: 0.4, charge: 1.5 }, 'armoire-noire': { couleur: 0x2b2b2a, voile: 0.2, charge: 1.45 }, 'acier-gras': { couleur: 0x94714a, metal: 0.95, rugosite: 0.24, lustre: 1, poussiere: 0.15, coulures: 0 }, 'brun-pied': { aretes: 1.6, poussiere: 0.65 } } });

export default { ...base, F04 };
export const refonte = { date: '2026-12-22', sources: 'Photos de la machine (12) ; manuel P15125-MRI pour le modèle de type' };
