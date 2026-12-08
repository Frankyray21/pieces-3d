// P095 — Pompe 1013338 : limiteur de cylindrée (1013338-D, manuel 2011076, pages 70 et 71).
// Repère de la pompe (voir P093) : origine sur l'axe de l'arbre à la face d'appui de la bride, x = axe de l'arbre.
// Vis de butée parallèle à l'arbre, vissée par l'arrière dans le bossage taraudé du haut du couvercle (y = 0,055,
// z = -0,045, dessin), bloquée par l'écrou d'étanchéité 3 sur son joint torique 2. Vis Ø 5/8 po × 2-1/4 po, écrou
// 15/16 po sur plats (estimés à l'échelle de l'éclaté). Hors tout : 0,07 × 0,03 × 0,03 m.
import { inch } from '../dim.js';
import { PO } from './P093.js';

const I = inch;
export const LIM = { x: PO.xCa - 0.012, y: 0.055, z: -0.045 };

export default function P095(api) {
  const { S } = api;
  const { at, group, lathe } = S;
  const { x, y, z } = LIM;
  const r = I(0.3125);
  // 1 — vis de butée 1017381 : tige filetée sur toute la longueur utile, téton de butée devant, six-pans creux derrière.
  api.part('1', at(lathe([[0, -0.03], [r * 0.6, -0.03], [r * 0.6, -0.022], ...S.thread(r, -0.02, 0.026, { pitch: I(1 / 18) * 2.5, maxTurns: 10 }), [r * 0.5, 0.027], [0, 0.027]], 'steel', { axis: '-x', seg: 22 }), [x, y, z]), [-0.18, 0, 0]);
  // 2 — joint torique 1016972 sous l'écrou.
  api.part('2', at(S.torus(r * 1.12, I(0.05), 'rubber', { axis: 'x' }), [x - 0.0015, y, z]), [-0.12, 0, 0]);
  // 3 — écrou d'étanchéité 1017382 : six-pans 15/16 po à collerette.
  api.part('3', at(group(S.nut(I(0.9375), I(0.4), 'zinc', { axis: 'x' }), at(S.ring(I(0.5), r, I(0.08), 'zinc', { axis: 'x' }), [I(0.24), 0, 0])), [x - 0.003 - I(0.2) - I(0.08), y, z]), [-0.09, 0, 0]);
  return { view: { dir: [-1, 0.5, -0.6] } };
}
