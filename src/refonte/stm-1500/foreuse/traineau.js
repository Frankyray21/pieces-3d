// Traîneau (page 1.1), support d'avance (feuille « parts list » FBRA-002-600BB), vérins (1.9), jambes et attelage (1.10),
// plateforme rotative (1.14), roue et moyeu (3.2.1). Repère commun de la foreuse : voir RELEVE.md.
import { S, THREE, k, po, tXY, tYZ, tXZ, bx, cy, tu, hX, hZ, hY, rr, arc, oblong, cord, cordR, ps, gr, mz, souder, memo, vis, frein, rond, ecr, ecrFrein, ecrEmbase, beta, chaine, maillon, zerk, jic, marquer, coude, coudeVers, boutCoude, hJic, to } from './outils.js';
import { etiquette } from '../pose-boyau.js';

const N = 'black'; // traîneau noir (photos des machines et page couverture)
export const PIV = [-482, 597]; // pivot avant du support (x, y)

// ------------------------------------------------------------------ traîneau
/** Un patin complet (côté +Z). */
function patin() {
  const o = [];
  const poche = [[-400, -205], [205, 405]];
  const long = [[-1135, 95], [-1135, 140], [2020, 140], [2020, 105], [1885, 12], [-1000, 12]];
  const trous = [...poche.map(([a, b]) => rr(a, b, 30, 122, 5)), [0, 73, 35], [-872, 73, 35], [-467, 73, 35], [1440, 73, 35], [1845, 73, 35]];
  // Âmes, dessus et semelle (caisson ouvert sur la semelle élargie vers l'extérieur).
  o.push(tXY(long, 355, 362, N, trous), tXY(long, 438, 445, N, trous));
  o.push(tXZ(rr(-1130, 2018, 355, 445, 3), 133, 140, N, [[965, 400, 0.1]]));
  o.push(bx(-1000, 1885, 0, 12, 355, 535, N, 3));
  // Relevés inclinés du nez et de l'arrière de la semelle.
  const incl = (x0, y0, x1, y1) => { const L = Math.hypot(x1 - x0, y1 - y0); return ps(S.box(L * k, 0.012, 0.18, N, { r: 0.002 }), [(x0 + x1) / 2, (y0 + y1) / 2 + 6, 445], [0, 0, (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI]); };
  o.push(incl(-1135, 92, -998, 0), incl(1883, 0, 2018, 100));
  // Nez élargi : dessus percé (œillet d'ancrage Ø 50) et gousset en bout.
  o.push(tXZ(rr(-1130, -888, 440, 535, 6), 133, 140, N, [[-955, 483, 25]]), tYZ(rr(440, 535, 12, 134, 2), -894, -886, N), bx(-1130, -1122, 90, 134, 440, 535, N));
  o.push(tXZ(rr(1890, 2020, 440, 535, 6), 128, 135, N, [[1955, 483, 25]]), tXY([[1890, 12], [1890, 130], [2016, 130], [2016, 104]], 527, 535, N));
  // Boîte d'ancrage centrale (x = 965).
  o.push(tXY(rr(890, 1040, 12, 140, 14), 445, 535, N, [rr(898, 1032, 20, 132, 10)]));
  o.push(tu('y', 34, 25, 133, 143, 965, 490, N, 24), tu('y', 34, 25, 139, 144, -955, 483, N, 24));
  // Douilles latérales sur cale.
  for (const x of [-872, -467, 1440, 1845]) {
    o.push(tu('z', 45, 35, 445, 533, x, 73, N, 28), tu('z', 34.5, 32, 446, 532.4, x, 73, 'steel', 24), bx(x - 22, x + 22, 12, 30, 450, 530, N), cordR('z', 45, [x, 73, 446], 7, N));
    o.push(cy('x', 9, x + 44, x + 47, 73, 505, 'blackOxide', 14));
  }
  // Pivot du vérin de bascule (x = 0) : plaque triangulaire extérieure, oreille intérieure, tube.
  o.push(tu('z', 45, 35, 445, 497, 0, 73, N, 28));
  o.push(tXY([[-88, 12], [-86, 40], ...arc(0, 168, 30, 160, 20, 10), [86, 40], [88, 12]], 487, 499, N, [[0, 168, 13], [0, 73, 45.5]]));
  o.push(tXY([[-48, 138], ...arc(0, 168, 30, 165, 15, 10), [48, 138]], 432, 444, N, [[0, 168, 13]]));
  o.push(cordR('z', 45.5, [0, 73, 499], 7, N));
  // Oreille de levage avant et œil arrière.
  o.push(tXY([[-1178, 100], [-1178, 195], ...arc(-1095, 195, 81, 180, 62, 14), [-880, 152], [-880, 134], [-1130, 134], [-1130, 100]], 390, 412, N, [[-1095, 195, 32]]));
  o.push(cord([[-1125, 141, 412], [-884, 141, 412]], 9, N));
  o.push(tXY([[1930, 25], ...arc(2075, 87, 62, -90, 90, 14), [1930, 150]], 398, 414, N, [[2075, 87, 32]]));
  // Lisse du treuil (trous de positions des crapauds).
  o.push(tXZ(rr(535, 2020, 358, 442, 3), 140, 157, N, [[640, 412, 8], [900, 412, 8], [1420, 412, 8], [1650, 412, 8]]));
  o.push(cord([[540, 142, 443], [2015, 142, 443]], 7, N));
  // Poteaux, contrefiches, demi-coussinets inférieurs.
  for (const s of [-1, 1]) {
    const x = s * 482;
    o.push(hY(x - 51, x + 51, 140, 532, 352, 428, 8, N), bx(x - 77, x + 77, 530, 536, 347, 433, N));
    o.push(tXY([...arc(x, 597, 45.2, 180, 360, 16), [x + 77, 597], [x + 77, 536], [x - 77, 536], [x - 77, 597]], 347, 433, N, []));
    o.push(cord([[x - 52, 142, 351], [x + 52, 142, 351], [x + 52, 142, 429], [x - 52, 142, 429]], 8, N, true));
    const c = tXY(s < 0 ? [[-430, 465], [-430, 395], [-180, 140], [-110, 140]] : [[430, 465], [430, 395], [180, 140], [110, 140]], 360, 420, N);
    o.push(c);
  }
  return o;
}
/** Bâti complet du traîneau (sans la boulonnerie de la liste). */
function batiTraineau() {
  const p = souder(patin());
  const o = [p, mz(p)];
  // Tubes de fourches traversants (page 1.1 : deux gros caissons entre les patins).
  for (const [a, b] of [[-408, -197], [197, 413]]) o.push(hZ(a, b, 22, 130, -356, 356, 8, N));
  // Traverse arrière, traverse avant haute, consoles des jambes.
  o.push(hZ(1800, 1895, 45, 140, -356, 356, 8, N));
  o.push(hZ(-506, -442, 440, 530, -352, 352, 7, N));
  o.push(cy('x', 7, -445, -438, 485, -30, 'blackOxide', 6), cy('x', 7, -445, -438, 485, 45, 'blackOxide', 6));
  for (const s of [-1, 1]) {
    // Oreilles avant (−550, 452).
    for (const z of [s * 205, s * 246]) o.push(tXY([[-505, 420], [-505, 488], ...arc(-550, 452, 30, 80, 250, 10)], z - 6, z + 6, N, [[-550, 452, 11]]));
    // Consoles arrière : tube court vers l'intérieur, gousset, chape de jambe (550, 452).
    o.push(s > 0 ? hZ(446, 508, 420, 520, 205, 352, 7, N) : hZ(446, 508, 420, 520, -352, -205, 7, N));
    o.push(tYZ([[s * 352, 420], [s * 215, 420], [s * 352, 230]], 470, 482, N));
    for (const z of [s * 222, s * 272]) o.push(tXY([[508, 418], [508, 492], ...arc(550, 452, 32, 75, -75, 10)], z - 6, z + 6, N, [[550, 452, 11]]));
    // Chaînettes de retenue (clavettes, goupilles), comme dessinées à la page 1.1.
    o.push(...chaine([540, 545, s * 436], [562, 560, s * 436], 6, { f: 4, L: 24 }), ...chaine([1232, 160, s * 438], [1330, 143, s * 445], 9, { f: 4, L: 24 }), ...chaine([1870, 160, s * 438], [1800, 143, s * 446], 9, { f: 4, L: 24 }));
  }
  return souder(o);
}
/** Valve de sélection mât / treuil (DF10-6B-12L), centrée en x, posée à y = 0, levier vers le haut. */
const df10 = () => memo('df10', () => [
  bx(-62, 62, 22, 72, -26, 26, 'castIron', 6), cy('x', 24, -84, 84, 47, 0, 'castIron', 24), cy('x', 15, -96, 96, 47, 0, 'zinc', 6),
  bx(-30, 30, 0, 26, -20, 20, 'castIron', 3), ...[-34, 34].map((x) => cy('y', 14, 70, 84, x, 0, 'castIron', 20)),
  cy('z', 13, -40, 40, -34, 47, 'castIron', 18), cy('z', 13, -40, 40, 34, 47, 'castIron', 18),
  // Rotule et levier de tiroir.
  cy('x', 11, -128, -90, 47, 0, 'blackOxide', 16), S.at(S.ball(0.013, 'blackOxide'), [-0.126, 0.052, 0]),
  S.rod([-0.126, 0.055, 0], [-0.138, 0.2, 0], 0.0055, 'zinc'), to('y', [[0, 0], [9, 0], [12, 20], [11, 72], [7, 84], [0, 86]], -140, 0, 'plastic', 18, 192),
]);

const FIX = [[-482, 1], [-482, -1], [482, 1], [482, -1]];
export const traineau = (api, { cales = false } = {}) => {
  api.add(batiTraineau());
  if (cales) for (const s of [-1, 1]) api.add(s > 0 ? hX(650, 1105, 157, 208, 362, 432, 6, N) : hX(650, 1105, 157, 208, -432, -362, 6, N));
  const [zx, dx] = [55, 0.12];
  FIX.forEach(([x, s], i) => {
    const z = s * 390;
    api.part('9', ps(memo('chapeau108', () => [tXY([...arc(0, 0, 45.2, 0, 180, 18), [-77, 0], [-77, 65], [77, 65], [77, 0]], -43, 43, N), tu('y', 11, 7, 64, 67, 0, 0, N, 16)]), [x, 597, z]), [0, dx, 0]);
    for (const e of [-zx, zx]) {
      api.part('8', frein(0.75, 'y', [x + e, 662, z]), [0, dx * 1.7, 0], { noLabel: i > 0 });
      api.part('4', vis(0.75, 3, 'y', [x + e, 666, z]), [0, dx * 2.4, 0], { noLabel: i > 0 });
    }
    etiquette(api.part('11', zerk('y', [x, 663, z]), [0, dx * 2.9, 0], { noLabel: i > 0 }), 'graisseur', 'E');
  });
  // Crapauds du treuil.
  let i = 0;
  for (const x of [1215, 1920]) for (const s of [-1, 1]) {
    const g = ps(memo('crapaud', () => tYZ([[318, 157], ...arc(372, 165, 56, 178, 90, 8), [398, 221], ...arc(400, 191, 30, 90, 0, 6), [432, 157], [404, 157], [398, 176], [352, 176], [346, 157]].map(([a, b]) => [a - 385, b - 157]), -17, 17, N)), [x, 157, s * 385], s < 0 ? [0, 180, 0] : null);
    api.part('7', g, [0, 0.1, 0]);
    api.part('10', rond(0.625, 'y', [x, 221, s * 392]), [0, 0.16, 0], { noLabel: i > 0 });
    api.part('3', vis(0.625, 2.75, 'y', [x, 224, s * 392]), [0, 0.22, 0], { noLabel: i > 0 });
    i++;
  }
  // Valves de sélection sur le caisson avant (page 1.1, détail A) : six raccords chacune, deux dessus et quatre de côté ; la valve
  // de gauche (26A du schéma, page 4.14) porte les deux robinets (27C, 27D) qui coupent la ligne vers celle de droite (26B).
  for (const s of [-1, 1]) {
    const X = -330, Y = 130, Z = s * 226;
    api.part('6', ps(df10(), [X, Y, Z]), [0, 0.12, 0]);
    for (const x of [-34, 34]) {
      const n = x > 0 ? 1 : 0, r = { noLabel: s < 0 || x > 0 };
      for (const c of [-1, 1]) api.part('1', marquer(jic(8, c > 0 ? 'z' : '-z', [X + x, Y + 47, Z + c * 40]), `DF${s}_${n}_${c}`, 8, false), [0, 0.12, c * 0.08], { noLabel: true });
      const haut = jic(8, 'y', [X + x, Y + 84, Z]);
      api.part('1', s < 0 ? marquer(haut, x < 0 ? 'DF-1_P' : 'DF-1_Q', 8, false) : haut, [0, 0.2, 0], r);
      if (s < 0) continue;
      api.part('2', ps(memo('6505', () => [cy('y', 13.5, 0, 14, 0, 0, 'zinc', 6), cy('y', 10, 14, 24, 0, 0, 'zinc', 20), cy('y', 13.5, 24, 38, 0, 0, 'zinc', 6)]), [X + x, Y + 100, Z]), [0, 0.28, 0], r);
      const v = ps(memo('bkh', () => [bx(-20, 20, 0, 44, -17, 17, 'zinc', 3), cy('y', 15, -8, 52, 0, 0, 'zinc', 6), cy('z', 8, 17, 24, 0, 22, 'steel', 16), S.rod([0, 0.022, 0.026], [0, 0.104, 0.052], 0.0055, 'zinc'), S.at(S.ball(0.0085, 'zinc'), [0, 0.107, 0.053])]), [X + x, Y + 146, Z]);
      v.userData.prise = { nom: x < 0 ? 'DF1_P' : 'DF1_Q', p: [0, 0.052, 0], d: [0, 1, 0], femelle: true };
      api.part('5', v, [0, 0.36, 0], r);
    }
  }
  return { view: { dir: [-0.9, 0.75, 1.1] } };
};

// ------------------------------------------------------------------ support d'avance
export const support = (api, { sansChaine = false } = {}) => {
  const R = 'red';
  const quatre = [];
  for (const s of [1, -1]) {
    const z0 = 225, z1 = 352, Z = (a) => s * a;
    api.part('10', souder(tYZ(rr(Z(z0), Z(z1), 620, 697, 9), -590, 600, R, [rr(Z(z0) + s * 6.35, Z(z1) - s * 6.35, 626.4, 690.6, 6)])), [0, 0.05, s * 0.12]);
    api.part('13', bx(-590, 600, 697, 712.9, Z(227), Z(265), R, 2), [0, 0.22, s * 0.12]);
    for (const [a, b] of [[-590, -349], [359, 600]]) {
      api.part('8', bx(a, b, 697, 722.4, Z(277), Z(352), R, 2), [0, 0.18, s * 0.18]);
      // Bloc de serrage (acier à clé 4½ × 1½) et ses cinq vis noires.
      api.part('11', souder(bx(a, b, 722.6, 760.7, Z(240), Z(352), R, 4), [0, 1, 2, 3, 4].map((i) => [rond(0.625, 'y', [a + 21 + i * 50, 760.7, Z(312)], 'blackOxide'), vis(0.625, 2.5, 'y', [a + 21 + i * 50, 763, Z(312)])])), [0, 0.32, s * 0.18]);
    }
    // Quatre potences à chape (x = −328 et +330).
    for (const x of [-328, 330]) {
      const L = Z(352);
      api.part('4', bx(x - 32, x + 32, 622, 634.7, L, Z(499), R, 1.5), [0, -0.06, s * 0.3]);
      for (const d of [-1, 1]) {
        api.part('5', souder(tYZ([[L, 634.7], [Z(490), 634.7], [Z(490), 645], [L, 696]], x + d * 44 - 6.3, x + d * 44 + 6.3, R), cord([[x + d * 40, 636, L + s * 4], [x + d * 40, 690, L + s * 4]], 7)), [d * 0.08, 0.04, s * 0.36], { noLabel: d < 0 });
        api.part('2', tXY([...arc(x, 575, 31.7, 180, 360, 12), [x + 31.7, 621.5], [x - 31.7, 621.5]], Z(465) + d * 20 - 6.3, Z(465) + d * 20 + 6.3, R, [[x, 575, 13]]), [0, -0.14, s * 0.3 + d * 0.05], { noLabel: d < 0 });
      }
      api.part('6', tXZ(rr(x - 38, x + 38, L, Z(482), 4), 634.7, 641, R), [0, 0.12, s * 0.34]);
      quatre.push([x, s]);
    }
  }
  for (const x of [-482, 482]) api.part('7', souder(tu('z', 44.5, 36.8, -424, 424, x, 597, R, 40), cordR('z', 45, [x, 597, 353], 8), cordR('z', 45, [x, 597, -353], 8)), [0, -0.1, 0]);
  // Cornières transversales, sous les longerons.
  for (const [x, d] of [[-588, 1], [-360, -1], [372, 1], [598, -1]]) api.part('9', tXY([[x, 556.5], [x + d * 12.7, 556.5], [x + d * 12.7, 607.3], [x + d * 63.5, 607.3], [x + d * 63.5, 620], [x, 620]], -349, 349, R), [0, -0.2, 0]);
  // Plaque centrale 23 × 13 × ¾ à fenêtre, trous 11/16.
  api.part('3', tXZ(rr(-165, 165, -292, 292, 18), 600.9, 619.9, R, [rr(-72, 80, -165, 165, 22), ...[-108, 118].flatMap((x) => [-215, -63, 63, 215].map((z) => [x, z, 8]))]), [0, -0.3, 0]);
  api.part('14', tXZ(rr(-586, -370, -111, 111, 12), 620, 632.7, R, [[-560, -88, 9], [-560, 88, 9], [-396, -88, 9], [-396, 88, 9]]), [0, 0.1, 0]);
  for (const z of [-40, 40]) api.part('12', tXY([[-459, 632.7], [-459, 660], ...arc(-432, 683, 27, 200, -20, 10), [-405, 660], [-405, 632.7]], z - 9.5, z + 9.5, R, [[-432, 683, 12.9]]), [0, 0.2, 0]);
  // Vingt-quatre maillons 3/16 : cinq par bloc de serrage, un par potence.
  if (!sansChaine) for (const s of [1, -1]) for (const [x, d] of [[-592, -1], [602, 1]]) {
    const m = chaine([x + d * 4, 742, s * 338], [x + d * 5, 716, s * 350], 5, { f: 4.76, L: 33 });
    m.forEach((o, i) => api.part('1', o, [d * 0.1, 0, 0], { noLabel: i > 0 }));
  }
  if (!sansChaine) for (const [x, s] of quatre) api.part('1', gr([maillon(4.76, 33)], [x - 33, 588, s * 488], [0, 90, 20]), [-0.08, 0, 0], { noLabel: true });
  return { view: { dir: [-1.1, 0.85, 0.75] } };
};

// ------------------------------------------------------------------ vérins (page 1.9)
/** Cartouche CBCA-LHN. */
const cbca = () => memo('cbca', () => [cy('y', 13, 0, 14, 0, 0, 'zinc', 6), cy('y', 10, 14, 34, 0, 0, 'zinc', 20), cy('y', 7, 34, 44, 0, 0, 'zinc', 6), cy('y', 3.4, 44, 54, 0, 0, 'blackOxide', 12), S.torus ? S.at(S.torus(0.0105, 0.0016, 'rubber', { axis: 'y' }), [0, 0.001, 0]) : null]);
/** Bloc YEJ : corps alu percé, 76 × 90 × 38. */
const yej = () => memo('yej', () => [tXY(rr(-38, 38, -45, 45, 3), -19, 19, 'castAlu', [[-26, -36, 4.2], [26, 36, 4.2]]), cy('x', 12, 37.5, 38.5, 12, 0, 'blackOxide', 18), cy('x', 12, -38.5, -37.5, 12, 0, 'blackOxide', 18)]);
/** Nomme l'orifice d'un coude 8 orienté par coudeVers (voir marquer). */
const nomme8 = (o, nom) => { const q = boutCoude(8); o.userData.prise = { nom, p: [q[0] * k, q[1] * k, 0], d: [1, 0, 0] }; return o; };
/** Axe épaulé : tête épaisse, trou de goupille. */
const axe = (d, L, mat = 'zinc') => memo(`axe${d}_${L}`, () => S.lathe([[0, 0], [d / 2 - 2, 0], [d / 2, 2], [d / 2, L], [d * 0.8, L], [d * 0.8, L + 8], [d * 0.72, L + 10], [0, L + 10]].map(([r, y]) => [r * k, y * k]), mat, { seg: 28 }));

/**
 * Vérin de bascule HBU 3010, repère local : œil de base à l'origine, tige vers +X, longueur L entre axes.
 * Chaque pièce est enregistrée par api.part ; exp = facteur d'éclaté.
 */
function verinBascule(api, L, poseG, sortie = -1) {
  const bati = 300; // fond → tête du fût (course 254)
  const add = (ref, o, ex, op) => { const g = poseG(o); const e = new THREE.Vector3(...ex).applyQuaternion(g.quaternion); return api.part(ref, g, e.toArray(), op); };
  const corps = souder(
    to('x', [[0, 34], [44.5, 34], [47, 38], [47, 62], [44.5, 66], [44.5, bati - 4], [48, bati], [48, bati + 34], [46, bati + 38], [22, bati + 38], [22, bati + 36], [0, bati + 36]], 0, 0, 'black', 40),
    tu('z', 25, 13.2, -38, 38, 0, 0, 'black', 28), bx(14, 40, -20, 20, -30, 30, 'black', 4),
    cordR('x', 45, [66, 0, 0], 6, 'black'),
    to('y', [[0, 40], [19, 40], [19, 60], [12, 60], [12, 58], [0, 58]], 78, 0, 'black', 24), to('y', [[0, 40], [19, 40], [19, 60], [12, 60], [12, 58], [0, 58]], bati - 6, 0, 'black', 24),
    cy('x', 19, bati + 30, L - 26, 0, 0, 'chrome', 28), tu('z', 28, 13.2, -29, 29, L, 0, 'black', 28), bx(L - 42, L - 16, -15, 15, -20, 20, 'black', 4),
    tu('x', 23, 19.2, bati + 37, bati + 41, 0, 0, 'rubber', 24));
  // Graisseur de l'œil de tige : fourni avec le vérin (point A de la page 1.04) ; celui de l'œil de base est le repère 17 (point B).
  const gA = etiquette(zerk('y', [L, 27.5, 0]), 'graisseur', 'A');
  add('18', gr([corps, gA]), [0, 0, 0]);
  // Collier d'échappement : le U passe derrière le fût, la selle devant ; la potence rouge se serre sur la selle.
  const xc = 252;
  add('5', memo('bride', () => S.tube([...arc(0, 0, 49, 90, 270, 16).map(([z, y]) => [0, y * k, z * k])].flatMap((p, i, a) => (i === 0 ? [[0, p[1], 0.066], p] : i === a.length - 1 ? [p, [0, p[1], 0.066]] : [p])), 0.0047, 'zinc', { seg: 60, radial: 10 })).translateX(xc * k), [0, 0, -0.14]);
  add('4', gr([memo('selle', () => [tYZ([...arc(0, 0, 46, -70, 70, 12), [30, 58], [51.8, 58], [51.8, -58], [30, -58]], -15, 15, 'black')])], [xc, 0, 0]), [0, 0, 0.12]);
  // Bloc YEJ droit au-dessus de l'orifice de tige : il est porté par le raccord droit et le raccord tournant (page 1.9).
  const xo = bati - 6, B = [xo - 18, 143, 0], v0 = B[1] - 45;
  add('15', gr([memo('potence', () => [
    tXY([[-20, -64], [-7, -64], [-7, -44], ...arc(0, -44, 7, 180, 0, 6), [7, -64], [20, -64], [24, 66], [-20, 66]], 52, 58.5, 'red', [[0, 49, 5.6]]),
    tYZ([[52, 64], [58.5, 66], [25.8, 101], [19.3, 98.5]], -20, 24, 'red'),
    tXY([[-20, 97], [24, 97], [68, 108], [68, 190], [-24, 190], [-24, 104]], 19.3, 25.8, 'red', [oblong(-2, 107, 26, 9, 90), oblong(50, 179, 16, 9, 90)])])], [xc, 0, 0]), [0, 0, 0.2]);
  for (const y of [-49, 49]) add('3', ecrEmbase(0.375, 'z', [xc, y, 58.5]), [0, 0, 0.27], { noLabel: y < 0 });
  add('12', gr([yej()], B), [0, 0.22, 0]);
  [[-26, -36], [26, 36]].forEach(([a, b], i) => {
    add('16', vis(0.3125, 2.5, '-z', [B[0] + a, B[1] + b, B[2] - 19]), [0, 0.22, -0.12], { noLabel: i > 0 });
    add('6', rond(0.3125, 'z', [B[0] + a, B[1] + b, 25.9]), [0, 0.1, 0.27], { noLabel: i > 0 });
    add('9', ecrFrein(0.3125, 'z', [B[0] + a, B[1] + b, 27.4]), [0, 0.1, 0.33], { noLabel: i > 0 });
  });
  for (const a of [-17, 17]) add('13', gr([cbca()], [B[0] + a, B[1] + 45, B[2]]), [0, 0.34, 0], { noLabel: a > 0 });
  // Raccords : deux coudes aux bouts du bloc (boyaux de la valve de droite), un dessous vers le tube rigide de l'orifice de fond.
  add('8', nomme8(coudeVers(8, '-x', [B[0] - 38, B[1] + 12, B[2]], [0, 0, sortie]), 'INCL_A'), [-0.12, 0.22, 0]);
  add('8', nomme8(coudeVers(8, 'x', [B[0] + 38, B[1] + 12, B[2]], [0, 0, sortie]), 'INCL_B'), [0.12, 0.22, 0], { noLabel: true });
  add('8', coudeVers(8, '-y', [xo - 36, v0, 0], [-1, 0, 0]), [-0.04, 0.14, 0], { noLabel: true });
  add('7', jic(8, 'y', [xo, 58, 0]), [0, 0.06, 0]);
  add('10', gr([memo('6402', () => [cy('y', 13.5, 0, 14, 0, 0, 'zinc', 6), cy('y', 10, 14, 20, 0, 0, 'zinc', 18), cy('y', 13.5, 19.5, 28, 0, 0, 'zinc', 6)])], [xo, 70, 0]), [0, 0.13, 0]);
  add('14', coude(8, 'y', [78, 58, 0], 0), [0, 0.12, 0]);
  const yb = v0 - 21.7, yf = 58 + 21.7, xb = xo - 36 - 20, xf = 78 + 20;
  add('11', souder(S.tube([[xf, yf, 0], [xf + 16, yf, 0], [xf + 30, yf - 5, -5], [xf + 44, yf - 11, -9], [xb - 44, yb - 8, -9], [xb - 30, yb - 4, -5], [xb - 16, yb, 0], [xb, yb, 0]].map((p) => p.map((v) => v * k)), 0.0062, 'black', { seg: 60, radial: 12, tension: 0.4 }), cy('x', 12.5, xf, xf + 17, yf, 0, 'blackOxide', 6), cy('x', 12.5, xb - 17, xb, yb, 0, 'blackOxide', 6)), [0, 0.09, 0.05]);
  add('17', zerk('y', [27, 20, 0]), [-0.03, 0.08, 0]);
  add('1', gr([axe(25.4, 104)], [0, 0, -52], [90, 0, 0]), [0, 0, 0.2]);
  add('2', beta(1, 'z', [0, 0, -44], 60), [0, 0, -0.12]);
}
/** Vérin de relevage HBU 2536 (course 914) : œil de fond à l'origine, tige vers +X. */
function verinRelevage(api, L, poseG) {
  const F = 1012;
  const add = (ref, o, ex, op) => { const g = poseG(o); const e = new THREE.Vector3(...ex).applyQuaternion(g.quaternion); return api.part(ref, g, e.toArray(), op); };
  add('22', souder(
    to('x', [[0, 26], [38, 26], [40, 30], [40, 50], [38, 54], [38, F], [40, F + 4], [40, F + 30], [38, F + 34], [18, F + 34], [18, F + 30], [0, F + 30]], 0, 0, 'black', 36),
    tu('z', 24, 13.2, -30, 30, 0, 0, 'black', 28), bx(10, 30, -18, 18, -26, 26, 'black', 3), cordR('x', 38.5, [54, 0, 0], 6, 'black'),
    cy('x', 19, F + 28, L - 24, 0, 0, 'chrome', 28), tu('z', 24, 13.2, -26, 26, L, 0, 'black', 28), bx(L - 36, L - 14, -14, 14, -18, 18, 'black', 3),
    to('z', [[0, 34], [16, 34], [16, 48], [0, 48]], 74, 0, 'black', 20), to('z', [[0, 34], [16, 34], [16, 48], [0, 48]], F - 20, 0, 'black', 20)), [0, 0, 0]);
  // Bloc YEJ couché contre le fond, raccords.
  const B = [150, 0, 92];
  add('19', gr([yej()], B, [0, 0, 90]), [0, 0, 0.16]);
  for (const a of [-17, 17]) add('20', gr([cbca()], [B[0] + 45, B[1] + a, B[2]], [0, 0, -90]), [0.14, 0, 0.16], { noLabel: a > 0 });
  // Deux coudes vers la valve de droite (−Z), le troisième vers l'orifice de tige, le long du fût.
  add('28', nomme8(coudeVers(8, 'y', [B[0] - 12, 38, B[2]], [0, 0, -1]), 'RELEV_A'), [0, 0.12, 0.16]);
  add('28', nomme8(coudeVers(8, '-y', [B[0] - 12, -38, B[2]], [0, 0, -1]), 'RELEV_B'), [0, -0.12, 0.16], { noLabel: true });
  add('28', nomme8(coudeVers(8, 'z', [B[0] + 22, 0, B[2] + 19], [1, 0, 0]), 'RELEV_C'), [0, 0, 0.26], { noLabel: true });
  add('26', jic(8, 'z', [74, 0, 48]), [0, 0, 0.08]);
  add('27', gr([memo('6402z', () => [cy('z', 13.5, 0, 14, 0, 0, 'zinc', 6), cy('x', 9, 0, 34, 0, 8, 'zinc', 18)])], [74, 0, 66]), [0, 0, 0.12]);
  add('21', nomme8(coudeVers(8, 'z', [F - 20, 0, 48], [-1, 0, 0]), 'RELEV_T'), [0, 0, 0.12]);
  add('24', gr([axe(25.4, 118)], [0, 0, -59], [90, 0, 0]), [0, 0, 0.2]);
  add('23', gr([axe(25.3, 120)], [L, 0, -60], [90, 0, 0]), [0, 0, 0.2]);
  add('25', beta(1, 'z', [0, 0, -50], 70), [0, 0, -0.1]);
  add('25', beta(1, 'z', [L, 0, -50], 70), [0, 0, -0.1], { noLabel: true });
}
/** Vérins en place. qui : 'bascule' ou 'relevage' ; A, B = axes [x, y] en mm ; sortie : côté local (±z) des coudes du bloc. */
export const verins = (api, { qui, A, B, z = 0, retourne = false, sortie = -1 } = {}) => {
  const placer = (a, b, zz, tour = 0) => (o) => {
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const g = new THREE.Group(); g.add(o);
    g.position.set(a[0] * k, a[1] * k, zz * k);
    g.quaternion.setFromEuler(new THREE.Euler(tour, 0, ang, 'ZYX'));
    return g;
  };
  if (qui === 'bascule') verinBascule(api, Math.hypot(B[0] - A[0], B[1] - A[1]), placer(A, B, z, retourne ? Math.PI : 0), sortie);
  else if (qui === 'relevage') verinRelevage(api, Math.hypot(B[0] - A[0], B[1] - A[1]), placer(A, B, z));
  else {
    verinBascule(api, 545, placer([-260, 60], [285, 60], 260));
    verinRelevage(api, 1500, placer([-700, 60], [800, 60], -160));
  }
  return { view: { dir: [0.35, 0.8, 1.1] } };
};

// ------------------------------------------------------------------ jambes et attelage (page 1.10)
/** Jambe de longueur L entre axes (axe +X, tubes coulissants) ; œil du bas à l'origine. */
export function jambe(api, poseG, L = 1960) {
  const add = (ref, o, ex, op) => { const g = poseG(o); const e = new THREE.Vector3(...ex).applyQuaternion(g.quaternion); return api.part(ref, g, e.toArray(), op); };
  const oeilP = (x, s) => tXY([...arc(x, 0, 25, s > 0 ? -90 : 90, s > 0 ? 90 : 270, 10), [x - s * 62, 22], [x - s * 62, -22]], -8, 8, 'black', [[x, 0, 10.2]]);
  const bas = 900, c0 = 520, c1 = L - 380;
  const trous = [];
  for (let i = 0; i < 6; i++) trous.push(...S.roundHole(0, (130 + i * 62) * k, 0.0098, 0.0245, { through: true, steps: 5 }));
  add('4', souder(gr([S.slotted(0.0245, 0.0185, 0.058, bas * k, trous, 'black', { axis: 'y', seg: 28 })], [0, 0, 0], [0, 0, -90]), oeilP(0, -1), cy('x', 24, 56, 62, 0, 0, 'black', 24)), [-0.35, 0, 0]);
  add('3', souder(tu('x', 30.2, 25, c0, c1, 0, 0, 'black', 32), cordR('x', 30.2, [c1 - 3, 0, 0], 5, 'black')), [0, 0, 0]);
  add('5', souder(cy('x', 18, c1 - 120, L - 118, 0, 0, 'steel', 28), to('x', [...S.thread(18.2, c1 + 20, L - 130, { pitch: 5, maxTurns: 40 }), [0, L - 130], [0, c1 + 20]], 0, 0, 'steel', 24), to('x', [[0, L - 150], [27, L - 150], [27, L - 118], [30, L - 114], [30, L - 80], [24, L - 58], [0, L - 58]], 0, 0, 'black', 28), oeilP(L, 1), cy('y', 7, -40, 40, L - 98, 0, 'black', 14)), [0.35, 0, 0]);
  // Broches 01503 à anneau rouge et épingles.
  [[0, 0], [c0 + 34, 1], [L, 2]].forEach(([x, i]) => {
    add('1', gr([memo('broche', () => [cy('z', 9.5, -57, 48, 0, 0, 'zinc', 18), cy('z', 13, 48, 56, 0, 0, 'red', 18), S.tube(arc(0, 0, 19, -60, 240, 14).map(([a, b]) => [a * k, 0, (74 + b) * k]), 0.0045, 'red', { seg: 40, radial: 8 })])], [x, 0, 0], [0, 0, i * 25]), [0, 0, 0.16], { noLabel: i > 0 });
    add('2', beta(0.75, 'z', [x, 0, -46], 40), [0, 0, -0.12], { noLabel: i > 0 });
  });
}
/** Attelage amovible, sous la poutre : barre selon Z, oreilles de jambe à z = ±ze, y = axe des oreilles. */
export function attelage(api, poseG, { ze = 247 } = {}) {
  const add = (ref, o, ex, op) => api.part(ref, poseG(o), ex, op);
  const h = 48;
  add('7', souder(hZ(-32, 32, h, h + 25, -325, 325, 6, 'red'), [-1, 1].flatMap((s) => [-22, 22].map((d) => tXY([[-32, h], ...arc(0, 0, 28, 180, 360, 12), [32, h]], s * ze + d - 5, s * ze + d + 5, 'red', [[0, 0, 10.5]]))), [-1, 1].flatMap((s) => chaine([-30, h + 14, s * 322], [24, h + 14, s * 326], 11, { f: 4.8, L: 30 }))), [0, 0, 0]);
  for (const s of [-1, 1]) {
    add('8', gr([memo('griffe', () => tYZ([[-52, 0], [-52, 14], ...arc(-16, 14, 36, 180, 90, 6), [24, 50], [44, 34], [44, 0], [26, 0], [20, 22], [-26, 22], [-30, 0]], -20, 20, 'red'))], [0, h + 25, s * 288], s < 0 ? [0, 180, 0] : null), [0, 0.12, 0]);
    add('9', vis(0.75, 3, 'y', [0, h + 75, s * 288]), [0, 0.2, 0], { noLabel: s < 0 });
  }
}
export const jambes = (api, { qui, poseG } = {}) => {
  if (qui === 'jambe') jambe(api, poseG);
  else if (qui === 'attelage') attelage(api, poseG);
  else {
    // Page 1.10 : la jambe, les axes 01503 et l'attelage côte à côte.
    jambe(api, (o) => gr([o], [-980, 40, 180]));
    attelage(api, (o) => gr([o], [0, 40, -190], [0, 90, 0]));
    // UM-064-555D : épingles de l'attelage (2), rangées dans les oreilles.
    for (const s of [-1, 1]) api.part('6', gr([memo('epingle555', () => S.tube([[0, -52, 0], [0, 40, 0], [6, 54, 0], [22, 54, 0], [28, 40, 0], [28, -16, 0]].map((p) => p.map((v) => v * k)), 0.0048, 'zinc', { seg: 50, radial: 8 }))], [s * 247, 40, -190], [90, 0, 0]), [0, 0, 0.18]);
  }
  return { view: { dir: [0.5, 0.8, 1.1] } };
};

// ------------------------------------------------------------------ plateforme rotative (option, page 1.14)
export const plateforme = (api) => {
  const G = 'grey', RI = 235, R = 640;
  // Base : couronne, six pieds caissons inclinés, taquets.
  const base = [tXZ(arc(0, 0, R, 0, 354, 60), 186, 200, G, [[0, 0, RI + 40], ...Array.from({ length: 24 }, (_, i) => { const a = (i * 15 + 7) * Math.PI / 180; return [Math.cos(a) * (R - 22), Math.sin(a) * (R - 22), 10]; })])];
  base.push(tu('y', RI + 54, RI + 42, 120, 186, 0, 0, G, 48));
  for (let i = 0; i < 6; i++) {
    const a = i * 60 + 30, w = 105;
    base.push(gr([tYZ([[-w, 0], [w, 0], [w + 30, 100], [w + 30, 186], [-w - 30, 186], [-w - 30, 100]], 560, 700, G), bx(300, 566, 70, 186, -60, 60, G, 3), bx(690, 730, 186, 214, -70, 70, G, 3), tYZ([[-w - 20, 0], [w + 20, 0], [w + 20, 12], [-w - 20, 12]], 550, 712, G)], [0, 0, 0], [0, a, 0]));
  }
  api.part('11', souder(base), [0, -0.3, 0]);
  // Plateau supérieur : contour à épaulements, crémaillères de trous, Ø 470 au centre.
  const X = 772, Z = 733, pts = [];
  const quart = [[X, 110], [X - 46, 170], [X - 46, 300], [X - 130, 420], [X - 130, 500], [520, 560], [520, 610], [330, Z], [150, Z], [110, Z - 30]];
  for (const [sx, sz, inv] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 0], [1, -1, 1]]) pts.push(...(inv ? [...quart].reverse() : quart).map(([a, b]) => [a * sx, b * sz]));
  const trous = [[0, 0, RI]];
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) trous.push(oblong(-330 + i * 60, s * 612, 60, 24, 60));
  for (let i = 0; i < 4; i++) { const a = (45 + i * 90) * Math.PI / 180; trous.push([Math.cos(a) * 320, Math.sin(a) * 320, 11]); }
  const pla = souder(tXZ(pts, 201, 220, G, trous), [-1, 1].flatMap((s) => [bx(-380, 380, 220, 232, s * 575 - 8, s * 575 + 8, G), ...[-1, 1].map((x) => tu('y', 38, 24, 220, 260, x * 700, s * 200, G, 24))]));
  api.part('9', pla, [0, 0.12, 0]);
  // Pinces du traîneau (4), leurs vis à tête carrée (12) et rondelles (12).
  let n = 0;
  for (const x of [-500, 500]) for (const z of [-520, 520]) {
    api.part('7', gr([tXZ(rr(-85, 85, -50, 50, 6), 220, 252, G, [[-50, 0, 10], [0, 0, 10], [50, 0, 10]])], [x, 0, z]), [0, 0.3, 0]);
    for (const d of [-50, 0, 50]) {
      api.part('12', rond(0.75, 'y', [x + d, 252, z]), [0, 0.36, 0], { noLabel: n > 0 });
      api.part('6', gr([memo('tetecarree', () => [bx(-14, 14, 3, 17, -14, 14, 'blackOxide', 2), cy('y', 9.5, -48, 3, 0, 0, 'blackOxide', 16)])], [x + d, 252, z]), [0, 0.44, 0], { noLabel: n > 0 });
      n++;
    }
  }
  // Griffes centrales (4) et extérieures (8), boulons et écrous.
  let c = 0;
  for (let i = 0; i < 4; i++) {
    const g = (o) => gr([o], [0, 0, 0], [0, 45 + i * 90, 0]);
    api.part('8', g(bx(240, 350, 158, 184, -75, 75, G, 4)), [0, -0.14, 0]);
    for (const d of [-45, 45]) {
      api.part('3', g(vis(0.75, 3.5, 'y', [320, 220, d])), [0, 0.3, 0], { noLabel: c > 0 });
      api.part('4', g(frein(0.75, '-y', [320, 158, d])), [0, -0.2, 0], { noLabel: c > 0 });
      api.part('5', g(ecrFrein(0.75, '-y', [320, 153, d])), [0, -0.24, 0], { noLabel: c > 0 }); c++;
    }
    api.part('1', g(vis(0.75, 2, 'y', [420, 220, 0])), [0, 0.3, 0], { noLabel: i > 0 });
  }
  for (let i = 0; i < 8; i++) {
    const g = (o) => gr([o], [0, 0, 0], [0, i * 45 + 22.5, 0]);
    api.part('10', g(bx(610, 676, 158, 185, -55, 55, G, 4)), [0, -0.14, 0]);
    for (const d of [-34, 34]) {
      api.part('2', g(vis(0.75, 3, 'y', [655, 220, d])), [0, 0.3, 0], { noLabel: true });
      if (i < 4) {
        api.part('3', g(vis(0.75, 3.5, 'y', [500, 220, d * 2])), [0, 0.3, 0], { noLabel: true });
      }
      if (d > 0) { api.part('4', g(frein(0.75, '-y', [655, 158, d])), [0, -0.2, 0], { noLabel: true }); api.part('5', g(ecrFrein(0.75, '-y', [655, 153, d])), [0, -0.24, 0], { noLabel: true }); }
    }
    api.part('13', g(zerk('y', [560, 220, 0], 1.3)), [0, 0.2, 0], { noLabel: i > 0 });
  }
  // Pivots tubulaires rouges (2) : page 1.14, détail C.
  for (const s of [-1, 1]) api.part('14', souder(cy('z', 32, s > 0 ? 470 : -690, s > 0 ? 690 : -470, 0, 292, 'red', 30), tu('z', 46, 20, s > 0 ? 690 : -740, s > 0 ? 740 : -690, 0, 292, 'red', 30), tXY([[-80, 220], [-70, 250], ...arc(0, 292, 42, 170, 10, 8), [70, 250], [80, 220]], s * 560 - 8, s * 560 + 8, 'red', [[0, 292, 32.5]])), [0, 0, s * 0.3]);
  return { view: { dir: [0.9, 0.9, 1.1] } };
};

