// P028 : avance complète de 6 pi (mât, tête, centreur, stingers, carrousel et son banc, boucle de boyaux). Repère du mât : axe du trou x = z = 0, dessous de la semelle y = 0.
import { poser, prisesDe } from '../outils.js';
import { PLACES, caler, completer } from './montage.js';
import { SORTIES } from './sorties.js';
import { arretEmerillon } from './pieces.js';
import { alleger } from '../avance-tvk/alleger.js';
import { reseau } from './reseau.js';

/** Feuilles les plus chargées, dont les petits détails sont repliés en vue d'ensemble. */
const LOURDES = new Set(['P062', 'P140', 'P050']);
/** Déplacement en vue éclatée de chaque repère. */
const ECL = { 17: [-0.7, 0, 0], 8: [0, 0, 0.35], 1: [0.5, -0.6, 0], 2: [0.7, -0.35, 0], 3: [0.9, -0.5, 0], 6: [0.45, 0.2, 0], 4: [0.95, 0.3, 0], 9: [0.1, 0.9, 0], 12: [0.2, 0.5, 0.2], 18: [0.1, -0.1, 0.7], 19: [0.5, 0, 0.6], 21: [0.2, 0.3, 1], 23: [0.6, 0.6, 1.2], 10: [-0.4, -0.5, 0.3], 15: [-1, -0.2, 0], 22: [0, 0, -0.9], 13: [0.6, 0, -0.9], 14: [0, 0, -1.6], 24: [0, 0.8, -0.9], 16: [-0.3, 0, 0.4], 11: [0.6, 0, -0.3] };

export function P028(api, opts = {}) {
  const o = { ensemble: true }, vus = {}, P = {};
  for (const [ref, f, nom, pos, r, op] of PLACES) {
    const ob = poser(api, f, pos, r || null, { ...(op || {}), ...o });
    for (const [k, q] of Object.entries(prisesDe(ob))) P[`${nom}.${k}`] = caler(f, q);
    if (opts.ensemble && LOURDES.has(f)) alleger(ob);
    api.part(ref, ob, ref === '7' ? [0, 0.3, pos[2] < 0 ? -0.6 : 0.6] : ECL[ref] || [0, 0, 0], { noLabel: !!vus[ref] }); vus[ref] = 1;
  }
  api.part('20', arretEmerillon(!!opts.ensemble), [0.3, 0.8, 0]);
  // boyaux : absents des listes du manuel (sauf P070-17 et P138-3), posés d'après les orifices et la logique hydraulique (RELEVE.md)
  const R = reseau(completer(P), !!opts.ensemble); for (const x of R.o) api.add(x); Object.assign(P, R.t);
  const prises = Object.fromEntries(SORTIES.filter(([, q]) => P[q]).map(([n, q]) => [n, P[q]]));
  return { view: { dir: [1, 0.816, -1], prises } };
}
