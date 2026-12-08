// P099 — Filtre de pression 70 gal/min, 6000 lb/po² 1010750 (manuel 2011076, pages 74 et 75 : coupe et vue).
// Repère : origine au centre du dessus de la tête (face de fixation, deux taraudages) ; y vers le haut, cuve vers -y ;
// orifices d'entrée et de sortie sur les faces ±x de la tête.
// Cotes relevées à l'échelle de la coupe (cuve Ø 4,5 po prise pour étalon, ≈ 0,39 mm/px à 200 ppp) : tête
// 142 × 138 mm (115 mm d'épaisseur, estimée), orifices SAE -24 (1-7/8-12), cuve de 114 mm × 330 mm vissée dans la
// tête, six-pans de vidange dessous, bande moletée ; hauteur hors tout 0,46 m.
// L'élément filtrant plissé que montre la coupe n'a pas de ligne dans la liste : il est dessiné (objet de situation)
// pour lire l'intérieur, comme sur le dessin.
import { inch } from '../dim.js';

const I = inch;
const HT = 0.138; // hauteur de la tête
const RB = 0.057; // rayon extérieur de la cuve

export default function P099(api) {
  const { S } = api;
  const { at, group, box, cyl, lathe, extrude, torus, ring, spring } = S;

  // 4 — tête 1016526 : bloc usiné, orifices à lamage sur les deux flancs, bossages de fixation dessus, chanfreins bas.
  {
    const g = group(
      box(0.142, HT * 0.62, 0.115, 'darkSteel', { r: 0.004, pos: [0, -HT * 0.31, 0] }),
      lathe([[0, -HT], [0.064, -HT], [0.071, -HT * 0.62], [0.071, -HT * 0.5], [0, -HT * 0.5]], 'darkSteel', { seg: 48 }),
      box(0.12, HT * 0.4, 0.105, 'darkSteel', { r: 0.008, pos: [0, -HT * 0.75, 0] }),
    );
    for (const s of [-1, 1]) {
      g.add(at(cyl(I(1.15), 0.004, 'steel', { axis: 'x', seg: 32 }), [s * 0.0712, -HT * 0.42, 0]));
      g.add(at(cyl(I(0.82), 0.006, 'blackOxide', { axis: 'x', seg: 28 }), [s * 0.0722, -HT * 0.42, 0]));
      // Bossages de fixation du dessus (taraudages) de part et d'autre de l'évidement central.
      g.add(box(0.03, 0.01, 0.05, 'darkSteel', { r: 0.002, pos: [s * 0.045, 0.005, 0] }));
      g.add(at(cyl(I(0.2), 0.0016, 'blackOxide', { seg: 16 }), [s * 0.045, 0.0102, 0]));
    }
    api.part('4', g, [0, 0.15, 0]);
  }

  // 1 — cuve 1016530 : fût épais fileté dans la tête, bande moletée, fond plein à six-pans de démontage.
  {
    const y0 = -HT + 0.03, y1 = -0.437;
    const g = group(lathe([[0, y1], [RB - 0.004, y1], [RB, y1 + 0.004], [RB, y0 - 0.012], [RB - 0.002, y0 - 0.01], ...S.thread(RB - 0.0015, y0 - 0.008, y0 - 0.002, { pitch: 0.002, maxTurns: 3 }),
      [RB - 0.006, y0], [RB - 0.011, y0], [RB - 0.011, y1 + 0.04], [RB - 0.025, y1 + 0.03], [0, y1 + 0.03]], 'darkSteel', { seg: 48 }));
    g.add(at(ring(RB + 0.0012, RB - 0.001, 0.036, 'steel', { seg: 64 }), [0, -0.27, 0]));
    g.add(at(S.nut(0.04, 0.022, 'darkSteel'), [0, y1 - 0.011, 0]));
    g.userData.hasInterior = true;
    api.part('1', g, [0, -0.2, 0]);
  }

  // 2 — joint torique 1016524 et 3 — bague d'appui 1016525 entre la cuve et la tête.
  api.part('2', at(torus(RB - 0.004, 0.0018, 'rubber'), [0, -HT + 0.026, 0]), [0, -0.06, 0.12]);
  api.part('3', at(ring(RB - 0.002, RB - 0.0062, 0.0014, 'plastic', { seg: 48 }), [0, -HT + 0.0225, 0]), [0, -0.08, 0.12]);

  // 7 — douille 1016528 : manchon de sortie entre l'élément et le canal de la tête.
  api.part('7', lathe([[0.017, -HT - 0.012], [0.022, -HT - 0.012], [0.022, -HT * 0.55], [0.024, -HT * 0.55], [0.024, -HT * 0.5], [0.017, -HT * 0.5], [0.017, -HT - 0.012]], 'steel', { seg: 32 }), [0, -0.12, -0.12]);

  // 6 — clapet de dérivation 1016527 : siège, clapet et ressort, couché dans la tête.
  api.part('6', group(
    at(lathe([[0.004, 0], [0.012, 0], [0.012, 0.01], [0.008, 0.012], [0.004, 0.012]], 'brass', { axis: '-x', seg: 24 }), [-0.008, -HT * 0.44, 0]),
    at(lathe([[0, 0], [0.008, 0], [0.007, 0.006], [0.003, 0.008], [0, 0.008]], 'steel', { axis: 'x', seg: 20 }), [-0.018, -HT * 0.44, 0]),
    at(spring(0.0055, 0.0009, 0.028, 7, 'steel', { axis: 'x' }), [-0.034, -HT * 0.44, 0]),
  ), [0, 0, 0.16]);

  // 8 — bouchon 1016529 sur le dessus (passage de l'indicateur).
  api.part('8', group(
    at(S.nut(I(0.875), I(0.3), 'steel'), [0.045, 0.0102 + I(0.15), 0]),
    lathe([[0, -0.014], [I(0.33), -0.014], [I(0.35), 0.0102], [0, 0.0102]], 'steel', { seg: 20 }),
  ), [0, 0.1, 0]);

  // 5 — indicateur de colmatage mécanique 1017392 : cartouche six-pans, voyant à bouton qui sort au colmatage.
  api.part('5', group(
    at(S.nut(I(1.0), I(0.35), 'steel'), [-0.045, 0.0102 + I(0.175), 0]),
    at(cyl(0.012, 0.016, 'black', { seg: 24 }), [-0.045, 0.0102 + I(0.35) + 0.008, 0]),
    at(cyl(0.0085, 0.006, 'lampRed', { seg: 20 }), [-0.045, 0.0102 + I(0.35) + 0.019, 0]),
    lathe([[0, -0.035], [I(0.36), -0.035], [I(0.375), 0.0102], [0, 0.0102]], 'steel', { seg: 20 }).translateX(-0.045),
  ), [0, 0.18, 0]);

  // Élément filtrant (coupe du dessin, sans ligne propre) : plis en étoile, tube central perforé, flasques.
  {
    const n = 36, ro = 0.042, ri = 0.03, pts = [];
    for (let k = 0; k < 2 * n; k++) { const q = (k / (2 * n)) * Math.PI * 2; const r = k % 2 ? ri : ro; pts.push([Math.cos(q) * r, Math.sin(q) * r]); }
    const y0 = -HT - 0.014, y1 = -0.405, Le = y0 - y1;
    const g = group(at(extrude(pts, Le, 'cream', { holes: [[0, 0, 0.022]] }), [0, (y0 + y1) / 2, 0], [Math.PI / 2, 0, 0]));
    g.add(at(S.shell(0.022, 0.02, Le, 'steel', { seg: 32 }), [0, (y0 + y1) / 2, 0]));
    g.add(at(ring(0.044, 0.022, 0.004, 'steel', { seg: 40 }), [0, y0, 0]), at(cyl(0.044, 0.004, 'steel', { seg: 40 }), [0, y1, 0]));
    g.userData.hasInterior = true;
    api.add(g);
  }
  return { view: { dir: [0.4, 0.35, 1.0] } };
}
