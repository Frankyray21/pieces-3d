// Circuit hydraulique du DA201 : qui va où. Le manuel ne donne que la nomenclature (P25) ; les arrivées visibles viennent des
// photos, le reste est supposé (voir RELEVE.md). Chaque ligne part d'un orifice défini sur la pièce qui le porte.
import * as THREE from 'three';
import { prise } from '../_commun/raccords.js';
import { flexible, paquet, lisse, durite, collier, finesse } from './flexible.js';
import { FILTRE, RESV, LEVIERS } from './module.js';
import { gaine } from './outils.js';
import { pt, YB, PRISES as G, PEIGNE, COLLIER } from './grue.js';
import { XS, ZS, ZG, UNION } from './avant.js';

const R38 = 0.009, R58 = 0.0125, R34 = 0.015;      // rayons extérieurs : 3/8 po, 5/8 po, 3/4 po
const g = (x, dy, dz) => pt([x, YB + dy, ZG + dz]); // repère de la grue : hauteur depuis l'axe du bras, écart depuis son plan
const avec = (q, o) => ({ ...q, ...o });

// ------------------------------------------------------------------ distributeur Hiab (P25, 5)
/** Sections de la droite vers la gauche, comme les étiquettes de la plaque. A en haut, B en bas, décalés en travers. */
export const zH = (i) => ZS + 0.21 - i * 0.07;
export const HIAB = {
  A: (i) => prise([XS - 0.095, 0.93, zH(i) + 0.014], [-1, 0, 0]), B: (i) => prise([XS - 0.095, 0.87, zH(i) - 0.014], [-1, 0, 0]),
  P: prise([XS - 0.095, 0.86, 0.2], [-1, 0, 0]), T: prise([XS - 0.14, 0.94, 0.2], [-1, 0, 0]), L: prise([XS - 0.095, 0.9, ZS - 0.254], [-1, 0, 0]),
};
const HAUT = { vers: [0, 1, 0] }, BAS = { vers: [0, -1, 0] };

