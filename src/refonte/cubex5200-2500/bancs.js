// Bancs de distributeurs refaits d'après les photos : tranches noires, quatorze orifices derrière, leviers en façade,
// plaque pliée rouge à étiquettes. Repère local du modèle de type : façade +Z, pied à BANC[k], lacet LACET.
import { S, G, T, P, PI, rr, conge, tx, tz, pliage, vis, barre, texte, tourne, fondre } from '../cubex-mri-5200/outils.js';
import { duBanc, LACET, BANC } from '../cubex-mri-5200/plancher.js';
import { prise } from '../_commun/raccords.js';
import { SOL } from './pose.js';

const H = 0.0545, Y = 0.985, Y0 = 0.926, Y1 = 1.454, ZP = -0.176;
export const FORAGE = ['FEED', 'SLIP PLATE', 'AIR', 'CENTRALIZER', 'WATER PUMP', 'FAST FEED', 'ROTATION'];
const pose = (k, o) => T(G(o), [BANC[k][0], 0, BANC[k][1]], [0, LACET, 0]);
const monde = (k, p) => { const [x, y, z] = duBanc(k, p); return [x, y + SOL, z]; };
const dir = (x, y, z) => [x * Math.cos(LACET) + z * Math.sin(LACET), y, -x * Math.sin(LACET) + z * Math.cos(LACET)];
/** Orifice A (0) ou B (1) de la tranche i, derrière le banc k ; P (pression, pied) et T (retour, tête). */
export const orifice = (k, i, b) => prise(monde(k, [b ? 0.026 : -0.026, Y + H * (i + 0.5) + (b ? -0.011 : 0.011), ZP - 0.004]), dir(0, 0, -1));
export const pression = (k) => prise(monde(k, [0, Y - 0.026, ZP]), dir(0, 0, -1));
export const retour = (k) => prise(monde(k, [0, Y + 7 * H + 0.017, ZP]), dir(0, 0, -1));
export const versArriere = (k, e) => dir(...e);

export function banc(k, noms = []) {
  const g = G(), m = 'blackCast', n = 7;
  const tr = (d, w, z, y, h) => T(S.box(w, h, d, m, { r: 0.003 }), [0, y, z]);
  g.add(tr(0.15, 0.12, -0.095, Y - 0.026, 0.05), tr(0.15, 0.12, -0.095, Y + 7 * H + 0.017, 0.034));
  // Semelle de raccordement derrière les tranches, tirants
  g.add(T(S.box(0.1, 7 * H + 0.09, 0.02, 'darkSteel', { r: 0.002 }), [0, Y + 3.5 * H - 0.003, ZP + 0.0095]));
  for (let i = 0; i < n; i++) {
    const y = Y + H * (i + 0.5);
    g.add(T(S.box(0.112, H - 0.004, 0.13, m, { r: 0.003 }), [0, y, -0.09]));
    // module électrique en pointe à deux vis sur chaque flanc
    for (const s of [-1, 1]) g.add(T(G(tz(conge([[-0.052, -0.019, 0.004], [0.03, -0.019, 0.006], [0.052, 0.004, 0.01], [0.03, 0.021, 0.006], [-0.052, 0.021, 0.004]]), 0.026, m, { bevel: 0.002 }), ...[-0.006, 0.014].map((x) => T(S.cyl(0.0045, 0.004, 'darkSteel', { axis: 'z', seg: 6 }), [x, 0, 0.0145]))), [s * 0.068, y, -0.085], [0, s * PI / 2, 0]));
    for (const b of [0, 1]) g.add(T(S.cyl(0.0125, 0.004, 'darkSteel', { axis: 'z', seg: 14 }), [b ? 0.026 : -0.026, y + (b ? -0.011 : 0.011), ZP - 0.002]));
    // levier : rotule, tige, poignée noire ; il pend un peu vers l'avant, chacun à sa façon
    const a = (k ? 0.42 : i < 2 ? 0.12 : 0.34) + 0.08 * Math.sin(i * 2.3 + k), l = 0.02 * Math.sin(i * 1.7 + 1);
    g.add(T(G(T(S.cyl(0.0105, 0.034, m, { axis: 'z', seg: 14 }), [0, 0, 0]), barre([0, 0, 0.012], [0, 0, 0.115], 0.005, 'zinc', 10), P(tourne([[0, 0], [0.0095, 0.001], [0.0125, 0.012], [0.0145, 0.05], [0.0165, 0.094], [0.0145, 0.104], [0, 0.106]], 'plastic', 'y', undefined, 18), [0, 0, 0.108], [PI / 2, 0, 0])), [-0.075, y - 0.004, -0.012], [a, l, 0]));
  }
  // Support : plaque de façade à fentes, retours haut et bas, étiquettes vissées
  const L = 0.36, x0 = -0.15, fentes = Array.from({ length: n }, (_, i) => rr(0.066, 0.021, 0.01, 4, -0.075, Y + H * (i + 0.5) - 0.006).reverse());
  g.add(tz(rr(L, Y1 - Y0 - 0.02, 0.003, 1, x0 + L / 2, (Y0 + Y1) / 2), 0.008, 'red', { z: 0.002, trous: fentes }), tx(pliage([[-0.2, Y0 + 0.004], [0.002, Y0 + 0.004], [0.002, Y0 + 0.02]], 0.008, 0.012), L, 'red', { x: x0 + L / 2 }), tx(pliage([[-0.2, Y1 - 0.004], [0.002, Y1 - 0.004], [0.002, Y1 - 0.02]], 0.008, 0.012), L, 'red', { x: x0 + L / 2 }),
    vis([[0.0, 1.418, 0.006], [0.055, 1.418, 0.006]], 0.0127, { axis: 'z', m: 'darkSteel' }), vis([[-0.12, Y0 + 0.008, -0.186], [0.17, Y0 + 0.008, -0.186], [-0.12, Y1, -0.03]], 0.0127));
  noms.forEach((t, i) => { const y = Y + H * (i + 0.5) + 0.0155; g.add(T(texte(t, 0.082, 0.0145, { cadre: false }), [-0.075, y, 0.0068]), ...[-1, 1].map((s) => T(S.cyl(0.0022, 0.0015, 'darkSteel', { axis: 'z', seg: 8 }), [-0.075 + s * 0.037, y, 0.0072]))); });
  return T(G(pose(k, fondre(g))), [0, SOL, 0]);
}
/** Cylindre de commande couché sur le banc de forage, son bloc et ses deux câbles à ressort (photo du banc). */
export const surBanc = (k, p) => monde(k, p);
export const dirBanc = dir;
export const poserBanc = (k, o) => T(G(pose(k, o)), [0, SOL, 0]);
