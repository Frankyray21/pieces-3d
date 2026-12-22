// Pose des boyaux de la DU311 sur roues : tracés calculés par calculer.mjs (boyaux.data.js), bouts et tés de ../chassis-tvk/reseau.js.
import { G, M, S, T, V, fondre, versAxe, THREE } from '../outils.js';
import { bout, te } from '../chassis-tvk/reseau.js';
import { gaine } from './gaine.js';
import { POINTS } from './reglages.js';
import { DATA } from './boyaux.data.js';
import { ATTACHES } from './attaches.data.js';
import { mat } from '../../../viewer/materials.js';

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
  const x = DATA.boyaux[id], r = DATA.rayons[x.t], a = bout(pr(x.a), r, x.va, x.na, true), b = bout(pr(x.b), r, x.vb, x.nb, true), q = lire(x.p); q[0] = a.p; q[q.length - 1] = b.p;
  const g = gaine(q, r, r > 0.02 ? 12 : r > 0.014 ? 9 : 7, id === 'P188.sortieForage>P028.air' ? { matiere: M.boyauBleu } : {});
  const [de, vers] = id.split('>'); Object.assign(g.userData, { circuit: `du-${x.c}`, circuitLabel: DATA.circuits[x.c] || x.c, circuitFrom: de, circuitTo: vers });
  // collet du nez pris dans l'écrou : ferme le jour entre l'écrou tournant et le filet mâle
  const collet = (q0, nue) => { if (nue) return []; const o = S.lathe([[0.55 * r, -0.35 * r], [1.2 * r, -0.35 * r]], 'zinc', { seg: 6 }); versAxe(q0.p, q0.d).decompose(o.position, o.quaternion, o.scale); return [o]; };
  return { gaine: g, bouts: [...a.objet, ...b.objet, ...collet(pr(x.a), x.na), ...collet(pr(x.b), x.nb)] };
}
/** Sangles des faisceaux (courroies P020-7), contour et sens calculés par attacher.mjs : une bande de 16 mm, bords fermés. */
function sangles(ou) {
  const P = [], n = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (const [g, t, c] of ATTACHES) {
    if (g !== ou) continue; const q = lire(c), T0 = V(t), m = q.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(q.length);
    const ex = q.map((p) => p.clone().addScaledVector(p.clone().sub(m).normalize(), 0.0024)), quad = (a, b, d, e) => { for (const x of [a, b, d, a, d, e]) P.push(x.x, x.y, x.z); };
    q.forEach((p, i) => { const k = (i + 1) % q.length, w = 0.008; n[0].copy(ex[i]).addScaledVector(T0, w); n[1].copy(ex[i]).addScaledVector(T0, -w); n[2].copy(ex[k]).addScaledVector(T0, -w); n[3].copy(ex[k]).addScaledVector(T0, w); quad(n[0], n[1], n[2], n[3]);
      for (const s of [1, -1]) { const a = p.clone().addScaledVector(T0, s * w), b = q[k].clone().addScaledVector(T0, s * w); if (s > 0) quad(a, n[0], n[3], b); else quad(b, n[2], n[1], a); } });
  }
  if (!P.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return new THREE.Mesh(g, mat('black'));
}
/** Boyaux d'un groupe (« c » châssis P208, « m » machine P010) et leurs tés. */
export function reseau(ou) {
  const o = [], zinc = [];
  for (const [id, x] of Object.entries(DATA.boyaux)) if (x.ou === ou) { const h = boyau(id); o.push(h.gaine); zinc.push(...h.bouts); }
  for (const x of DATA.tes) if (x.ou === ou) zinc.push(...te(pr(x.q), x.t, x.dirs, x.nue).objet);
  if (ou === 'c') for (const n of Object.values(DATA.noeuds || {})) zinc.push(noeud(n, DATA.rayons[n.t]).objet);
  if (zinc.length) o.push(fondre(...zinc));
  const s = sangles(ou); if (s) o.push(s);
  return G(...o);
}
/** Lignes de graisse de P410 et P196 : bouts sur les vraies pièces, boyaux tracés avec les autres. pose : place de la rampe. */
export const graisse = (f, pose, sans) => ({
  bouts: Object.fromEntries(Object.entries(POINTS[f]).map(([n, q]) => [n, { ...q, p: q.p.map((v, i) => v - pose[i]) }])),
  trace: (n) => { const id = `${f}.${n}_a>${f}.${n}_b`; if (sans || !DATA.boyaux[id]) return null; const h = boyau(id); return T(G(h.gaine, fondre(...h.bouts)), pose.map((v) => -v)); },
});
