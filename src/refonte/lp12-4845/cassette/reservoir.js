// Repère 10 de P001 : réservoir hydraulique de forage, têtes de filtre de retour 40A et 40B, reniflard 27, jauge 38, trappe 64,
// niveau et température 43/57, vannes d'aspiration, filtre 41 et bloc des drains 51, boîte grise du chargeur.
import { S, G, T, C, fondre, bloc, tz, tx, tourne, conge, rr, hss, tuyau, texte, autocollant, imprime } from '../commun.js';
import { PRISES, SOL, AILE } from './prises.js';
import { bossages, vis, ecrou, soud } from './formes.js';

const X0 = 1.9, X1 = 2.44, Y1 = 1.6, Z0 = 0.47, Z1 = 0.9;
export function reservoir() {
  const g = G(), q = PRISES.reservoir, d = PRISES.drain51, y0 = AILE + 0.012;
  // Cuve soudée : coins pliés, couvercle boulonné débordant.
  g.add(T(S.extrude(rr(X1 - X0, Z1 - Z0, 0.022, 5), Y1 - 0.008 - y0, C.rouge), [(X0 + X1) / 2, (y0 + Y1 - 0.008) / 2, (Z0 + Z1) / 2], [Math.PI / 2, 0, 0]),
    T(S.extrude(rr(X1 - X0 + 0.024, Z1 - Z0 + 0.024, 0.026, 5), 0.0095, C.rouge), [(X0 + X1) / 2, Y1 - 0.00475, (Z0 + Z1) / 2], [Math.PI / 2, 0, 0]));
  // Cordon continu sous le débord du couvercle et au tour du fond, joint vertical de la virole.
  const tour = (y, d) => { const q = rr(X1 - X0 + 2 * d, Z1 - Z0 + 2 * d, 0.022, 3).map(([a, b]) => [(X0 + X1) / 2 + a, y, (Z0 + Z1) / 2 + b]); return [...q, q[0]]; };
  g.add(fondre(soud(tour(Y1 - 0.011, 0.001), 0.0075, C.rouge), soud(tour(y0 + 0.002, 0.0005), 0.0075, C.rouge), soud([[X1 + 0.0005, y0 + 0.01, Z0 + 0.03], [X1 + 0.0005, Y1 - 0.014, Z0 + 0.03]], 0.008, C.rouge), ...[[X1 - 0.004, Z1 - 0.004], [X0 + 0.004, Z1 - 0.004]].map(([x, z]) => soud([[x, y0 + 0.01, z], [x, Y1 - 0.014, z]], 0.008, C.rouge))));
  // Berceau : cornières sur le garde-boue et pieds sur le plancher (le bord intérieur dépasse le garde-boue).
  g.add(fondre(...[X0 + 0.02, X1 - 0.02].map((x) => bloc(x - 0.025, x + 0.025, AILE + 0.004, y0, Z0 + 0.01, Z1 - 0.01, C.grisFonce)), bloc(X0, X1, AILE - 0.02, AILE + 0.004, 0.6, 0.64, C.grisFonce),
    ...[X0 + 0.03, X1 - 0.03].map((x) => hss([x, SOL + 0.008, 0.62], [x, AILE - 0.02, 0.62], 0.04, 0.04, C.grisFonce)), hss([X0 + 0.03, SOL + 0.008, 0.875], [X0 + 0.03, AILE + 0.004, 0.875], 0.04, 0.04, C.grisFonce), ...[[X0 + 0.03, 0.62], [X1 - 0.03, 0.62], [X0 + 0.03, 0.87]].map(([x, z]) => bloc(x - 0.035, x + 0.035, SOL, SOL + 0.008, z - 0.032, z + 0.032, C.grisFonce))),
    vis([[X0 + 0.02, 0.8], [X1 - 0.02, 0.8], [X1 - 0.02, 0.7]].map(([x, z]) => [x, y0, z]), 0.004));
  // Deux têtes de filtre en aluminium : cuve plongée, corps, couvercle vissé, entrée sur le dessus, indicateur.
  for (const [i, p] of [q.filtreB, q.filtreA].entries()) {
    const x = p.p.x, z = p.p.z;
    g.add(fondre(S.cyl(0.075, 0.014, 'castAlu', { pos: [x, Y1 + 0.007, z - 0.02], seg: 32 }), bloc(x - 0.056, x + 0.056, Y1 + 0.014, Y1 + 0.088, z - 0.09, z + 0.045, 'castAlu', 0.012), S.cyl(0.05, 0.012, 'castAlu', { pos: [x, Y1 + 0.094, z - 0.046], seg: 28 }), S.cyl(p.r * 1.7, 0.034, 'castAlu', { pos: [x, p.p.y - 0.017, z], seg: 22 })),
      T(ecrou(0.03, 0.012, 'castAlu'), [x, Y1 + 0.106, z - 0.056]), vis([0, 1, 2, 3].map((k) => { const a = Math.PI / 4 + (k * Math.PI) / 2; return [x + 0.065 * Math.cos(a), Y1 + 0.014, z - 0.02 + 0.065 * Math.sin(a)]; }), 0.009), S.cyl(0.011, 0.018, i ? 'green' : 'green', { axis: 'x', pos: [x + 0.064, Y1 + 0.05, z - 0.05], seg: 14 }));
  }
  // Reniflard 27, jauge 38, bouchon, trappe de visite 64 sur la face avant.
  g.add(tourne([[0, 0], [0.024, 0], [0.024, 0.02], [0.038, 0.024], [0.04, 0.032], [0.04, 0.078], [0.036, 0.085], [0, 0.085]], C.noir, 'y', [1.95, Y1, 0.54], 26), S.cyl(0.012, 0.016, 'zinc', { pos: [2.4, Y1 + 0.008, 0.52], seg: 14 }), S.torus(0.012, 0.003, 'zinc', { axis: 'x', pos: [2.4, Y1 + 0.028, 0.52] }));
  const tr = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 2 * Math.PI; return [X1 + 0.01, 1.42 + 0.088 * Math.sin(a), 0.6 + 0.088 * Math.cos(a)]; });
  g.add(S.cyl(0.105, 0.01, C.rouge, { axis: 'x', pos: [X1 + 0.005, 1.42, 0.6], seg: 40 }), vis(tr, 0.009, { axis: 'x' }), T(autocollant(0.15), [X1 + 0.0012, 1.33, 0.8], [0, Math.PI / 2, 0]));
  // Niveau à thermomètre 43 et sonde 57, sur la face arrière.
  g.add(T(S.box(0.012, 0.17, 0.03, 'zinc', { r: 0.003 }), [X0 - 0.006, 1.43, 0.66]), T(imprime('niveau', 0.018, 0.12, (c, W, H) => { c.fillStyle = '#caa24a'; c.fillRect(0, H * 0.35, W, H); c.fillStyle = '#e9e6d6'; c.fillRect(0, 0, W, H * 0.35); c.fillStyle = '#b5141a'; c.fillRect(W * 0.42, H * 0.2, W * 0.16, H * 0.7); }), [X0 - 0.0126, 1.43, 0.66], [0, -Math.PI / 2, 0]), T(ecrou(0.024, 0.02, 'brass', { axis: 'x' }), [X0 - 0.01, 1.28, 0.62]), S.cyl(0.009, 0.03, 'plastic', { axis: 'x', pos: [X0 - 0.034, 1.28, 0.62], seg: 12 }));
  // Vannes d'aspiration : papillon à oreilles sur la pompe principale (2 1/2 po), bille sur le gavage (1 1/2 po).
  const a = q.aspiration.p, b = q.gavage.p;
  g.add(fondre(S.cyl(0.062, 0.014, C.rouge, { axis: 'z', pos: [2.0, a.y, 0.464], seg: 28 }), tuyau([[2.0, a.y, 0.475], [2.0, a.y, a.z], [1.92, a.y, a.z]], 0.037, C.rouge, { rc: 0.06, radial: 20 }), S.cyl(0.058, 0.014, C.rouge, { axis: 'x', pos: [1.922, a.y, a.z], seg: 28 })),
    fondre(S.cyl(0.056, 0.026, 'blackCast', { axis: 'x', pos: [1.902, a.y, a.z], seg: 28 }), S.cyl(0.058, 0.032, 'zinc', { axis: 'x', pos: [1.875, a.y, a.z], seg: 28 }), S.cyl(0.009, 0.07, 'zinc', { pos: [1.902, a.y + 0.08, a.z], seg: 12 }), T(S.box(0.02, 0.006, 0.12, 'zinc', { r: 0.002 }), [1.902, a.y + 0.117, a.z - 0.045])), T(S.box(0.024, 0.012, 0.07, 'safety', { r: 0.004 }), [1.902, a.y + 0.117, a.z - 0.085]),
    vis([0, 1, 2, 3].map((i) => { const t = Math.PI / 4 + (i * Math.PI) / 2; return [1.859, a.y + 0.047 * Math.cos(t), a.z + 0.047 * Math.sin(t)]; }), 0.009, { axis: '-x' }));
  // Gavage : piquage sous la cuve, devant l'aile, puis vanne à bille.
  g.add(fondre(S.cyl(0.05, 0.01, C.rouge, { pos: [1.94, y0 - 0.003, b.z], seg: 24 }), tuyau([[1.94, y0, b.z], [1.94, b.y, b.z], [1.9, b.y, b.z]], 0.025, C.rouge, { rc: 0.03, radial: 16 })), fondre(tourne([[0, 0.0], [0.034, 0.0], [0.034, 0.02], [0.039, 0.03], [0.039, 0.062], [0.034, 0.072], [0.034, 0.092], [0, 0.092]], 'brass', 'x', [b.x, b.y, b.z], 26), S.cyl(0.008, 0.05, 'brass', { axis: 'z', pos: [b.x + 0.046, b.y, b.z + 0.05], seg: 12 })), T(S.box(0.1, 0.018, 0.005, 'zinc', { r: 0.002 }), [b.x + 0.005, b.y, b.z + 0.076]), T(S.box(0.06, 0.022, 0.011, 'safety', { r: 0.004 }), [b.x - 0.025, b.y, b.z + 0.076]));
  // Bloc des drains 51 (D1 à D8) et son filtre 41 à cartouche, sur la face intérieure.
  g.add(fondre(bloc(2.215, 2.42, 1.235, 1.305, 0.385, 0.455, C.noir, 0.003), bloc(2.24, 2.4, 1.225, 1.56, 0.455, 0.47, C.grisFonce)), ...bossages([d.d45, d.d54, d.d32, d.d28, d.d16], 'zinc', 0.006, 1.2),
    tuyau([[2.395, 1.3, 0.42], [2.395, 1.46, 0.42], [2.395, 1.53, 0.42], [2.345, 1.53, 0.42]], 0.0105, 'zinc', { rc: 0.03, radial: 10 }), T(ecrou(0.03, 0.015, 'zinc'), [2.395, 1.313, 0.42]), T(ecrou(0.03, 0.015, 'zinc', { axis: 'x' }), [2.352, 1.53, 0.42]),
    fondre(bloc(2.255, 2.345, 1.5, 1.555, 0.375, 0.465, 'castAlu', 0.008)), tourne([[0, 0], [0.036, 0], [0.041, 0.006], [0.041, 0.16], [0.036, 0.17], [0, 0.17]], 'white', 'y', [2.3, 1.33, 0.418], 28), T(texte('41', 0.03, 0.022), [2.3, 1.42, 0.3765], [0, Math.PI, 0]));
  // Collecteur des retours 37 sous le bord du réservoir, sur deux pieds.
  const col = PRISES.collecteur37;
  g.add(fondre(bloc(1.58, 2.44, 1.08, 1.15, 0.5, 0.57, C.noir, 0.003), ...[1.88, 2.31].map((x) => bloc(x - 0.004, x + 0.004, SOL, 1.08, 0.51, 0.56, C.noir)), ...[1.88, 2.31].map((x) => bloc(x - 0.004, x + 0.05, SOL, SOL + 0.006, 0.505, 0.565, C.noir))), vis([1.912, 2.342].map((x) => [x, SOL + 0.006, 0.535]), 0.01), ...bossages(Object.values(col), 'zinc', 0.006, 1.2));
  // Boîte grise du chargeur de la télécommande, face extérieure.
  g.add(T(S.box(0.24, 0.3, 0.127, 'lightGrey', { r: 0.006 }), [2.17, 1.415, Z1 + 0.0635]), T(S.box(0.232, 0.292, 0.012, 'lightGrey', { r: 0.005 }), [2.17, 1.415, Z1 + 0.131]), fondre(S.cyl(0.008, 0.005, 'black', { axis: 'z', pos: [2.27, 1.415, Z1 + 0.139], seg: 14 }), ...[1.3, 1.53].map((y) => S.cyl(0.005, 0.04, 'zinc', { pos: [2.05, y, Z1 + 0.128], seg: 8 }))), T(texte('BATT. CHARGER', 0.13, 0.03), [2.17, 1.48, Z1 + 0.1378]), S.cyl(0.011, 0.025, 'plastic', { pos: [2.1, 1.255, Z1 + 0.06], seg: 12 }));
  return g;
}
