// Tête UM-012-100UG (2.1, 2.2), raccords (2.3), mandrin Boyles H, serre-tiges 12HH, émerillon (1.16).
import { S, THREE, k, po, tXY, tYZ, tXZ, bx, cy, tu, to, rr, arc, oblong, cord, cordR, ps, gr, souder, memo, vis, visCHC, frein, rond, ecr, beta, zerk, jic, marquer, coude, coudeVers, te, prise, prisesTe, capuchon, logoUM } from './outils.js';
import { etiquette } from '../pose-boyau.js';
import { gaine } from '../../_commun/raccords.js';
import { withFinish } from '../../../viewer/materials.js';

const R = 'red';
const Y = 1235;               // axe de la broche
const YP = 1270, ZP = -349;   // axe de l'arbre d'entrée (transmission, pompe)
const rad = Math.PI / 180;
/** Couronne de n positions (y, z) autour d'un axe X. */
const cour = (n, r, ph = 0, yc = 0, zc = 0) => Array.from({ length: n }, (_, i) => { const a = (ph + (360 * i) / n) * rad; return [yc + Math.sin(a) * r, zc + Math.cos(a) * r]; });

// ------------------------------------------------------------------ mors et bagues (jeux posés à côté)
/** Trois mors coniques : alésage ra, extérieur rb, longueur L ; axe X, bout large à x = 0. */
const mors = (ra, L = 62, rb = 78) => memo(`mors${ra}_${L}`, () => [0, 120, 240].map((a) => gr([
  tYZ([...arc(0, 0, rb, a + 34, a + 146, 12), ...arc(0, 0, ra, a + 142, a + 38, 10)], 0, L * 0.55, 'steel'),
  tYZ([...arc(0, 0, rb - 7, a + 34, a + 146, 12), ...arc(0, 0, ra, a + 142, a + 38, 10)], L * 0.55, L, 'steel'),
  [0.18, 0.36, 0.55, 0.74].map((t) => tYZ([...arc(0, 0, ra - 1.6, a + 46, a + 134, 8), ...arc(0, 0, ra + 1, a + 134, a + 46, 8)], L * t, L * t + 6, 'gunmetal'))])));
/** Bague-guide : collerette, trois vis. */
const bague = (ri, ro = 62, L = 34, mat = 'zinc') => memo(`bague${ri}_${ro}_${L}_${mat}`, () => [to('x', [[ri, 0], [ro, 0], [ro, 8], [ro - 7, 10], [ro - 7, L - 2], [ro - 9, L], [ri + 3, L], [ri, L - 3]], 0, 0, mat, 44)]);

// ------------------------------------------------------------------ serre-tiges 12HH (repère local : u depuis le bout des mors)
export const serreTiges = (api, { enPlace = false } = {}) => {
  const M = 'black';
  const X0 = -430;
  const add = (ref, o, [a, b, c], op) => api.part(ref, gr([o], [X0, Y, 0], [0, 180, 0]), [-a, b, -c], op);
  const dedans = (...a) => { if (!enPlace) add(...a); };
  const n1 = (i) => ({ noLabel: i > 0 });
  // Porte-chapeau, chapeau, corps, cylindre, couvercle.
  add('28', souder(to('x', [[72, 34], [100, 22], [106, 20], [128, 20], [132, 26], [146, 28], [150, 32], [150, 56], [147, 59], [128, 59], [112, 48], [76, 48]], 0, 0, M, 72)), [-0.34, 0, 0]);
  add('29', souder(to('x', [[48.5, 20], [72, 20], [74, 23], [96, 23], [96, 34], [70, 36], [70, 66], [48.5, 66]], 0, 0, M, 56), [0, 120, 240].map((a) => tYZ(arc(0, 0, 71, a + 8, a + 40, 5).concat(arc(0, 0, 60, a + 40, a + 8, 5)), 60, 78, M))), [-0.48, 0, 0]);
  add('24', souder(to('x', [[148, 60], [148, 209], [58, 209], [58, 306], [49, 306], [49, 150], [70, 138], [102, 138], [102, 88], [132, 84], [138, 60]], 0, 0, M, 72),
    // Pattes : œil bagué (axe), semelle à deux encoches (boulons à œil).
    [[66, 92], [174, 200]].map(([a, b]) => tYZ([[105, -100], [148, -35], ...arc(160, -105, 27, 40, -110, 10), [70, -132]], a, b, M, [[160, -105, 16.5]])),
    tXZ([[60, -205], [78, -205], [78, -178], ...arc(86, -178, 8.6, 180, 0, 8).map(([x, z]) => [x, z]), [94, -205], [172, -205], [172, -178], ...arc(180.5, -178, 8.6, 180, 0, 8), [189, -205], [206, -205], [206, -122], [60, -122]], -116, -88, M),
    bx(66, 200, -92, -60, -140, -112, M, 3),
    // Poignée d'étrier soudée sur le corps.
    gr([S.tube([[-60, 122, 0], [-60, 178, 0], [-50, 190, 0], [50, 190, 0], [60, 178, 0], [60, 122, 0]].map((p) => p.map((v) => v * k)), 0.008, M, { seg: 60, radial: 12, tension: 0.2 })], [130, 0, 0], [-70, 0, 0])), [0, 0, 0]);
  add('20', to('x', [[148, 210], [148, 284], [86, 284], [86, 268], [118, 268], [118, 226], [100, 226], [100, 210]], 0, 0, M, 72), [0.22, 0, 0]);
  add('21', to('x', [[59, 285], [148, 285], [148, 303], [146, 305], [59, 305]], 0, 0, M, 72), [0.4, 0, 0]);
  dedans('19', to('x', [[59, 190], [96, 190], [96, 232], [117, 232], [117, 262], [59, 262]], 0, 0, 'steel', 60), [0.31, 0, 0]);
  dedans('22', to('x', [[72, 40], [88, 34], [110, 40], [130, 46], [130, 58], [106, 62], [101, 66], [101, 132], [76, 132], [70, 60]], 0, 0, 'steel', 60), [-0.2, 0, 0]);
  // Mors montés (N) et leurs jeux de rechange posés à côté.
  add('49', gr([mors(35.5)], [68, 0, 0]), [-0.1, 0, 0]);
  if (!enPlace) {
    const pose = (ref, o, x, z, ex = [0, 0.08, 0]) => api.part(ref, gr([o], [x, 1072, z], [0, 0, 90]), ex);
    [['1', 45.5], ['2', 58.5], ['50', 28]].forEach(([r, a], i) => pose(r, mors(a, 62, 84), -760 + i * 200, 420));
    [['3', 28.6], ['4', 35.8], ['5', 45.2], ['6', 27.6]].forEach(([r, a], i) => pose(r, bague(a, 62, 34), -790 + i * 155, 610));
    [['7', 30.6], ['8', 38.4], ['9', 48.6]].forEach(([r, a], i) => pose(r, bague(a, 62, 44, 'gunmetal'), -715 + i * 155, 760));
    [['12', 36, 50], ['13', 38.5, 60], ['14', 28.8, 50], ['15', 31, 60]].forEach(([r, a, L], i) => pose(r, bague(a, 56, L, 'darkSteel'), -790 + i * 155, 910));
  }
  add('10', tu('x', 72, 49, 306.5, 311.5, 0, 0, M, 52), [0.5, 0, 0]);
  add('11', to('x', [[48.6, 272], [57.6, 272], [57.6, 306], [64, 306], [64, 306.4], [48.6, 306.4]], 0, 0, 'brass', 48), [0.6, 0, 0]);
  cour(8, 0).forEach((_, i) => dedans('16', S.torus(0.074, 0.0016, 'rubber', { axis: 'x', pos: [0.074 + i * 0.0062, 0, 0] }), [-0.1 + (i - 3.5) * 0.012, 0.14, 0], n1(i)));
  add('17', gr([zerk('y', [118, 143, 0], 1.3)], [0, 0, 0], [-112, 0, 0]), [0, 0, -0.12]);
  add('48', gr([memo('sp250', () => [bx(-4, 4, 0, 9, -4, 4, 'zinc', 0.5)])], [232, 147, 0]), [0.2, 0.1, 0]);
  add('25', souder(cy('x', 9, 305, 324, 68, 82, 'zinc', 18), cy('x', 7, 324, 330, 68, 82, 'castIron', 14)), [0.55, 0, 0]);
  for (let i = 0; i < 4; i++) { const a = (45 + i * 90) * rad; add('23', gr([tYZ(rr(-12, 12, -8, 8, 3), 305.4, 309, 'zinc', [[0, 0, 4]])], [0, Math.sin(a) * 78, Math.cos(a) * 78], [i * -90 + 45, 0, 0]), [0.62, 0, 0], n1(i)); }
  cour(4, 78, 45).forEach(([y, z], i) => add('40', vis(0.3125, 1, 'x', [309, y, z]), [0.7, 0, 0], n1(i)));
  for (const [i, x] of [[0, 66], [1, 174]]) add('30', tu('x', 16.4, 12.8, x, x + 26, -105, 160, 'zinc', 26), [-0.05 + i * 0.1, -0.12, 0.05], n1(i));
  // Entretoises, joints d'huile, ressorts.
  cour(9, 88, 10).forEach(([y, z], i) => {
    dedans('27', tu('x', 10, 6.8, 133, 165, y, z, 'zinc', 18), [0.1, 0, 0], n1(i));
    dedans('38', S.torus(0.0088, 0.0016, 'rubber', { axis: 'x', pos: [0.168, y * k, z * k] }), [0.14, 0, 0], n1(i));
  });
  cour(18, 118, 0).forEach(([y, z], i) => dedans('39', gr([memo('ressort12', () => S.spring(0.0095, 0.0022, 0.118, 9, 'bleuRoi', { axis: 'x', perTurn: 10, radial: 5 }))], [146, y, z]), [0.02, 0, 0], n1(i)));
  cour(3, 88, 30).forEach(([y, z], i) => { add('26', tu('x', 12.5, 6.9, 0, 27, y, z, 'zinc', 20), [-0.56, 0, 0], n1(i)); add('44', vis(0.5, 8, '-x', [0, y, z]), [-0.7, 0, 0], n1(i)); });
  cour(6, 88, 0).forEach(([y, z], i) => dedans('43', vis(0.5, 6.5, '-x', [60, y, z]), [-0.26, 0, 0], n1(i)));
  cour(3, 106, 90).forEach(([y, z], i) => add('45', vis(0.75, 1.5, '-x', [20, y, z]), [-0.62, 0, 0], n1(i)));
  cour(9, 139, 5).forEach(([y, z], i) => { add('42', vis(0.5, 2.25, '-x', [29, y, z]), [-0.42, 0, 0], n1(i)); add('41', vis(0.5, 2, 'x', [305, y, z]), [0.56, 0, 0], n1(i)); dedans('47', visCHC(0.5, 4, 'x', [283, Math.sin((i * 40 + 25) * rad) * 126, Math.cos((i * 40 + 25) * rad) * 126]), [0.32, 0, 0], n1(i)); });
  dedans('46', tu('x', 63, 57.6, 263, 266.5, 0, 0, 'steel', 44), [0.34, 0.16, 0]);
  [['31', 0.0585, 292, 0.46], ['32', 0.0995, 214, 0.18], ['33', 0.117, 283, 0.36]].forEach(([r, a, u, e]) => dedans(r, S.torus(a, 0.002, 'rubber', { axis: 'x', pos: [u * k, 0, 0] }), [e, 0.2, 0]));
  [['34', 118, 109, 236, 245, 'rubber'], ['35', 100, 94, 216, 224, 'rubber'], ['36', 118, 114, 250, 259, 'cream'], ['37', 100, 96, 205, 209.5, 'cream']].forEach(([r, a, b, c, d, m], i) => dedans(r, tu('x', a, b, c, d, 0, 0, m, 48), [0.24 + i * 0.03, 0.26, 0]));
  return { view: { dir: [1.1, 0.6, 0.8], section: { axis: 'z', pos: 0.5 } } };
};

