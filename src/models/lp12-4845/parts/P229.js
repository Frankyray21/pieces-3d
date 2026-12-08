// P229 — Capteur rotatif 628-3882 « Rotary Assembly » (manuel 2011076, pages 204 et 205).
// Composant du capteur de direction P227 : bague de serrage fendue (double hauteur, deux vis de serrage) serrée sur
// l'arbre du capteur d'angle, bloc soudé contre la bague (mécano-soudé 230-1183), plaquette de contact 628-3883
// vissée sur le flanc du bloc par deux CHC #10-24 × 3/4 et rondelles trempées #10 ; l'encoche de la plaquette reçoit
// la languette du drapeau (628-3881) qui entraîne l'arbre quand la machine s'articule.
// Repère propre : origine sur l'axe de l'arbre, à la face de la bague tournée vers le capteur ; y le long de l'arbre
// (bague de y = 0 à y = 1,2 po, encoche de la plaquette du côté +y, comme sur le dessin) ; x le long du bras
// (plaquette vers +x) ; plaquette sur la face -z du bloc, têtes de vis vers -z.
// Cotes : visserie aux désignations (#10-24 × 0,75 ; rondelle #10 : Ø ext. 0,44 po, épaisseur 0,05 po) ; le reste
// estimé à l'échelle du dessin en prenant la tête de vis #10 (Ø 5/16 po) pour étalon : bague Ø 7/8 po, alésage
// 3/8 po, hauteur 1,2 po ; bloc 0,7 × 0,45 × 1,2 po ; plaquette 2,7 × 1,1 × 1/4 po, encoche 0,2 × 0,25 po à
// 0,8 po du bout, coin du bout arrondi R 0,6 po.
// Hors tout : x -0,44 → 3,0 po ; y 0 → 1,2 po ; z -0,55 → 0,44 po (≈ 87 × 30 × 25 mm).
import { inch } from '../dim.js';

const I = inch;

/** Forme de secours simplifiée (même repère) pour un parent qui l'insère par sousOu. */
export function capteurRotatifSimple(api) {
  const { S } = api;
  return S.group(
    S.at(S.cyl(I(0.44), I(1.2), 'blackOxide', { seg: 20 }), [0, I(0.6), 0]),
    S.box(I(2.7), I(1.1), I(0.25), 'steel', { pos: [I(1.65), I(0.65), -I(0.175)] }),
  );
}

