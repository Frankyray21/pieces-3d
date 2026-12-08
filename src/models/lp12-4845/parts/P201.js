// P201 — Graissage des axes 626-0536 (manuel 2011076, pages 176 et 177) : graissage déporté des axes du cadre
// motorisé. Quatre graisseurs (3) groupés sur une tôle du cadre, devant, côté gauche (détail de la page 176 :
// raccords 1 « de ce côté », graisseurs 3 « de l'autre côté ») ; quatre flexibles -4 jusqu'aux points de
// graissage, chacun terminé par un coude 90° (2) : 7 et 10 aux pieds des vérins de direction (gauche, droite),
// 8 et 9 aux tourillons arrière et avant de l'essieu oscillant, passés dans le caisson du cadre ; le flexible
// 10 est tenu par un collier (4) boulonné (5, 6) sur le cadre.
// Montage posé sur le porteur : repère du porteur (origine au sol sous l'axe d'articulation, x vers l'avant,
// z vers la droite). Places reprises de P028 : tôle verticale avant du cadre motorisé à x = -0,60 (graisseurs
// sur sa face avant, à z = -0,26, y ≈ 0,83 : bloc du repère 20), pieds des vérins de direction à
// [-0,64, RAIL - 0,06, ±0,30] (repère 17), tourillons de l'essieu oscillant à x = ESSIEU_AR ± 0,30,
// y = 0,64, z = 0 (repère 13).
// Cotes : raccords 1/8 NPT × -4 JIC et graisseurs 1/8 NPT (désignations) ; flexibles -4 (Ø ext. ≈ 1/2 po) de
// 36, 70, 70 et 84 po (numéros H0x-EEE-0LL) — tracés à peu près à ces longueurs ; vis HHCS 3/8-16 × 3/4 po,
// rondelle Grower 3/8 (désignations) ; collier « P » pour flexible 1/2 po (estimé).
// Le jeu de flexibles HK-00597 (ligne 11, trousse de référence) n'est pas dessiné à part.
// Hors tout ≈ 1,62 (x) × 0,27 (y, de 0,71 à 0,98 m) × 0,75 (z) m.
import * as THREE from 'three';
import { RAIL, ESSIEU_AR, inch } from '../dim.js';

const I = inch;
const RF = 0.0065; // flexible -4

