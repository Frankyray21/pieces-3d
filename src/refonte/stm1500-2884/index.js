// STM-1500, unité MRI 2884 : machine réelle refaite à neuf par Opus 5.6 d'après ses quatre photos (RELEVE.md).
import * as THREE from 'three';
import { base, foreusePosee } from '../_machines/stm.js';
import { plancher } from '../_machines/plancher.js';
import { peintures, usure, retouche, plaquesJaunes } from './peintures.js';
import { place, POSE, BOYAUX } from './boyaux.js';
import { ajouterTraces } from '../stm-1500/pose-boyau.js';
import TRACES from './traces.js';

ajouterTraces(TRACES);

const VUE = [-0.3, 0.4, -1];           // côté hydraulique, d'où sont prises les photos
const P010 = (api) => foreusePosee(api, POSE, { sans: ['20', '14'], peintures: peintures(), usure, retouche, vue: VUE, boyaux: BOYAUX });

/** Planches larges, brunes et mouillées (60900 à 60902). */
let BOIS = null;
const sol = () => {
  const p = plancher({ x0: -2.2, x1: 6.4, z0: -4.6, z1: 1.2, eau: 1, graine: 4, larg: 0.25 });
  p.traverse((o) => { if (o.material?.name === 'planches-place') { BOIS ??= Object.assign(o.material.clone(), { name: 'planches-2884', color: o.material.color.clone().multiply(new THREE.Color(0xb0a184)), roughness: 0.72 }); o.material = BOIS; } });
  return p;
};

const P002 = (api) => {
  const F = api.sub('P010', { quality: 0.7 });
  api.part('1', F);
  const W = place(api, F);
  plaquesJaunes(W.console.o);
  api.part('2', W.groupe.o); api.part('3', W.console.o); api.add(W.boyaux);
  api.part('4', sol());
  return { view: { dir: VUE, cadre: { min: [-1.95, 0, -2.2], max: [2.2, 1.75, 0.6] } } };
};
export default { ...base, P002, P010 };
export const refonte = { date: '2026-12-22', sources: 'Photos de la machine et manuel de la STM-1500' };
