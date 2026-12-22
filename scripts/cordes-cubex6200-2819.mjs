// Boyaux et câbles de l'unité 2819 : orifices et passages de départ d'après ses photos (voir cordes-cubex6200.mjs).
import * as THREE from 'three';
import { ASPIRATIONS, ATTACHES, ORIFICES as O, TETE, platine, surPlaque } from '../src/models/cubex-mri-6200/implantation.js';
import { ARRIVEE, BLOC, COFFRET, DRAINS, EXTINCTEUR, FORAGE, NEZ, VANNE, dosDuMat, etoupeJ, etoupeJAvant, extincteur, flancDuMat, sectionForage, sortieRetour, traversee } from '../src/models/cubex6200-2819/orifices.js';
import { coudeLisse } from '../src/models/cubex-mri-6200/boyaux.js';

export const SANS = ['23'];
const cable = (q) => ({ ...q, genre: 'cable' }), enfile = (q) => ({ p: q.p.toArray ? q.p.toArray() : q.p, d: q.d.toArray ? q.d.toArray() : q.d, genre: 'enfile' });

export default function boyaux(root) {
  const T = [], pose = (h) => T.push(h);
  // Orifices du mât Orion : ceux du type, amenés par les échelles de l'unité (le mât est allongé, la tête garde sa forme).
  const f14 = root.children.find((c) => c.userData.partRef === 'F14'), tete = f14.children.find((c) => c.userData.partRef === '1');
  const orion = (q, c = null) => {
    const l = new THREE.Vector3(q.p[1] - 0.42, q.p[0] - 3.6, -q.p[2]);
    if (c) l.applyMatrix4(new THREE.Matrix4().compose(c.position, c.quaternion, new THREE.Vector3(1, 1, 1)).invert()).applyMatrix4(c.matrixWorld); else l.applyMatrix4(f14.matrixWorld);
    return { p: l.toArray().map((x) => +x.toFixed(4)), d: q.d };
  };

  // ---- Aspirations : bagues du réservoir → pompes (photo du côté droit : coudes d'acier, boyaux enfilés, colliers).
  pose({ nom: 'aspiration 71', r: 0.036, a: enfile(coudeLisse(...ASPIRATIONS[71])), b: enfile(O.aspiration71), court: 1 });
  pose({ nom: 'aspiration 28', r: 0.030, a: enfile(coudeLisse(...ASPIRATIONS[28])), b: enfile(O.aspiration28), court: 1 });
  // ---- Refoulements : pompe 71 → banque de forage ; pompe 28 → banque de réglage, entre le moteur et la banque.
  pose({ nom: 'refoulement 71', r: 0.015, a: O.refoulement71, b: FORAGE.pression, mou: 1.0 });
  pose({ nom: 'refoulement 28', r: 0.015, a: O.refoulement28, b: O.reglagePression, via: [[1.52, 1.18, 0.5], [1.72, 1.12, 0.1]], mou: 1.0 });
  // ---- Bloc de décharge au pied de la banque de forage.
  pose({ nom: 'décharge', r: 0.011, a: BLOC.dessus, b: FORAGE.decharge, via: [[1.52, 1.15, 0.58], [1.62, 1.42, 0.55]], mou: 1.0 });
  // ---- Retours : descendent du bloc des retours derrière les aspirations, passent sous les pompes (photo 6).
  const sous = (i) => { const x = sortieRetour(i).p[0]; return [[x, 1.2, 0.44], [x + 0.03, 0.98, 0.37], [x + 0.16, 0.83, 0.34]]; };
  pose({ nom: 'retour décharge', r: 0.0125, a: sortieRetour(5), b: BLOC.retour, sol: 0.782, via: [...sous(5), [1.2, 0.8, 0.45]], mou: 1.0 });
  pose({ nom: 'retour forage', r: 0.0125, a: sortieRetour(4), b: FORAGE.retour, sol: 0.782, via: [...sous(4), [1.2, 0.8, 0.4], [1.55, 0.83, 0.45]], mou: 1.0 });
  pose({ nom: 'retour réglage', r: 0.0125, a: sortieRetour(3), b: O.reglageRetour, sol: 0.782, via: [...sous(3), [1.25, 0.8, 0.33], [1.62, 0.8, 0.12], [1.86, 0.86, -0.18]], mou: 1.0 });
  pose({ nom: 'retour drain 71', r: 0.009, a: sortieRetour(6), b: { ...DRAINS[71], vers: [-1, 0, 0] }, via: [[0.84, 1.2, 0.42], [0.87, 0.95, 0.36]], mou: 1.0 });
  pose({ nom: 'blanc drain 28', r: 0.0125, a: sortieRetour(7), b: { ...DRAINS[28], vers: [-1, 0, 0] }, via: [[0.885, 1.2, 0.53], [0.9, 0.98, 0.575]], mou: 1.0 });
  // Drains des moteurs de rotation : de la cloison au bloc des retours, le long de la plaque.
  for (const k of [0, 1]) pose({ nom: `retour tête ${k + 1}`, r: 0.0125, a: sortieRetour(k + 1), b: traversee(2, k, false), sol: 0.782, mou: 1.0,
    via: [...sous(k + 1), [1.25, 0.8, 0.235 + k * 0.035], [1.64, 0.8, 0.125 + k * 0.035], [2.24, 0.81, -0.035 + k * 0.035], [2.44, 0.87, -0.12 - k * 0.02], [2.56, 1.0 + k * 0.04, -0.185]] });

  // ---- Banque de forage : boyaux à gauche, en arcs vers l'avant (photos 4 et 6). Huit au dos du mât par-dessus le cadre
  //      avant, quatre aux moteurs de rotation et six au flanc du mât par la cloison.
  //      L'orifice avant de chaque section (k = 1) tourne à l'intérieur du virage : il prend les places les plus à droite.
  const bas = [[0, 1, 0, 0], [1, 1, 1, 0], [2, 1, 0, 1], [3, 1, 1, 1], [4, 1, 3, 1], [0, 0, 3, 0], [1, 0, 4, 0], [2, 0, 5, 0], [3, 0, 4, 1], [4, 0, 5, 1]];
  for (const [i, k, j, l] of bas) { const q = sectionForage(i, k), b = traversee(j, l, false), z = b.p[2];
    pose({ nom: `banque ${i + 1}${'ab'[k]}`, r: 0.0125, a: q, b, mou: 1.0, chute: 0.4,
      via: [[q.p[0] + 0.07, q.p[1] - 0.01, 0.2 - (k ? 0 : 0.06)], [2.2, 0.95 + i * 0.018 + l * 0.02, z * 0.55 + 0.08], [2.48, 1.05 + l * 0.06, z * 0.92]] }); }
  const haut = [[5, 1, 3], [6, 1, 2], [5, 0, 1], [6, 0, 0], [7, 1, 7], [8, 1, 6], [7, 0, 5], [8, 0, 4]];
  for (const [i, k, m] of haut) { const q = sectionForage(i, k), b = dosDuMat(m), l = Math.floor(m / 4), z = b.p[2];
    pose({ nom: `banque ${i + 1}${'ab'[k]}`, r: 0.0125, a: { ...q, vers: [1, 0, -1] }, b, mou: 1.0, chute: 0.5,
      via: [[q.p[0] + 0.2, q.p[1] - 0.01, z - (k ? 0.03 : 0)], [2.42, 1.17 + l * 0.05 + (q.p[1] - 1.3) * 0.2, z], [2.76, 1.18 + l * 0.05, z], [3.12, 1.24 + l * 0.08, z]] }); }
  // ---- Banque de réglage → cloison : six boyaux qui vont au mât par la gaine spirale.
  [[1, 0], [1, 1], [2, 0], [2, 1], [3, 0], [3, 1]].forEach(([i, k], n) => { const q = O.reglage(i, k), j = 6 + (n % 3), l = Math.floor(n / 3), z = traversee(j, l, false).p[2];
    pose({ nom: `réglage ${i + 1}${'ab'[k]}`, r: 0.0125, a: { ...q, vers: [1, 0, 1] }, b: traversee(j, l, false), mou: 1.0, chute: 0.4,
      via: [[q.p[0] + 0.13, q.p[1] - 0.02, -0.2], [2.2, 0.98 + l * 0.05, -0.22 - n * 0.01], [2.45, 1.02 + l * 0.06, z * 0.88]] }); });

  // ---- Tête de rotation → cloison : quatre boyaux des moteurs, deux drains, bridés ensemble à gauche du mât (photo 1).
  const TM = TETE.moteurs.map((q) => orion(q, tete));
  const drain = [-0.165, 0.165].map((z) => orion({ p: [4.12, 2.2, z], d: [-1, 0, 0] }, tete));
  // Le gros boyau d'air est posé avant ceux de la tête, qui passent par-dessus.
  pose({ nom: 'air tête', r: 0.030, a: { ...NEZ, adapt: false }, b: { ...orion({ p: [4.19, 2.37, -0.036], d: [0, 0, -1] }, tete) }, courbe: 7, mou: 1.0,
    via: [[2.52, 0.866, -0.73], [2.76, 0.885, -0.70], [2.98, 0.96, -0.70], [3.18, 1.0, -0.77], [3.45, 0.96, -0.9], [3.8, 0.85, -1.04], [4.02, 1.5, -1.0], [4.15, 2.5, -0.78], [4.28, 3.12, -0.46]] });
  pose({ nom: 'tête', axe: true, r: 0.0378, a: { p: [4.05, 3.42, -0.42], d: [-1, 0.1, -0.25] }, b: { p: [3.14, 1.17, -0.21], d: [1, 0, -0.2] }, courbe: 5, marge: 0.006, mou: 1.0, raide: 0.5,
    via: [[3.9, 3.2, -0.47], [3.8, 2.6, -0.46], [3.76, 1.95, -0.46], [3.66, 1.47, -0.45], [3.4, 1.2, -0.38]] });
  const placesTete = [[0, 0], [1, 0], [0, 1], [1, 1], [2, 0], [2, 1]];
  [TM[0], TM[1], TM[2], TM[3], drain[0], drain[1]].forEach((q, n) => { const [j, l] = placesTete[n];
    pose({ nom: `tête ${n + 1}`, r: 0.0125, a: n > 3 ? { ...q, vers: [0, 1, 0] } : q, b: traversee(j, l, true), faisceau: ['tête', n, 6, 0.03, 0.03], direct: [false, true], chute: 0.25,
      via: n === 2 || n === 3 ? [[q.p[0] - 0.01, q.p[1] + 0.22, q.p[2] - 0.01], [q.p[0] - 0.07, q.p[1] + 0.40, 0.02], [q.p[0] - 0.17, q.p[1] + 0.45, -0.14]] : n === 4 ? [[q.p[0] - 0.09, q.p[1] + 0.22, q.p[2] - 0.02], [q.p[0] - 0.13, q.p[1] + 0.33, q.p[2] - 0.11]] : n === 5 ? [[q.p[0] - 0.07, q.p[1] + 0.2, 0.18], [q.p[0] - 0.08, q.p[1] + 0.33, 0.09], [q.p[0] - 0.1, q.p[1] + 0.38, -0.1]] : [[q.p[0] - 0.02, q.p[1] + 0.2, q.p[2] - 0.01], [q.p[0] - 0.14, q.p[1] + 0.40, q.p[2] - 0.05]] }); });
  // ---- Flanc gauche du mât → cloison : six boyaux pendus jusqu'au sol (photos 1, 8 et 11).
  pose({ nom: 'flanc', axe: true, r: 0.0378, a: { p: [3.7, 1.3, -0.36], d: [0, -1, -0.12] }, b: { p: [3.13, 1.15, -0.38], d: [1, 0, -0.3] }, courbe: 5, marge: 0.006, mou: 1.0, raide: 0.5,
    via: [[3.7, 0.8, -0.5], [3.66, 0.35, -0.68], [3.56, 0.12, -0.79], [3.49, 0.35, -0.82], [3.44, 0.8, -0.82], [3.38, 1.08, -0.75], [3.25, 1.14, -0.57]] });
  [[3, 0], [4, 0], [5, 0], [3, 1], [4, 1], [5, 1]].forEach(([j, l], n) => { const q = flancDuMat(n);
    pose({ nom: `flanc ${n + 1}`, r: 0.0125, a: { ...q, vers: [0, -1, -1] }, b: traversee(j, l, true), faisceau: ['flanc', n, 6, 0.03, 0.03], direct: [false, true], via: [[3.66 + (n % 3) * 0.02, Math.min(q.p[1] - 0.14, 1.44 + n * 0.07), -0.325 - n * 0.008]] }); });
  // ---- Gaine spirale : cloison → platine du mât, en U près du sol (photo 1 ; même montage que la fiche 6200).
  pose({ nom: 'gaine', axe: true, r: 0.0378, a: { p: [3.12, 1.16, -0.54], d: [1, 0, -0.3] }, b: { p: [3.69, 1.78, -0.60], d: [0, -1, -0.1] }, courbe: 5, mou: 1.0, raide: 0.5,
    marge: 0.006, via: [[3.38, 1.08, -0.82], [3.48, 0.7, -0.96], [3.55, 0.25, -1.0], [3.67, 0.09, -0.98], [3.79, 0.25, -0.92], [3.79, 0.9, -0.76], [3.75, 1.4, -0.67]] });
  [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1]].forEach(([i, k], n) => pose({ nom: `platine ${n + 1}`, r: 0.0125, a: traversee(6 + (n % 3), Math.floor(n / 3), true), b: { ...orion(platine(i, k)), vers: [0, -1, -1] }, faisceau: ['gaine', n, 6, 0.03, 0.03], direct: [true, true] }));

  // ---- Air : mamelon avant de la conduite grise → joint tournant, au ras de la plaque sous le cadre avant (photos 1, 9, 10) ; arrivée du réseau à l'arrière, au sol.
  // Bout libre voulu (l'audit le signale) : arrivée d'air débranchée du réseau, bouchon au bout, couchée au sol (photo 11).
  pose({ nom: 'blanc arrivée', r: 0.030, a: { ...ARRIVEE, vers: [0, -1, -1] }, b: { p: [1.95, 0.036, -1.5], d: [-1, 0, 0], genre: 'libre' }, courbe: 8, mou: 1.0, chute: 0.4, via: [[0.24, 0.66, -1.05], [0.27, 0.42, -1.17], [0.38, 0.17, -1.27], [0.55, 0.06, -1.33], [0.85, 0.034, -1.42], [1.4, 0.032, -1.5]] });

  // ---- Câbles : boîte J → bobines des banques et de la vanne ; coffret du flanc du réservoir → sol ; console → boîte J (type).
  const bobineReglage = (z) => ({ p: [2.001, 1.415, z], d: [1, 0, 0] }), bobineForage = (z) => ({ p: [1.714, 1.581, z], d: [-1, 0, 0] });
  pose({ nom: 'câble bobine 1', r: 0.0055, a: cable(bobineReglage(-0.525)), b: cable(etoupeJAvant(0)), mou: 1.0, courbe: 7, via: [[2.12, 1.38, -0.55], [2.19, 1.25, -0.63]] });
  pose({ nom: 'câble bobine 2', r: 0.0055, a: cable(bobineReglage(-0.385)), b: cable(etoupeJAvant(1)), mou: 1.0, courbe: 7, via: [[2.12, 1.38, -0.42], [2.17, 1.27, -0.56]] });
  [0.5825, 0.4525].forEach((z, n) => pose({ nom: `câble bobine ${n + 3}`, r: 0.0055, a: cable(bobineForage(z)), b: cable(etoupeJ(n + 1)), sol: 0.782, mou: 1.0, courbe: 7,
    via: [[1.66, 1.5, z - 0.02], [1.64, 1.1, 0.42 - n * 0.03], [1.65, 0.83, 0.28 - n * 0.03], [1.66, 0.79, 0.05], [1.66, 0.79, -0.3], [1.69, 0.88, -0.58]] }));
  pose({ nom: 'câble vanne', r: 0.0055, a: cable(VANNE), b: cable(etoupeJ(4)), mou: 1.0, courbe: 7 });
  pose({ nom: 'câble J', r: 0.011, a: cable({ p: [-0.112, 0.95, -0.25], d: [0, 0, -1] }), b: cable(etoupeJ(0)), mou: 1.0, marge: 0.009, chute: 0.5,
    via: [[-0.115, 0.925, -0.36], [-0.125, 0.876, -0.43], [-0.104, 0.866, -0.503], [-0.03, 0.865, -0.53], [0.09, 0.885, -0.522], ...ATTACHES.map((q) => q.p), [0.72, 0.84, -0.6], [1.0, 0.8, -0.655], [1.4, 0.8, -0.655], [1.65, 0.9, -0.66]], tenus: [[-0.104, 0.866, -0.503], ...ATTACHES.map((q) => q.p)] });
  // Bout libre voulu (l'audit le signale) : câble d'alimentation débranché, fiche au bout, couché au sol (photo 11).
  pose({ nom: 'câble sol', r: 0.014, a: cable({ p: [COFFRET.x, COFFRET.y - COFFRET.h / 2, COFFRET.z - COFFRET.e / 2], d: [0, -1, 0] }), b: { p: [2.1, 0.022, -1.24], d: [-1, 0, 0], genre: 'libre' }, mou: 1.0, courbe: 8, chute: 0.4, // passe derrière l'arrivée d'air
    via: [[0.155, 0.9, -0.56], [0.125, 0.74, -0.68], [0.1, 0.5, -0.86], [0.16, 0.2, -1.0], [0.4, 0.025, -1.07], [1.3, 0.016, -1.18]] });
  for (const [n, x] of [1.875, 1.95, 2.025].entries()) pose({ nom: `boîte J ${n + 1}`, r: 0.0065, a: cable({ p: [x, 0.92, -0.69], d: [0, -1, 0] }), b: cable(surPlaque(x, -0.69)), court: 1 });
  // ---- Extincteur : de la valve à la buse accrochée au corps.
  pose({ nom: 'extincteur', r: 0.008, a: EXTINCTEUR.valve, b: EXTINCTEUR.buse, mou: 1.0, courbe: 8, chute: 0.2, via: [extincteur(0.104, 0.538), extincteur(0.132, 0.47), extincteur(0.12, 0.37)] });
  return T;
}
