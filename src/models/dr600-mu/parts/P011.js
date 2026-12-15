// P011 — Kit de pneus (page 11) : une paire de roues jumelées, telle que montée sur une boîte de roue.
// Repère local (celui des roues de _chassis.js) : axe des roues = Y, origine dans le plan d'appui des deux jantes
// sur la bride du moyeu, +Y vers l'extérieur de la foreuse. Roue extérieure 12-A = pneu 12-01 sur jante extérieure
// 12-02 (FA030, voile en retrait) ; roue intérieure 12-B = pneu 12-01 sur jante intérieure 12-03 (FA031).
// Cotes : pneu plein ORCA 7.00-15/5.50 [norme : jante de 15 po, largeur 7 po], jantes [mesure p. 11] ; ../layout.js
// (ROUE) et _chassis.js. Éclaté comme la p. 11 : le long de l'axe.
import { pneu, jante, Y_INT, Y_EXT } from './_chassis.js';

export default function P011(api) {
  api.part('12-01', pneu(api, Y_EXT), [0, 0.45, 0]);
  api.part('12-01', pneu(api, Y_INT), [0, -0.45, 0]);
  api.part('12-02', jante(api, true), [0, 0.15, 0]);
  api.part('12-03', jante(api, false), [0, -0.15, 0]);
  return { view: { dir: [0.7, 0.9, 0.35] } };
}
