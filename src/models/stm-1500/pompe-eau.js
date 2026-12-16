// Pompe à eau FMC 435 de la STM-1500, ensemble UM-058-800PP (page « Water pump (FMC 435) assembly for STM-1500 » du
// manuel, assemblage P036) : pompe à pistons Bean 435 bleue sur sa plaque de montage grise UM-020-308C, traîneau de
// deux profilés C4 × 5,4 (UM-058-801P) reliés par deux barres, arceau de levage à anneau, moteur hydraulique White
// (UMV-08) accouplé par le boîtier UMV-05. Le moteur est alimenté par la sortie « WATER PUMP OUT » de la console
// (plaque CA10, bloc pompe à eau et malaxeur de la page 4.4.1). Le manuel ne donne pas de cotes : proportions prises
// sur le dessin de la page, pompe d'environ 0,45 m de long.
// Repère : origine au sol au centre du traîneau, X le long de l'axe de la pompe (moteur vers −X, tête de pompe vers
// +X), Y vers le haut.
export const POMPE = {
  // Orifice du moteur White (dessus du moteur) et refoulement d'eau (bout de la tête de pompe), avec leur normale.
  moteur: { p: [-0.4, 0.335, 0], n: [0, 1, 0] },
  eau: { p: [0.3, 0.25, 0.09], n: [1, 0, 0] },
};

export function pompeEau(api) {
  const { box, cyl, ring, group, at } = api.S;
  const g = [];
  // Traîneau : deux profilés C4 (âme verticale, ailes vers l'intérieur), barres rondes entre eux, arceau de levage.
  for (const s of [-1, 1]) {
    g.push(at(box(0.95, 0.102, 0.006, 'black'), [0, 0.051, s * 0.26]));
    g.push(at(box(0.95, 0.008, 0.04, 'black'), [0, 0.004, s * (0.26 - 0.02)]), at(box(0.95, 0.008, 0.04, 'black'), [0, 0.098, s * (0.26 - 0.02)]));
    g.push(at(box(0.04, 0.58, 0.04, 'black'), [0.16, 0.39, s * 0.24])); // montants de l'arceau
  }
  for (const x of [-0.32, 0.32]) g.push(at(cyl(0.016, 0.5, 'black', { axis: 'z', seg: 16 }), [x, 0.05, 0]));
  g.push(at(box(0.04, 0.04, 0.52, 'black'), [0.16, 0.7, 0]));
  g.push(at(ring(0.05, 0.035, 0.015, 'black', { axis: 'z' }), [0.16, 0.765, 0]));
  // Plaque de montage grise à pattes pliées.
  g.push(at(box(0.5, 0.006, 0.4, 'grey'), [-0.02, 0.135, 0]));
  for (const s of [-1, 1]) g.push(at(box(0.5, 0.035, 0.006, 'grey'), [-0.02, 0.117, s * 0.2]));
  // Pompe Bean 435 : carter bleu, bouchon de remplissage noir, tête de pompe à trois clapets, chapeaux de soupape.
  g.push(at(box(0.3, 0.24, 0.32, 'umBlue', { r: 0.03 }), [-0.07, 0.258, 0]));
  g.push(at(cyl(0.03, 0.03, 'black', { seg: 18 }), [-0.07, 0.393, 0.04]));
  g.push(at(box(0.18, 0.16, 0.34, 'umBlue', { r: 0.015 }), [0.17, 0.235, 0]));
  for (const z of [-0.1, 0, 0.1]) {
    g.push(at(cyl(0.022, 0.04, 'umBlue', { seg: 16 }), [0.2, 0.335, z]));
    g.push(at(cyl(0.012, 0.03, 'steel', { seg: 12 }), [0.2, 0.37, z]));
    g.push(at(cyl(0.025, 0.02, 'umBlue', { axis: 'x', seg: 16 }), [0.27, 0.2, z]));
  }
  g.push(at(cyl(0.022, 0.04, 'steel', { axis: 'x', seg: 16 }), [0.28, POMPE.eau.p[1], POMPE.eau.p[2]])); // refoulement
  // Entraînement : palier W11-CM, boîtier d'accouplement UMV-05, moteur White UMV-08 (noir), sur l'axe de la pompe.
  const y = 0.26;
  g.push(at(cyl(0.07, 0.03, 'umBlue', { axis: 'x', seg: 24 }), [-0.235, y, 0]));
  g.push(at(cyl(0.05, 0.08, 'grey', { axis: 'x', seg: 24 }), [-0.29, y, 0]));
  g.push(at(cyl(0.075, 0.015, 'grey', { axis: 'x', seg: 24 }), [-0.335, y, 0]));
  g.push(at(cyl(0.07, 0.11, 'black', { axis: 'x', seg: 28 }), [-0.4, y, 0]));
  g.push(at(box(0.05, 0.03, 0.05, 'black'), [-0.4, 0.32, 0])); // bossage de l'orifice
  return group(g);
}
