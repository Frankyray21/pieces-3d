// P013 — Vis d'enroulement 206-019 du treuil de câble XW-900 / XW-1300 (manuel GA035 rév. B, page 10 : éclaté,
// coupe longitudinale et détails des rouleaux 206-013V et 206-013H ; liste X-Spec C3399 de 28 repères avec poids
// unitaires en lb ; 56,6 lb pour l'ensemble d'après la page 9). Posée par le treuil P012 (repère 8).
//
// REPÈRE LOCAL : origine sur l'axe de la vis, au milieu entre les deux porte-roulements. Z le long de la vis
// (porte-roulement droit 206-001 côté +Z, côté de la transmission du treuil), Y vers le haut, X vers le tambour
// (le bouchon du suiveur 206-010 est sur la face −X, côté sortie du câble). P012 la pose à VIS_POSE, tournée d'un
// demi-tour autour de Y (son +X vers le tambour, son +Z vers la plaque droite du treuil).
// Hors tout : ≈ 6 (X) × 15 (Y, jusqu'au haut des rouleaux) × 20,2 po (Z, du porte-roulement gauche au bout droit).
//
// Même famille que la vis 206-419 du treuil XW-2100 (dr1500-u, P016) : mêmes porte-roulements, bloc suiveur,
// suiveur, bagues et rouleaux (numéros 206-001 à 206-013 communs). Différences lues sur la page 10 :
//   - porte-roulements boulonnés par leur face extérieure sur les plaques de côté du treuil (cadre replié de
//     0,6 po, quatre trous taraudés 3/8 pour les vis 15110 de P012) au lieu d'un pied posé sur un fond ;
//   - arbre de guidage 206-007 sous la vis (coupe : à l'aplomb de la vis, ≈ 2,1 po plus bas) ;
//   - trois rouleaux 206-013V (deux d'axe vertical de part et d'autre du câble, un d'axe Z au-dessus du câble,
//     côté sortie) et deux rouleaux en diabolo 206-013H d'axe Z, sur cinq boulons à épaulement 1/2 × 3 1/2
//     (deux verticaux vissés dans la semelle, trois selon Z avec écrous Nylstop 37024) ;
//   - bout gauche de la vis : vis 1/2-13 × 1 1/4 (rep. 23) et rondelle 206-004 (rep. 5) ; bout droit Ø 1 po
//     traversant la plaque droite (pignon 206-033 goupillé par la goupille élastique 5/16 × 2, rep. 21) ;
//   - plat 206-011 entre le bas des deux porte-roulements, tenu par les deux vis 5/16 × 1 1/4 (rep. 25, 22).
//
// COTES (pouces) — sources :
//   [norme] roulement 6006-2RS : Ø 30 × 55 × 13 mm ; joncs Truarc N5000-200 / -175 : alésages Ø 2 et 1 3/4 ;
//           visserie aux cotes de sa désignation ; graisseurs 1/4-28 ; goupille 5/16 × 2.
//   [manuel] rouleaux Ø 1,000 et 2,000 po (titres des détails) ; boulons à épaulement 1/2 × 3 1/2.
//   [poids, p. 10] volume = poids / densité (acier 0,284 lb/po³, bronze 0,32, Thordon 0,047) :
//           vis 7,97 lb → fût Ø 1 1/2 sur 13,8 po entre porte-roulements ; arbre de guidage 6,42 lb → Ø 1 3/8 ×
//           15,8 po ; plat 2,48 lb → 1 1/4 × 1/2 × 13,8 ; porte-roulement 7 lb → plaque 6 × 7 1/2 × 1/2 et cadre ;
//           bloc suiveur 12,9 lb → 45 po³ ; bague en bronze 0,436 lb → Ø 2 × 1 1/2 × 1 ; support 5,08 lb.
//   [mesure, p. 10] coupe : rapport longueur / diamètre de la vis (≈ 14,5 D hors tout), entraxe vis / guidage,
//           pas des gorges (≈ 7/8 po), place du suiveur et des rouleaux.
//   [estimé] épaisseurs, chanfreins, fentes des joues, place des graisseurs, de la vis de pression.
import { inch } from '../dim.js';
import { p3, kit, slot, crossScrewGeo } from '../../dr1500-u/parts/_treuil.js';