export default function P201(api) {
  const { S } = api;
  const { at, group, cyl, ball, ring, box, hose } = S;
  const V3 = (p) => new THREE.Vector3(...p);
  const oriente = (obj, dir) => { obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), V3(dir).normalize()); return obj; };

  // Graisseur 1/8 NPT droit le long de +Y local (hexagone, corps, tête à bille).
  const graisseur = () => group(
    at(cyl(I(0.25), I(0.25), 'brass', { seg: 6 }), [0, I(0.125), 0]),
    at(cyl(I(0.11), I(0.18), 'brass', { seg: 12 }), [0, I(0.34), 0]),
    at(ball(I(0.13), 'brass'), [0, I(0.5), 0]),
  );
  // Raccord droit 1/8 NPT × -4 JIC le long de +Y local (filet NPT court, hexagone 7/16, embout JIC).
  const raccord = () => group(
    at(cyl(I(0.2), I(0.25), 'steel', { seg: 12 }), [0, I(0.125), 0]),
    at(cyl(I(0.25), I(0.25), 'zinc', { seg: 6 }), [0, I(0.375), 0]),
    at(cyl(I(0.2), I(0.4), 'zinc', { seg: 16 }), [0, I(0.7), 0]),
    at(cyl(I(0.12), I(0.08), 'zinc', { seg: 16, r2: I(0.08) }), [0, I(0.94), 0]),
  );
  // Coude 90° 1/8 NPT × -4 JIC : partie NPT selon +Y local, sortie JIC selon +X local.
  const coude = () => group(
    at(cyl(I(0.2), I(0.25), 'steel', { seg: 12 }), [0, I(0.125), 0]),
    at(cyl(I(0.25), I(0.22), 'zinc', { seg: 6 }), [0, I(0.36), 0]),
    at(box(I(0.42), I(0.42), I(0.42), 'zinc', { r: I(0.06) }), [I(0.08), I(0.68), 0]),
    at(cyl(I(0.2), I(0.45), 'zinc', { axis: 'x', seg: 16 }), [I(0.5), I(0.68), 0]),
  );

  // ---------------------------------------------------------------- 3 / 1 — graisseurs et raccords (×4)
  const xP = -0.6, eP = I(1.2) / 2; // tôle verticale du cadre (P028, repère 1)
  const banc = [[-0.245, 0.83], [-0.275, 0.83], [-0.26, 0.855], [-0.26, 0.805]].map(([z, y]) => [xP, y, z]);
  const departs = [];
  // Tôle verticale avant du cadre motorisé autour des graisseurs (situation, sans repère : repère 1 de P028).
  api.add(box(2 * eP, 0.2, 0.2, 'red', { pos: [xP, 0.83, -0.26] }));
  banc.forEach(([x, y, z]) => {
    api.part('3', at(oriente(graisseur(), [1, 0, 0]), [x + eP, y, z]), [0.15, 0, 0]);
    api.part('1', at(oriente(raccord(), [-1, 0, 0]), [x - eP, y, z]), [-0.12, 0, 0]);
    departs.push([x - eP - I(0.98), y, z]);
  });

  // ---------------------------------------------------------------- 2 — coudes aux points de graissage (×4)
  // [point, sens de sortie horizontal] : vérins gauche et droit (sur l'axe de pied), tourillons arrière et avant.
  const YV = RAIL - 0.06 + 0.07, YE = 0.64 + 0.075;
  const points = [
    { p: [-0.64, YV, -0.3], sortie: [-1, 0, 0] },
    { p: [-0.64, YV, 0.3], sortie: [-1, 0, 0] },
    { p: [ESSIEU_AR - 0.3, YE, 0], sortie: [0, 0, -1] },
    { p: [ESSIEU_AR + 0.3, YE, 0], sortie: [0, 0, -1] },
  ];
  const arrivees = points.map(({ p, sortie }) => {
    const c = coude();
    const g = group(c);
    g.position.set(...p);
    g.rotation.y = Math.atan2(-sortie[2], sortie[0]);
    api.part('2', g, [0, 0.12, 0]);
    return { bout: [p[0] + sortie[0] * I(0.72), p[1] + I(0.68), p[2] + sortie[2] * I(0.72)], sortie };
  });
  const prolonge = (a, d, k = 0.04) => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k];

  // ---------------------------------------------------------------- 7 / 10 / 8 / 9 — flexibles
  // 7 (36 po) : graisseur → pied du vérin gauche, boucle de dilatation sous la tôle.
  {
    const a = departs[2], b = arrivees[0].bout;
    api.part('7', hose([a, prolonge(a, [-1, 0, 0]), [-0.7, 0.84, -0.26], [-0.78, 0.72, -0.27], [-0.84, 0.76, -0.33], [-0.78, 0.88, -0.32], prolonge(b, arrivees[0].sortie, 0.05), b], RF), [-0.1, 0.15, -0.1]);
  }
  // 10 (84 po) : graisseur → collier sur le dessus du caisson → pied du vérin droit.
  const C = [-0.92, 0.9615, 0.02]; // passage dans le collier (flexible selon z)
  {
    const a = departs[0], b = arrivees[1].bout;
    api.part('10', hose([a, prolonge(a, [-1, 0, 0]), [-0.74, 0.9, -0.28], [-0.92, 0.975, -0.2], [C[0], C[1], C[2] - 0.06], [C[0], C[1], C[2] + 0.06],
      [-0.92, 0.975, 0.2], [-0.8, 0.9, 0.32], prolonge(b, arrivees[1].sortie, 0.06), b], RF), [-0.1, 0.2, 0.15]);
  }
  // 8 (70 po) : graisseur → tourillon arrière ; 9 (70 po) : graisseur → tourillon avant (dans le caisson).
  for (const [ref, k, i] of [['8', 2, 1], ['9', 3, 3]]) {
    const a = departs[i], b = arrivees[k].bout, zc = i === 1 ? -0.37 : -0.4;
    api.part(ref, hose([a, prolonge(a, [-1, 0, 0]), [-0.75, 0.8, zc], [-1.1, 0.82, zc], [b[0] + 0.12, 0.8, zc], [b[0], 0.76, -0.2], prolonge(b, arrivees[k].sortie, 0.06), b], RF), [-0.1, 0.25, -0.2 - (i === 1 ? 0 : 0.1)]);
  }

  // ---------------------------------------------------------------- 4 / 5 / 6 — collier « P », vis 3/8 × 3/4, rondelle Grower
  {
    const yT = 0.95; // dessus du caisson du cadre (P028)
    const tab = box(0.03, 0.002, 0.014, 'zinc', { pos: [C[0] - 0.012, yT + 0.001, C[2]] });
    const bande = at(ring(RF + 0.0035, RF + 0.0015, 0.014, 'zinc', { axis: 'z', seg: 24 }), C);
    const caoutchouc = at(ring(RF + 0.0015, RF, 0.016, 'rubber', { axis: 'z', seg: 24 }), C);
    api.part('4', group(tab, bande, caoutchouc), [0, 0.1, 0.12]);
    const xb = C[0] - 0.022;
    const tg = I(0.094);
    api.part('6', at(S.washer(I(0.34), I(0.195), tg, 'zinc'), [xb, yT + 0.002 + tg / 2, C[2]]), [0, 0.17, 0.12]);
    api.part('5', S.bolt(I(0.375), I(0.75), 'zinc', { pos: [xb, yT + 0.002 + tg, C[2]] }), [0, 0.24, 0.12]);
  }
  return { view: { dir: [1, 0.9, -1] } };
}
