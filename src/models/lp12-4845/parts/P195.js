// P195 — Axe du vérin de direction 626-1027 « Pin Steer Cylinder Assembly » (manuel 2011076, pages 170 et 171).
// Repère : origine sur l'axe de l'axe, sous la bride (face d'appui sur la chape) ; axe = y, fût vers -y.
// Cotes : fût Ø 1-1/2 po (alésage de la rotule 1000546, voir P191), longueur sous bride 3-1/4 po (chape de 3/4 po,
// œil de 1-1/2 po, chape de 3/4 po), bout conique ; bride Ø 3-1/2 po × 9/16 po, quatre trous Ø 11/16 po (vis 5/8 po
// de P187) au carré sur un cercle de Ø 2-1/2 po ; perçage de graissage axial et transversal (traits cachés du dessin),
// graisseur coudé 1/8 NPT au centre de la bride. Proportions relevées à l'échelle du dessin. Hors tout : Ø 89 × 105 mm.
import { inch } from '../dim.js';
import { graisseur } from './P191.js';

const I = inch;
export const AXE = { r: I(0.75), L: I(3.25), R: I(1.75), t: I(0.5625), rc: I(1.25) };

/** Corps de l'axe 626-8468 (forme de secours partagée). */
export function corpsAxe(api) {
  const { S } = api;
  const { r, L, R, t, rc } = AXE;
  // Fût tourné (bout conique) et bride percée de quatre trous, soudée au fût.
  const g = S.group(S.lathe([[0, -L], [r * 0.62, -L], [r, -L + r * 0.5], [r, -0.0015], [r + 0.0015, 0], [r + 0.0015, t - 0.001], [I(0.2), t - 0.001], [I(0.2), t - I(0.3)], [0, t - I(0.3)]], 'zinc', { seg: 40 }));
  const cercle = [];
  for (let k = 0; k < 48; k++) { const q = (k / 48) * Math.PI * 2; cercle.push([R * Math.cos(q), R * Math.sin(q)]); }
  const trous = [];
  for (let k = 0; k < 4; k++) { const q = Math.PI / 4 + (k * Math.PI) / 2; trous.push([Math.cos(q) * rc, Math.sin(q) * rc, I(0.344)]); }
  trous.push([0, 0, r * 0.98]);
  g.add(S.at(S.extrude(cercle, t, 'zinc', { holes: trous, bevel: 0.0008 }), [0, t / 2, 0], [Math.PI / 2, 0, 0]));
  // Débouché du perçage transversal de graissage sur le fût.
  g.add(S.at(S.cyl(I(0.1), 0.004, 'blackOxide', { axis: 'x', seg: 10 }), [r - 0.0015, -I(1.6), 0]));
  return g;
}

export default function P195(api) {
  const { S } = api;
  // 1 — axe 626-8468.
  api.part('1', corpsAxe(api), [0, -0.06, 0]);
  // 2 — graisseur coudé 1/8 NPT × 90° au centre de la bride.
  api.part('2', S.at(graisseur(api, { coude: true }), [0, AXE.t, 0]), [0, 0.06, 0]);
  return { view: { dir: [0.6, 0.7, 0.9] } };
}
