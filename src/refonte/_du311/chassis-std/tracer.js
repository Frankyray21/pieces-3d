// Tracé d'un boyau de nappe (nappes.js) : points réguliers de la prise à la prise, coudes détendus.
import * as THREE from 'three';
import { bout } from '../chassis-tvk/reseau.js';
import { reperes } from './faisceau.js';
import { DATA } from './boyaux.data.js';
const V = (a) => new THREE.Vector3(...a);
/** Courbe monotone par morceaux (Hermite) : abscisses croissantes. */
export const cubique = (P) => (x) => { const n = P.length; if (x <= P[0][0]) return P[0][1]; if (x >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (P[i + 1][0] < x) i++; const d = (k) => (P[k + 1][1] - P[k][1]) / (P[k + 1][0] - P[k][0]), m = (k) => { if (!k) return d(0); if (k === n - 1) return d(n - 2); const a = d(k - 1), b = d(k); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); }, h = P[i + 1][0] - P[i][0], t = (x - P[i][0]) / h; return (2 * t ** 3 - 3 * t * t + 1) * P[i][1] + (t ** 3 - 2 * t * t + t) * h * m(i) + (3 * t * t - 2 * t ** 3) * P[i + 1][1] + (t ** 3 - t * t) * h * m(i + 1); };

export function tracer(N, x) {
  const r = DATA.rayons[x.t]; x.va = N.va || null; x.vb = N.vb || null;
  const A = bout({ p: x.a.slice(0, 3), d: x.a.slice(3) }, r, x.va, x.na, true), B = bout({ p: x.b.slice(0, 3), d: x.b.slice(3) }, r, x.vb, x.nb, true), p = [];
  if (N.pts) p.push(...N.pts.map(V)); else {
    // sortie droite du banc, plongée le long du banc, pile, tapis, montée : hauteur et écart suivant x
    const yc = cubique(N.yz.map(([X, y]) => [X, y])), zc = cubique(N.yz.map(([X, , z]) => [X, z])), [xt, yt, zt] = N.yz.at(-1), w = cubique(N.monte.map(([X, c]) => [X ?? B.fin.x, c])), X1 = B.fin.x - 0.02;
    p.push(A.fin.clone(), ...(N.via || []).map(V));
    for (let k = 0, m = Math.ceil((X1 - N.x0) / 0.055); k <= m; k++) { const X = N.x0 + ((X1 - N.x0) * k) / m, c = X > xt ? w(X) : 0; p.push(new THREE.Vector3(X, X > xt ? yt + (B.fin.y - yt) * c : yc(X), X > xt ? zt + (B.fin.z - zt) * c : zc(X))); }
    p.push(B.fin.clone());
  }
  // points réguliers sur la courbe lissée
  const c = new THREE.CatmullRomCurve3([A.p.clone(), ...p, B.p.clone()], false, 'centripetal'), L = c.getLength(), q = c.getSpacedPoints(Math.max(12, Math.round(L / Math.max(0.02, 1.7 * r))));
  // coudes trop serrés : détendus sur place, bouts tenus
  for (let t = 0; t < 400; t++) { let vu = 0; for (let i = 2; i < q.length - 2; i++) { const u = q[i].clone().sub(q[i - 1]), w = q[i + 1].clone().sub(q[i]), an = u.angleTo(w); if ((u.length() + w.length()) / 2 / Math.max(an, 1e-5) < 4.5 * r) { vu = 1; q[i].lerp(q[i - 1].clone().add(q[i + 1]).multiplyScalar(0.5), 0.25); } } if (!vu) break; }
  return q;
}
/** Écarte entre eux les boyaux tracés (L : [{ r, q }]) sans les raidir : bouts et points pris dans la gaine tenus, posés sur le tapis au plus bas. */
export function ecarter(L, tours = 500) {
  const axe = reperes(40).map(([p]) => p), v = new THREE.Vector3(), w = new THREE.Vector3(), P = 0.05, cle = (a, b, c) => a * 73856093 ^ b * 19349663 ^ c * 83492791;
  for (const h of L) { const k = Math.ceil((6 * h.r) / h.q[1].distanceTo(h.q[0])); h.fixe = h.q.map((p, i) => i <= k || i >= h.q.length - 1 - k || (h.gaine && axe.some((a) => a.distanceTo(p) < 0.052))); }
  for (let t = 0; t < tours; t++) {
    const G = new Map(), fin = t > tours - 60; let pire = 0;
    for (const h of L) h.q.forEach((p, i) => { const c = cle(Math.floor(p.x / P), Math.floor(p.y / P), Math.floor(p.z / P)); if (!G.has(c)) G.set(c, []); G.get(c).push([h, i]); });
    for (const h of L) h.q.forEach((p, i) => { if (h.fixe[i]) return;
      const a = Math.floor(p.x / P), b = Math.floor(p.y / P), c = Math.floor(p.z / P), vus = new Set();
      for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const [o, j] of G.get(cle(a + x, b + y, c + z)) || []) { if (o === h || vus.has(o)) continue;
        // point le plus proche sur les deux segments autour de j
        for (const m of [j - 1, j]) { if (m < 0 || m >= o.q.length - 1) continue; v.copy(o.q[m + 1]).sub(o.q[m]); const u = Math.max(0, Math.min(1, w.copy(p).sub(o.q[m]).dot(v) / v.lengthSq())); w.copy(o.q[m]).addScaledVector(v, u); const R = h.r + o.r + 0.0012, d = w.distanceTo(p); if (d >= R || d < 1e-6) continue; pire = Math.max(pire, R - d); p.addScaledVector(v.copy(p).sub(w).multiplyScalar(1 / d), (R - d) * (o.fixe[j] ? 0.9 : 0.5)); } }
      if (p.x > 1.95 && p.x < 2.95 && Math.abs(p.z) < 0.27) p.y = Math.max(p.y, 0.9755 + h.r); });
    if (!fin) for (const h of L) for (let i = 2; i < h.q.length - 2; i++) if (!h.fixe[i]) { w.copy(h.q[i - 1]).add(h.q[i + 1]).multiplyScalar(4).sub(h.q[i - 2]).sub(h.q[i + 2]).multiplyScalar(1 / 6); h.q[i].lerp(w, 0.35); }
    if (fin && pire < 0.0003) break;
  }
}
