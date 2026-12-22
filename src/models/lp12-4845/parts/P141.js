// P141 — Rangement de la lance de remplissage hydraulique 628-4087 « Hydraulic Filler Wand Storage Installation »
// (manuel 2011076, pages 116 et 117) : ligne 113 de la tuyauterie 628-2443 (P117).
// Montage posé sur le porteur : REPÈRE DU PORTEUR (dim.js : origine au sol sous l'axe d'articulation, x vers l'avant,
// y vers le haut, z vers la droite) ; P117 l'insère à l'identité.
// Place (dessin, détail : côté GAUCHE, coin entre le garde-boue « LP12 » et le montant avant de la cabine ; photo ph26) :
// godet de la lance (1) soudé par sa patte sur la face extérieure du montant avant gauche de la cabine, au bas (le
// garde-boue recalé sur ph33 s'arrête à x = −2,55, devant la lance) ; joint torique (2) dans le godet ; deux attaches de capot à sangle caoutchouc (3) : l'une sur la face
// extérieure du montant avant gauche de la cabine (tient la lance debout), l'autre sur la tablette du garde-boue
// (tient le boyau d'aspiration de la lance). La lance et son boyau font partie du groupe de filtration portatif
// 1013413 (P139, ligne 2), posé ici debout dans le godet.
// Cotes : godet Ø 50 × 75 mm, patte 50 × 70 × 5 mm, attaches 1000080 (sangle de 130 mm, poignée en T) estimés à
// l'échelle du détail ; flanc du garde-boue à z = −0,97 (P047), montant de cabine x −2,76 → −2,68, face z = −0,95
// (P053). Hors tout ≈ x −2,76 → −2,42, y 0,70 → 1,76, z −1,02 → −0,90 m.
import { AR } from './P028.js';

/** Lance de remplissage rangée (axe vertical) : x, z de l'axe, bas et haut, rayon du tube. */
export const LANCE = { x: -2.725, z: -0.992, y0: 0.712, y1: 1.84, r: 0.016 };
/** Attache de la tablette (tient le boyau d'aspiration) : centre du boyau tenu. */
export const ATTACHE_TABLETTE = { x: -2.45, y: AR.aile.haut + 0.017, z: -0.935 };

/**
 * Attache de capot 1000080 : crochet zingué vissé sur le support, sangle caoutchouc qui passe par-dessus l'objet
 * tenu (rayon rt, axe local x) et poignée en T. Repère local : support en y = 0 (face d'appui, sangle vers +y),
 * objet tenu centré en [0, h, 0].
 */
export function attacheCapot(api, h, rt) {
  const { S } = api;
  const { at, group, box, cyl, merged } = S;
  const g = group();
  // Crochet (patte zinguée, deux rivets) côté -z, gâche côté +z.
  g.add(merged([
    box(0.03, 0.004, 0.02, 'zinc', { r: 0.001, pos: [0, 0.002, -rt - 0.012] }),
    box(0.03, 0.022, 0.004, 'zinc', { r: 0.001, pos: [0, 0.013, -rt - 0.02] }),
    box(0.03, 0.004, 0.022, 'zinc', { r: 0.001, pos: [0, 0.002, rt + 0.014] }),
    box(0.012, 0.012, 0.006, 'zinc', { pos: [0, 0.008, rt + 0.024] }),
  ], 'zinc'));
  for (const z of [-rt - 0.012, rt + 0.014]) g.add(at(cyl(0.0035, 0.003, 'zinc', { axis: 'y', seg: 10 }), [0, 0.005, z]));
  // Sangle caoutchouc : arc par-dessus l'objet tenu.
  const pts = [[0, 0.014, -rt - 0.018]];
  for (let k = 0; k <= 10; k++) {
    const a = Math.PI - (k / 10) * Math.PI;
    pts.push([0, h + Math.sin(a) * (rt + 0.004), Math.cos(a) * (rt + 0.006)]);
  }
  pts.push([0, 0.016, rt + 0.03]);
  // (attache moulée en caoutchouc, pas un boyau : l'audit des raccords la compte à tort)
  g.add(S.tube(pts, 0.0035, 'rubber', { seg: 24, radial: 8, ends: 'none' }));
  // Poignée en T au bout de la sangle.
  g.add(at(cyl(0.005, 0.04, 'blackCast', { axis: 'x', seg: 12 }), [0, 0.012, rt + 0.036]));
  return g;
}

