// P167 — Pompe à graisse, section A 1011156-A (manuel 2011076, pages 142 et 143) : pompe 24 V à réservoir de
// 8 L (1, éclatée en P169), contacteur de proximité de niveau sur son support, et sortie de la pompe : té 2090-4-4
// avec manomètre 5000 psi, union et filtre en ligne sous le clapet de surpression.
// Repère : celui de la pompe (P169) — origine au centre de la face de fixation (dos de la bride du carter, z = 0),
// y = axe du réservoir vers le haut, z vers l'avant, x vers la droite du dessin (sortie). Axe du réservoir à
// z = 0,147 m.
// Cotes hors tout : 0,40 × 0,57 × 0,27 m (x × y × z).
// Coté : manomètre Ø 2-1/2 po (5000 psi, cadran du commerce), raccords -4 (1/4 po). Estimé à l'échelle de la vue
// de face de la page 142 (réservoir Ø 230 mm) : té à 0,156 m de l'axe, colonne de sortie à 0,19 m, filtre
// Ø 22 × 62 mm ; contacteur à 45° derrière le réservoir (vue de dessus), 0,14 m au-dessus de l'origine.
import { sousOu } from '../outils.js';
import { POMPE } from './P169.js';

export default function P167(api) {
  const { S } = api;
  const { at, group, box, cyl, lathe, torus } = S;
  const { Zc, yE, xS, yH } = POMPE;
  const PI = Math.PI;
  const C = (x, y, z = 0) => [x, y, Zc + z];
  const xT = 0.156; // centre du té 4

  // 1 — pompe 24 V 8 L (éclatée en P169) ; à défaut, silhouette : carter, réservoir, couvercle.
  api.part('1', sousOu(api, 'P169', () => group(
    box(0.22, 0.144, 0.235, 'blackCast', { r: 0.01, pos: [0, 0, 0.13] }),
    at(cyl(0.115, 0.24, 'lightGrey', { seg: 40 }), C(0, 0.236)),
    at(cyl(0.104, 0.034, 'plastic', { seg: 40 }), C(0, 0.373)),
  )), [0, 0, 0], { labelAt: C(-0.06, 0.25, 0.11) });

  // 2 — patin de montage du contacteur (option) : semelle vissée sur le prolongement arrière du carter, montant
  // tourné à 45° vers l'axe du réservoir.
  const a = PI / 4; // direction (x, -z) vue de dessus
  const rad = (r) => [Math.cos(a) * r, -Math.sin(a) * r];
  {
    const [px, pz] = rad(0.168);
    const g = group(box(0.05, 0.005, 0.034, 'zinc', { pos: [0.088, yH + 0.0025, 0.034] }));
    g.add(at(box(0.005, 0.1, 0.04, 'zinc', { r: 0.001 }), C(px, yH + 0.05, pz), [0, a, 0]));
    g.add(at(box(0.03, 0.005, 0.04, 'zinc'), C(px - 0.009, yH + 0.0025, pz + 0.009), [0, a, 0]));
    g.add(S.boltSet([[0.075, yH + 0.005, 0.034], [0.1, yH + 0.005, 0.034]], 0.005, 0.012, 'zinc'));
    api.part('2', g, [0.12, 0.05, -0.12]);
  }
  // 3 — contacteur de proximité 24 V N/F : boîtier, face de détection vers le réservoir, deux vis, câble.
  {
    const [px, pz] = rad(0.145), [qx, qz] = rad(0.125);
    const g = group(at(box(0.036, 0.024, 0.024, 'grey', { r: 0.003 }), C(px, 0.14, pz), [0, a, 0]));
    g.add(at(cyl(0.009, 0.01, 'plastic', { axis: 'x', seg: 20 }), C(qx, 0.14, qz), [0, a, 0]));
    for (const dy of [-0.007, 0.007]) {
      const [bx, bz] = rad(0.166);
      g.add(at(S.bolt(0.004, 0.012, 'zinc', { axis: 'x' }), C(bx, 0.14 + dy, bz + 0.006), [0, a, 0]));
    }
    const [cx, cz] = rad(0.163), [dx, dz] = rad(0.2);
    g.add(S.cable([C(cx, 0.152, cz), C(cx + 0.01, 0.17, cz - 0.01), C(dx, 0.175, dz), C(dx + 0.05, 0.168, dz + 0.01)], 0.003)); // (le long de la face intérieure du flanc)
    api.part('3', g, [0.18, 0.06, -0.18]);
  }

  // 4 — té 2090-4-4 : corps carré, mamelon mâle vers le clapet 34, orifice avant du manomètre.
  {
    const g = group(box(0.018, 0.018, 0.018, 'zinc', { r: 0.002, pos: C(xT, yE) }));
    g.add(lathe([[0, 0.164], ...S.thread(0.0045, 0.164, 0.172, { maxTurns: 3 }), [0, 0.172]], 'zinc', { axis: 'x', seg: 12, pos: C(0, yE) }));
    g.add(at(cyl(0.0085, 0.004, 'zinc', { axis: 'x', seg: 6 }), C(0.167, yE)));
    g.add(at(cyl(0.0075, 0.004, 'zinc', { axis: 'z', seg: 20 }), C(xT, yE, 0.011)));
    api.part('4', g, [0.1, 0, 0.12]);
  }
  // 5 — manomètre 5000 psi Ø 2-1/2 po à raccord arrière : boîtier chromé, lunette, cadran gradué, aiguille.
  {
    const r = 0.032, z0 = 0.03;
    const g = group(lathe([[0, 0], [0.029, 0], [0.031, 0.002], [0.031, 0.022], [r, 0.023], [r, 0.027], [0.03, 0.029], [0.028, 0.029], [0.028, 0.026], [0, 0.026]], 'chrome', { axis: 'z', seg: 36, pos: C(xT, yE, z0) }));
    g.add(at(cyl(0.0275, 0.001, 'white', { axis: 'z', seg: 36 }), C(xT, yE, z0 + 0.0262)));
    const t = [];
    for (let i = 0; i <= 10; i++) {
      const q = (-135 + i * 27) * (PI / 180), l = i % 2 ? 0.003 : 0.005, rr = 0.023 - l / 2;
      t.push(at(box(i % 2 ? 0.0006 : 0.0011, l, 0.0004), C(xT + Math.sin(q) * rr, yE + Math.cos(q) * rr, z0 + 0.0268), [0, 0, -q]));
    }
    t.push(at(cyl(0.0022, 0.0015, 'black', { axis: 'z', seg: 12 }), C(xT, yE, z0 + 0.0275)));
    g.add(S.merged(t, 'black'));
    g.add(at(box(0.0012, 0.02, 0.0005, 'red'), C(xT + 0.006, yE + 0.007, z0 + 0.0282), [0, 0, -0.7]));
    // Raccord arrière : six-pans et queue filetée dans le té.
    g.add(at(cyl(0.0081, 0.006, 'brass', { axis: 'z', seg: 6 }), C(xT, yE, z0 - 0.005)));
    g.add(lathe([[0, 0.009], ...S.thread(0.0045, 0.009, z0 - 0.008, { maxTurns: 4 }), [0, z0 - 0.008]], 'brass', { axis: 'z', seg: 12, pos: C(xT, yE, 0) }));
    api.part('5', g, [0, 0, 0.2]);
  }
  // 6 — adaptateur union sous le clapet de surpression : écrou tournant et corps six-pans.
  api.part('6', group(
    at(cyl(0.0115, 0.01, 'zinc', { seg: 6 }), C(xS, -0.01)),
    at(cyl(0.0095, 0.004, 'zinc', { seg: 24 }), C(xS, -0.017)),
    at(cyl(0.01, 0.01, 'zinc', { seg: 6 }), C(xS, -0.024)),
  ), [0.12, -0.04, 0]);
  // 7 — filtre en ligne : corps cylindrique entre deux six-pans, embout mâle -4 vers le bas.
  {
    const g = group(at(cyl(0.011, 0.008, 'zinc', { seg: 6 }), C(xS, -0.033)));
    g.add(lathe([[0, -0.08], [0.0095, -0.08], [0.011, -0.078], [0.011, -0.04], [0.0095, -0.037], [0, -0.037]], 'zinc', { seg: 24, pos: C(xS, 0) }));
    g.add(at(torus(0.0108, 0.0008, 'zinc'), C(xS, -0.058)));
    g.add(at(cyl(0.011, 0.008, 'zinc', { seg: 6 }), C(xS, -0.085)));
    g.add(lathe([[0, -0.102], [0.0035, -0.102], ...S.thread(0.0055, -0.1, -0.089, { maxTurns: 3 }).reverse().map(([r, y]) => [r, y]).reverse(), [0, -0.089]], 'zinc', { seg: 12, pos: C(xS, 0) }));
    api.part('7', g, [0.12, -0.1, 0]);
  }

  return { view: { dir: [0.4, 0.25, 1] } };
}