// ------------------------------------------------------------------ roue et moyeu (option, page 3.2.1)
/** Pneu 235/85 R16 : profil et pavés instanciés. */
export const roue = (api) => {
  const Y = 402;
  const R = 402, J = 203, L = 117;
  // Carcasse.
  const prof = [[J, -70], [J + 8, -88], [J + 50, -108], [300, -L], [355, -112], [380, -98], [388, -80], [388, 80], [380, 98], [355, 112], [300, L], [J + 50, 108], [J + 8, 88], [J, 70], [J + 12, 60], [360, 80], [370, 0], [360, -80], [J + 12, -60], [J, -70]];
  const blocs = [];
  const n = 46;
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const a = ((i + (s > 0 ? 0.5 : 0)) / n) * 360;
    const b = tXZ(s > 0 ? [[4, 6], [30, 20], [30, 54], [10, 46]] : [[4, -6], [30, -20], [30, -54], [10, -46]], 384, 402, 'pneu');
    const c = tXZ(s > 0 ? [[-12, 60], [22, 68], [22, 106], [-12, 104]] : [[-12, -60], [22, -68], [22, -106], [-12, -104]], 380, 400, 'pneu');
    blocs.push(gr([b, c], [0, 0, 0], [0, 0, a]));
  }
  const pneu = souder(to('z', prof, 0, 0, 'pneu', 72), blocs, [-1, 1].flatMap((s) => [tu('z', 318, 314, s * 116 - 2, s * 116 + 2, 0, 0, 'pneu', 64), tu('z', 262, 258, s * 110 - 2, s * 110 + 2, 0, 0, 'pneu', 64)]));
  pneu.userData.usureProfil = { pneu: true };
  api.part('3', ps(pneu, [0, Y, 0]), [0, 0, -0.35]);
  api.part('6', ps(souder(to('z', [[212, -92], [205, -92], [203, -72], [178, -62], [178, 40], [203, 66], [205, 88], [212, 88], [212, 84], [208, 82], [207, 62], [183, 38], [183, -60], [207, -70], [209, -86], [212, -88]], 0, 0, 'black', 64),
    to('z', [[58, 14], [120, 14], [150, 34], [178, 34], [180, 40], [150, 42], [118, 22], [58, 22]], 0, 0, 'black', 56), tu('z', 60, 57, 12, 24, 0, 0, 'black', 40)), [0, Y, 0]), [0, 0, -0.18]);
  // Fusée, moyeu à six bras, roulements, axe rouge.
  const m = (o) => ps(o, [0, Y, 0]);
  const branches = [0, 60, 120, 180, 240, 300].map((a) => gr([tXY([[30, -24], [96, -20], [104, 0], [96, 20], [30, 24]], -14, 4, 'gunmetal', [[84, 0, 8]]), tXZ([[34, -46], [90, -14], [90, -4], [34, -4]], -4, 4, 'gunmetal'), cy('z', 7, -20, 46, 84, 0, 'steel', 14), ecr(0.55, 'z', [84, 0, 24], 'steel')], [0, 0, 0], [0, 0, a]));
  api.part('2', m(souder(to('z', [[34, -70], [52, -70], [54, -60], [54, 0], [46, 20], [40, 60], [30, 60], [30, -50], [34, -50]], 0, 0, 'gunmetal', 40), branches, to('z', [[34, -88], [52, -88], [52, -70], [34, -70]], 0, 0, 'rubber', 32))), [0, 0, 0.1]);
  api.part('1', m(souder(to('z', [[0, -330], [28, -330], [28, -130], [32, -128], [32, -92], [25, -90], [22, -20], [17, -14], [17, 40], [14, 44], [14, 74], [0, 76]], 0, 0, 'steel', 30), cy('z', 22, 44, 50, 0, 0, 'zinc', 24), ecr(0.95, 'z', [0, 0, 50], 'zinc'), to('z', [[0, 60], [33, 60], [35, 62], [35, 92], [30, 98], [0, 98]], 0, 0, 'zinc', 30))), [0, 0, 0.28]);
  api.part('5', m(souder(tu('z', 38, 28.5, -560, -150, 0, 0, 'red', 36), cy('x', 11, -40, 40, 0, -500, 'blackOxide', 16))), [0, 0, -0.7]);
  api.part('4', m(souder(to('z', [[28.6, -152], [46, -152], [46, -138], [40, -130], [28.6, -130]], 0, 0, 'red', 32), cordR('z', 39, [0, 0, -152], 6))), [0, 0, -0.5]);
  return { view: { dir: [0.75, 0.45, 1.1] } };
};
