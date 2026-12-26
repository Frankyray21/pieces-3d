// Faisceau hydraulique de la vue d'ensemble. Le manuel ne donne ni schéma ni boyaux : les organes sont ceux qu'il dessine (console
// de tuyauterie percée de la table coulissante, page 14 et couverture ; collier de boyaux 18, page 16 ; orifices des moteurs et
// vérins), les trajets sont supposés. Tout part de la console, qui avance avec la table ; les boucles gardent le mou de la course.
// Trajets calculés hors ligne par trajets-calcul.mjs.
import { S, THREE, V, fus } from './outils.js';
import { prise, raccord, gaine } from '../_commun/raccords.js';
import { TRAJETS } from './trajets.js';

const Zc = 0.4, EP = 0.008; // console : plan et épaisseur (tables.js)
/** Trou de la console : petits trous (colonne, rangée), grands trous (rangée seule). */
const petit = (c, l) => [1.765 + c * 0.027, 1.12 + l * 0.05], grand = (l) => [1.69, 1.13 + l * 0.05];
const LONG = (r) => EP / 2 + 1.7 * r;
/** Union passe-cloison : bout mâle dehors (+Z) ; écrous et rondelle des deux côtés. dedans : la prise sort sous le capot. */
const union = ([x, y], r, dedans = false) => ({ ...prise([x, y, Zc + (dedans ? -1 : 1) * LONG(r)], [0, 0, dedans ? -1 : 1]), male: true });

/** Mât couché (ensemble.js) : repère du mât → repère de la machine. */
const duMat = ([x, y, z]) => [3.15 - y, 1.89 + x, z - 0.25];
const YT = 0.91, ZT = 0.45; // tête sur le mât
const mT = new THREE.Matrix4().makeTranslation(-0.25, 0.3612 + 0.136, 0).multiply(new THREE.Matrix4().makeRotationX(0.1));
/** Orifice du moteur de rotation 20 (plateau incliné de 0,1 rad). */
const moteur = (s) => { const p = V(s * 0.031, 0.032, 0.062).applyMatrix4(mT), d = V(0, 0, 1).transformDirection(mT); return prise(duMat([p.x, p.y + YT, p.z + ZT]), [-d.y, d.x, d.z]); };
const AN = Math.atan2(0.145, 0.76), CA = Math.cos(AN), SA = Math.sin(AN);
/** Bouts mâles du vérin de tilt (déjà posés sur son bloc arrière). */
const tilt = (cote, k) => ({ ...prise([1.47 + 0.065 * CA - 0.077 * SA, 1.01 + 0.065 * SA + 0.077 * CA, cote * 0.53 + k * 0.014], [-SA, CA, 0]), male: true });
const pivot = (cote, x) => prise([2.25 + x, 1.305, cote * 0.235], [0, 1, 0]); // moteurs de la double vis sans fin (page 26)
const avance = (y) => prise(duMat([-0.07, y, 0.045]), [0, 0, 1]);             // bloc du vérin d'avance 3 (couverture)
const treuil = (s) => prise([2.12 + s * 0.026, 1.4775, -0.7103], [0, 0, -1]); // moteur du treuil (page 24)

