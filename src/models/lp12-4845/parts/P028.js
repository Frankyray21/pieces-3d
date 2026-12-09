// P028 — Porteur BTI LP12 (Total Equipment Services), liste principale 2011076 (page 3 du manuel).
// Repère du porteur (dim.js) : origine au sol sous l'axe d'articulation, x vers l'avant (côté foreuse),
// z vers la droite. Le cadre avant 628-2450 (ligne 16) est le sous-assemblage P003, coté d'après son dessin.
// Formes, couleurs et places relevées sur les photos de la MRI 4845 (profil gauche sur la remorque, vues
// arrière, vues rapprochées du capot) : cabine ROPS/FOPS à deux entrées latérales, face arrière fermée
// (fenêtre grillagée, feux, porte-cales inox, écusson), plate-forme pare-chocs, garde-boue « LP12 » des deux
// côtés, moteur CAT jaune visible par les ouvertures du capot, filtre à air Donaldson et préfiltre Turbo II à
// gauche, extincteur couché et remplissage de carburant à droite, roues à jante noire.
import { ROUE, RAIL, ESSIEU_AV, ESSIEU_AR, PIONS, inch } from '../dim.js';
import { verinAB, arc, rrect, rect, roue, tole, toleXZ, slab, treillis, bande, decal, M, sousOu, sansRefs, sansAjouts, sousAsm } from '../outils.js';

// Cotes de la partie arrière (m), relevées sur le profil gauche (photo sur la remorque, ≈ 5,7 mm par pixel).
export const AR = {
  ZE: 0.97, // face extérieure des tôles de flanc
  cab: { x0: -4.25, x1: -2.68, z: 0.95, sol: 0.66, toit: 2.42, haut: 2.5, entree: -3.6 },
  capot: { x0: -2.65, x1: -1.15, bas: 1.5, haut: 1.98 },
  aile: { x0: -2.76, x1: -1.12, haut: 1.49 },
  caisson: { x0: -1.12, x1: -0.38, bas: 0.32, haut: 1.23 },
};

