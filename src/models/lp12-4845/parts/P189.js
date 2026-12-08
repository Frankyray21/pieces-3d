// P189 — Vérin hydraulique de direction 815-0217 (manuel 2011076, pages 164 et 165 ; pression de service 3000 lb/po²).
// Repère : origine sur l'axe de l'œil de fond, axe du vérin = +x (vers l'œil de tige), axes des œils selon y, bloc
// d'orifices vers +y. Vérin représenté à mi-course : 28 po d'axe à axe (0,711 m, entraxe du porteur P028).
// Cotes (VD, voir P191) relevées à l'échelle de la coupe de la page 164 (≈ 62,5 px/po à 200 ppp, rotule 1000546 de
// 1-1/2 po pour étalon) : alésage 3-1/2 po, tige 1-3/4 po, piston de 1,68 po d'épaisseur à deux joints, contre-écrou
// 1-1/4 po NF (six-pans 1-7/8 po), presse-étoupe de 2,35 po, bague de tête Ø 4,4 po ; course estimée à 8 po.
// Pièces creuses (tube, presse-étoupe, bague, piston) modélisées avec leur alésage : la coupe du site montre
// l'intérieur comme le dessin. Hors tout : 0,82 m (bout à bout des œils) × 0,11 m × 0,13 m.
import { inch } from '../dim.js';
import { sousOu } from '../outils.js';
import { VD } from './P191.js';

const I = inch;

/** Vérin simplifié (forme de secours des sous-assemblages et du montage P187), même repère que P189. */
export function verinSecours(api) {
  const { S } = api;
  const g = S.hydCylinder(I(VD.entraxe), I(VD.tube), { material: 'black', rodR: I(VD.tige / 2), ext: 0.36 });
  return g;
}

