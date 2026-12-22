// P032 : avance complète (mât, tête, centreur, déflecteur, stingers, bras à tiges, blocs, boyaux), repère du mât : axe du trou x = z = 0, dessous de la semelle y = 0.
import { poser } from '../outils.js';
import { prise } from '../../_commun/raccords.js';
import { PLACES, POS160, POS162 } from './montage.js';
import { entretoise, arretEmerillon, attacheAir, gardeBride, boiteCapteurs, collierFaisceau, rallonge, cableSurete, coudeAir, TETE } from './pieces.js';
import { alleger } from './alleger.js';
import { PRISES, poserTrousse, prisesCloison, priseLibre } from './reseau.js';

/** Déplacement en vue éclatée de chaque repère. */
const ECL = { 33: [0.9, 0.6, 0], 22: [0.7, -0.5, 0], 34: [1.2, -0.6, 0], 7: [0.7, 0.05, 0.9], 2: [0.5, -1.2, 0], 3: [-0.35, 0.6, -0.6], 5: [-0.6, 0, -0.5], 9: [0.6, 0.75, 0.5], 10: [0.5, 0, -0.7],
  11: [-0.4, -0.6, -0.6], 12: [-0.8, -0.6, -0.2], 14: [-0.4, 0, 0.4], 18: [0.9, 0, -0.5], 30: [-0.9, 0, 0], 35: [-0.6, 0.1, 0.4], 36: [-0.6, 0, -0.6], 37: [0, 0, 0.6], 38: [0.2, 0, 1], 39: [-0.3, 0.2, 0.9] };

export function P032(api, opts = {}) {
  if (opts.ensemble) { const plein = api.part; api = { ...api, part: (r, ob, ...q) => plein.call(api, r, alleger(ob), ...q) }; }
  const e = !!opts.ensemble, o = { ensemble: true }, P = PRISES, un = {};
  for (const [ref, f, pos, r, op] of PLACES) {
    const s = pos[2] < 0 ? -1 : 1, d = ECL[ref] || (ref === '42' ? [0, 0, 0.8 * s] : ref === '29' ? [-0.4, pos[1] > 1 ? 0.5 : -0.5, s * 0.2] : ['23', '24', '25'].includes(ref) ? [-0.25, 0, s * 0.45] : null);
    api.part(ref, poser(api, f, pos, r || null, { ...(op || {}), ...o }), d, { noLabel: !!un[ref] }); un[ref] = 1;
  }
  const haut = (n, d) => (P[n] ? P[n].p.toArray().map((v, i) => v + d[i]) : null);
  const c1 = [[haut('P138.AIR', [0.012, 0.11, 0]), haut('P046.airTete', [0, 0.10, 0.15]), [0.05, 0.05, 0]], [haut('P046.airTete', [0.03, 0.10, 0.15]), haut('P156.airHaut', [0.09, 0.02, 0]), [0.12, -0.1, 0.1]], [haut('P156.airHaut', [0.08, 0.03, 0.02]), haut('P156.airBas', [0.09, 0, 0.02]), [0.09, 0, 0.05]], [haut('P156.airBas', [0.08, -0.01, 0.02]), haut('P152.PA', [0.06, 0, 0.0]), [0.05, -0.05, 0.05]]];
  const air = P['P138.AIR'] || prise([0.04, 2.91, 0], [1, 0, 0]), c = coudeAir(air, [0, -0.325, 0.9457], e);
  api.part('28', entretoise(e), [0.45, 0.3, 0]); api.part('31', arretEmerillon(e), [0.45, 1.05, 0]); api.part('27', gardeBride(e), [-0.2, 0.5, 0]);
  api.part('4', boiteCapteurs(e), [-0.3, 0.3, -0.7]); api.part('26', collierFaisceau(e, 1.8934), [-0.5, 0.2, -0.5]);
  for (const s of [-1, 1]) { const q = rallonge(e); q.position.set(-0.615, 0.113, s * 0.4925); api.part('8', q, [0, -0.9, 0.8 * s], { noLabel: s > 0 }); }
  api.part('44', c.a44, [1.3, 1.1, 0]); api.part('43', c.c43, [1.5, 1.1, 0.1]); api.part('6', attacheAir(air, e), [1.15, 1.1, 0]);
  // trousses de boyaux ; cloison du châssis seulement hors de la machine complète
  const cl = opts.cloison ?? !e;
  for (const [ref, k, d] of [['13', 'P054', [-0.9, 0.2, 0]], ['15', 'P058', [0.5, 0.9, 0.9]], ['16', 'P060', [-1, -0.7, 0]], ['17', 'P064', [-1, -0.2, 0.3]], ['19', 'P084', [0.3, 0.2, -0.9]], ['20', 'P088', [-1.1, 0.5, -0.4]], ['21', 'P090', [-1.5, 0.2, -0.4]]])
    if (Object.keys(PRISES).length) api.part(ref, poser(api, k, [0, 0, 0], null, { ensemble: e, seul: true, cloison: cl, sans: opts.sans }), d);
  if (Object.keys(PRISES).length) poserTrousse('P032', (ref, ob) => api.part(ref, ob, { 45: [1.2, 1.2, 0.5], 46: [-0.6, -0.4, 1], 47: [0.6, 0.6, 1.2] }[ref]), e, opts.sans);
  api.part('40', poser(api, 'P160', POS160, null, { ...o, accouple: true }), [-0.3, 0, 1]);
  api.part('41', poser(api, 'P162', POS162, null, { ...o, accouple: true }), [-0.9, 0.2, -0.3]);
  // câbles de sécurité entre les plaques anti-fouet des boyaux d'air
  if (c1.every((q) => q[0])) c1.forEach(([a, b, k], i) => api.part('1', cableSurete(a, b, e, k), [0.4, 0.8, 0.8], { noLabel: i > 0 }));
  const pr = Object.fromEntries(['P042.MA1', 'P042.MA2', 'P042.VA1', 'P042.VA2', 'P154.cable', 'P040.capteur', 'P092.sortieDebris', 'P138.CAPTEUR_D', 'P138.CAPTEUR_G'].filter((k) => PRISES[k]).map((k) => [k.replace('.', '_'), PRISES[k]]));
  for (const [k, q] of Object.entries(prisesCloison())) if (k[0] === 'm') pr[k.replace('m', 'cloison')] = q; // face du châssis
  // MA1 et MA2 du clapet portent déjà leurs boyaux (repères 11 et 13) : le vérin d'avance droit se branche au bout des tubes D7 et D8 du mât
  if (PRISES['P130.D7']) { pr.P042_MA1 = PRISES['P130.D7']; pr.P042_MA2 = PRISES['P130.D8']; }
  pr.air = priseLibre().air46;
  return { view: { dir: [-1, 0.816, 1], prises: pr } };
}