// ------------------------------------------------------------------ mandrin Boyles H (UM-070-142AA)
export const mandrin = (api, { enPlace = false } = {}) => {
  const X0 = 413;
  const add = (ref, o, [a, b, c], op) => api.part(ref, gr([o], [X0, Y, 0], [0, 180, 0]), [-a, b, -c], op);
  const dedans = (...a) => { if (!enPlace) add(...a); };
  const n1 = (i) => ({ noLabel: i > 0 });
  add('19', to('x', [[72, 30], [104, 26], [130, 34], [134, 38], [150, 38], [154, 42], [154, 63], [151, 66], [128, 66], [112, 54], [76, 54]], 0, 0, R, 72), [-0.34, 0, 0]);
  add('20', souder(to('x', [[49, 12], [118, 12], [119, 14], [119, 26], [96, 28], [72, 28], [70, 68], [52, 68], [52, 28], [49, 26]], 0, 0, R, 60)), [-0.5, 0, 0]);
  add('13', to('x', [[153, 67], [153, 189], [140, 191], [140, 200], [153, 202], [153, 218], [150, 220], [100, 220], [100, 200], [56, 200], [56, 318], [49, 318], [49, 160], [70, 150], [102, 150], [102, 92], [136, 88], [142, 67]], 0, 0, R, 72), [0, 0, 0]);
  add('12', to('x', [[72, 46], [88, 40], [112, 46], [134, 52], [134, 64], [106, 68], [101, 72], [101, 142], [76, 142], [70, 66]], 0, 0, 'steel', 60), [-0.2, 0, 0]);
  add('22', to('x', [[153.5, 231], [153.5, 316], [150, 318], [120, 318], [120, 262], [108, 262], [108, 246], [120, 231]], 0, 0, R, 72), [0.26, 0, 0]);
  dedans('21', to('x', [[92, 210], [107, 210], [107, 258], [119, 258], [119, 282], [92, 282]], 0, 0, 'steel', 56), [0.36, 0, 0]);
  add('42', souder(to('x', [[59, 312], [124, 312], [124, 319], [153, 319], [153, 332], [150, 334], [59, 334]], 0, 0, 'redDark', 64)), [0.46, 0, 0]);
  add('23', to('x', [[57, 290], [88, 290], [88, 312], [100, 312], [100, 318], [57, 318]], 0, 0, 'gunmetal', 56), [0.4, 0, 0]);
  add('24', to('x', [[57, 206], [90, 206], [97, 214], [97, 240], [90, 244], [70, 244], [70, 288], [57, 288]], 0, 0, 'gunmetal', 56), [0.3, 0, 0]);
  add('3', gr([mors(35.5)], [74, 0, 0]), [-0.1, 0, 0]);
  if (!enPlace) {
    const pose = (ref, o, x, z) => api.part(ref, gr([o], [x, 1080, z], [0, 0, 90]), [0, 0.08, 0]);
    [['2', 28], ['4', 45.5], ['5', 27.4]].forEach(([r, a], i) => pose(r, mors(a, 62, 84), 50 + i * 200, 420));
    [['6', 27.6], ['9', 28.6], ['8', 35.8], ['7', 45.2]].forEach(([r, a], i) => pose(r, r === '6' ? bague(a, 62, 34) : memo(`paire${a}`, () => [bague(a, 62, 34), gr([bague(a + 2.6, 60, 44, 'gunmetal')], [46, 0, 0])]), 20 + i * 155, 610));
  }
  add('1', gr([memo('graisseurM', () => [cy('y', 11, 147, 153.6, 122, 0, 'black', 20), gr([zerk('y', [0, 0, 0], 1.1)], [122, 150, 0])])], [180, 0, 0], [-64, 0, 0]), [0.3, 0, 0]);
  add('11', marquer(coude(8, 'y', [246, 152, 0], 180), 'MANDRIN', 8), [0.26, 0.14, 0]);
  // Clés, entretoises, ressorts, joints.
  cour(3, 53.5, 90).forEach(([y, z], i) => add('17', bx(214, 337, y - 6, y + 6, z - 6, z + 6, 'steel', 1), [0.62, 0, 0], n1(i)));
  dedans('15', S.torus(0.0525, 0.0016, 'steel', { axis: 'x', pos: [0.206, 0, 0] }), [0.55, 0.14, 0]);
  cour(9, 86, 10).forEach(([y, z], i) => { dedans('16', tu('x', 10, 6.8, 143, 176, y, z, 'zinc', 18), [0.1, 0, 0], n1(i)); dedans('30', S.torus(0.0088, 0.0016, 'rubber', { axis: 'x', pos: [0.18, y * k, z * k] }), [0.14, 0, 0], n1(i)); });
  cour(18, 121, 0).forEach(([y, z], i) => add('33', gr([memo(enPlace ? 'ressortML' : 'ressortM', () => S.spring(0.0098, 0.0024, enPlace ? 0.03 : 0.136, enPlace ? 2.4 : 10, 'green', { axis: 'x', perTurn: 10, radial: 5 }))], [enPlace ? 192 : 138, y, z]), [0.02, 0, 0], n1(i)));
  cour(3, 86, 30).forEach(([y, z], i) => { add('14', tu('x', 12.5, 6.9, -6, 12, y, z, 'zinc', 20), [-0.58, 0, 0], n1(i)); add('39', vis(0.5, 8, '-x', [-6, y, z]), [-0.72, 0, 0], n1(i)); });
  cour(6, 86, 0).forEach(([y, z], i) => dedans('38', vis(0.5, 6.5, '-x', [66, y, z]), [-0.26, 0, 0], n1(i)));
  cour(3, 104, 90).forEach(([y, z], i) => add('40', vis(0.75, 1.5, '-x', [12, y, z]), [-0.62, 0, 0], n1(i)));
  cour(9, 143, 5).forEach(([y, z], i) => add('36', vis(0.5, 2.25, '-x', [38, y, z]), [-0.42, 0, 0], n1(i)));
  cour(8, 108, 22).forEach(([y, z], i) => { add('43', rond(0.5, 'x', [334, y, z]), [0.52, 0, 0], n1(i)); add('35', vis(0.5, 1.5, 'x', [336, y, z]), [0.58, 0, 0], n1(i)); });
  cour(10, 134, 12).forEach(([y, z], i) => { dedans('37', vis(0.5, 4.5, '-x', [222, y, z]), [0.18, 0, 0], n1(i)); dedans('41', ecr(0.5, 'x', [334, y, z]), [0.54, 0, 0], n1(i)); });
  cour(4, 112, 45).forEach(([y, z], i) => dedans('34', cy('x', 3.2, 232, 256, y, z, 'zinc', 10), [0.22, 0.05, 0], n1(i)));
  dedans('18', tu('x', 91, 80, 283, 288, 0, 0, 'cream', 50), [0.42, 0.18, 0]);
  dedans('25', S.bearing(0.091, 0.071, 0.024, 'steel', { axis: 'x', pos: [0.27, 0, 0] }), [0.34, 0, 0]);
  dedans('32', tu('x', 78, 70.6, 283.5, 286.5, 0, 0, 'steel', 44), [0.44, 0.24, 0]);
  [['26', 119.6, 111, 262, 270, 'rubber'], ['27', 107.6, 101, 236, 244, 'rubber'], ['28', 119.6, 115, 274, 281, 'cream'], ['29', 107.6, 103, 226, 232, 'cream'], ['31', 109, 98, 221, 226, 'rubber']].forEach(([r, a, b, c, d, m], i) => dedans(r, tu('x', a, b, c, d, 0, 0, m, 48), [0.28 + i * 0.03, 0.28, 0]));
  return { view: { dir: [1.1, 0.6, 0.8], section: { axis: 'z', pos: 0.5 } } };
};

