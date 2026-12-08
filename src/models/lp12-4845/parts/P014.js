// P014 — Glissière guidée en « V » DR-0119-A-00001 (DR Fab, rév. B, 2022-12-20), pages 1 et 2 du manuel.
// Repère : origine sur l'axe du tube du mât, à son bout avant (côté trou) ; x vers l'avant, y vers le haut,
// z vers la droite. Mât tubulaire de 110 po (DR-0119-A-00022) à glissières en V sur le dessus ; table (4) et
// boîtier XHS (1, P024) reculés comme en transport ; serre-tiges Boyles (11) sur sa base MA053 (10) et kit de
// plaque d'ancrage (3) au bout avant ; à l'arrière : support de tige (5), poulie M.V (2), support (6) et guide (14)
// des deux stingers (8) avec rallonges (13), assises (12) et axes (15).
// Section du tube (7 × 6 po), hauteur de la table et de la broche : proportions des pages 1, 2, 3 et 7.
import { inch } from '../dim.js';
import { XHS } from './P024.js';
import { verinAB, perforee, rrect } from '../outils.js';

export const MAST = { L: inch(110), w: inch(7), h: inch(6), table: 0.14, broche: 0.36 };
// Position de la table (centre) : reculée en transport ; course du vérin d'avance de 41 po.
export const TABLE_X = -MAST.L + 0.52;

