// P004 — Bras de positionnement GA035 (DR Fab, rév. B, 2022-12-19), pages 1 et 2 du manuel.
// Repère : origine sur l'axe du mât, au milieu de la glissière (9) ; x vers l'avant, y vers le haut, z vers la
// droite. Position de transport : glissière verticale à gauche du mât, structure en « L » (7) sur l'entraînement
// d'orientation à axe transversal, support IMO (3) sur l'entraînement à axe vertical, bras coudé (2) replié vers
// l'arrière jusqu'à la base pivot (1) posée sur la cassette. Vérin de levée (13, DR-HBU5010) sous le bras,
// vérin d'inclinaison (14, DR-HBU4030) au-dessus, sous son garde (10). Pattes de stiff (11) et leurs pieds (12)
// rangées sous la glissière. Agencement d'après les vues des pages 1 et 2 ; cotes à l'échelle des vérins.
import { inch, MAT, CASSETTE } from '../dim.js';
import { verinAB } from '../outils.js';

export default function P004(api) {
  const { S } = api;
  const { at, group, box, cyl, ring, extrude, rod } = S;
  const I = inch;
  const ZG = -0.17;            // plan de la glissière
  const ZB = -0.42;            // plan du bras
  const YD = CASSETTE.y - MAT.y; // plancher de la cassette
  const Pf = [-0.25, -0.64];   // axe bras / support IMO (GA043)
  const Pu = [-0.25, -0.5];    // axe d'attache IMO haut (GA060)
  const Pb = [-1.32, -0.62];   // axe pivot du bras sur sa base (GP0345)
  const Pt = [Pb[0] + 0.03, -0.44]; // oreille haute de la base (vérin 14)
  const Pl = [Pb[0] + 0.1, -0.84];  // oreille basse de la base (vérin 13)
  const Pm = [Pb[0] + 0.55, -0.74]; // oreille du vérin 13 sous le bras

  // 9 — glissière (GA046) : base de glissière, glissière de mât, 4 brides en V autour du tube du mât.
  {
    const g = group();
    g.add(box(0.95, 0.4, 0.025, 'grey', { pos: [0, 0, ZG] }));
    g.add(box(0.9, 0.34, 0.03, 'grey', { pos: [0, 0, ZG - 0.03] }));
    for (const s of [-1, 1]) g.add(box(0.95, 0.03, 0.05, 'grey', { pos: [0, s * 0.185, ZG + 0.02] }));
    for (let k = 0; k < 7; k++) g.add(S.bolt(I(0.75), I(2), 'zinc', { axis: 'z', pos: [-0.42 + k * 0.14, 0.15, ZG + 0.02] }));
    for (const x of [-0.36, 0.36]) for (const s of [-1, 1]) {
      // bride en V : mâchoire qui coiffe l'angle du tube et deux boulons traversants
      const y = s * (MAT_H / 2 + 0.02);
      g.add(box(0.1, 0.03, 0.17, 'grey', { pos: [x, y, ZG + 0.09] }));
      g.add(box(0.1, 0.05, 0.02, 'grey', { pos: [x, y - s * 0.02, MAT_W / 2 + 0.015] }));
      g.add(S.bolt(I(0.75), I(4), 'zinc', { axis: 'y', pos: [x, y + s * 0.03, -0.02] }));
    }
    api.part('9', g, [0, 0, -0.25]);
  }

  // 8 — support du mode transport : patte à encoche boulonnée au bout avant de la glissière.
  api.part('8', at(extrude([[0, -0.1], [0.12, -0.1], [0.12, 0.02], [0.08, 0.02], [0.08, -0.04], [0, -0.04]], 0.02, 'grey'), [0.47, -0.12, ZG + 0.03]), [0.25, 0, -0.1]);

  // 7 — structure en « L » (GA058) : entraînement d'orientation WDH300 à axe transversal sous la glissière,
  // âme verticale et semelle posée sur l'entraînement du support IMO ; moteurs hydrauliques et blocs.
  {
    const g = group();
    g.add(at(cyl(0.21, 0.1, 'grey', { axis: 'z' }), [0, -0.02, ZG - 0.1]));
    g.add(at(S.boltCircle(24, 0.18, I(0.625), I(1.5), 'zinc', { axis: '-z' }), [0, -0.02, ZG - 0.15]));
    g.add(at(cyl(0.09, 0.1, 'grey', { axis: 'y' }), [0.2, 0.12, ZG - 0.1]));
    g.add(at(cyl(0.05, 0.14, 'black', { axis: 'y' }), [0.2, 0.23, ZG - 0.1]));
    g.add(box(0.06, 0.05, 0.06, 'zinc', { pos: [0.2, 0.33, ZG - 0.1] }));
    g.add(box(0.5, 0.42, 0.025, 'grey', { pos: [0, -0.2, -0.4] }));
    g.add(box(0.5, 0.025, 0.3, 'grey', { pos: [0, -0.4, -0.4] }));
    for (const x of [-0.24, 0.24]) g.add(at(extrude([[0, 0], [0.25, 0], [0, 0.3]], 0.02, 'grey'), [x, -0.39, -0.39], [0, Math.PI / 2, 0]));
    api.part('7', g, [0, 0.15, -0.35]);
  }

  // 3 — support IMO horizontal (GA051) : entraînement d'orientation WDH300 à axe vertical, caisson et oreilles
  // arrière (axe du bras en bas, axe d'attache IMO en haut), moteurs hydrauliques et bloc cross-pilot.
  {
    const g = group();
    g.add(at(cyl(0.21, 0.1, 'grey', { axis: 'y' }), [0, -0.47, ZB]));
    g.add(at(S.boltCircle(22, 0.18, I(0.625), I(2.75), 'zinc', { axis: 'y' }), [0, -0.42, ZB]));
    g.add(box(0.34, 0.2, 0.3, 'grey', { pos: [-0.02, -0.62, ZB] }));
    for (const s of [-1, 1]) g.add(at(extrude([[0, 0.1], [0.12, 0.1], [0.08, -0.12], [-0.06, -0.16], [-0.1, 0]], 0.025, 'grey',
      { holes: [[-0.06, -0.14 + 0.1, 0.035]] }), [Pf[0] + 0.1, Pf[1] + 0.03, ZB + s * 0.075]));
    g.add(at(cyl(0.05, 0.12, 'black', { axis: 'x' }), [0.26, -0.47, ZB + 0.12]));
    g.add(box(0.06, 0.06, 0.08, 'zinc', { pos: [0.33, -0.47, ZB + 0.12] }));
    api.part('3', g, [0.2, -0.3, -0.3]);
  }

  // 4 — axe d'attache IMO haut (GA060) ; 6 — swivel hydraulique SAE 06 à 4 voies au centre de l'orientation.
  api.part('4', at(cyl(I(1.5), 0.2, 'steel', { axis: 'z' }), [Pu[0], Pu[1], ZB]), [0, 0.2, -0.3]);
  api.part('6', group(
    at(cyl(0.045, 0.12, 'zinc', { axis: 'y' }), [0, -0.33, ZB]),
    ...[0, 1, 2, 3].map((k) => at(cyl(0.008, 0.03, 'steel', { axis: 'x' }), [0.05, -0.36 + k * 0.022, ZB])),
  ), [0, 0.3, -0.2]);

  // 2 — bras de positionnement (GA038) : caisson coudé en tôles, bagues de pivot aux deux bouts.
  {
    const ep = 0.13;
    const ligne = [[Pb[0], Pb[1]], [Pb[0] + 0.35, Pb[1] - 0.12], [Pf[0] - 0.25, Pf[1] - 0.04], [Pf[0], Pf[1]]];
    const g = group();
    const contour = [];
    // contour du flanc : bande de 0,18 m autour de la ligne coudée
    const n = ligne.length;
    const off = (sgn) => ligne.map(([x, y], i) => {
      const a = ligne[Math.max(0, i - 1)], b = ligne[Math.min(n - 1, i + 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
      return [x - (dy / l) * 0.09 * sgn, y + (dx / l) * 0.09 * sgn];
    });
    contour.push(...off(1), ...off(-1).reverse());
    for (const s of [-1, 1]) {
      g.add(at(extrude(contour, 0.016, 'red', { holes: [[Pb[0], Pb[1], 0.04], [Pf[0], Pf[1], 0.04], [Pb[0] + 0.6, Pb[1] - 0.1, 0.03], [Pb[0] + 0.8, Pb[1] - 0.08, 0.03]] }), [0, 0, ZB + s * ep / 2]));
    }
    g.add(at(extrude(off(1), 0.001, 'red'), [0, 0, ZB]));
    for (let i = 0; i < n - 1; i++) {
      const [a, b] = [off(1)[i], off(1)[i + 1]];
      g.add(at(box(Math.hypot(b[0] - a[0], b[1] - a[1]), 0.012, ep, 'red'), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, ZB], [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])]));
      const [c, d] = [off(-1)[i], off(-1)[i + 1]];
      g.add(at(box(Math.hypot(d[0] - c[0], d[1] - c[1]), 0.012, ep, 'red'), [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2, ZB], [0, 0, Math.atan2(d[1] - c[1], d[0] - c[0])]));
    }
    for (const P of [Pb, Pf]) g.add(at(ring(0.06, 0.038, ep + 0.03, 'red', { axis: 'z' }), [P[0], P[1], ZB]));
    for (const s of [-1, 1]) g.add(at(extrude([[-0.05, 0], [0.05, 0], [0.03, -0.08], [-0.03, -0.08]], 0.02, 'red', { holes: [[0, -0.05, 0.022]] }), [Pm[0], Pm[1] + 0.02, ZB + s * 0.045]));
    api.part('2', g, [0, 0.35, 0]);
  }

  // 1 — base pivot du bras (GA036) : deux joues sur une semelle posée sur la cassette, axe 3 po, renfort.
  {
    const g = group();
    for (const s of [-1, 1]) {
      const joue = extrude([[-0.2, YD], [0.28, YD], [0.16, Pb[1] + 0.08], [0.08, Pt[1] + 0.06], [-0.06, Pt[1] + 0.06], [-0.2, Pb[1] - 0.04]], 0.025, 'red',
        { holes: [[0, Pb[1], 0.04], [Pt[0] - Pb[0], Pt[1], 0.025], [Pl[0] - Pb[0], Pl[1], 0.025]] });
      g.add(at(joue, [Pb[0], 0, ZB + s * 0.095]));
    }
    g.add(box(0.56, 0.03, 0.34, 'red', { pos: [Pb[0] + 0.04, YD + 0.015, ZB] }));
    g.add(box(0.025, 0.3, 0.17, 'red', { pos: [Pb[0] - 0.17, YD + 0.18, ZB] }));
    for (const [x, z] of [[-0.22, -0.13], [-0.22, 0.13], [0.28, -0.13], [0.28, 0.13]]) g.add(S.bolt(I(0.5), I(1.5), 'zinc', { pos: [Pb[0] + x, YD + 0.03, ZB + z] }));
    g.add(at(cyl(I(1.5), 0.26, 'steel', { axis: 'z' }), [Pb[0], Pb[1], ZB]));
    for (const s of [-1, 1]) g.add(at(cyl(0.05, 0.012, 'steel', { axis: 'z' }), [Pb[0], Pb[1], ZB + s * 0.13]));
    api.part('1', g, [-0.35, 0, 0]);
  }

  // 13 — vérin de levée DR-HBU5010 (base → dessous du bras) ; 14 — vérin d'inclinaison DR-HBU4030 (base → support IMO).
  api.part('13', verinAB(api, [Pl[0], Pl[1], ZB], [Pm[0], Pm[1], ZB], I(5), { rodR: I(1.25), ext: 0.3, mat: 'black' }), [0, -0.2, 0.2]);
  api.part('14', verinAB(api, [Pt[0], Pt[1], ZB], [Pu[0], Pu[1], ZB], I(4), { rodR: I(1.25), ext: 0.38, mat: 'black' }), [0, 0.3, 0.2]);

  // 10 — garde du vérin (GP0246) : cornière au-dessus du vérin d'inclinaison.
  {
    const a = Math.atan2(Pu[1] - Pt[1], Pu[0] - Pt[0]), l = Math.hypot(Pu[0] - Pt[0], Pu[1] - Pt[1]) * 0.62;
    const c = [(Pt[0] * 0.55 + Pu[0] * 0.45), (Pt[1] * 0.55 + Pu[1] * 0.45) + 0.075];
    api.part('10', group(
      at(box(l, 0.006, 0.14, 'grey'), [c[0], c[1], ZB], [0, 0, a]),
      at(box(l, 0.05, 0.006, 'grey'), [c[0], c[1] - 0.025, ZB + 0.07], [0, 0, a]),
    ), [0, 0.35, 0]);
  }

  // 15 — distributeur sélecteur 6/2 (DF10) sur le flanc du bras.
  api.part('15', group(
    box(0.12, 0.09, 0.08, 'zinc', { pos: [Pb[0] + 0.7, Pb[1] - 0.12, ZB + 0.11] }),
    rod([Pb[0] + 0.7, Pb[1] - 0.08, ZB + 0.15], [Pb[0] + 0.76, Pb[1] + 0.05, ZB + 0.17], 0.007, 'steel'),
    at(cyl(0.015, 0.03, 'red', { axis: 'y' }), [Pb[0] + 0.765, Pb[1] + 0.07, ZB + 0.17]),
  ), [0, 0.15, 0.3]);

  // 11 — pattes de stiff SA616 (×2) rangées sous la glissière ; 12 — leurs pieds GA063.
  for (const [k, y] of [[0, -0.24], [1, -0.31]]) {
    const z = ZG + 0.02 + k * 0.0;
    const g = group(
      at(cyl(I(1.5), 1.0, 'grey', { axis: 'x' }), [0.0, y, z]),
      at(cyl(I(1.2), 0.6, 'grey', { axis: 'x' }), [-0.75, y, z]),
      at(ring(I(1.65), I(1.5), 0.04, 'black', { axis: 'x' }), [0.3, y, z]),
      at(ring(I(1.65), I(1.5), 0.04, 'black', { axis: 'x' }), [-0.3, y, z]),
      box(0.06, 0.06, 0.03, 'grey', { pos: [0.52, y, z] }),
    );
    api.part('11', g, [0, -0.25 - k * 0.1, 0]);
    api.part('12', group(
      box(0.02, 0.12, 0.12, 'darkSteel', { pos: [-1.08, y, z] }),
      box(0.05, 0.04, 0.012, 'darkSteel', { pos: [-1.06, y, z - 0.02] }),
      box(0.05, 0.04, 0.012, 'darkSteel', { pos: [-1.06, y, z + 0.02] }),
    ), [-0.3, -0.25 - k * 0.1, 0]);
  }

  return { view: { dir: [0.4, 0.5, -1.0] } };
}

// Section du tube du mât (DR-0119-A-00022), pour les brides de la glissière.
const MAT_W = inch(7), MAT_H = inch(6);
