// P02 : unité de forage. Construite dans trois repères : machine (sol), bras (articulé sur le pont tournant) et
// glissière (origine sur l'axe du forage, au flasque avant ; +X vers l'arrière).
import * as THREE from 'three';
import * as S from '../../viewer/shapes.js';
import { M, V3, fondre, arrondi, toleXY, toleZY, oblong, rect, vis, tubeRectX, tubeRectZ, verin, chaine, texte, depot } from './base.js';
import { prise, prisePosee, monter, flexible, presseEtoupe, filer, portee, toron, nappe, gaineSpiralee, semis, gaine, nommer } from './boyaux.js';

const { at, group, box, cyl } = S;
const J = M.jaune, G = M.gris;
const rad = THREE.MathUtils.degToRad;

export const PIVOT = [0.11, 0.32];          // axe du bras sur le pont tournant (x, y)
export const LBRAS = 1.188;                  // entre axes du bras
export const HAXE = 0.524;                   // axe du forage au-dessus de l'axe de bascule
export const LG = 2.83;                      // longueur de la glissière
const YT = -0.211, ZT = 0.143;               // tubes de rallonge

/** Poses : bras (angle), glissière (inclinaison, place du berceau), organes mobiles, appui des boyaux sur le bord roulé du guide. */
export const POSES = {
  plat: { bras: Math.asin((1.422 - HAXE - PIVOT[1]) / LBRAS), incl: 0, d: 0.95, rot: 0.334, avant: 0.2, poulie: -0.5, tige: false, roule: 0.3 },
  travail: { bras: rad(30.8), incl: rad(55), d: 1.0, rot: 1.12, avant: 0.245, poulie: 1.95, tige: true, roule: 1.45 },
};
export function reperes(pose) {
  const c = Math.cos(pose.bras), s = Math.sin(pose.bras), tete = [PIVOT[0] - LBRAS * c, PIVOT[1] + LBRAS * s, 0];
  const bras = new THREE.Matrix4().makeRotationZ(-pose.bras).setPosition(PIVOT[0], PIVOT[1], 0);
  const berceau = new THREE.Matrix4().makeRotationZ(pose.incl).setPosition(...tete);
  const glissiere = berceau.clone().multiply(new THREE.Matrix4().makeTranslation(-pose.d, HAXE, 0));
  return { bras, berceau, glissiere, tete, plat: !pose.incl };
}
const poser = (g, m) => { const o = group(...(Array.isArray(g) ? g : [g])); o.applyMatrix4(m); return o; };

// ------------------------------------------------------------------ prises des boyaux
/** Plaque de raccordement au bout arrière du capot des vannes, et flanc intérieur du capot (repère du sol). */
const XP = -0.008;
export const CAPOT = (() => {
  const q = (y, z) => prise([XP, y, z], [1, 0, 0]);
  return {
    LS: q(0.655, -0.575), P1: q(0.605, -0.575), T: q(0.535, -0.575), eau: q(0.465, -0.575), cablePU: q(0.39, -0.575),
    mandrin: q(0.61, -0.505), A: q(0.56, -0.505), B: q(0.5, -0.505), drain: q(0.605, -0.45), pilote: q(0.555, -0.45), porteTige: q(0.505, -0.45),
    avance: [q(0.62, -0.395), q(0.575, -0.395)], tableau: q(0.325, -0.395), palan: [q(0.62, -0.335), q(0.575, -0.335)],
    cableRHS: q(0.42, -0.335), RHP1: q(0.375, -0.335), RHT1: q(0.325, -0.335),
    positionneur: [[-0.72, 0.5, 0.43], [-0.86, 0.42, 0.35], [-0.79, 0.54, 0.47]].map(([x, ...ys]) => ys.map((y) => prise([x, y, -0.25], [0, 0, 1]))),
  };
})();
/** Rotation (origine : avant du mandrin) : moteur A et B, drain du carter, commande de cylindrée, mandrin. */
const YM = 0.178, ZM = -0.045;
const ROTATION = {
  A: prise([0.8, YM + 0.055, ZM - 0.21], [0, 0, -1]), B: prise([0.8, YM - 0.015, ZM - 0.21], [0, 0, -1]),
  drain: prise([0.66, YM, ZM - 0.066], [0, 0, -1]), pilote: prise([0.75, YM + 0.1, ZM - 0.045], [0, 0, -1]), mandrin: prise([0.2, 0.081, -0.0965], [0, 0.643, -0.766]),
};
/** Glissière (repère de la glissière) : porte-tige (face arrière) et vérin d'avance (fond, au flasque arrière). */
const PORTE = prise([0.215, -0.05, -0.165], [1, 0, 0]);
const AVANCE = [-0.27, -0.307].map((y) => prise([LG + 0.04, y, 0], [1, 0, 0]));
/** Palan (repère du bras) : pression et retour sur le bloc du moteur. */
const PALAN = [0.232, 0.268].map((z) => prise([-0.3, 0.405, z], [0, 1, 0]));
/** Chaîne : bout fixe, brins, largeur, bout mobile (depuis l'avant du mandrin), longueur droite des deux brins. */
const CH = { ax: 1.62, y0: -0.43, y1: 0.135, z: -0.35, W: 0.19, mob: 0.2, brins: 1.11 };
/** Guide-flexibles gris au bout du bac (P02, P07, P10) : dessus plat, bord arrière roulé vers le bas. */
const GUIDE = { x0: 1.66, x1: 2.02, y: -0.4455, R: 0.11, z0: -0.462, z1: -0.24 };
/** Rang de chaque boyau dans la chaîne et sur le guide (z, rayon). */
const VOIES = { mandrin: [-0.414, 0.009], A: [-0.386, 0.015], B: [-0.352, 0.015], drain: [-0.325, 0.009], pilote: [-0.306, 0.007], porteTige: [-0.284, 0.009] };

// ------------------------------------------------------------------ 6 patin
function patin() {
  const g = new THREE.Group(), L = 2.7, x0 = -1.35, h = 0.16, w = 0.18, e = 0.008;
  const flanc = [[x0 + 0.09, 0], [x0 + L, 0], [x0 + L, h], [x0, h], [x0, 0.07]];
  const trous = [
    ...[0, 1, 2, 3].map((i) => [x0 + 0.17 + i * 0.125, 0.085, 0.028]),
    ...Array.from({ length: 11 }, (_, i) => [x0 + 0.76 + i * 0.112, 0.05, 0.015]),
    ...[0, 1, 2].map((i) => [x0 + 2.26 + i * 0.125, 0.085, 0.028]),
  ];
  for (const sz of [1, -1]) {
    const z = sz * 0.51;
    for (const k of [1, -1]) g.add(toleXY(flanc, e, G, { trous, z: z + k * (w / 2 - e / 2) }));
    g.add(at(S.plate(L, w - 0.002, e, G, { holes: [[-L / 2 + 0.07, 0, 0.012], [L / 2 - 0.07, 0, 0.012]] }), [0, h - e / 2, z]));
    g.add(box(L - 0.1, e, w - 0.004, G, { pos: [0.05, e / 2, z] }));
    g.add(at(box(0.118, e, w - 0.004, G), [x0 + 0.045, 0.036, z], [0, 0, -Math.atan2(0.07, 0.09)]), box(e, 0.09, w - 0.004, G, { pos: [x0 + e / 2, 0.115, z] }));
    g.add(box(0.002, h - 0.02, w - 0.02, M.trou, { pos: [x0 + L - 0.13, h / 2, z] }));
    // dedans du tube : rouille et poussière dans le noir ; sans ce fond, le jour des trous d'en face faisait des pastilles claires
    g.add(box(L - 0.24, h - 0.026, w - 2 * e - 0.05, M.trou, { pos: [x0 + 0.12 + (L - 0.24) / 2 - 0.015, h / 2, z] }));
    // bout arrière : cale soudée sur le dessus (vue de dessus 10.2)
    g.add(box(0.1, 0.03, 0.05, G, { pos: [x0 + L - 0.05, h + 0.012, z - sz * 0.115], r: 0.003 }));
  }
  for (const x of [-0.45, 0.6]) {
    g.add(tubeRectZ(-0.6, 0.6, x, h + 0.046, 0.09, 0.234, 0.008, G));
    for (const sz of [1, -1]) {
      g.add(S.weld([[x - 0.121, h + 0.003, sz * 0.425], [x - 0.121, h + 0.003, sz * 0.595]], 0.022, M.cordonGris), S.weld([[x + 0.121, h + 0.003, sz * 0.425], [x + 0.121, h + 0.003, sz * 0.595]], 0.022, M.cordonGris));
      for (const k of [1, -1]) g.add(depot([x + k * 0.124, h + 0.0005, sz * 0.425], [x + k * 0.124, h + 0.0005, sz * 0.595], [k, 0, 0], [0, 1, 0], 0.03), S.weld([[x - 0.112, h + 0.003, sz * 0.602], [x + 0.112, h + 0.003, sz * 0.602]], 0.02, M.cordonGris));
      // platine d'ancrage percée, contre la traverse et la lisse
      const s = x < 0 ? -1 : 1;
      g.add(at(S.extrude(arrondi([[0, 0], [0.1, 0], [0.1, 0.05, 0.02], [0.05, 0.1, 0.02], [0, 0.1]]), 0.012, G, { holes: [[0.05, 0.05, 0.016]] }), [x + s * 0.118, h - 0.006, sz * 0.418], [sz * -Math.PI / 2, 0, 0], [s, 1, 1]));
    }
  }
  // tôle du pont tournant entre les traverses, sur une cornière
  g.add(box(0.83, 0.016, 0.84, G, { pos: [0.075, 0.186, 0] }));
  for (const sz of [1, -1]) g.add(box(0.83, 0.05, 0.012, G, { pos: [0.075, 0.156, sz * 0.36] }));
  g.add(box(0.012, 0.05, 0.7, G, { pos: [0.075, 0.156, 0] }));
  // la tôle est soudée aux deux traverses, pas aux lisses (jour visible sur P01)
  for (const [x, k] of [[-0.333, 1], [0.483, -1]]) g.add(S.weld([[x + k * 0.003, 0.196, -0.41], [x + k * 0.003, 0.196, 0.41]], 0.013, M.cordonGris), depot([x + k * 0.008, 0.1942, -0.41], [x + k * 0.008, 0.1942, 0.41], [k, 0, 0], [0, 1, 0], 0.025));
  return fondre(g);
}

