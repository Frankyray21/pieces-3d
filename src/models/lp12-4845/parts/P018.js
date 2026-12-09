// P018 — Support de tige DR-0119-A-00020 « SUPPORT ROD TUB. M.V » (manuel DR-0119, page 5/10 ; repère 5 de la
// glissière).
// Repère : celui de la glissière P014 — origine sur l'axe du mât à son bout avant, x vers l'avant, y vers le haut
// (côté table), z à droite ; le support est boulonné sur la plaque du bout arrière du mât (x = −L) et porte son
// rouleau en arrière du mât, sous l'axe des tiges (y = MAST.broche) : P014 l'insère sans déplacement
// (api.part('5', api.sub('P018'), …)). Le bloc simplifié de P014 mettait le rouleau à y = 0,11, dans la plaque guide
// des stingers (14) : ici le rouleau est remonté sous les tiges NQ (Ø 2 3/4 po), son creux 3 cm sous l'axe.
// Construction (dessin p. 5) : base (1), tôle verticale ajourée (triangles) dans le plan du mât, à deux pattes pliées
// boulonnées sur la plaque de bout (vis 1/2-13 × 1 1/2, rondelles, Grower, écrous : 5 à 8) et à colonne de trois
// trous de réglage ; berceau en U (2) articulé sur la base par la vis 1-8 × 2 1/2 (14, rondelles larges 9, écrou 10,
// entretoise en nylon 17 entre les deux), calé par l'axe à chape (15) et sa goupille bêta (16) ; rouleau diabolo (4)
// sur la vis 1/2-13 × 8 (13) avec deux bagues à collerette (3), rondelles (11) et écrou frein (12).
// Cotes hors tout : 0,37 (x, de −L à −L − 0,37) × 0,46 (y, de −0,07 à 0,39) × 0,22 m (z). Cotées : visserie ; estimées
// à l'échelle du dessin : tôles de 3/8 po, berceau 0,32 × 0,15 m, rouleau Ø 100 / 60 × 140 mm.
import { inch } from '../dim.js';
import { MAST } from './P014.js';
import { tole, toleZY, toleXZ, rect } from '../outils.js';

