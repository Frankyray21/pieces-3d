// P037 — Réservoir de carburant 626-0520 (manuel 2011076, pages 12 et 13) : cuve soudée UCS-6 (1), plaques de
// visite ovales à tube plongeur (2) et leurs joints (3), voyants de niveau (4), raccords 2082-12 (5), vis
// 5/16 NC × 0,75 (6) et rondelles Grower (7).
// Repère propre : origine au milieu du fond de la cuve ; z le long de la cuve (bout du remplissage et des voyants
// vers +z, côté droit de la machine), y vers le haut, x en travers. P035 le pose sans rotation.
// Cotes hors tout ≈ 0,23 (x) × 0,37 (y) × 0,74 (z).
// Coté : vis 5/16 NC × 3/4, rondelles 5/16, raccords 3/4 NPT (2082-12). Estimé : cuve 0,74 × 0,34 × 0,23 m
// d'après les proportions des trois vues de la page 12 (voyants ≈ 1 po) et la photo ph05 (bout rouge à deux
// voyants visible entre la cabine et le garde-boue droit) ; encoches d'appui 55 × 70 mm, chanfrein du
// remplissage 80 mm.
import * as THREE from 'three';

export const CUVE = {
  L: 0.74, H: 0.34, W: 0.23,
  enc: { l: 0.055, h: 0.07 }, // encoches d'appui aux deux bouts du fond
  ch: 0.08, // chanfrein du coin haut, bout du remplissage
  xR: -0.055, // décalage en travers du remplissage et des voyants (collerette dans la largeur de la cuve, côté cabine)
  zPV: [-0.1, 0.1], // centres des plaques de visite
};
// Collerette du remplissage : centre et normale (sur le chanfrein).
export const REMPL = {
  p: [CUVE.xR, CUVE.H - CUVE.ch / 2 + 0.004, CUVE.L / 2 - CUVE.ch / 2 + 0.004],
  n: [0, Math.SQRT1_2, Math.SQRT1_2],
};

/** Oriente un objet construit le long de +Y vers la normale n, posé en p. */
function poser(obj, p, n) {
  const g = new THREE.Group();
  g.add(obj);
  g.position.set(...p);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...n).normalize());
  return g;
}

