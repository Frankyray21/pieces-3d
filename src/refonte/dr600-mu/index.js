// DR Fabrication DR600-MU refaite à neuf d'après son manuel de pièces. Relevé des cotes : RELEVE.md.
import { P002 } from './ensemble.js';
import { P003, P004 } from './caisse.js';
import { P005, P006, P011, P012 } from './roues.js';
import { P013 } from './capots.js';
import { P014, P015, P026 } from './tables.js';
import { P016, P017 } from './mat.js';
import { P018, P019, P020, P021 } from './tete.js';
import { P024, P025 } from './treuil.js';
import { P027 } from './ecran.js';

export default { P002, P003, P004, P005, P006, P011, P012, P013, P014, P015, P016, P017, P018, P019, P020, P021, P024, P025, P026, P027 };
export const refonte = {
  date: '2026-12-22',
  sources: 'Manuel de pièces DR600-MU : couverture, vues éclatées des pages 2 à 27, coupe Fairfield T2A5C43S',
  usure: { vue: 'P002', options: { neuve: true } },
};
