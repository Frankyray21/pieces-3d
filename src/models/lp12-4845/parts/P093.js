// P093 — Pompe 1013338 : carter et joint d'arbre (section 1013338-C, manuel 2011076, pages 68 et 69).
// Pompe à pistons axiaux à plateau inclinable, circuit ouvert, commande à deux tiroirs (pression / détection de charge).
// Repère commun aux sections P089, P091, P093, P095 et à la pompe P087 : origine sur l'axe de l'arbre, à la face
// d'appui de la bride de montage ; x = axe de l'arbre, bout cannelé vers +x (côté entraînement), corps vers -x ;
// y vers le haut (orifice de vidange 4 au-dessus, commande sur le couvercle arrière), z : orifice de refoulement à +z.
// Cotes : bride SAE C à deux trous (centrage Ø 5 po × 1/2 po, entraxe des trous 7-1/8 po, trous Ø 0,69 po), arbre
// SAE C cannelé 1-1/4 po (normes SAE J744) ; le reste estimé d'après l'échelle des éclatés (carter ≈ 0,17 m de long,
// section ≈ 0,16 m) pour une pompe de cette taille. Hors tout du carter : 0,20 × 0,24 × 0,16 m.
import { inch } from '../dim.js';

const I = inch;
/** Cotes de la pompe 1013338 (m). */
export const PO = {
  pilote: I(2.5), epPil: I(0.5), bride: { ep: 0.018, h: 0.24, w: 0.15, trous: I(7.125) / 2 },
  xAr: -0.188, // face arrière du carter (joint du couvercle)
  cote: 0.082, // demi-côté de la face arrière carrée
  rAl: 0.062, // alésage du barillet
  xCa: -0.26, // face arrière du couvercle
  vis: 0.064, // vis du couvercle aux coins (±y, ±z)
};

/** Bouchon ORB à six pans creux le long de +y (pied à l'origine, collerette dessus) avec joint torique. */
export function bouchon(api, d, { mat = 'zinc' } = {}) {
  const { S } = api;
  const r = d / 2;
  return S.group(
    S.lathe([[0, -d * 0.7], [r * 0.95, -d * 0.7], ...S.thread(r, -d * 0.68, -d * 0.08, { pitch: d * 0.14, maxTurns: 5 }), [r * 0.88, 0], [r * 1.35, 0],
      [r * 1.35, d * 0.28], [r * 1.25, d * 0.33], [r * 0.5, d * 0.33], [r * 0.5, d * 0.15], [0, d * 0.15]], mat, { seg: 24 }),
    S.at(S.torus(r * 0.95, d * 0.05, 'rubber'), [0, -d * 0.04, 0]),
  );
}

