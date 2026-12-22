// Fiche d'inspection « Foreuse au diamant sous-terre » (MA4657056), refaite à neuf : une feuille de 5 1/2 × 8 1/2 po imprimée
// des deux côtés ; les faces sont les deux pages du PDF. Relevé : RELEVE.md.
// Contrat avec src/ui/features/fiche-inspection.js : repère 1 = la feuille, debout, centrée en x, bas à y = 0.
import { feuille } from '../_racks/plastique-papier.js';
import { lisse } from '../_racks/plastique.js';

const IN = 0.0254;
export const FEUILLE = { w: 5.5 * IN, h: 8.5 * IN, t: 0.0001 };

/** Feuille roulée puis remise à plat : galbe léger, ondulation, coin du bas à droite et coin du haut à gauche qui rebiquent. */
const forme = (u, v) => 0.0032 * (u * u - 0.35) + 0.0009 * Math.sin(v * 3.4 + 0.5) * (0.4 + 0.6 * u * u)
  + 0.0075 * lisse(1.35, 2, u - v) ** 1.5 - 0.003 * lisse(1.55, 2, v - u) ** 1.4;

function fiche() {
  const f = feuille({ ...FEUILLE, eq: 'fiche-inspection-dd', recto: ['P01', null], verso: ['P02', null], forme, graine: 37 });
  f.position.y = FEUILLE.h / 2;
  return f;
}
/** P01 : recto. */
export function P01(api) { api.part('1', fiche(), [0, 0, 0.04]); return { view: { dir: [0.25, 0.15, 1] } }; }
/** P02 : verso, feuille retournée de côté. */
export function P02(api) { const f = fiche(); f.rotation.y = Math.PI; api.part('1', f, [0, 0, 0.04]); return { view: { dir: [-0.25, 0.15, 1] } }; }

export default { P01, P02 };
export const refonte = { date: '2026-12-22', sources: 'Les deux pages du formulaire MA4657056 (PDF), posées telles quelles sur la feuille' };
