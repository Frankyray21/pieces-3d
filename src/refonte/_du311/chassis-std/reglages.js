// Réglages de tracé propres au montage, à côté de liens.js (qui reste la lecture des schémas) : lignes de graisse de P410 et P196,
// points de passage et boyaux laissés de côté.
const P = [3.413, 0.905], A = [P[0] - 1.285, P[1] - 0.51], B = [P[0] + 0.008, P[1] + 0.437], N = [-0.59, 0.807, 0], sur = (c, r, z) => [c[0] + N[0] * r, c[1] + N[1] * r, z], H = [0, 1, 0];
/** Points de graissage réels, repère de la machine : dessus des œils, chapes et couronnes des pièces montées (relevés sur le modèle). */
export const POINTS = {
  P410: { L1: { p: [-0.935, 0.706, 0.384], d: H }, L2: { p: [0.116, 0.706, 0.288], d: H }, L3: { p: [-0.935, 0.706, -0.384], d: H }, L4: { p: [0.116, 0.706, -0.288], d: H }, L5: { p: [-1.27, 0.805, 0.06], d: H }, L6: { p: [-1.918, 0.805, -0.06], d: H }, L7: { p: [0.018, 1.028, 0], d: H }, L8: { p: [0.018, 0.577, 0], d: H } },
  P196: { L1: { p: sur(A, 0.0615, 0.338), d: N }, L2: { p: sur(A, 0.0615, -0.302), d: N }, L3: { p: [3.413, 1.0205, 0.665], d: H, v: [-1, 0.2, 0] }, L4: { p: [3.413, 1.0205, -0.665], d: H, v: [-1, 0.2, 0] }, L5: { p: sur(B, 0.0695, 0.336), d: N }, L6: { p: sur(B, 0.0695, -0.304), d: N },
    L7: { p: [3.532, 1.685, -0.06], d: [-1, 0, 0] }, L8: { p: [3.825, 1.598, 0], d: [0, -1, 0] }, L9: { p: [3.98, 1.657, -0.13], d: [0, -0.71, -0.71], v: [-0.6, -0.5, 0.5] }, L10: { p: [3.98, 1.946, -0.05], d: H } },
};
export const GRAISSE = Object.entries(POINTS).flatMap(([f, l]) => Object.keys(l).map((n) => ({ id: `${f}.${n}_a>${f}.${n}_b`, a: `${f}.${n}_a`, b: `${f}.${n}_b`, t: 2, c: 'gr', ou: f, va: 0, vb: 0 })));
export const REGLES = {};
