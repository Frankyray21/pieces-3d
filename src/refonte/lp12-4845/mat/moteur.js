// Transmission Fairfield T2A5C43S, moteur Rexroth AA6VM80 et circuit de lubrification du boîtier (filtre, valve 3 voies,
// pompe), d'après les pages 1 et 2 du DR-0119 et la photo de la tête (transmission rouge, moteur noir).
import { S, G, T, C, PI, conge, fondre, tuyau, prise, rr } from '../commun.js';
import { N, cour, boulon, bossage, revo, dep, versZ, tx, ty } from './outils.js';
import { contourAdapt } from './rotation.js';

/** Fairfield : face avant de l'adaptateur en x = 0, axe sur x, sortie moteur en x = LF. */
export const LF = 0.187;
export function fairfield() {
  const m = C.rouge;
  return fondre(
    tx(contourAdapt(0.985), 0.017, m, { x: 0.0085 }),
    revo([[0, 0.017], [0.103, 0.017], [0.103, 0.03], [0.0975, 0.037], [0.0965, 0.105], [0.0935, 0.112], [0.0905, 0.168], [0.0935, 0.17], [0.0935, LF - 0.002], [0, LF - 0.002]], m, 44),
    // Bride SAE C à deux oreilles, côté moteur ; bouchons et reniflard.
    tx(conge([[0.052, -0.078], [0.078, -0.052], [0.096, 0.0], [0.078, 0.052], [0.052, 0.078], [-0.052, 0.078], [-0.078, 0.052], [-0.096, 0], [-0.078, -0.052], [-0.052, -0.078]], 0.02), 0.015, m, { x: LF - 0.0075 }),
    ...[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => boulon([0.017, a * 0.0885, b * 0.0885], 'x', 0.0143, 0.024)),
    ...[70, 160, 290].map((a) => { const [y, z] = cour(1, 0.0955, a)[0]; return bossage([0.142, y, z], [0, y, z], 0.0062, 0.008, 'zinc'); }),
    versZ(S.nameplate(0.075, 0.034), [0.07, 0.0608, -0.0765], [0, 0.62, -0.78]),
  );
}