export default function P014(api, opts = {}) {
  const { S } = api;
  const { at, group, box, cyl, ring, lathe, extrude } = S;
  const I = inch;
  const { L, w, h, broche: HS } = MAST;
  const TX = opts.tableX ?? TABLE_X;
  const yT = h / 2; // dessus du tube

  // 7 — mât 110 po tubulaire : tube, glissières en V (cornières vissées), lumières et bouts.
  {
    const g = group();
    const tube = extrude([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], L, 'red',
      { holes: [[[-w / 2 + 0.01, -h / 2 + 0.01], [w / 2 - 0.01, -h / 2 + 0.01], [w / 2 - 0.01, h / 2 - 0.01], [-w / 2 + 0.01, h / 2 - 0.01]]] });
    g.add(at(tube, [-L / 2, 0, 0], [0, Math.PI / 2, 0]));
    for (const s of [-1, 1]) {
      const v = extrude([[0, 0], [0.028, 0], [0.014, 0.022]], L - 0.04, 'steel');
      g.add(at(v, [-L / 2, yT, s * (w / 2 - 0.016)], [0, Math.PI / 2, 0]));
      for (let k = 0; k < 4; k++) g.add(box(0.07, 0.025, 0.004, 'darkSteel', { pos: [-0.45 - k * 0.6, 0, s * (w / 2 + 0.002)] }));
    }
    for (const x of [-0.01, -L + 0.01]) g.add(box(0.02, h + 0.04, w + 0.04, 'red', { pos: [x, 0, 0] }));
    api.part('7', g, [0, -0.35, 0]);
  }

  // 4 — table du mât (chariot) : plaque, patins téflon en V, oreille du vérin d'avance.
  {
    const g = group();
    g.add(box(0.74, 0.03, 0.36, 'red', { pos: [TX, HS - 0.22 - 0.015, 0] }));
    for (const s of [-1, 1]) {
      g.add(box(0.74, 0.05, 0.03, 'red', { pos: [TX, yT + 0.02, s * (w / 2 + 0.02)] }));
      g.add(box(0.7, 0.02, 0.05, 'plastic', { pos: [TX, yT + 0.03, s * (w / 2 - 0.016)] }));
    }
    g.add(box(0.06, 0.1, 0.04, 'red', { pos: [TX - 0.3, yT - 0.03, w / 2 + 0.07] }));
    api.part('4', g, [0, 0.25, 0]);
  }

  // 1 — boîtier de forage (unité de rotation XHS, P024) posé sur la table, broche sur l'axe des tiges.
  const xH = TX + 0.05;
  api.part('1', at(api.sub('P024'), [xH, HS, 0]), [0, 0.55, 0]);

  // 23 — transmission Fairfield T2A5C43S et 22 — moteur Rexroth AA6VM80 derrière le carter, sur la broche d'entraînement.
  const xr = xH - XHS.e / 2 - 0.06;
  api.part('23', group(
    at(cyl(0.135, 0.03, 'black', { axis: 'x' }), [xr - 0.015, HS, XHS.zD]),
    at(cyl(0.125, 0.15, 'black', { axis: 'x' }), [xr - 0.105, HS, XHS.zD]),
    at(ring(0.13, 0.12, 0.02, 'black', { axis: 'x' }), [xr - 0.09, HS, XHS.zD]),
    at(S.boltCircle(12, 0.118, I(0.5), I(0.5), 'zinc', { axis: '-x' }), [xr - 0.181, HS, XHS.zD]),
  ), [-0.35, 0, 0]);
  {
    const x0 = xr - 0.18;
    api.part('22', group(
      at(cyl(0.09, 0.02, 'darkSteel', { axis: 'x' }), [x0 - 0.01, HS, XHS.zD]),
      box(0.2, 0.17, 0.16, 'black', { r: 0.02, pos: [x0 - 0.12, HS, XHS.zD] }),
      box(0.12, 0.2, 0.18, 'black', { r: 0.02, pos: [x0 - 0.28, HS + 0.01, XHS.zD] }),
      at(cyl(0.035, 0.06, 'black', { axis: 'y' }), [x0 - 0.28, HS + 0.13, XHS.zD]),
      at(S.hose([[x0 - 0.3, HS + 0.15, XHS.zD], [x0 - 0.45, HS + 0.1, XHS.zD + 0.1], [x0 - 0.5, 0.05, 0.12]], 0.016), [0, 0, 0]),
      at(S.hose([[x0 - 0.25, HS - 0.1, XHS.zD], [x0 - 0.4, HS - 0.2, XHS.zD + 0.15], [x0 - 0.5, 0.0, 0.15]], 0.016), [0, 0, 0]),
    ), [-0.55, 0, 0]);
  }

  // 16 — filtre du boîtier 20 µm ; 17 — valve 3 voies 1/2 po ; 18 — moteur de la pompe de circulation MGG2 ;
  // 21 — garde de lubrification, sur le dessus du carter.
  const yTop = HS + XHS.y1;
  api.part('16', at(S.filterCanister(0.035, 0.14, 'darkSteel'), [xH - 0.04, yTop + 0.16, XHS.zC - 0.2]), [0, 0.35, 0]);
  api.part('17', group(
    box(0.06, 0.05, 0.05, 'zinc', { pos: [xH + 0.04, yTop + 0.03, XHS.zC - 0.08] }),
    at(cyl(0.006, 0.07, 'steel', { axis: 'y' }), [xH + 0.04, yTop + 0.08, XHS.zC - 0.08]),
    box(0.08, 0.008, 0.015, 'red', { pos: [xH + 0.07, yTop + 0.115, XHS.zC - 0.08] }),
  ), [0, 0.35, 0]);
  api.part('18', group(
    at(cyl(0.035, 0.08, 'black', { axis: 'x' }), [xH + XHS.e / 2 + 0.06, HS - 0.06, XHS.zD + 0.02]),
    box(0.05, 0.07, 0.07, 'black', { pos: [xH + XHS.e / 2 + 0.11, HS - 0.06, XHS.zD + 0.02] }),
  ), [0.35, 0, 0]);
  api.part('21', at(box(0.2, 0.08, 0.004, 'red'), [xH, yTop + 0.06, XHS.zC + 0.25]), [0, 0.3, 0.2]);

  // 9 — vérin d'avance 3 × 41 po, flanc droit du mât : fond à l'avant (attache MA094), tige vers l'oreille de la table ;
  // 20 — entretoise du vérin ; 19 — axes à chape (×2).
  const A = [-0.62, 0, w / 2 + 0.07], B = [TX - 0.3, yT - 0.03, w / 2 + 0.07];
  api.part('9', verinAB(api, A, B, I(3), { rodR: I(0.875), ext: 0.38, mat: 'black' }), [0, 0, 0.3]);
  api.part('20', box(0.08, 0.05, 0.04, 'red', { pos: [A[0] + 0.02, -0.04, w / 2 + 0.035] }), [0, -0.1, 0.25]);
  for (const P of [A, B]) api.part('19', at(cyl(I(0.5), 0.09, 'zinc', { axis: 'y' }), P), [0, 0.2, 0.3]);

  // 10 — base du serre-tiges MA053 avec barre de sécurité ; 11 — serre-tiges Boyles 12HH (A8287) sur l'axe des tiges.
  const xC = -0.2;
  api.part('10', group(
    box(0.3, HS - 0.15 - yT, 0.34, 'red', { pos: [xC, (yT + HS - 0.15) / 2, 0] }),
    box(0.32, 0.02, 0.4, 'red', { pos: [xC, yT + 0.01, 0] }),
    S.rod([xC - 0.15, HS + 0.2, -0.17], [xC + 0.15, HS + 0.2, -0.17], 0.012, 'yellow'),
    S.rod([xC - 0.15, HS - 0.12, -0.19], [xC - 0.15, HS + 0.2, -0.17], 0.012, 'yellow'),
    S.rod([xC + 0.15, HS - 0.12, -0.19], [xC + 0.15, HS + 0.2, -0.17], 0.012, 'yellow'),
  ), [0, -0.2, 0]);
  {
    const prof = [[0.045, -0.14], [0.165, -0.14], [0.165, -0.1], [0.155, -0.095], [0.155, 0.1], [0.165, 0.105], [0.165, 0.14], [0.11, 0.16], [0.045, 0.16]];
    const g = group(lathe(prof, 'red', { axis: 'x', seg: 40 }));
    g.add(at(S.boltCircle(9, 0.135, I(0.5), I(0.5), 'zinc', { axis: 'x' }), [0.16, 0, 0]));
    g.add(at(S.boltCircle(9, 0.135, I(0.5), I(0.5), 'zinc', { axis: '-x' }), [-0.14, 0, 0]));
    api.part('11', at(g, [xC, HS, 0]), [0, 0.45, 0]);
  }

  // 3 — kit de plaque d'ancrage : plaque octogonale rouge percée au centre (passage des tiges), nervures.
  {
    const r = 0.36, pts = [];
    for (let k = 0; k < 8; k++) { const q = Math.PI / 8 + (k / 8) * Math.PI * 2; pts.push([Math.cos(q) * r, Math.sin(q) * r]); }
    const g = group(at(extrude(pts, 0.03, 'red', { holes: [[0, 0, 0.075], [0.25, 0.1, 0.018], [-0.25, 0.1, 0.018], [0.25, -0.1, 0.018], [-0.25, -0.1, 0.018]] }), [0.015, 0, 0], [0, Math.PI / 2, 0]));
    for (const s of [-1, 1]) g.add(box(0.12, 0.42, 0.02, 'red', { pos: [-0.06, -0.08, s * 0.12] }));
    g.add(box(0.12, 0.02, 0.26, 'red', { pos: [-0.06, -HS + h / 2 - 0.01, 0] }));
    api.part('3', at(g, [0.03, HS - 0.05, 0]), [0.4, 0, 0]);
  }

  // 5 — support de tige à rouleau (arrière) : console, rouleau en V sur l'axe des tiges.
  const xR = -L - 0.08;
  api.part('5', group(
    box(0.04, HS + 0.05, 0.12, 'red', { pos: [xR, (HS - 0.1) / 2 - 0.02, 0] }),
    at(lathe([[0.012, -0.06], [0.05, -0.06], [0.03, 0], [0.05, 0.06], [0.012, 0.06]], 'plastic', { axis: 'z', seg: 24 }), [xR, HS - 0.07, 0]),
    at(cyl(0.012, 0.16, 'steel', { axis: 'z' }), [xR, HS - 0.07, 0]),
  ), [-0.3, 0.2, 0]);

  // 6 — support des stingers : traverse et chapes au bout arrière du mât.
  const ZS = 0.22, xS = -L - 0.03;
  api.part('6', group(
    box(0.08, 0.1, 2 * ZS + 0.12, 'red', { pos: [xS - 0.04, 0, 0] }),
    ...[-1, 1].map((s) => box(0.12, 0.12, 0.025, 'red', { pos: [xS - 0.12, 0, s * ZS + 0.05] })),
    ...[-1, 1].map((s) => box(0.12, 0.12, 0.025, 'red', { pos: [xS - 0.12, 0, s * ZS - 0.05] })),
  ), [-0.3, 0, 0]);

  // 8 — stingers (×2) pointés vers l'arrière ; 13 — rallonges 12 po ; 12 — assises ; 15 — axes (×4) ; 14 — guide.
  const xA = xS - 0.16, Ls = 0.85;
  for (const s of [-1, 1]) {
    const z = s * ZS;
    api.part('8', verinAB(api, [xA, 0, z], [xA - Ls, 0, z], I(2.5), { rodR: I(1.25), ext: 0.35, mat: 'red' }), [0, 0, s * 0.25]);
    api.part('13', at(S.shell(I(1.6), I(1.35), I(12), 'grey', { axis: 'x' }), [xA - Ls - I(6), 0, z]), [-0.2, 0, s * 0.25]);
    const pied = group(box(0.03, 0.18, 0.18, 'darkSteel', { r: 0.005 }));
    for (const dy of [-0.06, 0, 0.06]) for (const dz of [-0.06, 0.06]) pied.add(at(cyl(0.008, 0.02, 'steel', { axis: 'x', r2: 0.001 }), [-0.025, dy, dz]));
    api.part('12', at(pied, [xA - Ls - I(12) - 0.03, 0, z]), [-0.35, 0, s * 0.25]);
    for (const x of [xA, xA - Ls]) api.part('15', at(cyl(I(0.6), 0.14, 'zinc', { axis: 'y' }), [x, 0, z]), [0, 0.25, s * 0.25]);
  }
  api.part('14', group(
    S.rod([xA - 0.45, 0, -ZS], [xA - 0.45, 0, ZS], 0.02, 'red'),
    ...[-1, 1].map((s) => at(ring(I(1.9), I(1.6), 0.06, 'red', { axis: 'x' }), [xA - 0.45, 0, s * ZS])),
  ), [-0.2, 0.2, 0]);

  // 2 — poulie M.V : attache, bascule à ressort, deux poulies de câble sous le bout arrière du mât.
  {
    const g = group(
      box(0.12, 0.03, 0.12, 'red', { pos: [xS - 0.02, -h / 2 - 0.015, 0] }),
      at(S.extrude([[-0.03, 0], [0.03, 0], [0.18, -0.16], [-0.18, -0.16]], 0.02, 'red'), [xS - 0.02, -h / 2 - 0.03, 0.04], [0, Math.PI / 2, 0]),
    );
    for (const dz of [-0.11, 0.11]) {
      g.add(at(lathe([[0.012, -0.022], [0.075, -0.022], [0.06, 0], [0.075, 0.022], [0.012, 0.022]], 'grey', { axis: 'x', seg: 28 }), [xS - 0.02, -h / 2 - 0.17, dz]));
      g.add(at(cyl(0.012, 0.07, 'steel', { axis: 'x' }), [xS - 0.02, -h / 2 - 0.17, dz]));
    }
    g.add(at(S.spring(0.018, 0.004, 0.12, 8, 'bleuRoi'), [xS - 0.02, -h / 2 - 0.09, 0.02]));
    api.part('2', g, [-0.2, -0.3, 0]);
  }

  return { view: { dir: [0.6, 0.55, 1.0] } };
}
