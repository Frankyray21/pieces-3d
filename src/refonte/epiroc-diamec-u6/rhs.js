// P03 : manipulateur de tiges RHS, dans le repère de la glissière (s = X depuis le flasque avant, axe du forage à Y = Z = 0).
import * as THREE from 'three';
import * as S from '../../viewer/shapes.js';
import { prise, prisePosee, monter, male, presseEtoupe, flexible, filer, nappe, tubeRigide, gaine, nommer } from './boyaux.js';
import { M, V3, fondre, arrondi, toleXY, toleZY, oblong, rect, vis, tubeRectX, plaqueMain, plaqueLevage, plaqueMax, depot, coulure, traits } from './base.js';

const { at, group, box, cyl } = S;
const J = M.jaune, G = M.gris, P = M.grisPale;
const PIV = [-0.37, 0.72];                 // pivot du bras (y, z)
const ZG = 0.27, ZP = 0.47;                // gros et petit tubes
const YB = -0.5, ZB = 0.49, LB = 2.86;     // poutrelle
const SAV = 1.73, SAR = 2.93;              // flasques du bras
const SE = [1.99, 2.39];                   // préhenseurs

// ------------------------------------------------------------------ prises des flexibles (repère du bras fermé)
const RF = 0.007, SP = 2.14;               // flexibles de 1/4 po ; platine de raccordement du fourreau
/** Bloc de valves (repère local) : huit sorties sur le dessus du coffret ; pression, retour et câble à l'avant ; pivot dessous. */
const SORTIES = Array.from({ length: 8 }, (_, i) => prise([-0.105 + i * 0.03, 0.11, 0.02], [0, 1, 0]));
const avantG = (y) => prise([-0.2, y, 0.022], [-1, 0, 0]), ENTREES = [avantG(-0.045), avantG(0)], ENTREE_FIL = avantG(-0.088);
const SORTIES_PIVOT = [-0.178, -0.108].map((x) => prise([x, -0.11, 0.018], [0, -1, 0]));
/** Actionneur de pivotement : ses deux orifices, en haut du flasque arrière du commutateur (P03). */
const PIVOT = [[-0.262, 0.83], [-0.25, 0.79]].map(([y, z]) => prise([2.087, y, z], [1, 0, 0]));
/** Platine du fourreau : six passe-cloisons (P03) ; pince à cordon : deux orifices sur son bloc. */
const PLATINE = [0.03, 0.068].flatMap((y) => [0.635, 0.595, 0.555].map((z) => [y, z]));
const CORDON = [0.022, -0.045].map((y) => prise([1.3, y, 0.345], [0, 0, 1]));

// ------------------------------------------------------------------ A poutrelle
function poutrelle() {
  const g = new THREE.Group(), h = 0.13, w = 0.13;
  // caisson en quatre tôles : l'âme extérieure est fendue sur presque toute sa longueur (P11)
  const zf = ZB + w / 2, Lb = LB - 0.06, FA = 0.64, FB = 2.34, hf = 0.019;
  for (const sy of [1, -1]) g.add(box(Lb, 0.008, w, J, { pos: [LB / 2, YB + sy * (h / 2 - 0.004), ZB] }));
  g.add(box(Lb, h - 0.016, 0.008, J, { pos: [LB / 2, YB, ZB - w / 2 + 0.004] }), toleXY(rect(0.03, YB - h / 2, LB - 0.03, YB + h / 2), 0.008, J, { z: zf - 0.004, trous: [oblong((FA + FB) / 2, YB, FB - FA, 2 * hf)] }));
  g.add(box(FB - FA + 0.1, 0.09, 0.002, M.trou, { pos: [(FA + FB) / 2, YB, zf - 0.052] }), box(FB - FA + 0.1, 0.002, 0.044, M.trou, { pos: [(FA + FB) / 2, YB + 0.03, zf - 0.031] }), box(FB - FA + 0.1, 0.002, 0.044, M.trou, { pos: [(FA + FB) / 2, YB - 0.03, zf - 0.031] }));
  // vérin de translation, vu par la fente : tige claire à l'avant, fût jaune ensuite (P11)
  g.add(cyl(0.0095, 0.56, M.tube, { axis: 'x', seg: 24, pos: [0.86, YB, zf - 0.018] }), S.lathe([[0.0095, 0], [0.0165, 0.002], [0.0175, 0.006], [0.0175, 0.032], [0.016, 0.034], [0.016, 1.2], [0, 1.2]], M.tourne, { axis: 'x', seg: 32, pos: [1.13, YB, zf - 0.018] }), S.ring(0.0115, 0.0095, 0.004, 'rubber', { axis: 'x', seg: 24, pos: [1.129, YB, zf - 0.018] }));
  // rails de guidage gris, en haut et en bas
  for (const sy of [1, -1]) {
    g.add(at(S.extrude(arrondi([[-0.078, 0], [0.078, 0], [0.078, 0.028, 0.006], [0.05, 0.046, 0.006], [-0.05, 0.046, 0.006], [-0.078, 0.028, 0.006]]), LB - 0.08, P), [LB / 2, YB + sy * h / 2, ZB], [sy > 0 ? 0 : Math.PI, Math.PI / 2, 0]));
    g.add(box(LB - 0.09, 0.008, 0.162, 'steel', { pos: [LB / 2, YB + sy * (h / 2 + 0.006), ZB] }));
  }
  // une ferrure en H à chaque bout de la fente : deux fourches dos à dos, la fente part du creux de la seconde (P01, P03, P11)
  const ferrure = (x) => { const b = 0.041, c = 0.019, d = 0.1, q = 0.034, o = []; for (const k of [1, -1]) { o.push([k * d, -k * b, 0.004], [k * d, -k * c, 0.004]); for (let i = 0; i <= 10; i++) { const t = Math.PI * i / 10; o.push([k * (q + c * (1 - Math.sin(t))), -k * c * Math.cos(t)]); } o.push([k * d, k * c, 0.004], [k * d, k * b, 0.004]); } return o.map(([u, v, r]) => [x + u, YB + v, r]); };
  for (const x of [0.605, 2.36]) g.add(toleXY(ferrure(x), 0.007, J, { z: zf + 0.0035 }));
  for (const x of [0.605, 2.36]) g.add(depot([x - 0.1, YB + 0.041, zf], [x + 0.1, YB + 0.041, zf], [0, 1, 0], [0, 0, 1], 0.007));
  for (const x of [0.42, 2.53]) g.add(at(plaqueMain(0.06), [x, YB, zf + 0.0009]));
  // lèvres de la fente et pied des rails : la crasse y tient
  g.add(depot([FA + 0.09, YB - hf, zf], [FB - 0.09, YB - hf, zf], [0, -1, 0], [0, 0, 1], 0.007), depot([0.05, YB - h / 2 + 0.002, zf], [LB - 0.05, YB - h / 2 + 0.002, zf], [0, 1, 0], [0, 0, 1], 0.014), depot([0.05, YB + h / 2 - 0.004, zf], [LB - 0.05, YB + h / 2 - 0.004, zf], [0, -1, 0], [0, 0, 1], 0.008));
  g.add(S.weld([[0.05, YB + h / 2 - 0.001, zf + 0.002], [LB - 0.05, YB + h / 2 - 0.001, zf + 0.002]], 0.0095, M.cordon));
  // chaîne de câbles sous capot, côté intérieur (P13)
  g.add(box(1.6, 0.034, 0.03, G, { r: 0.004, pos: [1.65, YB + 0.055, ZB - w / 2 - 0.016] }));
  for (const x of [0.95, 1.4, 1.85, 2.35]) g.add(box(0.06, 0.05, 0.04, G, { r: 0.003, pos: [x, YB + 0.04, ZB - w / 2 - 0.014] }));
  // bouts : flasques à anneau de levage, embouts, consoles boulonnées sur les platines de la glissière
  for (const [x, k] of [[0.03, -1], [LB - 0.03, 1]]) {
    const fl = [[ZB - 0.11, YB - 0.14, 0.02], [ZB + 0.05, YB - 0.19, 0.03], [ZB + 0.11, YB - 0.09, 0.03], [ZB + 0.11, YB + 0.1, 0.03], [ZB + 0.06, YB + 0.225, 0.055], [ZB - 0.055, YB + 0.225, 0.055], [ZB - 0.11, YB + 0.11, 0.03]];
    g.add(toleZY(fl, 0.018, J, { x, trous: [[ZB, YB + 0.17, 0.032], [ZB + 0.035, YB - 0.145, 0.012]] }), toleZY(fl.map(([z, y, r]) => [ZB + (z - ZB) * 0.98, Math.min(y, YB + 0.12), r]), 0.014, J, { x: x - k * 0.13 }));
    g.add(at(plaqueLevage(0.05), [x + k * 0.0095, YB + 0.095, ZB], [0, k * Math.PI / 2, 0]));
    if (k < 0) g.add(box(0.075, 0.15, 0.15, J, { r: 0.006, pos: [x - 0.045, YB, ZB] }), S.lathe([[0, 0], [0.075, 0], [0.075, 0.02], [0.07, 0.026], [0, 0.026]], G, { axis: '-x', seg: 40, pos: [x - 0.083, YB, ZB] }), S.boltCircle(8, 0.052, 0.012, 0, 'zinc', { axis: '-x', pos: [x - 0.109, YB, ZB] }));
    else { // bloc de fin de course, gris, percé (P03)
      g.add(box(0.1, 0.18, 0.17, P, { r: 0.006, pos: [x + 0.06, YB, ZB + 0.01] }), vis([[-0.06, -0.06], [-0.06, 0.06], [0.06, -0.06], [0.06, 0.06]].map(([a, b]) => [x + 0.11, YB + a, ZB + 0.01 + b]), 0.012, 'x', 'darkSteel'));
      for (const [a, b] of [[0.03, 0.02], [0.03, -0.02], [-0.02, 0.03], [-0.02, -0.01], [0.0, -0.04]]) g.add(cyl(0.009, 0.004, M.trou, { axis: 'x', pos: [x + 0.11, YB + a, ZB + 0.01 + b], seg: 14 }));
    }
    // console : platine sur la glissière, deux goussets, semelle sur la poutrelle, 5 vis M16
    const xp = k < 0 ? 0.145 : 2.83 - 0.145, zp = 0.219;
    g.add(toleXY(rect(-0.082, -0.13, 0.082, 0.13).map(([a, b]) => [a + xp, b - 0.345, 0.01]), 0.016, J, { z: zp }));
    g.add(vis([[-0.055, 0.105], [0.055, 0.105], [-0.055, 0.0], [0.055, 0.0], [0.0, -0.105]].map(([a, b]) => [xp + a, -0.345 + b, zp + 0.008]), 0.016, 'z'));
    for (const d of [-0.05, 0.05]) g.add(toleZY([[zp, -0.225], [zp + 0.05, -0.225, 0.02], [ZB - 0.03, -0.375, 0.01], [ZB - 0.03, -0.402], [zp + 0.09, -0.402, 0.03], [zp, -0.45]], 0.012, J, { x: xp + d * 0.55 }));
    g.add(box(0.17, 0.014, 0.13, J, { r: 0.002, pos: [xp, -0.383, ZB - 0.02] }), box(0.12, 0.012, 0.05, J, { pos: [xp, -0.232, zp + 0.028] }));
    for (const d of [-0.05, 0.05]) g.add(S.weld([[xp + d * 0.55 + 0.007, -0.23, zp + 0.01], [xp + d * 0.55 + 0.007, -0.44, zp + 0.01]], 0.0105, M.cordon));
  }
  return fondre(g);
}

