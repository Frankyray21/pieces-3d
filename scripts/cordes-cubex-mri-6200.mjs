// Boyaux et câbles du modèle de type Cubex 6200 : orifices et passages de départ (voir cordes-cubex6200.mjs).
import { ASPIRATIONS, ATTACHES, CLOISON, CONDUITE_AIR, CONSOLE, ORIFICES as O, TETE, VERINS, PRISE_J, orificesVerin, platine, surPlaque, traversee } from '../src/models/cubex-mri-6200/implantation.js';
import { coudeLisse } from '../src/models/cubex-mri-6200/boyaux.js';

export const SANS = ['3'];
const cable = (q) => ({ ...q, genre: 'cable' }), enfile = (q) => ({ p: q.p.toArray ? q.p.toArray() : q.p, d: q.d.toArray ? q.d.toArray() : q.d, genre: 'enfile' });
const T = [];
const pose = (h) => T.push(h);

// ---- Aspirations : bagues du réservoir → pompes (coudes d'acier, boyaux enfilés, colliers).
pose({ nom: 'aspiration 71', r: 0.036, a: enfile(coudeLisse(...ASPIRATIONS[71])), b: enfile(O.aspiration71), court: 1 });
pose({ nom: 'aspiration 28', r: 0.030, a: enfile(coudeLisse(...ASPIRATIONS[28])), b: enfile(O.aspiration28), court: 1 });
// ---- Refoulements : pompe 71 → banque de forage ; pompe 28 → banque de réglage.
pose({ nom: 'refoulement 71', r: 0.015, a: O.refoulement71, b: { ...O.foragePression, vers: [-1, 0, 0] }, mou: 1.01 });
pose({ nom: 'refoulement 28', r: 0.015, a: O.refoulement28, b: O.reglagePression, via: [[1.6, 1.16, 0.5], [1.82, 1.1, 0.12]], mou: 1.0 });
// ---- Retours : banque de réglage → banque de forage → réservoir.
pose({ nom: 'retour réglage', r: 0.015, a: O.reglageRetour, b: O.forageRetour[1], mou: 1.02 });
pose({ nom: 'retour forage', r: 0.019, a: { ...O.forageRetour[0], vers: [-1, 0, 0] }, b: { ...O.reservoirRetour, vers: [0, -1, 0] }, mou: 1.0, marge: 0.009, sol: 0.782,
  via: [[1.55, 0.81, 0.46], [1.28, 0.815, 0.70], [1.0, 0.835, 0.79], [0.65, 0.86, 0.80], [0.38, 0.93, 0.76], [0.25, 1.08, 0.64]] });
// ---- Banque de forage → cloison du cadre avant : quatre boyaux par-dessus la grande ouverture de la plaque.
[[1, 1], [3, 1], [1, 0], [3, 0]].forEach(([i, k], j) => pose({ nom: `banc 16 → mât ${j + 1}`, r: 0.011, a: O.forage(i, k), b: traversee(CLOISON.z[j]).arriere, mou: 1.02,
  via: [[2.02 + k * 0.04, 0.99 + i * 0.02, 0.2 - (k ? 0 : 0.05)], [2.2, 0.9 + i * 0.01, 0.06 - j * 0.03], [2.46, 1.0, CLOISON.z[j]]] }));
// ---- Cloison → platine du mât, dans la gaine spirale : par-dessus la glissière, en U près du sol, le long du mât.
pose({ nom: 'gaine', axe: true, r: 0.0268, a: { p: [3.06, 1.14, -0.24], d: [1, 0, -0.5] }, b: { p: [3.6, 1.12, -0.36], d: [0, -1, 0] }, courbe: 5.5, mou: 1.0, raide: 0.5,
  via: [[3.25, 1.09, -0.4], [3.45, 0.98, -0.62], [3.52, 0.65, -0.74], [3.56, 0.24, -0.68], [3.59, 0.15, -0.56], [3.6, 0.3, -0.45], [3.6, 0.8, -0.40]] });
[[0, 0], [0, 1], [1, 0], [1, 1]].forEach(([i, k], j) => pose({ nom: `platine ${j + 1}`, r: 0.011, a: traversee(CLOISON.z[j]).avant, b: { ...platine(i, k), vers: [0, -1, -1] }, faisceau: ['gaine', j, 4, 0.02, 0.02] }));
// ---- Moteurs de rotation → platine : par-dessus la tête, à gauche du mât.
pose({ nom: 'tête', axe: true, r: 0.0268, a: { p: [3.98, 2.54, -0.3], d: [-1, 0, -0.3] }, b: { p: [3.61, 2.0, -0.36], d: [0, 1, 0] }, courbe: 5.5, mou: 1.0, raide: 0.5, via: [[3.8, 2.46, -0.37], [3.66, 2.25, -0.38]] });
[[0, 2, 0], [1, 2, 1], [2, 3, 0], [3, 3, 1]].forEach(([m, i, k], j) => pose({ nom: `tête ${j + 1}`, r: 0.011, a: TETE.moteurs[m], b: { ...platine(i, k), vers: [0, 1, -1] }, faisceau: ['tête', j, 4, 0.02, 0.02], chute: 0.25,
  via: m < 2 ? [[4.29, 2.35, TETE.moteurs[m].p[2] - 0.01], [4.2, 2.5, -0.22]] : [[4.308, 2.42, TETE.moteurs[m].p[2]], [4.29, 2.6, 0.1], [4.21, 2.68, -0.04], [4.09, 2.64, -0.2]] }));
