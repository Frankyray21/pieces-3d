// Cubex 6200, unité 2819 : machine réelle refaite à neuf par Opus 5.6 d'après ses 13 photos (RELEVE.md).
import base, { chenilleNue } from '../cubex-mri-6200/index.js';
import { P01 as general } from './general.js';
import { avecPatine } from '../_patine/index.js';

// En service, très poussiéreuse (photos) ; bâti et mât : rouge sombre encore franc sur les faces debout (photos 3, 7 et 10).
const P01 = avecPatine(general, { cle: '2819', etat: 'service', poussiere: 1, rives: 0.4, charge: 1.45, masquer: ['metal-nu-fondu'],
  // Matières qui gardent leur éclat sous la poussière : embouts et boulons clairs (photos 4 et 5), tige mouillée (photo 1).
  matieres: { 'bati-2819': { couleur: 0x5b2b26, voile: 0.16, blanchi: 0.35 }, 'rouge-2819': { couleur: 0xa31c1e }, 'table-2819': { couleur: 0x6e342e, blanchi: 0, frottees: 0.25, rives: 0.9 }, 'gris-moteur-2819': { voile: 0.3, charge: 1.2, coulures: 0.3, brillant: 0.3, frottees: 0.2 },
    'embout-2819': { lustre: 0.95, poussiere: 0.6, rouille: 0 }, 'boulon-2819': { lustre: 0.95, poussiere: 0.55, rouille: 0.05 }, 'boyau-noir-2819': { poussiere: 0.5 }, 'boyau-neuf-2819': { poussiere: 0.28 }, 'boyau-blanc-2819': { poussiere: 0.45 }, 'boyau-gris-2819': { poussiere: 0.6 }, 'tresse-2819': { lustre: 0.9, poussiere: 0.4, rouille: 0.05 }, 'cable-gris-2819': { poussiere: 0.45, bas: 0.3 }, 'rouge-vif-2819': { couleur: 0xa81d1e, voile: 0.26, blanchi: 0.7, aretes: 1.7, coulures: 1.3 }, 'soudure-2819': { poussiere: 0.12, coulures: 0.3 } } });

export default { ...base, ...chenilleNue, P01 };
export const refonte = { date: '2026-12-22', sources: 'Photos de la machine (13), fiche du mât Orion ; dessins MRI de 2021 pour la 6200 de type' };
