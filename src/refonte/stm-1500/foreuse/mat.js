// Mât : poutre et accessoires (1.3), base du serre-tiges (1.4), pivot (1.5), guide de tiges (1.6), poulie (1.7), table
// de la tête (1.8), vérin d'avance (1.11), vérin supérieur (1.12), arrêt à câble (1.13.x), réglage de l'œil (1.15).
import { S, THREE, k, po, tXY, tYZ, tXZ, bx, cy, tu, to, hX, hZ, rr, arc, oblong, cord, cordR, ps, gr, mz, souder, memo, vis, frein, rond, ecr, ecrFrein, ecrEmbase, beta, oeil, zerk, jic, hJic, marquer, coude, boyau, capuchon, priseCoude } from './outils.js';
import { etiquette } from '../pose-boyau.js';
import { encre, txt, sigle } from '../console/outils.js';
import { acierStrie } from '../../_machines/patine.js';

const R = 'red';
export const AXE = 1235;      // axe de la broche (écrit, page 1.01)
export const YV = 852;        // axe du vérin d'avance (mesuré)

// ------------------------------------------------------------------ poutre FBRA-002-300BB
function poutre() {
  const c = [];
  // Côté +Z : âme à trous d'allègement, semelles, bande basse, rail en V.
  c.push(tXY([[-830, 785], [-830, 953], [2215, 953], [2215, 722], [-795, 722], [-795, 785]], 218, 230, R, [[-775, 880, 25], [-700, 880, 25], [-622, 880, 25]]));
  c.push(bx(-830, 2215, 953, 965, 170, 232, R, 2), bx(-795, 2215, 713, 722.5, 170, 272, R, 2), bx(-795, 2215, 776, 785, 230, 240, R, 1.5), bx(-795, 2215, 722, 776, 230, 236, R, 1));
  c.push(tYZ([[230, 965], [234, 965], [268, 931], [268, 927], [234, 893], [230, 893]], -385, 2215, 'darkSteel'));
  c.push(cord([[-790, 724, 237], [2212, 724, 237]], 7), cord([[-380, 892, 231.5], [2212, 892, 231.5]], 6));
  // Joue de renfort avant, plaque à deux trous, plats latéraux.
  c.push(tXY([[-829, 798], [-829, 952], [-465, 952], [-465, 798]], 230, 235, R, [[-775, 880, 25], [-700, 880, 25], [-622, 880, 25]]));
  c.push(tXY(rr(-605, -478, 845, 945, 3), 235, 241, R, [[-583, 863, 7], [-501, 927, 7]]));
  c.push(tXY(rr(2085, 2215, 716, 830, 4), 240, 249, R, [[2106, 749, 7], [2190, 811, 7]]));
  c.push(bx(2200, 2215, 722, 953, 170, 218, R, 2));
  const p = souder(c);
  const o = [p, mz(p)];
  // Flanc +Z seul (pages 1.3 et 1.13) : plaque à deux trous du support UM-064-907GG, plaque de l'interrupteur d'arrêt et sa patte à encoche.
  o.push(tXY(rr(707, 923, 787, 850, 3), 230, 240, R, [[775, 819, 7], [851, 819, 7]]), tXY(rr(1205, 1412, 787, 865, 3), 230, 238, R, [[1213, 851, 5], [1213, 800, 5]]));
  o.push(tYZ([[230, 787], [286, 787], [286, YA - 13], [ZA, YA - 13], ...arc(ZA, YA, 13, 270, 90, 8), [286, YA + 13], [286, 865], [230, 865]], 1412, 1420, R), cord([[1421, 789, 231], [1421, 863, 231]], 5));
  // Traverses et diagonales (page 1.02, vue de dessous), chacune soudée tout autour de ses deux bouts contre les âmes.
  const tour = (a, b, s, y0 = 723, y1 = 775) => cord([[a, y0, s * 216.5], [b, y0, s * 216.5], [b, y1, s * 216.5], [a, y1, s * 216.5]], 7, R, true), bouts = (a, b) => [-1, 1].map((s) => tour(a, b, s));
  for (const [a, b] of [[845, 920], [1080, 1152], [2140, 2200]]) o.push(hZ(a, b, 724, 774, -218, 218, 6, R), bouts(a, b));
  o.push(bx(-600, -560, 724, 800, -218, 218, R, 3));
  o.push(tYZ([[-218, 724], [-218, 952], [218, 952], [218, 724]], -640, -622, R, [[0, YV, 44]]));
  /** Diagonale d'une âme à l'autre : x0 contre l'âme +Z, x1 contre l'âme −Z ; bouts coupés en biais. */
  const diag = (x0, x1) => { const e = (32 * Math.hypot(x1 - x0, 436)) / 436; return [tXZ([[x0 - e, 218], [x0 + e, 218], [x1 + e, -218], [x1 - e, -218]], 726, 772, R), tour(x0 - e, x0 + e, 1, 725, 773), tour(x1 - e, x1 + e, -1, 725, 773)]; };
  o.push(diag(60, 800), diag(1190, 1571));
  // Attache du vérin de relevage (page 1.15) : joues sous la poutre, x 1455–1650.
  o.push(bx(1480, 1650, 704, 713, -130, 130, R, 2), hZ(1565, 1640, 724, 774, -218, 218, 6, R), bouts(1565, 1640));
  for (const z of [-34, 34]) o.push(tXY([[1470, 712], [1455, 690], ...arc(1480, 682, 27, 170, 280, 8), [1650, 672], [1650, 712]], z - 6, z + 6, R, [[1480, 682, 13]]));
  // Consoles des boîtes (tôles grises de la page 1.3) et plaque passe-boyaux à huit trous, côté −Z.
  o.push(tXZ([[330, -232], [560, -232], [560, -400], [330, -400]], 789, 795, 'grey', [[350, -380, 6], [540, -380, 6]]));
  o.push(tYZ([[-232, 805], [-355, 805], [-362, 770], [-375, 756], [-528, 756], [-540, 768], [-540, 872], [-528, 884], [-375, 884], [-362, 872], [-355, 838], [-232, 838]], 1192, 1204, R, [[-389, 857, 14], [-389, 780, 14], [-421, 818, 18], [-452, 857, 15], [-452, 780, 15], [-483, 818, 15], [-515, 857, 18], [-515, 780, 18]]));
  o.push(cordR('x', 45, [-622, YV, 0], 6));
  return souder(o);
}
/**
 * Rails en V de la poutre, frottés par les galets et les patins de la table : peau d'acier nu, rayée dans l'axe et graissée par longueurs.
 * Posée par la foreuse de type seulement (les unités ont la leur, d'après leurs photos).
 */
export const railsPolis = () => {
  const m = acierStrie('glissiere-stm-1500', 'steel', 0xb4b8ba, { gras: 0.4, metal: 0.62, rugosite: 0.42 });
  const p = tYZ([[235.5, 964.4], [268.4, 931.3], [268.4, 926.7], [235.5, 893.6], [235.5, 894.6], [267.6, 927], [267.6, 931], [235.5, 963.4]], -384, 2214, m);
  const g = souder(p, mz(p)); g.traverse((o) => { o.userData.noEdges = true; }); return g;   // géométrie dans le repère du mât : les raies suivent l'axe
};
/**
 * Lettrage blanc des flancs, posé par la foreuse de type seulement (page couverture : « STM - 1500 » vers le pied et le logo vers le treuil,
 * flanc +Z ; photo d'une machine réelle : le même lettrage vers le treuil, flanc −Z).
 */
export const lettrage = () => {
  const blanc = '#eceae4', plan = (cle, w, h, x, s, dessin) => { const o = encre(cle, w * k, h * k, dessin, { px: 2 }); o.position.set(x * k, 0.839, s * 0.2304); if (s < 0) o.rotation.y = Math.PI; o.userData.noEdges = true; return o; };
  const nom = (c) => txt(c, 'STM - 1500', 270, 54, 100, { coul: blanc, larg: 536 });
  return gr([plan('stm-flanc', 540, 100, 150, 1, nom), plan('stm-flanc', 540, 100, 1610, -1, nom),
    plan('um-flanc', 294, 70, 1668, 1, (c) => { c.scale(0.7, 0.7); sigle(c, 56, 52, 56, blanc); txt(c, 'USINAGE', 118, 27, 22, { coul: blanc, al: 'left' }); txt(c, 'MARCOTTE', 118, 64, 46, { coul: blanc, al: 'left' }); txt(c, 'Inc.', 384, 74, 16, { coul: blanc, al: 'left' }); })]);
};
/** Plateforme du serre-tiges : dessus à deux oreilles rondes, console de pivot des tirants. */
const plateformeClamp = () => souder(
  tXZ([[-735, 232], [-735, 250], [-713, 300], ...arc(-660, 290, 52, 160, 20, 10).map(([a, b]) => [a, b]), [-600, 262], [-405, 262], [-405, -262], [-600, -262], ...arc(-660, -290, 52, -20, -160, 10), [-713, -300], [-735, -250]], 965, 983, R, [[-660, 290, 26], [-660, -290, 26], ...[[-712, 135], [-712, -135], [-433, 135], [-433, -135]].map(([a, b]) => [a, b, 8.5])]),
  [-1, 1].flatMap((s) => [tXY([[-515, 983], ...arc(-465, 1050, 30, 165, 20, 8), [-410, 983]], s * 250 - 9, s * 250 + 9, R, [[-465, 1050, 8.5]]), cord([[-512, 984, s * 262], [-414, 984, s * 262]], 8)]));

