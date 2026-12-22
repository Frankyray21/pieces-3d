// P010 : machine complète. Repère de la machine : sol y = 0, x = 0 au milieu des chenilles, X avant (le mât), Z droite.
import { G, T, fondre, poser, prisesDe } from '../outils.js';
import { cloisonContexte, JOINTS } from '../avance-tvk/reseau.js';
import { cloison } from '../mat-tvk/commun.js';
import { reseau, seul } from './reseau.js';
import { simplifier } from './simplifier.js';

/** Machine levée sur ses stabilisateurs, comme sur la feuille P010 : chenilles à 0,20 m du sol. */
export const LEVEE = 0.2;
/** Pivot de la glissière (paliers sur le châssis) ; écart latéral du chariot ; sortie des vérins P028. */
export const PIVOT = [1.41, 1.17, 0], DZ = 0, EXT = 0.5, XV = 0.1135;
/** Pose glissière, plaque et avance. rendre(repère, objet, éclatement). */
export function monterAvant(api, rendre = () => {}) {
  const o = {}, e = { ensemble: true };
  o.P168 = poser(api, 'P168', PIVOT, null, { ...e, dz: DZ }); rendre('3', o.P168, [0.9, 0, 0]);
  const c = prisesDe(o.P168).chariot.p, y0 = c.y + 0.862 - 1.72 - EXT - 0.1;
  o.P024 = poser(api, 'P024', c.toArray(), null, { ...e, ext: EXT }); rendre('1', o.P024, [1.8, 0, 0]);
  monterAvant.pose = [c.x + XV + 0.742, y0, c.z]; o.P032 = poser(api, 'P032', monterAvant.pose, null, e); rendre('2', o.P032, [3.0, 0, 0]);
  return o;
}
/** Joints JIC (« JIC joiners » de P090) : unions doubles dans l'axe, entre les boyaux de P090 et ceux du châssis ; repère du mât. */
export const joints = () => JOINTS.map((p) => cloison(p, [1, 0, 0], 6, 0.0064, { e: true }));
/** Autocollants de P012 (rép. 1, 2, 8, 9) ; la feuille ne dit pas où : capot gauche et panneau droit, supposés. Aucun lettrage dans la liste. */
const AUTOCOLLANTS = [['55214888-C', [-0.55, 1.46, -0.9522], [0, Math.PI, 0], '1'], ['BG01113564', [-0.78, 1.46, -0.9522], [0, Math.PI, 0], '2'], ['CX026499', [-0.32, 1.32, 0.9032], [0, 0, 0], '8'], ['CX029469', [-0.55, 1.31, 0.9032], [0, 0, 0], '9']];
export function P010(api, opts = {}) {
  const e = { ensemble: true }, tout = [], add = api.part.bind(api); api = { ...api, sub: api.sub.bind(api), add: api.add.bind(api), part: (ref, x, ...r) => { tout.push(x); return add(ref, x, ...r); } };
  const h = opts.lev ?? LEVEE, haut = (o) => { o.position.y += h; return o; };
  api.part('4', poser(api, 'P186', [0, h, 0], null, { ...e, sansBoyaux: opts.sansBoyaux, levee: h }), [0, 0, 0]);
  const o = monterAvant(api, (ref, x, ecl) => api.part(ref, haut(x), ecl));
  const m = monterAvant.pose;
  if (!opts.sansBoyaux) {
    // cloison (P088, P090) et joints JIC, puis boyaux de la machine ; le boyau 46 de P032 va jusqu'à la vanne P322
    api.add(T(G(cloisonContexte(true), fondre(joints().map((j) => j.o))), [m[0], m[1] + h, m[2]])); api.add(T(reseau('m'), [0, h, 0]));
    const p46 = o.P032.userData.parts.find((x) => x.userData.partRef === '46'), id = 'P322.sortieAir>P156.airBas'; p46.clear(); p46.add(seul(id, m));
  }
  api.part('5', poser(api, 'P400', [0, h, 0], null, e), [0, 1.2, 0]);
  api.part('6', poser(api, 'P012', [0, h, 0], null, { ...e, poses: AUTOCOLLANTS }), [0, 0.6, 0]);
  if (!opts.brut) for (const x of tout) simplifier(x, 0.003, (k) => k.userData.circuit || /hose|boyau/i.test(k.material.name || ''));
  return { view: { dir: [0.75, 0.5, 0.75] } };
}
