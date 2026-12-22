// Unité 2877 : boyaux de la tête en vrac, sans gaine (photos 1 à 5). Ils quittent l'arrière de la tête, se couchent sur la
// poutre du côté hydraulique (−Z), sont liés près de son bout arrière, bouclent au-dessus, puis pendent jusqu'au plancher et filent à la
// console. Branchements du schéma hydraulique (page 4.14).
import * as THREE from 'three';
import { prise, raccord, gaine } from '../_commun/raccords.js';
import { trace, boitesDe } from '../stm-1500/pose-boyau.js';
import { RAYON } from '../stm-1500/foreuse/boyaux.js';
import { BOUT_ARRET } from '../stm-1500/foreuse/mat.js';
import { outilsPose, obstacles, k } from '../_machines/stm.js';
import { capuchon, VERS_26A } from '../_machines/stm-place.js';
import { filin } from '../_machines/stm-mat.js';
import { peinture } from '../_machines/peinture.js';

const ID = 'stm1500-2877', V = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));
export function faisceau(pose, W) {
  const { O, console: C, orif, obs, rot } = W, M = (q) => O.m(O.mat(q)), T = (q) => O.m(O.tete(q)), sup = (q) => O.m(O.support(q));
  const autour = [...obs.traineau, ...obs.support, ...obs.poutre, ...obs.tete], y = 0.03;
  const drain = prise(T([494, 1408, -349]), O.dir([0, 1, 0]));
  const LIEN = 1880;
  const APPUI = (z) => sup([655, 735, z]); // deux des boyaux reviennent sous le mât et reposent au bout du support (photos 1 et 2)
  const ARC = ([x, y, z]) => [-75, -40, 0, 40, 75].map((a) => [x - 0.13 * Math.sin((a * Math.PI) / 180), y - 0.13 * (1 - Math.cos((a * Math.PI) / 180)), z]);
  // Voie de chaque boyau sous le lien (y, z du mât) ; hauteur de sa boucle ; chute (x, z du monde) ; couloir au sol.
  const V4 = {
    ROT_A: { r: RAYON[16], lien: [989, -238], boucle: 265, dz: 0, pendu: APPUI(-552), pose: [0.02, -0.98] },
    ROT_B: { r: RAYON[16], lien: [989, -194], boucle: 180, dz: 40, chute: [1.0, -0.62], pose: [0.62, -0.96] },
    DRAIN: { r: RAYON[8], lien: [1022, -232], boucle: 330, dz: -20, pendu: APPUI(-590), pose: [-0.12, -1.2] },
    MANDRIN: { r: RAYON[8], lien: [1022, -202], boucle: 225, dz: 20, chute: [0.93, -0.56], pose: [0.78, -0.98] },
  };
  /** Haut de la boucle au-dessus de la poutre : le boyau, raide, ne s'y couche pas (photo 1). */
  const BOUCLE = (q) => M([LIEN + 210, 990 + q.boucle * 0.75, -300 + q.dz]);
  /** Boyau en deux tracés, d'un côté et de l'autre du lien. */
  const mene = (n, A, B, via, fin, circuit, { versA = null, raccordA = {}, mou1 = 1.03, mou2 = 1.04 } = {}) => {
    const q = V4[n], a1 = raccord(A, q.r, { vers: versA, ...raccordA }), b1 = raccord(B, q.r);
    const L = M([LIEN, ...q.lien]), D = V(O.dir([1, 0.05, 0])), autres = () => W.poses.flatMap(boitesDe);
    const s1 = trace(`${ID}/${n}-1`, a1, { p: V(L), d: D.clone().negate() }, q.r, { via: [...via.map(T), M([1330, q.lien[0] + 90, q.lien[1] - 10]), M([1560, q.lien[0] + 8, q.lien[1]])], boites: autour, mou: mou1, courbe: 9, souple: 6 });
    const s2 = trace(`${ID}/${n}-2`, { p: V(L), d: D }, b1, q.r, { via: [BOUCLE(q), M([LIEN + 350, 950 + q.boucle * 0.6, -420 + q.dz]), ...(q.pendu ? [[1.17, 1.3, -0.52], [0.98, 1.02 - q.dz * 0.002, -0.54], [0.66, 1.08, -0.56], ...ARC(q.pendu), [q.pendu[0] - 0.16, 0.5, -0.66]] : [[q.chute[0], 1.0, q.chute[1]], [q.chute[0] - 0.05, 0.3, q.chute[1] - 0.15]]), [q.pose[0], y, q.pose[1]], ...fin], colliers: [BOUCLE(q), ...(q.pendu ? ARC(q.pendu) : [])], boites: () => [...autour, ...W.fixes, ...autres()], mou: mou2, courbe: 9, souple: 6 });
    const pts = [...s1.slice(0, -1), ...s2], g = new THREE.Group(), t = gaine(pts, q.r);
    Object.assign(t.userData, { circuit: circuit[0], circuitLabel: circuit[1], circuitFrom: circuit[2], circuitTo: circuit[3] });
    g.add(t, a1.objet, b1.objet); g.userData.points = s2; g.userData.rayon = q.r; W.poses.push(g);
    return g;
  };
  // ---------------- lignes de la foreuse, posées avant les boyaux de la tête qui les recouvrent
  const sous = [...obs.support, ...obs.poutre];
  W.ligne('INCL_A', orif('DF1_1_-1'), RAYON[8], VERS_26A.INCL_A);
  W.ligne('WIRE_LINE', orif('DF1_0_-1'), RAYON[10], VERS_26A.WIRE_LINE);
  // Avance : l'orifice avant est devant le support, l'autre au-dessus de son ouverture.
  W.ligne('AVANCE_A', orif('AVANCE_A'), RAYON[12], { boites: sous, courbe: 9, via: [[1.225, 0.14, -2.2], [1.15, y, -1.85], [0.6, y, -1.62], [-0.1, y, -1.48], [-0.7, y, -1.15], [-0.92, y, -0.8], [-0.9, 0.22, -0.56], [-0.82, 0.36, -0.36], [-0.72, 0.44, -0.18]] });
  W.ligne('AVANCE_B', orif('AVANCE_B'), RAYON[12], { boites: sous, courbe: 9, via: [[1.29, 0.1, -2.2], [1.25, y, -1.66], [0.94, y, -1.15], [0.7, y, -0.78], [0.42, 0.05, -0.64], [0.28, 0.28, -0.57], [0.17, 0.5, -0.4], [0.0, 0.6, -0.22], sup([-310, 480, -150]), sup([-332, 600, -135])] });
  // Serre-tiges : même orifice que sur l'unité 2873 (dessus du corps).
  W.ligne('SERRE', prise(M([-515, 1383, 0]), O.dir([0, 1, 0])), RAYON[8], { boites: [...sous, ...obs.tete], versB: [0.2, 0, -1], courbe: 10, via: [[1.25, 0.7, -2.45], [1.2, 0.2, -2.3], [0.9, y, -2.05], [0.2, y, -1.85], [-0.5, y, -1.75], [-1.0, y, -1.35], [-1.2, 0.05, -1.0], [-1.42, 0.35, -0.72], [-1.6, 0.8, -0.45], [-1.57, 0.93, -0.2]] });

  // ---------------- boyaux de la tête ; le premier posé est dessous
  const L = W.LIGNES, dos = (A, e) => [[A.p[0] - 0.2 + e, y, -1.75], [A.p[0] - 0.02 + e * 0.3, 0.1, A.p[2] + 0.55], [A.p[0], A.p[1] * 0.7, A.p[2] + 0.3]], cons = (n) => `Console : coupleur ${L[n][3]}`;
  const tete = (n, A, via, o) => { const c = C.an(L[n][0]); return mene(n, A, c, via, dos(c, o.e), [L[n][1], L[n][2], cons(n), L[n][4]], o); };
  const rotation = new THREE.Group(), nu = { adapt: false };
  rotation.add(tete('ROT_B', rot[1], [[960, 1400, -190], [1120, 1250, -190]], { e: 0, raccordA: nu }), tete('ROT_A', rot[0], [[980, 1390, -480], [1160, 1210, -330]], { e: 0.05, raccordA: nu }));
  const fin = prise([-0.1, 0.019, -2.35], [0.35, 0, 1]);
  const petits = [
    mene('DRAIN', drain, fin, [[660, 1540, -350], [860, 1500, -335], [1100, 1300, -270]], [[0.2, y, -1.7]], ['drain', 'Drain du moteur de rotation', 'Tête : moteur de rotation, drain du carter', 'Bout non visible sur les photos (bouchon posé au sol)'], { versA: O.dir([1, 0, 0]) }),
    tete('MANDRIN', orif('MANDRIN'), [[420, 1445, -30], [650, 1480, -110], [900, 1420, -180], [1120, 1250, -200]], { e: 0, raccordA: nu, mou2: 1.02 }),
  ];
  petits[0].add(capuchon(fin, RAYON[8]));
  // Cordelette nouée autour du paquet (photo-4).
  const cord = peinture('cordelette-2877', 'plastic', 0x8a4a30);
  for (const dx of [0, 9]) { const l = []; for (let i = 0; i <= 28; i++) { const a = (i / 28) * 2 * Math.PI; l.push(M([LIEN + dx, 1002 + 38 * Math.sin(a), -216 + 52 * Math.cos(a)])); } rotation.add(filin(l, 0.004, cord, 6)); }
  { const l = []; for (let i = 0; i <= 28; i++) { const a = (i / 28) * 2 * Math.PI; l.push(sup([648, 726 + 34 * Math.sin(a), -566 + 62 * Math.cos(a)])); } rotation.add(filin(l, 0.004, cord, 6)); }
  return { rotation, petits };
}

