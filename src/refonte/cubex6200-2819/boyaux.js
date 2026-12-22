// Boyaux de l'unité 2819, de vrai raccord à vrai raccord (_commun/raccords.js), tombant par leur poids.
import { S, THREE, G, T, V, bloc, vis, fondre, tx, conge } from '../cubex-mri-5200/outils.js';
import { versAxe } from '../cubex-mri-5200/outils.js';
import { brancher, gaine, raccord, prise, prisePosee } from '../_commun/raccords.js';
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
  return G(a.objet, b.objet, etiqueter(spirale ? spiralee(p, r, mat) : gaine(p, r, mat), circuit));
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
/** Lien : ruban de caoutchouc serré autour d'un paquet de boyaux. */
const lien = (p, d, R, L = 0.03) => { const g = G(S.shell(R + 0.003, R, L, 'rubber', { seg: 24 })); versAxe(V(p), V(d).normalize()).decompose(g.position, g.quaternion, g.scale); return G(g); };
/** Plaque de passage au bas du cadre avant, côté gauche (photo 8 : raccords à la file). */
const [jx, jy, jz] = JONCTION, PASS = Array.from({ length: 12 }, (_, i) => [jy + (i < 6 ? 0.03 : -0.03), jz - 0.03 - (i % 6) * 0.052]);
const passHaut = [0.054, 0.11, 0.162, 0.21, 0.262].map((d) => prise([jx, jy + 0.112, jz - d], [0, 1, 0]));
const passDos = [0, 1, 2].map((i) => prise([jx - 0.03, jy + 0.091, jz - 0.075 - i * 0.075], [-1, 0, 0]));   // dos du même bloc
const passage = () => fondre(G(bloc(jx - 0.006, jx + 0.006, jy - 0.07, jy + 0.07, jz - 0.33, jz + 0.02, C.bati, 0.002), bloc(jx - 0.05, jx + 0.006, jy - 0.07, jy + 0.07, jz + 0.008, jz + 0.02, C.bati, 0.002), bloc(jx - 0.03, jx + 0.03, jy + 0.07, jy + 0.112, jz - 0.3, jz - 0.02, C.noir, 0.004), ...PASS.map(([y, z]) => T(S.cyl(0.0125, 0.05, C.acierB, { axis: 'x', seg: 14 }), [jx, y, z])), ...PASS.map(([y, z]) => T(S.nut(0.032, 0.012, C.acierB, { axis: 'x' }), [jx + 0.012, y, z]))));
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
  const CREUX = [0.02, 0.11, 0.05, 0.16, 0.0, 0.08], PAQ = [[-0.018, 0.034], [0.018, 0.034], [-0.034, 0], [0.034, 0], [-0.018, -0.034], [0.018, -0.034]], cL = [1.72, 1.52, -0.53];
  PM.jonctionBas.forEach((p, i) => {
    const [y1, z1] = PASS[i], c = CREUX[i], [ex, ez] = PAQ[i];
    g.add(tracer(q(p), passAv(i), R.t, { circuit: [`mat-${i + 1}`, `Mât, ligne ${i + 1}`, 'Plaque de jonction du mât', 'Plaque de passage du cadre avant'], mat: i % 2 ? C.boyau : C.boyauP, lissage: 8,
      via: [[cL[0] + ex, cL[1], cL[2] + ez], [1.76 + ex, 1.22 - c * 0.4, -0.6 - i * 0.025], [1.71 + ex + c * 0.25, 1.01 - c, (z1 - 0.64 - i * 0.025) / 2], [1.56 + c * 0.2, 0.92 - c * 1.05, z1 + 0.01]] }));
  });
  g.add(lien(cL, [0.06, -1, -0.05], 0.052));
  g.add(bloc(cL[0] - 0.012, cL[0] + 0.012, cL[1] - 0.012, cL[1] + 0.012, cL[2] + 0.05, -0.384, C.acierB, 0.002));
  // Cinq boyaux de trois grosseurs, du flanc gauche au bloc du cadre avant (photos 1, 8 et 11) : gerbe serrée contre le mât, couronnes
  // inégales qui se croisent, puis retombée appuyée au bord de la table d'extension (x 1,46 à 1,495 ; z -0,46), l'une sur l'autre.
  const BORD = [[1.476, -0.481], [1.455, -0.514], [1.443, -0.476], [1.49, -0.516], [1.42, -0.5]], COURONNE = [[-0.34, 0.25, -0.43], [-0.12, 0.19, -0.33], [-0.26, 0.17, -0.24], [-0.2, 0, -0.29], [-0.44, 0.33, -0.36]];
  PM.dos.forEach((p, i) => {
    const r = DOS[i][2], a = q(p), [x0, y0] = a.p.toArray(), f = passHaut[i], [dx, h, dz] = COURONNE[i], [bx, bz] = BORD[i], by = 1.62 - (i % 3) * 0.1;
    g.add(tracer(a, f, r, { circuit: [`dos-${i + 1}`, `Dos du mât, ligne ${i + 1}`, 'Flanc gauche du mât', 'Bloc du cadre avant'], mat: i % 2 ? C.boyau : C.boyauP, versA: h ? [dx, h, -Math.hypot(dx, h)] : null, lissage: 16,
      via: [...(h ? [[x0 + dx * 0.62, y0 + h, -0.42 + dz * 0.72]] : []), [x0 + dx, y0 + h * 0.5 - (h ? 0 : 0.09), -0.42 + dz], [x0 + dx * 0.96, y0 - 0.2, -0.42 + dz * 0.93], [(x0 + dx) * 0.6 + bx * 0.4, 2.0 - (i % 2) * 0.05, (dz - 0.42) * 0.55 + bz * 0.45], [bx, by, bz], [f.p.x * 0.45 + bx * 0.55, 1.4, bz * 0.6 + f.p.z * 0.4]] }));
  });
  // Derrière la plaque : quatre boyaux couchés au bord du plateau jusqu'à la banque de mise en place (photo 8)
  for (let i = 0; i < 4; i++) { const y = PORTS_MISE[i].p.y, z = PASS[i + 1][1]; g.add(tracer(PORTS_MISE[i], passAr(i + 1), R.d, { circuit: [`mise-${i + 1}`, `Mise en place, tranche ${i + 2}`, 'Banque de mise en place', 'Plaque de passage du cadre avant'], mat: i % 2 ? C.boyau : C.boyauP, versB: [-0.7, 0.7, 0], lissage: 12, via: [[0.18, y - 0.005, -0.225 + i * 0.012], [0.32, 0.995 + i * 0.028, -0.19 - i * 0.015], [0.56, 1.09 + i * 0.014, -0.27 - i * 0.03], [0.82, 1.22 - (i % 2) * 0.03, -0.5 - i * 0.045], [1.1, 1.18 - (i % 3) * 0.02, z + 0.02]], droit: 0.5 })); }
  return [piece('32', g, [0.5, 0.2, -0.4])];
}
/** Boyaux du plateau, rangés avec la banque F09.16 : banque, bloc à cartouche, pompes (photos 4 à 6). */
export function boyauxPlateau() {
  const g = G(), pompe = [[MOT.x - 0.1, MOT.x + 0.1, YP + 0.17, MOT.y + 0.13, 0.02, 0.6]], o = { ...POSE, sol: YP };
  // Six retours : dessous du bloc noir, à plat sous les pompes, puis montée en éventail à la banque
  PF.bas.forEach((p, i) => g.add(brancher(p, PB[[1, 3, 4, 5, 6, 0][i]][0], [0.0175, R.t, 0.0175, R.t, 0.0175, R.t][i], { ...o, circuit: [`retour-${i + 1}`, `Retour de la banque de forage, ligne ${i + 1}`, `Banque de forage, section ${[2, 4, 5, 6, 7, 1][i]}`, 'Bloc noir du réservoir'], mat: i % 2 ? C.boyau : C.boyauP, mou: 1.02, boites: pompe, via: [[p.p.x, 1.12, p.p.z], [p.p.x + 0.035, YP + 0.14, p.p.z - 0.01], [-0.96, YP + 0.05, 0.1 + i * 0.036], [-0.8, YP + 0.024, 0.1 + i * 0.034], [-0.5, YP + 0.05, 0.1 + i * 0.03], [-0.28, 1.0 + i * 0.03, 0.16 + i * 0.012], [-0.1, 1.08 + i * 0.04, 0.3]] })));
  // Quatre grands arcs du haut de la banque, par-dessus les pompes, vers le bloc noir
  [...PF.haut, ...PF.devant].forEach((p, i) => { const zp = p.p.z, e = (i % 2) * 0.03; g.add(tracer(PB[8 - (i >> 1)][i % 2], p, i < 2 ? R.g : 0.0175, { circuit: [`haut-${i + 1}`, `Haut de la banque de forage, ligne ${i + 1}`, `Banque de forage, section ${9 - (i >> 1)}`, 'Bloc noir du réservoir'], mat: i % 2 ? C.boyauP : C.boyau, via: i < 2
    ? [[-0.01 + e, 1.46, 0.27], [-0.13, 1.54 + e, 0.2], [-0.5, 1.71 + e, 0.18 + e], [-0.86, 1.79 + e, zp], [-1.05, 1.76 + e * 0.5, zp]]
    : [[-0.01 + e, 1.41, 0.28], [-0.14, 1.47 + e, 0.23 + e], [-0.46, 1.57 + e, 0.32 + e], [-0.72, 1.525 + e, zp + 0.02]] })); });
  // Cinq départs de la seconde colonne vers le mât : ils plongent derrière la banque, passent sous le portique, puis sur la glissière
  // avec ceux de la mise en place, jusqu'à la plaque du cadre avant (photos 5, 6 et 8 ; attribution des sections supposée).
  [1, 3, 4, 5, 6].forEach((n, i) => { const A = PB[n][1], y = A.p.y, B = i < 2 ? passAr(i ? 5 : 0) : passDos[i - 2], z = B.p.z;
    g.add(tracer(A, B, R.t, { circuit: [`mat-forage-${i + 1}`, `Forage, vers le mât, ligne ${i + 1}`, `Banque de forage, section ${n + 1}`, 'Plaque de passage du cadre avant'], mat: i % 2 ? C.boyauP : C.boyau, versB: [-0.7, 0.7, 0], lissage: 12, droit: 0.6,
      via: [[0.1, y - 0.01, 0.38 - i * 0.012], [0.2, 0.97 + i * 0.035, 0.24 - i * 0.02], [0.36, 1.0 + i * 0.034, 0.1 - i * 0.03], [0.58, 1.13 + i * 0.018, -0.05 - i * 0.035], [0.84, 1.27 - (i % 2) * 0.03, -0.36 - i * 0.04], [1.1, 1.24 - (i % 3) * 0.02, z + 0.03]] })); });
  // Pompes : aspirations en gaine spirale depuis les tubes d'acier, refoulements vers le bloc couché, drain blanc
  PP.aspi.forEach((p, i) => g.add(tracer(PORTS_TUBES[i], p, i ? 0.028 : 0.034, { spirale: true, circuit: [`aspi-${i + 1}`, i ? 'Aspiration, petite pompe' : 'Aspiration, grosse pompe', 'Réservoir, tube du pan incliné', i ? 'Petite pompe' : 'Grosse pompe'], mat: C.boyauP, via: [], droit: 0.3 })));
  PP.ref.forEach((p, i) => g.add(brancher(p, PORTS_BLOC[i], R.t, { ...o, circuit: [`refoul-${i + 1}`, i ? 'Refoulement, petite pompe' : 'Refoulement, grosse pompe', i ? 'Petite pompe' : 'Grosse pompe', 'Bloc de valves couché'], mat: C.boyauP, matRaccord: i ? 'zinc' : C.acierB, versA: [1, 0.15, 0.3], mou: 1.02, boites: pompe, via: [[MOT.x + 0.16, MOT.y + 0.15, 0.5 + i * 0.13], [MOT.x + 0.3, YP + 0.1, 0.66 + i * 0.05], [-0.25, YP + 0.05, 0.74 + i * 0.04]] })));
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