// ------------------------------------------------------------------ 13 pont tournant
function pont() {
  const g = new THREE.Group(), x = 0.08, y = 0.194;
  g.add(S.lathe([[0, 0], [0.335, 0], [0.335, 0.012], [0.322, 0.014], [0.322, 0.03], [0.3, 0.03], [0, 0.03]], 'darkSteel', { seg: 72, pos: [x, y, 0] }));
  g.add(S.lathe([[0, 0.03], [0.298, 0.03], [0.302, 0.033], [0.302, 0.05], [0.298, 0.053], [0, 0.053]], M.fonte, { seg: 72, pos: [x, y, 0] }));
  // quatre brides de serrage du plateau
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2, b = group(box(0.075, 0.06, 0.12, G, { r: 0.006 }), at(vis([[0, 0, -0.038], [0, 0, 0], [0, 0, 0.038]], 0.016, 'y', 'darkSteel'), [0, 0.03, 0]));
    g.add(at(b, [x + 0.335 * Math.cos(a), y + 0.03, 0.335 * Math.sin(a)], [0, -a, 0]));
  }
  // chapes du bras : deux flasques découpés, soudés au plateau
  const top = y + 0.053 - PIVOT[1];
  const joue = [[-0.26, top], [0.17, top], [0.17, top + 0.055, 0.02], [0.075, 0.085, 0.045], [-0.05, 0.085, 0.05], [-0.11, 0.0, 0.05], [-0.185, 0.0, 0.03], [-0.26, 0.0, 0.035]];
  for (const sz of [1, -1]) {
    g.add(at(toleXY(joue, 0.022, J, { trous: [[-0.1, -0.03, 0.026], [0.09, -0.03, 0.026]] }), [PIVOT[0], PIVOT[1], sz * 0.165]));
    g.add(S.weld([[PIVOT[0] - 0.25, y + 0.056, sz * 0.18], [PIVOT[0] + 0.16, y + 0.056, sz * 0.18]], 0.015, M.cordon), depot([PIVOT[0] - 0.24, y + 0.0532, sz * 0.186], [PIVOT[0] + 0.15, y + 0.0532, sz * 0.186], [0, 0, sz], [0, 1, 0], 0.02));
    g.add(cyl(0.045, 0.014, J, { axis: 'z', pos: [PIVOT[0], PIVOT[1], sz * 0.18] }), cyl(0.03, 0.02, 'zinc', { axis: 'z', pos: [PIVOT[0], PIVOT[1], sz * 0.185] }), S.bolt(0.016, 0, 'zinc', { axis: sz > 0 ? 'z' : '-z', pos: [PIVOT[0], PIVOT[1], sz * 0.195] }));
    // axe d'ancrage du vérin de relevage
    g.add(cyl(0.02, 0.05, 'darkSteel', { axis: 'z', pos: [PIVOT[0] - 0.232, PIVOT[1] - 0.034, sz * 0.165], seg: 20 }));
  }
  g.add(cyl(0.03, 0.35, 'steel', { axis: 'z', pos: [PIVOT[0], PIVOT[1], 0] }), cyl(0.018, 0.33, 'steel', { axis: 'z', pos: [PIVOT[0] - 0.232, PIVOT[1] - 0.034, 0] }));
  g.add(vis([[-0.2, 0], [0.24, 0.12], [0.24, -0.12], [-0.02, 0.255], [-0.02, -0.255], [0.18, 0.225], [0.18, -0.225]].map(([a, b]) => [x + a, y + 0.053, b]), 0.02, 'y', 'zinc'));
  return fondre(g);
}

// ------------------------------------------------------------------ 12 positionneur
function positionneur(pose, R) {
  const g = new THREE.Group(), a = new THREE.Group(); // a : repère du bras (la tête vers −X)
  const L = LBRAS;
  // caisson du bras, semelles un peu plus larges que les âmes
  const flanc = [[0.055, -0.075, 0.05], [0.06, 0.08, 0.05], [-L + 0.16, 0.095, 0.03], [-L + 0.02, 0.06, 0.04], [-L - 0.055, 0.03, 0.04], [-L - 0.055, -0.045, 0.04], [-L + 0.14, -0.095, 0.03], [-0.25, -0.095, 0.03]];
  for (const sz of [1, -1]) {
    a.add(toleXY(flanc, 0.012, J, { z: sz * 0.112 }));
    a.add(cyl(0.05, 0.03, J, { axis: 'z', pos: [0, 0, sz * 0.13] }), cyl(0.055, 0.04, J, { axis: 'z', pos: [-L, 0, sz * 0.125] }));
    a.add(S.weld([[-L + 0.17, 0.0965, sz * 0.119], [0.0, 0.083, sz * 0.119]], 0.0115, M.cordon), S.weld([[-L + 0.15, -0.0965, sz * 0.119], [-0.24, -0.0965, sz * 0.119]], 0.0115, M.cordon));
    // oreille du vérin de relevage
    a.add(at(toleXY([[-0.075, 0.06], [0.075, 0.06], [0.034, -0.05, 0.03], [-0.034, -0.05, 0.03]], 0.02, J), [-0.768, -0.13, sz * 0.105 + 0.032]), at(toleXY([[-0.075, 0.06], [0.075, 0.06], [0.034, -0.05, 0.03], [-0.034, -0.05, 0.03]], 0.02, J), [-0.768, -0.13, sz * 0.105 - 0.032]));
    a.add(cyl(0.017, 0.1, 'darkSteel', { axis: 'z', pos: [-0.768, -0.13, sz * 0.105], seg: 18 }));
    // fourche de verrouillage du transport (P07), sur le flanc
    a.add(at(toleXY([[-0.05, -0.05, 0.01], [0.05, -0.05, 0.01], [0.055, 0.02], [0.095, 0.085, 0.012], [0.055, 0.1, 0.01], [0.012, 0.045, 0.02], [-0.03, 0.115, 0.012], [-0.065, 0.1, 0.01], [-0.045, 0.02]], 0.012, J), [-0.72, 0.02, sz * 0.126], [0, 0, 0.35]), at(vis([[0, 0, 0]], 0.014, sz > 0 ? 'z' : '-z'), [-0.72, 0.0, sz * 0.133]));
    // bande bleue et son texte (P07)
    const b = group(box(0.33, 0.062, 0.001, M.bleu), at(texte('DIAMEC SMART 6', 0.024), [0, 0, 0.0012]));
    a.add(at(b, [-0.39, -0.005, sz * 0.1192], [0, sz > 0 ? 0 : Math.PI, 0]));
  }
  a.add(at(box(L - 0.16, 0.012, 0.23, J), [-L / 2 + 0.07, 0.083, 0], [0, 0, -0.0145]), box(L - 0.38, 0.012, 0.23, J, { pos: [-L / 2 - 0.05, -0.089, 0] }));
  // attache du vérin de bascule sous le bras
  for (const sz of [1, -1]) a.add(at(toleXY([[-0.08, 0.07], [0.08, 0.07], [0.03, -0.045, 0.028], [-0.03, -0.045, 0.028]], 0.014, J), [-0.33, -0.16, sz * 0.038]));
  a.add(cyl(0.016, 0.1, 'darkSteel', { axis: 'z', pos: [-0.33, -0.16, 0], seg: 18 }));
  g.add(poser(a, R.bras));

  // berceau : flasques, nez, brides de la glissière
  const b = new THREE.Group();
  const joue = [[-0.31, 0.075, 0.01], [0.51, 0.075, 0.01], [0.51, -0.01, 0.045], [0.36, -0.05, 0.05], [0.06, -0.1, 0.04], [-0.12, -0.08, 0.04], [-0.17, -0.115, 0.03], [-0.255, -0.115, 0.03], [-0.275, -0.03, 0.03]];
  for (const sz of [1, -1]) {
    b.add(toleXY(joue, 0.018, J, { trous: [[-0.224, -0.066, 0.02], [0.45, 0.02, 0.016]], z: sz * 0.165 }));
    b.add(toleXY([[-0.06, 0.07], [0.24, 0.07], [0.24, -0.06, 0.01], [0.09, -0.095, 0.02], [-0.06, -0.085, 0.01]], 0.01, J, { z: sz * 0.179 }));
    b.add(cyl(0.042, 0.016, 'zinc', { axis: 'z', pos: [0, 0, sz * 0.19] }), S.bolt(0.024, 0, 'zinc', { axis: sz > 0 ? 'z' : '-z', pos: [0, 0, sz * 0.198] }));
    b.add(vis([[0.09, 0.05, sz * 0.184], [0.09, -0.055, sz * 0.184], [0.21, 0.05, sz * 0.184]], 0.012, sz > 0 ? 'z' : '-z'));
    // brides (règles boulonnées) qui serrent la semelle de la glissière
    for (const [x0, x1] of [[-0.31, -0.04], [0.24, 0.51]]) {
      b.add(box(x1 - x0, 0.05, 0.07, J, { r: 0.004, pos: [(x0 + x1) / 2, 0.1, sz * 0.165] }), box(x1 - x0, 0.022, 0.08, J, { r: 0.003, pos: [(x0 + x1) / 2, 0.136, sz * 0.158] }));
      b.add(vis([0.18, 0.5, 0.82].map((t) => [x0 + (x1 - x0) * t, 0.147, sz * 0.165]), 0.018, 'y'), vis([0.18, 0.5, 0.82].map((t) => [x0 + (x1 - x0) * t, 0.098, sz * 0.2]), 0.014, sz > 0 ? 'z' : '-z'));
    }
    // came de serrage entre les deux règles
    b.add(at(box(0.22, 0.075, 0.03, G, { r: 0.006 }), [0.1, 0.118, sz * 0.18]), at(vis([[-0.075, 0.015, 0], [-0.03, 0.015, 0], [0.03, 0.015, 0], [0.075, 0.015, 0]], 0.012, sz > 0 ? 'z' : '-z'), [0.1, 0.118, sz * 0.196]));
  }
  b.add(box(0.8, 0.02, 0.35, J, { pos: [0.1, 0.066, 0] }), cyl(0.028, 0.37, 'steel', { axis: 'z' }), cyl(0.018, 0.36, 'steel', { axis: 'z', pos: [-0.224, -0.066, 0] }));
  for (const sz of [1, -1]) b.add(toleXY([[-0.26, 0.06], [-0.13, 0.06], [-0.19, -0.1, 0.03], [-0.255, -0.1, 0.03]], 0.014, J, { z: sz * 0.036 }));
  g.add(poser(b, R.berceau));

  // vérins : deux de relevage (pont → bras), un de bascule (bras → nez du berceau). Sous chaque fût, côté tige, le bloc de
  // retenue de charge ; un tube rigide le relie à l'orifice du fond (P07, vues de côté et de face). Les boyaux arrivent au bloc.
  const m = (x, y, z, mm) => new THREE.Vector3(x, y, z).applyMatrix4(mm);
  const prises = [], poseVerin = (A, B, d, rT, fut) => {
    g.add(verin(A, B, d, rT, J, fut));
    const u = B.clone().sub(A).normalize(), n = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 0, 1), u).normalize(), w = new THREE.Vector3().crossVectors(u, n);
    const o = new THREE.Group(), r = d / 2, e = fut - 0.085; // o : X le long du fût, Y vers le dessous, Z en travers
    o.add(box(0.12, 0.05, 0.062, M.fonteGrise, { r: 0.004, pos: [e, r + 0.022, 0] }), box(0.05, 0.03, 0.05, M.fonteGrise, { r: 0.003, pos: [e, r - 0.004, 0] }));
    o.add(cyl(0.014, 0.03, 'blackCast', { axis: 'x', pos: [e + 0.074, r + 0.024, 0], seg: 16 }), S.nut(0.02, 0.01, 'zinc', { axis: 'x', pos: [e + 0.093, r + 0.024, 0] }));
    // tube rigide coudé, du bloc à l'orifice du fond, et ses deux écrous
    const yt = r + 0.026, xo = 0.62 * r + 0.045;
    o.add(S.tube([[e - 0.06, yt, 0], [e - 0.1, yt, 0], [e - 0.13, yt - 0.003, 0.012], [xo + 0.05, yt - 0.003, 0.012], [xo + 0.012, yt - 0.004, 0.004], [xo, yt - 0.014, 0], [xo, r - 0.004, 0]], 0.006, 'zinc', { ends: 'none', seg: 44, radial: 10 }));
    o.add(S.nut(0.02, 0.014, 'zinc', { axis: 'x', pos: [e - 0.068, yt, 0] }), S.nut(0.02, 0.012, 'zinc', { pos: [xo, r + 0.006, 0] }));
    const pose = new THREE.Matrix4().makeBasis(u, n, w).setPosition(A);
    o.applyMatrix4(pose); g.add(o);
    prises.push([-0.03, 0.03].map((x) => prisePosee(prise([e + x, r + 0.047, 0], [0, 1, 0]), pose)));
  };
  for (const sz of [-1, 1]) poseVerin(V3([PIVOT[0] - 0.232, PIVOT[1] - 0.034, sz * 0.105]), m(-0.768, -0.13, sz * 0.105, R.bras), 0.084, 0.022, 0.44);
  const A = m(-0.33, -0.16, 0, R.bras), B = m(-0.224, -0.066, 0, R.berceau);
  poseVerin(A, B, 0.088, 0.024, Math.min(0.44, A.distanceTo(B) - 0.12));
  const f = fondre(g); f.userData.prises = prises;
  return f;
}

