// Pose des boyaux de la DU311 sur roues : tracés calculés par calculer.mjs (boyaux.data.js), bouts et tés de ../chassis-tvk/reseau.js.
import { G, S, V, fondre, THREE } from '../outils.js';
import { gaine } from '../../_commun/raccords.js';
import { bout, te } from '../chassis-tvk/reseau.js';
import { DATA } from './boyaux.data.js';

const pr = (a) => ({ p: a.slice(0, 3), d: a.slice(3, 6) });
const lire = (a) => { const q = []; for (let i = 0; i < a.length; i += 3) q.push(new THREE.Vector3(a[i], a[i + 1], a[i + 2])); return q; };
/** Un boyau calculé, d'une vraie prise à l'autre. */
export function boyau(id) {
  const x = DATA.boyaux[id], r = DATA.rayons[x.t], a = bout(pr(x.a), r, x.va, x.na), b = bout(pr(x.b), r, x.vb, x.nb), q = lire(x.p); q[0] = a.p; q[q.length - 1] = b.p;
  const L = q.reduce((s, p, i) => (i ? s + p.distanceTo(q[i - 1]) : 0), 0), g = gaine(q, r, 'hose', { radial: r > 0.03 ? 11 : r > 0.014 ? 8 : 6, pas: Math.max(2.6, L / r / 60) });
  const [de, vers] = id.split('>'); Object.assign(g.userData, { circuit: `du-${x.c}`, circuitLabel: DATA.circuits[x.c] || x.c, circuitFrom: de, circuitTo: vers });
  return { gaine: g, bouts: [...a.objet, ...b.objet] };
}
/** Boyaux d'un groupe (« c » châssis P208, « m » machine P010) et leurs tés. */
export function reseau(ou) {
  const o = [], zinc = [];
  for (const [id, x] of Object.entries(DATA.boyaux)) if (x.ou === ou) { const h = boyau(id); o.push(h.gaine); zinc.push(...h.bouts); }
  for (const x of DATA.tes) if (x.ou === ou) zinc.push(...te(pr(x.q), x.t, x.dirs, x.nue).objet);
  if (zinc.length) o.push(fondre(...zinc));
  return G(...o);
}
void [S, V];
