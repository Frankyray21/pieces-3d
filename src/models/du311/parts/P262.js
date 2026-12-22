// P262 — Trousse de filtres déportés Deutz CX011230 rév. 6 (page 262) :
// « DEUTZ UG REMOTE FILTER KIT D914L04 », repère 10 de P256. Les filtres
// quittent le moteur pour une cornière accessible (P256 rep. 8, posée en
// travers sur le carter de volant) : filtre à huile déporté (trousse P264,
// rep. 7) et filtre à gazole (8) sous sa tête sur l'équerre à gousset (9).
// Deux flexibles de gazole de 3 pi (1) à œils de banjo relient la tête (orifice
// du dessus et bossage +Z, vis creuses 2) à la console de filtre à gazole du
// moteur (vis creuses du moteur, P260 rep. 9) ; bouchons (4) dans les deux
// autres bossages ; joints (3) de part et d'autre de chaque œil et sous les
// bouchons ; vis de purge (5) et son joint (6) sur la tête.
// Visserie : 10 (5/16 × 3/4, rondelles Grower 13) — deux sous la languette de
// la patte P264 rep. 4, deux de la tête de gazole sous l'équerre 9 ;
// 11 (5/16 × 1, rondelles 13, écrous 15) — aile de la patte P264 sur la
// cornière ; 12 (3/8 × 1 1/4, rondelles 14, écrous 16) — équerre 9 sur la
// cornière.
// Repère : repère moteur ENG (_moteur_surpresseur.js) — trousse posée sur le
// moteur, insérée à l'origine par P256 : origine sur l'axe du vilebrequin au
// plan SAE du carter de volant, +X vers la soufflante, Y haut, +Z côté
// injection. Cornière (P256 rep. 8) : aile verticale de x = flangeX à
// flangeX + 6 mm ; tête d'huile en z = oilZ, tête de gazole en z = fuelZ,
// dessus des têtes à y = headTopY. Encombrement ≈ 0.62 (X) × 0.71 (Y) × 0.30 (Z) m.
// Cotes : vis de la liste ; flexibles de gazole Ø 15 mm ext. ; cartouche de
// gazole Ø 80 × 140 mm (Deutz) ; le reste d'après les proportions de la page 262.
// Joints (3) : dix à la liste, huit aux quatre œils et un sous chaque bouchon 4.
import { ENG, IN } from './_moteur_surpresseur.js';
import { banjo, boyau } from './_boyaux.js';

