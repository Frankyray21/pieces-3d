// STM-1500, unité MRI 2873 : machine réelle refaite à neuf par Opus 5.6 d'après ses photos (RELEVE.md).
import { base, foreusePosee, tige } from '../_machines/stm.js';
import { plancher } from '../_machines/plancher.js';
import { placeStm, rabattreCapot } from '../_machines/stm-place.js';

export const POSE = { incl: +(globalThis.process?.env.INCL || 0), relevage: 600, avance: 1500, treuil: -1000, rallonge: false };
const P010 = (api) => foreusePosee(api, POSE, { sans: ['20'], retouche: (ref, o) => { if (ref === '4') rabattreCapot(o); } });
const P002 = (api) => {
  const F = api.sub('P010', { quality: 0.7 });
  api.part('1', F);
  const W = placeStm(api, POSE, F);
  api.part('2', W.groupe.o); api.part('3', W.console.o); api.add(W.boyaux);
  api.part('4', plancher({ x0: -1.6, x1: 4.9, z0: -5.4, z1: 1.6 }));
  return { view: { dir: [-0.3, 0.42, 1] } };
};
export default { ...base, P002, P010 };
export const refonte = { date: '2026-12-22', sources: 'Photos de la machine' };
