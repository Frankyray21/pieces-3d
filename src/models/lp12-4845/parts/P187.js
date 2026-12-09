// P187 — Vérins de direction 626-0514 « Steer Cylinders Installation LP12 » (manuel 2011076, pages 162 et 163).
// Montage posé sur le porteur, dans le repère du porteur (dim.js : origine au sol sous l'axe d'articulation, x vers
// l'avant, y vers le haut, z vers la droite) : il remplace le bloc du repère 17 de P028 sans rien déplacer.
// Places (P028, coupe A-A de la page 162) : un vérin de chaque côté de l'articulation, œil de fond dans la chape du
// cadre motorisé en A = (-0,68 ; RAIL - 0,06 ; ±0,30), œil de tige dans la chape de l'âme de l'embase du cadre
// avant (P003) en B = (0,03 ; RAIL - 0,06 ; ±0,34),
// soit 0,711 m d'axe à axe (vérin P189 à mi-course) ; axes de vérin verticaux, orifices sur le dessus.
// Axes P195 (bride dessus) : chapes de 3/4 po écartées de 1,6 po (estimé), deux vis 5/8-11 × 1 GR5 et rondelles
// Grower par axe (8 vis pour 4 axes ; la bride a quatre trous). Raccords 202702-8-8 (droits JIC -8 / ORB -8) dans
// les orifices des vérins (connexion A), plaque de traversée 625-7708 derrière l'axe d'articulation haut, sur le
// caisson du cadre motorisé, avec deux tés de traversée 203002-8-8 (connexion B, détail B) ; quatre boyaux -6
// (H06-HHH-032) croisés : chaque té alimente le fond d'un vérin et la tige de l'autre (note du dessin).
// Hors tout : x -0,74 → 0,17 ; y RAIL - 0,12 → RAIL + 0,26 ; z ±0,40.
import { RAIL, inch } from '../dim.js';
import { sousOu } from '../outils.js';
import { verinSecours } from './P189.js';
import { AXE, corpsAxe } from './P195.js';
import { VD } from './P191.js';

const I = inch;
const Y = RAIL - 0.06;
/** Œils des vérins (côté s = -1 gauche, +1 droite) : A fond, B tige. */
export const VERINS = [-1, 1].map((s) => ({ s, A: [-0.68, Y, s * 0.3], B: [0.03, Y, s * 0.34] }));

