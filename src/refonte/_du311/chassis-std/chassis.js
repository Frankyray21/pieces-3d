// P208 / P210 / P212 : châssis équipé de la DU311 sur roues. Repère de la machine : sol y = 0, x = 0 au milieu des essieux.
import { monter, P208L } from './montage.js';
export function P208(api, opts = {}) {
  const e = { ensemble: true };
  const o = monter(api, P208L, e);
  return { view: { dir: [0.8, 0.5, 0.8] } };
}
