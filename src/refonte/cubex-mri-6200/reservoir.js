// P04 : réservoir hydraulique 10102600 (F10, F11). Repère : face arrière des flancs à x = 0, bas des pattes à y = 0, X vers le mât,
// Z positif côté réservoir de lubrification. Cuve de 39 po de large, face avant inclinée de 20° ; l'arrière est un
// caisson ouvert (la console s'y loge) : la paroi arrière de la cuve est 11 7/8 po en avant du bord des flancs.
import { S, G, T, P, PI, fondre, rr, arc, conge, bloc, hss, pliage, tourne, texte } from '../cubex-mri-5200/outils.js';
import { PO, cordon, bague, bagueDir, ecusson, soud, tz, tx, ty, vis } from './commun6200.js';

const m = 'red', ZF = 0.4953;        // dehors des flancs de 3/8 po
const Y0 = 0.081, Y1 = 0.843, XB = 0.844, XH = 0.562, XP = 0.302, YC = 0.854;
const PENTE = Math.atan2(XB - XH, Y1 - Y0);                      // 20,3°
/** Point de la face avant à la hauteur y (écart n vers l'avant). */
const face = (y, n = 0) => [XH + ((Y1 - y) / (Y1 - Y0)) * (XB - XH) + n * Math.cos(PENTE), y + n * Math.sin(PENTE)];
/** Pose sur la face avant : X local vers le bas de la pente, Y sort, Z = z machine. */
const surFace = (o, y, z, n = 0) => { const p = face(y, n); return P(o, [p[0], p[1], z], [0, 0, -(PI / 2 - PENTE)]); };

/** Bagues soudées aux flancs (F11) : centre au ras de la tôle, rayon, alésage, saillie, sens. */
export const BAGUES = {
  npt2: { x: 0.612, y: 0.214, z: ZF, r: 0.0345, ri: 0.0275, L: 1.125 * PO },
  npt112: { x: 0.444, y: 0.214, z: ZF, r: 0.0272, ri: 0.0222, L: 0.875 * PO },
  npt114: { x: 0.52, y: 0.697, z: ZF, r: 0.0238, ri: 0.0192, L: 0.8125 * PO },
  demi1: { x: 0.612, y: 0.324, z: ZF, r: 0.0137, ri: 0.0098, L: 0.5625 * PO },
  demi2: { x: 0.444, y: 0.324, z: ZF, r: 0.0137, ri: 0.0098, L: 0.5625 * PO },
  bride: { x: 0.59, y: 0.405, z: -ZF, r: 0.0215, ri: 0.0115, L: 0.0225, s: -1 },
};
const flanc = () => conge([[0, Y1], [0, Y0 + 0.012, 0.03], [0.07, Y0, 0.02], [XB, Y0], [XH, Y1]], 0, 5);

