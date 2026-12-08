// P024 — Unité de rotation XHS (Usinage X-Spec, dessin 96-200 / C8164 du 2023-01-13), reprise aux pages 7 et 8
// du manuel DR-0119 (DR-0117-A-00001, « boîtier de forage »).
// Repère : origine sur l'axe de la broche principale, au milieu de l'épaisseur du carter ; x vers l'avant (mandrin,
// côté trou), y vers le haut, z vers la droite. Le carter (96-201) est vu de face à la page 7 : 600 × 400 mm
// environ, 210 mm d'épaisseur, broche principale à 135 mm du milieu, broche d'entraînement à 325 mm de la
// broche principale (chaîne 80-2 de 44 pas sur pignons de 12 et 24 dents : 2C + π(D1 + D2)/2 = 44 × 25,4 mm).
// Roulements aux cotes du catalogue : 3222 (110 × 200 × 69,8), 23024 (120 × 180 × 46), 6016 (80 × 125 × 22),
// 6213 (65 × 120 × 23).
import { inch } from '../dim.js';
import { sousOu } from '../outils.js';
import { hull } from '../../dr1500-u/parts/_structure.js';

// Broche d'entraînement du côté droit (z > 0) : sous le mandrin quand le mât est couché, table vers la droite
// (photos de la MRI 4845).
export const XHS = { e: 0.21, zC: 0.135, w: 0.6, y0: -0.22, y1: 0.18, zD: 0.325 };

