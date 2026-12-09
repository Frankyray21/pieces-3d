// P028 — Porteur BTI LP12 (Total Equipment Services), liste principale 2011076 (page 3 du manuel).
// Repère du porteur (dim.js) : origine au sol sous l'axe d'articulation, x vers l'avant (côté foreuse),
// z vers la droite. Le cadre avant 628-2450 (ligne 16) est le sous-assemblage P003, coté d'après son dessin.
// Formes, couleurs et places relevées sur les photos de la MRI 4845 (profil gauche sur la remorque, vues
// arrière, vues rapprochées du capot) : cabine ROPS/FOPS à deux entrées latérales, face arrière fermée
// (fenêtre grillagée, feux, porte-cales inox, écusson), plate-forme pare-chocs, garde-boue « LP12 » des deux
// côtés, moteur CAT jaune visible par les ouvertures du capot, filtre à air Donaldson et préfiltre Turbo II à
// gauche, extincteur couché et remplissage de carburant à droite, roues à jante noire.
import { ROUE, RAIL, ESSIEU_AV, ESSIEU_AR, PIONS, inch } from '../dim.js';
import { verinAB, arc, rrect, rect, roue, tole, toleXZ, toleZY, slab, treillis, bande, decal, M, sousOu, sansRefs, sansAjouts, sousAsm } from '../outils.js';

// Cotes de la partie arrière (m), en cotes du corps (voir DXR plus bas : le porteur les pose décalées de DXR). Relevées sur le profil gauche ph33 en rétro-projetant les pixels sur le plan du
// flanc gauche (z = −0,97) avec la caméra de la photo reconstituée sur les deux roues (focale 1500 px, caméra à
// (−1,57 ; 0,76 ; −9,09)), puis recoupées avec les dessins : cabine de 1,29 m (coupe A-A de la feuille P055 :
// longueur ≈ 0,72 × largeur ; photo : poteau avant à −2,75, coin arrière à −3,95 / −4,04), dessus du toit à 2,37
// (photo 2,36 ; coupe B-B : hauteur ≈ 0,97 × largeur au-dessus du plancher), garde-boue de −2,55 à −1,15, tablette
// à 1,36 (photo 1,36 ; feuille P047, vue de côté : tablette aux 0,55 de la hauteur du capot au-dessus de l'essieu),
// capot de −2,55 à −1,20 (photo −2,58 / −1,23 ; arrière limité par la cuve de carburant P035 couchée en travers
// entre capot et cabine, photo ph05). Dessus du capot gardé à 1,98 (photo 1,91 : le moteur P031 et son radiateur
// sont calés dessous). Caissons avant inchangés (photo : avant à −0,47, couvercle à 1,16).
export const AR = {
  ZE: 0.97, // face extérieure des tôles de flanc
  cab: { x0: -4.08, x1: -2.79, z: 0.95, sol: 0.66, toit: 2.29, haut: 2.37, entree: -3.43 },
  capot: { x0: -2.55, x1: -1.2, bas: 1.36, haut: 1.98 },
  aile: { x0: -2.55, x1: -1.15, haut: 1.36 },
  caisson: { x0: -1.12, x1: -0.38, bas: 0.32, haut: 1.23 },
};

/**
 * Recalage de l'essieu arrière (dim.js : ESSIEU_AR passé de −1,88 à −1,62 d'après ph33 et la feuille P047). Tout le
 * corps arrière (cadre, cabine, moteur et capots, garde-boue, caissons, réservoirs) a été modélisé et coté (AR, MOT,
 * cotes écrites en dur des sous-ensembles) quand l'essieu était à −1,88 : ces cotes « du corps » restent valables
 * entre elles et le porteur décale le corps de DXR vers l'avant en le posant. Le nez d'articulation, les vérins de
 * direction et le cadre avant ne bougent pas. Les sous-ensembles qui vont du corps au nez ou au cadre avant
 * (faisceau, boyaux) sont recalés point par point par glisse() : décalage entier derrière x = −0,37 (cotes du
 * corps), nul devant x = 0,08, linéaire entre les deux. corps() donne la cote du corps d'un point réel.
 */
export const DXR = ESSIEU_AR + 1.88;
export const glisse = (x) => (x <= -0.37 ? DXR : x >= 0.08 ? 0 : (DXR * (0.08 - x)) / 0.45);
export function corps(X) {
  if (X <= -0.37 + DXR) return X - DXR;
  if (X >= 0.08) return X;
  const k = DXR / 0.45;
  return (X - 0.08 * k) / (1 - k);
}
/** Essieu arrière en cotes du corps (arches des garde-boue, traversées de P117). */
export const ESSIEU_CORPS = ESSIEU_AR - DXR;

