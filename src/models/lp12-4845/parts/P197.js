// P197 — Axes d'articulation LP12 626-0515 (manuel 2011076, pages 172 et 173).
// Montage posé sur le porteur : repère du porteur (origine au sol sous l'axe d'articulation, x vers l'avant,
// z vers la droite). Deux axes verticaux sur l'axe d'articulation (x = 0, z = 0), comme dans la coupe A-A :
// en haut et en bas, chaque axe traverse le bossage du cadre motorisé (bagues 2 et 3) puis l'oreille de
// l'embase du cadre avant P003 (rotule 6), rondelles de butée 4 (entre bossage et oreille) et 5 (sous l'écrou) ;
// écrou freiné 2 po NF côté extérieur (en haut pour l'axe haut, en bas pour l'axe bas, serré à 500 lb·pi),
// graisseur coudé 1/8 NPT au bout intérieur de l'axe (tête), canal de graissage percé dans l'axe.
// Hauteurs reprises des pièces voisines : oreilles du cadre avant à RAIL + 6 à 8,6 po et RAIL - 19 à -16,4 po
// (P003), bossages du cadre motorisé à RAIL + 2,8 à 5,9 po et RAIL - 16,3 à -12,6 po (P028, repère 1).
// Cotes : axe Ø 3 po (alésage des oreilles de P003), filet 2 po NF et écrou de 3 po sur plats (désignation),
// rondelles 1/4 et 3/16 po (désignations) ; rotule à alésage 3 po (Ø ext. 4-3/4 po, largeur 2-5/8 po :
// série pouce du commerce), bagues Ø 3-1/2 po, tête d'axe Ø 4 po × 0,8 po — estimées.
// Hors tout ≈ 0,14 (x) × 0,82 (y, de 0,31 à 1,13 m) × 0,14 (z) m.
import { RAIL, inch } from '../dim.js';

const I = inch;

export default function P197(api) {
  const { S } = api;
  const { at, group, lathe, ring, cyl, nut, washer } = S;

  // Articulation : u = coordonnée le long de l'axe depuis la face intérieure du bossage (vers l'écrou).
  const articulations = [
    { yi: RAIL + I(2.8), tb: I(3.1), rot: null, s: 1 }, // axe haut : écrou en haut
    { yi: RAIL - I(12.6), tb: I(3.7), rot: [Math.PI, 0, 0], s: -1 }, // axe bas : écrou en bas
  ];
  const jeu = I(0.1), ore = I(2.6), t4 = I(0.25), t5 = I(0.1875);
  const rA = I(1.5), rF = I(1.0);

  for (const { yi, tb, rot, s } of articulations) {
    const pose = (o) => at(group(o), [0, yi, 0], rot);
    const uL0 = tb + jeu, uL1 = uL0 + ore; // oreille du cadre avant
    const uE = uL1 + t5; // appui de l'écrou
    const hN = I(1.75);

    // 1 — axe : tête Ø 4 po (côté graisseur), fût Ø 3 po, épaulement, filet 2 po NF.
    {
      const uF = uE + hN + I(0.45);
      const prof = [[0, -I(0.8)], [I(0.12), -I(0.8)], [I(1.9), -I(0.8)], [I(2), -I(0.7)], [I(2), -I(0.08)], [I(1.92), 0], [rA, 0],
        [rA, uE - I(0.25)], [rA - I(0.1), uE - I(0.15)], [rF + I(0.05), uE - I(0.15)], [rF, uE - I(0.1)],
        ...S.thread(rF, uE - I(0.1), uF - I(0.08), { pitch: I(1 / 12) }), [rF - I(0.08), uF], [0, uF]];
      api.part('1', pose(lathe(prof, 'steel', { seg: 40 })), [0, s * 0.3, 0]);
    }
    // 3 / 2 — bagues du bossage (moitié côté tête, moitié côté oreille).
    api.part('3', pose(at(ring(I(1.75), rA, tb / 2 - I(0.02), 'brass', { seg: 40 }), [0, tb / 4, 0])), [0, s * 0.1, 0.12]);
    api.part('2', pose(at(ring(I(1.75), rA, tb / 2 - I(0.02), 'brass', { seg: 40 }), [0, (3 * tb) / 4, 0])), [0, s * 0.14, 0.17]);
    // 4 — rondelle de butée 1/4 po entre bossage et oreille.
    api.part('4', pose(at(washer(I(2.75), I(1.53), t4, 'darkSteel'), [0, tb + jeu / 2, 0])), [0, s * 0.17, -0.14]);
    // 6 — rotule dans l'oreille : bague extérieure et bague intérieure sphérique.
    {
      const R = I(2.15), w = I(1.3125);
      const prof = [[rA + I(0.01), -w], [Math.sqrt(R * R - w * w), -w]];
      for (let k = 1; k < 8; k++) { const y = -w + (2 * w * k) / 8; prof.push([Math.sqrt(R * R - y * y), y]); }
      prof.push([Math.sqrt(R * R - w * w), w], [rA + I(0.01), w], [rA + I(0.01), -w]);
      const yc = uL0 + ore / 2;
      api.part('6', pose(group(
        at(ring(I(2.375), I(2.02), I(2.25), 'steel', { seg: 40 }), [0, yc, 0]),
        at(lathe(prof, 'chrome', { seg: 40 }), [0, yc, 0]),
      )), [0, s * 0.22, -0.2]);
    }
    // 5 — rondelle de butée 3/16 po sur l'oreille, sous l'écrou.
    api.part('5', pose(at(washer(I(2.5), I(1.03), t5, 'darkSteel'), [0, uL1 + t5 / 2, 0])), [0, s * 0.36, 0.1]);
    // 7 — écrou freiné 2 po NF (bague nylon dans le chapeau).
    api.part('7', pose(group(
      nut(I(3), hN * 0.78, 'zinc', { pos: [0, uE + hN * 0.39, 0] }),
      at(lathe([[I(0.95), 0], [I(1.35), 0], [I(1.35), hN * 0.12], [I(1.25), hN * 0.22], [I(1.0), hN * 0.22]], 'zinc', { seg: 32 }), [0, uE + hN * 0.78, 0]),
    )), [0, s * 0.45, 0]);
    // 8 — graisseur 1/8 NPT coudé à 90° vissé dans la tête de l'axe (canal de graissage).
    {
      const u0 = -I(0.8);
      api.part('8', pose(group(
        at(cyl(I(0.2), I(0.3), 'blackOxide', { seg: 6 }), [0, u0 - I(0.15), 0]),
        at(S.ball(I(0.17), 'brass'), [0, u0 - I(0.38), 0]),
        at(cyl(I(0.1), I(0.4), 'brass', { axis: 'x', seg: 12 }), [I(0.2), u0 - I(0.38), 0]),
        at(cyl(I(0.17), I(0.15), 'brass', { axis: 'x', seg: 6 }), [I(0.42), u0 - I(0.38), 0]),
        at(S.ball(I(0.12), 'brass'), [I(0.55), u0 - I(0.38), 0]),
      )), [0, -s * 0.1, 0.08]);
    }
  }
  return { view: { dir: [1, 0.4, 1.2] } };
}
