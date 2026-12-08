// P131 — Couvercle de distribution 1012933-D « Valve Cover » du moteur de roue (manuel 2011076, pages 106 et 107),
// commun aux moteurs 1012934 (P123) et 1012933 (P133).
// Repère du moteur (voir P127) : origine sur l'axe à la face de montage de la bride, axe = z, +z vers la roue ;
// le couvercle est à l'arrière de la came (z < 0).
// Couvercle moulé (4005) : bride vissée sur la came par seize vis (4070), corps à deux orifices d'alimentation
// sur le dessus (plages à quatre taraudages) et orifice de drain bouché (4960) ; à l'intérieur, la glace de
// distribution (lumières en haricot) face au bloc-cylindres, goupille de positionnement (4010) et joint torique
// (4105) sur la came.
// Cotes hors tout : Ø 0,272 m × 0,085 m (sans les têtes de vis ni les plages d'orifices).
// Estimé (vues des pages 98, 106, 108 et coupe de la page 154) : corps Ø 260 mm, bride Ø 272 × 25 mm,
// vis M12 × 120 sur Ø 250 mm, orifices à 40° de part et d'autre du haut.
import { MOT } from './P127.js';

export default function P131(api) {
  const { S } = api;
  const { at, group, lathe, merged } = S;
  const c = MOT.couvercle;
  const zf = c.z1 - 0.025; // face arrière de la bride

  // 4005 — couvercle : bride, corps, plages d'orifices, glace de distribution intérieure.
  {
    const g = group();
    // Bride percée (extrusion) et corps creux (alésage de la glace, passage de l'arbre de frein).
    const ext = [];
    for (let i = 0; i < 96; i++) { const a = (i / 96) * Math.PI * 2; ext.push([Math.cos(a) * c.rf, Math.sin(a) * c.rf]); }
    const holes = [[0, 0, 0.1]];
    for (let i = 0; i < c.nv; i++) {
      const a = ((i + 0.5) / c.nv) * Math.PI * 2;
      holes.push([Math.cos(a) * c.rv, Math.sin(a) * c.rv, 0.0068]);
    }
    g.add(at(S.extrude(ext, c.z1 - zf, 'blackCast', { holes }), [0, 0, (c.z1 + zf) / 2]));
    g.add(lathe([[0.042, c.z0], [c.r - 0.008, c.z0], [c.r, c.z0 + 0.008], [c.r, zf - 0.006], [c.r + 0.004, zf], [0.1, zf], [0.1, c.z1 - 0.03],
      [0.06, c.z1 - 0.034], [0.042, c.z1 - 0.034], [0.042, c.z0]], 'blackCast', { axis: 'z', seg: 72 }));
    // Plages des deux orifices principaux (A et B) et orifice de drain sur le côté.
    for (const [a, big] of [[(50 * Math.PI) / 180, true], [(130 * Math.PI) / 180, true], [0, false]]) {
      const s = big ? 0.064 : 0.036;
      const p = group();
      p.add(S.box(s, 0.03, 0.06, 'blackCast', { r: 0.004 }));
      p.add(at(S.cyl(big ? 0.013 : 0.008, 0.004, 'black', { axis: 'y', seg: 20 }), [0, 0.0135, 0]));
      if (big) for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.add(at(S.cyl(0.0035, 0.004, 'black', { axis: 'y', seg: 10 }), [u * 0.022, 0.0135, v * 0.019]));
      p.position.set(Math.cos(a) * (c.r - 0.004), Math.sin(a) * (c.r - 0.004), (c.z0 + zf) / 2);
      p.rotation.z = a - Math.PI / 2;
      g.add(p);
    }
    // Bossage du capteur de vitesse (dessus).
    g.add(at(S.cyl(0.017, 0.03, 'blackCast', { axis: 'y' }), [0, c.r + 0.004, c.z0 + 0.03]));
    // Glace de distribution : disque usiné à lumières en haricot (alternées haute / basse pression).
    const gl = group();
    const lum = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const l = S.box(0.018, 0.009, 0.004, i % 2 ? 'darkSteel' : 'black', { r: 0.005 });
      l.position.set(Math.cos(a) * 0.068, Math.sin(a) * 0.068, c.z1 - 0.0018);
      l.rotation.z = a + Math.PI / 2;
      lum.push(l);
    }
    gl.add(at(S.ring(0.098, 0.042, 0.03, 'steel', { axis: 'z', seg: 60 }), [0, 0, c.z1 - 0.019]));
    gl.add(merged(lum, 'black'));
    g.add(gl);
    api.part('4005', g, [0, 0, -0.34]);
  }

  // 4010 — goupille de positionnement du couvercle sur la came.
  api.part('4010', at(S.cyl(0.005, 0.03, 'steel', { axis: 'z', seg: 12 }), [c.rv, 0, c.z1]), [0.1, 0, -0.2]);
  // 4070 — vis de couvercle (×16), têtes sur la bride, filetées dans le support de roulement à travers la came.
  for (let i = 0; i < c.nv; i++) {
    const a = ((i + 0.5) / c.nv) * Math.PI * 2;
    api.part('4070', at(S.bolt(0.012, 0.12, 'blackOxide', { axis: '-z', washer: true }), [Math.cos(a) * c.rv, Math.sin(a) * c.rv, zf]), [Math.cos(a) * 0.08, Math.sin(a) * 0.08, -0.5]);
  }
  // 4105 — joint torique entre couvercle et came.
  api.part('4105', at(S.torus(0.108, 0.0022, 'rubber', { axis: 'z' }), [0, 0, c.z1 - 0.001]), [0, 0, -0.12]);
  // 4960 — bouchon de l'orifice de drain (côté).
  {
    const g = group();
    g.add(at(S.nut(0.022, 0.01, 'zinc', { axis: 'x' }), [0.005, 0, 0]));
    g.add(at(S.cyl(0.012, 0.004, 'zinc', { axis: 'x', seg: 20 }), [-0.002, 0, 0]));
    api.part('4960', at(g, [c.r + 0.02, 0, (c.z0 + zf) / 2]), [0.12, 0, 0]);
  }
  return { view: { dir: [0.7, 0.6, -1] } };
}
