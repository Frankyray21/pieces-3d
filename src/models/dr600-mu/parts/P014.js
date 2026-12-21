// P014 — Table de rotation supérieure GA013 (page 14 ; GA002 à la page 2), repère foreuse, coulisse rentrée.
// Elle coulisse le long de X sur la table inférieure (P015) : ses plaques d'usure supérieures (rep. 2, 4) glissent
// sur celles des longerons extérieurs ; de chaque côté, deux supports en L (rep. 3 à droite, rep. 4 à gauche)
// passent sous l'aile du longeron avec une plaque d'usure latérale (rep. 5 à gauche, rep. 6 à droite) et une
// plaque d'usure inférieure (rep. 7). Mécano-soudé (rep. 1) : deux longerons, platelage, chapes avant des pins de
// base du tilt (TABLE_SUP.pivotTilt), chapes arrière des vérins de tilt (TABLE_SUP.ancrageVerin), deux montants
// perforés et équerres du dessus (page 14). Attaches de bras GP0017 (rep. 8, 2) sous le platelage : les bras
// courts de la table inférieure (P015 rep. 4) s'y fixent.
// Cotes : TABLE_SUP (layout.js), GLISS, OREILLE, BRAS (_mat.js) ; sections [estimé] d'après la page 14.
// Éclaté comme la page : plaques d'usure et supports vers le bas, attaches plus bas encore.
import { TABLE_SUP as T } from '../layout.js';
import { J, GLISS as G, OREILLE, BRAS, bx, profilZ, hull, circle } from './_mat.js';
import { enJaune } from '../peinture.js';

export default enJaune(P014);
function P014(api) {
  const S = api.S;
  const { at, group, cyl } = S;
  const y0 = T.y0 + G.usure; // dessous des longerons
  const yL = T.y0 + 0.062; // dessus des longerons
  const yD = T.top - 0.03; // dessous du platelage
  const xa = T.x0 + 0.03, xb = T.x1 - 0.17, zD = 0.3;
  const w = [];
  for (const s of [-1, 1]) {
    w.push(bx(api, [xa, y0, s * 0.2], [xb, yL, s * (G.zExt - 0.015)]));
    w.push(bx(api, [xa + 0.02, yL, s * 0.2], [xb - 0.02, yD, s * 0.215]));
    w.push(bx(api, [xa + 0.02, yL, s * (zD - 0.015)], [xb - 0.02, yD, s * zD]));
    // Chapes des pins de base du tilt (à l'avant) et des vérins de tilt (à l'arrière).
    const P = T.pivotTilt, A = T.ancrageVerin;
    for (const d of [-1, 1]) {
      const z = s * (OREILLE.z + d * (OREILLE.t / 2 + 0.0095));
      w.push(profilZ(api, hull([[xb - 0.12, y0], [P.x + 0.03, y0], [xb - 0.12, yL], ...circle([P.x, P.y], 0.045, 20)]), [[P.x, P.y, 0.0205]], 0.015, z));
      w.push(profilZ(api, hull([[A.x - 0.05, yL - 0.005], [A.x + 0.05, yL - 0.005], ...circle([A.x, A.y], 0.03, 16)]), [[A.x, A.y, 0.0125]], 0.012, s * (A.z + d * 0.031)));
    }
  }
  // Platelage percé, traverses d'about.
  {
    const holes = [];
    for (let i = 0; i < 6; i++) for (const z of [-0.24, -0.12, 0.12, 0.24]) holes.push([xa + 0.1 + i * 0.17, z, 0.007]);
    w.push(at(S.plate(xb - xa, 2 * zD, T.top - yD, J, { holes: holes.map(([x, z, r]) => [x - (xa + xb) / 2, z, r]), r: 0.01 }), [(xa + xb) / 2, (T.top + yD) / 2, 0]));
    for (const x of [xa, xb - 0.012]) w.push(bx(api, [x, y0 + 0.01, -0.2], [x + 0.012, yD, 0.2]));
  }
  // Dessus (page 14) : deux montants perforés, deux équerres, bornier.
  for (const s of [-1, 1]) {
    const x = xa + 0.1, holes = [];
    for (let k = 0; k < 6; k++) holes.push([x, T.top + 0.035 + k * 0.03, 0.008]);
    w.push(profilZ(api, [[x - 0.025, T.top], [x + 0.025, T.top], [x + 0.025, T.top + 0.21], [x - 0.025, T.top + 0.21]], holes, 0.008, s * 0.26));
    w.push(bx(api, [xa + 0.3, T.top, s * 0.2], [xa + 0.34, T.top + 0.006, s * 0.25]), bx(api, [xa + 0.3, T.top, s * 0.2], [xa + 0.306, T.top + 0.05, s * 0.25]));
  }
  w.push(bx(api, [xa + 0.5, T.top, -0.05], [xa + 0.62, T.top + 0.025, 0.05], 'darkSteel'));
  api.part('1', group(...w), [0, 0.12, 0]);

  const L = 0.26;
  let n = 0;
  for (const s of [-1, 1]) for (const x of G.coins) {
    const e = (dy) => [x < 1.4 ? -0.12 : 0.12, dy, s * 0.22];
    // 2 — Plaque d'usure supérieure (sur l'aile du longeron extérieur de la table inférieure).
    api.part('2', bx(api, [x - L / 2, T.y0, s * G.aile[0]], [x + L / 2, y0, s * G.aile[1]], 'brass', 0.001), e(-0.1));
    // 3 / 4 — Support en L (droite / gauche) ; 6 / 5 — plaque latérale ; 7 — plaque inférieure.
    const yLip = G.yRail - G.aileT - 0.012;
    const sup = group(
      bx(api, [x - L / 2 - 0.01, yLip - 0.02, s * (G.aile[1] + 0.008)], [x + L / 2 + 0.01, y0, s * G.zExt]),
      bx(api, [x - L / 2 - 0.01, yLip - 0.02, s * (G.ame[1] + 0.006)], [x + L / 2 + 0.01, yLip, s * G.zExt]),
    );
    for (const dx of [-0.08, 0, 0.08]) sup.add(S.bolt(0.012, 0.03, 'zinc', { axis: s > 0 ? 'z' : '-z', pos: [x + dx, (yLip + y0) / 2 + 0.005, s * G.zExt], washer: true }));
    api.part(s > 0 ? '3' : '4', sup, e(-0.22));
    api.part(s > 0 ? '6' : '5', bx(api, [x - L / 2, yLip + 0.002, s * G.aile[1]], [x + L / 2, y0 - 0.001, s * (G.aile[1] + 0.008)], 'brass', 0.001), e(-0.16));
    api.part('7', bx(api, [x - L / 2, yLip, s * (G.ame[1] + 0.008)], [x + L / 2, G.yRail - G.aileT, s * G.aile[1]], 'brass', 0.001), e(-0.3));
    n++;
  }
  // 8 — Attaches de bras (té sous le platelage).
  const xT = BRAS.x0 + BRAS.court;
  for (const s of [-1, 1]) {
    api.part('8', group(
      bx(api, [xT - 0.05, yD - 0.01, s * BRAS.z - 0.04], [xT + 0.05, yD, s * BRAS.z + 0.04]),
      profilZ(api, hull([[xT - 0.022, yD - 0.01], [xT + 0.022, yD - 0.01], ...circle([xT, BRAS.y], 0.022, 16)]), [[xT, BRAS.y, 0.009]], 0.02, s * BRAS.z),
    ), [0, -0.42, 0]);
  }
  return { view: { dir: [-0.8, 0.7, 1] } };
}
