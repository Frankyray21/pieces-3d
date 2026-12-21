// Avance complète V30 (P032) : mât 10 pi (P130) et tête de rotation (P138)
// et les sous-assemblages de leurs fiches, placés d'après les vues des pages 32
// (de dos) et 34 (de face) : vérins stinger 50/50 et leurs supports, centreur
// fendu et son pied, déflecteur de roches, plaque à coins, bras de tige, vannes,
// support de traversée, boucle de boyaux ; petits supports et boyaux d'air simplifiés.
// Repère du mât (voir mast.js) : axe du mât selon +Y, face avant vers +Z, donc
// +X à droite vu de face (bras de tige, boîte de jonction) et −X à gauche
// (support de traversée, boyaux d'air, sélecteur 37).
// L'axe de forage passe à z = AX, devant la plaque porte-tête.
import { MAST, GUIDE } from './mast.js';
import { STINGER } from './parts/P164.js';
import { CENT098 } from './parts/P098.js';
import { DEFL036 } from './parts/P036.js';
import { pourEnsemble, sansInternes, tasser } from './parts/_ensemble.js';
import { CACHEES } from './parts/_cachees.js';

const AX = 0.565; // axe de forage (tête de rotation, centreur, plaque à coins)
/** Axe de forage dans le repère de l'avance (x = 0, z = AXE_FORAGE, le long de +Y) : pour la simulation. */
export const AXE_FORAGE = AX;
const SX = STINGER.x, SZ = STINGER.z; // vérins stinger, de part et d'autre du mât

const FOOT = -0.1; // pied du centreur (P116), au ras du bas du mât
const O46 = [-0.31, MAST.plateY + 0.25, MAST.plateZ + 0.1]; // support de traversée P046 (KIT058, P058)
const O156 = [-0.37, 1.88, -0.03]; // boucle de boyaux P156, entre le flanc du mât et le vérin −X (dégagée du pont, mât couché)
const YAIR = MAST.plateY + 0.147 + 0.305; // émerillon d'air de la tête

/** Boyaux dessinés sur l'avance : points et rayon (repère du mât) ; les sangles de P012 les suivent. */
export const BOYAUX = {
  // 39 — boucle de la tête : du support de traversée 9 au pied de la boucle, par-dessus le haut du mât
  h39: [[[-0.71, 2.72, 0.36], [-0.7, 2.98, 0.36], [-0.52, 3.22, 0.3], [-0.38, 3.08, 0.16], [-0.325, 2.75, 0.03], [-0.315, 1.94, -0.05]], 0.016],
  h45: [[[-0.14, YAIR, AX + 0.02], [-0.36, YAIR + 0.03, AX + 0.0], [-0.56, 2.835, 0.42], [-0.74, 2.82, 0.36]], 0.033],
  h47: [[[-1.03, 2.82, 0.23], [-1.0, 2.88, 0.06], [-0.84, 2.7, -0.1], [-0.72, 2.25, -0.13], [-0.72, 1.7, -0.12], [-0.76, 1.45, -0.1]], 0.033],
  h46: [[[-0.76, 1.33, -0.1], [-0.82, 0.8, -0.1], [-0.76, 0.15, -0.16], [-0.52, -0.02, -0.38], [-0.1, 0.05, -0.5]], 0.033],
};