export default function P229(api) {
  const { S } = api;
  const { at, group, box, lathe, extrude, ring } = S;
  const H = I(1.2), RO = I(0.4375), RB = I(0.1875);

  // 1 — mécano-soudé 230-1183 : bague fendue double (rainure à mi-hauteur, fente axiale, deux vis de serrage
  // tangentielles dans leurs lamages) et bloc d'appui soudé sur la bague.
  {
    const g = group();
    const prof = [[RB, 0], [RO - 0.0008, 0], [RO, 0.0008], [RO, H / 2 - I(0.03)], [RO - I(0.03), H / 2], [RO, H / 2 + I(0.03)],
      [RO, H - 0.0008], [RO - 0.0008, H], [RB, H], [RB, 0]];
    g.add(lathe(prof, 'blackOxide', { seg: 40 }));
    // Fente axiale (côté -z, vers l'avant de la plaquette) : lame sombre dans la paroi.
    g.add(box(I(0.04), H + 0.0004, RO - RB + 0.0004, 'black', { pos: [-I(0.12), H / 2, -(RO + RB) / 2] }));
    // Vis de serrage (une par moitié), axe x, têtes dans un lamage côté -x.
    for (const y of [H * 0.27, H * 0.73]) {
      g.add(at(S.cyl(I(0.11), I(0.12), 'black', { axis: 'x', seg: 16 }), [-RO + I(0.04), y, -I(0.22)]));
      g.add(at(S.cyl(I(0.06), I(0.13), 'blackOxide', { axis: 'x', seg: 6 }), [-RO + I(0.03), y, -I(0.22)]));
      g.add(at(ring(I(0.13), I(0.11), I(0.02), 'blackOxide', { axis: 'x', seg: 20 }), [-RO + I(0.1), y, -I(0.22)]));
    }
    // Bloc soudé : de la bague vers +x, face d'appui de la plaquette à z = -0,05 po.
    g.add(box(I(0.75), H, I(0.45), 'blackOxide', { r: 0.0006, pos: [I(0.3 + 0.375), H / 2, I(0.175)] }));
    g.add(S.weld([[RO - I(0.02), 0.0006, I(0.33)], [RO - I(0.02), H - 0.0006, I(0.33)]], 0.0022, 'blackOxide'));
    g.add(S.weld([[I(0.32), 0.0006, -I(0.06)], [I(0.32), H - 0.0006, -I(0.06)]], 0.0022, 'blackOxide'));
    api.part('1', g, [-0.02, 0, 0.012]);
  }

  // 2 — plaquette de contact 628-3883 : plat 1/4 po, encoche sur le chant +y près du bout, coin du bout arrondi.
  {
    const x0 = I(0.3), x1 = I(3.0), y0 = I(0.1), y1 = H, n = I(2.2), w = I(0.1), d = I(0.25), rc = I(0.6);
    const pts = [[x0, y0], [x1 - rc, y0]];
    for (let k = 1; k <= 8; k++) { const q = -Math.PI / 2 + (k / 8) * (Math.PI / 2); pts.push([x1 - rc + rc * Math.cos(q), y0 + rc + rc * Math.sin(q)]); }
    pts.push([x1, y1 - I(0.08)], [x1 - I(0.08), y1], [n + w, y1]);
    for (let k = 0; k <= 6; k++) { const q = (k / 6) * Math.PI; pts.push([n + w * Math.cos(q), y1 - d + w * 0 - w * Math.sin(q) * 0 + (k === 0 || k === 6 ? 0 : 0)]); }
    // Fond d'encoche arrondi (demi-cercle de rayon w au fond).
    pts.splice(pts.length - 7, 7, [n + w, y1 - d + w]);
    for (let k = 0; k <= 6; k++) { const q = (k / 6) * Math.PI; pts.push([n + w * Math.cos(q), y1 - d + w - w * Math.sin(q)]); }
    pts.push([n - w, y1], [x0, y1]);
    const pl = extrude(pts, I(0.25), 'steel', { holes: [[I(0.65), H * 0.3, I(0.1)], [I(0.65), H * 0.75, I(0.1)]], bevel: 0.0004 });
    api.part('2', at(pl, [0, 0, -I(0.175)]), [0, 0, -0.03]);
  }

  // 3 — CHC #10-24 × 3/4 (×2) ; 4 — rondelles trempées #10 (×2), sous les têtes, sur la face -z de la plaquette.
  for (const y of [H * 0.3, H * 0.75]) {
    const zf = -I(0.3);
    api.part('4', S.washer(I(0.22), I(0.1), I(0.05), 'zinc', { axis: 'z', pos: [I(0.65), y, zf - I(0.025)] }), [0, 0, -0.045]);
    const vis = group(
      at(S.lathe([[0, 0], [I(0.156) - 0.0004, 0], [I(0.156), 0.0004], [I(0.156), I(0.19) - 0.0004], [I(0.15), I(0.19)], [I(0.075), I(0.19)], [I(0.075), I(0.13)], [0, I(0.13)]], 'blackOxide', { seg: 20 }), [0, 0, 0]),
      at(S.cyl(I(0.095), I(0.75), 'blackOxide', { seg: 10 }), [0, -I(0.375), 0]),
    );
    api.part('3', at(vis, [I(0.65), y, zf - I(0.05)], [-Math.PI / 2, 0, 0]), [0, 0, -0.07]);
  }

  return { view: { dir: [-0.6, 0.7, -1] } };
}
