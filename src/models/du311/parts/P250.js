// P250 — Réservoir de carburant CX030719 rév. 1 (page 250) : « FUEL TANK
// ASSEMBLY », repère 7 de l'ensemble moteur diesel P242. Caisson soudé (5) en
// tôle, quatre pattes de fixation percées au pied des joues d'extrémité ; sur
// le dessus : piquage de remplissage 2 po coiffé du coude 2 po (8), d'où part
// le boyau de remplissage 2 po × 43 1/2 po (9) vers le goulot déporté (P242
// rep. 12) que ferme le bouchon (1) ; piquage 2 po fermé par la réduction
// 2 × 3/8 NPT (12) portant le raccord cannelé (13) du boyau d'évent
// 3/8 × 48 po (2) ; bride annulaire soudée sous la plaque de
// visite (4) — joint (6), huit vis 1/4-20 × 1/2 (14) et rondelles plates (15)
// — qui porte la jauge VDO 0-99 Ω à tube (3), le tube plongeur 3/8 po
// d'aspiration (7) sous le raccord 3/8 NPT-JIC -06 (11) et le retour
// 1/4 NPT-JIC -06 (10).
// Repère : origine au centre de la face inférieure du réservoir (face d'appui
// des pattes sur le châssis) ; X le long du réservoir (+X vers la plaque de
// visite, -X vers le coude de remplissage), Y vers le haut, +Z vers la grande
// face visible de la page 250. Dessus du réservoir à y = 0.483.
// Encombrement ≈ 1.18 (X, de -0.77 au goulot à 0.43) × 0.92 (Y, jusqu'au
// bouchon) × 1.17 (Z) m ; caisson seul 0.813 × 0.483 × 0.432 m.
// Cotes : visserie, boyaux (diamètre, longueur) et raccords d'après la liste ;
// caisson (32 × 19 × 17 po, ≈ 170 L) et positions des piquages estimés d'après
// les proportions de la page 250 (rien n'est coté).
// Goulot : page 242, il est dessiné en travers du réservoir, bouchon du côté de
// la grande face (+Z), l'axe descendant de 15° vers le boyau, avec un petit tube
// au dos de sa collerette, lu comme le piquage de l'évent. Le coude 8 sortant
// vers -X (pages 242 et 250), les deux boyaux tournent donc d'un quart de tour ;
// NECK est la place où ils ont ensemble leur longueur de liste sans se plier.
// Sur cette fiche seule, leurs bouts côté goulot restent libres : la pièce qui
// les reçoit est le repère 12 de P242. Aucun collier ne figure dans la liste.

import { ACC, IN } from './_moteur_surpresseur.js';
import { boyau } from './_boyaux.js';
import { mat } from '../../../viewer/materials.js';

const I = (v) => v * IN;
const L = I(32), H = I(19), W = I(17), T = I(0.1345); // caisson, tôle 10 ga
// Piquages du dessus (x, z) : remplissage (coude 8), évent (réduction 12), plaque de visite.
const FILL = [-0.32, 0], VENT = [-0.18, -0.045], COVER = [0.2, -0.02];
const RC = I(3.75); // rayon extérieur de la plaque de visite (Ø 7 1/2 po)
const BC = I(3.25); // cercle des vis 1/4-20
// Goulot déporté : p bout côté boyau 9, u axe vers le bouchon, l longueur jusqu'à la collerette, r rayon du tube ;
// v bout du piquage d'évent.
const PENTE = Math.PI / 12, U = [0, Math.sin(PENTE), Math.cos(PENTE)], N = [0, Math.cos(PENTE), -Math.sin(PENTE)];
const PN = [-0.72, 0.8, 0.73], LN = I(4.4);
const NECK = { p: PN, u: U, n: N, l: LN, r: I(1), v: PN.map((c, k) => c + U[k] * (LN - I(1.6)) + N[k] * I(1.63)), rv: I(0.2) };

export const TANK250 = { size: [L, H, W], fill: FILL, cover: COVER, neck: NECK };