// ------------------------------------------------------------------ 1 châssis de glissière
/** Suint gras d'un tube coulissant à la sortie de son collier : bourrelet noir contre la bague, puis voile sur les premiers centimètres du tube. x : face du collier ; k : côté du tube. */
const suint = (x, k, y, z, r) => [
  S.lathe([[r - 0.0005, 0], [r + 0.0062, 0], [r + 0.0045, 0.0022], [r + 0.0016, 0.0046], [r - 0.0005, 0.006]].map(([a, b]) => [a, k * b])[k > 0 ? 'slice' : 'reverse'](), M.graisse, { axis: 'x', seg: 28, pos: [x, y, z] }),
  S.shell(r + 0.0005, r - 0.001, 0.055, M.crasse, { axis: 'x', seg: 28, pos: [x + k * 0.031, y, z] }),
];
function chassis() {
  const g = new THREE.Group();
  const prof = [[-.18, -.236], [-.18, -.318], [-.15, -.326], [-.15, -.414], [-.125, -.42], [-.125, -.457], [.125, -.457], [.125, -.42], [.15, -.414], [.15, -.326], [.18, -.318], [.18, -.236], [.105, -.236], [.105, -.268], [.072, -.268], [.072, -.252], [-.072, -.252], [-.072, -.268], [-.105, -.268], [-.105, -.236]];
  g.add(at(S.extrude(prof, LG - 0.04, J), [LG / 2, 0, 0], [0, Math.PI / 2, 0]));
  for (const sz of [1, -1]) {
    // bandes de glissement en acier et fenêtres carrées de l'âme (P07)
    g.add(box(LG - 0.05, 0.022, 0.006, 'steel', { pos: [LG / 2, -0.296, sz * 0.182] }), box(LG - 0.05, 0.026, 0.006, 'steel', { pos: [LG / 2, -0.439, sz * 0.127] }));
    for (let i = 0; i < 7; i++) g.add(box(0.026, 0.02, 0.003, M.trou, { pos: [0.42 + i * 0.355, -0.262, sz * 0.18] }));
    g.add(S.weld([[0.03, -0.323, sz * 0.166], [LG - 0.03, -0.323, sz * 0.166]], 0.0095, M.cordon));
  }
  // flasques de bout, colliers des tubes de rallonge et platines latérales (interface du manipulateur : 4 trous et lumière)
  for (const [x, k] of [[0.0, -1], [LG, 1]]) {
    g.add(toleZY([[-0.2, -0.16, 0.02], [0.2, -0.16, 0.02], [0.2, -0.4, 0.03], [0.15, -0.475, 0.02], [-0.15, -0.475, 0.02], [-0.2, -0.4, 0.03]], 0.03, J, { x, trous: k < 0 ? [] : [[0, -0.374, 0.027]] }));
    for (const sz of [1, -1]) {
      g.add(box(0.05, 0.078, 0.09, J, { r: 0.006, pos: [x + k * 0.04, YT, sz * ZT] }), S.ring(0.034, 0.0255, 0.012, 'darkSteel', { axis: 'x', pos: [x + k * 0.068, YT, sz * ZT] }));
      g.add(vis([[x + k * 0.04, YT + 0.039, sz * (ZT - 0.0315)], [x + k * 0.04, YT + 0.039, sz * (ZT + 0.0315)]], 0.013, 'y'));
      g.add(vis([[x + k * 0.015, -0.3, sz * 0.165], [x + k * 0.015, -0.43, sz * 0.12]], 0.014, k > 0 ? 'x' : '-x'));
      const xp = x - k * 0.145;
      g.add(toleXY(rect(-0.085, -0.135, 0.085, 0.135).map(([a, b]) => [a + xp, b - 0.355, 0.012]), 0.016, J, { z: sz * 0.202, trous: [[xp - 0.055, -0.25, 0.011], [xp + 0.055, -0.25, 0.011], [xp - 0.055, -0.46, 0.011], [xp + 0.055, -0.46, 0.011], oblong(xp - k * 0.04, -0.355, 0.034, 0.062)] }));
      for (const y of [-0.28, -0.4]) g.add(box(0.13, 0.03, 0.03, J, { pos: [xp, y, sz * 0.18] }));
    }
    if (k > 0) g.add(S.ring(0.042, 0.026, 0.05, J, { axis: 'x', pos: [x + 0.04, -0.374, 0] }), vis([[x + 0.04, -0.374, 0.042]], 0.01, 'z'));
    // cordon de la poutre contre le flasque, tout le long de ses flancs ; suint gras où les tubes entrent dans leurs colliers
    for (const sz of [1, -1]) {
      const xf = x - k * 0.019, zs = [[0.183, -0.24], [0.183, -0.319], [0.153, -0.327], [0.153, -0.415], [0.128, -0.421], [0.128, -0.456]];
      g.add(S.weld(zs.map(([z, y]) => [xf, y, sz * z]), 0.011, M.cordon));
      g.add(...suint(x + k * 0.0745, k, YT, sz * ZT, 0.025));
    }
  }
  // vérin d'avance dans la poutre : fond vissé au flasque arrière, ses deux orifices, et l'œil de tige à l'avant
  g.add(cyl(0.056, 0.03, 'darkSteel', { axis: 'x', pos: [LG + 0.025, -0.288, 0] }), S.boltCircle(6, 0.046, 0.01, 0, 'zinc', { axis: 'x', pos: [LG + 0.04, -0.288, 0], phase: Math.PI / 6 }));
  g.add(cyl(0.032, 0.02, 'chrome', { axis: 'x', pos: [-0.022, -0.36, 0] }), S.ring(0.05, 0.03, 0.016, 'darkSteel', { axis: 'x', pos: [-0.022, -0.36, 0] }));
  // butées en caoutchouc sur le dessus
  for (const x of [0.32, LG - 0.06]) for (const sz of [1, -1]) g.add(cyl(0.02, 0.025, 'rubber', { axis: 'x', pos: [x < 1 ? 0.028 : LG - 0.028, -0.275, sz * 0.088] }));
  return fondre(g);
}

