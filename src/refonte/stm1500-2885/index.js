// STM-1500, unité MRI 2885 : machine réelle refaite à neuf par Opus 5.6 d'après ses photos (RELEVE.md).
import { base, foreusePosee } from '../_machines/stm.js';
import { TREUIL } from './treuil.js';
import { PEINTURES, USURE, retouche } from './peintures.js';
import { ensemble } from './ensemble.js';

export const POSE = { incl: 41, relevage: 310, avance: 0, treuil: 0, rallonge: true, jambes: { bas: [1000, 184, 388], haut: [2110, 688, 215] } };
const P010 = (api) => foreusePosee(api, POSE, { peintures: PEINTURES(), usure: USURE, retouche });
const P002 = (api) => ensemble(api, POSE);
export default { ...base, ...TREUIL, P002, P010 };
export const refonte = { date: '2026-12-22', sources: 'Quatre photos de la machine, manuel de la STM-1500 (pages 1.01, 1.10 et 8.0)' };