// ------------------------------------------------------------------ émerillon d'eau (page 1.16), axe X, bout fileté à x = X0
export const emerillon = (api, { enPlace = false } = {}) => {
  const [X0, y] = enPlace ? [340, Y] : [0, 45];
  const B = 'bleuRoi', T = (p, mat, seg = 40, z = 0) => to('x', p, y, z, mat, seg, X0);
  api.part('5', souder(T([[17, 0], [20.5, 0], [22.5, 3], [22.5, 92], [14, 92], [14, 74], [17, 70], ...Array.from({ length: 22 }, (_, i) => [i % 2 ? 17 : 15.6, 66 - i * 3])], 'steel', 36)), [-0.22, 0, 0]);
  api.part('6', T([[23, 67], [31, 67], [33, 69], [33, 78], [36, 82], [41, 82], [42.5, 84], [42.5, 137], [41, 139], [35.5, 139], [35.5, 118], [31.2, 118], [31.2, 87], [23, 87]], B, 52), [-0.1, 0, 0]);
  api.part('1', S.bearing(0.031, 0.015, 0.0238, 'steel', { axis: 'x', pos: [(X0 + 100) * k, y * k, 0] }), [0, 0, 0]);
  api.part('3', T([[15, 113], [31, 113], [31, 124], [27, 126], [27, 148], [18, 150], [16, 164], [13, 168], [9, 168], [9, 158], [14, 156], [14, 130], [15, 128]], 'zinc', 40), [0.12, 0, 0]);
  api.part('4', souder(T([[8.5, 132], [13.8, 132], [13.8, 146], [8.5, 146]], 'zinc', 30), T([[8.5, 146.2], [13.6, 146.2], [13.6, 160], [8.5, 160]], 'gunmetal', 30)), [0.08, 0.1, 0]);
  api.part('8', souder(S.torus(0.0285, 0.0018, 'rubber', { axis: 'x', pos: [(X0 + 150) * k, y * k, 0] }), S.torus(0.0155, 0.0016, 'rubber', { axis: 'x', pos: [(X0 + 92) * k, y * k, 0] }), T([[8, 60], [13.6, 60], [13.6, 108], [18, 110], [18, 116], [14, 118], [8, 118]], 'steel', 30)), [0.02, 0.16, 0]);
  const etq = (r, a, b) => { const g = new THREE.CylinderGeometry(r * k, r * k, (b - a) * k, 24, 1, true, 0.5, 1.5); g.rotateZ(Math.PI / 2); const m = S.box(0.01, 0.01, 0.01, 'white').clone(); m.geometry = g; m.position.set((X0 + (a + b) / 2) * k, y * k, 0); return m; };
  // Chapeau sous terre : ogive, méplats, entrée filetée dans l'axe.
  api.part('7', souder(T([[29, 120], [35, 120], ...S.thread(35.2, 121, 139, { pitch: 2, maxTurns: 9 }), [35.2, 142], [35, 143], [35, 205], [33.5, 218], [29, 229], [22, 236], [19.5, 237.5], [16.5, 237.5], ...Array.from({ length: 14 }, (_, i) => [i % 2 ? 16.5 : 15.2, 234 - i * 2.4]), [15, 198], [22, 194], [22, 160], [29, 155]], B, 56), etq(35.3, 152, 196)), [0.26, 0, 0]);
  if (!enPlace) {
    // Chapeau à œil UM-106-100A (version de surface) à côté.
    const z = 130;
    api.part('2', souder(T([[29, 40], [35, 40], ...S.thread(35.2, 41, 58, { pitch: 2, maxTurns: 9 }), [35.2, 60], [35, 62], [35, 128], [12, 148], [0, 148], [0, 120], [19, 116], [19, 60], [29, 58]], B, 52, z), gr([tXY([[118, -32], [170, -33], ...arc(175, 0, 34, -84, 84, 14), [170, 33], [118, 32]], -12.5, 12.5, B, [[175, 0, 16]])], [X0, y, z], [90, 0, 0]), gr([etq(35.3, 66, 104)], [0, 0, z])), [0, 0, 0.12]);
  }
  return { view: { dir: [0.75, 0.6, 1.1], section: { axis: 'z', pos: 0.5 } } };
};

