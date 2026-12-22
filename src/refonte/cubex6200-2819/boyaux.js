// Boyaux de l'unité 2819, de vrai raccord à vrai raccord (_commun/raccords.js), tombant par leur poids.
import { S, THREE, G, T, V, bloc, vis, fondre, tz, soud, conge } from '../cubex-mri-5200/outils.js';
import { brancher, gaine, raccord, corde, prise, prisePosee } from '../_commun/raccords.js';
import { sangle } from '../cubex-mri-6200/sangle.js';
import { C, piece } from './matieres.js';
import { SOL, PLATEAU, MAT, JONCTION } from './accroches.js';
import { PRISES as PM, DOS, poseMat, MONTEE } from './orion.js';
import { PORTS_POMPES as PP, PORTS_BANQUE as PB, PORTS_BLOC, PORTS_MISE, PORTS_TUBES, PORTS_FILTRE as PF, PORTS_CONDUITE as PC, PORT_ROULEAU, BL, MOT } from './ajouts.js';

const YP = PLATEAU.y, sol = SOL;
const R = { q: 0.0095, d: 0.0115, t: 0.0155, g: 0.0195, G: 0.026, X: 0.0335 };
const POSE = { sol, matRaccord: C.embout, tours: 130 };
/** Boyau raide (tresse d'acier) tracé par des points de passage, vrais raccords aux deux bouts : anses et arcs des photos. */
function tracer(A, B, r, { via, mat, versA = null, versB = null, droit = 1, circuit = null, lissage = 4, spirale = false }) {
  const a = raccord(A, r, { vers: versA, mat: C.embout }), b = raccord(B, r, { vers: versB, mat: C.embout }), l = (o) => [1.5, 3, 5].map((k) => o.p.clone().addScaledVector(o.d, k * droit * r));
  // Plis adoucis : le tracé s'arrondit, les bouts restent dans l'axe des douilles.
  const c = new THREE.CatmullRomCurve3([a.p, ...l(a), ...via.map(V), ...l(b).reverse(), b.p], false, 'centripetal'), n = Math.max(16, Math.round(c.getLength() / (1.5 * r))), p = c.getSpacedPoints(n), m = new THREE.Vector3();
  for (let t = 0; t < lissage; t++) for (let i = 2; i < n - 1; i++) p[i].lerp(m.copy(p[i - 1]).add(p[i + 1]).multiplyScalar(0.5), 0.5);
  const g = G(a.objet, b.objet, etiqueter(spirale ? spiralee(p, r, mat) : gaine(p, r, mat), circuit)); g.userData.ligne = p; return g;
}
/** Gaine spiralée : tube à nervures arrondies, serrées comme sur la photo 5 (gros boyau sous les pompes). */
function spiralee(p, r, mat) {
  const c = new THREE.CatmullRomCurve3(p.map(V), false, 'centripetal'), n = 4 * Math.round(c.getLength() / (0.5 * r)), k = 16, geo = new THREE.TubeGeometry(c, n, r, k, false), a = geo.attributes.position, o = new THREE.Vector3(), w = new THREE.Vector3();
  for (let i = 0; i <= n; i++) { c.getPointAt(i / n, o); const e = [1.05, 1.02, 0.93, 1.02][i % 4]; for (let j = 0; j <= k; j++) { const q = i * (k + 1) + j; w.fromBufferAttribute(a, q).sub(o).multiplyScalar(e).add(o); a.setXYZ(q, w.x, w.y, w.z); } }
  geo.computeVertexNormals(); geo.userData.edgeAngle = 70;
  const m = new THREE.Mesh(geo, mat); m.userData.noEdges = true; return m;
}
/** Circuit d'un boyau, montré au clic : [id, nom, de, à]. */
function etiqueter(m, c) { if (c) { const [id, nom, de, a] = c; Object.assign(m.userData, { circuit: id, circuitLabel: nom, circuitFrom: de, circuitTo: a }); } return m; }
/** Plaque de passage au bas du cadre avant, côté gauche (photo 8 : raccords à la file). */
const [jx, jy, jz] = JONCTION, PASS = Array.from({ length: 12 }, (_, i) => [jy + (i < 6 ? 0.03 : -0.03), jz - 0.03 - (i % 6) * 0.052]);
const passHaut = [0.054, 0.11, 0.162, 0.21, 0.262].map((d) => prise([jx, jy + 0.112, jz - d], [0, 1, 0]));
const passDos = [0, 1, 2].map((i) => prise([jx - 0.03, jy + 0.091, jz - 0.075 - i * 0.075], [-1, 0, 0]));   // dos du même bloc
/**
 * Barrette portée : platine boulonnée à la joue de la glissière (z -0,655), barre debout, équerre pleine soudée dessous et dessus. La
 * photo 8 montre les raccords à la file au bas du cadre ; la forme de l'équerre est supposée.
 */
