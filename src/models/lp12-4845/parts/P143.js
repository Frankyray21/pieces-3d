// P143 — Installation hydraulique 628-2705 (manuel 2011076, pages 118 et 119), du groupe hydraulique 2011076-HYD.
// Le réservoir 628-2444 (P145, huile de l'entraînement des roues) est boulonné par sa plaque d'appui au flanc
// GAUCHE de l'avant du cadre motorisé : le dessin le montre au premier plan, côté du garde-boue gauche « LP12 »,
// trappe ronde sur le pan coupé avant ; la photo du côté gauche le confirme (trappe à joint noir, reniflard blanc,
// étiquette « HYDRAULIC WHEEL DRIVE OIL RESERVOIR »).
// Repère du porteur (dim.js) : origine au sol sous l'axe d'articulation, x vers l'avant, z vers la droite.
// Place : caisson avant gauche de P028 (AR.caisson, x de -1,12 à -0,38 m) ; plaque d'appui contre le flanc du cadre
// (z = -0,43 m), fond de la cuve à 0,36 m du sol (dessus de la plaque à 1,18 m, sous le couvercle du caisson).
// Cotes : vis HHCS 1/2 NC × 2-1/4 GR8 (8), écrous Nylstop 1/2 (8), rondelles plates 1/2 (16) ; couple 80 lb·pi
// graissé / 110 lb·pi à sec (dessin).
import { inch } from '../dim.js';
import { AR } from './P028.js';
import { sousOu } from '../outils.js';
import { RES2444, reservoir2444Simple } from './P145.js';

export const POSE2444 = {
  pos: [(AR.caisson.x0 + AR.caisson.x1) / 2, 0.36, -(0.43 + RES2444.plaque.t + RES2444.zMil)],
};

export default function P143(api) {
  const { S } = api;
  const { at, group, bolt, nut } = S;
  const I = inch;
  const [xc, yb, zc] = POSE2444.pos;
  const zPl = -(0.43 + RES2444.plaque.t); // face extérieure de la plaque d'appui
  const zF = -(0.43 - 0.016); // face intérieure du flanc du cadre

  // 1 — réservoir hydraulique 628-2444 (P145).
  api.part('1', at(group(sousOu(api, 'P145', () => reservoir2444Simple(api))), [xc, yb, zc]), [0, 0, -0.45]);

  // 2 / 3 / 4 — vis 1/2 × 2-1/4 (×8) dans les encoches de la plaque, rondelles sous tête et sous écrou (×16).
  for (const [x, y] of RES2444.trous) {
    const X = xc + x, Y = yb + y;
    api.part('4', at(S.washer(I(0.53), I(0.27), I(0.1), 'zinc', { axis: 'z' }), [X, Y, zPl - I(0.05)]), [0, 0, -0.3]);
    api.part('2', bolt(I(0.5), I(2.25), 'zinc', { axis: '-z', pos: [X, Y, zPl - I(0.1)] }), [0, 0, -0.38]);
    api.part('4', at(S.washer(I(0.53), I(0.27), I(0.1), 'zinc', { axis: 'z' }), [X, Y, zF + I(0.05)]), [0, 0, 0.15]);
    api.part('3', nut(I(0.75), I(0.5), 'zinc', { axis: 'z', pos: [X, Y, zF + I(0.1) + I(0.25)] }), [0, 0, 0.22]);
  }

  return { view: { dir: [1, 0.55, -0.9] } };
}