const IN = inch(1);

// Cotes de la vis (pouces), exportées pour P012 (pose, pignon, volant et visserie du bout droit).
export const VIS = {
  zHolder: 6.9, // face intérieure des porte-roulements (±)
  tHolder: 0.5, // plaque des porte-roulements
  rim: 0.6, // cadre replié côté extérieur : face extérieure à ±8,0 (contre les plaques de côté de P012)
  get zOut() { return this.zHolder + this.tHolder + this.rim; },
  zEndL: -7.5, // bout gauche de la vis (rondelle 206-004 et vis 1/2-13)
  zEndR: 12.15, // bout droit (épaulement du boulon 26351 de P012)
  zRing: 11.15, // gorge du jonc extérieur 045100-0100 (P012)
  zPin: 9.75, // goupille élastique du moyeu du pignon 206-033
  rCore: 0.75, // Ø 1 1/2 [poids + bagues en bronze]
  rJournal: 30 / 25.4 / 2, // portées des 6006 [norme]
  rEnd: 0.5, // bout droit Ø 1 po
  guide: [0, -2.1], // axe de l'arbre de guidage (x, y) [mesure : coupe p. 10]
  rGuide: 0.6875, // Ø 1 3/8 [poids]
  holder: { x: [-3, 3], y: [-4.5, 3.0] }, // contour des porte-roulements
  // Trous taraudés 3/8-16 du cadre (x, y) : vis 15110 de P012 à travers les plaques de côté.
  taps: [[-2.55, -4.05], [2.55, -4.05], [-2.55, 2.55], [2.55, 2.55]],
};

