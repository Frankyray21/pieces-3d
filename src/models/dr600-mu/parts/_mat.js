// Assistants communs aux tables (P014, P015), au système de tilt (P026), au mât (P016) et au kit de poulie (P017)
// de la DR600-MU. Géométrie plane et tôles extrudées : celles de la DR1500-U (../../dr1500-u/parts/_structure.js),
// reprises ici avec la peinture jaune par défaut.
import { TABLE_INF, TABLE_SUP } from '../layout.js';
import * as ST from '../../dr1500-u/parts/_structure.js';

export const { arc, circle, hull, rect, slot, headPin, sleeve, verin } = ST;
export const J = 'yellow';
export const profilX = (api, o, h, t, x = 0, mat = J) => ST.profilX(api, o, h, t, x, mat);
export const profilY = (api, o, h, t, y = 0, mat = J) => ST.profilY(api, o, h, t, y, mat);
export const profilZ = (api, o, h, t, z = 0, mat = J) => ST.profilZ(api, o, h, t, z, mat);
/** Boîte entre deux coins. */
export const bx = (api, a, b, mat = J, r = 0.002) => ST.boxAt(api, a, b, mat, r);

// Glissières de la table inférieure, sur lesquelles coulisse la table supérieure (cotes [estimé], hauteurs tirées
// de TABLE_INF et TABLE_SUP de layout.js) : par côté, un longeron intérieur en caisson et un longeron extérieur en
// T dont l'aile est prise entre les plaques d'usure de la table supérieure.
export const GLISS = {
  x: [TABLE_INF.x0 + 0.05, TABLE_INF.x1 - 0.02], // bouts des longerons
  plaque: 0.02, // épaisseur de la plaque de base
  usure: 0.008, // plaques d'usure
  int: [0.14, 0.2], // longeron intérieur (z)
  ame: [0.3, 0.325], // âme du longeron extérieur (z)
  aile: [0.285, 0.365], aileT: 0.015, // aile du longeron extérieur
  get yRail() { return TABLE_INF.top - this.usure; }, // dessus des longerons
  // Table supérieure : plaques d'usure posées aux quatre coins (x), supports en L accrochés sous l'aile.
  coins: [TABLE_SUP.x0 + 0.17, TABLE_SUP.x1 - 0.32],
  zExt: TABLE_SUP.z, // face extérieure des supports
};
// Oreille de la plaque de tilt (plan XY, ±z) : elle porte le trou du pin de base et celui du pin de vérin.
export const OREILLE = { z: 0.315, t: 0.02 };
// Bras de fixation (« fixture arms ») entre la table inférieure et la table supérieure : z, hauteur de l'axe.
export const BRAS = { z: 0.09, y: TABLE_INF.y0 + 0.05, x0: TABLE_INF.x0 + 0.11, court: 0.5, long: 0.85 };

/** Pin le long de Z (tête du côté s = ±1), tige de rayon r et longueur len, tête en [x, y, z]. */
export function pinZ(api, r, len, [x, y, z], s = 1, mat = 'steel') {
  return api.S.at(headPin(api, r, len, mat), [x, y, z], [s * Math.PI / 2, 0, 0]);
}
/** Bras à deux chapes (barre le long de X, de x0 à x0 + L, axe des trous le long de Z). */
export function bras(api, L, mat = 'steel') {
  const S = api.S, g = [];
  g.push(S.box(L - 0.07, 0.03, 0.03, mat, { r: 0.003, pos: [L / 2, 0, 0] }));
  for (const x of [0, L]) for (const s of [-1, 1]) {
    g.push(profilZ(api, hull([...circle([x, 0], 0.022, 16), [x + (x ? -0.05 : 0.05), -0.018], [x + (x ? -0.05 : 0.05), 0.018]]), [[x, 0, 0.009]], 0.008, s * 0.016, mat));
  }
  return S.group(...g);
}