// ------------------------------------------------------------------ pied FBRA-002-305BB
const pied = () => {
  const face = [[-230, 760], [-172, 656], [172, 656], [230, 760], [230, 1300], [205, 1360], [230, 1385], [230, 1425], [180, 1470], [-180, 1470], [-230, 1425], [-230, 1385], [-205, 1360], [-230, 1300]];
  const trou = [...arc(0, AXE, 112, -80, 260, 30), [-19.5, AXE - 170], ...arc(0, AXE - 170, 19.5, 180, 360, 6)];
  const aile = [[-976, 690], [-955, 656], [-885, 656], [-824, 760], [-836, 1126], [-866, 1150], [-912, 1150], [-934, 1172], [-934, 1300], [-976, 1300]];
  const o = [tYZ(face, -1000, -975, R, [trou, oblong(0, 1420, 60, 20, 90), oblong(0, 745, 80, 22, 90), oblong(0, 900, 60, 20, 90)])];
  for (const s of [-1, 1]) {
    o.push(tXY(aile, s * 236 - 6, s * 236 + 6, R, [[-863, 893, 10], [-863, 818, 10]]), cord([[-973, 700, s * 229], [-973, 1290, s * 229]], 9));
    o.push(tXY([[-976, 1330], [-976, 1440], ...arc(-895, 1393, 32, 90, -90, 8)], s * 222 - 8, s * 222 + 8, R, [[-895, 1393, 8.5]]));
    o.push(bx(-961, -933, 1460, 1525, s * 150 - 6, s * 150 + 6, R, 3), bx(-961, -933, 600, 700, s * 110 - 6, s * 110 + 6, R, 3), bx(-975, -933, 660, 700, s * 110 - 6, s * 110 + 6, R, 2));
  }
  return souder(o);
};
const tirant = (s) => {
  const A = [-895, 1393], B = [-465, 1050], L = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const z0 = s * 242, z1 = s * 274;
  const g = souder(cy('x', 16.7, 16, L - 16, 0, 0, 'red', 24), tu('z', 21, 8.6, -14, 14, 0, 0, 'red', 24), tu('z', 21, 8.6, -14, 14, L, 0, 'red', 24));
  g.position.set(A[0] * k, A[1] * k, z0 * k);
  const d = new THREE.Vector3(B[0] - A[0], B[1] - A[1], z1 - z0).normalize();
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, new THREE.Vector3(0, 0, 1).cross(d).normalize(), new THREE.Vector3(0, 0, 1)));
  return g;
};

// ------------------------------------------------------------------ rallonge (connecteur → plaque de poulie)
function rallonge(api, e = 1) {
  const p = (ref, o, ex, op) => api.part(ref, o, ex.map((v) => v * e), op);
  // Plaque d'extrémité du mât (bleue au manuel comme tout le mât ; rouge avec lui sur les quatre machines photographiées).
  p('1', tYZ(rr(-228, 228, 742, 963, 5), 2216, 2236, 'red', [[0, YV, 28.5], ...[-196, 196].flatMap((z) => [790, 945].map((y) => [z, y, 10])), ...[-97, 97].flatMap((z) => [775, 845, 915].map((y) => [z, y, 10]))]), [0.12, 0, 0]);
  p('11', gr([bagueGSM()], [2236, YV, 0], [0, 0, 90]), [0.2, 0, 0]);
  const b = []; // [x, y, z] des vingt vis 3/4 × 2
  for (const z of [-196, 196]) for (const y of [790, 945]) b.push([2241, y, z, 0.24]);
  b.push([2241, 760, 0, 0.24], [2241, 945, 0, 0.24]);
  // Connecteur : deux platines sur la plaque, deux flasques, plaque arrière.
  p('7', souder([-1, 1].flatMap((s) => [tYZ([[s * 72, 760], [s * 150, 760], [s * 150, 860], [s * 132, 880], [s * 132, 935], [s * 72, 935]], 2237, 2256, 'red', []), tXY(rr(2256, 2420, 775, 920, 4), s * 90 - 14, s * 90 + 14, 'red'), bx(2404, 2520, 785, 912, s * 112 - 9, s * 112 + 9, R, 3), cord([[2258, 777, s * 105], [2258, 918, s * 105]], 8)]), bx(2395, 2419, 775, 912, -78, 78, R, 3), tYZ(rr(-110, 110, 782, 932, 6), 2520, 2542, R)), [0.3, 0, 0]);
  for (const s of [-1, 1]) { b.push([2261, 795, s * 112, 0.36], [2261, 900, s * 112, 0.36], [2261, 848, s * 141, 0.36]); }
  // Guides latéraux et leurs vis.
  for (const s of [-1, 1]) {
    p('23', souder(bx(2418, 2518, 784, 1050, s * 134, s * 146, R, 2), bx(2418, 2430, 784, 1050, s * 122, s * 134, R, 2), bx(2506, 2518, 784, 1050, s * 122, s * 134, R, 2)), [0.3, 0, s * 0.16], { noLabel: s < 0 });
    for (const y of [808, 896]) {
      p('9', frein(0.75, s > 0 ? 'z' : '-z', [2468, y, s * 146]), [0.3, 0, s * 0.24], { noLabel: true });
      p('8', vis(0.75, 2, s > 0 ? 'z' : '-z', [2468, y, s * 151]), [0.3, 0, s * 0.3], { noLabel: s < 0 });
    }
  }
  // Rallonge réglable : bride, tube 4 po, manchon ; tube intérieur percé, bride de poulie.
  p('27', souder(tYZ(rr(-105, 105, 782, 932, 6), 2543, 2563, R), hX(2560, 3388, 790, 890, -50, 50, 6.4, R), hX(3385, 3466, 781, 898, -58, 58, 9, R), cord([[2565, 789, -51], [2565, 789, 51], [2565, 891, 51], [2565, 891, -51]], 8, R, true), cy('z', 17, 57.5, 58.5, 3425, 839, 'blackOxide', 20)), [0.5, 0, 0]);
  p('24', gr([memo('axe125', () => [cy('z', 12.5, -78, 66, 0, 0, 'zinc', 24), cy('z', 19, 66, 74, 0, 0, 'zinc', 24)])], [3425, 839, 0]), [0.55, 0, 0.2]);
  p('10', beta(1, 'z', [3425, 839, -71], 100), [0.55, 0, -0.14]);
  const trous = [3540, 3650, 3760, 3870];
  p('6', souder([-1, 1].map((s) => tXY(rr(3090, 3924, 800, 885, 6), s * 42 - 3.2, s * 42 + 3.2, R, trous.map((x) => [x, 839, 13.2]))), bx(3090, 3924, 878.6, 885, -40, 40, R, 1), bx(3090, 3924, 800, 806.4, -40, 40, R, 1), tYZ(rr(-100, 100, 752, 927, 14), 3922, 3941, R, [-68, 68].flatMap((z) => [780, 850].map((y) => [z, y, 9]))), cord([[3920, 799, -46], [3920, 799, 46], [3920, 886, 46], [3920, 886, -46]], 8, R, true)), [0.75, 0, 0]);
  for (const z of [-82, 82]) for (const y of [800, 914]) b.push([2568, y, z, 0.62]);
  b.forEach(([x, y, z, d], i) => { p('9', frein(0.75, 'x', [x - 5, y, z]), [d + 0.04, 0, 0], { noLabel: i > 0 }); p('8', vis(0.75, 2, 'x', [x, y, z]), [d + 0.1, 0, 0], { noLabel: i > 0 }); });
}
/** Bague-guide UM-064-317B : anneau épaulé noir. Le long de +Y. */
const bagueGSM = () => memo('gsm', () => to('y', [[25.6, -20], [28, -20], [28, 0], [44, 0], [44, 8], [40, 12], [25.6, 12]], 0, 0, 'blackOxide', 36));

