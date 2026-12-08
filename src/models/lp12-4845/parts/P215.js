// P215 — Bride de batterie 626-2204 (manuel 2011076, pages 190 et 191).
// Composant : origine au milieu de la bride, sur sa face d'appui (dessous de la tôle, au-dessus des bandes de
// caoutchouc) ; x le long de la bride (en travers des deux batteries), y vers le haut, z en travers.
// Hors tout ≈ 0,373 (x) × 0,035 (y, gouttière comprise) × 0,176 (z) m.
// Cotes à l'échelle de la vue de dessus (page 190, ≈ 0,0173 po par pixel à 150 ppp) : cadre 14,7 × 6,9 po,
// deux fenêtres de 4,5 po à coins arrondis, gouttière centrale de 1,45 po percée de trois trous 7/16 po
// (tiges filetées 3/8 po de P213) à 2,4 po d'entraxe ; tôle 3/16 po (estimée). Six bandes de caoutchouc
// collées sous la tôle : quatre sous les longerons, deux le long de la gouttière (flèches du dessin).
import { inch } from '../dim.js';
import { rrect } from '../outils.js';

export const BRIDE = { L: inch(14.7), l: inch(6.9), t: inch(0.1875), trous: [-inch(2.4), 0, inch(2.4)], gouttiere: inch(1.45), creux: 0.022 };

export default function P215(api) {
  const { S } = api;
  const { at, group, box, extrude } = S;
  const { L, l, t, trous, gouttiere, creux } = BRIDE;
  const ep = 0.003; // bandes de caoutchouc

  // 1 — bride soudée : tôle à deux fenêtres, gouttière en U soudée dessous entre les batteries, cordons.
  {
    const fw = inch(4.5), xc = inch(3.95);
    const contour = rrect(-L / 2, -l / 2, L / 2, l / 2, 0.004);
    const fen = [-1, 1].map((s) => rrect(s * xc - fw / 2, -fw / 2, s * xc + fw / 2, fw / 2, 0.014).reverse());
    // Fente centrale (dans la gouttière) et trous des tiges.
    const g = group();
    const tole = extrude(contour, t, 'red', { holes: [...fen, ...trous.map((z) => [0, z, inch(0.22)])] });
    g.add(at(tole, [0, t / 2, 0], [Math.PI / 2, 0, 0]));
    // Gouttière : deux joues et un fond percé, sous la tôle (descend entre les batteries).
    const gw = gouttiere / 2;
    for (const s of [-1, 1]) g.add(box(t, creux, l, 'red', { pos: [s * (gw - t / 2), -creux / 2, 0] }));
    const fond = extrude(rrect(-gw, -l / 2, gw, l / 2, 0.001), t, 'red', { holes: trous.map((z) => [0, z, inch(0.22)]) });
    g.add(at(fond, [0, -creux + t / 2, 0], [Math.PI / 2, 0, 0]));
    for (const s of [-1, 1]) g.add(S.weld([[s * (gw + 0.002), t + 0.001, -l / 2 + 0.005], [s * (gw + 0.002), t + 0.001, l / 2 - 0.005]], 0.004, 'red'));
    api.part('1', g, [0, 0.12, 0]);
  }

  // 2 — bandes de caoutchouc (×6) collées sous la tôle.
  const lb = inch(1.1);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x0 = gouttiere / 2 + 0.012, x1 = L / 2 - 0.006;
    api.part('2', box(x1 - x0, ep, lb, 'rubber', { r: 0.001, pos: [sx * (x0 + x1) / 2, -ep / 2, sz * (l / 2 - lb / 2 - 0.002)] }), [sx * 0.03, -0.08, sz * 0.03]);
  }
  for (const sx of [-1, 1]) {
    api.part('2', box(0.012, ep, l - 2 * lb - 0.01, 'rubber', { r: 0.001, pos: [sx * (gouttiere / 2 + 0.007), -ep / 2, 0] }), [sx * 0.04, -0.08, 0]);
  }
  return { view: { dir: [0.6, 1, 0.8] } };
}