// ------------------------------------------------------------------ 2 dispositif de rotation (origine : avant du mandrin)
function rotation() {
  const g = new THREE.Group();
  // chariot : semelle, jupes et quatre brides boulonnées
  g.add(box(0.54, 0.026, 0.38, J, { r: 0.004, pos: [0.36, -0.166, 0] }));
  for (const sz of [1, -1]) {
    g.add(box(0.54, 0.15, 0.022, J, { r: 0.004, pos: [0.36, -0.25, sz * 0.199] }));
    for (const x of [0.16, 0.56]) {
      g.add(box(0.06, 0.215, 0.018, M.gris, { r: 0.004, pos: [x, -0.225, sz * 0.219] }), box(0.06, 0.018, 0.08, M.gris, { r: 0.004, pos: [x, -0.126, sz * 0.185] }));
      g.add(vis([[x, -0.3, sz * 0.228], [x, -0.165, sz * 0.228]], 0.018, sz > 0 ? 'z' : '-z'), vis([[x, -0.117, sz * 0.18]], 0.016, 'y'));
    }
  }
  g.add(box(0.3, 0.05, 0.24, 'castIron', { pos: [0.4, -0.14, 0], r: 0.004 }));
  // mandrin : fût lisse, couvercle avant percé, joint
  g.add(S.lathe([[0.047, 0.003], [0.095, 0], [0.117, 0.004], [0.122, 0.012], [0.122, 0.026], [0.126, 0.03], [0.126, 0.225], [0.12, 0.236], [0.047, 0.236], [0.047, 0.003]], M.fonte, { axis: 'x', seg: 64 }));
  g.add(S.ring(0.062, 0.043, 0.02, 'darkSteel', { axis: 'x', seg: 40, pos: [-0.004, 0, 0] }), S.boltCircle(8, 0.093, 0.014, 0, 'darkSteel', { axis: '-x', pos: [0, 0, 0] }));
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; g.add(at(box(0.012, 0.022, 0.03, 'steel'), [0.0, Math.cos(a) * 0.052, Math.sin(a) * 0.052], [-a, 0, 0])); }
  g.add(at(S.bolt(0.02, 0, 'zinc', { axis: 'z' }), [0.18, 0.02, 0.1245]));
  // boîte d'engrenages : corps moulé, dessus en pente nervuré
  const boite = [[0.225, -0.135, 0.02], [0.225, 0.13, 0.02], [0.245, 0.2, 0.03], [0.44, 0.285, 0.03], [0.53, 0.285, 0.008], [0.53, -0.135, 0.008]];
  g.add(at(S.extrude(arrondi(boite), 0.33, M.fonte, { bevel: 0.012 }), [0, 0, -0.012]));
  for (const sz of [1, -1]) {
    const z = -0.012 + sz * 0.177;
    g.add(box(0.07, 0.03, 0.004, G, { r: 0.002, pos: [0.33, 0.185, z] }), cyl(0.02, 0.006, 'darkSteel', { axis: 'z', pos: [0.42, 0.21, z] }), S.bolt(0.02, 0, 'zinc', { axis: sz > 0 ? 'z' : '-z', pos: [0.455, 0.14, z] }));
    for (const y of [-0.1, 0.02, 0.16, 0.24]) g.add(box(0.035, 0.026, 0.012, J, { r: 0.003, pos: [0.512, y, z] }), S.bolt(0.012, 0, 'darkSteel', { axis: '-x', pos: [0.497, y, z + sz * 0.004] }));
    g.add(at(S.nameplate(0.075, 0.04), [0.33, 0.06, z], sz > 0 ? null : [0, Math.PI, 0]));
  }
  for (let i = 0; i < 8; i++) g.add(at(box(0.235, 0.012, 0.007, M.fonte, { r: 0.002 }), [0.345, 0.249, -0.145 + i * 0.035], [0, 0, 0.41]));
  // flasque arrière en fonte grise, sortie de broche creuse
  g.add(toleZY([[-0.19, -0.14, 0.03], [0.165, -0.14, 0.03], [0.165, 0.2, 0.05], [0.09, 0.3, 0.03], [-0.13, 0.3, 0.03], [-0.19, 0.2, 0.05]], 0.03, M.fonteGrise, { x: 0.558, trous: [[0, 0, 0.05]] }));
  g.add(S.ring(0.082, 0.045, 0.04, 'castIron', { axis: 'x', seg: 48, pos: [0.59, 0, 0] }), S.boltCircle(8, 0.068, 0.012, 0, 'zinc', { axis: 'x', pos: [0.61, 0, 0] }), S.ring(0.052, 0.04, 0.03, 'steel', { axis: 'x', pos: [0.62, 0, 0] }));
  g.add(S.shell(0.046, 0.039, 0.6, 'darkSteel', { axis: 'x', pos: [0.32, 0, 0] }));
  g.add(vis([[-0.17, -0.11], [0.145, -0.11], [-0.17, 0.05], [0.145, 0.05], [-0.17, 0.2], [0.145, 0.18]].map(([z, y]) => [0.573, y, z]), 0.014, 'x', 'darkSteel'));
  // moteur hydraulique à pistons : bride, corps en fonte, tête à plateau variable, bloc de valves
  const zm = ZM, ym = YM;
  const mot = new THREE.Group();
  mot.add(at(S.extrude(arrondi(rect(-0.1, -0.075, 0.1, 0.075), 0.03), 0.022, M.fonteGrise), [0.584, ym, zm], [0, Math.PI / 2, 0]), vis([[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => [0.595, ym + b * 0.053, zm + a * 0.078]), 0.016, 'x', 'darkSteel'));
  mot.add(S.lathe([[0, 0], [0.072, 0], [0.072, 0.02], [0.064, 0.028], [0.066, 0.1], [0.074, 0.112], [0.074, 0.15], [0, 0.15]], M.fonteGrise, { axis: 'x', seg: 40, pos: [0.59, ym, zm] }));
  mot.add(at(S.extrude(arrondi([[-0.085, -0.07, 0.02], [0.08, -0.07, 0.02], [0.09, 0.03, 0.03], [0.06, 0.085, 0.02], [-0.06, 0.085, 0.02], [-0.095, 0.03, 0.03]]), 0.1, M.fonteGrise, { bevel: 0.006 }), [0.79, ym, zm], [0, Math.PI / 2, 0]));
  for (const y of [-0.035, 0, 0.035]) mot.add(box(0.1, 0.007, 0.18, M.fonteGrise, { r: 0.002, pos: [0.79, ym + y, zm] }));
  mot.add(box(0.075, 0.12, 0.13, 'castIron', { r: 0.005, pos: [0.8, ym + 0.02, zm - 0.145] }), box(0.12, 0.035, 0.1, 'castIron', { r: 0.004, pos: [0.77, ym + 0.1, zm + 0.005] }));
  for (const [x, z] of [[0.73, 0.0], [0.77, 0.0], [0.81, 0.0]]) mot.add(cyl(0.015, 0.03, 'blackCast', { pos: [x, ym + 0.13, zm + z], seg: 16 }), S.nut(0.02, 0.008, 'zinc', { pos: [x, ym + 0.149, zm + z] }));
  mot.add(cyl(0.02, 0.07, 'blackCast', { axis: 'x', pos: [0.87, ym + 0.05, zm - 0.14] }), cyl(0.02, 0.07, 'blackCast', { axis: 'x', pos: [0.87, ym, zm - 0.14] }), box(0.03, 0.035, 0.05, 'plastic', { r: 0.004, pos: [0.915, ym + 0.05, zm - 0.14] }));
  mot.add(S.boltSet([[0.84, ym + 0.05, zm - 0.05], [0.84, ym + 0.05, zm + 0.05], [0.84, ym - 0.045, zm - 0.055], [0.84, ym - 0.045, zm + 0.055]], 0.014, 0, 'darkSteel', { axis: 'x' }));
  g.add(mot);
  // console du bout mobile de la chaîne porte-câbles : équerre au chariot, plateau, joues et bride des boyaux
  const [zc, W] = [CH.z, CH.W];
  g.add(toleXY([[0.03, -0.18], [0.36, -0.18], [0.36, 0.104, 0.01], [0.17, 0.104, 0.01], [0.03, -0.05, 0.03]], 0.008, M.fonteGrise, { z: -0.232 }), box(0.19, 0.008, 0.24, M.fonteGrise, { pos: [0.265, 0.1, zc], r: 0.002 }), toleXY([[0.17, 0.1], [0.36, 0.1], [0.36, 0.15, 0.02], [0.17, 0.15, 0.02]], 0.006, M.fonteGrise, { z: -0.467 }));
  for (const sz of [1, -1]) g.add(box(0.05, 0.05, 0.004, 'darkSteel', { r: 0.001, pos: [0.205, 0.129, zc + sz * (W / 2 + 0.004)] }));
  g.add(box(0.026, 0.016, 0.16, 'plastic', { r: 0.003, pos: [0.34, 0.112, zc + 0.007] }), box(0.026, 0.014, 0.16, 'plastic', { r: 0.003, pos: [0.34, 0.158, zc + 0.007] }), vis([[0.34, 0.166, zc - 0.062], [0.34, 0.166, zc + 0.077]], 0.01, 'y'));
  // bossage de l'orifice du mandrin
  g.add(at(cyl(0.017, 0.012, J, { seg: 24 }), [0.2, 0.0772, -0.092], [-0.873, 0, 0]));
  return fondre(g);
}

// ------------------------------------------------------------------ 3 porte-tige
function porteTige() {
  const g = new THREE.Group(), x0 = 0.055, w = 0.16, xm = x0 + w / 2;
  const prof = [[-0.2, -0.12, 0.008], [0.2, -0.12, 0.008], [0.2, 0.035, 0.012], [0.115, 0.15, 0.012], [-0.115, 0.15, 0.012], [-0.2, 0.035, 0.012]];
  g.add(toleZY(prof.map(([z, y, r]) => [z * 0.95, y > 0 ? y * 0.95 : y * 0.95, r]), w - 0.03, M.fonte, { x: xm, trous: [[0, 0, 0.052]] }));
  for (const x of [x0 + 0.008, x0 + w - 0.008]) g.add(toleZY(prof, 0.016, J, { x, trous: [[0, 0, 0.052]] }));
  // guides avant et arrière boulonnés, mâchoires
  for (const [x, a] of [[x0 - 0.014, '-x'], [x0 + w + 0.018, 'x']]) {
    const e = a === 'x' ? 0.036 : 0.028;
    g.add(S.ring(0.1, 0.052, e, M.fonte, { axis: 'x', seg: 56, pos: [x, 0, 0] }), S.ring(0.062, 0.042, e + 0.006, 'darkSteel', { axis: 'x', seg: 40, pos: [x, 0, 0] }), S.boltCircle(8, 0.082, 0.014, 0, 'zinc', { axis: a, pos: [x + (a === 'x' ? e / 2 : -e / 2), 0, 0] }));
  }
  for (const sy of [1, -1]) g.add(at(S.extrude(arrondi([[-0.03, 0.036], [0.03, 0.036], [0.03, 0.075], [-0.03, 0.075]], 0.004), 0.09, 'steel'), [xm, 0, 0], [sy > 0 ? 0 : Math.PI, Math.PI / 2, 0]));
  // dessus et pans : barrettes de verrouillage des couvercles, trous de graissage (P01)
  const barrettes = (z, y, a) => {
    const b = group(...[-0.055, 0, 0.055].flatMap((x) => [box(0.042, 0.014, 0.03, J, { r: 0.003, pos: [x, 0.006, 0.052] }), box(0.012, 0.004, 0.012, M.trou, { pos: [x, 0.013, 0.052] }), box(0.042, 0.014, 0.03, J, { r: 0.003, pos: [x, 0.006, -0.052] }), box(0.012, 0.004, 0.012, M.trou, { pos: [x, 0.013, -0.052] })]),
      ...[-0.036, 0.036].flatMap((x) => [S.ring(0.019, 0.012, 0.005, J, { pos: [x, 0.002, 0] }), cyl(0.0125, 0.004, M.trou, { pos: [x, 0.001, 0], seg: 18 })]));
    g.add(at(b, [xm, y, z], [a, 0, 0]));
  };
  barrettes(0.16, 0.096, 0.936); barrettes(-0.16, 0.096, -0.936);
  g.add(vis([[-0.05, 0, 0.09], [0.05, 0, 0.09], [-0.05, 0, -0.09], [0.05, 0, -0.09]].map(([x, , z]) => [xm + x, 0.15, z]), 0.014, 'y'));
  g.add(vis([[-0.045, 0.0], [0.045, 0.0], [-0.055, -0.085], [0.055, -0.085], [0, -0.095]].map(([x, y]) => [xm + x, y, 0.2]), 0.016, 'z', 'darkSteel'));
  // côté droit : piston à gaz, deux colonnes et leur traverse (P13 vue de dessus)
  g.add(cyl(0.085, 0.03, J, { axis: 'z', pos: [xm, 0.0, -0.21] }), S.lathe([[0, 0], [0.062, 0], [0.062, 0.05], [0.054, 0.062], [0, 0.066]], M.fonte, { axis: '-z', pos: [xm, 0, -0.222], seg: 40 }), S.boltCircle(6, 0.074, 0.011, 0, 'zinc', { axis: '-z', pos: [xm, 0, -0.225] }));
  for (const x of [-0.055, 0.055]) g.add(cyl(0.015, 0.2, M.tube, { axis: 'z', pos: [xm + x, 0.075, -0.3] }), S.nut(0.026, 0.014, 'zinc', { axis: 'z', pos: [xm + x, 0.075, -0.415] }));
  g.add(box(0.165, 0.045, 0.02, J, { r: 0.004, pos: [xm, 0.075, -0.4] }), box(0.165, 0.045, 0.02, J, { r: 0.004, pos: [xm, 0.075, -0.212] }));
  // pattes sur le flasque avant de la glissière
  for (const sz of [1, -1]) g.add(box(w - 0.02, 0.05, 0.05, J, { pos: [xm, -0.143, sz * 0.165], r: 0.003 }), vis([[xm - 0.05, -0.12, sz * 0.176], [xm + 0.05, -0.12, sz * 0.176]], 0.001, 'y'));
  // (ouverture hydraulique, fermeture au gaz : un seul boyau) bossage de l'orifice d'huile, valve de gonflage du piston à gaz
  g.add(cyl(0.016, 0.008, J, { axis: 'x', pos: [PORTE.p.x - 0.002, PORTE.p.y, PORTE.p.z], seg: 24 }));
  g.add(S.nut(0.022, 0.01, 'zinc', { axis: 'z', pos: [xm, 0, -0.292] }), cyl(0.0075, 0.022, 'brass', { axis: 'z', pos: [xm, 0, -0.305], seg: 16 }));
  const f = fondre(g); f.userData.labelAt = null;
  return f;
}