// ------------------------------------------------------------------ 34 : boyaux du bras et de la pince
const O0 = pt([0, 0, 0]), dg = (d) => pt(d).map((v, i) => v - O0[i]);   // direction du repère de la grue
function bras() {
  const l = [], k = 0.0101, [px, py, cz] = COLLIER, gris = 'boyauClair', N0 = dg([1, 0, 0]);
  // ligne centrale d'un faisceau de quatre : du collier pendu au porte-boyaux vers l'avant, puis la descente dans sa gaine
  const devant = (s, a, b) => [[px - 0.044, py - 0.12, s * cz], [px, py, s * cz], [px + 0.036, py + 0.064, s * (cz + 0.001)], [px + 0.107, py + 0.096, s * (cz + 0.004)], [1.55, a - 0.055, s * (cz + 0.018)], [1.66, a - 0.006, s * (cz + b)], [1.765, a, s * (cz + b + 0.003)], [1.84, a - 0.047, s * (cz + b + 0.005)], [1.8685, a - 0.137, s * (cz + b + 0.007)]].map((q) => g(...q));
  const B = [...devant(1, -0.088, 0.03), [1.9, 1.63, -0.015], [1.914, 1.48, 0.03], [1.912, 1.3, 0.115], [1.876, 1.13, 0.215], [1.83, 0.97, 0.305], [1.808, 0.82, 0.395], [1.808, 0.7, 0.443], [1.826, 0.62, 0.41], [1.852, 0.594, 0.335], [1.877, 0.603, 0.255], [1.893, 0.634, 0.17], [1.892, 0.662, 0.085]];
  const C = [...devant(-1, -0.118, 0.045), [1.812, 1.61, -0.245], [1.828, 1.45, -0.215], [1.845, 1.3, -0.16], [1.857, 1.18, -0.118]];
  const pB = paquet(B, N0, null, [1, 0, 0]), pC = paquet(C, N0, null, [-0.8, 0, -0.6]);
  // boucle de réserve : de la rangée de brides du bout du bras au collier du porte-boyaux
  // chaque boyau a sa longueur et son balancement (e : écart en travers) : le paquet se croise au lieu de rester peigné
  const boucle = (z, zf, y, u, e = 0, x0 = 0.6) => [[x0, -0.124, 0], [x0 + 0.062, -0.17, 0.1], [x0 + 0.1, -0.26, 0.25], [x0 + 0.122, -0.4, 0.4], [0.785, y + 0.095, 0.55], [0.88, y + 0.012, 0.7], [1.0, y, 0.82], [1.157 + u * 0.7, y + (-0.43 - y) * 0.19 - u * 0.5, 0.94], [1.24 + u * 0.95, y + (-0.43 - y) * 0.59 - u * 0.25, 1]].map(([a, b, t]) => g(a + e * 0.5 * Math.sin(t * 3.14), b, z + (zf - z) * t + e * Math.sin(t * 6.28) * (t > 0.25 ? 1 : 0.6)));
  const [z0, z1, z2, z3, z4, z5] = PEIGNE.z, bride = (z) => [g(PEIGNE.x - 0.014, PEIGNE.y, z), g(PEIGNE.x + 0.014, PEIGNE.y, z)], G3 = (t) => t.map((q) => g(...q));
  const droit = (nom, u, v, port, via, zr, y, e, bout, fin) => l.push(flexible(nom, port, bout, R38, [...G3(via), ...bride(zr), ...boucle(zr, cz - v, y, u, e), ...pB(u, v), ...fin], gris));
  const lat = { vers: dg([0, 0, 1]) };
  droit('pince 1 → section 7 A', -k, k, G.pince[0], [[0.112, -0.535, 0.004], [0.205, -0.535, 0.008], [0.3, -0.405, 0.012], [0.374, -0.25, 0.016], [0.44, -0.155, 0.019]], z2, -0.58, 0.035, avec(HIAB.A(6), BAS), [[1.874, 0.656, 0], [1.868, 0.655, -0.095], [1.861, 0.6843, -0.2467]]);
  droit('pince 2 → section 7 B', k, k, G.pince[1], [[0.055, -0.585, 0.012], [0.15, -0.61, 0.026], [0.268, -0.49, 0.04], [0.36, -0.29, 0.05], [0.436, -0.158, 0.056]], z3, -0.7, -0.03, avec(HIAB.B(6), BAS), [[1.893, 0.656, 0], [1.888, 0.655, -0.115], [1.868, 0.6814, -0.2776]]);
  droit('poignet 2, A → section 6 A', -k, -k, avec(G.poignet2[0], lat), [[0.256, -0.146, 0.172], [0.31, -0.147, 0.209], [0.383, -0.14, 0.192], [0.448, -0.126, 0.139]], z4, -0.63, -0.045, avec(HIAB.A(5), BAS), [[1.874, 0.678, 0], [1.868, 0.678, -0.065], [1.861, 0.7073, -0.1767]]);
  droit('poignet 2, B → section 6 B', k, -k, avec(G.poignet2[1], lat), [[0.224, -0.146, 0.19], [0.292, -0.147, 0.243], [0.382, -0.14, 0.23], [0.452, -0.126, 0.178]], z5, -0.785, 0.02, avec(HIAB.B(5), BAS), [[1.893, 0.678, 0], [1.888, 0.677, -0.09], [1.87, 0.6995, -0.2105]]);
  const gauche = (nom, u, v, port, via, bout, mat, x, z) => l.push(flexible(nom, port, bout, R38, [...via, ...pC(u, v), [x, 1.09, z]], mat));
  gauche('rotateur 1 → section 4 A', -k, -k, G.rotateur[0], [...G3([[0.232, -0.3, -0.004], [0.308, -0.292, -0.008], [0.383, -0.212, -0.014], [0.447, -0.146, -0.018]]), ...bride(z1), ...boucle(z1, -cz + k, -0.6, -k, 0.04)], avec(HIAB.A(3), HAUT), 'hose', 1.8605, -0.085);
  gauche('rotateur 2 → section 4 B', k, -k, G.rotateur[1], [...G3([[0.192, -0.356, -0.012], [0.285, -0.355, -0.028], [0.37, -0.247, -0.045], [0.439, -0.154, -0.055]]), ...bride(z0), ...boucle(z0, -cz + k, -0.75, k, -0.025)], avec(HIAB.B(3), HAUT), 'hose', 1.852, -0.106);
  gauche('poignet 1, bas → section 5 B', k, k, avec(G.poignet1[0], { vers: dg([0.1, -1, 0]) }), G3([[0.396, -0.24, -0.11], [0.43, -0.42, -0.115], [0.525, -0.59, -0.119], [0.68, -0.69, -0.119], [0.86, -0.715, -0.114], [1.03, -0.69, -0.104], [1.17, -0.61, -0.094], [1.249, -0.512, -0.088]]), avec(HIAB.B(4), HAUT), 'boyauGris', 1.8565, -0.1545);
  gauche('poignet 1, haut → section 5 A', -k, k, avec(G.poignet1[1], { vers: dg([1, -0.12, 0]) }), G3([[0.507, 0.008, -0.108], [0.53, -0.07, -0.109], [0.542, -0.2, -0.112], [0.582, -0.37, -0.115], [0.675, -0.525, -0.114], [0.81, -0.61, -0.11], [0.96, -0.625, -0.102], [1.11, -0.58, -0.094], [1.225, -0.485, -0.088]]), avec(HIAB.A(4), HAUT), 'boyauGris', 1.8655, -0.132);
  // --- rallonges : deux boyaux devant le bras jusqu'au bloc du vérin du dessus, deux boucles vers le vérin du flanc gauche
  const A = [[1.8785, 1.62, -0.067], [1.879, 1.45, -0.058], [1.872, 1.28, -0.036], [1.862, 1.15, -0.012]], pA = paquet(A, [1, 0, 0], null, [0, 0, 1]);
  l.push(flexible('rallonges, avant → section 3 A', G.rallonge[0], avec(HIAB.A(2), HAUT), R38, [...G3([[1.837, 0.162, 0.012], [1.872, 0.085, 0.03], [1.882, -0.04, 0.052]]), ...pA(k, 0)], gris));
  l.push(flexible('rallonges, côté → section 3 B', avec(G.rallonge[1], { vers: dg([0.8, -0.6, 0]) }), avec(HIAB.B(2), HAUT), R38, [...G3([[1.826, 0.075, 0.092], [1.856, 0.0, 0.074], [1.862, -0.1, 0.062]]), ...pA(-k, 0)], 'hose'));
  for (const i of [0, 1]) { const a = -0.042 - 0.03 * i, b = -0.15 - 0.03 * i; l.push(flexible(`rallonge I → rallonge II, ${i + 1}`, G.liaisonI[i], G.liaisonII[i], R38, G3([[1.12, 0.153, a - 0.013], [1.15, 0.084, (a + b) / 2], [1.12, 0.016, b + 0.013]]), gris)); }
  // --- vérin de levage : deux boyaux nus, du haut du distributeur vers la colonne (photo de face)
  const vl = { vers: dg([0.97, 0.1, 0.08]) };
  l.push(flexible('levage, tige → section 2 A', avec(G.levage[0], vl), avec(HIAB.A(1), HAUT), R38, [g(1.69, -0.808, 0.115), [1.783, 1.112, 0.044], [1.835, 1.082, 0.062]]));
  l.push(flexible('levage, fond → section 2 B', avec(G.levage[1], vl), avec(HIAB.B(1), HAUT), R38, [g(1.675, -0.862, 0.115), [1.772, 1.043, 0.027], [1.834, 1.012, 0.038]]));
  // --- couronne : deux boyaux par-dessus la vis sans fin
  const vc = { vers: [1, 0.12, 0.1] };
  l.push(flexible('couronne, 1 → section 1 A', avec(G.couronne[0], vc), avec(HIAB.A(0), BAS), R38, [[1.56, 0.712, 0.2], [1.64, 0.742, 0.172], [1.73, 0.757, 0.16], [1.8, 0.77, 0.156]]));
  l.push(flexible('couronne, 2 → section 1 B', avec(G.couronne[1], vc), avec(HIAB.B(0), BAS), R38, [[1.56, 0.682, 0.196], [1.64, 0.708, 0.158], [1.72, 0.7185, 0.143], [1.79, 0.7235, 0.138], [1.834, 0.7445, 0.128]]));
  const LB = lisse(B), LC = lisse(C), LA = lisse(A);
  const depuis = (L, y0) => L.findIndex((p, i) => i > L.length * 0.3 && p.x > 1.78 && p.y < y0);
  l.gaines = [gaine(LB.slice(depuis(LB, 1.62), LB.length - 14), 0.0325, 0.072), gaine(LC.slice(depuis(LC, 1.6)), 0.0315, 0.07), gaine(LA.slice(4), 0.0245, 0.056)];
  // la nomenclature nomme le lot (34, « PIPE ARM HOSE KIT ») et la plaque des leviers ses fonctions ; ordre des sections supposé
  const FN = { pince: 'Pince', 'poignet 2': 'Poignet 2 (rotation X)', rotateur: 'Rotateur de la pince', 'poignet 1': 'Poignet 1 (rotation)', rallonge: 'Rallonges du bras', levage: 'Levage du bras', couronne: 'Couronne d’orientation' };
  for (const x of l) { const k = Object.keys(FN).find((q) => x.nom.startsWith(q)), [de, a] = x.nom.split(' → '); x.circuit = [`da-${k.replace(' ', '-')}`, FN[k], a.startsWith('section') ? `Distributeur Hiab, ${a} (ordre supposé)` : 'Rallonge II', de]; }
  return l;
}