export default function P028(api) {
  const { S } = api;
  const { at, group, box, cyl, ring, rod, tube, lathe } = S;
  const I = inch;
  const R = ROUE.r, Zr = ROUE.voie;
  const { ZE, cab, capot, aile, caisson } = AR;
  const XB = -4.52; // bout arrière de la plate-forme
  // Sous-ensembles détaillés de la carrosserie (null tant qu'ils ne sont pas modélisés : blocs simplifiés ci-dessous).
  const cabine = sousOu(api, 'P053', () => null);
  const capots = sousOu(api, 'P047', () => null);

  // ---------------------------------------------------------------- 1 — cadre motorisé (628-2438)
  {
    const g = group();
    // Caisson central du cadre, de l'articulation au bout arrière.
    g.add(box(3.63, 0.45, 0.86, 'red', { pos: [-2.435, 0.725, 0] }));
    // Bossages des axes d'articulation (haut et bas), entre les oreilles de l'embase du cadre avant.
    for (const [y0, y1] of [[RAIL + I(2.8), RAIL + I(5.9)], [RAIL - I(16.3), RAIL - I(12.6)]]) {
      g.add(at(cyl(I(3.4), y1 - y0, 'red', { axis: 'y' }), [0, (y0 + y1) / 2, 0]));
      g.add(box(0.5, y1 - y0, 0.42, 'red', { pos: [-0.36, (y0 + y1) / 2, 0] }));
    }
    g.add(box(I(1.2), RAIL + I(5.9) - (RAIL - I(16.3)), 0.7, 'red', { pos: [-0.6, RAIL - I(5.2), 0] }));
    // Plate-forme pare-chocs de la cabine : tôle épaisse à coins coupés, trous d'arrimage aux coins.
    const pf = [[-2.72, -1.03], [-4.3, -1.03], [XB, -0.8], [XB, 0.8], [-4.3, 1.03], [-2.72, 1.03]];
    g.add(toleXZ(api, pf, 0.12, 0.56, 'red', [[-4.36, -0.82, 0.03], [-4.36, 0.82, 0.03]]));
    // Plancher de la cabine (tôle larmée rouge) et jupe sous le plancher.
    if (!cabine) g.add(box(cab.x1 - cab.x0, 0.04, 2 * cab.z, 'red', { pos: [(cab.x0 + cab.x1) / 2, cab.sol - 0.02, 0] }));
    // Bandes blanches de la plate-forme (arrière et côtés) et anneau de remorquage noir.
    for (const z of [-0.55, 0.3]) g.add(at(bande(api, 0.2, 0.05, 'b'), [XB - 0.001, 0.56, z], [0, -Math.PI / 2, 0]));
    for (const s of [-1, 1]) for (const x of [-3.05, -4.05]) g.add(at(bande(api, 0.2, 0.05, 'b'), [x, 0.56, s * 1.031], s > 0 ? null : [0, Math.PI, 0]));
    g.add(at(ring(0.06, 0.032, 0.04, 'blackOxide', { axis: 'y' }), [XB - 0.07, 0.5, 0]));
    g.add(box(0.1, 0.07, 0.09, 'blackOxide', { pos: [XB - 0.02, 0.5, 0] }));
    // Marches vertes des deux entrées, encastrées dans la plate-forme.
    if (!cabine) for (const s of [-1, 1]) g.add(box(0.5, 0.012, 0.16, M.vertMarche, { pos: [-3.9, 0.626, s * 0.93] }));
    // Couvercle plat à lumières du puits des batteries, sur le caisson avant gauche (photo du côté gauche ; hors liste).
    g.add(toleXZ(api, rrect(-1.105, -0.97, -0.62, -0.55, 0.02), 0.006, 1.233, 'red',
      [rrect(-1.0, -0.86, -0.92, -0.66, 0.012), rrect(-0.8, -0.86, -0.72, -0.66, 0.012)]));
    api.part('1', g, [-0.4, 0, 0]);
  }

  // ---------------------------------------------------------------- 16 — cadre avant 628-2450 (P003)
  api.part('16', at(api.sub('P003'), [0, RAIL, 0]), [0.5, 0, 0]);

  // ---------------------------------------------------------------- 12 — roues (×4) et 14 / 13 — moteurs de roue
  for (const x of [ESSIEU_AV, ESSIEU_AR]) for (const s of [-1, 1]) {
    // Roue détaillée P179 (axe z, face extérieure vers +z : retournée du côté gauche) ; à défaut, la roue simplifiée.
    const r = sousOu(api, 'P179', () => null);
    api.part('12', r ? at(group(r), [x, R, s * Zr], s > 0 ? null : [0, Math.PI, 0]) : at(roue(api, { cote: s }), [x, R, s * Zr]), [0, 0, s * 0.45]);
  }
  // 14 — installation des roues avant : moteurs hydrauliques 1012933 (×2) boulonnés aux patins du cadre avant.
  {
    const g = group();
    for (const s of [-1, 1]) g.add(moteurRoue(api, [ESSIEU_AV, R, s * I(25.6)], s));
    // Sous-ensemble détaillé P183 (sans sa pièce de situation 1 : le cadre avant est déjà là, repère 16).
    api.part('14', sansRefs(sousOu(api, 'P183', () => g), ['1']), [0, -0.15, 0]);
  }
  // 13 — essieu oscillant 628-2446 : caisson pivotant sur deux axes (avant et arrière), moteurs de roue 1012934.
  {
    const g = group();
    g.add(box(0.36, 0.34, 2 * 0.56, 'red', { r: 0.02, pos: [ESSIEU_AR, R, 0] }));
    for (const s of [-1, 1]) {
      g.add(at(cyl(0.075, 0.16, 'red', { axis: 'x' }), [ESSIEU_AR + s * 0.3, R + 0.08, 0]));
      g.add(at(cyl(0.04, 0.22, 'steel', { axis: 'x' }), [ESSIEU_AR + s * 0.33, R + 0.08, 0]));
      g.add(moteurRoue(api, [ESSIEU_AR, R, s * 0.56], s));
    }
    api.part('13', sousOu(api, 'P181', () => g), [0, -0.3, 0]);
  }

  // ---------------------------------------------------------------- 2 — moteur CAT C4.4 et capots (628-2439, 628-2646)
  {
    const g = group();
    const xm = -1.76;
    // Moteur jaune CAT vu par les ouvertures : bloc, culasse, cache-culbuteurs, carter, volant, filtres.
    g.add(box(0.78, 0.4, 0.5, 'safety', { r: 0.02, pos: [xm, 1.42, 0] }));
    g.add(box(0.72, 0.14, 0.4, 'safety', { r: 0.02, pos: [xm, 1.69, 0] }));
    g.add(box(0.7, 0.07, 0.26, 'blackCast', { r: 0.02, pos: [xm, 1.8, 0] }));
    g.add(box(0.62, 0.16, 0.4, 'blackCast', { pos: [xm, 1.15, 0] }));
    g.add(at(cyl(0.22, 0.14, 'safety', { axis: 'x' }), [xm + 0.46, 1.42, 0]));
    for (const s of [-1, 1]) {
      g.add(at(cyl(0.045, 0.16, 'safety', { axis: 'y' }), [xm - 0.12, 1.36, s * 0.3]));
      g.add(box(0.34, 0.1, 0.1, 'safety', { r: 0.02, pos: [xm + 0.1, 1.62, s * 0.26] }));
      g.add(at(cyl(0.05, 0.2, 'blackCast', { axis: 'x' }), [xm + 0.22, 1.3, s * 0.3]));
    }
    // Radiateur derrière le moteur et son vase noir qui dépasse du capot (bouchon laiton, photo).
    g.add(box(0.1, 0.62, 0.7, 'blackCast', { pos: [capot.x0 + 0.2, 1.55, 0] }));
    g.add(box(0.7, 0.15, 0.56, 'blackCast', { r: 0.015, pos: [-1.9, capot.haut + 0.085, 0] }));
    g.add(at(cyl(0.035, 0.03, 'brass', { axis: 'y' }), [-2.05, capot.haut + 0.17, -0.12]));
    if (capots) g.add(capots);
    else {
      // Flancs du capot : tôle à grande ouverture arrondie (les deux côtés), barre du haut à bandes blanches.
      for (const s of [-1, 1]) {
        const fl = slab(api, rect((capot.x0 + capot.x1) / 2, (capot.bas + capot.haut) / 2, capot.x1 - capot.x0, capot.haut - capot.bas),
          [rrect(-2.2, 1.55, -1.33, 1.9, 0.06)], 0.012, 'red');
        g.add(at(fl, [0, 0, s * (ZE - 0.01)]));
        for (const x of [-1.5, -2.02]) g.add(at(bande(api, 0.2, 0.045, 'b'), [x, 1.943, s * (ZE - 0.003)], s > 0 ? null : [0, Math.PI, 0]));
      }
      // Dessus du capot (tôle rouge, découpe du vase) et face avant.
      g.add(toleXZ(api, rect((capot.x0 + capot.x1) / 2, 0, capot.x1 - capot.x0, 2 * ZE), 0.012, capot.haut, 'red', [rect(-1.9, 0, 0.74, 0.6)]));
      g.add(box(0.012, capot.haut - caisson.haut, 1.2, 'red', { pos: [capot.x1, (capot.haut + caisson.haut) / 2, 0] }));
      // Garde-boue : tôle de flanc à arche de roue, tablette pliée vers l'intérieur, « LP12 » découpé (les deux côtés).
      const cx = ESSIEU_AR, ra = 0.66, da = Math.sqrt(ra * ra - 0.06 * 0.06);
      const flanc = [[aile.x1, 0.5], [aile.x1, aile.haut], [aile.x0, aile.haut], [aile.x0, 0.5], [cx - da, 0.5],
        ...arc(cx, R, ra, Math.PI + 0.091, -0.091, 28), [cx + da, 0.5]];
      for (const s of [-1, 1]) {
        g.add(at(tole(api, flanc, 0.012, 'red'), [0, 0, s * (ZE - 0.006)]));
        g.add(box(aile.x1 - aile.x0, 0.012, 0.4, 'red', { pos: [(aile.x0 + aile.x1) / 2, aile.haut, s * (ZE - 0.2)] }));
        g.add(box(0.012, aile.haut - 0.5, 0.38, 'red', { pos: [aile.x1, (aile.haut + 0.5) / 2, s * (ZE - 0.19)] }));
        g.add(box(0.012, aile.haut - 0.5, 0.38, 'red', { pos: [aile.x0, (aile.haut + 0.5) / 2, s * (ZE - 0.19)] }));
        g.add(at(decal(api, 'lp12', 0.3), [-2.47, 1.3, s * (ZE + 0.001)], s > 0 ? null : [0, Math.PI, 0]));
      }
    }
    api.part('2', sousOu(api, 'P029', () => g), [0, 0.6, 0]);
  }

  // ---------------------------------------------------------------- 3 — cabine ROPS/FOPS OPS-011-001 (628-0597)
  {
    const g = group();
    const { x0, x1, z, sol, toit, haut, entree } = cab;
    const L = 2 * z, H = toit - sol;
    // Face arrière fermée : tôle à fenêtre arrondie garnie de treillis.
    const ar = slab(api, rect(L / 2, H / 2, L, H), [rrect(0.14, 0.96, L - 0.14, H - 0.1, 0.09)], 0.016, 'red');
    g.add(at(ar, [x0, sol, -z], [0, -Math.PI / 2, 0]));
    g.add(at(treillis(api, L - 0.28, H - 1.06), [x0 + 0.004, sol + 0.96, -z + 0.14], [0, -Math.PI / 2, 0]));
    // Toit FOPS : tôle épaisse à coins coupés, bandes blanches sur les chants.
    const c = 0.1;
    const toitPts = [[x0 - 0.06, -z - 0.04 + c], [x0 - 0.06 + c, -z - 0.04], [x1 + 0.04 - c, -z - 0.04], [x1 + 0.04, -z - 0.04 + c],
      [x1 + 0.04, z + 0.04 - c], [x1 + 0.04 - c, z + 0.04], [x0 - 0.06 + c, z + 0.04], [x0 - 0.06, z + 0.04 - c]];
    g.add(toleXZ(api, toitPts, haut - toit, (haut + toit) / 2, 'red'));
    for (const zz of [-0.62, 0, 0.62]) g.add(at(bande(api, 0.22, 0.045, 'b'), [x0 - 0.061, (haut + toit) / 2, zz], [0, -Math.PI / 2, 0]));
    for (const s of [-1, 1]) for (const x of [x0 + 0.3, (x0 + x1) / 2, x1 - 0.3]) {
      g.add(at(bande(api, 0.22, 0.045, 'b'), [x, (haut + toit) / 2, s * (z + 0.041)], s > 0 ? null : [0, Math.PI, 0]));
    }
    // Flancs : poteaux, treillis haut sur la moitié avant, panneau bas plein à écusson, entrée ouverte à l'arrière.
    for (const s of [-1, 1]) {
      const zc = s * (z - 0.035);
      for (const x of [x0 + 0.035, entree, x1 - 0.035]) g.add(box(0.07, H, 0.07, 'red', { pos: [x, sol + H / 2, zc] }));
      g.add(box(x1 - entree, 0.06, 0.05, 'red', { pos: [(x1 + entree) / 2, sol + 0.96, zc] }));
      g.add(box(x1 - x0, 0.07, 0.06, 'red', { pos: [(x1 + x0) / 2, toit - 0.035, zc] }));
      g.add(at(treillis(api, x1 - entree - 0.07, H - 1.03), [entree + 0.035, sol + 0.99, zc]));
      g.add(box(x1 - entree - 0.07, 0.96, 0.012, 'red', { pos: [(x1 + entree) / 2, sol + 0.48, s * (z - 0.006)] }));
      g.add(at(decal(api, 'roger', 0.42), [(x1 + entree) / 2 - 0.08, sol + 0.66, s * (z + 0.001)], s > 0 ? null : [0, Math.PI, 0]));
      // Bandes blanches verticales aux montants de l'entrée, mains courantes vertes.
      for (const x of [entree, x0 + 0.035]) {
        g.add(at(bande(api, 0.18, 0.04, 'b'), [x, sol + 0.2, s * (z + 0.001)], [0, s > 0 ? 0 : Math.PI, Math.PI / 2]));
        const zo = s * (z + 0.055);
        g.add(tube([[x, sol + 0.62, s * z], [x, sol + 0.62, zo], [x, sol + 1.3, zo], [x, sol + 1.3, s * z]], 0.016, 'green', { sharp: true, seg: 3 }));
      }
    }
    // Cloison avant (côté moteur) : panneau bas plein, treillis haut.
    g.add(box(0.012, 0.96, L - 0.14, 'red', { pos: [x1 - 0.006, sol + 0.48, 0] }));
    g.add(at(treillis(api, L - 0.14, H - 1.03), [x1 - 0.03, sol + 0.99, -z + 0.07], [0, -Math.PI / 2, 0]));
    // Face arrière : écusson, feux blancs ronds et feux rouges encadrés, bandes blanches basses.
    g.add(at(decal(api, 'roger', 0.44), [x0 - 0.009, sol + 0.78, 0], [0, -Math.PI / 2, 0]));
    for (const s of [-1, 1]) {
      g.add(at(cyl(0.05, 0.03, 'blackCast', { axis: 'x' }), [x0 - 0.02, sol + 0.6, s * 0.62]));
      g.add(at(cyl(0.042, 0.006, 'lamp', { axis: 'x' }), [x0 - 0.037, sol + 0.6, s * 0.62]));
      g.add(box(0.03, 0.1, 0.17, 'red', { r: 0.02, pos: [x0 - 0.02, sol + 0.6, s * 0.32] }));
      g.add(box(0.006, 0.065, 0.13, 'lampRed', { r: 0.015, pos: [x0 - 0.036, sol + 0.6, s * 0.32] }));
      g.add(at(bande(api, 0.2, 0.04, 'b'), [x0 - 0.009, sol + 0.14, s * 0.9], [0, -Math.PI / 2, Math.PI / 2]));
    }
    // Console (626-5180) : pupitre rouge, tableau noir incliné, écran de caméra, colonne de direction.
    const pup = group(
      box(0.42, 0.72, 0.6, 'red', { r: 0.01, pos: [0, 0.36, 0] }),
      at(box(0.36, 0.02, 0.56, 'blackCast'), [-0.03, 0.8, 0], [0, 0, 0.5]),
      at(box(0.3, 0.012, 0.5, 'black'), [-0.036, 0.812, 0], [0, 0, 0.5]),
      at(cyl(0.022, 0.02, 'lampRed', { axis: 'y' }), [-0.1, 0.79, -0.18], [0, 0, 0.5]),
      at(box(0.1, 0.004, 0.12, 'safety'), [-0.03, 0.83, -0.02], [0, 0, 0.5]),
      box(0.03, 0.12, 0.18, 'blackCast', { r: 0.008, pos: [0.08, 1.06, 0.16] }),
      box(0.004, 0.1, 0.16, 'glass', { pos: [0.062, 1.06, 0.16] }),
      at(cyl(0.012, 0.2, 'blackCast', { axis: 'y' }), [0.08, 0.95, 0.16]),
    );
    g.add(at(pup, [x1 - 0.24, sol, -0.22]));
    // Pédales au plancher (photo) : accélérateur noir et frein strié.
    g.add(at(box(0.26, 0.02, 0.09, 'blackCast', { r: 0.005 }), [x1 - 0.62, sol + 0.06, 0.2], [0, 0, 0.45]));
    g.add(at(box(0.2, 0.02, 0.12, M.alu, { r: 0.005 }), [x1 - 0.62, sol + 0.05, 0.02], [0, 0, 0.4]));
    api.part('3', cabine || g, [-0.3, 0.6, 0]);
  }

  // ---------------------------------------------------------------- 4 / 5 — sièges (opérateur assis de côté, à droite)
  api.part('4', sousOu(api, 'P059', () => at(siege(api, 1), [-3.18, cab.sol, 0.42], [0, Math.PI / 2, 0])), [0, 0.5, 0.2]);
  api.part('5', sousOu(api, 'P063', () => at(siege(api, 0.8), [-3.2, cab.sol, -0.62], [0, -Math.PI / 2, 0])), [0, 0.5, -0.2]);

  // ---------------------------------------------------------------- 6 — groupe électrique
  {
    const g = group();
    // Phares à DEL du support double (626-9423) à l'avant.
    for (const s of [-1, 1]) g.add(at(phare(api), [I(166.2), RAIL + I(4.2), s * I(7)]));
    // Gyrophare ambre sur potence, au coin avant droit de la cabine (photos).
    g.add(at(cyl(0.018, 0.2, 'blackCast', { axis: 'y' }), [-2.56, capot.haut + 0.1, 0.8]));
    g.add(at(cyl(0.055, 0.03, 'blackCast', { axis: 'y' }), [-2.56, capot.haut + 0.21, 0.8]));
    g.add(at(cyl(0.05, 0.1, 'lampAmber', { axis: 'y' }), [-2.56, capot.haut + 0.275, 0.8]));
    // Faisceau le long du cadre avant.
    g.add(S.cable([[-1.2, 0.98, 0.46], [-0.5, RAIL - 0.05, 0.25], [0.6, RAIL - 0.08, I(17.5)], [4.1, RAIL - 0.08, I(17.5)]], 0.009, { material: 'black' }));
    // Groupe électrique détaillé (P065). Doublons retirés : les batteries de l'installation des composants (ligne 3 de
    // P079, les mêmes que celles du repère 25) et le boîtier de situation de la cabine (ligne 7 de P055, remplacé par le
    // vrai tableau de bord P069).
    const elec = sousOu(api, 'P065', () => null);
    if (elec) {
      const comp = sousAsm(elec, 'P079');
      if (comp) sansRefs(comp, ['3']);
      const cab55 = sousAsm(cabine, 'P055');
      if (cab55) sansRefs(cab55, ['7']);
    }
    api.part('6', elec || g, [0, 0.3, 0.3]);
  }

  // ---------------------------------------------------------------- 7 — groupe hydraulique
  {
    const g = group();
    // Pompe d'avancement (1013338) bridée au carter du volant, filtres noirs debout aux coins avant du capot.
    g.add(at(cyl(0.11, 0.26, 'blackCast', { axis: 'x' }), [capot.x1 - 0.12, 1.42, 0]));
    for (const s of [-1, 1]) {
      g.add(at(cyl(0.048, 0.5, 'blackCast', { axis: 'y' }), [-1.05, caisson.haut + 0.33, s * 0.8]));
      g.add(box(0.12, 0.08, 0.12, 'blackCast', { r: 0.01, pos: [-1.05, caisson.haut + 0.62, s * 0.8] }));
      g.add(S.hose([[-1.05, caisson.haut + 0.66, s * 0.8], [-1.1, caisson.haut + 0.78, s * 0.7], [-1.2, caisson.haut + 0.6, s * 0.5]], 0.018));
    }
    // Boyaux : pompe → moteurs de roue avant par l'articulation, boucle vers l'essieu oscillant.
    for (const s of [-1, 1]) {
      g.add(S.hose([[-0.62, RAIL - 0.02, s * 0.15], [-0.15, RAIL - I(5), s * 0.2], [0.3, RAIL - I(8), s * I(15)],
        [1.5, RAIL - I(8), s * I(16.5)], [2.3, RAIL - I(10), s * I(17)], [ESSIEU_AV, R + 0.12, s * I(24)]], 0.014));
    }
    // Réservoir d'huile des moteurs de roue 628-2444 (P143) : caisson avant gauche.
    const res = sousOu(api, 'P143', () => caissonAvant(api, -1, true));
    g.add(res);
    api.part('7', sousOu(api, 'P081', () => g), [0, 0.2, 0]);
  }

  // ---------------------------------------------------------------- 8 — extinction d'incendie 6 buses (réservoir en cabine)
  {
    const g = group();
    const xa = cab.x1 - 0.2, za = 0.72;
    g.add(at(cyl(0.085, 0.5, 'red', { axis: 'y' }), [xa, cab.sol + 0.27, za]));
    g.add(at(cyl(0.035, 0.06, 'steel', { axis: 'y' }), [xa, cab.sol + 0.55, za]));
    for (const y of [0.12, 0.4]) g.add(at(ring(0.09, 0.083, 0.025, 'red', { axis: 'y' }), [xa, cab.sol + y, za]));
    g.add(S.hose([[xa, cab.sol + 0.58, za], [xa + 0.1, cab.sol + 0.75, za + 0.1], [xa + 0.22, cab.sol + 0.9, za + 0.05]], 0.007, { material: 'red' }));
    api.part('8', sousOu(api, 'P147', () => g), [0, 0.4, 0.3]);
  }

  // ---------------------------------------------------------------- 9 — réservoir hydraulique (628-3847 / 628-3848), avant gauche
  // Réservoir 628-3848 : caisson avant DROIT (vue de côté de la page 130, filtre de retour rouge de la photo du côté
  // droit). Sous-ensemble détaillé P155, sans sa pièce de situation 5 (le cadre motorisé est le repère 1).
  api.part('9', sansRefs(sousOu(api, 'P155', () => caissonAvant(api, 1, false)), ['5']), [0, 0, 0.4]);

  // ---------------------------------------------------------------- 10 — graissage automatique (CGS-001-LP12)
  {
    const g = group();
    g.add(box(0.2, 0.16, 0.16, 'blackCast', { r: 0.01, pos: [-2.4, 1.3, -0.5] }));
    g.add(at(cyl(0.07, 0.18, 'plastic', { axis: 'y' }), [-2.4, 1.47, -0.5]));
    g.add(tube([[-2.4, 1.24, -0.45], [-1.5, 0.98, -0.45], [-0.4, RAIL - 0.02, -0.2], [0, RAIL + I(4), -0.08]], 0.004, 'black'));
    api.part('10', sousOu(api, 'P161', () => g), [0, 0.2, -0.3]);
  }

  // ---------------------------------------------------------------- 11 — extincteur 20 lb couché sur la tablette droite (photo)
  {
    const g = group();
    const y = aile.haut + 0.11, zz = ZE - 0.14;
    g.add(at(lathe([[0, 0], [0.07, 0], [0.09, 0.03], [0.09, 0.46], [0.05, 0.52], [0.03, 0.54], [0, 0.54]], 'red', { axis: 'x', seg: 28 }), [-1.24, y, zz], [0, Math.PI, 0]));
    g.add(box(0.07, 0.06, 0.05, 'blackCast', { pos: [-1.81, y, zz] }));
    g.add(S.hose([[-1.84, y, zz], [-1.95, y + 0.02, zz], [-2.0, y - 0.03, zz - 0.02]], 0.01));
    for (const x of [-1.4, -1.62]) g.add(at(ring(0.094, 0.088, 0.03, 'red', { axis: 'x' }), [x, y, zz]));
    g.add(box(0.1, 0.13, 0.002, 'bleuRoi', { pos: [-1.72, y - 0.04, zz + 0.093] }));
    api.part('11', sousOu(api, 'P175', () => g), [0, 0.2, 0.4]);
  }

  // ---------------------------------------------------------------- 15 — autocollants (628-2448)
  {
    const g = group();
    // Numéro d'unité « MRI4845 » et avertissement d'articulation sur les flancs en V du cadre avant (les deux côtés).
    const av = Math.atan2(I(19.19 - 0.375 - 12.5), I(35));
    for (const s of [-1, 1]) {
      const zf = (x) => s * (I(12.5) + (x - I(5)) * Math.tan(av) + I(0.375) + 0.002);
      const rot = [0, s > 0 ? -av : Math.PI + av, 0];
      g.add(at(decal(api, 'mri4845', 0.46), [0.37, RAIL - 0.09, zf(0.37)], rot));
      g.add(at(decal(api, 'warning', 0.28), [0.4, RAIL - 0.23, zf(0.4)], rot));
    }
    api.part('15', sansAjouts(sousOu(api, 'P185', () => g)), [0, 0, 0.5]);
  }

  // ---------------------------------------------------------------- 17 — vérins de direction (815-0217 ×2)
  {
    const g = group();
    for (const s of [-1, 1]) {
      const A = [-0.64, RAIL - 0.06, s * 0.3], B = [0.07, RAIL - 0.06, s * 0.34];
      g.add(verinAB(api, A, B, I(3.5), { rodR: I(1), ext: 0.4, mat: 'black' }));
      for (const P of [A, B]) {
        g.add(box(0.11, 0.03, 0.1, 'red', { pos: [P[0], P[1] - 0.05, P[2]] }));
        g.add(box(0.11, 0.03, 0.1, 'red', { pos: [P[0], P[1] + 0.05, P[2]] }));
        g.add(at(cyl(I(0.75), 0.13, 'steel', { axis: 'y' }), P));
      }
    }
    // Sous-ensemble détaillé P187, sans sa ligne 9 (les axes d'articulation sont le repère 18 du porteur).
    api.part('17', sansRefs(sousOu(api, 'P187', () => g), ['9']), [0, 0.35, 0]);
  }

  // ---------------------------------------------------------------- 18 — axes d'articulation (700-0539 ×2)
  {
    const g = group();
    for (const [y0, y1] of [[RAIL + I(2.2), RAIL + I(9.2)], [RAIL - I(19.6), RAIL - I(12.2)]]) {
      g.add(at(cyl(I(1.5), y1 - y0 + 0.04, 'steel', { axis: 'y' }), [0, (y0 + y1) / 2, 0]));
      g.add(S.nut(I(3.1), I(1.6), 'zinc', { pos: [0, y1 + 0.03, 0] }));
      g.add(at(cyl(0.006, 0.02, 'brass', { axis: 'x' }), [I(1.6), y0 + 0.02, 0]));
    }
    api.part('18', sousOu(api, 'P197', () => g), [0, 0.6, 0]);
  }

  // ---------------------------------------------------------------- 19 — goupille de verrouillage d'articulation (rangée)
  {
    const g = group(box(0.62, 0.05, 0.025, 'red', { r: 0.008 }));
    for (const x of [-0.27, 0.27]) g.add(at(ring(0.04, 0.02, 0.03, 'red', { axis: 'z' }), [x, 0, 0]));
    // Goupille rangée du côté gauche, devant le caisson du réservoir (dessin de la page 174) : sous-ensemble P199.
    api.part('19', sousOu(api, 'P199', () => at(g, [-0.3, RAIL - I(21), 0.2])), [0, -0.3, 0]);
  }

  // ---------------------------------------------------------------- 20 — graissage des axes (blocs et conduites)
  {
    const g = group();
    g.add(box(0.06, 0.12, 0.03, 'brass', { pos: [-0.5, RAIL - 0.02, -0.26] }));
    g.add(tube([[-0.5, RAIL + 0.03, -0.26], [-0.2, RAIL + I(4.5), -0.1], [0, RAIL + I(4.5), -I(2)]], 0.004, 'black'));
    g.add(tube([[-0.5, RAIL - 0.08, -0.26], [-0.2, RAIL - I(14), -0.1], [0, RAIL - I(14.5), -I(2)]], 0.004, 'black'));
    api.part('20', sousOu(api, 'P201', () => g), [0, 0.2, -0.3]);
  }

  // ---------------------------------------------------------------- 21 — réservoir de carburant (626-1525), remplissage à droite
  {
    const g = group();
    g.add(box(0.5, 0.5, 0.36, 'red', { r: 0.02, pos: [-2.4, 1.2, 0.72] }));
    // Goulotte rouge et bouchon noir entre le tube de coin et le garde-boue, étiquette « DIESEL FUEL » (photo).
    g.add(box(0.012, 0.75, 0.2, 'red', { pos: [-2.775, 1.1, ZE - 0.1] }));
    g.add(at(cyl(0.045, 0.14, 'red', { axis: 'z' }), [-2.74, 1.22, ZE - 0.06], [0.5, 0, 0]));
    g.add(at(cyl(0.055, 0.035, 'blackCast', { axis: 'z' }), [-2.74, 1.255, ZE + 0.005], [0.5, 0, 0]));
    g.add(at(decal(api, 'diesel', 0.13), [-2.775 + 0.007, 1.42, ZE - 0.1], [0, Math.PI / 2, 0]));
    api.part('21', sousOu(api, 'P035', () => g), [0, 0, 0.45]);
  }

  // ---------------------------------------------------------------- 22 — verrous de cassette (625-8217 ×4)
  for (const x of PIONS.x) for (const s of [-1, 1]) {
    const g = group(
      at(cyl(I(0.5), I(5.5), 'zinc', { axis: 'z' }), [0, 0, 0]),
      at(ring(I(1.3), I(0.9), I(0.35), 'zinc', { axis: 'x' }), [0, I(1.2), s * I(2.75)]),
      at(S.torus(I(0.6), I(0.08), 'steel', { axis: 'x' }), [0, 0, -s * I(2.9)]),
    );
    const v = sousOu(api, 'P203', () => null);
    api.part('22', v ? at(group(v), [x, RAIL - I(1.6), s * I(19.2 + 0.5)], s > 0 ? null : [0, Math.PI, 0]) : at(g, [x, RAIL - I(1.6), s * I(19.2 + 0.5)]), [0, 0, s * 0.3]);
  }

  // ---------------------------------------------------------------- 23 / 24 — échappement et couverture Firwin
  {
    // Silencieux couché vers l'avant au-dessus du caisson gauche, coude de sortie relevé (photos côté gauche).
    const ye = 1.76, ze = -0.42;
    api.part('23', sousOu(api, 'P205', () => group(
      tube([[-1.5, 1.72, -0.2], [-1.25, ye, ze], [-1.12, ye, ze]], 0.045, 'darkSteel'),
      tube([[-0.5, ye, ze], [-0.42, ye + 0.03, ze], [-0.38, ye + 0.12, ze]], 0.045, 'darkSteel'),
    )), [0, 0.4, 0]);
    // Couverture isolante Firwin (toile argentée, sangles) sur le silencieux et le tuyau.
    const fw = group(at(cyl(0.115, 0.6, M.toile, { axis: 'x', seg: 28 }), [-0.82, ye, ze]));
    for (const dx of [-0.22, 0, 0.22]) fw.add(at(ring(0.118, 0.11, 0.02, 'darkSteel', { axis: 'x' }), [-0.82 + dx, ye, ze]));
    fw.add(tube([[-1.5, 1.72, -0.2], [-1.25, ye, ze], [-1.1, ye, ze]], 0.062, M.toile));
    fw.add(tube([[-0.52, ye, ze], [-0.43, ye + 0.02, ze], [-0.39, ye + 0.09, ze]], 0.062, M.toile));
    api.part('24', sousOu(api, 'P209', () => fw), [0, 0.55, -0.2]);
  }

  // ---------------------------------------------------------------- 25 — batteries (628-2747) : caisson avant droit
  // Batteries dans le haut du caisson avant gauche, sous le couvercle plat (vue en plan de la page 188, photo du côté
  // gauche) ; le caisson lui-même est le réservoir 628-2444 du groupe hydraulique (repère 7).
  api.part('25', sousOu(api, 'P213', () => box(0.5, 0.24, 0.36, 'blackCast', { r: 0.01, pos: [-0.69, 1.08, -0.76] })), [0, 0.5, -0.2]);

  // ---------------------------------------------------------------- 26 — cales de roue (WC-001-MPV) et porte-cales inox à l'arrière
  {
    const g = group();
    for (const s of [-1, 1]) {
      const zc = s * 0.48, xf = cab.x0 - 0.008;
      // Platine inox boulonnée à la face arrière, auge en V inclinée, cale posée dedans, deux tiges de retenue.
      g.add(box(0.006, 0.17, 0.19, M.inox, { pos: [xf - 0.003, 0.985, zc] }));
      const auge = group();
      for (const k of [-1, 1]) auge.add(at(box(0.34, 0.005, 0.15, M.inox), [-0.17, 0.045, k * 0.05], [k * 0.75, 0, 0]));
      auge.add(box(0.34, 0.005, 0.03, M.inox, { pos: [-0.17, 0, 0] }));
      auge.add(at(cyl(0.062, 0.28, M.inox, { axis: 'x', seg: 28 }), [-0.17, 0.085, 0]));
      for (const dx of [-0.07, -0.26]) auge.add(at(cyl(0.008, 0.2, M.inox, { axis: 'y' }), [dx, 0.13, 0.085]));
      for (const dx of [-0.07, -0.26]) auge.add(at(cyl(0.008, 0.2, M.inox, { axis: 'y' }), [dx, 0.13, -0.085]));
      auge.add(box(0.012, 0.07, 0.2, M.inox, { pos: [-0.336, 0.05, 0] }));
      g.add(at(auge, [xf, 1.02, zc], [0, 0, -0.3]));
      for (const k of [-1, 1]) g.add(api.S.bolt(0.01, 0.012, 'zinc', { axis: '-x', pos: [xf - 0.006, 1.04, zc + k * 0.07] }));
    }
    api.part('26', sousOu(api, 'P217', () => g), [-0.4, 0, 0]);
  }

  // ---------------------------------------------------------------- 27 — porte-bâton lumineux (tube 2 po, bouchons)
  api.part('27', sousOu(api, 'P221', () => group(
    at(cyl(I(1.19), 0.42, 'red', { axis: 'y' }), [cab.x1 - 0.1, cab.sol + 1.3, -cab.z + 0.12]),
    at(cyl(I(1.35), I(1.2), 'black', { axis: 'y' }), [cab.x1 - 0.1, cab.sol + 1.53, -cab.z + 0.12]),
  )), [0, 0, -0.3]);

  // ---------------------------------------------------------------- 28 — autocollant de ventilation 11 800 pi³/min
  api.part('28', at(decal(api, 'etiquette', 0.09), [-0.86, 0.98, -(ZE + 0.002)], [0, Math.PI, 0]), [0, 0, -0.3]);

  // ---------------------------------------------------------------- 29 — direction (628-3500 : capteur, potence, barre)
  api.part('29', sousOu(api, 'P223', () => group(
    box(0.14, 0.02, 0.1, 'red', { pos: [-0.2, RAIL + I(6.5), 0.1] }),
    at(cyl(0.03, 0.06, 'black', { axis: 'y' }), [-0.2, RAIL + I(6.5) + 0.04, 0.1]),
    rod([-0.2, RAIL + I(6.5) + 0.02, 0.1], [0.05, RAIL + I(9), 0.08], 0.008, 'steel'),
  )), [0, 0.3, 0.1]);

  // ---------------------------------------------------------------- 30 — admission d'air (Donaldson, préfiltre Turbo II), à gauche
  {
    const g = group();
    const y = 1.73, zz = -(ZE - 0.13);
    g.add(at(cyl(0.135, 0.5, 'blackCast', { axis: 'x', seg: 32 }), [-1.86, y, zz]));
    g.add(at(cyl(0.14, 0.05, 'blackCast', { axis: 'x', seg: 32 }), [-2.13, y, zz]));
    for (const dx of [-0.14, 0.12]) g.add(at(ring(0.141, 0.134, 0.035, 'darkSteel', { axis: 'x' }), [-1.86 + dx, y, zz]));
    g.add(at(cyl(0.075, 0.1, 'blackCast', { axis: 'x' }), [-1.57, y, zz]));
    // Coude vers le turbo et cheminée du préfiltre Turbo II (bol noir à ailettes, bandeau blanc).
    g.add(tube([[-1.54, y, zz], [-1.46, y, zz + 0.12], [-1.5, y - 0.05, zz + 0.3]], 0.05, 'blackCast'));
    g.add(at(cyl(0.05, 0.22, 'blackCast', { axis: 'y' }), [-1.72, y + 0.22, zz]));
    g.add(at(lathe([[0, 0], [0.06, 0], [0.115, 0.03], [0.115, 0.13], [0.1, 0.15], [0, 0.15]], 'blackCast', { axis: 'y', seg: 32 }), [-1.72, y + 0.3, zz]));
    g.add(at(ring(0.12, 0.1, 0.012, 'blackCast', { axis: 'y' }), [-1.72, y + 0.33, zz]));
    g.add(at(decal(api, 'turbo', 0.16), [-1.72, y + 0.385, zz - 0.117], [0, Math.PI, 0]));
    g.add(at(cyl(0.035, 0.09, M.alu, { axis: 'y' }), [-1.42, aile.haut + 0.05, zz + 0.02]));
    api.part('30', sousOu(api, 'P225', () => g), [0, 0.5, -0.2]);
  }

  // ---------------------------------------------------------------- 31 — capteur de direction (628-3878 : capteur rotatif, drapeau)
  api.part('31', sousOu(api, 'P227', () => group(
    box(0.12, 0.015, 0.1, 'red', { pos: [-0.08, RAIL - I(19.9), 0] }),
    at(cyl(0.025, 0.05, 'black', { axis: 'y' }), [0, RAIL - I(20.6), 0]),
    box(0.08, 0.006, 0.03, 'steel', { pos: [0.05, RAIL - I(19.3), 0.02] }),
  )), [0, -0.3, 0]);

  return { view: { dir: [-0.9, 0.5, -1.0] } };
}