/** Vue 1.3 ; partie : 'tout' (défaut), 'poutre' ou 'rallonge' (page 1.01, repères 2 et 10). */
export const avance = (api, { partie = 'tout', nez = true } = {}) => {
  const tout = partie === 'tout';
  if (partie !== 'rallonge') {
    api.part('13', poutre(), [0, 0, 0]);
    api.part('18', plateformeClamp(), [0, 0.12, 0]);
    api.part('5', gr([bagueGSM()], [-622, YV, 0], [0, 0, -90]), [0.14, 0, 0]);
  }
  if (tout) {
    api.part('20', pied(), [-0.45, 0, 0]);
    for (const s of [-1, 1]) {
      api.part('21', tirant(s), [-0.2, 0.25, s * 0.3], { noLabel: s < 0 });
      api.part('4', vis(0.625, 4, s > 0 ? 'z' : '-z', [-465, 1050, s * 292]), [-0.1, 0.25, s * 0.45], { noLabel: s < 0 });
      api.part('2', vis(0.625, 1.75, s > 0 ? 'z' : '-z', [-895, 1393, s * 259]), [-0.4, 0.25, s * 0.45], { noLabel: true });
      for (const [x, y, z] of [[-465, 1050, 289], [-465, 1050, 238], [-895, 1393, 256], [-895, 1393, 211]]) api.part('3', rond(0.625, z > 250 === (s > 0) ? 'z' : '-z', [x, y, s * z]), [-0.2, 0.25, s * 0.4], { noLabel: true });
      for (const y of [893, 818]) {
        api.part('16', vis(0.75, 5, s > 0 ? 'z' : '-z', [-863, y, s * 242]), [-0.45, 0, s * 0.3], { noLabel: s < 0 || y < 850 });
        api.part('19', ecr(0.75, s > 0 ? '-z' : 'z', [-863, y, s * 152]), [-0.45, 0, -s * 0.05], { noLabel: true });
      }
      for (const y of [1367, 1080, 850]) api.part('17', vis(0.75, 2.5, '-x', [-1000, y, s * 185]), [-0.65, 0, 0], { noLabel: s < 0 || y < 1300 });
    }
    api.part('18', api.sub('P014'), [0, 0.3, 0]);
    const q = [[-712, 135], [-712, -135], [-433, 135], [-433, -135]];
    q.forEach(([x, z], i) => { api.part('3', rond(0.625, 'y', [x, 1001, z]), [0, 0.4, 0], { noLabel: i > 0 }); api.part('2', vis(0.625, 1.75, 'y', [x, 1004, z]), [0, 0.46, 0], { noLabel: i > 0 }); });
    [[-863, 893], [-863, 818]].forEach(([x, y]) => { for (const s of [-1, 1]) api.part('14', rond(0.625, s > 0 ? '-z' : 'z', [x, y, s * 217.6]), [-0.45, 0, 0], { noLabel: true }); });
    for (const s of [-1, 1]) api.part('14', rond(0.625, s > 0 ? '-z' : 'z', [-465, 1050, s * 233]), [-0.1, 0.25, -s * 0.05], { noLabel: true });
    api.part('15', api.sub('P032'), [0, 0.75, 0]);
    boitier(api);
  }
  if (tout || partie === 'rallonge') {
    rallonge(api);
    api.part('22', api.sub('P016'), [0.3, 0.4, 0]);
    if (nez) {
      api.part('25', api.sub('P015'), [0.95, 0, 0]);
      api.part('26', api.sub('P017'), [1.2, 0, 0]);
    }
  }
  return { view: { dir: [-0.75, 0.75, 1.1] } };
};
/** Boîtier Boyles FTD-148-300TF : monté (12) et ses tôles en détail à côté, comme sur la page 1.3. */
function boitier(api) {
  const boulonne = Array.from({ length: 9 }, (_, i) => (i * 40 + 10) * Math.PI / 180);
  const flasque = (x0, x1, ri) => tYZ([[-172, 1455], [172, 1455], [172, 1235], ...arc(0, AXE, 172, 0, -180, 24), [-172, 1235]], x0, x1, R, [[0, AXE, ri], ...boulonne.map((a) => [Math.cos(a) * 138, AXE + Math.sin(a) * 138, 7])]);
  const dessus = () => tXZ(rr(-772, -438, -176, 176, 4), 1455, 1468, R, [-700, -605, -510].flatMap((x) => [oblong(x, -60, 46, 18, 90), oblong(x, 60, 46, 18, 90)]));
  api.part('12', souder(flasque(-795, -782, 118), flasque(-428, -415, 118), tXZ(rr(-797, -413, -176, 176, 4), 1455, 1468, R, [-700, -605, -510].flatMap((x) => [oblong(x, -60, 46, 18, 90), oblong(x, 60, 46, 18, 90)]))), [0, 1.15, 0]);
  const D = (o) => gr([o], [150, -350, 760]);
  const F = 'cream';
  const teinte = (o) => { o.traverse((m) => { if (m.isMesh) m.material = teinte.m; }); return o; };
  teinte.m = S.box(0.01, 0.01, 0.01, F).material;
  api.part('28', D(teinte(dessus())), [0, 0.15, 0]);
  api.part('29', D(teinte(flasque(-785, -772, 118))), [-0.2, 0, 0]);
  api.part('30', D(teinte(flasque(-438, -425, 118))), [0.2, 0, 0]);
  for (const x of [-778, -432]) for (const z of [-140, -50, 50, 140]) api.part('31', D(vis(0.375, 1.5, 'y', [x, 1468, z])), [0, 0.3, 0], { noLabel: x > -500 || z > -100 });
  boulonne.forEach((a, i) => {
    const y = AXE + Math.sin(a) * 138, z = Math.cos(a) * 138;
    api.part('33', D(rond(0.5, '-x', [-785, y, z])), [-0.28, 0, 0], { noLabel: i > 0 });
    api.part('32', D(vis(0.5, 3, '-x', [-787, y, z])), [-0.38, 0, 0], { noLabel: i > 0 });
    api.part('33', D(rond(0.5, 'x', [-425, y, z])), [0.28, 0, 0], { noLabel: true });
    api.part('34', D(vis(0.5, 2.75, 'x', [-423, y, z])), [0.38, 0, 0], { noLabel: i > 0 });
  });
}
/** Pied, tirants et leurs vis seuls (repère 3 de la page 1.01). */
export const piedMonte = () => souder(pied(), tirant(1), tirant(-1), [-1, 1].flatMap((s) => [vis(0.625, 4, s > 0 ? 'z' : '-z', [-465, 1050, s * 292]), vis(0.625, 1.75, s > 0 ? 'z' : '-z', [-895, 1393, s * 259]), ...[893, 818].map((y) => vis(0.75, 5, s > 0 ? 'z' : '-z', [-863, y, s * 242])), ...[1367, 1080, 850].map((y) => vis(0.75, 2.5, '-x', [-1000, y, s * 185]))]));

// ------------------------------------------------------------------ base du serre-tiges (page 1.4)
export const baseClamp = (api) => {
  const joue = [[190, 1001], [190, 1092], [150, 1092], ...arc(0, AXE, 172, -52, -128, 14), [-118, 1096], [-118, 1108], ...arc(-160, 1130, 27, -20, 200, 10).slice(3), [-187, 1001], [-95, 1001], [-78, 1016], [78, 1016], [95, 1001]];
  const bati = souder(
    tXZ(rr(-735, -410, -205, 205, 16), 983, 1001, R, [[-712, 135], [-712, -135], [-433, 135], [-433, -135], [-712, 0], [-433, 0]].map(([a, b]) => oblong(a, b, 26, 17, 0))),
    tYZ(joue, -665, -647, R, [[-160, 1130, 16.5], [172, 1062, 8.5]]), tYZ(joue, -503, -485, R, [[-160, 1130, 16.5], [172, 1062, 8.5]]),
    bx(-647, -503, 1001, 1080, 120, 132, R, 2), bx(-647, -503, 1001, 1070, -150, -138, R, 2),
    bx(-600, -550, 1001, 1092, 132, 190, R, 3), cord([[-668, 1002, 185], [-668, 1002, -180]], 8), cord([[-482, 1002, 185], [-482, 1002, -180]], 8));
  api.part('3', bati, [0, 0, 0]);
  for (const x of [-656, -494]) api.part('6', tu('x', 16.4, 12.9, x - 14, x + 14, 1130, -160, 'zinc', 28), [x < -600 ? -0.12 : 0.12, 0.05, 0]);
  api.part('5', souder(cy('x', 12.6, -722, -430, 1130, -160, 'steel', 28), cy('x', 9, -734, -722, 1130, -160, 'steel', 24), bx(-434, -414, 1066, 1132, -174, -146, R, 2)), [0.3, 0.1, 0]);
  api.part('2', beta(1, 'y', [-706, 1130, -160], 20), [-0.05, 0.16, 0]);
  api.part('7', vis(0.625, 7, '-x', [-665, 1062, 172]), [-0.25, 0.05, 0]);
  api.part('8', ecr(0.625, 'x', [-485, 1062, 172]), [0.12, 0.05, 0]);
  for (const x of [-624, -526]) { api.part('1', oeil([x, 1062, 172], 112), [0, 0.12, 0], { noLabel: x > -600 }); api.part('4', ecrEmbase(0.625, 'y', [x, 1146, 172]), [0, 0.22, 0], { noLabel: x > -600 }); }
  return { view: { dir: [-0.55, 0.75, 1.1] } };
};