/**
 * Cadre motorisé 628-2438 (repère du porteur). Pas de feuille à lui dans le manuel : formes reprises des dessins où
 * il sert de pièce de situation — vue de côté et vue isométrique de la feuille P155 (flancs à grande échancrure,
 * traverse avant, nez d'articulation à deux oreilles), vues en plan des feuilles P199 et P213 (longerons parallèles,
 * tôle arrière à goussets évasés, pont à trappe au-dessus de l'essieu, caissons accrochés aux flancs, nez),
 * coupes de la feuille P181 (logement de l'essieu oscillant, traverses porte-axes), coupe B-B de la feuille P047
 * (pont plat au pied du capot et des garde-boue) — et calé sur les pièces qui s'y fixent : bossages des axes
 * d'articulation (P197), chapes des vérins de direction (P187), axes d'oscillation et poutres de l'essieu (P181),
 * supports du moteur (P031), équerres du capot et pied des garde-boue (P047), plaques des réservoirs (P155, P143),
 * berceau de la cuve de carburant (P035), platine avant de la cabine (P055), capot de transmission (P047).
 */
export const CADRE = {
  ZF: 0.43, // face extérieure des flancs
  tf: 0.016, // flancs de 5/8 po
  xr: -2.733, // face avant de la tôle arrière (platine de la cabine contre sa face arrière, x = −2,758)
  xf: -0.37, // face avant de la traverse avant
  bas: 0.4,
  haut: 1.0, // dessus des flancs (capot de transmission posé à 1,00)
  pont: 0.95, // dessus du pont (berceau de la cuve, équerres du capot, plots arrière du moteur)
  poche: { x0: -2.338, x1: -1.423, haut: 0.935 }, // logement de l'essieu oscillant
  traverses: [[-2.34, -2.312], [-1.448, -1.421]], // traverses porte-axes d'oscillation
  pf: { y0: 0.53, y1: 0.652, xb: -4.22 }, // plate-forme de la cabine (dessous du plancher à 0,652 ; bout à −4,16 sur ph33)
  verin: { x: -0.68, y: 0.79, z: 0.3 }, // œil de fond des vérins de direction (chape du cadre)
};

