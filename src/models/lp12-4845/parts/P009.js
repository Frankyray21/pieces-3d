// P009 — Structure en « L » IMO GA058 (manuel DR Fab GA035, rév. B, page 6/10).
// Repère : repère local de la tête de P004 (même que son bloc du repère 7) : origine au centre de la première
// couronne d'orientation, X selon son axe (vers l'avant et le bas, piqué de 20°), Y perpendiculaire, Z = z de la
// machine moins ZB. P004 le pose comme son bloc :
//   api.part('7', at(group(tete(api.sub('P009'))), O), éclaté)
// avec tete(g) = at(group(g), [Ra[0], Ra[1], GA.ZB], [0, 0, -GA.T]) et O = [-BRAS.x, -BRAS.y, 0] (voir P004).
// Hors tout (repère local) : x −0,66 à +0,31 m, y −0,31 à +0,38 m, z −0,20 à +0,50 m.
// Composition : base d'attache en L (1) : plaque avant à deux fenêtres et moyeu boulonné sur la sortie de la
// première couronne par 24 vis 5/8 (11, 14, 15), dessus et dessous, cales d'extrémité ; plaque d'attache (3) en
// flanc droit, tenue par 8 vis 1 po et écrous (17 à 20) ; seconde couronne IMO WD-H 0300 (4), axe transversal,
// stator sur la plaque par 12 vis 5/8 et écrous (12 à 15) ; côté A, accouplement (22), moteur White (21) et
// HBJ-24 (5) empilés, bloc de contre-pilotage YGI (25) et cartouches CBCALHN (26) ; côté B, accouplement et HBJ ;
// ensemble d'ajustement de bague (2) sur le dessus : platine à moyeu, rotule GEZ300ES-2RS (27) arrêtée par un
// circlip intérieur de 4-3/4 po (24), graisseur (23), deux tiges filetées 1/2-13 (6) à trois écrous (16), quatre
// vis 3/4 et écrous (7 à 10).
// Cotes : plaque avant, moyeu, dessus et dessous, flanc et position de la seconde couronne repris de P004 ;
// rotule GEZ300ES-2RS (alésage 3 po, Ø ext. 4,75 po, largeur 2,625 po) ; visserie d'après les désignations ;
// couronne identique à celle de P008 ; ajustement, cales et bloc estimés d'après l'échelle du dessin.
import { inch } from '../dim.js';
import { toleZY, tole, rect } from '../outils.js';
import { graisseur, pile, poser, ecrou, RP, RF, plus } from './P006.js';
import { entrainement, base, SLEW } from './P008.js';