// ------------------------------------------------------------------ tête UM-012-100UG
export const tete = (api, { enPlace = false, sansRaccords = false } = {}) => {
  const n1 = (i) => ({ noLabel: i > 0 });
  // Caisson : faces avant/arrière alésées, côtés, fond, plaquette, poignée, pattes et bossages d'axes.
  const face = rr(-486, 183, 1056, 1424, 4);
  api.part('36', souder(
    tYZ(face, -195, -176, R, [[0, Y, 118], [ZP, YP, 62]]), tYZ(face, 0, 18, R, [[0, Y, 118], [ZP, YP, 62]]),
    bx(-176, 0, 1056, 1424, 165, 183, R, 1), bx(-176, 0, 1056, 1424, -486, -468, R, 1), bx(-176, 0, 1056, 1070, -468, 165, R, 1),
    S.tube([[-170, 1396, 183], [-170, 1396, 214], [-160, 1404, 226], [-24, 1404, 226], [-14, 1396, 214], [-14, 1396, 183]].map((p) => p.map((v) => v * k)), 0.0085, R, { seg: 60, radial: 12, tension: 0.2 }),
    [-282, -205].map((z) => [tu('x', 22, 17, -184, 25.5, 1036, z, R, 30), cord([[-182, 1056, z + 20], [24, 1056, z + 20]], 7)]),
    tXZ([[-172, 183], [-172, 258], [-118, 258], [-118, 226], ...arc(-106, 226, 10, 180, 360, 8), [-94, 258], [-26, 258], [-26, 226], ...arc(-14, 226, 10, 180, 360, 8), [-2, 258], [36, 258], [36, 183]].map(([a, b]) => [a, b]), 1084, 1104, R), bx(-150, 20, 1104, 1128, 183, 194, R, 2),
    [0, 1].map((i) => bx(-120, -58, 1205, 1237, 183, 184.4, i ? 'black' : 'white', 0.5)), [-113, -92, -78].map((x) => bx(x, x + 12, 1224, 1229, 184.3, 184.9, 'white', 0)), bx(-116, -62, 1209, 1220, 184.3, 184.9, 'white', 0)), [0, 0, 0]);
  api.part('4', souder(tXZ(rr(-206, 26, -492, 189, 4), 1424, 1433.5, R), tu('y', 21, 15, 1433, 1466, -90, 53, R, 26), tu('y', 11, 7, 1433, 1444, -105, -455, R, 18),
    logoUM(0, 0, 1).map((P) => gr([tXZ(P.map(([a, b]) => [a * 96, -b * 96]), 1433.6, 1434.6, 'redDark')], [-60, 0, -210], [0, 90, 0])),
    [[-24, -172, 112, 72], [-150, -196, 156, 40]].map(([x, z, w, d]) => [bx(x - d / 2, x + d / 2, 1433.5, 1434.3, 0.5 * (z + 172 + 0) - 50, 0.5 * (z + 172) - 50 + w, 'white', 0), bx(x - d / 2 + d * 0.62, x + d / 2 - 2, 1434.2, 1434.8, 0.5 * (z + 172) - 47, 0.5 * (z + 172) - 53 + w, 'safety', 0), [0, 1, 2].map((i) => bx(x - d / 2 + d * (0.1 + i * 0.17), x - d / 2 + d * (0.17 + i * 0.17), 1434.2, 1434.8, 0.5 * (z + 172) - 40, 0.5 * (z + 172) - 66 + w, 'black', 0))])), [0, 0.22, 0]);
  const vCouv = [[-190, -478], [-190, -260], [-190, -45], [-190, 172], [10, -478], [10, -260], [10, -45], [10, 172], [-90, -478], [-90, 172]];
  vCouv.forEach(([x, z], i) => { api.part('26', rond(0.375, 'y', [x, 1433.5, z]), [0, 0.3, 0], n1(i)); api.part('25', vis(0.375, 1, 'y', [x, 1435, z]), [0, 0.36, 0], n1(i)); });
  etiquette(api.part('5', memo('bouchon1', () => [cy('y', 17, 0, 12, 0, 0, 'castIron', 28), bx(-11, 11, 12, 30, -11, 11, 'castIron', 2)]).translateX(-0.09).translateY(1.466).translateZ(0.053), [0, 0.3, 0]), 'bouchon', 'tete-bouchons');
  etiquette(api.part('5', gr([memo('bouchon1', () => null)], [-130, 1092, 183], [90, 0, 0]), [0, 0, 0.14], { noLabel: true }), 'bouchon', 'tete-bouchons');
  for (const x of [-108, -70]) etiquette(api.part('12', gr([memo('bouchon38', () => [cy('y', 9, 0, 5, 0, 0, 'zinc', 6), cy('y', 6, 5, 6, 0, 0, 'blackOxide', 6)])], [x, 1188, 183], [90, 0, 0]), [0, 0, 0.14], { noLabel: x > -100 }), 'niveau', 'tete-niveau');

  // Broche, roulements, joints, couvercles.
  const T = (p, mat, seg = 52) => to('x', p, Y, 0, mat, seg);
  api.part('37', souder(T([[49.5, -346], [56, -346], ...S.thread(57, -344, -262, { pitch: 4, maxTurns: 20 }), [60, -258], [62, -256], [62, -200], [66, -198], [66, 40], [62, 42], [62, 84], ...S.thread(60, 86, 168, { pitch: 5, maxTurns: 16 }), [58, 170], [49.5, 170]], 'steel')), [-0.5, 0, 0]);
  for (const a of [90, 270]) api.part('38', gr([bx(-140, -36, -7, 7, 60, 72, 'steel', 2)], [0, Y, 0], [a, 0, 0]), [-0.5, a < 180 ? 0.1 : -0.1, 0], { noLabel: a > 180 });
  const maill = (x, zc, yc, n, r) => [0, 1, 2].map((j) => S.gear(r * 0.9 * k, r * 1.06 * k, n, 0.0095, 'blackOxide', { axis: 'x', hole: 0.04, pos: [(x + j * 32) * k, yc * k, zc * k] }));
  api.part('39', souder(maill(-122, 0, Y, 26, 104), tu('x', 82, 66.3, -140, -36, Y, 0, 'blackOxide', 44)), [-0.32, 0, 0]);
  api.part('59', souder(maill(-122, ZP, YP, 13, 52), cy('x', 43, -140, -36, YP, ZP, 'blackOxide', 36), cy('x', 27, -190, -140, YP, ZP, 'steel', 30), cy('x', 27, -36, 40, YP, ZP, 'steel', 30), tu('x', 22, 16, 40, 44, YP, ZP, 'steel', 20)), [-0.32, 0, -0.1]);
  api.part('60', bx(-214, -188, YP + 10, YP + 15, ZP - 2.4, ZP + 2.4, 'steel', 0.5), [-0.4, 0.06, -0.1]);
  // Chaîne triple : trois brins autour des deux pignons.
  const D = Math.hypot(ZP, YP - Y), th = Math.atan2(YP - Y, ZP);
  for (let j = 0; j < 3; j++) {
    const lien = [], R1 = 101, R2 = 51, al = Math.acos((R1 - R2) / D), pas = 25.4;
    const pt = [];
    const aj = (cx, cyy, r, a0, a1) => { const n = Math.max(2, Math.round(Math.abs(a1 - a0) * r / 6)); for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; pt.push(new THREE.Vector2(cx + r * Math.cos(a), cyy + r * Math.sin(a))); } };
    aj(0, 0, R1, th + al, th + 2 * Math.PI - al); aj(ZP, YP - Y, R2, th - al, th + al);
    pt.push(pt[0].clone());
    let s = 0, cible = 0; const pos = [];
    for (let i = 1; i < pt.length; i++) { const l = pt[i].distanceTo(pt[i - 1]); while (cible <= s + l) { pos.push(pt[i - 1].clone().lerp(pt[i], (cible - s) / (l || 1))); cible += pas; } s += l; }
    const xj = -122 + j * 32;
    for (let i = 0; i < pos.length; i++) {
      const a = pos[i], b = pos[(i + 1) % pos.length], m = a.clone().add(b).multiplyScalar(0.5), L = Math.min(a.distanceTo(b), 26), an = Math.atan2(b.y - a.y, b.x - a.x);
      const e = i % 2 ? 8 : 11;
      for (const sx of [-1, 1]) lien.push(gr([gr([tXY(oblong(0, 0, L + 20, 21), -1.4, 1.4, 'gunmetal')], [0, 0, 0], [0, 0, (-an * 180) / Math.PI])], [xj + sx * e, Y + m.y, m.x], [0, 90, 0]));
      lien.push(cy('x', 7.5, xj - 8, xj + 8, Y + a.y, a.x, 'steel', 10));
    }
    api.part('6', souder(lien), [-0.32, 0.18, -0.05 * j], n1(j));
  }
  const roul = (x0, x1) => { const m = (x0 + x1) / 2, w = x1 - x0; const b = cour(16, 92).map(([y, z]) => S.at(S.ball(0.0125, 'steel'), [m * k, (Y + y) * k, z * k])); return souder(tu('x', 117.5, 101, m - w / 2, m + w / 2, Y, 0, 'zinc', 52), tu('x', 83, 66.4, m - w / 2, m + w / 2, Y, 0, 'zinc', 48), b); };
  api.part('40', roul(2, 46), [0.12, 0, 0]);
  api.part('41', roul(-202, -162), [-0.7, 0, 0]);
  api.part('13', souder(T([[86, -238], [128, -234], [132, -222], [136, -216], [180, -214], [181, -212], [181, -198], [180, -196], [117.6, -196], [117.6, -214], [86, -214]], R, 72), logoDebord()), [-0.86, 0, 0]);
  const b10 = cour(10, 162, 0, Y, 0);
  b10.forEach(([y, z], i) => { api.part('24', rond(0.5, '-x', [-214, y, z]), [-0.94, 0, 0], n1(i)); api.part('23', vis(0.5, 1.75, '-x', [-216.5, y, z]), [-1.0, 0, 0], n1(i)); });
  api.part('44', T([[118, 18.5], [180, 18.5], [182, 20], [182, 46], [180, 48], [118, 48]], R, 72), [0.2, 0, 0]);
  api.part('45', T([[86, 46], [117, 46], [117, 48.5], [182, 48.5], [183, 50], [183, 74], [180, 77], [86, 77]], R, 72), [0.34, 0, 0]);
  cour(10, 164, 18, Y, 0).forEach(([y, z], i) => { api.part('24', rond(0.5, 'x', [77, y, z]), [0.44, 0, 0], { noLabel: true }); api.part('29', visCHC(0.5, 4, 'x', [79.5, y, z]), [0.5, 0, 0], n1(i)); });
  for (const [i, x] of [[0, 54], [1, 68]]) api.part('43', tu('x', 85.8, 68, x - 5, x + 5, Y, 0, 'rubber', 46), [0.28 + i * 0.04, 0.14, 0], n1(i));
  api.part('42', tu('x', 67.6, 62.2, 46, 78, Y, 0, 'steel', 44), [0.54, 0, 0]);
  api.part('46', tu('x', 74, 62.2, 79, 90, Y, 0, 'zinc', 44), [0.6, 0, 0]);
  for (const [i, x] of [[0, -220], [1, -230]]) api.part('49', tu('x', 85.8, 68, x - 4, x + 4, Y, 0, 'rubber', 46), [-0.92 - i * 0.03, 0.14, 0], n1(i));
  api.part('48', tu('x', 67.6, 62.2, -240, -204, Y, 0, 'steel', 44), [-1.06, 0, 0]);
  api.part('50', tu('x', 86, 60.5, -249, -242, Y, 0, R, 48), [-1.14, 0, 0]);
  api.part('51', souder(T([[58, -291], [84, -291], [88, -287], [88, -253], [84, -249.5], [58, -249.5]], R, 56)), [-1.22, 0, 0]);
  cour(9, 74, 10, Y, 0).forEach(([y, z], i) => api.part('22', gr([memo('ss75', () => [cy('y', 9.4, -30, 0, 0, 0, 'blackOxide', 16), cy('y', 5, 0, 0.8, 0, 0, 'rubber', 6)])], [-290.5, y, z], [0, 0, 90]), [-1.3, 0, 0], n1(i)));
  api.part('52', T([[58, -325], [78, -325], [79, -323], [79, -304], [77, -302], [58, -302]], R, 52), [-1.36, 0, 0]);
  api.part('55', T([[49.8, -354], [78, -354], [79, -352], [79, -333], [77, -331], [49.8, -331]], R, 52), [-1.6, 0, 0]);
  cour(6, 68, 0, Y, 0).forEach(([y, z], i) => api.part('21', visCHC(0.3125, 1.5, '-x', [i % 2 ? -325 : -354, y, z]), [i % 2 ? -1.42 : -1.7, 0, 0], n1(i)));
  api.part('53', tu('x', 49.4, 29.5, -346, -306, Y, 0, 'steel', 40), [-1.48, 0, 0]);
  api.part('54', tu('x', 57.6, 49.8, -330, -300, Y, 0, 'zinc', 44), [-1.54, 0, 0]);
  for (let i = 0; i < 3; i++) api.part('14', gr([bx(97, 210, -7, 7, 110, 122, 'steel', 1)], [0, Y, 0], [i * 120 + 90, 0, 0]), [0.72, 0, 0], n1(i));
  api.part('47', api.sub('P052', { enPlace: true }), [0.85, 0, 0]);
  api.part('1', S.torus(0.0168, 0.0018, 'rubber', { axis: 'x', pos: [-0.197, 1.395, -0.15] }), [-0.2, 0.1, 0]);
  api.part('16', souder(cy('x', 21, -206, -196, 1395, -150, R, 6), cy('x', 5, -208, -206, 1395, -150, 'blackOxide', 6)), [-0.26, 0.1, 0]);

  // Transmission Funk 4 vitesses, levier, joint, accouplement, moteur.
  api.part('2', souder(
    tYZ([[-452, 1125], [-430, 1105], [-268, 1105], [-246, 1125], [-246, 1424], [-452, 1424]], 20, 236, R),
    tYZ(rr(-449, -248, 1150, 1444, 5), 236, 372, R), tXY([[60, 1424], [96, 1490], [214, 1490], [236, 1470], [236, 1424]], -430, -268, R),
    to('x', [[0, 18], [96, 18], [96, 22], [0, 22]], YP, ZP, R, 44), tXY([[-20, 1424], [24, 1424], [24, 1500], [58, 1500], [58, 1424]].map(([a, b]) => [a + 88, b]), -246, -200, R), bx(94, 130, 1428, 1470, -240, -198, R, 3),
    cy('y', 12.5, 1440, 1682, 112, -219, R, 24), S.at(S.ball(0.0275, R), [0.112, 1.705, -0.219]),
    tu('y', 15, 6, 1444, 1450, 304, ZP, 'zinc', 20), cy('y', 13, 1490, 1500, 170, -390, 'zinc', 6),
    bx(20, 236, 1086, 1106, -440, -260, R, 2), cord([[236.5, 1152, -450], [236.5, 1422, -450]], 7), cord([[236.5, 1152, -246], [236.5, 1422, -246]], 7),
    [[1138, -438], [1138, -260], [1408, -438], [1408, -260]].map(([y, z]) => vis(0.625, 1.75, 'x', [236, y, z]))), [0.35, 0.12, -0.1]);
  api.part('57', S.bearing(0.055, 0.0275, 0.026, 'cream', { axis: 'x', pos: [-0.163, YP * k, ZP * k] }), [-0.44, 0, -0.1]);
  api.part('57', S.bearing(0.055, 0.0275, 0.026, 'cream', { axis: 'x', pos: [-0.013, YP * k, ZP * k] }), [0.06, 0, -0.1], { noLabel: true });
  api.part('61', tu('x', 40, 27.4, 1, 9, YP, ZP, 'rubber', 36), [0.12, 0, -0.1]);
  api.part('62', tu('x', 61, 40.2, 0.5, 17.5, YP, ZP, 'bleuRoi', 44), [0.2, 0, -0.1]);
  api.part('3', tu('x', 24, 17, 345, 405, 1290, ZP, 'steel', 30), [0.6, 0.12, -0.1]);
  api.part('15', tu('x', 19, 16.2, 398, 400, 1290, ZP, 'gunmetal', 26), [0.7, 0.12, -0.1]);
  moteurA6(api);
  // Pompe de graissage, son couvercle, refroidisseur, filtre.
  api.part('56', souder(to('x', [[14, -214], [40, -214], [44, -206], [92, -206], [95, -203], [95, -196], [60, -196], [60, -178], [14, -178]], YP, ZP, R, 56)), [-0.3, 0, -0.1]);
  cour(6, 80, 30, YP, ZP).forEach(([y, z], i) => { api.part('26', rond(0.375, '-x', [-206, y, z]), [-0.4, 0, -0.1], { noLabel: true }); api.part('25', vis(0.375, 1, '-x', [-207.6, y, z]), [-0.46, 0, -0.1], { noLabel: true }); });
  api.part('58', souder(tYZ(rr(ZP - 42, ZP + 42, YP - 42, YP + 42, 12), -226, -214, 'blackCast'), tYZ(rr(ZP - 32, ZP + 32, YP - 44, YP + 44, 18), -276, -226, 'blackCast'), tYZ(rr(ZP - 34, ZP + 34, YP - 46, YP + 46, 14), -296, -276, 'blackCast'), [-1, 1].map((s) => cy('z', 15, ZP + s * 30, ZP + s * 38, -250, YP, 'blackCast', 22))), [-0.56, 0, -0.1]);
  // Refroidisseur : tube blanc et têtes, supports vissés à la face.
  [[-462, 1386], [-410, 1386], [-462, 1108], [-410, 1108]].forEach(([z, y], i) => { api.part('30', rond(0.25, '-x', [-277, y, z]), [-0.36, 0, -0.2], n1(i)); api.part('31', vis(0.25, 0.75, '-x', [-278.2, y, z]), [-0.4, 0, -0.2], n1(i)); });
  api.add(souder(cy('y', 28, 1132, 1366, -237, -436, 'white', 34), [[1098, 1132], [1366, 1400]].map(([a, b]) => [bx(-277, -199, a + 4, b - 4, -471, -401, 'white', 3), cy('y', 24, a, b, -237, -436, 'white', 30)]), bx(-199, -195, 1086, 1414, -466, -406, 'white', 1), cy('y', 12, 1400, 1404, -237, -436, 'zinc', 20)));
  api.part('7', souder(tXZ([[-195, -272], [-195, -150], [-262, -150], ...arc(-262, -211, 61, 90, 270, 14).map(([a, b]) => [a, b]), [-195, -272]].slice(0, -1), 1406, 1412, R), to('y', [[0, 1405], [30, 1405], [38, 1396], [38, 1372], [0, 1372]], -256, -211, 'castAlu', 32), [-1, 1].map((s) => cy('z', 13, -211 + s * 30, -211 + s * 48, -256, 1386, 'castAlu', 22))), [-0.3, 0.12, 0.05]);
  api.part('8', souder(to('y', [[0, 1291], [30, 1291], [37, 1296], [38.5, 1302], [38.5, 1362], [40, 1366], [40, 1371], [0, 1371]], -256, -211, 'white', 40)), [-0.3, -0.04, 0.05]);
  [[-236, -184], [-236, -238]].forEach(([x, z], i) => { api.part('30', rond(0.25, 'y', [x, 1412, z]), [-0.3, 0.2, 0.05], { noLabel: true }); api.part('31', vis(0.25, 0.75, 'y', [x, 1413, z]), [-0.3, 0.24, 0.05], { noLabel: true }); });
  // Vis 5/16 des couvercles et du bossage (six), rondelles.
  cour(6, 30, 0, 1395, -150).slice(0, 2).concat([[1150, -478], [1210, -478], [1330, -478], [1390, -478]]).forEach(([y, z], i) => { const f = i < 2 ? -196 : -195; api.part('27', rond(0.3125, '-x', [f, y, z]), [-0.2, 0, 0], n1(i)); api.part('28', vis(0.3125, 1, '-x', [f - 1.4, y, z]), [-0.26, 0, 0], n1(i)); });
  // Bagues trempées des bossages, axe et sa goupille (posés par la table une fois la tête montée).
  let b = 0;
  for (const z of [-282, -205]) for (const x of [-184, 13]) api.part('11', tu('x', 17, 13, x - 1, x + 13, 1036, z, 'zinc', 26), [x < 0 ? -0.1 : 0.1, -0.08, 0], n1(b++));
  if (!enPlace) {
    api.part('9', souder(cy('x', 12.6, -262, 88, 1036, -205, 'steel', 28), to('x', [[0, 0], [12.6, 0], [8, 14], [0, 14]].map(([r, x]) => [r, -262 - x]), 1036, -205, 'steel', 24), bx(70, 90, 988, 1040, -222, -190, 'steel', 2)), [0.4, -0.08, 0]);
    api.part('10', beta(1, '-y', [-250, 1036, -205], 0), [-0.1, -0.12, 0]);
  }
  if (!sansRaccords) api.part('63', api.sub('P049', { seul: true }), [-0.2, 0.55, 0]);
  return { view: { dir: [-1.1, 0.65, 0.5] } };
};
/** Vis de purge et bossages du couvercle avant. */
const logoDebord = () => [[110, 60], [230, 60], [350, 60]].map(([a]) => cy('x', 6, -219, -215, Y + Math.sin(a * rad) * 148, Math.cos(a * rad) * 148, 'blackOxide', 12));

