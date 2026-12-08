// P089 — Pompe 1013338 : section de commande (1013338-A, manuel 2011076, pages 64 et 65).
// Repère de la pompe (voir P093) : origine sur l'axe de l'arbre à la face d'appui de la bride, x = axe de l'arbre.
// Bloc de commande posé sur la plage du dessus du couvercle arrière (P091), deux alésages de tiroirs parallèles à z :
// régulateur de pression (repères 3 à 7, alésage arrière) et détection de charge (8 à 13, alésage avant), bouchons
// réglables côté -z, bouchons 2 côté +z, quatre vis 15 verticales et quatre bagues d'étanchéité 14 au plan de joint.
// Le corps du bloc n'a pas de ligne dans la liste (il est l'ensemble 1013338-A) : objet de situation.
// Dimensions estimées à l'échelle de l'éclaté (bloc ≈ 130 × 55 × 50 mm). Hors tout : 0,19 × 0,07 × 0,06 m.
import { inch } from '../dim.js';
import { PO } from './P093.js';
import { bouchon } from './P093.js';

const I = inch;
export const CMD = { x: PO.xCa + 0.03, y0: PO.cote + 0.012, h: 0.05, w: 0.13, d: 0.055, z: -0.005 };

/** Corps du bloc de commande (forme aussi utilisée en secours). */
export function corpsCommande(api) {
  const { S } = api;
  const { at, group, box, cyl } = S;
  const { x, y0, h, w, d, z } = CMD, yc = y0 + h / 2;
  const g = group(
    box(d, h, w * 0.78, 'black', { r: 0.004, pos: [x, yc, z - w * 0.11] }),
    // Bossages ronds des deux alésages côté +z (dessin) et du bouchon de détection de charge côté -z.
    at(cyl(0.014, w * 0.24, 'black', { axis: 'z', seg: 28 }), [x - 0.01, yc + 0.009, z + w * 0.38]),
    at(cyl(0.014, w * 0.24, 'black', { axis: 'z', seg: 28 }), [x + 0.008, yc - 0.011, z + w * 0.38]),
    box(d * 0.6, h * 0.55, w * 0.2, 'black', { r: 0.003, pos: [x - 0.005, yc - 0.004, z + w * 0.35] }),
  );
  // Marque « X » (orifice de pilotage) suggérée par un petit lamage sur la face avant.
  g.add(at(cyl(0.006, 0.002, 'darkSteel', { axis: 'x', seg: 18 }), [x + d / 2 + 0.001, yc + 0.006, z - 0.01]));
  return g;
}

