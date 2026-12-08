// P049 — Pédales 628-2713 (manuel 2011076, pages 24 et 25 ; feuilles P049, P050).
// Repère : REPÈRE DU PORTEUR (dim.js), posé à l'identité par P031 (ligne 28). Platine posée sur le plancher de la
// cabine (dessus du plancher à y = AR.cab.sol = 0,66 m), à la place des pédales du bloc 3 de P028 : talons vers
// l'arrière (x ≈ −3,44), bouts relevés vers l'avant ; pédale 28° (3, patin noir strié en long « Williams
// Controls », photo ph03) à droite, pédale 25° (4, patin à nervures transversales, boîtier de capteur au talon) à
// gauche. Platine 1 ≈ 0,36 × 0,44 m en tôle de 3/8 po (échelle du dessin). Visserie d'après la liste :
// 2 — BHCS 5/16 × 3/4 (×7 : quatre aux coins de la platine, trois au pied de la pédale 3) ; 5 — HHCS 3/8 × 1-1/4
// (×3) et 6 — paires Nord-Lock 3/8 (×3) au pied de la pédale 4. Longueurs des patins (≈ 0,30 et 0,27 m) et
// boîtiers estimés d'après le dessin et la photo.
import * as THREE from 'three';
import { AR } from './P028.js';

const IN = 0.0254;
const I = (v) => v * IN;

