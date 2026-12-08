// P183 — Installation des roues avant 628-2447 « Wheel Installation » (manuel 2011076, pages 158 et 159).
// Montage posé sur le porteur : repère du porteur (dim.js), origine au sol sous l'axe d'articulation, x vers
// l'avant, y vers le haut, z vers la droite. Essieu avant à x = ESSIEU_AV (102-1/16 po), axe des moteurs à
// y = ROUE.r (11,4 po sous le dessus des longerons, cadre P003 posé à [0, RAIL, 0]) ; le porteur l'insère tel
// quel (api.sub('P183')) à la place du bloc du repère 14 de P028.
// Ligne 1 (REF) : cadre avant 628-2450 réduit à son caisson des moteurs de roue (flancs, tôles du dessus et du
// fond, patins des moteurs, joues), aux cotes de P003. Moteurs hydrauliques 1012933 (2, P133) bridés sur les
// patins par dix vis M20 chacun (3, 4, 5) ; trappes de visite du dessus (6 au-dessus de chaque moteur, 7 au
// milieu), vis 3/8 × 1 (8, 9, 10).
// Cotes hors tout : 0,71 × 0,56 × 1,98 m (x × y × z, des joues aux bouts des goujons).
// Coté (dessin 628-2450, voir P003) : patins à 51-3/16 po hors tout, 28 × 18,8 po, 1 po ; flancs à 38-3/8 po
// hors tout ; tôles du dessus et du fond à -2,4 et -21,4 po. Visserie : désignations de la liste.
// Estimé (vue isométrique de la page 158) : trappes 6 de 10 × 5 po, trappe 7 de 12 × 12 po, tôles de 1/4 po ;
// joues fermant le caisson à 88 et 116 po. Les patins sont percés ici de dix trous au cercle de bride du moteur
// (P127) : P003 les perce de huit trous sur Ø 12,2 po (estimation de son auteur), à harmoniser ; de même, l'arrière
// du moteur (frein, à 0,235 m de la bride) traverse le plan des flancs (±18,8 po) : passage Ø 0,28 m ici.
import { ROUE, RAIL, ESSIEU_AV, inch } from '../dim.js';
import { ZM, anglesBride, poseMoteur, visBride, moteurSecours } from './P181.js';
import { MOT } from './P127.js';

export default function P183(api) {
  const { S } = api;
  const { at, group, box, extrude } = S;
  const I = inch;
  const X = ESSIEU_AV, Y = ROUE.r;
  const ZF = 38.375 / 2 - 0.375; // plan moyen des flancs (po)
  const X0 = 88, X1 = 116, XM = 102.0625;
  const yR = (v) => RAIL + I(v); // hauteur d'une cote du cadre (po sous le dessus des longerons)

  // 1 — cadre avant (REF) : caisson des moteurs de roue.
  {
    const g = group();
    // Flancs (tronçons de 80 à 124 po), fond à -14,4 po, passage de l'arrière du moteur.
    const fl = [[80, 0], [124, 0], [124, -14.4], [80, -14.4]].map(([x, y]) => [I(x), I(y)]);
    for (const s of [-1, 1]) g.add(at(extrude(fl, I(0.75), 'red', { holes: [[I(XM), I(-11.4), 0.14]] }), [0, RAIL, I(s * ZF)]));
    // Tôles du dessus et du fond du caisson (pleine largeur entre patins).
    const larg = I(51.1875 - 2);
    g.add(box(I(X1 - X0), I(0.75), larg, 'red', { pos: [I((X0 + X1) / 2), yR(-2.4), 0] }));
    g.add(box(I(X1 - X0), I(0.75), larg, 'red', { pos: [I((X0 + X1) / 2), yR(-21.4), 0] }));
    // Joues avant et arrière des caissons latéraux (entre flanc et patin).
    for (const s of [-1, 1]) for (const x of [X0, X1]) {
      g.add(box(I(0.5), I(19), I(25.09 - ZF), 'red', { pos: [I(x), yR(-11.9), I(s * (ZF + 25.09) / 2)] }));
    }
    // Patins des moteurs : tôles de 1 po percées au passage du moteur et aux dix vis de bride.
    for (const s of [-1, 1]) {
      const holes = [[0, 0, 0.142]];
      for (const a of anglesBride()) holes.push([s * Math.cos(a) * MOT.bride.rt, Math.sin(a) * MOT.bride.rt, 0.0095]);
      const pad = extrude([[-I(14), -I(9.8)], [I(14), -I(9.8)], [I(14), I(9)], [-I(14), I(9)]], I(1), 'red', { holes });
      g.add(at(pad, [I(XM), yR(-11.4), s * (ZM - I(0.5))]));
    }
    api.part('1', g, [0, 0.35, 0], { labelAt: [I(102), yR(-1), I(ZF)] });
  }

  // 2 — moteurs hydrauliques 1012933 (P133) ; 3, 4, 5 — vis M20 × 60, rondelles frein et plates.
  for (const s of [-1, 1]) {
    api.part('2', poseMoteur(api, 'P133', X, Y, s, moteurSecours(api)), [0, 0, s * 0.45]);
    visBride(api, X, Y, s, ['3', '4', '5']);
  }

  // 6 — trappes au-dessus des moteurs ; 7 — trappe du milieu ; 8, 9, 10 — vis 3/8 × 1 (4 par trappe).
  const yT = yR(-2.4 + 0.375); // dessus de la tôle du caisson
  const ep = I(0.25);
  const vis = (px, pz, e) => {
    const py = yT + ep;
    api.part('10', at(S.washer(0.0105, 0.0052, 0.002, 'zinc'), [px, py + 0.001, pz]), e);
    api.part('9', at(S.washer(0.009, 0.0052, 0.0025, 'zinc'), [px, py + 0.00325, pz]), e);
    api.part('8', at(S.bolt(I(0.375), I(1), 'zinc'), [px, py + 0.0045, pz]), e);
  };
  for (const s of [-1, 1]) {
    const zc = I(s * 22);
    api.part('6', box(I(10), ep, I(5), 'red', { r: 0.003, pos: [I(XM), yT + ep / 2, zc] }), [0, 0.3, s * 0.1]);
    for (const [dx, dz] of [[-4.2, -1.7], [4.2, -1.7], [-4.2, 1.7], [4.2, 1.7]]) vis(I(XM + dx), zc + I(dz), [0, 0.4, s * 0.1]);
  }
  api.part('7', box(I(12), ep, I(12), 'red', { r: 0.003, pos: [I(XM), yT + ep / 2, 0] }), [0, 0.3, 0]);
  for (const [dx, dz] of [[-5.2, -5.2], [5.2, -5.2], [-5.2, 5.2], [5.2, 5.2]]) vis(I(XM + dx), I(dz), [0, 0.4, 0]);
  return { view: { dir: [1, 0.7, 1.1] } };
}
