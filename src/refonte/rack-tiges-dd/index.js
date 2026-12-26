// Support de tiges de forage (« rack à rods ») de Machines Roger International, refait à neuf par Opus 5.6 :
// P01 le support (support.js), P02 son installation par étapes (installation.js). Relevé : RELEVE.md.
import { avecPatine, preparer } from '../../models/patine-outils.js';
import { P01 } from './support.js';
import { P02 as installation } from './installation.js';

/** Outils et travailleurs posés hors liste (api.add) : préparés comme les pièces. */
const P02 = (api, ...r) => installation({ ...api, add: (o) => api.add(preparer(o)) }, ...r);

export const refonte = { date: '2026-12-22', sources: 'certification Forcetech P19113, procédure PRO-DD-ST-008 et photo du support en service' };
export default { P01: avecPatine(P01), P02: avecPatine(P02) };