/** Fil de l'arrêt d'urgence (photos 1 à 3) : de l'interrupteur au bout du mât, une boucle, retour sous l'aile basse, puis au sol. */
export function cableInterrupteur(pose) {
  const { traineau, support } = obstacles(pose, { inverse: true }), boites = [...traineau, ...support];
  const O = outilsPose(pose), M = (q) => O.m(O.mat(q)), r = 0.0085, A = prise(M(BOUT_ARRET), O.dir([1, 0, 0])), B = prise([-0.35, 0.016, -2.2], [0.2, 0, 1]);
  const a1 = raccord(A, r), b1 = raccord(B, r), D = V(O.dir([-0.75, -0.16, -0.62])).normalize(), S0 = V(M([1540, 636, 195]));
  const l = [[1640, 846, 275], [1760, 868, 285], [1900, 900, 296], [2080, 860, 290], [2230, 830, 296], [2310, 770, 292], [2270, 700, 288], [2120, 672, 286], [1850, 664, 288], [1660, 655, 270]].map(M).map(V);
  const s = trace(`${ID}/ARRET`, { p: S0, d: D }, b1, r, { via: [M([1400, 590, 0]), [0.6, 1.0, -0.4], [0.6, 0.5, -0.62], [0.42, 0.02, -0.95], [-0.1, 0.02, -1.5]], mou: 1.03, courbe: 8, boites, souple: 6 });
  const g = new THREE.Group(); g.add(gaine([a1.p, a1.p.clone().addScaledVector(a1.d, 0.03), ...l, ...s], r, 'hose', { pas: 2.6 }), a1.objet, b1.objet, capuchon(B, r));
  return g;
}
