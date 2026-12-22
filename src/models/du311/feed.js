// Avance complète V30 (P032) : mât 10 pi (P130) et tête de rotation (P138)
// et les sous-assemblages de leurs fiches, placés d'après les vues des pages 32
// (de dos) et 34 (de face) : vérins stinger 50/50 et leurs supports, centreur
// fendu et son pied, déflecteur de roches, plaque à coins, bras de tige, vannes,
// support de traversée, boucle de boyaux ; petits supports simplifiés. Boyaux d'air 2 po (45, 47, 46) et boucle des six
// boyaux de la tête (39) branchés de raccord à raccord (parts/_boyaux.js), tracés cuits dans la machine.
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
import { boyau, pointsCuits, prise, priseEn, surMale } from './parts/_boyaux.js';
import { PRISES046 } from './parts/P046.js';
import { PRISES156 } from './parts/P156.js';
import { whipCheckMount } from './parts/_avance_a.js';
import { AVANT, MALE_BRIDE } from './frame.js';

const AX = 0.565; // axe de forage (tête de rotation, centreur, plaque à coins)
/** Axe de forage dans le repère de l'avance (x = 0, z = AXE_FORAGE, le long de +Y) : pour la simulation. */
export const AXE_FORAGE = AX;
const SX = STINGER.x, SZ = STINGER.z; // vérins stinger, de part et d'autre du mât

const FOOT = -0.1; // pied du centreur (P116), au ras du bas du mât
const O46 = [-0.31, MAST.plateY + 0.2, MAST.plateZ + 0.1]; // support de traversée P046 (KIT058, P058)
// Boucle de boyaux P156 (pages 32 et 34) : à l'extérieur du vérin −X, contre le bout du support 25, garde tournée vers
// l'avant ; ses peignes sont dans l'axe des six traversées de P046.
const O156 = [-0.79, 1.8, 0.1], T156 = [0, -Math.PI / 2, 0];
const YAIR = MAST.plateY + 0.147 + 0.305; // émerillon d'air de la tête
const ZAIR = AX - 0.0375; // face arrière de son bloc d'arrivée d'air
const TOUR = 0.6; // émerillon de P046 tourné vers le haut (rad), page 34

// Pose de l'avance dans la machine (P010) : (x, y, z) → (2,86 + z ; 0,92 + y ; −x). La bride d'air du châssis, elle, est fixe.
const enMachine = ([x, y, z]) => [-z, y - 0.92, x - 2.86];
const R2 = 0.0335, RB = { 6: 0.009, 8: 0.011, 12: 0.015 }; // rayons extérieurs des boyaux : 2 po, 3/8, 1/2 et 3/4 po

/** Prises des boyaux de l'avance (repère du mât). */
const PRISES = () => {
  const a = PRISES046(TOUR), b = PRISES156();
  return {
    coude43: prise([-0.066, YAIR, ZAIR - 0.119], [-1, 0, 0]),
    air10: priseEn(a.air10, O46), air1: priseEn(a.air1, O46), haut: a.haut.map((q) => ({ ...priseEn(q, O46), n: q.n })),
    airHaut: priseEn(b.airHaut, O156, T156), airBas: priseEn(b.airBas, O156, T156),
    boucle: b.boucle.map((q) => ({ ...priseEn(q, O156, T156), n: q.n, peignes: q.peignes.map((p) => priseEn({ p, d: [0, 1, 0] }, O156, T156).p) })),
    bride: prise(enMachine([AVANT.brideAir[0], AVANT.brideAir[1], AVANT.brideAir[2] + MALE_BRIDE]), [-1, 0, 0]),
  };
};

/** Points de passage d'un boyau de la boucle : de p (P046) en crosse au-dessus du dernier peigne, puis de peigne en peigne
 *  jusqu'à q (P156) ; la crosse prend le mou de la longueur l. */
function crosse(p, q, peignes, l) {
  const c = peignes.at(-1), y0 = c.y + 0.03, D = Math.hypot(p.x - c.x, p.z - c.z), ux = (p.x - c.x) / D, uz = (p.z - c.z) / D, R = Math.max(0.15, D / 2 + 0.02);
  const en = (s, y) => [c.x + ux * s, y, c.z + uz * s];
  const chemin = (e) => [
    en(D + (2 * R - D) * 0.3, p.y + 0.2), en(D + (2 * R - D) * 0.8, y0 + e / 2 - 0.05),
    ...[0, 1, 2, 3, 4, 5, 6].map((k) => en(R * (1 + Math.cos((k * Math.PI) / 6)), y0 + e + R * Math.sin((k * Math.PI) / 6))),
    ...peignes.toReversed().map((v) => v.toArray()),
  ];
  const longueur = (e) => { const v = [p.toArray(), ...chemin(e), q.toArray()]; return v.slice(1).reduce((s, w, i) => s + Math.hypot(w[0] - v[i][0], w[1] - v[i][1], w[2] - v[i][2]), 0); };
  let a = -0.06, b = 0.5;
  for (let t = 0; t < 30; t++) { const m = (a + b) / 2; if (longueur(m) < l) a = m; else b = m; }
  return chemin(a);
}