// ------------------------------------------------------------------ 36 : faisceau ombilical (pression, retour, ligne pilote)
/** Crochets du flanc gauche ; cloison des coupleurs, inclinée dans le vide entre le module et la cassette. */
export const CROCHETS = [[0.04, 1.255], [1.12, 1.255]];
const n = new THREE.Vector3(0.26, 0.89, -0.36).normalize(), e1 = new THREE.Vector3(1, 0, 0).addScaledVector(n, -n.x).normalize(), e2 = n.clone().cross(e1);
export const CLOISON = { c: new THREE.Vector3(-0.328, 0.872, -0.735), n, e1, e2, P: [-0.031, 0.016], T: [0.031, 0.016], L: [0, -0.046] };
/** Point de la cloison : (a, b) dans son plan, h au-dessus. */
export const surCloison = ([a, b], h = 0) => CLOISON.c.clone().addScaledVector(e1, a).addScaledVector(e2, b).addScaledVector(n, h);
export const D34 = 0.034, D38 = 0.024, ACCOUPLE = 4.05;   // diamètres nominaux ; longueur d'une paire accouplée, en diamètres
// boucle type autour des deux crochets, premier tour, axe du boyau : (x, y)
const TOUR = [[1.12, 1.2735], [0.86, 1.226], [0.58, 1.208], [0.3, 1.226], [0.04, 1.2735], [-0.064, 1.206], [-0.078, 1.05], [0.02, 0.915], [0.2, 0.83], [0.44, 0.79], [0.72, 0.79], [0.96, 0.835], [1.14, 0.925], [1.236, 1.06], [1.224, 1.206]];
const NOR = TOUR.map((p, i) => { const a = TOUR[(i + TOUR.length - 1) % TOUR.length], b = TOUR[(i + 1) % TOUR.length], x = b[1] - a[1], y = a[0] - b[0], l = Math.hypot(x, y); return [x / l, y / l].map((v) => -v); });
/** Point i d'un tour, écarté de d vers l'extérieur de la boucle, à l'écart z. */
const tr = (i, d, z) => { const j = ((i % TOUR.length) + TOUR.length) % TOUR.length; return [TOUR[j][0] - NOR[j][0] * d, TOUR[j][1] - NOR[j][1] * d, z]; };
const creux = (i) => { const j = i % TOUR.length; return j > 5 && j < 14 ? 1 : j === 5 || j === 14 ? 0.5 : 0; };   // le bas des boucles s'écarte du plateau
const ZM0 = -0.92; export const RM = 0.0355;
const PEND = [0, 0, 0, 0, 0, 0.004, 0.018, 0.036, 0.05, 0.05, 0.034, 0.012, 0];   // le gros manchon, plus lourd, pend sous les tours nus (photo du flanc gauche)
const dm = (i) => (i > 11 ? 0.002 : i > 10 ? 0.011 : RM - 0.0165) + (PEND[i] || 0);   // l'axe du manchon rentre vers la fin du tour, sous les tours nus
/** Axe du manchon : il commence et finit là où les trois boyaux filent encore droit. */
export const manchon = () => { const P = []; for (let i = 0; i <= 12; i++) P.push(tr(i, dm(i), ZM0 - 0.035 * creux(i))); return lisse(P).slice(17, -14); };
/** Milieu du paquet de boyaux nus au point i du tour (t : tours empilés), pour les sangles. */
export function passage(i, t = 1) {
  const j = Math.floor(i), f = i - j, haut = i < 4, e = (k) => (haut ? 0.0325 : 0.0325 * (t - 0.5) + 0.0325 * Math.min(1, Math.max(0, (k - 5) / 8))), zc = -0.815 - (haut ? 0 : 0.05);
  const L = lisse([-2, -1, 0, 1, 2, 3].map((d) => tr(j + d, e(j + d), zc))), a = tr(j, e(j), zc), b = tr(j + 1, e(j + 1), zc), q = new THREE.Vector3(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, zc);
  let m = 1; L.forEach((p, n) => { if (n && n < L.length - 1 && p.distanceTo(q) < L[m].distanceTo(q)) m = n; });
  return { p: L[m].toArray(), a: Math.atan2(L[m + 1].y - L[m - 1].y, L[m + 1].x - L[m - 1].x) };
}
function ombilical() {
  const l = [], N = TOUR.length;
  const lignes = [['pression : traversée de cloison → coupleur', R34, 0, -0.0156, -0.841, 'P'], ['retour : section d’entrée T → coupleur', R34, 0, 0.0156, -0.809, 'T'], ['ligne pilote : distributeur → coupleur', R38, -0.0205, 0, -0.783, 'L']];
  lignes.forEach(([nom, r, a, b, z, q], k) => {
    const P = [], cale = r === R34 ? 0 : -0.006;
    // un tour dans le manchon, le long des deux autres
    for (let i = 0; i <= 12; i++) P.push(tr(i, dm(i) + a, ZM0 + b - 0.035 * creux(i)));
    // passage aux voies nues, puis deux tours et demi qui s'empilent sur les crochets
    P.push(tr(13, k === 2 ? -0.036 : -0.012, z - 0.054 + 0.008 * k), tr(14, k === 2 ? -0.016 : -0.005, z - 0.022));
    // entre les sangles, chaque boyau prend son ventre
    const VENTRE = [[0, 0, 0, 0, 0, 0.012, 0, 0, 0, 0, 0.004, 0, -0.004, 0.012, 0.006], [0, 0, 0, 0, 0, 0.002, 0, 0, 0, 0, 0.012, 0, 0.011, 0.002, 0], [0, 0, 0, 0, 0, 0.018, 0, 0, 0, 0, -0.006, 0, 0.004, -0.008, 0.01]][k];
    const pas = 0.0325; for (let i = N; i <= 3 * N + 4; i++) { const t = Math.floor(i / N), j = i % N, m = j < 5 ? 0 : Math.min(1, (j - 5) / 8); P.push(tr(i, cale + VENTRE[j] * (0.7 + 0.5 * t) + pas * Math.max(0, t - 1 + m), z - 0.05 * creux(i))); }
    // descente raide vers la cloison
    const [ca, cb] = CLOISON[q], d = r === R34 ? D34 : D38, h = ACCOUPLE * d, B = { ...prise(surCloison([ca, cb], h), n), adapt: false };
    P.push(...[[[-0.075, 1.325, z], [-0.186, 1.266, z - 0.001], [-0.252, 1.188, z - 0.002]], [[-0.072, 1.312, z - 0.002], [-0.145, 1.255, z - 0.009], [-0.195, 1.178, z - 0.02]], [[-0.08, 1.308, z], [-0.178, 1.235, z + 0.004], [-0.238, 1.14, -0.77]]][k]);
    const D = q === 'P' ? { ...UNION.haut, vers: [-0.55, 0.6, -0.6] } : q === 'T' ? { ...HIAB.T, vers: [0, -1, 0] } : { ...HIAB.L, vers: [0, -1, 0] };
    const av = q === 'P' ? [[1.842, 0.578, -0.302], [1.735, 0.675, -0.432], [1.61, 0.808, -0.59], [1.507, 0.965, -0.745], [1.422, 1.115, -0.87], [1.305, 1.24, -0.942]]
      : q === 'T' ? [[1.783, 0.66, 0.2], [1.783, 0.5, 0.19], [1.785, 0.395, 0.115], [1.785, 0.362, -0.01], [1.777, 0.383, -0.145], [1.74, 0.46, -0.285], [1.655, 0.59, -0.425], [1.55, 0.755, -0.59], [1.475, 0.925, -0.748], [1.4, 1.078, -0.86], [1.29, 1.222, -0.912]]
        : [[1.853, 0.735, -0.348], [1.81, 0.675, -0.415], [1.71, 0.69, -0.54], [1.56, 0.82, -0.69], [1.437, 0.982, -0.823], [1.352, 1.1, -0.884], [1.262, 1.198, -0.924]];
    l.push(flexible(nom, D, B, r, [...av, ...P], q === 'T' ? 'boyauGris' : 'hose'));
  });
  l.push(flexible('pression : section d’entrée P → traversée de cloison', avec(HIAB.P, BAS), { ...UNION.bas, vers: [0, 0, 1] }, R34, [[1.829, 0.63, 0.203], [1.85, 0.51, 0.2], [1.905, 0.39, 0.158], [1.948, 0.306, 0.075]], 'hose'));
  // lot 36 de la nomenclature (« DA201 HYD. TETHER HOSE »), coupleurs 3/4 et 3/8 po (16, 18, 21, 26)
  [['da-pression', 'Pression (ombilical, 3/4 po)', 'Traversée de cloison'], ['da-retour', 'Retour (ombilical, 3/4 po)', 'Distributeur Hiab, section d’entrée'], ['da-pilote', 'Ligne pilote (ombilical, 3/8 po)', 'Distributeur Hiab, couvercle'], ['da-pression', 'Pression (ombilical, 3/4 po)', 'Distributeur Hiab, section d’entrée']]
    .forEach(([id, nom, de], i) => { l[i].circuit = [id, nom, de, i < 3 ? 'Coupleur rapide de la cloison' : 'Traversée de cloison']; });
  return l;
}