const P12 = 0.011, P34 = 0.015, P38 = 0.009, P14 = 0.007;
const C18 = [2.73, 1.89, -0.455]; // collier de boyaux 18
const COL = (y, z) => [-0.026, 0, 0.026].map((x) => [C18[0] + x, C18[1] + y, C18[2] + z]);
export const BOYAUX = [
  { id: 'rotation-a', r: P34, a: moteur(1), b: union(grand(4), P34), va: [-0.7, -0.5, 0.5], vb: [-0.7, -0.6, 0.3], o: { via: [[1.52, 1.52, 0.5], [1.4, 1.27, 0.53], [1.5, 1.2, 0.56]] } },
  { id: 'rotation-b', r: P34, a: moteur(-1), b: union(grand(2), P34), va: [-0.7, -0.6, 0.5], vb: [-0.7, -0.6, 0.3], o: { via: [[1.5, 1.44, 0.48], [1.32, 1.18, 0.6], [1.5, 1.13, 0.54]] } },
  { id: 'avance-a', r: P12, a: avance(1.262), b: union(petit(0, 4), P12), vb: [0, 1, 0], o: { via: [[1.9, 1.86, 0.08], [1.84, 1.83, 0.34], [1.76, 1.56, 0.5]], mou: 1.0 } },
  { id: 'avance-b', r: P12, a: avance(1.308), b: union(petit(2, 4), P12), vb: [0.2, 1, 0], o: { via: [[1.86, 1.89, 0.08], [1.9, 1.86, 0.4], [1.86, 1.56, 0.53]], mou: 1.0 } },
  { id: 'mandrin', r: P38, a: prise([2.44, 2.0305, 0.2], [0, 1, 0]), b: union(petit(1, 3), P38), va: [0, 0, 1], vb: [1, 0.3, 0], o: { via: [[2.46, 1.95, 0.41], [2.42, 1.6, 0.43], [2.2, 1.36, 0.46]] } },
  { id: 'serre-tiges', r: P38, a: { ...prise([3.0165, 2.052, 0.2], [-1, 0, 0]), male: true }, b: union(petit(3, 3), P38), va: [0, 0, 1], vb: [1, 0, 0], o: { via: [[2.99, 1.95, 0.42], [2.88, 1.6, 0.44], [2.4, 1.36, 0.45]] } },
  { id: 'pivot-1', r: P14, a: pivot(1, 0.28), b: union(petit(3, 1), P14), va: [0.2, 0, 1], vb: [1, 0, 0], o: { via: [[2.52, 1.32, 0.4], [2.3, 1.25, 0.44]] } },
  { id: 'pivot-serie', r: P14, a: pivot(1, 0.24), b: pivot(-1, 0.24), va: [0, 0, -1], vb: [0, 0, 1], o: { mou: 1.02 } },
  { id: 'pivot-2', r: P14, a: pivot(-1, 0.28), b: union(petit(0, 2), P14), va: [1, 0, 0], vb: [1, 0, 0], o: { via: [[2.68, 1.3, -0.12], [2.68, 1.29, 0.2], [2.5, 1.3, 0.42], [2.2, 1.25, 0.46]] } },
  { id: 'treuil-a', r: P12, a: treuil(1), b: union(petit(2, 2), P12), va: [0.4, -1, 0], vb: [1, 0, 0], o: { via: [[2.32, 1.3, -0.74], [2.52, 1.5, -0.68], ...COL(0.014, 0), [2.87, 1.87, -0.47], [2.94, 1.74, -0.45], [2.88, 1.52, -0.25], [2.7, 1.36, 0.25], [2.4, 1.31, 0.47]], mou: 1.0, colliers: COL(0.014, 0) } },
  { id: 'treuil-b', r: P12, a: treuil(-1), b: union(petit(1, 1), P12), va: [0.3, -1, 0], vb: [1, -0.1, 0], o: { via: [[2.27, 1.24, -0.75], [2.5, 1.42, -0.72], ...COL(-0.014, -0.008), [2.86, 1.84, -0.49], [2.93, 1.7, -0.47], [2.88, 1.48, -0.25], [2.72, 1.33, 0.27], [2.4, 1.27, 0.48]], mou: 1.0, colliers: COL(-0.014, -0.008) } },
  { id: 'tilt-gauche-a', r: P38, a: tilt(1, -1), va: [1, 0.8, 0], b: union(petit(0, 0), P38), vb: [-0.7, 0.7, 0.2], o: { via: [[1.62, 1.26, 0.52]], mou: 1.0 } },
  { id: 'tilt-gauche-b', r: P38, a: tilt(1, 1), va: [1, 0.8, 0.2], b: union(petit(2, 0), P38), vb: [-0.6, 0.7, 0.2], o: { via: [[1.66, 1.28, 0.55]], mou: 1.0 } },
  { id: 'tilt-droit-a', r: P38, a: tilt(-1, 1), va: [0.2, 0, 1], b: union(petit(3, 0), P38, true), vb: [0, 0.2, -1], o: { via: [[1.56, 1.24, -0.4], [1.72, 1.15, 0]] , sous: true } },
  { id: 'tilt-droit-b', r: P38, a: tilt(-1, -1), va: [-0.6, 0, 1], b: union(petit(3, 4), P38, true), vb: [0, 0.2, -1], o: { via: [[1.5, 1.3, -0.4], [1.6, 1.2, 0]], sous: true } },
];
/** Volumes que les boyaux contournent pendant le calcul : [x0, x1, y0, y1, z0, z1]. */
export const BOITES = [
  [0.97, 1.935, 1.044, 1.41, -0.33, 0.42], [1.95, 2.58, 1.0, 1.2, -0.3, 0.3], [2.1, 2.44, 1.15, 1.2, 0.3, 0.548], [2.18, 2.475, 0.95, 1.235, 0.512, 0.548], [2.1, 2.475, 1.15, 1.235, -0.548, -0.3],
  [1.99, 2.6, 1.2, 1.32, 0.17, 0.295], [1.99, 2.6, 1.2, 1.32, -0.295, -0.17], [2.03, 2.47, 1.2, 1.352, -0.2, 0.2], [1.88, 2.62, 1.383, 1.417, -0.385, 0.365], [2.53, 2.58, 1.41, 1.65, -0.385, 0.0],
  [1.6, 1.95, 0.97, 1.15, 0.478, 0.582], [1.95, 2.3, 1.06, 1.205, 0.478, 0.582], [1.09, 1.445, 0.93, 1.062, 0.42, 0.585], [1.445, 1.51, 0.96, 1.06, 0.48, 0.58],
  [1.65, 1.9, 1.56, 1.755, 0.06, 0.3], [1.9, 2.15, 1.53, 1.77, 0.08, 0.34], [1.565, 2.78, 1.675, 1.782, -0.458, -0.36], [2.145, 2.335, 1.52, 2.062, -0.06, 0.39], [2.335, 2.67, 1.745, 2.035, 0.05, 0.35], [2.76, 3.105, 1.745, 2.035, 0.05, 0.35], [2.34, 2.56, 1.52, 1.61, 0.27, 0.36],
  [0.6, 3.2, 1.665, 2.12, -0.36, -0.14], [1.95, 2.56, 1.64, 2.14, -0.14, -0.04], [1.48, 2.86, 1.635, 2.145, -0.392, -0.36], [2.06, 2.18, 1.42, 1.64, -0.712, -0.59], [1.88, 2.3, 1.63, 2.3, -0.87, -0.42],
];
const CIRC = { rotation: ['rotation', 'Moteur de rotation 20'], avance: ['avance', "Vérin d'avance 3"], mandrin: ['serrage', 'Mandrin 44'], serre: ['serrage', 'Serre-tiges 5'], pivot: ['pivotement', 'Double vis sans fin 2'], treuil: ['treuil', 'Moteur du treuil 10'], tilt: ['basculement', 'Vérins de tilt 3 et 4'] };

