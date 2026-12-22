// P029, P031 et P051 : installation du moteur CAT C4.4 (pages 4, 6 et 26 du manuel 2011076).
import { C, S, G, T, PI, tx, ty, bloc, conge, fondre, tourne, pliage, sous, soud, arc } from '../commun.js';
import { visH, rond, ecrou, tetes, serie } from './base.js';
import { moteurC44 } from './bloc.js';

export function P029(api, { machine = false } = {}) {
  api.part('1', sous(api, 'P031', [0, 0, 0], null, { machine }), [0, 0, 0]);
  api.part('2', sous(api, 'P051'), [0.5, 0, 0]);
  return { view: { dir: [0.75, 0.5, -1] } };
}

/** Support avant : platine à quatre vis, bras en U qui descend vers le silentbloc (coupe A-A). s : côté. */
export function supportAvant(s, m = C.jauneCat) {
  const X = -2.06, z = (p) => p.map(([a, b]) => [s * a, b]);
  const bras = pliage([[0.196, 1.27], [0.272, 1.022], [0.36, 1.022]], 0.013, 0.02);
  const joue = conge([[0.19, 1.4], [0.215, 1.38], [0.318, 1.05, 0.02], [0.318, 1.02], [0.27, 1.02], [0.19, 1.28]], 0);
  return fondre(
    T(tx(conge(z([[0.18, 1.245], [0.194, 1.245], [0.194, 1.445], [0.18, 1.445]]), 0), 0.13, m, { bevel: 0.002 }), [X, 0, 0]),
    T(tx(z(bras), 0.12, m), [X, 0, 0]), ...[-0.053, 0.053].map((d) => T(tx(z(joue), 0.01, m), [X + d, 0, 0])),
    soud([[X - 0.055, 1.262, s * 0.196], [X + 0.055, 1.262, s * 0.196]], 0.008, m));
}

const SILENT = [[0, 0], [0.047, 0], [0.05, 0.004], [0.05, 0.019], [0.046, 0.0225], [0.05, 0.026], [0.05, 0.041], [0.047, 0.045], [0, 0.045]];
export function P031(api, { machine = false } = {}) {
  const { part } = api, ks = [-1, 1];
  part('1', moteurC44(), [0, 0.35, 0]);
  part('2', sous(api, 'P033', [0, 0, 0], null, { machine }), [0, 0, 0.9]);
  part('14', sous(api, 'P039'), [-0.8, 0.2, 0]);
  part('15', sous(api, 'P047', [0, 0, 0], null, {}, [-1.52, -1.5, 1.21, 1.23, 0, 0.02]), [0, 0.9, 0]);
  part('28', sous(api, 'P049', [-6.719, 0, -1.3036], [0, (151 * PI) / 180, 0], {}, [-3.32, -3.3, 1.21, 1.23, 1.52, 1.54]), [-0.6, 0, 0]);
  part('3', supportAvant(-1), [0, 0, -0.35]); part('4', supportAvant(1), [0, 0, 0.35]);
  // Vis des platines avant (4 par côté) puis des équerres arrière (4 par côté).
  const av = ks.flatMap((s) => [-2.095, -2.025].flatMap((x) => [1.3, 1.39].map((y) => [x, y, s, 0.194])));
  const ar = ks.flatMap((s) => [-1.535, -1.475].flatMap((x) => [1.33, 1.43].map((y) => [x, y, s, 0.24])));
  const tous = [...av, ...ar];
  serie(api, '10', tous.map(([x, y, s, z]) => rond([x, y, s * z], [0, 0, s], 0.013, 0.0025, 0.0063)), (i) => [0, 0, tous[i][2] * 0.45]);
  serie(api, '8', tous.map(([x, y, s, z]) => visH([x, y, s * (z + 0.0025)], [0, 0, s], 0.012, 0.04)), (i) => [0, 0, tous[i][2] * 0.5]);
  // Pieds avant : silentbloc sous la semelle, vis 5/8 traversante (détail B).
  const pieds = ks.map((s) => [-2.06, s * 0.3]);
  serie(api, '6', pieds.map(([x, z]) => T(tourne([[0.0085, 0], ...SILENT.slice(1, -1), [0.0085, 0.045], [0.0085, 0]], 'rubber', 'y', undefined, 28), [x, 0.97, z])), (i) => [0, -0.12, ks[i] * 0.35]);
  serie(api, '12', pieds.flatMap(([x, z]) => [rond([x, 1.0285, z], [0, 1, 0], 0.03, 0.003, 0.0083), rond([x, 0.96, z], [0, -1, 0], 0.026, 0.003, 0.0083)]), (i) => [0, i % 2 ? -0.2 : 0.06, (i < 2 ? -1 : 1) * 0.35]);
  serie(api, '7', pieds.map(([x, z]) => visH([x, 1.0315, z], [0, 1, 0], 0.0159, 0.092)), (i) => [0, 0.12, ks[i] * 0.35]);
  serie(api, '11', pieds.map(([x, z]) => rond([x, 0.957, z], [0, -1, 0], 0.022, 0.0035, 0.0083)), (i) => [0, -0.24, ks[i] * 0.35]);
  serie(api, '9', pieds.map(([x, z]) => ecrou([x, 0.9535, z], [0, -1, 0], 0.0159)), (i) => [0, -0.28, ks[i] * 0.35]);
  // Équerres arrière sur le carter de volant (détails D et E).
  serie(api, '5', ks.map((s) => {
    const X = -1.505, z = (p) => p.map(([a, b]) => [s * a, b]);
    return fondre(T(tx(z(pliage([[0.2325, 1.46], [0.2325, 1.2725], [0.405, 1.2725]], 0.015, 0.024)), 0.1, C.noir), [X, 0, 0]), ...[-0.044, 0.044].map((d) => T(tx(z([[0.24, 1.445], [0.255, 1.445], [0.395, 1.288], [0.395, 1.28], [0.24, 1.28]]), 0.01, C.noir), [X + d, 0, 0])));
  }), (i) => [0, 0.1, ks[i] * 0.3]);
  const ap = ks.map((s) => [-1.505, s * 0.34]);
  serie(api, '20', ap.map(([x, z]) => T(tourne([[0.0098, 0], [0.05, 0], [0.055, 0.006], [0.055, 0.034], [0.049, 0.04], [0.055, 0.046], [0.055, 0.079], [0.05, 0.085], [0.0098, 0.085], [0.0098, 0]], 'rubber', 'y', undefined, 30), [x, 1.18, z])), (i) => [0, -0.1, ks[i] * 0.3]);
  serie(api, '13', ap.flatMap(([x, z]) => [rond([x, 1.28, z], [0, 1, 0], 0.032, 0.003, 0.01), rond([x, 1.177, z], [0, -1, 0], 0.032, 0.003, 0.01)]), (i) => [0, i % 2 ? -0.24 : 0.18, (i < 2 ? -1 : 1) * 0.3]);
  serie(api, '22', ap.map(([x, z]) => visH([x, 1.283, z], [0, 1, 0], 0.01905, 0.128)), (i) => [0, 0.25, ks[i] * 0.3]);
  serie(api, '21', ap.map(([x, z]) => rond([x, 1.18, z], [0, -1, 0], 0.054, 0.003, 0.01)), (i) => [0, -0.2, ks[i] * 0.3]);
  serie(api, '23', ap.map(([x, z]) => ecrou([x, 1.174, z], [0, -1, 0], 0.01905)), (i) => [0, -0.28, ks[i] * 0.3]);
  return { view: { dir: [0.75, 0.5, -1] } };
}

