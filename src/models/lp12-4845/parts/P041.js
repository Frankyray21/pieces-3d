// P041 — Vase d'expansion 1012311 (manuel 2011076, pages 16 et 17) : cuve soudée à pattes en cornière (1),
// voyant de niveau 1-1/2 po NPT (2), bouchon de radiateur (3), bouchons de tuyauterie 1/4 po NPT (4).
// Repère propre : origine au milieu du plan d'appui des pattes (dessous) ; x le long de la cuve (vers l'avant de
// la machine une fois posée), y vers le haut, z en travers (voyant du côté -z, à gauche de la machine, photo ph26).
// Cotes hors tout ≈ 0,72 (x) × 0,19 (y, bouchon compris) × 0,24 (z, voyant compris).
// Coté : voyant 1-1/2 po NPT, bouchons 1/4 po NPT. Estimé : cuve 0,62 × 0,15 × 0,20 m d'après le bloc noir de P028
// (0,70 m de long au-dessus du capot) et la photo ph26 (voyant au quart avant, bouchon vers le milieu) ;
// pattes en cornière 3 × 50 mm d'après le dessin de la page 16 ; peinture noire (photo).
import * as THREE from 'three';

// Cotes de la cuve (m) reprises par P039 (pose, liquide) et P045 (piquages).
export const VASE = {
  L: 0.62, H: 0.15, W: 0.2, y0: 0.006, // corps : longueur, hauteur, largeur, dessous au-dessus du plan d'appui
  xBouchon: 0.03, xVoyant: 0.2,
  sortie: { p: [-0.25, 0.035, -0.112], d: [0, 0, -1] }, // bossage taraudé 3/4 NPT de sortie (bas, côté arrière, face -z)
  event: { p: [-0.27, 0.156 + 0.03, 0.05], d: [0, 1, 0] }, // trou taraudé 1/4 NPT sur le dessus (évent)
};

export default function P041(api) {
  const { S } = api;
  const { at, group, box, cyl, lathe, merged } = S;
  const I = (v) => v * 0.0254;
  const { L, H, W, y0, xBouchon, xVoyant } = VASE;
  const yc = y0 + H / 2;

  // 1 — cuve soudée : caisson en tôle, cornières de pied aux deux bouts, col du bouchon, piquage de sortie.
  {
    const g = group();
    g.add(box(L, H, W, 'black', { r: 0.006, pos: [0, yc, 0] }));
    // Cordons des tôles de bout.
    for (const s of [-1, 1]) {
      g.add(S.weld([[s * L / 2, y0 + 0.006, -W / 2], [s * L / 2, y0 + H - 0.006, -W / 2], [s * L / 2, y0 + H - 0.006, W / 2]], 0.004, 'black'));
      // Cornière : aile verticale soudée sur la tôle de bout, aile horizontale percée de deux trous.
      g.add(box(0.005, H - 0.01, W + 0.03, 'black', { pos: [s * (L / 2 + 0.0025), y0 + (H - 0.01) / 2, 0] }));
      const aile = S.plate(0.05, W + 0.03, 0.005, 'black', { holes: [[0, -0.07, I(0.2)], [0, 0.07, I(0.2)]] });
      g.add(at(aile, [s * (L / 2 + 0.025), 0.0025, 0]));
    }
    // Col du bouchon (bec de remplissage soudé sur le dessus) et sa collerette.
    g.add(at(lathe([[0.022, 0], [0.026, 0], [0.026, 0.022], [0.029, 0.024], [0.029, 0.027], [0.022, 0.027]], 'black', { seg: 28 }), [xBouchon, y0 + H, 0]));
    g.add(at(S.weldRing(0.027, 0.004, 'black'), [xBouchon, y0 + H, 0]));
    // Bossage du voyant (face -z) et du piquage de sortie, piquage 3/4 po.
    g.add(at(cyl(0.034, 0.006, 'black', { axis: 'z', seg: 28 }), [xVoyant, yc, -W / 2 - 0.003]));
    const { p, d } = VASE.sortie;
    const pic = lathe([[0.012, 0], [0.019, 0], [0.019, 0.012], [0.012, 0.012]], 'black', { seg: 6 });
    const gp = new THREE.Group();
    gp.add(pic);
    gp.position.set(p[0], p[1], -W / 2);
    gp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d));
    g.add(gp);
    // Trou taraudé de l'évent (bossage) sur le dessus.
    g.add(at(cyl(0.012, 0.006, 'black', { seg: 18 }), [VASE.event.p[0], y0 + H + 0.003, VASE.event.p[2]]));
    api.part('1', g, [0, -0.2, 0]);
  }

  // 2 — voyant 1-1/2 po NPT : corps six pans, collerette, lentille en verre, fond clair (niveau lisible).
  {
    const g = group(
      at(lathe([[0, 0], [0.03, 0], [0.03, 0.008], [0.027, 0.012], [0, 0.012]], 'brass', { seg: 6 }), [0, 0, 0], [0, 0, 0]),
      at(lathe([[0.019, 0.012], [0.024, 0.012], [0.024, 0.018], [0.019, 0.018]], 'brass', { seg: 28 })),
      at(cyl(0.019, 0.004, 'glass', { seg: 28 }), [0, 0.0155, 0]),
      at(cyl(0.018, 0.002, 'white', { seg: 28 }), [0, 0.011, 0]),
    );
    const o = new THREE.Group();
    o.add(g);
    o.position.set(xVoyant, yc, -W / 2 - 0.006);
    o.rotation.set(-Math.PI / 2, 0, 0);
    api.part('2', o, [0, 0, -0.2]);
  }

  // 3 — bouchon de radiateur standard : chapeau embouti à deux oreilles, ressort sous le chapeau, chaînette.
  {
    const y = y0 + H + 0.027;
    const g = group(
      lathe([[0, 0], [0.032, 0], [0.033, 0.004], [0.03, 0.012], [0.02, 0.016], [0, 0.016]], 'zinc', { seg: 32 }),
      lathe([[0, -0.012], [0.02, -0.012], [0.02, 0], [0, 0]], 'darkSteel', { seg: 20 }),
    );
    for (const s of [-1, 1]) g.add(box(0.012, 0.01, 0.018, 'zinc', { r: 0.003, pos: [0, 0.006, s * 0.034] }));
    api.part('3', at(g, [xBouchon, y, 0]), [0, 0.18, 0]);
  }

  // 4 — bouchons de tuyauterie 1/4 po NPT (×4) : deux sur chaque tôle de bout, carré de manœuvre.
  for (const s of [-1, 1]) for (const z of [-0.045, 0.045]) {
    const pl = merged([
      lathe([[0, 0], [I(0.27), 0], [I(0.27), 0.006], [0, 0.006]], 'zinc', { seg: 16 }),
      box(0.009, 0.008, 0.009, 'zinc', { pos: [0, 0.01, 0] }),
    ], 'zinc');
    const o = new THREE.Group();
    o.add(pl);
    o.position.set(s * (L / 2 + 0.005), y0 + H - 0.035 + (z > 0 ? -0.03 : 0), z);
    o.rotation.set(0, 0, -s * Math.PI / 2);
    api.part('4', o, [s * 0.15, 0, 0]);
  }
  return { view: { dir: [0.8, 0.7, -1] } };
}
