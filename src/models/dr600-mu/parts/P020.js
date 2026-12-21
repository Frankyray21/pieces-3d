// P020 — Serre-tiges Boyles 12HH 55-1500 (page 20 : éclaté et liste de 35 repères, 1 à 36 sans le 21), P016 rep. 5.
//
// MÊME SERRE-TIGES que celui de la DR1500-U (dessin X-Spec B1686, mêmes numéros 55-00xx) : la géométrie est celle de
// src/models/dr1500-u/parts/P021.js, P023.js (piston et cylindre) et P024.js (plaque support et roulement de la
// bague de guidage), reprise par l'adaptateur de _tete600.js avec les repères de la page 20 :
//   visserie renumérotée (DR1500 2, 3, 4, 5 → 3, 5, 4, 2) ; piston et cylindre à plat (cylindre 23, piston 24, joints
//   15 à 18, raccord 31) ; plaque support 36, roulement 6018 35, jonc 34 et leurs deux boulons 1/2 × 1 1/4 (rep. 1).
// Sans ligne ici : le reniflard (DR1500 rep. 21), retiré ; les trois boulons de la bague (16-081508), gardés hors
// liste avec la bague, les mâchoires, la bague de serrage et la bague de guidage (numéros selon le calibre).
//
// REPÈRE LOCAL (layout.js, SERRE) : origine sur l'axe de forage, au bout avant du serre-tiges (dessus de la bague de
// guidage, côté trou) ; +X = sens du forage ; le corps s'étend vers −X sur 0,39 m (0,345 m pour le corps, le reste
// pour la plaque support et la bague de guidage) ; oreille du carter côté +Z, patte et poignée côté −Z.
import P021src from '../../dr1500-u/parts/P021.js';
import P023src from '../../dr1500-u/parts/P023.js';
import P024src from '../../dr1500-u/parts/P024.js';
import { adapte, poseMat } from './_tete600.js';
import { enJaune } from '../peinture.js';

const X_TOP = 0.2435; // dessus de la bague de guidage dans le repère de la DR1500-U (origine au milieu du corps)
export const SERRE_TIGES = { len: 0.39, r: 0.205 };

const same = (...l) => Object.fromEntries(l.map((r) => [String(r), String(r)]));
const MAP = {
  ...same(6, 7, 8, 9, 10, 11, 12, 13, 14, 19, 20, 22, 25, 26, 27, 28, 29, 30, 32, 33),
  1: null, 2: '3', 3: '5', 4: '4', 5: '2', 21: false,
  'P023:1': '18', 'P023:2': '16', 'P023:3': '15', 'P023:4': '17', 'P023:5': '23', 'P023:6': '24', 'P023:7': '31', 'P023:8': false,
  'P024:1': '36', 'P024:2': '35', 'P024:3': '34', 'P024:4': '1',
};

export default enJaune(P020);
function P020(api) {
  adapte(api, P021src, { map: MAP, subs: { P023: P023src, P024: P024src }, pose: poseMat([-X_TOP, 0, 0]), qualite: 0.5 });
  return { view: { dir: [-1, 0.6, 0.95] } };
}
