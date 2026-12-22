// Tuyauteries rigides de 2 po (retour et aspiration) : P312 et P314 sur le porteur, P216 « single slideover ». Repère de la machine.
import { S, G, T, V, PI, XP, ZP, XC, YC, XB, YB, fondre, tole, bloc, rr, conge, tuyau, brideSAE, repere, pose, prise, bague } from './base.js';
const R = 0.0302, M = 'rougeMRI';
const ytA = 0.813, ytR = 0.845, rc = 0.076; // axe du tuyau, avant et arrière
/** Bride posée : face d'appui p, le tuyau part selon d. */
const bride = (p, d, s, e) => fondre(pose(G(brideSAE(R, e)), repere(p, d, s)));
/** Tuyau et ses cordons de soudure aux coudes. */
function tube(pts, e, soudures = []) {
  const o = [tuyau(pts, R, M, { rc, radial: e ? 12 : 20 })];
  if (!e) for (const [p, d] of soudures) o.push(pose(G(S.torus(R, 0.0022, M, {})), repere(p, d)));
  return fondre(o);
}
/** Deux coins soudés par coude à angle droit au point p entre les directions u (arrivée) et w (départ). */
const coins = (p, u, w) => { const P = V(p), U = V(u).normalize(), W = V(w).normalize(); return [[P.clone().addScaledVector(U, -rc), U], [P.clone().addScaledVector(W, rc), W]]; };

// ------------------------------------------------------------ avant : bride devant la plaque, tuyau le long du longeron gauche
const zl = ZP(660), zf = ZP(711), xj = XP(742);
export const AV = { nez: [XP(410), 0.945, zf], joint: [xj, ytA, zl], fin: [XP(872), 0.72, ZP(691)] };
const A1 = [[AV.nez[0] - 0.02, 0.945, zf], [XP(470), 0.945, zf], [XP(470), ytA, zf + 0.0], [XP(470), ytA, zl], [xj + 0.022, ytA, zl]];
const A2 = [[xj - 0.002, ytA, zl], [XP(812), ytA, zl], [XP(836), ytA - 0.05, zl + 0.03], [XP(858), 0.745, zl + 0.07], [AV.fin[0] + 0.012, AV.fin[1] + 0.012, AV.fin[2] - 0.012]];
const dFin = V(A2[4]).sub(V(A2[3])).normalize();
export function P312(api, { ensemble: e = false, dec = [0, 0, 0] } = {}) {
  const { part } = api;
  part('2', tube(A1, e, [...coins(A1[3], [0, 0, -1], [-1, 0, 0])]), [0, 0, 0]);
  part('1', tube(A2, e, [[[XP(766), ytA, zl], [1, 0, 0]], [[XP(806), ytA, zl], [1, 0, 0]]]), [-0.22, 0, 0]);
  part('3', bride(AV.nez, [-1, 0, 0], [0, 0, 1], e), [0.2, 0, 0]);
  part('3', bride([xj, ytA, zl], [1, 0, 0], [0, 1, 0], e), [-0.1, 0.08, 0], { noLabel: true });
  part('3', bride(AV.fin, dFin.clone().negate(), [0, 0, 1], e), [-0.36, 0, 0], { noLabel: true });
  return { view: { dir: [0.75, 0.5, -0.8], prises: { avant: prise(AV.nez, [1, 0, 0]), arriere: prise(AV.fin, dFin) } } };
}

// ------------------------------------------------------------ arrière : du coffre d'articulation à la bride verticale derrière la plaque
const zr = ZP(868), zq = ZP(723);
export const AR = { av: [XP(1062), 0.80, zr - 0.03], j1: [XP(1429), ytR, zr], j2: [XP(1590), ytR, zq], fin: [XP(1753), YC(357), zq] };
const B1 = [[AR.av[0] - 0.03, AR.av[1] - 0.012, AR.av[2]], [XP(1108), 0.775, zr], [XP(1300), 0.775, zr], [XP(1326), ytR, zr], [AR.j1[0] + 0.022, ytR, zr]];
const B3 = [[AR.j1[0] - 0.002, ytR, zr], [XP(1557), ytR, zr], [XP(1557), ytR, zq], [AR.j2[0] + 0.022, ytR, zq]];
const B2 = [[AR.j2[0] - 0.002, ytR, zq], [XP(1753), ytR, zq], [XP(1753), AR.fin[1] - 0.02, zq]];
const dA = V(B1[0]).sub(V(B1[1])).normalize();
export function P314(api, { ensemble: e = false } = {}) {
  const { part } = api;
  part('1', tube(B1, e, [[[XP(1290), 0.775, zr], [1, 0, 0]], [[XP(1338), ytR, zr], [1, 0, 0]]]), [0.24, 0, 0]);
  part('3', tube(B3, e, [...coins(B3[1], [-1, 0, 0], [0, 0, -1]), ...coins(B3[2], [0, 0, -1], [-1, 0, 0])]), [0, 0, 0]);
  part('2', tube(B2, e, [...coins(B2[1], [-1, 0, 0], [0, 1, 0])]), [-0.24, 0, 0]);
  part('4', bride(AR.av, dA.clone().negate(), [0, 0, 1], e), [0.42, 0, 0]);
  part('4', bride(AR.j1, [1, 0, 0], [0, 1, 0], e), [0.12, 0.08, 0], { noLabel: true });
  part('4', bride(AR.j2, [1, 0, 0], [0, 1, 0], e), [-0.12, 0.08, 0], { noLabel: true });
  part('4', bride(AR.fin, [0, -1, 0], [1, 0, 0], e), [-0.24, 0.16, 0], { noLabel: true });
  return { view: { dir: [-0.8, 0.6, 0.75], prises: { avant: prise(AR.av, dA), arriere: prise(AR.fin, [0, 1, 0]) } } };
}