export default function P028(api) {
  // Pièces posées, par repère (pour le recalage du corps arrière à la fin).
  const poses = {};
  const P = (ref, obj, ex, o) => { const r = api.part(ref, obj, ex, o); (poses[ref] = poses[ref] || []).push(r); return r; };
  const { S } = api;
  const { at, group, box, cyl, ring, rod, tube, lathe } = S;
  const I = inch;
  const R = ROUE.r, Zr = ROUE.voie;
  const { ZE, cab, capot, aile, caisson } = AR;
  const XB = CADRE.pf.xb; // bout arrière de la plate-forme
  // Sous-ensembles détaillés de la carrosserie (null tant qu'ils ne sont pas modélisés : blocs simplifiés ci-dessous).
  const cabine = sousOu(api, 'P053', () => null);
  const capots = sousOu(api, 'P047', () => null);

  // ---------------------------------------------------------------- 1 — cadre motorisé (628-2438)
  {
    const g = cadreMotorise(api);
    // Plancher de la cabine (tôle larmée rouge) quand la cabine détaillée manque.
    if (!cabine) g.add(box(cab.x1 - cab.x0, 0.04, 2 * cab.z, 'red', { pos: [(cab.x0 + cab.x1) / 2, cab.sol - 0.02, 0] }));
    P('1', g, [-0.4, 0, 0]);
  }

  // ---------------------------------------------------------------- 16 — cadre avant 628-2450 (P003)
  P('16', at(api.sub('P003'), [0, RAIL, 0]), [0.5, 0, 0]);

  // ---------------------------------------------------------------- 12 — roues (×4) et 14 / 13 — moteurs de roue
  for (const x of [ESSIEU_AV, ESSIEU_AR]) for (const s of [-1, 1]) {
    // Roue détaillée P179 (axe z, face extérieure vers +z : retournée du côté gauche) ; à défaut, la roue simplifiée.
    const r = sousOu(api, 'P179', () => null);
    P('12', r ? at(group(r), [x, R, s * Zr], s > 0 ? null : [0, Math.PI, 0]) : at(roue(api, { cote: s }), [x, R, s * Zr]), [0, 0, s * 0.45]);
  }
  // 14 — installation des roues avant : moteurs hydrauliques 1012933 (×2) boulonnés aux patins du cadre avant.
  {
    const g = group();
    for (const s of [-1, 1]) g.add(moteurRoue(api, [ESSIEU_AV, R, s * I(25.6)], s));
    // Sous-ensemble détaillé P183 (sans sa pièce de situation 1 : le cadre avant est déjà là, repère 16).
    P('14', sansRefs(sousOu(api, 'P183', () => g), ['1']), [0, -0.15, 0]);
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
    P('13', sousOu(api, 'P181', () => g), [0, -0.3, 0]);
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
    // Moteur détaillé (P029). Doublon retiré : l'installation de la cuve de carburant (ligne 1 de P033, pièce de
    // situation du circuit de carburant), déjà posée par la ligne 21 du porteur.
    const mot = sousOu(api, 'P029', () => g);
    const carb = sousAsm(mot, 'P033');
    if (carb) sansRefs(carb, ['1']);
    P('2', mot, [0, 0.6, 0]);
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
    P('3', cabine || g, [-0.3, 0.6, 0]);
  }

  // ---------------------------------------------------------------- 4 / 5 — sièges (opérateur assis de côté, à droite)
  P('4', sousOu(api, 'P059', () => at(siege(api, 1), [-3.18, cab.sol, 0.42], [0, Math.PI / 2, 0])), [0, 0.5, 0.2]);
  P('5', sousOu(api, 'P063', () => at(siege(api, 0.8), [-3.2, cab.sol, -0.62], [0, -Math.PI / 2, 0])), [0, 0.5, -0.2]);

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
      // Alternateur (P067) : sans son support moteur droit de situation (ligne 3), le même que la ligne 4 de P031.
      const alt = sousAsm(elec, 'P067');
      if (alt) sansRefs(alt, ['3']);
    }
    P('6', elec || g, [0, 0.3, 0.3]);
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
    // Groupe hydraulique détaillé (P081). Doublons retirés : les moteurs de roue de situation de la tuyauterie P117
    // (lignes 2 et 3), déjà posés par l'essieu oscillant (repère 13) et l'installation des roues avant (repère 14).
    const hyd = sousOu(api, 'P081', () => g);
    const tuy = sousAsm(hyd, 'P117');
    if (tuy) sansRefs(tuy, ['2', '3']);
    // Rangement de la lance (P141, ligne 113 de P117) sans ses objets de situation : la lance est déjà dessinée par le
    // groupe de filtration P139, le garde-boue et la cabine par les repères 2 et 3.
    const lance = sousAsm(hyd, 'P141');
    if (lance) sansAjouts(lance);
    P('7', hyd, [0, 0.2, 0]);
  }

  // ---------------------------------------------------------------- 8 — extinction d'incendie 6 buses (réservoir en cabine)
  {
    const g = group();
    const xa = cab.x1 - 0.2, za = 0.72;
    g.add(at(cyl(0.085, 0.5, 'red', { axis: 'y' }), [xa, cab.sol + 0.27, za]));
    g.add(at(cyl(0.035, 0.06, 'steel', { axis: 'y' }), [xa, cab.sol + 0.55, za]));
    for (const y of [0.12, 0.4]) g.add(at(ring(0.09, 0.083, 0.025, 'red', { axis: 'y' }), [xa, cab.sol + y, za]));
    g.add(S.hose([[xa, cab.sol + 0.58, za], [xa + 0.1, cab.sol + 0.75, za + 0.1], [xa + 0.22, cab.sol + 0.9, za + 0.05]], 0.007, { material: 'red' }));
    P('8', sousOu(api, 'P147', () => g), [0, 0.4, 0.3]);
  }

  // ---------------------------------------------------------------- 9 — réservoir hydraulique (628-3847 / 628-3848), avant gauche
  // Réservoir 628-3848 : caisson avant DROIT (vue de côté de la page 130, filtre de retour rouge de la photo du côté
  // droit). Sous-ensemble détaillé P155, sans sa pièce de situation 5 (le cadre motorisé est le repère 1).
  P('9', sansRefs(sousOu(api, 'P155', () => caissonAvant(api, 1, false)), ['5']), [0, 0, 0.4]);

  // ---------------------------------------------------------------- 10 — graissage automatique (CGS-001-LP12)
  {
    const g = group();
    g.add(box(0.2, 0.16, 0.16, 'blackCast', { r: 0.01, pos: [-2.4, 1.3, -0.5] }));
    g.add(at(cyl(0.07, 0.18, 'plastic', { axis: 'y' }), [-2.4, 1.47, -0.5]));
    g.add(tube([[-2.4, 1.24, -0.45], [-1.5, 0.98, -0.45], [-0.4, RAIL - 0.02, -0.2], [0, RAIL + I(4), -0.08]], 0.004, 'black'));
    P('10', sousOu(api, 'P161', () => g), [0, 0.2, -0.3]);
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
    P('11', sousOu(api, 'P175', () => g), [0, 0.2, 0.4]);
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
    P('15', sansAjouts(sousOu(api, 'P185', () => g)), [0, 0, 0.5]);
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
    P('17', sansRefs(sousOu(api, 'P187', () => g), ['9']), [0, 0.35, 0]);
  }

  // ---------------------------------------------------------------- 18 — axes d'articulation (700-0539 ×2)
  {
    const g = group();
    for (const [y0, y1] of [[RAIL + I(2.2), RAIL + I(9.2)], [RAIL - I(19.6), RAIL - I(12.2)]]) {
      g.add(at(cyl(I(1.5), y1 - y0 + 0.04, 'steel', { axis: 'y' }), [0, (y0 + y1) / 2, 0]));
      g.add(S.nut(I(3.1), I(1.6), 'zinc', { pos: [0, y1 + 0.03, 0] }));
      g.add(at(cyl(0.006, 0.02, 'brass', { axis: 'x' }), [I(1.6), y0 + 0.02, 0]));
    }
    P('18', sousOu(api, 'P197', () => g), [0, 0.6, 0]);
  }

  // ---------------------------------------------------------------- 19 — goupille de verrouillage d'articulation (rangée)
  {
    const g = group(box(0.62, 0.05, 0.025, 'red', { r: 0.008 }));
    for (const x of [-0.27, 0.27]) g.add(at(ring(0.04, 0.02, 0.03, 'red', { axis: 'z' }), [x, 0, 0]));
    // Goupille rangée du côté gauche, devant le caisson du réservoir (dessin de la page 174) : sous-ensemble P199.
    P('19', sousOu(api, 'P199', () => at(g, [-0.3, RAIL - I(21), 0.2])), [0, -0.3, 0]);
  }

  // ---------------------------------------------------------------- 20 — graissage des axes (blocs et conduites)
  {
    const g = group();
    g.add(box(0.06, 0.12, 0.03, 'brass', { pos: [-0.5, RAIL - 0.02, -0.26] }));
    g.add(tube([[-0.5, RAIL + 0.03, -0.26], [-0.2, RAIL + I(4.5), -0.1], [0, RAIL + I(4.5), -I(2)]], 0.004, 'black'));
    g.add(tube([[-0.5, RAIL - 0.08, -0.26], [-0.2, RAIL - I(14), -0.1], [0, RAIL - I(14.5), -I(2)]], 0.004, 'black'));
    // Sans la tôle de situation ajoutée par P201 : les graisseurs sont sur la traverse avant du cadre (repère 1).
    P('20', sansAjouts(sousOu(api, 'P201', () => g)), [0, 0.2, -0.3]);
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
    P('21', sousOu(api, 'P035', () => g), [0, 0, 0.45]);
  }

  // ---------------------------------------------------------------- 22 — verrous de cassette (625-8217 ×4)
  // Verrous : goupille au travers du flanc et de la console du pion (fendue par-dessous pour l'épingle).
  for (const x of PIONS.x) for (const s of [-1, 1]) {
    const g = group(
      at(cyl(I(0.5), I(5.5), 'zinc', { axis: 'z' }), [0, 0, 0]),
      at(ring(I(1.3), I(0.9), I(0.35), 'zinc', { axis: 'x' }), [0, I(1.2), s * I(2.75)]),
      at(S.torus(I(0.6), I(0.08), 'steel', { axis: 'x' }), [0, 0, -s * I(2.9)]),
    );
    const v = sousOu(api, 'P203', () => null);
    P('22', v ? at(group(v), [x, RAIL - I(1.6), s * I(19.2 + 0.5)], s > 0 ? null : [0, Math.PI, 0]) : at(g, [x, RAIL - I(1.6), s * I(19.2 + 0.5)]), [0, 0, s * 0.3]);
  }

  // ---------------------------------------------------------------- 23 / 24 — échappement et couverture Firwin
  {
    // Silencieux couché vers l'avant au-dessus du caisson gauche, coude de sortie relevé (photos côté gauche).
    const ye = 1.76, ze = -0.42;
    P('23', sousOu(api, 'P205', () => group(
      tube([[-1.5, 1.72, -0.2], [-1.25, ye, ze], [-1.12, ye, ze]], 0.045, 'darkSteel'),
      tube([[-0.5, ye, ze], [-0.42, ye + 0.03, ze], [-0.38, ye + 0.12, ze]], 0.045, 'darkSteel'),
    )), [0, 0.4, 0]);
    // Couverture isolante Firwin (toile argentée, sangles) sur le silencieux et le tuyau.
    const fw = group(at(cyl(0.115, 0.6, M.toile, { axis: 'x', seg: 28 }), [-0.82, ye, ze]));
    for (const dx of [-0.22, 0, 0.22]) fw.add(at(ring(0.118, 0.11, 0.02, 'darkSteel', { axis: 'x' }), [-0.82 + dx, ye, ze]));
    fw.add(tube([[-1.5, 1.72, -0.2], [-1.25, ye, ze], [-1.1, ye, ze]], 0.062, M.toile));
    fw.add(tube([[-0.52, ye, ze], [-0.43, ye + 0.02, ze], [-0.39, ye + 0.09, ze]], 0.062, M.toile));
    P('24', sousOu(api, 'P209', () => fw), [0, 0.55, -0.2]);
  }

  // ---------------------------------------------------------------- 25 — batteries (628-2747) : caisson avant droit
  // Batteries dans le haut du caisson avant gauche, sous le couvercle plat (vue en plan de la page 188, photo du côté
  // gauche) ; le caisson lui-même est le réservoir 628-2444 du groupe hydraulique (repère 7).
  P('25', sousOu(api, 'P213', () => box(0.5, 0.24, 0.36, 'blackCast', { r: 0.01, pos: [-0.69, 1.08, -0.76] })), [0, 0.5, -0.2]);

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
    P('26', sousOu(api, 'P217', () => g), [-0.4, 0, 0]);
  }

  // ---------------------------------------------------------------- 27 — porte-bâton lumineux (tube 2 po, bouchons)
  P('27', sousOu(api, 'P221', () => group(
    at(cyl(I(1.19), 0.42, 'red', { axis: 'y' }), [cab.x1 - 0.1, cab.sol + 1.3, -cab.z + 0.12]),
    at(cyl(I(1.35), I(1.2), 'black', { axis: 'y' }), [cab.x1 - 0.1, cab.sol + 1.53, -cab.z + 0.12]),
  )), [0, 0, -0.3]);

  // ---------------------------------------------------------------- 28 — autocollant de ventilation 11 800 pi³/min
  P('28', at(decal(api, 'etiquette', 0.09), [-0.86, 0.98, -(ZE + 0.002)], [0, Math.PI, 0]), [0, 0, -0.3]);

  // ---------------------------------------------------------------- 29 — direction (628-3500 : capteur, potence, barre)
  P('29', sousOu(api, 'P223', () => group(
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
    P('30', sousOu(api, 'P225', () => g), [0, 0.5, -0.2]);
  }

  // ---------------------------------------------------------------- 31 — capteur de direction (628-3878 : capteur rotatif, drapeau)
  P('31', sousOu(api, 'P227', () => group(
    box(0.12, 0.015, 0.1, 'red', { pos: [-0.08, RAIL - I(19.9), 0] }),
    at(cyl(0.025, 0.05, 'black', { axis: 'y' }), [0, RAIL - I(20.6), 0]),
    box(0.08, 0.006, 0.03, 'steel', { pos: [0.05, RAIL - I(19.3), 0.02] }),
  )), [0, -0.3, 0]);

  // ---------------------------------------------------------------- recalage du corps arrière (voir DXR)
  // Lignes entièrement dans le corps : décalées en bloc. Lignes qui vont du corps au nez ou au cadre avant (groupe
  // électrique, groupe hydraulique, graissages, autocollants) : chaque pièce rigide suit son bout arrière
  // (glisse(xmin)), chaque boyau ou câble qui traverse la zone du nez est recalé point par point.
  for (const ref of ['2', '3', '4', '5', '8', '9', '11', '19', '21', '23', '24', '25', '26', '27', '28', '30']) for (const o of poses[ref] || []) o.position.x += DXR;
  for (const ref of ['6', '7', '10', '15', '20']) for (const o of poses[ref] || []) recaler(api, o);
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

/** Cadre motorisé 628-2438 détaillé (voir CADRE) : groupe dans le repère du porteur. */
function cadreMotorise(api) {
  const { S } = api;
  const { at, group, box, ring, cyl, tube } = S;
  const I = inch;
  const C = CADRE, { ZF, tf, xr, xf, bas, haut, pont, poche: P } = C;
  const zi = ZF - tf; // face intérieure des flancs
  // g : tout ce qui suit le corps arrière (cotes du corps, décalées de DXR à la fin) ; gF : le nez d'articulation,
  // les chapes des vérins et la tôle de dessus de l'avant, qui restent liés à l'articulation (cotes réelles).
  const g = group(), gF = group();
  const xa = xf - 0.016; // face arrière de la traverse avant
  const xfT = xf + DXR, xaT = xa + DXR; // traverse avant en cotes réelles

  // Flancs : de la tôle arrière à la traverse avant, dessus abaissé au pont sous la cuve de carburant (x < −2,53),
  // logement de l'essieu oscillant ouvert par le bas (poutres oscillantes de ±0,56 m qui passent sous le pont),
  // trou oblong et deux trous ronds à l'arrière (vue de côté de la feuille P155), lumière du faisceau électrique à l'avant (P077).
  const r = 0.05;
  const prof = [[xr, bas], [xr, pont], [-2.53, pont], [-2.45, haut], [xa, haut], [xa, bas], [P.x1, bas],
    ...arc(P.x1 - r, P.haut - r, r, 0, Math.PI / 2, 5), ...arc(P.x0 + r, P.haut - r, r, Math.PI / 2, Math.PI, 5), [P.x0, bas]];
  const trousF = [rrect(-2.68, 0.52, -2.58, 0.82, 0.05), [-2.47, 0.6, 0.035], [-2.47, 0.76, 0.035], rrect(-1.33, 0.83, -1.19, 0.97, 0.04)];
  for (const s of [-1, 1]) g.add(at(tole(api, prof, tf, 'red', trousF), [0, 0, s * (ZF - tf / 2)]));

  // Tôle arrière (1 po) : platine de la cabine boulonnée contre sa face arrière (six vis 1-1/2 po, feuille P055),
  // goussets évasés vers les flancs (vues en plan des feuilles P199 et P213).
  const trousAr = [];
  for (const z of [-0.65, 0.65]) for (const y of [0.92, 0.8, 0.68]) trousAr.push([z, y, I(0.8)]);
  trousAr.push([0.55, 0.86, 0.016]); // traversée du flexible de déclenchement de l'extinction (P149)
  trousAr.push([0.45, 0.8, 0.012]); // traversée de la gaine de l'extinction (faisceau P077)
  g.add(toleZY(api, rect(0, (bas + pont) / 2, 1.5, pont - bas), I(1), xr - I(0.5), 'red', trousAr));
  for (const s of [-1, 1]) {
    g.add(toleXZ(api, [[xr, s * ZF], [xr, s * 0.75], [xr + 0.3, s * ZF]], tf, bas + tf / 2, 'red'));
    g.add(at(tole(api, [[xr, bas + 0.02], [xr, 0.9], [xr + 0.18, bas + 0.02]], tf, 'red'), [0, 0, s * 0.6]));
  }

  // Pont : tôle de 1/2 po entre les flancs (trappe de visite au-dessus de l'essieu) et rebords extérieurs jusqu'à
  // ±0,63 m sous les équerres du capot et le bord intérieur des garde-boue (coupe B-B de la feuille P047).
  const tp = I(0.5), yp = pont - tp / 2;
  const trappe = rrect(-2.25, -0.2, -1.7, 0.2, 0.03);
  g.add(toleXZ(api, rect((xr + C.traverses[1][0]) / 2, 0, C.traverses[1][0] - xr, 2 * zi), tp, yp, 'red', [trappe]));
  for (const s of [-1, 1]) {
    // (trou du boyau de la pompe de graissage P163 vers son répartiteur, posé sur le rebord gauche)
    g.add(toleXZ(api, rect((xr - 1.13) / 2, s * (ZF + 0.1), -1.13 - xr, 0.2), tp, yp, 'red', s < 0 ? [[-2.34, -0.5, 0.012]] : []));
    // Goussets sous les rebords (hors des roues).
    for (const x of [-2.62, -1.22]) g.add(toleZY(api, [[s * ZF, pont - tp], [s * 0.62, pont - tp], [s * ZF, 0.78]], 0.012, x, 'red'));
    // Plots des supports arrière du moteur (côté ventilateur) posés sur le pont.
    g.add(box(0.12, 0.01, 0.12, 'red', { pos: [-2.06, pont + 0.005, s * 0.3] }));
  }
  // Couvercle de la trappe : tôle à rebord, deux charnières côté arrière, poignée.
  {
    const t = group(box(0.59, 0.006, 0.44, 'red', { r: 0.004, pos: [-1.975, pont + 0.003, 0] }));
    for (const z of [-0.13, 0.13]) {
      t.add(at(cyl(0.008, 0.07, 'steel', { axis: 'z', seg: 12 }), [-2.275, pont + 0.008, z]));
      t.add(box(0.05, 0.003, 0.06, 'steel', { pos: [-2.25, pont + 0.0075, z] }));
    }
    t.add(tube([[-1.72, pont + 0.006, -0.07], [-1.72, pont + 0.04, -0.06], [-1.72, pont + 0.04, 0.06], [-1.72, pont + 0.006, 0.07]], 0.006, 'steel', { seg: 24 }));
    g.add(t);
  }

  // Traverses porte-axes d'oscillation (feuille P181) : tôles transversales au-dessus du caisson de l'essieu,
  // alésage des axes Ø 70 à 0,24 m au-dessus de l'axe des roues, plaques des axes vissées sur leur face extérieure.
  for (const [x0, x1] of C.traverses) {
    g.add(toleZY(api, rect(0, (0.76 + pont - tp) / 2, 2 * zi, pont - tp - 0.76), x1 - x0, (x0 + x1) / 2, 'red', [[0, 0.8, 0.037]]));
  }

  // Supports avant du moteur (côté volant) : réhausses soudées sur les flancs, semelle percée du plot, gousset.
  for (const s of [-1, 1]) {
    g.add(at(tole(api, [[-1.62, haut], [-1.4, haut], [-1.43, 1.168], [-1.59, 1.168]], tf, 'red'), [0, 0, s * (ZF - tf / 2)]));
    g.add(toleXZ(api, rect(-1.505, s * (0.26 + ZF) / 2, 0.13, ZF - 0.26), 0.012, 1.174, 'red', [[-1.505, s * 0.34, I(0.4)]]));
    g.add(toleZY(api, [[s * zi, 1.168], [s * 0.3, 1.168], [s * zi, 1.04]], 0.012, -1.48, 'red'));
  }

  // Fourrures d'appui du capot de transmission (vis 1/2 × 2 à ±0,385, feuille P047) le long du haut des flancs, sous
  // l'aile du longeron du cadre de transmission (z de 0,37 à 0,43) : plat de 10 mm, qui laisse libres en dessous les
  // allées des boyaux (P117) et du faisceau (P077) le long de la face intérieure des flancs.
  for (const s of [-1, 1]) g.add(toleXZ(api, rect(-0.79, s * (0.37 + zi) / 2, 0.76, zi - 0.37), 0.01, haut - 0.005, 'red'));

  // Traverse avant : passages des vérins de direction et des boyaux vers le cadre avant.
  g.add(toleZY(api, rect(0, (bas + haut) / 2, 2 * zi, haut - bas), 0.016, xf - 0.008, 'red',
    [[-0.315, 0.79, 0.085], [0.315, 0.79, 0.085], rrect(-0.13, 0.48, 0.13, 0.68, 0.04), rrect(-0.405, 0.5, -0.29, 0.68, 0.03)]));
  // Tôle de dessus de l'avant du caisson (plaque de traversée des vérins posée dessus, feuille P162).
  // (deux grandes lumières de part et d'autre de la bande qui porte la plaque de traversée : passage des boyaux des
  // vérins de direction, P083 et P187)
  gF.add(toleXZ(api, rect((-0.7 + xaT) / 2, 0, xaT + 0.7, 2 * zi), 0.016, haut - 0.008, 'red',
    [[-0.425, -0.04, 0.02], [-0.425, 0.04, 0.02], rrect(-0.6, -0.33, -0.465, 0.33, 0.03), rrect(-0.385, -0.33, xaT - 0.03, 0.33, 0.03),
      rrect(-0.545, -0.412, -0.47, -0.36, 0.012)])); // (lumière des boyaux 74, 103, 105 de P117, le long du flanc gauche)

  // Chapes des vérins de direction (œil de fond, axes 626-1027 de 1-1/2 po, chapes de 3/4 po écartées de 1,6 po).
  {
    const { x: xv, y: yv, z: zv } = C.verin;
    for (const s of [-1, 1]) for (const yc of [yv + I(0.8 + 0.375), yv - I(0.8 + 0.375)]) {
      const pts = [[-0.8, zv - 0.045], ...arc(xv, zv, 0.045, -Math.PI / 2, Math.PI / 2, 10), [-0.72, zi], [-0.8, zi]];
      gF.add(toleXZ(api, pts.map(([x, z]) => [x, s * z]), I(0.75), yc, 'red', [[xv, s * zv, I(0.78)]]));
    }
  }

  // Nez d'articulation : oreilles haute et basse (bossages des axes P197 entre les oreilles de l'embase du cadre
  // avant), âmes verticales à lumières ; trou de la goupille de verrouillage (feuille P199) à côté de l'axe.
  // (nez court : la traverse avant est à x = −0,11 depuis le recalage de l'essieu arrière)
  const nez = [[xfT, -0.3], [-0.06, -0.2], [0.055, -0.11], [0.068, -0.05], [0.068, 0.05], [0.055, 0.11], [-0.06, 0.2], [xfT, 0.3]];
  const RB = I(2.9), rb = I(1.75), eo = I(1.25);
  for (const [y0, y1, haute] of [[RAIL + I(2.8), RAIL + I(5.9), true], [RAIL - I(16.3), RAIL - I(12.6), false]]) {
    const yo = haute ? y1 - eo / 2 : y0 + eo / 2;
    gF.add(toleXZ(api, nez, eo, yo, 'red', [[0, 0, rb], [-0.03, 0.13, 0.024]]));
    gF.add(at(ring(RB, rb, y1 - y0, 'red', { axis: 'y', seg: 36 }), [0, (y0 + y1) / 2, 0]));
  }
  // Goussets verticaux entre les oreilles, contre la traverse avant.
  const yb = RAIL - I(12.6) - I(3.7) + eo, yh = RAIL + I(5.9) - eo;
  for (const s of [-1, 1]) gF.add(at(tole(api, [[xfT, yb], [xfT + 0.04, yb], [xfT + 0.04, yh], [xfT, yh]], tf, 'red'), [0, 0, s * 0.24]));

  // Pied arrière des garde-boue : bras sous le pont et patte verticale derrière la joue arrière (vis 18 de P047).
  for (const s of [-1, 1]) {
    g.add(toleXZ(api, rect(-2.62, s * 0.85, 0.17, 0.2), 0.012, 0.489, 'red'));
    g.add(at(box(0.016, 0.12, 0.018, 'red'), [-2.536, 0.54, s * 0.9545]));
    g.add(at(box(0.15, 0.012, 0.018, 'red'), [-2.61, 0.489, s * 0.9545]));
  }

  // Plate-forme de la cabine (pare-chocs arrière) : tôle épaisse à coins coupés derrière la platine de la cabine,
  // creusée sous les marchepieds des deux entrées, sur deux longerons et une traverse ; trous d'arrimage.
  {
    const { x0, x1, entree: xs } = AR.cab;
    const { y0, y1, xb } = C.pf;
    const xc = x1 - 0.002;
    const pts = [[xc, -1.0], [x0 - 0.05, -1.0], [xb, -0.8], [xb, 0.8], [x0 - 0.05, 1.0], [xc, 1.0]];
    const trous = [[x0 - 0.02, -0.88, 0.03], [x0 - 0.02, 0.88, 0.03]];
    for (const s of [-1, 1]) {
      // Empreinte du bac de marchepied (P055) le long de l'entrée en biais.
      const zr = 0.66, Z = AR.cab.z, a = Math.atan2(s * (Z - zr), xs - x0);
      const nx = -(Z - zr), nz = s * (xs - x0), nl = Math.hypot(nx, nz);
      const cx = (x0 + xs) / 2 + (nx / nl) * 0.02, cz = s * (zr + Z) / 2 + (nz / nl) * 0.02;
      const u = [Math.cos(a), Math.sin(a)], w = [-Math.sin(a), Math.cos(a)];
      trous.push([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => [cx + p * 0.25 * u[0] + q * 0.088 * w[0], cz + p * 0.25 * u[1] + q * 0.088 * w[1]]));
    }
    g.add(toleXZ(api, pts, y1 - y0, (y0 + y1) / 2, 'red', trous));
    for (const s of [-1, 1]) g.add(box(xr - (x0 + 0.05), y0 - bas, 0.1, 'red', { pos: [(xr + x0 + 0.05) / 2, (y0 + bas) / 2, s * 0.43] }));
    g.add(box(0.1, y0 - bas, 0.76, 'red', { pos: [x0 + 0.1, (y0 + bas) / 2, 0] }));
    // Bandes blanches (arrière et côtés), anneau de remorquage noir sous le bout.
    const ym = (y0 + y1) / 2;
    for (const z of [-0.55, 0.3]) g.add(at(bande(api, 0.2, 0.05, 'b'), [xb - 0.001, ym, z], [0, -Math.PI / 2, 0]));
    for (const s of [-1, 1]) for (const x of [-3.05, -3.9]) g.add(at(bande(api, 0.2, 0.05, 'b'), [x, ym, s * 1.001], s > 0 ? null : [0, Math.PI, 0]));
    g.add(at(ring(0.06, 0.032, 0.04, 'blackOxide', { axis: 'y' }), [xb - 0.07, y0 - 0.03, 0]));
    g.add(box(0.1, 0.07, 0.09, 'blackOxide', { pos: [xb - 0.02, y0 - 0.03, 0] }));
  }
  g.position.x = DXR;
  return group(g, gF);
}

/** Recalage point par point d'une pose (cotes du corps → cotes réelles) : voir glisse(). */
function recaler(api, racine) {
  const { THREE } = api;
  racine.updateMatrixWorld(true);
  const bb = new THREE.Box3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  const meshes = [];
  racine.traverse((o) => { if (o.isMesh) meshes.push(o); });
  const bouges = new Set();
  for (const m of meshes) {
    // Un maillage dont un parent maillé a été déplacé en bloc a suivi son parent.
    let suivi = false;
    for (let q = m.parent; q && q !== racine.parent; q = q.parent) if (bouges.has(q)) suivi = true;
    if (suivi) continue;
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    bb.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);
    if (bb.isEmpty()) continue;
    const traverse = bb.min.x < 0.08 && bb.max.x > -0.37;
    const long = m.geometry.type === 'TubeGeometry' || bb.max.x - bb.min.x > 0.25;
    if (traverse && long) {
      // Boyau, câble ou gaine : chaque sommet glisse selon sa cote.
      // (sommets ramenés dans le repère propre du maillage : sa pose, même en miroir, est conservée)
      const g = m.geometry.clone();
      const pos = g.attributes.position, inv = new THREE.Matrix4().copy(m.matrixWorld).invert();
      for (let i = 0; i < pos.count; i++) {
        a.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
        a.x += glisse(a.x);
        a.applyMatrix4(inv);
        pos.setXYZ(i, a.x, a.y, a.z);
      }
      pos.needsUpdate = true;
      if (g.attributes.normal) g.computeVertexNormals();
      g.computeBoundingBox(); g.computeBoundingSphere();
      m.geometry = g;
    } else {
      const d = glisse(bb.min.x);
      if (!d) continue;
      const inv = new THREE.Matrix4().copy(m.parent.matrixWorld).invert();
      a.set(0, 0, 0).applyMatrix4(inv); b.set(d, 0, 0).applyMatrix4(inv);
      m.position.add(b.sub(a));
      bouges.add(m);
    }
  }
}