export default function P024(api) {
  const { S } = api;
  const { at, group, box, cyl, ring, lathe, merged } = S;
  const I = inch;
  const { e, zC, w, y0, y1, zD } = XHS;
  const xf = e / 2, xr = -e / 2; // faces avant et arrière du carter

  // 10 — carter soudé XHS-2 : caisse en tôle, semelle à rainures, bossages des paliers, oreille de levage.
  {
    const g = group();
    const t = 0.012;
    g.add(box(e, t, w, 'red', { pos: [0, y1 - t / 2 - 0.01, zC] }));
    g.add(box(e, t, w, 'red', { pos: [0, y0 + 0.05 + t / 2, zC] }));
    for (const s of [-1, 1]) g.add(box(e, y1 - y0 - 0.06, t, 'red', { pos: [0, (y0 + y1) / 2 + 0.02, zC + s * (w / 2 - t / 2)] }));
    // faces avant / arrière percées aux deux broches
    for (const x of [xf - t / 2, xr + t / 2]) {
      const face = S.extrude([[-w / 2, y0 + 0.05], [w / 2, y0 + 0.05], [w / 2, y1 - 0.01], [-w / 2, y1 - 0.01]], t, 'red',
        { holes: [[-zC, 0, 0.1], [zD - zC, 0.018, 0.065]] });
      g.add(at(face, [x, 0, zC], [0, -Math.PI / 2, 0]));
    }
    // semelle (pieds rainurés posés sur la table) et oreilles
    g.add(box(e + 0.05, 0.05, w + 0.02, 'red', { pos: [0, y0 + 0.025, zC] }));
    for (const z of [zC - 0.2, zC + 0.2]) g.add(box(e + 0.06, 0.012, 0.03, 'darkSteel', { pos: [0, y0 + 0.002, z] }));
    g.add(at(S.extrude([[-0.04, 0], [0.04, 0], [0.04, 0.03], [0, 0.07], [-0.04, 0.03]], 0.02, 'red', { holes: [[0, 0.035, 0.015]] }), [0, y1 - 0.01, zC - 0.12], [0, Math.PI / 2, 0]));
    api.part('10', g, [0, -0.25, 0]);
  }

  // 11 — couvercle (96-202-BLANK) vissé sur le dessus ; 26 — vis 1/4-20 × 3/4 (×18) ; 38 — rondelles 1/4 (×16).
  api.part('11', box(e + 0.01, 0.008, w - 0.04, 'red', { pos: [0, y1 - 0.006, zC] }), [0, 0.35, 0]);
  {
    const pts = [];
    for (let k = 0; k < 7; k++) for (const s of [-1, 1]) pts.push([s * 0.085, zC - 0.27 + k * 0.09]);
    pts.push([0, zC - 0.27], [0, zC + 0.27], [0.05, zC - 0.27], [-0.05, zC + 0.27]);
    pts.slice(0, 18).forEach(([x, z], k) => {
      api.part('26', S.bolt(I(0.25), I(0.75), 'zinc', { pos: [x, y1 + 0.004, z] }), [0, 0.45, 0]);
      if (k < 16) api.part('38', at(ring(I(0.24), I(0.13), I(0.06), 'zinc'), [x, y1 + 0.0035, z]), [0, 0.4, 0]);
    });
  }

  // 17 — broche principale (96-112) : arbre creux, cannelures du nez côté mandrin, portées des roulements.
  const broche = lathe([[0.03, -0.27], [0.06, -0.27], [0.06, -0.12], [0.055, -0.1], [0.055, 0.1], [0.06, 0.12], [0.06, 0.2], [0.066, 0.2], [0.066, 0.3], [0.03, 0.3]], 'steel', { axis: 'x', seg: 36 });
  const cannelures = [];
  for (let k = 0; k < 16; k++) { const q = (k / 16) * Math.PI * 2; cannelures.push(at(box(0.09, 0.006, 0.006, 'steel'), [0.25, Math.cos(q) * 0.067, Math.sin(q) * 0.067], [q, 0, 0])); }
  api.part('17', group(broche, merged(cannelures, 'steel')), [0.6, 0, 0], { labelAt: [0.25, 0.07, 0] });

  // 23 — pignon mené double 80-2 (96-123), 24 dents ; 22 — clavettes (×2).
  const pignon = (z, R) => {
    const g = group();
    for (const dx of [-0.012, 0.012]) g.add(at(S.gear(R - 0.012, R + 0.006, z, 0.019, 'darkSteel', { axis: 'x', hole: 0.055 }), [dx, 0, 0]));
    g.add(at(ring(R * 0.6, 0.055, 0.06, 'darkSteel', { axis: 'x' }), [0, 0, 0]));
    return g;
  };
  api.part('23', at(pignon(24, 0.097), [0.0, 0, 0]), [0, 0.3, -0.35]);
  for (const q of [Math.PI / 2, -Math.PI / 2]) api.part('22', box(0.05, 0.01, 0.014, 'steel', { pos: [0, Math.sin(q) * 0.058, Math.cos(q) * 0.0] }), [0.15, Math.sin(q) * 0.15, 0]);

  // 39 — chaîne double 80-2 de 44 pas, autour des deux pignons.
  {
    // Enveloppe des deux cercles primitifs (z, y), parcourue par la chaîne ; deux rangées de maillons.
    const pts = [];
    for (let k = 0; k < 48; k++) { const q = (k / 48) * Math.PI * 2; pts.push([0.097 * Math.cos(q), 0.097 * Math.sin(q)], [zD + 0.049 * Math.cos(q), 0.049 * Math.sin(q)]); }
    const env = hull(pts).map(([z, y]) => [0, y, z]);
    const rangs = [-0.012, 0.012].map((dx) => at(S.tube(env, 0.008, 'darkSteel', { closed: true, seg: 140, tension: 0 }), [dx, 0, 0]));
    api.part('39', group(...rangs), [0, 0.2, -0.5]);
  }

  // 24 — broche d'entraînement (96-224) à pignon de 12 dents ; 4 — roulement 6016 côté transmission ; 5 — 6213 côté avant.
  api.part('24', group(
    at(cyl(0.032, 0.26, 'steel', { axis: 'x' }), [-0.01, 0, zD]),
    at(pignon(12, 0.049), [0, 0, zD]),
  ), [0, 0.2, 0.45]);
  api.part('4', at(S.bearing(0.0625, 0.04, 0.022), [xr + 0.03, 0, zD], [0, 0, Math.PI / 2]), [-0.35, 0, 0.2]);
  api.part('5', at(S.bearing(0.06, 0.0325, 0.023), [xf - 0.03, 0, zD], [0, 0, Math.PI / 2]), [0.35, 0, 0.2]);

  // 20 — logement de roulement inférieur (96-115) sur la face avant, bride Ø 330 ; 3 — roulement à contact
  // oblique 3222 ; 31 — vis CHC 1/2-13 × 3 (×8) de la bride.
  api.part('20', group(
    at(ring(0.165, 0.1, 0.025, 'grey', { axis: 'x' }), [xf + 0.0125, 0, 0]),
    at(ring(0.12, 0.1, 0.07, 'grey', { axis: 'x' }), [xf + 0.06, 0, 0]),
  ), [0.55, 0, 0]);
  api.part('3', at(S.bearing(0.1, 0.055, 0.07), [xf + 0.06, 0, 0], [0, 0, Math.PI / 2]), [0.8, 0, 0]);
  for (let k = 0; k < 8; k++) {
    const q = (k / 8) * Math.PI * 2 + Math.PI / 8;
    api.part('31', S.bolt(I(0.5), I(3), 'blackOxide', { axis: 'x', head: 'socket', pos: [xf + 0.025, Math.cos(q) * 0.14, Math.sin(q) * 0.14] }), [0.6, 0, 0]);
  }
  // 12 — manchon d'étanchéité inférieur ; 1 — bagues d'étanchéité (×2) ; 37 — joints toriques (×2).
  api.part('12', at(ring(0.066, 0.06, 0.05, 'chrome', { axis: 'x' }), [xf + 0.115, 0, 0]), [1.0, 0, 0]);
  for (const dx of [0.1, 0.125]) api.part('1', at(ring(0.1, 0.066, 0.012, 'rubber', { axis: 'x' }), [xf + dx, 0, 0]), [1.1, 0, 0]);
  for (const [x, R] of [[xf + 0.003, 0.165], [xf + 0.0955, 0.1]]) api.part('37', at(S.torus(R, 0.0018, 'rubber', { axis: 'x' }), [x, 0, 0]), [0.9, 0, 0]);
  // 19 — bague d'écartement large ; 21 — bague étroite (de part et d'autre du pignon mené).
  api.part('19', at(ring(0.08, 0.06, 0.03, 'steel', { axis: 'x' }), [0.045, 0, 0]), [0.3, 0.2, 0]);
  api.part('21', at(ring(0.08, 0.06, 0.012, 'steel', { axis: 'x' }), [-0.04, 0, 0]), [-0.3, 0.2, 0]);

  // 16 — logement de roulement supérieur (96-111) sur la face arrière ; 6 — roulement à rotule 23024 ;
  // 28 — vis 1/2-13 × 1-1/4 (×8) de la bride.
  api.part('16', group(
    at(ring(0.135, 0.09, 0.022, 'grey', { axis: 'x' }), [xr - 0.011, 0, 0]),
    at(ring(0.105, 0.09, 0.05, 'grey', { axis: 'x' }), [xr - 0.045, 0, 0]),
  ), [-0.55, 0, 0]);
  api.part('6', at(S.bearing(0.09, 0.06, 0.046), [xr - 0.045, 0, 0], [0, 0, Math.PI / 2]), [-0.8, 0, 0]);
  for (let k = 0; k < 8; k++) {
    const q = (k / 8) * Math.PI * 2;
    api.part('28', S.bolt(I(0.5), I(1.25), 'zinc', { axis: '-x', pos: [xr - 0.022, Math.cos(q) * 0.118, Math.sin(q) * 0.118] }), [-0.6, 0, 0]);
  }
  // 13 — manchon supérieur ; 2 — joints radiaux (×2) ; 15 — bague de poussée ; 7 / 8 — bagues de blocage
  // inférieure et supérieure (8 : 9 vis de pression 3/4 × 1, repère 25774 compris) ; 9 — chapeau de retenue ;
  // 29 — vis CHC 5/16-18 × 1-1/2 (×6) du chapeau ; 33 — vis de pression 1/2-13 (×2).
  api.part('13', at(ring(0.066, 0.06, 0.05, 'chrome', { axis: 'x' }), [xr - 0.1, 0, 0]), [-1.0, 0, 0]);
  for (const dx of [0.075, 0.09]) api.part('2', at(ring(0.09, 0.066, 0.012, 'rubber', { axis: 'x' }), [xr - dx, 0, 0]), [-1.1, 0, 0]);
  api.part('15', at(ring(0.085, 0.061, 0.02, 'steel', { axis: 'x' }), [xr - 0.13, 0, 0]), [-1.2, 0, 0]);
  api.part('7', at(ring(0.09, 0.061, 0.02, 'blackOxide', { axis: 'x' }), [xr - 0.15, 0, 0]), [-1.3, 0, 0]);
  api.part('8', group(
    at(ring(0.1, 0.061, 0.035, 'blackOxide', { axis: 'x' }), [xr - 0.178, 0, 0]),
    ...Array.from({ length: 9 }, (_, k) => { const q = (k / 9) * Math.PI * 2; return S.bolt(I(0.75), I(1), 'blackOxide', { axis: '-x', head: 'socket', pos: [xr - 0.196, Math.cos(q) * 0.08, Math.sin(q) * 0.08] }); }),
  ), [-1.45, 0, 0]);
  api.part('9', at(ring(0.1, 0.035, 0.022, 'grey', { axis: 'x' }), [xr - 0.215, 0, 0]), [-1.6, 0, 0]);
  for (let k = 0; k < 6; k++) {
    const q = (k / 6) * Math.PI * 2 + Math.PI / 6;
    api.part('29', S.bolt(I(0.3125), I(1.5), 'blackOxide', { axis: '-x', head: 'socket', pos: [xr - 0.226, Math.cos(q) * 0.085, Math.sin(q) * 0.085] }), [-1.7, 0, 0]);
  }
  for (const q of [0, Math.PI]) api.part('33', at(cyl(I(0.25), I(0.5), 'blackOxide', { axis: 'y' }), [xr - 0.178, Math.cos(q) * 0.1, Math.sin(q) * 0.1]), [-1.45, 0.2, 0]);

  // 18 — adaptateur de transmission (96-113) sur la face arrière, à la broche d'entraînement ; 30 — vis CHC 1/2-13 × 1 (×7).
  api.part('18', group(
    at(ring(0.13, 0.04, 0.025, 'grey', { axis: 'x' }), [xr - 0.0125, 0, zD]),
    at(ring(0.105, 0.04, 0.035, 'grey', { axis: 'x' }), [xr - 0.042, 0, zD]),
  ), [-0.5, 0, 0.1]);
  for (let k = 0; k < 7; k++) {
    const q = (k / 7) * Math.PI * 2;
    api.part('30', S.bolt(I(0.5), I(1), 'blackOxide', { axis: '-x', head: 'socket', pos: [xr - 0.025, Math.cos(q) * 0.115, zD + Math.sin(q) * 0.115] }), [-0.6, 0, 0.1]);
  }
  // 14 — couvercle de pompe (96-109) sur la face avant ; 27 — vis 3/8-16 × 1 (×8) ; 36 — joint torique ;
  // 32 — vis de pression 3/8-16 (×4) ; 25 — bouchon d'accès (96-125).
  api.part('14', at(cyl(0.08, 0.02, 'grey', { axis: 'x' }), [xf + 0.01, 0, zD]), [0.5, 0, 0.1]);
  for (let k = 0; k < 8; k++) {
    const q = (k / 8) * Math.PI * 2;
    api.part('27', S.bolt(I(0.375), I(1), 'zinc', { axis: 'x', pos: [xf + 0.02, Math.cos(q) * 0.066, zD + Math.sin(q) * 0.066] }), [0.6, 0, 0.1]);
  }
  api.part('36', at(S.torus(0.075, 0.0015, 'rubber', { axis: 'x' }), [xf + 0.001, 0, zD]), [0.4, 0, 0.1]);
  for (let k = 0; k < 4; k++) api.part('32', at(cyl(I(0.19), I(0.375), 'blackOxide', { axis: 'y' }), [xr - 0.03, 0.13 + 0.0, zD - 0.09 + k * 0.06]), [0, 0.3, 0]);
  api.part('25', at(cyl(0.03, 0.012, 'grey', { axis: 'z' }), [0, -0.12, zC + w / 2 + 0.006]), [0, 0, 0.3]);

  // 34 — graisseur 1/8-27 (logement supérieur) ; 35 — graisseur 1/4-28 (logement inférieur).
  api.part('34', at(cyl(0.005, 0.02, 'brass', { axis: 'y' }), [xr - 0.045, 0.115, 0]), [0, 0.2, 0]);
  api.part('35', at(cyl(0.005, 0.02, 'brass', { axis: 'y' }), [xf + 0.06, 0.13, 0]), [0, 0.2, 0]);

  // p. 9 — mandrin Boyles 12HH (liste à la page 9 du DR-0119) sur le nez cannelé de la broche.
  {
    const prof = [[0.04, 0], [0.17, 0], [0.17, 0.03], [0.16, 0.035], [0.16, 0.2], [0.17, 0.205], [0.17, 0.24], [0.12, 0.27], [0.06, 0.29], [0.04, 0.29]];
    // Corps noir, bague laiton à l'avant (photos de la MRI 4845).
    const g = group(lathe(prof, 'black', { axis: 'x', seg: 40 }));
    g.add(at(S.boltCircle(9, 0.14, I(0.5), I(0.5), 'zinc', { axis: 'x' }), [0.29, 0, 0]));
    g.add(at(ring(0.172, 0.16, 0.012, 'blackCast', { axis: 'x' }), [0.12, 0, 0]));
    g.add(at(ring(0.176, 0.12, 0.02, 'brass', { axis: 'x', seg: 40 }), [0.235, 0, 0]));
    api.part('p9', at(group(sousOu(api, 'P022', () => g)), [xf + 0.09, 0, 0]), [1.0, 0, 0]);
  }

  return { view: { dir: [0.8, 0.6, 1.0] } };
}