// ------------------------------------------------------------------ B bras principal : chariot, actionneur, flasques, tubes
function chariot() {
  const g = new THREE.Group(), z1 = ZB + 0.115;
  // tôle extérieure du chariot : grande fenêtre arrondie et, dessous, douze vis en cercle autour d'une vis centrale (P01)
  g.add(toleXY([[1.56, -0.2], [1.795, -0.2], [1.795, -0.135], [2.12, -0.135], [2.12, 0.135], [1.56, 0.135]].map(([x, y]) => [x, y + YB, 0.012]), 0.014, J, { z: z1, trous: [oblong(1.69, YB + 0.045, 0.16, 0.1)] }));
  g.add(S.ring(0.028, 0.02, 0.004, J, { axis: 'z', seg: 36, pos: [1.69, YB - 0.095, z1 + 0.008] }), S.bolt(0.014, 0, M.visNoire, { axis: 'z', pos: [1.69, YB - 0.095, z1 + 0.007] }), S.boltCircle(12, 0.052, 0.008, 0, M.visNoire, { axis: 'z', pos: [1.69, YB - 0.095, z1 + 0.007] }));
  g.add(box(0.56, 0.014, 0.25, J, { r: 0.002, pos: [1.84, YB + 0.142, ZB - 0.005] }), box(0.56, 0.014, 0.25, J, { r: 0.002, pos: [1.84, YB - 0.142, ZB - 0.005] }), box(0.56, 0.05, 0.014, J, { pos: [1.84, YB - 0.115, ZB - 0.122] }), box(0.56, 0.05, 0.014, J, { pos: [1.84, YB + 0.115, ZB - 0.122] }));
  for (const x of [1.61, 1.84, 2.07]) for (const sy of [1, -1]) g.add(S.bolt(0.024, 0, 'zinc', { axis: sy > 0 ? 'y' : '-y', pos: [x, YB + sy * 0.149, ZB - 0.06] }), S.nut(0.05, 0.02, 'darkSteel', { pos: [x, YB + sy * 0.158, ZB + 0.055] }));
  for (const sy of [1, -1]) g.add(S.weld([[1.57, YB + sy * 0.134, z1 + 0.006], [2.11, YB + sy * 0.134, z1 + 0.006]], 0.0105, M.cordon));
  // supports de l'axe de pivotement
  for (const x of [1.79, 2.075]) g.add(toleZY([[ZB - 0.06, YB + 0.145], [ZB + 0.12, YB + 0.02], [PIV[1] + 0.03, PIV[0] - 0.1, 0.05], [PIV[1] + 0.105, PIV[0] - 0.02, 0.08], [PIV[1] + 0.03, PIV[0] + 0.1, 0.08], [PIV[1] - 0.08, PIV[0] + 0.075, 0.05]], 0.016, J, { x }));
  // actionneur rotatif, son axe et son flasque boulonné
  g.add(cyl(0.062, 0.26, 'castIron', { axis: 'x', pos: [1.932, PIV[0], PIV[1]] }), S.ring(0.082, 0.04, 0.02, M.tourne, { axis: 'x', seg: 48, pos: [2.093, PIV[0], PIV[1]] }), S.boltCircle(10, 0.068, 0.012, 0, 'darkSteel', { axis: 'x', pos: [2.103, PIV[0], PIV[1]] }));
  // support des raccordements, sous le chariot (P01, P03, P11)
  g.add(toleXY([[1.86, YB - 0.15], [2.03, YB - 0.15], [2.03, YB - 0.33, 0.01], [1.86, YB - 0.33, 0.01]], 0.01, J, { z: ZB + 0.07, trous: [oblong(1.9, YB - 0.2, 0.03, 0.014)] }), box(0.01, 0.18, 0.12, J, { pos: [2.03, YB - 0.24, ZB + 0.015] }), box(0.17, 0.01, 0.12, J, { pos: [1.945, YB - 0.335, ZB + 0.015] }));
  g.add(box(0.05, 0.15, 0.1, P, { r: 0.003, pos: [1.835, YB - 0.24, ZB + 0.02] }), vis([[1.89, YB - 0.29, ZB + 0.076], [2.0, YB - 0.29, ZB + 0.076], [2.0, YB - 0.18, ZB + 0.076]], 0.012, 'z'));
  return g;
}
const FL = [[0.785, -0.34, 0.05], [0.785, -0.425, 0.055], [0.665, -0.435, 0.055], [0.65, -0.35, 0.04], [0.55, -0.11, 0.04], [0.5, -0.075, 0.03], [0.21, -0.075, 0.035], [0.21, 0.075, 0.035], [0.55, 0.08, 0.05], [0.66, -0.04, 0.06]];
function bras() {
  const g = new THREE.Group();
  for (const [x, k] of [[SAV - 0.03, -1], [SAR, 1]]) {
    g.add(toleZY(FL, 0.02, J, { x, trous: [[0.692, -0.255, 0.028], [0.652, -0.165, 0.03]] }));
    // bossages des tubes, boulons
    g.add(S.ring(0.066, 0.04, 0.03, M.fonte, { axis: 'x', seg: 44, pos: [x - k * 0.024, 0, ZG] }), S.ring(0.05, 0.028, 0.03, M.fonte, { axis: 'x', seg: 40, pos: [x - k * 0.024, 0, ZP] }));
    g.add(S.boltCircle(6, 0.036, 0.012, 0, 'zinc', { axis: k > 0 ? 'x' : '-x', pos: [x + k * 0.01, 0, ZG] }), S.boltCircle(4, 0.024, 0.01, 0, 'zinc', { axis: k > 0 ? 'x' : '-x', pos: [x + k * 0.01, 0, ZP] }));
    g.add(S.boltCircle(4, 0.034, 0.012, 0, 'zinc', { axis: k > 0 ? 'x' : '-x', pos: [x + k * 0.01, -0.02, 0.6], phase: 0.4 }));
    g.add(S.ring(0.068, 0.03, 0.02, M.tourne, { axis: 'x', seg: 44, pos: [x + k * 0.018, PIV[0], PIV[1]] }), S.boltCircle(6, 0.05, 0.012, 0, 'zinc', { axis: k > 0 ? 'x' : '-x', pos: [x + k * 0.028, PIV[0], PIV[1]] }));
  }
  // tête avant : bloc coiffant les deux tubes, plaquettes d'arrêt
  g.add(box(0.085, 0.15, 0.36, M.fonte, { r: 0.006, pos: [SAV + 0.02, 0.005, 0.37] }), box(0.092, 0.012, 0.11, J, { r: 0.003, pos: [SAV + 0.02, 0.084, ZG + 0.01] }), box(0.092, 0.012, 0.11, J, { r: 0.003, pos: [SAV + 0.02, 0.084, ZP] }));
  g.add(vis([[SAV + 0.02, 0.09, ZG], [SAV + 0.02, 0.09, ZP], [SAV + 0.005, 0.09, ZG + 0.045], [SAV + 0.005, 0.09, ZP - 0.04]], 0.016, 'y'));
  // tubes chromés, barre d'entretoise, axe de pivotement et son gousset, moyeu de l'actionneur
  g.add(cyl(0.047, SAR - SAV - 0.02, M.tube, { axis: 'x', seg: 56, pos: [(SAR + SAV) / 2 + 0.01, 0, ZG] }), cyl(0.031, SAR - SAV - 0.02, M.tube, { axis: 'x', seg: 48, pos: [(SAR + SAV) / 2 + 0.01, 0, ZP] }));
  g.add(tubeRectX(SAV - 0.02, SAR - 0.01, -0.02 - 0.03, 0.6, 0.055, 0.055, 0.005, J));
  // poutre de pivotement en tube carré (P01, P03), de la bride boulonnée de l'actionneur au flasque arrière, soudée aux deux bouts
  const pb = 2.128, c = 0.028;
  g.add(tubeRectX(pb, SAR - 0.008, PIV[0], PIV[1], 2 * c, 2 * c, 0.006, J), S.ring(0.063, 0.02, 0.014, M.tourne, { axis: 'x', seg: 48, pos: [pb - 0.004, PIV[0], PIV[1]] }), S.boltCircle(8, 0.052, 0.009, 0, M.visNoire, { axis: 'x', pos: [pb + 0.003, PIV[0], PIV[1]], phase: Math.PI / 8 }));
  for (const x of [pb + 0.004, SAR - 0.011]) for (const s of [1, -1]) g.add(S.weld([[x, PIV[0] + s * c, PIV[1] - c], [x, PIV[0] + s * c, PIV[1] + c]], 0.0125, M.cordon), S.weld([[x, PIV[0] - c, PIV[1] + s * c], [x, PIV[0] + c, PIV[1] + s * c]], 0.0125, M.cordon));
  // bout avant de l'axe de pivotement : manchon jaune lisse à fond plat (P13, vue 3D et vue de dessus : Ø 131 × 92 mm ; P01), boulonné
  // et soudé au flasque ; bord chanfreiné, couvercle à joint (aucune vis visible sur P01, P11 ni P13) ; derrière, l'arbre gris et son collet rejoignent sans jour la bride du commutateur
  const xf = SAV - 0.04;
  g.add(S.ring(0.0645, 0.05, 0.004, 'rubber', { axis: 'x', seg: 60, pos: [xf - 0.0665, PIV[0], PIV[1]] }), S.lathe([[0, 0.0015], [0.05, 0.0015], [0.0515, 0], [0.0595, 0], [0.0655, 0.006], [0.0655, 0.031], [0.0645, 0.032], [0.062, 0.032], [0.062, 0.035], [0.0645, 0.035], [0.0655, 0.036], [0.0655, 0.09], [0, 0.09]], M.tourne, { axis: 'x', seg: 60, pos: [xf - 0.1, PIV[0], PIV[1]] }), S.weldRing(0.0655, 0.0095, M.cordon, { axis: 'x', pos: [xf - 0.013, PIV[0], PIV[1]] }));
  g.add(S.ring(0.088, 0.04, 0.014, M.tourne, { axis: 'x', seg: 56, pos: [xf - 0.007, PIV[0], PIV[1]] }), S.boltCircle(12, 0.077, 0.009, 0, M.visNoire, { axis: '-x', pos: [xf - 0.014, PIV[0], PIV[1]] }), S.weldRing(0.088, 0.0105, M.cordon, { axis: 'x', pos: [xf - 0.001, PIV[0], PIV[1]] }));
  g.add(S.lathe([[0, 0], [0.062, 0], [0.062, 0.022], [0.05, 0.028], [0.05, 0.084], [0, 0.084]], 'steel', { axis: 'x', seg: 48, pos: [SAV - 0.02, PIV[0], PIV[1]] }), S.weldRing(0.062, 0.0115, M.cordon, { axis: 'x', pos: [SAV - 0.018, PIV[0], PIV[1]] }));
  g.add(at(S.extrude([[0, 0], [0.42, 0], [0, 0.05]], 0.01, J), [2.13, PIV[0] + 0.03, PIV[1]]));
  // rail des flexibles sur l'entretoise et câble d'arrêt d'urgence le long du bras
  g.add(box(0.98, 0.012, 0.03, J, { r: 0.002, pos: [2.36, -0.016, 0.585] }));
  const cordon = []; for (let i = 0; i <= 24; i++) { const t = i / 24; cordon.push([SAV + 0.03 + t * 1.12, -0.045 - 0.006 * Math.sin(Math.PI * ((t * 4) % 1)), 0.645]); }
  g.add(S.tube(cordon, 0.0032, M.rouge, { seg: 60, radial: 6 }));
  for (let i = 0; i <= 4; i++) g.add(S.stud(0.006, 0.02, 'zinc', { axis: 'z', pos: [SAV + 0.03 + i * 0.28, -0.045, 0.628], washer: false }));
  g.add(box(0.07, 0.05, 0.04, M.rouge, { r: 0.004, pos: [SAR - 0.06, -0.045, 0.65] }));
  // butée arrière à soufflet (à côté de l'axe)
  g.add(at(box(0.05, 0.11, 0.1, J, { r: 0.004 }), [SAR + 0.005, 0, 0.2]));
  const souf = [[0, 0]]; for (let i = 0; i < 6; i++) { const r = 0.05 - i * 0.004; souf.push([r, 0.012 + i * 0.02], [r - 0.01, 0.022 + i * 0.02]); } souf.push([0.018, 0.135], [0, 0.135]);
  g.add(S.lathe([[0, 0], [0.056, 0], [0.056, 0.014], [0, 0.014]], P, { axis: 'x', seg: 36, pos: [SAR + 0.03, 0, 0.195] }), S.lathe(souf, 'rubber', { axis: 'x', seg: 32, pos: [SAR + 0.042, 0, 0.195] }), cyl(0.022, 0.025, 'brass', { axis: 'x', pos: [SAR + 0.188, 0, 0.195] }), S.bolt(0.022, 0, 'zinc', { axis: 'x', pos: [SAR + 0.2, 0, 0.195] }));
  return g;
}