export function P032(api) {
  const { box, cyl, ring, tube, plate, torus, fitting, enclosure, at, group } = api.S;
  const { THREE } = api;
  const P = (ref, obj, e) => api.part(ref, obj, e);
  const { width: W, plateY } = MAST;
  const PI = Math.PI, R90 = PI / 2;
  // Sous-assemblage détaillé : facettes q, pièces cachées retirées (_cachees.js), maillages fondus, détails tassés.
  const q0 = api.S.setQuality(1);
  api.S.setQuality(q0);
  const detail = (id, q, sans = []) =>
    tasser(THREE, pourEnsemble(THREE, api.sub(id, { quality: q * q0 }), new Set([...(CACHEES[id] ?? []), ...sans])), 0.005);

  // 32 — mât ; 33 — tête de rotation sur la plaque, 28 — cale entre plaque et tête
  P('32', detail('P130', 1), [0, 0, 0]);
  P('33', at(detail('P138', 0.65), [0, plateY, AX]), [0, 0.35, 1.1]);
  P('28', box(0.34, 0.36, 0.05, 'grey', { pos: [0, plateY, 0.305] }), [0, 0, 0.7]);
  // 29 — barres de guidage HH aux arêtes arrière du mât
  for (const s of [1, -1]) {
    const g = at(api.sub('P136'), [s * (W / 2 + GUIDE.thick / 2), 0.05, -MAST.depth / 2 + 0.0375]);
    if (s < 0) g.rotation.y = PI;
    P('29', g, [s * 0.35, 0, -0.2]);
  }

  // 42 — vérins stinger 50/50 Ø3 1/2, 48 po de course par côté (P164, double
  // tige, dessinés rentrés : fût de 2,92 m le long du mât de 10 pi) ;
  // 8 — rallonges de 17 po au bout des tiges basses (patin au sol).
  const yBas = STINGER.y + STINGER.ends[0]; // bout de la tige basse, vérin rentré
  for (const s of [1, -1]) {
    P('42', at(sansInternes(api.sub('P164')), [s * SX, STINGER.y, SZ]), [s * 0.75, 0, 0]);
    P('8', group(
      at(cyl(0.03, 0.432, 'steel'), [0, -0.216, 0]),
      at(cyl(0.065, 0.03, 'darkSteel'), [0, -0.447, 0]),
    ).translateX(s * SX).translateY(yBas).translateZ(SZ), [s * 0.75, -0.35, 0]);
  }
  // Supports des stinger, boulonnés aux flancs du mât : 23 (P118), 24 (P120), 25 (P122). Hauteurs relevées sur la
  // page 32 ; ceux du haut et du bas serrent les bagues d'appui des fûts.
  const yH = STINGER.y + STINGER.band, yB = STINGER.y - STINGER.band;
  [[1, yH, '23'], [1, 2.02, '23'], [-1, yH, '23'], [1, 1.78, '25'], [-1, 1.7, '25'], [1, 0.73, '25'], [1, yB, '24'], [-1, yB, '24']]
    .forEach(([s, y, ref]) => P(ref, at(detail({ 23: 'P118', 24: 'P120', 25: 'P122' }[ref], 0.35), [s * W / 2, y, SZ], [0, s < 0 ? PI : 0, 0]), [s * 0.5, 0, 0]));
  // 26 — collier de boyau, en porte-à-faux sur le vérin +X
  P('26', group(
    at(ring(0.066, 0.056, 0.05, 'steel', { seg: 28 }), [SX + 0.15, 2.12, SZ - 0.02]),
    at(box(0.05, 0.05, 0.012, 'steel'), [SX + 0.07, 2.12, SZ - 0.02]),
    at(ring(0.064, 0.058, 0.03, 'steel', { seg: 28 }), [SX, 2.12, SZ]),
    at(box(0.03, 0.045, 0.03, 'steel'), [SX + 0.15, 2.12, SZ + 0.052]),
  ), [0.6, 0, 0.2]);
  // 35 / 36 — clapets d'équilibrage des stinger : 35 derrière le vérin −X, 36 sur le flanc du vérin +X (pages 32, 148, 150)
  P('35', at(detail('P148', 0.35), [-SX, 1.94, SZ]), [-0.45, 0, -0.2]);
  P('36', at(detail('P150', 0.35), [SX + 0.096, 1.78, SZ - 0.135]), [0.45, 0, -0.2]);
  // 37 — sélecteur des stinger, sur le fût du vérin −X, à portée de main (page 32)
  P('37', at(detail('P152', 0.35), [-SX, 1.13, SZ]), [-0.45, 0, -0.35]);

  // Bas de l'avance : 22 centreur fendu et son pied (P092) sous le mât ; 34 mâchoires Ø5 po et 7 plaque à coins,
  // montées dans le centreur (lettres B et A de P098) ; 2 déflecteur de roches (P036), boulonné sous le pied.
  P('22', at(detail('P092', 0.27, ['3>A', '3>B']), [0, FOOT, AX - CENT098.drillZ]), [0, 0, 0.75]);
  P('34', at(detail('P146', 0.5), [0, FOOT + CENT098.jawY, AX]), [0, 0.3, 1.15]);
  P('7', at(detail('P044', 0.5), [0, FOOT + CENT098.slipY, AX], [0, -R90, 0]), [0, 0.5, 0.95]);
  P('2', at(detail('P036', 0.4), [0, FOOT - 0.2 - DEFL036.footY + 0.06, AX]), [0, -0.6, 0.6]);
  // 30 — collecteur du centreur, au dos du pied (page 32) ; 40 / 41 — raccords rapides 1/4 et 3/8
  P('30', at(detail('P126', 0.35), [0.2, FOOT + 0.06, -0.33], [0, PI, 0]), [0.15, -0.2, -0.4]);
  P('40', at(fitting(0.014, 0.035, 'brass', { axis: 'z' }), [-0.31, FOOT + 0.2, 0.0]), [-0.45, -0.1, 0.25]);
  P('41', at(fitting(0.018, 0.04, 'brass', { axis: 'z' }), [-0.27, FOOT + 0.2, 0.0]), [-0.4, -0.1, 0.25]);

  // 18 — bras de tige à axe unique (P070), côté +X : pinces sur l'axe de forage, ouvertes vers le mât (page 34) ;
  // axe des actionneurs à 30 po de l'axe de forage. Jeu de mâchoires de rechange (A) et longues
  // vis de fixation (21, 28 : appui sur l'avance non dessiné au manuel) laissés sur la fiche.
  P('18', at(detail('P070', 0.25, ['A', '21', '28']), [0.762, 0.5, AX], [0, PI, 0]), [0.9, 0, 0.5]);

  // Vannes et blocs : 5 / 14 clapets sur les flancs du mât, 11 / 12 dérivation à droite du pied
  P('5', at(detail('P042', 0.35), [W / 2 + 0.002, 1.35, 0.02], [0, 0, -R90]), [0.35, 0, 0]);
  P('14', at(detail('P056', 0.35), [-W / 2 - 0.002, 1.32, 0.0], [0, 0, R90]), [-0.35, 0, 0]);
  P('11', at(detail('P050', 0.35), [0.342, FOOT - 0.14, -0.16], [0, R90, 0]), [0.4, -0.1, 0]);
  P('12', at(detail('P052', 0.35), [0.342, FOOT - 0.12, -0.02], [0, R90, 0]), [0.4, 0, 0]);
  // 10 — ligne de graissage le long du flanc droit (raccords de graissage)
  P('10', group(
    tube([[W / 2 + 0.012, 0.6, 0.175], [W / 2 + 0.012, 2.2, 0.175]], 0.004, 'steel', { sharp: true, seg: 2 }),
    ...[0.8, 1.1, 1.4, 1.7, 2.0].map((y) => at(fitting(0.01, 0.02, 'brass', { axis: 'x' }), [W / 2 + 0.014, y, 0.175])),
  ), [0.3, 0, 0.1]);

  // Haut du mât : 27 garde de bride, 3 capteur de course (P040), 4 support de boîte de jonction
  P('27', group(
    at(cyl(0.12, 0.1, 'grey', { seg: 36 }), [0, MAST.length + 0.06, MAST.cylZ]),
    at(box(0.3, 0.012, 0.3, 'grey'), [0, MAST.length + 0.006, MAST.cylZ]),
  ), [0, 0.45, 0]);
  P('3', detail('P040', 0.35), [0.25, 0.5, -0.2]);
  // étrier en U et boîte, contre le vérin +X, sous le support du haut (page 34)
  P('4', group(
    at(box(0.006, 0.3, 0.17, 'grey'), [SX + 0.085, 2.64, SZ - 0.03]),
    ...[1, -1].map((s) => at(box(0.13, 0.006, 0.17, 'grey'), [SX + 0.147, 2.64 + s * 0.147, SZ - 0.03])),
    at(ring(0.066, 0.058, 0.04, 'grey', { seg: 28 }), [SX, 2.72, SZ]),
    at(ring(0.066, 0.058, 0.04, 'grey', { seg: 28 }), [SX, 2.56, SZ]),
    at(box(0.03, 0.2, 0.04, 'grey'), [SX + 0.072, 2.64, SZ]),
    at(enclosure(0.1, 0.24, 0.13, 'grey'), [SX + 0.147, 2.64, SZ - 0.03], [0, R90, 0]),
  ), [0.45, 0, -0.1]);

  // Air (côté −X, pages 32 et 34) : 44 adaptateur et 43 coude orientable sur l'émerillon, 45 vers le support de
  // traversée 9 (P046), 47 / 46 boyaux 2 po qui redescendent derrière le vérin −X, 6 support anti-fouet, 31 butée
  // d'émerillon, 1 attaches de sécurité
  P('44', at(fitting(0.04, 0.05, 'steel', { axis: 'x' }), [-0.06, YAIR, AX], [0, PI, 0]), [-0.3, 0.3, 0]);
  P('43', at(fitting(0.045, 0.06, 'steel', { axis: 'x' }), [-0.11, YAIR, AX], [0, PI, 0]), [-0.45, 0.35, 0]);
  P('9', at(detail('P046', 0.4), O46), [-0.55, 0.2, 0]);
  const boyau = (k, seg) => tube(BOYAUX[k][0], BOYAUX[k][1], 'black', { seg });
  P('45', boyau('h45', 24), [-0.4, 0.4, 0.3]);
  P('47', boyau('h47', 44), [-0.6, 0.45, -0.1]);
  P('46', group(boyau('h46', 50), at(ring(0.043, 0.02, 0.09, 'steel', { seg: 20 }), [-0.76, 1.39, -0.1])), [-0.6, 0, -0.35]);
  P('6', at(box(0.1, 0.04, 0.06, 'grey'), [-1.0, 2.86, 0.12]), [-0.55, 0.5, 0]);
  P('31', group(
    // montant posé sur le carter de la tête (page 34)
    at(box(0.03, 0.395, 0.03, 'grey'), [0.12, plateY + 0.3325, 0.42]),
    at(box(0.03, 0.03, 0.15, 'grey'), [0.12, plateY + 0.52, 0.49]),
  ), [0.4, 0.4, 0.2]);
  [BOYAUX.h45[0][1], BOYAUX.h47[0][2], BOYAUX.h47[0][4], BOYAUX.h46[0][2]]
    .forEach((p) => P('1', at(torus(0.04, 0.004, 'safety'), p, [R90, 0, 0]), [-0.25, 0, 0]));

  // 39 — boucle de boyaux de la tête (P156) derrière le vérin −X et ses boyaux ; 38 — arrêt d'urgence de la boucle
  P('39', group(
    at(detail('P156', 0.25), O156),
    ...[0, 1, 2].map((i) => tube(BOYAUX.h39[0].map(([x, y, z], k) => [x + (k < 3 ? 0.036 * i : 0), y + (k > 1 && k < 4 ? 0.02 * i : 0), z + (k > 2 ? 0.045 * i : 0)]), BOYAUX.h39[1], 'black', { seg: 44 })),
  ), [-0.5, 0, -0.3]);
  P('38', at(detail('P154', 0.25), [-SX, 1.28, SZ]), [-0.6, 0, 0.3]);
  return { view: { dir: [1.15, 0.5, 1.25] } };
}
