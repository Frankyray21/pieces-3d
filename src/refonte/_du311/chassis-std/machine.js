// P010 : machine complète.
import { poser } from '../outils.js';
export function P010(api, opts = {}) {
  const e = { ensemble: true };
  api.part('11', poser(api, 'P208', [0, 0, 0], null, e), [0, 0, 0]);
  api.part('9', poser(api, 'P416', [0, 0, 0], null, e), [-1.2, 0, 0]);
  api.part('10', poser(api, 'P164', [0, 0, 0], null, e), [1.2, 0, 0]);
  return { view: { dir: [0.75, 0.5, 0.75] } };
}
