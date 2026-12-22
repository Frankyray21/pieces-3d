// Boyaux du pont arrière : chacun va d'un orifice réel à l'autre, écrou tournant et douille sertie aux deux bouts, dans l'axe de l'orifice ;
// tracé en poutre souple (différences quatrièmes) par des points de passage, au-dessus du plancher. Pas de simulation : construction immédiate.
import { S, THREE, V, G, fondre, vers, hexa, cylY, Z, ETAT, fa } from './base.js';
import { gaine } from '../../_commun/raccords.js';
/** Dessus du plancher du châssis (plat, puis pan incliné). */
const plancher = (x) => (x > -3.383 ? 0.427 : 0.427 + (-3.383 - x) * 0.355);
const bouts = new Map();
/** Embout droit le long de +Y : écrou six-pans posé sur le cône JIC, col, douille à sertissures ; rend sa longueur en rayons. */
const LONG = 4.25, DEP = 2.3;
function embout(r) {
  const k = `${r}:${ETAT.leger}`; if (bouts.has(k)) return bouts.get(k).clone();
  const o = ETAT.leger ? fondre(S.lathe([[r * 0.7, 0], [r * 1.3, 0], [r * 1.3, r * 1.3], [r * 0.9, r * 1.4]], Z, { seg: 6 }), S.lathe([[r * 0.9, r * 1.4], [r * 1.24, r * 1.7], [r * 1.24, r * LONG], [r * 0.98, r * LONG]], Z, { seg: r > 0.015 ? 12 : 8 }))
    : fondre(hexa(r * 2.45, 0, r * 1.3, Z), S.lathe([[r * 1.12, r * 1.25], [r * 1.12, r * 1.42], [r * 0.8, r * 1.5], [r * 0.8, r * 1.66], [r * 1.2, r * 1.78], [r * 1.28, r * 1.9], ...[2.2, 2.75, 3.3, 3.85].flatMap((y) => [[r * 1.28, r * y], [r * 1.18, r * (y + 0.08)], [r * 1.18, r * (y + 0.24)], [r * 1.28, r * (y + 0.32)]]), [r * 1.28, r * (LONG - 0.08)], [r * 1.22, r * LONG], [r * 0.98, r * LONG], [r * 0.98, r * 3.4]], Z, { seg: r > 0.015 ? 30 : 18 }));
  bouts.set(k, o); return o.clone();
}
/** A, B : orifices { p, d } (nez mâles) ; via : points de passage ; tenus : points fixes (colliers) ; lisse : tours de lissage. */
export function lien(A, B, r, { via = [], tenus = [], mat = 'hose', circuit = null, lisse = 60, tire = 0.55 } = {}) {
  const ea = V(A.p).addScaledVector(A.d, r * LONG), eb = V(B.p).addScaledVector(B.d, r * LONG);
  const c = [ea, ...via.map(V), eb], n = c.length, T0 = [];
  for (let i = 0; i < n; i++) {
    if (i === 0) T0.push(V(A.d).multiplyScalar(c[1].distanceTo(c[0]) * (tire + (n > 2 ? 0.4 : 0.6))));
    else if (i === n - 1) T0.push(V(B.d).multiplyScalar(-c[n - 2].distanceTo(c[n - 1]) * (tire + (n > 2 ? 0.4 : 0.6))));
    else T0.push(c[i + 1].clone().sub(c[i - 1]).multiplyScalar(0.5));
  }
  const pas = Math.max(r * 1.6, 0.012), P = [V(A.p).addScaledVector(A.d, r * DEP), V(A.p).addScaledVector(A.d, r * (LONG + DEP) / 2)], fixe = new Set([0, 1, 2]);
  for (let i = 0; i < n - 1; i++) {
    const a = c[i], b = c[i + 1], L = a.distanceTo(b), m = Math.max(2, Math.round((L * 1.08) / pas));
    const f = i && i < n - 1 ? Math.min(1, (2 * L) / (c[i + 1].distanceTo(c[i - 1]) || 1)) : 1, g2 = i + 1 < n - 1 ? Math.min(1, (2 * L) / (c[i + 2].distanceTo(c[i]) || 1)) : 1;
    for (let j = i ? 1 : 0; j <= m; j++) { const t = j / m, t2 = t * t, t3 = t2 * t; P.push(a.clone().multiplyScalar(2 * t3 - 3 * t2 + 1).addScaledVector(T0[i], (t3 - 2 * t2 + t) * f).addScaledVector(b, -2 * t3 + 3 * t2).addScaledVector(T0[i + 1], (t3 - t2) * g2)); }
  }
  P.push(V(B.p).addScaledVector(B.d, r * (LONG + DEP) / 2), V(B.p).addScaledVector(B.d, r * DEP));
  const N = P.length - 1; for (let j = 0; j < 3; j++) fixe.add(N - j);
  for (const q of tenus.map(V)) { let k = -1, m = 1e9; P.forEach((p, i) => { const e = p.distanceTo(q); if (e < m && !fixe.has(i)) { m = e; k = i; } }); P[k].copy(q); fixe.add(k); }
  const m = new THREE.Vector3();
  for (let t = 0; t < lisse; t++) for (let u = 2; u <= N - 2; u++) {
    const i = t % 2 ? u : N - u; if (fixe.has(i)) continue;
    m.copy(P[i - 1]).add(P[i + 1]).multiplyScalar(4).sub(P[i - 2]).sub(P[i + 2]).multiplyScalar(1 / 6); P[i].lerp(m, 0.7);
    const s = plancher(P[i].x) + r; if (P[i].y < s) P[i].y = s;
  }
  const g = new THREE.Group(), h = ETAT.leger ? gaine(P, r, mat, { radial: r > 0.015 ? 9 : 5, pas: r > 0.015 ? 2.2 : 4.5 }) : gaine(P, r, mat, { radial: r > 0.015 ? 22 : 12, pas: 0.9 });
  if (circuit) Object.assign(h.userData, { circuit: circuit[0], circuitLabel: circuit[1], circuitFrom: circuit[2], circuitTo: circuit[3] });
  g.add(h, vers(V(A.p).toArray(), V(A.d).toArray(), embout(r)), vers(V(B.p).toArray(), V(B.d).toArray(), embout(r)));
  let L = 0; for (let i = 1; i <= N; i++) L += P[i].distanceTo(P[i - 1]); g.userData.longueur = L + 2 * r * DEP;
  return g;
}
