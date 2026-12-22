// Filtre de pression 1013412 (P137), système de filtration portatif 628-3877 (P139) et rangement de la lance (P141).
// P139 et P141 sont cotés 0,26 m en arrière de leur place dans la machine, comme les autres sous-ensembles du porteur.
import { G, T, P, C, tz, ty, conge, fondre, texte, imprime, tuyau, prise, PI } from '../commun.js';
import { P137 as F } from './prises.js';
import { S, allege, boyau, coude, tour } from './pieces.js';

const plaquePompe = () => imprime('pompe-filtration', 0.07, 0.036, (g, w, h) => { g.fillStyle = '#1b1c1e'; g.font = `700 ${h * 0.24}px Arial`; g.textAlign = 'center'; g.fillText('HYDRAULIC', w / 2, h * 0.36); g.fillText('FILL PUMP', w / 2, h * 0.68); g.lineWidth = h * 0.03; g.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h - h * 0.12); }, { fond: '#d9d6c6' });
/** Demi-coupleur rapide à bague, de la prise q vers l'extérieur ; femelle ou mâle. */
export function coupleur(q, r, femelle = true) {
  const o = femelle
    ? fondre(tour([[0, 0], [1.25 * r, 0], [1.25 * r, 0.6 * r], [1.05 * r, 0.7 * r], [1.05 * r, 1.1 * r], [1.75 * r, 1.2 * r], [1.75 * r, 1.7 * r], [1.62 * r, 1.8 * r], [1.75 * r, 1.9 * r], [1.75 * r, 3.6 * r], [1.62 * r, 3.75 * r], [1.62 * r, 4 * r], [1.35 * r, 4 * r], [1.35 * r, 3 * r], [0, 3 * r]], 'zinc', { seg: 24 }), T(S.nut(2.5 * r, 0.8 * r, 'zinc'), [0, 0.45 * r, 0]))
    : fondre(tour([[0, 0], [1.1 * r, 0], [1.1 * r, 1 * r], [1.45 * r, 1.1 * r], [1.45 * r, 1.5 * r], [1.3 * r, 1.6 * r], [1.3 * r, 2.2 * r], [1.2 * r, 2.3 * r], [1.2 * r, 2.5 * r], [1.3 * r, 2.6 * r], [1.3 * r, 3.1 * r], [1.1 * r, 3.4 * r], [0.7 * r, 3.4 * r], [0.7 * r, 2.4 * r], [0, 2.4 * r]], 'zinc', { seg: 24 }), T(S.nut(2.5 * r, 0.8 * r, 'zinc'), [0, 0.45 * r, 0]));
  const V = q.d; o.quaternion.setFromUnitVectors(V.clone().set(0, 1, 0), V); o.position.copy(q.p);
  return G(o);
}

function P137(api) {
  const N = C.noir, bride = (s) => fondre(T(S.box(0.026, 0.078, 0.094, N, { r: 0.008 }), [s * 0.1, -0.052, 0]), T(S.ring(0.019, 0.0145, 0.0012, 'steel', { axis: 'x', seg: 24 }), [s * 0.1131, -0.052, 0]), T(S.cyl(0.0145, 0.0012, 'black', { axis: 'x', seg: 20 }), [s * 0.1126, -0.052, 0]), T(S.cyl(0.031, 0.06, N, { axis: 'x', seg: 28 }), [s * 0.068, -0.052, 0]), ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => T(S.cyl(0.0046, 0.0014, 'black', { axis: 'x', seg: 10 }), [s * 0.1127, -0.052 + a * 0.0119, b * 0.0254])));
  api.add(fondre(
    tour([[0, 0.002], [0.03, 0.002], [0.044, -0.006], [0.054, -0.03], [0.062, -0.056], [0.0645, -0.07], [0.0645, -0.131], [0.0625, -0.134], [0.046, -0.134], [0.046, -0.09], [0, -0.09]], N, { seg: 44 }), bride(1), bride(-1),
    // Dessus : quatre pattes de fixation, indicateur de colmatage.
    ...[[-0.034, -0.034], [0.034, -0.034], [-0.034, 0.034], [0.034, 0.034]].map(([x, z]) => T(S.cyl(0.011, 0.034, N, { seg: 16 }), [x, -0.015, z])),
    T(S.nut(0.03, 0.012, 'zinc', { axis: 'z' }), [0, -0.05, 0.066]), T(S.cyl(0.0125, 0.03, 'black', { axis: 'z', seg: 18 }), [0, -0.05, 0.086]),
    T(tour([[0.061, 0], [0.061, -0.018], [0.0645, -0.022], [0.0645, -0.235], [0.061, -0.25], [0.05, -0.262], [0.03, -0.267], [0, -0.267]], 'black', { seg: 44 }), [0, -0.132, 0]), T(S.nut(0.03, 0.012, 'black'), [0, -0.402, 0]),
  ));
  api.part('2', T(fondre(S.gear(0.036, 0.0455, 44, 0.232, 'cream', { axis: 'y', hole: 0.02 }), ...[-1, 1].map((s) => T(S.ring(0.046, 0.019, 0.01, 'steel'), [0, s * 0.121, 0]))), [0, -0.259, 0]), [0, -0.42, 0]);
  api.part('3', fondre(T(S.torus(0.0605, 0.0022, 'black'), [0, -0.134, 0]), T(S.torus(0.024, 0.0018, 'black'), [0, -0.134, 0]), T(S.torus(0.013, 0.0016, 'black', { axis: 'z' }), [0, -0.05, 0.061])), [0, -0.12, 0]);
  return { view: { dir: [0.75, 0.2, 1] } };
}

