// P010 — Glissière du mât GA046 (manuel DR Fab GA035, rév. B, page 7/10).
// Repère : repère local de la glissière dans P004 (même que son bloc du repère 9) : origine sur l'axe du mât
// couché, au milieu de la glissière ; x le long du mât (vers l'avant), y perpendiculaire dans le plan vertical
// (membrures du mât à y = ±0,2), z vers la droite (dessous du mât à z = −0,08, face d'appui sur la seconde
// couronne à z = −0,22). P004 le pose comme son bloc :
//   const xg = GA.P[0] − 0,3·cos(GA.T) (≈ 5,34) ; api.part('9', at(group(at(api.sub('P010'), [xg, yMat(xg), MAT.z], [0, 0, -MAT.pente])), O), éclaté)
// avec yMat(x) = MAT.y + (MAT.x − x)·tan(MAT.pente) et O = [-BRAS.x, -BRAS.y, 0] (voir P004).
// Hors tout (repère local) : x −0,53 à +0,40 m, y −0,33 à +0,33 m, z −0,23 à +0,01 m.
// Composition : base (1) : plaque d'appui sur la couronne, cadre à nervures, longerons d'appui des brides, deux
// pattes percées ; glissière de mât (2) : plaque à lumières et ses deux joues, boulonnée sur la base par 14 vis
// 3/4 × 4 et écrous (5 à 8) ; quatre brides en V (3) qui tiennent les glissières en V du mât, 3 vis 3/4 × 2 chacune
// (5, 6, 9) ; support de boyaux (4) à plaque perforée à l'arrière, et son collier en U (10).
// Cotes : encombrement de la base, de la glissière et des brides repris de P004 (largeur du mât MAST de P014) ;
// visserie d'après les désignations ; lumières, nervures, pattes, support de boyaux et collier estimés d'après le
// dessin.
import { inch } from '../dim.js';
import { MAST } from './P014.js';
import { tole, rrect } from '../outils.js';
import { pile, poser, RP, RF, oblong, ecrou } from './P006.js';

