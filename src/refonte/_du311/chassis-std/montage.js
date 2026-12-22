// Places des lignes de P208, P164 et P010 dans le repère de la machine (sol y = 0, x = 0 au milieu des essieux, X avant, Z droite),
// et prises de tous les orifices dans ce repère. Base commune des trois feuilles et du calcul des boyaux. Sources : RELEVE.md.
import { V, THREE, poser } from '../outils.js';
import { PLACES as AVANT } from '../avant-std/places.js';

/** Rotation donnée par les directions que prennent X et Y. */
const rot = (x, y) => { const X = V(x), Y = V(y); return new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, X.clone().cross(Y))).toArray().slice(0, 3); };
const av = (f, dp = [0, 0, 0]) => { const [p, r] = AVANT[f]; return [p.map((v, i) => v + dp[i]), r || null]; };
/** P208 : [repère, feuille, position, rotation, éclatement]. */
export const P208L = [
  ['7', 'P220', [0, 0, 0], null, [0, 0, 0]],
  ['3', 'P214', [0, 0, 0], null, [0, -0.7, 0]],
  ['4', 'P216', [0, 0, 0], null, [1.3, 0.1, 0]],
  ['5', 'P218', [0.758, 0.615, -0.856], null, [0.5, -0.2, -1.2]],
  ['8', 'P332', ...av('P332'), [0.9, 0.9, 0]],
  ['9', 'P334', ...av('P334'), [0.5, 1.5, 0]],
  ['11', 'P338', ...av('P338'), [0.9, 1.3, 0.4]],
  ['12', 'P348', ...av('P348'), [0, 0.2, -1.1]],
  ['13', 'P350', ...av('P350'), [0.2, 0.9, 0.9]],
  ['14', 'P352', ...av('P352'), [0.1, 1.7, 0]],
  ['15', 'P356', ...av('P356'), [0, 0, -1.2]],
  ['16', 'P362', ...av('P362'), [0.1, 1.5, 0.5]],
  ['17', 'P364', ...av('P364'), [1.0, 0.4, 0.3]],
  ['18', 'P366', ...av('P366'), [1.0, 0.4, -0.3]],
  ['20', 'P368', ...av('P368'), [0, 1.3, -0.5]],
  ['21', 'P372', ...av('P372'), [-0.1, 0.9, -0.9]],
  ['22', 'P376', ...av('P376'), [0.9, 1.2, -0.3]],
  ['23', 'P378', ...av('P378'), [0.8, 0.3, -0.7]],
  ['24', 'P380', ...av('P380'), [0.9, 1.0, 0.4]],
  ['27', 'P382', ...av('P382'), [-0.1, 1.4, 0.1]],
  ['28', 'P390', [1.70, 1.02, -0.70], null, [0.7, 0.8, -0.7]],
  ['29', 'P392', ...av('P392'), [0.8, 1.1, -0.4]],
  ['30', 'P394', ...av('P394'), [0.1, 0.6, 1.0]],
  ['31', 'P398', ...av('P398'), [0.2, 0.6, -1.0]],
  ['32', 'P402', ...av('P402'), [0.4, 0.6, 1.0]],
  ['33', 'P408', ...av('P408'), [0, 1.2, 0.9]],
  ['34', 'P410', [-0.28, 0.98, 0.61], null, [0.2, 0.9, 0.7]],
];
/** 35 : sortie du coude à 45° au bout du tuyau d'air arrière (P292) ; le boyau rép. 3 de P430 s'y visse. */
const A35 = (282.97 * Math.PI) / 180, H35 = [Math.cos(A35), Math.sin(A35)]; // coude tournant orienté pour que le boyau de 2 po garde plus de 3 rayons
export const COUDE35 = { p: [-2.765 + 0.04 * H35[0], 1.147 + 0.128, -0.096 + 0.04 * H35[1]], d: [H35[0] * Math.SQRT1_2, Math.SQRT1_2, H35[1] * Math.SQRT1_2] };
/** Pivot de la glissière : dos de P180 (x −1,42) contre la plaque avant du porteur (x 1,993) ; hauteur lue sur P164. */
export const PIVOT = [3.413, 0.905, 0];
const pv = (x, y, z) => [PIVOT[0] + x, PIVOT[1] + y, PIVOT[2] + z];
/** P164 : mêmes colonnes. */
export const P164L = [
  ['1', 'P168', PIVOT, null, [0, 0, 0]],
  ['2', 'P182', pv(0.27, 0.8675, 0), null, [0, 0, 0.5]],
  ['3', 'P186', [3.70, 0.93, -0.80], null, [0.5, -0.2, -0.3]],
  ['4', 'P188', [3.375, 0.665, 0.10], null, [0, -0.6, 0]],
  ['5', 'P194', [2.483, 0.235, 0], null, [-0.2, -0.3, 0]],
  ['6', 'P196', [3.525, 1.885, 0.80], null, [-0.5, 0.3, 0.4]],
  ['7', 'P200', [2.69, 0.385, -0.163], rot([0, 0, 1], [-1, 0, 0]), [-0.7, 0, -0.2]],
  ['8', 'P202', [2.60, 0.496, 0], rot([0, 0, 1], [0, 1, 0]), [-0.7, 0.2, 0]],
];
/** Pose toutes les lignes d'une table ; options par feuille dans o.par. Rend { feuille: objet }. */
export function monter(api, table, opts, par = {}) {
  const o = {};
  for (const [ref, f, p, r, ecl] of table) { o[f] = poser(api, f, p, r, { ...opts, ...(par[f] || {}) }); api.part(ref, o[f], ecl); }
  return o;
}
/** Prises de tout ce qui est posé, sous-ensembles compris : { 'P194.R droit': {p, d, male}, … }. Second exemplaire d'une feuille : D (z > 0) ou G. */
export function toutesPrises(racine) {
  racine.updateMatrixWorld(true);
  const q = {}, n = {}, l = [];
  racine.traverse((o) => { if (o.userData.isAssembly && o.userData.view?.prises) { l.push(o); n[o.userData.assemblyId] = (n[o.userData.assemblyId] || 0) + 1; } });
  for (const o of l) {
    const id = o.userData.assemblyId, c = o.matrixWorld.elements, nom = id === 'P178' ? id + (c[13] > 1.3 ? 'H' : 'B') : n[id] > 1 ? id + (c[14] > 0 ? 'D' : 'G') : id;
    for (const [k, v] of Object.entries(o.userData.view.prises)) if (v?.p && v.d && !q[`${nom}.${k}`]) q[`${nom}.${k}`] = { ...v, p: V(v.p).applyMatrix4(o.matrixWorld), d: V(v.d).transformDirection(o.matrixWorld) };
  }
  return q;
}
/** Mât : axe de forage devant la plaque P156 ; x fixé par les gorges (0,852 devant le plateau du chariot), y par la sortie du vérin P158. */
export const CHARIOT = [PIVOT[0] + 0.644, PIVOT[1] + 0.8725, 0], EXT = 0.86, MAT = [CHARIOT[0] + 0.852, CHARIOT[1] - 0.794 + 69.25 * 0.0254 - 3.225 + EXT, 0];
