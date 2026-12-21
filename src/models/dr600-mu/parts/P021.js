// P021 — Transmission à deux vitesses Fairfield Torque-Hub 101A005 (T2A5C43S), pages 21 à 23 : fiche cotée (p. 21),
// coupe d'ensemble (p. 22) et liste de 42 repères (p. 23). P018 rep. 22.
//
// REPÈRE LOCAL : axe de la transmission le long de X ; origine au centre de la face d'appui de la bride de sortie
// (SAE « D », contre le couvercle de transmission de la tête) ; l'arbre de sortie cannelé dépasse vers +X, le corps
// s'étend vers −X jusqu'à la face du moteur (couvercle d'entrée SAE « C ») à x = −8,09 po. Cote axiale a (pouces)
// comptée depuis la face d'appui vers le moteur : x = −a·IN.
//
// COTES [manuel, fiche p. 21] : longueur 8,09 po ; bride de sortie Ø 10,5 × 0,5, 4 trous Ø 0,81 sur Ø 9 ; centrage
// Ø 6 × 0,48 ; corps Ø 8,1 jusqu'à a = 3,85, puis Ø 8,07 ; arbre de sortie 13 dents 8/16 (Ø 1 3/4), dépassant de
// 2,94 po, cannelé sur 1,25 ; entrée 14 dents 12/24 (Ø 1 1/4), centrage Ø 5 ; orifices de changement de vitesse
// 1/4-18 NPTF à ±12,5° sur le flanc ; réduction 3,46:1 ; 85 lb.
// [norme] roulements 9110K (50 × 80 × 16) et 9115K (75 × 115 × 20) ; joncs et joints toriques aux cotes de leur
// désignation (p. 23). [mesure, coupe p. 22] places axiales des organes : roulement de sortie et joint à lèvre dans
// le nez du carter, piston annulaire de changement de vitesse et son ressort, colliers de crabotage, porte-satellites
// à trois satellites sur aiguilles, couronne entre carter et couvercle, tenus par 12 vis 3/8-16 × 4,47 et 4 boulons
// 3/8-16 × 1,75. [estimé] dentures (nombres de dents choisis pour 3,46:1 : planétaire 15, satellites 11, couronne 37).
// Réducteur du commerce : carter, couronne et couvercle noirs.
import { IN } from './_tete600.js';
import { enJaune } from '../peinture.js';

const TAU = 2 * Math.PI;

export const FAIRFIELD = { len: 8.09 * IN, rBride: 5.25 * IN, rCorps: 4.05 * IN, arbre: 2.94 * IN, bc: 4.5 * IN };

