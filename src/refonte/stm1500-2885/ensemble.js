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
  g.traverse((o) => { if (o.isMesh && o.material.name === 'planches-place') { blond.m ??= Object.assign(o.material.clone(), { name: 'planches-2885', bumpScale: 0.8 }); blond.m.color.setRGB(1.28, 1.34, 1.42); o.material = blond.m; } });
  return g;
}
const annele = () => peinture('annele-2885', 'plastic', 0x9a9b97, null, { roughness: 0.7, side: THREE.DoubleSide });
/** Gaine annelée grise autour d'une partie [f0, f1] d'un boyau (suite de points) : anneaux larges comme sur les photos. */
function annelee(ligne, R, f0, f1, pas = 0.03) {
  const c = new THREE.CatmullRomCurve3(ligne, false, 'centripetal'), L = c.getLength(), n = Math.round(((f1 - f0) * L) / pas), N = 20, prof = [[0, R * 0.8]];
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
    faisceau: null, sans: ['ROT_A', 'ROT_B', 'T_MANDRIN', 'T_PRESSION_3'], bloc: 0.76,
    via: { T_TREUIL: () => [[0.7, 0.62, -0.26], [1.0, 0.82, -0.2], [1.3, 0.72, -0.157]] },
  });
  api.part('2', L.groupe.o, [0.9, 0, -0.6]);
  api.part('3', L.console.o, [0, 0, -0.5]);
  L.pieces.add(capuchon(L.bloc.sortie('PRESSION_3'), 0.013));

  // Faisceau de la tête : du moteur, par-dessus le bord −Z de la poutre, bombé vers l'extérieur, pendu jusqu'au plancher, puis
  // au sol vers la console. Rotation sous gaines grises annelées ; drain et mandrin finissent au sol, bouchés (voir data.json).
  const P = L.poseur, [ra, rb] = orificesMoteur(pose), man = orifices(F).MANDRIN[0], dr = prise(T(494, 1408, -349), O.dir([0, 1, 0]));
  const sol = (x, z) => [x, 0.03, z];
  [['ROT_A', ra, 0], ['ROT_B', rb, 1]].forEach(([n, A, i]) => {
    const C = L.console.orif(n);
    P.mener(A, C, C.r, {
      via: [T(1010, 1490 + i * 60, i ? -300 : -500), T(1330, 1440 + i * 40, i ? -560 : -700), T(1560, 1190 + i * 20, i ? -800 : -930), T(1500, 800, i ? -790 : -900), T(1180, 330, i ? -650 : -760), sol(0.5 + i * 0.1, -0.72 - i * 0.12), sol(0.86 + i * 0.12, -1.0), sol(1.28 + i * 0.12, -1.5), sol(1.2 + i * 0.1, -2.05), sol(C.p.x + 0.03, -2.45)],
      mou: 1.0, courbe: 8, circuit: ['rotation', `Rotation ${i ? 'B' : 'A'}`, 'Console', 'Moteur de rotation'],
    });
    const l = P.poses.at(-1).l;
    L.boyaux.add(annelee(l, C.r + 0.014, 0.055, 0.15), annelee(l, C.r + 0.014, 0.185, 0.29));
  });
  [[dr, 0.0125, 'Drain du moteur', [T(800, 1560, -400), T(1200, 1440, -430), T(1480, 1230, -600), T(1420, 800, -640), T(1100, 330, -560), sol(0.62, -0.6), sol(1.05, -0.78)], [1.55, -1.25], [1, 0.1, -0.15]],
    [man, 0.011, 'Ouverture du mandrin', [T(420, 1470, -60), T(700, 1520, -150), T(1050, 1420, -330), T(1400, 1200, -520), T(1330, 800, -560), T(1000, 330, -520), sol(0.72, -0.56), sol(1.1, -0.68)], [1.75, -0.95], [0.55, 0.75, -0.3]]].forEach(([A, r, nom, via, [x, z], v], i) => {
    const divers = new THREE.Group();
    const B = prise([x, r * 2.4, z], [-0.85, 0, 0.5]);
    P.mener(A, B, r, { via, mou: 1.02, courbe: 9, circuit: ['tete', nom, 'Tête', 'Au sol'], vers: divers, versA: O.dir(v), raccordB: { adapt: false } });
    divers.add(capuchon(prise(B.p, B.d.clone().negate()), r, 'zinc'));
    api.part('5', divers, [0, 0.3, -0.4 - i * 0.1], { noLabel: i > 0 });
  });
  api.add(L.boyaux);
  api.part('4', blond(plancher({ x0: -1.0, x1: 5.2, z0: -4.6, z1: 2.3, eau: 0.12, graine: 5 })));
  return { view: { dir: [-0.3, 0.36, 1], cadre: { min: [-1.35, 0, -1.0], max: [2.7, 3.9, 0.6] } } };
}
