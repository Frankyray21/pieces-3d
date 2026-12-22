// Air, eau et électricité de la place de travail ITH Cubex, refaits à neuf par Opus 5.6 d'après les photos du client
// (console 600 V de près, boyaux au sol) et les cotes de la fiche. Relevé : RELEVE.md. Mètres, Y vers le haut, sol à
// y = 0 ; électricité contre le mur, plan z = 0. Un repère de la liste = une pièce.
import { avecPatine } from '../../models/patine-outils.js';
import { P01, P02 } from './boyaux.js';
import { P03 } from './electricite.js';
import { P04 } from './balisage.js';

export const refonte = {
  date: '2026-12-22',
  sources: 'Photos de places de travail du client (console 600 V vue de près, boyaux au sol) et cotes de la fiche ; bidons, trépieds, boîte de défaut à la terre et arrêt d\'urgence sans photo, formes usuelles',
};

/** Vue d'ensemble : l'électricité contre le mur, l'air et l'eau au sol devant, le balisage plus loin. */
export const POSE = { P03: [0, 0, 0], P01: [0, 0, 1.35], P02: [0.15, 0, 2.85], P04: [0.1, 0, 3.75] };
function P00(api) {
  [['1', 'P01'], ['2', 'P02'], ['3', 'P03'], ['4', 'P04']].forEach(([ref, id]) => { const g = api.sub(id); g.position.set(...POSE[id]); api.part(ref, g, null); });
  return { view: { dir: [0.26, 0.36, 0.9], cadre: { min: [-3.05, -0.1, 0.1], max: [3.4, 2.1, 3.85] } } };
}

const V4 = Object.fromEntries(Object.entries({ P01, P02, P03, P04 }).map(([k, f]) => [k, avecPatine(f)]));
export default { P00, ...V4 };
