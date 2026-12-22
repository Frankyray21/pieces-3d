// Cubex 6200, unité 2819 : machine réelle refaite à neuf par Opus 5.6 d'après ses 13 photos (RELEVE.md).
import base from '../cubex-mri-6200/index.js';
import { P01 as general } from './general.js';
import { avecPatine } from '../_patine/index.js';

// En service, très poussiéreuse (photos).
const P01 = avecPatine(general, { cle: '2819', etat: 'service', poussiere: 1,
  // Matières qui gardent leur éclat sous la poussière : embouts et boulons clairs (photos 4 et 5), tige mouillée (photo 1).
  matieres: { 'embout-2819': { lustre: 0.95, poussiere: 0.6, rouille: 0 }, 'boulon-2819': { lustre: 0.95, poussiere: 0.55, rouille: 0.05 }, 'tige-2819': { lustre: 1, poussiere: 0, coulures: 0, bas: 0 } } });

export default { ...base, P01 };
export const refonte = { date: '2026-12-22', sources: 'Photos de la machine (13), fiche du mât Orion ; dessins MRI de 2021 pour la 6200 de type' };
