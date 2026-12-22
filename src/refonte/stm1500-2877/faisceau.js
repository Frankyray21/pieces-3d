// Unité 2877 : boyaux de la tête en vrac, sans gaine (photos 1 à 5). Ils quittent l'arrière de la tête, se couchent sur la
// poutre du côté hydraulique (−Z), sont liés près de son bout arrière, bouclent au-dessus, puis pendent jusqu'au plancher.
import * as THREE from 'three';
import { prise, raccord, corde, gaine } from '../_commun/raccords.js';
import { orificesMoteur, outilsPose, k } from '../_machines/stm.js';
import { capuchon } from '../_machines/stm-place.js';
import { filin } from '../_machines/stm-mat.js';
import { peinture } from '../_machines/peinture.js';

const V = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));
export function faisceau(pose, place) {
  const { poseur: P, orifices: or, console: C } = place, O = outilsPose(pose), M = (q) => O.m(O.mat(q)), T = (q) => O.m(O.tete(q));
  const c = [-0.482, 0.597], g = -pose.relevage * k, h = (pose.avance - pose.relevage) * k, B = (b, d) => ({ b: [b[0] + d, b[1] + d, ...b.slice(2)], c, a: O.a });
  // Poutre (dessus réel à 965 mm, rails compris), table, mandrin, transmission et moteur, serrés de près.
  const autour = [...place.boites.slice(0, 8), B([-0.95, 2.24, 0.70, 0.966, -0.272, 0.272], g), B([-0.36, 0.52, 0.86, 1.03, -0.4, 0.4], h), B([0.02, 0.42, 1.03, 1.4, -0.16, 0.16], h), B([-0.2, 0.37, 1.05, 1.5, -0.52, -0.18], h), B([0.37, 0.56, 1.17, 1.4, -0.46, -0.24], h), B([0.54, 0.74, 1.17, 1.48, -0.46, -0.24], h)];
  const [ma, mb] = orificesMoteur(pose), mandrin = or.MANDRIN[0], drain = prise(T([494, 1408, -349]), O.dir([0, 1, 0]));
  const sol2 = place.boites.slice(13).filter((b) => !b.b && b[0] < 1.6); // console et bloc du longeron
  const LIEN = 1880, sol = 0.028;
  const APPUI = (z) => O.m(O.support([655, 735, z])); // deux des boyaux reviennent sous le mât et reposent au bout du support (photos 1 et 2)
  const ARC = ([x, y, z]) => [-75, -40, 0, 40, 75].map((a) => [x - 0.13 * Math.sin((a * Math.PI) / 180), y - 0.13 * (1 - Math.cos((a * Math.PI) / 180)), z]);
  // Voie de chaque boyau sous le lien (y, z du mât) ; hauteur de sa boucle ; chute (x, z du monde) ; couloir au sol.
  const V4 = {
    ROT_A: { r: 0.0205, lien: [989, -238], boucle: 265, dz: 0, pendu: APPUI(-552), pose: [0.02, -0.98] },
    ROT_B: { r: 0.0205, lien: [989, -194], boucle: 180, dz: 40, chute: [1.0, -0.56], pose: [0.62, -0.9] },
    DRAIN: { r: 0.0125, lien: [1022, -232], boucle: 330, dz: -20, pendu: APPUI(-590), pose: [-0.12, -1.2] },
    MANDRIN: { r: 0.0125, lien: [1022, -202], boucle: 225, dz: 20, chute: [0.93, -0.5] },
  };
  const mene = (n, A, Bp, via, fin, circuit, o = {}) => {
    const q = V4[n], a1 = raccord(A, q.r, { vers: o.versA }), b1 = raccord(Bp, q.r, o.raccordB || {});
    const L = M([LIEN, ...q.lien]), D = V(O.dir([1, 0.05, 0]));
    const s1 = corde(a1, { p: V(L), d: D.clone().negate() }, q.r, { via: [...via.map(T), M([1330, q.lien[0] + 90, q.lien[1] - 10]), M([1560, q.lien[0] + 8, q.lien[1]])], boites: autour, mou: o.mou1 || 1.03, courbe: 9, tours: 240 });
    const s2 = corde({ p: V(L), d: D }, b1, q.r, { via: [M([LIEN + 200, 1000 + q.boucle, -250 + q.dz]), M([LIEN + 340, 950 + q.boucle * 0.6, -390 + q.dz]), ...(q.pendu ? [[1.17, 1.3, -0.52], [0.98, 1.02 - q.dz * 0.002, -0.54], [0.66, 1.08, -0.56], ...ARC(q.pendu), [q.pendu[0] - 0.16, 0.5, -0.66]] : [[q.chute[0], 1.0, q.chute[1]], ...(q.pose ? [[q.chute[0] - 0.05, 0.3, q.chute[1] - 0.05]] : [])]), ...(q.pose ? [[q.pose[0], sol, q.pose[1]]] : []), ...fin], colliers: q.pendu ? ARC(q.pendu) : o.tenus || [], boites: [...autour, ...sol2], mou: o.mou2 || 1.04, courbe: 9, tours: 260 });
    return P.coucher([...s1.slice(0, -1), ...s2], q.r, { a1, b1, circuit, enjambe: true });
  };
  const rotation = new THREE.Group(), dos = (A, e) => [[A.p.x - 0.35 + e, sol, -1.75], [A.p.x - 0.1 + e * 0.5, sol, A.p.z + 0.5]];
  // Le premier posé est dessous.
  const cr = C.orif('ROT_A'), cb = C.orif('ROT_B');
  mene('ROT_B', mb, cb, [[960, 1400, -190], [1120, 1250, -190]], dos(cb, 0.05), ['rotation', 'Rotation B', 'Console', 'Moteur de rotation']);
  mene('ROT_A', ma, cr, [[980, 1390, -480], [1160, 1210, -330]], dos(cr, 0.2), ['rotation', 'Rotation A', 'Console', 'Moteur de rotation']);
  const s = place.bloc.sortie('PRESSION_3');
  const petits = [
    mene('DRAIN', drain, prise([-0.1, 0.019, -2.35], [0.35, 0, 1]), [[660, 1540, -350], [860, 1500, -335], [1100, 1300, -270]], [[0.2, sol, -1.7]], ['drain', 'Drain du moteur de rotation', 'Moteur de rotation', 'Bout non visible sur les photos'], { versA: O.dir([1, 0, 0]) }),
    mene('MANDRIN', mandrin, s, [[420, 1445, -30], [650, 1480, -110], [900, 1420, -180], [1120, 1250, -200]], [[s.p.x, 0.78, s.p.z - 0.01], [s.p.x, 0.6, s.p.z]], ['mandrin', 'Ouverture du mandrin', 'Mandrin', 'Bloc de raccords du traîneau'], { mou2: 0.92, tenus: [[s.p.x, 0.78, s.p.z - 0.01], [s.p.x, 0.62, s.p.z]] }),
  ];
  petits[0].add(capuchon(prise([-0.1, 0.019, -2.35], [0.35, 0, 1]), 0.0125));
  // Cordelette nouée autour du paquet (photo-4).
  const cord = peinture('cordelette-2877', 'plastic', 0x8a4a30);
  for (const dx of [0, 9]) { const l = []; for (let i = 0; i <= 28; i++) { const a = (i / 28) * 2 * Math.PI; l.push(M([LIEN + dx, 1002 + 38 * Math.sin(a), -216 + 52 * Math.cos(a)])); } rotation.add(filin(l, 0.004, cord, 6)); }
  { const l = []; for (let i = 0; i <= 28; i++) { const a = (i / 28) * 2 * Math.PI; l.push(O.m(O.support([648, 726 + 34 * Math.sin(a), -566 + 62 * Math.cos(a)]))); } rotation.add(filin(l, 0.004, cord, 6)); }
  return { rotation, petits };
}

