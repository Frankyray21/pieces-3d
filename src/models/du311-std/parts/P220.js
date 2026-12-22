// P220 — Porteur « ASSY, DRIVABLE CARRIER, DU311 » CX030872 (pages 220 et
// 222) : réservoir de carburant (P224), repos du mât (P228), compartiment de
// service (P234), capot moteur (P240), moteur et ses équipements (P246),
// cabine (P278), porteur Pegasus (P292) et réservoir hydraulique (P326),
// tous dessinés dans le repère machine (../layout.js) et posés à
// l'identité ; quatre flexibles #16 6000 psi du circuit de translation
// (8 à 11), d'après la vue de dessus et le détail de la page 220 :
// - 10 et 11 : de la pompe de translation 90 cc (P246 rep. 3, brides A / B de
//   part et d'autre du corps) aux portées 1A et 1B sous le collecteur de
//   translation (P260, sous le filtre à air, côté gauche) ;
// - 8 et 9 : des portées A et B du collecteur au moteur hydraulique de la
//   boîte de transfert (P292 rep. 50, brides code 62 dessous et dessus),
//   le long du flanc intérieur gauche du châssis arrière.
// Tracés : longueurs de la liste à quelques centimètres près (les coudes
// des embouts absorbent l'écart). Tout est sur le châssis arrière.
import { arrondi, teteBride } from './_boyaux.js';

const IN = 0.0254;
// Brides (repère machine) : pompe 90 cc, collecteur (dessous, y 1.21), moteur.
const PUMP_A = [-1.47, 1.32, -0.52], PUMP_B = [-1.77, 1.32, -0.52];
const MAN = { '1A': [-2.255, 1.209, -0.715], '1B': [-2.33, 1.209, -0.715], A: [-2.255, 1.209, -0.635], B: [-2.33, 1.209, -0.635] };
const MOT_A = [-0.79, 0.723, 0], MOT_B = [-0.79, 0.943, 0];

const R = 0.75 * IN; // Ø ext. ≈ 1 1/2 po (tresse 4 nappes)
const BAS = [0, -1, 0], HAUT = [0, 1, 0];
/**
 * Flexibles 8 à 11 : embouts à tête de bride code 62 serrés sous les demi-brides des deux appareils (coudés à 90° quand la
 * place manque), tracé à angles arrondis de 10 cm. Rend { 8: { pts, embouts }, … } (points : Vector3), lu par P020 pour
 * ses colliers. Au collecteur, dont les orifices regardent vers le bas, ils traversent le plancher du capot et la tôle du
 * garde-boue (la page 246 ne montre pas l'ouverture). Le 9 sort sous le réservoir de carburant, qui recouvre le moteur.
 */
export function flexiblesTranslation() {
  const f = (a, da, ca, b, db, via) => {
    const e1 = teteBride({ p: a, d: da }, R, { coude: ca }), e2 = teteBride({ p: b, d: db }, R);
    const k = (e) => e.p.clone().addScaledVector(e.d, 1.2 * R);
    return { pts: arrondi([e1.p, k(e1), ...via, k(e2), e2.p], 0.1, 0.035), embouts: [e1.objet, e2.objet] };
  };
  return {
    // 8 — 97 po : portée B du collecteur → bride supérieure du moteur (coude à plat sous le plancher de la cabine)
    8: f(MOT_B, HAUT, [-1, 0, 0], MAN.B, BAS, [[-1.05, 0.995, -0.014], [-1.518, 0.942, -0.142], [-1.95, 0.99, -0.35], [-2.37, 1.075, -0.435], [-2.345, 1.05, -0.62]]),
    // 9 — 107 po : portée A du collecteur → bride inférieure du moteur
    9: f(MOT_A, BAS, null, MAN.A, BAS, [[-0.79, 0.61, 0], [-1.16, 0.62, -0.06], [-1.5, 0.74, -0.25], [-1.95, 0.93, -0.4], [-2.2, 1.075, -0.44], [-2.25, 1.05, -0.62]]),
    // 10 — 44,5 po : orifice A de la pompe (vers l'avant, coude vers le bas) → portée 1A du collecteur
    10: f(PUMP_A, [1, 0, 0], BAS, MAN['1A'], BAS, [[-1.41, 1.13, -0.48], [-1.52, 1.12, -0.43], [-2.12, 1.09, -0.43], [-2.25, 1.055, -0.6], [-2.255, 1.05, -0.71]]),
    // 11 — 23,75 po : orifice B de la pompe (vers l'arrière) → portée 1B du collecteur
    11: f(PUMP_B, [-1, 0, 0], null, MAN['1B'], BAS, [[-1.93, 1.32, -0.5], [-1.99, 1.09, -0.42], [-2.37, 1.06, -0.455], [-2.36, 1.045, -0.66], [-2.335, 1.045, -0.715]]),
  };
}

export default function P220(api) {
  const { S } = api;
  const P = (ref, obj, e) => api.part(ref, obj, e);

  P('1', api.sub('P224'), [0, -0.3, 0]);
  P('2', api.sub('P228'), [0.3, 0.4, 0]);
  P('3', api.sub('P234'), [0, 0, 0.5]);
  P('4', api.sub('P240'), [0, 0.8, 0]);
  P('5', api.sub('P246'), [0, 0.4, 0]);
  P('6', api.sub('P278'), [0, 0.6, 0.3]);
  P('7', api.sub('P292'), [0, 0, 0]);
  P('12', api.sub('P326'), [0.4, 0.3, 0]);

  // 8 à 11 — flexibles de translation
  const T = flexiblesTranslation(), E = { 8: [0.1, 0.25, 0], 9: [0.1, -0.25, 0], 10: [0, -0.2, -0.3], 11: [0, -0.3, -0.3] };
  for (const n of [8, 9, 10, 11]) P(String(n), S.group(S.tube(T[n].pts.map((p) => p.toArray()), R, 'hose', { seg: n < 10 ? 90 : 60, radial: 14, ends: 'none' }), ...T[n].embouts), E[n]);
  return { view: { dir: [-0.9, 0.8, 1.1] } };
}
