// P002 : la foreuse 2885 à sa place de travail. Console et groupe : place du modèle de type (non visibles sur les photos). Boyaux :
// branchements du schéma hydraulique de la page 4.14, allure des photos.
import * as THREE from 'three';
import { RAYON } from '../stm-1500/foreuse/boyaux.js';
import { outilsPose, prise, k } from '../_machines/stm.js';
import { placeStm, capuchon, VERS_26A } from '../_machines/stm-place.js';
import { cableTreuil, glissieresPolies } from '../_machines/stm-mat.js';
import { plancher } from '../_machines/plancher.js';
import { peinture } from '../_machines/peinture.js';

/** Planches blondes, sèches et usées : clone du bois commun, éclairci et grisé. */
function blond(g) {
  g.traverse((o) => { if (o.isMesh && o.material.name === 'planches-place') { blond.m ??= Object.assign(o.material.clone(), { name: 'planches-2885', bumpScale: 0.35 }); blond.m.color.setRGB(1.08, 1.17, 1.26); o.material = blond.m; } });
  return g;
}
const annele = () => peinture('annele-2885', 'plastic', 0xb9b9b2, null, { roughness: 0.7, side: THREE.DoubleSide });
/** Gaine annelée grise autour d'une partie d'un boyau (suite de points), de m0 à m1 mètres de son départ : anneaux larges comme sur les photos. */
function annelee(ligne, R, m0, m1, pas = 0.042) {
  const c = new THREE.CatmullRomCurve3(ligne, false, 'centripetal'), L = c.getLength(), f0 = m0 / L, f1 = m1 / L, n = Math.round((m1 - m0) / pas), N = 20, prof = [[0, R * 0.8]];
  for (let i = 0; i < n; i++) for (const [f, h] of [[0.02, 0.93], [0.14, 1], [0.8, 1.03], [0.94, 0.93]]) prof.push([(i + f) / n, R * h]);
  prof.push([1, R * 0.8]);
  const P = [], F = []; let U = new THREE.Vector3(0, 0, 1);
  prof.forEach(([f, r], i) => {
    const u = f0 + (f1 - f0) * f, q = c.getPointAt(u), t = c.getTangentAt(u); U = U.clone().addScaledVector(t, -U.dot(t)).normalize(); const W = t.clone().cross(U);
    for (let k = 0; k < N; k++) { const a = (k * 2 * Math.PI) / N; P.push(...q.clone().addScaledVector(U, Math.cos(a) * r).addScaledVector(W, Math.sin(a) * r).toArray()); if (i) { const A = (i - 1) * N + k, B = (i - 1) * N + ((k + 1) % N); F.push(A, B, A + N, B, B + N, A + N); } }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(F); g.computeVertexNormals();
  const m = new THREE.Mesh(g, annele()); m.userData.noEdges = true; return m;
}

const ID = 'stm1500-2885';
/** Jambes : obstacles des boyaux, par tronçons. */
export const jambes = (pose) => { const O = outilsPose(pose), { bas, haut } = pose.jambes, w = O.mat(haut), n = 9; return [-1, 1].flatMap((s) => Array.from({ length: n }, (_, i) => { const p = (f, j) => (bas[j] + ((j === 2 ? haut[2] : w[j]) - bas[j]) * f) * k, a = i / n, b = (i + 1) / n, z = [s * p(a, 2), s * p(b, 2)]; return [Math.min(p(a, 0), p(b, 0)) - 0.03, Math.max(p(a, 0), p(b, 0)) + 0.03, p(a, 1), p(b, 1), Math.min(...z) - 0.03, Math.max(...z) + 0.03]; })); };

export function ensemble(api, pose) {
  const F = api.sub('P010', { quality: 0.7 }), O = outilsPose(pose), T = (x, y, z) => O.m(O.tete([x, y, z]));
  const machine = new THREE.Group(); machine.add(F, cableTreuil(pose, { rouleau: true, fin: [2432, 1158] }), glissieresPolies(pose, { claire: 'steel', grasse: 'darkSteel' }));
  api.part('1', machine, [0, 0, 0.6], { labelAt: [0.4, 2.2, 0] });
  const L = placeStm(api, pose, F, { cle: ID, branches: ['SETUP_1'], treuil: { inverse: true }, boites: jambes(pose) });
  api.part('2', L.groupe.o, [0.9, 0, -0.6]);
  api.part('3', L.console.o, [0, 0, -0.5]);
  L.boyaux.add(capuchon(L.console.an('EAU'), RAYON[16]));   // aucun boyau d'eau visible sur les photos
  const { obs, orif, rot: [ra, rb] } = L, y = 0.03, sup = (q) => O.m(O.support(q)), sous = [...obs.support, ...obs.poutre], nu = { adapt: false };
  L.ligne('INCL_A', orif('DF1_1_-1'), RAYON[8], VERS_26A.INCL_A);
  L.ligne('WIRE_LINE', orif('DF1_0_-1'), RAYON[10], VERS_26A.WIRE_LINE);
  // Avance : chaque orifice, coudé vers l'arrière, descend par une ouverture du support, entre le vérin de bascule et le poteau arrière.
  L.ligne('AVANCE_A', orif('AVANCE_A'), RAYON[12], { boites: sous, courbe: 9, versB: O.dir([0.75, -0.65, 0]), via: [[1.225, 0.14, -2.2], [1.2, y, -1.7], [0.86, y, -1.15], [0.6, y, -0.78], [0.38, 0.05, -0.66], [0.26, 0.28, -0.57], [0.15, 0.5, -0.4], [-0.02, 0.63, -0.27], sup([-190, 500, -190]), sup([-195, 610, -160]), sup([-235, 700, -128])] });
  L.ligne('AVANCE_B', orif('AVANCE_B'), RAYON[12], { boites: sous, courbe: 9, versB: O.dir([0.85, -0.55, 0]), via: [[1.29, 0.1, -2.2], [1.3, y, -1.66], [0.98, y, -1.1], [0.74, y, -0.76], [0.54, 0.06, -0.64], [0.38, 0.42, -0.54], [0.26, 0.8, -0.34], sup([290, 500, -170]), sup([240, 610, -140]), sup([190, 680, -124])] });
  // Serre-tiges : même orifice que sur l'unité 2873 (dessus du corps) ; le boyau tombe à côté du pied du mât.
  L.ligne('SERRE', prise(O.m(O.mat([-515, 1383, 0])), O.dir([0, 1, 0])), RAYON[8], { boites: [...sous, ...obs.tete], versB: [0.2, 0, -1], via: [[1.25, 0.7, -2.45], [1.2, 0.2, -2.3], [0.9, y, -2.05], [0.2, y, -1.85], [-0.4, y, -1.75], [-0.85, y, -1.35], [-1.05, 0.1, -1.0], [-1.3, 0.5, -0.72], [-1.4, 0.95, -0.45], [-1.37, 1.06, -0.2]] });

  // Faisceau de la tête : du moteur, par-dessus le bord −Z de la poutre, bombé vers l'extérieur, pendu jusqu'au plancher, puis
  // au sol vers la console. Rotation sous gaines grises annelées ; le drain du moteur finit au sol, bouché : son autre bout ne se voit pas.
  const man = orif('MANDRIN'), dr = prise(T(494, 1408, -349), O.dir([0, 1, 0]));
  const HAUT = [...sous, ...obs.tete], circ = (n) => [L.LIGNES[n][1], L.LIGNES[n][2], `Console : coupleur ${L.LIGNES[n][3]}`, L.LIGNES[n][4]];
  const sol = (x, z) => [x, 0.03, z];
  [['ROT_A', ra, 0], ['ROT_B', rb, 1]].forEach(([n, A, i]) => {
    const C = L.console.an(L.LIGNES[n][0]);
    const g = L.mener(n, A, C, RAYON[16], {
      // Couché sur le longeron −Z (retenu par son bord et ce qui l'entoure), puis pendu près du bout arrière du mât.
      colliers: [T(1500, 1035, i ? -215 : -300), T(1845 + i * 72, 1035, i ? -330 : -370)],
      via: [T(980, 1440, i ? -210 : -490), T(1180, 1300, i ? -215 : -420), T(1400, 1070, i ? -215 : -310), T(1500, 1035, i ? -215 : -300), T(1845 + i * 72, 1035, i ? -330 : -370), T(1990 + i * 60, 930, i ? -560 : -580), T(1960 + i * 60, 600, i ? -700 : -690), T(1650 + i * 60, 0, i ? -740 : -730), sol(1.22 + i * 0.12, -1.3), sol(1.3 + i * 0.1, -1.95), sol(C.p[0] + 0.05, -2.15), [C.p[0], C.p[1] * 0.7, -2.44]],
      mou: 1.015, courbe: 11, versA: O.dir([1, -0.35, i ? -0.1 : 0.25]), boites: HAUT, circuit: circ(n),
    });
    const l = g.userData.points;
    L.boyaux.add(annelee(l, 0.047, 0.24 + i * 0.08, 0.72 + i * 0.08), annelee(l, 0.047, 1.0 + i * 0.1, 1.5 + i * 0.1));
  });
  const bouche = prise([1.6, RAYON[8] * 2.2, -1.2], [-0.85, 0, 0.5]), INCL_B = L.console.an('INCL_B');
  [['DRAIN', dr, bouche, ['drain', 'Drain du moteur de rotation', 'Tête : moteur de rotation, drain du carter', 'Bout non visible sur les photos (bouchon posé au sol)'], [T(620, 1480, -580), T(900, 1430, -590), T(1200, 1230, -480), T(1500, 1020, -355), T(1790, 1010, -470), T(1870, 890, -570), T(1820, 500, -700), T(1550, -50, -740), sol(1.1, -0.8), sol(1.28, -0.95)], [0.05, 0.2, -1]],
    ['MANDRIN', man, INCL_B, circ('MANDRIN'), [T(380, 1500, -70), T(580, 1500, -110), T(800, 1330, -60), T(1100, 1090, -150), T(1500, 1020, -150), T(1995, 1020, -290), T(2110, 880, -480), T(2010, 400, -680), T(1720, -100, -780), sol(1.12, -0.95), sol(1.05, -1.4), sol(1.12, -2.0), [INCL_B.p[0], 0.15, -2.4]], [0.8, 0.5, -0.4]]].forEach(([n, A, B, circuit, via, v], i) => {
    const divers = new THREE.Group();
    divers.add(L.mener(n, A, B, RAYON[8], { via, colliers: [T(1500, 1020, i ? -150 : -355), i ? T(1995, 1020, -300) : T(1790, 1010, -470)], mou: 1.015, courbe: 13, boites: HAUT, circuit, versA: O.dir(v), ...(i ? {} : { raccordB: nu }) }));
    if (!i) divers.add(capuchon(prise(B.p, B.d.clone().negate()), RAYON[8], 'zinc'));
    api.part('5', divers, [0, 0.3, -0.4 - i * 0.1], { noLabel: i > 0 });
  });
  api.add(L.boyaux);
  api.part('4', blond(plancher({ x0: -1.0, x1: 5.6, z0: -6.1, z1: 2.3, eau: 0, graine: 5 })));
  return { view: { dir: [-0.3, 0.36, 1], cadre: { min: [-1.35, 0, -1.0], max: [2.7, 3.9, 0.6] } } };
}
