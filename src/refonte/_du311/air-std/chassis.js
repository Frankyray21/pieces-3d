// Châssis du pont arrière (P420, rép. 1), bâti dans le repère de la machine. Cotes : vue de côté de P470 (309,6 px/m), croisée avec P420, P416, P488.
import { S, THREE, M, G, T, V, PI, fondre, tz, tx, ty, bloc, vis, soud, bague, cylE, conge, rr, arc, trousC, cercle, hss, collierBloc, fa, ETAT, vers, plus, cylY, hexa, X1, Y1, Z1 } from './base.js';
export const XF = -2.666, YR = 0.985, YS = 0.415; // face avant, dessus de la ceinture, dessus du plancher
const m = 'rougeMRI';
/** Point (x, y) d'après la vue de côté de P470, en pixels de page. */
const q = (px, py, r) => [XF - (px - 914) / 309.6, YR - (py - 686) / 309.6, ...(r ? [r] : [])];
/** Contour (x, z) d'une moitié de ceinture, côté droit : barre droite, œil du poteau de main courante, retour vers l'arrière. */
const ceinture = (s) => {
  const c = [-4.131, 0.888], R = 0.092, p = [[XF, 0.862], [XF, 0.925], [-4.09, 0.953], ...arc(c[0], c[1], R, 65, 200, 12), [-4.165, 0.80], [-4.09, 0.70], [-4.035, 0.58], [-4.02, 0.44], [-3.93, 0.44], [-3.93, 0.60], [-3.965, 0.72], [-4.005, 0.80], [-3.98, 0.862]].map(([x, z]) => [x, s * z]);
  return s > 0 ? p : p.reverse();
};
export function chassis() {
  const g = G(), l = ETAT.leger;
  // ceinture : barre de 78 mm de haut, poignée oblongue, fourreau de la main courante
  for (const s of [-1, 1]) {
    g.add(ty(ceinture(s), 0.078, m, { y: YR - 0.039, bevel: l ? 0 : 0.003, trous: [[-4.131, s * 0.888, 0.043]] }));
    g.add(S.shell ? T(S.shell(0.0515, 0.0405, 0.175, m, { seg: fa(36) }), [-4.131, YR - 0.045, s * 0.888]) : G());
    for (const y of [YR + 0.022, YR - 0.112]) g.add(cylE('z', s * 0.888 - 0.056, s * 0.888 + 0.056, 0.007, -4.131, y, 'zinc', 12));
    const o = rr(0.39, 0.058, 0.028, 6, -3.27, YR - 0.039), o2 = rr(0.37, 0.042, 0.02, 6, -3.27, YR - 0.039);
    g.add(tz(o, 0.004, m, { z: s * 0.932, trous: [o2.reverse()] }), tz(rr(0.366, 0.038, 0.018, 6, -3.27, YR - 0.039), 0.0008, 'black', { z: s * 0.9325 }));
  }
  // plaque avant de 30 mm, découpée : deux anneaux d'arrimage, fenêtre, lumières, trous de fixation au porteur
  const fy = 0.857, an = (z) => arc(z, 0.92, 0.07, 180, 0, 12);
  const haut = [[-0.905, YR], [-0.50, YR, 0.02], [-0.50, 0.85, 0.03], [-0.40, 0.845, 0.03], ...an(-0.31).reverse().map(([a, b]) => [a, b]).reverse().sort((a, b) => a[0] - b[0]), [-0.22, fy, 0.03], [0.21, fy, 0.03], ...an(0.30).sort((a, b) => a[0] - b[0]), [0.385, fy, 0.02], [0.68, fy, 0.05], [0.70, YR, 0.02], [0.905, YR]];
  const pr = conge([[-0.905, 0.404], [0.905, 0.404], ...haut.reverse()], 0, 4), tv = [];
  for (const [z, y] of [[-0.31, 0.92], [0.3, 0.92], [-0.31, 0.767], [0.3, 0.767]]) tv.push([z, y, 0.034]);
  for (const s of [-1, 1]) for (const [z, y] of [[0.157, 0.45], [0.455, 0.45], [0.52, 0.72], [0.455, 0.63], [0.78, 0.9], [0.78, 0.74]]) tv.push([s * z, y, 0.0105]);
  tv.push(rr(0.27, 0.24, 0.04, 5, -0.01, 0.675), rr(0.17, 0.085, 0.04, 6, 0.33, 0.535), rr(0.17, 0.085, 0.04, 6, -0.34, 0.525));
  g.add(tx(pr, 0.03, m, { x: XF - 0.015, trous: tv, bevel: l ? 0 : 0.002 }));
  if (!l) for (const z of [-0.31, 0.3]) g.add(S.weldRing(0.068, 0.006, m, { axis: 'x', pos: [XF - 0.031, 0.92, z] }));
  // plancher, pan incliné et relevé arrière (tôle de 12 mm), renforts dessous
  const f = [q(923, 864), q(1136, 864), q(1300, 806), q(1306, 796), q(1306, 710)];
  const ep = 0.012, prof = [...f, ...f.slice().reverse().map(([x, y], i) => [x + (i < 2 ? ep : i === 2 ? ep : 0), y + (i >= 2 ? ep : 0)])];
  g.add(tz(prof, 1.76, m), bloc(-3.40, -2.70, 0.392, 0.404, -0.86, 0.86), T(bloc(-0.19, 0, -0.012, 0, -0.86, 0.86), [-3.383, 0.402, 0], [0, 0, -0.331]));
  for (const s of [-1, 1]) { g.add(tz([q(923, 862), q(923, 848), q(1136, 848), q(1290, 794), q(1293, 712), q(1318, 712), q(1318, 797), q(1310, 806), q(1136, 866)], 0.01, m, { z: s * 0.875 }));
    for (const x of [935, 1126]) g.add(bloc(q(x, 0)[0] - 0.005, q(x, 0)[0] + 0.005, 0.415, 0.468, s * 0.87 - 0.06, s * 0.87)); }
  // fenêtres rondes des feux au dos, oreilles
  const xr = q(1306, 0)[0]; for (const s of [-1, 1]) { for (const z of [0.53, 0.73]) g.add(cylE('x', xr - 0.0025, xr - 0.0005, 0.057, 0.80, s * z, 'black', 28), bague(0.064, 0.056, xr - 0.004, xr, m, 'x', [0, 0.80, s * z], 32)); g.add(tz(conge([q(1300, 725), q(1364, 706), q(1364, 740, 0.03), q(1347, 762, 0.02), q(1300, 762)], 0), 0.025, m, { z: s * 0.40, trous: [[...q(1353, 737), 0.02]] })); }
  // longeron gauche découpé (passage du moteur et des courroies), longeron droit
  const lg = [q(923, 732), q(946, 732, 0.02), q(1017, 802, 0.04), q(1077, 802, 0.04), q(1169, 770, 0.02), q(1171, 747), q(1201, 745), q(1201, 724), q(1228, 723), q(1228, 830), q(1136, 862), q(923, 862)];
  g.add(tz(conge(lg, 0).reverse(), 0.012, m, { z: -0.655, trous: [[...q(965, 786), 0.036], [...q(967, 837), 0.05], [...q(1087, 836), 0.055]] }));
  g.add(tz(conge([q(923, 720), q(1000, 720), q(1040, 820, 0.05), q(1190, 820, 0.03), q(1190, 842), q(1136, 862), q(923, 862)], 0).reverse(), 0.012, m, { z: 0.36, trous: [[...q(975, 830), 0.05]] }));
  // traverse arrière en tube, tablettes d'appui du compresseur
  g.add(hss([-3.745, YR - 0.055, -0.86], [-3.745, YR - 0.055, 0.70], 0.075, 0.11, m, { haut: [0, 1, 0] }));
  g.add(bloc(-3.72, -3.55, YR - 0.002, YR + 0.018, -0.78, -0.10, m, 0.002), bloc(-2.92, -2.69, YR - 0.002, YR + 0.018, -0.78, -0.10, m, 0.002), ...[-0.74, -0.42, -0.14].map((z) => tz([[-2.695, YR], [-2.90, YR], [-2.695, 0.86]], 0.01, m, { z })), ...[-0.74, -0.42, -0.14].map((z) => tz([[-3.707, YR], [-3.707, 0.90], [-3.56, YR]].reverse(), 0.01, m, { z })));
  // poteaux arrière B : deux fers, traverse haute à lumières, patte à rainures du collecteur
  for (const z of [0.277, -0.047]) { g.add(hss([-3.747, YR, z], [-3.747, 1.80, z], 0.05, 0.075, m, { haut: [1, 0, 0] })); if (!l) g.add(soud([[-3.71, YR + 0.002, z - 0.025], [-3.71, YR + 0.002, z + 0.025]], 0.007, m)); }
  g.add(tx(rr(0.774, 0.052, 0.012, 4, 0.013, 1.785), 0.01, m, { x: -3.704, trous: [-0.33, -0.12, 0.115, 0.35].map((z) => rr(0.05, 0.013, 0.0064, 5, z, 1.785).reverse()) }), bloc(-3.70, -3.64, 1.70, 1.708, -0.02, 0.25));
  g.add(tz(conge([[-3.74, 1.43], [-3.61, 1.43, 0.012], [-3.61, 1.54, 0.012], [-3.74, 1.54]], 0), 0.0095, m, { z: 0.268, trous: [-3.694, -3.624].flatMap((x) => [1.46, 1.52].map((y) => [x, y, 0.0055])) }));
  // poteaux avant A des filtres : fers sur platines boulonnées, traverse, colliers du tuyau de 3 po
  for (const x of [-3.209, -3.489]) {
    g.add(hss([x, YS, 0.759], [x, 1.547, 0.759], 0.06, 0.052, m, { haut: [1, 0, 0] }));
    g.add(bloc(x - 0.05, x + 0.05, 0.95, 0.96, 0.71, 0.808), bloc(x - 0.05, x + 0.05, 0.962, 0.972, 0.71, 0.808), vis([[x - 0.037, 0.972, 0.72], [x + 0.037, 0.972, 0.72], [x - 0.037, 0.972, 0.798], [x + 0.037, 0.972, 0.798]], 0.0127));
    g.add(collierBloc([x, 1.637, 0.759], X1, Y1, 0.0445, { L: 0.15, h: 0.13, w: 0.05, m, boulon: 0.0127 }), bloc(x - 0.025, x + 0.025, 1.545, 1.573, 0.70, 0.818));
  }
  g.add(ty(conge([[-3.18, 0.70], [-3.18, 0.80, 0.01], [-3.42, 0.80, 0.004], [-3.42, 0.725, 0.006], [-3.462, 0.725, 0.006], [-3.462, 0.80, 0.004], [-3.52, 0.80, 0.01], [-3.52, 0.70]], 0).reverse(), 0.01, m, { y: 1.55 }), tz(conge([[-3.462, 1.165], [-3.40, 1.165, 0.01], [-3.40, 1.245, 0.01], [-3.462, 1.245]], 0), 0.008, m, { z: 0.79, trous: [[-3.42, 1.185, 0.006], [-3.42, 1.225, 0.006]] }));
  // potelet de l'arrivée d'air et d'eau : devant à fenêtre, deux fourreaux, joues et dessus
  const z0 = 0.63, z1 = 0.872;
  g.add(tx(conge([[z0, YR], [z1, YR], [z1, 1.34, 0.008], [z0, 1.34, 0.008]], 0), 0.01, m, { x: -3.853, trous: [rr(0.17, 0.165, 0.015, 4, 0.76, 1.217).reverse(), [0.75, 1.111, 0.0235], [0.79, 1.015, 0.0235]] }), bloc(-3.99, -3.845, 1.338, 1.348, z0 - 0.01, z1 + 0.005, m, 0.002));
  g.add(tz(conge([[-3.853, YR], [-4.04, YR], [-3.985, 1.10], [-3.985, 1.34], [-3.853, 1.34]], 0).reverse(), 0.01, m, { z: z0 + 0.005 }));
  for (const [z, y] of [[0.75, 1.111], [0.79, 1.015]]) g.add(bague(0.0285, 0.0225, -3.872, -3.845, m, 'x', [0, y, z], fa(24)));
  // tube montant et panneau de l'arrière gauche
  g.add(bague(0.0215, 0.017, YR - 0.07, 1.70, m, 'y', [-4.0, 0, -0.448], fa(24)), bague(0.032, 0.021, YR, YR + 0.055, m, 'y', [-4.0, 0, -0.448], fa(28)), tx(rr(0.26, 0.335, 0.012, 3, -0.60, 1.167), 0.005, m, { x: -3.797, trous: [-0.72, -0.48].flatMap((z) => [1.01, 1.324].map((y) => [z, y, 0.005])) }), hss([-3.775, 0.93, -0.60], [-3.775, 1.297, -0.60], 0.03, 0.03, m));
  return fondre(g);
}