// ---------------------------------------------------------------- aides du porteur

/**
 * Caisson rouge à l'avant du cadre motorisé, de chaque côté de l'articulation (photos) : coin avant coupé,
 * couvercle débordant. À gauche (reservoir) : réservoir hydraulique avec trappe ronde, reniflard blanc et
 * étiquettes ; à droite : caisson des batteries avec ses étiquettes.
 */
function caissonAvant(api, s, reservoir) {
  const { S } = api;
  const { x0, x1, bas, haut } = AR.caisson, ZE = AR.ZE;
  const g = S.group();
  const pts = [[x1, 0.45], [x1, ZE - 0.16], [x1 - 0.14, ZE], [x0, ZE], [x0, 0.45]].map(([x, z]) => [x, s * z]);
  g.add(toleXZ(api, pts, haut - bas, (haut + bas) / 2, 'red'));
  const lid = [[x1 + 0.015, 0.43], [x1 + 0.015, ZE - 0.15], [x1 - 0.135, ZE + 0.015], [x0, ZE + 0.015], [x0, 0.43]].map(([x, z]) => [x, s * z]);
  g.add(toleXZ(api, lid, 0.02, haut + 0.01, 'red'));
  const face = s * (ZE + 0.001), rot = s > 0 ? null : [0, Math.PI, 0];
  if (reservoir) {
    // Trappe de visite ronde (joint noir), reniflard blanc sur le couvercle, bouchon de vidange.
    g.add(S.at(S.cyl(0.17, 0.03, 'red', { axis: 'z', seg: 36 }), [-0.74, 0.72, s * (ZE + 0.012)]));
    g.add(S.at(S.torus(0.172, 0.01, 'rubber', { axis: 'z' }), [-0.74, 0.72, s * (ZE + 0.004)]));
    g.add(S.at(S.cyl(0.055, 0.15, 'white', { axis: 'y', seg: 24 }), [-0.56, haut + 0.1, s * 0.74]));
    g.add(S.at(S.cyl(0.07, 0.02, 'red', { axis: 'y', seg: 24 }), [-0.56, haut + 0.025, s * 0.74]));
    g.add(S.at(decal(api, 'etiquette', 0.09), [-0.98, 0.94, face], rot));
    g.add(S.at(decal(api, 'warning', 0.15), [-0.7, 1.08, face], rot));
    g.add(S.box(0.004, 0.2, 0.04, 'glass', { pos: [x1 + 0.002, 0.9, s * 0.6] }));
  } else {
    g.add(S.at(decal(api, 'etiquette', 0.08), [-0.9, 1.05, face], rot));
    g.add(S.at(decal(api, 'etiquette', 0.08), [-0.78, 1.05, face], rot));
    g.add(S.at(decal(api, 'warning', 0.15), [-0.7, 0.85, face], rot));
  }
  return g;
}