// ------------------------------------------------------------ colliers de tuyau
/** Demi-colliers en polymère autour d'un tuyau d'axe a, plaque dessus ; origine sur l'axe du tuyau, « haut » = côté des vis. */
export const demiCollier = (e, h = 0.058) => { // corps massif percé, fendu au milieu, axe X, haut Y
  const w = 0.105, l = 0.046;
  return fondre([-1, 1].map((s) => { const c = []; for (let i = 0; i <= 12; i++) { const t = (PI * i) / 12; c.push([Math.cos(t) * (R + 0.0004), s * (0.001 + Math.sin(t) * (R + 0.0004))]); } c.push([-w / 2, s * 0.001], [-w / 2, (s * h) / 2 * 1.35], [w / 2, (s * h) / 2 * 1.35], [w / 2, s * 0.001]); if (s < 0) c.reverse(); return tole('x', c, 0, l, 'plastic'); }));
};
export const plaqueCollier = (e, y = 0.0425) => tole('y', rr(0.05, 0.112, 0.004, 3), y, 0.0065, 'zinc', [[0, 0.042, 0.0058], [0, -0.042, 0.0058]]);
export const baseCollier = (e) => fondre(tole('y', rr(0.055, 0.15, 0.004, 3), -0.0425, 0.0065, 'rougeMRI'), S.weld([[0.0275, -0.0455, -0.07], [0.0275, -0.0455, 0.07]], 0.005, 'rougeMRI'));
/** Colliers posés sur le porteur : [point de l'axe, axe du tuyau, sens des vis]. */
export const COLLIERS = {
  av: [[[XP(445), 0.945, zf], [1, 0, 0], [0, 1, 0]], [[XP(661), ytA, zl], [1, 0, 0], [0, 1, 0]]],
  ar: [[[XP(1238), 0.775, zr], [1, 0, 0], [0, 1, 0]], [[XP(1340), ytR, zr], [1, 0, 0], [0, 1, 0]], [[XP(1514), ytR, zr], [1, 0, 0], [0, 1, 0]], [[XP(1655), ytR, zq], [1, 0, 0], [0, 1, 0]]],
};
export const poseCollier = (o, [p, a, h]) => pose(G(o), repere(p, h, a));

/** P216 : même tuyauterie avant, avec ses bases, colliers et couvercles (feuille d'installation « single slideover »). */
export function P216(api, { ensemble: e = false } = {}) {
  const { part } = api, C = COLLIERS.av;
  part('5', tube(A1, e, coins(A1[3], [0, 0, -1], [-1, 0, 0])), [0, 0, 0]);
  part('4', tube(A2, e, [[[XP(766), ytA, zl], [1, 0, 0]], [[XP(806), ytA, zl], [1, 0, 0]]]), [-0.22, 0, 0]);
  part('6', bride(AV.nez, [-1, 0, 0], [0, 0, 1], e), [0.2, 0, 0]);
  part('6', bride([xj, ytA, zl], [1, 0, 0], [0, 1, 0], e), [-0.1, 0.08, 0], { noLabel: true });
  part('6', bride(AV.fin, dFin.clone().negate(), [0, 0, 1], e), [-0.36, 0, 0], { noLabel: true });
  C.forEach((c, i) => { const o = { noLabel: i > 0 }; part('1', poseCollier(baseCollier(e), c), [0, -0.1, 0], o); part('2', poseCollier(demiCollier(e), c), [0, 0.1, 0], o); part('3', poseCollier(plaqueCollier(e), c), [0, 0.18, 0], o); });
  return { view: { dir: [0.75, 0.5, -0.8], prises: { avant: prise(AV.nez, [1, 0, 0]), arriere: prise(AV.fin, dFin) } } };
}
void [T, XC, XB, YB, bloc, conge, bague];
