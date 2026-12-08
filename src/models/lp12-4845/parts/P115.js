// P115 — Module PVAS 157B8001 (manuel 2011076, pages 90 et 91) : tirants d'assemblage du distributeur de
// commande 1007088 (P101) et joints toriques des faces d'empilage.
// Repère du distributeur (voir P109.js) : empilage selon x, de la face extérieure de la plaque d'extrémité
// (x = −0,048) à celle de la section d'entrée (x = 0,073) ; le parent l'insère sans déplacement.
// Dessin de la page 90 : trois tirants (3) à écrous (1, six-pans de 13, 2,2 daNm) et rondelles (2) aux deux
// bouts ; entre section d'entrée et corps PVB : quatre joints (6), deux petits joints (4) et le joint (7) ;
// entre corps PVB et plaque d'extrémité : deux joints (6), deux petits joints (4) et le joint oblong (5).
// Cotes : tirants M8 × 140 (désignation) ; écrous M8 de 13 (coté), rondelles Ø 16 × 1,6 ; joints : (6) Ø 15 ×
// 1,8, (4) Ø 6 × 1,5, (7) Ø 8 × 1,6, (5) 32 × 9 × 1,8 (estimés à l'échelle du dessin, canaux de P109.js).
// Hors tout ≈ 0,14 × 0,1 × 0,09 m.
import { PVG, CANAUX, joint } from './P109.js';

export default function P115(api) {
  const { S } = api;
  const { at, lathe, nut, washer } = S;
  const x0 = PVG.xe - PVG.te / 2, x1 = PVG.xi + PVG.ti / 2; // faces extérieures
  const xm = (x0 + x1) / 2, Lt = 0.14;

  // 3 — tirants M8 × 140 filetés aux deux bouts ; 2 — rondelles ; 1 — écrous (deux par tirant).
  for (const [y, z] of PVG.tirants) {
    const r = 0.004, a = -Lt / 2, b = Lt / 2;
    const prof = [[0, a], ...S.thread(r, a, a + 0.024, { maxTurns: 12 }), [r * 0.93, a + 0.025], [r * 0.93, b - 0.025], ...S.thread(r, b - 0.024, b, { maxTurns: 12, chamferBottom: false }), [r * 0.8, b], [0, b]];
    api.part('3', at(lathe(prof, 'zinc', { seg: 14, axis: 'x' }), [xm, y, z]), [-0.13, 0, 0]);
    for (const [s, xf] of [[1, x1], [-1, x0]]) {
      api.part('2', washer(0.008, 0.0043, 0.0016, 'zinc', { axis: 'x', pos: [xf + s * 0.0008, y, z] }), [s > 0 ? 0.05 : -0.16, 0, 0]);
      api.part('1', nut(0.013, 0.0065, 'zinc', { axis: 'x', pos: [xf + s * (0.0016 + 0.00325), y, z] }), [s > 0 ? 0.07 : -0.18, 0, 0]);
    }
  }

  // Joints des deux faces d'empilage (x = +0,024 : entrée / PVB ; x = −0,024 : PVB / plaque d'extrémité).
  const xa = PVG.t / 2, xb = -PVG.t / 2;
  const [cP, cT1, cT2, cLS, cp1, cp2, c7] = CANAUX;
  // 6 — quatre côté entrée (P, T, T, LS), deux côté plaque d'extrémité (T, T).
  for (const [y, z] of [cP, cT1, cT2, cLS]) api.part('6', joint(api, 0.0075, 0.0018, [xa, y, z], 'x'), [0.04, 0, 0]);
  for (const [y, z] of [cT1, cT2]) api.part('6', joint(api, 0.0075, 0.0018, [xb, y, z], 'x'), [-0.04, 0, 0]);
  // 4 — petits joints des canaux pilotes, deux par face.
  for (const xf of [xa, xb]) for (const [y, z] of [cp1, cp2]) api.part('4', joint(api, 0.003, 0.0015, [xf, y, z], 'x'), [Math.sign(xf) * 0.03, 0, 0]);
  // 7 — joint du canal de pilotage côté entrée.
  api.part('7', joint(api, 0.004, 0.0016, [xa, c7[0], c7[1]], 'x'), [0.035, 0, 0]);
  // 5 — joint oblong autour du canal LS côté plaque d'extrémité.
  {
    const pts = [];
    const R = 0.0045, Lo = 0.023;
    for (let i = 0; i < 40; i++) {
      const u = (i / 40) * Math.PI * 2;
      const c = Math.cos(u), s = Math.sin(u);
      pts.push([xb, cLS[0] + Math.sign(c) * Lo / 2 + c * R, cLS[1] + s * R]);
    }
    api.part('5', S.tube(pts, 0.0009, 'rubber', { closed: true, ends: 'none', seg: 80, radial: 8, tension: 0.3 }), [-0.035, 0, 0]);
  }
  return { view: { dir: [1, 0.6, 1] } };
}
