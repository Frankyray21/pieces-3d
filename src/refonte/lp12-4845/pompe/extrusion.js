// Extrusions à contour redressé : S.extrude retourne les parois des trous quand le contour tourne dans le sens horaire
// (elles deviennent invisibles) ; on remet donc le contour dans le sens direct avant d'extruder.
import * as C from '../commun.js';

const direct = (p) => (p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) < 0 ? [...p].reverse() : p);
export const tx = (p, ...o) => C.tx(direct(p), ...o);
export const ty = (p, ...o) => C.ty(direct(p), ...o);
export const tz = (p, ...o) => C.tz(direct(p), ...o);