export default function P009(api) {
  const { S } = api;
  const { at, group, box, ring, cyl } = S;
  const xf = 0.2, ef = 0.03;            // plaque avant (P004)
  const z3 = 0.31, e3 = 0.03;           // plaque d'attache 3 : faces z3 et z3 + e3
  const xc = -0.1;                      // axe de la seconde couronne (P004)
  const yt = 0.26, et = 0.025;          // dessus et dessous : faces intérieures ±yt

  // ---------------------------------------------------------------- 1 — base d'attache en L (mécano-soudé)
  {
    const g = group();
    const c = 0.07;
    const plaque = [[-0.18, -0.26 + c], [-0.18 + c, -0.26], [0.36, -0.26], [0.36, 0.26], [-0.18 + c, 0.26], [-0.18, 0.26 - c]];
    g.add(toleZY(api, plaque, ef, xf, 'red', [[0, 0, 0.1], rect(0.25, 0.09, 0.11, 0.075), rect(0.25, -0.075, 0.11, 0.075)]));
    // Moyeu sur la sortie de la première couronne (face à x = 0,05).
    g.add(at(ring(0.2, 0.1, xf - ef / 2 - 0.05, 'red', { axis: 'x', seg: 48 }), [(xf - ef / 2 + 0.05) / 2, 0, 0]));
    g.add(at(S.weldRing(0.2, 0.008, 'red', { axis: 'x' }), [xf - ef / 2 - 0.004, 0, 0]));
    for (const s of [-1, 1]) {
      // Dessus pleine largeur ; dessous pleine largeur à l'avant seulement : à l'arrière (x < −0,05), il ne garde
      // que le côté de la plaque d'attache 3 (z ≥ 0,18), pour laisser libre le moyeu de l'axe avant C du bras.
      if (s > 0) g.add(box(0.56, et, 0.48, 'red', { pos: [-0.08, s * (yt + et / 2), 0.09] }));
      else {
        g.add(box(0.25, et, 0.48, 'red', { pos: [0.075, s * (yt + et / 2), 0.09] }));
        g.add(box(0.31, et, 0.15, 'red', { pos: [-0.205, s * (yt + et / 2), 0.255] }));
      }
      g.add(S.weld([[xf - ef / 2 - 0.003, s * (yt - 0.003), -0.15], [xf - ef / 2 - 0.003, s * (yt - 0.003), 0.33]], 0.006, 'red'));
      // Cales d'extrémité sous le dessus et le dessous, pour les vis de la plaque d'attache.
      for (const x of [-0.33, 0.16]) g.add(box(0.07, 0.03, 0.05, 'red', { pos: [x, s * (yt - 0.015), z3 - 0.025] }));
    }
    // Butée des tiges d'ajustement sur le dessus.
    g.add(box(0.02, 0.03, 0.14, 'red', { pos: [-0.3, yt + et + 0.015, 0.02] }));
    api.part('1', g, [0.3, 0, -0.15]);
  }

  // ---------------------------------------------------------------- 11, 14, 15 — 24 vis 5/8 du moyeu
  for (let k = 0; k < 24; k++) {
    const a = ((k + 0.5) / 24) * Math.PI * 2;
    const pl = pile(api, [xf + ef / 2, Math.cos(a) * 0.15, Math.sin(a) * 0.15], 'x', { fw: RP.w625, lw: RF[625], d: 0.625, len: 2.5, mat: 'brass', bride: true });
    poser(api, { fw: '15', lw: '14', tete: '11' }, pl, 'x', 0.15);
  }

  // ---------------------------------------------------------------- 3 — plaque d'attache IMO (flanc droit)
  {
    const pts = [[-0.36, -0.285], [0.2, -0.285], [0.2, 0.285], [-0.36, 0.285]];
    const pl = tole(api, pts, e3, 'red', [[xc, 0, 0.13], rect(0.17, 0, 0.03, 0.03), rect(-0.33, 0, 0.03, 0.03)]);
    api.part('3', at(pl, [0, 0, z3 + e3 / 2]), [0, 0, 0.35]);
  }
  // 17 à 20 — 8 vis 1 po : tête sur le dessus (ou le dessous), écrou sous la cale.
  for (const s of [-1, 1]) for (const x of [-0.345, -0.315, 0.145, 0.175]) {
    const ax = s > 0 ? 'y' : '-y', axi = s > 0 ? '-y' : 'y';
    const zz = z3 - 0.025;
    const t = pile(api, [x, s * (yt + et), zz], ax, { fw: RP.n1, d: 1, len: 4, mat: 'brass' });
    poser(api, { fw: '19', tete: '18' }, t, ax, 0.12);
    const n = pile(api, [x, s * (yt - 0.03), zz], axi, { lw: RF[1], ecrou: [1.5, 0.86], mat: 'zinc' });
    poser(api, { lw: '20', tete: '17' }, n, axi, 0.1);
  }

  // ---------------------------------------------------------------- 4 — seconde couronne et son entraînement
  // Repère de la couronne → tête : x → +X, y → +Z (axe), z → −Y ; vis côté +y comme dans P004.
  const E = entrainement(api, -1);
  const pose = (o) => base(api, o, [xc, 0, z3 + e3], [1, 0, 0], [0, 0, 1], [0, -1, 0]);
  api.part('4', pose(E.couronne), [0, 0, 0.6]);
  api.part('22', pose(E.coupA), [-0.2, 0, 0.6]);
  api.part('22', pose(E.coupB), [0.2, 0, 0.6]);
  api.part('21', pose(E.white), [-0.35, 0, 0.6]);
  api.part('5', pose(E.hbjA), [-0.55, 0, 0.6]);
  api.part('5', pose(E.hbjB), [0.4, 0, 0.6]);
  api.part('25', pose(E.bloc), [-0.3, 0.25, 0.6]);
  E.cb.forEach((c) => api.part('26', pose(c), [-0.3, 0.35, 0.65]));
  // 12 à 15 — 12 vis 5/8 : tête sur la bride du stator, écrou contre la plaque d'attache.
  for (let k = 0; k < 12; k++) {
    const a = ((k + 0.5) / 12) * Math.PI * 2;
    const x = xc + Math.cos(a) * 0.258, y = Math.sin(a) * 0.258;
    const t = pile(api, [x, y, z3 + e3 + 0.02], 'z', { fw: RP.w625, lw: RF[625], d: 0.625, len: 2.5, mat: 'brass', bride: false });
    poser(api, { fw: '15', lw: '14', tete: '12' }, t, 'z', 0.5);
    api.part('13', ecrou(api, 0.9375, 0.55, [x, y, z3], '-z', 'zinc'), [0, 0, -0.12]);
  }

  // ---------------------------------------------------------------- 2 — ensemble d'ajustement de bague, 27, 24, 23
  const P2 = [-0.17, yt + et, 0.0];      // dessous de la platine
  const hc = [-0.17, P2[1] + 0.012, 0.02]; // centre du moyeu (axe y)
  const D = inch(4.75), Bo = inch(2.625), d = inch(3);
  {
    const g = group();
    g.add(box(0.16, 0.012, 0.22, 'red', { r: 0.003, pos: [P2[0], P2[1] + 0.006, P2[2]] }));
    g.add(at(ring(D / 2 + 0.018, D / 2, Bo * 0.9, 'red', { axis: 'y', seg: 40 }), [hc[0], hc[1] + Bo * 0.45, hc[2]]));
    g.add(box(0.012, 0.045, 0.14, 'red', { pos: [P2[0] - 0.074, P2[1] + 0.034, P2[2]] }));
    api.part('2', g, [0, 0.35, 0]);
  }
  {
    // Rotule : bague intérieure sphérique (alésage 3 po), bague extérieure, joints noirs.
    const yb = hc[1] + Bo * 0.45;
    const g = group(
      S.lathe([[d / 2, -Bo / 2], [d / 2 + 0.006, -Bo / 2], [D / 2 - 0.012, -Bo * 0.32], [D / 2 - 0.009, 0], [D / 2 - 0.012, Bo * 0.32], [d / 2 + 0.006, Bo / 2], [d / 2, Bo / 2], [d / 2, -Bo / 2]], 'chrome', { seg: 40 }),
      ring(D / 2, D / 2 - 0.009, Bo * 0.85, 'steel', { seg: 40 }),
      ring(D / 2 - 0.009, D / 2 - 0.014, 0.003, 'rubber', { seg: 40, pos: [0, Bo * 0.42, 0] }),
      ring(D / 2 - 0.009, D / 2 - 0.014, 0.003, 'rubber', { seg: 40, pos: [0, -Bo * 0.42, 0] }),
    );
    api.part('27', at(g, [hc[0], yb, hc[2]]), [0, 0.6, 0]);
    // Circlip intérieur 4-3/4 po dans la gorge du haut du moyeu.
    const pts = [];
    const r0 = D / 2 + 0.004, r1 = D / 2 - 0.006;
    for (let k = 0; k <= 24; k++) { const a = 0.25 + (k / 24) * (Math.PI * 2 - 0.5); pts.push([Math.cos(a) * r0, Math.sin(a) * r0]); }
    for (let k = 24; k >= 0; k--) { const a = 0.25 + (k / 24) * (Math.PI * 2 - 0.5); pts.push([Math.cos(a) * r1, Math.sin(a) * r1]); }
    const cl = group(at(S.extrude(pts, 0.0025, 'blackOxide'), [0, 0, 0], [Math.PI / 2, 0, 0]));
    for (const s of [-1, 1]) cl.add(at(cyl(0.004, 0.004, 'blackOxide'), [Math.cos(s * 0.25) * (r1 - 0.002), 0.003, Math.sin(s * 0.25) * (r1 - 0.002)]));
    api.part('24', at(cl, [hc[0], hc[1] + Bo * 0.9 - 0.004, hc[2]]), [0, 0.75, 0]);
    api.part('23', graisseur(api, [hc[0] + D / 2 + 0.018, yb, hc[2]], 'x'), [0.15, 0.4, 0]);
  }
  // 6 — tiges filetées 1/2-13 à travers le relevé de la platine, 16 — trois écrous chacune.
  for (const dz of [-0.045, 0.045]) {
    const y = P2[1] + 0.034, z = P2[2] + dz;
    api.part('6', at(S.lathe([[0, -0.07], [inch(0.25), -0.07], ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap((k) => [[inch(0.25), -0.07 + k * 0.018 + 0.006], [inch(0.22), -0.07 + k * 0.018 + 0.012]]), [inch(0.25), 0.07], [0, 0.07]], 'zinc', { axis: 'x', seg: 12 }), [P2[0] - 0.13, y, z]), [-0.2, 0.3, 0]);
    for (const x of [P2[0] - 0.08 + 0.006, P2[0] - 0.068 - 0.006 - 0.011 - 0.015, P2[0] - 0.19]) {
      api.part('16', S.nut(inch(0.75), inch(0.44), 'zinc', { axis: 'x', pos: [x, y, z] }), [-0.25, 0.3, 0]);
    }
  }
  // 7 à 10 — quatre vis 3/4 de la platine, écrous sous le dessus.
  // (écartement en z réduit : les écrous sous le dessus restent entre les joues du support IMO, P008)
  for (const [dx, dz] of [[-0.06, -0.05], [0.06, -0.05], [-0.06, 0.05], [0.06, 0.05]]) {
    const x = P2[0] + dx, z = P2[2] + dz;
    const t = pile(api, [x, P2[1] + 0.012, z], 'y', { fw: RP.w75, d: 0.75, len: 3, mat: 'brass' });
    poser(api, { fw: '10', tete: '7' }, t, 'y', 0.25);
    const n = pile(api, [x, yt, z], '-y', { lw: RF[75], ecrou: [1.125, 0.64], mat: 'zinc' });
    poser(api, { lw: '9', tete: '8' }, n, '-y', 0.12);
  }

  void plus; void SLEW;
  return { view: { dir: [0.6, 0.5, 1] } };
}