/** Pose un objet : axe local x → X, axe local y → Y (z complète le trièdre direct), origine en pos. */
export function base(api, obj, X, Y, pos) {
  const { THREE } = api;
  const vx = new THREE.Vector3(...X).normalize(), vy = new THREE.Vector3(...Y).normalize();
  const vz = new THREE.Vector3().crossVectors(vx, vy);
  const g = new THREE.Group();
  g.add(obj);
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(vx, vy, vz));
  g.position.set(...pos);
  return g;
}

export default function P141(api) {
  const { S } = api;
  const { at, group, box, cyl, lathe, extrude } = S;
  const { x, z, y0 } = LANCE;
  const zf = -AR.cab.z; // face extérieure du montant avant gauche de la cabine (le garde-boue s'arrête à x = −2,55)

  // 1 — godet soudé 628-4088 : patte plate sur le flanc, godet tubulaire à fond, cordons.
  {
    const g = group();
    const yb = y0 - 0.012; // fond du godet
    g.add(at(extrude([[-0.025, 0], [0.025, 0], [0.025, 0.06], [0.015, 0.07], [-0.015, 0.07], [-0.025, 0.06]], 0.005, 'red'), [x, yb - 0.005, zf - 0.0025]));
    g.add(at(lathe([[0, 0], [0.025, 0], [0.025, 0.075], [0.021, 0.075], [0.021, 0.006], [0, 0.006]], 'red', { seg: 28 }), [x, yb, z]));
    g.add(box(0.02, 0.05, zf - 0.005 - (z + 0.024), 'red', { pos: [x, yb + 0.03, (zf - 0.005 + z + 0.024) / 2] }));
    g.add(S.weld([[x - 0.025, yb - 0.004, zf - 0.005], [x + 0.025, yb - 0.004, zf - 0.005]], 0.004, 'red'));
    api.part('1', g, [0, -0.1, -0.25]);
  }
  // 2 — joint torique dans le haut du godet.
  api.part('2', at(S.torus(0.0185, 0.0026, 'rubber'), [x, y0 + 0.058, z]), [0, 0.15, -0.3]);

  // 3 — attaches de capot (×2) : montant avant de la cabine (lance) ; tablette du garde-boue (boyau).
  {
    const zp = -0.952; // face extérieure du montant avant gauche de la cabine
    const h = zp - z; // de la face d'appui à l'axe de la lance
    const a = attacheCapot(api, h, LANCE.r);
    // Support local : appui y = 0 → face du montant (normale −z), objet tenu le long de y → axe de la lance.
    api.part('3', base(api, group(a), [0, 1, 0], [0, 0, -1], [x, 1.66, zp]), [0, 0, -0.25]);
  }
  {
    const { x: xa, y: ya, z: za } = ATTACHE_TABLETTE;
    const ys = AR.aile.haut;
    const a = attacheCapot(api, ya - ys, 0.016);
    api.part('3', at(group(a), [xa, ys, za]), [0, 0.25, 0]);
  }
  // Situation (hors liste) : la lance du groupe de filtration 1013413 (P139) rangée dans le godet, et le coin du
  // garde-boue et du montant de cabine qui portent les pièces.
  api.add(S.rod([x, y0, z], [x, LANCE.y1, z], LANCE.r, 'zinc', 20));
  api.add(box(0.012, 0.99, 0.33, 'red', { pos: [AR.aile.x0 + 0.006, 0.995, -AR.ZE + 0.165] }));
  api.add(box(0.36, 0.99, 0.012, 'red', { pos: [AR.aile.x0 + 0.18, 0.995, -AR.ZE + 0.006] }));
  api.add(box(0.36, 0.012, 0.33, 'red', { pos: [AR.aile.x0 + 0.18, AR.aile.haut - 0.006, -AR.ZE + 0.165] }));
  api.add(box(0.08, 1.0, 0.08, 'red', { pos: [-2.72, 1.6, -0.91] }));
  return { view: { dir: [0.3, 0.35, -1] } };
}