// ------------------------------------------------------------------ circuit principal, dans le module (sans repère au manuel)
/** Orifices des organes du module (P25, 1 à 37). */
export const ORIF = {
  pompe: prise([-0.45, 1.05, 0.455], [0, 0, 1]), mamelon: prise([-0.45, 1.05, 0.243], [0, 0, -1]), aspiration: prise([RESV.x0 + 0.1, RESV.y0 + 0.0312, RESV.z1 + 0.1238], [0, -1, 1]),
  filtreE: prise([FILTRE[0] - 0.07, FILTRE[1] + 0.038, FILTRE[2]], [-1, 0, 0]), filtreS: prise([FILTRE[0] + 0.07, FILTRE[1] + 0.038, FILTRE[2]], [1, 0, 0]),
  collP: prise([-0.46, 0.95, -0.1], [0, 0, 1]), collH: prise([-0.46, 0.926, -0.32], [0, 0, -1]), collL: prise([-0.46, 0.977, -0.328], [0, 0, -1]), coll: (z) => prise([-0.495, 0.95, z], [-1, 0, 0]),
  accu: prise([-0.6, 0.813, 0.02], [0, -1, 0]), distP: prise([-1.12, 1.375, -0.106], [0, -1, 0]), distT: prise([-1.077, 1.375, -0.106], [0, -1, 0]),
  refrE: prise([-0.9, 1.31, 0.088], [0, 0, -1]), refrS: prise([-0.9, 1.0, 0.088], [0, 0, -1]), retour: prise([RESV.x0 + 0.12, RESV.y1 + 0.03, (RESV.z0 + RESV.z1) / 2 + 0.077], [0, 0, 1]), cuve: prise([RESV.x0 + 0.3, RESV.y1 + 0.04, RESV.z1 - 0.06], [0, 1, 0]),
};
const dos = (q) => prise(surCloison(CLOISON[q], -0.005), n.clone().negate());
function module() {
  const l = [], O = ORIF, f = (nom, a, b, r, via, mat) => l.push(flexible(nom, a, b, r, via, mat)), coude = 90;
  const asp = durite('aspiration : réservoir → pompe', O.aspiration, O.mamelon, 0.033, [[-0.735, 1.094, -0.165], [-0.665, 1.074, -0.09], [-0.585, 1.073, -0.015], [-0.507, 1.068, 0.07], [-0.46, 1.056, 0.14]]);
  asp.objet.add(collier(O.aspiration.p.clone().addScaledVector(O.aspiration.d, 0.014), O.aspiration.d, 0.033), collier([-0.45, 1.05, 0.228], [0, 0, 1], 0.033)); l.push(asp);
  f('pompe → filtre haute pression', O.pompe, avec(O.filtreE, BAS), R58, [[-0.463, 1.045, 0.63], [-0.512, 1.037, 0.668], [-0.587, 1.045, 0.685], [-0.66, 1.09, 0.68], [-0.707, 1.16, 0.655]]);
  f('filtre haute pression → collecteur', avec(O.filtreS, { vers: [0, 0, -1] }), avec(O.collP, HAUT), R58, [[-0.431, 1.355, 0.38], [-0.431, 1.32, 0.25], [-0.432, 1.245, 0.15], [-0.438, 1.165, 0.07], [-0.453, 1.115, 0.005]]);
  f('collecteur → distributeur de translation, P', O.coll(-0.18), O.distP, 0.011, [[-0.7, 0.962, -0.165], [-0.86, 0.975, -0.13], [-0.99, 0.985, -0.108], [-1.075, 1.025, -0.104], [-1.115, 1.11, -0.106]]);
  f('distributeur de translation, T → refroidisseur', O.distT, avec(O.refrE, BAS), R58, [[-1.064, 1.17, -0.097], [-1.02, 1.085, -0.065], [-0.96, 1.052, -0.025], [-0.915, 1.085, 0.005]], 'boyauGris');
  f('refroidisseur → filtre de retour', O.refrS, O.retour, R58, [[-0.897, 1.017, -0.1], [-0.886, 1.09, -0.158], [-0.868, 1.2, -0.185], [-0.835, 1.33, -0.187], [-0.785, 1.425, -0.217], [-0.75, 1.455, -0.277]], 'boyauGris');
  f('collecteur → coupleur de pression', O.collH, avec(dos('P'), { vers: [0, 0, 1], coude }), R34, [[-0.412, 0.888, -0.524]]);
  f('coupleur de retour → réservoir', avec(dos('T'), { vers: [-0.1, 0, 1], coude }), { ...O.cuve, vers: [0, 0, 1], adapt: false }, R34, [[-0.332, 0.861, -0.52], [-0.378, 0.868, -0.446], [-0.452, 0.868, -0.396], [-0.522, 0.89, -0.352], [-0.56, 0.965, -0.3], [-0.572, 1.09, -0.258], [-0.572, 1.24, -0.228], [-0.571, 1.385, -0.216], [-0.565, 1.485, -0.253]], 'boyauGris');
  f('coupleur pilote → collecteur', avec(dos('L'), { vers: [0, 0, 1], coude }), O.collL, R38, [[-0.352, 0.918, -0.53], [-0.402, 0.956, -0.465]]);
  f('accumulateur → collecteur', avec(O.accu, { vers: [0.25, 0, -1] }), avec(O.coll(-0.125), BAS), R38, [[-0.564, 0.781, -0.099]]);
  return l;
}

