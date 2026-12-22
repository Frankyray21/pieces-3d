// P177 — Extincteur 20 lb ABC 625-9464 (manuel 2011076, pages 152 et 153).
// Composant. Repère propre : origine au pied du support, sur la face d'appui de la platine (face posée contre la
// machine) ; y le long de l'axe de la bouteille (tête vers le haut), la bouteille devant la platine du côté -x,
// z vers la droite de la vue du dessin (le dessin est vu depuis +z : flexible à gauche, platine à droite).
// Cotes : bouteille de 6 po de diamètre (désignation 1007693) ; le reste à l'échelle du dessin (≈ 0,69 mm/px à la
// définition de la page : corps 0,48 m, hauteur hors tout 0,62 m, platine 0,36 m, sangle à 0,26 m du pied).
// Hors tout ≈ 0,20 (x) × 0,62 (y) × 0,16 (z) m.
// Pose par le parent (P175) : couchée sur la tablette du garde-boue droit, tête vers la cabine (photo de droite).
import { inch } from '../dim.js';
import { assouplir, gaine } from '../cassette/souple.js';

export const EXT = { R: inch(3), t: 0.004, jeu: 0.008, h: 0.48 };

export default function P177(api) {
  const { S } = api;
  const { at, group, box, cyl, lathe, ring, tube } = S;
  const { R, t, jeu, h } = EXT;
  const xa = -(t + jeu + R); // axe de la bouteille

  // 1 — support 20 lb (1003920) : platine verticale pliée en U, pied en gradin sous la bouteille, sangle à boucle.
  {
    const g = group();
    const hp = 0.36, wp = 0.075;
    // Platine (âme et deux bords tombés), trous de fixation.
    g.add(at(S.extrude([[-wp / 2, 0], [wp / 2, 0], [wp / 2, hp], [-wp / 2, hp]], t, 'red',
      { holes: [[0, 0.07, 0.0045], [0, hp - 0.05, 0.0045]] }), [-t / 2, 0, 0], [0, Math.PI / 2, 0]));
    for (const s of [-1, 1]) g.add(box(0.014, hp, t, 'red', { pos: [-t - 0.007, hp / 2, s * (wp / 2 - t / 2)] }));
    // Pied : tôle pliée en gradin (profil du dessin) qui reçoit le fond de la bouteille.
    const pied = S.extrude([[0, 0], [-2 * R - jeu - 0.01, 0], [-2 * R - jeu - 0.01, 0.006], [-0.075, 0.006], [-0.065, 0.02],
      [-0.012, 0.02], [-0.004, 0.032], [0, 0.032]], 0.06, 'red');
    g.add(pied);
    // Sangle : bande cintrée autour de la bouteille, oreilles et boucle à levier côté flexible.
    const ys = 0.26;
    g.add(at(ring(R + 0.003, R, 0.032, 'red', { seg: 40 }), [xa, ys, 0]));
    g.add(box(jeu + 0.004, 0.032, 0.03, 'red', { pos: [-t - jeu / 2, ys, 0] }));
    g.add(box(0.022, 0.03, 0.012, 'blackCast', { r: 0.003, pos: [xa - R - 0.009, ys, 0] }));
    g.add(at(cyl(0.003, 0.034, 'zinc', { axis: 'y' }), [xa - R - 0.019, ys, 0]));
    g.add(S.bolt(0.006, 0.012, 'zinc', { axis: 'x', pos: [-t, 0.07, 0] }));
    g.add(S.bolt(0.006, 0.012, 'zinc', { axis: 'x', pos: [-t, hp - 0.05, 0] }));
    api.part('1', g, [0.12, 0, 0]);
  }

  // 2 — extincteur 20 lb ABC (1007693) : bouteille rouge à fond bombé, collet, tête à levier et poignée,
  //     goupille de sécurité, manomètre, flexible et lance.
  {
    const g = group();
    const y0 = 0.02;
    g.add(at(lathe([[0, 0], [R - 0.012, 0], [R, 0.012], [R, h - 0.05], [R - 0.006, h - 0.026], [R - 0.02, h - 0.01], [R - 0.04, h - 0.002], [0.03, h], [0, h]], 'red', { seg: 40 }), [xa, y0, 0]));
    g.add(at(ring(R + 0.001, R - 0.004, 0.008, 'red', { seg: 40 }), [xa, y0 + 0.004, 0]));
    // Étiquette blanche du mode d'emploi (face avant, côté +z).
    g.add(at(S.shell(R + 0.0008, R + 0.0002, 0.12, 'white', { seg: 40 }), [xa, y0 + 0.2, 0]));
    // Collet fileté et tête laiton noircie.
    const yt = y0 + h;
    g.add(at(cyl(0.043, 0.014, 'blackCast', { axis: 'y', seg: 28 }), [xa, yt + 0.007, 0]));
    g.add(at(box(0.034, 0.06, 0.03, 'blackCast', { r: 0.004 }), [xa, yt + 0.044, 0]));
    g.add(at(S.gauge(0.016, { axis: 'z' }), [xa, yt + 0.044, 0.016]));
    // Levier de percussion et poignée de transport (profils du dessin), axe et goupille à anneau.
    const levier = S.extrude([[0, 0], [0.012, 0.006], [0.092, 0.012], [0.1, 0.002], [0.092, -0.006], [0.01, -0.008]], 0.022, 'blackCast', { bevel: 0.002 });
    g.add(at(levier, [xa - 0.004, yt + 0.066, 0], [0, 0, 0.08]));
    g.add(at(levier.clone(), [xa - 0.017, yt + 0.078, 0], [0, 0, 0.42]));
    g.add(at(cyl(0.004, 0.03, 'steel', { axis: 'z' }), [xa - 0.015, yt + 0.078, 0]));
    g.add(at(S.torus(0.009, 0.0016, 'steel', { axis: 'z' }), [xa - 0.006, yt + 0.09, 0.017]));
    // Flexible noir : de la tête vers la gauche, descend le long de la bouteille ; lance conique sous la sangle.
    const xh = xa - R - 0.018;
    // (embout serti vissé dans le flanc de la tête)
    g.add(at(S.nut(0.02, 0.008, 'blackCast', { axis: 'x' }), [xa - 0.021, yt + 0.05, 0]));
    g.add(at(cyl(0.0115, 0.02, 'blackCast', { axis: 'x', seg: 16 }), [xa - 0.034, yt + 0.05, 0]));
    g.add(gaine(assouplir([[xa - 0.026, yt + 0.05, 0], [xa - 0.05, yt + 0.05, 0], [xh, yt - 0.02, 0], [xh, 0.36, 0], [xh, 0.3, 0]], 0.009, { tete: 0.02, courbure: 5.5, cle: 'P177 lance' }), 0.009));
    g.add(at(lathe([[0, 0], [0.006, 0], [0.011, 0.07], [0.012, 0.075], [0, 0.075]], 'blackCast', { seg: 16 }), [xh, 0.225, 0]));
    api.part('2', g, [-0.25, 0, 0]);
  }

  return { view: { dir: [0.3, 0.3, 1] } };
}