// ------------------------------------------------------------------ 4 console murale ; 14 tubes ; 9 et 10 poulies
function console_(avant) {
  const g = new THREE.Group(), x = -avant;
  g.add(toleZY(rect(-0.33, -0.072, 0.33, 0.072).map(([a, b]) => [a, b + YT, 0.004]), 0.012, J, { x, trous: [[-0.29, YT + 0.03, 0.016], [0.29, YT + 0.03, 0.016], [-0.265, YT - 0.032, 0.016], [0.265, YT - 0.032, 0.016]] }));
  for (const s of [1, -1]) g.add(box(0.062, 0.012, 0.66, J, { r: 0.002, pos: [x - 0.03, YT + s * 0.068, 0] }), S.weld([[x + 0.004, YT + s * 0.072, -0.32], [x + 0.004, YT + s * 0.072, 0.32]], 0.0095, M.cordon));
  for (const sz of [1, -1]) {
    g.add(S.ring(0.036, 0.0255, 0.07, J, { axis: 'x', pos: [x + 0.041, YT, sz * ZT] }), S.weldRing(0.036, 0.0105, M.cordon, { axis: 'x', pos: [x + 0.009, YT, sz * ZT] }), S.bolt(0.012, 0, 'zinc', { axis: 'y', pos: [x + 0.05, YT + 0.035, sz * ZT] }));
    g.add(S.ring(0.03, 0.013, 0.006, 'zinc', { axis: 'x', pos: [x - 0.009, YT, sz * ZT] }), S.bolt(0.02, 0, 'zinc', { axis: '-x', pos: [x - 0.011, YT, sz * ZT] }));
    g.add(...suint(x + 0.0765, 1, YT, sz * ZT, 0.025));
  }
  return fondre(g);
}
const tubeRallonge = (avant, sz, fin) => S.shell(0.025, 0.021, fin + avant - 0.008, M.tube, { axis: 'x', seg: 36, pos: [(fin - avant + 0.008) / 2, YT, sz * ZT] });

const reaProfil = (R, l) => [[0.012, -l / 2], [R, -l / 2], [R, -l / 2 + 0.004], [R - 0.022, -0.004], [R - 0.022, 0.004], [R, l / 2 - 0.004], [R, l / 2], [0.012, l / 2], [0.012, -l / 2]];
function poulieSuperieure(ang, fin) {
  const g = new THREE.Group(), xt = fin - 0.05;
  // traverse boulonnée au bout des tubes, tube central de reprise, chapes
  g.add(box(0.075, 0.085, 0.4, J, { r: 0.004, pos: [xt, YT, 0] }));
  for (const sz of [1, -1]) g.add(S.ring(0.036, 0.0255, 0.1, 'darkSteel', { axis: 'x', pos: [xt, YT, sz * ZT] }), vis([[xt, YT + 0.0425, sz * (ZT + 0.028)], [xt, YT + 0.0425, sz * (ZT - 0.028)]], 0.014, 'y'));
  g.add(S.shell(0.025, 0.021, fin - LG + 0.1, M.tube, { axis: 'x', seg: 32, pos: [(fin + LG - 0.1) / 2, -0.374, 0] }), box(0.06, 0.11, 0.075, J, { r: 0.004, pos: [xt, -0.35, 0] }), vis([[xt, -0.35, 0.0375]], 0.014, 'z'));
  const px = xt + 0.24, py = -0.225;
  for (const sz of [1, -1]) {
    g.add(at(toleXY([[xt + 0.03, YT + 0.04, 0.005], [xt + 0.03, YT - 0.13, 0.005], [px + 0.02, py - 0.045, 0.035], [px + 0.035, py + 0.03, 0.03]], 0.012, J), [0, 0, sz * 0.05], [0, 0, 0]));
    g.add(S.weld([[xt + 0.039, YT + 0.03, sz * 0.058], [xt + 0.039, YT - 0.04, sz * 0.058]], 0.0115, M.cordon));
  }
  g.add(cyl(0.014, 0.14, 'zinc', { axis: 'z', pos: [px, py, 0] }), S.bolt(0.02, 0, 'zinc', { axis: 'z', pos: [px, py, 0.07] }));
  // bras à deux réas
  const b = new THREE.Group();
  for (const sz of [1, -1]) b.add(toleXY([[-0.13, -0.05, 0.045], [0.31, -0.045, 0.045], [0.31, 0.045, 0.045], [-0.13, 0.05, 0.045]], 0.01, J, { z: sz * 0.034 }), cyl(0.022, 0.008, 'zinc', { axis: 'z', pos: [0.265, 0, sz * 0.042] }), cyl(0.022, 0.008, 'zinc', { axis: 'z', pos: [-0.085, 0, sz * 0.042] }));
  for (const x of [0.265, -0.085]) b.add(S.lathe(reaProfil(0.075, 0.04), 'plastic', { axis: 'z', seg: 44, pos: [x, 0, 0] }), cyl(0.013, 0.09, 'steel', { axis: 'z', pos: [x, 0, 0] }), S.bolt(0.014, 0, 'zinc', { axis: 'z', pos: [x, 0, 0.046] }));
  g.add(at(b, [px, py, 0], [0, 0, ang]));
  // ressort de rappel (P02) : de la queue du bras à une patte de la traverse, près du tube, accroché aux deux bouts
  const zr = 0.082, A = new THREE.Vector3(-0.085, 0.035, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), ang).add(V3([px, py, zr])), B = V3([xt + 0.055, YT - 0.05, zr]), d = B.clone().sub(A), D = d.length(); d.normalize();
  const coude = V3([d.x, d.y, 0]), k0 = A.clone().addScaledVector(d, 0.03), k1 = B.clone().addScaledVector(d, -0.03), res = S.spring(0.012, 0.0024, D - 0.06, Math.round((D - 0.06) / 0.0062), 'black', { axis: 'x', perTurn: 12, radial: 5 });
  res.position.copy(k0).add(k1).multiplyScalar(0.5); res.rotation.z = Math.atan2(coude.y, coude.x);
  g.add(res, S.rod(A.clone().addScaledVector(d, 0.006), k0, 0.0026, 'black', 8), S.rod(k1, B.clone().addScaledVector(d, -0.006), 0.0026, 'black', 8));
  g.add(cyl(0.007, zr - 0.026, 'zinc', { axis: 'z', pos: [A.x, A.y, (zr + 0.034) / 2 + 0.004], seg: 16 }), cyl(0.011, 0.004, 'zinc', { axis: 'z', pos: [A.x, A.y, zr + 0.01], seg: 18 }), S.nut(0.013, 0.007, 'zinc', { axis: 'z', pos: [A.x, A.y, 0.044] }));
  for (const c of [A, B]) g.add(at(S.torus(0.008, 0.0024, 'black', { axis: 'z' }), [c.x, c.y, zr]));
  g.add(toleXY([[xt + 0.034, YT - 0.075, 0.004], [xt + 0.06, YT - 0.066, 0.01], [xt + 0.066, YT - 0.04, 0.01], [xt + 0.034, YT - 0.015]], 0.008, J, { z: zr - 0.012 }), cyl(0.0055, 0.028, 'zinc', { axis: 'z', pos: [B.x, B.y, zr - 0.002], seg: 14 }), S.nut(0.012, 0.006, 'zinc', { axis: 'z', pos: [B.x, B.y, zr + 0.009] }));
  return fondre(g);
}
function poulieTige(x, rabattue) {
  const g = new THREE.Group();
  g.add(box(0.05, 0.03, 0.37, J, { r: 0.004, pos: [x, YT + 0.04, 0] }));
  for (const sz of [1, -1]) g.add(box(0.05, 0.062, 0.075, J, { r: 0.006, pos: [x, YT, sz * ZT] }), vis([[x, YT + 0.055, sz * (ZT + 0.026)], [x, YT + 0.055, sz * (ZT - 0.026)]], 0.012, 'y'));
  const b = new THREE.Group(); // étrier et galet en diabolo
  for (const sz of [1, -1]) b.add(toleXY([[-0.022, 0, 0.004], [0.022, 0, 0.004], [0.022, 0.19, 0.02], [-0.022, 0.19, 0.02]], 0.01, J, { z: sz * 0.075 }));
  b.add(S.lathe([[0.01, -0.06], [0.05, -0.06], [0.05, -0.05], [0.024, -0.012], [0.024, 0.012], [0.05, 0.05], [0.05, 0.06], [0.01, 0.06], [0.01, -0.06]], 'darkSteel', { axis: 'z', seg: 36, pos: [0, 0.165, 0] }), cyl(0.011, 0.18, 'zinc', { axis: 'z', pos: [0, 0.165, 0] }), S.nut(0.02, 0.01, 'zinc', { axis: 'z', pos: [0, 0.165, 0.09] }));
  b.add(cyl(0.01, 0.19, 'zinc', { axis: 'z', pos: [0, 0.018, 0] }));
  g.add(at(b, [x + 0.03, YT + 0.055, 0], [0, 0, rabattue ? -1.45 : 0]));
  return fondre(g);
}

