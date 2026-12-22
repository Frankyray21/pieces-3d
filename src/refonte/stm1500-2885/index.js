// STM-1500, unité MRI 2885 : machine réelle refaite à neuf par Opus 5.6 d'après ses photos (RELEVE.md).
import { base, foreusePosee } from '../_machines/stm.js';
import { TREUIL } from './treuil.js';
import { PEINTURES, USURE, retouche, PATINE, PATINE_PLACE } from './peintures.js';
import { avecPatine } from '../_machines/patine.js';
import { ensemble, jambes } from './ensemble.js';
import { ajouterTraces } from '../stm-1500/pose-boyau.js';
import TRACES from './traces.js';

ajouterTraces(TRACES);

export const POSE = { incl: 41, relevage: 310, avance: 0, treuil: 0, rallonge: true, jambes: { bas: [1000, 184, 388], haut: [2110, 688, 215] } };
/** Moteur du treuil du côté −Z : ses boyaux traversent le traîneau devant le treuil. */
const BOYAUX = { cle: 'stm1500-2885', inverse: true, plus: jambes(POSE),
  viaA: { versB: [-1, 0, 0.5], via: [[-0.2, 0.27, 0.32], [0.05, 0.22, 0.3], [0.3, 0.2, 0.27], [0.55, 0.15, 0.2], [0.82, 0.14, 0.08], [1.05, 0.26, -0.06], [1.2, 0.38, -0.12]] },
  viaB: { versB: [-0.7, 0, 0.7], via: [[-0.1, 0.16, 0.31], [0.15, 0.19, 0.27], [0.32, 0.19, 0.23], [0.6, 0.13, 0.19], [0.86, 0.2, 0.12], [1.05, 0.34, 0.09], [1.18, 0.42, 0.05]] } };
const P010 = (api) => foreusePosee(api, POSE, { peintures: PEINTURES(), usure: USURE, retouche, boyaux: BOYAUX });
const P002 = (api) => ensemble(api, POSE);
export default { ...base, ...TREUIL, P002: avecPatine(P002, PATINE_PLACE, ['2', '3']), P010: avecPatine(P010, PATINE(POSE)) };
export const refonte = { date: '2026-12-22', sources: 'Quatre photos de la machine, manuel de la STM-1500 (pages 1.01, 1.10 et 8.0)' };