export default function P018(api) {
  const { S } = api;
  const { at, group, cyl, ring, lathe, bolt, nut, box } = S;
  const I = inch;
  const { L, broche: HS } = MAST;
  const xE = -L; // face arrière de la plaque de bout du mât
  const zB = 0.1, tB = I(0.375); // base : plan moyen, épaisseur
  const yR = HS - I(1.375) - 0.03 + 0.0; // axe du rouleau : creux du diabolo (r 0,03) sous la tige
  const xR = xE - 0.3;
  const zS = 0.075, tS = I(0.375); // flasques du berceau (plan moyen)
  const xPiv = xE - 0.07, yPiv = yR + 0.075; // articulation (vis 14)
  const yPin = yR - 0.005; // axe de calage (15), trou du milieu de la colonne

  // 1 — base : tôle ajourée dans le plan (x, y), pattes pliées sur la plaque de bout du mât.
  {
    const pts = [[xE, -0.075], [xE - 0.11, -0.075], [xE - 0.11, yPiv + 0.045], [xE - 0.09, yPiv + 0.065], [xE - 0.03, yPiv + 0.065], [xE, yPiv + 0.035]];
    const trous = [
      [xPiv, yPiv, I(0.53)], [xPiv, yPin - 0.04, I(0.34)], [xPiv, yPin, I(0.34)], [xPiv, yPin + 0.04, I(0.34)],
      [[xE - 0.025, 0.0], [xE - 0.085, 0.0], [xE - 0.055, 0.14]], [[xE - 0.025, -0.05], [xE - 0.085, -0.05], [xE - 0.055, -0.035]],
    ];
    const g = group(at(tole(api, pts, tB, 'red', trous), [0, 0, zB]));
    // Pattes pliées (plan y, z) contre la plaque de bout, percées pour les vis 5.
    for (const [y0, y1] of [[-0.075, -0.025], [0.035, 0.085]]) {
      g.add(toleZY(api, [[zB - 0.09, y0], [zB + tB / 2, y0], [zB + tB / 2, y1], [zB - 0.09, y1]], tB, xE - tB / 2, 'red', [[zB - 0.067, (y0 + y1) / 2, I(0.28)], [zB - 0.03, (y0 + y1) / 2, I(0.28)]]));
    }
    api.part('1', g, [-0.15, 0, 0.12]);
  }
  // 5 — vis à embase 1/2-13 × 1 1/2, 6 — rondelles étroites, 7 — Grower, 8 — écrous (dans le caisson du mât).
  for (const y of [-0.05, 0.06]) for (const dz of [-0.067, -0.03]) {
    const p = [xE - tB, y, zB + dz];
    api.part('6', ring(I(0.5), I(0.27), I(0.1), 'zinc', { axis: 'x', pos: [p[0] - I(0.05), y, p[2]] }), [-0.3, 0, 0.12]);
    api.part('5', bolt(I(0.5), I(1.5), 'zinc', { axis: '-x', pos: [p[0] - I(0.1), y, p[2]] }), [-0.38, 0, 0.12]);
    api.part('7', ring(I(0.45), I(0.26), I(0.12), 'zinc', { axis: 'x', pos: [xE + 0.02 + I(0.06), y, p[2]] }), [0.15, 0, 0.12]);
    api.part('8', nut(I(0.75), I(0.44), 'zinc', { axis: 'x', pos: [xE + 0.02 + I(0.12) + I(0.22), y, p[2]] }), [0.22, 0, 0.12]);
  }

  // 2 — berceau en U : fond, deux flasques à bord ondulé, oreille d'articulation haute contre la base (côté +z).
  {
    const g = group();
    const yF = yR - 0.06; // dessus du fond
    g.add(toleXZ(api, rect(xE - 0.205, 0, 0.29, 2 * zS + tS), tS, yF - tS / 2, 'red'));
    const flasque = (oreille) => {
      const pts = [[xE - 0.35, yF - tS], [xE - 0.06, yF - tS]];
      if (oreille) pts.push([xE - 0.045, yPiv - 0.01], [xE - 0.06, yPiv + 0.03], [xE - 0.085, yPiv + 0.035], [xE - 0.1, yPiv + 0.02], [xE - 0.1, yR + 0.04]);
      else pts.push([xE - 0.06, yR + 0.03]);
      pts.push([xE - 0.16, yR + 0.015], [xE - 0.22, yR + 0.035], [xE - 0.27, yR + 0.045], [xE - 0.33, yR + 0.05], [xE - 0.35, yR + 0.04]);
      const trous = [[xR, yR, I(0.28)]];
      if (oreille) trous.push([xPiv, yPiv, I(0.53)], [xPiv, yPin, I(0.34)]);
      return tole(api, pts, tS, 'red', trous);
    };
    g.add(at(flasque(true), [0, 0, zS]));
    g.add(at(flasque(false), [0, 0, -zS]));
    // Fentes du fond (dessin) suggérées par deux plats de renfort sous le fond.
    for (const x of [xE - 0.12, xE - 0.29]) g.add(box(0.02, 0.012, 2 * zS, 'red', { pos: [x, yF - tS - 0.006, 0] }));
    api.part('2', g, [-0.25, 0.15, 0]);
  }

  // 17 — entretoise en nylon entre la base et l'oreille ; 14 — vis 1-8 × 2 1/2 ; 9 — rondelles larges 1 po (×2) ;
  // 10 — écrou 1-8.
  const zE = zS + tS / 2; // face extérieure de l'oreille
  const zBi = zB - tB / 2; // face intérieure de la base
  api.part('17', ring(I(1.0), I(0.53), zBi - zE, 'white', { axis: 'z', pos: [xPiv, yPiv, (zE + zBi) / 2] }), [0, 0.12, 0.08]);
  const zBo = zB + tB / 2;
  api.part('9', ring(I(1.25), I(0.53), I(0.16), 'zinc', { axis: 'z', pos: [xPiv, yPiv, zBo + I(0.08)] }), [0, 0.15, 0.2]);
  api.part('14', bolt(I(1.0), I(2.5), 'zinc', { axis: 'z', pos: [xPiv, yPiv, zBo + I(0.16)] }), [0, 0.15, 0.3]);
  const zI = zS - tS / 2;
  api.part('9', ring(I(1.25), I(0.53), I(0.16), 'zinc', { axis: 'z', pos: [xPiv, yPiv, zI - I(0.08)] }), [0, 0.15, -0.15]);
  api.part('10', nut(I(1.5), I(0.86), 'zinc', { axis: 'z', pos: [xPiv, yPiv, zI - I(0.16) - I(0.43)] }), [0, 0.15, -0.22]);

  // 15 — axe à chape Ø 5/8 × 2 1/2 (tête côté extérieur) au travers de la base et de l'oreille ; 16 — goupille bêta.
  api.part('15', group(
    at(cyl(I(0.3125), I(2.5), 'zinc', { axis: 'z', seg: 16 }), [xPiv, yPin, zBo + 0.006 - I(1.25)]),
    at(cyl(I(0.5), 0.006, 'zinc', { axis: 'z', seg: 16 }), [xPiv, yPin, zBo + 0.003]),
  ), [0, -0.05, 0.25]);
  const zg = zBo + 0.006 - I(2.5) + 0.006;
  // (goupille bêta : jambe droite dans le trou de l'axe, jambe bombée qui revient en appui sur l'axe)
  api.part('16', S.tube([[xPiv, yPin + 0.012, zg], [xPiv, yPin, zg], [xPiv, yPin - 0.012, zg], [xPiv - 0.03, yPin - 0.012, zg - 0.004], [xPiv - 0.042, yPin, zg - 0.006], [xPiv - 0.022, yPin + 0.011, zg - 0.004], [xPiv - 0.0095, yPin + 0.005, zg - 0.003]], 0.0016, 'zinc', { seg: 24, ends: 'none' }), [0, -0.1, 0.15]);

  // 4 — rouleau diabolo (nylon noir) ; 3 — bagues à collerette B5436 (×2) ; 13 — vis 1/2-13 × 8 ; 11 — rondelles
  // 1/2 (×2) ; 12 — écrou frein 1/2-13.
  const lr = 2 * (zS - tS / 2) - 0.006;
  const prof = [[I(0.5), -lr / 2], [0.05, -lr / 2], [0.05, -lr / 2 + 0.008], [0.03, -0.012], [0.03, 0.012], [0.05, lr / 2 - 0.008], [0.05, lr / 2], [I(0.5), lr / 2]];
  api.part('4', at(lathe(prof, 'black', { axis: 'z', seg: 36 }), [xR, yR, 0]), [0, 0.3, 0]);
  for (const s of [-1, 1]) {
    api.part('3', at(lathe([[I(0.27), 0], [I(0.5), 0], [I(0.5), -0.025], [I(0.5) + 0.0005, -0.025], [I(0.75), -0.025], [I(0.75), -0.029], [I(0.27), -0.029]].map(([r, y]) => [r, y]), 'brass', { axis: s > 0 ? 'z' : '-z', seg: 24 }), [xR, yR, s * (lr / 2 + 0.003)]), [0, 0.22, s * 0.12]);
  }
  const zo = zS + tS / 2;
  api.part('11', ring(I(0.69), I(0.27), I(0.1), 'zinc', { axis: 'z', pos: [xR, yR, zo + I(0.05)] }), [0, 0.2, 0.15]);
  api.part('13', bolt(I(0.5), I(8), 'zinc', { axis: 'z', pos: [xR, yR, zo + I(0.1)] }), [0, 0.2, 0.3]);
  api.part('11', ring(I(0.69), I(0.27), I(0.1), 'zinc', { axis: 'z', pos: [xR, yR, -zo - I(0.05)] }), [0, 0.2, -0.15]);
  api.part('12', group(
    nut(I(0.75), I(0.44), 'zinc', { axis: 'z', pos: [xR, yR, -zo - I(0.1) - I(0.22)] }),
    at(cyl(I(0.33), I(0.18), 'white', { axis: 'z', seg: 16 }), [xR, yR, -zo - I(0.1) - I(0.53)]),
  ), [0, 0.2, -0.25]);

  return { view: { dir: [-0.8, 0.6, 1] } };
}