// ------------------------------------------------------------------ 5 capot des vannes
const CAP = { x0: -0.92, x1: -0.03, y0: 0.2, y1: 0.78, z0: -0.65, z1: -0.25 };
function capot() {
  const g = new THREE.Group(), { x0, x1, y0, y1, z0, z1 } = CAP, L = x1 - x0, xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, e = 0.004, ch = 0.05;
  const bout = [[z0, y0], [z1, y0], [z1, y1 - ch * 1.2, 0.01], [z1 - ch, y1, 0.01], [z0 + ch, y1, 0.01], [z0, y1 - ch * 1.2, 0.01]];
  g.add(toleZY(bout, 0.005, G, { x: x0, trous: [[z0 + 0.09, y0 + 0.08, 0.02], [z1 - 0.12, y0 + 0.08, 0.02]] }), toleZY(bout, 0.005, G, { x: x1 }));
  // enveloppe pliée (rayon de pliage visible)
  const ext = arrondi([[z0, y0], [z0, y1 - ch * 1.2, 0.014], [z0 + ch, y1, 0.014], [z1 - ch, y1, 0.014], [z1, y1 - ch * 1.2, 0.014], [z1, y0]]);
  const int = arrondi([[z1 - e, y0], [z1 - e, y1 - ch * 1.2 - 0.002, 0.01], [z1 - ch - 0.002, y1 - e, 0.01], [z0 + ch + 0.002, y1 - e, 0.01], [z0 + e, y1 - ch * 1.2 - 0.002, 0.01], [z0 + e, y0]]);
  g.add(at(S.extrude([...ext, ...int].map(([z, y]) => [-z, y]), L, G), [xm, 0, 0], [0, Math.PI / 2, 0]));
  g.add(box(L - 0.02, 0.006, z1 - z0 - 0.02, G, { pos: [xm, y0 + 0.012, zm] }));
  // trappe d'accès aux vannes, à charnière, sur le flanc extérieur ; derrière la fente, les leviers
  const xt = x0 + 0.45, tw = 0.4, th = 0.25, yt = y0 + 0.36;
  g.add(box(tw + 0.012, th + 0.012, 0.002, M.trou, { pos: [xt, yt, z0 - 0.0015] }), box(tw, th, 0.004, G, { r: 0.001, pos: [xt, yt, z0 - 0.004] }), cyl(0.0055, tw, G, { axis: 'x', pos: [xt, yt + th / 2 + 0.004, z0 - 0.006], seg: 12 }));
  for (let i = 0; i < 9; i++) g.add(cyl(0.0065, 0.012, 'darkSteel', { axis: 'x', pos: [xt - tw / 2 + 0.03 + i * 0.0425, yt + th / 2 + 0.004, z0 - 0.006], seg: 12 }));
  for (const s of [-1, 1]) g.add(cyl(0.012, 0.006, 'zinc', { axis: 'z', pos: [xt + s * 0.15, yt - th / 2 + 0.025, z0 - 0.008], seg: 18 }), box(0.016, 0.003, 0.003, M.encre, { pos: [xt + s * 0.15, yt - th / 2 + 0.025, z0 - 0.0115] }));
  // vis de fixation, bande bleue « DIAMEC SMART 6 » (P02)
  g.add(vis([0.06, 0.34, 0.62, L - 0.05].map((d) => [x0 + d, y0 + 0.03, z0 - 0.0005]), 0.012, '-z'), vis([[x0 - 0.0025, y0 + 0.03, z0 + 0.03], [x0 - 0.0025, y0 + 0.03, z1 - 0.03]], 0.012, '-x'));
  g.add(at(group(box(0.46, 0.062, 0.001, M.bleu), at(texte('DIAMEC SMART 6', 0.032), [0, 0, 0.0012])), [x1 - 0.04, y0 + 0.265, z0 - 0.0008], [0, Math.PI, Math.PI / 2]));
  for (const z of [z0 + 0.09, z1 - 0.12]) g.add(S.ring(0.024, 0.014, 0.012, 'rubber', { axis: 'x', pos: [x0 - 0.003, y0 + 0.08, z] }));
  // consoles jaunes entre le pont tournant et le capot (P07)
  g.add(tubeRectX(-0.6, 0.0, 0.262, -0.29, 0.07, 0.07, 0.006, J), box(0.2, 0.03, 0.2, J, { pos: [-0.05, 0.245, -0.28], r: 0.003 }), box(0.5, 0.012, 0.32, J, { pos: [-0.5, 0.2, -0.44] }));
  g.add(S.tube([[-0.44, 0.215, -0.262], [-0.44, 0.38, -0.262], [-0.37, 0.38, -0.262]], 0.008, J, { sharp: true, seg: 24 }));
  // plaque de raccordement à l'arrière ; plaquette des six boyaux du positionneur sur le flanc intérieur
  g.add(box(0.02, 0.42, 0.34, 'darkSteel', { pos: [XP - 0.01, 0.47, zm], r: 0.003 }), vis([[XP, 0.28, zm - 0.15], [XP, 0.28, zm + 0.15], [XP, 0.663, zm - 0.06], [XP, 0.663, zm + 0.085]], 0.012, 'x'));
  g.add(box(0.21, 0.27, 0.008, 'darkSteel', { pos: [-0.79, 0.445, z1 - 0.003], r: 0.002 }), vis([[-0.882, 0.565, z1 + 0.001], [-0.698, 0.565, z1 + 0.001], [-0.698, 0.325, z1 + 0.001], [-0.805, 0.325, z1 + 0.001]], 0.009, 'z'));
  return fondre(g);
}

// ------------------------------------------------------------------ 7 jambes arrière ; 8 palan
function jambe(A, B, sz) {
  const a = V3(A), b = V3(B), dir = b.clone().sub(a).normalize(), D = a.distanceTo(b), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  const t = group(S.lathe([[0, 0.05], [0.036, 0.05], [0.036, D * 0.62], [0.033, D * 0.62 + 0.006], [0, D * 0.62 + 0.006]], M.noir, { seg: 36 }), S.ring(0.042, 0.03, 0.05, M.noir, { pos: [0, D * 0.62 - 0.02, 0] }), S.bolt(0.014, 0, 'zinc', { axis: 'x', pos: [0.041, D * 0.62 - 0.02, 0] }),
    cyl(0.0245, D * 0.38, M.tube, { pos: [0, D * 0.81, 0], seg: 32 }), box(0.022, 0.09, 0.034, 'darkSteel', { r: 0.006, pos: [0, 0.03, 0] }), box(0.022, 0.09, 0.034, 'darkSteel', { r: 0.006, pos: [0, D - 0.005, 0] }));
  t.position.copy(a); t.quaternion.copy(q);
  const g = group(t);
  // chapes : sur le patin et sous la glissière
  g.add(box(0.12, 0.012, 0.1, G, { pos: [a.x, a.y - 0.045, a.z] }), vis([[a.x - 0.045, a.y - 0.039, a.z], [a.x + 0.045, a.y - 0.039, a.z]], 0.014, 'y'));
  for (const s of [1, -1]) g.add(at(toleXY([[-0.03, -0.045], [0.03, -0.045], [0.022, 0.025, 0.02], [-0.022, 0.025, 0.02]], 0.01, G), [a.x, a.y, a.z + s * 0.027]));
  g.add(cyl(0.01, 0.09, 'zinc', { axis: 'z', pos: [a.x, a.y, a.z], seg: 14 }), cyl(0.01, 0.09, 'zinc', { axis: 'z', pos: [b.x, b.y, b.z], seg: 14 }));
  return fondre(g);
}
function palan() {
  const g = new THREE.Group(); // repère du bras
  const x = -0.3, y = 0.3, R = 0.18, l = 0.27;
  g.add(box(0.34, 0.016, 0.33, J, { pos: [x, 0.1, 0], r: 0.003 }), vis([[-0.14, 0.14], [0.14, 0.14], [-0.14, -0.14], [0.14, -0.14]].map(([a, b]) => [x + a, 0.108, b]), 0.018, 'y'));
  // tambour : flasques et câble enroulé
  g.add(S.lathe([[0.02, -l / 2], [R, -l / 2], [R, -l / 2 + 0.008], [0.09, -l / 2 + 0.012], [0.09, l / 2 - 0.012], [R, l / 2 - 0.008], [R, l / 2], [0.02, l / 2]], J, { axis: 'z', seg: 64, pos: [x, y, 0] }));
  const fil_ = [[0.09, -l / 2 + 0.012]]; const n = 26, dz = (l - 0.026) / n;
  for (let i = 0; i < n; i++) { const z = -l / 2 + 0.013 + i * dz; fil_.push([0.153, z], [0.1568, z + dz * 0.3], [0.1568, z + dz * 0.7]); }
  fil_.push([0.153, l / 2 - 0.013], [0.09, l / 2 - 0.012]);
  g.add(S.lathe(fil_, 'steel', { axis: 'z', seg: 56, pos: [x, y, 0] }));
  // bâti : flasques, capot supérieur jaune ajouré
  for (const sz of [1, -1]) g.add(toleXY([[x - 0.15, 0.108], [x + 0.15, 0.108], [x + 0.1, y + 0.05, 0.06], [x + 0.04, y + 0.235, 0.05], [x - 0.09, y + 0.225, 0.05], [x - 0.12, y, 0.05]], 0.012, J, { z: sz * (l / 2 + 0.016) }));
  g.add(at(box(0.13, 0.008, l + 0.03, J, { r: 0.002 }), [x - 0.025, y + 0.222, 0], [0, 0, 0.07]), at(box(0.008, 0.13, l + 0.03, J, { r: 0.002 }), [x + 0.07, y + 0.17, 0], [0, 0, 0.3]));
  for (let i = 0; i < 6; i++) g.add(at(box(0.003, 0.006, l * 0.55, M.trou), [x + 0.0755 + 0.0043 * (3 - i) * -1 + 0.0, y + 0.17 + (i - 2.5) * 0.015, 0], [0, 0, 0.3]));
  // carter de chaîne gris à droite, moteur et bloc à gauche
  g.add(at(S.extrude(arrondi([[-0.06, 0.13, 0.05], [0.1, -0.11, 0.09], [-0.1, -0.11, 0.09]], 0.05), 0.05, G, { bevel: 0.006 }), [x, y + 0.03, -(l / 2 + 0.055)]), S.boltCircle(6, 0.08, 0.01, 0, 'zinc', { axis: '-z', pos: [x, y, -(l / 2 + 0.087)] }));
  g.add(S.lathe([[0, 0], [0.085, 0], [0.085, 0.016], [0.066, 0.022], [0.066, 0.05], [0.05, 0.056], [0.05, 0.125], [0.044, 0.132], [0, 0.132]], M.fonte, { axis: 'z', seg: 40, pos: [x, y, l / 2 + 0.022] }), S.boltCircle(8, 0.074, 0.01, 0, 'zinc', { axis: 'z', pos: [x, y, l / 2 + 0.038] }));
  g.add(box(0.085, 0.07, 0.07, J, { r: 0.005, pos: [x, y + 0.07, l / 2 + 0.115] }));
  g.add(cyl(0.019, 0.05, 'blackCast', { axis: 'z', pos: [x + 0.02, y + 0.07, l / 2 + 0.17] }), box(0.03, 0.03, 0.03, 'plastic', { r: 0.004, pos: [x + 0.02, y + 0.09, l / 2 + 0.18] }));
  return fondre(g);
}

