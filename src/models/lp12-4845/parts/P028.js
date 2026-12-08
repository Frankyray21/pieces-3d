// P028 — Porteur BTI LP12 (Total Equipment Services), liste principale 2011076 (page 3 du manuel).
// Repère du porteur (dim.js) : origine au sol sous l'axe d'articulation, x vers l'avant (cassette de forage),
// z vers la droite. Le cadre avant 628-2450 (ligne 16) est le sous-assemblage P003, coté d'après son dessin.
// Le reste est placé d'après les dessins du manuel 2011076 (pages 4 à 203) et les photos de la MRI 4845 :
// cadre motorisé à l'arrière de l'articulation, moteur CAT C4.4 sous capot au-dessus de l'essieu oscillant,
// garde-boue « LP12 », cabine ROPS/FOPS ouverte au bout arrière, cales de roue au pare-chocs arrière.
import { ROUE, RAIL, ESSIEU_AV, ESSIEU_AR, PIONS, inch } from '../dim.js';
import { verinAB, bent, ventilateur, perforee, rrect, roue } from '../outils.js';

export default function P028(api) {
  const { S } = api;
  const { at, group, box, cyl, ring, merged, rod, extrude, tube } = S;
  const I = inch;
  const R = ROUE.r, Zr = ROUE.voie;
  // Cadre motorisé : longerons arrière (y 0,74 à 1,00 m, z ±0,43 m), bout arrière à -4,25 m.
  const RY0 = 0.74, RY1 = 1.0, RZ = 0.43, XB = -4.25;
  const CAB = { x0: -4.05, x1: -2.85, z: 0.63, sol: 1.02, toit: 2.5 };
  const CAP = { x0: -2.78, x1: -0.78, z: 0.56, haut: 1.57 };

  // ---------------------------------------------------------------- 1 — cadre motorisé (628-2438)
  {
    const g = group();
    // Longerons en tôle (plan moyen z = ±RZ), relevés au-dessus de l'essieu oscillant.
    for (const s of [-1, 1]) {
      const pts = [[-0.62, RY1], [XB + 0.05, RY1], [XB + 0.05, RY0], [-1.25, RY0], [-0.95, RY0 - 0.14], [-0.62, RY0 - 0.14]];
      g.add(at(extrude(pts, I(0.75), 'red', { holes: [[-1.88, 0.87, 0.05], [-3.2, 0.87, 0.06]] }), [0, 0, s * RZ]));
    }
    // Bossages des axes d'articulation (haut et bas), entre les oreilles de l'embase du cadre avant.
    for (const [y0, y1] of [[RAIL + I(2.8), RAIL + I(5.9)], [RAIL - I(16.3), RAIL - I(12.6)]]) {
      g.add(at(cyl(I(3.4), y1 - y0, 'red', { axis: 'y' }), [0, (y0 + y1) / 2, 0]));
      g.add(box(0.5, y1 - y0, 0.42, 'red', { pos: [-0.36, (y0 + y1) / 2, 0] }));
    }
    g.add(box(I(1), RAIL + I(5.9) - (RAIL - I(16.3)), 0.6, 'red', { pos: [-0.62, RAIL - I(5.2), 0] }));
    // Traverses, plancher du compartiment moteur, pare-chocs arrière avec anneau de remorquage.
    for (const x of [-1.25, -2.55, -2.95]) g.add(box(0.12, 0.2, 2 * RZ, 'red', { pos: [x, RY0 + 0.1, 0] }));
    g.add(box(0.14, 0.34, 1.36, 'red', { r: 0.01, pos: [XB + 0.07, RY0 + 0.1, 0] }));
    g.add(at(ring(0.075, 0.042, 0.05, 'red', { axis: 'y' }), [XB - 0.06, RY0 + 0.02, 0]));
    g.add(box(0.12, 0.05, 0.1, 'red', { pos: [XB - 0.01, RY0 + 0.02, 0] }));
    // Plate-forme de la cabine (tôle à pastilles) et marche d'accès gauche.
    g.add(box(CAB.x1 - CAB.x0 + 0.2, 0.012, 2 * CAB.z + 0.1, 'darkSteel', { pos: [(CAB.x0 + CAB.x1) / 2 - 0.05, RY1 + 0.006, 0] }));
    g.add(box(0.36, 0.25, 0.012, 'red', { pos: [CAB.x1 - 0.35, RY1 - 0.2, -(CAB.z + 0.12)] }));
    g.add(box(0.36, 0.012, 0.2, 'darkSteel', { pos: [CAB.x1 - 0.35, RY1 - 0.3, -(CAB.z + 0.02)] }));
    api.part('1', g, [-0.4, 0, 0]);
  }

  // ---------------------------------------------------------------- 16 — cadre avant 628-2450 (P003)
  api.part('16', at(api.sub('P003'), [0, RAIL, 0]), [0.5, 0, 0]);

  // ---------------------------------------------------------------- 12 — roues (×4) et 14 / 13 — moteurs de roue
  for (const x of [ESSIEU_AV, ESSIEU_AR]) for (const s of [-1, 1]) {
    api.part('12', at(roue(api, { cote: s }), [x, R, s * Zr]), [0, 0, s * 0.45]);
  }
  // 14 — installation des roues avant : moteurs hydrauliques 1012933 (×2) boulonnés aux patins du cadre avant.
  {
    const g = group();
    for (const s of [-1, 1]) g.add(moteurRoue(api, [ESSIEU_AV, R, s * I(25.6)], s));
    api.part('14', g, [0, -0.15, 0]);
  }
  // 13 — essieu oscillant 628-2446 : caisson pivotant sur deux axes (avant et arrière), moteurs de roue 1012934.
  {
    const g = group();
    g.add(box(0.36, 0.34, 2 * 0.56, 'red', { r: 0.02, pos: [ESSIEU_AR, R, 0] }));
    g.add(box(0.5, 0.12, 0.5, 'red', { pos: [ESSIEU_AR, R + 0.2, 0] }));
    for (const s of [-1, 1]) {
      g.add(at(cyl(0.075, 0.16, 'red', { axis: 'x' }), [ESSIEU_AR + s * 0.3, R + 0.2, 0]));
      g.add(at(cyl(0.04, 0.22, 'steel', { axis: 'x' }), [ESSIEU_AR + s * 0.33, R + 0.2, 0]));
      g.add(moteurRoue(api, [ESSIEU_AR, R, s * 0.56], s));
      g.add(box(0.2, 0.006, 0.3, 'red', { pos: [ESSIEU_AR, R + 0.172, s * 0.3] }));
    }
    api.part('13', g, [0, -0.3, 0]);
  }

  // ---------------------------------------------------------------- 2 — moteur CAT C4.4 sous capot (628-2439, capots 628-2646)
  {
    const g = group();
    // Bloc moteur jaune (CAT), culasse, carter d'huile, volant et radiateur avec ventilateur.
    const xm = (CAP.x0 + CAP.x1) / 2;
    g.add(box(0.72, 0.42, 0.46, 'yellow', { r: 0.02, pos: [xm, RY1 + 0.27, 0] }));
    g.add(box(0.66, 0.12, 0.36, 'yellow', { r: 0.02, pos: [xm, RY1 + 0.54, 0] }));
    g.add(box(0.6, 0.14, 0.34, 'black', { pos: [xm, RY1 + 0.02, 0] }));
    g.add(at(cyl(0.21, 0.12, 'yellow', { axis: 'x' }), [xm + 0.42, RY1 + 0.26, 0]));
    g.add(box(0.08, 0.5, 0.62, 'black', { pos: [CAP.x0 + 0.18, RY1 + 0.3, 0] }));
    g.add(at(ventilateur(api, 0.46), [CAP.x0 + 0.28, RY1 + 0.3, 0], [0, Math.PI / 2, 0]));
    // Capot moteur rouge (628-2647), capots de transmission RH / LH, garde-boue soudés RH / LH « LP12 ».
    const cap = bent(api, [[-CAP.z, RY1 + 0.05], [-CAP.z, CAP.haut - 0.08], [-CAP.z + 0.08, CAP.haut], [CAP.z - 0.08, CAP.haut], [CAP.z, CAP.haut - 0.08], [CAP.z, RY1 + 0.05]], 0.005, CAP.x1 - CAP.x0, 'red');
    g.add(at(cap, [(CAP.x0 + CAP.x1) / 2, 0, 0], [0, Math.PI / 2, 0]));
    // Grilles d'aération des flancs du capot et trappe d'accès du dessus.
    for (const s of [-1, 1]) {
      g.add(at(perforee(api, rrect(0, 0, 0.7, 0.28, 0.02), [0.02, 0.02, 0.68, 0.26], 0.03, 0.016, 0.004, 'black'), [CAP.x0 + 0.25, RY1 + 0.15, s * (CAP.z + 0.004)]));
    }
    g.add(box(0.7, 0.01, 0.6, 'red', { pos: [xm + 0.25, CAP.haut + 0.005, 0] }));
    g.add(at(cyl(0.012, 0.6, 'black', { axis: 'z' }), [xm - 0.12, CAP.haut + 0.015, 0]));
    // Garde-boue arrière : tôle cintrée au-dessus des roues, tablier vertical côté capot.
    for (const s of [-1, 1]) {
      const pts = [];
      for (let k = 0; k <= 14; k++) { const q = Math.PI * 0.08 + (k / 14) * Math.PI * 0.84; pts.push([ESSIEU_AR + Math.cos(q) * (R + 0.08), R + Math.sin(q) * (R + 0.08)]); }
      const arc = bent(api, pts.map(([x, y]) => [x, y]), 0.006, 0.36, 'red');
      g.add(at(arc, [0, 0, s * (Zr - 0.02)]));
      g.add(at(extrude([[ESSIEU_AR - 0.72, RY1], [ESSIEU_AR + 0.72, RY1], [ESSIEU_AR + 0.66, R + 0.62], [ESSIEU_AR - 0.66, R + 0.62]], 0.006, 'red'), [0, 0, s * (CAP.z + 0.01)]));
      // « LP12 » découpé dans le garde-boue gauche (photo) : lettres en relief sombre.
      if (s < 0) g.add(at(lettres(api, 'LP12', 0.11), [ESSIEU_AR + 0.16, RY1 + 0.04, -(CAP.z + 0.017)], [0, Math.PI, 0]));
    }
    api.part('2', g, [0, 0.6, 0]);
  }

  // ---------------------------------------------------------------- 3 — cabine ROPS/FOPS OPS-011-001 (628-0597)
  {
    const g = group();
    const { x0, x1, z, sol, toit } = CAB;
    const poteaux = [[x0 + 0.05, -z + 0.05], [x0 + 0.05, z - 0.05], [x1 - 0.05, -z + 0.05], [x1 - 0.05, z - 0.05]];
    for (const [x, zz] of poteaux) g.add(box(0.1, toit - sol, 0.1, 'red', { pos: [x, (sol + toit) / 2, zz] }));
    // Toit FOPS (tôle pliée) et cadre du toit.
    g.add(box(x1 - x0 + 0.08, 0.04, 2 * z + 0.08, 'red', { r: 0.01, pos: [(x0 + x1) / 2, toit + 0.02, 0] }));
    for (const s of [-1, 1]) g.add(box(x1 - x0, 0.08, 0.06, 'red', { pos: [(x0 + x1) / 2, toit - 0.04, s * (z - 0.03)] }));
    // Treillis rouge à l'arrière (photo) et sur le haut des flancs.
    const treillis = (w, h) => perforee(api, rrect(0, 0, w, h, 0.01), [0.015, 0.015, w - 0.015, h - 0.015], 0.05, 0.036, 0.004, 'red');
    g.add(at(treillis(2 * z - 0.1, toit - sol - 0.52), [x0 + 0.05, sol + 0.42, z - 0.05], [0, Math.PI / 2, 0]));
    for (const s of [-1, 1]) g.add(at(treillis(x1 - x0 - 0.1, 0.62), [x0 + 0.05, toit - 0.72, s * (z - 0.02)], s > 0 ? null : [0, 0, 0]));
    // Garde-corps bas, console de commande (626-5180) avec écran, plancher.
    for (const s of [-1, 1]) g.add(box(x1 - x0 - 0.1, 0.05, 0.05, 'red', { pos: [(x0 + x1) / 2, sol + 0.55, s * (z - 0.05)] }));
    const console = group(
      box(0.36, 0.62, 0.5, 'red', { r: 0.01, pos: [0, 0.31, 0] }),
      at(box(0.3, 0.02, 0.44, 'black'), [0.02, 0.63, 0], [0, 0, -0.35]),
      at(box(0.006, 0.12, 0.16, 'glass'), [0.08, 0.72, 0.1], [0, 0, -0.35]),
      at(box(0.02, 0.15, 0.2, 'black', { r: 0.01 }), [0.07, 0.72, 0.1], [0, 0, -0.35]),
    );
    g.add(at(console, [x1 - 0.32, sol, 0.12]));
    // Boîtier des phares arrière (626-5186) sous le toit.
    g.add(box(0.12, 0.1, 0.6, 'red', { pos: [x0 + 0.02, toit - 0.12, 0] }));
    api.part('3', g, [-0.3, 0.6, 0]);
  }

  // ---------------------------------------------------------------- 4 / 5 — sièges
  api.part('4', at(siege(api, 1), [-3.5, CAB.sol, -0.16]), [0, 0.5, -0.2]);
  api.part('5', at(siege(api, 0.82), [-3.6, CAB.sol, 0.38]), [0, 0.5, 0.2]);

  // ---------------------------------------------------------------- 6 — groupe électrique
  {
    const g = group();
    // Phares à DEL du support double (626-9423) à l'avant et phares arrière dans le boîtier de cabine.
    for (const s of [-1, 1]) {
      g.add(at(phare(api), [I(166.2), RAIL + I(4.2), s * I(7)], [0, 0, 0]));
      g.add(at(phare(api), [CAB.x0 - 0.04, CAB.toit - 0.12, s * 0.2], [0, Math.PI, 0]));
    }
    // Gyrophare ambre sur le toit (photo), interrupteur de batterie, faisceaux le long des longerons.
    g.add(at(cyl(0.05, 0.05, 'black', { axis: 'y' }), [CAB.x1 - 0.12, CAB.toit + 0.065, -CAB.z + 0.12]));
    g.add(at(cyl(0.045, 0.1, 'lampAmber', { axis: 'y' }), [CAB.x1 - 0.12, CAB.toit + 0.14, -CAB.z + 0.12]));
    g.add(box(0.1, 0.14, 0.06, 'black', { pos: [-1.05, RY1 + 0.15, 0.95] }));
    g.add(at(cyl(0.022, 0.05, 'red', { axis: 'z' }), [-1.05, RY1 + 0.16, 0.99]));
    g.add(S.cable([[-3.0, RY1 + 0.02, RZ + 0.03], [-1.2, RY1 + 0.02, RZ + 0.03], [-0.5, RAIL - 0.05, 0.25], [0.6, RAIL - 0.08, I(17.5)], [4.1, RAIL - 0.08, I(17.5)]], 0.009, 'black'));
    api.part('6', g, [0, 0.3, 0.3]);
  }

  // ---------------------------------------------------------------- 7 — groupe hydraulique
  {
    const g = group();
    // Pompe d'avancement à cylindrée variable (1013338) bridée au carter du volant, filtre de pression 70 GPM.
    g.add(at(cyl(0.11, 0.26, 'black', { axis: 'x' }), [CAP.x1 - 0.12, RY1 + 0.25, 0]));
    g.add(box(0.12, 0.16, 0.18, 'black', { pos: [CAP.x1 + 0.02, RY1 + 0.25, 0] }));
    g.add(at(S.filterCanister(0.06, 0.3, 'black'), [-1.1, RY1 + 0.05, 0.3]));
    // Distributeur directionnel (1007088, PVG) dans la console de cabine.
    g.add(at(S.valveBank(3, { sw: 0.04, h: 0.12, d: 0.1 }), [CAB.x1 - 0.32, CAB.sol + 0.7, 0.12], [0, Math.PI / 2, 0]));
    // Boyaux : pompe → moteurs de roue avant par l'articulation, boucle vers l'essieu oscillant.
    for (const s of [-1, 1]) {
      g.add(S.hose([[CAP.x1 + 0.05, RY1 + 0.2, s * 0.08], [-0.55, RY1 - 0.05, s * 0.15], [-0.15, RAIL - I(5), s * 0.2], [0.3, RAIL - I(8), s * I(15)],
        [1.5, RAIL - I(8), s * I(16.5)], [2.3, RAIL - I(10), s * I(17)], [ESSIEU_AV, R + 0.12, s * I(24)]], 0.014));
      g.add(S.hose([[CAP.x1 - 0.1, RY1 + 0.2, s * 0.1], [ESSIEU_AR + 0.3, RY1 - 0.05, s * 0.2], [ESSIEU_AR, R + 0.15, s * 0.5]], 0.014));
    }
    api.part('7', g, [0, 0.2, 0]);
  }

  // ---------------------------------------------------------------- 8 — extinction d'incendie 6 buses (Ansul)
  {
    const g = group();
    const xa = CAB.x1 + 0.1, za = 0.72;
    g.add(at(cyl(0.085, 0.5, 'red', { axis: 'y' }), [xa, RY1 + 0.32, za]));
    g.add(at(cyl(0.05, 0.08, 'steel', { axis: 'y' }), [xa, RY1 + 0.61, za]));
    for (const y of [RY1 + 0.15, RY1 + 0.48]) g.add(at(ring(0.09, 0.083, 0.025, 'black', { axis: 'y' }), [xa, y, za]));
    // Actionneur manuel en cabine et réseau de tubes vers les 6 buses du compartiment moteur.
    g.add(at(cyl(0.03, 0.08, 'red', { axis: 'z' }), [CAB.x1 - 0.06, CAB.sol + 1.0, CAB.z - 0.08]));
    const buses = [[-2.6, 1.5, 0.3], [-2.2, 1.5, -0.3], [-1.8, 1.5, 0.3], [-1.4, 1.5, -0.3], [-1.0, 1.5, 0.2], [-0.95, 1.2, -0.35]];
    g.add(tube([[xa, RY1 + 0.62, za], [xa, CAP.haut - 0.03, 0.45], [-0.95, CAP.haut - 0.03, 0.45]], 0.007, 'steel'));
    for (const [x, y, zz] of buses) {
      g.add(tube([[x, CAP.haut - 0.03, 0.45], [x, y, zz]], 0.005, 'steel'));
      g.add(at(cyl(0.012, 0.03, 'brass', { axis: 'y' }), [x, y - 0.015, zz]));
    }
    api.part('8', g, [0, 0.4, 0.3]);
  }

  // ---------------------------------------------------------------- 9 — réservoir hydraulique (628-3847 / 628-3848)
  {
    const g = group();
    g.add(box(0.58, 0.46, 0.56, 'red', { r: 0.015, pos: [-1.06, RY1 - 0.2, 0] }));
    g.add(at(cyl(0.05, 0.06, 'black', { axis: 'y' }), [-0.85, RY1 + 0.06, 0.14]));
    g.add(at(S.filterCanister(0.055, 0.22, 'black'), [-1.1, RY1 + 0.13, -0.14], [Math.PI, 0, 0]));
    g.add(box(0.003, 0.18, 0.04, 'glass', { pos: [-0.69, RY1 - 0.2, 0.12] }));
    api.part('9', g, [0, -0.4, 0]);
  }

  // ---------------------------------------------------------------- 10 — graissage automatique (CGS-001-LP12)
  {
    const g = group();
    g.add(box(0.2, 0.16, 0.16, 'black', { r: 0.01, pos: [-3.05, RY1 + 0.1, -RZ - 0.12] }));
    g.add(at(cyl(0.08, 0.2, 'plastic', { axis: 'y' }), [-3.05, RY1 + 0.28, -RZ - 0.12]));
    g.add(box(0.14, 0.04, 0.05, 'brass', { pos: [-1.5, RY1 - 0.05, -RZ - 0.04] }));
    g.add(tube([[-3.05, RY1 + 0.04, -RZ - 0.05], [-1.5, RY1 - 0.04, -RZ - 0.05], [-0.4, RAIL - 0.02, -0.2], [0, RAIL + I(4), -0.08]], 0.004, 'black'));
    api.part('10', g, [0, 0.2, -0.3]);
  }

  // ---------------------------------------------------------------- 11 — extincteur 20 lb ABC (625-9464)
  {
    const g = group();
    const p = [CAB.x1 - 0.05, CAB.sol + 0.42, CAB.z + 0.12];
    g.add(at(cyl(0.085, 0.5, 'red', { axis: 'y' }), p));
    g.add(at(cyl(0.03, 0.08, 'black', { axis: 'y' }), [p[0], p[1] + 0.29, p[2]]));
    g.add(box(0.12, 0.02, 0.04, 'black', { pos: [p[0], p[1] + 0.34, p[2]] }));
    g.add(at(S.hose([[p[0], p[1] + 0.3, p[2] + 0.04], [p[0] + 0.05, p[1] + 0.2, p[2] + 0.1], [p[0] + 0.04, p[1] - 0.15, p[2] + 0.09]], 0.008), [0, 0, 0]));
    for (const dy of [-0.15, 0.15]) g.add(at(ring(0.09, 0.085, 0.03, 'black', { axis: 'y' }), [p[0], p[1] + dy, p[2]]));
    api.part('11', g, [0, 0, 0.4]);
  }

  // ---------------------------------------------------------------- 15 — autocollants (628-2448)
  {
    const g = group();
    // Bandes ambre/argent (1013268) sur les flancs, avertissements d'articulation (500-1188 ×4), logos BTI.
    for (const s of [-1, 1]) {
      g.add(box(2.6, 0.05, 0.002, 'bandeReflet', { pos: [-2.4, RY1 - 0.08, s * (RZ + 0.012)] }));
      for (const x of [-0.42, I(12)]) g.add(box(0.12, 0.08, 0.002, 'safety', { pos: [x, x < 0 ? RY1 - 0.06 : RAIL - I(6), s * (x < 0 ? RZ + 0.012 : I(19.25))] }));
      g.add(box(0.2, 0.06, 0.002, 'white', { pos: [-1.8, CAP.haut - 0.12, s * (CAP.z + 0.006)] }));
    }
    api.part('15', g, [0, 0, 0.5]);
  }

  // ---------------------------------------------------------------- 17 — vérins de direction (815-0217 ×2)
  {
    const g = group();
    for (const s of [-1, 1]) {
      const A = [-0.64, RAIL - 0.06, s * 0.3], B = [0.07, RAIL - 0.06, s * 0.34];
      g.add(verinAB(api, A, B, I(3.5), { rodR: I(1), ext: 0.4, mat: 'black' }));
      g.add(box(0.1, 0.03, 0.1, 'red', { pos: [A[0], A[1] - 0.05, A[2]] }));
      g.add(box(0.1, 0.03, 0.1, 'red', { pos: [A[0], A[1] + 0.05, A[2]] }));
      g.add(box(0.12, 0.03, 0.1, 'red', { pos: [B[0] + 0.03, B[1] - 0.05, B[2]] }));
      g.add(box(0.12, 0.03, 0.1, 'red', { pos: [B[0] + 0.03, B[1] + 0.05, B[2]] }));
      for (const P of [A, B]) g.add(at(cyl(I(0.75), 0.13, 'steel', { axis: 'y' }), P));
    }
    api.part('17', g, [0, 0.35, 0]);
  }

  // ---------------------------------------------------------------- 18 — axes d'articulation (700-0539 ×2)
  {
    const g = group();
    for (const [y0, y1] of [[RAIL + I(2.2), RAIL + I(9.2)], [RAIL - I(19.6), RAIL - I(12.2)]]) {
      g.add(at(cyl(I(1.5), y1 - y0 + 0.04, 'steel', { axis: 'y' }), [0, (y0 + y1) / 2, 0]));
      g.add(S.nut(I(3.1), I(1.6), 'zinc', { pos: [0, y1 + 0.03, 0] }));
      g.add(at(cyl(0.006, 0.02, 'brass', { axis: 'x' }), [I(1.6), y0 + 0.02, 0]));
    }
    api.part('18', g, [0, 0.6, 0]);
  }

  // ---------------------------------------------------------------- 19 — goupille de verrouillage d'articulation (rangée)
  {
    const g = group(box(0.62, 0.05, 0.025, 'yellow', { r: 0.008 }));
    for (const x of [-0.27, 0.27]) g.add(at(ring(0.04, 0.02, 0.03, 'yellow', { axis: 'z' }), [x, 0, 0]));
    g.add(at(cyl(0.018, 0.11, 'steel', { axis: 'z' }), [0.27, 0, 0.04]));
    api.part('19', at(g, [-0.95, RY1 - 0.05, -(RZ + 0.035)]), [0, 0, -0.3]);
  }

  // ---------------------------------------------------------------- 20 — graissage des axes (blocs et conduites)
  {
    const g = group();
    g.add(box(0.06, 0.12, 0.03, 'brass', { pos: [-0.5, RAIL - 0.02, -0.26] }));
    g.add(tube([[-0.5, RAIL + 0.03, -0.26], [-0.2, RAIL + I(4.5), -0.1], [0, RAIL + I(4.5), -I(2)]], 0.004, 'black'));
    g.add(tube([[-0.5, RAIL - 0.08, -0.26], [-0.2, RAIL - I(14), -0.1], [0, RAIL - I(14.5), -I(2)]], 0.004, 'black'));
    api.part('20', g, [0, 0.2, -0.3]);
  }

  // ---------------------------------------------------------------- 21 — réservoir de carburant (626-1525)
  {
    const g = group();
    const zc = -(RZ + 0.26);
    g.add(box(0.56, 0.42, 0.38, 'red', { r: 0.02, pos: [-0.98, RY1 - 0.02, zc] }));
    g.add(at(cyl(0.035, 0.12, 'yellow', { axis: 'y' }), [-0.8, RY1 + 0.25, zc - 0.08]));
    g.add(at(cyl(0.05, 0.03, 'black', { axis: 'y' }), [-0.8, RY1 + 0.32, zc - 0.08]));
    for (const x of [-1.16, -0.8]) g.add(box(0.04, 0.012, 0.42, 'black', { pos: [x, RY1 + 0.195, zc] }));
    api.part('21', g, [0, 0, -0.45]);
  }

  // ---------------------------------------------------------------- 22 — verrous de cassette (625-8217 ×4)
  for (const x of PIONS.x) for (const s of [-1, 1]) {
    const g = group(
      at(cyl(I(0.5), I(5.5), 'zinc', { axis: 'z' }), [0, 0, 0]),
      at(ring(I(1.3), I(0.9), I(0.35), 'zinc', { axis: 'x' }), [0, I(1.2), s * I(2.75)]),
      at(S.torus(I(0.6), I(0.08), 'steel', { axis: 'x' }), [0, 0, -s * I(2.9)]),
    );
    api.part('22', at(g, [x, RAIL - I(1.6), s * I(19.2 + 0.5)]), [0, 0, s * 0.3]);
  }

  // ---------------------------------------------------------------- 23 / 24 — échappement et couverture Firwin
  {
    const xe = -1.25, ze = 0.32;
    const tuyau = [[-1.65, RY1 + 0.45, 0.2], [-1.5, CAP.haut - 0.05, ze], [xe - 0.25, CAP.haut + 0.12, ze]];
    api.part('23', group(
      tube(tuyau, 0.035, 'darkSteel'),
      at(cyl(0.04, 0.14, 'darkSteel', { axis: 'x' }), [xe + 0.36, CAP.haut + 0.12, ze]),
    ), [0, 0.4, 0]);
    // Couverture isolante Firwin (grise, coutures) sur le silencieux et le tuyau.
    const fw = group(at(cyl(0.125, 0.58, 'lightGrey', { axis: 'x' }), [xe + 0.02, CAP.haut + 0.12, ze]));
    for (const dx of [-0.2, 0, 0.2]) fw.add(at(ring(0.128, 0.12, 0.012, 'grey', { axis: 'x' }), [xe + 0.02 + dx, CAP.haut + 0.12, ze]));
    fw.add(tube(tuyau.slice(0, 2), 0.045, 'lightGrey'));
    api.part('24', fw, [0, 0.55, 0.2]);
  }

  // ---------------------------------------------------------------- 25 — batteries (628-2747 : 2 × 12 V)
  {
    const g = group();
    const zc = RZ + 0.26;
    g.add(box(0.56, 0.3, 0.36, 'red', { r: 0.01, pos: [-0.98, RY1 - 0.08, zc] }));
    for (const dx of [-0.13, 0.13]) {
      g.add(box(0.25, 0.22, 0.17, 'black', { pos: [-0.98 + dx, RY1 + 0.18, zc] }));
      for (const dz of [-0.05, 0.05]) g.add(at(cyl(0.012, 0.025, dz > 0 ? 'red' : 'black', { axis: 'y' }), [-0.98 + dx, RY1 + 0.3, zc + dz]));
    }
    g.add(box(0.5, 0.02, 0.04, 'black', { pos: [-0.98, RY1 + 0.3, zc] }));
    api.part('25', g, [0, 0, 0.45]);
  }

  // ---------------------------------------------------------------- 26 — cales de roue (WC-001-MPV) dans leurs supports inox
  {
    const g = group();
    for (const s of [-1, 1]) {
      const zc = s * 0.48;
      // Cale debout, talon contre le pare-chocs, retenue par une sangle inox.
      const y0 = RY0 + 0.02, xf = XB - 0.02;
      const cale = extrude([[xf, y0], [xf, y0 + 0.32], [xf - 0.03, y0 + 0.32], [xf - 0.2, y0 + 0.06], [xf - 0.2, y0]], 0.16, 'yellow');
      g.add(at(cale, [0, 0, zc]));
      g.add(box(0.012, 0.03, 0.2, 'steel', { pos: [xf - 0.21, y0 + 0.04, zc] }));
      for (const dz of [-0.094, 0.094]) g.add(box(0.21, 0.03, 0.012, 'steel', { pos: [xf - 0.105, y0 + 0.04, zc + dz] }));
      g.add(box(0.22, 0.012, 0.2, 'steel', { pos: [xf - 0.11, y0 - 0.006, zc] }));
    }
    api.part('26', g, [-0.4, 0, 0]);
  }

  // ---------------------------------------------------------------- 27 — porte-bâton lumineux (tube 2 po, bouchons)
  api.part('27', group(
    at(cyl(I(1.19), 0.42, 'steel', { axis: 'y' }), [CAB.x0 + 0.05, CAB.sol + 0.4, CAB.z + 0.08]),
    at(cyl(I(1.35), I(1.2), 'black', { axis: 'y' }), [CAB.x0 + 0.05, CAB.sol + 0.63, CAB.z + 0.08]),
    at(cyl(I(1.35), I(1.2), 'black', { axis: 'y' }), [CAB.x0 + 0.05, CAB.sol + 0.17, CAB.z + 0.08]),
  ), [0, 0, 0.3]);

  // ---------------------------------------------------------------- 28 — autocollant de ventilation 11 800 pi³/min
  api.part('28', at(S.nameplate(0.18, 0.1, { material: 'white' }), [-1.3, CAP.haut - 0.15, CAP.z + 0.006]), [0, 0, 0.3]);

  // ---------------------------------------------------------------- 29 — direction (628-3500 : capteur, potence, barre)
  api.part('29', group(
    box(0.14, 0.02, 0.1, 'red', { pos: [-0.2, RAIL + I(6.5), 0.1] }),
    at(cyl(0.03, 0.06, 'black', { axis: 'y' }), [-0.2, RAIL + I(6.5) + 0.04, 0.1]),
    rod([-0.2, RAIL + I(6.5) + 0.02, 0.1], [0.05, RAIL + I(9), 0.08], 0.008, 'steel'),
  ), [0, 0.3, 0.1]);

  // ---------------------------------------------------------------- 30 — admission d'air (Donaldson, préfiltre Turbo II)
  {
    const g = group();
    const p = [-0.95, CAP.haut - 0.02, -0.42];
    g.add(at(cyl(0.135, 0.4, 'black', { axis: 'x' }), [p[0] - 0.25, p[1] + 0.16, p[2]]));
    g.add(at(cyl(0.12, 0.06, 'black', { axis: 'x' }), [p[0] - 0.48, p[1] + 0.16, p[2]]));
    for (const dx of [-0.12, 0.12]) g.add(at(ring(0.14, 0.135, 0.03, 'darkSteel', { axis: 'x' }), [p[0] - 0.25 + dx, p[1] + 0.16, p[2]]));
    // Préfiltre Turbo II vertical (le plus haut point du porteur côté moteur, ≈ 1,97 m).
    g.add(at(cyl(0.05, 0.12, 'black', { axis: 'y' }), [p[0] + 0.02, p[1] + 0.25, p[2]]));
    g.add(at(cyl(0.11, 0.1, 'yellow', { axis: 'y', r2: 0.09 }), [p[0] + 0.02, p[1] + 0.36, p[2]]));
    g.add(at(cyl(0.095, 0.03, 'black', { axis: 'y' }), [p[0] + 0.02, p[1] + 0.42, p[2]]));
    g.add(tube([[p[0] - 0.45, p[1] + 0.16, p[2]], [p[0] - 0.6, p[1] + 0.1, p[2] + 0.1], [p[0] - 0.65, p[1] - 0.05, p[2] + 0.3]], 0.05, 'black'));
    api.part('30', g, [0, 0.5, -0.2]);
  }

  // ---------------------------------------------------------------- 31 — capteur de direction (628-3878 : capteur rotatif, drapeau)
  api.part('31', group(
    box(0.12, 0.015, 0.1, 'red', { pos: [-0.08, RAIL - I(19.9), 0] }),
    at(cyl(0.025, 0.05, 'black', { axis: 'y' }), [0, RAIL - I(20.6), 0]),
    box(0.08, 0.006, 0.03, 'steel', { pos: [0.05, RAIL - I(19.3), 0.02] }),
  ), [0, -0.3, 0]);

  return { view: { dir: [0.8, 0.55, 1.0] } };
}

