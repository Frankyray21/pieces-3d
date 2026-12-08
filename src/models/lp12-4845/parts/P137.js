// P137 — Filtre de pression 1013412 « Pressure Filter » (manuel 2011076, pages 112 et 113).
// Composant. Repère : origine au milieu de la face de fixation de la tête (dessus, deux bossages taraudés),
// y vers le haut (la cuve pend vers -y), x le long des orifices (entrée et sortie à brides quatre vis de part et
// d'autre), z en travers.
// Seules les lignes 2 (élément filtrant) et 3 (trousse de joints : joint de cuve, joint d'élément, joints de
// l'indicateur) sont des pièces de la liste ; la tête, la cuve et l'indicateur de colmatage montrés par le dessin
// sont posés comme pièces de situation (sans repère).
// Cotes hors tout : 0,25 × 0,47 × 0,13 m.
// Estimé (échelle du dessin rapportée à la cuve, filtre haute pression à brides SAE 1 po) : tête 200 × 110 ×
// 120 mm, orifices Ø 25 mm sur plages de 70 mm, cuve Ø 120 × 330 mm, élément plissé Ø 92 × 230 mm.

export default function P137(api) {
  const { S } = api;
  const { at, group, box, cyl, lathe } = S;
  const yT = -0.115; // dessous de la tête (portée de la cuve)

  // Tête moulée : corps central, plages d'orifices, bossages de fixation, indicateur de colmatage (situation).
  {
    const g = group();
    g.add(box(0.12, 0.11, 0.12, 'blackCast', { r: 0.012, pos: [0, -0.055, 0] }));
    g.add(at(cyl(0.064, 0.03, 'blackCast', { axis: 'y', seg: 40 }), [0, yT + 0.015, 0]));
    for (const s of [-1, 1]) {
      // Plage d'orifice à quatre taraudages (bride SAE) et col de raccordement.
      g.add(at(cyl(0.032, 0.04, 'blackCast', { axis: 'x', seg: 24 }), [s * 0.072, -0.055, 0]));
      g.add(box(0.022, 0.075, 0.075, 'blackCast', { r: 0.006, pos: [s * 0.1, -0.055, 0] }));
      g.add(at(cyl(0.0125, 0.003, 'black', { axis: 'x', seg: 20 }), [s * 0.1115, -0.055, 0]));
      for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(at(cyl(0.004, 0.003, 'black', { axis: 'x', seg: 10 }), [s * 0.1115, -0.055 + u * 0.026, v * 0.026]));
      // Bossages de fixation du dessus.
      g.add(at(cyl(0.013, 0.012, 'blackCast', { axis: 'y', seg: 18 }), [s * 0.04, -0.006, 0.035]));
      g.add(at(cyl(0.005, 0.002, 'black', { axis: 'y', seg: 10 }), [s * 0.04, 0.0005, 0.035]));
    }
    // Indicateur de colmatage vissé sur le dessus (six-pans et chapeau).
    g.add(at(S.nut(0.027, 0.012, 'zinc'), [-0.03, 0.006, -0.03]));
    g.add(at(cyl(0.011, 0.024, 'zinc', { axis: 'y', seg: 18 }), [-0.03, 0.024, -0.03]));
    g.add(at(cyl(0.015, 0.012, 'red', { axis: 'y', seg: 18 }), [-0.03, 0.042, -0.03]));
    api.add(g);
  }
  // Cuve vissée sous la tête : collet, fût, fond bombé et bouchon de vidange (situation).
  {
    const g = group();
    g.add(lathe([[0.054, yT], [0.064, yT], [0.064, yT - 0.035], [0.06, yT - 0.04], [0.06, yT - 0.31], [0.05, yT - 0.325], [0.02, yT - 0.33], [0.02, yT - 0.327],
      [0.054, yT - 0.31], [0.054, yT]].reverse(), 'blackCast', { seg: 48 }));
    g.add(at(S.ring(0.0645, 0.06, 0.003, 'blackCast'), [0, yT - 0.05, 0]));
    g.add(at(S.nut(0.027, 0.014, 'zinc'), [0, yT - 0.337, 0]));
    api.add(g);
  }

  // 2 — élément filtrant : plis de papier entre deux flasques, tube central perforé.
  {
    const g = group();
    const y0 = yT - 0.27, y1 = yT - 0.03;
    g.add(at(S.gear(0.036, 0.045, 64, y1 - y0 - 0.02, 'lightGrey', { axis: 'y', hole: 0.03 }), [0, (y0 + y1) / 2, 0]));
    for (const y of [y0 + 0.005, y1 - 0.005]) g.add(at(S.ring(0.046, 0.018, 0.01, 'zinc'), [0, y, 0]));
    g.add(at(S.shell(0.03, 0.028, y1 - y0 - 0.02, 'zinc', { seg: 24 }), [0, (y0 + y1) / 2, 0]));
    g.add(at(cyl(0.024, 0.012, 'zinc', { axis: 'y', seg: 24 }), [0, y1 + 0.006, 0]));
    api.part('2', g, [0.32, -0.15, 0], { labelAt: [0.046, (y0 + y1) / 2, 0] });
  }
  // 3 — trousse de joints : joint de cuve, joint de l'élément, joints de l'indicateur.
  api.part('3', group(
    at(S.torus(0.059, 0.0025, 'rubber'), [0, yT - 0.002, 0]),
    at(S.torus(0.024, 0.002, 'rubber'), [0, yT - 0.017, 0]),
    at(S.torus(0.011, 0.0015, 'rubber'), [-0.03, 0.001, -0.03]),
  ), [0.2, -0.06, 0], { labelAt: [0.059, yT, 0] });
  return { view: { dir: [1, 0.4, 0.8] } };
}