const PLAN = 0.236;                       // plan des orifices A et B (bloc d'extrémité)
/** Prises du moteur : A dessus, B dessous (tubes coudés, bout mâle JIC 16) ; drain T ; pilotages X1 et X2. */
export const PRISES_MOTEUR = {
  A: prise([PLAN - 0.062, 0.165, 0.004], [-1, 0, 0]),
  B: prise([PLAN, -0.15, 0.062], [0, 0, 1]),
  drain: prise([0.108, 0.0765, 0], [0, 1, 0]),
  x1: prise([0.288, 0.022, -0.105], [1, 0, 0]),
  x2: prise([0.288, -0.022, -0.105], [1, 0, 0]),
};
/** Demi-brides SAE et tube coudé d'un orifice A ou B. s : +1 dessus, -1 dessous. */
function coudeSAE(s, bout, d) {
  const y0 = s * 0.0755, R = 0.0165, b = bout.p.toArray(), fin = [b[0] - d[0] * 0.012, b[1], b[2] - d[2] * 0.012];
  const col = [PLAN, b[1], 0.0];
  const v = [[-0.026, -0.0165], [0.026, -0.0165], [-0.026, 0.0165], [0.026, 0.0165]].map(([a, c]) => boulon([PLAN + c * 1.55, y0 + s * 0.017, a], s > 0 ? 'y' : '-y', 0.0111, 0.03, { m: 'blackOxide', tete: 'socket' }));
  const axe = Math.abs(d[0]) ? 'x' : 'z';
  return G(
    dep(ty(rr(0.074, 0.074, 0.013, 4), 0.017, 'zinc'), [PLAN, y0 + s * 0.0085, 0]),
    tuyau([[PLAN, y0, 0], col, fin], R, 'zinc', { rc: 0.04, radial: 18 }),
    T(S.nut(0.041, 0.017, 'zinc', { axis: axe }), [b[0] - d[0] * 0.016, b[1], b[2] - d[2] * 0.016]), v);
}
/** Moteur : bride en x = 0, bloc d'extrémité vers l'avant. */
export function moteurRexroth() {
  const m = N.moteur, Q = PRISES_MOTEUR;
  // Carter à axe incliné : corps ovale, plus large au milieu, prolongé vers le bloc par deux nervures.
  const corps = G(revo([[0, 0.012], [0.064, 0.012], [0.0665, 0.03], [0.07, 0.05], [0.0735, 0.085], [0.0735, 0.135], [0.069, 0.165], [0.0625, 0.198], [0.0625, 0.215], [0, 0.215]], m, 40));
  corps.scale.set(1, 1.02, 1.06);
  return G(fondre(
    corps,
    tx(conge([[0.046, -0.083], [0.083, -0.046], [0.083, 0.046], [0.046, 0.083], [-0.046, 0.083], [-0.083, 0.046], [-0.083, -0.046], [-0.046, -0.083]], 0.018), 0.017, m, { x: 0.0085 }),
    ...[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => boulon([0.017, a * 0.064, b * 0.064], 'x', 0.0127, 0.028, { rondelle: true })),
    // Bloc d'extrémité (orifices A et B), boulonné, avec son couvercle avant bombé.
    tx(rr(0.142, 0.151, 0.026, 5), 0.072, m, { x: 0.24, bevel: 0.002 }),
    tx(rr(0.118, 0.128, 0.022, 5), 0.012, m, { x: 0.2815, bevel: 0.0015 }),
    ...[[0.05, 0.047], [-0.05, 0.047], [0.05, -0.047], [-0.05, -0.047], [0, 0.0545], [0, -0.0545]].map(([a, b]) => boulon([0.2885, b, a], 'x', 0.0095, 0.02, { m: 'blackOxide', tete: 'socket' })),
    // Régulateur de cylindrée sur le flanc, orifices de pilotage tournés vers l'avant, vis de butée.
    dep(tx(rr(0.054, 0.094, 0.007, 3), 0.062, m, { x: 0.256, bevel: 0.001 }), [0, 0, -0.101]),
    bossage(Q.x1.p.toArray(), [1, 0, 0], 0.0062, 0.005, m), bossage(Q.x2.p.toArray(), [1, 0, 0], 0.0062, 0.005, m),
    T(S.cyl(0.009, 0.03, m, { axis: 'x' }), [0.212, 0.018, -0.105]), T(S.nut(0.018, 0.009, 'zinc', { axis: 'x' }), [0.196, 0.018, -0.105]), T(S.cyl(0.0048, 0.02, 'steel', { axis: 'x', seg: 12 }), [0.184, 0.018, -0.105]),
    ...[[0.236, 0.042], [0.276, 0.042], [0.236, -0.042], [0.276, -0.042]].map(([x, y]) => boulon([x, y * 0.98, -0.128], '-z', 0.0064, 0.02, { m: 'blackOxide', tete: 'socket' })),
    // Butée de cylindrée minimale, bouchons du carter.
    T(S.cyl(0.0115, 0.02, m, { axis: 'z' }), [0.18, -0.02, 0.075]), T(S.nut(0.019, 0.01, 'zinc', { axis: 'z' }), [0.18, -0.02, 0.088]), T(S.cyl(0.005, 0.02, 'steel', { axis: 'z', seg: 12 }), [0.18, -0.02, 0.1]),
    bossage(Q.drain.p.toArray(), [0, 1, 0], 0.0095, 0.008, m), bossage([0.075, -0.074, 0], [0, -1, 0], 0.0095, 0.006, m), bossage([0.108, 0.02, -0.0765], [0, 0.2, -1], 0.0095, 0.006, m),
    bossage([0.15, 0.02, -0.0745], [0, 0.2, -1], 0.0065, 0.006, m),
    coudeSAE(1, Q.A, [-1, 0, 0]), coudeSAE(-1, Q.B, [0, 0, 1]),
  ), versZ(S.nameplate(0.062, 0.03), [0.11, 0.0535, 0.0555], [0, 0.69, 0.72]));
}

