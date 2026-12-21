// P027 — Support d'écran et manette (page 27) : écran tactile EI-091 (rep. 2) dans son coffret à couvercle relevable,
// télécommande (émetteur) EI-090 (rep. 1) posée devant sur sa tablette, pied TCA002 (rep. 3).
//
// REPÈRE LOCAL (layout.js, ECRAN) : origine au sol au centre du pied, Y vers le haut, écran tourné vers +X.
// Pied (p. 27) : traverse le long de Z, deux pattes pliées qui avancent vers +X et descendent au sol, deux talons
// courts vers −X, colonne carrée télescopique au milieu de la traverse.
// Cotes [estimé] : aucune cote au manuel ; écran pris à hauteur de travail debout (centre à ≈ 1,25 m), coffret de
// 0,36 × 0,30 m, émetteur ventral de 0,30 × 0,17 m (proportions de la p. 27). Peint en jaune comme la foreuse.
import { bx } from './_compartiment.js';
import { enJaune } from '../peinture.js';

export default enJaune(P027);
function P027(api) {
  const S = api.S;
  const { at, group, box, cyl } = S;

  // 3 — Pied : traverse, pattes, colonne, platine inclinée du coffret et tablette de la manette.
  {
    const g = group();
    const yT = 0.2; // axe de la traverse
    g.add(bx(S, [-0.03, yT - 0.025, -0.36], [0.03, yT + 0.025, 0.36], 'yellow', 0.004));
    for (const s of [-1, 1]) {
      const z = s * 0.36;
      g.add(S.tube([[-0.14, 0.02, z + s * 0.02], [-0.14, 0.16, z + s * 0.02], [-0.1, yT, z + s * 0.015], [0, yT, z], [0.12, yT, z + s * 0.03], [0.34, 0.14, z + s * 0.1], [0.4, 0.02, z + s * 0.12]], 0.024, 'yellow', { sharp: true, tension: 0.15, radial: 4, seg: 40 }));
      for (const [x, zz] of [[-0.14, z + s * 0.02], [0.4, z + s * 0.12]]) g.add(at(box(0.06, 0.012, 0.06, 'rubber'), [x, 0.006, zz]));
    }
    g.add(bx(S, [-0.03, yT, -0.03], [0.03, 0.72, 0.03], 'yellow', 0.004)); // colonne (fourreau)
    g.add(bx(S, [-0.022, 0.6, -0.022], [0.022, 1.02, 0.022], 'steel', 0.003)); // coulisse
    g.add(at(cyl(0.006, 0.03, 'blackOxide', { axis: 'x' }), [0.04, 0.68, 0])); // vis de blocage
    g.add(at(S.ball(0.014, 'black'), [0.06, 0.68, 0]));
    // Platine du coffret (inclinée de 20° vers l'arrière) et tablette de la manette.
    g.add(at(box(0.008, 0.2, 0.2, 'yellow'), [-0.03, 1.22, 0], [0, 0, 0.35]));
    g.add(bx(S, [-0.03, 1.0, -0.03], [0.03, 1.14, 0.03], 'yellow'));
    g.add(at(box(0.2, 0.006, 0.26, 'yellow'), [0.15, 1.0, 0]));
    g.add(at(box(0.006, 0.03, 0.26, 'yellow'), [0.25, 1.015, 0]));
    api.part('3', g, [0, -0.3, 0]);
  }

  // 2 — Écran tactile dans son coffret : boîtier, dalle vitrée, deux rangées de touches, couvercle relevé.
  {
    const g = group();
    g.add(box(0.12, 0.3, 0.36, 'grey', { r: 0.008 }));
    g.add(at(box(0.004, 0.2, 0.25, 'glass'), [0.061, 0, 0]));
    g.add(at(box(0.003, 0.25, 0.32, 'black'), [0.0595, 0, 0]));
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) g.add(at(cyl(0.008, 0.004, 'lightGrey', { axis: 'x' }), [0.062, -0.085 + k * 0.034, s * 0.142]));
    // Couvercle articulé sur l'arête du haut, relevé.
    g.add(at(box(0.006, 0.3, 0.36, 'grey'), [0.1, 0.27, 0], [0, 0, -0.45]));
    g.add(at(cyl(0.006, 0.34, 'steel', { axis: 'z' }), [0.062, 0.153, 0]));
    api.part('2', at(g, [0.04, 1.27, 0], [0, 0, 0.35]), [0, 0.35, 0]);
  }

  // 1 — Télécommande (émetteur ventral) : boîtier évasé, arceau de protection, leviers et sélecteurs.
  {
    const g = group();
    g.add(box(0.17, 0.07, 0.3, 'charcoal', { r: 0.02 }));
    g.add(at(box(0.19, 0.012, 0.32, 'safety', { r: 0.005 }), [0, 0.035, 0]));
    g.add(S.tube([[-0.07, 0.04, -0.15], [-0.07, 0.11, -0.16], [-0.07, 0.11, 0.16], [-0.07, 0.04, 0.15]], 0.006, 'black', { sharp: true, tension: 0.2, radial: 6, seg: 24 }));
    g.add(S.tube([[0.07, 0.04, -0.15], [0.07, 0.11, -0.16], [0.07, 0.11, 0.16], [0.07, 0.04, 0.15]], 0.006, 'black', { sharp: true, tension: 0.2, radial: 6, seg: 24 }));
    for (const z of [-0.1, -0.05, 0.05, 0.1]) {
      g.add(at(cyl(0.004, 0.035, 'steel'), [0.02, 0.06, z]));
      g.add(at(S.ball(0.009, 'black'), [0.02, 0.08, z]));
    }
    for (const z of [-0.09, -0.03, 0.03, 0.09]) g.add(at(cyl(0.008, 0.016, 'black'), [-0.035, 0.05, z]));
    g.add(at(cyl(0.014, 0.02, 'fluoRed'), [0.02, 0.052, 0])); // arrêt d'urgence
    g.add(at(box(0.05, 0.05, 0.11, 'black', { r: 0.005 }), [0, -0.055, 0])); // batterie
    api.part('1', at(g, [0.15, 1.045, 0]), [0.4, 0.1, 0]);
  }

  return { view: { dir: [1, 0.35, 0.7] } };
}
