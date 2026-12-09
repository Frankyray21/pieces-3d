// P019 — Mât 110 po DR-0119-A-00022 « MAT 110PO TUB. SLIDE V » (manuel DR-0119, page 6/10 ; repère 7 de la glissière).
// Repère : celui de la glissière P014 — origine sur l'axe du mât à son bout avant (côté trou), x vers l'avant, y vers
// le haut (côté table), z à droite ; le mât s'étend de x = 0 à x = −L (L = 110 po). P014 l'insère sans déplacement
// (api.part('7', api.sub('P019'), …)).
// Corps (sans repère dans la liste, dessiné hors liste) aux cotes du bloc du repère 7 de P014, calées sur les photos
// de la MRI 4845 (deux membrures de 90 × 160 mm à 0,4 m d'entraxe reliées par un treillis en croix, rail en V et
// bande d'usure sur chaque flanc, caissons et plaques de bout ; le dessin du manuel montre un mât tubulaire fermé :
// la photo fait foi) ; s'y ajoutent, d'après le dessin, les plaquettes de retenue des bandes d'usure le long des
// flancs, les trous des plaques de bout et la plaque arrière à fenêtre carrée.
// Pièces de la liste : 1 bagues 1 3/4 po (×2) et 4 axe du vérin d'avance de la table, au fond du vérin (point A du
// vérin 9 de P014, x = −L + 0,5) ; 2 attache MA094 du vérin d'avance du mât sous le caisson avant, 3 son axe MA621 et
// 5 l'écrou 1/4-20 qui le retient ; 6, 7, 8 rondelles et vis 1/2-13 × 1 1/4 de l'attache (×4).
// Cotes hors tout : 2,79 × 0,24 × 0,55 m (avec les rails). Cotes cotées : longueur 110 po, visserie ; estimées :
// sections (photos), attache MA094 (échelle du dessin).
import { inch } from '../dim.js';
import { MAST, FEED_X, FEED_Y } from './P014.js';
import { M, toleZY, rect } from '../outils.js';

