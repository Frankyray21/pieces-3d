// P017 — Poulie M.V DR-0119-A-00009 « PULLEY M.V. » (manuel DR-0119, page 4/10 ; repère 2 de la glissière).
// Repère : celui de la glissière P014 — origine sur l'axe du mât à son bout avant, x vers l'avant, y vers le haut
// (côté table), z à droite ; la poulie pend sous le caisson arrière du mât, en x = xS = −L + 0,1, comme le bloc
// simplifié du repère 2 de P014 : P014 l'insère sans déplacement (api.part('2', api.sub('P017'), …)).
// Construction (dessin p. 4) : l'attache (1), platine boulonnée sous le mât (3 vis 1/2-13 × 3, rondelles Grower et
// écrous : 13, 11, 12) et son oreille, porte par l'axe de pivot (3, arrêté par la vis 1/4-20 × 1 1/2 et son écrou :
// 14, 15) la bascule (2), deux flasques découpés reliés par un plat d'appui ; aux deux bouts de la bascule, une
// poulie à gorge (7) sur deux roulements SKF 6305 (6 : 25 × 62 × 17 mm) et son arbre (8) serré par rondelle large
// 3/4, Grower et écrou 3/4-10 (17, 18, 19), graisseur 1/8 po (16) en bout d'arbre ; un ressort de matrice bleu
// Ø 1 1/2 × 6 po (4) enfilé sur la vis de ressort (5) appuie la bascule.
// Cotes hors tout : 0,13 (x) × 0,27 (y, de −0,08 à −0,35) × 0,35 m (z). Cotées : roulements, ressort, visserie ;
// estimées (échelle du dessin) : poulies Ø 130 × 40 mm, entraxe des poulies 0,26 m, flasques de 10 mm.
// Entretoises MP0455 (9, ×3) : une sur chaque arbre, entre la poulie et le flasque arrière, et une sur l'axe de pivot
// entre l'oreille et le flasque arrière [position estimée : le dessin les montre à côté des poulies].
import { inch } from '../dim.js';
import { MAST } from './P014.js';
import { toleZY, toleXZ, rect } from '../outils.js';