export function P051(api) {
  const { part } = api, A = [0, 1.38, 0], cercle = (n, R, ph) => Array.from({ length: n }, (_, i) => { const a = ph + (i * 2 * PI) / n; return [Math.sin(a) * R, Math.cos(a) * R]; });
  const t = (o) => { o.position.set(...A); return o; };
  // Lanterne : bride SAE 3 boulonnée, corps, face de la pompe à patron SAE E.
  part('16', G(t(tourne([[0.0855, -1.44], [0.226, -1.44], [0.226, -1.4153], [0.196, -1.415], [0.186, -1.41], [0.166, -1.325], [0.16, -1.302], [0.157, -1.3], [0.0855, -1.3]], C.noir, 'x', undefined, 56))), [0.15, 0, 0]);
  // Accouplement flexible : disque voilé, moyeu cannelé.
  part('17', fondre(t(tourne([[0.0175, -1.447], [0.03, -1.447], [0.19, -1.447], [0.19, -1.4425], [0.078, -1.4425], [0.074, -1.436], [0.07, -1.41], [0.047, -1.405], [0.043, -1.395], [0.043, -1.335], [0.0215, -1.335], [0.0175, -1.337]], 'castIron', 'x', undefined, 48)), t(fondre(...cercle(6, 0.06, 0).map(([z, y]) => T(S.box(0.03, 0.026, 0.02, 'castIron'), [-1.425, y, z])))), t(fondre(...cercle(13, 0.0185, 0).map(([z, y]) => T(S.box(0.1, 0.004, 0.005, 'steel'), [-1.392, y, z], [Math.atan2(z, y), 0, 0]))))), [0, 0, 0]);
  const c8 = cercle(8, 0.157, PI / 8);
  serie(api, '18', c8.map(([z, y]) => visH([-1.4425, 1.38 + y, z], [1, 0, 0], 0.0095, 0.024)), [0.05, 0, 0]);
  const c12 = cercle(12, 0.211, PI / 12);
  serie(api, '24', c12.map(([z, y]) => rond([-1.4153, 1.38 + y, z], [1, 0, 0], 0.0105, 0.0022, 0.0053)), [0.28, 0, 0]);
  serie(api, '19', c12.map(([z, y]) => visH([-1.4131, 1.38 + y, z], [1, 0, 0], 0.01, 0.038)), [0.33, 0, 0]);
  const c4 = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => [a * 0.0905, b * 0.0905]);
  serie(api, '26', c4.map(([z, y]) => rond([-1.275, 1.38 + y, z], [1, 0, 0], 0.0185, 0.004, 0.0098)), [0.42, 0, 0]);
  serie(api, '25', c4.map(([z, y]) => visH([-1.271, 1.38 + y, z], [1, 0, 0], 0.01905, 0.044)), [0.5, 0, 0]);
  return { view: { dir: [1, 0.35, -0.7] } };
}
void G; void ty; void bloc; void tetes; void arc;