// ------------------------------------------------------------------ C pince à cordon
function pinceCordon() {
  const g = new THREE.Group(), x = 1.3;
  // console grise en caisson, du bloc de tête à la pince
  for (const sy of [1, -1]) g.add(at(S.extrude(arrondi([[1.3, -0.24], [1.3, -0.33], [1.42, -0.42, 0.04], [SAV - 0.024, -0.545], [SAV - 0.024, -0.205], [1.42, -0.205, 0.03]]), 0.01, P, { holes: sy > 0 ? [[1.68, -0.31, 0.014], [1.55, -0.37, 0.008], [1.63, -0.45, 0.008]] : [] }), [0, sy * 0.065, 0], [-Math.PI / 2, 0, 0]));
  g.add(at(box(0.27, 0.13, 0.01, P), [1.555, 0, 0.482], [0, -0.41, 0]), box(0.012, 0.15, 0.35, P, { pos: [SAV - 0.03, 0, 0.372] }), vis([[SAV - 0.036, 0.05, 0.24], [SAV - 0.036, -0.05, 0.24], [SAV - 0.036, 0.05, 0.5], [SAV - 0.036, -0.05, 0.5]], 0.014, '-x'));
  for (const sy of [1, -1]) g.add(S.weld([[1.44, sy * 0.071, 0.43], [SAV - 0.05, sy * 0.071, 0.54]], 0.007, P));
  g.add(at(S.extrude([[1.33, 0.066], [1.42, 0.066], [1.33, 0.13]], 0.01, P), [0, 0, 0.27]), at(plaqueLevage(0.06), [1.6, 0.0712, 0.265], [-Math.PI / 2, 0, 0]), at(plaqueMain(0.06), [1.668, 0.0712, 0.265], [-Math.PI / 2, 0, 0]));
  // plaque « MAX 100 kg » : trait pointillé sur P11, donc sur la face cachée, ici le dessous
  g.add(at(plaqueMax(0.075), [1.58, -0.0712, 0.3], [Math.PI / 2, 0, 0]));
  // montant de la pince : deux flasques jaunes, mors rainurés de part et d'autre du cordon
  const flq = [[0.35, -0.13, 0.03], [0.27, -0.15, 0.03], [0.17, -0.1, 0.03], [0.1, -0.115, 0.02], [-0.03, -0.115, 0.02], [-0.03, -0.078, 0.01], [0.09, -0.07, 0.03], [0.1, 0.06, 0.04], [0.03, 0.075, 0.03], [0.03, 0.12, 0.02], [0.16, 0.125, 0.04], [0.24, 0.07, 0.04], [0.35, 0.07, 0.03]];
  for (const k of [1, -1]) g.add(toleZY(flq, 0.012, J, { x: x + k * 0.03, trous: [[0.3, -0.09, 0.014], [0.17, 0.04, 0.016]] }));
  g.add(box(0.05, 0.14, 0.03, P, { r: 0.004, pos: [x, -0.02, 0.33] }));
  const mors = (s) => at(S.extrude(arrondi([[-0.045, 0.078], [-0.045, 0.044], [-0.026, 0.026], [0, 0.0365], [0.026, 0.026], [0.045, 0.044], [0.045, 0.078]], 0.003), 0.058, G), [x, 0, 0], [s > 0 ? 0 : Math.PI, Math.PI / 2, 0]);
  g.add(mors(1), mors(-1));
  for (const [z, y] of [[0.17, 0.04], [0.3, -0.09], [0.05, 0.098], [0.0, -0.096]]) g.add(cyl(0.013, 0.082, 'darkSteel', { axis: 'x', pos: [x, y, z], seg: 18 }), S.bolt(0.014, 0, 'zinc', { axis: 'x', pos: [x + 0.041, y, z] }));
  // vérin de serrage
  g.add(cyl(0.026, 0.13, M.tourne, { axis: 'y', pos: [x, -0.02, 0.235], seg: 28 }), cyl(0.012, 0.07, 'chrome', { axis: 'y', pos: [x, 0.07, 0.225], seg: 18 }));
  // capteur
  g.add(box(0.05, 0.03, 0.035, 'plastic', { r: 0.004, pos: [x + 0.09, 0.08, 0.16] }), box(0.09, 0.008, 0.03, J, { pos: [x + 0.06, 0.06, 0.16] }));
  return g;
}

