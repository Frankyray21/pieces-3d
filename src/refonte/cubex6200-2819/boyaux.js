// Boyaux de l'unité 2819, de vrai raccord à vrai raccord (_commun/raccords.js), tombant par leur poids.
import { S, THREE, G, T, V, bloc, vis, fondre, tx, conge } from '../cubex-mri-5200/outils.js';
import { brancher, gaine, raccord, prise, prisePosee } from '../_commun/raccords.js';
import { C, piece } from './matieres.js';
import { SOL, PLATEAU, MAT, JONCTION } from './accroches.js';
import { PRISES as PM, poseMat, MONTEE } from './orion.js';
import { PORTS_POMPES as PP, PORTS_BANQUE as PB, PORTS_BLOC, PORTS_MISE, PORTS_TUBES, PORTS_FILTRE as PF, PORTS_CONDUITE as PC, BF, BL, MOT } from './ajouts.js';

const YP = PLATEAU.y, sol = SOL;
const R = { q: 0.0095, d: 0.0115, t: 0.0155, g: 0.0195, G: 0.026, X: 0.0335 };
const POSE = { sol, matRaccord: C.acierB, tours: 220 };
/** Boyau raide (tresse d'acier) tracé par des points de passage, vrais raccords aux deux bouts : anses et arcs des photos. */
function tracer(A, B, r, { via, mat, versA = null, versB = null, droit = 1 }) {
  const a = raccord(A, r, { vers: versA, mat: C.acierB }), b = raccord(B, r, { vers: versB, mat: C.acierB }), l = (o) => [1.5, 3, 5].map((k) => o.p.clone().addScaledVector(o.d, k * droit * r));
  // Plis adoucis : le tracé s'arrondit, les bouts restent dans l'axe des douilles.
  const c = new THREE.CatmullRomCurve3([a.p, ...l(a), ...via.map(V), ...l(b).reverse(), b.p], false, 'centripetal'), n = Math.max(16, Math.round(c.getLength() / (1.5 * r))), p = c.getSpacedPoints(n), m = new THREE.Vector3();
  for (let t = 0; t < 4; t++) for (let i = 2; i < n - 1; i++) p[i].lerp(m.copy(p[i - 1]).add(p[i + 1]).multiplyScalar(0.5), 0.5);
  return G(a.objet, b.objet, gaine(p, r, mat));
}
/** Plaque de passage au bas du cadre avant, côté gauche (photo 8 : raccords à la file). */
const [jx, jy, jz] = JONCTION, PASS = Array.from({ length: 12 }, (_, i) => [jy + (i < 6 ? 0.03 : -0.03), jz - 0.03 - (i % 6) * 0.052]);
const passHaut = [0, 1, 2].map((i) => prise([jx, jy + 0.105, jz - 0.07 - i * 0.085], [0, 1, 0]));
const passage = () => fondre(G(bloc(jx - 0.006, jx + 0.006, jy - 0.07, jy + 0.07, jz - 0.33, jz + 0.02, C.bati, 0.002), bloc(jx - 0.05, jx + 0.006, jy - 0.07, jy + 0.07, jz + 0.008, jz + 0.02, C.bati, 0.002), bloc(jx - 0.03, jx + 0.03, jy + 0.07, jy + 0.105, jz - 0.27, jz - 0.03, C.noir, 0.004), ...PASS.map(([y, z]) => T(S.cyl(0.0125, 0.05, C.acierB, { axis: 'x', seg: 14 }), [jx, y, z])), ...PASS.map(([y, z]) => T(S.nut(0.032, 0.012, C.acierB, { axis: 'x' }), [jx + 0.012, y, z]))));
const passAv = (i) => prise([jx + 0.025, ...PASS[i]], [1, 0, 0]), passAr = (i) => prise([jx - 0.025, ...PASS[i]], [-1, 0, 0]);

