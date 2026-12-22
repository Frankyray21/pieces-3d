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
import { corps, recalerSiSeul } from '../recalage.js'; // cotes du corps (recalage : voir recalage.js)
import * as THREE from 'three';
import { RAIL, ESSIEU_AR, inch } from '../dim.js';
import { flexible } from '../cassette/souple.js';

const I = inch;
const RF = 0.0065; // flexible -4

export default function P201(api) {
  const { S } = api;
  const { at, group, cyl, ball, ring, box } = S;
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
  const xP = -0.378, eP = 0.008; // traverse avant du cadre motorisé (CADRE.xf de P028, tôle de 16 mm)
  const banc = [[-0.125, 0.83], [-0.155, 0.83], [-0.14, 0.855], [-0.14, 0.805]].map(([z, y]) => [xP, y, z]);
  const departs = [];
  // Traverse avant du cadre motorisé autour des graisseurs (situation, sans repère : repère 1 de P028).
  api.add(box(2 * eP, 0.2, 0.2, 'red', { pos: [xP, 0.83, -0.14] }));
  banc.forEach(([x, y, z]) => {
    api.part('3', at(oriente(graisseur(), [1, 0, 0]), [x + eP, y, z]), [0.15, 0, 0]);
    api.part('1', at(oriente(raccord(), [-1, 0, 0]), [x - eP, y, z]), [-0.12, 0, 0]);
    departs.push([x - eP - I(0.98), y, z]);
  });

  // ---------------------------------------------------------------- 2 — coudes aux points de graissage (×4)
  // [point, sens de sortie horizontal] : vérins gauche et droit (sur l'axe de pied), tourillons arrière et avant.
  // Pieds des vérins : œils de fond à x = −0,68 (chapes du cadre, VERINS de P187) ; tourillons : bouts extérieurs
  // des axes d'oscillation de P181 (plaques à x = −2,39 et −1,37, axe à y = 0,80).
  // (graisseur des axes d'oscillation au centre de leur bout : coude vissé dans la plaque d'arrêt, sortie vers le haut
  // pour le flexible 8 qui descend du pont, vers le bas pour le 9 qui vient du fond du caisson)
  const YV = RAIL - 0.06 + 0.07;
  const points = [
    { p: [corps(-0.68), YV, -0.3], axe: [0, 1, 0], sortie: [-1, 0, 0] },
    { p: [corps(-0.68), YV, 0.3], axe: [0, 1, 0], sortie: [-1, 0, 0] },
    { p: [-2.38, 0.8, 0], axe: [-1, 0, 0], sortie: [0, 1, 0] },
    { p: [-1.38, 0.8, 0], axe: [1, 0, 0], sortie: [0, -1, 0] },
  ];
  const arrivees = points.map(({ p, axe, sortie }) => {
    const c = coude();
    const g = group(c);
    g.position.set(...p);
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V3(sortie), V3(axe), V3(sortie).cross(V3(axe))));
    api.part('2', g, [0, 0.12, 0]);
    return { bout: p.map((v, i) => v + axe[i] * I(0.68) + sortie[i] * I(0.72)), sortie };
  });
  const prolonge = (a, d, k = 0.04) => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k];

  // ---------------------------------------------------------------- 7 / 10 / 8 / 9 — flexibles
  // 7 (36 po) : graisseur → pied du vérin gauche, boucle de dilatation sous la tôle.
  {
    const a = departs[2], b = arrivees[0].bout;
    api.part('7', flexible(S, [a, prolonge(a, [-1, 0, 0]), [-0.5, 0.9, -0.17], [-0.7, 0.875, -0.225], [-0.84, 0.862, -0.232], [-0.93, 0.84, -0.24], // (à l'intérieur du vérin, sous les raccords de P187)
      prolonge(b, arrivees[0].sortie, 0.05), b], RF, { cle: 'P201 7' }), [-0.1, 0.15, -0.1]);
  }
  // 10 (84 po) : graisseur → collier sur le dessus du caisson → pied du vérin droit.
  const C = [-0.55, 0.9725, 0.02]; // passage dans le collier, sous la tôle de dessus de l'avant du cadre (flexible selon z)
  {
    const a = departs[0], b = arrivees[1].bout;
    api.part('10', flexible(S, [a, prolonge(a, [-1, 0, 0]), [-0.48, 0.9, -0.1], [C[0], C[1] - 0.004, C[2] - 0.06], [C[0], C[1], C[2]], [C[0], C[1] - 0.004, C[2] + 0.06],
      [-0.62, 0.92, 0.18], [-0.8, 0.875, 0.27], prolonge(b, arrivees[1].sortie, 0.06), b], RF, { cle: 'P201 10', garde: [4] }), [-0.1, 0.2, 0.15]);
  }
  // 8 (70 po) : graisseur → tourillon arrière ; 9 (70 po) : graisseur → tourillon avant (dans le caisson).
  // 8 : par-dessus le pont, à gauche du moteur, puis par le trou du pont derrière la traverse porte-axe arrière ;
  // 9 : sous les vérins, le long du fond du caisson, jusqu'au bout avant de l'axe d'oscillation avant.
  {
    const a = departs[1], b = arrivees[2].bout;
    api.part('8', flexible(S, [a, prolonge(a, [-1, 0, 0]), [-0.6, 0.86, -0.16], [-0.8, 0.965, -0.2], [-1.5, 0.965, -0.2], [-2.3, 0.965, -0.16],
      [-2.45, 0.96, -0.1], [-2.45, 0.9, -0.1], prolonge(b, arrivees[2].sortie, 0.06), b], RF, { cle: 'P201 8' }), [-0.1, 0.25, -0.2]);
  }
  {
    const a = departs[3], b = arrivees[3].bout;
    api.part('9', flexible(S, [a, prolonge(a, [-1, 0, 0]), [-0.55, 0.66, -0.14], [-1.0, 0.62, -0.12], [-1.24, 0.7, -0.05], prolonge(b, arrivees[3].sortie, 0.08), b], RF, { cle: 'P201 9' }), [-0.1, 0.25, -0.3]);
  }

  // ---------------------------------------------------------------- 4 / 5 / 6 — collier « P », vis 3/8 × 3/4, rondelle Grower
  {
    const yT = 0.984; // dessous de la tôle de dessus de l'avant du cadre (P028) : collier suspendu
    const tab = box(0.03, 0.002, 0.014, 'zinc', { pos: [C[0] - 0.012, yT - 0.001, C[2]] });
    const bande = at(ring(RF + 0.0035, RF + 0.0015, 0.014, 'zinc', { axis: 'z', seg: 24 }), C);
    const caoutchouc = at(ring(RF + 0.0015, RF, 0.016, 'rubber', { axis: 'z', seg: 24 }), C);
    api.part('4', group(tab, bande, caoutchouc), [0, 0.1, 0.12]);
    const xb = C[0] - 0.022;
    const tg = I(0.094);
    api.part('6', at(S.washer(I(0.34), I(0.195), tg, 'zinc'), [xb, yT + 0.016 + tg / 2, C[2]]), [0, 0.17, 0.12]);
    api.part('5', S.bolt(I(0.375), I(0.75), 'zinc', { pos: [xb, yT + 0.016 + tg, C[2]] }), [0, 0.24, 0.12]);
  }
  // Page propre (ou parent affiché seul) : recalage du corps arrière sur l'essieu réel ; dans le porteur, c'est P028
  // qui recale (recalage.js).
  recalerSiSeul(api, api.add(new api.THREE.Group()));
  return { view: { dir: [1, 0.9, -1] } };
}
