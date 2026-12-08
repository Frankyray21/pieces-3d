// P097 — Valve logique 1012564 (manuel 2011076, pages 72 et 73) : corps à cartouche, orifices 1, 2 et 3.
// Repère : origine au centre de la face d'appui inférieure du corps ; x le long du corps (orifice 2 sur la face -x),
// y vers le haut (cartouche), orifice 1 dessous, orifice 3 sur la face +x (numéros frappés sur la face +z).
// Corps (sans ligne propre : il est l'ensemble 1012564) : 3-1/2 × 3 × 1-3/4 po, deux trous de fixation traversants
// en bas (encoches du dessin) ; orifice 2 SAE -12, orifices 1 et 3 SAE -8 (estimés) ; cartouche vissée dessus, six-pans 1-1/4 po.
// Dimensions estimées d'après les proportions du dessin (cavité de cartouche de type T-11A). Hors tout : 0,09 × 0,10 × 0,045 m.
import { inch } from '../dim.js';

const I = inch;

export default function P097(api) {
  const { S } = api;
  const { at, group, box, cyl, lathe } = S;
  const L = I(3.5), H = I(3.0), W = I(1.75);
  const corps = group(box(L, H, W, 'zinc', { r: 0.0015, pos: [0, H / 2, 0] }));
  // Orifices : lamages et alésages sombres.
  const orifice = (p, axis, r) => group(at(cyl(r * 1.45, 0.0016, 'steel', { axis, seg: 28 }), p), at(cyl(r, 0.0024, 'blackOxide', { axis, seg: 24 }), p));
  corps.add(orifice([-L / 2 - 0.0006, H * 0.42, 0], 'x', I(0.45)));
  // Orifices 1 (dessous) et 3 (bout +x), hors de vue sur le dessin ; leurs numéros sont frappés sur la face +z.
  corps.add(orifice([-L * 0.08, -0.0006, 0], 'y', I(0.33)));
  corps.add(orifice([L / 2 + 0.0006, H * 0.62, 0], 'x', I(0.33)));
  for (const [x, y] of [[-L * 0.32, H * 0.25], [L * 0.2, H * 0.25], [L * 0.38, H * 0.78]]) corps.add(at(box(0.0012, I(0.16), 0.0004, 'darkSteel'), [x, y, W / 2 + 0.0002]));
  // Trous de fixation traversants (encoches arrondies du dessin) en bas, aux deux bouts.
  for (const x of [-L / 2 + I(0.35), L / 2 - I(0.35)]) corps.add(at(cyl(I(0.17), W + 0.001, 'blackOxide', { axis: 'z', seg: 16 }), [x, I(0.35), 0]));
  // Lamage de la cavité de cartouche sur le dessus.
  corps.add(at(cyl(I(0.78), 0.0012, 'steel', { seg: 32 }), [-L * 0.08, H + 0.0004, 0]));
  api.add(corps);

  // 1 — cartouche logique 1012564-1 : chapeau six-pans 1-1/4 po, filet 7/8-14 dans la cavité, chemise à
  // fenêtres et clapet conique (sous le corps en vue éclatée).
  const c = group(
    at(S.nut(I(1.25), I(0.45), 'steel'), [0, I(0.36), 0]),
    lathe([[0, I(0.58)], [I(0.45), I(0.58)], [I(0.5), I(0.62)], [I(0.5), I(0.78)], [I(0.42), I(0.84)], [0, I(0.84)]], 'steel', { seg: 28 }),
    lathe([[0, -I(2.1)], [I(0.18), -I(2.1)], [I(0.3), -I(1.95)], [I(0.3), -I(1.2)], [I(0.36), -I(1.15)], [I(0.36), -I(0.55)],
      ...S.thread(I(0.4375), -I(0.5), I(0.05), { pitch: I(1 / 14) * 2, maxTurns: 6 }), [I(0.55), I(0.07)], [I(0.55), I(0.14)], [0, I(0.14)]], 'steel', { seg: 28 }),
    at(S.torus(I(0.38), I(0.04), 'rubber'), [0, -I(0.58), 0]),
  );
  api.part('1', at(c, [-L * 0.08, H, 0]), [0, 0.09, 0]);
  return { view: { dir: [-0.9, 0.8, 1.0] } };
}
