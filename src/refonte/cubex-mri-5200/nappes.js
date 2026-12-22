// Faisceaux ordonnés des bancs vers la plaque passe-cloison (F08, rep. 19 et 20) : chaque boyau garde sa place dans le
// faisceau d'un bout à l'autre, la place étant choisie d'après son trou, si bien qu'aucun n'en croise un autre à l'arrivée.
import * as THREE from 'three';

const V = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));
const courbe = (pts) => { const c = new THREE.CatmullRomCurve3(pts.map(V), false, 'centripetal'); c.arcLengthDivisions = 600; return c; };
/** Places d'un faisceau rond : [rayon, angle] ; trois au cœur et neuf autour, ou un au cœur et le reste autour. */
function places(n, r) {
  const k = n > 7 ? 3 : 1, l = [];
  for (let i = 0; i < k; i++) l.push([k === 1 ? 0 : 1.16 * r, (i * 2 * Math.PI) / k + 0.5]);
  const R = k === 3 ? Math.max(3.2 * r, (1.03 * r) / Math.sin(Math.PI / (n - k))) : Math.max(2.03 * r, (1.03 * r) / Math.sin(Math.PI / (n - k)));
  for (let i = 0; i < n - k; i++) l.push([R, (i * 2 * Math.PI) / (n - k)]);
  return l.map(([a, b]) => [a * Math.cos(b), a * Math.sin(b)]);
}
/**
 * centre : axe du faisceau ; r : rayon des places ; lignes : { b (boyau), A, B (raccords posés : p, d), depart : points avant
 * l'entrée, entree : abscisse d'entrée (point du centre le plus proche) }. Remplit b.nappe, tracé de départ
 * que trajets-calcul.mjs assouplit et écarte des pièces.
 */
export function ordonner(centre, r, lignes) {
  const c = courbe(centre), L = c.getLength(), N = Math.round(L / 0.03), P = c.getSpacedPoints(N), t = P.map((_, i) => c.getTangentAt(i / N));
  // repère transporté depuis l'arrivée
  const U = Array(N + 1), W = Array(N + 1); let u = new THREE.Vector3(0.5, 0.867, 0);
  for (let i = N; i >= 0; i--) { u = u.clone().addScaledVector(t[i], -u.dot(t[i])).normalize(); U[i] = u; W[i] = new THREE.Vector3().crossVectors(t[i], u); }
  const n = lignes.length, but = lignes.map((l) => { const d = l.B.p.clone().sub(P[N]); return [d.dot(U[N]), d.dot(W[N])]; });
  const e = [0, 1].map((k) => Math.max(...but.map((b) => Math.abs(b[k] - but.reduce((s, q) => s + q[k], 0) / n)))), m = [0, 1].map((k) => but.reduce((s, q) => s + q[k], 0) / n);
  const pl = places(n, r), Rm = Math.max(...pl.map((q) => Math.hypot(...q))), ordre = lignes.map((_, i) => i);
  const cout = (i, j) => Math.hypot(((but[i][0] - m[0]) / e[0]) * Rm - pl[j][0], ((but[i][1] - m[1]) / (e[1] || 1)) * Rm * 0.75 - pl[j][1]) ** 2;
  for (let tour = 0; tour < 30; tour++) { let mieux = false; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (cout(i, ordre[j]) + cout(j, ordre[i]) < cout(i, ordre[i]) + cout(j, ordre[j]) - 1e-9) { [ordre[i], ordre[j]] = [ordre[j], ordre[i]]; mieux = true; } if (!mieux) break; }
  lignes.forEach((l, i) => {
    const [x, y] = pl[ordre[i]], q = P.map((p, k) => p.clone().addScaledVector(U[k], x).addScaledVector(W[k], y));
    let k0 = 0, dm = 1e9; P.forEach((p, k) => { const d = p.distanceTo(V(l.entree)); if (d < dm) { dm = d; k0 = k; } });
    const bt = (e2, k) => e2.p.clone().addScaledVector(e2.d, k * l.b.r), pts = [bt(l.A, 0), bt(l.A, 3.4), bt(l.A, 7), ...l.depart.map(V), ...q.slice(k0), bt(l.B, 9), bt(l.B, 3.4), bt(l.B, 0)];
    // même pas partout, puis lissage : bouts tenus dans l'axe des raccords
    const cc = courbe(pts), M = Math.round(cc.getLength() / 0.02), s = cc.getSpacedPoints(M), o = s.map((v) => v.clone()), h = Math.max(1, Math.ceil((3.6 * l.b.r) / 0.02));
    for (let j = 0; j < 90; j++) for (let k = h + 1; k < M - h; k++) s[k].lerp(s[k - 1].clone().add(s[k + 1]).multiplyScalar(0.5), 0.6).lerp(o[k], 0.03);
    l.b.nappe = s.slice(1, -1).map((v) => v.toArray());
  });
  return { P, U, W, R: Rm + r };
}
