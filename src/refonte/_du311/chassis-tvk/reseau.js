// Pose des boyaux du châssis et de la machine : lit les tracés calculés (boyaux.data.js, écrit par calculer.mjs). Chaque boyau
// finit sur une vraie prise : adaptateur si l'orifice est nu, coude au besoin, écrou tournant, douille sertie, dans l'axe.
import { S, THREE, V, G, T, fondre } from '../outils.js';
import { mat } from '../../../viewer/materials.js';
import { gaine } from '../../_commun/raccords.js';
import { ori, D } from '../mat-tvk/commun.js';
import { RB, CIRCUITS } from './liens.js';
import { DATA } from './boyaux.data.js';

const memo = {}, R = (p, seg) => S.lathe(p, 'zinc', { seg });
/** Bout allégé (mêmes cotes que raccord() de _commun) : { objet, p, d, tete } ; vers : direction du coude à 90 ou 45 degrés. */
export function bout(q, r, vers = null, nue = false, leger = false) { // leger : même encombrement, moitié moins de facettes
  const cl = leger ? 'l' : '';
  const n = r > 0.02 ? 14 : r > 0.012 ? 10 : 8, p0 = V(q.p), d0 = V(q.d).normalize(), b = nue ? 0.95 * r : 0;
  const tete = memo[`t${r}${nue}${cl}`] ||= leger ? fondre(nue ? R([[1.2 * r, -0.04 * r], [1.36 * r, 0.12 * r], [1.36 * r, 0.85 * r], [0.8 * r, 1.2 * r]], 6) : null, R([[1.1 * r, b - 0.5 * r], [1.44 * r, b - 0.48 * r], [1.44 * r, b + 0.95 * r], [1.1 * r, b + 1.0 * r], [0.6 * r, b + 1.5 * r]], 6)) : fondre(nue ? R([[1.2 * r, -0.04 * r], [1.2 * r, 0.1 * r], [1.36 * r, 0.12 * r], [1.36 * r, 0.85 * r], [0.8 * r, 0.95 * r], [0.8 * r, 1.2 * r]], 6) : null, R([[1.1 * r, b - 0.5 * r], [1.44 * r, b - 0.48 * r], [1.44 * r, b + 0.95 * r], [1.1 * r, b + 1.0 * r], [1.1 * r, b + 1.3 * r], [0.6 * r, b + 1.5 * r]], 6));
  const douille = memo[`d${r}${cl}`] ||= leger ? fondre(R([[0.66 * r, -0.3 * r], [1.32 * r, 0.75 * r], [1.24 * r, 2.65 * r], [1.34 * r, 2.9 * r], [1.34 * r, 5.2 * r], [0.97 * r, 5.3 * r], [0.97 * r, 3.6 * r]], n)) : fondre(R([[0.66 * r, -0.3 * r], [0.66 * r, 0.5 * r], [1.3 * r, 0.75 * r], [1.34 * r, 2.4 * r], [1.24 * r, 2.5 * r], [1.24 * r, 2.8 * r], [1.34 * r, 2.9 * r], [1.34 * r, 5.2 * r], [0.97 * r, 5.3 * r], [0.97 * r, 3.6 * r]], n));
  const o = [ori(tete.clone(), p0.toArray(), d0.toArray())]; let p = p0.clone().addScaledVector(d0, b + 1.5 * r), d = d0.clone();
  if (vers) {
    const W = V(vers).normalize(), A = d0.angleTo(W), N = W.clone().addScaledVector(d0, -W.dot(d0)).normalize(), C = 2.4 * r, pts = [p.clone().addScaledVector(d0, -0.25 * r)];
    const k = leger ? 4 : 6; for (let i = 0; i <= k; i++) { const t = (A * i) / k; pts.push(p.clone().addScaledVector(d0, C * Math.sin(t)).addScaledVector(N, C * (1 - Math.cos(t)))); }
    d = W; p = pts.at(-1).clone().addScaledVector(d, 0.3 * r); pts.push(p.clone());
    o.push(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), leger ? 6 : 9, 0.66 * r, n > 8 ? (leger ? 8 : 10) : leger ? 6 : 7, false), mat('zinc')));
  }
  o.push(ori(douille.clone(), p.toArray(), d.toArray()));
  return { objet: o, p: p.clone().addScaledVector(d, 1.8 * r), d, fin: p.clone().addScaledVector(d, 5.3 * r) };
}
/** Té tournant vissé sur la prise q ; dirs : deux sorties mâles. Rend { objet, q: [prise, prise] }. */
export function te(q, t, dirs, nue = false) {
  const r = RB[t], d = D[t], p = V(q.p), n = V(q.d).normalize(), h = (nue ? 0.95 * r : 0) + 1.5 * r + d * 0.55, c = p.clone().addScaledVector(n, h);
  const o = [ori(G(R([[0.7 * r, -0.02 * r], [1.44 * r, 0], [1.44 * r, h - d * 0.55 - 0.4 * r], [0.9 * r, h - d * 0.5]], 6)), p.toArray(), n.toArray()), T(ori(S.box(d * 0.98, d * 1.1, d * 0.98, 'zinc'), [0, 0, 0], n.toArray()), c)];
  o.push(...dirs.map((v) => ori(R([[d * 0.46, 0], [d * 0.46, d * 0.75], [d * 0.5, d * 0.78], [d * 0.5, d * 1.15], [d * 0.4, d * 1.35], [d * 0.25, d * 1.35]], 10), c.toArray(), v)));
  return { objet: o, q: dirs.map((v) => ({ p: c.clone().addScaledVector(V(v), d * 0.9), d: V(v), male: true })) };
}
const lire = (a) => { const q = []; for (let i = 0; i < a.length; i += 3) q.push(new THREE.Vector3(a[i], a[i + 1], a[i + 2])); return q; };
const pr = (a) => ({ p: a.slice(0, 3), d: a.slice(3, 6) });
/** Un boyau calculé : { gaine, bouts }. */
export function boyau(id) {
  const x = DATA.boyaux[id]; if (!x) throw new Error(`Tracé à calculer (calculer.mjs) : ${id}`);
  const r = RB[x.t], a = bout(pr(x.a), r, x.va, x.na), b = bout(pr(x.b), r, x.vb, x.nb), q = lire(x.p); q[0] = a.p; q[q.length - 1] = b.p;
  const L = q.reduce((s, p, i) => (i ? s + p.distanceTo(q[i - 1]) : 0), 0), g = gaine(q, r, 'hose', { radial: r > 0.03 ? 11 : r > 0.014 ? 8 : 6, pas: Math.max(2.6, L / r / 60) });
  const [de, vers] = id.split('>'); Object.assign(g.userData, { circuit: `du-${x.c}`, circuitLabel: CIRCUITS[x.c], circuitFrom: de, circuitTo: vers });
  return { gaine: g, bouts: [...a.objet, ...b.objet] };
}
/** Boyaux d'un groupe (« c » châssis, « m » machine), tés, unions et brides de faisceau : un seul objet, raccords fondus. */
export function reseau(ou) {
  const o = [], zinc = [];
  for (const [id, x] of Object.entries(DATA.boyaux)) if (x.ou === ou) { const h = boyau(id); o.push(h.gaine); zinc.push(...h.bouts); }
  for (const x of DATA.tes) if (x.ou === ou) zinc.push(...te(pr(x.q), x.t, x.dirs, x.nue).objet);
  if (zinc.length) o.push(fondre(...zinc));
  return G(...o);
}
/** Boyau seul (il remplace celui d'une feuille), ramené au repère de cette feuille. */
export const seul = (id, pos = [0, 0, 0]) => { const h = boyau(id), g = G(h.gaine, fondre(...h.bouts)); g.position.set(-pos[0], -pos[1], -pos[2]); return G(g); };
