// Orifices des pièces de structure de la 6200 où se branchent les boyaux et câbles, dans le repère de la machine (P01).
import { prise } from '../_commun/raccords.js';
import { BAGUES } from './reservoir.js';
import { ORIFICES_VERIN } from './structure.js';
import { CABLES_CONSOLE } from './arriere.js';
import { versMachine } from './commun6200.js';

const bag = (n) => { const b = BAGUES[n], s = b.s ?? 1; return prise(versMachine('P04', [b.x, b.y, b.z + s * b.L]), [0, 0, s]); };
/** Réservoir : bagues NPT soudées au flanc +Z (dessin F11). */
export const RESERVOIR = {
  aspiration2: bag('npt2'),        // 2 po NPT (rep. 7) : aspiration de la grosse pompe
  aspiration112: bag('npt112'),    // 1 1/2 po NPT (rep. 6) : aspiration de la petite pompe
  retour114: bag('npt114'),        // 1 1/4 po NPT (rep. 4) : retour général
  drain1: bag('demi1'),            // 1/2 po (rep. 5) : drains
  drain2: bag('demi2'),
  bride12: bag('bride'),           // bride 1/2 po NPT (rep. 8 et 17), flanc -Z
};
/** Vérins stabilisateurs : { haut, bas } pour arriereG (+Z), arriereD (-Z), avantG (+Z), avantD (-Z). */
export const STABILISATEURS = Object.fromEntries(Object.entries(ORIFICES_VERIN).map(([k, v]) => [k, { haut: prise(...v.haut), bas: prise(...v.bas) }]));
/** Vérin de translation du mât (sous le cadre avant) : deux orifices vers l'arrière et le haut. */
export { GLISSIERE } from './structure.js';
/** Console : presse-étoupes du dessous ; cable = alimentation des boîtes de jonction. */
export const CONSOLE = { cable: prise(...CABLES_CONSOLE[0]), cable2: prise(...CABLES_CONSOLE[1]), arrivee600: prise(...CABLES_CONSOLE[2]) };
