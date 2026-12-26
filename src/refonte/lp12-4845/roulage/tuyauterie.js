// Groupe hydraulique (P081) et tuyauterie 628-2443 (P117) : boucle fermée de translation, huile de charge, commandes de
// cylindrée et de frein, retours. Le plan de pose 628-2443 manque au manuel : chaque liaison suit le schéma 628-2441 et le
// code des numéros de pièce (diamètre et longueur). Les organes intermédiaires sont placés d'après les boîtes communes.
import * as THREE from 'three';
import { G, T, P, C, tx, ty, tz, conge, fondre, prise, prisePosee, texte, imprime, pose, sous, existe, V, PI, rad, deplacer, dosPapier } from '../commun.js';
import { poseFlanc } from '../chassis/arriere.js';
import { MOTEUR, P145, P137, P117 as Q, POSE_P145 } from './prises.js';
import { S, R, droit, coude, te, bouchon, bride, visSeule, rondelle, boyau, bossage, tour, allege } from './pieces.js';
import { coupleur, unitePortative } from './accessoires.js';

const poseM = (o, M) => { M.decompose(o.position, o.quaternion, o.scale); return o; };
const p3 = (q, k = 0) => V(q.p).addScaledVector(q.d, k).toArray();
const vers = (x, y, z) => [x, y, z];
// Pose des quatre moteurs : [essieu, côté].
const AV = 2.592, AR = -1.62;
const MOTEURS = { avG: pose([AV, 0.56, -0.65], [0, PI, 0]), avD: pose([AV, 0.56, 0.65]), arG: pose([AR, 0.56, -0.65], [0, PI, 0]), arD: pose([AR, 0.56, 0.65]) };
const mo = (cle, k) => prisePosee(MOTEUR[k], MOTEURS[cle]);
const TANK = POSE_P145, ta = (k) => prisePosee(P145[k], TANK);
const FILTRE = pose([-0.795, 1.735, -0.66], [0, PI / 2, 0]), fi = (k) => prisePosee(P137[k], FILTRE);
const q = (p, d) => prise(p, d);

// ---------------------------------------------------------------- organes (repères 5 à 10, 13) et leurs orifices
// Bloc de translation A (7), vannes antipatinage (5), vanne de balayage (6), bloc B (8), posés en travers du pont.
const X0 = -0.72, X1 = -0.58, YB = 1.012, YH = 1.11, YM = 1.061;
const O = {
  a_in: q([X1, YM, -0.305], [1, 0, 0]), a_tow: q([-0.65, YH, -0.305], [0, 1, 0]), a_b1: q([-0.65, YH, -0.235], [0, 1, 0]),
  f1: q([X1, YM, -0.142], [1, 0, 0]), f2: q([X1, YM, -0.087], [1, 0, 0]), r1: q([X0, YM, -0.142], [-1, 0, 0]), r2: q([X0, YM, -0.087], [-1, 0, 0]),
  g1: q([-0.612, YH, -0.135], [0, 1, 0]), g2: q([-0.688, YH, -0.135], [0, 1, 0]), t1: q([-0.612, YH, -0.08], [0, 1, 0]), t2: q([-0.688, YH, -0.08], [0, 1, 0]),
  flT: q([-0.65, 1.1, 0.005], [0, 1, 0]),
  b_f1: q([X1, YM, 0.085], [1, 0, 0]), b_f2: q([X1, YM, 0.155], [1, 0, 0]), b_r1: q([X0, YM, 0.085], [-1, 0, 0]), b_r2: q([X0, YM, 0.155], [-1, 0, 0]),
  b_in: q([X1, YM, 0.305], [1, 0, 0]), b_tow: q([-0.65, YH, 0.305], [0, 1, 0]), b_b1: q([-0.65, YH, 0.225], [0, 1, 0]), b_b2: q([-0.65, YH, 0.12], [0, 1, 0]),
  // Bloc d'électrovannes (9) : rangées de quatre orifices face au cadre.
  ...Object.fromEntries(['T1', 'T2', 'T3', 'T4'].map((k, i) => [k, q([-0.725 + i * 0.045, 1.252, -0.86], [0, 0, 1])])),
  ...Object.fromEntries(['MSa', 'MSb', 'PBa', 'PBb'].map((k, i) => [k, q([-0.725 + i * 0.045, 1.292, -0.86], [0, 0, 1])])),
  ...Object.fromEntries(['GA', 'MS1', 'PB1', 'PP'].map((k, i) => [k, q([-0.725 + i * 0.045, 1.335, -0.86], [0, 0, 1])])),
  // Bloc de remorquage (13), bloc de renvoi (10).
  wA: q([-0.275, 1.38, -0.888], [0, 1, 0]), wB: q([-0.292, 1.335, -0.83], [0, 0, 1]), wT: q([-0.365, 1.255, -0.83], [0, 0, 1]), wD1: q([-0.312, 1.255, -0.83], [0, 0, 1]), wD2: q([-0.265, 1.255, -0.83], [0, 0, 1]),
  wH: q([-0.38, 1.305, -0.83], [0, 0, 1]), wP: q([-0.37, 1.38, -0.865], [0, 1, 0]), wD3: q([-0.37, 1.38, -0.928], [0, 1, 0]), wD4: q([-0.24, 1.335, -0.9], [1, 0, 0]), wG1: q([-0.322, 1.38, -0.862], [0, 1, 0]), wG2: q([-0.24, 1.275, -0.9], [1, 0, 0]), wB1: q([-0.27, 1.27, -0.95], [0, 0, -1]),
  n_in: q([-0.51, 1.284, -0.85], [0, 0, 1]), n_out: q([-0.455, 1.335, -0.9], [0, 1, 0]),
};
const lum = (k, r, m = 'steel') => { const o = fondre(T(S.ring(1.4 * r, 0.86 * r, 0.0012, m, { seg: 18 }), [0, 0.0002, 0]), T(S.cyl(0.87 * r, 0.001, 'black', { seg: 16 }), [0, 0.0001, 0])); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), O[k].d); o.position.copy(O[k].p); return o; };
const bloc = (x0, x1, y0, y1, z0, z1, m, r = 0.004) => T(S.box(x1 - x0, y1 - y0, z1 - z0, m, { r }), [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]);
/** Électrovanne à cartouche : six-pans, tube, bobine et connecteur. */
const cartouche = (h = 0.06) => fondre(T(S.nut(0.026, 0.012, 'zinc'), [0, 0.006, 0]), T(S.box(0.036, h * 0.62, 0.036, 'black', { r: 0.006 }), [0, 0.014 + h * 0.31, 0]), T(S.cyl(0.008, h, 'zinc', { seg: 14 }), [0, 0.012 + h / 2, 0]), T(S.nut(0.016, 0.007, 'zinc'), [0, 0.017 + h * 0.66, 0]), T(S.box(0.022, 0.022, 0.02, 'darkSteel', { r: 0.003 }), [0, 0.014 + h * 0.3, -0.026]));

