// P219 — Installation des cales de roue 628-3121 (manuel 2011076, pages 194 et 195).
// Montage posé sur le porteur : construit dans le repère du porteur (dim.js : origine au sol sous l'axe
// d'articulation, x vers l'avant, z vers la droite), à la place du bloc du repère 26 de P028 : deux porte-cales
// sur la face arrière de la cabine (x = AR.cab.x0), à z = ±0,48 m, les cales couchées dedans.
// Le dessin du manuel (détails A et C) est celui de la machine MPV ; la disposition sur la LP12 suit les photos de
// la MRI 4845 (vue arrière, vue de trois quarts droite) : platine inox verticale boulonnée au bas de la face
// arrière, goussets rouges, auge inox inclinée (≈ 40°) ouverte vers le haut et l'extérieur, deux tiges de
// retenue, cale en alu à face creuse.
// Cotes : vis BHCS 3/8-16 × 1-1/4 et rondelles 3/8 (désignations) ; cale et auge du commerce (≈ 0,30 × 0,15 ×
// 0,17 m) estimées sur les photos ; platine 0,17 × 0,30 m. Hors tout par porte-cale ≈ 0,27 (x) × 0,56 (y) ×
// 0,19 (z) m ; ensemble 0,27 × 0,56 × 1,15 m.
import { inch } from '../dim.js';
import { AR } from './P028.js';
import { M } from '../outils.js';

export const CALES = { z: 0.48, y: 0.95, pente: (40 * Math.PI) / 180 };

export default function P219(api) {
  const { S } = api;
  const { at, group, box, cyl, extrude, rod } = S;
  const x0 = AR.cab.x0;
  const { pente: a } = CALES;
  const tp = 0.006, wp = 0.17;
  // Repère d'un porte-cale (u vers l'arrière, hors de la face ; v vers le haut ; w selon z) → porteur.
  const place = (o, s) => at(o, [x0, CALES.y, s * CALES.z], [0, Math.PI, 0]);
  // Point de l'auge (s le long de la pente, n normale à la pente) dans le repère (u, v).
  const ca = Math.cos(a), sa = Math.sin(a);
  const auge = (o) => at(o, [0.016, 0.02, 0], [0, 0, a]);
  const P = (s, n) => [0.016 + s * ca - n * sa, 0.02 + s * sa + n * ca];

  for (const s of [-1, 1]) {
    const ex = (k) => [-0.25 * k, 0.05 * k, s * 0.12 * k];

    // 1 — support de montage 628-3123 : platine inox verticale (trous des vis), goussets triangulaires rouges sous
    //     l'assise inclinée, assise pliée.
    {
      const g = group();
      g.add(at(extrude([[-wp / 2, -0.26], [wp / 2, -0.26], [wp / 2, 0.06], [-wp / 2, 0.06]], tp, M.inox,
        { holes: [[-0.06, -0.21, inch(0.2)], [0.06, -0.21, inch(0.2)], [-0.06, 0.0, inch(0.2)], [0.06, 0.0, inch(0.2)]] }),
      [tp / 2, 0, 0], [0, Math.PI / 2, 0]));
      const [ue, ve] = P(0.3, -0.01);
      for (const k of [-1, 1]) {
        g.add(at(extrude([[tp, -0.04], [tp, 0.02], [ue, ve], [ue - 0.05, ve - 0.015]], 0.008, 'red'), [0, 0, k * (wp / 2 - 0.006)]));
      }
      g.add(auge(group(box(0.3, 0.006, wp, 'red', { pos: [0.15, -0.006, 0] }))));
      api.part('1', place(g, s), ex(1));
    }

    // 3 — porte-cale 1011321 : auge inox (fond, joues évasées, butée basse), deux tiges de retenue.
    {
      const g = group();
      const L = 0.3, wa = 0.15;
      g.add(box(L, 0.003, wa, M.inox, { pos: [L / 2, 0.0015, 0] }));
      for (const k of [-1, 1]) {
        const joue = extrude([[0, 0], [L, 0], [L, 0.08], [0.04, 0.12], [0, 0.12]], 0.003, M.inox);
        g.add(at(joue, [0, 0, k * (wa / 2 + 0.002)], [k * 0.18, 0, 0]));
      }
      g.add(box(0.003, 0.15, wa, M.inox, { pos: [0.0015, 0.075, 0] }));
      // Arceaux de retenue : partent du haut de la butée, longent la pente au-dessus de la cale, redescendent
      // sur le bord des joues.
      for (const k of [-1, 1]) {
        g.add(S.tube([[0.004, 0.15, k * 0.05], [0.2, 0.15, k * 0.05], [0.25, 0.1, k * 0.06], [0.25, 0.085, k * 0.07]], 0.006, M.inox, { sharp: true, seg: 3 }));
      }
      api.part('3', place(group(auge(g)), s), ex(1.6));
    }

    // 2 — cale de roue 1011320 : coin en alu à face creuse (épouse le pneu), nervures, poignée découpée.
    {
      // Profil : semelle, talon haut côté butée, face creuse (courbe de Bézier rentrante) jusqu'au nez mince.
      const prof = [[0, 0], [0.3, 0], [0.3, 0.018]];
      for (let k = 1; k < 12; k++) {
        const t = k / 12, m = 1 - t;
        prof.push([m * m * 0.3 + 2 * m * t * 0.12 + t * t * 0.02, m * m * 0.018 + 2 * m * t * 0.05 + t * t * 0.16]);
      }
      prof.push([0.02, 0.16], [0, 0.155]);
      const corps = extrude(prof, 0.13, M.alu, { bevel: 0.003 });
      api.part('2', place(group(auge(group(at(corps, [0, 0.003, 0])))), s), ex(2.2));
    }

    // 4 — vis BHCS-0.375NC × 1.250 (×4 par côté) et 5 — rondelles plates 3/8 (×4 par côté), têtes côté platine.
    for (const [w, v] of [[-0.06, -0.21], [0.06, -0.21], [-0.06, 0.0], [0.06, 0.0]]) {
      const ub = tp + inch(0.065);
      api.part('5', place(at(S.washer(inch(0.406), inch(0.203), inch(0.065), 'zinc', { axis: 'x' }), [tp + inch(0.0325), v, w]), s), ex(0.7));
      api.part('4', place(S.bolt(inch(0.375), inch(1.25), 'zinc', { axis: 'x', head: 'button', pos: [ub, v, w] }), s), ex(0.9));
    }
  }
  return { view: { dir: [-1, 0.5, 0.8] } };
}