// ------------------------------------------------------------------ D fourreau ; E préhenseurs ; F support de tige
function fourreau() {
  const g = new THREE.Group(), [a, b] = SE, m = (a + b) / 2, L = b - a - 0.08;
  g.add(S.ring(0.062, 0.0475, L, M.tourne, { axis: 'x', seg: 56, pos: [m, 0, ZG] }), S.ring(0.045, 0.0315, L, M.tourne, { axis: 'x', seg: 48, pos: [m, 0, ZP] }));
  for (const x of [a + 0.045, b - 0.045]) g.add(S.weldRing(0.062, 0.0105, M.cordon, { axis: 'x', pos: [x, 0, ZG] }), S.weldRing(0.045, 0.0095, M.cordon, { axis: 'x', pos: [x, 0, ZP] }));
  // vérin de translation de la glissière de tige, entre les deux tubes
  g.add(S.shell(0.024, 0.018, 0.5, M.tourne, { axis: 'x', seg: 32, pos: [2.2, 0.005, 0.375] }), S.ring(0.027, 0.011, 0.03, J, { axis: 'x', pos: [1.945, 0.005, 0.375] }), cyl(0.027, 0.03, J, { axis: 'x', pos: [2.455, 0.005, 0.375] }), cyl(0.0105, 0.2, 'chrome', { axis: 'x', pos: [1.85, 0.005, 0.375], seg: 24 }));
  for (const [x, y] of [[a + 0.12, 0.012], [b - 0.12, 0.012]]) g.add(cyl(0.007, 0.012, 'zinc', { pos: [x, 0.066, ZG], seg: 12 }));
  g.add(at(S.nameplate(0.09, 0.045), [m, 0.0625, ZG], [-Math.PI / 2, 0, 0]));
  // platine de raccordement soudée au fourreau, six passe-cloisons (P03) ; derrière, un tube rigide par orifice, cintré sous le
  // fourreau jusqu'aux préhenseurs et au vérin de translation (tout cet ensemble coulisse d'une pièce)
  g.add(toleZY([[0.5, 0.012], [0.655, 0.012, 0.012], [0.655, 0.09, 0.012], [0.53, 0.09, 0.012], [0.485, 0.04, 0.01]], 0.008, J, { x: SP }), S.weld([[SP + 0.004, 0.014, 0.507], [SP + 0.004, 0.036, 0.49]], 0.0095, M.cordon));
  const buts = [[SE[0] + 0.182, -0.0025, 0.104], [SE[0] + 0.202, -0.0025, 0.12], [SE[1] + 0.182, -0.0025, 0.104], [SE[1] + 0.202, -0.0025, 0.12], [1.985, -0.019, 0.375], [2.443, -0.019, 0.375]];
  PLATINE.forEach(([y, z], i) => {
    const q = buts[i], xd = SP - 0.03 - (i % 3) * 0.012 - (i > 2 ? 0.036 : 0), zb = 0.533 + (i % 2) * 0.012, yb = -0.098 - (i % 3) * 0.012, zl = i < 2 ? q[2] : i < 4 ? 0.19 + (i - 2) * 0.014 : q[2];
    g.add(S.nut(0.0165, 0.006, 'zinc', { axis: 'x', pos: [SP - 0.007, y, z] }));
    const pts = [[SP - 0.01, y, z], [xd, y, z], [xd, 0.004, zb], [xd, yb, zb], [xd, yb, zl]];
    if (i < 2 || i > 3) pts.push([q[0], yb, zl]); else pts.push([q[0] - 0.07, yb, zl], [q[0], yb, q[2]]);
    g.add(tubeRigide([...pts, q], 0.0042, { R: 0.02 }));
  });
  for (const x of [1.985, 2.443]) g.add(box(0.022, 0.012, 0.022, J, { r: 0.002, pos: [x, -0.014, 0.375] }));
  return g;
}
function prehenseur(x) {
  const g = new THREE.Group();
  // deux flasques jumeaux qui embrassent les tubes et portent les griffes
  const fl = [[0.53, -0.05, 0.05], [0.53, 0.05, 0.05], [0.42, 0.05, 0.03], [0.345, 0.078, 0.05], [0.2, 0.085, 0.05], [0.155, 0.15, 0.03], [0.095, 0.15, 0.03], [0.075, 0.06, 0.03], [0.06, -0.035, 0.03], [-0.035, -0.06, 0.012], [-0.055, -0.095, 0.012], [0.09, -0.115, 0.05], [0.2, -0.08, 0.05], [0.345, -0.078, 0.05], [0.42, -0.05, 0.03]];
  for (const k of [1, -1]) {
    g.add(toleZY(fl, 0.012, J, { x: x + k * 0.036, trous: [[0.4, 0.0, 0.026], [0.16, 0.0, 0.016]] }));
    g.add(S.ring(0.07, 0.0475, 0.018, M.fonte, { axis: 'x', seg: 44, pos: [x + k * 0.05, 0, ZG] }), S.ring(0.051, 0.0315, 0.018, M.fonte, { axis: 'x', seg: 40, pos: [x + k * 0.05, 0, ZP] }));
  }
  g.add(cyl(0.064, 0.06, J, { axis: 'x', pos: [x, 0, ZG], seg: 40 }), cyl(0.046, 0.06, J, { axis: 'x', pos: [x, 0, ZP], seg: 36 }), box(0.06, 0.012, 0.09, J, { pos: [x, 0.07, 0.26] }));
  g.add(vis([[x, 0.076, 0.24], [x, 0.076, 0.29]], 0.012, 'y'), vis([[x + 0.042, 0.03, 0.42], [x + 0.042, -0.03, 0.42], [x + 0.042, -0.06, 0.14], [x + 0.042, 0.1, 0.12]], 0.012, 'x'));
  // griffe du bas (V) et doigt articulé qui coiffe la tige
  g.add(at(S.extrude(arrondi([[-0.055, -0.075, 0.005], [0.055, -0.075, 0.005], [0.05, -0.03, 0.004], [0.026, -0.0245], [0, -0.0365], [-0.026, -0.0245], [-0.05, -0.03, 0.004]]), 0.056, G), [x, 0, 0], [0, Math.PI / 2, 0]));
  g.add(toleZY([[0.15, 0.105, 0.02], [0.13, 0.15, 0.03], [0.05, 0.115, 0.04], [-0.03, 0.082, 0.03], [-0.052, 0.03, 0.008], [-0.028, 0.026, 0.004], [-0.015, 0.0335], [0.012, 0.0395], [0.06, 0.068, 0.02], [0.105, 0.085, 0.02]], 0.05, J, { x }));
  g.add(at(box(0.052, 0.006, 0.04, G), [x, 0.0395, -0.006], [0.1, 0, 0]));
  g.add(cyl(0.012, 0.1, 'zinc', { axis: 'x', pos: [x, 0.115, 0.125], seg: 18 }), S.nut(0.022, 0.01, 'zinc', { axis: 'x', pos: [x + 0.053, 0.115, 0.125] }), cyl(0.02, 0.022, 'rubber', { axis: 'x', pos: [x - 0.055, 0.04, 0.12], seg: 24 }));
  // brides de la tête, vers la tige : deux platines superposées, plus larges que les flasques, quatre vis (P11, P13)
  for (const [z, d] of [[0.1965, 0], [0.1855, 0.004]]) g.add(at(S.extrude(arrondi(rect(-0.064 + d, -0.066, 0.064 - d, 0.066), 0.012), 0.0095, J), [x, 0, z]));
  g.add(vis([[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => [x + a * 0.05, b * 0.05, 0.1805]), 0.014, '-z', M.visNoire), vis([[-1, 1], [1, 1]].map(([a, b]) => [x + a * 0.05, b * 0.05, 0.2015]), 0.012, 'z', M.visNoire));
  // entretoise en caisson par-dessus le vérin de translation, sa vis (P03) ; platine de renfort au pied du doigt, deux vis et sa lumière
  g.add(box(0.06, 0.034, 0.055, J, { r: 0.004, pos: [x, 0.062, 0.372] }), vis([[x, 0.079, 0.372]], 0.014, 'y', M.visNoire), box(0.06, 0.03, 0.05, J, { r: 0.004, pos: [x, -0.058, 0.372] }));
  g.add(toleZY([[0.17, 0.094, 0.008], [0.162, 0.135, 0.01], [0.1, 0.138, 0.012], [0.086, 0.078, 0.012], [0.13, 0.07, 0.01]], 0.006, J, { x: x + 0.045, trous: [oblong(0.137, 0.098, 0.028, 0.009)] }), vis([[x + 0.048, 0.088, 0.105], [x + 0.048, 0.122, 0.146]], 0.009, 'x', M.visNoire));
  // vis de jonction des flasques et des moyeux (P03, P11), des deux côtés
  for (const k of [1, -1]) g.add(vis([[0.052, 0.355], [-0.052, 0.355], [0.024, 0.41], [0.06, 0.205], [-0.062, 0.205]].map(([y, z]) => [x + k * 0.042, y, z]), 0.01, k > 0 ? 'x' : '-x', M.visNoire), vis([[x + k * 0.05, 0.0695, ZG]], 0.009, 'y', M.visNoire));
  // galet gris à moyeu vissé et bielle grise le long du flasque avant, jusqu'à sa petite chape jaune (P13)
  g.add(S.lathe([[0, 0], [0.012, 0], [0.012, 0.004], [0.02, 0.004], [0.026, 0.007], [0.026, 0.021], [0.023, 0.025], [0, 0.025]], P, { axis: '-x', seg: 32, pos: [x - 0.066, 0.04, 0.12] }), S.bolt(0.012, 0, M.visNoire, { axis: '-x', pos: [x - 0.091, 0.04, 0.12] }));
  g.add(at(S.extrude(oblong(0, 0, 0.29, 0.02), 0.008, G), [x - 0.0655, -0.022, 0.285], [0, Math.PI / 2, 0]), box(0.03, 0.045, 0.042, J, { r: 0.004, pos: [x - 0.0675, -0.036, 0.432] }), vis([[x - 0.0695, -0.022, 0.155]], 0.011, '-x', M.visNoire), vis([[x - 0.0825, -0.036, 0.432]], 0.011, '-x', M.visNoire));
  // vérin de serrage le long de la tige
  g.add(S.lathe([[0, 0], [0.027, 0], [0.03, 0.006], [0.03, 0.055], [0.026, 0.06], [0.026, 0.12], [0.021, 0.128], [0, 0.128]], M.fonte, { axis: 'x', seg: 36, pos: [x + 0.042, 0.02, 0.112] }), S.ring(0.031, 0.02, 0.006, 'darkSteel', { axis: 'x', pos: [x + 0.105, 0.02, 0.112] }));
  // petit bloc de valve au bout du vérin et tube rigide vers l'orifice avant (P03, P13)
  g.add(box(0.044, 0.045, 0.044, 'zinc', { r: 0.003, pos: [x + 0.192, 0.02, 0.112] }), cyl(0.009, 0.014, 'blackCast', { axis: 'x', pos: [x + 0.219, 0.028, 0.112], seg: 16 }), tubeRigide([[x + 0.192, 0.03, 0.134], [x + 0.192, 0.03, 0.153], [x + 0.08, 0.03, 0.153], [x + 0.08, 0.03, 0.139]], 0.0042, { R: 0.012, ecrous: [false, false] }));
  return g;
}
function supportTige() {
  const g = new THREE.Group(), x = 3.86;
  // chape fixée au flasque arrière, deux barres, plaque de bout et goussets
  g.add(toleZY([[0.28, -0.045, 0.01], [0.28, 0.045, 0.01], [0.555, 0.045, 0.01], [0.555, -0.045, 0.01]], 0.012, J, { x: SAR + 0.06 }), box(0.06, 0.012, 0.275, J, { pos: [SAR + 0.035, 0.045, 0.418] }), vis([[SAR + 0.02, 0.051, 0.31], [SAR + 0.045, 0.051, 0.31], [SAR + 0.02, 0.051, 0.53], [SAR + 0.045, 0.051, 0.53]], 0.012, 'y'));
  g.add(toleZY([[0.55, -0.03, 0.03], [0.55, 0.03, 0.03], [0.17, 0.062, 0.05], [0.078, 0.058, 0.03], [0.06, 0.0, 0.03], [0.075, -0.062, 0.025], [0.165, -0.062, 0.03], [0.23, -0.04, 0.05]], 0.014, J, { x }));
  for (const z of [0.325, 0.51]) {
    g.add(cyl(0.0125, x - SAR - 0.06, 'gunmetal', { axis: 'x', pos: [(x + SAR + 0.05) / 2, 0, z], seg: 28 }), S.ring(0.02, 0.0127, 0.16, J, { axis: 'x', pos: [x - 0.09, 0, z] }), S.nut(0.026, 0.012, 'zinc', { axis: 'x', pos: [SAR + 0.075, 0, z] }), S.bolt(0.014, 0, 'zinc', { axis: 'x', pos: [x + 0.008, 0, z] }));
    g.add(at(S.extrude([[x - 0.17, 0], [x - 0.006, 0], [x - 0.006, 0.075]], 0.008, J), [0, 0, z + (z > 0.4 ? -0.014 : -0.014)], [-Math.PI / 2, 0, 0]));
  }
  // berceau gris en demi-lune qui coiffe la tige par-dessus, lèvres évasées, garniture pâle ; joue à trois vis contre la plaque
  // (P03 : l'arc passe devant la tige ; P13 : il la cache en vue de dessus et montre son creux, bras ouvert)
  const lune = (r0, r1, n = 26) => { const o = [], t = (i) => Math.PI * (-0.1 + 1.14 * i / n); for (let i = 0; i <= n; i++) o.push([Math.cos(t(i)) * r1, Math.sin(t(i)) * r1]); for (let i = n; i >= 0; i--) o.push([Math.cos(t(i)) * r0, Math.sin(t(i)) * r0]); return o; };
  const arc = (r0, r1, L, m, xc) => at(S.extrude(lune(r0, r1), L, m), [xc, 0, 0], [0, Math.PI / 2, 0]);
  g.add(arc(0.0405, 0.0475, 0.095, P, x + 0.045), arc(0.0354, 0.0408, 0.07, 'castAlu', x + 0.045));
  for (const e of [-0.044, 0.044]) g.add(arc(0.0455, 0.053, 0.007, P, x + 0.045 + e)); // rebords des deux bouts
  g.add(at(box(0.095, 0.0065, 0.034, P, { r: 0.002 }), [x + 0.045, -0.0115, -0.0585], [-0.62, 0, 0])); // lèvre côté libre
  g.add(toleZY([[0.044, 0.02], [0.062, 0.052, 0.012], [0.105, 0.05, 0.02], [0.15, 0.012, 0.02], [0.15, -0.035, 0.02], [0.1, -0.055, 0.02], [0.052, -0.045, 0.012], [0.044, -0.015]], 0.01, P, { x: x + 0.0125 }), vis([[x + 0.0178, 0.018, 0.088], [x + 0.0178, -0.024, 0.083], [x + 0.0178, -0.01, 0.122]], 0.012, 'x'));
  for (const [y, z] of [[0.018, 0.088], [-0.024, 0.083], [-0.01, 0.122]]) g.add(S.stud(0.012, 0.022, 'zinc', { axis: '-x', pos: [x - 0.007, y, z] })); // bouts des vis, côté bras (P13)
  // capteur d'extrémité de tige, sur sa patte (place supposée)
  g.add(cyl(0.009, 0.06, 'brass', { axis: 'x', pos: [x - 0.03, -0.072, 0.13], seg: 16 }), box(0.03, 0.04, 0.012, J, { pos: [x - 0.018, -0.062, 0.115] }));
  return g;
}

// ------------------------------------------------------------------ G bloc de valves ; H commutateur
function blocValves() {
  const g = new THREE.Group(); // plan local : X le long du bras, Y vers l'entretoise, Z vers l'extérieur
  g.add(at(S.extrude(arrondi(rect(-0.23, -0.14, 0.23, 0.14), 0.025), 0.005, J), [0, 0, 0.09]));
  g.add(at(box(0.46, 0.005, 0.06, J), [0, 0.139, 0.062], [0, 0, 0]), vis([[-0.205, 0.11], [0.205, 0.11], [-0.205, -0.11], [0.205, -0.11], [-0.03, 0.095], [0.0, -0.1]].map(([a, b]) => [a, b, 0.0925]), 0.01, 'z'));
  // coffret gris des distributeurs, derrière
  g.add(box(0.4, 0.22, 0.1, P, { r: 0.006, pos: [0, 0, -0.01] }), box(0.36, 0.07, 0.02, 'castIron', { r: 0.003, pos: [0, 0, -0.065] }), vis([-0.16, -0.05, 0.05, 0.16].map((x) => [x, 0.09, -0.06]), 0.01, '-z'));
  for (let i = 0; i < 4; i++) for (const sx of [1, -1]) g.add(cyl(0.013, 0.05, 'blackCast', { axis: 'x', pos: [sx * 0.222, -0.075 + i * 0.05, -0.02], seg: 18 }), S.nut(0.017, 0.007, 'zinc', { axis: 'x', pos: [sx * 0.25, -0.075 + i * 0.05, -0.02] }));
  // raccords rapides : groupe de quatre et groupe de deux (P01, P03)
  const pl = (x, y) => g.add(S.nut(0.026, 0.01, 'zinc', { axis: 'z', pos: [x, y, 0.0975] }), S.lathe([[0, 0.01], [0.0105, 0.01], [0.0105, 0.018], [0.0145, 0.018], [0.0145, 0.036], [0.012, 0.04], [0, 0.04]], 'plastic', { axis: 'z', seg: 24, pos: [x, y, 0.0925] }));
  g.add(toleXY([[-0.095, -0.0, 0.015], [-0.03, 0.05, 0.015], [0.03, 0.04, 0.015], [0.035, -0.02, 0.015], [-0.03, -0.055, 0.015]], 0.004, G, { z: 0.094 }), toleXY([[0.115, 0.04, 0.012], [0.16, 0.04, 0.012], [0.16, -0.035, 0.012], [0.115, -0.035, 0.012]], 0.004, G, { z: 0.094 }));
  for (const [x, y] of [[-0.065, 0.002], [-0.022, 0.028], [-0.022, -0.024], [0.015, 0.01], [0.137, 0.018], [0.137, -0.014]]) pl(x, y);
  for (const [x, y] of [[-0.12, 0.012], [-0.05, 0.062], [0.06, 0.03], [0.045, -0.04], [0.19, 0.02], [0.19, -0.014]]) g.add(box(0.016, 0.006, 0.0006, M.encre, { pos: [x, y, 0.0929] }));
  // bride sur l'axe et sur l'entretoise
  for (const x of [-0.14, 0.14]) g.add(box(0.03, 0.03, 0.09, J, { r: 0.003, pos: [x, 0.13, 0.03] }), box(0.03, 0.03, 0.09, J, { r: 0.003, pos: [x, -0.13, 0.03] }));
  return g;
}
function commutateur() {
  const g = new THREE.Group(), x0 = 1.8, x1 = 2.07, L = x1 - x0;
  const prof = [[0.615, -0.2, 0.01], [0.86, -0.2, 0.06], [0.955, -0.3, 0.06], [0.955, -0.6, 0.03], [0.63, -0.6, 0.02]];
  // enveloppe inox roulée, flasque arrière jaune avec bornier et presse-étoupes
  g.add(at(S.extrude(arrondi(prof).map(([z, y]) => [-z, y]), L, 'inox', { bevel: 0 }), [(x0 + x1) / 2, 0, 0], [0, Math.PI / 2, 0]));
  g.add(toleZY(prof.map(([z, y, r]) => [0.785 + (z - 0.785) * 1.03, -0.4 + (y + 0.4) * 1.03, r]), 0.01, J, { x: x1 + 0.012 }), toleZY(prof.map(([z, y, r]) => [0.785 + (z - 0.785) * 1.03, -0.4 + (y + 0.4) * 1.03, r]), 0.008, J, { x: x0 - 0.006 }));
  g.add(vis([[0.88, -0.27], [0.93, -0.38], [0.93, -0.55], [0.8, -0.58], [0.66, -0.58], [0.65, -0.26]].map(([z, y]) => [x1 + 0.017, y, z]), 0.01, 'x'), vis([[0.88, -0.27], [0.93, -0.38], [0.93, -0.55], [0.8, -0.58]].map(([z, y]) => [x0 - 0.01, y, z]), 0.01, '-x'));
  g.add(S.ring(0.075, 0.036, 0.016, M.tourne, { axis: 'x', seg: 44, pos: [x1 + 0.024, PIV[0], PIV[1]] }), S.boltCircle(10, 0.06, 0.01, 0, 'darkSteel', { axis: 'x', pos: [x1 + 0.032, PIV[0], PIV[1]] }));
  // flasque avant : bride ronde et son cercle de vis autour de l'arbre (P01)
  g.add(S.ring(0.094, 0.051, 0.014, M.tourne, { axis: 'x', seg: 56, pos: [x0 - 0.017, PIV[0], PIV[1]] }), S.boltCircle(12, 0.08, 0.01, 0, M.visNoire, { axis: '-x', pos: [x0 - 0.024, PIV[0], PIV[1]] }), S.weldRing(0.094, 0.0105, M.cordon, { axis: 'x', pos: [x0 - 0.011, PIV[0], PIV[1]] }));
  g.add(box(0.012, 0.15, 0.05, 'plastic', { r: 0.002, pos: [x1 + 0.022, -0.5, 0.9] }));
  for (let i = 0; i < 7; i++) for (const d of [-0.011, 0.011]) g.add(box(0.004, 0.011, 0.012, M.trou, { pos: [x1 + 0.028, -0.56 + i * 0.02, 0.9 + d] }));
  // presse-étoupes : deux câbles vers le support, un vers les bobines du bloc de valves ; le quatrième trou est bouché
  const ge = [[-0.535, 0.8], [-0.572, 0.775], [-0.497, 0.775]].map(([y, z]) => { const p = presseEtoupe(prise([x1 + 0.017, y, z], [1, 0, 0]), 0.0055); g.add(p.objet); return { p: p.p, d: p.d }; });
  g.add(S.bolt(0.018, 0, 'plastic', { axis: 'x', pos: [x1 + 0.017, -0.542, 0.745] }));
  g.add(at(S.nameplate(0.1, 0.055), [(x0 + x1) / 2, -0.34, 0.9555]), at(group(at(traits([[-0.02, -0.022, 0.006, 0.004], [0.006, 0.004, -0.008, 0.002], [-0.008, 0.002, 0.012, 0.028]], 0.004, M.encre), [0, 0, 0.0012]), box(0.075, 0.075, 0.001, J)), [(x0 + x1) / 2, -0.46, 0.9558]));
  g.add(cyl(0.022, 0.004, M.trou, { axis: 'z', pos: [x0 + 0.05, -0.55, 0.9555], seg: 20 }));
  g.userData.ge = ge;
  return g;
}
export function tigeN(x0, L = 3) {
  const g = new THREE.Group(), r = 0.035;
  g.add(S.lathe([[0.026, 0.0], [0.031, 0.0], ...S.thread(0.0325, 0.0, 0.045, { r1: 0.0338, pitch: 0.0085, maxTurns: 5 }), [r, 0.047], [r, L - 0.003], [r - 0.002, L], [0.031, L], [0.0305, L - 0.05], [0.0302, 0.05], [0.026, 0.045], [0.026, 0.0]], M.tige, { axis: 'x', seg: 48, pos: [x0, 0, 0] }));
  g.add(S.ring(r + 0.0003, r - 0.001, 0.12, 'steel', { axis: 'x', seg: 48, pos: [x0 + 0.16, 0, 0] }), S.ring(r + 0.0003, r - 0.001, 0.09, 'steel', { axis: 'x', seg: 48, pos: [x0 + L - 0.1, 0, 0] }));
  return g;
}

/** opts.bras : ouverture du bras (rad, 0 = au centre du forage) ; opts.sansTige ; opts.pesanteur (repère local). */
export default function P03(api, opts = {}) {
  const a = opts.bras || 0;
  const T = new THREE.Matrix4().makeTranslation(0, PIV[0], PIV[1]).multiply(new THREE.Matrix4().makeRotationX(a)).multiply(new THREE.Matrix4().makeTranslation(0, -PIV[0], -PIV[1]));
  const pes = V3(opts.pesanteur || [0, -1, 0]);
  const bouge = (o) => { const u = o.userData, f = fondre(o), g = group(f); g.applyMatrix4(T); g.userData.src = u; return g; };
  const bv = blocValves(), dir = V3([0, 0.29, -0.12]).normalize(), nor = V3([0, 0.12, 0.29]).normalize();
  const mG = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), dir, nor).setPosition(2.5, -0.225 + nor.y * 0.07, 0.66 + nor.z * 0.07);
  const gv = group(bv); bv.applyMatrix4(mG);
  const pc = pinceCordon(), fo = fourreau(), e1 = prehenseur(SE[0]), e2 = prehenseur(SE[1]), co = commutateur();

  api.part('A', poutrelle(), [0, -0.35, -0.1]);
  const b = bouge(bras()); b.add(fondre(chariot())); // chariot fixe et bras mobile : une seule pièce du manuel
  if (a) { const c = b.children[1]; c.applyMatrix4(T.clone().invert()); }
  api.part('B', b, [0, 0, 0]);
  api.part('C', bouge(pc), [-0.45, 0.3, 0]);
  api.part('D', bouge(fo), [0, 0.55, 0.1]);
  api.part('E', bouge(e1), [0, 0.35, -0.15]);
  api.part('E', bouge(e2), [0, 0.35, -0.15]);
  api.part('F', bouge(supportTige()), [0.55, 0.05, 0]);
  api.part('G', bouge(gv), [0.1, 0.05, 0.45]);
  api.part('H', fondre(co), [-0.15, 0, 0.55]);

  // J : flexibles du bras (h, repère du bras), flexibles et câbles entre le chariot fixe et le bras qui pivote (hf)
  const h = new THREE.Group(), hf = new THREE.Group(), sg = SORTIES.map((q) => prisePosee(q, mG));
  // du bloc de valves à la platine du fourreau : par-dessus l'entretoise
  PLATINE.forEach(([y, z], i) => h.add(flexible(sg[i], prise([SP + 0.004, y, z], [1, 0, 0]), RF, { libres: [{ k: 0.42 + (i % 3) * 0.03 }] })));
  // pince à cordon : deux flexibles bridés sur le rail de l'entretoise, par-dessus le flasque avant, le long de la console grise
  CORDON.forEach((q, i) => {
    const z = 0.592 - i * 0.0155, rail = [1.95, 2.05, 2.2, 2.35, 2.47].map((x) => [x, -0.003, z]), tete = [[1.55, 0.066 - i * 0.032, 0.575], [1.64, 0.08 - i * 0.023, 0.604 - i * 0.012], [1.73, 0.07 - i * 0.009, 0.601 - i * 0.0165]];
    h.add(flexible(q, sg[6 + i], RF, { via: [tete, rail], libres: [{ k: 0.42 }, { k: 0.35 }, { k: 0.45 }] }));
  });
  for (const x of [2.0, 2.2, 2.42]) h.add(box(0.022, 0.004, 0.044, 'zinc', { r: 0.001, pos: [x, 0.0065, 0.5845] }), box(0.022, 0.018, 0.003, 'zinc', { pos: [x, -0.001, 0.6055] }), box(0.022, 0.018, 0.003, 'zinc', { pos: [x, -0.001, 0.5635] }));
  // support des raccordements sous le chariot : pression et retour ressortent vers l'extérieur
  const sup = new THREE.Group();
  hf.add(sup);
  // dessous du support : raccords mâles des flexibles de la foreuse, presse-étoupes de son câble et de la commande à deux mains
  const bas = [0, 1].map((i) => male(prise([1.93 + i * 0.05, YB - 0.34, ZB - 0.005], [0, -1, 0]), 0.0125)), pf = presseEtoupe(prise([1.885, YB - 0.34, ZB + 0.03], [0, -1, 0]), 0.0075);
  const pm = presseEtoupe(prise([1.835, YB - 0.315, ZB + 0.02], [0, -1, 0]), 0.0055);
  sup.add(...bas.map((m) => m.objet), pf.objet, pm.objet);
  const arrivee = bas.map((m) => m.q), entreeFil = { p: pf.p, d: pf.d };
  // pression et retour : du support au coffret, en boucle derrière le commutateur (laisse pivoter le bras)
  const eg = (q) => prisePosee(prisePosee(q, mG), T), ed = (d) => V3(d).transformDirection(T);
  const dp = [0, 1].map((i) => monter(prise([1.945 + i * 0.045, YB - 0.245, ZB + 0.075], [0, 0, 1]), 0.0105)), fp = ENTREES.map((q) => monter(eg(q), 0.0105, { vers: ed([0, -0.2, 0.98]) }));
  const boucle = a > 0.5 ? [[1.992, -0.757, 0.7], [2.035, -0.762, 0.757], [2.095, -0.742, 0.82], [2.16, -0.693, 0.87], [2.205, -0.625, 0.9], [2.232, -0.54, 0.91], [2.243, -0.47, 0.908]]
    : [[2.0, -0.758, 0.712], [2.045, -0.762, 0.76], [2.1, -0.755, 0.81], [2.15, -0.73, 0.853], [2.185, -0.685, 0.885], [2.208, -0.62, 0.902], [2.225, -0.53, 0.91], [2.238, -0.42, 0.912], [2.246, -0.345, 0.911], [2.248, -0.2925, 0.903], [2.248, -0.256, 0.884]];
  nappe(dp.map((e, i) => ({ a: e, b: fp[i], r: 0.0105 })), { libre: { par: boucle } }).forEach((l, i) => hf.add(nommer(gaine(l, 0.0105), i ? ['u6-rht1', 'RHT1, retour du manipulateur', 'Support du manipulateur', 'Bloc de valves'] : ['u6-rhp1', 'RHP1, pression du manipulateur', 'Support du manipulateur', 'Bloc de valves']), dp[i].objet, fp[i].objet));
  // actionneur de pivotement : deux flexibles courts, en boucle pendante du dessous du coffret à l'actionneur
  PIVOT.forEach((q, i) => hf.add(S.ring(0.013, 0.006, 0.006, J, { axis: 'x', seg: 18, pos: [q.p.x - 0.001, q.p.y, q.p.z] }), flexible(q, eg(SORTIES_PIVOT[i]), RF, { versA: [0, -1, 0], libres: [{ k: 0.62 + i * 0.14 }] })));
  // câbles : du commutateur à la boîte grise du support, et aux bobines du bloc de valves
  const boite = [-0.685, -0.725].map((y) => presseEtoupe(prise([1.835, y, ZB + 0.07], [0, 0, 1]), 0.0055));
  co.userData.ge.slice(0, 2).forEach((q, i) => hf.add(filer(q, boite[i], 0.0055, { libres: [{ par: (i ? [[2.135, -0.577, 0.772], [2.15, -0.607, 0.765], [2.14, -0.647, 0.755], [2.1, -0.673, 0.738], [2.01, -0.684, 0.705], [1.91, -0.7, 0.66], [1.857, -0.718, 0.622]] : [[2.137, -0.541, 0.797], [2.156, -0.57, 0.79], [2.148, -0.61, 0.78], [2.105, -0.638, 0.76], [2.0, -0.652, 0.715], [1.9, -0.67, 0.665], [1.855, -0.681, 0.625]]) }] })));
  const ef = eg(ENTREE_FIL); hf.add(filer(co.userData.ge[2], presseEtoupe(ef, 0.0055), 0.0055, { libres: [{ k: 0.45 }] }));
  const hj = fondre(h), hg = group(hj); hg.applyMatrix4(T);
  api.part('J', group(hg, fondre(hf)), [0.05, 0.25, 0.3]);
  if (!opts.sansTige) api.part('T', fondre(tigeN(1.255)), [0.2, 0.1, -0.5]);

  // anchors : arrivée des flexibles et des câbles de la foreuse au support
  return { view: { dir: [0.75, 0.75, 1.15], anchors: { arrivee, cable: entreeFil, commande: { p: pm.p, d: pm.d } } } };
}
