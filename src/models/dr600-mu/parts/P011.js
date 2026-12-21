// P011 — Kit de pneus (page 11) : une paire de roues jumelées, telle que montée sur une boîte de roue.
// Repère local : roues debout sur le sol (y = 0), axe des roues = Z, origine sous le plan d'appui des deux jantes
// sur la bride du moyeu, +Z vers l'extérieur de la foreuse. Roue extérieure 12-A = pneu 12-01 sur jante extérieure
// 12-02 (FA030, voile en retrait) ; roue intérieure 12-B = pneu 12-01 sur jante intérieure 12-03 (FA031).
// Cotes : pneu plein ORCA 7.00-15/5.50 [norme : jante de 15 po, largeur 7 po], jantes [mesure p. 11] ; ../layout.js
// (ROUE) et _chassis.js. Éclaté comme la p. 11 : le long de l'axe.
import { ROUE } from '../layout.js';
import { pneu, jante, Y_INT, Y_EXT } from './_chassis.js';
import { enJaune } from '../peinture.js';

export default enJaune(P011);
function P011(api) {
  // Roues debout : l'axe Y du repère des roues est couché sur Z (roue extérieure vers +Z), posées au sol.
  const P = (ref, obj, ez) => {
    const g = api.S.group(obj);
    g.rotation.x = Math.PI / 2;
    g.position.y = ROUE.r;
    api.part(ref, g, [0, 0, ez]);
  };
  P('12-01', pneu(api, Y_EXT), 0.5);
  P('12-01', pneu(api, Y_INT), -0.5);
  P('12-02', jante(api, true), 0.2);
  P('12-03', jante(api, false), -0.2);
  return { view: { dir: [0.75, 0.4, 0.55] } };
}