/** Carter coulé (forme aussi utilisée en secours par P087). */
export function carter(api) {
  const { S } = api;
  const { at, group, box, cyl, extrude, lathe } = S;
  const B = PO.bride, g = group();
  // Bride de montage SAE C à deux trous, bossages arrondis aux extrémités.
  const pts = [], n = 14;
  for (let k = 0; k <= n; k++) { const q = (k / n) * Math.PI; pts.push([Math.cos(q) * 0.034, B.h / 2 - 0.034 + Math.sin(q) * 0.034]); }
  pts.push([-B.w / 2, B.h / 2 - 0.075], [-B.w / 2, -B.h / 2 + 0.075]);
  for (let k = 0; k <= n; k++) { const q = Math.PI + (k / n) * Math.PI; pts.push([Math.cos(q) * 0.034, -B.h / 2 + 0.034 + Math.sin(q) * 0.034]); }
  pts.push([B.w / 2, -B.h / 2 + 0.075], [B.w / 2, B.h / 2 - 0.075]);
  g.add(at(extrude(pts, B.ep, 'blackCast', { holes: [[0, B.trous, I(0.345)], [0, -B.trous, I(0.345)], [0, 0, PO.pilote - 0.006]], bevel: 0.0012 }), [-B.ep / 2, 0, 0], [0, Math.PI / 2, 0]));
  // Centrage de la bride et logement du joint d'arbre.
  g.add(lathe([[0.034, -B.ep], [PO.pilote - 0.002, -B.ep], [PO.pilote, PO.epPil - 0.0015], [PO.pilote - 0.0015, PO.epPil], [0.034, PO.epPil], [0.034, -B.ep]], 'blackCast', { axis: 'x', seg: 48 }));
  // Corps : tambour du barillet (creux, ouvert vers l'arrière), nez conique vers la bride.
  const L = -PO.xAr - B.ep - 0.014;
  g.add(at(S.shell(0.076, PO.rAl, L, 'blackCast', { axis: 'x', seg: 48 }), [-B.ep - L / 2, 0, 0]));
  g.add(lathe([[0.034, -B.ep - 0.03], [0.076, -B.ep - 0.03], [0.07, -B.ep], [0.034, -B.ep]], 'blackCast', { axis: 'x', seg: 48 }));
  // Face arrière carrée du joint de couvercle : quatre bossages taraudés aux coins.
  const c = PO.cote, r = 0.014;
  const carre = [[-c + r, -c], [c - r, -c], [c, -c + r], [c, c - r], [c - r, c], [-c + r, c], [-c, c - r], [-c, -c + r]];
  g.add(at(extrude(carre, 0.016, 'blackCast', { holes: [[0, 0, PO.rAl], ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [a * PO.vis, b * PO.vis, I(0.25)])], bevel: 0.001 }),
    [PO.xAr + 0.008, 0, 0], [0, Math.PI / 2, 0]));
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.add(at(cyl(0.011, 0.07, 'blackCast', { axis: 'x', seg: 16 }), [PO.xAr + 0.05, a * PO.vis, b * PO.vis]));
  // Bossage du piston de commande du plateau (côté -z, en haut) et longerons du dessus.
  g.add(at(cyl(0.03, 0.13, 'blackCast', { axis: 'x', seg: 28 }), [-0.105, 0.038, -0.055]));
  for (const z of [-0.05, 0.05]) g.add(box(0.15, 0.014, 0.012, 'blackCast', { r: 0.003, pos: [-0.11, 0.077, z] }));
  // Bossages des orifices de vidange (dessus et dessous).
  g.add(at(cyl(0.02, 0.03, 'blackCast', { seg: 24 }), [-0.09, 0.07, 0]));
  g.add(at(cyl(0.02, 0.03, 'blackCast', { seg: 24 }), [-0.05, -0.07, 0]));
  g.userData.hasInterior = true;
  return g;
}

export default function P093(api) {
  const { S } = api;
  const { at } = S;
  // 3 — carter 1017379.
  api.part('3', carter(api), null);
  // 2 — joint à lèvre 1017378 dans le centrage ; 1 — anneau d'arrêt intérieur 1016960 devant lui.
  api.part('2', S.lathe([[0.0192, PO.epPil - 0.0125], [0.034, PO.epPil - 0.0125], [0.034, PO.epPil - 0.004], [0.0215, PO.epPil - 0.004], [0.0192, PO.epPil - 0.007], [0.0192, PO.epPil - 0.0125]], 'rubber', { axis: 'x', seg: 36 }), [0.12, 0, 0]);
  {
    const pts = [];
    for (let k = 0; k <= 30; k++) { const q = 0.25 + (k / 30) * (Math.PI * 2 - 0.5); pts.push([Math.cos(q) * 0.0355, Math.sin(q) * 0.0355]); }
    for (let k = 30; k >= 0; k--) { const q = 0.25 + (k / 30) * (Math.PI * 2 - 0.5); pts.push([Math.cos(q) * 0.0315, Math.sin(q) * 0.0315]); }
    const anneau = S.group(at(S.extrude(pts, 0.0016, 'blackOxide'), [0, 0, 0], [0, Math.PI / 2, 0]));
    for (const s of [-1, 1]) anneau.add(at(S.extrude([[-0.003, 0], [0.003, 0], [0.003, 0.006], [-0.003, 0.006]], 0.0016, 'blackOxide', { holes: [[0, 0.003, 0.0012]] }), [0, 0.0325, s * 0.0065], [0, Math.PI / 2, 0]));
    api.part('1', at(anneau, [PO.epPil - 0.002, 0, 0]), [0.2, 0, 0]);
  }
  // 5 — joint torique 1017380 du couvercle arrière, dans la gorge de la face arrière.
  api.part('5', at(S.torus(0.068, 0.0018, 'rubber', { axis: 'x' }), [PO.xAr, 0, 0]), [-0.15, 0, 0]);
  // 4 — bouchon 1016969 de l'orifice de vidange du dessus ; 6 — même bouchon dessous.
  api.part('4', at(bouchon(api, I(0.875)), [-0.09, 0.085, 0]), [0, 0.12, 0]);
  api.part('6', at(bouchon(api, I(0.875)), [-0.05, -0.085, 0], [Math.PI, 0, 0]), [0, -0.12, 0]);
  return { view: { dir: [-0.8, 0.6, 0.9] } };
}
