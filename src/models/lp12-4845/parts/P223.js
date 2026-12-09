// P223 — Direction 628-3500 « Steering Installation » (manuel 2011076, pages 198 et 199) : capteur d'angle
// d'articulation (1012951) porté par une potence soudée (628-3499) sur le cadre motorisé, son levier (628-3505)
// entraîné par une barre-goujon (628-3503) soudée sous l'oreille haute du cadre avant.
// Montage posé sur le porteur, repère du porteur (dim.js) ; remplace le bloc du repère 29 de P028.
// Places (estimées d'après les deux vues de la page 198 et les volumes de P028 / P003) : platine de la potence
// boulonnée (2 × HHCS 1/2-13 × 2) sur la face avant du caisson d'articulation du cadre motorisé (x = -0,11) à
// z = +0,12 ; bras horizontal vers l'avant et l'extérieur jusqu'au capteur (x = -0,02 ; z = +0,26), capteur suspendu
// sous le bras, arbre vers le haut ; levier plat 1 × 3/16 po à RAIL + 4 po, fendu et serré sur l'arbre (HHCS 1/4 ×
// 1-1/2), boutonnière à l'autre bout sur la vis à épaulement 3/8 × 5/8 vissée sous la barre-goujon Ø 1-1/4 po
// (x = 0,05 ; z = 0,19), elle-même soudée sous l'oreille haute (RAIL + 6 po, P003).
// Visserie aux cotes des désignations. Hors tout : x -0,12 → 0,12 ; y RAIL + 0,02 → RAIL + 0,15 ; z 0,08 → 0,31.
import { RAIL, inch } from '../dim.js';

const I = inch;