const opt = (q, vers) => ({ vers, adapt: !q.male });
/** Raccords des deux bouts d'un boyau. */
export const bouts = (b) => [raccord(b.a, b.r, opt(b.a, b.va)), raccord(b.b, b.r, opt(b.b, b.vb))];

/** Corps d'une union dans la console, écrous serrés de part et d'autre ; capuchon au bout qui ne porte pas de boyau visible. */
function corps(b) {
  const { p, d } = b.b, r = b.r, c = V(p.x, p.y, Zc), o = [S.cyl(0.84 * r, 2 * LONG(r) + 1.2 * r, 'zinc', { axis: 'z', seg: 14, pos: c.toArray() })];
  for (const s of [-1, 1]) o.push(S.cyl(Math.max(0.0125, 1.4 * r), 0.0018, 'zinc', { axis: 'z', seg: 18, pos: [c.x, c.y, Zc + s * (EP / 2 + 0.0009)] }), S.nut(2.4 * r, 0.8 * r, 'zinc', { axis: 'z', pos: [c.x, c.y, Zc + s * (EP / 2 + 0.0018 + 0.4 * r)] }));
  o.push(S.nut(2.4 * r, 1.5 * r, 'darkSteel', { axis: 'z', pos: [c.x, c.y, Zc - d.z * (LONG(r) + 0.6 * r)] }));
  return o;
}
export function faisceau() {
  const g = new THREE.Group(), fer = [];
  for (const b of BOYAUX) {
    const [u, v] = bouts(b), pts = TRAJETS[b.id];
    if (pts) { const m = gaine(pts.map((p) => V(...p)), b.r), [c, n] = CIRC[b.id.split('-')[0]]; Object.assign(m.userData, { circuit: c, circuitLabel: n, circuitFrom: 'Console de tuyauterie de la table coulissante', circuitTo: n }); g.add(m); }
    fer.push(u.objet, v.objet); if (Math.abs(b.b.p.z - Zc) < 0.05) fer.push(corps(b));
  }
  g.add(fus(fer));
  return g;
}