// ------------------------------------------------------------------ 15 chaîne et boyaux (tracés dans le repère du sol, selon la pesanteur)
/** Obstacles contournés par les boyaux pendants : palan, capot, traverse arrière ; e : marge pour un faisceau. */
const boites = (e = 0, palan = 0.3) => [[-0.2, 0.25, 0.5, 0.96, -0.235, palan], [-0.93, -0.03, 0.2, 0.78, -0.65, -0.25], [0.48, 0.72, 0, 0.252, -0.6, 0.6], [-0.26, 0.42, 0, 0.25, -0.335, 0.335], [-0.16, 0.29, 0.2, 0.42, -0.19, 0.19]].map((b) => b.map((v, i) => v + (i % 2 ? e : -e)));
function circuits(pose, R, src) {
  const g = new THREE.Group(), gl = (p) => V3(p).applyMatrix4(R.glissiere), vd = (d) => V3(d).transformDirection(R.glissiere), plat = !pose.incl;
  const { ax, y0, y1, z, W } = CH, rx = pose.rot, mx = rx + CH.mob, rb = (y1 - y0) / 2, yc = (y0 + y1) / 2, b = (ax + mx - CH.brins) / 2;
  const mRot = R.glissiere.clone().multiply(new THREE.Matrix4().makeTranslation(rx, 0, 0));
  // parcours dans la chaîne, décalé de e vers l'extérieur : brin fixe sur le bac, boucle vers l'avant, brin mobile vers le chariot
  const tour = (e, xa, xb) => {
    const q = [], r = rb + e, droit = (u, v, y) => { const n = Math.max(1, Math.round(Math.abs(v - u) / 0.07)); for (let i = 0; i < n; i++) q.push([u + (v - u) * i / n, y]); };
    droit(xa, b, yc - r);
    for (let i = 0; i < 16; i++) { const a = -Math.PI / 2 - Math.PI * i / 16; q.push([b + r * Math.cos(a), yc + r * Math.sin(a)]); }
    droit(b, xb, yc + r); q.push([xb, yc + r]);
    return q;
  };
  const ch = chaine(tour(0, ax, mx).map(([x, y]) => [x, y, z]), W, 0.062); ch.applyMatrix4(R.glissiere); g.add(ch);

  // bac jaune au flanc droit de la glissière, joues du bout fixe, guide-flexibles gris au bord arrière roulé
  const bac = new THREE.Group();
  bac.add(box(1.52, 0.005, 0.215, J, { pos: [1.1, y0 - 0.037, z] }), box(1.52, 0.045, 0.004, J, { pos: [1.1, y0 - 0.017, z - 0.108] }), box(1.36, 0.045, 0.004, J, { pos: [1.02, y0 - 0.017, z + 0.108] }));
  for (const x of [0.5, 1.02, 1.55]) bac.add(toleXY([[x - 0.04, y0 - 0.035], [x + 0.04, y0 - 0.035], [x + 0.04, -0.33, 0.01], [x - 0.04, -0.33, 0.01]], 0.008, J, { z: -0.236 }), box(0.08, 0.008, 0.09, J, { pos: [x, -0.334, -0.196] }), vis([[x, -0.36, -0.24]], 0.012, '-z'));
  for (const sz of [1, -1]) bac.add(box(0.08, 0.05, 0.004, 'darkSteel', { r: 0.001, pos: [ax + 0.02, y0, z + sz * (W / 2 + 0.004)] }));
  const G0 = GUIDE, arc = (r, a0, a1) => Array.from({ length: 11 }, (_, i) => { const a = a0 + (a1 - a0) * i / 10; return [G0.x1 + r * Math.sin(a), G0.y - G0.R + r * Math.cos(a)]; });
  bac.add(toleXY([[G0.x0, G0.y - 0.004], [G0.x0, G0.y], ...arc(G0.R, 0, 1.5), ...arc(G0.R - 0.004, 1.5, 0)], G0.z1 - G0.z0, M.grisPale, { z: (G0.z0 + G0.z1) / 2 }));
  bac.add(box(G0.x1 - G0.x0, 0.03, 0.003, M.grisPale, { pos: [(G0.x0 + G0.x1) / 2, G0.y + 0.011, G0.z0 - 0.0015] }), vis([[1.7, G0.y, -0.452], [1.82, G0.y, -0.452]], 0.01, 'y'));
  // colliers de serrage passés dans les fentes du guide, par paires
  const lien = (x, za, zb, h) => {
    const y = G0.y, e = 0.004;
    bac.add(S.tube([[x, y - 0.001, za - e], [x, y + h * 0.55, za - e], [x, y + h + 0.001, za + 0.008], [x, y + h + 0.001, zb - 0.008], [x, y + h * 0.55, zb + e], [x, y - 0.001, zb + e]], 0.002, 'plastic', { seg: 26, radial: 6, ends: 'none' }));
    for (const zz of [za - e, zb + e]) bac.add(box(0.014, 0.0006, 0.005, M.trou, { pos: [x, y + 0.0002, zz] }));
  };
  for (const x of [1.74, 1.86, 1.98]) { lien(x, -0.423, -0.405, 0.018); lien(x, -0.401, -0.337, 0.03); lien(x, -0.334, x < 1.9 ? -0.299 : -0.275, 0.018); }
  // brides du boyau du porte-tige dans les goussets du bac
  for (const x of [0.5, 1.02, 1.55]) bac.add(S.ring(0.0125, 0.0092, 0.016, 'plastic', { axis: 'x', seg: 18, pos: [x, -0.4, -0.2195] }));
  // brides du vérin d'avance sous la poutre
  for (const x of [2.51, 2.67]) bac.add(box(0.028, 0.007, 0.085, 'plastic', { r: 0.002, pos: [x, -0.4885, -0.089] }), vis([[x, -0.492, -0.089]], 0.009, '-y'));
  bac.applyMatrix4(R.glissiere); g.add(fondre(bac));

  // voies tenues de chaque boyau, du bord roulé du guide au bout mobile de la chaîne
  const voie = (k) => {
    const [zz, r] = VOIES[k], q = [], n = Math.max(2, Math.round(pose.roule / 0.2));
    for (let i = 0; i < n; i++) { const a = pose.roule * (1 - i / n); q.push([G0.x1 + (G0.R + r) * Math.sin(a), G0.y - G0.R + (G0.R + r) * Math.cos(a), zz]); }
    if (k !== 'porteTige') {
      const t = tour(0.0155 - r, G0.x1, rx + (k === 'mandrin' ? 0.215 : 0.362)); if (k === 'mandrin') t.at(-1)[1] += 0.007; // passe au-dessus des autres
      return [...q, ...t.map(([x, y]) => [x, y, zz])].map(gl);
    }
    // porte-tige : quitte le guide vers la poutre et longe la glissière derrière les goussets du bac
    return [...q, [2.02, G0.y + r, zz], [1.95, G0.y + r, zz], [1.88, -0.432, -0.276], [1.8, -0.418, -0.254], [1.72, -0.405, -0.231], [1.65, -0.4, -0.2205], [1.55, -0.4, -0.2195], [1.3, -0.4, -0.2195], [1.02, -0.4, -0.2195], [0.75, -0.4, -0.2195], [0.5, -0.4, -0.2195], [0.43, -0.4, -0.2195]].map(gl);
  };
  const arrivees = {
    A: monter(prisePosee(ROTATION.A, mRot), 0.015, { vers: vd([-1, 0, 0]) }), B: monter(prisePosee(ROTATION.B, mRot), 0.015, { vers: vd([-1, 0, 0]) }),
    drain: monter(prisePosee(ROTATION.drain, mRot), 0.009), pilote: monter(prisePosee(ROTATION.pilote, mRot), 0.007), mandrin: monter(prisePosee(ROTATION.mandrin, mRot), 0.009),
    porteTige: monter(prisePosee(PORTE, R.glissiere), 0.009, { vers: vd([0, -1, -0.25]) }),
  };
  // mandrin : le boyau sort de la chaîne, tourne à 8 rayons par-dessus les autres et redescend sur le mandrin
  const arcMandrin = [[30, 0.158], [55, 0.17], [80, 0.181], [105, 0.189], [130, 0.1935]].map(([a, y]) => { const t = (a * Math.PI) / 180; return [0.215 + 0.08 * Math.sin(t), y, -0.334 - 0.08 * Math.cos(t)]; }).concat([[0.236, 0.188, -0.232], [0.209, 0.166, -0.196]]).map((p) => V3(p).applyMatrix4(mRot));
  const libres = { A: { k: 0.35 }, B: { k: 0.35 }, drain: { k: 0.3 }, pilote: { k: 0.3 }, porteTige: { k: 0.45 }, mandrin: { par: arcMandrin } };
  // du capot au guide : les six boyaux réunis sous une gaine spiralée noire
  const noms = Object.keys(VOIES), tenus = noms.map(voie), departs = noms.map((k) => monter(CAPOT[k], VOIES[k][1]));
  const dE = vd([Math.cos(pose.roule), -Math.sin(pose.roule), 0]), cE = [G0.x1 + (G0.R + 0.012) * Math.sin(pose.roule), G0.y - G0.R + (G0.R + 0.012) * Math.cos(pose.roule), -0.35];
  const axe = portee({ p: [0.075, 0.555, -0.4775], d: [1, 0, 0] }, { p: gl(cE), d: dE }, 0.02, plat
    ? { par: [[0.17, 0.537, -0.476], [0.27, 0.48, -0.468], [0.365, 0.434, -0.458], [0.465, 0.432, -0.447], [0.55, 0.48, -0.434], [0.6, 0.565, -0.42], [0.603, 0.67, -0.406], [0.555, 0.775, -0.392], [0.47, 0.86, -0.378], [0.37, 0.92, -0.365], [0.27, 0.957, -0.355]] }
    : { par: [[0.16, 0.556, -0.476], [0.26, 0.586, -0.47], [0.34, 0.66, -0.46], [0.365, 0.77, -0.447], [0.345, 0.92, -0.43], [0.285, 1.1, -0.414], [0.2, 1.3, -0.397], [0.1, 1.48, -0.38], [0, 1.64, -0.366], [-0.085, 1.745, -0.356]] });
  const T = toron(semis(axe, 0.022), noms.map((k, i) => ({ a: departs[i], b: { p: tenus[i][0], d: dE }, r: VOIES[k][1] })), { t0: 0.2, t1: 0.74 });
  g.add(gaineSpiralee(T.coeur, T.R, M.gaineNoire));
  noms.forEach((k, i) => {
    const q = tenus[i], n = q.length, bout = { p: q[n - 1], d: q[n - 1].clone().sub(q[n - 2]).normalize() }, r = VOIES[k][1];
    const etiq = { A: ['u6-rotation', 'Moteur de rotation', 'Capot des vannes', 'Moteur de rotation, premier orifice (rang supposé)'], B: ['u6-rotation', 'Moteur de rotation', 'Capot des vannes', 'Moteur de rotation, second orifice (rang supposé)'], porteTige: ['u6-porte-tige', 'Porte-tige (ouverture hydraulique)', 'Capot des vannes', 'Porte-tige'] }[k];
    g.add(nommer(gaine([...T.lignes[i], ...q.slice(1), ...portee(bout, arrivees[k], r, libres[k]).slice(1)], r), etiq), departs[i].objet, arrivees[k].objet);
  });

  // vérin d'avance : sous la poutre dans deux brides, puis en pente jusqu'au capot
  const ra = 0.011, deuxBoyaux = (etiq, dep, arr, prolonge, libre) => { // paire du capot à deux raccords (ou brides), sans croisement
    const l = nappe(dep.map((e, i) => ({ a: e, b: arr[i], r: ra })), { libre });
    l.forEach((pts, i) => g.add(nommer(gaine(prolonge ? [...pts, ...prolonge(i)] : pts, ra), etiq), dep[i].objet));
  };
  const fonds = AVANCE.map((q) => monter(prisePosee(q, R.glissiere), ra, { vers: vd([0, -0.72, -0.69]) })); fonds.forEach((f) => g.add(f.objet));
  const sous = [-0.103, -0.075].map((zz) => [[2.47, -0.472], [2.53, -0.472], [2.62, -0.473], [2.7, -0.4775], [2.78, -0.486], [2.845, -0.4905]].map(([x, y]) => gl([x, y, zz])));
  deuxBoyaux(['u6-avance', "Vérin d'avance", 'Capot des vannes', "Vérin d'avance, flasque arrière"], CAPOT.avance.map((q) => monter(q, ra)), sous.map((l) => ({ p: l[0], d: vd([-1, 0, 0]) })), (i) => [...sous[i].slice(1), ...portee({ p: sous[i][5], d: vd([1, 0, 0]) }, fonds[i], ra, { k: i ? 0.42 : 0.56 }).slice(1)],
    { par: plat ? [[0.12, 0.588, -0.395], [0.22, 0.555, -0.394], [0.32, 0.51, -0.385], [0.41, 0.49, -0.36], [0.465, 0.52, -0.32], [0.48, 0.59, -0.27], [0.47, 0.68, -0.215], [0.458, 0.77, -0.165], [0.456, 0.845, -0.128], [0.474, 0.908, -0.102]]
      : [[0.12, 0.598, -0.394], [0.2, 0.625, -0.388], [0.262, 0.69, -0.372], [0.285, 0.79, -0.35], [0.27, 0.95, -0.32], [0.215, 1.15, -0.285], [0.13, 1.36, -0.24], [0.02, 1.57, -0.195], [-0.09, 1.75, -0.155], [-0.17, 1.9, -0.12], [-0.19, 2.0, -0.1], [-0.173, 2.075, -0.091]] });
  // palan : pression et retour, derrière le tambour
  const mp = PALAN.map((q) => monter(prisePosee(q, R.bras), ra, { vers: V3([1, 0, 0]).transformDirection(R.bras) })); mp.forEach((f) => g.add(f.objet));
  deuxBoyaux(['u6-palan', 'Palan de travail au câble', 'Capot des vannes', 'Moteur du palan'], CAPOT.palan.map((q) => monter(q, ra)), mp, null, { mou: 1.02, courbe: 8, boites: boites(0.012, 0.16), sol: 0.25, via: [[0.22, 0.585, -0.325], [0.365, 0.555, -0.22], [0.43, 0.555, -0.03], [0.39, 0.625, 0.15], [0.25, 0.75, 0.24]] });
  // positionneur : deux boyaux par vérin, du flanc intérieur du capot au bloc de retenue
  src.positionneur.forEach((l, k) => l.forEach((q, j) => g.add(flexible(q, CAPOT.positionneur[k][1 - j], 0.009, { circuit: ['u6-positionneur', 'Positionneur', 'Vannes de réglage, sous le capot', k < 2 ? 'Vérin de relevage' : 'Vérin de bascule'], versA: [-1, 0.1, -0.2], raccordA: { coude: 45 }, libres: [{ k: 0.55 }] }))));
  return fondreBoyaux(g);
}
/** Garde les instances (chaîne) et fusionne le reste par matière. */
function fondreBoyaux(g) {
  const inst = []; g.updateMatrixWorld(true);
  g.traverse((o) => { if (o.isInstancedMesh) inst.push(o); });
  for (const o of inst) { const m = o.matrixWorld.clone(); o.removeFromParent(); m.decompose(o.position, o.quaternion, o.scale); }
  const f = fondre(g); inst.forEach((o) => f.add(o));
  return f;
}