function organes(api) {
  const al = 'castAlu', N = C.noir, L = (o, d) => [o, d];
  // 4 : support des vannes et du filtre (plaque sur le pont, tablette au-dessus du réservoir, potence du filtre).
  api.part('4', fondre(
    ty(conge([[-0.74, -0.37], [-0.56, -0.37], [-0.56, 0.37], [-0.74, 0.37]], 0.012, 3), 0.012, C.rouge, { y: 1.006 }), S.boltSet([[-0.727, 1.012, -0.36], [-0.573, 1.012, -0.36], [-0.727, 1.012, 0.36], [-0.573, 1.012, 0.36]].map(([x, y, z]) => [x, y, z]), 0.0095, 0.02, 'zinc'),
    // Tablette au-dessus des batteries : jambe arrière sur le caisson, patte avant boulonnée sur le haut du flanc.
    ty(conge([[-0.87, -0.965], [-0.225, -0.965], [-0.225, -0.822], [-0.335, -0.822, 0], [-0.335, -0.452], [-0.405, -0.452], [-0.405, -0.822, 0], [-0.87, -0.822]].map(([x, z, k]) => [x, z, k ?? 0.012]), 0, 3), 0.01, C.rouge, { y: 1.226 }), S.boltSet([[-0.37, 1.231, -0.468]], 0.0127, 0.02, 'zinc'), tx([[-0.966, 1.222], [-0.7, 1.222], [-0.7, 1.027], [-0.8, 1.027], [-0.86, 1.1]], 0.008, C.rouge, { x: -0.85 }),
    // Potence du filtre, boulonnée au capot (photo du compartiment) : tôle pliée et joue inclinée.
    ty(conge([[-0.95, -0.74], [-0.72, -0.74], [-0.72, -0.58], [-0.95, -0.58]], 0.02, 4), 0.01, C.rouge, { y: 1.742 }), tz([[-0.95, 1.74], [-0.73, 1.74], [-0.86, 1.64], [-0.95, 1.57]], 0.008, C.rouge, { z: -0.578 }), tx(conge([[-0.7, 1.52], [-0.578, 1.52], [-0.578, 1.745], [-0.74, 1.745]], 0.01, 2), 0.01, C.rouge, { x: -0.948 }),
    S.boltSet([[-0.034, -0.034], [0.034, -0.034], [-0.034, 0.034], [0.034, 0.034]].map(([x, z]) => [-0.795 + x, 1.747, -0.66 + z]), 0.0095, 0.02, 'zinc'),
  ), [0, -0.14, 0]);
  api.part('7', fondre(bloc(X0, X1, YB, YH, -0.36, -0.175, 'darkSteel'), lum('a_in', R[20]), lum('a_tow', R[20]), S.boltSet([[-0.71, YH, -0.35], [-0.59, YH, -0.35], [-0.71, YH, -0.185], [-0.59, YH, -0.185]], 0.0079, 0.02, 'zinc')), [0, 0.1, -0.16]);
  api.part('5', fondre(bloc(X0, X1, YB, YH, -0.174, -0.05, al), ...['f1', 'f2', 'r1', 'r2'].map((k) => lum(k, R[12])), T(cartouche(0.045), [-0.65, YH, -0.112])), [0, 0.2, -0.08]);
  api.part('6', fondre(bloc(X0, X1, YB, 1.1, -0.049, 0.049, N), T(cartouche(0.03), [-0.612, 1.1, 0.005]), T(S.nut(0.022, 0.01, 'zinc', { axis: 'x' }), [X0 - 0.004, 1.06, 0]), T(S.nut(0.022, 0.01, 'zinc', { axis: 'x' }), [X1 + 0.004, 1.06, 0])), [0, 0.3, 0]);
  api.part('8', fondre(bloc(X0, X1, YB, YH, 0.05, 0.36, 'darkSteel'), ...['b_in', 'b_tow'].map((k) => lum(k, R[20])), ...['b_f1', 'b_f2', 'b_r1', 'b_r2'].map((k) => lum(k, R[12])), S.boltSet([[-0.71, YH, 0.35], [-0.59, YH, 0.35], [-0.71, YH, 0.06], [-0.59, YH, 0.06]], 0.0079, 0.02, 'zinc')), [0, 0.1, 0.16]);
  api.part('9', fondre(bloc(-0.752, -0.562, 1.231, 1.36, -0.95, -0.86, al), ...[-0.725, -0.68, -0.635, -0.59].map((x) => T(cartouche(0.055), [x, 1.36, -0.905]))), [0, 0.18, -0.1]);
  api.part('13', fondre(bloc(-0.395, -0.24, 1.231, 1.38, -0.95, -0.83, al), lum('wA', R[20]), lum('wB', R[20]), T(cartouche(0.04), [-0.33, 1.38, -0.935]).rotateY(PI)), [0.12, 0.18, -0.1]);
  api.part('10', fondre(bloc(-0.548, -0.41, 1.231, 1.335, -0.95, -0.85, 'darkSteel'), lum('n_in', R[20]), lum('n_out', R[20])), [0.1, 0.2, 0]);
  api.part('83', fondre(tz(conge([[-0.87, 1.231], [-0.775, 1.231], [-0.775, 1.56], [-0.87, 1.56]], 0.012, 3), 0.006, C.rouge, { z: -0.955, trous: PLAQUE.map(([x, y]) => [x, y, 0.0115]) }), ty([[-0.87, -0.958], [-0.775, -0.958], [-0.775, -0.905], [-0.87, -0.905]], 0.006, C.rouge, { y: 1.234 }), P(etiquette(), [-0.8225, 1.545, -0.9585], [0, PI, 0])), [0, 0.08, -0.22]);
}
// Traversées de la plaque de raccords : [x, y, sens]. Coupleurs dehors (-Z), boyaux dedans (+Z).
const PLAQUE = [[-0.85, 1.275], [-0.8, 1.275], [-0.85, 1.32], [-0.8, 1.32], [-0.85, 1.365], [-0.8, 1.365], [-0.825, 1.415], [-0.85, 1.455], [-0.8, 1.455]];
const pl = (i, s) => q([PLAQUE[i][0], PLAQUE[i][1], -0.955 + s * 0.003], [0, 0, s]);
const etiquette = () => imprime('huile-hydraulique', 0.08, 0.022, (g, w, h) => { g.fillStyle = '#17181a'; g.font = `700 ${h * 0.4}px Arial`; g.textAlign = 'center'; g.fillText('HYDRAULIC FILL', w / 2, h * 0.64); }, { fond: '#e9e2c0' });

