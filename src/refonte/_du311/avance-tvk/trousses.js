// Feuilles des trousses de boyaux (P054, P058, P060, P064, P084, P088, P090) : boyaux et raccords en place, avec leurs repères.
// Les pièces où ils se branchent sont montrées autour, sans repère. seul : trousse sans ce contexte (dans P032).
import { poser } from '../outils.js';
import { PLACES, POS160 } from './montage.js';
import { poserTrousse, cloisonContexte, jointsContexte } from './reseau.js';

/** Pièces de contexte de chaque trousse. */
const AUTOUR = {
  P054: ['P130', 'P164', 'P148', 'P150', 'P152'], P058: ['P130', 'P138', 'P046', 'P156'], P060: ['P036', 'P050', 'P052', 'P152', 'P164'],
  P064: ['P130', 'P092', 'P042', 'P056', 'P126'], P084: ['P070'], P088: ['P130', 'P042', 'P150', 'P156'], P090: [],
};
/** Vue éclatée : les boyaux s'écartent de leur orifice, repère par repère. */
const ECART = { P054: [-0.5, 0, 0], P058: [0.3, 0.2, 0.4], P060: [-0.4, 0.1, 0], P064: [-0.35, 0.2, 0], P084: [0.4, 0, -0.35], P088: [-0.5, 0.1, 0], P090: [0, 0.35, 0] };
const VUE = { P054: [-1, 0.5, 0.6], P058: [0.7, 0.5, 1], P060: [-1, 0.9, -0.5], P064: [-0.7, 0.8, 0.9], P084: [0.9, 0.4, -0.9], P088: [-1, 0.45, -0.55], P090: [0.5, 0.6, 1] };

const trousse = (kit) => (api, { ensemble: e = false, seul = false, cloison = true } = {}) => {
  if (!seul) {
    for (const [, f, pos, r, op] of PLACES) if (AUTOUR[kit].includes(f)) api.add(poser(api, f, pos, r || null, { ...(op || {}), ensemble: true }));
    if (kit === 'P060') api.add(poser(api, 'P160', POS160, null, { ensemble: true, accouple: true }));
  }
  if (cloison && kit === 'P088') api.add(cloisonContexte(e));
  if (cloison && kit === 'P090') { api.add(jointsContexte(e)); if (!seul) api.add(cloisonContexte(e)); }
  const d = ECART[kit];
  poserTrousse(kit, (ref, o, i) => api.part(ref, o, d.map((v) => v * (0.5 + 0.12 * (+ref % 9) + 0.05 * i)), { noLabel: i > 0 }), e);
  return { view: { dir: VUE[kit] } };
};
export const [P054, P058, P060, P064, P084, P088, P090] = ['P054', 'P058', 'P060', 'P064', 'P084', 'P088', 'P090'].map(trousse);