export default function P187(api) {
  const { S } = api;
  const { at, group, box, fitting } = S;
  const yF = I(0.8 + 0.75); // dessous de la bride : dessus de la chape haute

  // Pose d'un objet exprimé dans le repère du vérin (origine à l'œil de fond, x vers l'œil de tige).
  const pose = ({ A, B }, obj) => {
    const dx = B[0] - A[0], dz = B[2] - A[2];
    return at(group(obj), A, [0, -Math.atan2(dz, dx), 0]);
  };
  const local = ({ A, B }, p) => {
    const dx = B[0] - A[0], dz = B[2] - A[2], L = Math.hypot(dx, dz);
    return [A[0] + (p[0] * dx) / L - (p[2] * dz) / L, A[1] + p[1], A[2] + (p[0] * dz) / L + (p[2] * dx) / L];
  };

  // 1 — vérins hydrauliques 815-0217 (P189), ×2.
  for (const v of VERINS) api.part('1', pose(v, sousOu(api, 'P189', () => verinSecours(api))), [0, 0.3, v.s * 0.3]);

  // 2 — axes 626-1027 (P195, REF) : les quatre axes des œils, bride sur la chape haute.
  // 3 / 4 — vis 5/8-11 × 1 GR5 et rondelles Grower 5/8 : deux par axe, en diagonale.
  const axes = group();
  for (const v of VERINS) {
    for (const P of [v.A, v.B]) {
      axes.add(at(group(sousOu(api, 'P195', () => corpsAxe(api))), [P[0], P[1] + yF, P[2]]));
      for (const k of [0, 2]) {
        const q = Math.PI / 4 + (k * Math.PI) / 2 + (v.s > 0 ? Math.PI / 2 : 0);
        const p = [P[0] + Math.cos(q) * AXE.rc, P[1] + yF + AXE.t, P[2] + Math.sin(q) * AXE.rc];
        api.part('4', at(S.ring(I(0.52), I(0.33), I(0.16), 'zinc', { seg: 20 }), [p[0], p[1] + I(0.08), p[2]]), [0, 0.18, 0]);
        api.part('3', S.bolt(I(0.625), I(1.0), 'zinc', { pos: [p[0], p[1] + I(0.16), p[2]] }), [0, 0.26, 0]);
      }
    }
  }
  api.part('2', axes, [0, 0.12, 0], { labelAt: [VERINS[1].B[0], VERINS[1].B[1] + yF, VERINS[1].B[2]] });

  // 5 — raccords 202702-8-8 dans les deux orifices de chaque vérin (bloc d'orifices du tube, P191).
  const yP = I(VD.tube / 2 + 1.0), xs = [I(3.75), I(4.85)];
  const bouts = []; // extrémités des raccords (départ des boyaux), par vérin : [fond, tige]
  for (const v of VERINS) {
    const b = [];
    for (const x of xs) {
      api.part('5', pose(v, at(fitting(I(0.72), I(1.5), 'zinc'), [x, yP + I(0.98), 0])), [0, 0.15, 0]);
      b.push(local(v, [x, yP + I(1.9), 0]));
    }
    bouts.push(b);
  }

  // 6 — plaque de traversée 625-7708 : tôle debout sur le caisson du cadre motorisé, derrière l'axe haut.
  const xPl = -0.4, yPl = RAIL + I(5.9), hPl = 0.1, wPl = 0.14, tPl = I(0.375);
  const yT = [yPl + 0.07, yPl + 0.035];
  const pl = S.extrude([[-wPl / 2, 0], [wPl / 2, 0], [wPl / 2, hPl], [-wPl / 2, hPl]], tPl, 'red',
    { holes: [...yT.map((y) => [0, y - yPl, I(0.45)]), [-0.05, 0.08, I(0.2)], [0.05, 0.08, I(0.2)]] });
  api.part('6', group(
    at(pl, [xPl, yPl, 0], [0, -Math.PI / 2, 0]),
    S.box(0.05, I(0.375), wPl, 'red', { pos: [xPl - 0.025, yPl + I(0.19), 0] }),
    S.weld([[xPl - tPl / 2, yPl + 0.002, -wPl / 2], [xPl - tPl / 2, yPl + 0.002, wPl / 2]], 0.006, 'red'),
  ), [-0.15, 0.1, 0]);

  // 7 — tés de traversée 203002-8-8 (×2) : écrou de blocage sur la plaque, sortie vers l'avant (ligne de la valve de
  // direction), deux branches vers les vérins (connexion B).
  const tes = [];
  yT.forEach((y, i) => {
    const xb = xPl - tPl / 2 - I(0.55);
    const g = group(
      box(I(0.95), I(0.95), I(0.95), 'zinc', { r: 0.002, pos: [xb, y, 0] }),
      at(fitting(I(0.72), I(1.6), 'zinc', { axis: 'x' }), [xb + I(0.95), y, 0]),
      at(S.nut(I(1.25), I(0.3), 'zinc', { axis: 'x' }), [xPl + tPl / 2 + I(0.16), y, 0]),
      at(fitting(I(0.72), I(1.3), 'zinc', { axis: 'z' }), [xb, y, I(0.7)]),
      at(fitting(I(0.72), I(1.3), 'zinc', { axis: 'z' }), [xb, y, -I(0.7)], [0, Math.PI, 0]),
    );
    api.part('7', g, [-0.12, 0.05 + i * 0.04, 0]);
    tes.push([[xb, y, I(1.45)], [xb, y, -I(1.45)]]);
  });

  // 8 — boyaux -6 (REF) : té haut → fond du vérin droit et tige du vérin gauche ; té bas → l'inverse.
  const [g0, d0] = [bouts[0], bouts[1]];
  const liaisons = [[tes[0][1], g0[1]], [tes[0][0], d0[0]], [tes[1][1], g0[0]], [tes[1][0], d0[1]]];
  const boyaux = group();
  for (const [t, c] of liaisons) {
    const sz = Math.sign(t[2]);
    // (boucle basse, à 1,02 au plus : au-dessus de la tôle du caisson, sous les boyaux d'aspiration et de gavage de P117)
    boyaux.add(S.hose([t, [t[0], t[1], t[2] + sz * 0.06], [(t[0] + c[0]) / 2, Math.min(Math.max(t[1], c[1]) + 0.05, 1.02), (t[2] + c[2]) / 2 + sz * 0.05], [c[0] + 0.035, c[1] + 0.065, c[2]], c], I(0.3))); // (départ vers l'avant : sortie de sous la console des blocs de P117)
  }
  api.part('8', boyaux, [0, 0.2, 0]);

  // 9 — axes d'articulation 626-0515 (P197, REF) : axes haut et bas, écrous, graisseurs (forme de P028).
  api.part('9', group(sousOu(api, 'P197', () => {
    const g = group();
    for (const [y0, y1] of [[RAIL + I(2.2), RAIL + I(9.2)], [RAIL - I(19.6), RAIL - I(12.2)]]) {
      g.add(at(S.cyl(I(1.5), y1 - y0 + 0.04, 'steel', { axis: 'y' }), [0, (y0 + y1) / 2, 0]));
      g.add(S.nut(I(3.1), I(1.6), 'zinc', { pos: [0, y1 + 0.03, 0] }));
    }
    return g;
  })), [0, 0.4, 0]);

  return { view: { dir: [-0.6, 0.9, 1.0] } };
}
