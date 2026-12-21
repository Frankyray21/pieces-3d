// P026 — Système de tilt GA010 (page 26), repère foreuse, plaque à plat (position de transport).
// Plaque de tilt GA010 (rep. 1) : plaque percée au centre, deux oreilles pendantes à l'avant (±z) qui portent le
// trou du pin de base (TABLE_SUP.pivotTilt, dans les chapes de la table supérieure) et celui du pin de vérin
// (TILT.oreilleVerin). Twin slew drive HJ-031 (rep. 2) boulonné dessus, axe perpendiculaire à la plaque : carter à
// deux vis sans fin et deux moteurs hydrauliques, couronne tournante qui porte l'unité de retenue du mât (P016
// rep. 11). Vérins de tilt HJ-079 et HJ-078 (rep. 3 et 4), des chapes arrière de la table supérieure
// (TABLE_SUP.ancrageVerin) aux oreilles ; pins de vérin GA014 (rep. 5, 4) ; pins de base GA009 (rep. 6, 2).
// Cotes : TILT, TABLE_SUP (layout.js), OREILLE (_mat.js) ; formes [mesure] et diamètres [estimé] d'après la
// page 26 et la couverture. Éclaté comme la page : slew drive vers le haut, vérins vers l'arrière, pins de côté.
import { TILT, TABLE_SUP } from '../layout.js';
import { J, OREILLE, profilY, profilZ, hull, circle, arc, verin, pinZ } from './_mat.js';
import { enJaune } from '../peinture.js';

export default enJaune(P026);
function P026(api) {
  const S = api.S;
  const { at, group, cyl, lathe } = S;
  const { x: cx, z: cz } = TILT.axe, yT = TILT.plaqueTop, yB = yT - TILT.ep;
  const P = TABLE_SUP.pivotTilt, A = TABLE_SUP.ancrageVerin, O = TILT.oreilleVerin;

  // 1 — Plaque et oreilles.
  const w = [];
  {
    const R = TILT.slewR + 0.05, zf = OREILLE.z + 0.03, xf = P.x + 0.04;
    const out = [...arc([cx, cz], R, Math.PI * 0.62, Math.PI * 1.38, 16), [cx + 0.05, -zf - 0.03], [xf - 0.05, -zf], [xf, -zf + 0.05], [xf - 0.06, -0.16], [xf - 0.06, 0.16], [xf, zf - 0.05], [xf - 0.05, zf], [cx + 0.05, zf + 0.03]];
    const holes = [[cx, cz, 0.1]];
    for (let k = 0; k < 16; k++) holes.push([cx + (TILT.slewR - 0.025) * Math.cos(k * Math.PI / 8), cz + (TILT.slewR - 0.025) * Math.sin(k * Math.PI / 8), 0.007]);
    w.push(profilY(api, out, holes, TILT.ep, (yT + yB) / 2));
    for (const s of [-1, 1]) {
      const o = hull([[O.x - 0.1, yB], [P.x + 0.035, yB], ...circle([P.x, P.y], 0.045, 20), ...circle([O.x, O.y], 0.034, 16)]);
      w.push(profilZ(api, o, [[P.x, P.y, 0.0205], [O.x, O.y, 0.0125]], OREILLE.t, s * OREILLE.z));
    }
  }
  api.part('1', group(...w), [0, 0, 0]);

  // 2 — Twin slew drive : carter, couronne tournante, deux vis sans fin et leurs moteurs.
  {
    const R = TILT.slewR, h = TILT.slewTop - yT, g = [];
    g.push(lathe([[0.1, 0], [R, 0], [R, h * 0.62], [R - 0.02, h * 0.66], [0.1, h * 0.66], [0.1, 0]], 'castIron', { seg: 48, pos: [cx, yT, cz] }));
    g.push(lathe([[0.07, h * 0.5], [R - 0.045, h * 0.5], [R - 0.045, h - 0.004], [R - 0.05, h], [0.07, h], [0.07, h * 0.5]], 'darkSteel', { seg: 48, pos: [cx, yT, cz] }));
    g.push(S.boltCircle(16, R - 0.025, 0.012, 0.02, 'zinc', { pos: [cx, yT + h * 0.66, cz] }));
    for (const s of [-1, 1]) {
      const z = cz + s * (R - 0.03), y = yT + h * 0.36;
      g.push(cyl(0.045, 2 * R * 0.8, 'castIron', { axis: 'x', pos: [cx, y, z] }));
      g.push(cyl(0.05, 0.02, 'darkSteel', { axis: 'x', pos: [cx - R * 0.8 - 0.01, y, z] }));
      g.push(cyl(0.036, 0.13, 'black', { axis: 'x', pos: [cx - R * 0.8 - 0.085, y, z] }));
      g.push(at(S.fitting(0.012, 0.03, 'zinc'), [cx - R * 0.8 - 0.1, y + 0.04, z]));
    }
    api.part('2', group(...g), [0, 0.35, 0]);
  }
  // 3, 4 — Vérins de tilt (fond sur la table supérieure, tige sur l'oreille) ; 5 — pins de vérin ; 6 — pins de base.
  for (const s of [-1, 1]) {
    api.part(s > 0 ? '3' : '4', verin(api, [A.x, A.y], [O.x, O.y], s * O.z, 0.075, { rod: 0.3, mat: 'black' }), [-0.45, 0.05, s * 0.25]);
    api.part('5', pinZ(api, 0.0125, 0.08, [A.x, A.y, s * (A.z + 0.04)], s), [0, 0, s * 0.3]);
    api.part('5', pinZ(api, 0.0125, 0.075, [O.x, O.y, s * (O.z + 0.03)], s), [0, 0.1, s * 0.3]);
    api.part('6', pinZ(api, 0.02, 0.085, [P.x, P.y, s * (OREILLE.z + 0.04)], s), [0.1, 0, s * 0.35]);
  }
  return { view: { dir: [-0.8, 0.7, 1] } };
}