/** Pompe hydrostatique 1012935 : corps fondu, bride SAE C au moteur, couvercle d'orifices, commande de cylindrée. */
function pompe() {
  const N = C.noir, c = (x) => [x, 1.38, 0];
  const lumQ = (k, r, h) => { const o = bossage({ p: V(Q[k].p).addScaledVector(Q[k].d, 0), d: Q[k].d }, r, h, N); return o; };
  const lumPan = () => bossage(Q2.pan, R[12], 0.05, N);
  return fondre(
    T(tour([[0, 0], [0.0635, 0], [0.0635, 0.012], [0.09, 0.012], [0.09, 0.03], [0.074, 0.034], [0.072, 0.05], [0.076, 0.09], [0.08, 0.16], [0.079, 0.2], [0, 0.2]], N, { axis: 'x', seg: 44 }), c(-1.052)),
    ...[45, 135, 225, 315].map((a) => T(S.box(0.018, 0.034, 0.034, N, { r: 0.006 }), [-1.031, 1.38 + 0.079 * Math.sin(rad(a)), 0.079 * Math.cos(rad(a))], [rad(45), 0, 0])),
    // Couvercle arrière : bloc des orifices A et B, entraînement de la pompe de direction (quatre vis repère 14).
    bloc(-0.868, -0.742, 1.293, 1.467, -0.098, 0.098, N, 0.012), T(S.ring(0.1, 0.05, 0.02, N, { axis: 'x', seg: 40 }), [-0.732, 1.38, 0]),
    ...['A', 'B'].flatMap((k) => [T(S.box(0.095, 0.062, 0.03, N, { r: 0.006 }), p3(Q[k], -0.015)), lumQ(k, R[20] * 0.72, 0.01)]),
    lumPan(), ...['S', 'L1', 'L2', 'D', 'E', 'G', 'M1', 'M2', 'M3'].map((k) => lumQ(k, { S: R[20], L1: R[16], L2: R[12], D: R[12], E: R[12], G: R[10] }[k] || R[6], 0.04)),
    // Commande de cylindrée : cylindre transversal, deux bobines, capteur.
    bloc(-1.005, -0.885, 1.436, 1.466, -0.06, 0.05, N, 0.006),
    T(S.cyl(0.028, 0.11, N, { axis: 'x', seg: 24 }), [-0.985, 1.385, 0.088]), ...[-1, 1].map((s) => T(S.nut(0.042, 0.01, 'zinc', { axis: 'x' }), [-0.985 + s * 0.058, 1.385, 0.088])),
    ...[-1.01, -0.965].map((x) => T(S.cyl(0.016, 0.05, 'black', { axis: 'z', seg: 18 }), [x, 1.385, 0.135])),
    P(texte('BTI 1012935', 0.07, 0.022, { fond: '#c8c9c6' }), [-0.96, 1.38, -0.0795], [0, PI, 0]),
  );
}

/** Obstacles des boyaux : tôle du réservoir, pont du cadre arrière, tablette, blocs, corps de pompe. */
const OBST = [[-1.15, -0.35, 0.78, 1.182, -0.445, -0.412], [-0.33, 0.02, 0.985, 1.002, -0.42, 0.42], [-0.58, -0.33, 0.985, 1.002, 0.25, 0.42], [-0.58, -0.33, 0.985, 1.002, -0.42, -0.25], [-1.95, -0.71, 0.985, 1.002, 0.275, 0.42], [-1.95, -0.71, 0.985, 1.002, -0.42, -0.275],
  [-0.87, -0.29, 1.215, 1.236, -0.97, -0.82], [-0.752, -0.562, 1.22, 1.44, -0.955, -0.862], [-0.455, -0.3, 1.22, 1.385, -0.955, -0.832], [-0.485, -0.355, 1.03, 1.116, -0.68, -0.56], [X0, X1, 1.0, 1.112, -0.362, 0.362], [-1.05, -0.742, 1.3, 1.462, -0.09, 0.09], [-0.8, -0.44, 1.262, 1.53, -0.095, 0.095], [-0.625, -0.497, 1.03, 1.275, -0.726, -0.598], [-0.862, -0.728, 1.33, 1.6, -0.728, -0.592]];