// ---------------------------------------------------------------- circuit de lubrification
/** Filtre vissé SMPF015 : tête à deux orifices, corps cylindrique. Origine au centre de la tête, bol vers -Y. */
export const PRISES_FILTRE = { entree: prise([0, 0, -0.045], [0, 0, -1]), sortie: prise([0, 0, 0.045], [0, 0, 1]) };
export const filtre = () => fondre(
  ty(rr(0.056, 0.066, 0.01, 3), 0.032, C.alu, { bevel: 0.0015 }), T(S.lathe([[0, 0], [0.022, 0], [0.022, 0.008], [0.0155, 0.018], [0, 0.0225]], C.alu, { seg: 24 }), [0, 0.016, 0]),
  bossage([0, 0, 0.045], [0, 0, 1], 0.0085, 0.014, C.alu), bossage([0, 0, -0.045], [0, 0, -1], 0.0085, 0.014, C.alu),
  S.lathe([[0, -0.118], [0.026, -0.118], [0.033, -0.114], [0.0365, -0.106], [0.0365, -0.03], [0.034, -0.028], [0.034, -0.016], [0, -0.016]], C.noir, { seg: 32 }),
  ...[[1, 1], [1, -1]].map(([a, b]) => boulon([a * 0.029, 0, b * 0.02], 'x', 0.0064, 0.02, { m: 'blackOxide', tete: 'socket' })),
);
/** Valve à bille 3 voies BK3 1/2 po : arrivée -> +X (carter), sorties +Z et -Y ; poignée. */
export const PRISES_VALVE = { pompe: prise([0, 0, 0.036], [0, 0, 1]), vidange: prise([0, -0.036, 0], [0, -1, 0]) };
export const valve3 = () => fondre(
  S.box(0.04, 0.042, 0.042, 'zinc', { r: 0.003 }),
  bossage([0, 0, 0.036], [0, 0, 1], 0.0095, 0.016, 'zinc'), bossage([0, -0.036, 0], [0, -1, 0], 0.0095, 0.016, 'zinc'),
  // Mamelon vissé dans le carter ; bouchon six pans de la voie de vidange.
  T(S.cyl(0.0115, 0.034, 'zinc', { axis: 'x', seg: 18 }), [0.032, 0, 0]), T(S.nut(0.027, 0.012, 'zinc', { axis: 'x' }), [0.033, 0, 0]),
  T(S.nut(0.022, 0.01, 'zinc'), [0, -0.041, 0]),
  T(S.cyl(0.0055, 0.016, 'steel', { axis: 'x', seg: 14 }), [-0.027, 0, 0]), T(S.box(0.004, 0.078, 0.014, 'zinc', { r: 0.0015 }), [-0.034, 0.03, 0]), T(S.box(0.0075, 0.045, 0.0165, 'black', { r: 0.003 }), [-0.034, 0.047, 0]),
);
/** Pompe à engrenages MGG2 : bride en x = 0 contre le couvercle, corps vers -X ; orifices sur les flancs. */
export const PRISES_POMPE = { entree: prise([-0.062, 0, 0.047], [0, 0, 1]), sortie: prise([-0.062, 0, -0.047], [0, 0, -1]) };
export const pompeLub = () => fondre(
  tx(conge([[-0.036, -0.036], [0.036, -0.036], [0.036, 0.036], [-0.036, 0.036]], 0.009), 0.011, C.alu, { x: -0.0055 }),
  revo([[0, 0.02], [0.0095, 0.02], [0.0095, 0], [0, 0]], C.acier, 16),
  tx(rr(0.074, 0.088, 0.02, 5), 0.028, C.alu, { x: -0.027, bevel: 0.0012 }), tx(rr(0.07, 0.084, 0.019, 5), 0.034, C.alu, { x: -0.06, bevel: 0.0008 }), tx(rr(0.074, 0.088, 0.02, 5), 0.021, C.alu, { x: -0.0895, bevel: 0.0012 }),
  bossage([-0.062, 0, 0.047], [0, 0, 1], 0.0095, 0.012, C.alu), bossage([-0.062, 0, -0.047], [0, 0, -1], 0.0095, 0.012, C.alu),
  ...[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => boulon([-0.101, a * 0.031, b * 0.024], '-x', 0.0079, 0.02, { m: 'blackOxide', tete: 'socket' })),
  T(S.lathe([[0, 0], [0.02, 0], [0.019, 0.012], [0.013, 0.018], [0, 0.02]], C.alu, { axis: '-x', seg: 24 }), [-0.1, 0, 0]),
);
