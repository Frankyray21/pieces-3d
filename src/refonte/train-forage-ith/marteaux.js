// Marteaux de 3, 4 et 6 po (F01, F02, F04) et leurs driver subs : fourreau, raccord de tête à deux méplats, filets.
import { relief, angles, entaille, anglesMeplat, male, piece, filet, M, PI, TAU } from './commun.js';

export const MARTEAUX = {
  3: { R: 41, ep: 847, api: '2-3-8', h: 34, Rc: 39.5, vis: 78, Lt: 119, pas: 5, rq: 28.5, n: 8, Lq: 158 },
  4: { R: 50, ep: 943, api: '2-3-8', h: 42, Rc: 48.5, vis: 95, Lt: 145, pas: 6, rq: 34.5, n: 8, Lq: 188 },
  6: { R: 71, ep: 1123, api: '3-1-2', h: 60, Rc: 69.5, vis: 135, Lt: 206, pas: 8, rq: 49, n: 12, Lq: 265 },
};
export const rayonFilet = (q) => q.Rc * 0.89;
const PROF = 1.9;

/** Cannelures : rayon à l'angle a. Dents trapézoïdales de rayon rs, creux de rayon rr. */
export const cannelure = (n, rs, rr) => (a) => {
  const p = Math.abs((((a * n) / TAU) % 1 + 1.5) % 1 - 0.5); // 0 : milieu de dent, 0,5 : milieu de creux
  return p < 0.25 ? rs : p > 0.33 ? rr : rs + ((rr - rs) * (p - 0.25)) / 0.08;
};
export const anglesCannelure = (n) => Array.from({ length: n }, (_, k) => [-0.33, -0.25, -0.12, 0, 0.12, 0.25, 0.33, 0.42, 0.5, 0.58].map((p) => ((k + p) * TAU) / n)).flat();

export function marteau(t) {
  const q = MARTEAUX[t], { R, h, ep } = q, D = 2 * R, a0 = 0.95, k = R * 0.08;
  return piece(`marteau|${t}`, () => {
    const m = male(q.api), rt = rayonFilet(q) + 0.3, joint = ep - D * 0.92, e1 = ep - D * 0.24, e0 = ep - D * 0.7, prof = q.Lt - q.vis + 8;
    const am = m.contour(ep), fond = am.at(-1)[1];
    const vague = (x, d) => (a) => x + D * (0.09 * Math.sin(2 * a + d) + 0.05 * Math.sin(5 * a + 2 * d) + 0.02 * Math.sin(13 * a + d));
    return [
      // fourreau, du bas au joint du raccord de tête
      relief([[0, rt + 1.9], [0, R - 1.8], [0.6, R - 0.6], [1.8, R], [ep * 0.16 + D * 0.17, R], [ep * 0.6 - D * 0.17, R], [joint - 1.5, R], [joint, R - 1.5], [joint, R - 4]], angles(72), 'fourreau', { saute: (i) => i === 4 }),
      relief([[vague(ep * 0.16, 0.4), R + 0.02], [vague(ep * 0.16 + 1, 0.4), R + 0.28], [vague(ep * 0.6, 2), R + 0.28], [vague(ep * 0.6 + 1, 2), R + 0.02]], angles(80), 'noirMarteau'),
      // raccord de tête
      relief([[joint, R - 4], [joint + 2.6, R - 4], [joint + 2.6, R - 1.2], [joint + 3.8, R - 0.2], ...entaille(e0, e1, R - 0.2, h, a0, k), [ep - D * 0.09, R - 0.2], [ep - D * 0.03, R * 0.955], [ep, R * 0.88], ...am], angles(64, anglesMeplat(R - 0.2, h, a0, k)), 'bruni'),
      m.filet(ep),
      // passage d'air, fermé par le clapet
      relief([am.at(-1), [ep + 22, fond], [ep + 17, fond * 0.8], [ep + 24, fond * 0.6], [ep + 28, fond * 0.3], [ep + 29, 0]], angles(32), 'alesage'),
      // bas : taraudage du driver sub, puis alésage du piston
      relief([[ep * 0.3, 0], [ep * 0.3, rt - 3], [prof + 6, rt - 3], [prof + 3, rt + 0.3], [3, rt + 0.3], [0, rt + 1.9]], angles(56), 'alesage', { creux: true }),
      filet(4, prof, rt - PROF, { pas: q.pas, prof: PROF, interne: true, m: M('filet'), seg: 44 }),
    ];
  });
}

export function pieceDriver(t) {
  const q = MARTEAUX[t], { Rc, vis: V, Lt } = q, r = rayonFilet(q), n0 = V + (Lt - V) * 0.76;
  const dent = cannelure(q.n, q.rq + 0.5, q.rq * 0.9 + 0.5), large = q.rq + 1.6;
  return [
    relief([[2, large - 0.8], [0, large + 0.6], [0, Rc - 1.6], [0.5, Rc - 0.5], [1.6, Rc], [V - 2.2, Rc], [V - 0.6, Rc - 0.7], [V, Rc - 2.2], [V, r - PROF - 0.6], [V + 2.5, r - PROF - 0.6], [V + 3.5, r - PROF - 0.35], [n0 - 1.5, r - PROF - 0.35], [n0, r - 0.7], [n0 + (Lt - n0) * 0.42, r - 0.7], [n0 + (Lt - n0) * 0.42, r - 1.9], [n0 + (Lt - n0) * 0.62, r - 1.9], [n0 + (Lt - n0) * 0.62, r - 0.7], [Lt - 1.4, r - 0.7], [Lt, r - 2.2], [Lt, large + 0.4], [Lt - 1.5, large - 0.6]], angles(72), 'chuck'),
    relief([[Lt - 1.5, large - 0.6], [Lt - 3, dent], [3.5, dent], [2, large - 0.8]], angles(8, anglesCannelure(q.n)), 'chuck', { creux: true }),
    filet(V + 2.5, n0 - 0.5, r, { pas: q.pas, prof: PROF, m: M('filet'), seg: 56 }),
  ];
}
export const driver = (t) => piece(`driver|${t}`, () => pieceDriver(t), { graisse: 0.4 });