// ---------------------------------------------------------------- pose des lignes
const P117 = (api, o = {}) => allege(!!o.machine, () => tuyauterie(api, o));
function tuyauterie(api, o) {
  const m = !!o.machine, f = (r, x, e) => api.part(r, x.objet || x, e || [0, 0.12, 0]);
  const pose1 = (r, x, e) => { f(r, x, e); return x.prise; };
  const B = (r, A, D, no, opt = {}, circuit) => api.part(String(r), boyau(A, D, R[no], { ...(circuit ? { circuit } : {}), ref: `P117/${r}`, ...opt, boites: [...OBST, ...(opt.boites || [])] }), [0, 0.25, 0]);
  const HP = ['boucle', 'Boucle fermée de translation'], CH = ['charge', 'Huile de charge'], PI1 = ['pilotage', 'Cylindrée et freins'], RE = ['retour', 'Retours et carters'], RM = ['remorquage', 'Remorquage et remplissage'];

  api.part('1', pompe(), [-0.2, 0.2, 0]);
  // Dans la machine entière, les moteurs sont dessinés par les essieux (P181, P183).
  if (!m) {
    for (const k of ['arG', 'arD']) api.part('2', poseM(sous(api, 'P123', undefined, null, { leger: true }), MOTEURS[k]), [0, 0, k === 'arG' ? -0.3 : 0.3]);
    for (const k of ['avG', 'avD']) api.part('3', poseM(sous(api, 'P133', undefined, null, { leger: true }), MOTEURS[k]), [0, 0, k === 'avG' ? -0.3 : 0.3]);
  }
  organes(api);
  // Vue seule : le réservoir (P145) et le collecteur du refroidisseur (radiateur, groupe « moteur ») montrent où vont les lignes.
  if (!m && !o.groupe) api.add(poseM(sous(api, 'P145'), TANK));
  // Orifices taraudés du refroidisseur d'huile, avec leur bout mâle ; vue seule : l'étage du milieu des deux collecteurs.
  api.add(fondre(...[Q.refroidisseurEntree, Q.refroidisseurSortie].flatMap((k) => [
    P(tour([[0, 0], [0.027, 0], [0.027, 0.013], [0.025, 0.015], [0, 0.015]], C.noir, { axis: 'x', seg: 24 }), [-2.171, k.p.y, k.p.z]),
    P(tour([[0, 0], [0.84 * R[16], 0], [0.84 * R[16], 0.008], [0.76 * R[16], 0.009], [0.76 * R[16], 0.016], [0, 0.016]], 'zinc', { axis: 'x', seg: 18 }), [-2.156, k.p.y, k.p.z]),
    ...(m ? [] : [bloc(-2.24, -2.17, 1.43, 1.695, k.p.z - (k.p.z > 0 ? 0.046 : 0.038), k.p.z + (k.p.z > 0 ? 0.038 : 0.046), C.noir, 0.01)]),
  ])));
  api.part('11', T(G(sous(api, 'P137', undefined, null, { machine: m })), [-0.795, 1.735, -0.66], [0, PI / 2, 0]), [0, 0.2, 0]);
  api.part('12', T(S.ring(0.035, 0.0325, 0.006, 'steel'), [-0.795, 1.342, -0.66]), [0, -0.1, 0]);
  for (const [y, z] of [[1.3225, -0.0575], [1.4375, -0.0575], [1.3225, 0.0575], [1.4375, 0.0575]]) {
    api.part('15', rondelle([-0.722, y, z], [1, 0, 0], 0.01905, 0.003), [0.1, 0, 0]);
    api.part('14', visSeule([-0.719, y, z], [1, 0, 0], 0.01905, 0.044), [0.16, 0, 0]);
  }
  const dep = [0.26, 0, 0];
  api.part('16', T(G(unitePortative({ plaque: prise([PLAQUE[5][0] - 0.26, PLAQUE[5][1], -1.012], [0, 0, 1]) })), dep), [0, 0.2, -0.2]);
  api.part('17', T(S.torus(0.0465, 0.0028, C.grisFonce), [-1.38, 1.612, -0.897]), [0, 0.3, -0.2]);
  api.part('111', T(G(sous(api, 'P139', undefined, null, { sansUnite: true, machine: m })), dep), [0, -0.1, -0.2]);
  api.part('113', T(G(sous(api, 'P141', undefined, null, { machine: m })), dep), [0, 0, -0.25]);

  // ---- brides SAE : douze 3/4 po (huit aux moteurs, vis repères 42 et rondelles 34 ; quatre au bloc 8), dix 1 1/4 po.
  const b12 = (x, u, vis) => { const b = bride(x, u, 12, { vis: !!vis }); f('20', b); if (!vis) for (const p of b.positions) { api.part('34', rondelle(p, x.d, 0.01, 0.0022), [0, 0.16, 0]); api.part('42', visSeule(V(p).addScaledVector(x.d, 0.0022), x.d, 0.01, 0.04), [0, 0.22, 0]); } return b.prise; };
  const M = {}; for (const c of Object.keys(MOTEURS)) for (const k of ['R', 'L']) M[c + k] = b12(mo(c, k), [0, 0, 1]);
  const b8 = (k) => b12(O[k], [0, 1, 0], true);
  const BF1 = b8('b_f1'), BF2 = b8('b_f2'), BR1 = b8('b_r1'), BR2 = b8('b_r2');
  const b20 = (x, u) => { const b = bride(x, u, 20); f('22', b); return b.prise; };
  const pA = b20(Q.A, [1, 0, 0]), pB = b20(Q.B, [1, 0, 0]), aIn = b20(O.a_in, [0, 1, 0]), bIn = b20(O.b_in, [0, 1, 0]), aT = b20(O.a_tow, [1, 0, 0]), bT = b20(O.b_tow, [1, 0, 0]);
  const nI = b20(O.n_in, [0, 1, 0]), nO = b20(O.n_out, [0, 0, 1]), wA = b20(O.wA, [0, 0, 1]), wB = b20(O.wB, [0, 1, 0]);
  // Deux vis de la plaque de raccords.
  for (const x of [-0.855, -0.79]) { api.part('34', rondelle([x, 1.237, -0.925], [0, 1, 0], 0.01), [0, 0.1, -0.2]); api.part('42', visSeule([x, 1.239, -0.925], [0, 1, 0], 0.01, 0.04), [0, 0.14, -0.2]); }

  // ---- boucle fermée, 1 1/4 po
  const mx = [1, 0, 0];
  B(50, pA, aIn, 20, { versA: mx, via: [[-0.4, 1.38, -0.215], [-0.24, 1.22, -0.25], [-0.36, 1.08, -0.3]], mou: 1.02 }, [...HP, 'Pompe, orifice A', 'Bloc A et vannes antipatinage']);
  B(51, pB, bIn, 20, { versA: mx, via: [[-0.4, 1.38, 0.215], [-0.24, 1.22, 0.25], [-0.36, 1.08, 0.3]], mou: 1.02 }, [...HP, 'Pompe, orifice B', 'Bloc B']);
  B(101, aT, nI, 20, { via: [[-0.6, 1.4, -0.4], [-0.46, 1.4, -0.53]], mou: 1.03 }, [...RM, 'Bloc A', 'Bloc de renvoi']);
  B(52, nO, wA, 20, { via: [[-0.03, 1.12, -0.68], [0.02, 1.2, -0.77], [-0.03, 1.29, -0.86]], mou: 1.03 }, [...RM, 'Bloc de renvoi', 'Bloc de remorquage, A']);
  B(102, bT, wB, 20, { versA: mx, via: [[-0.42, 1.24, 0.24], [-0.345, 1.24, 0.06], [-0.34, 1.26, -0.3], [-0.345, 1.32, -0.55]], mou: 1.01 }, [...RM, 'Bloc B', 'Bloc de remorquage, B']);
  // Aspiration : crépine du réservoir à la pompe.
  const s26 = pose1('26', droit(Q.S, R[20])), s43 = pose1('43', droit(ta('aspiration'), R[20], R[32]));
  B(55, s43, s26, 20, { via: [[-0.92, 0.485, -0.16], [-0.915, 0.58, -0.06], [-0.905, 0.75, -0.015], [-0.9, 0.95, 0.0]], mou: 1.0 }, ['aspiration', 'Aspiration', 'Réservoir, crépine', 'Pompe, orifice S']);

  // ---- moteurs de roue, 3/4 po : 609 du côté des vannes antipatinage (A), 611 du côté du bloc B
  const k85 = (k) => pose1('85', droit(O[k], R[12]));
  const F1 = k85('f1'), F2 = k85('f2'), R1 = k85('r1'), R2 = k85('r2');
  // Traversée de l'articulation : quatre boyaux de travail côte à côte, sous le capteur de direction, avec du mou.
  // Rangs dans les fenêtres (calcul des tracés) : quatre boyaux en haut, trois dessous, posés sur la barre en « U » de la
  // platine (P003, repère 15) et sur les barres rondes des deux traverses (repère 14), avec le mou du braquage entre les deux cadres.
  const passages = (z, rang) => { const y = rang ? 0.633 : 0.688, t = rang ? 0.572 : 0.612; return [[-0.36, y + 0.03, z], [-0.198, y + 0.01, z], [0.02, y - 0.035, z * 1.15], [0.25, y, z], [0.42, y - 0.01, z], [1.0, t, z * 1.35], [1.35, t - 0.012, z * 1.35], [1.7, t, z * 1.35]]; };
  const art = (z, y) => [[-0.42, 0.98, z * 0.9], [-0.29, 0.76, z], [0, y - 0.01, z], [0.18, y, z]];
  const avant = (z, y) => [[0.55, y - 0.09, z * 1.3], [1.02, 0.475, z * 1.5], [1.7, 0.485, z * 1.5], [2.12, y - 0.08, z]];
  const roue = (cle, x, z, y) => { const s = cle === 'avG' ? -1 : 1; return [[2.33, y, z], [2.45, y + 0.02, z + s * 0.02], [x, 0.72, s * 0.13], [x, 0.8, s * 0.21], [x, 0.875, s * 0.29], [x, 0.885, s * 0.38]]; };
  const av = (r, A, cle, k, z, y, i) => { const D = M[cle + k], x = D.p.x; B(r, A, D, 12, { versB: [0, 0, cle === 'avG' ? 1 : -1], raccordB: { coude: 84 }, passe: passages(z * 0.88, 0), via: [...art(z, y), ...avant(z, y), ...roue(cle, x, z, y)], mou: 1.0, tours: 0 }, [...HP, i, `Moteur avant ${cle === 'avG' ? 'gauche' : 'droit'}, ${k}`]); };
  av(59, F1, 'avG', 'R', -0.085, 0.645, 'Vanne antipatinage avant');
  av(63, F2, 'avD', 'L', 0.029, 0.645, 'Vanne antipatinage avant');
  av(62, BF1, 'avG', 'L', -0.029, 0.645, 'Bloc B');
  av(64, BF2, 'avD', 'R', 0.085, 0.645, 'Bloc B');
  const ar = (r, A, cle, k, z, i) => { const D = M[cle + k], s = cle === 'arG' ? -1 : 1, c = D.p.x > AR ? 1 : -1, x = AR + c * 0.185; B(r, A, D, 12, { versB: [0, 0, -s], raccordB: { coude: 60 }, via: [[-1.0, 1.0, z], [-1.2, 0.99, z], ...(c > 0 ? [[-1.4, 0.95, s * 0.22]] : [[-1.5, 0.97, s * 0.2], [-1.76, 0.95, s * 0.24]]), [x + c * 0.02, 0.87, s * 0.27], [x + c * 0.035, 0.8, s * 0.36]], mou: 1.0, tours: 0 }, [...HP, i, `Moteur arrière ${cle === 'arG' ? 'gauche' : 'droit'}, ${k}`]); };
  ar(71, R1, 'arG', 'R', -0.15, 'Vanne antipatinage arrière'); ar(66, R2, 'arD', 'L', -0.05, 'Vanne antipatinage arrière');
  ar(67, BR1, 'arG', 'L', 0.05, 'Bloc B'); ar(68, BR2, 'arD', 'R', 0.15, 'Bloc B');

  // ---- retours de carter : té entre les deux moteurs de chaque essieu, puis bloc de remorquage
  const dr = {}; for (const c of Object.keys(MOTEURS)) dr[c] = pose1('84', droit(mo(c, 'drain'), R[12]));
  const tAv = te([2.592, 0.66, 0.04], [0, 0, 1], [-1, 0, 0], R[12]), tAr = te([-1.62, 0.655, 0.04], [0, 0, 1], [0.4, 0.92, 0], R[12]);
  f('86', tAv); f('86', tAr);
  B(58, tAv.prises[0], dr.avD, 12, { mou: 1.0 }, [...RE, 'Moteur avant droit', 'Té de carter avant']); B(65, tAv.prises[1], dr.avG, 12, { mou: 1.0 }, [...RE, 'Moteur avant gauche', 'Té de carter avant']);
  B(58, tAr.prises[0], dr.arD, 12, { mou: 1.0 }, [...RE, 'Moteur arrière droit', 'Té de carter arrière']); B(65, tAr.prises[1], dr.arG, 12, { mou: 1.0 }, [...RE, 'Moteur arrière gauche', 'Té de carter arrière']);
  const d84 = (x) => pose1('84', droit(x, R[12]));
  const D1 = d84(O.wD1), D2 = d84(O.wD2);
  const monte = (x, z) => [[x, 1.265, -0.6], [x, 1.25, -0.43], [x, 1.18, -0.28], [x + 0.01, 1.0, z]]; // par-dessus la tôle du réservoir, puis dans l'ouverture du pont
  B(106, D1, tAv.prises[2], 12, { passe: passages(0, 1), via: [...monte(-0.372, -0.18), [-0.3, 0.78, -0.09], [0, 0.71, 0.0], [0.18, 0.705, 0.0], [0.55, 0.62, 0.03], [1.02, 0.47, 0.17], [1.7, 0.48, 0.17], [2.12, 0.62, 0.05], [2.33, 0.665, 0.04]], mou: 1.004, tours: 220 }, [...RE, 'Té de carter avant', 'Bloc de remorquage, D1']);
  B(54, tAr.prises[2], D2, 12, { via: [[-1.49, 0.91, 0.035], [-1.38, 0.985, 0.02], [-1.22, 0.99, 0.0], [-1.0, 0.95, -0.02], [-0.7, 0.93, -0.03], [-0.48, 0.96, -0.12], [-0.36, 1.12, -0.24], [-0.325, 1.25, -0.42], [-0.325, 1.26, -0.6]], mou: 1.0, tours: 0 }, [...RE, 'Té de carter arrière', 'Bloc de remorquage, D2']);

  // ---- carter de la pompe, balayage, refroidisseur, réservoir
  const p31 = pose1('31', droit(Q.L2, R[12], R[12])), fl = d84(O.flT);
  B(77, fl, p31, 12, { versA: [-1, 0, -0.25], via: [[-0.88, 1.15, -0.03], [-0.945, 1.075, -0.055], [-0.995, 1.12, -0.06]], mou: 1.0 }, [...RE, 'Vanne de balayage, T', 'Pompe, orifice L2']);
  // Raccords FF1868T de la liste : coudes à 90° orientables, seuls à tenir sous le capot (77 mm au-dessus de la pompe).
  const l1 = pose1('30', coude(Q.L1, [0, -1, 1], R[16], R[16]));
  B(78, l1, Q.refroidisseurEntree, 16, { versB: [0, -1, 0],  via: [[-1.08, 1.4, 0.22], [-1.13, 1.15, 0.3], [-1.3, 1.0, 0.25], [-1.7, 0.97, -0.05], [-1.93, 0.98, -0.26]], mou: 1.0 }, [...RE, 'Pompe, orifice L1', "Refroidisseur d'huile"]);
  const r46 = pose1('46', droit(ta('R1'), R[16], R[20])), r30 = pose1('30', droit(ta('R2'), R[16], R[20])), rT = pose1('44', droit(O.wT, R[16], R[16]));
  B(56, Q.refroidisseurSortie, r46, 16, { versA: [0, -1, -0.75],  via: [[-1.95, 0.98, -0.35], [-1.7, 0.97, -0.24], [-1.2, 0.96, -0.23], [-0.98, 0.85, -0.22], [-0.82, 0.55, -0.2]], mou: 1.0 }, [...RE, "Refroidisseur d'huile", 'Réservoir']);
  B(108, rT, r30, 16, { via: [[-0.425, 1.27, -0.52], [-0.44, 1.24, -0.36], [-0.5, 1.0, -0.2], [-0.62, 0.7, -0.17], [-0.71, 0.5, -0.24]], mou: 1.0 }, [...RE, 'Bloc de remorquage, T', 'Réservoir']);
  // T des vannes antipatinage : pontage puis retour.
  const t27a = pose1('27', coude(O.t1, [1, 0, 0], R[12])), t27c = pose1('27', droit(ta('R3'), R[12]));
  B(100, t27a, t27c, 12, { via: [[-0.41, 1.12, -0.08], [-0.37, 1.02, -0.09], [-0.42, 0.85, -0.1], [-0.6, 0.65, -0.13], [-0.72, 0.55, -0.2], [-0.755, 0.5, -0.29]], mou: 1.0 }, [...RE, 'Vannes antipatinage, T', 'Réservoir']);

  // ---- charge : pompe D, filtre, pompe E ; dérivation vers les blocs
  const e33 = pose1('33', coude(Q.D, [0, 0, -1], R[12])), e33b = pose1('33', coude(Q.E, [0, 0, -1], R[12])), f24 = pose1('24', coude(fi('sortie'), [0, -1, 0], R[12])), f98 = pose1('98', coude(fi('entree'), [0, -1, 0], R[12]));
  const cap = [[-0.86, -0.73, 1.33, 1.76, -0.725, -0.595]];
  B(53, e33, f24, 12, { via: [[-0.99, 1.71, -0.045], [-0.985, 1.78, -0.12], [-0.95, 1.73, -0.24], [-0.89, 1.54, -0.36], [-0.82, 1.4, -0.46], [-0.8, 1.45, -0.505]], mou: 1.0, tours: 0, boites: cap }, [...CH, 'Pompe, orifice D', 'Filtre de charge']);
  B(57, f98, e33b, 12, { via: [[-0.8, 1.45, -0.8], [-0.9, 1.36, -0.74], [-0.945, 1.36, -0.58], [-0.95, 1.5, -0.36], [-0.945, 1.7, -0.23], [-0.937, 1.77, -0.12], [-0.935, 1.7, -0.045]], mou: 1.0, tours: 0, boites: cap }, [...CH, 'Filtre de charge', 'Pompe, orifice E']);
  const d10 = (x) => pose1('25', droit(x, R[10]));
  const g0 = pose1('25', coude(Q.G, [0.6, 0, -1], R[10])), z82 = pose1('25', droit(O.PP, R[10])), h82 = pose1('25', droit(O.wH, R[10], R[12]));
  const tP = te(V(z82.p).addScaledVector(z82.d, 0.024).toArray(), [0, 1, 0], [0, 0, 1], R[10], true), tH = te(V(h82.p).addScaledVector(h82.d, 0.024).toArray(), [0, 1, 0], [0, 0, 1], R[10], true);
  f('82', piedDuTe(tP, z82)); f('82', piedDuTe(tH, h82));
  B(72, g0, tP.prises[2], 10, { via: [[-0.9, 1.69, 0.01], [-0.875, 1.76, -0.05], [-0.79, 1.71, -0.2], [-0.65, 1.48, -0.45], [-0.59, 1.35, -0.64]], mou: 1.0, tours: 0 }, [...CH, 'Pompe, huile de charge', "Bloc d'électrovannes, P"]);
  B(110, tP.prises[0], tH.prises[0], 10, { via: [[-0.585, 1.53, -0.81], [-0.515, 1.58, -0.81], [-0.445, 1.52, -0.81]], mou: 1.05 }, [...CH, "Bloc d'électrovannes, P", 'Bloc de remorquage, H']);
  const G1 = d10(O.g1), G2 = d10(O.g2), T2 = pose1('25', droit(O.b_b1, R[10], R[12]));
  B(70, tH.prises[2], G2, 10, { versB: [-0.3, 0, -1], via: [[-0.46, 1.3, -0.62], [-0.6, 1.27, -0.45], [-0.71, 1.19, -0.33]], mou: 1.0 }, [...CH, 'Bloc de remorquage, H', 'Vanne antipatinage avant, G']);
  B(70, G1, T2, 10, { versA: [1, 0, 0], versB: [1, 0, 0], via: [[-0.4, 1.17, -0.08], [-0.34, 1.17, 0.045], [-0.4, 1.17, 0.18]], mou: 1.0 }, [...CH, 'Vanne antipatinage, G', 'Bloc B, G']);

  // ---- commandes : cylindrée (Y) et freins (X)
  const c45 = (x, v) => pose1('45', v ? coude(x, v, R[6]) : droit(x, R[6]));
  const y18 = pose1('18', droit(O.MS1, R[8])), x25 = pose1('25', droit(O.PB1, R[10]));
  const t36y = te([2.46, 0.665, -0.12], [0, 0, 1], [-1, 0, 0], R[6]), t36x = te([2.72, 0.71, 0.03], [0, 0, 1], [-1, 0, 0], R[6]);
  f('36', t36y); f('36', t36x);
  const r39 = (t, no) => pose1('39', droit(t.prises[2], R[no], R[6] * 1.05));
  const X39 = r39(t36x, 10), Y39 = r39(t36y, 8);
  const longue = (x, z, zf, fin) => [[x, 1.3, -0.6], [x, 1.24, -0.42], [x + 0.06, 1.12, -0.26], [-0.36, 0.9, z], [-0.26, 0.76, z], [0, 0.705, z], [0.18, 0.7, z], [0.55, 0.6, z * 1.5], [1.02, 0.475, zf], [1.7, 0.485, zf], [2.12, 0.63, z], ...fin];
  B(60, x25, X39, 10, { passe: passages(0.047, 1), via: longue(-0.58, 0.05, 0.215, [[2.36, 0.69, 0.045], [2.5, 0.72, 0.03]]), mou: 1.004, tours: 220 }, [...PI1, "Bloc d'électrovannes, PB1", 'Té des freins avant']);
  B(61, y18, Y39, 8, { passe: passages(-0.047, 1), via: longue(-0.63, -0.05, -0.19, [[2.28, 0.68, -0.09]]), mou: 1.004, tours: 220 }, [...PI1, "Bloc d'électrovannes, MS1", 'Té de cylindrée avant']);
  // Coudes bas : ces boyaux passent sous la tôle du haut du caisson.
  const x28 = (c) => pose1('28', coude(mo(c, 'X'), [0, 0, c.endsWith('G') ? 1 : -1], R[6]));
  for (const [c, s, n] of [['avD', 1, 0], ['avG', -1, 1]]) {
    B(69, t36y.prises[n], mo(c, 'Y'), 6, { mou: 1.0 }, [...PI1, 'Té de cylindrée avant', `Moteur avant ${s > 0 ? 'droit' : 'gauche'}, Y`]);
    B(69, t36x.prises[n], x28(c), 6, { mou: 1.0 }, [...PI1, 'Té des freins avant', `Moteur avant ${s > 0 ? 'droit' : 'gauche'}, X`]);
  }
  const arr = (k, c, port, xs, z) => {
    const s = c === 'arG' ? -1 : 1, D = port === 'X' ? x28(c) : mo(c, port), A = c45(O[k]);
    const fin = port === 'X' ? [[AR + 0.06, 0.93, s * 0.1], [AR + 0.02, 0.82, s * 0.15], [AR, 0.735, s * 0.24]] : [[AR + (s > 0 ? -0.1 : 0.12), 0.93, s * 0.1], [AR + (s > 0 ? -0.11 : 0.11), 0.75, s * 0.12], [AR + (s > 0 ? -0.11 : 0.11), 0.66, s * 0.22]];
    B(75, A, D, 6, { via: [[xs, 1.3, -0.72], [xs - 0.05, 1.26, -0.44], [xs - 0.12, 1.12, -0.24], [-1.0, 1.0, z], [-1.25, 0.985, z], ...fin], mou: 1.0 }, [...PI1, `Bloc d'électrovannes, ${k.slice(0, 2)}2`, `Moteur arrière ${s > 0 ? 'droit' : 'gauche'}, ${port}`]);
  };
  arr('MSa', 'arG', 'Y', -0.77, -0.2); arr('MSb', 'arD', 'Y', -0.755, 0.01); arr('PBa', 'arG', 'X', -0.74, -0.1); arr('PBb', 'arD', 'X', -0.725, 0.09);
  // Quatre T des électrovannes au réservoir.
  for (const [r, k, port, x] of [[73, 'T1', 'r1', -0.51], [74, 'T2', 'r2', -0.485], [103, 'T3', 'r3', -0.46], [105, 'T4', 'R7', -0.435]]) {
    const A = c45(O[k]), D = ta(port);
    // La descente passe dans l'ouverture du pont (|z| < 0,25), puis file vers les bossages.
    B(r, A, D, 6, { ...(r === 103 ? { passe: [[-0.4, 0.475, -0.37]] } : {}), via: [[x - 0.05, 1.296, -0.72], [x - 0.03, 1.3, -0.61], [x, 1.245, -0.44], [x, 1.16, -0.29], [x, 1.0, -0.2], [x - 0.02, 0.82, -0.18], [D.p.x, 0.58, -0.2], [D.p.x, D.p.y + 0.05, -0.25], [D.p.x, D.p.y + 0.01, -0.32]], mou: 1.0, tours: 0 }, [...RE, `Bloc d'électrovannes, ${k}`, 'Réservoir']);
  }
  const ga = c45(O.GA, [0, 1, 0.001]), hG = c45(O.wG1);
  B(104, ga, hG, 6, { via: [[-0.725, 1.5, -0.84], [-0.66, 1.57, -0.84], [-0.5, 1.57, -0.85], [-0.39, 1.53, -0.86]], mou: 1.0 }, [...CH, "Bloc d'électrovannes, GA1", 'Bloc de remorquage, prise P']);

  // ---- plaque de raccords : coupleurs du remplissage et du remorquage, manomètre, prises de pression
  const cot = (i, no, r) => (r ? pose1(r, droit(pl(i, 1), R[no])) : pl(i, 1));
  [0, 1, 2, 3].forEach((i) => { const c = pl(i, -1), k = coupleur(c, R[8], true); api.part('91', k, [0, 0, -0.3]); api.part('92', capuchon(c, 4), [0, 0, -0.38]); });
  [4, 5].forEach((i) => { const c = pl(i, -1); api.part('93', coupleur(c, R[8], false), [0, 0, -0.3]); api.part('94', capuchon(i === 4 ? c : pl(6, -1), i === 4 ? 3.4 : 1.1), [0, 0, -0.38]); });
  const h87 = cot(0, 8, '87'), h97 = pl(5, 1), h99 = cot(4, 8, '99');
  const h89 = pose1('89', droit(ta('R5'), R[8], R[12])), h109 = pose1('109', droit(ta('R4'), R[8], R[12])), h19 = pose1('19', droit(O.wP, R[8], R[10]));
  f('97', bouchon(pl(1, 1), R[8]));
  const desc = (x, D) => [[x, 1.27, -0.62], [x + 0.03, 1.235, -0.43], [x + 0.1, 1.08, -0.25], [-0.68, 0.85, -0.2], [D.p.x, 0.6, -0.17], [D.p.x, D.p.y + 0.035, -0.23]];
  B(95, h87, h89, 8, { via: desc(-0.86, h89), mou: 1.0 }, [...RM, 'Plaque de raccords', 'Réservoir']);
  B(107, h97, h109, 8, { via: desc(-0.82, h109), mou: 1.0 }, [...RM, 'Plaque de raccords', 'Réservoir']);
  B(81, h99, h19, 8, { via: [[-0.85, 1.38, -0.81], [-0.83, 1.45, -0.775], [-0.75, 1.56, -0.79], [-0.62, 1.64, -0.83], [-0.48, 1.66, -0.86], [-0.432, 1.58, -0.865]], mou: 1.0 }, [...RM, 'Coupleur de remorquage', 'Bloc de remorquage, P']);
  const g96 = coude(pl(7, -1), [0, 1, 0], R[6]);
  f('96', g96); api.part('90', T(G(S.gauge(0.031), T(S.cyl(0.006, 0.03, 'brass', { seg: 12 }), [0, -0.04, 0]), T(S.nut(0.015, 0.012, 'brass'), [0, -0.05, 0])), p3(g96.prise, 0.054), [0, PI, 0]), [0, 0.2, -0.1]);
  // Le manomètre lit la pression de charge par un té porté sur la même traversée : boyau 80 depuis M3.
  const m35 = pose1('35', droit(Q.M3, R[6])), m1 = c45(Q.M1, [0, -1, 0.0]), m2 = c45(Q.M2, [-0.2, -1, 0]);
  const p80 = pl(7, 1), p29 = pose1('29', droit(pl(2, 1), R[6], R[8])), p41 = pose1('41', droit(pl(3, 1), R[6], R[8]));
  B(80, m35, p80, 6, { via: [[-0.96, 1.33, -0.32], [-0.9, 1.28, -0.5], [-0.84, 1.3, -0.72]], mou: 1.0, boites: cap }, [...CH, 'Pompe, prise M3', 'Plaque de raccords, manomètre']);
  B(79, m1, p41, 6, { via: [[-0.77, 1.22, -0.2], [-0.8, 1.22, -0.42], [-0.79, 1.27, -0.66]], mou: 1.0 }, [...HP, 'Pompe, prise M1', 'Plaque de raccords']);
  B(76, m2, p29, 6, { via: [[-0.89, 1.22, -0.2], [-0.87, 1.225, -0.42], [-0.86, 1.28, -0.66]], mou: 1.0 }, [...HP, 'Pompe, prise M2', 'Plaque de raccords']);
  // 112 : liaison entre les T des deux étages de la vanne de balayage et du bloc B (retour commun).
  const c112a = pose1('27', coude(O.b_b2, [-0.85, 0, 1], R[12])), c112b = pose1('37', droit(Q2.pan, R[12]));
  B(112, c112a, c112b, 12, { via: [[-0.86, 1.155, 0.3], [-0.9, 1.18, 0.38], [-0.91, 1.24, 0.42], [-0.906, 1.302, 0.385]], mou: 1.0, tours: 0 }, [...RE, 'Bloc B', 'Pompe, carter']);

  // ---- orifices libres : bouchons et coudes capuchonnés
  const elbs = [O.wD3, O.wD4, O.wG2, O.wB1];
  elbs.forEach((x, i) => { const e = coude(x, i === 3 ? [1, 0, 0] : [i % 2 ? 0.6 : -0.6, 0, i === 2 ? 0.4 : -1], R[10]); f('38', e); f('88', bouchon(e.prise, R[10]), [0, 0.2, 0]); });
  f('48', bouchon(d84(O.a_b1), R[12])); f('48', bouchon(O.t2, R[12])); f('48', bouchon(q([-0.65, 1.06, 0.049], [0, 0, 1]), R[12])); f('48', bouchon(q([-0.65, YM, -0.36], [0, 0, -1]), R[12]));
  const n1 = pose1('44', droit(ta('R6'), R[12], R[16] * 0.9)); f('48', bouchon(n1, R[12]));
  const n2 = pose1('44', droit(q([-0.48, 1.284, -0.95], [0, 0, -1]), R[12], R[16])); f('48', bouchon(n2, R[12]));
  const n3 = pose1('40', coude(q([-0.36, 1.28, -0.95], [0, 0, -1]), [0, 1, 0], R[12])); f('48', bouchon(n3, R[12]));
  const l2 = pose1('26', droit(q([-0.8, 1.465, 0.05], [0, 1, 0]), R[20] * 0.9, R[20])); f('49', bouchon(l2, R[20] * 0.9));
  f('47', bouchon(q([-0.79, 1.465, -0.05], [0, 1, 0]), R[6])); f('32', bouchon(q([-0.84, 1.465, -0.075], [0, 1, 0]), R[6]));
  f('114', bouchon(q([-0.562, 1.3, -0.905], [1, 0, 0]), R[8]));
  f('23', bouchon(q([-0.65, YM, 0.378], [0, 0, 1]), R[16]));
  f('21', bride(q([-0.65, YM, 0.36], [0, 0, 1]), [1, 0, 0], 16));
  return { view: { dir: [0.55, 0.5, -1], circuits: true } };
}
const Q2 = { pan: q([-0.905, 1.318, 0.105], [0, 0, 1]) };
/** Le té posé sur un raccord droit : le pied qui manque, du raccord au corps. */
function piedDuTe(t, a) { return G(t.objet, S.rod(p3(a), p3(a, 0.024), R[10] * 1.02, 'zinc', 14), (() => { const n = S.nut(R[10] * 2.3, R[10] * 0.9, 'zinc'); n.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.d); n.position.copy(V(a.p).addScaledVector(a.d, 0.007)); return n; })()); }
/** Capuchon de caoutchouc et son attache, au bout d'un coupleur long de k rayons. */
function capuchon(c, k) { const r = R[8], o = fondre(tour([[1.3 * r, 0], [1.95 * r, 0], [1.95 * r, 1.4 * r], [1.8 * r, 1.6 * r], [0, 1.6 * r], [0, 1.3 * r], [1.3 * r, 1.3 * r]], 'safety', { seg: 22 })); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.d); o.position.copy(V(c.p).addScaledVector(c.d, (k - 1.1) * r)); return G(o); }

