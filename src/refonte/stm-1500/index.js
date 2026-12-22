// STM-1500 refaite à neuf par Opus 5.6 d'après le manuel et les photos de vraies machines (voir RELEVE.md).
import console_ from './console/index.js';
import foreuse from './foreuse/index.js';
import { tourne } from './foreuse/ensemble.js';
import { avecPatine } from '../_machines/patine.js';

// Machine neuve, à peine sale : lustre qui varie d'une tôle à l'autre, fond de poussière dans les angles et le long des cordons de
// soudure, un peu de graisse à la broche et de boue sous les patins. Ni éclat, ni rouille.
const NEUVE = (opts) => {
  const a = ((opts?.incl || 0) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return {
    cle: `stm-1500-${opts?.incl || 0}`, axe: [c, s, 0],
    foyers: [[-0.06, 1.235], [0.42, 1.235]].map(([x, y]) => { const [X, Y] = tourne([x * 1000, y * 1000], opts?.incl || 0); return [X / 1000, Y / 1000, 0, 0.13]; }),
    defaut: { creux: 0.42, dessus: 0.09, poussiere: 0x6f6a64, graisse: 0.5, lustre: 0.65, coulures: 0.12 },
    pieces: { 1: { creux: 0.4, dessus: 0.24, boue: 0.5, hautBoue: 0.1, teinteBoue: 0x6b645a }, 4: { creux: 0.4, dessus: 0.22 } },
    sauf: /^chrome/,
  };
};
const PLACE_NEUVE = { cle: 'stm-1500-place', defaut: { creux: 0.4, dessus: 0.1, poussiere: 0x6f6a64, boue: 0.4, hautBoue: 0.1, teinteBoue: 0x6b645a, lustre: 0.6, coulures: 0.12 }, sauf: /^chrome/ };

export default { ...console_, ...foreuse, P010: avecPatine(foreuse.P010, NEUVE), P002: avecPatine(foreuse.P002, PLACE_NEUVE, ['2', '3']) };
export const refonte = {
  date: '2026-12-22',
  sources: 'Manuel de la STM-1500 (pages 1.01 à 8.4) et photos de machines réelles',
  usure: { vue: 'P002', options: { neuve: true } },
};