export default function P223(api) {
  const { S } = api;
  const { at, group, box, cyl, extrude, bolt, nut, washer } = S;
  const yB = RAIL + I(4.0); // dessous du levier
  const yP = RAIL + I(3.55); // dessus de la semelle de la potence
  const C = [-0.02, 0, 0.26]; // axe du capteur (x, z)
  const F = [-0.11, 0, 0.12]; // face d'appui de la platine sur le caisson
  const G = [0.05, 0, 0.19]; // axe de la barre-goujon (sous l'oreille haute de P003, entre son âme verticale, x ≥ 0,076, et son gousset, z ≤ 0,162)
  const ang = (a, b) => -Math.atan2(b[2] - a[2], b[0] - a[0]);
  const tp = I(0.25);

  // 2 — potence soudée 628-3499 : platine debout à deux trous, gousset triangulaire, semelle du capteur percée.
  {
    const g = group();
    const yc = yP - I(0.9);
    g.add(at(extrude([[-I(0.8), -I(1.6)], [I(0.8), -I(1.6)], [I(0.8), I(1.7)], [-I(0.8), I(1.7)]], I(0.375), 'red',
      { holes: [[0, I(1.0), I(0.28)], [0, -I(0.95), I(0.28)]], bevel: 0.0008 }), [F[0] + I(0.19), yc, F[2]], [0, Math.PI / 2, 0]));
    // Gousset : de la platine au capteur, dans le plan vertical qui les relie.
    const L = Math.hypot(C[0] - F[0], C[2] - F[2]) - I(0.2);
    const gus = extrude([[0, I(1.4)], [0, -I(1.2)], [I(0.9), -I(0.3)], [L, I(0.55)], [L, I(0.9)], [I(0.6), I(1.4)]], tp, 'red', { bevel: 0.0006 });
    g.add(at(gus, [F[0] + I(0.37), yc, F[2]], [0, ang(F, C), 0]));
    // Semelle du capteur : plaque horizontale percée (arbre et deux vis 1/4).
    const sem = S.plate(I(2.2), I(2.0), tp, 'red', { holes: [[0, 0, I(0.35)], [-I(0.75), I(0.6), I(0.14)], [I(0.75), -I(0.6), I(0.14)]], r: I(0.3) });
    g.add(at(sem, [C[0], yP - tp / 2, C[2]], [0, ang(F, C), 0]));
    g.add(S.weld([[F[0] + I(0.37), yc + I(1.4), F[2]], [F[0] + I(0.37), yc - I(1.2), F[2]]], 0.005, 'red'));
    api.part('2', g, [-0.08, 0, -0.05]);
  }

  // 1 — capteur d'angle 1012951 : corps carré, embase ronde, bride à deux oreilles, arbre vers le haut, sortie de
  // câble avec connecteur sur le côté.
  {
    const yb = yP - tp;
    const g = group(
      box(I(1.9), I(1.3), I(1.9), 'castAlu', { r: 0.003, pos: [C[0], yb - I(0.65), C[2]] }),
      at(cyl(I(0.9), I(1.0), 'blackCast', { seg: 32 }), [C[0], yb - I(1.8), C[2]]),
      at(cyl(I(0.6), I(0.15), 'blackCast', { seg: 24 }), [C[0], yb - I(2.37), C[2]]),
      at(box(I(2.6), I(0.18), I(0.8), 'castAlu', { r: 0.002 }), [C[0], yb - I(0.09), C[2]], [0, ang(F, C) + 0.65, 0]),
      at(cyl(I(0.2), yB - yb + I(0.05), 'steel', { seg: 16 }), [C[0], (yB + yb) / 2, C[2]]),
    );
    const cx = C[0] - I(1.2), cz = C[2] + I(0.4);
    g.add(at(cyl(I(0.25), I(0.6), 'blackCast', { axis: 'x', seg: 14 }), [C[0] - I(1.1), yb - I(1.0), C[2]]));
    g.add(S.cable([[C[0] - I(1.35), yb - I(1.0), C[2]], [cx - I(0.6), yb - I(1.3), cz], [cx - I(1.2), yb - I(2.2), cz + I(0.3)]], I(0.12)));
    g.add(at(S.box(I(0.7), I(0.55), I(0.55), 'black', { r: 0.002 }), [cx - I(1.5), yb - I(2.5), cz + I(0.35)]));
    api.part('1', g, [0, -0.12, 0.03]);
  }

  // 3 — levier 628-3505 : plat 1 × 3/16 po, bout fendu sur l'arbre du capteur, boutonnière sur la vis à épaulement.
  const aL = ang(C, G), Lb = Math.hypot(G[0] - C[0], G[2] - C[2]);
  {
    const t = I(3 / 16), w = I(1.0), e = I(0.7);
    const prof = [[-e, -w / 2], [Lb + e, -w / 2], [Lb + e, w / 2], [-e, w / 2]];
    const bar = extrude(prof, t, 'red', { holes: [[0, 0, I(0.2)], [[Lb - I(0.3), -I(0.2)], [Lb + I(0.3), -I(0.2)], [Lb + I(0.3), I(0.2)], [Lb - I(0.3), I(0.2)]]], bevel: 0.0005 });
    // Bossage de serrage sous le bout fendu (vis 1/4 transversale).
    const g = group(at(bar, [0, 0, 0], [Math.PI / 2, 0, 0]), box(I(0.8), I(0.5), w, 'red', { r: 0.0015, pos: [0, -I(0.25) - t / 2, 0] }));
    api.part('3', at(g, [C[0], yB + t / 2, C[2]], [0, aL, 0]), [0, 0.06, 0]);
  }

  // 4 — barre-goujon 628-3503 : rond Ø 1-1/4 po soudé sous l'oreille haute du cadre avant, taraudé 3/8 dessous.
  const yG = RAIL + I(6.0), hG = I(1.75);
  api.part('4', group(
    S.lathe([[I(0.19), yG - hG], [I(0.6), yG - hG], [I(0.625), yG - hG + 0.001], [I(0.625), yG], [0, yG], [0, yG - I(0.8)], [I(0.19), yG - I(0.8)], [I(0.19), yG - hG]], 'red', { seg: 32 }),
    at(S.weldRing(I(0.64), 0.005, 'red'), [0, yG - 0.002, 0]),
  ).translateX(G[0]).translateZ(G[2]), [0.05, 0.12, 0]);

  // 5 — vis à épaulement 3/8 × 5/8 GR5 sous le levier ; 6 — rondelles trempées 7/16 (×2) de part et d'autre du levier.
  const tL = I(3 / 16), yLb = yB, yLt = yB + tL;
  api.part('6', washer(I(0.45), I(0.235), I(0.065), 'zinc', { pos: [G[0], yLt + I(0.033), G[2]] }), [0, 0.03, 0]);
  api.part('6', washer(I(0.45), I(0.235), I(0.065), 'zinc', { pos: [G[0], yLb - I(0.033), G[2]] }), [0, -0.05, 0]);
  api.part('5', at(S.lathe([[0, 0], [I(0.28), 0], [I(0.28), I(0.375)], [I(0.25), I(0.375)], [I(0.25), I(0.375) + tL + I(0.25)], [I(0.18), I(0.375) + tL + I(0.25)],
    [I(0.18), I(0.375) + tL + I(0.25) + I(0.5)], [0, I(0.375) + tL + I(0.25) + I(0.5)]], 'blackOxide', { seg: 20 }), [G[0], yLb - I(0.066) - I(0.375), G[2]]), [0, -0.09, 0]);

  // 7 — HHCS 1/4-20 × 1-1/4 GR8 (×2) : capteur sur la semelle ; 8 — rondelles plates 1/4 (×4) ; 9 — écrous Nylstop
  // 1/4 (×3 : deux ici, un sur la vis du levier).
  {
    const q = ang(F, C);
    const tr = (dx, dz) => [C[0] + dx * Math.cos(q) + dz * Math.sin(q), C[2] - dx * Math.sin(q) + dz * Math.cos(q)];
    for (const [dx, dz] of [[-I(0.75), I(0.6)], [I(0.75), -I(0.6)]]) {
      const [x, z] = tr(dx, dz);
      api.part('8', washer(I(0.31), I(0.14), I(0.06), 'zinc', { pos: [x, yP + I(0.03), z] }), [0, 0.05, 0]);
      api.part('7', bolt(I(0.25), I(1.25), 'zinc', { pos: [x, yP + I(0.06), z] }), [0, 0.09, 0]);
      api.part('8', washer(I(0.31), I(0.14), I(0.06), 'zinc', { pos: [x, yP - tp - I(0.18) - I(0.03), z] }), [0, -0.05, 0]);
      api.part('9', nut(I(0.4375), I(0.33), 'zinc', { pos: [x, yP - tp - I(0.24) - I(0.165), z] }), [0, -0.08, 0]);
    }
  }

  // 10 — HHCS 1/4-20 × 1-1/2 GR8 : serrage du bout fendu du levier ; 11 — rondelles Grower 1/4 (×2) ; écrou 9.
  {
    // Repère du levier : x le long du levier, z en travers ; vis transversale dans le bossage sous le bout fendu.
    const yS = yB - I(0.25);
    const L = (o, z) => at(group(at(o, [0, 0, z])), [C[0], yS, C[2]], [0, aL, 0]);
    api.part('10', L(bolt(I(0.25), I(1.5), 'zinc', { axis: 'z' }), I(0.56)), [0, -0.03, 0.04]);
    api.part('11', L(washer(I(0.25), I(0.13), I(0.06), 'zinc', { axis: 'z' }), I(0.53)), [0, -0.02, 0.03]);
    api.part('11', L(washer(I(0.25), I(0.13), I(0.06), 'zinc', { axis: 'z' }), -I(0.53)), [0, -0.02, -0.03]);
    api.part('9', L(nut(I(0.4375), I(0.33), 'zinc', { axis: 'z' }), -I(0.73)), [0, -0.03, -0.05]);
  }

  // 12 — HHCS 1/2-13 × 2 GR8 (×2) dans le caisson ; 13 — rondelles plates 1/2 (×2).
  for (const dy of [I(1.0), -I(0.95)]) {
    const p = [F[0] + I(0.375), yP - I(0.9) + dy, F[2]];
    api.part('13', washer(I(0.53), I(0.27), I(0.1), 'zinc', { axis: 'x', pos: [p[0] + I(0.05), p[1], p[2]] }), [0.08, 0, 0]);
    api.part('12', bolt(I(0.5), I(2.0), 'zinc', { axis: 'x', pos: [p[0] + I(0.1), p[1], p[2]] }), [0.14, 0, 0]);
  }

  return { view: { dir: [-0.9, 0.7, 1.0] } };
}
