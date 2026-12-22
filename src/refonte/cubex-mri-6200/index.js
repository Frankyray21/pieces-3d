// Cubex/MRI 6200 refaite à neuf d'après les dessins MRI de 2021 (pages F01 à F12), les photos de la vraie machine et la fiche 6200.
import { F05, F06, F07 } from '../cubex-mri-5200/chenille.js';
import { F10 } from '../cubex-mri-5200/moteur.js';
import { F14, F15, F16, F17 } from '../cubex-mri-5200/mat.js';
import { F12 } from '../cubex-mri-5200/reservoir.js';
import { F18 } from '../cubex-mri-5200/tete.js';
import { M } from '../cubex-mri-5200/outils.js';
import { P02 } from './toit.js';
import { P03 } from './plaque.js';
import { P04 } from './reservoir.js';
import { P01 as general } from './general.js';
import { avecPatine } from '../_patine/index.js';

/** Patins, maillons et axes jaunes : pages F03 à F06 du manuel, comme sur la 5200 de type. L'unité 2819 garde l'acier nu (photos). */
const jaune = (F) => (api, o = {}) => F({ ...api, part: (ref, obj, ...r) => { obj.traverse?.((m) => { if (m.isMesh && m.material.name === 'acierChenille') m.material = M.jaune; }); return api.part(ref, obj, ...r); } }, o);
export const chenilleNue = { F05, F06 };

// Machine neuve et un peu sale : peinture intacte.
const P01 = avecPatine(general, { cle: '6200', etat: 'neuve' });

export default { F05: jaune(F05), F06: jaune(F06), F07, F10, F12, F14, F15, F16, F17, F18, P01, P02, P03, P04 };

export const refonte = {
  date: '2026-12-22',
  sources: 'Dessins MRI de 2021 (toit 10071900, plaque 10071400, réservoir 10102600), photos de la machine, fiche technique 6200, modèle SolidWorks CUBEX6200 REF (cotes), pièces communes de la 5200 (P15125-MRI)',
};