// ------------------------------------------------------------------ pivot de poulie (page 1.5)
const ANG = 60;
export const pivot = (api) => {
  const Y0 = 635, X0 = 3967;
  // Plaque de base : contour à bras latéral portant le fourreau de réglage (côté −Z).
  api.part('1', souder(
    tYZ([[-60, 655], [100, 655], [100, 900], [80, 922], [-78, 922], [-98, 902], [-98, 800], [-112, 768], [-160, 757], ...arc(-180, 720, 36, 90, 270, 10), [-140, 684], [-100, 660]], 3943, 3962, R, [[-180, 720, 14], ...[-68, 68].flatMap((z) => [780, 850].map((y) => [z, y, 11]))]),
    [-62, 62].map((z) => tu('z', 19, 10, z - 24, z + 24, X0, Y0, R, 26)), [-62, 62].map((z) => bx(3950, 3966, 640, 668, z - 22, z + 22, R, 2)),
    tu('x', 24, 17, 3838, 3943, 720, -180, R, 30), cy('x', 27, 3806, 3840, 720, -180, 'blackOxide', 6), cordR('x', 25, [3941, 720, -180], 6)), [0, 0, 0]);
  for (const z of [-68, 68]) for (const y of [780, 850]) api.part('4', gr([memo('cs750', () => to('y', [[0, -38], [9.5, -38], [9.5, -10], [18, 0], [9, 0], [8, -9], [0, -9]], 0, 0, 'blackOxide', 24))], [3962.5, y, z], [0, 0, -90]), [0.1, 0, 0], { noLabel: z > 0 || y > 800 });
  // Plaque mobile inclinée à 60°.
  const m = gr([souder(tYZ([[-74, 10], [74, 10], [90, 40], [90, 286], [76, 300], [-76, 300], [-90, 286], [-90, 160], [-110, 124], [-160, 116], ...arc(-180, 82, 34, 90, 270, 8), [-120, 44], [-90, 40]], 8, 27, R, [-60, 60].flatMap((z) => [150, 250].map((y) => [z, y, 9]))), tu('z', 19, 10, -36, 36, 0, 0, R, 26), bx(0, 26, 0, 30, -34, 34, R, 2), cy('x', 11, -14, 8, 82, -180, R, 20))], [X0 + 8, Y0, 0], [0, 0, ANG - 90]);
  api.part('2', m, [0.25, 0.05, 0]);
  api.part('5', souder(cy('z', 9.6, -112, 96, X0, Y0, 'zinc', 24), cy('z', 17, -120, -112, X0, Y0, R, 24)), [0, -0.05, -0.3]);
  api.part('6', zerk('-z', [X0, Y0, -120]), [0, -0.05, -0.4]);
  api.part('7', beta(0.75, 'y', [X0, Y0, 90], 90), [0, -0.12, 0.1]);
  api.part('3', souder(to('x', [...S.thread(16.4, 3745, 3850, { pitch: 3, maxTurns: 34 }), [16.4, 3850], [12, 3852], [12, 3990], [9, 3996], [0, 3996], [0, 3745]], 720, -180, 'steel', 22), cy('x', 11, 3725, 3746, 720, -180, 'steel', 6)), [-0.3, 0, 0]);
  api.part('8', S.spring(0.0165, 0.0028, 0.05, 6, R, { axis: 'x', pos: [3.99, 0.72, -0.18] }), [0.12, 0, 0]);
  api.part('9', cy('z', 2.4, -193, -167, 3860, 720, 'zinc', 12), [-0.1, 0.1, 0]);
  return { view: { dir: [1.0, 0.5, 0.85] } };
};

// ------------------------------------------------------------------ guide de tiges (page 1.6)
export const guideTiges = (api) => {
  const X = 2468;
  api.part('1', souder([[-1, 1365], [1, 1215]].flatMap(([s, y]) => [
    tXY([[X - 38, 790], [X + 38, 790], [X + 38, y - 38], ...arc(X, y - 38, 38, 0, 180, 14), [X - 38, y - 38]], s * 122 - 6, s * 122 + 6, R, [[X, 1175, 13], oblong(X, 890, 170, 21, 90)]),
    tu('z', 22, 13, s > 0 ? 128 : -140, s > 0 ? 140 : -128, X, 1175, R, 24)]), bx(X - 38, X + 38, 1094, 1106, -117, 117, R, 2), cord([[X - 38, 1107, 115], [X + 38, 1107, 115]], 7), cord([[X - 38, 1107, -115], [X + 38, 1107, -115]], 7)), [0, 0, 0]);
  api.part('5', gr([memo('rouleau', () => to('z', [[13, -113], [40, -113], [44, -108], [44, -82], [43, -80], [27, 0], [43, 80], [44, 82], [44, 108], [40, 113], [13, 113]], 0, 0, 'rubber', 44))], [X, 1175, 0]), [0, 0.3, 0]);
  api.part('3', cy('z', 12.6, -158, 158, X, 1175, 'steel', 26), [0, 0.12, 0.35]);
  api.part('2', beta(1, 'y', [X, 1175, 149], 90), [0, 0.2, 0.3]);
  api.part('4', zerk('-z', [X, 1175, -158]), [0, 0.12, -0.15]);
  return { view: { dir: [-0.7, 0.55, 1.1] } };
};

// ------------------------------------------------------------------ poulie pivotante (page 1.7)
export const poulies = (api) => {
  const H = [4310, 1055], B = [4090, 580];
  const contour = [...arc(4055, 472, 17, 160, 290, 7), [4130, 480], [4168, 512], ...arc(4190, 530, 17, -60, 60, 6), [4192, 560], [4390, 985], ...arc(4410, 1010, 17, -60, 100, 7), [4412, 1080], [4396, 1128], ...arc(4365, 1150, 17, 0, 170, 7), [4335, 1105], [4250, 920], [4232, 906], [4112, 862], [4070, 768], [4104, 666], [4096, 650], [4046, 500]];
  for (const s of [-1, 1]) api.part('1', souder(tXY(contour, s * 37 - 5, s * 37 + 5, R, [[4365, 1150, 7], [4410, 1010, 7], [4190, 530, 7], [4055, 472, 7]]), [H, B].flatMap(([x, y]) => [tu('z', 31, 20, s > 0 ? 42 : -55, s > 0 ? 55 : -42, x, y, R, 30), cordR('z', 31, [x, y, s * 43], 6)]),
    s > 0 ? [gr([tYZ([[-92, 30], [-74, 12], [74, 12], [92, 30], [92, 176], [74, 194], [-74, 194], [-92, 176]], 0, 19, R, [-60, 60].flatMap((z) => [40, 146].map((y) => [z, y, 9]))), [-60, 60].flatMap((z) => [40, 146].map((y) => [vis(0.625, 1.75, '-x', [-28, y, z]), ecr(0.625, 'x', [19, y, z])]))], [4022, 722, 0], [0, 0, ANG - 90]), bx(4092, 4180, 700, 712, -32, 32, R, 2)] : null), [0, 0, s * 0.14], { noLabel: s < 0 });
  [H, B].forEach(([x, y], i) => {
    const d = [0, i ? -0.05 : 0.05, 0], n = { noLabel: i > 0 };
    api.part('2', gr([memo('poulie', () => [to('z', [[42.5, -21], [58, -21], [58, -11], [80, -10], [86, -14], [100, -14], [102, -12], [102, -10], [91, -4], [89, 0], [91, 4], [102, 10], [102, 12], [100, 14], [86, 14], [80, 10], [58, 11], [58, 21], [42.5, 21]], 0, 0, R, 64), to('z', [[90, -3.6], [91.5, -3.4], [89.6, 0], [91.5, 3.4], [90, 3.6], [88.5, 0]], 0, 0, 'steel', 64)])], [x, y, 0]), [d[0], d[1], 0], n);
    for (const s of [-1, 1]) api.part('4', gr([memo('b6209', () => S.bearing(0.0425, 0.0225, 0.019, 'steel', { axis: 'z' }))], [x, y, s * 10.5]), [0, d[1], s * 0.06], { noLabel: i > 0 || s < 0 });
    api.part('5', gr([memo('axe127', () => to('z', [[0, -56], [22.4, -56], [22.4, 55], [30, 55], [30, 62], [28, 63], [0, 63]], 0, 0, 'steel', 32))], [x, y, 0], [0, 180, 0]), [0, d[1], -0.28], n);
    api.part('3', gr([memo('rond128', () => tu('z', 33, 10, 56, 62, 0, 0, 'zinc', 32))], [x, y, 0]), [0, d[1], 0.22], n);
    api.part('7', vis(0.75, 2.25, 'z', [x, y, 62]), [0, d[1], 0.3], n);
  });
  [[4365, 1150], [4410, 1010], [4190, 530], [4055, 472]].forEach(([x, y], i) => {
    const n = { noLabel: i > 0 };
    api.part('6', tu('z', 12.5, 6.8, -32, 32, x, y, R, 22), [0.06, 0, 0], n);
    api.part('8', vis(0.5, 4, 'z', [x, y, 42]), [0.06, 0, 0.24], n);
    api.part('9', frein(0.5, '-z', [x, y, -42]), [0.06, 0, -0.2], n);
    api.part('10', ecr(0.5, '-z', [x, y, -45]), [0.06, 0, -0.24], n);
  });
  return { view: { dir: [0.9, 0.35, 1.1] } };
};