export default {
  P117,
  P081: (api, o = {}) => {
    if (!o.machine) return groupe(api, o);
    const q = S.setQuality(0.4); try { return groupe(api, o); } finally { S.setQuality(q); }
  },
};
function groupe(api, o) {
  const v = () => T(dosPapier(imprime('schema-628', 0.2, 0.13, (g, w, h) => { g.strokeStyle = '#1b1c1e'; g.lineWidth = 3; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#1b1c1e'; g.font = `700 ${h * 0.09}px Arial`; g.fillText('628-2440 / 628-2441', w * 0.42, h * 0.92); g.strokeRect(w * 0.12, h * 0.42, w * 0.2, h * 0.2); g.beginPath(); g.arc(w * 0.22, h * 0.52, h * 0.09, 0, 7); g.moveTo(w * 0.32, h * 0.52); g.lineTo(w * 0.7, h * 0.52); g.lineTo(w * 0.7, h * 0.2); g.moveTo(w * 0.5, h * 0.52); g.lineTo(w * 0.5, h * 0.75); g.lineTo(w * 0.85, h * 0.75); g.stroke(); g.strokeRect(w * 0.62, h * 0.1, w * 0.2, h * 0.14); })), [-3.29, 1.39, 0]);
  // Schémas 628-2440 et 628-2441 : documents, montrés dans la vue du groupe seulement.
  if (!o.machine) { api.part('1', T(G(v()), [0, 0, -0.05]), [0, 0.1, 0]); api.part('2', T(G(v()), [0.02, -0.01, 0.05]), [0, -0.1, 0]); }
  api.part('3', sous(api, 'P083', [0, 0, 0], null, { machine: !!o.machine }, [-0.88, -0.1, 0.85, 1.9, -0.33, 0.9]), [0.25, 0.3, 0]);
  api.part('4', sous(api, 'P117', undefined, null, { machine: !!o.machine, groupe: true }), [0, 0, 0]);
  api.part('5', deplacer(G(sous(api, 'P143', undefined, null, { machine: !!o.machine })), poseFlanc(-1)), [0, 0, -0.5]);
  return { view: { dir: [0.75, 0.5, 1] } };
}
