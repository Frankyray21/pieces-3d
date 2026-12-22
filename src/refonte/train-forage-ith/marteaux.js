// Marteaux de 3, 4 et 6 po (F01, F02, F04) et leurs driver subs : fourreau, raccord de tête à deux méplats, filets.
import { relief, angles, entaille, anglesMeplat, male, piece, filet, M, PI, TAU } from './commun.js';

export const MARTEAUX = {
  3: { R: 41, ep: 847, api: '2-3-8', h: 33, Rc: 39.5, vis: 78, Lt: 119, pas: 5, rq: 28.5, n: 8, Lq: 158 },
  4: { R: 50, ep: 943, api: '2-3-8', h: 40.5, Rc: 48.5, vis: 95, Lt: 145, pas: 6, rq: 34.5, n: 8, Lq: 188 },
  6: { R: 71, ep: 1123, api: '3-1-2', h: 57.5, Rc: 69.5, vis: 135, Lt: 206, pas: 8, rq: 49, n: 12, Lq: 265 },
};
export const rayonFilet = (q) => q.Rc * 0.89;
const PROF = 1.9;
export const CREUX = 0.84; // rayon au fond des cannelures, en part du rayon des dents (F04, étape 12)

/** Cannelures : rayon à l'angle a. Dents trapézoïdales de rayon rs, creux de rayon rr. */
export const cannelure = (n, rs, rr) => (a) => {
  const p = Math.abs((((a * n) / TAU) % 1 + 1.5) % 1 - 0.5); // 0 : milieu de dent, 0,5 : milieu de creux
  return p < 0.25 ? rs : p > 0.33 ? rr : rs + ((rr - rs) * (p - 0.25)) / 0.08;
};
export const anglesCannelure = (n) => Array.from({ length: n }, (_, k) => [-0.33, -0.25, -0.12, 0, 0.12, 0.25, 0.33, 0.42, 0.5, 0.58].map((p) => ((k + p) * TAU) / n)).flat();

/** ou : distingue deux exemplaires du même marteau (chacun sa graine de saleté). */
export function marteau(t, ou = '') {
  const q = MARTEAUX[t], { R, h, ep } = q, D = 2 * R, a0 = 1.3, k = R * 0.07;
  return piece(`marteau|${t}${ou}`, () => {
    const m = male(q.api), rt = rayonFilet(q) + 0.3, joint = ep - D * 1.2, // F02 : deux encoches étagées par méplat, joint à 1,2 Ø sous l'épaulement
      e = [0.77, 0.5, 0.4, 0.13].map((f) => ep - D * f), prof = q.Lt - q.vis + 8;
    const am = m.contour(ep), fond = am.at(-1)[1];
    return [
      // fourreau, du bas au joint du raccord de tête
      relief([[0, rt + 1.9], [0, R - 1.8], [0.6, R - 0.6], [1.8, R], [ep * 0.3, R], [joint - D * 1.05, R], [joint - D * 0.55, R], [joint - 1.5, R], [joint, R - 1.5], [joint, R - 4]], angles(72), 'fourreau'),
      // raccord de tête
      relief([[joint, R - 4], [joint + 2.6, R - 4], [joint + 2.6, R - 1.2], [joint + 3.8, R - 0.2], ...entaille(e[0], e[1], R - 0.2, h * 0.975, a0, k), ...entaille(e[2], e[3], R - 0.2, h, a0, k), [ep - D * 0.085, R - 0.2], [ep - D * 0.05, R * 0.985], [ep - D * 0.02, R * 0.95], [ep, R * 0.88], ...am], angles(64, [...anglesMeplat(R - 0.2, h, a0, k), ...anglesMeplat(R - 0.2, h * 0.975, a0, k)]), 'fourreau'),
      m.filet(ep),
      // passage d'air, fermé par le clapet
      relief([am.at(-1), [ep + 22, fond], [ep + 17, fond * 0.8], [ep + 24, fond * 0.6], [ep + 28, fond * 0.3], [ep + 29, 0]], angles(32), 'alesage'),
      // bas : taraudage du driver sub, puis alésage du piston
      relief([[ep * 0.3, 0], [ep * 0.3, rt - 3], [prof + 6, rt - 3], [prof + 3, rt + 0.3], [3, rt + 0.3], [0, rt + 1.9]], angles(56), 'alesage', { creux: true }),
      filet(4, prof, rt - PROF, { pas: q.pas, prof: PROF, interne: true, m: M('filet'), seg: 44 }),
    ];
  }, { frotte: (y) => { const D = 2 * R, joint = ep - D * 1.2; return y > ep ? 0 : y > joint ? 0.3 : Math.max(0, 1 - Math.max(0, joint - D * 0.5 - y) / (D * 0.5)); } });
}