// ------------------------------------------------------------------ translation et stabilisateurs (P01 seulement)
/**
 * Six sections du distributeur du poste, deux boyaux chacune : les chenilles et les quatre stabilisateurs. Les photos montrent
 * les deux boyaux qui quittent chaque stabilisateur vers le dessous du plateau ; la suite, cachée, est supposée.
 * Passages : trappe du plateau sous le poste, trou des longerons à l'arrière, lumière à l'avant, encoche des traverses.
 */
export const PASSAGES = { trappe: [-1.035, -0.312, -0.92, -0.122], arriere: [-0.997, 0.628, -0.918, 0.682], avant: [0.75, 0.638, 0.88, 0.694], encoche: [0.572, 0.612, 0.658] };
function translation() {
  const l = [], L = [-0.285, -0.26, -0.235, -0.21, -0.185, -0.16], X = [-1.0, -0.96], X0 = [-1.12, -1.08], R12 = 0.011;
  const dist = (i, k) => prise([X0[k], 1.375, LEVIERS[i][2]], [0, -1, 0]), desc = (i, k) => { const z = LEVIERS[i][2]; return [[X0[k] + (X[k] - X0[k]) * 0.35, 1.17, z + (L[i] - z) * 0.55], [X[k], 0.98, L[i]], [X[k], 0.8, L[i]]]; };
  const stab = (av, s, ext) => prise([av ? 1.29 : -1.224, 0.645, s * (ext ? 0.637 : 0.593)], [av ? -1 : 1, 0, 0]), moteur = (s, k) => prise([-0.757 + (k ? 0.035 : -0.035), 0.425, s * 0.285], [0, 1, 0]);
  const f = (nom, i, k, b, r, via, mat = 'hose') => l.push(flexible(`${nom}, ${k ? 'B' : 'A'}`, dist(i, k), b, r, [...desc(i, k), ...via], mat));
  const coin = (s, k) => (k ? [[-0.944, 0.654, s * 0.375], [-0.947, 0.652, s * 0.47], [-0.968, 0.649, s * 0.558], [-1.04, 0.646, s * 0.624]] : [[-0.972, 0.654, s * 0.375], [-0.977, 0.652, s * 0.462], [-1.006, 0.649, s * 0.54], [-1.068, 0.646, s * 0.587]]);
  const sortie = (s, k) => (k ? [[0.68, 0.668, s * 0.291], [0.78, 0.668, s * 0.318], [0.865, 0.667, s * 0.38], [0.945, 0.661, s * 0.475], [1.03, 0.652, s * 0.555], [1.11, 0.646, s * 0.588]] : [[0.68, 0.668, s * 0.318], [0.77, 0.668, s * 0.345], [0.85, 0.667, s * 0.41], [0.93, 0.662, s * 0.51], [1.02, 0.653, s * 0.595], [1.1, 0.646, s * 0.631]]);
  for (const k of [0, 1]) {
    f('stabilisateur arrière gauche', 0, k, stab(false, -1, k), R38, [[X[k] + 0.004, 0.71, -0.291], [k ? -0.946 : -0.976, 0.666, -0.325], ...coin(-1, k)]);
    f('stabilisateur arrière droit', 5, k, stab(false, 1, k), R38, [[X[k] + 0.004, 0.712, -0.15], [k ? -0.948 : -0.982, 0.668, -0.1], [k ? -0.944 : -0.974, 0.656, -0.025], [k ? -0.944 : -0.972, 0.654, 0.16], ...coin(1, k)]);
    f('chenille gauche', 1, k, moteur(-1, k), R12, k ? [[-0.951, 0.686, -0.26], [-0.92, 0.657, -0.262], [-0.87, 0.645, -0.268], [-0.79, 0.626, -0.281]] : [[-0.987, 0.67, -0.26], [-0.95, 0.634, -0.263], [-0.9, 0.617, -0.27], [-0.845, 0.604, -0.28]], 'boyauGris');
    f('chenille droite', 4, k, moteur(1, k), R12, k ? [[-0.951, 0.69, -0.174], [-0.93, 0.658, -0.137], [-0.893, 0.645, -0.06], [-0.81, 0.643, 0.1], [-0.742, 0.622, 0.225]] : [[-0.994, 0.668, -0.176], [-0.975, 0.632, -0.145], [-0.94, 0.617, -0.07], [-0.87, 0.617, 0.08], [-0.81, 0.606, 0.215]], 'boyauGris');
    f('stabilisateur avant gauche', 2, k, stab(true, -1, !k), R38, [...(k ? [[-0.951, 0.688, -0.235], [-0.92, 0.655, -0.235], [-0.87, 0.64, -0.236], [-0.6, 0.64, -0.255], [-0.2, 0.64, -0.283], [0.2, 0.648, -0.29], [0.5, 0.664, -0.291]] : [[-0.987, 0.665, -0.235], [-0.95, 0.63, -0.235], [-0.9, 0.615, -0.236], [-0.6, 0.615, -0.262], [-0.2, 0.617, -0.3], [0.2, 0.632, -0.315], [0.5, 0.661, -0.318]]), ...sortie(-1, k)]);
    f('stabilisateur avant droit', 3, k, stab(true, 1, !k), R38, [...(k ? [[-0.951, 0.688, -0.21], [-0.92, 0.655, -0.21], [-0.87, 0.64, -0.21], [-0.65, 0.64, -0.195], [-0.3, 0.64, -0.02], [0, 0.645, 0.145], [0.28, 0.655, 0.248], [0.5, 0.664, 0.286]] : [[-0.987, 0.665, -0.21], [-0.95, 0.63, -0.21], [-0.9, 0.615, -0.21], [-0.65, 0.615, -0.19], [-0.3, 0.617, 0], [0, 0.625, 0.172], [0.28, 0.64, 0.275], [0.5, 0.661, 0.313]]), ...sortie(1, k)]);
  }
  return l;
}

const memoire = {};
/** Toutes les lignes, par lot : bras (34), ombilical (36), module, translation. fin : courbes lisses (vue d'ensemble). */
export function circuits(fin = false) {
  if (!memoire[fin]) { finesse(fin ? 0.11 : 0.2); memoire[fin] = { bras: bras(), ombilical: ombilical(), module: module(), translation: translation() }; finesse(0.2); }
  return memoire[fin];
}