export default function P019(api) {
  const { S } = api;
  const { at, group, box, cyl, ring, bolt, nut } = S;
  const I = inch;
  const { L, zc, cw, ch } = MAST;
  const yT = ch / 2, ZO = zc + cw / 2, gap = 2 * zc - cw;

  // Corps du mât (hors liste).
  {
    const g = group();
    for (const s of [-1, 1]) {
      g.add(box(L, ch, cw, 'red', { r: 0.008, pos: [-L / 2, 0, s * zc] }));
      g.add(box(L - 0.5, 0.075, 0.008, M.alu, { pos: [-L / 2 + 0.12, 0, s * (ZO + 0.004)] }));
      g.add(at(box(L - 0.5, 0.03, 0.03, 'steel'), [-L / 2 + 0.12, 0, s * (ZO + 0.008)], [Math.PI / 4, 0, 0]));
      // Plaquettes de retenue de la bande d'usure (dessin : quatre par flanc, deux vis chacune).
      for (const x of [-0.76, -1.21, -1.66, -2.11]) {
        g.add(box(0.07, 0.03, 0.008, 'red', { r: 0.002, pos: [x, -0.055, s * (ZO + 0.004)] }));
        for (const dx of [-0.022, 0.022]) g.add(bolt(I(0.25), I(0.5), 'zinc', { axis: s > 0 ? 'z' : '-z', pos: [x + dx, -0.055, s * (ZO + 0.008)] }));
      }
    }
    const x0 = -0.46, x1 = -L + 0.46, n = 6, pas = (x0 - x1) / n;
    const diag = Math.hypot(pas, gap), a = Math.atan2(gap, pas);
    // Le treillis du dessus (côté table) laisse une fente axiale de 2 × FENTE où passent les flasques de la table
    // (P016, repère 6) qui tiennent le vérin d'avance : diagonales et traverses du dessus en deux demi-barres.
    const FENTE = 0.05;
    const barres = [];
    for (let k = 0; k < n; k++) {
      const xm = x0 - pas * (k + 0.5);
      for (const s of [-1, 1]) for (const c of [-1, 1]) {
        // demi-diagonale du flanc c jusqu'au bord de la fente (z = c·FENTE)
        const zA = c * (gap / 2), zB = c * FENTE;
        const xA = xm - s * c * (pas / 2), xB = xm - s * c * (pas / 2) * (FENTE / (gap / 2));
        const lg = Math.hypot(xB - xA, zB - zA);
        barres.push(at(box(lg, 0.012, 0.04, 'red'), [(xA + xB) / 2, yT - 0.012, (zA + zB) / 2], [0, -Math.atan2(zB - zA, xB - xA), 0]));
      }
    }
    for (let k = 0; k <= n; k++) {
      for (const c of [-1, 1]) barres.push(box(0.045, 0.012, gap / 2 - FENTE, 'red', { pos: [x0 - pas * k, yT - 0.012, c * (gap / 4 + FENTE / 2)] }));
      barres.push(box(0.05, 0.012, gap, 'red', { pos: [x0 - pas * k, -yT + 0.012, 0] }));
    }
    g.add(S.merged(barres, 'red'));
    // Caisson avant et plaque de bout percée (fenêtre carrée et trous de la plaque d'ancrage).
    g.add(box(0.42, ch, gap, 'red', { pos: [-0.23, 0, 0] }));
    const bout = (x, autres = []) => toleZY(api, rect(0, 0, 2 * ZO, ch + 0.02), 0.02, x, 'red',
      [rect(0, -0.01, 0.07, 0.07), [-0.2, 0.05, 0.009], [0.2, 0.05, 0.009], [-0.2, -0.05, 0.009], [0.2, -0.05, 0.009], ...autres]);
    g.add(bout(-0.01));
    // Caisson arrière : plaque boulonnée à fenêtre carrée (boulons jaunis), verrou à crochet et son axe.
    const xa = -L + 0.21;
    // (caisson creux : dessus, dessous et cloison de fond entre les membrures ; les écrous du support de tige P018 et
    // de la poulie P017 se logent dedans)
    for (const y of [yT - 0.006, -yT + 0.006]) g.add(box(0.42, 0.012, gap, 'red', { pos: [xa, y, 0] }));
    g.add(box(0.012, ch, gap, 'red', { pos: [xa + 0.204, 0, 0] }));
    g.add(S.at(S.extrude(rect(0, 0, 0.4, 2 * ZO + 0.05), 0.014, 'red', { holes: [rect(0.03, 0, 0.1, 0.1)] }), [xa, yT + 0.007, 0], [Math.PI / 2, 0, 0]));
    for (const dx of [-0.17, 0, 0.17]) for (const z of [-ZO, -0.1, 0.1, ZO]) {
      if (dx === 0 && Math.abs(z) < 0.2) continue;
      g.add(bolt(I(0.5), I(1), 'brass', { pos: [xa + dx, yT + 0.014, z] }));
    }
    g.add(box(0.15, 0.03, 0.2, 'red', { r: 0.005, pos: [xa - 0.02, yT + 0.03, 0.02] }));
    g.add(box(0.1, 0.03, 0.1, 'red', { r: 0.005, pos: [xa - 0.08, yT + 0.03, 0.12] }));
    g.add(at(cyl(0.02, 0.05, 'steel', { axis: 'y' }), [xa + 0.01, yT + 0.04, 0.06]));
    g.add(bolt(I(0.5), I(1), 'brass', { pos: [xa - 0.07, yT + 0.045, 0.06] }));
    // (plaque arrière percée pour les quatre vis 1/2 po des pattes du support de tige P018 : y −0,05 / 0,06, z 0,033 / 0,07)
    g.add(bout(-L + 0.01, [-0.05, 0.06].flatMap((y) => [0.033, 0.07].map((z) => [z, y, I(0.3)]))));
    api.add(g);
  }

  // 1 — bagues 1 3/4 po (×2) soudées sur les faces intérieures des membrures ; 4 — axe de l'œil de tige du vérin
  // d'avance (Ø 1 1/4 po, tête côté droit). Le dessin (page 6) met les bagues à l'avant du mât, juste derrière le
  // caisson avant : la tige est ancrée à l'avant et le corps du vérin suit la table (P014, repère 9).
  const xA = FEED_X, yA = FEED_Y, zi = zc - cw / 2;
  for (const s of [-1, 1]) api.part('1', at(ring(I(0.875), I(0.64), 0.025, 'steel', { axis: 'z', seg: 24 }), [xA, yA, s * (zi - 0.0125)]), [0, 0, s * 0.12]);
  api.part('4', group(
    at(cyl(I(0.625), 2 * zi + 0.01, 'steel', { axis: 'z', seg: 20 }), [xA, yA, 0]),
    at(cyl(I(1.1), 0.01, 'steel', { axis: 'z', seg: 20 }), [xA, yA, zi - 0.03]),
  ), [0, -0.12, 0.4]);

  // 2 — attache MA094 du vérin d'avance du mât : platine boulonnée sous le caisson avant, oreille percée ;
  // 3 — axe MA621 ; 5 — écrou 1/4-20 de l'axe.
  const xm = -0.33, yb = -yT;
  api.part('2', group(
    box(0.16, 0.014, 0.16, 'red', { r: 0.002, pos: [xm, yb - 0.007, 0] }),
    S.at(S.extrude([[-0.04, 0], [0.04, 0], [0.04, -0.045], [0.0, -0.075], [-0.04, -0.045]], 0.03, 'red', { holes: [[0, -0.045, I(0.39)]] }), [xm, yb - 0.014, 0]),
  ), [0, -0.25, 0]);
  api.part('3', group(
    at(cyl(I(0.375), 0.07, 'steel', { axis: 'z', seg: 16 }), [xm, yb - 0.059, 0.005]),
    at(cyl(I(0.6), 0.008, 'steel', { axis: 'z', seg: 16 }), [xm, yb - 0.059, -0.034]),
  ), [0, -0.35, -0.12]);
  api.part('5', nut(I(0.4375), I(0.22), 'zinc', { axis: 'z', pos: [xm, yb - 0.059, 0.045] }), [0, -0.35, 0.18]);
  // 6, 7, 8 — rondelles étroites, Grower et vis 1/2-13 × 1 1/4 (×4), têtes en dessous.
  for (const dx of [-0.06, 0.06]) for (const z of [-0.06, 0.06]) {
    const y = yb - 0.014;
    api.part('6', ring(I(0.5), I(0.27), I(0.1), 'zinc', { pos: [xm + dx, y - I(0.05), z] }), [0, -0.4, 0]);
    api.part('7', ring(I(0.45), I(0.26), I(0.12), 'zinc', { pos: [xm + dx, y - I(0.16), z] }), [0, -0.47, 0]);
    api.part('8', bolt(I(0.5), I(1.25), 'zinc', { axis: '-y', pos: [xm + dx, y - I(0.22), z] }), [0, -0.55, 0]);
  }

  return { view: { dir: [0.6, 0.55, 1.0] } };
}
