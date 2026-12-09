// P016 — Table du mât DR-0119-A-00018 « TABLE MAT TUB. M.V » (manuel DR-0119, page 3/10 ; repère 4 de la glissière).
// Repère : celui de la glissière P014 (repère naturel du mât) — origine sur l'axe du mât à son bout avant, x vers
// l'avant, y vers le haut (côté table), z à droite ; la table est centrée en x = TX (TABLE_X de P014, ou
// opts.tableX), comme le bloc simplifié du repère 4 de P014 : P014 l'insère sans déplacement
// (api.part('4', api.sub('P016', { tableX }), …)).
// Construction (dessin p. 3) : une plaque de table (sur laquelle se boulonne le carter XHS) repose de chaque côté sur
// une cornière de côté (4) qui enveloppe la glissière en V du mât ; dans la cornière, un patin en téflon à gorge en V
// (2) glisse sur le rail, poussé par un fer plat (3) que serrent quatre vis de pression à tête carrée (16) et leurs
// contre-écrous (17) ; aux deux bouts de chaque patin, une butée (1) tenue par quatre vis 3/8 (13, 14, 15). Sous la
// plaque, les deux attaches (6) en chape de la tige du vérin d'avance et leur plaque d'appui (5), vis 1/2 (7, 8).
// Cotes hors tout : 0,56 (x) × 0,23 (y, de −0,105 à 0,125) × 0,64 m (z). Cotes de P014 (plaque 0,56 m de long, dessus
// à y = 0,12 sous la semelle du XHS ; membrures à ZO = 0,245 ; rail en V à 45° de 30 mm ; œil du vérin en
// [TX − 0,2 ; −0,02 ; 0]) ; visserie aux cotes de ses désignations (5/8-11, 1/2-13, 3/8-16) ; épaisseurs des tôles,
// section des patins et position des vis estimées à l'échelle du dessin.
// Plaque de table et ses deux butées d'appui du dessus : sans repère dans la liste (dessinées hors liste ; les butées
// du dessus, cachées sous la semelle du XHS, ne sont pas dessinées).
import { inch } from '../dim.js';
import { MAST, TABLE_X, FEED_Y } from './P014.js';
import { toleZY, tole, toleXZ, rect } from '../outils.js';