// ------------------------------------------------------------------ table de la tête (page 1.8)
export const table = (api) => {
  const X0 = -340, X1 = 495, XB = [-300, -50, 195, 445], XS = [-242, 75, 392];
  const flanc = (s) => [bx(X0 + 12, X1 - 12, 868 + 20, 965, s * 302, s * 326, R, 2), bx(X0 + 30, X1 - 30, 961, 975, s * 326, s * 332, R, 2), S.tube([[X0 + 30, 966, s * 326], [X0 + 30, 966, s * 386], [X0 + 42, 966, s * 395], [X1 - 42, 966, s * 395], [X1 - 30, 966, s * 386], [X1 - 30, 966, s * 326]].map((p) => p.map((v) => v * k)), 0.006, R, { seg: 90, radial: 10, tension: 0.15 })];
  const bati = souder(
    tXZ([[X0, -326], [X1, -326], [X1, -110], [X1 - 60, -110], [X1 - 60, -70], [X1 - 30, -40], [X1 - 30, 40], [X1 - 60, 70], [X1 - 60, 110], [X1, 110], [X1, 326], [X0, 326]], 975, 1000, R, [rr(-190, -70, -70, 70, 20), rr(250, 330, -45, 45, 8)]),
    flanc(1), flanc(-1),
    // Chape des axes de pivot (−Z), bloc des boulons à œil (+Z).
    [-196, 38].map((x) => tYZ([[-240, 1000], ...arc(-205, 1036, 30, 170, 10, 10), [-170, 1000]], x - 11, x + 11, R, [[-205, 1036, 18]])),
    bx(-182, 62, 1000, 1030, 178, 212, R, 3), [[-182, -150], [30, 62]].map(([a, b]) => bx(a, b, 1000, 1090, 178, 212, R, 3)),
    [-128, -84, -36, 8].map((x) => tYZ([[205, 1000], [205, 1064], ...arc(228, 1040, 24, 90, -30, 8), [252, 1000]], x - 7, x + 7, R, [[228, 1040, 8.5]])),
    cord([[-180, 1001, 214], [60, 1001, 214]], 8), cord([[-205, 1001, -242], [-187, 1001, -242]], 7),
    // Talons du bloc du vérin sous la table.
    [-1, 1].map((s) => bx(20, 140, 940, 975, s * 82 - 14, s * 82 + 14, R, 2)));
  api.add(bati);
  for (const x of XB) for (const s of [-1, 1]) {
    api.part('5', vis(0.75, 6, 'y', [x, 1000, s * 312]), [0, 0.3, 0], { noLabel: x > X0 + 60 || s < 0 });
    api.part('9', ecrFrein(0.75, '-y', [x, 867, s * 312]), [0, -0.34, 0], { noLabel: x > X0 + 60 || s < 0 });
  }
  for (const s of [-1, 1]) {
    const n = { noLabel: s < 0 };
    api.part('20', tXZ(rr(X0 + 12, X1 - 12, s * 282, s * 326, 2), 868, 887, R, XB.map((x) => [x, s * 312, 10])), [0, -0.26, 0], n);
    api.part('19', tYZ([[s * 296, 889], [s * 296, 973], [s * 234, 973], [s * 234, 968], [s * 270, 929], [s * 234, 891], [s * 234, 889]], X0 + 14, X1 - 14, 'plastic'), [0, -0.14, s * 0.12], n);
    api.part('21', bx(X0 + 14, X1 - 14, 890, 972, s * 296.5, s * 301.5, 'darkSteel', 1), [0, -0.14, s * 0.2], n);
    for (const x of XS) {
      api.part('10', ecr(0.75, s > 0 ? 'z' : '-z', [x, 940, s * 326]), [0, 0, s * 0.2], { noLabel: s < 0 || x > -200 });
      api.part('11', gr([memo('ss750', () => [to('y', [[0, -40], [9.5, -40], ...S.thread(9.5, -40, 22, { pitch: 2.5, maxTurns: 24 }), [8, 23.5], [5, 23.5], [5, 14], [0, 14]], 0, 0, 'blackOxide', 16)])], [x, 940, s * 326], [s * 90, 0, 0]), [0, 0, s * 0.3], { noLabel: s < 0 || x > -200 });
    }
    // Plaques de bout du guide et leurs quatre vis.
    for (const [x, d] of [[X0, -1], [X1, 1]]) {
      api.part('12', tYZ([[s * 234, 998], [s * 326, 998], [s * 326, 868], [s * 282, 868], [s * 282, 905], [s * 270, 929], [s * 238, 962]], d < 0 ? x : x - 11, d < 0 ? x + 11 : x, R), [d * 0.1, 0, 0], { noLabel: s < 0 || d < 0 });
      for (const [y, z] of [[986, 252], [986, 312], [935, 312], [882, 312]]) {
        api.part('7', frein(0.625, d > 0 ? 'x' : '-x', [x, y, s * z]), [d * 0.16, 0, 0], { noLabel: true });
        api.part('3', vis(0.625, 2.5, d > 0 ? 'x' : '-x', [x + d * 4, y, s * z]), [d * 0.24, 0, 0], { noLabel: s < 0 || d < 0 || y !== 935 });
      }
    }
    // Bloc à rotule du vérin d'avance, sa bride et ses vis (axe du vérin).
    const zb = s * 104;
    api.part('16', tXY(rr(52, 108, YV - 28, YV + 28, 4), s * 90, s * 118, 'zinc', [[80, YV, 17]]), [0, -0.1, s * 0.05], n);
    api.part('17', souder(tXZ(rr(14, 146, zb - 20, zb + 20, 3), 806, 822, R, [[28, zb, 8.5], [132, zb, 8.5]]), bx(36, 51, 822, 912, zb - 16, zb + 16, R, 2), bx(109, 124, 822, 912, zb - 16, zb + 16, R, 2), bx(14, 40, 822, 936, zb - 14, zb + 14, R, 2), bx(120, 146, 822, 936, zb - 14, zb + 14, R, 2)), [0, -0.2, s * 0.05], n);
    for (const x of [28, 132]) { api.part('7', frein(0.625, '-y', [x, 806, zb]), [0, -0.28, s * 0.05], { noLabel: x > 50 || s < 0 }); api.part('2', vis(0.625, 2.25, '-y', [x, 802, zb]), [0, -0.34, s * 0.05], { noLabel: x > 50 || s < 0 }); }
    // Graissage de la rotule : zerk sur la table, flexible, coudes.
    api.part('1', coude(4, 'y', [80, YV + 28, zb], s * -90), [0, -0.05, s * 0.08], { noLabel: true });
    api.part('1', coude(4, '-y', [380, 974, s * 140], 180), [0.06, -0.04, 0], n);
    api.part('18', boyau([[80, YV + 45, zb + s * 14], [92, YV + 44, zb + s * 26], [150, 896, s * 146], [250, 905, s * 152], [335, 938, s * 144], [366, 956, s * 140]], 6.5), [0.06, -0.12, s * 0.08], n);
    etiquette(api.part('23', zerk('y', [380, 1000, s * 140], 1), [0.06, 0.12, 0], n), 'graisseur', s > 0 ? 'C' : 'D'); // page 1.04 : C côté gauche, D côté droit (moteur)
  }
  for (const [x, i] of [[-106, 0], [-14, 1]]) {
    const n = { noLabel: i > 0 };
    api.part('14', oeil([x, 1040, 228], 104), [0, 0.14, 0.06], n);
    api.part('15', ecrEmbase(0.625, 'y', [x, 1106, 228]), [0, 0.24, 0.06], n);
    api.part('4', vis(0.625, 2.75, '-x', [x - 29, 1040, 228]), [-0.1, 0.1, 0.1], n);
    api.part('8', ecrFrein(0.625, 'x', [x + 29, 1040, 228]), [0.08, 0.1, 0.1], n);
  }
  for (const [x, d] of [[-196, -1], [38, 1]]) api.part('13', tu('x', 17.8, 13, x - 12, x + 12, 1036, -205, 'zinc', 28), [d * 0.08, 0.1, 0], { noLabel: d > 0 });
  api.part('22', souder(cy('x', 12.6, -268, 66, 1036, -205, 'steel', 28), to('x', [[0, 0], [12.6, 0], [8, 14], [0, 14]], 1036, -205, 'steel', 24, 66), bx(-268, -248, 1040, 1086, -219, -191, R, 2)), [-0.35, 0.1, 0]);
  api.part('6', beta(1, 'y', [58, 1036, -205], 30), [0.06, 0.2, 0]);
  return { view: { dir: [0.7, 0.75, -1.1] } };
};

