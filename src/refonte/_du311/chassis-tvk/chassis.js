// P186 / P188 : châssis équipé. Repère de la machine : sol y = 0, x = 0 au milieu des chenilles, X avant, Z droite.
import { G, S, T, bloc } from '../outils.js';
import { monter } from './montage.js';

export function P186(api, opts = {}) {
  monter(api, (ref, o, ecl) => api.part(ref, o, ecl));
  for (const r of ['5', '8', '14', '20']) api.part(r, bloc(-3, -2.9, 0.4, 0.5, 0, 0.1), [0, 0, 0]);
  return { view: {} };
}