/** Moteur Rexroth A6VM à axe brisé, brides et coudes laiton (page 2.2, détail B). */
function moteurA6(api) {
  const M = 'blackCast', yc = 1290, z = ZP, n1 = (i) => ({ noLabel: i > 0 });
  const an = 17;
  const tq = (o) => gr([o], [560, yc + 18, z], [0, 0, an]);
  const corps = souder(
    tYZ(rr(z - 103, z + 103, yc - 103, yc + 103, 22), 372, 394, M, []), to('x', [[0, 394], [88, 394], [92, 402], [88, 410], [90, 470], [94, 540], [92, 575], [0, 575]], yc, z, M, 44),
    tXY([[410, yc + 84], [560, yc + 96], [590, yc + 88], [590, yc + 20], [410, yc + 20]], z - 60, z + 60, M), tXY([[410, yc - 90], [540, yc - 98], [610, yc - 40], [410, yc]], z - 62, z + 62, M),
    tq([to('x', [[0, -30], [96, -30], [98, 0], [96, 60], [0, 60]], 0, 0, M, 40), bx(40, 150, -72, 72, -100, 100, M, 10), bx(60, 158, -112, 112, -46, 46, M, 8), bx(70, 150, 92, 140, -36, 36, M, 5), bx(96, 154, -146, -96, -34, 34, M, 5), cy('y', 13, 140, 148, 110, 0, 'castIron', 6),
      [[-24, -22], [24, -22], [-24, 22], [24, 22]].map(([a, b]) => vis(0.4375, 1.25, 'x', [158, b * 2.6, a])), [-1, 1].map((s) => [bx(78, 142, -34, 34, s * 100, s * 108, 'castAlu', 2)])]),
    cy('y', 17, yc + 92, yc + 104, 494, z, 'zinc', 6), cy('y', 12, yc + 104, yc + 118, 494, z, 'zinc', 20), cy('x', 18, 392, 393, yc, z, M, 12));
  api.part('17', corps, [0.75, 0.12, -0.1]);
  // Coude droit du drain (dessin 2.1).
  [[-84, -84], [-84, 84], [84, -84], [84, 84]].forEach(([a, b], i) => {
    for (const x of [396, 372 - 9]) api.part('32', rond(0.75, 'x', [x, yc + a, z + b]), [0.86, 0.12, -0.1], { noLabel: i > 0 || x < 380 });
    api.part('33', vis(0.75, 2, 'x', [399, yc + a, z + b]), [0.95, 0.12, -0.1], n1(i));
  });
  const pt = new THREE.Vector3(110, 0, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), an * rad).add(new THREE.Vector3(560, yc + 18, z));
  let v = 0;
  for (const s of [-1, 1]) {
    const Pz = z + s * 108, q = (o) => gr([o], [pt.x, pt.y, Pz], [0, 0, an]);
    api.part('20', gr([S.torus(0.019, 0.0018, 'rubber', { axis: 'z' })], [pt.x, pt.y, Pz + s * 0.5]), [0.75, 0.12, -0.1 + s * 0.12], { noLabel: s > 0 });
    api.part('35', q(souder(to('z', [[0, 0], [27, 0], [27, s * 9], [18, s * 11], [0, s * 11]], 0, 0, 'brass', 30), S.tube([[0, 0, s * 8], [0, 0, s * 26], [6, 0, s * 44], [22, 0, s * 54], [44, 0, s * 56], [60, 0, s * 56]].map((p) => p.map((a) => a * k)), 0.0165, 'brass', { seg: 40, radial: 18 }), cy('x', 24, 54, 72, 0, s * 56, 'brass', 6), to('x', [[0, 72], [18, 72], ...S.thread(20.5, 74, 92, { pitch: 2, maxTurns: 8 }), [16, 97], [0, 97]], 0, s * 56, 'brass', 26))), [0.75, 0.12, -0.1 + s * 0.3], { noLabel: s > 0 });
    for (const d of [-1, 1]) api.part('34', q(gr([memo(`demi${s}`, () => tXY([...arc(0, 0, 19, 12, 168, 12), ...arc(-29, 20, 13, 220, 60, 8), ...arc(29, 20, 13, 120, -40, 8)], s * 9.5, s * 26, 'gunmetal'))], [0, 0, 0], [0, 0, d > 0 ? 0 : 180])), [0.75, 0.12 + d * 0.06, -0.1 + s * 0.2], { noLabel: v > 0 });
    [[-29, 20], [29, 20], [-29, -20], [29, -20]].forEach(([a, c]) => {
      api.part('19', q(frein(0.4375, s > 0 ? 'z' : '-z', [a, c, s * 26])), [0.75, 0.12, -0.1 + s * 0.26], { noLabel: v > 0 });
      api.part('18', q(vis(0.4375, 1.5, s > 0 ? 'z' : '-z', [a, c, s * 29])), [0.75, 0.12, -0.1 + s * 0.34], { noLabel: v++ > 0 });
    });
  }
  // Cinq vis 7/16 restantes (13 à la liste) : plaque de fond du moteur ; quatre freins.
  [[-60, -78], [-60, 78], [60, -78], [60, 78], [0, 88]].forEach(([a, b], i) => {
    if (i < 4) api.part('19', tq(frein(0.4375, 'x', [150, a, b])), [0.95, 0.12, -0.1], { noLabel: true });
    api.part('18', tq(vis(0.4375, 1.5, 'x', [i < 4 ? 153 : 150, a, b])), [1.0, 0.12, -0.1], { noLabel: true });
  });
}
/** Bouts des coudes du moteur, en mm : là où l'écrou des boyaux ROT_A / ROT_B prend sur le mâle (après le six-pans). */
export const boutsMoteur = () => {
  const a = 17 * rad, x = 110 + 74;
  return [-1, 1].map((s) => ({ p: [560 + x * Math.cos(a), 1290 + 18 + x * Math.sin(a), ZP + s * 164], d: [Math.cos(a), Math.sin(a), 0] }));
};