/** Bloc de collier Stauff rouge : embase, corps en deux moitiés, vis. Axe du tube selon X. */
function supportTube(x) {
  const z0 = -ZF, y = 0.132, g = G();
  g.add(T(S.box(0.05, 0.1, 0.0262, m, { r: 0.004 }), [x, y, z0 - 0.0131]), T(S.box(0.044, 0.094, 0.009, m, { r: 0.002 }), [x, y, z0 - 0.0305]));
  const demi = (s) => tx([[0, -0.042], [s * 0.0275, -0.042], [s * 0.0275, 0.042], [0, 0.042], ...arc(0, 0, 0.018, 90, s > 0 ? -90 : 270, 14)].map(([a, b]) => [a, b]), 0.03, m);
  g.add(T(demi(-1), [x, y, z0 - 0.0637]), T(demi(1), [x, y, z0 - 0.0625]));
  g.add(vis([[x, y + 0.03, z0 - 0.0912], [x, y - 0.03, z0 - 0.0912]], 0.0079, { axis: '-z' }));
  for (const s of [1, -1]) g.add(soud([[x - s * 0.026, y - 0.049, z0 - 0.002], [x - s * 0.026, y + 0.049, z0 - 0.002]], 0.007));
  g.add(soud([[x - 0.025, y + 0.051, z0 - 0.002], [x + 0.025, y + 0.051, z0 - 0.002]], 0.007));
  return g;
}
function boite() {
  const g = G(), zi = ZF - 0.0095;
  // flancs de 3/8 po, face avant, paroi arrière, fond, cadre du dessus
  for (const s of [1, -1]) {
    g.add(tz(flanc(), 0.0095, m, { z: s * (ZF - 0.00475), trous: [rr(0.012, 0.02, 0.002, 2, 0.04, 0.75)] }));
    g.add(tz([[0.015, Y1 - 0.038], [0.022, Y1 - 0.038], [0.022, Y1 - 0.012], [0.015, Y1 - 0.012]], 0.001, 'darkSteel', { z: s * (ZF - 0.004) }));
  }
  const Lf = Math.hypot(XB - XH, Y1 - Y0);
  g.add(T(S.box(Lf - 0.001, 0.0095, 2 * zi + 0.002, m, { r: 0.001 }), [(XH + XB) / 2 - 0.0046 * Math.cos(PENTE), (Y0 + Y1) / 2 - 0.0046 * Math.sin(PENTE), 0], [0, 0, -(PI / 2 - PENTE)]));
  g.add(bloc(XP, XP + 0.0095, Y0 + 0.001, Y1 - 0.001, -zi, zi, m), bloc(XP, XB - 0.004, Y0, Y0 + 0.0095, -zi, zi, m));
  g.add(bloc(0.0035, 0.045, Y1 - 0.0095, Y1, -zi, zi, m), bloc(0.0035, 0.013, Y1 - 0.045, Y1, -zi, zi, m), bloc(XP - 0.045, XP + 0.045, Y1 - 0.0095, Y1, -zi, zi, m), bloc(XH - 0.05, XH - 0.004, Y1 - 0.0095, Y1, -zi, zi, m));
  // cordons des arêtes
  for (const s of [1, -1]) {
    const z = s * (ZF - 0.0095);
    g.add(soud([[...face(Y0 + 0.003, 0.0005), z], [...face(Y1 - 0.003, 0.0005), z]], 0.0075), soud([[XP - 0.001, Y0 + 0.012, s * zi], [XP - 0.001, Y1 - 0.012, s * zi]], 0.0075), soud([[XP + 0.004, Y0 - 0.0002, z], [XB - 0.004, Y0 - 0.0002, z]], 0.006));
  }
  // bagues soudées, bride 1/2 NPT sur sa plaque, bouchon de vidange dessous (F11 : 1 1/8 po)
  for (const [k, b] of Object.entries(BAGUES)) if (k !== 'bride') g.add(bague([b.x, b.y, b.z], b.r, b.ri, b.L));
  const br = BAGUES.bride;
  g.add(tz(rr(6 * PO, 5 * PO, 0.004, 2, br.x, br.y), 0.0065, m, { z: -ZF - 0.0032, trous: [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [br.x + a * 0.07, br.y + b * 0.057, 0.0032]) }));
  g.add(T(G(T(S.lathe([[0.0115, 0], [0.032, 0], [0.032, 0.007], [0.0225, 0.0085], [0.0215, 0.0155], [0.0135, 0.0158], [0.0115, 0.014]], m, { seg: 40 }), null, [-PI / 2, 0, 0]), T(S.cyl(0.0117, 0.002, 'darkSteel', { axis: 'z', seg: 24 }), [0, 0, -0.004]), T(cordon(0.033, 0.006, m, 'z'), [0, 0, -0.0005])), [br.x, br.y, -ZF - 0.0066]));
  for (const s of [1, -1]) g.add(soud([[br.x - 0.075, br.y + s * 0.0645, -ZF - 0.002], [br.x + 0.075, br.y + s * 0.0645, -ZF - 0.002]], 0.006));
  g.add(bagueDir([0.58, Y0, 0], [0, -1, 0], 0.0137, 0.0098, 1.125 * PO), T(S.nut(0.02, 0.012, 'zinc'), [0.58, Y0 - 1.125 * PO - 0.004, 0]));
  // pattes et poignées 10061610 : U plats de 1/2 po, l'un sous la cuve (pattes percées), l'autre sous le couvercle
  const U = (y0, h, mir) => { const z0 = -0.381, z1 = 0.114, b = 0.039, q = (z, y) => [z, mir ? y0 + h - y : y0 + y]; return tx(conge([[...q(z0, 0), 0.008], [...q(z0 + b, 0), 0.008], [...q(z0 + b, h - b), 0.02], [...q(z1 - b, h - b), 0.02], [...q(z1 - b, 0), 0.008], [...q(z1, 0), 0.008], [...q(z1, h), 0.026], [...q(z0, h), 0.026]], 0, 5), 0.0127, m, { x: XP - 0.0064, trous: [[...q(z0 + 0.0195, 0.013), 0.005], [...q(z1 - 0.0195, 0.013), 0.005]] }); };
  g.add(U(0, 0.119, false), U(0.7, 0.119, true));
  g.add(soud([[XP - 0.0135, 0.1205, -0.35], [XP - 0.0135, 0.1205, 0.085]], 0.0065), soud([[XP - 0.0135, 0.739, -0.33], [XP - 0.0135, 0.739, 0.06]], 0.0065));
  // deux cornières d'assise 10061624 : 3 1/8 × 3 × 1/4 po, 27 po, trois trous
  for (const x of [0.425, 0.793]) g.add(tz(pliage([[x - 0.073, Y0 - 0.0033], [x - 0.0033, Y0 - 0.0033], [x - 0.0033, 0.0005]], 0.0064, 0.007), 27.2 * PO, m, { z: -0.0055 }), ...[-0.305, 0, 0.305].map((z) => T(S.ring(0.011, 0.0068, 0.0004, 'darkSteel', { axis: 'x' }), [x + 0.0001, 0.033, z])), soud([[x - 0.074, Y0 - 0.003, -0.3], [x - 0.074, Y0 - 0.003, 0.3]], 0.0065));
  // supports de tube 10061632, flanc -Z
  g.add(supportTube(0.294), supportTube(0.731));
  // plaques taraudées de la face avant : 10061613 (6 1/2 po), 10061614 (5 po), plats de coin MR000030-03
  for (const [y, z, l, t] of [[0.5375, -0.109, 6.5, [-0.058, 0.018, 0.057]], [0.191, -0.109, 6.5, [-0.058, 0.018, 0.057]], [0.611, -0.3555, 5, [-0.056, -0.034, 0.037, 0.058]], [0.357, -0.3555, 5, [-0.056, -0.034, 0.037, 0.058]]]) {
    const w = l > 6 ? 0.038 : 0.0265, r = l > 6 ? 0.0042 : 0.0026;
    g.add(surFace(G(T(ty(rr(w, l * PO, 0.003, 2), 0.0095, m, { trous: t.map((a) => [0, a, r]) }), [0, 0.0048, 0]), soud([[-w / 2, 0.001, -l * PO / 2], [-w / 2, 0.001, l * PO / 2]], 0.0055), soud([[w / 2, 0.001, -l * PO / 2], [w / 2, 0.001, l * PO / 2]], 0.0055)), y, z));
  }
  for (const s of [1, -1]) g.add(surFace(G(T(ty(rr(5.98 * PO, 1.95 * PO, 0.004, 2), 0.0095, m, { trous: [[-0.063, 0, 0.0052], [0.063, 0, 0.0052]] }), [0, 0.0048, 0]), ...[1, -1].map((q) => soud([[-0.074, 0.001, q * 0.0252], [0.074, 0.001, q * 0.0252]], 0.006))), Y1 - 0.0735, s * (ZF - 0.025)));
  // console 10061628 de la pompe à eau : dessus ajouré, deux goussets, patte percée ; chape 10061612
  const xs = face(0.662)[0], xe = 0.899, zA = 0.019, zB = 0.419, ys = 0.662;
  g.add(ty(conge([[xs - 0.002, zA], [0.835, zA], [0.835, 0.255, 0.008], [xe, 0.255, 0.012], [xe, zB - 0.014, 0.01], [0.86, zB, 0.004], [xs - 0.002, zB]], 0, 4), 0.0066, m, { y: ys, trous: [rr(0.063, 0.182, 0.01, 4, 0.7365, 0.169), rr(0.13, 0.073, 0.01, 4, 0.786, 0.3225), ...[[0.686, 0.057], [0.7875, 0.057], [0.686, 0.165], [0.7875, 0.165], [0.702, 0.286], [0.873, 0.286], [0.702, 0.384], [0.873, 0.384], [0.871, 0.323]].map(([a, b]) => [a, b, 0.0068])] }));
  const [fx, fy] = face(0.53, 0.001);
  for (const z of [zA + 0.0033, zB - 0.0033]) {
    g.add(tz(conge([[xs, ys - 0.002], [fx, fy, 0.004], [fx + 0.015, fy], [0.862, 0.638, 0.01], [0.862, ys - 0.002]], 0, 4), 0.0066, m, { z, trous: [conge([[0.671, 0.626, 0.006], [0.698, 0.556, 0.006], [0.796, 0.62, 0.006], [0.794, 0.627, 0.004]], 0, 4)] }));
    g.add(soud([[...face(0.535, 0.002), z + 0.004], [...face(0.658, 0.002), z + 0.004]], 0.006));
  }
  g.add(soud([[xs + 0.002, ys + 0.004, zA], [xs + 0.002, ys + 0.004, zB]], 0.007));
  g.add(tx(conge([[0.31, ys], [0.351, ys], [0.351, 0.582, 0.006], [0.31, 0.582, 0.006]], 0, 4), 0.0066, m, { x: xe - 0.0038, trous: [[0.3305, 0.6, 0.0095]] }));
  g.add(surFace(G(T(S.box(0.036, 0.006, 0.076, m, { r: 0.001 }), [0, 0.003, 0]), ...[-0.035, 0.035].map((z) => tz(conge([[-0.018, 0.002], [0.018, 0.002], [0.018, 0.043, 0.004], [0.007, 0.043, 0.003], [0.007, 0.022], [-0.006, 0.022], [-0.006, 0.043, 0.003], [-0.018, 0.043, 0.004]], 0, 3), 0.006, m, { z })), soud([[-0.018, 0.001, -0.038], [-0.018, 0.001, 0.038]], 0.0055)), 0.508, 0.33));
  // plaque en X 10111801 et sa tablette, sur la paroi arrière
  const X = [[[0.225, 0.291], [0.225, 0.421], [0.325, 0.3555]], [[0.4665, 0.291], [0.4665, 0.421], [0.355, 0.3555]], [[0.238, 0.4385], [0.439, 0.4385], [0.339, 0.367]], [[0.238, 0.272], [0.439, 0.272], [0.339, 0.344]]].map((t) => conge(t.map(([y, z]) => [z, y, 0.006]), 0, 4));
  g.add(tx(rr(0.191, 0.351, 0.004, 3, 0.3555, 0.3145), 0.0066, m, { x: XP - 0.0034, trous: [...X, ...[[0.282, 0.48], [0.429, 0.48], [0.282, 0.198], [0.429, 0.198]].map(([a, b]) => [a, b, 0.0036])] }));
  g.add(ty(conge([[XP - 0.004, 0.27], [XP - 0.09, 0.285, 0.05], [XP - 0.151, 0.285, 0.008], [XP - 0.151, 0.426, 0.008], [XP - 0.09, 0.426, 0.05], [XP - 0.004, 0.44]], 0, 6), 0.0066, m, { y: 0.142, trous: [[XP - 0.078, 0.3555, 0.028]] }), soud([[XP - 0.007, 0.1465, 0.272], [XP - 0.007, 0.1465, 0.438]], 0.0065));
  for (const s of [1, -1]) g.add(soud([[XP - 0.002, 0.15, 0.3555 + s * 0.0965], [XP - 0.002, 0.48, 0.3555 + s * 0.0965]], 0.005));
  // fourreaux de fourche en U au bas des flancs (1/4 po)
  for (const s of [1, -1]) g.add(tz(pliage([[0.108, 0.291], [0.0095, 0.291], [0.0095, 0.2015], [0.108, 0.2015]], 0.0064, 0.009), 0.072, m, { z: s * (ZF + 0.036) }), soud([[0.02, 0.2955, s * (ZF + 0.001)], [0.106, 0.2955, s * (ZF + 0.001)]], 0.0055), soud([[0.02, 0.197, s * (ZF + 0.001)], [0.106, 0.197, s * (ZF + 0.001)]], 0.0055));
  // autocollants du constructeur sur les flancs (photos)
  g.add(T(ecusson(0.3), [0.4, 0.55, -ZF - 0.0008], [0, PI, 0]));
  return g;
}
const YV = Y1 + 0.0112;
function boulonsCouvercle(l) { return vis(l.map(([x, z]) => [x, YV - 0.0008, z]), 0.0095); }
/** Couvercle : tôle de 3/8 po sur son joint. */
const couvercle = (x0, x1, trous) => G(ty(rr(x1 - x0, 0.978, 0.006, 4, (x0 + x1) / 2, 0), 0.0092, m, { y: Y1 + 0.0062, trous }), ty(rr(x1 - x0 - 0.004, 0.974, 0.004, 2, (x0 + x1) / 2, 0), 0.0018, 'rubber', { y: Y1 + 0.0009 }));