// ------------------------------------------------------------------ vérin d'avance à deux étages (page 1.11)
export const verinAvance = (api, { enPlace = false } = {}) => {
  const y = YV, C = 80; // milieu du fût principal = bloc de la table
  const T = (prof, mat, seg = 40) => to('x', prof, y, 0, mat, seg);
  // Fût principal : tube, bossages, tourillons à rotule, orifices.
  api.part('2', souder(T([[63.5, C - 270], [74, C - 270], [74, C + 270], [63.5, C + 270]], 'black', 48), tu('x', 82, 74, C - 60, C + 60, y, 0, 'black', 44), bx(C - 26, C + 26, y + 60, y + 84, -40, 40, 'black', 6), [-1, 1].map((s) => cy('z', 16.9, s * 74, s * 118, C, y, 'steel', 24)),
    [-200, 200].map((d) => [bx(C + d - 24, C + d + 24, y - 24, y + 24, -92, -66, 'black', 5)])), [0, 0, 0]);
  const X0 = -510, X1 = 985; // tube central
  api.part('1', souder(T([[44.5, X0], [50.8, X0], [50.8, X1], [44.5, X1]], 'steel', 44), T([[50.8, 228], [62, 228], [62, 262], [50.8, 262]], 'steel', 40)), [0.3, 0, 0]);
  for (const [d, x] of [[-1, C - 270], [1, C + 270]]) {
    const q = (a, b) => (d > 0 ? [x + a, x + b] : [x - b, x - a]);
    const an = (Ro, ri, a, b, mat, seg) => tu('x', Ro, ri, ...q(a, b), y, 0, mat, seg || 40), n = { noLabel: d < 0 };
    api.part('23', souder(an(63.4, 51.4, -62, 0, 'gunmetal'), an(76, 51.4, 0, 14, 'gunmetal'), [0, 60, 120, 180, 240, 300].map((a) => cy('x', 5, ...q(13.6, 14.4), y + Math.sin(a * Math.PI / 180) * 66, Math.cos(a * Math.PI / 180) * 66, 'blackOxide', 6))), [d * 0.5, 0, 0], n);
    api.part('22', an(58, 50.9, 14.2, 18, 'rubber'), [d * 0.66, 0, 0], n);
    api.part('17', an(57.5, 50.9, -8, 2, 'rubber'), [d * 0.62, 0, 0], n);
    api.part('11', an(55, 50.95, -52, -14, 'brass'), [d * 0.58, 0, 0], n);
    api.part('15', an(66, 60, -68, -62.5, 'rubber'), [d * 0.44, 0, 0], n);
    api.part('12', tu('x', 63.3, 60, 245 + d * 13 - 4, 245 + d * 13 + 4, y, 0, 'cream', 40), [0.3 + d * 0.06, 0.16, 0], n);
    // Bouts du tube central.
    const xb = d > 0 ? X1 : X0, w = (a, b) => (d > 0 ? [xb + a, xb + b] : [xb - b, xb - a]);
    const bn = (Ro, ri, a, b, mat) => tu('x', Ro, ri, ...w(a, b), y, 0, mat, 36);
    api.part('26', souder(bn(44.4, 26, -58, 0, 'gunmetal'), bn(53, 26, 0, 12, 'gunmetal')), [d * 0.85, 0, 0], n);
    api.part('21', bn(31, 25.5, 12.2, 16, 'rubber'), [d * 1.0, 0, 0], n);
    api.part('16', bn(31, 25.5, -6, 2, 'rubber'), [d * 0.96, 0, 0], n);
    api.part('9', bn(29, 25.5, -48, -14, 'brass'), [d * 0.92, 0, 0], n);
    api.part('14', bn(46, 40, -64, -58.5, 'rubber'), [d * 0.8, 0, 0], n);
    api.part('10', tu('x', 44.4, 41, 925 + d * 13 - 3, 925 + d * 13 + 3, y, 0, 'cream', 36), [1.1 + d * 0.06, 0.16, 0], n);
    // Tiges de 2 po, écrous, contre-écrous, bagues, coudes du bout.
    const e0 = d < 0 ? -700 : 940, e1 = d < 0 ? 910 : 2330;
    api.part('24', souder(tu('x', 25.4, 11, e0, e1, y, 0, 'chrome', 34), d < 0 ? T([[11, -700], [23, -700], ...S.thread(24.6, -698, -622, { pitch: 3.2, maxTurns: 24 }), [25.5, -622], [25.5, -620], [11, -620]], 'steel', 30) : T([[11, 2205], [25.5, 2205], ...S.thread(24.6, 2206, 2328, { pitch: 3.2, maxTurns: 30 }), [23, 2330], [11, 2330]], 'steel', 30)), [d < 0 ? -0.9 : 1.6, 0, 0], n);
    const [f0, s0] = d < 0 ? [-650, -1] : [2248, 1];
    api.part('4', gr([memo('ecr128', () => S.nut(0.076, 0.038, 'zinc', { axis: 'x' }))], [f0 + s0 * 19, y, 0]), [d < 0 ? -1.0 : 1.9, 0, 0], n);
    api.part('3', gr([memo('ecr127', () => S.nut(0.07, 0.02, 'zinc', { axis: 'x' }))], [f0 + s0 * 49, y, 0]), [d < 0 ? -1.08 : 2.0, 0, 0], n);
    api.part('5', gr([bagueGSM()], [d < 0 ? -648 : 2246, y, 0], [0, 0, d < 0 ? 90 : -90]), [d < 0 ? -0.96 : 1.82, 0, 0], n);
    const bout = api.part('13', coude(12, s0 < 0 ? '-x' : 'x', [d < 0 ? -700 : 2330, y, 0], 180), [d < 0 ? -1.15 : 2.1, 0, 0], n);
    if (enPlace) api.add(capuchon(12, priseCoude(bout, 12))); // la page 1.11 ne dit pas ce que ces deux orifices reçoivent
    api.part('13', marquer(coude(12, '-z', [C + d * 200, y, -92], 90), d < 0 ? 'AVANCE_A' : 'AVANCE_B', 12), [0, 0.05, -0.25], { noLabel: true });
    // Bouchons, vis de blocage, rotules.
    api.part('6', cy('y', 15, y + 84, y + 92, C + d * 13, 0, 'blackOxide', 6), [d * 0.05, 0.2, 0], n);
    api.part('6', cy('z', 13, 66, 82, C + d * 200, y, 'blackOxide', 6), [d * 0.05, 0, 0.2], { noLabel: true });
    api.part('7', vis(0.5, 1.5, 'y', [C + d * 44, y + 80, 0]), [0, 0.28, 0], n);
    for (const s of [-1, 1]) api.part('8', vis(0.375, 1, 'y', [C + d * 90, y + 73, s * 10]), [0, 0.22, 0], { noLabel: d < 0 || s < 0 });
    api.part('20', gr([memo('gez', () => [to('z', [[17.6, -14], [22, -14], [26, 0], [22, 14], [17.6, 14]], 0, 0, 'steel', 32), to('z', [[25, -12], [28, -12], [28, 12], [25, 12], [26.4, 0]], 0, 0, 'gunmetal', 32)])], [C, y, d * 104]), [0, 0, d * 0.3], n);
  }
  api.part('19', tu('x', 63.4, 59.6, 239, 251, y, 0, 'gunmetal', 40), [0.3, 0.26, 0]);
  api.part('18', tu('x', 44.4, 40, 921, 929, y, 0, 'gunmetal', 36), [1.1, 0.26, 0]);
  api.part('25', T([[0, 900], [22, 900], [22, 905], [43.5, 905], [43.5, 945], [22, 945], [22, 960], [0, 960]], 'steel', 36), [1.1, 0, 0]);
  return { view: { dir: [0.35, 0.55, 1.1], section: { axis: 'z', pos: 0.5 } } };
};

