// Place de chaque sous-ensemble de P028 dans le repère du mât (axe du trou x = z = 0, dessous de la semelle y = 0, X devant, Z à droite).
import { poser, prisesDe, PI } from '../outils.js';
import { PLACES as M } from '../mat-std/commun.js';
import { yTourillon } from '../mat-std/verins.js';

export const YT = 2.766; // plan de joint de la tête, haut de course
/** [repère, feuille, nom, position, rotation, options] */
export const PLACES = [
  ['5', 'P058', 'P058', M.P058, null, { bouchons: ['G5', 'G6', 'G7', 'G8', 'G11', 'D5', 'D6', 'D7', 'D8', 'D11'] }], // tubes sans usage ici : bouchonnés
  ['17', 'P098', 'P098', M.P098],
  ['8', 'P068', 'P068', M.P068],
  ['1', 'P032', 'P032', M.P032],
  ['2', 'P046', 'P046', M.P032],
  ['3', 'P048', 'P048', M.P032],
  ['6', 'P062', 'P062', M.P062],
  ['4', 'P050', 'P050', M.P050],
  ['9', 'P070', 'P070', M.P070, null, { yT: yTourillon(YT) }],
  ['7', 'P064', 'P064D', M.P064droit, [0, PI, 0]],
  ['7', 'P064', 'P064G', M.P064gauche],
  ['12', 'P078', 'P078', M.P078],
  ['18', 'P100', 'P100', M.P100],
  ['19', 'P102', 'P102', M.P102],
  ['21', 'P104', 'P104', M.P104],
  ['23', 'P138', 'P138', M.P138],
  ['10', 'P074', 'P074', M.P074, [0, 0, -PI / 2]],
  ['15', 'P092', 'P092', M.P092],
  ['22', 'P108', 'P108', M.P108, null, { mors: false }],
  ['13', 'P088', 'P088', M.P108, null, { monte: true }],
  ['14', 'P090', 'P090', M.P108],
  ['11', 'P076', 'P076', M.P076, [0, -(57 * PI) / 180, 0], { ecart: 1.632 }],
  ['16', 'P096', 'P096', [-0.655, 0.36, 0.345], [0, PI / 2, 0], { accouple: true }],
  ['24', 'P140', 'P140', M.P140],
];
/** Raccords de la famille centreur : la prise est au bout du cône ; on la ramène au collet, l'écrou tournant couvre le mâle. */
export const caler = (f, q) => { if (['P074', 'P092', 'P032'].includes(f)) q.p.addScaledVector(q.d, -0.0115); return q; };
/** Bout du petit tube de l'émerillon, où arrive l'air du piston cannelé (dessin de P050). */
export const completer = (P) => { const q = P['P050.AIR']; P['P050.haut'] = { p: q.p.clone().set(0, YT + 0.435, 0), d: q.d.clone().set(0, 1, 0) }; return P; };
/** Prises de toutes les feuilles posées : { 'P070.haut': {p, d} }. */
export function prisesMat(api) {
  const out = {};
  for (const [, f, nom, pos, r, o] of PLACES) for (const [k, q] of Object.entries(prisesDe(poser(api, f, pos, r || null, { ...(o || {}), ensemble: true })))) out[`${nom}.${k}`] = caler(f, q);
  return completer(out);
}
