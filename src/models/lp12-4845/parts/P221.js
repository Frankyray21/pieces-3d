// P221 — Porte-bâton lumineux 628-3124 (manuel 2011076, pages 196 et 197).
// Montage posé sur le porteur : repère du porteur (dim.js : origine au sol sous l'axe d'articulation, x vers
// l'avant, z vers la droite).
// Place d'après le dessin (vue arrière de la cabine, coupe A-A et détail B) : contre la face intérieure de la paroi
// arrière de la cabine, à 0,30 m à gauche de l'axe (z = -0,30 m), 0,27 m au-dessus du plancher (y = 0,93 m) ; deux
// vis traversant la paroi, l'une au-dessus, l'autre au-dessous du tube (entraxe 0,13 m, relevé à l'échelle de la
// vue arrière, ≈ 4,2 mm/px). Le bloc du repère 27 de P028 (tube debout au coin avant gauche) est donc déplacé.
// Cotes : tube 2 po NPT (Ø ext. 60,3 mm) fermé par deux bouchons 2 po NPT (désignation 1801049, Ø 74 mm, 38 mm) ;
// vis HHCS 3/8-16 × 1-1/2, rondelles 3/8 trempées, écrous Nylstop 3/8 (désignations). Platine 50 × 200 × 6 mm et
// longueur du tube (0,30 m) estimées. Hors tout ≈ 0,09 (x) × 0,20 (y) × 0,38 (z) m.
import { inch } from '../dim.js';
import { AR } from './P028.js';

export const BATON = { z: -0.3, y: 0.93, paroi: 0.0064 };

export default function P221(api) {
  const { S } = api;
  const { at, group, box, cyl, lathe, extrude } = S;
  const xi = AR.cab.x0 + BATON.paroi; // face intérieure de la paroi arrière
  const { y, z } = BATON;
  const tp = 0.006, L = 0.3, ro = inch(2.375) / 2, ri = ro - inch(0.154);
  const xt = xi + tp + ro; // axe du tube
  const e = 0.065; // demi-entraxe des vis

  // 1 — porte-bâton soudé 628-3125 : platine verticale percée de deux trous, tube 2 po couché selon z, cordons.
  {
    const g = group();
    g.add(at(extrude([[-0.025, -0.1], [0.025, -0.1], [0.025, 0.1], [-0.025, 0.1]], tp, 'red',
      { holes: [[0, -e, inch(0.2)], [0, e, inch(0.2)]] }), [xi + tp / 2, y, z], [0, Math.PI / 2, 0]));
    const tubeF = lathe([[ri, -L / 2], [ro, -L / 2], [ro, L / 2], [ri, L / 2]], 'red', { axis: 'z', seg: 32 });
    g.add(at(tubeF, [xt, y, z]));
    // Filets NPT aux deux bouts (bandes de reflets) et cordons de soudure tube / platine.
    for (const s of [-1, 1]) g.add(at(S.ring(ro + 0.0004, ro - 0.002, 0.02, 'steel', { axis: 'z', seg: 32 }), [xt, y, z + s * (L / 2 - 0.01)]));
    for (const s of [-1, 1]) g.add(S.weld([[xi + tp, y + s * ro * 0.55, z - 0.024], [xi + tp, y + s * ro * 0.55, z + 0.024]], 0.006, 'red'));
    api.part('1', g, [0.12, 0, 0]);
  }

  // 2 — bouchons 2 po NPT (×2), fonte malléable noire : jupe taraudée, bourrelet, fond bombé.
  for (const s of [-1, 1]) {
    const cap = lathe([[ro - 0.001, 0], [0.037, 0], [0.037, 0.006], [0.0355, 0.008], [0.0355, 0.03], [0.03, 0.038], [0, 0.04], [0, 0.034], [ro - 0.001, 0.03]], 'blackCast', { seg: 32 });
    api.part('2', at(group(cap), [xt, y, z + s * (L / 2 - 0.022)], [s * Math.PI / 2, 0, 0]), [0.05, 0, s * 0.15]);
  }

  // 3 — vis HHCS-0.375NC × 1.500 (×2), têtes côté cabine ; 4 — rondelles 3/8 (×4) ; 5 — écrous Nylstop 3/8 (×2)
  //     à l'extérieur de la paroi.
  const lw = inch(0.083), xo = AR.cab.x0;
  for (const s of [-1, 1]) {
    const yb = y + s * e;
    api.part('4', at(S.washer(inch(0.406), inch(0.203), lw, 'zinc', { axis: 'x' }), [xi + tp + lw / 2, yb, z]), [0.08, 0, 0]);
    api.part('3', S.bolt(inch(0.375), inch(1.5), 'zinc', { axis: 'x', pos: [xi + tp + lw, yb, z] }), [0.16, 0, 0]);
    api.part('4', at(S.washer(inch(0.406), inch(0.203), lw, 'zinc', { axis: 'x' }), [xo - lw / 2, yb, z]), [-0.08, 0, 0]);
    const ecrou = group(S.nut(inch(0.5625), inch(0.33), 'zinc', { axis: 'x' }), at(cyl(inch(0.24), inch(0.12), 'plastic', { axis: 'x', seg: 16 }), [-inch(0.2), 0, 0]));
    api.part('5', at(ecrou, [xo - lw - inch(0.165), yb, z]), [-0.16, 0, 0]);
  }
  return { view: { dir: [1, 0.5, 0.8] } };
}