export default function P089(api) {
  const { S } = api;
  const { at, group, lathe, spring, torus, cyl } = S;
  const { x, y0, h, w, z } = CMD, yc = y0 + h / 2;
  api.add(corpsCommande(api));

  const zG = z - w / 2, zD = z + w / 2; // faces -z (réglages) et +z (bouchons)
  const A = { x: x - 0.01, y: yc + 0.009 }, B = { x: x + 0.008, y: yc - 0.011 }; // alésages : pression, détection de charge
  const Z = (o, b, zz, rot) => at(o, [b.x, b.y, zz], rot);
  const tiroir = () => lathe([[0, -0.03], [0.0055, -0.03], [0.0055, -0.02], [0.0042, -0.018], [0.0042, -0.006], [0.0055, -0.004], [0.0055, 0.008],
    [0.0042, 0.01], [0.0042, 0.02], [0.0055, 0.022], [0.0055, 0.03], [0, 0.03]], 'steel', { axis: 'z', seg: 20 });
  const guide = (r) => lathe([[0, -0.003], [r, -0.003], [r, 0], [r * 0.55, 0], [r * 0.55, 0.006], [0, 0.006]], 'steel', { axis: 'z', seg: 20 });
  const reglage = (r, l) => group(
    lathe([[0, 0], [r * 0.95, 0], ...S.thread(r, 0.001, l * 0.55, { pitch: r * 0.35, maxTurns: 5 }), [r * 1.25, l * 0.55], [r * 1.25, l * 0.75], [r * 0.6, l * 0.78], [r * 0.6, l], [0, l]], 'zinc', { axis: 'z', seg: 24 }),
    at(S.nut(r * 2.4, l * 0.18, 'zinc', { axis: 'z' }), [0, 0, l * 0.66]),
  );

  // Alésage arrière (régulateur de pression) : 3 tiroir, 4 guide, 5 / 6 ressorts, 7 bouchon de réglage.
  api.part('3', Z(tiroir(), A, z + 0.025), [0, 0, 0.12]);
  api.part('4', Z(guide(0.006), A, z - 0.012), [0, 0.04, -0.1]);
  api.part('5', Z(spring(0.0055, 0.0011, 0.026, 7, 'steel', { axis: 'z' }), A, z - 0.03), [0, 0.06, -0.15]);
  api.part('6', Z(spring(0.0033, 0.0008, 0.024, 8, 'steel', { axis: 'z' }), A, z - 0.03), [0, 0.06, -0.11]);
  api.part('7', Z(reglage(0.0075, 0.03), A, zG + 0.012, [Math.PI, 0, 0]), [0, 0.06, -0.22]);
  // Alésage avant (détection de charge) : 8 tiroir, 9 guide, 10 / 11 ressorts, 12 bouchon de réglage, 13 joint.
  api.part('8', Z(tiroir(), B, z + 0.025), [0, -0.02, 0.16]);
  api.part('9', Z(guide(0.0075), B, z - 0.012), [0, -0.02, -0.1]);
  api.part('10', Z(spring(0.0068, 0.0014, 0.028, 6, 'steel', { axis: 'z' }), B, z - 0.032), [0, -0.02, -0.16]);
  api.part('11', Z(spring(0.004, 0.0009, 0.026, 8, 'steel', { axis: 'z' }), B, z - 0.032), [0, -0.02, -0.12]);
  api.part('12', Z(reglage(0.0095, 0.036), B, zG + 0.012, [Math.PI, 0, 0]), [0, -0.02, -0.26]);
  api.part('13', Z(torus(0.0095, 0.0012, 'rubber', { axis: 'z' }), B, zG - 0.001), [0, -0.02, -0.19]);

  // 2 — bouchons 1016939 (×4) : deux au bout +z des alésages, un sur le dessus, un sur la face avant.
  const bz = (b) => at(group(at(bouchon(api, I(0.4375)), [0, 0, 0], [Math.PI / 2, 0, 0])), [b.x, b.y, zD + 0.006]);
  api.part('2', bz(A), [0, 0, 0.1]);
  api.part('2', bz(B), [0, 0, 0.1]);
  api.part('2', at(bouchon(api, I(0.4375)), [x - 0.012, y0 + h, z + 0.025]), [0, 0.08, 0]);
  api.part('2', at(group(at(bouchon(api, I(0.4375)), [0, 0, 0], [0, 0, -Math.PI / 2])), [x + 0.0275, yc - 0.004, z - 0.03]), [0.08, 0, 0]);

  // 1 — vis de pression 1016938 (×2) sur le dessus (orifices de calibrage).
  for (const dz of [-0.005, 0.009]) api.part('1', at(cyl(0.0032, 0.006, 'blackOxide', { seg: 12 }), [x + 0.012, y0 + h - 0.002, z + dz]), [0, 0.06, 0]);

  // 15 — vis CHC 1016951 (×4) verticales aux coins du bloc ; 14 — bagues d'étanchéité 1014442 (×4) au plan de joint.
  for (const [dx, dz] of [[-0.018, -0.045], [0.018, -0.045], [-0.018, 0.035], [0.018, 0.035]]) {
    api.part('15', S.bolt(I(0.3125), h + 0.02, 'blackOxide', { head: 'socket', pos: [x + dx, y0 + h, z + dz] }), [0, 0.14, 0]);
  }
  for (const [dx, dz] of [[-0.008, -0.02], [0.008, -0.02], [-0.008, 0.0], [0.008, 0.012]]) {
    api.part('14', at(S.ring(0.004, 0.0024, 0.0015, 'rubber', { seg: 16 }), [x + dx, y0 + 0.0007, z + dz]), [0, -0.05, 0]);
  }
  return { view: { dir: [0.9, 0.7, 0.8] } };
}