/** Assemblage P02. opts.pose : 'plat' (vue d'ensemble) ou 'travail'. */
export default function P02(api, opts = {}) {
  const pose = POSES[opts.pose || 'travail'], R = reperes(pose), fin = opts.pose === 'plat' ? 3.5 : 3.5;
  const parts = {};
  const enGlissiere = (o) => { const u = o.userData; const g = poser(o, R.glissiere); g.userData.src = u; return g; };
  const incl = new THREE.Vector3(1, 0, 0).transformDirection(R.glissiere), haut = new THREE.Vector3(0, 1, 0).transformDirection(R.glissiere);
  const ecl = (s, h, z = 0) => [incl.x * s + haut.x * h, incl.y * s + haut.y * h, z];
  const mettre = (ref, o, e, o2) => api.part(ref, o, e, o2);

  mettre('1', enGlissiere(chassis()), ecl(0, 0.35));
  const rotation_ = rotation(), porte = porteTige(), cap = capot(), pos = positionneur(pose, R), pal = palan();
  mettre('2', enGlissiere(at(rotation_, [pose.rot, 0, 0])), ecl(0, 1.0));
  mettre('3', enGlissiere(porte), ecl(-0.3, 0.75));
  mettre('4', enGlissiere(console_(pose.avant)), ecl(-0.5, 0.2));
  mettre('5', cap, [0, 0.1, -0.8]);
  mettre('6', patin(), [0, -0.35, 0]);
  if (pose.tige) for (const sz of [1, -1]) {
    const B = new THREE.Vector3(2.72, -0.487, sz * 0.16).applyMatrix4(R.glissiere);
    mettre('7', jambe([1.18, 0.21, sz * 0.51], B, sz), [0.6, 0, sz * 0.25]);
  }
  mettre('8', poser(pal, R.bras), [0.7, 0.15, 0]);
  mettre('9', enGlissiere(poulieSuperieure(pose.poulie, fin)), ecl(0.6, 0.15));
  mettre('10', enGlissiere(poulieTige(3.12, !pose.tige)), ecl(0.35, 0.55));
  mettre('12', pos, [-0.2, -0.05, 0.6]);
  mettre('13', pont(), [0, -0.12, 0]);
  for (const sz of [1, -1]) mettre('14', enGlissiere(tubeRallonge(pose.avant, sz, fin)), ecl(0, 0.55, sz * 0.25));
  mettre('15', circuits(pose, R, { positionneur: pos.userData.prises }), [0, 0.1, -0.45]);
  if (!opts.sansRHS) {
    const h = api.sub('P03', { bras: 1.15, sansTige: true, pesanteur: new THREE.Vector3(0, -1, 0).transformDirection(R.glissiere.clone().invert()).toArray() });
    h.applyMatrix4(R.glissiere);
    mettre('16', h, [0, 0.1, 1.1]);
    mettre('17', liaisonRHS(R, h.userData.view.anchors), [0, -0.1, 0.5]);
  }
  return { view: { dir: [-0.75, 0.42, -1], anchors: { R } } };
}

/** Pression RHP1, retour RHT1 et câble : du capot des vannes au manipulateur, bridés sur la tôle derrière le pont tournant. */
export function liaisonRHS(R, anc) {
  const g = new THREE.Group(), tenu = [[0.4512, 0.2215], [0.4375, 0.207], [0.465, 0.207]].map(([x, y]) => [-0.2, -0.05, 0.1, 0.24].map((z) => V3([x, y, z]))), rs = [0.0075, 0.0125, 0.0125];
  const dep = [presseEtoupe(CAPOT.cableRHS, rs[0]), monter(CAPOT.RHP1, rs[1]), monter(CAPOT.RHT1, rs[2])], arr = [prisePosee(anc.cable, R.glissiere), ...anc.arrivee.map((q, i) => monter(prisePosee(q, R.glissiere), rs[1 + i], { adapt: false }))];
  const l1 = nappe(dep.map((a, i) => ({ a, b: { p: tenu[i][0], d: V3([0, 0, -1]) }, r: rs[i] })), { libre: { k: 0.42 }, jeu: 0.001 });
  // à plat : la nappe fait le tour du pont tournant, posée sur la tôle, passe une troisième bride et monte sous le support
  const xc = 0.08, aBride = rad(43);
  if (R.plat) tenu.forEach((t) => {
    const { x, y } = t[0], rc = Math.hypot(x - xc, 0.24);
    t.length = 3; // jusqu'à z = 0,1
    for (let a = 32; a <= 56; a += 6) t.push(V3([xc + rc * Math.cos(rad(a)), y, rc * Math.sin(rad(a))]));
  });
  const fin = tenu.map((t) => ({ p: t.at(-1), d: t.at(-1).clone().sub(t.at(-2)).normalize() }));
  const l2 = nappe(arr.map((b, i) => ({ a: fin[i], b, r: rs[i] })), { jeu: 0.001, libre: R.plat ? { k: 0.5 } : { mou: 1.04, courbe: 7, sol: 0.213, via: [[0.45, 0.5, 0.45], [0.36, 0.95, 0.5], [0.12, 1.32, 0.5]] } });
  const etiq = [null, ['u6-rhp1', 'RHP1, pression du manipulateur', 'Capot des vannes', 'Support du manipulateur'], ['u6-rht1', 'RHT1, retour du manipulateur', 'Capot des vannes', 'Support du manipulateur']];
  l1.forEach((l, i) => { g.add(nommer(gaine([...l, ...tenu[i].slice(1, -1), ...l2[i]], rs[i], i ? 'hose' : 'rubber'), etiq[i]), dep[i].objet); if (arr[i].objet) g.add(arr[i].objet); });
  const bride = () => group(box(0.1, 0.008, 0.028, 'zinc', { r: 0.002, pos: [0.437, 0.2335, 0] }), box(0.008, 0.042, 0.028, 'zinc', { r: 0.002, pos: [0.391, 0.2165, 0] }), vis([[0.375, 0.199, 0]], 0.012, 'y'), box(0.036, 0.005, 0.028, 'zinc', { r: 0.001, pos: [0.373, 0.1965, 0] }));
  for (const z of R.plat ? [-0.17, 0.06] : [-0.17, 0.21]) g.add(at(bride(), [0, 0, z]));
  if (R.plat) { // la même bride, tournée autour du centre du pont tournant (rayon des boyaux un peu plus grand)
    const dr = Math.hypot(0.4375 - xc, 0.24) - (0.4375 - xc), b = group(at(bride(), [dr - xc, 0, 0])), t = new THREE.Group();
    b.rotation.y = -aBride; t.add(b); t.position.x = xc; g.add(t);
  }
  return fondre(g);
}