/** Lance rigide rangée debout dans son socle (P141), et boyau vers la pompe. */
export const LANCE = { x: -2.725, z: -0.985, bas: 0.72, haut: 1.8 };
export const POMPE = { axe: [1.556, -0.885], refoulement: prise([-1.655, 1.495, -0.961], [0, 0, -1]), aspiration: prise([-1.61, 1.556, -0.961], [0, 0, -1]), plaque: prise([-1.06, 1.415, -0.985], [0, 0, 1]) };
/** Groupe portatif : moteur électrique, pompe, cartouche, lance et ses deux boyaux (photo du compartiment, schéma 628-2441). */
export function unitePortative(o = {}) {
  const [y, z] = POMPE.axe, N = C.noir;
  // moteur électrique à bout rond, corps de pompe, cartouche de filtre grise (photo du compartiment).
  const L = LANCE, R1 = coude(POMPE.refoulement, [1, -0.1, 0], 0.011), R2 = coude(POMPE.aspiration, [0, 1, 0], 0.011), haut = prise([L.x, L.haut + 0.028, L.z], [0, 1, 0]);
  const unite = G(fondre(
    T(tour([[0, -0.142], [0.034, -0.142], [0.044, -0.136], [0.049, -0.126], [0.0495, -0.118], [0.0495, 0.128], [0, 0.128]], N, { axis: 'x', seg: 40 }), [-1.45, y, z]), T(tour([[0.0495, 0.02], [0.0499, 0.021], [0.0499, 0.079], [0.0495, 0.08]], 'zinc', { axis: 'x', seg: 40 }), [-1.45, y, z]),
    ...[0.03, -0.02].map((d, i) => T(G(S.cyl(0.0075, 0.018, 'black', { seg: 14 }), T(S.cyl(0.004, 0.02, 'brass', { seg: 10 }), [0, 0.012, 0]), T(S.nut(0.012, 0.005, 'brass'), [0, 0.016, 0])), [-1.36 + d, y + 0.052, z + (i ? 0.012 : -0.012)])),
    T(S.box(0.022, 0.128, 0.11, 'castAlu', { r: 0.008 }), [-1.572, y - 0.004, z]), T(S.box(0.115, 0.13, 0.13, N, { r: 0.01 }), [-1.64, y - 0.02, z - 0.012]), S.boltSet([[-1.697, y + 0.03, z - 0.06], [-1.697, y + 0.03, z + 0.04], [-1.697, y - 0.07, z - 0.06], [-1.697, y - 0.07, z + 0.04]].map(([x, a, b]) => [x, a, b]), 0.008, 0.012, 'zinc', { axis: 'x' }),
    // Cartouche vissée, tête en haut.
    T(tour([[0, 0.241], [0.018, 0.2395], [0.034, 0.235], [0.043, 0.226], [0.046, 0.214], [0.0465, 0.012], [0.048, 0.01], [0.048, 0], [0, 0]], C.grisFonce, { seg: 40 }), [-1.64, y + 0.045, z - 0.012]),
  ), R1.objet, R2.objet, P(plaquePompe(), [-1.41, y + 0.004, z - 0.0503], [0, PI, 0]));
  // Lance : tube droit coudé en haut, crépine au bas, poignée ; son boyau rejoint l'aspiration de la pompe.
  const pied = prise([L.x + 0.05, L.haut + 0.05, L.z], [1, 0, 0]);
  unite.add(fondre(tuyau([[L.x, L.bas, L.z], [L.x, L.haut + 0.05, L.z], [L.x + 0.052, L.haut + 0.05, L.z]], 0.0135, 'zinc', { rc: 0.03 }), T(S.ring(0.0155, 0.0125, 0.03, 'steel', { seg: 18 }), [L.x, L.bas + 0.02, L.z])));
  unite.add(boyau(pied, R2.prise, 0.011, { via: [[-2.45, 1.87, -0.985], [-2.0, 1.73, -0.985], [-1.75, 1.78, -0.99], [-1.65, 1.8, -0.99], [-1.612, 1.73, -0.99]], mou: 1.0, tours: 0, boites: [[-2.6, -1.3, 1.2, 1.36, -1.0, -0.7]], circuit: ['remplissage', 'Remplissage du réservoir', 'Lance', 'Pompe de filtration'] }));
  const fin = o.plaque || POMPE.plaque;
  unite.add(coupleur({ p: fin.p.clone(), d: fin.d.clone() }, 0.011, false));
  unite.add(boyau(R1.prise, { p: fin.p.clone(), d: fin.d.clone().negate() }, 0.011, { via: [[-1.45, 1.42, -0.99], [-1.28, 1.385, -1.07], [-1.19, 1.38, -1.15], [-1.11, 1.395, -1.17]], mou: 1.0, tours: 0, circuit: ['remplissage', 'Remplissage du réservoir', 'Pompe de filtration', 'Plaque de raccords'] }));
  return unite;
}
function P139(api, o = {}) {
  const [y, z] = POMPE.axe;
  api.part('1', fondre(ty(conge([[-1.526, -0.951], [-1.351, -0.951], [-1.351, -0.829], [-1.526, -0.829]], 0.012, 3), 0.008, C.rouge, { y: 1.363, trous: [[-1.497, -0.935, 0.0052], [-1.363, -0.845, 0.0052]] }),
    ...[-1, 1].map((s) => T(S.box(0.09, 0.14, 0.008, C.rouge, { r: 0.002 }), [-1.44, 1.436, z + s * 0.036])),
    T(S.box(0.09, 0.008, 0.09, C.rouge, { r: 0.002 }), [-1.44, 1.501, z]), ...[-1, 1].map((s) => T(S.box(0.08, 0.018, 0.01, C.rouge), [-1.44, 1.511, z + s * 0.034], [-s * 0.6, 0, 0]))), [0, 0, 0]);
  for (const [x, zz] of [[-1.497, -0.935], [-1.363, -0.845]]) {
    api.part('5', T(S.ring(0.01, 0.005, 0.002, 'zinc', { seg: 16 }), [x, 1.368, zz]), [0, 0.05, 0]);
    api.part('4', T(G(S.bolt(0.0095, 0.032, 'zinc')), [x, 1.369, zz]), [0, 0.09, 0]);
    api.part('5', T(S.ring(0.01, 0.005, 0.002, 'zinc', { seg: 16 }), [x, 1.352, zz]), [0, -0.05, 0]);
    api.part('6', T(S.nut(0.0143, 0.009, 'zinc'), [x, 1.3465, zz]), [0, -0.09, 0]);
  }
  api.part('3', fondre(T(S.shell(0.0515, 0.0495, 0.02, 'steel', { axis: 'x', seg: 40 }), [-1.43, y, z]), T(S.cyl(0.0035, 0.05, 'zinc', { axis: 'z', seg: 10 }), [-1.43, y + 0.058, z + 0.012]), T(S.cyl(0.006, 0.022, 'steel', { axis: 'x', seg: 12 }), [-1.43, y + 0.055, z - 0.012]), T(S.cyl(0.006, 0.022, 'steel', { axis: 'x', seg: 12 }), [-1.43, y + 0.055, z + 0.012]), P(S.nut(0.012, 0.009, 'zinc', { axis: 'z' }), [-1.43, y + 0.058, z + 0.034])), [0, 0.1, 0]);
  if (!o.sansUnite) api.part('2', unitePortative(o), [0, 0.16, -0.12]);
  return { view: { dir: [0.35, 0.4, -1] } };
}
function P141(api) {
  const L = LANCE;
  api.part('1', fondre(T(S.shell(0.023, 0.0165, 0.075, C.rouge, { seg: 28 }), [L.x, 0.7345, L.z]), T(S.cyl(0.023, 0.006, C.rouge), [L.x, 0.697, L.z]), T(S.box(0.05, 0.06, 0.008, C.rouge, { r: 0.002 }), [L.x, 0.735, L.z + 0.027])), [0, -0.1, 0]);
  api.part('2', T(S.torus(0.0185, 0.0022, 'rubber'), [L.x, 0.7725, L.z]), [0, 0.08, 0]);
  const sauterelle = () => fondre(S.box(0.036, 0.07, 0.004, 'zinc', { r: 0.003 }), T(S.shell(0.0168, 0.0138, 0.026, 'rubber', { seg: 22 }), [0, 0, -0.018]), T(S.box(0.012, 0.05, 0.006, 'rubber', { r: 0.002 }), [0.02, 0, -0.018]), S.boltSet([[0, 0.027, 0.003], [0, -0.027, 0.003]].map((p) => [p[0], p[1], -0.002]), 0.005, 0.008, 'zinc', { axis: 'z' }));
  for (const yy of [1.66, 1.1]) api.part('3', T(sauterelle(), [L.x, yy, L.z + 0.018]), [0, 0, 0.12]);
  return { view: { dir: [0.5, 0.35, -1] } };
}
const enVue = (f) => (api, o = {}) => allege(!!o.machine, () => f(api, o));
export default { P137: enVue(P137), P139: enVue(P139), P141: enVue(P141) };
