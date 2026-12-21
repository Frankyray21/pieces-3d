// P018 — Unité de rotation XHS, MA029 (page 18 : éclaté et liste de 49 repères, 1 à 50 sans le 48), P016 rep. 4.
// Sous-assemblages : transmission Fairfield (rep. 22, P021) et mandrin Boyles 12HH (rep. 44, P019).
//
// REPÈRE LOCAL (layout.js, TETE) : origine sur l'axe de la broche, au centre du carter de tête ; +X = sens du forage
// (mandrin, puis serre-tiges et trou) ; Y vers le haut ; face d'appui du carter sur la table de forage MA023 dans
// le plan z = −TETE.mountZ (côté mât) ; face extérieure (couvercle de visite, filtre, sélecteur) côté +Z.
// Ligne d'entraînement SOUS la broche (couverture p. 1 : le moteur Rexroth et la transmission Fairfield pendent
// sous le carter et pointent vers l'arrière) : broche d'entraînement à y = −ENTRAXE, transmission et moteur vers −X,
// pompe de lubrification vers +X, sous le mandrin.
//
// Même famille que l'unité XHS-2 96-200 de la LP12 MRI 4845 (src/models/lp12-4845/parts/P024.js : mêmes pignons
// 96-123 et broche 96-124, mêmes roulements) ; les cotes d'ensemble en sont reprises :
//   [norme]  roulements 23024 (120 × 180 × 46), 3222 (110 × 200 × 69,8), 6016 (80 × 125 × 22), 6213 (65 × 120 × 23) ;
//            joints S140160130TC (140 × 160 × 13) ; chaîne 80-2 (pas de 1 po), pignons de 24 et 12 dents, d'où
//            l'entraxe de 0,325 m pour 44 pas ; brides SAE D et SAE C de la transmission (P021, fiche p. 21) ;
//            visserie aux cotes de sa désignation.
//   [mesure] proportions de l'éclaté p. 18 et de la couverture (carter haut et étroit, pied à trous côté table).
//   [estimé] carter 0,21 × 0,70 × 0,40 m, épaisseurs, places du filtre, du sélecteur et des capteurs.
// Ordre des pièces le long de la broche (éclaté p. 18), de l'arrière vers l'avant : vis 1, chapeau de retenue 2,
// bague de broche 3, bague de blocage 4, bague de serrage 6 (9 vis de pression, rep. 5), bague de poussée 7,
// boulons 8 et rondelles 9, manchon d'étanchéité supérieur 10, joints 11, cage du roulement supérieur 12, roulement
// 13, manchon 14, joint torique 15, clavettes 16, pignon 18 et chaîne 17, [carter], broche 37, joint torique 15,
// couvercle adaptateur 38, manchon 39, roulement 40, joints 41, couvercle adaptateur de mandrin 42 (8 vis CHC 49),
// manchon d'étanchéité inférieur 43, mandrin 44.
// HORS LISTE (dessinés sans repère à la page 18) : le carter soudé et son couvercle de visite à reniflard — MA029
// désigne l'unité entière.
// La liste compte 7 boulons 1/2-13 (rep. 8) pour 8 rondelles Grower (rep. 9) : sept boulons et leurs rondelles sur
// la cage 12, la huitième rondelle au huitième trou.
import { IN, TETE } from '../layout.js';
import { FAIRFIELD } from './P021.js';
import { hull } from '../../dr1500-u/parts/_structure.js';
import { enJaune } from '../peinture.js';

const TAU = 2 * Math.PI;
export const ENTRAXE = 0.325; // broche principale → broche d'entraînement [norme : chaîne 80-2 de 44 pas, 24 et 12 dents]
// Carter : épaisseur (X), demi-largeur (Z), dessus et dessous (Y).
export const CARTER = { e: 0.21, z: TETE.mountZ, y1: 0.2, y0: -0.5 };
// Face d'appui du mandrin sur la tête (x local) : le mandrin P019 (0,336 m) finit à x = 0,556.
export const X_MANDRIN = 0.22;