/** Graisse brune étalée à la main sur les filets (F08, étape 8) : épaisse, en plis obliques, bords irréguliers, lèvre du haut nette. */
function graisse(x0, x1, r, e, g) {
  const N = 44, L = x1 - x0, pli = (u) => 1 - Math.abs(2 * (u - Math.floor(u)) - 1) ** 1.7;
  const ep = (x, a) => {
    const v = (x - x0) / L, o = 0.35 * Math.sin(2 * a + g) + 0.2 * Math.sin(5 * a + 2 * g + v * 4);
    return 0.3 + 0.42 * pli(v * 4.5 + o + 0.55 * Math.sin(a + g)) + 0.3 * pli(v * 9 - a * 1.27 + 0.6 * Math.sin(3 * a + g) + g) * (0.5 + 0.5 * Math.sin(2 * a + 5 * v + g)) + 0.13 * Math.sin(17 * a + 23 * v + 2 * Math.sin(4 * a)) + 0.2 * Math.max(0, Math.sin(a * 2 + 7 * v + 3 * g));
  };
  const bas = (a) => L * (0.012 + 0.02 * Math.sin(3 * a + g) + 0.014 * Math.sin(8 * a)), haut = (a) => L * (0.05 + 0.045 * Math.sin(2 * a + 2 * g) + 0.03 * Math.sin(7 * a + g));
  const l = Array.from({ length: N + 1 }, (_, i) => {
    const t = i / N, x = (a) => x0 + bas(a) + (L - bas(a) - haut(a)) * t, b = Math.min(1, Math.min(t, 1 - t) * 14) ** 0.5;
    return [x, (a) => r - PROF * 0.8 + (PROF * 0.8 + e * ep(x(a), a)) * b - 0.6 * (1 - b)];
  });
  return relief(l, angles(110), 'graisse', { vif: 0.3, bords: false });
}
export function pieceDriver(t, gras = false, k = 0) {
  const q = MARTEAUX[t], { Rc, vis: V, Lt } = q, r = rayonFilet(q), n0 = V + (Lt - V) * 0.76;
  const dent = cannelure(q.n, q.rq + 0.5, q.rq * CREUX + 0.5), large = q.rq + 1.6;
  return [
    relief([[2, large - 0.8], [0, large + 0.6], [0, Rc - 1.6], [0.5, Rc - 0.5], [1.6, Rc], [V - 2.2, Rc], [V - 0.6, Rc - 0.7], [V, Rc - 2.2], [V, r - PROF - 0.6], [V + 2.5, r - PROF - 0.6], [V + 3.5, r - PROF - 0.35], [n0 - 1.5, r - PROF - 0.35], [n0, r - 0.7], [n0 + (Lt - n0) * 0.42, r - 0.7], [n0 + (Lt - n0) * 0.42, r - 1.9], [n0 + (Lt - n0) * 0.62, r - 1.9], [n0 + (Lt - n0) * 0.62, r - 0.7], [Lt - 1.4, r - 0.7], [Lt, r - 2.2], [Lt, large + 0.4], [Lt - 1.5, large - 0.6]], angles(72), 'chuck'),
    relief([[Lt - 1.5, large - 0.6], [Lt - 3, dent], [3.5, dent], [2, large - 0.8]], angles(8, anglesCannelure(q.n)), 'chuck', { creux: true }),
    filet(V + 2.5, n0 - 0.5, r, { pas: q.pas, prof: PROF, m: M(gras ? 'filetGras' : 'filetSec'), seg: 56 }),
    ...(gras ? [graisse(V + 0.6, Lt - (Lt - V) * 0.12, r, Rc * 0.085, t + k * 1.7)] : []),
  ];
}
export const driver = (t, gras = false, k = 0) => piece(`driver|${t}|${gras}|${k}`, () => pieceDriver(t, gras, k), { graisse: 0.12 });