export default function P010(api) {
  const { S } = api;
  const { at, group, box, cyl } = S;
  const ZO = MAST.zc + MAST.cw / 2;      // flanc extérieur des membrures (0,245)
  const zb = -0.22;                      // face d'appui sur la couronne
  const z1 = -0.13, z2 = -0.08;          // dessus du cadre de la base, dessus de la glissière (dessous du mât)

  // ---------------------------------------------------------------- 1 — base de la glissière
  {
    const g = group();
    // (deux dégagements sur le bord haut de la plaque : carter de la vis et moteur HBJ de la seconde couronne côté
    // avant, cartouches CBCALHN du bloc YGI côté arrière ; P009 repères 4, 5, 26)
    const plaque = [[-0.4, -0.23], [0.4, -0.23], [0.4, 0.145], [0.28, 0.145], [0.28, 0.23], [-0.285, 0.23], [-0.285, 0.205], [-0.4, 0.205]];
    g.add(at(tole(api, plaque, 0.03, 'red', [[0, 0, 0.06]]), [0, 0, zb + 0.015]));
    // Cadre : longerons et traverses, nervures en croix.
    for (const s of [-1, 1]) {
      g.add(box(0.74, 0.03, 0.06, 'red', { pos: [0, s * 0.155, -0.16] }));
      g.add(box(0.03, 0.28, 0.06, 'red', { pos: [s * 0.355, 0, -0.16] }));
      // Longerons d'appui des brides en V, de chaque côté du mât.
      // (côté haut, le longeron s'arrête devant les cartouches du bloc YGI de P009)
      const x0 = s > 0 ? -0.275 : -0.37;
      g.add(box(0.37 - x0, 0.14, 0.06, 'red', { pos: [(0.37 + x0) / 2, s * 0.24, -0.16] }));
      g.add(S.weld([[x0, s * 0.255, zb + 0.033], [0.37, s * 0.255, zb + 0.033]], 0.006, 'red'));
      // Pattes percées côté avant (dessin).
      g.add(at(tole(api, [[-0.04, 0], [0.04, 0], [0.04, -0.05], [0, -0.07], [-0.04, -0.05]], 0.016, 'red', [[0, -0.04, 0.011]]), [s * 0.25, -0.23, zb + 0.03], [0, 0, 0]));
    }
    for (const x of [-0.12, 0.12]) g.add(box(0.025, 0.28, 0.05, 'red', { pos: [x, 0, -0.165] }));
    api.part('1', g, [0, 0, -0.3]);
  }

  // ---------------------------------------------------------------- 2 — glissière de mât (plaque, joues, lumières)
  {
    const g = group();
    g.add(at(tole(api, rrect(-0.35, -0.15, 0.35, 0.15, 0.01), 0.05, 'red', [oblong(0.06, 0.018).map(([u, v]) => [u - 0.18, v + 0.07]),
      oblong(0.06, 0.018).map(([u, v]) => [u + 0.18, v - 0.07]), rrect(-0.08, -0.09, 0.12, 0.09, 0.01)]), [0, 0, (z1 + z2) / 2]));
    // (fenêtre centrale : passage de l'attache MA094 du vérin d'avance du mât, P019 repère 2, sous le caisson avant)
    for (const s of [-1, 1]) g.add(box(0.7, 0.03, 0.05, 'red', { pos: [0, s * 0.125, z1 - 0.025] }));
    api.part('2', g, [0, 0, 0.12]);
  }

  // ---------------------------------------------------------------- 5 à 8 — 14 vis 3/4 × 4 : joues de la glissière dans les longerons
  for (const s of [-1, 1]) for (let k = 0; k < 7; k++) {
    const x = -0.315 + k * 0.105, z = -0.157;
    const ax = s > 0 ? 'y' : '-y', axi = s > 0 ? '-y' : 'y';
    const t = pile(api, [x, s * 0.31, z], ax, { fw: RP.w75, lw: RF[75], d: 0.75, len: 4, mat: 'brass' });
    poser(api, { fw: '5', tete: '8' }, { fw: t.fw, tete: t.tete }, ax, 0.12);
    // Rondelle frein portée côté écrou (26 frein = 14 écrous + 12 têtes des vis 9).
    const n = pile(api, [x, s * 0.11, z], axi, { fw: RP.w75, lw: RF[75], ecrou: [1.125, 0.64], mat: 'zinc' });
    poser(api, { fw: '5', lw: '6', tete: '7' }, n, axi, 0.08);
  }

  // ---------------------------------------------------------------- 3 — brides en V, 9 — vis 3/4 × 2 (5, 6)
  // (à ±0,20 : la bride avant reste sur le mât, la bride arrière devant les plaquettes de la bande d'usure)
  for (const xc of [-0.2, 0.2]) for (const s of [-1, 1]) {
    const g = group();
    // Barre debout à trois trous, lèvre en V qui vient sur la glissière du flanc du mât.
    // (la barre s'arrête sous le rail en V du flanc du mât, P019 : carré de 30 mm à 45° centré en ZO + 0,008 ; la lèvre
    // vient en appui sur la face inférieure extérieure du rail)
    g.add(box(0.22, 0.025, 0.11, 'red', { r: 0.002, pos: [0, s * (ZO + 0.02), -0.077] }));
    g.add(box(0.22, 0.04, 0.02, 'red', { r: 0.002, pos: [0, s * (ZO + 0.052), -0.12] }));
    g.add(at(box(0.22, 0.022, 0.022, 'red'), [0, s * (ZO + 0.0264), -0.0184], [Math.PI / 4, 0, 0]));
    api.part('3', at(g, [xc, 0, 0]), [0, s * 0.2, 0.05]);
    for (const dx of [-0.075, 0, 0.075]) {
      const ax = 'z';
      const t = pile(api, [xc + dx, s * (ZO + 0.055), -0.11], ax, { fw: RP.w75, lw: RF[75], d: 0.75, len: 2, mat: 'brass' });
      poser(api, { fw: '5', lw: '6', tete: '9' }, t, ax, 0.12);
    }
  }

  // ---------------------------------------------------------------- 4 — support de boyaux, 10 — collier en U
  {
    const g = group();
    const xs = -0.42;
    g.add(box(0.025, 0.32, 0.012, 'red', { pos: [xs, 0, zb + 0.006] }));
    for (const s of [-1, 1]) g.add(S.bolt(inch(0.5), inch(1), 'brass', { axis: '-x', pos: [xs - 0.013, s * 0.12, zb + 0.006] }));
    // Bras vers l'arrière, le long du mât, et plaque perforée de passage des boyaux (plan transversal).
    g.add(box(0.1, 0.05, 0.012, 'red', { pos: [xs - 0.05, 0, zb + 0.006] }));
    const tr = [];
    for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) tr.push([-0.02 + i * 0.04, -0.075 + j * 0.05, 0.012]);
    g.add(at(tole(api, rrect(-0.045, -0.11, 0.045, 0.11, 0.01), 0.008, 'red', tr), [xs - 0.104, 0, zb + 0.057], [0, Math.PI / 2, 0]));
    api.part('4', g, [-0.25, 0, 0]);
    // Collier en U (boulon en U) sur le bras, deux écrous sous le bras.
    const u = group(S.tube([[0, -0.03, -0.012], [0, -0.03, 0.06], [0, -0.02, 0.08], [0, 0, 0.088], [0, 0.02, 0.08], [0, 0.03, 0.06], [0, 0.03, -0.012]], 0.005, 'zinc', { seg: 40, ends: 'none' }));
    for (const s of [-1, 1]) u.add(S.nut(0.016, 0.009, 'zinc', { axis: 'z', pos: [0, s * 0.03, -0.0045] }));
    api.part('10', at(u, [xs - 0.05, 0, zb]), [-0.35, 0, 0.1]);
  }

  void cyl; void ecrou;
  return { view: { dir: [0.5, 0.6, -1] } };
}