export default enJaune(P018);
function P018(api, opts = {}) {
  const { S } = api;
  const { at, group, box, cyl, ring, lathe, torus, bolt, extrude, bearing, merged } = S;
  const { e, z: zc, y1, y0 } = CARTER;
  const xf = e / 2, xr = -e / 2;
  const yD = -ENTRAXE;
  const RX = (ro, ri, x0, x1, m, seg = 40) => at(ring(ro, ri, x1 - x0, m, { axis: 'x', seg }), [(x0 + x1) / 2, 0, 0]);
  const pol = (x, r, q, y = 0) => [x, y + r * Math.cos(q), r * Math.sin(q)];
  const P = (ref, obj, ex) => api.part(ref, obj, ex);

  // ---------------------------------------------------------------- carter soudé (hors liste)
  {
    const t = 0.012;
    const g = group();
    for (const x of [xf - t / 2, xr + t / 2]) {
      g.add(at(extrude([[-zc, y0], [zc, y0], [zc, y1 - 0.04], [zc - 0.04, y1], [-zc, y1]], t, 'yellow', { holes: [[0, 0, 0.108], [0, yD, 0.07]] }), [x, 0, 0], [0, -Math.PI / 2, 0]));
    }
    g.add(box(e - 2 * t, t, 2 * zc - 0.04, 'yellow', { pos: [0, y1 - t / 2, -0.02] }));
    g.add(box(e - 2 * t, t, 2 * zc, 'yellow', { pos: [0, y0 + t / 2, 0] }));
    // Côté extérieur (+Z) : fenêtre de visite ; côté table (−Z) : semelle débordante à six trous.
    g.add(at(extrude([[xr + t, y0], [xf - t, y0], [xf - t, y1 - 0.04], [xr + t, y1 - 0.04]], t, 'yellow', { holes: [] }), [0, 0, zc - t / 2]));
    g.add(at(extrude([[-0.17, y0], [0.17, y0], [0.17, y1], [-0.17, y1]], 0.016, 'yellow', {
      holes: [-0.42, -0.15, 0.12].flatMap((y) => [[-0.14, y, 0.011], [0.14, y, 0.011]]),
    }), [0, 0, -zc + 0.008]));
    // Oreille de levage sur le dessus.
    g.add(at(extrude([[-0.045, 0], [0.045, 0], [0.045, 0.03], [0, 0.075], [-0.045, 0.03]], 0.02, 'yellow', { holes: [[0, 0.038, 0.016]] }), [0, y1, -0.05], [0, Math.PI / 2, 0]));
    // Couvercle de visite et reniflard sur la face extérieure.
    g.add(box(0.15, 0.3, 0.006, 'yellow', { pos: [0, -0.16, zc + 0.003] }));
    const vis = [];
    for (const y of [-0.3, -0.21, -0.11, -0.02]) for (const x of [-0.065, 0.065]) vis.push(at(bolt(0.25 * IN, 0.5 * IN, 'zinc', { axis: 'z' }), [x, y, zc + 0.006]));
    g.add(merged(vis, 'zinc'));
    g.add(at(cyl(0.012, 0.03, 'zinc', { axis: 'z', seg: 12 }), [0.03, -0.06, zc + 0.02]));
    // Losange d'avertissement sur la face extérieure (couverture) : fond jaune, bord noir, moitié noire, triangle.
    {
      const d = 0.068, L = (k) => [[0, -k], [k, 0], [0, k], [-k, 0]], n = [0, 0, 0];
      const pose = (o, z) => at(group(o), [0.0, 0.0 - 0.1, zc + 0.0065 + z]);
      void n;
      g.add(pose(extrude(L(d), 0.0008, 'black'), 0), pose(extrude(L(d - 0.007), 0.0008, 'safety'), 0.0005));
      g.add(pose(extrude([[-0.004, -d + 0.02], [-0.004, d - 0.02], [-d + 0.024, 0]], 0.0008, 'black'), 0.001), pose(extrude([[0.006, -0.028], [d - 0.026, 0], [0.006, 0.028]], 0.0008, 'black'), 0.001));
    }
    api.add(g);
  }

  // ---------------------------------------------------------------- broche principale
  // 37 — broche : arbre creux, filetage et cannelures du nez côté mandrin.
  {
    const can = [];
    for (let k = 0; k < 16; k++) { const q = (k / 16) * TAU; can.push(at(box(0.08, 0.006, 0.006, 'steel'), pol(xf + 0.16, 0.0665, q), [q, 0, 0])); }
    P('37', group(
      lathe([[0.03, -0.3], [0.06, -0.3], [0.06, 0.2], [0.066, 0.2], [0.066, 0.32], [0.03, 0.32]], 'steel', { axis: 'x', seg: 40 }),
      merged(can, 'steel'),
    ), [0.55, 0, 0], { labelAt: [0.25, 0.07, 0] });
  }
  // 18 — pignon mené double 80-2 de 24 dents (96-123) ; 16 — clavettes (2) ; 14 — manchon ; 39 — manchon (avant).
  const pignon = (n, R, hole) => group(
    ...[-0.0145, 0.0145].map((dx) => at(S.gear(R - 0.012, R + 0.006, n, 0.017, 'darkSteel', { axis: 'x', hole }), [dx, 0, 0])),
    ring(R * 0.62, hole, 0.06, 'darkSteel', { axis: 'x' }),
  );
  P('18', pignon(24, 0.097, 0.06), [-0.02, 0.32, 0]);
  for (const q of [0, Math.PI]) P('16', at(box(0.055, 0.01, 0.016, 'steel'), pol(0, 0.061, q)), [-0.1, 0.25 * Math.cos(q), 0]);
  P('14', RX(0.08, 0.06, -0.047, -0.03, 'steel'), [-0.17, 0, 0]);
  P('39', RX(0.08, 0.06, 0.03, 0.115, 'steel'), [0.72, 0, 0]);
  // 17 — chaîne double 80-2 autour des deux pignons.
  {
    const pts = [];
    for (let k = 0; k < 48; k++) { const q = (k / 48) * TAU; pts.push([0.097 * Math.cos(q), 0.097 * Math.sin(q)], [0.049 * Math.cos(q), yD + 0.049 * Math.sin(q)]); }
    const env = hull(pts).map(([z, y]) => [0, y, z]);
    P('17', group(...[-0.0145, 0.0145].map((dx) => at(S.tube(env, 0.008, 'darkSteel', { closed: true, seg: 140, tension: 0 }), [dx, 0, 0]))), [-0.02, 0.2, 0.45]);
  }

  // --- Arrière (dessus de la tête) : roulement à rotule, cage, joints, bagues de serrage, chapeau.
  P('13', at(bearing(0.09, 0.06, 0.046, 'steel', { axis: 'x' }), [xr + 0.035, 0, 0]), [-0.25, 0, 0]);
  P('15', at(torus(0.062, 0.0018, 'rubber', { axis: 'x' }), [-0.049, 0, 0]), [-0.2, 0, 0]);
  P('15', at(torus(0.062, 0.0018, 'rubber', { axis: 'x' }), [0.028, 0, 0]), [0.62, 0, 0]);
  P('12', group(
    RX(0.135, 0.092, xr - 0.022, xr, 'grey', 48),
    RX(0.105, 0.09, xr, xr + 0.06, 'grey', 48),
    RX(0.1, 0.08, xr - 0.05, xr - 0.022, 'grey', 48),
  ), [-0.4, 0, 0]);
  P('11', RX(0.08, 0.07, xr - 0.045, xr - 0.032, 'rubber'), [-0.47, 0, 0]);
  P('11', RX(0.08, 0.07, xr - 0.016, xr - 0.003, 'rubber'), [-0.33, 0, 0]);
  for (let k = 0; k < 8; k++) {
    const q = (k / 8) * TAU + TAU / 16;
    if (k < 7) P('8', at(bolt(0.5 * IN, 1.25 * IN, 'zinc', { axis: '-x' }), pol(xr - 0.022 - 0.003, 0.119, q)), [-0.62, 0, 0]);
    P('9', at(ring(0.011, 0.0068, 0.003, 'zinc', { axis: 'x', seg: 16 }), pol(xr - 0.0235, 0.119, q)), [-0.56, 0, 0]);
  }
  P('10', RX(0.07, 0.06, xr - 0.062, xr + 0.005, 'chrome'), [-0.52, 0, 0]);
  P('7', RX(0.085, 0.061, xr - 0.085, xr - 0.064, 'steel'), [-0.7, 0, 0]);
  P('6', RX(0.1, 0.061, xr - 0.122, xr - 0.087, 'blackOxide'), [-0.78, 0, 0]);
  for (let k = 0; k < 9; k++) {
    const q = (k / 9) * TAU;
    P('5', at(cyl(0.3125 * IN, 0.5 * IN, 'blackOxide', { axis: 'x', seg: 6 }), pol(xr - 0.122 + 0.004, 0.081, q)), [-0.86, 0, 0]);
  }
  P('4', RX(0.09, 0.061, xr - 0.145, xr - 0.124, 'blackOxide'), [-0.94, 0, 0]);
  P('3', lathe([[0.034, xr - 0.2], [0.059, xr - 0.2], [0.059, xr - 0.196], [0.068, xr - 0.196], [0.068, xr - 0.188], [0.059, xr - 0.188], [0.059, xr - 0.13], [0.034, xr - 0.13]].map(([r, x]) => [r, x]), 'brass', { axis: 'x', seg: 32 }), [-1.02, 0, 0]);
  P('2', RX(0.1, 0.036, xr - 0.222, xr - 0.2, 'grey'), [-1.1, 0, 0]);
  for (let k = 0; k < 6; k++) {
    const q = (k / 6) * TAU + TAU / 12;
    P('1', at(bolt(0.3125 * IN, 1.5 * IN, 'blackOxide', { axis: '-x', head: 'socket' }), pol(xr - 0.222, 0.084, q)), [-1.2, 0, 0]);
  }

  // --- Avant (côté mandrin) : couvercle adaptateur, roulement à contact oblique, joints, couvercle de mandrin.
  P('38', group(
    RX(0.165, 0.102, xf, xf + 0.025, 'grey', 56),
    RX(0.125, 0.1, xf + 0.025, xf + 0.09, 'grey', 56),
  ), [0.66, 0, 0]);
  P('40', at(bearing(0.1, 0.055, 0.0698, 'steel', { axis: 'x' }), [xf + 0.052, 0, 0]), [0.8, 0, 0]);
  P('41', RX(0.09, 0.066, xf + 0.09, xf + 0.1, 'rubber'), [0.87, 0, 0]);
  P('42', group(
    RX(0.165, 0.092, xf + 0.09, xf + 0.108, 'grey', 56),
    RX(0.12, 0.092, xf + 0.108, xf + 0.113, 'grey', 56),
  ), [0.94, 0, 0]);
  for (let k = 0; k < 8; k++) {
    const q = (k / 8) * TAU + TAU / 16;
    P('49', at(bolt(0.5 * IN, 3 * IN, 'blackOxide', { axis: 'x', head: 'socket' }), pol(xf + 0.108, 0.146, q)), [1.04, 0, 0]);
  }
  P('41', RX(0.09, 0.066, xf + 0.1, xf + 0.11, 'rubber'), [1.1, 0, 0]);
  P('43', RX(0.066, 0.0605, xf + 0.06, xf + 0.114, 'chrome'), [1.16, 0, 0]);
  // 44 — mandrin Boyles 12HH (P019) vissé sur le nez de la broche.
  P('44', at(group(api.sub('P019', opts)), [X_MANDRIN, 0, 0]), [1.3, 0, 0]);

  // ---------------------------------------------------------------- ligne d'entraînement (y = −ENTRAXE)
  const EX = (k) => [k, -0.32, 0];
  // 26 — broche d'entraînement (96-124) à pignon double de 12 dents ; 25 — roulement 6016 ; 27 — roulement 6213.
  P('26', at(group(
    lathe([[0.022, xr - 0.02], [0.04, xr - 0.02], [0.04, xr + 0.035], [0.034, xr + 0.035], [0.034, xf - 0.035], [0.0325, xf - 0.035], [0.0325, xf - 0.005], [0.012, xf - 0.005], [0.012, xf - 0.04], [0.022, xf - 0.04]], 'steel', { axis: 'x', seg: 32 }),
    pignon(12, 0.049, 0.034),
  ), [0, yD, 0]), EX(-0.28));
  P('25', at(bearing(0.0625, 0.04, 0.022, 'steel', { axis: 'x' }), [xr + 0.024, yD, 0]), EX(-0.4));
  P('27', at(bearing(0.06, 0.0325, 0.023, 'steel', { axis: 'x' }), [xf - 0.02, yD, 0]), EX(0.35));
  // 24 — couvercle de transmission (bride SAE D pour la Fairfield) ; 23 — vis CHC 1/2-13 × 1 (7).
  const tc = 0.025;
  P('24', at(group(
    RX(0.14, 0.0765, xr - tc, xr, 'grey', 56),
    RX(0.09, 0.0625, xr, xr + 0.03, 'grey', 40),
  ), [0, yD, 0]), EX(-0.52));
  for (let k = 0; k < 7; k++) {
    const q = (k / 7) * TAU + 0.2;
    P('23', at(bolt(0.5 * IN, 1 * IN, 'blackOxide', { axis: '-x', head: 'socket' }), pol(xr - tc + 0.008, 0.098, q, yD)), EX(-0.62));
  }
  // 22 — transmission Fairfield à deux vitesses (P021) ; 21 — boulons 3/4-10 (4) de sa bride SAE D.
  const xT = xr - tc; // face d'appui de la transmission
  P('22', at(group(api.sub('P021', opts)), [xT, yD, 0]), EX(-0.86));
  for (const d of [45, 135, 225, 315]) {
    P('21', at(bolt(0.75 * IN, 1.5 * IN, 'zinc', { axis: '-x' }), pol(xT - 0.5 * IN, FAIRFIELD.bc, (d * Math.PI) / 180, yD)), EX(-0.7));
  }
  // 50 — adaptateur du moteur hydraulique (UMW-002-001) sur l'entrée SAE C ; 19 — boulons 3/4-10 × 1 3/4 (2).
  const xA = xT - FAIRFIELD.len, tA = 0.03;
  const losange = [[0.115, 0], [0.06, 0.07], [-0.06, 0.07], [-0.115, 0], [-0.06, -0.07], [0.06, -0.07]];
  P('50', at(group(
    at(extrude(losange, tA, 'grey', { holes: [[0, 0, 0.05], [0.0905, 0, 0.0105], [-0.0905, 0, 0.0105]] }), [0, 0, 0], [0, Math.PI / 2, 0]),
  ), [xA - tA / 2, yD, 0]), EX(-1.32));
  // 20 — moteur hydraulique Rexroth à axe brisé (HF-052) : bride, carter, culasse inclinée et bloc des orifices.
  const xM = xA - tA;
  P('20', at(group(
    at(extrude(losange, 0.02, 'black', { holes: [[0.0905, 0, 0.0105], [-0.0905, 0, 0.0105]] }), [-0.01, 0, 0], [0, Math.PI / 2, 0]),
    at(cyl(0.02, 0.05, 'steel', { axis: 'x', seg: 20 }), [0.025, 0, 0]),
    at(cyl(0.075, 0.11, 'black', { axis: 'x', seg: 32 }), [-0.075, 0, 0]),
    at(group(
      at(cyl(0.078, 0.17, 'black', { axis: 'x', seg: 32, r2: 0.07 }), [-0.085, 0, 0]),
      box(0.07, 0.15, 0.13, 'black', { pos: [-0.2, 0, 0], r: 0.008 }),
      at(cyl(0.02, 0.012, 'steel', { seg: 16 }), [-0.2, 0.08, -0.035]),
      at(cyl(0.02, 0.012, 'steel', { seg: 16 }), [-0.2, 0.08, 0.035]),
      at(cyl(0.022, 0.04, 'black', { axis: 'z', seg: 14 }), [-0.12, 0, 0.085]),
    ), [-0.12, 0, 0], [0, 0, -0.42]),
  ), [xM, yD, 0]), EX(-1.55));
  for (const s of [-1, 1]) P('19', at(bolt(0.75 * IN, 1.75 * IN, 'zinc', { axis: '-x' }), [xM - 0.02, yD, s * 0.0905]), EX(-1.9));

  // 28 — couvercle de pompe ; 29 et 30 — rondelles Grower et boulons 3/8-16 × 1 1/4 (8) ; 31 — pompe de
  // lubrification MGG2 ; 32 et 33 — rondelles et boulons 5/16-18 × 3/4 (4).
  P('28', at(group(
    RX(0.085, 0.02, xf, xf + 0.02, 'grey', 40),
    RX(0.058, 0.0325, xf - 0.012, xf, 'grey', 32),
  ), [0, yD, 0]), EX(0.5));
  for (let k = 0; k < 8; k++) {
    const q = (k / 8) * TAU + TAU / 16;
    P('29', at(ring(0.0085, 0.005, 0.0024, 'zinc', { axis: 'x', seg: 14 }), pol(xf + 0.0212, 0.071, q, yD)), EX(0.58));
    P('30', at(bolt(0.375 * IN, 1.25 * IN, 'zinc', { axis: 'x' }), pol(xf + 0.0224, 0.071, q, yD)), EX(0.66));
  }
  const xP = xf + 0.02;
  P('31', at(group(
    box(0.012, 0.085, 0.085, 'castAlu', { pos: [0.006, 0, 0] }),
    box(0.06, 0.07, 0.075, 'castAlu', { pos: [0.042, 0, 0], r: 0.006 }),
    box(0.014, 0.085, 0.085, 'castAlu', { pos: [0.079, 0, 0] }),
    at(cyl(0.011, 0.012, 'steel', { axis: 'z', seg: 12 }), [0.042, 0, 0.043]),
    at(cyl(0.011, 0.012, 'steel', { axis: 'z', seg: 12 }), [0.042, 0, -0.043]),
  ), [xP, yD, 0]), EX(0.78));
  for (const [sy, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    P('32', at(ring(0.007, 0.0042, 0.002, 'zinc', { axis: 'x', seg: 12 }), [xP + 0.087, yD + sy * 0.033, sz * 0.033]), EX(0.9));
    P('33', at(bolt(0.3125 * IN, 0.75 * IN, 'zinc', { axis: 'x' }), [xP + 0.088, yD + sy * 0.033, sz * 0.033]), EX(0.98));
  }

  // ---------------------------------------------------------------- lubrification et capteurs
  // 34 — filtre 20 µm (HF-075) sur la face extérieure du carter, 35 — son élément ; 36 — sélecteur manuel 3 voies.
  const fx = -0.03, fy = -0.36, fz = zc + 0.05;
  P('34', at(S.filterCanister(0.032, 0.17, 'black', { head: 'darkSteel' }), [fx, fy, fz]), [0, -0.1, 0.3]);
  P('35', at(group(
    cyl(0.022, 0.11, 'cream', { seg: 20 }),
    at(cyl(0.024, 0.006, 'steel', { seg: 20 }), [0, 0.055, 0]),
    at(cyl(0.024, 0.006, 'steel', { seg: 20 }), [0, -0.055, 0]),
  ), [fx, fy - 0.1, fz]), [0, -0.38, 0.3]);
  P('36', at(S.ballValve(0.5 * IN, 'steel', { axis: 'x' }), [0.045, -0.26, zc + 0.04]), [0.15, 0, 0.3]);
  // 47 — support du capteur de rotation (MA018-A) sur le couvercle de transmission ; 46 — capteur de rotation
  // (EF-053, détecteur M12) pointé sur la broche d'entraînement ; 45 — support n° 2 (MNA059) : équerre sur la
  // transmission, qui protège le capteur et tient son câble.
  const xs = xr - 0.012;
  P('47', at(group(
    box(0.006, 0.06, 0.05, 'zinc', { pos: [0, 0.03, 0] }),
    box(0.03, 0.006, 0.05, 'zinc', { pos: [-0.012, 0.06, 0] }),
  ), [xr - tc - 0.003, yD + 0.125, -0.06]), [-0.45, 0.2, -0.1]);
  P('46', at(group(
    cyl(0.006, 0.055, 'steel', { seg: 16 }),
    at(S.nut(0.017, 0.005, 'zinc'), [0, 0.012, 0]),
    at(S.nut(0.017, 0.005, 'zinc'), [0, -0.006, 0]),
    at(cyl(0.0035, 0.03, 'black', { seg: 10 }), [0, 0.04, 0]),
  ), [xs - 0.028, yD + 0.19, -0.06]), [-0.45, 0.32, -0.1]);
  P('45', at(group(
    box(0.11, 0.005, 0.07, 'zinc', { pos: [0, 0, 0] }),
    box(0.005, 0.05, 0.07, 'zinc', { pos: [-0.0525, -0.025, 0] }),
    box(0.005, 0.07, 0.07, 'zinc', { pos: [0.0525, 0.035, 0] }),
  ), [xT - 0.075, yD + FAIRFIELD.rBride + 0.06, -0.06]), [-0.7, 0.42, -0.1]);

  return { view: { dir: [0.9, 0.55, 1] } };
}