// ------------------------------------------------------------------ vérin d'avance supérieur (page 1.12), rentré : 2 018 mm
export const bazooka = (api) => {
  const Y = 60, L = 2018, r = 41;
  const T = (prof, mat, seg = 40) => to('x', prof, Y, 0, mat, seg);
  const oeilX = 0;
  api.part('1', rotule(oeilX, Y), [-0.35, 0, 0]);
  api.part('15', gr([memo('jn1', () => S.nut(0.038, 0.014, 'zinc', { axis: 'x' }))], [72, Y, 0]), [-0.26, 0, 0]);
  api.part('13', souder(cy('x', 22.2, 104, 1890, Y, 0, 'chrome', 34), T([[0, 40], ...S.thread(12.4, 42, 104, { pitch: 1.8, maxTurns: 30 }), [22.2, 104], [0, 104]], 'zinc', 24)), [-0.18, 0, 0]);
  api.part('11', souder(tu('x', 38, 22.6, 122, 190, Y, 0, 'gunmetal', 40), tu('x', r + 1, 22.6, 112, 124, Y, 0, 'gunmetal', 40), bx(140, 176, Y + 34, Y + 48, -18, 18, 'gunmetal', 3)), [-0.1, 0.0, 0]);
  api.part('8', tu('x', 27, 22.4, 108, 112.5, Y, 0, 'rubber', 30), [-0.14, 0.12, 0]);
  api.part('6', tu('x', 28, 22.4, 126, 135, Y, 0, 'rubber', 30), [-0.12, 0.18, 0]);
  api.part('4', tu('x', 25, 22.4, 145, 158, Y, 0, 'cream', 30), [-0.1, 0.24, 0]);
  for (const [ref, x, h] of [['3', 180, 0.3], ['9', 186, 0.36]]) api.part(ref, S.torus(0.0385, 0.0018, 'rubber', { axis: 'x', pos: [x * k, Y * k, 0] }), [-0.08, h, 0]);
  // Fût noir, colliers clairs (bandes chromées de la page 1.12), fond et bossage.
  api.part('12', souder(T([[36.5, 124], [r, 124], [r, L - 46], [36.5, L - 46]], 'black', 48), T([[0, L - 52], [r, L - 52], [r, L - 49], [r - 2, L - 47], [r - 2, L - 44], [r, L - 42], [r, L], [0, L]], 'black', 44), cy('y', 15, Y + 38, Y + 50, L - 24, 0, 'black', 22), [[215, 258], [660, 708], [806, 858], [955, 1003]].map(([a, b]) => tu('x', r + 0.8, r - 1, a, b, Y, 0, 'steel', 48)), cy('x', 9, L, L + 26, Y, 0, 'zinc', 6)), [0, 0, 0]);
  api.part('10', jic(8, 'y', [158, Y + 48, 0]), [-0.1, 0.1, 0]);
  api.part('10', jic(8, 'y', [L - 24, Y + 50, 0]), [0.1, 0.1, 0], { noLabel: true });
  api.part('14', T([[0, 1890], [30, 1890], [31, 1892], [31, 1902], [35, 1902], [35.8, 1904], [35.8, 1944], [0, 1944]], 'steel', 38), [0.5, 0, 0]);
  api.part('7', tu('x', 36.4, 32, 1908, 1917, Y, 0, 'rubber', 38), [0.5, 0.16, 0]);
  api.part('5', tu('x', 36.4, 32, 1921, 1940, Y, 0, 'cream', 38), [0.5, 0.24, 0]);
  api.part('2', S.torus(0.0245, 0.0018, 'rubber', { axis: 'x', pos: [1.897, Y * k, 0] }), [0.5, 0.32, 0]);
  return { view: { dir: [-0.5, 0.45, 1.1], section: { axis: 'z', pos: 0.5 } } };
};
/** Embout à rotule 1 po PREMM-16-1 : œil en (x, y), tige vers +X. */
const rotule = (x, y, L = 62) => gr([memo(`premm${L}`, () => [to('z', [[25, -12], [33, -12], [35, -9], [35, 9], [33, 12], [25, 12]], 0, 0, 'zinc', 36), to('z', [[12.8, -17], [18, -17], [25.6, 0], [18, 17], [12.8, 17]], 0, 0, 'steel', 32), to('x', [[0, 28], [19, 28], [18, 40], [18, L], [0, L]], 0, 0, 'zinc', 28)])], [x, y, 0]);

// ------------------------------------------------------------------ réglage de l'œil du vérin supérieur (page 1.15)
export const reglage = (api) => {
  const Y = 78, G = 'zinc';
  api.part('2', souder(tXZ([[-210, -60], [-150, -125], [130, -125], [130, 125], [-150, 125], [-210, 60]], 0, 14, G, [[-120, -85, 10], [-120, 85, 10], [90, -85, 10], [90, 85, 10], oblong(0, -95, 70, 22, 0), oblong(0, 95, 70, 22, 0)]), [-1, 1].map((s) => [tXY([[-62, 14], ...arc(0, Y, 34, 160, 20, 12), [62, 14]], s * 27 - 6, s * 27 + 6, G, [[0, Y, 13]]), cord([[-60, 15, s * 35], [60, 15, s * 35]], 7, G)]), [-1, 1].flatMap((s) => [-40, 40].map((x) => vis(0.5, 1.5, 'y', [x, 14, s * 56])))), [0, 0, 0]);
  api.part('5', rotule(0, Y, 62), [0.25, 0.12, 0]);
  api.part('4', gr([memo('jn1', () => S.nut(0.038, 0.014, 'zinc', { axis: 'x' }))], [72, Y, 0]), [0.38, 0.12, 0]);
  api.part('1', souder(cy('z', 12.6, -58, 42, 0, Y, 'steel', 28), cy('z', 19, 42, 50, 0, Y, 'steel', 28)), [0, 0.12, 0.25]);
  api.part('3', beta(1, 'y', [0, Y, -48], 0), [0, 0.28, -0.1]);
  return { view: { dir: [0.8, 0.6, 1.1] } };
};