export default function P049(api) {
  const { S } = api;
  const { at, group, box, cyl, extrude, merged, lathe } = S;
  const y0 = AR.cab.sol; // dessus du plancher
  const t = I(0.375);
  const yp = y0 + t; // dessus de la platine
  const XC = -3.3, ZC = 0.11, LX = 0.36, LZ = 0.44;

  // 1 — platine des pédales (628-2716) : tôle rouge à coins arrondis, quatre trous fraisés aux coins.
  const coins = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [XC + a * (LX / 2 - 0.025), ZC + b * (LZ / 2 - 0.025)]);
  const contour = [];
  for (const [k, [a, b]] of [[-1, -1], [1, -1], [1, 1], [-1, 1]].entries()) {
    const cx = XC + a * (LX / 2 - 0.015), cz = ZC + b * (LZ / 2 - 0.015);
    const a0 = [Math.PI, 1.5 * Math.PI, 0, 0.5 * Math.PI][k];
    for (let i = 0; i <= 4; i++) { const q = a0 + (i / 4) * (Math.PI / 2); contour.push([cx + Math.cos(q) * 0.015, cz + Math.sin(q) * 0.015]); }
  }
  // Extrusion dans le plan (x, −z) puis couchée : y local → −z.
  const pl = extrude(contour.map(([x, z]) => [x, -z]), t, 'red', { holes: coins.map(([x, z]) => [x, -z, I(0.17)]), bevel: 0.001 });
  pl.rotation.x = -Math.PI / 2;
  pl.position.y = y0 + t / 2;
  api.part('1', group(pl), [0, 0.05, 0]);

  // 3 — pédale 28° (1013738) : socle à charnière, patin noir strié en long, ressort de rappel, câble à connecteur.
  const pedale = (L, ang, w, stries) => {
    const g = group();
    // Socle (talon) et charnière.
    g.add(box(0.1, 0.012, w + 0.02, 'darkSteel', { r: 0.003, pos: [0.04, 0.006, 0] }));
    for (const s of [-1, 1]) g.add(box(0.04, 0.045, 0.008, 'darkSteel', { r: 0.002, pos: [0.01, 0.03, s * (w / 2 + 0.002)] }));
    g.add(at(cyl(0.008, w + 0.03, 'steel', { axis: 'z', seg: 12 }), [0.01, 0.045, 0]));
    // Patin incliné de l'angle ang depuis la charnière, nervures.
    const patin = group(box(L, 0.022, w, stries === 'long' ? 'rubber' : 'darkSteel', { r: 0.008, pos: [L / 2, 0.011, 0] }));
    if (stries === 'long') {
      for (let k = -3; k <= 3; k++) patin.add(box(L * 0.86, 0.004, 0.006, 'rubber', { r: 0.0015, pos: [L * 0.5, 0.024, k * w * 0.13] }));
      patin.add(box(0.012, 0.004, w * 0.86, 'rubber', { pos: [L * 0.45, 0.024, 0] }));
    } else {
      for (let k = 0; k < 11; k++) patin.add(box(0.008, 0.006, w * 0.82, 'castAlu', { r: 0.002, pos: [0.03 + k * (L - 0.05) / 10, 0.025, 0] }));
    }
    patin.position.set(0.01, 0.05, 0);
    patin.rotation.z = (ang * Math.PI) / 180;
    g.add(patin);
    // Ressort de rappel entre le dessous du patin et le socle.
    const xr = 0.06, yr = 0.05 + Math.tan((ang * Math.PI) / 180) * (xr - 0.01);
    g.add(at(S.spring(0.009, 0.0016, yr - 0.016, 6, 'black', { axis: 'y' }), [xr, 0.012 + (yr - 0.016) / 2, 0]));
    return g;
  };
  const p3 = pedale(0.3, 28, 0.1, 'long');
  // Câble du capteur et connecteur (Deutsch).
  p3.add(S.cable([[0.02, 0.04, -0.06], [-0.04, 0.03, -0.08], [-0.06, 0.02, -0.12]], 0.004));
  p3.add(box(0.03, 0.018, 0.02, 'black', { r: 0.003, pos: [-0.075, 0.02, -0.13] }));
  const X3 = XC - 0.14, Z3 = 0.2;
  api.part('3', at(p3, [X3, yp, Z3]), [0, 0.2, 0.1]);

  // 4 — pédale 25° (1014947) : gros boîtier de capteur au talon (axe de pivot selon z), patin à nervures, embase
  // à trois pattes boulonnées.
  const p4 = pedale(0.27, 25, 0.095, 'trav');
  p4.add(lathe([[0, -0.07], [0.04, -0.07], [0.045, -0.065], [0.045, 0.02], [0.04, 0.03], [0, 0.03]], 'black', { axis: 'z', seg: 24, pos: [0.02, 0.05, -0.06] }));
  p4.add(at(cyl(0.035, 0.01, 'blackCast', { axis: 'z', seg: 24 }), [0.02, 0.05, -0.135]));
  p4.add(box(0.12, 0.012, 0.05, 'darkSteel', { r: 0.004, pos: [0.06, 0.006, 0.07] }));
  p4.add(S.cable([[0.0, 0.03, -0.13], [-0.05, 0.02, -0.15], [-0.08, 0.015, -0.12]], 0.004));
  const X4 = XC - 0.14, Z4 = 0.0;
  api.part('4', at(p4, [X4, yp, Z4]), [0, 0.2, -0.1]);

  // 2 — vis à tête bombée 5/16 × 3/4 (×7) : quatre aux coins de la platine, trois au pied de la pédale 3.
  const bhcs = (p) => {
    const r = I(0.3125) / 2;
    return at(merged([
      lathe([[0, 0], [r * 1.9, 0], [r * 1.85, r * 0.35], [r * 1.4, r * 0.62], [0, r * 0.7]], 'blackOxide', { seg: 18 }),
      at(cyl(r, I(0.75), 'blackOxide', { seg: 10 }), [0, -I(0.375), 0]),
    ], 'blackOxide'), p);
  };
  for (const [x, z] of coins) api.part('2', bhcs([x, yp, z]), [0, 0.12, 0]);
  for (const [dx, dz] of [[0.0, -0.055], [0.0, 0.055], [0.08, 0.055]]) api.part('2', bhcs([X3 + dx, yp + 0.012, Z3 + dz]), [0, 0.15, 0]);

  // 5 — vis H 3/8 × 1-1/4 (×3) et 6 — paires de rondelles Nord-Lock 3/8 (×3) sur l'embase de la pédale 4.
  for (const [dx, dz] of [[0.0, 0.058], [0.08, 0.058], [0.1, 0.085]]) {
    const p = [X4 + dx, yp + 0.012, Z4 + dz];
    api.part('6', merged([
      at(S.washer(I(0.36), I(0.2), I(0.045), 'zinc'), [p[0], p[1] + I(0.0225), p[2]]),
      at(S.washer(I(0.36), I(0.2), I(0.045), 'zinc'), [p[0], p[1] + I(0.068), p[2]]),
    ], 'zinc'), [0, 0.12, 0]);
    api.part('5', S.bolt(I(0.375), I(1.25), 'zinc', { pos: [p[0], p[1] + I(0.09), p[2]] }), [0, 0.2, 0]);
  }

  return { view: { dir: [-0.6, 0.8, 1.0] } };
}
