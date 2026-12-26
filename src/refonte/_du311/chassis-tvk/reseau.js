// Pose des boyaux du châssis et de la machine : lit les tracés calculés (boyaux.data.js, écrit par calculer.mjs). Chaque boyau
// finit sur une vraie prise : adaptateur si l'orifice est nu, coude au besoin, écrou tournant, douille sertie, dans l'axe.
import { S, THREE, V, G, T, fondre } from '../outils.js';
import { mat, matBoyau } from '../../../viewer/materials.js';
import { ori, D } from '../mat-tvk/commun.js';
import { RB, CIRCUITS } from './liens.js';
import { DATA } from './boyaux.data.js';
import { ATTACHES } from './attaches.data.js';
import { sangles } from './sangles.js';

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
/** Gaine : anneaux serrés dans les courbes (un tous les 13 degrés, ou dès que la corde s'écarte de l'axe de 8 % du rayon), espacés dans les bouts droits ; ni cassure visible, ni triangle perdu. */
export function gaine(points, r, radial) {
  const c = new THREE.CatmullRomCurve3(points, false, 'centripetal'), n = Math.max(24, Math.round((c.getLength() / r) * 0.9)), q = [], t = new THREE.Vector3(), u = new THREE.Vector3(), t2 = new THREE.Vector3(), w3 = new THREE.Vector3();
  for (let i = 0; i <= n; i++) q.push(c.getPoint(i / n));
  const ids = [0]; let an = 0, l = 0; t.copy(q[1]).sub(q[0]).normalize();
  const corde = (a, b) => { t2.copy(q[b]).sub(q[a]); const l2 = t2.lengthSq(); for (let j = a + 1; j < b; j++) { w3.copy(q[j]).sub(q[a]); if (w3.lengthSq() - w3.dot(t2) ** 2 / l2 > (0.08 * r) ** 2) return true; } return false; };
  for (let i = 1; i < n; i++) { u.copy(q[i + 1]).sub(q[i]).normalize(); l += q[i].distanceTo(q[i - 1]); an += Math.acos(Math.min(1, t.dot(u))); t.copy(u); if (an > 0.23 || l > 16 * r || (l > 3 * r && ids.length < 2) || (i === n - 3) || corde(ids.at(-1), i + 1)) { ids.push(i); an = 0; l = 0; } }
  ids.push(n);
  const N = ids.length, P = new Float32Array(N * (radial + 1) * 3), Q = new Float32Array(N * (radial + 1) * 3), I = new Uint16Array((N - 1) * radial * 6), T = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(); let k = 0;
  for (let j = 0; j < N; j++) {
    const i = ids[j]; T.copy(q[Math.min(n, i + 1)]).sub(q[Math.max(0, i - 1)]).normalize();
    if (!j) A.set(Math.abs(T.y) < 0.8 ? 0 : 1, Math.abs(T.y) < 0.8 ? 1 : 0, 0); A.addScaledVector(T, -A.dot(T)).normalize(); B.crossVectors(T, A);
    for (let m = 0; m <= radial; m++, k += 3) { const a = (m / radial) * 2 * Math.PI, x = Math.cos(a), y = Math.sin(a), nx = A.x * x + B.x * y, ny = A.y * x + B.y * y, nz = A.z * x + B.z * y; Q[k] = nx; Q[k + 1] = ny; Q[k + 2] = nz; P[k] = q[i].x + r * nx; P[k + 1] = q[i].y + r * ny; P[k + 2] = q[i].z + r * nz; }
  }
  k = 0; const w = radial + 1; for (let j = 0; j < N - 1; j++) for (let m = 0; m < radial; m++) { const a = j * w + m, b = a + w; I[k++] = a; I[k++] = a + 1; I[k++] = b; I[k++] = b; I[k++] = a + 1; I[k++] = b + 1; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.userData.edgeAngle = 70;
  const m = new THREE.Mesh(g, matBoyau(points)); m.userData.noEdges = true; return m;
}
const lire = (a) => { const q = []; for (let i = 0; i < a.length; i += 3) q.push(new THREE.Vector3(a[i], a[i + 1], a[i + 2])); return q; };
const pr = (a) => ({ p: a.slice(0, 3), d: a.slice(3, 6) });
/** Un boyau calculé : { gaine, bouts }. */
export function boyau(id) {
  const x = DATA.boyaux[id]; if (!x) throw new Error(`Tracé à calculer (calculer.mjs) : ${id}`);
  const r = RB[x.t], a = bout(pr(x.a), r, x.va, x.na), b = bout(pr(x.b), r, x.vb, x.nb), q = lire(x.p); q[0] = a.p; q[q.length - 1] = b.p;
  const g = gaine(q, r, r > 0.03 ? 12 : r > 0.014 ? 9 : 7);
  const [de, vers] = id.split('>'); Object.assign(g.userData, { circuit: `du-${x.c}`, circuitLabel: CIRCUITS[x.c], circuitFrom: de, circuitTo: vers });
  return { gaine: g, bouts: [...a.objet, ...b.objet] };
}
/** Boyaux d'un groupe (« c » châssis, « m » machine), tés, unions et brides de faisceau : un seul objet, raccords fondus. */
export function reseau(ou) {
  const o = [], zinc = [];
  for (const [id, x] of Object.entries(DATA.boyaux)) if (x.ou === ou) { const h = boyau(id); o.push(h.gaine); zinc.push(...h.bouts); }
  for (const x of DATA.tes) if (x.ou === ou) zinc.push(...te(pr(x.q), x.t, x.dirs, x.nue).objet);
  if (zinc.length) o.push(fondre(...zinc));
  const s = sangles(ATTACHES, ou); if (s) o.push(s);
  return G(...o);
}
/** Gaine seule, sans raccords (bouts enfilés sur les cannelures de P212), dans le repère d'une feuille ; null si elle n'est pas calculée. */
export const tube = (id, pos) => { const x = DATA.boyaux[id]; if (!x) return null; const h = gaine(lire(x.p), RB[x.t], 14); h.position.set(-pos[0], -pos[1], -pos[2]); return h; };
/** Boyau seul (il remplace celui d'une feuille), ramené au repère de cette feuille. */
export const seul = (id, pos = [0, 0, 0]) => { const h = boyau(id), g = G(h.gaine, fondre(...h.bouts)); g.position.set(-pos[0], -pos[1], -pos[2]); return G(g); };
