// Pompe triplex à pistons Bean 420 (FMC L0918, American Manufacturing AL0918B), refaite à neuf d'après son manuel :
// voir RELEVE.md. Cotes et orifices exportés pour le tube à l'eau, qui la porte.
import * as THREE from 'three';
import { patiner } from '../_eau/patine.js';
import { CREUX } from './cotes.js';
import { po } from '../_eau/outils.js';
import { P02 } from './mecanique.js';
import { P03 } from './hydraulique.js';

/** Volume du jour entre bloc et bâti, dans le repère de la pompe (m) : `ombre` de patine.js. */
export const ombreCreux = () => new THREE.Box3(new THREE.Vector3(...po(...CREUX.min)), new THREE.Vector3(...po(...CREUX.max)));

export * from './cotes.js';
export { P02, P03 };

/** Pompe complète. Option entrainement : vis de l'arbre côté moteur laissées à la cloche d'accouplement. */
export function P01(api, opts = {}) {
  api.part('A', api.sub('P02', opts.entrainement ? { entrainement: true } : {}), [0.12, 0, 0]);
  const b = api.part('B', api.sub('P03'), [-0.22, 0, 0]);
  // Neuve et un peu sale ; posée sur le tube à l'eau, c'est lui qui la salit avec le reste.
  if (!opts.entrainement) patiner(b.parent, { pas: 0.0036, ombre: ombreCreux() });
  return { view: { dir: [-1, 0.6, -0.95] } };
}

export const refonte = {
  date: '2026-12-22',
  sources: 'Manuel AL0918B d\'American Manufacturing (figures 1, 2A, 2B, 3 et 7, tableaux 4, 7 et 8) et vue éclatée FMC L09-420 du catalogue TIME Ltd',
};
export default { P01, P02, P03 };