// ------------------------------------------------------------------ arrêt d'urgence à câble (pages 1.13, 1.13.1, 1.13.2)
// Flanc +Z (pages 1.13 et 1.13.2, photos de deux machines) : interrupteur vissé à plat sur sa plaque de la poutre, presse-étoupe dans
// l'encoche de la patte, câble tendu jusqu'à la plaque UM-064-960G prise sous les deux vis 3/4 × 5 du pied.
const YA = 826, ZA = 265;                       // axe de l'interrupteur (cotes du fabricant : corps 138 × 68 × 50, œil 29 devant)
const XB = 1406, XO = XB - 138 - 29;            // bout arrière du corps ; œil du levier
const TROU = [-818, 853, 245];                  // trou de la plaque d'attache
/** Bout du raccord 5406-12-8 de l'interrupteur (mm), repère de la poutre : départ du câble électrique d'une machine réelle. */
export const BOUT_ARRET = [XB + 96, YA, ZA];
export const garde = (api) => {
  api.part('14', api.sub('P025', { monte: true }), [0, 0, 0.35]);
  api.part('13', plaqueCable(), [-0.2, 0, 0.35]);
  return { view: { dir: [0.4, 0.5, 1.1] } };
};
const plaqueCable = () => tXY([[-885, 793], [-841, 793], [-841, 838], [-812, 838], ...arc(TROU[0], TROU[1], 15, -70, 70, 8), [-812, 868], [-841, 868], [-841, 918], [-885, 918]], 242, 248, 'red', [[-863, 893, 10], [-863, 818, 10], [TROU[0], TROU[1], 7]]);
/** monte : posé sur la foreuse (P023). Le support UM-064-907GG porte la serrure du garde-corps : sans garde-corps, il n'est pas monté. */
export const arretCable = (api, { monte = false } = {}) => {
  const jaune = 'yellow', X0 = XB - 138, xm = XB - 62, zf = ZA + 25, m = (l) => l.map((p) => p.map((v) => v * k));
  api.part('1', souder(bx(X0, XB, YA - 34, YA + 34, 239, zf - 6, jaune, 6), bx(X0 + 16, XB - 2, YA - 33, YA + 33, zf - 8, zf, jaune, 5),
    [-22, 22].map((d) => vis(0.25, 0.75, 'z', [X0 + 8, YA + d, zf - 6])), [[22, -26], [22, 26], [132, -26], [132, 26]].map(([a, b]) => cy('z', 4, zf, zf + 1.4, X0 + a, YA + b, 'zinc', 8)),
    bx(xm - 31, xm + 31, YA - 25, YA + 25, zf - 0.5, zf + 0.6, 'bleuRoi', 0), to('z', [[0, 0], [15, 0], [15, 6], [13, 8], [0, 8]], xm, YA, 'bleuRoi', 26, zf), tu('z', 19, 15.2, zf, zf + 5, xm, YA, 'black', 26),
    bx(xm - 28, xm - 23, YA + 2, YA + 18, zf + 0.5, zf + 1.4, 'yellow', 0), bx(xm + 23, xm + 26, YA - 9, YA + 9, zf + 0.5, zf + 1.4, 'green', 0),
    [0, 1, 2, 3].map((i) => to('x', [[0, 0], [20 - i * 2, 0], [21.5 - i * 2, 2], [20 - i * 2, 4], [0, 4]], YA, ZA, 'rubber', 24, X0 - 4 - i * 4)), cy('x', 7, XO + 8, X0 - 14, YA, ZA, 'zinc', 12), tu('z', 13, 6, ZA - 6, ZA + 6, XO, YA, 'zinc', 24)), [0, 0, 0.1]);
  // Câble gainé tendu entre l'œil et la plaque d'attache : boucle, cosse et deux serre-câbles à chaque bout.
  const A = new THREE.Vector3(...TROU), B = new THREE.Vector3(XO, YA, ZA), u = B.clone().sub(A).normalize(), pt = (t, dy = 0, dz = 0) => { const q = (t < 0 ? B : A).clone().addScaledVector(u, t); return [q.x, q.y + dy, q.z + dz]; };
  const serre = (t) => { const [x, y, z] = pt(t); return [bx(x - 6, x + 6, y - 9, y + 9, z - 5, z + 5, 'zinc', 2), cy('z', 2.6, z - 9, z + 9, x, y + 5, 'zinc', 8), ecr(0.1875, 'z', [x, y - 5, z + 5], 'zinc')]; };
  api.part('2', souder(S.tube(m([pt(24), pt(-24)]), 0.0032, 'bleuRoi', { seg: 4, radial: 8 }),
    S.tube(m([pt(78, 6), pt(30, 7, 1), pt(12, 5, 5), [TROU[0] + 2, TROU[1], 253], [TROU[0] - 4, TROU[1] - 2, 245], [TROU[0] + 4, TROU[1] - 3, 238], pt(14, -4, -3), pt(30)]), 0.0032, 'bleuRoi', { seg: 36, radial: 7 }),
    S.tube(m([pt(-78, 6), pt(-30, 7), pt(-10, 6, 6), [XO + 2, YA + 1, ZA + 10], [XO + 3, YA, ZA], [XO + 2, YA - 1, ZA - 10], pt(-12, -4, -5), pt(-30)]), 0.0032, 'bleuRoi', { seg: 36, radial: 7 }),
    [46, 70, -46, -70].map(serre)), [0, 0.1, 0.1]);
  // Bout arrière : presse-étoupe pris dans l'encoche de la patte (écrou devant, corps derrière), raccords.
  api.part('3', souder(cy('x', 11.5, XB, XB + 16, YA, ZA, 'plastic', 20), cy('x', 17, XB + 1, XB + 6, YA, ZA, 'plastic', 6), to('x', [[0, 14], [19, 14], [19, 30], [15, 42], [0, 44]], YA, ZA, 'lightGrey', 20, XB)), [0.1, 0, 0.1]);
  api.part('4', jic(8, 'x', [XB + 43, YA, ZA]), [0.18, 0, 0.1]);
  api.part('5', souder(cy('x', 15, XB + 60, XB + 76, YA, ZA, 'zinc', 6), to('x', [[0, 76], ...S.thread(13, 76, 96, { pitch: 1.8, maxTurns: 11 }), [0, 96]], YA, ZA, 'zinc', 20, XB)), [0.26, 0, 0.1]);
  if (!monte) {
    // Support UM-064-907GG : semelle boulonnée à la plaque à deux trous, deux jambes, tôle dressée à échancrure et deux boutonnières.
    const z1 = 413, ech = arc(800, 962, 46, 200, 340, 14);
    api.part('7', souder(tXY(rr(735, 891, 797, 841, 2), 240, 248, 'grey', [[775, 819, 7], [851, 819, 7]]), [743, 871].map((x) => bx(x, x + 12, 803, 835, 248, z1, 'grey', 1.5)),
      tXY([[704, 770], [894, 770], [894, 990], [886, 996], [862, 996], [ech.at(-1)[0], 962], ...[...ech].reverse(), [ech[0][0], 962], [738, 996], [712, 996], [704, 990]], z1, z1 + 6, 'grey', [oblong(776, 824, 78, 9, 90), oblong(806, 824, 78, 9, 90), [728, 952, 5], [872, 952, 5]]), tYZ(rr(372, 413, 776, 816, 3), 886, 894, 'grey')), [0, -0.05, 0.2]);
    api.part('8', jic(12, 'x', [894, 796, 390]), [0.12, 0, 0.2]);
    api.part('6', plaqueCable(), [-0.2, 0, 0.1]);
  }
  return { view: { dir: [0.5, 0.45, 1.1], cadre: { min: [0.68, 0.76, 0.22], max: [1.54, 1.0, 0.43] } } }; // cadré sur l'interrupteur et le support
};
/** Boîte de commande BJ-08 ouverte (page 1.13.1), avec ses quatre raccords traversants. */
export const boiteSecurite = (api) => {
  const Y0 = 24, W = 300, H = 240, D = 110;
  const G = 'grey';
  const bornes = [];
  for (let i = 0; i < 9; i++) { bornes.push(bx(-50 + i * 12, -39 + i * 12, 110, 172, 22, 50, 'cream', 1), cy('z', 2.6, 50, 51.2, -44.5 + i * 12, 122, 'zinc', 8), cy('z', 2.6, 50, 51.2, -44.5 + i * 12, 160, 'zinc', 8)); }
  const fils = ['red', 'copper', 'white', 'green', 'bleuRoi', 'yellow', 'orange', 'grey', 'black'].map((c, i) => [S.tube([[-44 + i * 12, 172, 36], [-40 + i * 11, 196, 40 + (i % 3) * 6], [-6 + i * 7, 214, 46 + (i % 2) * 9], [74 + i * 3, 206 - i * 4, 40 + (i % 4) * 7], [128, 150, 36 + (i % 3) * 5]].map((p) => p.map((v) => v * k)), 0.0021, c, { seg: 40, radial: 6 }), S.tube([[-44 + i * 12, 110, 36], [-48 + i * 11, 88, 40 + (i % 3) * 5], [-70 + i * 6, 70 + (i % 3) * 8, 44], [-126, 84 + (i % 3) * 58, 38]].map((p) => p.map((v) => v * k)), 0.0021, c, { seg: 40, radial: 6 })]);
  api.add(souder(tXY(rr(-W / 2, W / 2, Y0, Y0 + H, 6), 0, 3, G), [-1, 1].map((s) => bx(s * W / 2 - 1.5, s * W / 2 + 1.5, Y0, Y0 + H, 0, D, G, 1)), bx(-W / 2, W / 2, Y0, Y0 + 3, 0, D, G, 1), bx(-W / 2, W / 2, Y0 + H - 3, Y0 + H, 0, D, G, 1),
    tXY(rr(-W / 2 - 8, W / 2 + 8, Y0 - 8, Y0 + H + 8, 4), D - 3, D, G, [rr(-W / 2 + 8, W / 2 - 8, Y0 + 8, Y0 + H - 8, 3)]), tXY(rr(-128, 128, Y0 + 14, Y0 + H - 14, 2), 6, 9, 'white'), bx(-62, 70, 134, 148, 9, 22, 'zinc', 1), bornes, fils,
    [-1, 1].map((s) => [tXY(rr(s * 95 - 20, s * 95 + 20, 0, Y0 + 14, 4), -4, 0, G, [[s * 95, 10, 5]]), tXY(rr(s * 172 - 22, s * 172 + 22, 60, 230, 6), -4, 0, G, [[s * 180, 90, 5], [s * 180, 200, 5]])]),
    cy('x', 5, -120, 120, Y0 + H + 10, D + 2, 'zinc', 12)));
  // Couvercle relevé, joint, étiquette de certification.
  api.add(gr([souder(tXY(rr(-W / 2 - 8, W / 2 + 8, 0, H + 16, 4), 0, 4, G), [[-W / 2 - 7, -W / 2 - 4, 1, H + 15], [W / 2 + 4, W / 2 + 7, 1, H + 15]].map(([a, b, c, d]) => bx(a, b, c, d, 0, 18, G, 1)), bx(-W / 2 - 7, W / 2 + 7, 1, 4, 0, 18, G, 1), bx(-W / 2 - 7, W / 2 + 7, H + 12, H + 15, 0, 18, G, 1), tXY(rr(-W / 2 + 4, W / 2 - 4, 12, H + 4, 4), 4, 10, 'rubber', [rr(-W / 2 + 12, W / 2 - 12, 20, H - 4, 3)]), tXY(rr(-104, -56, 34, 150, 1), 4, 5, 'white'), S.at(S.cyl(0.026, 0.001, 'white', { axis: 'z' }), [-0.05, 0.19, 0.0046]))], [0, Y0 + H + 14, D - 2], [-12, 0, 0]));
  const trav = (t) => { const D2 = (t / 16) * po + 7; return memo(`trav${t}`, () => [cy('x', D2 * 0.62, -8, 6, 0, 0, 'brass', 6), to('x', [[0, 6], [D2 * 0.5, 6], ...S.thread(D2 * 0.5, 8, D2 * 1.2, { pitch: 1.8, maxTurns: 10 }), [D2 * 0.33, D2 * 1.4], [0, D2 * 1.4]], 0, 0, 'brass', 22), to('x', [[0, -D2 * 1.6], [D2 * 0.33, -D2 * 1.6], ...S.thread(D2 * 0.5, -D2 * 1.4, -8, { pitch: 1.8, maxTurns: 12 }), [0, -8]], 0, 0, 'brass', 22)]); };
  const cont = (t) => { const D2 = (t / 16) * po + 7; return memo(`contre${t}`, () => S.nut(D2 * 1.25 * k, 0.007, 'brass', { axis: 'x' })); };
  const xg = -W / 2 - 1.5;
  [[12, 86, 1], [12, 142, 0], [8, 200, 1]].forEach(([t, y, lab]) => {
    api.part(t === 12 ? '1' : '2', gr([trav(t)], [xg - 6, y, 56], [0, 180, 0]), [-0.12, 0, 0], { noLabel: !lab });
    api.part(t === 12 ? '3' : '4', gr([cont(t)], [xg + 7, y, 56]), [0.05, 0, 0.12], { noLabel: !lab });
  });
  api.part('1', gr([trav(12)], [W / 2 + 7.5, 142, 56]), [0.12, 0, 0], { noLabel: true });
  api.part('3', gr([cont(12)], [W / 2 - 5.5, 142, 56]), [-0.05, 0, 0.12], { noLabel: true });
  return { view: { dir: [-0.25, 0.3, 1.1] } };
};
