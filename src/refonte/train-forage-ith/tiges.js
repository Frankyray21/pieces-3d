// Tiges de 3 1/2 et 5 1/2 po (photo F11) : bout du haut à deux entailles plates étagées, bout du bas à une entaille,
// bourrelets de soudure par friction, peinture au bord irrégulier.
import { relief, angles, entaille, anglesMeplat, male, femelle, piece, PI } from './commun.js';

export const DIAM = {
  '3-1-2': { R: 44.45, h: 38.1, e: 44, nerf: 12, col: 18, bas: [70, 128], soud: 158, nu: 176, api: '2-3-8' },
  '5-1-2': { R: 69.85, h: 57.15, e: 58, nerf: 14, col: 24, bas: [84, 156], soud: 190, nu: 212, api: '3-1-2' },
};
export function tige(pieds, couleur, diam) {
  const t = DIAM[diam], { R, h } = t, L = pieds * 304.8, a0 = 0.35 * pieds + (couleur === 'noir' ? 1.9 : 0.6), k = 3.5;
  return piece(`tige|${pieds}|${couleur}|${diam}`, () => {
    const m = male(t.api), f = femelle(t.api), h1 = L - t.col, h2 = h1 - t.e - t.nerf, sh = L - t.soud;
    const soudure = (x) => [[x - 4, R], [x - 2.4, R + 0.7], [x - 0.8, R + 0.8], [x, R + 0.15], [x + 0.8, R + 0.8], [x + 2.4, R + 0.7], [x + 4, R]];
    const A = angles(56, anglesMeplat(R, h, a0, k));
    const vague = (x, s, d) => (a) => x + s * (4 * Math.sin(2 * a + d) + 2 * Math.sin(5 * a + 2 * d) + 0.5 * Math.sin(17 * a + d));
    const bas = t.nu, haut = L - t.nu;
    const cache = 1 + 3 + 10 + 7;
    return [
      relief([...f.contour.slice(-1), [0, R - 2.5], [0.7, R - 0.8], [2.5, R], ...entaille(...t.bas, R, h, a0, k), ...soudure(t.soud), [bas + 14, R], [haut - 14, R], ...soudure(sh), ...entaille(h2 - t.e, h2, R, h, a0, k), ...entaille(h1 - t.e, h1, R, h, a0, k), [L - 4, R], [L - 1, R - 1.2], [L, R - 4], ...m.contour(L)], A, 'bout', { saute: (i) => i === cache }), // rien sous la peinture : pas de scintillement
      relief([...m.contour(L).slice(-1), [L - 60, m.contour(L).at(-1)[1]], ...f.contour], angles(40), 'alesage', { creux: true }),
      m.filet(L), f.filet(),
      relief([[vague(bas, 1, a0), R + 0.02], [vague(bas + 0.8, 1, a0), R + 0.15], [vague(haut - 0.8, 1, a0 + 2), R + 0.15], [vague(haut, 1, a0 + 2), R + 0.02]], angles(72), couleur),
    ];
  }, { frotte: (y) => 0.35 + 0.35 * Math.max(0, 1 - Math.min(y - t.nu, L - t.nu - y) / 260) }); // F11 : éraflées partout, davantage près des mâchoires
}