/** Fil de l'arrêt d'urgence (photos 1 à 3) : de l'interrupteur au bout du mât, une boucle, retour sous l'aile basse, puis au sol. */
export function cableInterrupteur(pose, dx, boites) {
  const O = outilsPose(pose), M = (q) => O.m(O.mat(q)), r = 0.0085, A = prise(M([1395 + 379 + dx, 858, 352]), O.dir([1, 0, 0])), B = prise([-0.35, 0.016, -2.2], [0.2, 0, 1]);
  const a1 = raccord(A, r), b1 = raccord(B, r), D = V(O.dir([-0.75, -0.16, -0.62])).normalize(), S0 = V(M([1540, 636, 195]));
  const l = [[1720, 905, 330], [1900, 900, 296], [2080, 860, 290], [2230, 830, 296], [2310, 770, 292], [2270, 700, 288], [2120, 672, 286], [1850, 664, 288], [1660, 655, 270]].map(M).map(V);
  const s = corde({ p: S0, d: D }, b1, r, { via: [M([1400, 590, 0]), [0.6, 1.0, -0.4], [0.6, 0.5, -0.62], [0.42, 0.02, -0.95], [-0.1, 0.02, -1.5]], mou: 1.03, courbe: 8, boites });
  const g = new THREE.Group(); g.add(gaine([a1.p, a1.p.clone().addScaledVector(a1.d, 0.03), ...l, ...s], r, 'hose', { pas: 2.6 }), a1.objet, b1.objet, capuchon(B, r));
  return g;
}
