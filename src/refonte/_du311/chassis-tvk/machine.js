// P010 : machine complète. Repère de la machine : sol y = 0, x = 0 au milieu des chenilles, X avant (le mât), Z droite.
import { G, T, fondre, poser, prisesDe } from '../outils.js';
import { CLOISON, JOINTS, joint } from '../avance-tvk/reseau.js';
import { LEVEE } from '../porteur-tvk/chassis.js';
import { cloison } from '../mat-tvk/commun.js';
import { reseau, seul } from './reseau.js';
import { REMPLACE } from './liens.js';
import { simplifier } from './simplifier.js';
import { patinerDU311 } from '../patine.js';
import { stabilisateurs } from './habillage.js';

/** Machine levée sur ses stabilisateurs, comme sur la feuille P010. */
export { LEVEE };
/** Pivot de la glissière (paliers sur le châssis) ; écart latéral du chariot ; sortie des vérins P028. */
export const PIVOT = [1.41, 1.17, 0], DZ = 0, EXT = 0.5, XV = 0.1135;
/** Pose glissière, plaque et avance. rendre(repère, objet, éclatement). */
export function monterAvant(api, rendre = () => {}) {
  const o = {}, e = { ensemble: true };
  o.P168 = poser(api, 'P168', PIVOT, null, { ...e, dz: DZ });
  const c = prisesDe(o.P168).chariot.p.clone(), y0 = c.y + 0.862 - 1.72 - EXT - 0.1; rendre('3', o.P168, [0.9, 0, 0]); // la prise d'abord : rendre() lève l'objet
  o.P024 = poser(api, 'P024', c.toArray(), null, { ...e, ext: EXT }); rendre('1', o.P024, [1.8, 0, 0]);
  monterAvant.pose = [c.x + XV + 0.742, y0, c.z]; o.P032 = poser(api, 'P032', monterAvant.pose, null, { ...e, sans: (id) => REMPLACE.has(id) }); rendre('2', o.P032, [3.0, 0, 0]);
  return o;
}
/** Passe-cloisons de P088, vissés dans les deux plaques percées du chariot (P168, P010), et joints JIC de P090, unions en ligne dans la nappe. */
const plus = (a, b) => a.map((v, i) => v + b[i]);
export const passages = (e = true) => { const m = monterAvant.pose; return { cloisons: CLOISON.map((c) => cloison(plus(c.p, m), [1, 0, 0], c.t, 0.0095, { e })), joints: JOINTS.map((p) => { const u = joint(plus(p, m), e); return { o: u.o, devant: u.q[0], derriere: u.q[1] }; }) }; };
const cloisons = () => { const u = passages(); return fondre([...u.cloisons, ...u.joints].map((j) => j.o)); };
/** Autocollants de P012 (rép. 1, 2, 8, 9) ; la feuille ne dit pas où : poussière sur le capot gauche, gaz diesel sur le capot arrière, pente et freins sur le panneau droit, supposés. Aucun lettrage dans la liste. */
const AUTOCOLLANTS = [['55214888-C', [-0.55, 1.46, -0.9522], [0, Math.PI, 0], '1'], ['BG01113564', [-2.7922, 1.42, 0.27], [0, -Math.PI / 2, 0], '2'], ['CX026499', [-0.32, 1.32, 0.9032], [0, 0, 0], '8'], ['CX029469', [-0.55, 1.31, 0.9032], [0, 0, 0], '9']];
export function P010(api, opts = {}) {
  const e = { ensemble: true }, tout = [], add = api.part.bind(api); api = { ...api, sub: api.sub.bind(api), add: api.add.bind(api), part: (ref, x, ...r) => { tout.push(x); return add(ref, x, ...r); } };
  const h = opts.lev ?? LEVEE, haut = (o) => { o.position.y += h; return o; };
  api.part('4', poser(api, 'P186', [0, h, 0], null, { ...e, sansBoyaux: opts.sansBoyaux, levee: h }), [0, 0, 0]);
  const o = monterAvant(api, (ref, x, ecl) => api.part(ref, haut(x), ecl));
  const m = monterAvant.pose;
  if (opts.cloisons) api.add(cloisons());
  if (!opts.sansBoyaux) {
    // cloison et joints JIC, puis boyaux de la machine ; dans P032, les boyaux de REMPLACE sont retracés autour de la glissière
    api.add(T(cloisons(), [0, h, 0])); api.add(T(reseau('m'), [0, h, 0]));
    o.P032.traverse((x) => { if (REMPLACE.has(x.name) && !x.children.length) x.add(seul(REMPLACE.get(x.name), m)); });
  }
  api.part('5', poser(api, 'P400', [0, h, 0], null, e), [0, 1.2, 0]);
  api.part('6', poser(api, 'P012', [0, h, 0], null, { ...e, poses: AUTOCOLLANTS }), [0, 0.6, 0]);
  api.add(stabilisateurs(h)); // P020 rép. 14
  if (!opts.brut) for (const x of tout) simplifier(x, 0.0038, (k) => k.userData.circuit || /hose|boyau|cordon/i.test(k.material.name || ''));
  if (!opts.brut) patinerDU311(api, 'du311');
  return { view: { dir: [0.75, 0.5, 0.75] } };
}
