// Cubex/MRI 6200 refaite à neuf d'après les dessins MRI de 2021 (pages F01 à F12), les photos de la vraie machine et la fiche 6200.
import { F05, F06, F07 } from '../cubex-mri-5200/chenille.js';
import { F10 } from '../cubex-mri-5200/moteur.js';
import { F14, F15, F16, F17 } from '../cubex-mri-5200/mat.js';
import { F12 } from '../cubex-mri-5200/reservoir.js';
import { F18 } from '../cubex-mri-5200/tete.js';
import { P02 } from './toit.js';
import { P03 } from './plaque.js';
import { P04 } from './reservoir.js';
import { P01 as general } from './general.js';
import { avecPatine } from '../_patine/index.js';

// Patins et maillons d'acier nu : les photos d'une 6200 (unité 2819, n° 3 et 10 à 12) montrent un acier gris-brun, poli à la crête des barrettes et
// bourré de boue entre elles, jamais de jaune. Le jaune reste sur la 5200, dont le manuel (F03 à F06) le dessine.
export const chenilleNue = { F05, F06 };

// Machine presque neuve et un peu sale : laque entière au plat, partie jusqu'à l'acier par bouts sur les arêtes (photo 3).
const P01 = avecPatine(general, { cle: '6200', etat: 'neuve', rives: 0.8, charge: 1.1, matieres: {
  red: { aretes: 0.42, brillant: 0.7 }, soudureRouge: { frottees: 0, coulures: 0.2 },
  black: { brillant: 0, frottements: 0, frottees: 0.4, charge: 1.2 },   // un seul lustre : sur le noir, une plage mate se lit comme une tache
  boulonZinc: { peints: 0.68, teinte: 0xa0141b, lustre: 0.72, poussiere: 0.8 }, zinc: { lustre: 0.88, poussiere: 0.5 },
  acierChenille: { couleur: 0x6f675d, aretes: 1.6, lustre: 0.8 },
  'tige-6200': { couleur: 0x7a5c44, metal: 0.85, rugosite: 0.34, mouille: 0.82, poussiere: 0.1, bas: 0.12, coulures: 0.4 },
  blue: { couleur: 0x6f8c9b, voile: 0.5, charge: 1.6, brillant: 0.35 }, fonteBleue: { couleur: 0x6f8c9b, voile: 0.5, charge: 1.6, brillant: 0.35 }, 'conduite-6200': { voile: 0.3, charge: 1.25 },
  boyauAirGris: { poussiere: 0.8 } } });

export default { F05, F06, F07, F10, F12, F14, F15, F16, F17, F18, P01, P02, P03, P04 };

export const refonte = {
  date: '2026-12-22',
  sources: 'Dessins MRI de 2021 (toit 10071900, plaque 10071400, réservoir 10102600), photos de la machine, fiche technique 6200, modèle SolidWorks CUBEX6200 REF (cotes), pièces communes de la 5200 (P15125-MRI)',
};
