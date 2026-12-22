// Unité 2877 : boyaux de la tête sans gaine, en paquet sanglé (photos 1 à 5). Ils quittent la tête, montent serrés du côté hydraulique
// (−Z) jusqu'au lien pâle, font chacun leur boucle, redescendent sanglés et tordus, puis s'étalent en tas au plancher et filent à la
// console. Branchements du schéma hydraulique (page 4.14) ; drain du moteur au coupleur libre SETUP 2 (supposé).
import * as THREE from 'three';
import { prise, raccord, gaine } from '../_commun/raccords.js';
import { trace, boitesDe } from '../stm-1500/pose-boyau.js';
import { RAYON } from '../stm-1500/foreuse/boyaux.js';
import { BOUT_ARRET } from '../stm-1500/foreuse/mat.js';
import { outilsPose, obstacles, k } from '../_machines/stm.js';
import { capuchon, VERS_26A } from '../_machines/stm-place.js';
import { serrer } from '../_machines/gaines.js';
import { prisesBoite } from './ajouts.js';
import { PIV } from '../stm-1500/foreuse/traineau.js';
import { peinture } from '../_machines/peinture.js';

const ID = 'stm1500-2877', V = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));
const RAD = Math.PI / 180, RAY = { ROT_A: RAYON[16], ROT_B: RAYON[16], DRAIN: RAYON[8], MANDRIN: RAYON[8] }, NOMS = Object.keys(RAY), PLACES = serrer(Object.values(RAY));
/** Sangles du paquet, de la tête au plancher : centre, sens du boyau, torsion du paquet (degrés), aisance (1 : serré). */
const sangles = (M, O) => {
  const s = [
    [M([1150, 1195, -385]), O.dir([1, -0.12, -0.2]), 0, 1.05], [M([1300, 1160, -418]), O.dir([1, -0.1, -0.22]), 55, 1.15], [M([1450, 1150, -455]), O.dir([0.9, 0.42, -0.22]), 120, 1.05],
    [M([1200, 950, -690]), [0.12, -1, -0.12], 200, 1.15], [[0.16, 0.98, -0.77], [-0.1, -1, 0.02], 290, 1.3], [[0.07, 0.5, -0.82], [0.12, -1, -0.2], 350, 1.75],
  ];
  return s.map(([c, t, tour, aise]) => {
    const T = V(t).normalize(), U = new THREE.Vector3(0, 0, 1).addScaledVector(T, -T.z).normalize(), W = T.clone().cross(U), q = Math.cos(tour * RAD), w = Math.sin(tour * RAD);
    const en = (x, y) => V(c).addScaledVector(U, (x * q - y * w) * aise).addScaledVector(W, (x * w + y * q) * aise);
    return { c: V(c), t: T, U, W, tour, aise, au: (n) => en(...PLACES[NOMS.indexOf(n)]) };
  });
};
/** Sangle de caoutchouc tendue autour du paquet (photos 4 et 5) : enveloppe des boyaux, largeur en m. */
function sangle(q, largeur, matiere) {
  const N = 40, P = [], I = [], r = Object.values(RAY), c = Math.cos(q.tour * RAD), s = Math.sin(q.tour * RAD);
  const pl = PLACES.map(([x, y]) => [(x * c - y * s) * q.aise, (x * s + y * c) * q.aise]), h = (a) => Math.max(...pl.map(([x, y], i) => x * Math.cos(a) + y * Math.sin(a) + r[i])) + 0.0015;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * 2 * Math.PI, d = (h(a + 0.02) - h(a - 0.02)) / 0.04, x = h(a) * Math.cos(a) - d * Math.sin(a), y = h(a) * Math.sin(a) + d * Math.cos(a), n = [Math.cos(a) * 0.003, Math.sin(a) * 0.003];
    for (const [e, z] of [[0, -0.5], [1, -0.46], [1, 0.46], [0, 0.5]]) P.push(...q.c.clone().addScaledVector(q.U, x + n[0] * e).addScaledVector(q.W, y + n[1] * e).addScaledVector(q.t, z * largeur + 0.004 * Math.sin(a * 2 + q.tour)).toArray());
    if (i) for (let j = 0; j < 3; j++) { const u = (i - 1) * 4 + j; I.push(u, u + 4, u + 1, u + 1, u + 4, u + 5); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const o = new THREE.Mesh(g, matiere); o.userData.noEdges = true; return o;
}
export function faisceau(pose, W) {
  const { O, console: C, orif, obs, rot } = W, M = (q) => O.m(O.mat(q)), T = (q) => O.m(O.tete(q)), sup = (q) => O.m(O.support(q));
  const autour = [...obs.traineau, ...obs.support, ...obs.poutre, ...obs.tete], y = 0.03, B = sangles(M, O), tete0 = W.poses.length;
  // Plaque passe-boyaux à huit trous du flanc −Z (page 1.3).
  const PASSE = { b: [0.525, 0.55, 0.75, 0.89, -0.545, -0.23], c: PIV.map((v) => v * k), a: O.a };
  const drain = prise(T([494, 1408, -349]), O.dir([0, 1, 0]));
  // Boucle de chaque boyau au-dessus de la troisième sangle (hauteur, écart) et tas au pied du paquet (x, z du monde).
  const V4 = {
    ROT_A: { haut: 0.3, ecart: 0.04, tas: [[0.02, -1.0], [-0.34, -1.3], [0.02, -1.68]] },
    ROT_B: { haut: 0.24, ecart: -0.015, tas: [[0.26, -1.06], [0.68, -1.24], [0.42, -1.66]] },
    DRAIN: { haut: 0.34, ecart: 0.0, tas: [[-0.12, -0.96], [-0.52, -1.16], [-0.36, -1.66], [0.3, -1.98]] },
    MANDRIN: { haut: 0.22, ecart: 0.09, tas: [[0.32, -0.94], [0.16, -1.36], [0.62, -1.62]] },
  };
  /** Boyau en trois tracés : la tête et les trois premières sangles, la boucle, puis la chute, le tas et la console. */
  const mene = (n, A, D, via, fin, circuit, { versA = null, raccordA = {} } = {}) => {
    const q = V4[n], r = RAY[n], a1 = raccord(A, r, { vers: versA, ...raccordA }), b1 = raccord(D, r), S = B.map((s) => s.au(n)), inv = (v) => v.clone().negate();
    const bas = () => W.poses.flatMap((g, i) => boitesDe(g).filter((b) => i < tete0 + 5 || b[2] < 0.25));
    const s1 = trace(`${ID}/${n}-1`, a1, { p: S[2], d: inv(B[2].t) }, r, { via: [...via.map(T), S[0], S[1]], colliers: [S[0], S[1]], boites: [...autour, PASSE], mou: 1.02, courbe: 8, souple: 6 });
    // Boucle au-dessus de la troisième sangle : le paquet raidi la tient debout (photos 4 et 5), elle ne s'affaisse pas.
    const X0 = S[3].clone().sub(S[2]).setY(0).normalize(), A0 = S[2].clone().lerp(S[3], 0.45).setY(S[2].y + q.haut).add(V([0.05 + q.ecart, 0, q.ecart * 0.5])), av = (p, d, h) => p.clone().addScaledVector(d, h);
    const arc = (u, w, c, d) => [new THREE.CubicBezierCurve3(S[2], av(S[2], B[2].t, u), av(A0, X0, -c), A0), new THREE.CubicBezierCurve3(A0, av(A0, X0, d), av(S[3], B[3].t, -w), S[3])].flatMap((q0, i) => q0.getSpacedPoints(16).slice(i));
    const serre = (p) => { let m = 9; for (let i = 1; i + 1 < p.length; i++) { const e = p[i].clone().sub(p[i - 1]), f = p[i + 1].clone().sub(p[i]); m = Math.min(m, e.length() / Math.max(1e-4, e.angleTo(f))); } return m; };
    // Des galbes possibles, celui qui plie le moins le boyau.
    let s2 = null, large = 0;
    for (const u of [0.12, 0.17, 0.22, 0.28]) for (const w of [0.2, 0.3, 0.4]) for (const c of [0.08, 0.12, 0.16]) for (const d of [0.08, 0.12, 0.16]) { const p = arc(u, w, c, d), m = serre(p); if (m > large) { large = m; s2 = p; } }
    const s3 = trace(`${ID}/${n}-3`, { p: S[3], d: B[3].t }, b1, r, { via: [S[4], S[5], ...q.tas.map(([x, z]) => [x, y, z]), ...fin], colliers: [S[4], S[5]], boites: () => [...autour, ...W.fixes, PASSE, ...bas()], mou: 1.02, courbe: 9, souple: 6 });
    const g = new THREE.Group(), t = gaine([...s1, ...s2.slice(1), ...s3.slice(1)], r);
    Object.assign(t.userData, { circuit: circuit[0], circuitLabel: circuit[1], circuitFrom: circuit[2], circuitTo: circuit[3] });
    g.add(t, a1.objet, b1.objet); g.userData.points = s3; g.userData.rayon = r; W.poses.push(g);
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
  const L = W.LIGNES, dos = (A, e) => [[A.p[0] - 0.2 + e, y, -1.95], [A.p[0] - 0.02 + e * 0.3, 0.1, A.p[2] + 0.5], [A.p[0], A.p[1] * 0.7, A.p[2] + 0.28]], cons = (n) => `Console : coupleur ${n}`;
  const tete = (n, A, via, o) => { const c = C.an(L[n][0]); return mene(n, A, c, via, dos(c, o.e), [L[n][1], L[n][2], cons(L[n][3]), L[n][4]], o); };
  const rotation = new THREE.Group(), nu = { adapt: false }, SD = C.an('SETUP_2');
  rotation.add(tete('ROT_B', rot[1], [[960, 1445, -195], [1050, 1370, -270]], { e: 0, raccordA: nu }), tete('ROT_A', rot[0], [[960, 1445, -505], [1050, 1360, -450]], { e: 0.05, raccordA: nu }));
  const petits = [
    mene('DRAIN', drain, SD, [[680, 1560, -420], [900, 1400, -400]], [[0.95, y, -2.12], [1.3, 0.12, -2.3], [1.35, 0.55, -2.46]], ['drain', 'Drain du moteur de rotation : tête → console', 'Tête : moteur de rotation, drain du carter', 'Console : coupleur SETUP 2 (supposé)'], { versA: O.dir([1, 0, -0.6]) }),
    tete('MANDRIN', orif('MANDRIN'), [[420, 1445, -30], [600, 1470, -120], [860, 1360, -260]], { e: 0, raccordA: nu }),
  ];
  // Sangles brunes du paquet et lien pâle au départ de la boucle (photos 4 et 5).
  const brun = peinture('sangle-2877', 'rubber', 0x8f4a31), pale = peinture('lien-2877', 'plastic', 0xb9b3a2, null, { roughness: 0.8 });
  [[0, 0.034, brun], [1, 0.034, brun], [2, 0.022, pale], [3, 0.03, brun], [4, 0.03, brun]].forEach(([i, l, m]) => rotation.add(sangle(B[i], l, m)));
  return { rotation, petits };
}

/**
 * Fil de l'arrêt d'urgence (pages 1.13 et 1.13.1, photos 1 à 3) : de l'interrupteur au bout du mât, une boucle, retour sous la poutre
 * jusqu'à l'entrée PULL CORD de la boîte UM-064-1310S, puis de la boîte à la boîte de jonction de la console.
 */
export function cableInterrupteur(pose, W) {
  const { traineau, support, poutre } = obstacles(pose, { inverse: true }), boites = [...traineau, ...support];
  const O = outilsPose(pose), M = (q) => O.m(O.mat(q)), r = 0.0085, nu = { adapt: false }, P = prisesBoite(), pr = (q) => prise(M(q.p), O.dir(q.d));
  const a1 = raccord(prise(M(BOUT_ARRET), O.dir([1, 0, 0])), r), b1 = raccord(pr(P.cordon), r, nu), D = V(O.dir([-0.75, -0.16, -0.62])).normalize(), S0 = V(M([1540, 636, 195]));
  const l = [[1640, 846, 275], [1760, 868, 285], [1900, 900, 296], [2080, 860, 290], [2230, 830, 296], [2310, 770, 292], [2270, 700, 288], [2120, 672, 286], [1850, 664, 288], [1660, 655, 270]].map(M).map(V);
  const s = trace(`${ID}/ARRET`, { p: S0, d: D }, b1, r, { via: [M([1400, 540, 40]), M([1150, 490, -200]), M([960, 600, -480]), M([740, 800, -410])], mou: 1.0, courbe: 8, boites: [...boites, ...poutre, { b: [0.36, 0.6, 0.549, 0.65, -0.43, 0.43], c: PIV.map((v) => v * k), a: O.a }], souple: 6 });
  const g = new THREE.Group(), au = (q) => W.console.au(q);
  g.add(gaine([a1.p, a1.p.clone().addScaledVector(a1.d, 0.03), ...l, ...s], r, 'hose', { pas: 2.6 }), a1.objet, b1.objet);
  // De la boîte à un presse-étoupe libre du dessous de la boîte de jonction (dos de la console).
  const r2 = 0.0105, c1 = raccord(pr(P.console), r2, nu), pe = au([0.205, 0.768, -0.449]), d1 = raccord(prise(pe, [0, -1, 0]), r2, nu);
  const t = trace(`${ID}/ARRET-CONSOLE`, c1, d1, r2, { via: [[-0.74, 0.62, -0.62], [-0.8, 0.25, -0.8], [-0.72, 0.03, -1.1], [-0.35, 0.03, -1.62], [0.15, 0.03, -2.0], [0.62, 0.03, -2.3], [pe[0], 0.12, -2.55], [pe[0], 0.45, -2.76]], mou: 1.02, courbe: 9, boites: () => [...boites, ...poutre, ...W.fixes, ...W.poses.flatMap(boitesDe).filter((b) => b[2] < 0.4)], souple: 6 });
  g.add(gaine(t, r2, 'hose', { pas: 2.6 }), c1.objet, d1.objet);
  for (const [n, t0] of [['garde', RAYON[12]], ['vitesse', RAYON[12]]]) g.add(capuchon(pr(P[n]), t0));
  return g;
}