// ---- Eau et air : joint tournant → bride du cadre avant.
pose({ nom: 'eau joint', r: 0.028, a: TETE.joint, b: { p: [CLOISON.x + CLOISON.e / 2 + 0.014, CLOISON.yR, CONDUITE_AIR.z], d: [1, 0, 0] }, courbe: 8, mou: 1.0, chute: 0.4,
  via: [[4.19, 2.33, 0.35], [4.16, 2.13, 0.47], [4.02, 1.6, 0.58], [3.76, 1.0, 0.62], [3.35, 0.86, 0.52]] });
// ---- Vérins stabilisateurs : deux boyaux jumelés du bloc de clapets au flanc.
VERINS.forEach((v, i) => [0, 1].forEach((k) => { const o = orificesVerin(v, k); pose({ nom: `vérin ${i + 1}${'ab'[k]}`, r: 0.009, a: { ...o.bloc, vers: [0, -1, 0] }, b: { ...o.flanc, vers: [0, -1, 0] }, mou: 1.0, courbe: 9,
  via: (() => { const A = o.bloc.p, B = o.flanc.p; return [[A[0] * 0.8 + B[0] * 0.2 - 0.03, Math.min(A[1], B[1]) - 0.18, A[2] * 0.8 + B[2] * 0.2], [A[0] * 0.2 + B[0] * 0.8 - 0.01, Math.min(A[1], B[1]) - 0.16, A[2] * 0.2 + B[2] * 0.8 + Math.sign(v[1]) * 0.03]]; })() }); }));
// ---- Câbles électriques, de presse-étoupe à presse-étoupe.
CONSOLE.dessous.forEach((q, i) => pose({ nom: `console ${i + 1}`, r: 0.009, a: cable(q), b: cable(CONSOLE.traverse[i]), via: [[-0.112, 0.62, q.p[2]]], mou: 1.0 }));
O.moteur.forEach((q, i) => pose({ nom: `moteur ${i + 1}`, r: 0.010, a: cable(q), b: cable(surPlaque(0.725, q.p[2])), via: [[0.8, 1.2, q.p[2]]], mou: 1.0 }));
for (const n of [9, 10]) O[`boite${n}`].forEach((q, i) => pose({ nom: `boîte ${n} ${i + 1}`, r: 0.0065, a: cable(q), b: cable(surPlaque(q.p[0], q.p[2])), court: 1 }));
pose({ nom: 'phare droit', r: 0.005, a: cable({ p: [0.112, 1.655, 0.37], d: [-1, 0, 0] }), b: cable({ p: [0.035, 1.53, 0.4], d: [0, 1, 0] }), mou: 1.0, courbe: 8 });
pose({ nom: 'phare gauche', r: 0.005, a: cable({ p: [0.112, 1.655, -0.52], d: [-1, 0, 0] }), b: cable({ p: [0.035, 1.53, -0.49], d: [0, 1, 0] }), mou: 1.0, courbe: 8 });
pose({ nom: 'gyrophare', r: 0.006, a: cable({ p: [0.061, 1.552, 0.18], d: [-1, 0, 0] }), b: cable(CONSOLE.dessus), mou: 1.0, courbe: 9, chute: 0.3, via: [[-0.02, 1.575, 0.18], [-0.08, 1.64, 0.18], [-0.15, 1.65, 0.18]] });
pose({ nom: 'câble J', r: 0.011, a: cable(CONSOLE.gauche), b: cable(PRISE_J), mou: 1.0, marge: 0.009, chute: 0.5, tenus: [[-0.104, 0.866, -0.503], ...ATTACHES.map((q) => q.p)],
  via: [[-0.115, 0.925, -0.36], [-0.125, 0.876, -0.43], [-0.104, 0.866, -0.503], [-0.03, 0.865, -0.53], [0.09, 0.885, -0.522], ...ATTACHES.map((q) => q.p), [0.72, 0.84, -0.6], [1.0, 0.8, -0.655], [1.4, 0.8, -0.655], [1.65, 0.9, -0.67]] });
export default T;