export default function P037(api) {
  const { S } = api;
  const { at, group, box, cyl, lathe, merged } = S;
  const I = (v) => v * 0.0254;
  const { L, H, W, enc, ch, xR, zPV } = CUVE;
  const yT = H; // dessus

  // Plaque ovale (stade) : longueur a (z), largeur b (x), dans le plan XZ.
  const stade = (a, b, n = 10) => {
    const r = b / 2, c = a / 2 - r, pts = [];
    for (let i = 0; i <= n; i++) { const t = -Math.PI / 2 + (Math.PI * i) / n; pts.push([c + r * Math.cos(t), r * Math.sin(t)]); }
    for (let i = 0; i <= n; i++) { const t = Math.PI / 2 + (Math.PI * i) / n; pts.push([-c + r * Math.cos(t), r * Math.sin(t)]); }
    return pts;
  };
  const trousPV = (a, b) => {
    const c = a / 2 - b / 2, out = [];
    for (const dz of [-c, 0, c]) for (const s of [-1, 1]) out.push([dz, s * (b / 2 - 0.012)]);
    out.push([a / 2 - 0.012, 0], [-a / 2 + 0.012, 0]);
    return out;
  };
  const A = 0.15, B = 0.085;

  // 1 — cuve soudée UCS-6 : profil latéral à encoches et chanfrein, ouvertures des plaques, collerette du
  // remplissage, bossages des voyants et du retour, guides de sangle, cordons d'angle.
  {
    const g = group();
    const prof = [[-L / 2 + enc.l, 0], [L / 2 - enc.l, 0], [L / 2 - enc.l, enc.h], [L / 2, enc.h], [L / 2, H - ch], [L / 2 - ch, H],
      [-L / 2, H], [-L / 2, enc.h], [-L / 2 + enc.l, enc.h]];
    const corps = S.extrude(prof, W, 'red', { bevel: 0.004 });
    g.add(at(corps, [0, 0, 0], [0, -Math.PI / 2, 0]));
    // Cadres soudés des ouvertures de visite (épaisseur visible autour des plaques).
    for (const z of zPV) g.add(at(S.extrude(stade(A + 0.012, B + 0.012), 0.006, 'red', { holes: [stade(A - 0.03, B - 0.03).reverse()] }), [0, yT + 0.007, z], [-Math.PI / 2, 0, -Math.PI / 2]));
    // Collerette du remplissage (anneau à quatre trous taraudés) sur le chanfrein.
    g.add(poser(group(
      lathe([[0.034, 0], [0.056, 0], [0.056, 0.012], [0.034, 0.012]], 'red', { seg: 36 }),
      S.weldRing(0.056, 0.005, 'red'),
    ), REMPL.p, REMPL.n));
    // Bossages des voyants (bout +z) et bossage bouché du retour sur la marche de l'encoche.
    for (const y of [0.21, 0.105]) g.add(at(cyl(0.024, 0.008, 'red', { axis: 'z', seg: 24 }), [xR, y, L / 2 + 0.004]));
    g.add(at(cyl(0.02, 0.012, 'red', { axis: 'y', seg: 6 }), [xR, enc.h + 0.006, L / 2 - enc.l / 2]));
    // Bossage de vidange sous le fond.
    g.add(at(cyl(0.022, 0.006, 'red', { axis: 'y', seg: 24 }), [0, -0.003, 0]));
    // Guides de sangle sur les arêtes du dessus (quatre pattes pliées).
    for (const z of [-0.265, 0.26]) for (const s of [-1, 1]) g.add(box(0.012, 0.018, 0.012, 'red', { pos: [s * (W / 2 - 0.006), yT + 0.009, z] }));
    // Cordons d'angle du fond et des bouts.
    for (const s of [-1, 1]) g.add(S.weld([[s * W / 2, 0.002, -L / 2 + enc.l], [s * W / 2, 0.002, L / 2 - enc.l]], 0.005, 'red'));
    api.part('1', g, [0, -0.2, 0]);
  }

  // 3 — joints caoutchouc des plaques (×2) ; 2 — plaques de visite mécano-soudées (×2) : plaque ovale, tube
  // plongeur soudé (aspiration et retour), bossage du raccord 5.
  for (const z of zPV) {
    const joint = S.extrude(stade(A, B), 0.003, 'rubber', { holes: [stade(A - 0.03, B - 0.03).reverse()] });
    api.part('3', at(joint, [0, yT + 0.0115, z], [-Math.PI / 2, 0, -Math.PI / 2]), [0, 0.25, 0]);
    const g = group(at(S.extrude(stade(A, B), 0.006, 'red', { holes: trousPV(A, B).map(([u, v]) => [u, v, I(0.17)]) }), [0, yT + 0.016, z], [-Math.PI / 2, 0, -Math.PI / 2]));
    g.add(at(cyl(I(0.53), H - 0.04, 'steel', { seg: 16 }), [0, (H - 0.04) / 2 + 0.03, z]));
    g.add(at(cyl(0.02, 0.01, 'red', { seg: 24 }), [0, yT + 0.024, z]));
    api.part('2', g, [0, 0.45, 0]);
  }

  // 6 — vis 5/16 NC × 3/4 (×16) et 7 — rondelles Grower 5/16 (×16) : huit par plaque.
  for (const z of zPV) for (const [u, v] of trousPV(A, B)) {
    const p = [v, yT + 0.019, z + u];
    api.part('7', S.washer(I(0.29), I(0.16), I(0.08), 'zinc', { pos: [p[0], p[1] + I(0.04), p[2]] }), [0, 0.55, 0]);
    api.part('6', S.bolt(I(0.3125), I(0.75), 'zinc', { pos: [p[0], p[1] + I(0.08), p[2]] }), [0, 0.65, 0]);
  }

  // 5 — raccords 2082-12 (×3) : sur chaque plaque (aspiration, retour) et vidange sous le fond.
  const raccord = () => merged([
    lathe([[0, 0], [I(0.52), 0], [I(0.52), 0.012], [0, 0.012]], 'zinc', { seg: 6 }),
    lathe([[0, 0.012], [I(0.4), 0.012], [I(0.4), 0.02], [I(0.34), 0.023], [0, 0.023]], 'zinc', { seg: 16 }),
  ], 'zinc');
  for (const z of zPV) api.part('5', at(raccord(), [0, yT + 0.029, z]), [0, 0.6, 0]);
  api.part('5', at(raccord(), [0, -0.006, 0], [Math.PI, 0, 0]), [0, -0.25, 0]);

  // 4 — voyants de niveau (×2) au bout +z : corps six pans, lentille, fond blanc.
  for (const y of [0.21, 0.105]) {
    const v = group(
      lathe([[0, 0], [0.019, 0], [0.019, 0.008], [0.016, 0.011], [0, 0.011]], 'zinc', { seg: 6 }),
      at(cyl(0.013, 0.003, 'glass', { seg: 24 }), [0, 0.0125, 0]),
      at(cyl(0.012, 0.001, 'white', { seg: 24 }), [0, 0.0105, 0]),
    );
    api.part('4', poser(v, [xR, y, L / 2 + 0.008], [0, 0, 1]), [0, 0, 0.25]);
  }
  return { view: { dir: [1, 0.6, 1] } };
}