/** 28 : six boyaux de la tête : quatre aux moteurs de rotation, l'air au joint tournant, l'avance au chariot. */
export function boyauxTete(api, { incl = MAT.incl, montee = MONTEE } = {}) {
  const M = poseMat(incl, montee), q = (p) => prisePosee(p, M), v = (p) => V(p).applyMatrix4(M), g = G();
  // Anse par-dessus la tête, vers la gauche du mât, collier du chariot, puis chute jusqu'à la plaque de jonction.
  PM.moteurs.forEach((p, i) => {
    const [x, , z] = p.p.toArray(), [bx, by, bz] = PM.bras[i], [jx2, , jz2] = PM.jonctionHaut[i].p.toArray(), loin = i < 2, h = 3.46 + (i % 2) * 0.035, e = (i % 2) * 0.03;
    g.add(tracer(q(p), q(PM.jonctionHaut[i]), R.t, { mat: i % 2 ? C.boyau : C.boyauP,
      via: [...(loin ? [v([x - 0.005, h - 0.04, z - 0.07]), v([x - 0.02, h + 0.02, 0.0]), v([x - 0.06, h - 0.02, -0.22]), v([bx + 0.06, h - 0.15, bz + 0.09])] : [v([x - 0.01, h - 0.09, z - 0.07]), v([bx + 0.06, h - 0.12, bz + 0.07])]),
        v([bx, by + 0.14, bz]), v(PM.bras[i]), v([bx - 0.01, by - 0.2, bz - 0.01]), v([0.24 + e, 2.3, -0.57 - (i >> 1) * 0.06]), v([(jx2 + 0.16) / 2 + 0.05, 1.96, jz2 - 0.07])] }));
  });
  g.add(tracer(q(PM.air), q(PM.jonctionHaut[5]), R.G, { mat: C.boyauP, versA: [-0.2, 0.75, -0.7], via: [v([0.49, 3.42, -0.3]), v([0.46, 3.32, -0.56]), v([0.42, 2.95, -0.72]), v([0.35, 2.5, -0.77]), v([0.15, 2.12, -0.65])] }));
  g.add(tracer(q(PM.avance[0]), q(PM.jonctionHaut[4]), R.d, { mat: C.boyau, versA: [0.3, -1, 0], via: [v([0.08, 2.0, -0.17]), v([0.24, 1.9, -0.22]), v([0.3, 1.92, -0.4]), v([0.2, 2.03, -0.52]), v([0.08, 2.02, -0.49])] }));
  return [piece('28', g, [0.9, 0.5, -0.6])];
}
/** 12 : boyaux du bas du mât : mors, bloc de gauche, pivot, vérin d'appui. */
export function boyauxMat(api, { incl = MAT.incl, montee = MONTEE } = {}) {
  const M = poseMat(incl, montee), q = (p) => prisePosee(p, M), v = (p) => V(p).applyMatrix4(M), g = G(), o = { ...POSE, sol: false };
  g.add(tracer(q(PM.mors[0]), q(PM.blocGauche[0]), R.q, { mat: C.boyauP, via: [v([0.52, 0.74, 0.235]), v([0.45, 0.79, 0.25]), v([0.385, 0.74, 0.262])] }));
  g.add(tracer(q(PM.pivot), q(PM.mors[1]), R.q, { mat: C.boyau, via: [v([0.93, 0.62, 0.07]), v([0.9, 0.7, 0.2]), v([0.74, 0.79, 0.32]), v([0.6, 0.76, 0.37])] }));
  g.add(tracer(q(PM.blocGauche[1]), q(PM.appui[0]), R.q, { mat: C.boyauP, droit: 0.4, via: [v([0.355, 0.72, 0.345]), v([0.36, 0.7, 0.47]), v([0.375, 0.58, 0.57]), v([0.34, 0.6, 0.61]), v([0.27, 0.7, 0.57])] }));
  // Haut de l'appui : boucle qui pend entre le fût et la poutre, bloc du flanc droit
  g.add(brancher(q(PM.appui[1]), q(PM.flanc), R.q, { ...o, mat: C.boyauP, mou: 1.0, via: [v([0.21, 2.55, 0.56]), v([0.23, 2.2, 0.55]), v([0.14, 2.02, 0.49]), v([0.03, 2.1, 0.44])] }));
  return [piece('12', g, [0.9, 0.3, 0.3])];
}
/** 32 : du flanc gauche du mât au sol, puis au cadre avant ; et de la banque de mise en place au cadre avant. */
export function faisceaux(api, { incl = MAT.incl, montee = MONTEE } = {}) {
  const M = poseMat(incl, montee), q = (p) => prisePosee(p, M), g = G(passage());
  const x0 = MAT.pied[0], CALES = [[x0 - 0.3, x0 + 0.45, SOL, 0.25, -0.76, -0.2]];
  PM.jonctionBas.forEach((p, i) => {
    const e = (i % 3) * 0.045, z = jz - 0.06 - i * 0.05;
    const z2 = -0.86 - ((i * 7) % 5) * 0.06, z3 = -0.84 - ((i * 3) % 5) * 0.06, [y1, z1] = PASS[i];
    g.add(brancher(q(p), passAv(i), R.t, { ...POSE, mat: i % 2 ? C.boyau : C.boyauP, mou: 1.0 + 0.012 * ((i * 5) % 4), boites: CALES, via: [[1.85 + e, 1.45, -0.6 - i * 0.03], [1.86 + e, 0.7, -0.8 - i * 0.03], [1.8 + e * 2.5, 0.09, z2], [1.66 + e * 2 - (i > 2 ? 0.08 : 0), 0.05, z3], [jx + 0.2 + e, 0.42, z1 - 0.03], [jx + 0.15 + e * 0.6, y1 - 0.09, z1]] }));
  });
  // Trois boyaux raides qui se dressent en boucle derrière le mât (photos 1, 8 et 11), du dos de la poutre à la plaque
  PM.dos.forEach((p, i) => {
    const A = raccord(q(p), R.t, { mat: C.acierB }), B = raccord(passHaut[i], R.t, { mat: C.acierB }), u = i * 0.09;
    const a = (o, l) => o.p.clone().addScaledVector(o.d, l);
    g.add(A.objet, B.objet, gaine([A.p, a(A, 0.05), V([1.7 - u * 0.5, 2.78 + u, -0.66 - u]), V([1.55 - u, 3.12 + u * 1.3, -0.84 - u]), V([1.3 - u, 3.02 + u, -0.98 - u]), V([1.2 - u, 2.5, -1.0 - u * 0.8]), V([1.22 - u * 0.4, 1.85, -0.92 - u]), V([jx - 0.02, 1.42, -0.8 - u]), a(B, 0.12), a(B, 0.05), B.p], R.t, i % 2 ? C.boyau : C.boyauP));
  });
  // Derrière la plaque : quatre boyaux couchés au bord du plateau jusqu'à la banque de mise en place (photo 8)
  for (let i = 0; i < 4; i++) { const y = PORTS_MISE[i].p.y, z = PASS[i + 1][1]; g.add(tracer(PORTS_MISE[i], passAr(i + 1), R.d, { mat: i % 2 ? C.boyau : C.boyauP, versB: [-0.7, 0.7, 0], via: [[0.19, y - 0.01, -0.25 + i * 0.015], [0.32, 0.99 + i * 0.028, -0.25 - i * 0.02], [0.5, 1.15 + i * 0.012, -0.4 - i * 0.045], [0.74, 1.27, z + 0.08], [1.08, 1.22, z + 0.015]], droit: 0.5 })); }
  return [piece('32', g, [0.5, 0.2, -0.4])];
}
/** Boyaux du plateau, rangés avec la banque F09.16 : banque, bloc à cartouche, pompes (photos 4 à 6). */
export function boyauxPlateau() {
  const g = G(), pompe = [[MOT.x - 0.1, MOT.x + 0.1, YP, MOT.y + 0.13, 0.02, 0.6]], o = { ...POSE, sol: YP };
  // Six retours : dessous du bloc noir, à plat sous les pompes, puis montée en éventail à la banque
  PF.bas.forEach((p, i) => g.add(brancher(p, PB[[1, 3, 4, 5, 6, 0][i]][0], [R.d, R.t, R.d, R.t, R.d, R.d][i], { ...o, mat: i % 2 ? C.boyau : C.boyauP, mou: 1.02, boites: pompe, via: [[p.p.x, 1.1, p.p.z], [p.p.x + 0.06, YP + 0.09, p.p.z - 0.01], [-0.92, YP + 0.03, 0.1 + i * 0.035], [-0.5, YP + 0.05, 0.1 + i * 0.03], [-0.28, 1.0 + i * 0.03, 0.16 + i * 0.012], [-0.1, 1.08 + i * 0.04, 0.3]] })));
  // Quatre grands arcs du haut de la banque, par-dessus les pompes, vers le bloc noir
  [...PF.haut, ...PF.devant].forEach((p, i) => { const zp = p.p.z, e = (i % 2) * 0.03; g.add(tracer(PB[8 - (i >> 1)][i % 2], p, R.t, { mat: i % 2 ? C.boyauP : C.boyau, via: i < 2
    ? [[-0.01 + e, 1.46, 0.27], [-0.13, 1.54 + e, 0.2], [-0.5, 1.71 + e, 0.18 + e], [-0.86, 1.79 + e, zp], [-1.05, 1.76 + e * 0.5, zp]]
    : [[-0.01 + e, 1.41, 0.28], [-0.14, 1.47 + e, 0.23 + e], [-0.5, 1.56 + e, 0.32 + e], [-0.8, 1.5 + e, zp]] })); });
  // Pompes : aspirations en gaine spirale depuis les tubes d'acier, refoulements vers le bloc couché, drain blanc
  PP.aspi.forEach((p, i) => g.add(tracer(PORTS_TUBES[i], p, i ? 0.026 : 0.03, { mat: C.boyauP, via: [], droit: 0.3 })));
  PP.ref.forEach((p, i) => g.add(brancher(p, PORTS_BLOC[i], R.t, { ...o, mat: C.boyauP, matRaccord: i ? 'zinc' : C.acierB, versA: [1, 0.15, 0.3], mou: 1.02, boites: pompe, via: [[MOT.x + 0.16, MOT.y + 0.15, 0.5 + i * 0.13], [MOT.x + 0.3, YP + 0.1, 0.66 + i * 0.05], [-0.25, YP + 0.05, 0.74 + i * 0.04]] })));
  g.add(tracer(PORTS_FILTRE_DRAIN, PP.drain, R.t, { mat: C.boyauB, droit: 0.4, via: [[-0.86, 1.36, 0.6], [-0.82, 1.2, 0.71], [-0.765, 1.115, 0.73]] }));
  return [piece('F09.16', g, [0.1, 0.4, 0.6], { noLabel: true })];
}
const PORTS_FILTRE_DRAIN = prise([BL.x + 0.07, BL.y + 0.05, 0.52], [1, 0, 0]);
/** Boyaux du flanc gauche : raccord avant de la conduite, gros flexible vers le collecteur, boyau blanc au sol. */
export function boyauxConduite() {
  const g = G(), o = { ...POSE, tours: 160 };
  g.add(tracer(PC.avant, PC.portique, R.G, { mat: C.boyauP, droit: 0.25, via: [[0.555, YP + 0.125, -0.755], [0.605, YP + 0.25, -0.61], [0.545, YP + 0.39, -0.46]] }));
  g.add(brancher(PC.arriere, PC.collecteur, 0.0385, { ...o, mat: C.conduite, mou: 1.0, via: [[-1.95, 0.84, -0.8], [-2.08, 0.6, -0.78]] }));
  g.add(brancher(PC.te, prise([-2.35, sol + 0.022, -1.18], [1, 0, 0.0]), R.g, { ...o, mat: C.boyauB, mou: 1.03, versA: [0, -1, -0.3], via: [[-1.0, 0.55, -1.0], [-1.02, 0.1, -1.12], [-1.3, 0.02, -1.24], [-1.9, 0.02, -1.22]] }));
  g.add(T(S.cyl(0.021, 0.05, C.acierB, { axis: 'x', seg: 18 }), [-2.375, sol + 0.022, -1.18]), T(S.nut(0.044, 0.02, C.acierB, { axis: 'x' }), [-2.41, sol + 0.026, -1.18]));
  return [piece('29', g, [0, 0, -0.6], { noLabel: true })];
}
export const TOUS = [boyauxTete, boyauxMat, faisceaux, boyauxPlateau, boyauxConduite];