export default enJaune(P021);
function P021(api) {
  const { S } = api;
  const { at, group, cyl, ring, lathe, torus, bolt, extrude, gear, bearing } = S;
  /** Pièce de révolution : profil [r, a] en pouces. */
  const L = (prof, m, seg = 48) => lathe(prof.map(([r, a]) => [r * IN, -a * IN]), m, { axis: 'x', seg });
  /** Anneau d'axe X : rayons et faces a0 < a1 (pouces). */
  const R = (ro, ri, a0, a1, m, seg = 40) => at(ring(ro * IN, ri * IN, (a1 - a0) * IN, m, { axis: 'x', seg }), [(-(a0 + a1) / 2) * IN, 0, 0]);
  const polar = (r, q, a) => [-a * IN, r * IN * Math.cos(q), r * IN * Math.sin(q)];
  const jonc = (r, a, int) => R(int ? r : r + 0.12, int ? r - 0.12 : r, a - 0.03, a + 0.03, 'blackOxide', 32);
  const tore = (r, a, w = 0.05, m = 'rubber') => at(torus(r * IN, w * IN, m, { axis: 'x' }), [-a * IN, 0, 0]);
  const P = (ref, obj, k, lat = null) => api.part(ref, obj, lat || [-k, 0, 0]);
  const cercle = (r, n = 64) => Array.from({ length: n }, (_, i) => [r * Math.cos((i / n) * TAU), r * Math.sin((i / n) * TAU)]);

  // ---------------------------------------------------------------- sortie
  // 1D — carter : bride SAE D percée (4 trous Ø 0,81 sur Ø 9), centrage Ø 6, corps Ø 8,1, nez du roulement.
  const BOLTS12 = Array.from({ length: 12 }, (_, k) => (k * TAU) / 12);
  const BOLTS4 = Array.from({ length: 4 }, (_, k) => TAU / 24 + (k * TAU) / 4);
  P('1D', group(
    at(extrude(cercle(5.25 * IN, 72), 0.5 * IN, 'black', {
      holes: [[0, 0, 3.0 * IN], ...[45, 135, 225, 315].map((d) => [4.5 * IN * Math.cos((d * Math.PI) / 180), 4.5 * IN * Math.sin((d * Math.PI) / 180), 0.405 * IN])],
    }), [-0.25 * IN, 0, 0], [0, Math.PI / 2, 0]),
    L([[1.3, -0.48], [3.0, -0.48], [3.0, 0.5], [4.05, 0.5], [4.05, 3.85], [3.55, 3.85], [3.55, 1.1], [1.575, 1.1], [1.575, 0.25], [1.3, 0.25]], 'black', 64),
    // Bossages des deux orifices de changement de vitesse (±12,5° du plan horizontal, côté +Z).
    ...[-12.5, 12.5].map((d) => at(cyl(0.35 * IN, 0.3 * IN, 'black', { seg: 16 }), polar(4.1, Math.PI / 2 + (d * Math.PI) / 180, d < 0 ? 1.3 : 2.4), [Math.PI / 2 + (d * Math.PI) / 180, 0, 0])),
  ), 0);
  // 1G — bouchons de plastique (2) des orifices 1/4 NPT.
  [-12.5, 12.5].forEach((d) => {
    const q = Math.PI / 2 + (d * Math.PI) / 180;
    P('1G', at(cyl(0.22 * IN, 0.2 * IN, 'safety', { seg: 12 }), polar(4.33, q, d < 0 ? 1.3 : 2.4), [q, 0, 0]), 0, [0, 0.1 * Math.cos(q), 0.1 * Math.sin(q)]);
  });
  // 7 — plaque d'identification ; 8 — clous cannelés (2).
  P('7', at(S.box(1.6 * IN, 0.02 * IN, 0.9 * IN, 'zinc'), polar(4.06, 0, 2.6)), 0, [0, 0.12, 0]);
  for (const s of [-1, 1]) P('8', at(cyl(0.05 * IN, 0.06 * IN, 'steel', { seg: 8 }), [(-2.6 + s * 0.65) * IN, 4.09 * IN, 0]), 0, [0, 0.16, 0]);

  // 1A — arbre de sortie : bout cannelé 13 dents (Ø 1 3/4, 1,25 po), portée du roulement, tête creuse cannelée.
  P('1A', group(
    at(gear(0.76 * IN, 0.875 * IN, 13, 1.25 * IN, 'steel', { axis: 'x' }), [2.315 * IN, 0, 0]),
    L([[0, -1.7], [0.8, -1.7], [0.8, -0.6], [0.984, -0.5], [0.984, 0.95], [1.25, 0.95], [1.25, 1.2], [1.0, 1.2], [1.0, 3.3], [0.55, 3.3], [0.55, 2.0], [0, 2.0]], 'steel', 40),
  ), -0.5);
  // 1B — joint à lèvre ; 1F — jonc intérieur 3,156 ; 1C — roulement 9110K ; 1E — jonc extérieur 1,969.
  P('1B', R(1.3, 0.984, -0.42, -0.1, 'rubber'), -0.38);
  P('1F', jonc(1.578, 0.2, true), -0.3);
  P('1C', at(bearing(40e-3, 25e-3, 16e-3, 'steel', { axis: 'x' }), [-0.6 * IN, 0, 0]), -0.22);
  P('1E', jonc(0.984, 1.0, false), -0.14);

  // ---------------------------------------------------------------- changement de vitesse
  // 3P — rondelles de butée (2) ; 3A — piston annulaire ; 3E, 3F, 3G — joints toriques ; 3H, 3Q — bagues anti-extrusion.
  [1.22, 3.52].forEach((a, i) => P('3P', R(0.945, 0.62, a, a + 0.1245, 'brass'), 0.1 + i * 0.54));
  P('3A', L([[2.27, 1.9], [2.68, 1.9], [2.68, 1.25], [3.54, 1.25], [3.54, 2.05], [2.93, 2.05], [2.93, 2.72], [2.27, 2.72]], 'steel', 56), 0.2);
  P('3E', tore(2.68, 1.45, 0.06), 0.14);
  P('3Q', R(2.74, 2.68, 1.52, 1.58, 'white'), 0.16);
  P('3F', tore(2.93, 2.3, 0.06), 0.26);
  P('3H', R(2.99, 2.93, 2.38, 2.44, 'white'), 0.28);
  P('3G', tore(3.54, 1.65, 0.09), 0.22);
  // 3B — roulement 9115K dans le piston, sur le collier 3J ; 3C — joncs intérieurs 4,500 (2) ; 3D — extérieurs 2,938 (2).
  P('3B', at(bearing(57.5e-3, 37.5e-3, 20e-3, 'steel', { axis: 'x' }), [-2.31 * IN, 0, 0]), 0.34);
  [1.87, 2.75].forEach((a, i) => P('3C', jonc(2.26, a, true), 0.3 + i * 0.08));
  [1.87, 2.75].forEach((a, i) => P('3D', jonc(1.47, a, false), 0.31 + i * 0.08));
  // 3J — collier de crabotage coulissant (porté par le roulement) ; 3L — ressort de rappel ; 3K — collier fixe.
  P('3J', group(
    L([[1.02, 1.6], [1.476, 1.6], [1.476, 2.85], [1.7, 2.85], [1.7, 3.1], [1.02, 3.1]], 'steel', 40),
    at(gear(1.7 * IN, 1.82 * IN, 24, 0.25 * IN, 'steel', { axis: 'x' }), [-2.975 * IN, 0, 0]),
  ), 0.44);
  P('3L', at(S.spring(1.25 * IN, 0.07 * IN, 1.5 * IN, 6, 'black', { axis: 'x' }), [-2.1 * IN, 0, 0]), 0.5);
  [1.5, 3.0].forEach((a, i) => P('3M', jonc(1.25, a, true), 0.48 + i * 0.1));
  P('3N', jonc(0.94, 1.45, false), 0.12);
  P('3K', group(
    L([[1.3, 3.15], [2.0, 3.15], [2.0, 3.5], [1.3, 3.5]], 'steel', 40),
    at(gear(1.86 * IN, 2.0 * IN, 24, 0.35 * IN, 'steel', { axis: 'x' }), [-3.325 * IN, 0, 0]),
  ), 0.6);

  // ---------------------------------------------------------------- train planétaire
  // 9 — joint torique -165 entre carter et couronne ; 4 — couronne ; 15 — joint torique -164 côté couvercle.
  P('9', tore(3.3, 3.85, 0.05), 0.66);
  const dents = (r, n) => Array.from({ length: n }, (_, k) => at(S.box(2.0 * IN, 0.12 * IN, 0.1 * IN, 'steel'), polar(r, (k * TAU) / n, 4.875), [(k * TAU) / n, 0, 0]));
  P('4', group(R(4.035, 3.42, 3.85, 5.9, 'black', 64), S.merged(dents(3.38, 37), 'steel')), 0.74);
  P('15', tore(3.3, 5.9, 0.05), 1.3);
  // 2A — porte-satellites : deux flasques, trois entretoises, moyeu cannelé vers l'arbre de sortie.
  const QP = [Math.PI / 2, Math.PI / 2 + TAU / 3, Math.PI / 2 + (2 * TAU) / 3];
  const flasque = (a) => at(extrude(cercle(3.2 * IN, 56), 0.35 * IN, 'steel', {
    holes: [[0, 0, 1.25 * IN], ...QP.map((q) => [2.3 * IN * Math.sin(q), 2.3 * IN * Math.cos(q), 0.375 * IN])],
  }), [-a * IN, 0, 0], [0, Math.PI / 2, 0]);
  P('2A', group(
    flasque(3.875), flasque(5.625),
    ...QP.map((q) => at(S.box(1.4 * IN, 0.7 * IN, 1.3 * IN, 'steel'), polar(2.55, q + TAU / 6, 4.75), [q + TAU / 6, 0, 0])),
    L([[1.02, 3.3], [1.45, 3.3], [1.45, 3.7], [1.02, 3.7]], 'steel', 32),
  ), 0.86);
  // 2G — rondelles de butée (2) de part et d'autre du porte-satellites.
  [3.62, 5.83].forEach((a, i) => P('2G', R(1.2, 0.878, a, a + 0.0615, 'brass'), 0.8 + i * 0.4));
  // 2D — axes des satellites (3) ; 2E — satellites (3) ; 2B — rondelles de butée (4 par satellite) ; 2C — aiguilles
  // (21 par satellite) ; 2F — goupilles élastiques (3) qui arrêtent les axes dans le porte-satellites.
  QP.forEach((q) => {
    const c = (a) => polar(2.3, q, a);
    P('2D', at(cyl(0.3745 * IN, 2.1 * IN, 'steel', { axis: 'x', seg: 20 }), c(4.75)), 1.24);
    P('2E', at(gear(0.72 * IN, 0.98 * IN, 11, 1.2 * IN, 'steel', { axis: 'x', hole: 0.5 * IN }), c(4.75)), 1.0);
    [4.08, 4.14, 5.36, 5.42].forEach((a, i) => P('2B', at(ring(0.72 * IN, 0.38 * IN, 0.06 * IN, 'brass', { axis: 'x', seg: 20 }), c(a)), i < 2 ? 0.94 : 1.1));
    for (let k = 0; k < 21; k++) {
      const t = (k * TAU) / 21;
      const [x, y, z] = c(4.75);
      P('2C', at(cyl(0.0625 * IN, 0.99 * IN, 'steel', { axis: 'x', seg: 6 }), [x, y + 0.437 * IN * Math.cos(t), z + 0.437 * IN * Math.sin(t)]), 1.04);
    }
    P('2F', at(cyl(0.078 * IN, 0.625 * IN, 'blackOxide', { seg: 8 }), polar(2.85, q, 5.625), [q, 0, 0]), 1.14, [-1.14, 0.08 * Math.cos(q), 0.08 * Math.sin(q)]);
  });
  // 5 — planétaire : denture au milieu des satellites, moyeu creux cannelé (14 dents 12/24) vers le moteur.
  P('5', group(
    at(gear(1.1 * IN, 1.34 * IN, 15, 1.3 * IN, 'steel', { axis: 'x', hole: 0.5 * IN }), [-4.75 * IN, 0, 0]),
    L([[0.55, 3.75], [0.875, 3.75], [0.875, 4.1], [0.55, 4.1]], 'steel', 28),
    L([[0.625, 5.4], [1.0, 5.4], [1.0, 6.9], [0.625, 6.9]], 'steel', 28),
  ), 1.4);
  // 11 et 13 — rondelles de butée entre porte-satellites, planétaire et couvercle.
  P('11', R(1.066, 0.7, 5.9, 5.9615, 'brass'), 1.5);
  P('13', R(1.0, 0.65, 5.97, 6.0945, 'brass'), 1.56);

  // ---------------------------------------------------------------- entrée
  // 12 — couvercle d'entrée (bride SAE C : centrage Ø 5, 4 trous 1/2-13 sur Ø 6,375 et 2 trous 5/8-11 sur Ø 7,125).
  P('12', group(
    L([[1.1, 6.15], [3.42, 6.15], [3.42, 5.9], [4.035, 5.9], [4.035, 6.7], [3.3, 6.7], [3.3, 7.5], [3.75, 7.5], [3.75, 8.09], [2.5, 8.09], [2.5, 7.9], [1.1, 7.9]], 'black', 64),
    ...[45, 135, 225, 315].map((d) => at(cyl(0.22 * IN, 0.04 * IN, 'blackOxide', { axis: 'x', seg: 12 }), polar(3.1875, (d * Math.PI) / 180, 8.08))),
    ...[0, 180].map((d) => at(cyl(0.27 * IN, 0.04 * IN, 'blackOxide', { axis: 'x', seg: 12 }), polar(3.5625, (d * Math.PI) / 180, 8.08))),
  ), 1.7);
  // 10 — bouchons magnétiques 1/4 NPTF (3) sur le pourtour du couvercle (remplissage, niveau, vidange).
  [0, 90, 180].forEach((d) => {
    const q = (d * Math.PI) / 180;
    P('10', at(group(cyl(0.27 * IN, 0.12 * IN, 'zinc', { seg: 6 }), at(cyl(0.2 * IN, 0.3 * IN, 'zinc', { seg: 12 }), [0, -0.2 * IN, 0])), polar(4.0, q, 7.55), [q, 0, 0]), 1.7, [-1.7, 0.1 * Math.cos(q), 0.1 * Math.sin(q)]);
  });
  // 6 — vis CHC 3/8-16 × 4,47 (12) : têtes dans le carter, au travers de la couronne, taraudées dans le couvercle.
  BOLTS12.forEach((q) => P('6', at(bolt(0.375 * IN, 4.47 * IN, 'blackOxide', { axis: 'x', head: 'socket' }), polar(3.74, q, 2.3)), -0.9));
  // 14 — boulons 3/8-16 × 1,75 grade 8 (4) et 16 — rondelles Grower (4), côté couvercle.
  BOLTS4.forEach((q) => {
    P('14', at(bolt(0.375 * IN, 1.75 * IN, 'zinc', { axis: '-x' }), polar(3.74, q, 6.794)), 2.0);
    P('16', at(ring(0.33 * IN, 0.195 * IN, 0.094 * IN, 'zinc', { axis: 'x', seg: 16 }), polar(3.74, q, 6.747)), 1.9);
  });

  return { view: { dir: [0.9, 0.6, 1] } };
}