// ---------------------------------------------------------------- aides du porteur

/** Moteur hydraulique de roue (carter hexagonal du dessin 628-2450, couronne de boulons de moyeu). */
function moteurRoue(api, [x, y, z], s) {
  const { S } = api;
  const L = 0.16;
  const g = S.group(
    S.at(S.cyl(0.16, L * 0.5, 'black', { axis: 'z', seg: 6 }), [0, 0, s * L * 0.25]),
    S.at(S.cyl(0.13, L * 0.5, 'black', { axis: 'z' }), [0, 0, s * L * 0.75]),
    S.at(S.cyl(0.18, 0.025, 'darkSteel', { axis: 'z' }), [0, 0, s * (L + 0.012)]),
    S.at(S.boltCircle(10, 0.14, 0.02, 0.03, 'zinc', { axis: 'z' }), [0, 0, s * (L + 0.026)], s < 0 ? [Math.PI, 0, 0] : null),
  );
  return S.at(g, [x, y, z]);
}

function siege(api, k) {
  const { S } = api;
  return S.group(
    S.box(0.36 * k, 0.24, 0.36 * k, 'black', { pos: [0, 0.12, 0] }),
    S.box(0.46 * k, 0.1, 0.48 * k, 'black', { r: 0.03, pos: [0, 0.3, 0] }),
    S.at(S.box(0.08, 0.6 * k, 0.46 * k, 'black', { r: 0.03 }), [-0.24 * k, 0.62, 0], [0, 0, -0.12]),
    S.box(0.3 * k, 0.04, 0.04, 'black', { pos: [0.02, 0.48, -0.24 * k] }),
  );
}

