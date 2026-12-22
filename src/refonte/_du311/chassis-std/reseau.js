// Pose des boyaux de la DU311 sur roues : tracés calculés par calculer.mjs (boyaux.data.js), bouts et tés de ../chassis-tvk/reseau.js.
import { G, S, T, V, fondre, versAxe, THREE } from '../outils.js';
import { gaine } from '../../_commun/raccords.js';
import { bout, te } from '../chassis-tvk/reseau.js';
import { POINTS } from './reglages.js';
import { DATA } from './boyaux.data.js';

const pr = (a) => ({ p: a.slice(0, 3), d: a.slice(3, 6) });
const lire = (a) => { const q = []; for (let i = 0; i < a.length; i += 3) q.push(new THREE.Vector3(a[i], a[i + 1], a[i + 2])); return q; };
/** Té flottant en ligne (liens.js, NOEUDS) : corps et trois bouts mâles. */
export function noeud({ p, dirs }, r) {
  const d = 1.9 * r, o = [T(S.box(d, d, d, 'zinc', { r: 0.001 }), p)], q = [];
  for (const v of dirs) { const c = V(p).addScaledVector(V(v), d * 0.5), h = S.lathe([[0.98 * r, 0], [0.98 * r, 1.1 * r], [0.8 * r, 1.3 * r], [0.5 * r, 1.3 * r]], 'zinc', { seg: 10 }); versAxe(c.toArray(), v).decompose(h.position, h.quaternion, h.scale); o.push(G(h)); q.push({ p: c.addScaledVector(V(v), 0.5 * r), d: V(v), male: true }); }
  return { objet: G(...o), q };
}
/** Un boyau calculé, d'une vraie prise à l'autre. */
export function boyau(id) {
  const x = DATA.boyaux[id], r = DATA.rayons[x.t], a = bout(pr(x.a), r, x.va, x.na, r < 0.02), b = bout(pr(x.b), r, x.vb, x.nb, r < 0.02), q = lire(x.p); q[0] = a.p; q[q.length - 1] = b.p;
  const L = q.reduce((s, p, i) => (i ? s + p.distanceTo(q[i - 1]) : 0), 0), g = gaine(q, r, 'hose', { radial: r > 0.03 ? 11 : r > 0.014 ? 8 : 6, pas: Math.max(3, L / r / 48) });
  const [de, vers] = id.split('>'); Object.assign(g.userData, { circuit: `du-${x.c}`, circuitLabel: DATA.circuits[x.c] || x.c, circuitFrom: de, circuitTo: vers });
  return { gaine: g, bouts: [...a.objet, ...b.objet] };
}
/** Boyaux d'un groupe (« c » châssis P208, « m » machine P010) et leurs tés. */
export function reseau(ou) {
  const o = [], zinc = [];
  for (const [id, x] of Object.entries(DATA.boyaux)) if (x.ou === ou) { const h = boyau(id); o.push(h.gaine); zinc.push(...h.bouts); }
  for (const x of DATA.tes) if (x.ou === ou) zinc.push(...te(pr(x.q), x.t, x.dirs, x.nue).objet);
  if (ou === 'c') for (const n of Object.values(DATA.noeuds || {})) zinc.push(noeud(n, DATA.rayons[n.t]).objet);
  if (zinc.length) o.push(fondre(...zinc));
  return G(...o);
}
/** Lignes de graisse de P410 et P196 : bouts sur les vraies pièces, boyaux tracés avec les autres. pose : place de la rampe. */
export const graisse = (f, pose, sans) => ({
  bouts: Object.fromEntries(Object.entries(POINTS[f]).map(([n, q]) => [n, { ...q, p: q.p.map((v, i) => v - pose[i]) }])),
  trace: (n) => { const id = `${f}.${n}_a>${f}.${n}_b`; if (sans || !DATA.boyaux[id]) return null; const h = boyau(id); return T(G(h.gaine, fondre(...h.bouts)), pose.map((v) => -v)); },
});
