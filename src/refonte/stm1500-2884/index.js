// STM-1500, unité MRI 2884 : machine réelle refaite à neuf par Opus 5.6 d'après ses quatre photos (RELEVE.md).
import { base, foreusePosee } from '../_machines/stm.js';
import { avecPatine } from '../_machines/patine.js';
import { plancher, teindre } from '../_machines/plancher.js';
import { peintures, usure, retouche, plaquesJaunes } from './peintures.js';
import { PATINE, PATINE_PLACE, BOIS } from './matieres.js';
import { place, POSE, BOYAUX } from './boyaux.js';
import { ajouterTraces } from '../stm-1500/pose-boyau.js';
import TRACES from './traces.js';

ajouterTraces(TRACES);

const VUE = [-0.3, 0.4, -1];           // côté hydraulique, d'où sont prises les photos
const P010 = (api) => foreusePosee(api, POSE, { sans: ['20', '14'], peintures: peintures(), usure, retouche, vue: VUE, boyaux: BOYAUX });

const P002 = (api) => {
  const F = api.sub('P010', { quality: 0.6 });
  api.part('1', F);
  const W = place(api, F);
  plaquesJaunes(W.console.o);
  api.part('2', W.groupe.o); api.part('3', W.console.o); api.add(W.boyaux);
  api.part('4', teindre(plancher({ x0: -2.2, x1: 6.4, z0: -4.6, z1: 1.2, eau: 1, graine: 4, larg: 0.25 }), BOIS));
  return { view: { dir: VUE, cadre: { min: [-1.95, 0, -2.2], max: [2.2, 1.75, 0.6] } } };
};
export default { ...base, P002: avecPatine(P002, PATINE_PLACE, ['2', '3']), P010: avecPatine(P010, PATINE(POSE)) };
export const refonte = { date: '2026-12-22', sources: 'Photos de la machine et manuel de la STM-1500' };