export default function P250(api) {
  const { THREE, S } = api;
  const { box, cyl, plate, lathe, thread, tube, ring, weld, weldRing, merged, at, group } = S;
  const P = (ref, obj, e) => api.part(ref, obj, e);

  // ------------------------------------------------------------ 5 — caisson soudé
  // Dessus et fond rapportés sur une enveloppe pliée ; joues d'extrémité ;
  // cordons sur les arêtes verticales ; pattes 2 × 3 po percées Ø 9/16 au pied
  // des joues, aux quatre coins ; trois piquages soudés sur le dessus.
  const shellParts = [
    box(L, H - 2 * T, W, 'grey', { r: I(0.25), pos: [0, H / 2, 0] }),
    at(plate(L + I(0.12), W + I(0.12), T, 'grey'), [0, H - T / 2, 0]),
    at(plate(L + I(0.12), W + I(0.12), T, 'grey'), [0, T / 2, 0]),
  ];
  const beads = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    // Patte : plat 3 × 2 × 1/4 po soudé sur la joue, dépassant de 1 1/2 po.
    const x = sx * (L / 2 + I(0.75)), z = sz * (W / 2 - I(1.6));
    shellParts.push(at(plate(I(1.5) + I(0.6), I(2), I(0.25), 'grey', { holes: [[sx * I(0.25), 0, I(0.28)]], r: I(0.3) }), [x - sx * I(0.3), I(0.125), z]));
    shellParts.push(box(I(0.25), I(1.6), I(2), 'grey', { pos: [sx * (L / 2 + I(0.125)), I(0.8), z] }));
    beads.push(weld([[sx * (L / 2 + I(0.25)), I(0.27), z - I(1)], [sx * (L / 2 + I(0.25)), I(0.27), z + I(1)]], I(0.18), 'grey'));
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    beads.push(weld([[sx * (L / 2 + I(0.03)), T * 1.5, sz * (W / 2 + I(0.03))], [sx * (L / 2 + I(0.03)), H - T * 1.5, sz * (W / 2 + I(0.03))]], I(0.16), 'grey'));
  }
  // Piquages : demi-manchons 2 po (remplissage, évent) et bride annulaire de la visite.
  const od2 = ACC.pipeOD(32);
  for (const [x, z] of [FILL, VENT]) {
    shellParts.push(lathe([[od2 / 2 * 0.98, H], [od2 / 2 * 1.28, H], [od2 / 2 * 1.28, H + I(1.0)], [od2 / 2 * 0.98, H + I(1.0)], [od2 / 2 * 0.98, H]], 'grey', { seg: 28, pos: [x, 0, z] }));
    beads.push(weldRing(od2 / 2 * 1.3, I(0.18), 'grey', { pos: [x, H + I(0.05), z] }));
  }
  const ringT = I(0.375), yR = H + ringT; // dessus de la bride (appui du joint)
  shellParts.push(at(ring(RC, I(2.5), ringT, 'grey', { seg: 48 }), [COVER[0], H + ringT / 2, COVER[1]]));
  // Taraudages 1/4-20 de la bride (amorces sombres).
  const taps = [];
  for (let k = 0; k < 8; k++) {
    const a = Math.PI / 8 + (k * Math.PI) / 4;
    taps.push(at(cyl(I(0.11), 0.001, 'blackOxide', { seg: 10 }), [COVER[0] + Math.cos(a) * BC, yR + 0.0002, COVER[1] + Math.sin(a) * BC]));
  }
  beads.push(weldRing(RC + I(0.03), I(0.16), 'grey', { pos: [COVER[0], H + I(0.05), COVER[1]] }));
  P('5', group(merged(shellParts, 'grey'), merged(beads, 'grey'), merged(taps, 'blackOxide')), [0, 0, 0]);

  // ------------------------------------------------------------ 6 — joint de la plaque de visite
  const tg = I(0.0625);
  const gHoles = [];
  for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + (k * Math.PI) / 4; gHoles.push([Math.cos(a) * BC, Math.sin(a) * BC, I(0.14)]); }
  P('6', at(plate(RC * 2, RC * 2, tg, 'rubber', { r: RC, holes: [...gHoles, [0, 0, I(2.5)]] }), [COVER[0], yR + tg / 2, COVER[1]]), [0, 0.1, 0]);

  // ------------------------------------------------------------ 4 — plaque de visite
  // Disque Ø 7 1/2 × 1/4 po : alésage Ø 2 1/8 de la jauge (cinq trous de vis
  // de sa bride), deux bossages taraudés 3/8 et 1/4 NPT ; écrou JIC soudé
  // dessous au droit du bossage 3/8 pour le tube plongeur.
  const tp = I(0.25), yP = yR + tg; // dessous de la plaque
  const pHoles = [...gHoles, [0, 0, I(1.06)]];
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 + Math.PI / 2; pHoles.push([Math.cos(a) * I(1.42), Math.sin(a) * I(1.42), I(0.09)]); }
  const PORT11 = [-I(0.75), I(1.75)], PORT10 = [I(0.75), I(1.75)]; // (x, z) locaux sur la plaque
  const cover = [at(plate(RC * 2, RC * 2, tp, 'grey', { r: RC, holes: pHoles }), [0, tp / 2, 0])];
  for (const [[x, z], d] of [[PORT11, 6], [PORT10, 4]]) {
    const r = ACC.pipeOD(d) / 2 * 1.35;
    cover.push(lathe([[r * 0.7, tp], [r, tp], [r, tp + I(0.5)], [r * 0.7, tp + I(0.5)], [r * 0.7, tp]], 'grey', { seg: 20, pos: [x, 0, z] }));
  }
  cover.push(at(cyl(I(0.3), I(0.4), 'grey', { seg: 6 }), [PORT11[0], -I(0.2), PORT11[1]]));
  P('4', at(group(merged(cover, 'grey')), [COVER[0], yP, COVER[1]]), [0, 0.2, 0]);

  // ------------------------------------------------------------ 3 — jauge VDO (tube)
  // Bride Ø 2 7/8 à cinq vis cruciformes, capuchon et cosses en tête, tube
  // Ø 1 po qui descend à 1 po du fond.
  const yT = yP + tp; // dessus de la plaque
  const sender = group(
    merged([
      lathe([[0, 0], [I(1.44), 0], [I(1.44), I(0.08)], [I(1.2), I(0.16)], [I(0.9), I(0.22)], [I(0.9), I(0.55)], [I(0.75), I(0.62)], [0, I(0.62)]], 'zinc', { seg: 36 }),
      lathe([[I(0.47), -(yT - I(1))], [I(0.5), -(yT - I(1))], [I(0.5), 0], [I(0.47), 0]], 'zinc', { seg: 20 }),
    ], 'zinc'),
    merged(Array.from({ length: 5 }, (_, k) => { const a = (k / 5) * Math.PI * 2 + Math.PI / 2; return at(cyl(I(0.15), I(0.08), 'steel', { seg: 10 }), [Math.cos(a) * I(1.42), I(0.11), -Math.sin(a) * I(1.42)]); }), 'steel'),
    merged([box(I(0.55), I(0.3), I(0.35), 'plastic', { pos: [0, I(0.77), 0] }), box(I(0.08), I(0.25), I(0.3), 'plastic', { pos: [I(0.18), I(1.0), 0] })], 'plastic'),
    merged([at(cyl(I(0.06), I(0.3), 'brass', { seg: 8 }), [-I(0.12), I(1.0), 0])], 'brass'),
  );
  P('3', at(sender, [COVER[0], yT, COVER[1]]), [0, 0.45, 0]);

  // ------------------------------------------------------------ 14, 15 — vis 1/4-20 × 1/2 et rondelles
  const tw = I(0.05);
  for (const [x, z] of gHoles) {
    P('15', at(ACC.flatWasher(S, 0.25), [COVER[0] + x, yT, COVER[1] + z]), [0, 0.25, 0]);
    P('14', at(ACC.hhcs(S, 0.25, 0.5), [COVER[0] + x, yT + tw, COVER[1] + z]), [0, 0.3, 0]);
  }

  // ------------------------------------------------------------ 11, 10 — adaptateurs NPT-JIC -06
  P('11', at(ACC.straight(S, { a: 6, b: 6 }), [COVER[0] + PORT11[0], yT + I(0.5), COVER[1] + PORT11[1]]), [0, 0.32, 0]);
  P('10', at(ACC.straight(S, { a: 4, b: 6 }), [COVER[0] + PORT10[0], yT + I(0.5), COVER[1] + PORT10[1]]), [0, 0.32, 0]);

  // ------------------------------------------------------------ 7 — tube plongeur 3/8 po
  // Tube acier 3/8 × 0.035 po, écrou JIC -06 et manchon en tête (vissé sous la
  // plaque), extrémité coupée en biais à 1 1/2 po du fond.
  const yTop7 = yP - I(0.4);
  const r7 = I(0.375) / 2;
  P('7', at(group(
    merged([
      lathe([[r7 * 0.75, I(1.5) - yTop7], [r7, I(1.5) - yTop7], [r7, 0], [r7 * 0.75, 0]], 'steel', { seg: 12 }),
    ], 'steel'),
    merged([lathe([[r7 * 1.02, -I(0.35)], [I(0.3), -I(0.3)], [I(0.3), 0], [r7 * 1.02, 0]], 'zinc', { seg: 6 })], 'zinc'),
  ), [COVER[0] + PORT11[0], yTop7, COVER[1] + PORT11[1]]), [0, 0.1, 0]);

  // ------------------------------------------------------------ 12, 13 — réduction 2 × 3/8 et raccord cannelé
  const yV = H + I(1.0);
  P('12', at(ACC.hexBushing(S, 32, 6, 'zinc'), [VENT[0], yV, VENT[1]]), [0, 0.12, 0]);
  // 13 — mâle 3/8 NPT, six-pans 11/16, cannelure pour boyau 3/8 (trois crans).
  const yB = yV + I(0.45);
  const barb = merged([
    lathe([[0, -I(0.4)], [I(0.3), -I(0.4)], ...thread(I(0.31), -I(0.38), 0, { r1: I(0.335), maxTurns: 5 }).slice(1), [0, 0]], 'brass', { seg: 14 }),
    lathe([[0, 0], [I(0.397), 0], [I(0.397), I(0.3)], [0, I(0.3)]], 'brass', { seg: 6 }),
    lathe([[I(0.12), I(0.3)], [I(0.2), I(0.3)], [I(0.2), I(0.36)], [I(0.24), I(0.5)], [I(0.18), I(0.52)], [I(0.24), I(0.68)], [I(0.18), I(0.7)], [I(0.24), I(0.86)], [I(0.16), I(0.9)], [I(0.12), I(0.9)]], 'brass', { seg: 14 }),
  ], 'brass');
  P('13', at(barb, [VENT[0], yB, VENT[1]]), [0, 0.2, 0]);

  // ------------------------------------------------------------ 2 — boyau d'évent 3/8 × 48 po
  // Enfilé jusqu'au six-pans du raccord cannelé 13, il monte et rejoint le petit piquage du goulot.
  const contre = U.map((c) => -c); // sens dans lequel les deux boyaux quittent le goulot
  const sur = (q, t) => q.map((c, k) => c + U[k] * t);
  P('2', boyau('P250.2', { p: [VENT[0], yB + I(0.31), VENT[1]], d: [0, 1, 0] }, { p: sur(NECK.v, I(0.9)), d: contre }, I(0.32), {
    nuA: true, nuB: true, long: I(48), raideur: 0.3,
    via: [[VENT[0] - 0.02, 0.78, VENT[1] + 0.02], [-0.36, 0.86, 0.16], [-0.62, 0.85, 0.45]],
  }), [0, 0.12, -0.12]);

  // ------------------------------------------------------------ 8 — coude 2 po
  // Tuyau 2 po coupé d'onglet et soudé (page 250) : fût vissé dans le piquage, sortie droite vers -X.
  const yF = H + I(1.0), R8 = od2 / 2, yS = yF + I(2.6), xS = FILL[0] - I(4.1);
  const onglet = [], idx = [], nb = 30;
  for (let k = 0; k <= nb; k++) {
    const a = (k / nb) * Math.PI * 2, c = Math.cos(a) * R8, z = Math.sin(a) * R8;
    onglet.push([c, yF, z], [c, yS + c, z], [c, yS + c, z], [xS - FILL[0], yS + c, z]);
    if (k) for (const b of [0, 2]) { const p = 4 * (k - 1) + b; idx.push(p, p + 1, p + 5, p, p + 5, p + 4); }
  }
  const gC = new THREE.BufferGeometry();
  gC.setAttribute('position', new THREE.Float32BufferAttribute(onglet.flat(), 3));
  gC.setIndex(idx);
  gC.computeVertexNormals();
  const tuyau = new THREE.Mesh(gC, mat('zinc'));
  P('8', at(group(
    tuyau,
    merged([
      lathe([[R8 * 0.6, yF - I(0.8)], [R8 * 0.97, yF - I(0.8)], ...thread(R8 * 0.97, yF - I(0.78), yF, { r1: R8, maxTurns: 6 }).slice(1), [R8, yF + 0.001]], 'zinc', { seg: 28 }),
      weld(Array.from({ length: nb }, (_, k) => { const a = (k / nb) * Math.PI * 2; return [Math.cos(a) * R8, yS + Math.cos(a) * R8, Math.sin(a) * R8]; }), I(0.16), 'zinc', { closed: true }),
    ], 'zinc'),
  ), [FILL[0], 0, FILL[1]]), [0, 0.18, 0]);

  // ------------------------------------------------------------ 9 — boyau de remplissage 2 po × 43 1/2 po
  // Enfilé de 1 1/4 po sur la sortie du coude et sur le goulot.
  const rh = I(1.0) + I(0.25); // Ø ext. 2 1/2 po
  P('9', group(
    boyau('P250.9', { p: [xS + I(1.25), yS, FILL[1]], d: [-1, 0, 0] }, { p: sur(NECK.p, I(1.25)), d: contre }, rh, {
      nuA: true, nuB: true, long: I(43.5), raideur: 0.5, radial: 18,
      via: [[-0.6, yS + 0.01, 0.03], [-0.71, yS + 0.05, 0.2], [-0.72, yS + 0.14, 0.45]],
    }),
    at(ring(rh, R8 * 0.99, 0.003, 'black', { axis: 'x' }), [xS + I(1.25), yS, FILL[1]]),
  ), [-0.08, 0.15, 0.12]);

  // ------------------------------------------------------------ 1 — bouchon de remplissage
  // Bouchon à baïonnette Ø 3 1/4 po, poignée en pont, chaînette d'attache
  // repliée ; posé sur la collerette du goulot.
  const cap = group(
    merged([
      lathe([[0, 0], [I(1.45), 0], [I(1.62), I(0.12)], [I(1.62), I(0.55)], [I(1.5), I(0.68)], [0, I(0.7)]], 'black', { seg: 36 }),
      box(I(2.4), I(0.55), I(0.45), 'black', { r: I(0.15), pos: [0, I(0.95), 0] }),
    ], 'black'),
    merged([lathe([[I(1.2), -I(0.6)], [I(1.3), -I(0.6)], [I(1.3), 0], [I(1.2), 0]], 'zinc', { seg: 28 }), tube([[I(1.62), I(0.3), 0], [I(1.9), I(0.1), 0], [I(2.0), -I(0.5), I(0.2)]], I(0.04), 'zinc', { ends: 'none', radial: 6, seg: 8 })], 'zinc'),
  );
  P('1', at(group(cap), sur(NECK.p, NECK.l), [Math.PI / 2 - PENTE, 0, 0]), [0, 0.05, 0.12]);

  return { view: { dir: [0.8, 0.7, 1.2] } };
}
