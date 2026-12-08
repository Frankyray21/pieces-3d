// P155 — Installation du réservoir hydraulique 628-3847 (manuel 2011076, pages 130 et 131).
// Le réservoir 628-3848 (P157) est accroché par sa plaque en C au flanc DROIT de l'avant du cadre motorisé, juste
// derrière les oreilles d'articulation : la vue de côté du dessin est prise du côté droit (avant à droite, x vers
// la droite, y vers le haut), et la photo du côté droit de la MRI 4845 montre le filtre de retour rouge à
// manomètre et l'étiquette « HYDRAULIC RETURN FILTER BYPASS » sur ce caisson. (Le caisson avant gauche est le
// réservoir 628-2444 du groupe hydraulique, P143.)
// Repère du porteur (dim.js) : origine au sol sous l'axe d'articulation, x vers l'avant, z vers la droite.
// Place : celle du caisson avant de P028 (AR.caisson, x de -1,12 à -0,38 m), côté droit ; plaque en C contre le
// flanc du cadre (z = 0,43 m, largeur du caisson central de P028), fond de la cuve à 0,45 m du sol.
// Cotes : vis HHCS 1/2 NC × 2-1/4 GR8 (8), écrous Nylstop 1/2 (8), rondelles plates 1/2 (16), couple 90 lb·pi
// (dessin) ; flanc du cadre 16 mm (estimé).
import { inch, RAIL } from '../dim.js';
import { AR } from './P028.js';
import { sousOu, tole } from '../outils.js';
import { RES3848, reservoir3848Simple } from './P157.js';

/** Pose du réservoir 628-3848 dans le repère du porteur (origine de P157 : centre du fond de la cuve). */
export const POSE3848 = {
  pos: [(AR.caisson.x0 + AR.caisson.x1) / 2, 0.45, 0.43 + RES3848.plaque.t + RES3848.zMil],
};

export default function P155(api) {
  const { S } = api;
  const { at, group, box, bolt, nut } = S;
  const I = inch;
  const [xc, yb, zc] = POSE3848.pos;
  const zPl = 0.43 + RES3848.plaque.t; // face extérieure de la plaque en C (appui des têtes)
  const zF = 0.43 - 0.016; // face intérieure du flanc du cadre (appui des écrous)

  // 1 — réservoir hydraulique 628-3848 (P157).
  api.part('1', at(group(sousOu(api, 'P157', () => reservoir3848Simple(api))), [xc, yb, zc]), [0, 0, 0.45]);

  // 2 / 3 / 4 — vis 1/2 × 2-1/4 (×8) par les trous de la plaque en C, rondelle sous la tête et sous l'écrou.
  for (const [x, y] of RES3848.trous) {
    const X = xc + x, Y = yb + y;
    api.part('4', at(S.washer(I(0.53), I(0.27), I(0.1), 'zinc', { axis: 'z' }), [X, Y, zPl + I(0.05)]), [0, 0, 0.3]);
    api.part('2', bolt(I(0.5), I(2.25), 'zinc', { axis: 'z', pos: [X, Y, zPl + I(0.1)] }), [0, 0, 0.38]);
    api.part('4', at(S.washer(I(0.53), I(0.27), I(0.1), 'zinc', { axis: 'z' }), [X, Y, zF - I(0.05)]), [0, 0, -0.15]);
    api.part('3', nut(I(0.75), I(0.5), 'zinc', { axis: 'z', pos: [X, Y, zF - I(0.1) - I(0.25)] }), [0, 0, -0.22]);
  }

  // 5 — cadre motorisé (REF) : avant du cadre soudé, simplifié — flancs à grande échancrure (vue de côté), traverse
  // avant, oreilles d'articulation haute et basse avec leurs bossages.
  {
    const g = group();
    const fl = [[-2.3, 1.24], [-0.36, 1.24], [-0.36, 0.38], [-1.16, 0.38], [-1.16, 0.95], [-1.2, 0.99], [-2.05, 0.99], [-2.1, 0.94], [-2.1, 0.38], [-2.3, 0.38]];
    for (const s of [-1, 1]) g.add(at(tole(api, fl, 0.016, 'red', [[-2.2, 1.1, 0.04], [-2.2, 0.6, 0.035], [-2.2, 0.75, 0.035]]), [0, 0, s * (0.43 - 0.008)]));
    g.add(box(0.016, 0.86, 0.83, 'red', { pos: [-0.368, 0.81, 0] }));
    for (const s of [-1, 1]) g.add(box(1.94, 0.016, 0.12, 'red', { pos: [-1.33, 1.232, s * 0.37] }));
    g.add(box(0.2, 0.016, 0.62, 'red', { pos: [-0.46, 1.232, 0] }));
    for (const [y0, y1] of [[RAIL + I(2.8), RAIL + I(5.9)], [RAIL - I(16.3), RAIL - I(12.6)]]) {
      const ep = y1 - y0;
      g.add(at(S.extrude([[-0.36, -0.3], [-0.12, -0.24], [0.08, -0.1], [0.08, 0.1], [-0.12, 0.24], [-0.36, 0.3]], ep, 'red', { holes: [[0, 0, I(1.6)]], bevel: 0.004 }), [0, (y0 + y1) / 2, 0], [Math.PI / 2, 0, 0]));
      g.add(at(S.ring(I(3.4), I(1.6), ep + 0.01, 'red'), [0, (y0 + y1) / 2, 0]));
    }
    api.part('5', g, [-0.3, 0, -0.3]);
  }

  return { view: { dir: [0.4, 0.55, 1] } };
}