const passage = () => {
  const m = C.bati, w = C.soudure, z0 = -0.655, z1 = jz - 0.33, zp = z0 - 0.0127;
  const eq = (y, e) => T(tz([[jx - 0.125, 0], [jx - 0.006, 0], [jx - 0.006, zp - z1 - 0.012], [jx - 0.03, zp - z1 - 0.012]], e, m, { bevel: 0.0015 }), [0, y, zp], [-Math.PI / 2, 0, 0]);
  return fondre(G(bloc(jx - 0.006, jx + 0.006, jy - 0.07, jy + 0.07, z1, z0, m, 0.002),
    tz(conge([[jx - 0.15, jy - 0.1, 0.015], [jx + 0.012, jy - 0.1, 0.01], [jx + 0.012, jy + 0.08, 0.01], [jx - 0.15, jy + 0.08, 0.015]]), 0.0127, m, { z: (z0 + zp) / 2, bevel: 0.0015 }), vis([[jx - 0.125, jy - 0.075, zp], [jx - 0.125, jy + 0.055, zp], [jx - 0.045, jy + 0.055, zp]], 0.0159, { axis: '-z', m: C.boulon }),
    eq(jy - 0.064, 0.01), bloc(jx - 0.03, jx + 0.006, jy - 0.07, jy + 0.07, z1, z1 + 0.01, m, 0.002),
    soud([[jx + 0.0065, jy - 0.065, zp - 0.001], [jx + 0.0065, jy + 0.065, zp - 0.001]], 0.01, w), soud([[jx - 0.008, jy - 0.058, zp - 0.01], [jx - 0.008, jy - 0.058, z1 + 0.012]], 0.0085, w), soud([[jx - 0.12, jy - 0.058, zp - 0.001], [jx - 0.012, jy - 0.058, zp - 0.001]], 0.0095, w),
    bloc(jx - 0.03, jx + 0.03, jy + 0.07, jy + 0.112, jz - 0.3, jz - 0.02, C.noir, 0.004), ...PASS.map(([y, z]) => T(S.cyl(0.0125, 0.05, C.acierB, { axis: 'x', seg: 14 }), [jx, y, z])), ...PASS.map(([y, z]) => T(S.nut(0.032, 0.012, C.acierB, { axis: 'x' }), [jx + 0.012, y, z]))));
};
const passAv = (i) => prise([jx + 0.025, ...PASS[i]], [1, 0, 0]), passAr = (i) => prise([jx - 0.025, ...PASS[i]], [-1, 0, 0]);

