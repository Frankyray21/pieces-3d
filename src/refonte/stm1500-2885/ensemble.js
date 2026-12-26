// P002 : la foreuse 2885 à sa place de travail. Console derrière la foreuse (photo prise de côté) ; groupe à la même place par rapport à elle
// que sur le modèle de type, hors champ des quatre photos. Boyaux : boyaux.js.
import * as THREE from 'three';
import { outilsPose, k } from '../_machines/stm.js';
import { cableTreuil } from '../_machines/stm-mat.js';
import { plancherStm } from '../_machines/stm-plancher.js';
import { croute, railsNus } from './poutre.js';
import { boyaux } from './boyaux.js';

/** Planches brun-jaune, sèches, ternies par les bottes (vue-cote et vue-ensemble) ; les madriers se distinguent par leur clarté, pas par leur couleur. */
const BOIS = { nom: 'planches-2885', teinte: 0xa08a65, roux: 0x836945, use: 0xb8a57f, crasse: 0x5c4d36, ocre: 0x957f56, contraste: 0.28, usure: 0.42, boue: 0.55, eau: 0.1, pieds: [[0.1, 0, 1.2, 0.34], [3.35, -1.2, 0.4, 0.4]] };
const ID = 'stm1500-2885';
/** Jambes : obstacles des boyaux, par tronçons. */
export const jambes = (pose) => { const O = outilsPose(pose), { bas, haut } = pose.jambes, w = O.mat(haut), n = 9; return [-1, 1].flatMap((s) => Array.from({ length: n }, (_, i) => { const p = (f, j) => (bas[j] + ((j === 2 ? haut[2] : w[j]) - bas[j]) * f) * k, a = i / n, b = (i + 1) / n, z = [s * p(a, 2), s * p(b, 2)]; return [Math.min(p(a, 0), p(b, 0)) - 0.03, Math.max(p(a, 0), p(b, 0)) + 0.03, p(a, 1), p(b, 1), Math.min(...z) - 0.03, Math.max(...z) + 0.03]; })); };

export function ensemble(api, pose) {
  const F = api.sub('P010', { quality: 0.64 });
  const machine = new THREE.Group(); machine.add(F, cableTreuil(pose, { rouleau: true, fin: [2432, 1158] }), railsNus(pose), croute(pose));
  api.part('1', machine, [0, 0, 0.6], { labelAt: [0.4, 2.2, 0] });
  const L = boyaux(api, pose, F, { cle: ID, jambes: jambes(pose) });
  api.part('2', L.groupe.o, [0.9, 0, 0.6]);
  api.part('3', L.console.o, [0.5, 0, -0.5]);
  api.part('4', plancherStm({ x0: -2.0, x1: 6.4, z0: -2.7, z1: 3.6, graine: 5, larg: 0.23, bois: BOIS }));
  return { view: { dir: [-0.18, 0.36, 1], cadre: { min: [-1.35, 0, -1.0], max: [2.7, 3.9, 0.6] } } };
}