/** Chevalet 26042150 : tôle de 3/8 po pliée en portique, casquette relevée, évidements, deux semelles boulonnées. */
function chevalet() {
  const z0 = -0.348, z1 = 0.154, ym = 1.153, e = 0.0095, g = G(), y0 = YV - 0.001;
  const joue = conge([[0.083, y0 + 0.009], [0.146, y0 + 0.009], [0.146, 1.062, 0.03], [0.213, 1.112, 0.03], [0.213, ym - 0.002], [0.013, ym - 0.002, 0.004], [0.013, 0.957, 0.026], [0.083, 0.94, 0.03]], 0, 6);
  for (const z of [z0 + e / 2, z1 - e / 2]) g.add(tz(joue, e, m, { z, trous: [rr(0.057, 0.14, 0.018, 5, 0.0545, 1.035)] }));
  const L = z1 - z0;
  g.add(tz(pliage([[0.0175, 1.108], [0.0175, ym - e / 2], [0.3, ym - e / 2], [0.348, ym - 0.021]], e, 0.01), L - 0.004, m, { z: (z0 + z1) / 2 }));
  for (const z of [z0 + e, z1 - e]) g.add(soud([[0.03, ym - e - 0.001, z], [0.205, ym - e - 0.001, z]], 0.007));
  for (const [z, s] of [[z0, -1], [z1, 1]]) {
    g.add(ty(conge([[0.064, z - s * 0.012], [0.165, z - s * 0.012], [0.165, z + s * 0.052, 0.008], [0.064, z + s * 0.052, 0.008]], 0, 4), 0.0095, m, { y: y0 + 0.0048 }));
    g.add(vis([[0.079, y0 + 0.0095, z + s * 0.035], [0.15, y0 + 0.0095, z + s * 0.035]], 0.0095), soud([[0.085, y0 + 0.0105, z + s * 0.001], [0.144, y0 + 0.0105, z + s * 0.001]], 0.007));
  }
  return g;
}
/** Gros bouchon moulé noir, à seize cannelures (photo 3 d'une 6200) ; r : rayon au dehors. */
const bouchon = (r, h = r * 0.95) => { const n = 16, c = Array.from({ length: n * 4 }, (_, i) => { const a = (i / (n * 4)) * 2 * PI, q = i % 4 < 2 ? r : r * 0.915; return [q * Math.cos(a), q * Math.sin(a)]; }); return G(ty(c, h * 0.86, 'plastic', { y: h * 0.45, bevel: 0.0015 }), tourne([[0, 0], [r * 0.93, 0], [r * 0.93, h * 0.06], [r * 0.88, h * 0.06], [r * 0.88, h * 0.9], [r * 0.84, h * 0.97], [r * 0.72, h], [r * 0.7, h * 0.97], [0, h * 0.965]], 'plastic', 'y', undefined, 40)); };
function lubrification(pompe) {
  const m = 'red';   // rouge sur la vraie 6200 (photo 3 : réservoir luisant, bouchon noir cannelé, étiquette et grand écusson) ; noir sur la 5200
  const x0 = 0.012, x1 = 0.393, y0 = 0.346, y1 = 0.781, zp = ZF + 0.0006, z1 = 0.6715, g = G();
  // plaque de fixation à deux oreilles, quatre boulons 3/8
  const o = [[x0, 0.341], [0.09, 0.341], [0.102, 0.334, 0.01], [0.118, 0.306, 0.012], [0.286, 0.306, 0.012], [0.302, 0.334, 0.01], [0.315, 0.341], [x1, 0.341], [x1, 0.793], [0.315, 0.793], [0.302, 0.8, 0.01], [0.286, 0.828, 0.012], [0.118, 0.828, 0.012], [0.102, 0.8, 0.01], [0.09, 0.793], [x0, 0.793]];
  g.add(tz(conge(o, 0, 5), 0.0048, m, { z: zp + 0.0026 }), vis([[0.127, 0.325], [0.279, 0.325], [0.127, 0.808], [0.279, 0.808]].map(([a, b]) => [a, b, zp + 0.005]), 0.0095, { axis: 'z' }));
  // caisse pliée à arêtes soudées, couvercle débordant
  g.add(tz(rr(x1 - x0 - 0.008, y1 - y0, 0.007, 4, (x0 + x1) / 2, (y0 + y1) / 2), z1 - zp - 0.005, m, { z: (z1 + zp + 0.005) / 2 }));
  g.add(bloc(x0 - 0.001, x1 + 0.001, y1 - 0.001, y1 + 0.0055, zp + 0.005, z1 + 0.005, m, 0.0015));
  for (const x of [x0 + 0.004, x1 - 0.004]) g.add(soud([[x, y0 + 0.006, z1 - 0.0005], [x, y1 - 0.004, z1 - 0.0005]], 0.0055, m));
  g.add(soud([[x0 + 0.01, y0, z1 - 0.0005], [x1 - 0.01, y0, z1 - 0.0005]], 0.0055, m));
  // remplissage, évent, vidange
  g.add(T(G(tourne([[0.03, -0.001], [0.034, -0.001], [0.034, 0.012], [0.03, 0.012]], m, 'y', undefined, 32), T(bouchon(0.052), [0, 0.011, 0])), [0.095, y1 + 0.0055, 0.588]));
  if (!pompe) g.add(T(G(S.nut(0.026, 0.012, 'zinc'), T(S.cyl(0.009, 0.016, 'zinc', { seg: 16 }), [0, 0.012, 0]), tourne([[0, 0.018], [0.015, 0.018], [0.016, 0.022], [0.016, 0.034], [0.012, 0.04], [0, 0.041]], 'zinc', 'y', undefined, 24)), [0.33, y1 + 0.0115, 0.588]));
  g.add(T(G(T(S.cyl(0.03, 0.01, m, { seg: 32 }), [0, -0.005, 0]), T(cordon(0.031, 0.005, m), [0, -0.001, 0]), T(S.nut(0.026, 0.012, 'zinc'), [0, -0.0155, 0]), T(S.cyl(0.0078, 0.01, 'zinc', { seg: 4 }), [0, -0.025, 0])), [0.338, y0, 0.619]));
  // étiquettes (photo du réservoir d'huile du marteau)
  g.add(T(etiquetteHuile(0.09), [0.075, 0.728, z1 + 0.0008]), T(ecusson(0.29), [0.203, 0.565, z1 + 0.0008]));
  return g;
}
const etiquetteHuile = (w) => { const g = G(texte('', w, w * 0.66, { cadre: true })); g.add(T(texte('ROCK DRILL', w * 0.86, w * 0.2, { cadre: false }), [0, w * 0.13, 0.0004]), T(texte('OIL', w * 0.4, w * 0.2, { cadre: false }), [0, -w * 0.12, 0.0004])); return g; };
/** Indicateur de niveau à deux fenêtres (8 : 2510012), face vers -X, thermomètre et vanne de purge au bas. */
function niveauLub() {
  const x = 0.0115, z = 0.612, y0 = 0.448, y1 = 0.708, g = G(), a = 'castAlu';
  g.add(tx(rr(0.031, y1 - y0, 0.004, 3, z, (y0 + y1) / 2), 0.016, a, { x: x - 0.0085, trous: [rr(0.017, 0.082, 0.004, 3, z, 0.628), rr(0.017, 0.082, 0.004, 3, z, 0.53)] }));
  for (const y of [0.628, 0.53]) g.add(T(S.box(0.004, 0.08, 0.0165, 'glass'), [x - 0.0125, y, z]), T(S.box(0.003, 0.08, 0.0165, 'white'), [x - 0.003, y, z]), T(S.box(0.002, y > 0.6 ? 0.03 : 0.08, 0.0145, 'lampAmber'), [x - 0.0055, y > 0.6 ? y - 0.025 : y, z]), T(S.cyl(0.0022, 0.078, 'lampRed', { seg: 10 }), [x - 0.007, y, z + 0.004]));
  g.add(vis([[x - 0.0165, y1 - 0.0125, z], [x - 0.0165, y0 + 0.0125, z]], 0.0095, { axis: '-x' }));
  g.add(T(S.cyl(0.0085, 0.024, 'brass', { seg: 18 }), [x - 0.0085, y0 - 0.011, z]), T(S.nut(0.02, 0.009, 'brass'), [x - 0.0085, y0 - 0.026, z]), T(S.cyl(0.0085, 0.02, 'brass', { seg: 18 }), [x - 0.0085, y0 - 0.038, z]), T(S.cyl(0.006, 0.03, 'brass', { axis: 'z', seg: 14 }), [x - 0.0085, y0 - 0.036, z - 0.02]), T(S.nut(0.013, 0.009, 'brass', { axis: 'z' }), [x - 0.0085, y0 - 0.036, z - 0.034]));
  return g;
}
/** pompe : la pompe d'huile F11.20 est montée sur le réservoir de lubrification (vue d'ensemble). */
export const P04 = (api, { pompe = false } = {}) => {
  const pt = (ref, o, e, opt) => api.part(ref, fondre(o), e, opt);
  pt(3, boite(), [0, 0, 0], { labelAt: [0.7, 0.45, 0.2] });
  // 2 et 1 : couvercles arrière et avant, boulons 3/8 (rep. 9), étriers des phares soudés au couvercle avant
  const c2 = couvercle(0.007, 0.302, []);
  for (const z of [-0.305, -0.173]) c2.add(bloc(0.036, 0.162, YV - 0.001, YV + 0.0085, z - 0.019, z + 0.019, m, 0.0015));
  for (const z of [-0.095, 0.035]) c2.add(bloc(0.036, 0.136, YV - 0.001, YV + 0.0085, z - 0.019, z + 0.019, m, 0.0015));
  for (const x of [0.0475, 0.238]) c2.add(bloc(x - 0.0125, x + 0.0125, YV - 0.001, YV + 0.0085, 0.07, 0.146, m, 0.0015));
  c2.add(boulonsCouvercle([[0.025, 0.476], [0.157, 0.476], [0.289, 0.476], [0.289, 0.238], [0.289, 0], [0.289, -0.238], [0.289, -0.476], [0.157, -0.476], [0.025, -0.476]]));
  pt(2, c2, [-0.12, 0.28, 0], { labelAt: [0.1, 0.87, 0.35] });
  const c1 = couvercle(0.308, 0.56, []);
  c1.add(boulonsCouvercle([...[0.476, 0.317, 0.159, 0, -0.159, -0.318, -0.476].flatMap((z) => [[0.321, z], [0.548, z]]), [0.434, 0.476], [0.434, -0.476]]));
  for (const s of [1, -1]) c1.add(T(tx(pliage([[-0.0605, 0], [-0.0605, 0.086], [0.0605, 0.086], [0.0605, 0]], 0.0064, 0.012), 0.089, m), [0.4655, YV - 0.001, s * 0.3875]), T(S.ring(0.011, 0.0068, 0.0006, 'darkSteel'), [0.4655, YV + 0.0885, s * 0.3875]), soud([[0.422, YV, s * 0.3235], [0.509, YV, s * 0.3235]], 0.006), soud([[0.422, YV, s * 0.4515], [0.509, YV, s * 0.4515]], 0.006));
  // reniflard-remplissage sur le trou Ø 2 1/4 po
  c1.add(T(G(T(S.cyl(0.04, 0.006, 'zinc', { seg: 36 }), [0, 0.003, 0]), vis(arc(0, 0, 0.0335, 0, 300, 5).map(([a, b]) => [a, 0.006, b]), 0.005, { rondelle: false }), tourne([[0, 0.006], [0.028, 0.006], [0.028, 0.02], [0.039, 0.024], [0.0405, 0.028], [0.0405, 0.056], [0.036, 0.063], [0, 0.065]], 'zinc', 'y', undefined, 36)), [0.434, YV - 0.001, 0.235]));
  pt(1, c1, [0.12, 0.28, 0], { labelAt: [0.45, 0.87, 0.05] });
  pt(6, chevalet(), [-0.1, 0.5, 0], { labelAt: [0.2, 1.155, -0.1] });
  pt(7, lubrification(pompe), [0, 0, 0.4], { labelAt: [0.3, 0.6, 0.68] });
  pt(8, niveauLub(), [-0.3, 0, 0.4]);
  // 4 : indicateur de niveau d'huile à deux vis (coupe A-A)
  pt(4, T(G(tz(rr(0.031, 0.161, 0.0152, 8), 0.02, 'plastic', { z: 0.0105, trous: [rr(0.014, 0.088, 0.006, 5, 0, 0)] }), T(S.box(0.0138, 0.0875, 0.004, 'glass'), [0, 0, 0.0175]), T(S.box(0.0138, 0.0875, 0.004, 'white'), [0, 0, 0.004]), T(S.box(0.0125, 0.052, 0.0024, 'lampAmber'), [0, -0.017, 0.0074]), ...[0.02, -0.02].map((y) => T(S.box(0.013, 0.0014, 0.001, 'red'), [0, y, 0.0092])), vis([[0, 0.0645, 0.0205], [0, -0.0645, 0.0205]], 0.0095, { axis: 'z', rondelle: false })), [0.444, 0.6595, ZF]), [0, 0, 0.28]);
  // 5 : équerre 10280401 boulonnée au flanc (rep. 10), tablette à six lumières
  const eq = G(tz(conge([[0.529, 0.603, 0.004], [0.628, 0.603, 0.004], [0.628, 0.633, 0.004], [0.663, 0.7, 0.03], [0.663, 0.731], [0.581, 0.731], [0.578, 0.685, 0.05], [0.55, 0.645, 0.01], [0.529, 0.632, 0.004]], 0, 5), 0.0064, m, { z: ZF + 0.0037 }),
    ty(rr(0.083, 0.15, 0.007, 4, 0.6215, ZF + 0.0755), 0.0064, m, { y: 0.7285, trous: [0.04, 0.098].flatMap((z) => [-0.026, 0, 0.026].map((x) => rr(0.0075, 0.021, 0.0035, 3, 0.6215 + x, ZF + 0.015 + z))) }), vis([[0.543, 0.618, ZF + 0.0069], [0.613, 0.618, ZF + 0.0069]], 0.0095, { axis: 'z' }), soud([[0.584, 0.7245, ZF + 0.0075], [0.66, 0.7245, ZF + 0.0075]], 0.005));
  pt(5, eq, [0.15, 0.1, 0.3]);
  return { view: { dir: [1.0, 0.6, 1.0] } };
};
/** Colliers Stauff bleus de 2 po portés par deux tubes carrés, flanc -Z du réservoir, repère de P04 (modèle SolidWorks, photos). */
export function colliersReservoir() {
  const y = 0.7605;
  return [0.0315, 0.5265].map((x) => {
    const g = G();
    g.add(hss([x, y, -ZF], [x, y, -0.638], 0.051, 0.153, m, { t: 0.006 }), T(S.box(0.046, 0.142, 0.009, m, { r: 0.002 }), [x, y, -0.6425]));
    for (const s of [1, -1]) g.add(T(tx([[0, -0.0575], [s * 0.0505, -0.0575], [s * 0.0505, 0.0575], [0, 0.0575], ...arc(0, 0, 0.0302, 90, s > 0 ? -90 : 270, 18)], 0.044, 'blue'), [x, y, -0.6975 + s * 0.0008]));
    g.add(T(S.box(0.046, 0.142 * 0.82, 0.005, 'zinc', { r: 0.002 }), [x, y, -0.7515]), vis([[x, y + 0.0445, -0.754], [x, y - 0.0445, -0.754]], 0.0111, { axis: '-z' }));
    g.add(soud([[x - 0.0265, y - 0.07, -ZF - 0.002], [x - 0.0265, y + 0.07, -ZF - 0.002]], 0.007), soud([[x + 0.0265, y - 0.07, -ZF - 0.002], [x + 0.0265, y + 0.07, -ZF - 0.002]], 0.007));
    return fondre(g);
  });
}
