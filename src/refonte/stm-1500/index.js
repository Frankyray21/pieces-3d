// STM-1500 refaite à neuf par Opus 5.6 d'après le manuel et les photos de vraies machines (voir RELEVE.md).
import console_ from './console/index.js';
import foreuse from './foreuse/index.js';
import { tourne } from './foreuse/ensemble.js';
import { avecPatine } from '../_machines/patine.js';
import { avecFini } from '../_machines/stm-fini.js';

// Machine neuve, à peine sale : lustre qui varie d'une tôle à l'autre, fond de poussière dans les angles et le long des cordons de
// soudure, un peu de graisse à la broche et de boue sous les patins. Ni éclat, ni rouille.
const NEUVE = (opts) => {
  const a = ((opts?.incl || 0) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return {
    cle: `stm-1500-${opts?.incl || 0}`, axe: [c, s, 0],
    // Graisse : serre-tiges et mandrin, bout de la tige d'avance, presse-étoupe de son vérin, pivot du mât.
    foyers: [[-0.55, 1.13, 0.2], [-0.06, 1.235, 0.17], [0.42, 1.235, 0.15], [0.1, 0.852, 0.24], [1.55, 0.852, 0.2], [-0.48, 0.597, 0.14]]
      .map(([x, y, r]) => { const [X, Y] = tourne([x * 1000, y * 1000], opts?.incl || 0); return [X / 1000, Y / 1000, 0, r]; }),
    defaut: { creux: 0.75, dessus: 0.12, poussiere: 0x686661, fine: 0.22, graisse: 0.55, lustre: 0.8, coulures: 0.2, terni: 0.5, aretes: 0.16, mains: 0.25 },
    pieces: {
      1: { creux: 0.75, dessus: 0.35, boue: 0.4, hautBoue: 0.08, teinteBoue: 0x46433e, aretes: 0.3 }, 4: { creux: 0.7, dessus: 0.25, aretes: 0.3 },
      // Poutre, support, table et tête : là où ça glisse et suinte, film gras dans les angles et le long des rives.
      2: { creux: 0.74, dessus: 0.3, graisse: 0.65, encrasse: 0.36, coulures: 0.4 }, 5: { creux: 0.8, dessus: 0.3, graisse: 0.7, encrasse: 0.34, coulures: 0.4 },
      3: { creux: 0.8, encrasse: 0.25 }, 11: { creux: 0.85, graisse: 0.75, encrasse: 0.3 }, 9: { creux: 0.9, graisse: 0.6, encrasse: 0.22, coulures: 0.3 }, 10: { creux: 0.85, encrasse: 0.2 }, 12: { creux: 0.9, encrasse: 0.25 }, 15: { creux: 0.85, encrasse: 0.2 },
    },
    sauf: /^(chrome|glissiere)/,
  };
};
const PLACE_NEUVE = { cle: 'stm-1500-place', defaut: { creux: 0.75, dessus: 0.14, poussiere: 0x686661, fine: 0.22, boue: 0.4, hautBoue: 0.08, teinteBoue: 0x46433e, lustre: 0.8, coulures: 0.2, terni: 0.5, aretes: 0.16, mains: 0.25 }, sauf: /^chrome/ };

/** Film de poussière de galerie sur les dessus (toit du groupe, mât, dessus de la console), et reflet borné des détails fins. */
const FINI = { cle: 'stm-1500', poussiere: 0.55, teinte: 0x77736c, pieces: { 1: { poussiere: 0.22 }, 4: { poussiere: 0.26 }, 3: { poussiere: 0.3 }, 2: { poussiere: 0.62 }, 9: { poussiere: 0.8 }, 11: { poussiere: 0.7 }, 20: { poussiere: 0.8 } } };

export default { ...console_, ...foreuse, P010: avecFini(avecPatine(foreuse.P010, NEUVE), FINI), P002: avecFini(avecPatine(foreuse.P002, PLACE_NEUVE, ['2', '3']), FINI) };
export const refonte = {
  date: '2026-12-22',
  sources: 'Manuel de la STM-1500 (pages 1.01 à 8.4) et photos de machines réelles',
  usure: { vue: 'P002', options: { neuve: true } },
};