/** Boyaux dessinés sur l'avance : points et rayon (repère du mât) ; les sangles de P012 les suivent. */
export const BOYAUX = (() => {
  const p = PRISES(), m = (cle, ...l) => pointsCuits(cle) ?? l.map((q) => (q.isVector3 ? q.toArray() : q));
  return {
    // 39 — boucle de la tête : le premier des six boyaux, du support de traversée 9 au pied de la boucle
    h39: [m('P032.39-0', p.haut[0].p, ...p.boucle[0].peignes.toReversed(), p.boucle[0].p), RB[12]],
    h45: [m('P032.45', p.coude43.p, p.air10.p), R2],
    h47: [m('P032.47', p.air1.p, [-1, 3.1, -0.1], p.airHaut.p), R2],
    h46: [m('P032.46', p.airBas.p, enMachine([2.6, 0.1, 0.9]), p.bride.p), R2],
  };
})();

export function P032(api) {
  const { box, cyl, ring, tube, torus, fitting, enclosure, nut, at, group } = api.S;
  const { THREE } = api;
  const P = (ref, obj, e) => api.part(ref, obj, e);
  const { width: W, plateY } = MAST;
  const PI = Math.PI, R90 = PI / 2;
  // Sous-assemblage détaillé : facettes q, pièces cachées retirées (_cachees.js), maillages fondus, détails tassés.
  const q0 = api.S.setQuality(1);
  api.S.setQuality(q0);
  const detail = (id, q, sans = [], opts = {}) =>
    tasser(THREE, pourEnsemble(THREE, api.sub(id, { quality: q * q0, ...opts }), new Set([...(CACHEES[id] ?? []), ...sans])), 0.005);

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

  // Air (côté −X, pages 32 et 34) : 44 adaptateur -32 vissé dans le bloc de l'émerillon, 6 support anti-fouet, 43 coude
  // 90° à écrou tournant, 45 (20 po) vers l'adaptateur 10 du support de traversée 9 (P046) ; de l'émerillon de P046,
  // 47 (85 po) monte, passe derrière le vérin −X et descend sur la traversée de P156 ; dessous, 46 (162 po) pend jusqu'au
  // sol et remonte à la bride d'air du châssis (fiche P322, repère 27 de P186) ; 31 butée d'émerillon, 1 attaches de sécurité.
  // Le dessin tourne l'adaptateur 44 vers l'avant ; ici vers l'arrière, dans l'axe de la potence 9 telle qu'elle est posée.
  const C = PRISES(), Q = api.S.setQuality(1);
  api.S.setQuality(Math.max(0.6, 0.7 * Q));
  P('44', at(group(nut(0.0699, 0.022, 'zinc', { pos: [0, 0.017, 0] }), cyl(0.0305, 0.016, 'zinc', { pos: [0, 0.03, 0], seg: 20 })), [0, YAIR, ZAIR], [-R90, 0, 0]), [0, 0.3, -0.3]);
  P('6', at(whipCheckMount(), [0, YAIR, ZAIR - 0.0032]), [0, 0.5, -0.2]);
  P('43', at(group(
    nut(0.0762, 0.034, 'zinc', { pos: [0, 0.05, 0] }),
    tube([[0, 0.064, 0], [0, 0.074, 0], [-0.0065, 0.0963, 0], [-0.0223, 0.1125, 0], [-0.045, 0.119, 0], [-0.05, 0.119, 0]], 0.0325, 'zinc', { seg: 12, radial: 18 }),
    nut(0.0699, 0.018, 'zinc', { axis: 'x', pos: [-0.056, 0.119, 0] }),
    cyl(0.0305, 0.03, 'zinc', { axis: 'x', pos: [-0.079, 0.119, 0], seg: 20 }),
  ), [0, YAIR, ZAIR], [-R90, 0, 0]), [-0.15, 0.35, -0.3]);
  api.S.setQuality(Q);
  // sans la fourche 5, « only required for the 6245 top drive » (page 46) : la tête 33 a sa butée 31
  P('9', at(detail('P046', 0.4, ['5'], { emerillon: TOUR }), O46), [-0.55, 0.2, 0]);
  const nu = { raccordA: { adapt: false }, raccordB: { adapt: false } }; // les mâles JIC sont déjà sur les pièces
  const air = (de, vers) => ({ ...nu, circuit: ['air', 'Air comprimé', de, vers] });
  P('45', boyau('P032.45', C.coude43, C.air10, R2, air('Support de traversée', 'Émerillon de la tête')), [-0.4, 0.4, 0.3]);
  P('47', boyau('P032.47', C.air1, C.airHaut, R2, { ...air('Boucle de boyaux', 'Support de traversée'), long: 1.7, via: [[-1.1, 3.12, 0.02], [-0.98, 3.2, -0.2], [-0.8, 2.8, -0.24], [-0.74, 2.4, -0.1]] }), [-0.6, 0.45, -0.1]);
  P('46', boyau('P032.46', C.airBas, C.bride, R2, {
    ...air('Bride d’air du châssis', 'Boucle de boyaux'), long: 3.68, sol: 0,
    via: [[2.88, 1.3, 0.84], [2.86, 0.5, 0.88], [2.68, 0.07, 0.92], [2.3, 0.06, 0.98], [2.02, 0.5, 1.0], [1.86, 0.92, 0.95]].map(enMachine),
  }), [-0.6, 0, -0.35]);
  P('31', group(
    // montant posé sur le carter de la tête (page 34)
    at(box(0.03, 0.395, 0.03, 'grey'), [0.12, plateY + 0.3325, 0.42]),
    at(box(0.03, 0.03, 0.15, 'grey'), [0.12, plateY + 0.52, 0.49]),
  ), [0.4, 0.4, 0.2]);
  // 1 — attaches de sécurité, serrées sur les boyaux d'air
  if (!globalThis.CUISSON_DU311) {
    for (const [k, u] of [['h45', 0.5], ['h47', 0.4], ['h47', 0.9], ['h46', 0.3]]) {
      const [l, r] = BOYAUX[k], i = Math.min(l.length - 2, Math.max(1, Math.round(u * (l.length - 1))));
      const p = new THREE.Vector3(...l[i]), t = new THREE.Vector3(...l[i + 1]).sub(new THREE.Vector3(...l[i - 1])).normalize();
      const o = torus(r + 0.0035, 0.004, 'safety');
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), t); o.position.copy(p);
      P('1', o, [-0.25, 0, 0]);
    }
  }

  // 39 — boucle de boyaux de la tête (P156) : ses deux câbles finissent sur le support 9 et portent les six boyaux de la
  // trousse 15 (P058 : 13 ×2, 6, 10 ×2, 8), des traversées de P156 à celles de P046, dans l'alvéole de leur grosseur à
  // chaque peigne ; 38 — arrêt d'urgence de la boucle, bras vers l'avant.
  const versP156 = ([x, y, z]) => [z - O156[2], y - O156[1], O156[0] - x]; // repère du mât → repère de la fiche P156
  const LONG = [85, 85, 90, 89, 89, 89]; // longueurs de la liste (po)
  P('39', group(
    at(detail('P156', 0.25, globalThis.CUISSON_DU311 ? ['7', '11'] : ['11'], { cables: [versP156([-0.5, O46[1] + 0.004, O46[2] - 0.045]), versP156([-0.81, O46[1] + 0.034, O46[2] - 0.05])] }), O156, T156),
    ...C.boucle.map((q, i) => {
      const r = RB[q.n], b = C.haut[i];
      return boyau(`P032.39-${i}`, surMale(b, r), surMale(q, r), r, {
        ...nu, tenus: q.peignes.flatMap((p) => [-0.013, 0.013].map((e) => [p.x, p.y + e, p.z])), via: crosse(b.p, q.p, q.peignes, LONG[i] * 0.0254 - 6.6 * r), mou: 1,
        circuit: ['tete', 'Boyaux de la tête de rotation', 'Boucle de boyaux', 'Support de traversée'],
      });
    }),
  ), [-0.5, 0, -0.3]);
  P('38', at(detail('P154', 0.25), [-SX, 1.28, SZ], [0, 1.4, 0]), [-0.6, 0, 0.3]);
  return { view: { dir: [1.15, 0.5, 1.25] } };
}