export default function P013(api, opts = {}) {
  const S = api.S, T = api.THREE;
  const { box, cyl, ring, lathe, bolt, nut, group, at, merged, bearing, torus } = S;
  const K = kit(api);
  const P = (ref, obj, ex) => api.part(ref, obj, ex && ex.map((v) => v * IN));
  const zf = (opts.suiveur ?? 0) / IN; // position du bloc suiveur (pouces)
  const v = VIS;
  const [gx, gy] = v.guide;
  const mh = (holes) => holes.map((h) => (Array.isArray(h[0]) ? h.map(([a, b]) => [a * IN, b * IN]) : [h[0] * IN, h[1] * IN, h[2] * IN]));

  // ---------------------------------------------------------------- 1, 3 — porte-roulements 206-001 (droit) et 206-002 (gauche)
  // Plaque (plan XY) percée pour le 6006 (Ø 55 mm), pour le bout de l'arbre de guidage et le bout du plat, coins
  // abattus en haut ; cadre replié de 0,6 po vers l'extérieur sur les quatre côtés (rebord du dessin), quatre trous
  // taraudés 3/8 dans le cadre (vis 15110 de P012).
  const holder = (s) => {
    const { x, y } = v.holder;
    const zc = s * (v.zHolder + v.tHolder / 2);
    const outline = [[x[0], y[0]], [x[1], y[0]], [x[1], y[1] - 0.6], [x[1] - 0.6, y[1]], [x[0] + 0.6, y[1]], [x[0], y[1] - 0.6]];
    const holes = [[0, 0, 55 / 25.4 / 2 - 0.02], [gx, gy, 0.52], [-2.2, -3.9, 0.17], [2.1, 1.9, 0.2], [-2.1, 1.9, 0.2]];
    const t = v.tHolder, w = 0.45, d = v.rim;
    const zr = s * (v.zHolder + t + d / 2);
    const rimMat = 'grey';
    const g = group(
      at(K.sheet(outline.map(([a, b]) => [a * IN, b * IN]), mh(holes), t * IN, 'grey', 0, 24), [0, 0, zc * IN]),
      // Cadre : quatre bandes de 0,45 po de large, 0,6 po de profondeur.
      at(box((x[1] - x[0]) * IN, w * IN, d * IN, rimMat, { r: 0.0015 }), p3(0, y[0] + w / 2, zr)),
      at(box((x[1] - x[0] - 1.2) * IN, w * IN, d * IN, rimMat, { r: 0.0015 }), p3(0, y[1] - w / 2, zr)),
      ...[x[0], x[1]].map((xx) => at(box(w * IN, (y[1] - y[0] - 0.6) * IN, d * IN, rimMat, { r: 0.0015 }), p3(xx - Math.sign(xx) * w / 2, (y[0] + y[1] - 0.6) / 2, zr))),
      // Fonds des trous taraudés du cadre.
      ...v.taps.map(([a, b]) => at(cyl(0.16 * IN, 0.02 * IN, 'blackOxide', { axis: 'z', seg: 12 }), p3(a, b, s * (v.zOut + 0.005)))),
    );
    return g;
  };
  P('1', holder(1), [0, 2, 7]);
  P('3', holder(-1), [0, 2, -7]);

  // ---------------------------------------------------------------- 2 — roulements 6006-2RS, logés dans les porte-roulements
  const [bi, bo, bw] = [30 / 25.4, 55 / 25.4, 13 / 25.4]; // [norme]
  for (const s of [1, -1]) P('2', at(bearing((bo / 2) * IN, (bi / 2) * IN, bw * IN, 'steel', { axis: 'z' }), p3(0, 0, s * (v.zHolder + v.tHolder / 2))), [0, 0, s * 4]);

  // ---------------------------------------------------------------- 4 — vis 206-003 à double filet croisé
  // Fût Ø 1 1/2 à gorges (largeur 0,32, profondeur 0,14 po, avance 7/8 po) sur la course du suiveur ; portées des
  // 6006 ; bout gauche taraudé 1/2-13 ; bout droit Ø 1 po : trou de la goupille, gorge du jonc, bout taraudé 3/8-16.
  const zG = v.zHolder - 0.55;
  const screwBody = new T.Mesh(crossScrewGeo(T, v.rCore * IN, -zG * IN, zG * IN, 0.875 * IN, 0.32 * IN, 0.14 * IN));
  const r0 = v.rCore, rj = v.rJournal, re = v.rEnd;
  const zj = v.zHolder + v.tHolder;
  const endL = lathe([
    [0, v.zEndL], [rj - 0.04, v.zEndL], [rj, v.zEndL + 0.04], [rj, -v.zHolder - 0.05], [r0, -v.zHolder + 0.05], [r0, -zG], [0, -zG],
  ].map(([r, z]) => [r * IN, z * IN]), 'steel', { axis: 'z', seg: 32 });
  const endR = lathe([
    [0, zG], [r0, zG], [r0, v.zHolder - 0.05], [rj, v.zHolder + 0.05], [rj, zj + 0.08], [re, zj + 0.1],
    [re, v.zRing - 0.04], [re - 0.04, v.zRing - 0.03], [re - 0.04, v.zRing + 0.03], [re, v.zRing + 0.04],
    [re, v.zEndR - 0.04], [re - 0.04, v.zEndR], [0, v.zEndR],
  ].map(([r, z]) => [r * IN, z * IN]), 'steel', { axis: 'z', seg: 32 });
  const pinHole = at(cyl(0.16 * IN, 1.02 * IN, 'blackOxide', { axis: 'y', seg: 10 }), p3(0, 0, v.zPin)); // trou de goupille
  P('4', group(merged([screwBody], 'steel'), endL, endR, pinHole), [0, -1.5, 0]);

  // ---------------------------------------------------------------- 5 — rondelle 206-004 ; 23 — vis 1/2-13 × 1 1/4 au bout gauche
  P('5', at(ring(0.875 * IN, 0.27 * IN, 0.19 * IN, 'steel', { axis: 'z', seg: 32 }), p3(0, 0, v.zEndL - 0.095)), [0, 0, -5]);
  P('23', at(bolt(0.5 * IN, 1.25 * IN, 'zinc', { axis: '-z' }), p3(0, 0, v.zEndL - 0.19)), [0, 0, -7]);

  // ---------------------------------------------------------------- 9 — arbre de guidage 206-007, Ø 1 3/8
  // Bouts réduits Ø 1 po logés dans les porte-roulements (alésages borgnes du dessin), chanfreinés.
  const rg = v.rGuide, zg = v.zHolder + v.tHolder;
  P('9', lathe([
    [0, -zg + 0.02], [0.46, -zg + 0.02], [0.5, -zg + 0.06], [0.5, -v.zHolder], [rg, -v.zHolder + 0.06],
    [rg, v.zHolder - 0.06], [0.5, v.zHolder], [0.5, zg - 0.06], [0.46, zg - 0.02], [0, zg - 0.02],
  ].map(([r, z]) => [r * IN, z * IN]), 'steel', { axis: 'z', seg: 28, pos: p3(gx, gy, 0) }), [0, -4, 0]);

  // ---------------------------------------------------------------- 14 — plat 206-011 (1 1/4 × 1/2) entre le bas des porte-roulements
  // De chant, côté sortie du câble (−X) ; trou au milieu, bouts taraudés 5/16 (vis 25 et rondelles 22).
  const xBar = -2.2, yBar = -3.9;
  const bar = K.sheet([[-v.zHolder, -0.625], [v.zHolder, -0.625], [v.zHolder, 0.625], [-v.zHolder, 0.625]].map(([a, b]) => [a * IN, b * IN]),
    [[0, 0, 0.17 * IN]], 0.5 * IN, 'darkSteel', 0, 16);
  const barG = group(bar);
  barG.rotation.y = Math.PI / 2; // longueur selon Z, épaisseur selon X
  barG.position.set(xBar * IN, yBar * IN, 0);
  P('14', group(barG), [-3, -4, 0]);
  for (const s of [1, -1]) {
    const zo = s * (v.zHolder + v.tHolder);
    P('22', at(ring(0.29 * IN, 0.17 * IN, 0.08 * IN, 'zinc', { axis: 'z', seg: 16 }), p3(xBar, yBar, zo + s * 0.04)), [-3, -4, s * 6]);
    P('25', at(bolt(0.3125 * IN, 1.25 * IN, 'zinc', { axis: s > 0 ? 'z' : '-z' }), p3(xBar, yBar, zo + s * 0.08)), [-3, -4, s * 8]);
  }

  // ---------------------------------------------------------------- 6 — bloc suiveur 206-005
  // Cube 4 (X) × 3 1/2 (Z) × 3 3/4 (Y) et talon de l'arbre de guidage ; alésage Ø 2 de la vis le long de Z,
  // alésage Ø 1 3/8 du guidage dans le talon, alésage Ø 1 3/4 du suiveur sur la face −X, quatre trous taraudés 3/8
  // sur le dessus (support des rouleaux).
  const BZ = 1.75, BY = [-1.6, 2.0], BX = [-2, 2];
  const blockFace = K.sheet(
    [[BX[0], BY[0]], [-1.15, BY[0]], [-1.15, -3.15], [1.15, -3.15], [1.15, BY[0]], [BX[1], BY[0]], [BX[1], BY[1]], [BX[0], BY[1]]].map(([a, b]) => [a * IN, b * IN]),
    [[0, 0, 1.0 * IN], [gx * IN, gy * IN, (rg + 0.01) * IN]], 2 * BZ * IN, 'grey', 0, 32);
  const block = group(
    blockFace,
    at(ring(1.25 * IN, 0.875 * IN, 0.05 * IN, 'grey', { axis: 'x', seg: 32 }), p3(BX[0] - 0.02, 0, 0)),
    ...[-1, 1].flatMap((a) => [-1, 1].map((b) => at(cyl(0.2 * IN, 0.02 * IN, 'blackOxide', { seg: 12 }), p3(a * 1.3, BY[1] + 0.005, b * 1.15)))),
  );
  P('6', at(block, p3(0, 0, zf)), [0, 0, 7]);

  // 7 — bagues en bronze 206-006 (Ø 2 × Ø 1 1/2 × 1) aux deux bouts de l'alésage ; 8 — joncs N5000-200.
  for (const s of [1, -1]) {
    P('7', at(ring(1.0 * IN, 0.755 * IN, 1.0 * IN, 'brass', { axis: 'z', seg: 32 }), p3(0, 0, zf + s * (BZ - 0.6))), [0, 0, s * 4 + 7]);
    P('8', at(torus(0.985 * IN, 0.035 * IN, 'blackOxide', { axis: 'z' }), p3(0, 0, zf + s * (BZ - 0.06))), [0, 0, s * 6 + 7]);
  }

  // 10 — bague Thordon 206-008, 11 — jonc N5000-175, 12 — suiveur 206-009 (bronze, nez en lame engagé dans la
  // gorge), 13 — chapeau 206-010 et ses deux vis 3/8 × 1 (rep. 24), sur la face −X du bloc.
  P('10', at(ring(0.875 * IN, 0.5 * IN, 0.9 * IN, 'cream', { axis: 'x', seg: 28 }), p3(BX[0] + 0.5, 0, zf)), [-5, 0, 7]);
  P('11', at(torus(0.86 * IN, 0.03 * IN, 'blackOxide', { axis: 'x' }), p3(BX[0] + 0.06, 0, zf)), [-6.5, 0, 7]);
  const pawl = group(
    at(cyl(0.495 * IN, 1.15 * IN, 'brass', { axis: 'x', seg: 24 }), p3(-1.35, 0, 0)),
    at(cyl(0.72 * IN, 0.16 * IN, 'brass', { axis: 'x', seg: 28 }), p3(BX[0] + 0.08, 0, 0)),
    at(box(0.3 * IN, 0.95 * IN, 0.2 * IN, 'brass', { r: 0.002 }), p3(-0.74, 0, 0), [Math.atan(0.875 / (Math.PI * 1.5)), 0, 0]),
  );
  P('12', at(pawl, p3(0, 0, zf)), [-8, 0, 7]);
  P('13', at(lathe([[0.15, 0], [1.31, 0], [1.31, 0.4], [1.25, 0.45], [0.15, 0.45]].map(([r, z]) => [r * IN, z * IN]), 'grey', { axis: '-x', seg: 36 }), p3(BX[0], 0, zf)), [-10, 0, 7]);
  for (const s of [1, -1]) P('24', at(bolt(0.375 * IN, 1.0 * IN, 'zinc', { axis: '-x' }), p3(BX[0] - 0.45, 0, zf + s * 0.95)), [-12, 0, 7]);

  // 15 — graisseurs 1/4-28 : au centre du chapeau (suiveur) et sur la face +X du bloc (bagues en bronze).
  const fitting = (axis) => group(
    at(cyl(0.125 * IN, 0.25 * IN, 'zinc', { axis: 'y', seg: 12 }), p3(0, 0.125, 0)),
    at(nut(0.4375 * IN, 0.2 * IN, 'zinc'), p3(0, 0.33, 0)),
    at(cyl(0.1 * IN, 0.18 * IN, 'zinc', { axis: 'y', seg: 12 }), p3(0, 0.52, 0)),
    at(S.ball(0.11 * IN, 'zinc'), p3(0, 0.66, 0)),
  ).rotateOnAxis(new T.Vector3(...axis), Math.PI / 2);
  P('15', at(fitting([0, 0, 1]), p3(BX[0] - 0.45, 0, zf)), [-13, 0, 7]);
  P('15', at(fitting([0, 0, -1]), p3(BX[1], 0.9, zf)), [3, 0, 7]);
  // 26 — vis de pression 1/4-28 × 1/4 (bouchon du passage de graisse, coin du dessus).
  P('26', at(cyl(0.125 * IN, 0.25 * IN, 'blackOxide', { seg: 6 }), p3(1.65, BY[1] - 0.12, zf + 1.4)), [2, 4, 7]);

  // ---------------------------------------------------------------- 18 — support des rouleaux 206-012
  // Semelle 5 × 3 1/2 × 3/8 boulonnée sur le bloc, deux joues ajourées (deux fentes oblongues chacune, oreilles des
  // rouleaux en diabolo aux bouts, bossage du rouleau haut côté −X), traverse du haut des rouleaux verticaux.
  const SY = BY[1];
  const cheekZ = 1.625;
  const xTop = -2.2, yTop = SY + 3.05; // rouleau 206-013V d'axe Z au-dessus du câble (côté sortie)
  const cheek = [[-3.1, SY + 0.375], [3.4, SY + 0.375], [4.55, SY + 1.0], [4.55, SY + 2.3], [3.9, SY + 2.95], [-1.3, SY + 2.95], [-1.6, SY + 3.7], [-2.9, SY + 3.7], [-4.55, SY + 2.3], [-4.55, SY + 1.0]];
  const cheekHoles = [[-3.8, SY + 1.6, 0.26], [3.8, SY + 1.6, 0.26], [xTop, yTop, 0.26], slot([-0.6, SY + 1.4], 1.4, 0.5), slot([1.4, SY + 1.55], 2.0, 0.55)];
  const support = group(
    at(S.plate(5.0 * IN, 3.5 * IN, 0.375 * IN, 'grey', { holes: [[-1.3, -1.15], [-1.3, 1.15], [1.3, -1.15], [1.3, 1.15]].map(([a, b]) => [(a - 0.5) * IN, b * IN, 0.2 * IN]).concat([[1.9 * IN, -0.625 * IN, 0.19 * IN], [1.9 * IN, 0.625 * IN, 0.19 * IN]]) }), p3(0.5, SY + 0.1875, 0)),
    ...[1, -1].map((s) => K.sheet(cheek.map(([a, b]) => [a * IN, b * IN]), mh(cheekHoles), 0.25 * IN, 'grey', s * cheekZ * IN, 20)),
    at(box(1.6 * IN, 0.25 * IN, 3.5 * IN, 'grey', { r: 0.001 }), p3(2.4, SY + 3.075, 0)),
  );
  P('18', at(support, p3(0, 0, zf)), [0, 6, 7]);

  // 20 — rouleaux 206-013V (Ø 1 po) : tube 206-013-3 entre deux bagues à collerette 206-013-2.
  const rollV = (len, axis) => {
    const g = group(
      at(ring(0.5 * IN, 0.33 * IN, (len - 0.25) * IN, 'steel', { axis: 'y', seg: 24 }), [0, 0, 0]),
      ...[1, -1].map((s) => group(
        at(ring(0.36 * IN, 0.25 * IN, 0.5 * IN, 'brass', { axis: 'y', seg: 20 }), p3(0, s * (len / 2 - 0.25), 0)),
        at(ring(0.56 * IN, 0.25 * IN, 0.06 * IN, 'brass', { axis: 'y', seg: 24 }), p3(0, s * (len / 2 - 0.03), 0)),
      )),
    );
    if (axis === 'z') g.rotation.x = Math.PI / 2;
    return group(g);
  };
  const yV = [SY + 0.375, SY + 2.95];
  const lenV = yV[1] - yV[0] - 0.02;
  for (const s of [1, -1]) P('20', at(rollV(lenV), p3(2.4, (yV[0] + yV[1]) / 2, zf + s * 0.625)), [2, 9, 7 + s * 2]);
  const lenZ = 2 * cheekZ - 0.25 - 0.02;
  P('20', at(rollV(lenZ, 'z'), p3(xTop, yTop, zf)), [-3, 9, 7]);

  // 19 — rouleaux 206-013H : diabolo 206-013-1 (joues Ø 2, fût Ø 1 1/4) et deux bagues à collerette, axe selon Z.
  const rollH = () => group(
    lathe([[0.25, -lenZ / 2 + 0.06], [1.0, -lenZ / 2 + 0.06], [1.0, -lenZ / 2 + 0.36], [0.625, -lenZ / 2 + 0.7], [0.625, lenZ / 2 - 0.7], [1.0, lenZ / 2 - 0.36], [1.0, lenZ / 2 - 0.06], [0.25, lenZ / 2 - 0.06]]
      .map(([r, z]) => [r * IN, z * IN]), 'steel', { axis: 'z', seg: 36 }),
    ...[1, -1].map((s) => at(ring(0.38 * IN, 0.25 * IN, 0.06 * IN, 'brass', { axis: 'z', seg: 20 }), p3(0, 0, s * (lenZ / 2 - 0.03)))),
  );
  const hx = [-3.8, 3.8];
  for (const x of hx) P('19', at(rollH(), p3(x, SY + 1.6, zf)), [x * 1.4, 8, 7]);

  // 27 — boulons à épaulement 1/2 × 3 1/2 (filet 3/8-16) : deux verticaux (tête sur la traverse, filet dans la
  // semelle), trois selon Z (tête côté +Z, écrou Nylstop 37024 côté −Z : rep. 28).
  const shoulder = () => group(
    at(cyl(0.375 * IN, 0.5 * IN, 'blackOxide', { axis: 'y', seg: 20 }), p3(0, 0.25, 0)),
    at(cyl(0.125 * IN, 0.06 * IN, 'gunmetal', { axis: 'y', seg: 6 }), p3(0, 0.48, 0)),
    at(cyl(0.25 * IN, 3.5 * IN, 'blackOxide', { axis: 'y', seg: 16 }), p3(0, -1.75, 0)),
    at(cyl(0.1875 * IN, 0.625 * IN, 'blackOxide', { axis: 'y', seg: 12 }), p3(0, -3.5 - 0.3125, 0)),
  );
  for (const s of [1, -1]) P('27', at(shoulder(), p3(2.4, yV[1] + 0.25, zf + s * 0.625)), [2, 13, 7 + s * 2]);
  for (const [x, y] of [[hx[0], SY + 1.6], [hx[1], SY + 1.6], [xTop, yTop]]) {
    const sb = shoulder();
    sb.rotation.x = Math.PI / 2; // tête vers +Z
    P('27', at(group(sb), p3(x, y, zf + cheekZ + 0.125)), [x * 1.4, 8, 12]);
    P('28', at(nut(0.5625 * IN, 0.33 * IN, 'zinc', { axis: 'z' }), p3(x, y, zf - cheekZ - 0.125 - 0.165)), [x * 1.4, 8, 2]);
  }

  // 17 — vis 3/8-16 × 1 1/4 (semelle → bloc), 16 — rondelles Grower 3/8 sous les têtes.
  for (const [a, b] of [[-1.3, -1.15], [-1.3, 1.15], [1.3, -1.15], [1.3, 1.15]]) {
    P('16', at(ring(0.34 * IN, 0.2 * IN, 0.09 * IN, 'zinc', { axis: 'y', seg: 16 }), p3(a, SY + 0.42, zf + b)), [0, 15, 7]);
    P('17', at(bolt(0.375 * IN, 1.25 * IN, 'zinc'), p3(a, SY + 0.465, zf + b)), [0, 17, 7]);
  }

  // 21 — goupille élastique 5/16 × 2 (fendue) dans le bout droit : entraîne le moyeu du pignon 206-033 de P012.
  P('21', at(S.slotted(0.156 * IN, 0.12 * IN, -1.0 * IN, 1.0 * IN, [{ a: 0, w: 0.35, y0: -1.0 * IN, y1: 1.0 * IN }], 'steel', { axis: 'y', seg: 16 }), p3(0, 0, v.zPin)), [0, 3, 3]);

  return { view: { dir: [-1, 0.75, 1.05] } };
}
