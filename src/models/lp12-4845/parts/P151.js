// P151 — Pressostat 628-5150 (manuel 2011076, pages 126 et 127) : pressostat d'extinction 1014892 (P153) vissé
// sur un raccord traversant de l'équerre 628-5149, elle-même boulonnée par deux vis à la paroi.
// Repère : origine au milieu de la face d'appui de l'équerre (dos du montant, contre la paroi), y vers le haut,
// z sortant de la paroi (bras de l'équerre vers +z), x le long de la paroi.
// Cotes : vis HHCS 5/16 NC × 3/4 GR8 et rondelles Nord-Lock 5/16 (liste) ; équerre en plat 40 × 6 mm, montant
// 105 mm, bras 85 mm, trou à 65 mm de la paroi (estimés à l'échelle du dessin, vis 5/16 comme étalon) ; raccords
// 2096-4-4 et 2240-4-4 en -4 (1/4).
import { inch } from '../dim.js';
import { bent, sousOu } from '../outils.js';
import { pressostat } from './P153.js';

export const PRESSOSTAT = { zTrou: 0.065, yBras: 0.04, ySw: 0.097 };

export default function P151(api) {
  const { S } = api;
  const { at, group, cyl } = S;
  const I = inch;
  const { zTrou, yBras, ySw } = PRESSOSTAT;

  // 2 — équerre 628-5149 : plat plié à 90° (montant contre la paroi, bras horizontal en haut).
  {
    const ligne = [[0.003, -0.065], [0.003, 0.025], [0.0045, 0.0315], [0.0085, 0.0355], [0.015, 0.037], [0.085, 0.037]];
    const eq = at(bent(api, ligne, 0.006, 0.04, 'red'), [0, 0, 0], [0, -Math.PI / 2, 0]);
    // Bout du bras arrondi (dessin).
    eq.add(at(cyl(0.02, 0.006, 'red', { axis: 'y' }), [0.085, 0.037, 0]));
    api.part('2', eq, [0, 0, 0.12]);
  }

  // 1 — pressostat d'extinction 1014892 (P153) sur le raccord ; câble le long de la paroi (dessin de la page 126).
  api.part('1', at(group(sousOu(api, 'P153', () => pressostat(api))), [0, ySw, zTrou]), [0, 0.15, 0.15]);

  // 4 — raccord traversant 2240-4-4 : six-pans sur le bras, filet au travers, contre-écrou dessous.
  api.part('4', group(
    at(S.nut(I(0.75), 0.008, 'zinc'), [0, yBras + 0.004, zTrou]),
    at(S.lathe([[0, -0.03], [0.0068, -0.03], [0.0068, 0], [0, 0]], 'zinc', { seg: 16 }), [0, yBras, zTrou]),
    at(S.nut(I(0.75), 0.006, 'zinc'), [0, yBras - 0.012, zTrou]),
  ), [0, -0.12, 0.15]);

  // 3 — raccord 2096-4-4 entre le traversant et le pressostat.
  api.part('3', at(S.fitting(I(0.5), 0.04, 'zinc'), [0, yBras + 0.03, zTrou]), [0, 0.07, 0.18]);

  // 5 / 6 — vis 5/16 × 3/4 (×2) et rondelles Nord-Lock (×2) dans le montant.
  for (const y of [-0.012, -0.048]) {
    api.part('6', group(
      at(S.washer(I(0.3), I(0.165), 0.0016, 'zinc', { axis: 'z' }), [0, y, 0.0068]),
      at(S.washer(I(0.3), I(0.165), 0.0016, 'darkSteel', { axis: 'z' }), [0, y, 0.0084]),
    ), [0, 0, 0.06]);
    api.part('5', S.bolt(I(0.3125), I(0.75), 'zinc', { axis: 'z', pos: [0, y, 0.0092] }), [0, 0, 0.1]);
  }
  return { view: { dir: [1, 0.6, 0.8] } };
}