export default function P262(api, { chassis = false } = {}) {
  const { box, cyl, lathe, plate, extrude, bolt, nut, washer, merged, at, group } = api.S;
  const P = (ref, obj, e) => api.part(ref, obj, e);
  const F = ENG.filters;
  const FX = F.flangeX, HT = F.headTopY, HX = F.axisX, HZ = F.fuelZ, OZ = F.oilZ;

  // 7 — trousse de filtre à huile déporté (même repère moteur).
  P('7', api.sub('P264'), [0, 0, 0]);

  // 9 — équerre de gazole : aile verticale contre la cornière, plateau qui coiffe l'arrière de la tête (deux vis 10),
  // gousset triangulaire ; la tête de filtre fait corps avec elle : bossage d'orifice au centre du dessus, trois
  // bossages sur les côtés (−Z, −X et +Z), petit bossage de purge (page 262).
  const shelf = at(plate(0.05, 0.07, 0.006, 'black', { holes: [[-0.01, -0.024, 0.004], [-0.01, 0.024, 0.004]] }), [FX - 0.006 - 0.025, HT + 0.003, HZ]);
  const wing = box(0.006, 0.1, 0.07, 'black', { r: 0.001, pos: [FX - 0.003, HT + 0.02, HZ] });
  const gus = extrude([[0, 0], [-0.034, 0], [0, 0.06]], 0.006, 'black');
  gus.position.set(FX - 0.006, HT + 0.006, HZ);
  const headBody = lathe([[0.01, HT - 0.05], [0.04, HT - 0.05], [0.046, HT - 0.044], [0.046, HT - 0.004], [0.042, HT], [0.01, HT]], 'castAlu', { seg: 32, pos: [HX, 0, HZ] });
  const YO = HT - 0.024, RB = 0.056; // hauteur des orifices de côté, face des bossages (rayon depuis l'axe)
  const bosses = [
    at(cyl(0.0125, 0.02, 'castAlu', { axis: 'z', seg: 16 }), [HX, YO, HZ - RB + 0.01]),
    at(cyl(0.0125, 0.02, 'castAlu', { axis: 'z', seg: 16 }), [HX, YO, HZ + RB - 0.01]),
    at(cyl(0.0125, 0.02, 'castAlu', { axis: 'x', seg: 16 }), [HX - RB + 0.01, YO, HZ]),
    at(cyl(0.0125, 0.01, 'castAlu', { seg: 16 }), [HX - 0.004, HT + 0.004, HZ]),
    at(cyl(0.007, 0.006, 'castAlu', { seg: 12 }), [HX - 0.03, HT + 0.001, HZ + 0.012]),
  ];
  P('9', group(merged([shelf, wing, gus], 'black'), merged([headBody, ...bosses], 'castAlu')), [-0.06, 0.03, 0]);

  // 8 — cartouche de gazole vissée sous la tête.
  const R8 = 0.04, H8 = 0.14, Y8 = HT - 0.05;
  P('8', lathe([
    [0, Y8 - H8], [R8 - 0.007, Y8 - H8], [R8, Y8 - H8 + 0.009], [R8, Y8 - 0.014],
    [R8 + 0.0015, Y8 - 0.01], [R8 + 0.0015, Y8 - 0.005], [R8 - 0.004, Y8], [0, Y8],
  ], 'white', { seg: 32, pos: [HX, 0, HZ] }), [0, -0.14, 0]);

  // Vis creuse (tête six pans 14 mm, tige M10), joints de cuivre 3 de part et d'autre de chaque œil.
  const R1 = 0.0075, EO = 0.0139 / 2, TJ = 0.0016;
  const seal = (c, axis) => at(washer(0.0085, 0.005, TJ, 'copper', { axis }), c);
  const vis = (c, axis, l = 0.026) => at(bolt(0.01, l, 'steel', { axis }), c);
  const suite = (c, d, t) => c.map((x, i) => x + d[i] * t);

  // Orifices de la tête : dessus et côté +Z, œils des deux flexibles serrés par les vis creuses 2 ; côtés −Z et −X
  // fermés par les bouchons 4 (page 262) — dix joints 3 en tout avec ceux des deux œils du moteur.
  const orifices = [
    { c: [HX - 0.004, HT + 0.009, HZ], d: [0, 1, 0], axis: 'y', s: [0.12, 0, 1] },
    { c: [HX, YO, HZ + RB], d: [0, 0, 1], axis: 'z', s: chassis ? [1, -0.25, 0] : [0.3, -1, 0] },
  ];
  for (const o of orifices) {
    P('3', seal(suite(o.c, o.d, TJ / 2), o.axis), suite([0, 0, 0], o.d, 0.03));
    P('3', seal(suite(o.c, o.d, TJ * 1.5 + 2 * EO), o.axis), suite([0, 0, 0], o.d, 0.05));
    P('2', vis(suite(o.c, o.d, TJ * 2 + 2 * EO), o.axis), suite([0, 0, 0], o.d, 0.08));
    o.oeil = banjo(suite(o.c, o.d, TJ + EO), o.d, o.s, R1);
  }
  for (const [c, d, axis] of [[[HX, YO, HZ - RB], [0, 0, -1], '-z'], [[HX - RB, YO, HZ], [-1, 0, 0], '-x']]) {
    P('3', seal(suite(c, d, TJ / 2), axis.at(-1)), suite([0, 0, 0], d, 0.03));
    P('4', vis(suite(c, d, TJ), axis, 0.012), suite([0, 0, 0], d, 0.06));
  }
  // Console de gazole du moteur (P260 rep. 9, qui porte ses deux vis creuses) : œils dans la face +Z.
  const moteur = [0.325, 0.365].map((x, k) => {
    const c = [x, -0.083, 0.25 + 0.0001], d = [0, 0, 1];
    P('3', seal(suite(c, d, TJ / 2), 'z'), [0, 0, 0.03]);
    P('3', seal(suite(c, d, TJ * 1.5 + 2 * EO), 'z'), [0, 0, 0.05]);
    return banjo(suite(c, d, TJ + EO), d, k ? [-0.5, -0.87, 0] : [-0.9, -0.44, 0], R1);
  });

  // 1 — flexibles de gazole 3 pi, œil de banjo serti à chaque bout : ils contournent le bout de la cornière, passent
  // entre les flexibles d'huile et le bloc, puis remontent à la console (page 256, vue assemblée). Dans le châssis,
  // le filtre est au-dessus du longeron gauche : ils passent par-dessus avant de redescendre vers le bloc.
  const via = chassis ? [
    [[-0.025, 0.202, 0.5], [0.03, 0.17, 0.53], [0.12, 0.09, 0.49], [0.19, 0.01, 0.41], [0.245, -0.09, 0.32], [0.26, -0.15, 0.275]],
    [[0.04, 0.125, 0.485], [0.12, 0.075, 0.45], [0.18, 0, 0.385], [0.22, -0.09, 0.31], [0.23, -0.13, 0.275]],
  ] : [
    [[-0.02, 0.16, 0.51], [0.03, -0.04, 0.49], [0.13, -0.19, 0.38], [0.27, -0.21, 0.29]],
    [[-0.01, 0.03, 0.47], [0.06, -0.1, 0.42], [0.16, -0.16, 0.32]],
  ];
  orifices.forEach((o, k) => P('1', group(
    boyau(`P262.1${'ab'[k]}${chassis ? 'm' : ''}`, o.oeil, moteur[1 - k], R1, {
      nuA: true, nuB: true, via: via[k],
      circuit: [`gazole-filtre-${k ? 'aspiration' : 'sortie'}`, `Gazole, ${k ? 'moteur vers filtre' : 'filtre vers injection'}`, k ? '7' : '9', k ? '9' : '7'],
    }), o.oeil.objet, moteur[1 - k].objet), [0.05, 0, 0.1]));

  // 5, 6 — vis de purge et son joint, sur le dessus de la tête.
  const pb = [HX - 0.03, HT + 0.004, HZ + 0.012];
  P('6', at(washer(0.0075, 0.004, 0.0015, 'copper'), [pb[0], pb[1] + 0.00075, pb[2]]), [0, 0.03, 0]);
  P('5', at(bolt(0.008, 0.012, 'steel'), [pb[0], pb[1] + 0.0015, pb[2]]), [0, 0.06, 0]);

  // ---------------------------------------------------------------- visserie
  const D10 = 0.3125 * IN, D12 = 0.375 * IN;
  const lw = (d, c, axis) => at(washer(d * 0.95, d * 0.53, d * 0.25, 'zinc', { axis }), c);
  // 10 — deux sous la languette de la patte P264 rep. 4 (têtes en haut,
  // vissées dans la tête d'huile), deux dans le plateau de l'équerre 9.
  const tongueHoles = [[FX - 0.034, OZ + 0.008], [FX - 0.034, OZ + 0.032]];
  for (const [x, z] of tongueHoles) {
    P('13', lw(D10, [x, HT + 0.005 + D10 * 0.125, z], 'y'), [0, 0.05, 0]);
    P('10', at(bolt(D10, 0.75 * IN, 'zinc'), [x, HT + 0.005 + D10 * 0.25, z]), [0, 0.08, 0]);
  }
  for (const s of [-1, 1]) {
    const x = FX - 0.041, z = HZ + s * 0.024;
    P('13', lw(D10, [x, HT + 0.006 + D10 * 0.125, z], 'y'), [0, 0.05, 0]);
    P('10', at(bolt(D10, 0.75 * IN, 'zinc'), [x, HT + 0.006 + D10 * 0.25, z]), [0, 0.08, 0]);
  }
  // 11 — aile de la patte P264 rep. 4 sur la cornière : têtes côté −X,
  // rondelles et écrous côté +X de l'aile de la cornière (6 mm).
  const wingHoles = [[HT + 0.016, OZ + 0.005], [HT + 0.05, OZ + 0.005], [HT + 0.033, OZ + 0.035]];
  for (const [y, z] of wingHoles) {
    P('11', at(bolt(D10, 1.0 * IN, 'zinc', { axis: '-x' }), [FX - 0.005, y, z]), [-0.06, 0, 0]);
    P('13', lw(D10, [FX + 0.006 + D10 * 0.125, y, z], 'x'), [0.04, 0, 0]);
    P('15', at(nut(D10 * 1.6, D10 * 0.85, 'zinc', { axis: 'x' }), [FX + 0.006 + D10 * 0.25 + D10 * 0.425, y, z]), [0.06, 0, 0]);
  }
  // 12 — équerre 9 sur la cornière, rondelles 14 et écrous 16 côté +X.
  for (const z of [HZ - 0.02, HZ + 0.02]) {
    const y = HT + 0.045;
    P('12', at(bolt(D12, 1.25 * IN, 'zinc', { axis: '-x' }), [FX - 0.006, y, z]), [-0.08, 0, 0]);
    P('14', lw(D12, [FX + 0.006 + D12 * 0.125, y, z], 'x'), [0.04, 0, 0]);
    P('16', at(nut(D12 * 1.6, D12 * 0.85, 'zinc', { axis: 'x' }), [FX + 0.006 + D12 * 0.25 + D12 * 0.425, y, z]), [0.06, 0, 0]);
  }

  return { view: { dir: [-0.9, 0.55, 1.0] } };
}