// ------------------------------------------------------------------ raccords et boyaux de la tête (page 2.3)
const blanc = new THREE.MeshPhysicalMaterial({ color: 0xcfd2d5, metalness: 0, roughness: 0.5, clearcoat: 0.45, clearcoatRoughness: 0.35 }); blanc.name = 'stmBoyauBlanc';
const BLANC = withFinish(blanc, 'paintSatin');
/** Embout serti court des boyaux de graissage (75 à 600 mm) : écrou tournant sur le mâle, douille laiton. t : tiret du JIC ; r : rayon du boyau (mm). */
const embout = (q, t, r) => {
  const D = (t / 16) * po + 7, g = memo(`emb${t}_${r}`, () => [cy('y', D * 0.72, 0, D * 0.6, 0, 0, 'brass', 6), to('y', [[0, D * 0.58], [D * 0.56, D * 0.58], [D * 0.56, D * 0.72], [r * 1.24, D * 0.78], [r * 1.24, D * 1.12], [r * 1.14, D * 1.16], [r * 1.14, D * 1.24], [r * 1.24, D * 1.28], [r * 1.24, D * 1.6], [r * 1.14, D * 1.66], [0, D * 1.66]], 0, 0, 'brass', 16)]);
  const d = new THREE.Vector3(...q.d).normalize(), p = new THREE.Vector3(...q.p);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); g.position.copy(p).multiplyScalar(k);
  return { g, p: p.clone().addScaledVector(d, D * 1.25), d };
};
/** Rôle de chaque boyau (page 2.3, notes de la liste) : circuit, nom, départ, arrivée. */
const GRAISSAGE = {
  17: ['event', 'H08C : transmission → reniflard (« FOR BREATHER »)', 'Reniflard A-1199-R-4048 (rallonge 5000-6-6)', 'Transmission : 2501-6-8 au pied du levier'],
  18: ['lubrification-retour', 'H10C : transmission ↔ boîte (milieu)', 'Transmission : té 6602-06-06-06', 'Boîte : té 6600-8-8-8'],
  19: ['lubrification-retour', "H11C : transmission → té de la ligne d'aspiration arrière", 'Transmission : 2501LL-8-8', 'Boîte : té 6600-8-8-8'],
  20: ['lubrification-retour', 'H15C-UG : aspiration avant, carter → vanne 3 voies', 'Vanne 3 voies UM-10B-TR#6 : 6500-06-06', 'Boîte : bas du carter avant'],
  21: ['lubrification-retour', 'H16C-UG : aspiration arrière, té → vanne 3 voies', 'Vanne 3 voies UM-10B-TR#6 : 6500-06-06', 'Boîte : 2501-6-8 du bas'],
  22: ['lubrification', 'H17C-UG : filtre → refroidisseur (bas)', 'Filtre : sortie (2501-6-6)', 'Refroidisseur : bas (2501-6-8)'],
  23: ['lubrification', 'H18C-UG : refroidisseur (haut) → régulateur', 'Régulateur NDV-10-N : té 6600-06-06-06', 'Refroidisseur : haut (2501-6-8)'],
  24: ['lubrification', 'H20C-UG : pompe de graissage → filtre (« PRESSION IN/FILTER »)', 'Filtre : entrée (2501-6-6)', 'Pompe de graissage UM-012-139 : 6801-6-8'],
  25: ['lubrification', 'H21C-UG : régulateur → transmission', 'Transmission : 6500-06-06', 'Régulateur NDV-10-N : té 6600-06-06-06'],
  26: ['lubrification-retour', 'H22C-UG : transmission ↔ boîte (haut)', 'Boîte : té 6600-8-8-8', 'Boîte : 2501-8-8'],
  27: ['event', 'H23C-UG : transmission → couvercle (« TRANSMISSION/COVER »)', 'Transmission : té 6602-06-06-06', 'Couvercle de la tête : 2404-6-4'],
  28: ['lubrification', 'H24C-UG : régulateur → roulement inférieur', 'Régulateur NDV-10-N : té 6600-06-06-06', 'Roulement inférieur : 2404-6-4'],
  29: ['lubrification', 'H25C-UG : régulateur → roulement supérieur', 'Régulateur NDV-10-N : té 6600-06-06-06', 'Roulement supérieur : 2501-6-6'],
};
export const raccords = (api, { seul = false } = {}) => {
  if (!seul) api.add(api.sub('P048', { sansRaccords: true, enPlace: false }));
  const E = 0.16, L = 'brass';
  const p = (ref, o, ex = [0, 0, 0], i = 0) => { api.part(ref, o, ex, { noLabel: i > 0 }); return o.userData.ports?.[0]; };
  // Boyau : embout vissé à chaque bout, gaine dans l'axe des embouts, tracé par les points donnés (mm).
  const h = (ref, A, B, via, ex, r = 8.5, t = 6) => {
    const a = embout(A, t, r), b = embout(B, t, r), av = (q) => q.p.clone().addScaledVector(q.d, r * 2.2);
    const m = gaine([a.p, ...(via === null ? [] : [av(a), ...via.map((v) => new THREE.Vector3(...v)), av(b)]), b.p].map((v) => v.clone().multiplyScalar(k)), r * k, BLANC, { radial: 10, pas: 1.6 });
    const [id, nom, de, vers] = GRAISSAGE[ref]; Object.assign(m.userData, { circuit: id, circuitLabel: nom, circuitFrom: de, circuitTo: vers });
    api.part(ref, gr([m, a.g, b.g]), ex);
  };
  const libre = (q, d) => ({ p: q, d });
  // Rangée laiton au-dessus de la transmission (x = 118, y = 1514) : coude, té, té, coude.
  const X = 118, Yh = 1514;
  api.part('8', gr([cy('y', 9, -24, -10, 0, 0, L, 6), te(6, [0, 0, 0], [180, 90, 0], L)], [X, Yh, -352]), [0, E, 0]);
  const t14 = te(6, [X, Yh, -402], [0, 90, 0], L); const p14 = prisesTe(t14, 6)[2];
  api.part('14', t14, [0, E * 1.4, 0]);
  const eBas = p('11', coudeVers(6, '-z', [X, Yh, -424], [0, -1, 0], L), [0, E * 1.4, -0.08]);
  const eReg = p('11', coudeVers(6, 'z', [X, Yh, -330], [-1, 0, 0], L), [0, E * 1.4, 0.04], 1);
  // Régulateur NDV-10-N et ses deux tés.
  const Xr = -105, Yr = 1486;
  api.part('30', souder(bx(Xr - 14, Xr + 14, Yr - 14, Yr + 14, -276, -204, 'black', 2), cy('y', 9, Yr + 14, Yr + 22, Xr, -240, L, 6), to('y', [[0, 0], [11, 0], [12, 3], [12, 26], [10, 29], [0, 29]], Xr, -240, L, 22, Yr + 22), [-1, 1].map((s) => cy('z', 9, s < 0 ? -288 : -204, s < 0 ? -276 : -192, Xr, Yr, 'zinc', 6)), cy('y', 6, 1434, Yr - 14, Xr, -240, 'zinc', 12)), [0, E, 0]);
  const ta = te(6, [Xr, Yr, -306], [90, 0, 0], L), tb = te(6, [Xr, Yr, -174], [-90, 0, 0], L), pa = prisesTe(ta, 6), pb = prisesTe(tb, 6);
  api.part('12', ta, [0, E * 1.3, -0.05]);
  api.part('12', tb, [0, E * 1.3, 0.05], { noLabel: true });
  // Reniflard, sa rallonge et son boyau de 24 po.
  api.part('16', souder(cy('z', 12, -596, -582, -20, 1456, 'zinc', 6), to('z', [[0, -628], [9, -628], [12, -622], [12, -598], [9, -596], [0, -596]], -20, 1456, 'zinc', 22), cy('z', 9.5, -626, -600, -20, 1456, 'castAlu', 20)), [0, E * 0.6, -0.2]);
  api.part('9', souder(cy('z', 13, -582, -556, -20, 1456, 'zinc', 6), cy('z', 10, -556, -548, -20, 1456, 'zinc', 18)), [0, E * 0.6, -0.12]);
  p('1', jic(6, 'z', [-20, 1456, -548]), [0, E * 0.6, -0.06]);
  const e08 = p('5', coudeVers(6, 'z', [112, 1456, -198], [-1, 0, 0]), [0, 0.06, 0]); // au pied du levier de la transmission
  h('17', libre([-20, 1456, -538], [0, 0, 1]), e08, [[-19, 1456, -400], [-15, 1456, -300], [4, 1456, -225], [36, 1456, -189]], [0, E * 0.6, 0]);
  // Côté −Z : sortie de la transmission, té de ½, coude du caisson.
  api.part('7', souder(cy('z', 13, -466, -449, 300, 1240, 'zinc', 6), S.tube([[300, 1240, -462], [300, 1240, -488], [294, 1240, -502], [276, 1240, -506], [262, 1240, -506]].map((q) => q.map((v) => v * k)), 0.0095, 'zinc', { seg: 24, radial: 14 }), cy('x', 13, 250, 264, 1240, -506, 'zinc', 6)), [0, 0, -0.14]);
  const t13 = te(8, [144, 1240, -506], undefined, 'zinc'), p13 = prisesTe(t13, 8);
  api.part('13', t13, [0, 0, -0.14]);
  const e6 = p('6', coudeVers(8, '-z', [-86, 1240, -486], [1, 0, 0]), [0, 0, -0.14]);
  h('19', libre([250, 1240, -506], [-1, 0, 0]), p13[0], null, [0, 0, -0.2], 10.5, 8);
  h('26', p13[1], e6, [[30, 1234, -507]], [0, 0, -0.2], 10.5, 8);
  h('18', eBas, p13[2], [[X + 2, 1438, -457], [130, 1380, -484], [142, 1322, -504]], [0, E, -0.1]);
  // Té de la transmission → couvercle du caisson.
  p('1', jic(6, 'y', [-86, 1434, -381]), [0, 0.06, 0], 1);
  h('27', p14, libre([-86, 1444, -381], [0, 1, 0]), [[X - 14, 1590, -401], [50, 1612, -397], [-30, 1585, -390], [-74, 1530, -384]], [0, E * 1.6, 0]);
  h('25', eReg, pa[0], [[-10, 1502, -310]], [0, E * 1.2, 0]);
  // Vers les paliers.
  const e3 = p('3', coudeVers(6, 'x', [80, 1396, -30], [0, 0.9, 0.3]), [0.1, 0, 0]);
  if (seul) api.add(capuchon(6, e3)); // la page 2.3 ne donne pas de boyau à ce coude
  const e25 = p('4', coudeVers(6, 'y', [38, 1417, -30], [-0.3, 0, -0.95]), [0, 0.06, 0]);
  h('29', pb[0], e25, [[-22, 1482, -166], [12, 1462, -126]], [0, E, 0.04]);
  const j1 = gr([jic(6, 'y')], [-222, Y + 126, -34], [0, 0, 38]); api.part('1', j1, [-0.06, 0.04, 0], { noLabel: true });
  h('28', pb[1], prise(j1, [0, 10, 0], [0, 1, 0]), [[-196, 1480, -158], [-248, 1462, -118], [-272, 1432, -64]], [-0.05, E, 0.04]);
  // Refroidisseur, filtre, pompe.
  const eH = p('5', coudeVers(6, '-x', [-277, 1383, -436], [0, 1, 0]), [-0.14, 0, 0], 1);
  h('23', pa[1], eH, [[-190, 1490, -314], [-250, 1500, -352], [-288, 1480, -408]], [-0.08, E, -0.04]);
  const eB = p('5', coudeVers(6, '-x', [-277, 1115, -436], [0, 0.25, 1]), [-0.14, 0, 0], 1);
  const f1 = p('4', coudeVers(6, '-z', [-256, 1386, -259], [-0.8, -0.6, 0]), [-0.06, 0.05, -0.04], 1);
  h('22', f1, eB, [[-322, 1322, -281], [-335, 1258, -291], [-326, 1190, -312], [-304, 1149, -346]], [-0.2, 0, 0]);
  const f2 = p('4', coudeVers(6, 'z', [-256, 1386, -163], [0, -1, 0]), [-0.06, 0.05, 0.05], 1);
  const eP = p('15', coudeVers(6, 'z', [-250, YP, ZP + 38], [0, -1, 0]), [-0.1, 0, 0.04]);
  h('24', f2, eP, [[-256, 1270, -147], [-257, 1206, -151], [-256, 1156, -180], [-256, 1139, -221], [-254, 1156, -262], [-251, 1196, -290]], [-0.16, 0, 0.05]);
  // Robinet trois voies UM-10B, deux leviers en V.
  const V = [-372, 1287, -369];
  api.part('10', souder(cy('x', 13.5, -316, -296, YP, ZP - 6, 'zinc', 6), cy('x', 10, -328, -314, YP + 6, ZP - 10, 'zinc', 18)), [-0.1, 0, 0]);
  p('2', gr([jic(8, '-x')], [-328, YP + 10, ZP - 14]), [-0.16, 0, 0]);
  api.part('31', souder(bx(V[0] - 17, V[0] + 17, V[1] - 17, V[1] + 17, V[2] - 32, V[2] + 32, 'zinc', 3), [-1, 1].map((s) => cy('z', 12, V[2] + (s < 0 ? -46 : 32), V[2] + (s < 0 ? -32 : 46), V[0], V[1], 'zinc', 6)), cy('x', 12, V[0] + 17, V[0] + 28, V[1], V[2], 'zinc', 6), cy('y', 7, V[1] + 17, V[1] + 27, V[0], V[2], 'zinc', 14),
    [-1, 1].map((s) => [S.rod([V[0] * k, (V[1] + 24) * k, V[2] * k], [(V[0] - 44) * k, (V[1] + 34) * k, (V[2] + s * 66) * k], 0.0042, 'zinc', 10), S.at(S.ball(0.007, 'zinc'), [(V[0] - 45) * k, (V[1] + 34) * k, (V[2] + s * 68) * k])])), [-0.26, 0, 0]);
  const v1 = p('11', coudeVers(6, '-z', [V[0], V[1], V[2] - 46], [0.15, -1, 0], L), [-0.26, 0, -0.08], 1);
  const v2 = p('11', coudeVers(6, 'z', [V[0], V[1], V[2] + 46], [0.15, -1, 0], L), [-0.26, 0, 0.08], 1);
  const e16 = p('5', coudeVers(6, '-z', [-60, 1130, -486], [-1, 0.15, 0]), [0, 0, -0.1], 1);
  h('21', v1, e16, [[-362, 1190, -455], [-320, 1150, -500], [-230, 1130, -522], [-150, 1132, -516]], [-0.1, 0, -0.2]);
  h('20', v2, libre([-196, 1090, -350], [-1, 0, 0]), [[-364, 1190, -306], [-345, 1125, -322], [-300, 1092, -342]], [-0.26, 0, 0.05]);
  return { view: { dir: [-1.1, 0.7, -0.6] } };
};