/** Moteur hydraulique de roue (carter hexagonal du dessin 628-2450, couronne de boulons de moyeu). */
function moteurRoue(api, [x, y, z], s) {
  const { S } = api;
  const L = 0.16;
  const g = S.group(
    S.at(S.cyl(0.16, L * 0.5, 'blackCast', { axis: 'z', seg: 6 }), [0, 0, s * L * 0.25]),
    S.at(S.cyl(0.13, L * 0.5, 'blackCast', { axis: 'z' }), [0, 0, s * L * 0.75]),
    S.at(S.cyl(0.18, 0.025, 'blackCast', { axis: 'z' }), [0, 0, s * (L + 0.012)]),
  );
  return S.at(g, [x, y, z]);
}

/** Siège à suspension : socle rouge, assise et dossier noirs, accoudoir ; face vers +x avant rotation. */
function siege(api, k) {
  const { S } = api;
  return S.group(
    S.box(0.36 * k, 0.3, 0.38 * k, 'red', { pos: [0, 0.15, 0] }),
    S.box(0.46 * k, 0.1, 0.48 * k, 'blackCast', { r: 0.03, pos: [0.02, 0.36, 0] }),
    S.at(S.box(0.09, 0.56 * k, 0.46 * k, 'blackCast', { r: 0.035 }), [-0.22 * k, 0.68, 0], [0, 0, -0.14]),
    S.box(0.3 * k, 0.035, 0.05, 'blackCast', { r: 0.01, pos: [0.02, 0.55, -0.25 * k] }),
  );
}

function phare(api) {
  const { S } = api;
  return S.group(
    S.box(0.06, 0.1, 0.14, 'blackCast', { r: 0.01 }),
    S.at(S.box(0.006, 0.08, 0.12, 'lamp'), [0.032, 0, 0]),
  );
}