export default function P017(api) {
  const { S } = api;
  const { at, group, box, cyl, ring, lathe, bolt, nut } = S;
  const I = inch;
  const { L, ch } = MAST;
  const yT = ch / 2;
  const xS = -L + 0.1;
  const yA = -yT - 0.012; // dessous de la platine de l'attache
  const yP = -0.24; // axe de pivot
  const yR = -0.28, zR = 0.13; // axes des poulies
  const xF = 0.032; // plan moyen des flasques de la bascule

  // 1 — attache : platine sous le mât, oreille de pivot, butée du ressort.
  {
    const g = group(box(0.13, 0.012, 0.22, 'red', { r: 0.002, pos: [xS, -yT - 0.006, 0] }));
    const oreille = [[-0.035, yA], [0.035, yA], [0.035, yP - 0.005], [0.022, yP - 0.026], [0, yP - 0.032], [-0.022, yP - 0.026], [-0.035, yP - 0.005]];
    g.add(toleZY(api, oreille, 0.02, xS, 'red', [[0, yP, I(0.52)]]));
    g.add(S.weld([[xS - 0.01, yA, -0.035], [xS - 0.01, yA, 0.035]], 0.006, 'red'));
    g.add(S.weld([[xS + 0.01, yA, -0.035], [xS + 0.01, yA, 0.035]], 0.006, 'red'));
    api.part('1', g, [0, -0.12, 0]);
  }
  // 13 — vis 1/2-13 × 3 (têtes dans le caisson), 10 — rondelles larges, 11 — Grower, 12 — écrous sous la platine.
  for (const [dx, z] of [[0.045, 0], [-0.045, -0.075], [-0.045, 0.075]]) {
    const x = xS + dx;
    api.part('13', bolt(I(0.5), I(3), 'zinc', { pos: [x, -yT + I(3) - 0.04, z] }), [0, 0.25, 0]);
    api.part('10', ring(I(0.69), I(0.27), I(0.1), 'zinc', { pos: [x, yA - I(0.05), z] }), [0, -0.17, 0]);
    api.part('11', ring(I(0.45), I(0.26), I(0.12), 'zinc', { pos: [x, yA - I(0.16), z] }), [0, -0.22, 0]);
    api.part('12', nut(I(0.75), I(0.44), 'zinc', { pos: [x, yA - I(0.22) - I(0.22), z] }), [0, -0.28, 0]);
  }

  // 2 — bascule : deux flasques découpés (pivot au milieu, arbres des poulies aux bouts), plat d'appui du ressort.
  {
    const prof = [[-0.175, -0.28], [-0.165, -0.31], [-0.13, -0.325], [-0.095, -0.312], [-0.04, -0.27], [0.04, -0.27], [0.095, -0.312],
      [0.13, -0.325], [0.165, -0.31], [0.175, -0.28], [0.16, -0.25], [0.11, -0.232], [0.05, -0.205], [-0.05, -0.205], [-0.11, -0.232], [-0.16, -0.25]];
    const trous = [[0, yP, I(0.52)], [-zR, yR, I(0.39)], [zR, yR, I(0.39)], [-0.08, -0.235, 0.012], [0.08, -0.235, 0.012]];
    const g = group(...[-1, 1].map((s) => toleZY(api, prof, 0.01, xS + s * xF, 'red', trous)));
    // Plat d'appui du ressort, soudé entre les flasques, percé pour la vis de ressort.
    g.add(toleXZ(api, rect(xS, 0.075, 2 * xF - 0.01, 0.054), 0.01, -0.222, 'red', [[xS, 0.075, I(0.22)]]));
    api.part('2', g, [0, -0.3, 0]);
  }

  // 3 — axe de pivot Ø 1 po, tête côté avant ; 14 / 15 — vis 1/4-20 × 1 1/2 et écrou d'arrêt, au travers du bout.
  const xp = xS - xF - 0.016;
  api.part('3', group(
    at(cyl(I(0.5), 0.1, 'steel', { axis: 'x', seg: 20 }), [xS - 0.008, yP, 0]),
    at(cyl(I(0.8), 0.01, 'steel', { axis: 'x', seg: 20 }), [xS + xF + 0.01, yP, 0]),
  ), [0.25, -0.3, 0]);
  // 9 — entretoise sur l'axe, entre l'oreille et le flasque arrière.
  api.part('9', at(ring(I(0.8), I(0.52), xF - 0.005 - 0.01, 'steel', { axis: 'x', seg: 20 }), [xS - (xF - 0.005 + 0.01) / 2, yP, 0]), [-0.15, -0.3, 0]);
  api.part('14', bolt(I(0.25), I(1.5), 'zinc', { axis: '-y', pos: [xp, yP - 0.019, 0] }), [-0.3, -0.35, 0]);
  api.part('15', nut(I(0.4375), I(0.22), 'zinc', { pos: [xp, yP + 0.019, 0] }), [-0.3, -0.25, 0]);

  // 4 — ressort de matrice bleu Ø 1 1/2 × 6 po, comprimé entre le plat de la bascule et la platine ; 5 — vis de
  // ressort, tête sous le plat.
  const yS0 = -0.217, yS1 = yA;
  api.part('4', S.spring(I(0.6), I(0.14), yS1 - yS0, 7, 'bleuRoi', { pos: [xS, (yS0 + yS1) / 2, 0.075], perTurn: 16, radial: 6 }), [0, -0.15, 0.25]);
  api.part('5', bolt(I(0.375), I(5.5), 'zinc', { axis: '-y', pos: [xS, -0.227, 0.075] }), [0, -0.45, 0.25]);

  // 7 — poulies à gorge ; 6 — roulements 6305 (deux par poulie) ; 8 — arbres ; 16 — graisseurs ; 17, 18, 19 —
  // rondelle large, Grower et écrou 3/4-10 de chaque arbre.
  const gorge = [[0.031, -0.02], [0.062, -0.02], [0.065, -0.016], [0.046, -0.003], [0.046, 0.003], [0.065, 0.016], [0.062, 0.02], [0.031, 0.02]];
  for (const s of [-1, 1]) {
    const z = s * zR;
    // 9 — entretoise sur l'arbre, entre la poulie et le flasque arrière.
    api.part('9', at(ring(0.02, 0.0125, xF - 0.005 - 0.02, 'steel', { axis: 'x', seg: 20 }), [xS - (xF - 0.005 + 0.02) / 2, yR, z]), [-0.12, -0.2, s * 0.2]);
    api.part('7', at(lathe(gorge, 'steel', { axis: 'x', seg: 40 }), [xS, yR, z]), [0, -0.2, s * 0.2]);
    for (const dx of [-0.0095, 0.0095]) api.part('6', at(S.bearing(0.031, 0.0125, 0.017, 'steel', { axis: 'x' }), [xS + dx, yR, z]), [0, -0.28, s * 0.28]);
    api.part('8', group(
      at(cyl(0.0125, 2 * xF, 'steel', { axis: 'x', seg: 18 }), [xS, yR, z]),
      at(cyl(I(0.375), 0.05, 'steel', { axis: 'x', seg: 14 }), [xS + xF + 0.025, yR, z]),
      at(cyl(0.02, 0.008, 'steel', { axis: 'x', seg: 18 }), [xS - xF - 0.009, yR, z]),
    ), [0, -0.36, s * 0.36]);
    api.part('16', group(
      at(cyl(0.004, 0.008, 'brass', { axis: 'x', seg: 10 }), [xS - xF - 0.017, yR, z]),
      at(nut(0.011, 0.006, 'brass', { axis: 'x' }), [xS - xF - 0.024, yR, z]),
      at(S.ball(0.0045, 'brass'), [xS - xF - 0.031, yR, z]),
    ), [-0.15, -0.36, s * 0.36]);
    const xe = xS + xF + 0.005;
    api.part('17', ring(I(1.0), I(0.41), I(0.15), 'zinc', { axis: 'x', pos: [xe + I(0.075), yR, z] }), [0.15, -0.36, s * 0.36]);
    api.part('18', ring(I(0.64), I(0.39), I(0.19), 'zinc', { axis: 'x', pos: [xe + I(0.245), yR, z] }), [0.2, -0.36, s * 0.36]);
    api.part('19', nut(I(1.125), I(0.64), 'zinc', { axis: 'x', pos: [xe + I(0.34) + I(0.32), yR, z] }), [0.25, -0.36, s * 0.36]);
  }

  return { view: { dir: [0.9, -0.2, 1] } };
}
