// Repère 7 de P001 : pompe à eau triplex en aluminium, garde rouge de l'accouplement, moteur hydraulique (bulle 28), sur un
// support gris du côté droit ; valve de décharge (35) et capteur de pression d'eau (23A) au refoulement.
import { S, G, T, C, fondre, bloc, tz, tx, tourne, conge, rr } from '../commun.js';
import { PRISES, SOL } from './prises.js';
import { bossages, bouchon, vis, ecrou } from './formes.js';

export function triplex() {
  const g = G(), q = PRISES.triplex, y0 = 1.13, Y = 1.32, ZA = 0.72;
  // Support : deux patins, quatre pattes, table.
  g.add(fondre(...[1.12, 1.74].flatMap((x) => [bloc(x - 0.025, x + 0.025, SOL, SOL + 0.008, 0.6, 0.95, C.grisFonce), bloc(x - 0.004, x + 0.004, SOL, y0 - 0.008, 0.605, 0.7, C.grisFonce), bloc(x - 0.004, x + 0.004, SOL, y0 - 0.008, 0.87, 0.945, C.grisFonce)]),
    bloc(1.09, 1.78, y0 - 0.01, y0, 0.6, 0.955, C.grisFonce), vis([1.105, 1.75].flatMap((x) => [0.62, 0.93].map((z) => [x + 0.01, SOL + 0.008, z])), 0.01)));
  // Moteur hydraulique : corps noir, bride, chaise.
  g.add(fondre(T(S.cyl(0.052, 0.13, 'blackCast', { axis: 'x', seg: 28 }), [1.205, Y, ZA]), T(S.cyl(0.056, 0.03, 'blackCast', { axis: 'x', seg: 28 }), [1.145, Y, ZA]), bloc(1.14, 1.27, Y - 0.028, Y + 0.028, 0.64, ZA, 'blackCast', 0.004), bloc(1.187, 1.223, Y + 0.02, Y + 0.105, 0.65, ZA, 'blackCast', 0.004), tx(rr(0.13, 0.13, 0.03, 4, ZA, Y), 0.012, 'blackCast', { x: 1.274 })),
    fondre(tx([[ZA - 0.09, y0], [ZA + 0.09, y0], [ZA + 0.07, Y + 0.075], [ZA - 0.07, Y + 0.075]], 0.012, C.grisFonce, { x: 1.287 }), vis([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [1.268, Y + a * 0.05, ZA + b * 0.05]), 0.01, { axis: '-x' })), ...bossages([q.moteurA, q.moteurB, q.moteurDrain], 'blackCast', 0.045, 1.45));
  // Garde de l'accouplement : tôle rouge pliée en berceau.
  g.add(fondre(tx(conge([[ZA - 0.085, y0], [ZA - 0.079, y0], [ZA - 0.079, Y + 0.05], [ZA - 0.045, Y + 0.084], [ZA + 0.045, Y + 0.084], [ZA + 0.079, Y + 0.05], [ZA + 0.079, y0], [ZA + 0.085, y0], [ZA + 0.085, Y + 0.053], [ZA + 0.048, Y + 0.09], [ZA - 0.048, Y + 0.09], [ZA - 0.085, Y + 0.053]], 0), 0.115, C.rouge, { x: 1.353 }), bloc(1.296, 1.41, y0, y0 + 0.004, ZA - 0.105, ZA + 0.105, C.rouge)), S.cyl(0.035, 0.12, 'steel', { axis: 'x', pos: [1.353, Y, ZA], seg: 20 }), S.cyl(0.05, 0.05, 'blackCast', { axis: 'x', pos: [1.353, Y, ZA], seg: 20 }));
  // Carter de vilebrequin en aluminium : flancs bombés, couvercle à vis, jauge et bouchon d'huile.
  const X0 = 1.418, X1 = 1.77, X = (X0 + X1) / 2;
  g.add(tx(conge([[0.63, y0 + 0.012], [0.83, y0 + 0.012], [0.83, Y + 0.12], [0.77, Y + 0.13], [0.665, Y + 0.115], [0.63, Y + 0.06]], 0.02), X1 - X0, 'castAlu', { x: X, bevel: 0.006 }));
  g.add(fondre(...[X0 + 0.02, X1 - 0.02].map((x) => bloc(x - 0.022, x + 0.022, y0, y0 + 0.018, 0.62, 0.86, 'castAlu', 0.003)), S.cyl(0.062, 0.02, 'castAlu', { axis: 'x', pos: [X1 + 0.006, Y, ZA], seg: 28 }), S.cyl(0.055, 0.02, 'castAlu', { axis: 'x', pos: [X0 - 0.004, Y, ZA], seg: 28 }),
    ...[0, 1, 2, 3, 4].map((i) => bloc(X0 + 0.05 + i * 0.062, X0 + 0.056 + i * 0.062, y0 + 0.05, Y + 0.05, 0.624, 0.636, 'castAlu'))));
  g.add(vis([0, 1, 2, 3, 4, 5].map((i) => { const a = (i * Math.PI) / 3; return [X1 + 0.016, Y + 0.048 * Math.cos(a), ZA + 0.048 * Math.sin(a)]; }), 0.007, { axis: 'x' }), S.cyl(0.016, 0.03, 'safety', { pos: [X - 0.08, Y + 0.142, 0.72], seg: 14 }), S.cyl(0.014, 0.01, 'glass', { axis: 'z', pos: [X + 0.12, y0 + 0.07, 0.628], seg: 16 }));
  // Bout hydraulique : bloc usiné, six bouchons de soupapes, trois colonnes entretoises.
  g.add(fondre(bloc(X0 + 0.005, X1 - 0.005, y0 + 0.03, Y + 0.105, 0.855, 0.945, 'castAlu', 0.005), ...[0, 1, 2].map((i) => S.cyl(0.03, 0.04, 'castAlu', { axis: 'z', pos: [X0 + 0.07 + i * 0.106, Y, 0.845], seg: 20 }))));
  g.add(...[0, 1, 2].flatMap((i) => [Y + 0.055, Y - 0.085].map((y) => T(ecrou(0.045, 0.014, 'brass', { axis: 'z' }), [X0 + 0.07 + i * 0.106, y, 0.952]))));
  g.add(vis([0, 1, 2, 3].flatMap((i) => [Y + 0.09, Y - 0.12].map((y) => [X0 + 0.02 + i * 0.104, y, 0.945])), 0.009, { axis: 'z' }));
  // Aspiration d'eau : raccord rapide à cames bouché (alimentation de la mine débranchée).
  g.add(fondre(S.cyl(0.026, 0.03, 'castAlu', { axis: 'x', pos: [X0 - 0.01, Y - 0.085, 0.9], seg: 20 }), tourne([[0, -0.03], [0.03, -0.03], [0.034, -0.02], [0.034, 0.02], [0.028, 0.03]], 'castAlu', 'x', [X0 - 0.05, Y - 0.085, 0.9], 22), ...[-1, 1].map((s) => T(S.box(0.055, 0.007, 0.014, 'brass', { r: 0.002 }), [X0 - 0.05, Y - 0.085 + s * 0.038, 0.9]))));
  // Refoulement : té, valve de décharge pilotée 35, capteur de pression d'eau.
  g.add(...bossages([q.refoulement], 'castAlu', 0.04, 1.6));
  g.add(fondre(bloc(1.565, 1.635, Y + 0.128, Y + 0.175, 0.7, 0.86, C.noir, 0.003), bloc(1.575, 1.625, Y + 0.09, Y + 0.13, 0.8, 0.9, C.noir, 0.003)), ...bossages([q.pilote], C.noir, 0.02, 1.4), S.cyl(0.018, 0.075, 'zinc', { pos: [1.6, Y + 0.21, 0.76], seg: 18 }), T(ecrou(0.03, 0.02, 'zinc'), [1.6, Y + 0.18, 0.76]));
  g.add(fondre(S.cyl(0.011, 0.05, 'zinc', { pos: [1.7, Y + 0.13, 0.9], seg: 14 }), T(ecrou(0.024, 0.014, 'zinc'), [1.7, Y + 0.113, 0.9])), S.cyl(0.009, 0.02, 'plastic', { pos: [1.7, Y + 0.164, 0.9], seg: 12 }));
  return g;
}
