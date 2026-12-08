// P193 — Tige du vérin de direction 815-0224 « Rod Assembly » (manuel 2011076, pages 168 et 169).
// Repère : origine sur l'axe de l'œil de tige (rotule 1000546), tige le long de -x (vers le piston), axe de l'œil = y.
// Cotes (VD, P191) : œil en goutte de Ø 4,3 po (cou de 1,76 po à 3,44 po de l'axe), tige chromée Ø 1-3/4 po jusqu'à
// la portée du piston (18,1 po de l'axe), portée Ø 1,4 po puis filet 1-1/4 po NF ; bout de tige à 21 po de l'axe.
// Graisseur 1/8 NPT sur le flanc incliné de l'œil (dessin). Hors tout : 23,2 po × 4,3 po.
import { inch } from '../dim.js';
import { VD, rotule, graisseur } from './P191.js';

const I = inch;

export default function P193(api) {
  const { S } = api;
  const { at, group, lathe, extrude } = S;
  const Re = I(VD.oeilR), te = I(VD.oeilT), rt = I(VD.tige / 2);
  const xc = I(3.44), cw = I(0.88); // pied de l'œil (soudure sur la tige), demi-largeur du cou

  // Œil en goutte : cercle de rayon Re prolongé par deux flancs tangents jusqu'au cou.
  const g = group();
  const th = Math.PI / 2 + Math.asin((Re - cw) / xc);
  const pts = [];
  for (let k = 0; k <= 28; k++) { const q = -th + (k / 28) * (2 * th); pts.push([Re * Math.cos(q), Re * Math.sin(q)]); }
  pts.push([-xc, cw], [-xc, -cw]);
  g.add(at(extrude(pts, te, 'black', { holes: [[0, 0, I(VD.rotule.R)]], bevel: 0.0015 }), [0, 0, 0], [Math.PI / 2, 0, 0]));
  // Tige : collet soudé sous l'œil, fût chromé, portée du piston, filet du contre-écrou.
  const xs = 18.08, xp = 19.76, xf = 21.0;
  g.add(lathe([[0, -I(xf)], [I(0.55), -I(xf)], [I(0.62), -I(xf) + 0.002], ...S.thread(I(0.625), -I(xf) + 0.002, -I(xp), { pitch: I(1 / 12) * 3, maxTurns: 8 }),
    [I(0.7), -I(xp)], [I(0.7), -I(xs)], [rt - 0.001, -I(xs) + 0.0005], [rt, -I(xs) + 0.0015], [rt, -I(3.75)], [rt + 0.003, -I(3.6)], [cw * 1.05, -xc], [0, -xc]], 'chrome', { axis: 'x', seg: 36 }));
  g.add(at(S.weldRing(rt + 0.002, 0.006, 'black', { axis: 'x' }), [-xc - 0.003, 0, 0]));
  // La tige soudée est l'assemblage 815-0224 lui-même (pas de ligne propre) : objet de situation.
  api.add(g);

  // 1 — rotule 1000546 dans l'œil de tige.
  api.part('1', rotule(api), [0, 0.12, 0]);
  // 2 — graisseur 1/8 NPT sur le flanc incliné de l'œil, perçage vers la rotule.
  const tq = [Re * Math.cos(-th), Re * Math.sin(-th)], M = [(tq[0] * 0.6 - xc * 0.4), (tq[1] * 0.6 - cw * 0.4)];
  const phi = Math.atan2(Math.cos(-th), Math.sin(-th));
  api.part('2', at(group(at(graisseur(api), [0, 0, 0], [Math.PI / 2, 0, 0])), [M[0], 0, M[1]], [0, phi, 0]), [-0.03, 0, -0.07]);
  return { view: { dir: [0.2, 1, 0.3] } };
}