/** 28 : six boyaux de la tête : quatre aux moteurs de rotation, l'air au joint tournant, l'avance au chariot. */
export function boyauxTete(api, { incl = MAT.incl, montee = MONTEE } = {}) {
  const M = poseMat(incl, montee), q = (p) => prisePosee(p, M), v = (p) => V(p).applyMatrix4(M), g = G();
  // Anse par-dessus la tête, vers la gauche du mât, collier du chariot, puis chute jusqu'à la plaque de jonction.
  PM.moteurs.forEach((p, i) => {
    const [x, , z] = p.p.toArray(), [bx, by, bz] = PM.bras[i], [jx2, , jz2] = PM.jonctionHaut[i].p.toArray(), loin = i < 2, h = 3.46 + (i % 2) * 0.035, e = (i % 2) * 0.03;
    g.add(tracer(q(p), q(PM.jonctionHaut[i]), R.t, { circuit: [`tete-${i + 1}`, `Rotation, moteur ${i < 2 ? 'droit' : 'gauche'}, voie ${i % 2 ? 'B' : 'A'}`, 'Moteur de rotation de la tête', 'Plaque de jonction du mât'], mat: i % 2 ? C.boyau : C.boyauP,
      via: [...(loin ? [v([x - 0.005, h - 0.04, z - 0.07]), v([x - 0.02, h + 0.02, 0.0]), v([x - 0.06, h - 0.02, -0.22]), v([bx + 0.06, h - 0.15, bz + 0.09])] : [v([x - 0.01, h - 0.09, z - 0.07]), v([bx + 0.06, h - 0.12, bz + 0.07])]),
        v([bx, by + 0.14, bz]), v(PM.bras[i]), v([bx - 0.01, by - 0.2, bz - 0.01]), v([0.24 + e, 2.3, -0.57 - (i >> 1) * 0.06]), v([(jx2 + 0.16) / 2 + 0.05, 1.96, jz2 - 0.07])] }));
  });
  g.add(tracer(q(PM.air), q(PM.jonctionHaut[5]), R.G, { circuit: ['tete-air', 'Air de forage', 'Joint tournant de la tête', 'Plaque de jonction du mât'], mat: C.boyauP, versA: [-0.2, 0.75, -0.7], via: [v([0.49, 3.42, -0.3]), v([0.46, 3.32, -0.56]), v([0.42, 2.95, -0.72]), v([0.35, 2.5, -0.77]), v([0.15, 2.12, -0.65])] }));
  // Vérin d'avance : le petit boyau sort entre les poutres sous le chariot, passe devant la poutre gauche et descend à la plaque
  g.add(tracer(q(PM.avance[0]), q(PM.jonctionHaut[4]), R.d, { circuit: ['tete-avance', "Vérin d'avance", "Vérin d'avance", 'Plaque de jonction du mât'], mat: C.boyau, versA: [0.7, -0.7, -0.4], lissage: 10, via: [v([0.13, 2.15, -0.2]), v([0.215, 2.06, -0.29]), v([0.22, 1.97, -0.38]), v([0.14, 1.88, -0.445])] }));
  return [piece('28', g, [0.9, 0.5, -0.6])];
}
/** 12 : boyaux du bas du mât : mors, bloc de gauche, pivot, vérin d'appui. */
export function boyauxMat(api, { incl = MAT.incl, montee = MONTEE } = {}) {
  const M = poseMat(incl, montee), q = (p) => prisePosee(p, M), v = (p) => V(p).applyMatrix4(M), g = G(), o = { ...POSE, sol: false };
  g.add(tracer(q(PM.mors[0]), q(PM.blocGauche[0]), R.q, { circuit: ['mors-a', 'Vérin du mors, voie A', 'Bloc de gauche de la table', 'Vérin du mors'], mat: C.boyauP, via: [v([0.52, 0.74, 0.235]), v([0.45, 0.79, 0.25]), v([0.385, 0.74, 0.262])] }));
  g.add(tracer(q(PM.pivot), q(PM.mors[1]), R.q, { circuit: ['mors-b', 'Vérin du mors, voie B', 'Pivot du mors', 'Vérin du mors'], mat: C.boyau, via: [v([0.93, 0.62, 0.07]), v([0.9, 0.7, 0.2]), v([0.74, 0.79, 0.32]), v([0.6, 0.76, 0.37])] }));
  g.add(tracer(q(PM.blocGauche[1]), q(PM.appui[0]), R.q, { circuit: ['appui-bas', "Vérin d'appui, bas", 'Bloc de gauche de la table', "Vérin d'appui"], mat: C.boyauP, droit: 0.4, via: [v([0.355, 0.72, 0.345]), v([0.36, 0.7, 0.47]), v([0.375, 0.58, 0.57]), v([0.34, 0.6, 0.61]), v([0.27, 0.7, 0.57])] }));
  // Haut de l'appui : boucle qui pend entre le fût et la poutre, bloc du flanc droit
  g.add(brancher(q(PM.appui[1]), q(PM.flanc), R.q, { ...o, circuit: ['appui-haut', "Vérin d'appui, haut", "Vérin d'appui", 'Bloc du flanc droit du mât'], mat: C.boyauP, mou: 1.0, via: [v([0.21, 2.55, 0.56]), v([0.23, 2.2, 0.55]), v([0.14, 2.02, 0.49]), v([0.03, 2.1, 0.44])] }));
  return [piece('12', g, [0.9, 0.3, 0.3])];
}
/** 32 : du flanc gauche du mât au sol, puis au cadre avant ; et de la banque de mise en place au cadre avant. */
export function faisceaux(api, { incl = MAT.incl, montee = MONTEE } = {}) {
  const M = poseMat(incl, montee), q = (p) => prisePosee(p, M), g = G(passage());
  // Six boyaux qui longent le mât, liés, puis filent vers la plaque du cadre avant ; le ventre de chacun est inégal (photos 1, 8 et 13)
  const CREUX = [0.02, 0.11, 0.05, 0.16, 0.0, 0.08], PAQ = [[-0.018, 0.034], [0.018, 0.034], [-0.034, 0], [0.034, 0], [-0.018, -0.034], [0.018, -0.034]], cL = [1.72, 1.52, -0.53], paquet = [];
  PM.jonctionBas.forEach((p, i) => {
    const [y1, z1] = PASS[i], c = CREUX[i], [ex, ez] = PAQ[i];
    const b = tracer(q(p), passAv(i), R.t, { circuit: [`mat-${i + 1}`, `Mât, ligne ${i + 1}`, 'Plaque de jonction du mât', 'Plaque de passage du cadre avant'], mat: i % 2 ? C.boyau : C.boyauP, lissage: 8,
      via: [[cL[0] + ex, cL[1], cL[2] + ez], [1.76 + ex, 1.22 - c * 0.4, -0.6 - i * 0.025], [1.71 + ex + c * 0.25, 1.01 - c, (z1 - 0.64 - i * 0.025) / 2], [1.56 + c * 0.2, 0.92 - c * 1.05, z1 + 0.01]] }); g.add(b); paquet.push([b.userData.ligne, R.t]);
  });
  g.add(sangle(paquet, cL, 0.03, C.acierB));
  g.add(bloc(cL[0] - 0.012, cL[0] + 0.012, cL[1] - 0.012, cL[1] + 0.012, cL[2] + 0.05, -0.384, C.acierB, 0.002));
  // Écheveau du flanc gauche (photos 1 et 8) : cinq boyaux lourds de cinq grosseurs. Chacun sort de la poutre, monte en couronne d'un
  // plan, d'une largeur et d'une hauteur à lui (deux font un tour de plus), retombe par son poids au droit du bloc du cadre avant,
  // où une sangle les serre, et descend presque droit dans son raccord.
  const COUR = [   // azimut du plan (degrés), demi-largeur, demi-hauteur, relevé du centre, tours de plus
    [55, 0.33, 0.38, 0.0, 0], [74, 0.27, 0.27, -0.05, 1], [38, 0.22, 0.31, 0.03, 1], [88, 0.29, 0.2, -0.04, 0], [62, 0.42, 0.27, 0.04, 0]];
  const SG = [1.375, 1.7, -0.79], TAS = [[-0.02, -0.017], [0.024, -0.02], [0.002, 0.0185], [0.0385, 0.017], [-0.036, 0.025]], lignes = [];
  PM.dos.forEach((p, i) => {
    const r = DOS[i][2], a = q(p), f = passHaut[i], [az, R1, H2, dy, plus] = COUR[i], u = [-Math.cos((az * Math.PI) / 180), -Math.sin((az * Math.PI) / 180)], n = [-u[1], u[0]], via = [];
    const x0 = a.p.x, z0 = a.p.z - (i ? 0.07 + 2 * r : 0.155), y0 = a.p.y + dy, fin = 200 + 360 * plus;
    for (let t = i ? 52 : 66; t <= fin; t += 24) { const k = t / fin, e = 1 - 0.16 * plus * k, A = (t * Math.PI) / 180, d = R1 * (1 - Math.cos(A) * e), g2 = 0.055 * plus * (k - 0.3) + 0.02 * Math.sin(A * 1.5 + i * 2); via.push([x0 + u[0] * d + n[0] * g2, y0 + H2 * e * Math.sin(A) - 0.03 * k, z0 + u[1] * d + n[1] * g2]); }
    const der = via.at(-1), s0 = [SG[0] + TAS[i][0], SG[1], SG[2] + TAS[i][1]];
    via.push([der[0] * 0.45 + s0[0] * 0.55, (der[1] + SG[1]) / 2 + 0.04, der[2] * 0.45 + s0[2] * 0.55], [s0[0], SG[1] + 0.05, s0[2]], s0, [s0[0], SG[1] - 0.05, s0[2]], [f.p.x * 0.5 + s0[0] * 0.5 + 0.02 * Math.sin(i * 2.4), 1.42, f.p.z * 0.55 + s0[2] * 0.45]);
    const b = tracer(a, f, r, { circuit: [`dos-${i + 1}`, `Dos du mât, ligne ${i + 1}`, 'Flanc gauche du mât', 'Bloc du cadre avant'], mat: [C.boyauN, C.boyauP, C.boyau, C.boyauN, C.boyauG][i], lissage: 14, via }); g.add(b); lignes.push([b.userData.ligne, r]);
  });
  g.add(sangle(lignes, SG, 0.034, C.acierB));
  // Derrière la plaque : quatre boyaux couchés au bord du plateau jusqu'à la banque de mise en place (photo 8)
  for (let i = 0; i < 4; i++) { const y = PORTS_MISE[i].p.y, z = PASS[i + 1][1]; g.add(tracer(PORTS_MISE[i], passAr(i + 1), R.d, { circuit: [`mise-${i + 1}`, `Mise en place, tranche ${i + 2}`, 'Banque de mise en place', 'Plaque de passage du cadre avant'], mat: i % 2 ? C.boyau : C.boyauP, versB: [-0.7, 0.7, 0], lissage: 12, via: [[0.18, y - 0.005, -0.225 + i * 0.012], [0.32, 0.995 + i * 0.028, -0.19 - i * 0.015], [0.56, 1.09 + i * 0.014, -0.27 - i * 0.03], [0.82, 1.22 - (i % 2) * 0.03, -0.5 - i * 0.045], [1.1, 1.18 - (i % 3) * 0.02, z + 0.02]], droit: 0.5 })); }
  return [piece('32', g, [0.5, 0.2, -0.4])];
}
/** Boyaux du plateau, rangés avec la banque F09.16 : banque, bloc à cartouche, pompes (photos 4 à 6). */
export function boyauxPlateau() {
  const g = G(), pompe = [[MOT.x - 0.1, MOT.x + 0.1, YP + 0.17, MOT.y + 0.13, 0.02, 0.6]], o = { ...POSE, sol: YP };
  // Six retours : dessous du bloc noir, à plat sous les pompes, puis montée en éventail à la banque
  // Grosseurs, teintes et courbes mêlées (photos 4 et 5) : caoutchouc neuf ou poudreux, tresse d'acier, boyau blanchâtre
  PF.bas.forEach((p, i) => g.add(brancher(p, PB[[1, 3, 4, 5, 6, 0][i]][0], [0.0195, 0.0135, 0.0175, 0.0155, 0.019, 0.0145][i], { ...o, circuit: [`retour-${i + 1}`, `Retour de la banque de forage, ligne ${i + 1}`, `Banque de forage, section ${[2, 4, 5, 6, 7, 1][i]}`, 'Bloc noir du réservoir'], mat: [C.boyauN, C.tresse, C.boyauP, C.boyau, C.boyauN, C.boyauB][i], mou: 1.02, boites: pompe, via: [[p.p.x, 1.12, p.p.z], [p.p.x + 0.035, YP + 0.14, p.p.z - 0.01], [-0.96, YP + 0.05, 0.1 + i * 0.036], [-0.8, YP + 0.024, 0.1 + i * 0.034], [-0.5, YP + 0.05 + [0, 0.03, 0.01, 0.045, 0, 0.02][i], 0.1 + [0.02, 0, 0.075, 0.05, 0.14, 0.12][i]], [-0.28, 1.0 + [0.02, 0.1, 0.05, 0.16, 0.2, -0.03][i], 0.16 + [0.03, -0.01, 0.045, 0, 0.055, 0.08][i]], [-0.1, 1.08 + [0.02, 0.09, 0.07, 0.17, 0.2, -0.06][i], 0.3 + [0.02, -0.02, 0.03, -0.01, 0.02, 0.05][i]]] })));
  // Quatre grands arcs du haut de la banque, par-dessus les pompes, vers le bloc noir
  // Deux gros (l'un gainé en spirale) et deux moyens : hauteurs inégales, ils se couchent l'un sur l'autre avant la banque (photo 5).
  [...PF.haut, ...PF.devant].forEach((p, i) => { const zp = p.p.z, col = i < 2 ? i : 3 - i; g.add(tracer(PB[8 - (i >> 1)][col], p, [0.0215, 0.0185, 0.0155, 0.0175][i], { spirale: i === 1, circuit: [`haut-${i + 1}`, `Haut de la banque de forage, ligne ${i + 1}`, `Banque de forage, section ${9 - (i >> 1)}`, 'Bloc noir du réservoir'], lissage: 7, mat: [C.boyauN, C.boyauP, C.boyau, C.boyauG][i], via: [
    [[-0.01, 1.455, 0.29], [-0.1, 1.5, 0.2], [-0.33, 1.61, 0.13], [-0.62, 1.7, 0.13], [-0.9, 1.725, 0.17], [-1.05, 1.7, zp - 0.004]],
    [[0.04, 1.462, 0.27], [-0.06, 1.55, 0.19], [-0.3, 1.695, 0.2], [-0.6, 1.8, 0.235], [-0.9, 1.81, 0.275], [-1.06, 1.755, zp]],
    [[0.03, 1.405, 0.3], [-0.09, 1.445, 0.235], [-0.36, 1.535, 0.27], [-0.62, 1.555, 0.35], [-0.82, 1.5, zp]],
    [[-0.05, 1.41, 0.32], [-0.2, 1.475, 0.29], [-0.45, 1.5, 0.375], [-0.68, 1.485, 0.435], [-0.85, 1.455, zp]]][i] })); });
  // Cinq départs de la seconde colonne vers le mât : ils plongent derrière la banque, passent sous le portique, puis sur la glissière
  // avec ceux de la mise en place, jusqu'à la plaque du cadre avant (photos 5, 6 et 8 ; attribution des sections supposée).
  [1, 3, 4, 5, 6].forEach((n, i) => { const A = PB[n][1], y = A.p.y, B = i < 2 ? passAr(i ? 5 : 0) : passDos[i - 2], z = B.p.z;
    g.add(tracer(A, B, [0.0175, 0.0135, 0.0155, 0.0175, 0.0145][i], { circuit: [`mat-forage-${i + 1}`, `Forage, vers le mât, ligne ${i + 1}`, `Banque de forage, section ${n + 1}`, 'Plaque de passage du cadre avant'], mat: [C.boyauN, C.boyauG, C.boyauP, C.boyau, C.tresse][i], versB: [-0.7, 0.7, 0], lissage: 12, droit: 0.6,
      via: [[0.1, y - 0.01, 0.38 - i * 0.012], [0.2, 0.97 + i * 0.035, 0.24 - i * 0.02], [0.36, 1.0 + [0, 0.05, 0.055, 0.12, 0.13][i], 0.1 - [0.02, 0, 0.075, 0.06, 0.13][i]], [0.58, 1.13 + [0.015, 0, 0.05, 0.035, 0.08][i], -0.05 - [0.02, 0.06, 0.05, 0.13, 0.125][i]], [0.84, 1.27 - (i % 2) * 0.03, -0.36 - i * 0.04], [1.1, 1.24 - (i % 3) * 0.02, z + 0.03]] })); });
  // Pompes : aspirations en gaine spirale depuis les tubes d'acier, refoulements vers le bloc couché, drain blanc
  PP.aspi.forEach((p, i) => g.add(tracer(PORTS_TUBES[i], p, i ? 0.028 : 0.034, { spirale: true, circuit: [`aspi-${i + 1}`, i ? 'Aspiration, petite pompe' : 'Aspiration, grosse pompe', 'Réservoir, tube du pan incliné', i ? 'Petite pompe' : 'Grosse pompe'], mat: C.boyauP, via: [], droit: 0.3 })));
  PP.ref.forEach((p, i) => g.add(brancher(p, PORTS_BLOC[i], R.t, { ...o, circuit: [`refoul-${i + 1}`, i ? 'Refoulement, petite pompe' : 'Refoulement, grosse pompe', i ? 'Petite pompe' : 'Grosse pompe', 'Bloc de valves couché'], mat: i ? C.tresse : C.boyau, matRaccord: i ? 'zinc' : C.acierB, versA: [1, 0.15, 0.3], mou: 1.02, boites: pompe, via: [[MOT.x + 0.16, MOT.y + 0.15, 0.5 + i * 0.13], [MOT.x + 0.3, YP + 0.1, 0.66 + i * 0.05], [-0.25, YP + 0.05, 0.74 + i * 0.04]] })));
  g.add(tracer(PORTS_FILTRE_DRAIN, PP.drain, 0.0175, { circuit: ['drain', 'Drain des pompes', 'Pompes', 'Bloc noir du réservoir'], mat: C.boyauB, droit: 0.7, lissage: 8, via: [[-0.86, 1.42, 0.55], [-0.8, 1.29, 0.68], [-0.765, 1.14, 0.765]] }));
  return [piece('F09.16', g, [0.1, 0.4, 0.6], { noLabel: true })];
}
const PORTS_FILTRE_DRAIN = prise([BL.x + 0.07, BL.y + 0.05, 0.52], [1, 0, 0]);
/** Boyaux du flanc gauche : raccord avant de la conduite, gros flexible vers le collecteur, boyau blanc au sol. */
export function boyauxConduite() {
  const g = G(), o = { ...POSE, tours: 160 };
  g.add(tracer(PC.avant, PC.portique, R.G, { circuit: ['gris-avant', 'Conduite grise, bout avant', 'Conduite grise du flanc gauche', 'Portique'], mat: C.boyauP, versA: [1, 0.2, 1], versB: [0, -1, -0.7], droit: 0.35, lissage: 10, via: [[0.57, YP + 0.13, -0.66]] }));
  g.add(brancher(PC.arriere, PC.collecteur, 0.0385, { ...o, circuit: ['gris-arriere', 'Conduite grise, bout arrière', 'Conduite grise du flanc gauche', 'Collecteur sous la cage'], mat: C.conduite, mou: 1.0, via: [[-1.95, 0.84, -0.8], [-2.08, 0.6, -0.78]] }));
  // Boyau blanc : du té, il pend entre le vérin et le réservoir et rejoint le rouleau (photos 10 et 11) ; rien au sol
  g.add(tracer(PC.te, PORT_ROULEAU, R.g, { circuit: ['blanc', 'Boyau blanc', 'Té de la conduite grise', 'Rouleau pendu à la cage'], mat: C.boyauB, versA: [-0.35, -1, 0], lissage: 10, droit: 0.6, via: [[-1.15, 0.6, -0.885], [-1.38, 0.4, -0.88], [-1.68, 0.29, -0.87], [-1.93, 0.29, -0.875]] }));
  return [piece('29', g, [0, 0, -0.6], { noLabel: true })];
}
export const TOUS = [boyauxTete, boyauxMat, faisceaux, boyauxPlateau, boyauxConduite];