export default function P189(api) {
  const { S } = api;
  const { at, group, lathe, torus, ring } = S;
  const T = VD, X = (v) => I(v);
  const rT = X(T.tige / 2), Ra = X(T.alesage / 2);

  // 1 — tube 815-0218 (P191) ; 2 — tige 815-0224 (P193), œil de tige à 28 po.
  api.part('1', group(sousOu(api, 'P191', () => S.at(S.shell(X(2), Ra, X(16.3), 'black', { axis: 'x' }), [X(11.1), 0, 0]))), [0, 0, 0]);
  api.part('2', at(group(sousOu(api, 'P193', () => S.at(S.cyl(rT, X(21), 'chrome', { axis: 'x' }), [-X(10.5), 0, 0]))), [X(T.entraxe), 0, 0]), [0.75, 0, 0]);

  // 3 — piston 815-0204 : deux gorges de joints sur le pourtour, chambrage du joint torique de tige.
  const [p0, p1] = T.piston, Rp = Ra - 0.0004;
  const gr = (x) => [[Rp, X(x - 0.15)], [Rp - X(0.16), X(x - 0.15)], [Rp - X(0.16), X(x + 0.15)], [Rp, X(x + 0.15)]];
  api.part('3', lathe([[X(0.7), X(p0)], [Rp - 0.001, X(p0)], [Rp, X(p0) + 0.001], ...gr(p0 + 0.42), ...gr(p1 - 0.42), [Rp, X(p1) - 0.001], [Rp - 0.001, X(p1)],
    [X(0.95), X(p1)], [X(0.95), X(p1 - 0.12)], [X(0.88), X(p1 - 0.12)], [X(0.7), X(p1 - 0.3)], [X(0.7), X(p0)]], 'darkSteel', { axis: 'x', seg: 40 }), [0.32, 0.16, 0]);

  // 4 — presse-étoupe 815-0205 : portée dans l'alésage, épaulement sur le bout du tube, gorges intérieures.
  const [g0, g1] = T.presse, ri = rT + 0.0003;
  api.part('4', lathe([[ri, X(g0)], [Ra - X(0.2), X(g0)], [Ra - 0.0004, X(g0 + 0.2)], [Ra - 0.0004, X(g0 + 0.45)], [Ra - X(0.1), X(g0 + 0.5)], [Ra - X(0.1), X(g0 + 0.62)],
    [Ra - 0.0004, X(g0 + 0.67)], [Ra - 0.0004, X(T.tube1)], [X(2.0), X(T.tube1)], [X(2.0), X(g1)], [ri, X(g1)],
    [ri, X(g1 - 0.25)], [ri + X(0.12), X(g1 - 0.25)], [ri + X(0.12), X(g1 - 0.55)], [ri, X(g1 - 0.55)],
    [ri, X(g0 + 1.2)], [ri + X(0.2), X(g0 + 1.2)], [ri + X(0.2), X(g0 + 0.15)], [ri, X(g0 + 0.15)], [ri, X(g0)]], 'steel', { axis: 'x', seg: 40 }), [0.5, 0.13, 0]);

  // 5 — bague de tête 815-0760 : collet vissé sur le bout du tube, lèvre qui retient le presse-étoupe, trous de clé.
  const [b0, b1] = T.bague;
  const bague = group(lathe([[X(2.0), X(b0)], [X(2.2) - 0.001, X(b0)], [X(2.2), X(b0) + 0.0015], [X(2.2), X(b1) - 0.0015], [X(2.2) - 0.0015, X(b1)],
    [X(1.05), X(b1)], [X(1.05), X(T.presse[1])], [X(2.0), X(T.presse[1])], [X(2.0), X(b0)]], 'black', { axis: 'x', seg: 40 }));
  for (const q of [0, Math.PI]) bague.add(at(S.cyl(X(0.12), 0.003, 'blackOxide', { axis: 'y', seg: 10 }), [X((b0 + b1) / 2), Math.cos(q) * X(2.2), Math.sin(q) * X(2.2)], [q, 0, 0]));
  api.part('5', bague, [0.62, 0.13, 0]);

  // 6 — contre-écrou 1-1/4 po NF (1932030) sous le piston : six-pans 1-7/8 po et collet de freinage.
  const [e0, e1] = T.ecrou;
  api.part('6', group(
    at(S.nut(X(1.875), X(0.62), 'zinc', { axis: 'x' }), [X(e1 - 0.31), 0, 0]),
    lathe([[X(0.62), X(e0)], [X(0.85), X(e0)], [X(0.88), X(e0 + 0.1)], [X(0.88), X(e1 - 0.62)], [X(0.62), X(e1 - 0.62)], [X(0.62), X(e0)]], 'zinc', { axis: 'x', seg: 24 }),
  ), [0.22, 0.16, 0]);

  // 7 — trousse de joints 815-1681 : joint de tige, racleur, joint torique et bague d'appui du presse-étoupe,
  // deux joints de piston, joint torique de tige sous le piston (repères 7 de la coupe).
  const [g0b, g1b] = T.presse;
  api.part('7', group(
    at(ring(rT + X(0.12), rT + 0.0002, X(0.29), 'rubber', { axis: 'x', seg: 32 }), [X(g1b - 0.4), 0, 0]),
    at(ring(rT + X(0.2), rT + 0.0002, X(0.36), 'rubber', { axis: 'x', seg: 32 }), [X(g0b + 0.67), 0, 0]),
    at(ring(X(1.05) + 0.004, rT + 0.0002, X(0.14), 'rubber', { axis: 'x', seg: 32 }), [X(T.bague[1]) - X(0.07), 0, 0]),
    at(torus(Ra - X(0.07), X(0.05), 'rubber', { axis: 'x' }), [X(g0b + 0.56), 0, 0]),
    ...[p0 + 0.42, p1 - 0.42].map((x) => at(ring(Ra - 0.0002, Ra - X(0.16), X(0.29), 'plastic', { axis: 'x', seg: 40 }), [X(x), 0, 0])),
    at(torus(X(0.82), X(0.05), 'rubber', { axis: 'x' }), [X(p1 - 0.06), 0, 0]),
  ), [0.4, 0.26, 0], { labelAt: [X(p1), Ra, 0] });

  return { view: { dir: [0.35, 0.6, 1] } };
}
