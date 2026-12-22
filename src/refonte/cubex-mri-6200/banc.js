// Banc de distribution de la 6200 : sept tranches PVG, leviers en façade, bobines derrière, orifices A et B sur le flanc,
// du côté du mât (boyaux.js y branche ses lignes). La 5200 a depuis ses orifices au dos : à reprendre ici avec les tracés.
import { S, M, G, T, P, PI, conge, tx, barre, tourne } from '../cubex-mri-5200/outils.js';

/** Repère local du banc : façade +Z, Y vers le haut. */
export function banc(n, vides = []) {
  const g = G(), h = 0.0545, y0 = 0.985, m = 'blackCast';
  g.add(T(S.box(0.12, 0.028, 0.15, m, { r: 0.004 }), [0, y0 - 0.02, -0.095]));
  const leviers = G();
  for (let i = 0; i < n; i++) {
    const y = y0 + h * (i + 0.5);
    g.add(T(S.box(0.115, h - 0.003, 0.13, m, { r: 0.003 }), [0, y, -0.09]));
    // module électrique en pointe, bobine et connecteur
    g.add(T(tx(conge([[0, -0.021], [-0.055, -0.021, 0.004], [-0.075, -0.004, 0.006], [-0.075, 0.01, 0.006], [-0.05, 0.021, 0.004], [0, 0.021]].reverse()), 0.1, M.nylon), [0, y, -0.155]), T(S.cyl(0.0085, 0.02, 'black', { axis: 'x', seg: 12 }), [-0.06, y + 0.004, -0.19]));
    // orifices A et B sur le flanc, raccords
    for (const z of [-0.055, -0.115]) g.add(T(S.nut(0.026, 0.014, 'zinc', { axis: 'x' }), [0.0645, y, z]), T(S.cyl(0.0085, 0.018, 'zinc', { axis: 'x', seg: 12 }), [0.079, y, z]));
    g.add(T(S.cyl(0.0115, 0.02, m, { axis: 'x', seg: 12 }), [-0.065, y, -0.06]));
    if (vides.includes(i)) continue;
    leviers.add(T(G(T(S.cyl(0.012, 0.03, m, { axis: 'z', seg: 14 }), [0, 0, 0.0]), barre([0, 0, 0.01], [0, 0.014, 0.095], 0.004, 'zinc', 8), P(tourne([[0, 0], [0.007, 0], [0.0095, 0.01], [0.0115, 0.055], [0.009, 0.066], [0, 0.067]], 'plastic', 'y', undefined, 14), [0, 0.0135, 0.092], [PI / 2 - 0.16, 0, 0])), [-0.03, y, -0.015]));
  }
  g.add(leviers);
  g.add(T(S.box(0.12, 0.03, 0.14, m, { r: 0.004 }), [0, y0 + h * n + 0.014, -0.092]), T(S.nut(0.03, 0.016, 'zinc'), [0.03, y0 + h * n + 0.036, -0.09]), T(S.nut(0.03, 0.016, 'zinc'), [-0.03, y0 + h * n + 0.036, -0.09]));
  return g;
}
