// P113 — Couvercle PVMD 157B0001 (manuel 2011076, pages 88 et 89) : couvercle de commande mécanique, vissé sur
// le flanc du corps PVB opposé au levier ; il ferme l'alésage du tiroir côté bouchon.
// Repère du distributeur (voir P109.js) : flanc du corps en y = −0,055, axe du tiroir en z = 0,004 ; le parent
// (P101) l'insère sans déplacement.
// Dessin de la page 88 : couvercle (23) à quatre trous, poche intérieure en goutte bordée d'un joint torique
// moulé à sa forme (21), petit joint torique d'un canal (22), quatre vis (24).
// Cotes : semelle 44 × 80 × 12 mm, dôme Ø 32 sur 18 mm (le couvercle dépasse de 30 mm sous le corps à l'échelle
// de la page 76) ; vis CHC M5 × 30 (estimé, même vis 681X1864 que l'embase du levier P103) ; joint 21 de corde
// 1,8 mm, joint 22 (633B1809) Ø 6 × 1,5 (estimés). Hors tout ≈ 0,044 × 0,036 × 0,08 m.
import { PVG, joint, visCHC } from './P109.js';

/** Contour de la poche en goutte (x, z), pointe vers +z ; dec : décalage vers l'extérieur. */
export function goutte(dec = 0) {
  const r = 0.0145 + dec, zc = -0.004, d = 0.032;
  const a = Math.acos(r / d);
  const pts = [];
  const n = 28;
  for (let i = 0; i <= n; i++) {
    const f = a + ((2 * Math.PI - 2 * a) * i) / n;
    pts.push([r * Math.sin(f), zc + r * Math.cos(f)]);
  }
  pts.push([0, zc + d + dec * 0.3]);
  return pts;
}

export const PVMD = { x: 0.044, z0: -0.035, z1: 0.045, t: 0.012, vis: [[-0.016, -0.028], [0.016, -0.028], [-0.016, 0.038], [0.016, 0.038]] };

export default function P113(api) {
  const { S } = api;
  const { at, group, extrude, lathe } = S;
  const y0 = -PVG.L / 2;
  const { x: w, z0, z1, t, vis } = PVMD;
  const zm = (z0 + z1) / 2, h = z1 - z0;
  const rect = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  const mat = 'castAlu';

  // 23 — couvercle : partie intérieure percée de la poche en goutte et des quatre trous, fond plein, dôme
  // au-dessus du bout du tiroir. Extrusions dans le plan (x, −z) posées le long de −y.
  {
    const trous = vis.map(([x, z]) => [x, z - zm, 0.0029]);
    const poche = goutte().map(([x, z]) => [x, z - zm]);
    const inner = extrude(rect, 0.005, mat, { holes: [...trous, poche] });
    const outer = extrude(rect, t - 0.0035, mat, { holes: trous });
    const g = group(
      at(inner, [0, y0 - 0.0025, zm], [Math.PI / 2, 0, 0]),
      at(outer, [0, y0 - 0.0035 - (t - 0.0035) / 2, zm], [Math.PI / 2, 0, 0]),
      // Dôme du ressort / bouchon de tiroir, congé au pied.
      at(lathe([[0, 0], [0.0175, 0], [0.016, 0.003], [0.016, 0.013], [0.013, 0.0175], [0, 0.018]], mat, { seg: 32, axis: '-y' }), [0, y0 - t, PVG.zs]),
      // Fond de poche (sombre) et lamages des vis.
      at(extrude(goutte(), 0.0003, 'blackOxide'), [0, y0 - 0.0033, 0], [Math.PI / 2, 0, 0]),
    );
    for (const [x, z] of vis) g.add(S.ring(0.0048, 0.0029, 0.0008, 'darkSteel', { seg: 18, pos: [x, y0 - t - 0.0004, z] }));
    api.part('23', g, [0, -0.06, 0]);
  }

  // 21 — joint torique moulé en goutte, dans la gorge qui borde la poche.
  {
    const pts = goutte(0.0016).map(([x, z]) => [x, y0 - 0.0009, z]);
    api.part('21', S.tube(pts, 0.0009, 'rubber', { closed: true, ends: 'none', seg: 80, radial: 8, tension: 0.2 }), [0, -0.035, 0]);
  }

  // 22 — petit joint torique d'un canal (pointe de la goutte, côté orifices).
  api.part('22', joint(api, 0.0032, 0.0015, [0.0, y0 - 0.0008, 0.034]), [0, -0.025, 0.012]);

  // 24 — vis CHC (×4) au travers du couvercle, têtes sur la face extérieure.
  for (const [x, z] of vis) api.part('24', at(visCHC(api, 0.005, 0.03), [x, y0 - t, z], [Math.PI, 0, 0]), [0, -0.1, 0]);

  return { view: { dir: [0.8, -0.6, 1] } };
}
