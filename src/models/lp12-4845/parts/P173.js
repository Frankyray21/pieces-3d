// P173 — Répartiteur de graisse 8 points 1013234 (manuel 2011076, pages 148 et 149) : distributeur progressif
// modulaire — plaque d'entrée, quatre sections intermédiaires, plaque de fin, et sur chaque section un tiroir
// doseur (15T, 10T, 10T, 15T de haut en bas, comme le dessin) ; deux sorties par section, chacune avec son
// indicateur de fonctionnement (témoin rouge) et son graisseur de purge.
// Repère du composant : vue de face du dessin — x vers la droite (sorties des deux côtés), y vers le haut (pile
// des sections, entrée en haut), z vers l'avant (faces des tiroirs) ; origine au centre de la face d'appui (dos
// des sections, z = 0), au milieu de la pile. Le parent le pose à plat (dos sur le plancher du caisson).
// Cotes hors tout : 0,17 × 0,22 × 0,06 m (x × y × z), indicateurs compris.
// Estimé (proportions du dessin, sections carrées) : sections 50 mm de large au pas de 35 mm, semelle de 1 po
// (vis 1/4 × 1-3/4 de P163 au travers des plaques d'entrée et de fin avec la tôle du plancher), tiroirs
// 46 × 33 × 26 mm, sorties 1/8 NPT.
import { graisseur, vers } from './P169.js';

export const REPARTITEUR = {
  W: 0.05, // largeur des sections (x)
  p: 0.035, // pas de la pile (y)
  D: 0.0254, // épaisseur de la semelle (z)
  y: (i) => 0.105 - 0.035 * (i + 0.5), // milieu de la section i (0 : entrée, 1 à 4 : intermédiaires, 5 : fin)
  trous: [-0.017, 0.017], // trous de fixation (x) des plaques d'entrée et de fin
  xSortie: 0.025 + 0.028, // bout des indicateurs (raccords 7 de P163)
  ySortie: (k) => 0.105 - 0.035 * (k + 1.5), // sorties de la section intermédiaire k (0 à 3)
};

export default function P173(api) {
  const { S } = api;
  const { at, group, box, cyl, lathe, torus } = S;
  const { W, p, D, y, trous } = REPARTITEUR;
  const PI = Math.PI;

  // Bloc de semelle (sections et plaques) : acier zingué, arêtes adoucies, perçages de liaison sur les faces de
  // contact (joints toriques visibles en éclaté).
  const semelle = (yc, avecTrous) => {
    const g = group();
    if (avecTrous) {
      const b = S.extrude([[-W / 2, -p / 2], [W / 2, -p / 2], [W / 2, p / 2], [-W / 2, p / 2]], D, 'zinc',
        { holes: trous.map((x) => [x, 0, 0.0045]), bevel: 0.0008 });
      g.add(at(b, [0, yc, D / 2]));
      for (const x of trous) g.add(at(S.ring(0.0075, 0.0045, 0.0015, 'zinc', { axis: 'z' }), [x, yc, D + 0.0002]));
    } else g.add(box(W, p - 0.0004, D, 'zinc', { r: 0.0012, pos: [0, yc, D / 2] }));
    return g;
  };

  // 1 — plaque d'entrée : bossage d'entrée 1/4 NPT sur le dessus.
  {
    const g = semelle(y(0), true);
    g.add(lathe([[0.0045, 0.105], [0.009, 0.105], [0.009, 0.111], [0.0045, 0.111], [0.0045, 0.105]], 'zinc', { seg: 20, pos: [0, 0, D / 2] }));
    api.part('1', g, [0, 0.13, 0]);
  }
  // 2 — plaque de fin.
  api.part('2', semelle(y(5), true), [0, -0.13, 0]);
  // 3 — sections intermédiaires (×4) : deux orifices de sortie (bossages des flancs), joints toriques de liaison.
  for (let k = 0; k < 4; k++) {
    const yc = y(k + 1);
    const g = semelle(yc, false);
    for (const s of [-1, 1]) g.add(at(cyl(0.007, 0.003, 'zinc', { axis: 'x', seg: 18 }), [s * (W / 2 + 0.0015), yc, D / 2]));
    for (const x of [-0.012, 0, 0.012]) g.add(at(torus(0.0028, 0.0007, 'rubber', { axis: 'y' }), [x, yc + p / 2, D / 2]));
    api.part('3', g, [0, (1.5 - k) * 0.04, -0.05]);
  }
  // 4, 5 — tiroirs doseurs 15T et 10T : corps, bouchons des pistons aux deux bouts, deux vis de fixation,
  // repère de débit frappé (plaquette).
  const tiroir = (yc, t15) => {
    const g = group(box(0.046, p - 0.002, 0.026, 'zinc', { r: 0.0015, pos: [0, yc, D + 0.013] }));
    for (const s of [-1, 1]) g.add(at(cyl(0.0085, 0.006, 'zinc', { axis: 'x', seg: 6 }), [s * 0.026, yc, D + 0.014]));
    g.add(S.boltSet([[-0.015, yc, D + 0.026], [0.015, yc, D + 0.026]], 0.005, 0.04, 'blackOxide', { axis: 'z', head: 'button', washer: false }));
    g.add(box(t15 ? 0.016 : 0.012, 0.008, 0.0006, 'blackOxide', { pos: [0, yc, D + 0.0263] }));
    return g;
  };
  [true, false, false, true].forEach((t15, k) => {
    api.part(t15 ? '4' : '5', tiroir(y(k + 1), t15), [0, (1.5 - k) * 0.04, 0.07]);
  });
  // 6 — indicateurs de fonctionnement (×8) vissés dans les sorties : six-pans, corps, témoin rouge.
  // 7 — graisseurs de purge (×8) sur le dessus des indicateurs.
  for (let k = 0; k < 4; k++) {
    const yc = y(k + 1);
    for (const s of [-1, 1]) {
      const x0 = s * (W / 2 + 0.003);
      const g = group(
        lathe([[0, 0], [0.0055, 0], [0.0055, 0.004], [0, 0.004]], 'zinc', { axis: 'x', seg: 14 }),
        at(cyl(0.0069, 0.008, 'brass', { axis: 'x', seg: 6 }), [0.008, 0, 0]),
        at(cyl(0.0058, 0.013, 'brass', { axis: 'x', seg: 18 }), [0.0185, 0, 0]),
        at(cyl(0.0025, 0.008, 'red', { seg: 12 }), [0.018, 0.009, 0]),
      );
      if (s < 0) g.rotation.y = PI;
      g.position.set(x0, yc, D / 2);
      api.part('6', g, [s * 0.05, (1.5 - k) * 0.04, 0]);
      api.part('7', vers(api, graisseur(api, 'zinc'), [0, 0, 1], [x0 + s * 0.012, yc, D / 2 + 0.0058]), [s * 0.05, (1.5 - k) * 0.04, 0.05]);
    }
  }
  return { view: { dir: [0.35, 0.3, 1] } };
}
