// Diamec Smart 6 (U6) et manipulateur RHS, refaits à neuf d'après les manuels (relevé : RELEVE.md).
import P01 from './ensemble.js';
import P02 from './foreuse.js';
import P03 from './rhs.js';
import { P04, P05, P06 } from './annexes.js';

export default { P01, P02, P03, P04, P05, P06 };
export const refonte = {
  date: '2026-12-22',
  sources: 'manuels Diamec Smart 6 et RHS (figures et cotes publiées)',
  usure: { vue: 'P01', options: { neuve: true, solY: 0 } },
};
