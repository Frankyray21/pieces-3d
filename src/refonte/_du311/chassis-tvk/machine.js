// P010 : machine complète. Repère de la machine : sol y = 0, x = 0 au milieu des chenilles, X avant (le mât), Z droite.
import { G, M, T, bloc, fondre, rect, tole, poser, prisesDe } from '../outils.js';
import { CLOISON, JOINTS, LIENS as LMAT } from '../avance-tvk/reseau.js';
import { cloison } from '../mat-tvk/commun.js';
import { reseau, seul } from './reseau.js';
import { DATA } from './boyaux.data.js';
import { simplifier } from './simplifier.js';

/** Machine levée sur ses stabilisateurs, comme sur la feuille P010 : chenilles à 9 cm du sol (tout ce que permet le tube coulissant de P332 ; environ 20 cm au calque). */
export const LEVEE = 0.09;
/** Pivot de la glissière (paliers sur le châssis) ; écart latéral du chariot ; sortie des vérins P028. */
export const PIVOT = [1.41, 1.17, 0], DZ = 0, EXT = 0.5, XV = 0.1135;
/** Pose glissière, plaque et avance. rendre(repère, objet, éclatement). */
export function monterAvant(api, rendre = () => {}) {
  const o = {}, e = { ensemble: true };
  o.P168 = poser(api, 'P168', PIVOT, null, { ...e, dz: DZ });
  const c = prisesDe(o.P168).chariot.p.clone(), y0 = c.y + 0.862 - 1.72 - EXT - 0.1; rendre('3', o.P168, [0.9, 0, 0]); // la prise d'abord : rendre() lève l'objet
  o.P024 = poser(api, 'P024', c.toArray(), null, { ...e, ext: EXT }); rendre('1', o.P024, [1.8, 0, 0]);
  monterAvant.pose = [c.x + XV + 0.742, y0, c.z]; o.P032 = poser(api, 'P032', monterAvant.pose, null, e); rendre('2', o.P032, [3.0, 0, 0]);
  return o;
}
/** Cloison (P088) et joints JIC (« JIC joiners » de P090) : aucune feuille ne les dessine ; posés sur le châssis, derrière la glissière. */
const DC = [-0.82, 0.10, 0.10], DJ = [-0.19, -0.04, 0.07], X1 = [1, 0, 0], plusV = (a, ...b) => a.map((v, i) => v + b.reduce((s, x) => s + x[i], 0));
export const passages = () => {
  const m = monterAvant.pose, un = (p, dec) => cloison(plusV(p, dec, m), X1, 6, 0.0064, { e: true });
  return { cloisons: CLOISON.map((c) => cloison(plusV(c.p, DC, m), X1, c.t, 0.0064, { e: true })), joints: JOINTS.map((p) => un(p, DJ)) };
};
/** Tôle de la cloison sur son pied boulonné au tablier ; unions des joints JIC. */
function cloisons() {
  const m = monterAvant.pose, u = passages(), x = CLOISON[0].p[0] + DC[0] + m[0], y = 0.72 + DC[1] + m[1], z = -0.62 + DC[2];
  return G(fondre(...[...u.cloisons, ...u.joints].map((j) => j.o)), fondre(tole('x', rect(z, y, z + 0.62, y + 0.40, 0.012), x - 0.0032, 0.0064, M.rouge), bloc(x - 0.006, x, 0.834, y + 0.06, z, z + 0.09, M.rouge), bloc(x - 0.05, x + 0.05, 0.824, 0.834, z - 0.01, z + 0.10, M.rouge), bloc(x - 0.05, x - 0.006, 0.834, 0.90, z + 0.041, z + 0.049, M.rouge)));
}
/** Autocollants de P012 (rép. 1, 2, 8, 9) ; la feuille ne dit pas où : capot gauche et panneau droit, supposés. Aucun lettrage dans la liste. */
const AUTOCOLLANTS = [['55214888-C', [-0.55, 1.46, -0.9522], [0, Math.PI, 0], '1'], ['BG01113564', [-0.78, 1.46, -0.9522], [0, Math.PI, 0], '2'], ['CX026499', [-0.32, 1.32, 0.9032], [0, 0, 0], '8'], ['CX029469', [-0.55, 1.31, 0.9032], [0, 0, 0], '9']];
export function P010(api, opts = {}) {
  const e = { ensemble: true }, tout = [], add = api.part.bind(api); api = { ...api, sub: api.sub.bind(api), add: api.add.bind(api), part: (ref, x, ...r) => { tout.push(x); return add(ref, x, ...r); } };
  const h = opts.lev ?? LEVEE, haut = (o) => { o.position.y += h; return o; };
  api.part('4', poser(api, 'P186', [0, h, 0], null, { ...e, sansBoyaux: opts.sansBoyaux, levee: h }), [0, 0, 0]);
  const o = monterAvant(api, (ref, x, ecl) => api.part(ref, haut(x), ecl));
  const m = monterAvant.pose;
  if (opts.cloisons) api.add(cloisons());
  if (!opts.sansBoyaux) {
    // cloison et joints JIC, puis boyaux de la machine ; dans P032, le boyau 46 (jusqu'à la vanne P322) et ceux de P088 et P090 sont retracés
    api.add(T(cloisons(), [0, h, 0])); api.add(T(reseau('m'), [0, h, 0]));
    const dans = (o0, ref) => o0.userData.parts.filter((x) => x.userData.partRef === ref), mettre = (x, id) => { x.clear(); x.add(seul(id, m)); };
    mettre(dans(o.P032, '46')[0], 'P322.sortieAir>P156.airBas');
    for (const [ref, kit] of [['20', 'P088'], ['21', 'P090']]) { const s = dans(o.P032, ref)[0], ids = Object.keys(DATA.boyaux).filter((k) => DATA.boyaux[k].ou === kit), n = {}; LMAT.filter((l) => l.kit === kit).forEach((l, i) => { n[l.ref] = (n[l.ref] ?? -1) + 1; if (ids[i]) mettre(dans(s, l.ref)[n[l.ref]], ids[i]); }); }
  }
  api.part('5', poser(api, 'P400', [0, h, 0], null, e), [0, 1.2, 0]);
  api.part('6', poser(api, 'P012', [0, h, 0], null, { ...e, poses: AUTOCOLLANTS }), [0, 0.6, 0]);
  if (!opts.brut) for (const x of tout) simplifier(x, 0.0038, (k) => k.userData.circuit || /hose|boyau/i.test(k.material.name || ''));
  return { view: { dir: [0.75, 0.5, 0.75] } };
}
