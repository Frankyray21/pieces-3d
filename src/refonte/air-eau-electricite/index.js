// Air, eau et électricité de la place de travail ITH Cubex, refaits à neuf par Opus 5.6 d'après les photos du client
// (console 600 V de près, boyaux au sol) et les cotes de la fiche. Relevé : RELEVE.md. Mètres, Y vers le haut, sol à
// y = 0 ; électricité contre le mur, plan z = 0. Un repère de la liste = une pièce.
import { avecPatine } from '../../models/patine-outils.js';
import { P01, P02, R_BOYAU } from './boyaux.js';
import { ALIM, PIED_CONSOLE, P03, SOL_X } from './electricite.js';
import { P04, APPUIS_SOL } from './balisage.js';
import { CROCHETS, crochetBoyau, lignes } from './pose.js';
import { sol } from './paroi.js';

export const refonte = {
  date: '2026-12-22',
  sources: 'Photos de places de travail du client (console 600 V vue de près, boyaux au sol) et cotes de la fiche ; bidons, trépieds, boîte de défaut à la terre et arrêt d\'urgence sans photo, formes usuelles',
};

/** Vue d'ensemble, comme sur P01 : l'électricité à la paroi, l'air et l'eau pendus à leurs crochets puis couchés à son pied, le
 *  balisage devant. Le sol de boue et les deux crochets de boyau sont du décor, hors liste. */
const BALISAGE = [0.3, 0, 3.42];
function P00(api) {
  const L = lignes(R_BOYAU), { jaune, hp, tresse, eau } = R_BOYAU;
  api.add(sol(SOL_X, [-0.66, 4.05], {
    pas: 0.027, cailloux: 420, mouille: 0.62,
    appuis: [PIED_CONSOLE, ...APPUIS_SOL.map(([x, z, ...r]) => [x + BALISAGE[0], z + BALISAGE[2], ...r])],
    lignes: [[L.jaune.G, jaune], [L.jaune.D, jaune], [L.hp.G, tresse], [L.hp.D, hp], [L.eau.G, eau], [L.eau.D, eau], [ALIM().slice(10), 0.024]],
    flaques: [[0.7, 1.35, 0.7, 0.22, 0.06], [2.75, 1.75, 0.65, 0.24, 0.06], [-0.55, 2.35, 0.55, 0.2, 0.055], [1.25, 2.75, 0.55, 0.16, 0.05], [-2.4, 3.2, 0.42, 0.14, 0.05]],
    ornieres: [[-0.6, 1.95, 3.9, 1.6, 0.09, 0.026], [-2.9, 2.85, 3.9, 2.45, 0.09, 0.026]],
  }));
  for (const c of CROCHETS) api.add(crochetBoyau(c));
  const put = (ref, id, o, p = [0, 0, 0]) => { const g = api.sub(id, o); g.position.set(...p); api.part(ref, g, null); };
  put('1', 'P01', { mur: true }); put('2', 'P02', { mur: true }); put('3', 'P03', { sol: false }); put('4', 'P04', {}, BALISAGE);
  return { view: { dir: [0.26, 0.36, 0.9], cadre: { min: [-3.2, -0.1, 0.1], max: [3.9, 2.2, 3.6] } } };
}

const V4 = Object.fromEntries(Object.entries({ P01, P02, P03, P04 }).map(([k, f]) => [k, avecPatine(f)]));
export default { P00, ...V4 };
