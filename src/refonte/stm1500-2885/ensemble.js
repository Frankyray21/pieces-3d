// P002 : la foreuse 2885 à sa place de travail. Console et groupe : place du modèle de type (non visibles sur les photos).
import * as THREE from 'three';
import { mat } from '../../viewer/materials.js';
import { outilsPose, orifices, orificesMoteur, prise } from '../_machines/stm.js';
import { placeStm, capuchon } from '../_machines/stm-place.js';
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

export function ensemble(api, pose) {
  const F = api.sub('P010', { quality: 0.7 }), O = outilsPose(pose), T = (x, y, z) => O.m(O.tete([x, y, z]));
  const machine = new THREE.Group(); machine.add(F, cableTreuil(pose, { rouleau: true, fin: [2432, 1158] }), glissieresPolies(pose, { claire: 'steel', grasse: 'darkSteel' }));
  api.part('1', machine, [0, 0, 0.6], { labelAt: [0.4, 2.2, 0] });
  const L = placeStm(api, pose, F, {
    groupe: { p: [3.75, 0, -3.35], ry: Math.PI / 2 },   // d'équerre : une seule boîte à contourner, calcul des boyaux bien plus court
    faisceau: null, sans: ['ROT_A', 'ROT_B', 'T_MANDRIN', 'T_PRESSION_3', 'T_AVANCE_A', 'T_TREUIL'], bloc: 0.76,
    boites: [[0.8, 0.94, 0.26, 0.37, -0.42, -0.35], [-1.0, 1.885, 0, 0.018, -0.54, -0.35], [0.88, 1.05, 0, 0.15, -0.55, -0.35]],
  });
  api.part('2', L.groupe.o, [0.9, 0, -0.6]);
  api.part('3', L.console.o, [0, 0, -0.5]);
  L.pieces.add(capuchon(L.bloc.sortie('PRESSION_3'), 0.013));

  // Bloc du longeron → moteur du treuil : part droit vers le haut, par-dessus le bloc.
  L.poseur.mener(L.bloc.sortie('WIRE_LINE'), orifices(F).TREUIL_A[0], 0.0125, { versA: [0.7, 1, 0.5], versB: [-1, 0, -0.2], via: [[0.79, 0.49, -0.3], [0.96, 0.7, -0.18], [1.3, 0.62, -0.157]], mou: 1.06, courbe: 9, circuit: ['treuil', 'Treuil de câble', 'Bloc de raccords du traîneau', 'Moteur du treuil'] });
  // Sélecteur → vérin d'avance, orifice du bas : coudé vers l'arrière, il passe derrière le tube du pivot avant.
  { const o = orifices(F); L.poseur.mener(o['DF-1_P'][0], o.AVANCE_A[0], 0.0165, { versB: O.dir([1, -1, 0]), via: [[0.02, 0.15, -0.24], [0.04, 0.4, -0.2], [-0.12, 0.7, -0.14]], mou: 1.0, courbe: 11, circuit: ['avance', 'Avance A', 'Sélecteur mât / treuil DF10', 'Vérin d’avance'] }); }

  // Faisceau de la tête : du moteur, par-dessus le bord −Z de la poutre, bombé vers l'extérieur, pendu jusqu'au plancher, puis
  // au sol vers la console. Rotation sous gaines grises annelées ; drain et mandrin finissent au sol, bouchés (voir data.json).
  const P = L.poseur, [ra, rb] = orificesMoteur(pose), man = orifices(F).MANDRIN[0], dr = prise(T(494, 1408, -349), O.dir([0, 1, 0]));
  const cotes = [[0.38, 0.64, 0, 0.78, -0.6, -0.3], [0.52, 1.06, 0.15, 0.55, -0.56, -0.3]];   // poteau arrière, bloc de raccords et pied de jambe
  const sol = (x, z) => [x, 0.03, z];
  [['ROT_A', ra, 0], ['ROT_B', rb, 1]].forEach(([n, A, i]) => {
    const C = L.console.orif(n);
    P.mener(A, C, C.r, {
      // Couché sur le longeron −Z (retenu par son bord et ce qui l'entoure), puis pendu près du bout arrière du mât.
      colliers: [T(1500, 1035, i ? -215 : -300), T(1845 + i * 72, 1035, i ? -330 : -370)],
      via: [T(980, 1440, i ? -210 : -490), T(1180, 1300, i ? -215 : -420), T(1400, 1070, i ? -215 : -310), T(1500, 1035, i ? -215 : -300), T(1845 + i * 72, 1035, i ? -330 : -370), T(1990 + i * 60, 930, i ? -560 : -580), T(1960 + i * 60, 600, i ? -700 : -690), T(1650 + i * 60, 0, i ? -740 : -730), sol(1.22 + i * 0.12, -1.3), sol(1.3 + i * 0.1, -1.95), sol(C.p.x + 0.03, -2.45)],
      tours: 200, mou: 1.015, courbe: 11, versA: O.dir([1, -0.35, i ? -0.1 : 0.25]), boites: cotes, circuit: ['rotation', `Rotation ${i ? 'B' : 'A'}`, 'Console', 'Moteur de rotation'],
    });
    const l = P.poses.at(-1).l;
    L.boyaux.add(annelee(l, 0.047, 0.24 + i * 0.08, 0.72 + i * 0.08), annelee(l, 0.047, 1.0 + i * 0.1, 1.5 + i * 0.1));
  });
  [[dr, 0.0125, 'Drain du moteur', [T(620, 1480, -580), T(900, 1430, -590), T(1200, 1230, -480), T(1500, 1020, -355), T(1775, 1020, -372), T(1890, 900, -560), T(1820, 500, -640), T(1550, -50, -660), sol(1.08, -0.72), sol(1.25, -0.85)], [1.6, -1.2], [0.05, 0.2, -1]],
    [man, 0.011, 'Ouverture du mandrin', [T(330, 1480, 40), T(560, 1490, 30), T(800, 1330, -60), T(1100, 1090, -150), T(1500, 1020, -150), T(1995, 1020, -290), T(2110, 880, -480), T(2010, 400, -680), T(1720, -100, -780), sol(1.25, -0.8)], [1.75, -0.85], [0.3, 0.9, 0.3]]].forEach(([A, r, nom, via, [x, z], v], i) => {
    const divers = new THREE.Group();
    const B = prise([x, r * 2.4, z], [-0.85, 0, 0.5]);
    P.mener(A, B, r, { via, colliers: [T(1500, 1020, i ? -150 : -355), T(1775 + i * 220, 1020, i ? -290 : -372)], tours: 200, mou: 1.015, courbe: 13, boites: cotes, circuit: ['tete', nom, 'Tête', 'Au sol'], vers: divers, versA: O.dir(v), raccordB: { adapt: false } });
    divers.add(capuchon(prise(B.p, B.d.clone().negate()), r, 'zinc'));
    api.part('5', divers, [0, 0.3, -0.4 - i * 0.1], { noLabel: i > 0 });
  });
  api.add(L.boyaux);
  api.part('4', blond(plancher({ x0: -1.0, x1: 5.2, z0: -4.6, z1: 2.3, eau: 0, graine: 5 })));
  return { view: { dir: [-0.3, 0.36, 1], cadre: { min: [-1.35, 0, -1.0], max: [2.7, 3.9, 0.6] } } };
}