function phare(api) {
  const { S } = api;
  return S.group(
    S.box(0.06, 0.1, 0.14, 'black', { r: 0.01 }),
    S.at(S.box(0.006, 0.08, 0.12, 'lamp'), [0.032, 0, 0]),
  );
}

/** Lettres en relief simples (bâtons) pour « LP12 » : hauteur h, dans le plan XY. */
function lettres(api, txt, h) {
  const { S } = api;
  const t = h * 0.16, e = 0.006, w = h * 0.55, pas = h * 0.75;
  const b = (x0, y0, x1, y1) => S.at(S.box(Math.max(Math.abs(x1 - x0), t), Math.max(Math.abs(y1 - y0), t), e, 'charcoal'), [(x0 + x1) / 2, (y0 + y1) / 2, 0]);
  const parts = [];
  [...txt].forEach((c, i) => {
    const x = i * pas;
    if (c === 'L') parts.push(b(x, 0, x, h), b(x, 0, x + w, 0));
    if (c === 'P') parts.push(b(x, 0, x, h), b(x, h, x + w, h), b(x + w, h / 2, x + w, h), b(x, h / 2, x + w, h / 2));
    if (c === '1') parts.push(b(x + w / 2, 0, x + w / 2, h));
    if (c === '2') parts.push(b(x, h, x + w, h), b(x + w, h / 2, x + w, h), b(x, h / 2, x + w, h / 2), b(x, 0, x, h / 2), b(x, 0, x + w, 0));
  });
  return S.merged(parts, 'charcoal');
}
