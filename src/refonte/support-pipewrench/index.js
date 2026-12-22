// Support à pipewrench 0102806, refait à neuf d'après son plan d'assemblage. Relevé des cotes : RELEVE.md.
import { P001 } from './support.js';
import { situation } from './situation.js';

export { dessusTraverse, PLAN } from './support.js';
export { pose, NQ } from './situation.js';
export default { P001, P002: (api) => situation(api, 18), P003: (api) => situation(api, 24), P004: (api) => situation(api, 36) };
export const refonte = { date: '2026-12-22', sources: 'Plan d’assemblage soudé 0102806 (vues, cotes, soudures, nomenclature) ; mises en situation P002 à P004 du dossier' };
