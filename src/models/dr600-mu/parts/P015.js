// P015 — Table de rotation inférieure GA007 (page 15), repère foreuse (table à 0°).
// Mécano-soudé (rep. 1) : plaque de base à coins coupés, boulonnée sur la couronne du slew drive du châssis
// (CHASSIS.slew, ouverture carrée au centre et cercle de vis), quatre longerons le long de X (deux caissons
// intérieurs, deux longerons extérieurs en T à goussets) sur lesquels coulisse la table supérieure (P014).
// Plaques d'usure GP0057 (rep. 3, 4) vissées sur les longerons ; attaches de bras GP0007 (rep. 2, 2) à l'arrière de
// la plaque ; bras courts GP0104 (rep. 4, 2) entre ces attaches et celles de la table supérieure (P014 rep. 8) :
// ils bloquent la coulisse en transport ; bras longs GP0108 (rep. 5, 2, « not included ») dessinés à côté sur la
// page : rangés ici à plat sur la plaque, entre les longerons.
// Cotes : TABLE_INF, CHASSIS.slew (layout.js) et GLISS, BRAS (_mat.js) ; sections et entraxes [estimé] d'après la
// page 15. Éclaté comme la page : plaques d'usure vers le haut, bras vers l'arrière et les côtés.
import { CHASSIS, TABLE_INF as T } from '../layout.js';
import { J, GLISS as G, BRAS, bx, profilY, profilZ, rect, hull, circle, bras } from './_mat.js';
import { enJaune } from '../peinture.js';

export default enJaune(P015);
function P015(api) {
  const S = api.S;
  const { at, group } = S;
  const yP = T.y0 + G.plaque, [xa, xb] = G.x, yR = G.yRail;
  const w = [];
  // Plaque de base : coins coupés, ouverture carrée et vis sur la couronne.
  {
    const c = 0.07, sl = CHASSIS.slew;
    const out = [[T.x0 + c, -T.z], [T.x1 - c, -T.z], [T.x1, -T.z + c], [T.x1, T.z - c], [T.x1 - c, T.z], [T.x0 + c, T.z], [T.x0, T.z - c], [T.x0, -T.z + c]];
    const holes = [rect(sl.x - 0.11, sl.z - 0.11, sl.x + 0.11, sl.z + 0.11)];
    for (let k = 0; k < 12; k++) { const a = (k + 0.5) * Math.PI / 6; holes.push([sl.x + (sl.r - 0.04) * Math.cos(a), sl.z + (sl.r - 0.04) * Math.sin(a), 0.008]); }
    w.push(profilY(api, out, holes, G.plaque, T.y0 + G.plaque / 2));
    w.push(S.boltCircle(12, sl.r - 0.04, 0.014, 0.03, 'zinc', { pos: [sl.x, yP, sl.z], phase: Math.PI / 12 }));
  }
  for (const s of [-1, 1]) {
    w.push(bx(api, [xa, yP, s * G.int[0]], [xb, yR, s * G.int[1]]));
    w.push(bx(api, [xa, yP, s * G.ame[0]], [xb, yR - G.aileT, s * G.ame[1]]));
    w.push(bx(api, [xa, yR - G.aileT, s * G.aile[0]], [xb, yR, s * G.aile[1]]));
    // Goussets de l'âme, du côté intérieur.
    for (let x = xa + 0.1; x < xb; x += 0.22) w.push(bx(api, [x - 0.02, yP, s * (G.ame[0] - 0.03)], [x + 0.02, yR - G.aileT, s * G.ame[0]], J, 0.006));
  }
  // Butée avant (aileron de la page 15).
  w.push(profilZ(api, [[T.x1 - 0.1, yP], [T.x1 - 0.005, yP], [T.x1 - 0.005, yP + 0.05], [T.x1 - 0.04, yP + 0.09]], [], 0.012, 0));
  api.part('1', group(...w), [0, 0, 0]);

  // 3 — Plaques d'usure des longerons (4).
  for (const s of [-1, 1]) for (const [z0, z1] of [G.int, G.aile]) {
    const p = group(bx(api, [xa + 0.01, yR, s * z0], [xb - 0.01, T.top, s * z1], 'brass', 0.001));
    for (let k = 0; k < 5; k++) p.add(S.cyl(0.006, 0.0006, 'blackOxide', { pos: [xa + 0.1 + k * (xb - xa - 0.2) / 4, T.top, s * (z0 + z1) / 2] }));
    api.part('3', p, [0, 0.22 + (z0 === G.int[0] ? 0.06 : 0), 0]);
  }
  // 2 — Attaches de bras (oreille à lumière, sur la plaque) ; 4 — bras courts ; 5 — bras longs (rangés).
  for (const s of [-1, 1]) {
    const o = profilZ(api, hull([[BRAS.x0 - 0.035, yP], [BRAS.x0 + 0.035, yP], ...circle([BRAS.x0, BRAS.y], 0.028, 16)]), [[BRAS.x0, BRAS.y, 0.009]], 0.02, s * BRAS.z, J);
    api.part('2', group(o, bx(api, [BRAS.x0 - 0.045, yP, s * BRAS.z - 0.03], [BRAS.x0 + 0.045, yP + 0.008, s * BRAS.z + 0.03])), [-0.2, 0.12, 0]);
    api.part('4', at(bras(api, BRAS.court), [BRAS.x0, BRAS.y, s * BRAS.z]), [-0.35, 0.3, 0]);
    api.part('5', at(bras(api, BRAS.long), [xa + 0.2, yP + 0.023, s * 0.245], [Math.PI / 2, 0, 0]), [-0.3, 0.1, s * 0.5]);
  }
  return { view: { dir: [-0.8, 0.7, 1] } };
}