export default function P016(api, opts = {}) {
  const { S } = api;
  const { at, cyl, ring, box, bolt, nut } = S;
  const I = inch;
  const TX = opts.tableX ?? TABLE_X;
  const { zc, cw, ch } = MAST;
  const yT = ch / 2, ZO = zc + cw / 2; // 0,08 ; 0,245
  const LT = 0.56, hx = LT / 2;
  const yP0 = 0.09, yP1 = 0.12; // plaque de table
  const zW0 = 0.29, zW1 = 0.306; // âme de la cornière
  const yB = -0.105; // dessous de la cornière
  const zR = ZO + 0.008, rA = 0.0212; // centre et demi-diagonale du rail en V (P014)
  const xs9 = [-0.24, -0.17, 0.17, 0.24]; // vis du dessus, hors de la semelle du XHS
  const xs10 = [-0.21, -0.07, 0.07, 0.21];

  // Plaque de table (hors liste) : percée des huit vis 5/8 du dessus.
  const trous = [];
  for (const s of [-1, 1]) for (const dx of xs9) trous.push([dx, s * 0.272, I(0.34)]);
  api.add(toleXZ(api, rect(TX, 0, LT, 2 * zW0), yP1 - yP0, (yP0 + yP1) / 2, 'red', trous.map(([x, z, r]) => [TX + x, z, r])));

  for (const s of [-1, 1]) {
    const Z = (z) => s * z;
    const zy = (pts) => pts.map(([z, y]) => [Z(z), y]);

    // 4 — cornière de côté : âme, aile sous la plaque, retour sous la membrure (profil en C qui enveloppe le rail).
    const prof = zy([[0.25, 0.074], [zW0, 0.074], [zW0, 0.09], [0.25, 0.09]]);
    const ame = zy([[zW0, yB], [zW1, yB], [zW1, yP1], [zW0, yP1]]);
    const retour = zy([[0.228, yB], [zW0, yB], [zW0, yB + 0.015], [0.228, yB + 0.015]]);
    const cor = S.group(...[prof, ame, retour].map((p) => toleZY(api, p, LT, TX, 'red')));
    api.part('4', cor, [0, 0, s * 0.3]);

    // 2 — patin en téflon à gorge en V (blanc), le long du rail.
    const zt0 = zR + 0.003, zt1 = 0.282;
    const patin = zy([[zt0, -0.05], [zt1, -0.05], [zt1, 0.05], [zt0, 0.05], [zt0, rA + 0.003], [zR + rA + 0.004, 0], [zt0, -rA - 0.003]]);
    api.part('2', toleZY(api, patin, LT - 0.03, TX, 'white'), [0, 0, s * 0.18]);
    // 3 — fer plat pousse-téflon.
    api.part('3', toleZY(api, zy([[zt1, -0.045], [zW0, -0.045], [zW0, 0.045], [zt1, 0.045]]), LT - 0.05, TX, 'steel'), [0, 0, s * 0.24]);

    // 16 — vis de pression à tête carrée 1/2-13 × 2 1/2 (bout cuvette) au travers de l'âme ; 17 — contre-écrous.
    for (const dx of xs10) {
      const x = TX + dx;
      const ax = s > 0 ? 'z' : '-z';
      const vis = S.group(
        at(cyl(I(0.25), I(2.5), 'zinc', { axis: 'z', seg: 12 }), [0, 0, s * (0.29 + I(1.25))]),
        at(box(I(0.75), I(0.75), I(0.5), 'zinc', { r: 0.001 }), [0, 0, s * (0.29 + I(2.75))]),
      );
      api.part('16', at(vis, [x, 0, 0]), [0, 0, s * 0.42]);
      api.part('17', nut(I(0.75), I(0.44), 'zinc', { axis: ax, pos: [x, 0, s * (zW1 + I(0.22))] }), [0, 0, s * 0.36]);
    }

    // 10 — vis à embase 5/8-11 × 2 1/2 dans le chant de la plaque ; 11 — rondelles larges ; 12 — Grower (×8 ici).
    for (const dx of xs10) {
      const x = TX + dx, y = (yP0 + yP1) / 2 + 0.002;
      const ax = s > 0 ? 'z' : '-z';
      api.part('11', ring(I(0.81), I(0.34), I(0.13), 'zinc', { axis: 'z', pos: [x, y, s * (zW1 + I(0.065))] }), [0, 0, s * 0.5]);
      api.part('12', ring(I(0.58), I(0.33), I(0.16), 'zinc', { axis: 'z', pos: [x, y, s * (zW1 + I(0.21))] }), [0, 0, s * 0.53]);
      api.part('10', bolt(I(0.625), I(2.5), 'zinc', { axis: ax, pos: [x, y, s * (zW1 + I(0.29))] }), [0, 0, s * 0.58]);
    }

    // 9 — vis à embase 5/8-11 × 1 3/4 du dessus (plaque → aile de la cornière) ; 12 — Grower (×8 ici).
    for (const dx of xs9) {
      const x = TX + dx, z = s * 0.272;
      api.part('12', ring(I(0.58), I(0.33), I(0.16), 'zinc', { pos: [x, yP1 + I(0.08), z] }), [0, 0.12, s * 0.3]);
      api.part('9', bolt(I(0.625), I(1.75), 'zinc', { pos: [x, yP1 + I(0.16), z] }), [0, 0.2, s * 0.3]);
    }

    // 1 — butées de téflon aux deux bouts (tôle à encoche en V) ; 13, 14, 15 — vis 3/8-16 × 1 1/2, rondelles
    // étroites et Grower (quatre par butée).
    const but = zy([[zR + 0.003, -0.08], [zW1, -0.08], [zW1, 0.08], [zR + 0.003, 0.08], [zR + 0.003, rA + 0.003], [zR + rA + 0.006, 0], [zR + 0.003, -rA - 0.003]]);
    for (const e of [-1, 1]) {
      const xb = TX + e * (hx + 0.005);
      api.part('1', toleZY(api, but, 0.01, xb, 'red'), [e * 0.15, 0, s * 0.12]);
      for (const [y, z] of [[0.065, 0.298], [-0.065, 0.298], [0.035, 0.27], [-0.035, 0.27]]) {
        const p = [xb + e * 0.005, y, s * z];
        const ax = e > 0 ? 'x' : '-x';
        api.part('14', ring(I(0.41), I(0.2), I(0.065), 'zinc', { axis: 'x', pos: [p[0] + e * I(0.033), y, s * z] }), [e * 0.2, 0, s * 0.12]);
        api.part('15', ring(I(0.34), I(0.2), I(0.1), 'zinc', { axis: 'x', pos: [p[0] + e * I(0.115), y, s * z] }), [e * 0.24, 0, s * 0.12]);
        api.part('13', bolt(I(0.375), I(1.5), 'zinc', { axis: ax, pos: [p[0] + e * I(0.165), y, s * z] }), [e * 0.3, 0, s * 0.12]);
      }
    }
  }

  // 6 — attaches du vérin d'avance (×2) : flasques en chape sous la plaque, qui descendent par la fente du treillis
  // du mât (P019) et serrent l'entretoise et le collier du corps du vérin (P014, repères 20 et 19 : deux axes
  // Ø 1/2 po en TX − 0,2 ± 0,035, à y = FEED_Y + 0,05).
  const xa = TX - 0.2, ya = FEED_Y + 0.05;
  const flasque = [[xa - 0.07, yP0 - 0.012], [xa + 0.07, yP0 - 0.012], [xa + 0.07, ya - 0.012], [xa - 0.07, ya - 0.012]];
  for (const s of [-1, 1]) api.part('6', at(tole(api, flasque, 0.025, 'red', [[xa - 0.035, ya, I(0.26)], [xa + 0.035, ya, I(0.26)]]), [0, 0, s * 0.035]), [0, -0.15, s * 0.12]);
  // 5 — plaque support des flasques, vissée sous la plaque de table (au-dessus du treillis du mât) ; 7 — vis
  // 1/2-13 × 1 1/2 (×4) et 8 — Grower, têtes en dessous, de part et d'autre des flasques et hors des traverses.
  const yS = yP0 - 0.006;
  api.part('5', toleXZ(api, rect(xa, 0, 0.14, 0.16), 0.012, yS, 'red', [[xa - 0.06, -0.065, I(0.28)], [xa - 0.025, -0.065, I(0.28)], [xa - 0.06, 0.065, I(0.28)], [xa - 0.025, 0.065, I(0.28)]]), [0, -0.28, 0]);
  for (const dx of [-0.06, -0.025]) for (const z of [-0.065, 0.065]) {
    api.part('8', ring(I(0.45), I(0.26), I(0.12), 'zinc', { pos: [xa + dx, yS - 0.006 - I(0.06), z] }), [0, -0.36, 0]);
    api.part('7', bolt(I(0.5), I(1.5), 'zinc', { axis: '-y', pos: [xa + dx, yS - 0.006 - I(0.12), z] }), [0, -0.44, 0]);
  }

  return { view: { dir: [0.9, 0.7, 1] } };
}
