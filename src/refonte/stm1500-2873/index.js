// STM-1500, unité MRI 2873 : machine réelle refaite à neuf par Opus 5.6 d'après ses photos (RELEVE.md).
import { base, foreusePosee, tige } from '../_machines/stm.js';
import { plancher } from '../_machines/plancher.js';

export const POSE = { incl: 0, relevage: 600, avance: 1500, treuil: -1000, rallonge: false };
const P010 = (api) => foreusePosee(api, POSE, { sans: ['20'] });
const P002 = (api) => { api.part('1', api.sub('P010')); api.part('4', plancher({ x0: -1.6, x1: 4.9, z0: -5, z1: 2 })); return { view: { dir: [-0.3, 0.42, 1] } }; };
export default { ...base, P002, P010 };
export const refonte = { date: '2026-12-22', sources: 'Photos de la machine' };
