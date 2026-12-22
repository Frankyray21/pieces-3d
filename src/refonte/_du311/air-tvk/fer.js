// Tuyauterie de la famille : tubes filetés, raccords en fonte malléable, brides 150 lb, robinets, raccords JIC, gros boyaux.
// Tout se pose par un point et une direction. Rayons des tubes NPT selon la grosseur en seizièmes de pouce.
import { S, THREE, M, G, T, V, PI, fondre, tz, bague, conge, rr, trousC, vis, visDir, soud, bloc, arc } from '../outils.js';
import { vers, plus, hexa as hexaFin, cylY as cylFin, maleJic as jicFin, prise } from '../annexes-tvk/pieces.js';
import { brancher as brancherC, gaine } from '../../_commun/raccords.js';
export * from '../outils.js';
export { vers, plus, prise };
import { mat } from '../../../viewer/materials.js';
export { mat };

/** Vue de la machine entière : mêmes cotes, formes sans chanfrein ni filet (réglé par index.js). */
export const ETAT = { leger: false };
export const hexa = (s, y0, y1, m = 'zinc') => { if (!ETAT.leger) return hexaFin(s, y0, y1, m); const g = new THREE.CylinderGeometry(s * 0.577, s * 0.577, y1 - y0, 6).toNonIndexed(); g.computeVertexNormals(); g.translate(0, (y0 + y1) / 2, 0); return G(new THREE.Mesh(g, mat(m))); };
export const cylY = (r, y0, y1, m, seg = 18) => (ETAT.leger ? S.lathe([[0, y0], [r, y0], [r, y1], [0, y1]], m, { seg }) : cylFin(r, y0, y1, m, seg));
export const maleJic = (r, y, m = 'zinc') => (ETAT.leger ? S.lathe([[r, y], [r, y + r * 1.2], [r * 0.5, y + r * 1.95], [0, y + r * 1.95]], m, { seg: 18 }) : jicFin(r, y, m));

export const RT = { 4: 0.0069, 6: 0.0086, 8: 0.0107, 12: 0.0133, 16: 0.0167, 20: 0.0211, 24: 0.0241, 32: 0.0302, 48: 0.0445 };
export const RJ = { 4: 0.0056, 6: 0.0071, 8: 0.0095, 12: 0.0135, 16: 0.0167, 20: 0.0206, 24: 0.0238, 32: 0.0317 };
/** Fonte malléable noire et acier zingué. */
export const FM = 'gunmetal', Z = 'zinc';
export const neg = (d) => [-d[0], -d[1], -d[2]];
export const nez = (q) => { q.male = true; return q; };
export const sansAdapt = { raccordA: { adapt: false }, raccordB: { adapt: false } };
const fin = (r) => (r > 0.035 ? 36 : r > 0.018 ? 26 : 16), sg = (r) => (ETAT.leger ? Math.round(fin(r) * 0.45) + 2 : fin(r));

/** Tube fileté aux deux bouts, creux et chanfreiné. */
export function tube(a, b, r, m = 'black', { filet = r * 0.55, creux = true } = {}) {
  const L = V(a).distanceTo(V(b)), d = V(b).sub(V(a)).normalize().toArray(), ri = r * 0.87, f = Math.min(filet, L * 0.3), e = r * 0.03;
  const g = G(S.lathe([[r - e, f], [r, f + e], [r, L - f - e], [r - e, L - f]], m, { seg: sg(r) }));
  if (ETAT.leger) return vers(a, d, S.lathe([[creux ? ri : 0, 0], [r, 0], [r, L], [creux ? ri : 0, L]], m, { seg: sg(r) }));
  const file = [];
  for (const [y0, y1] of [[0, f], [L - f, L]]) { const n = Math.max(2, Math.round((y1 - y0) / 0.0034)); const p = [[creux ? ri : 0, y0]]; for (let i = 0; i < n; i++) { const y = y0 + ((y1 - y0) * i) / n, h = (y1 - y0) / n; p.push([r - e - 0.0011, y], [r - e, y + h * 0.5]); } p.push([r - e - 0.0011, y1], [creux ? ri : 0, y1]); file.push(S.lathe(p, 'steel', { seg: sg(r) })); }
  g.add(...file); if (creux) g.add(S.lathe([[ri, L], [ri, 0]], m, { seg: sg(r) }));
  return vers(a, d, g);
}
/** Bourrelet d'un raccord de fonte : face en p, sortie d. */
const bourrelet = (p, d, r, w, m) => vers(p, d, S.lathe([[r * 1.16, -w * 1.25], [r * 1.36, -w], [r * 1.4, -w * 0.85], [r * 1.4, -w * 0.12], [r * 1.37, 0], [r * 1.02, 0], [r * 0.97, -w * 0.15], [r * 0.9, -w * 0.9]], m, { seg: sg(r) }), S.lathe([[r * 0.9, -w * 0.9], [0, -w * 0.92]], 'black', { seg: 14 }));
/** Raccord de fonte malléable : centre c, ports donnés par leurs directions, entraxe A. Coude cintré, té ou croix. */
export function malleable(c, dirs, A, r, m = FM) {
  const g = G(), w = r * 0.42 + 0.006, R = r * 1.17;
  for (const d of dirs) g.add(bourrelet(plus(c, d, A), d, r, w, m));
  if (dirs.length === 2) {
    const [a, b] = dirs, q = A - w * 1.1, k = new THREE.QuadraticBezierCurve3(V(plus(c, a, q)), V(c), V(plus(c, b, q)));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(k, ETAT.leger ? 6 : 12, R, sg(r), false), mat(m)));
  } else {
    g.add(T(new THREE.Mesh(new THREE.SphereGeometry(R, sg(r), ETAT.leger ? 8 : 12), mat(m)), c));
    const fait = new Set();
    dirs.forEach((d, i) => { if (fait.has(i)) return; const j = dirs.findIndex((x, n) => n > i && V(x).dot(V(d)) < -0.99); if (j > 0) fait.add(j); g.add(S.rod(plus(c, d, A - w), j > 0 ? plus(c, dirs[j], A - w) : c, R, m, sg(r))); });
  }
  return fondre(g);
}
/** Réduction à six pans vissée dans un port (face p, sortie d) ; trou de rayon r. */
export function reduction(p, d, R, r, m = FM, h = R * 0.42) {
  return fondre(vers(p, d, cylY(R * 0.97, -R * 0.35, 0.001, m, sg(R)), hexa(R * 2.12, 0, h, m), S.lathe([[r * 1.3, h], [r * 1.3, h + 0.0004], [r, h + 0.0004]], 'steel', { seg: 18 }), S.lathe([[r, h + 0.0005], [0, h + 0.0005]], 'black', { seg: 18 })));
}
/** Bride 3 po 150 lb filetée : face d'appui en p, tuyau vers -d (d : vers l'autre bride). Portée surélevée, quatre trous. */
export function bride(p, d, { m = 'black', tour = PI / 4 } = {}) {
  if (ETAT.leger) return fondre(vers(p, d, S.lathe([[0.0445, -0.0018], [0.095, -0.0018], [0.095, -0.0212], [0.06, -0.0215], [0.055, -0.031], [0.0445, -0.031], [0.0445, -0.0018]], m, { seg: 40 })));
  const g = G(T(tz(rr(0.1905, 0.1905, 0.09524, 12), 0.0195, m, { trous: [[0, 0, 0.0452], ...trousC(4, 0.0762, 0.0095, tour)], bevel: 0.0012 }), [0, -0.0114, 0], [PI / 2, 0, 0]),
    bague(0.0635, 0.0445, -0.0022, 0, 'steel', 'y', [0, 0, 0], 40),
    S.lathe([[0.066, -0.02], [0.061, -0.0215], [0.056, -0.0295], [0.054, -0.031], [0.0445, -0.031]], m, { seg: 40 }));
  return fondre(vers(p, d, g));
}
export const percageBride = (p, d, tour = PI / 4) => [0, 1, 2, 3].map((i) => { const g = vers([0, 0, 0], d); g.updateMatrixWorld(true); const a = tour + (i * PI) / 2; return V([Math.cos(a) * 0.0762, 0, Math.sin(a) * 0.0762]).applyMatrix4(g.children[0].matrixWorld).add(V(p)).toArray(); });
/** Té, coude, droit JIC ; r : grosseur en seizièmes. */
export function droit(p, d, n, nt = n, m = Z) { const r = RJ[n], R = RT[nt], h = Math.max(R, r); return { o: fondre(vers(p, d, cylY(R, -R * 0.9, h * 0.25, m, sg(R)), hexa(h * 2.4, h * 0.2, h * 1.05, m), cylY(r * 0.88, h * 1.0, h * 1.35, m, sg(r)), maleJic(r, h * 1.3, m))), q: nez(prise(plus(p, d, h * 1.33), d)) }; }
export function coudeJic(p, d, s, n, nt = n, { m = Z, a, b } = {}) {
  const r = RJ[n], R = RT[nt], h = Math.max(R, r), A = a ?? h * 2.0, B = b ?? r * 1.9, c = plus(p, d, A), e = plus(c, s, B);
  const k = new THREE.QuadraticBezierCurve3(V(plus(p, d, h * 0.5)), V(c), V(plus(c, s, B * 0.75)));
  return { o: fondre(vers(p, d, cylY(R, -R * 0.9, h * 0.35, m, sg(R)), hexa(h * 2.3, h * 0.12, h * 0.7, m)), new THREE.Mesh(new THREE.TubeGeometry(k, ETAT.leger ? 4 : 8, h * 1.02, sg(r), false), mat(m)), T(new THREE.Mesh(new THREE.SphereGeometry(h * 1.08, ETAT.leger ? 8 : 14, ETAT.leger ? 6 : 10), mat(m)), k.getPoint(0.5).lerp(V(c), 0.25).toArray()), vers(e, s, hexa(r * 2.3, -r * 0.85, -r * 0.15, m), cylY(r * 0.88, -r * 0.2, 0.0005, m, sg(r)), maleJic(r, 0, m))), q: nez(prise(e, s)), c, e };
}
/** Té JIC : femelle tournante en p (sortie d de l'orifice), mâles au bout de la branche droite et du côté s. */
export function teJic(p, d, s, n, { m = Z, bout = 'mm' } = {}) {
  const r = RJ[n], c = plus(p, d, r * 3.1), e1 = plus(c, d, r * 1.9), e2 = plus(c, s, r * 1.9);
  return { o: fondre(vers(p, d, hexa(r * 2.6, r * 0.1, r * 1.6, m)), S.rod(plus(p, d, r * 1.4), e1, r * 1.0, m, sg(r)), S.rod(c, e2, r * 1.0, m, sg(r)), T(S.box(r * 2.05, r * 2.05, r * 2.05, m, { r: r * 0.3 }), c), vers(e1, d, maleJic(r, 0, m)), vers(e2, s, maleJic(r, 0, m))), q1: nez(prise(e1, d)), q2: nez(prise(e2, s)), c };
}
/** Bouchon femelle JIC posé sur un nez. */
export const bouchonJic = (q, n, m = Z) => fondre(vers(q.p.toArray(), q.d.toArray(), hexa(RJ[n] * 2.5, 0, RJ[n] * 1.9, m), cylY(RJ[n] * 1.05, RJ[n] * 1.85, RJ[n] * 2.15, m, 16)));
/** Robinet à bille : centre c, passage selon d, levier : côté de la tige s, direction du levier v (perpendiculaire). */
export function robinet(c, d, s, v, r, { L = r * 5, m = 'zinc', lev = 'zinc', gaine: gn = 'safety', Lv = r * 6, bouts = 'hexa' } = {}) {
  const g = G(), R = r * 1.35;
  for (const k of [-1, 1]) g.add(vers(plus(c, d, k * L * 0.5), [d[0] * k, d[1] * k, d[2] * k], hexa(r * 2.55, -L * 0.2, 0, m), S.lathe([[r, 0.0003], [0, 0.0003]], 'black', { seg: 16 })));
  g.add(vers(c, d, S.lathe([[r * 1.15, -L * 0.36], [R * 0.95, -L * 0.24], [R * 1.12, -L * 0.1], [R * 1.12, L * 0.12], [R * 0.95, L * 0.24], [r * 1.15, L * 0.36]], m, { seg: sg(r) })));
  const h = R * 1.12, p = plus(c, s, h * 0.95), t = Math.max(0.0025, r * 0.14), w = r * 0.75, y = r * 0.75;
  g.add(vers(p, s, cylY(r * 0.5, 0, y, m, 18), hexa(r * 0.72, y + t, y + t + r * 0.36, 'zinc'), cylY(r * 0.24, y, y + r * 0.7, 'zinc', 12)));
  // levier plié : talon, montée, poignée gainée
  const x = V(v).normalize(), Y = V(s).normalize(), zz = new THREE.Vector3().crossVectors(x, Y), q = new THREE.Group();
  const pl = [[-r * 0.55, y], [r * 1.1, y], [r * 1.9, y + r * 0.6], [Lv, y + r * 0.6]], ep = (a) => a.map(([a1, b1]) => [a1, b1 + t]).reverse();
  q.add(tz([...pl, ...ep(pl)], w, lev), tz(rr(Lv * 0.6, t * 2.6, t, 3, Lv * 0.7, y + r * 0.6 + t / 2), w * 1.12, gn));
  q.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, Y, zz)); q.position.copy(V(p)); g.add(G(q));
  return fondre(g);
}
/** Gros boyau d'air à embouts sertis lisses. A, B = prises (bout du tube, sens de sortie). */
export function grosBoyau(A, B, r, rt, { L1 = r * 2.1, m = 'hose', ensemble = false } = {}) {
  const g = G(), bout = (q) => vers(q.p.toArray(), q.d.toArray(), S.lathe([[rt * 0.8, -0.002], [rt, -0.002], [rt, L1 * 0.35], [r * 1.0, L1 * 0.36], [r * 1.1, L1 * 0.42], [r * 1.1, L1 * 0.6], [r * 1.06, L1 * 0.63], [r * 1.1, L1 * 0.66], [r * 1.1, L1 * 0.86], [r * 1.06, L1 * 0.89], [r * 1.1, L1 * 0.92], [r * 1.09, L1 * 1.28], [r * 1.01, L1 * 1.3], [r * 0.9, L1 * 1.1]], Z, { seg: ensemble ? 24 : 44 }));
  const e = (q) => ({ p: q.p.clone().addScaledVector(q.d, L1 * 1.1), d: q.d.clone() }), a = e(A), b = e(B);
  // boyau raide armé : courbe de flexion entre les deux embouts
  const k = a.p.distanceTo(b.p) * 0.4, c = new THREE.CubicBezierCurve3(a.p, a.p.clone().addScaledVector(a.d, k), b.p.clone().addScaledVector(b.d, k), b.p), pts = c.getSpacedPoints(18);
  g.add(gaine(pts, r, m, { radial: ensemble ? 16 : 30, pas: ensemble ? 0.8 : 0.45 }), bout(A), bout(B));
  return g;
}
/** Boulon traversant : tête en a, écrou en b (le long de l'axe), rondelles. */
export function goujon(a, b, d, m = Z) { const u = V(b).sub(V(a)), L = u.length(), n = u.normalize().toArray(); return { vis: fondre(vers(a, neg(n), hexa(d * 1.5, 0.003, d * 0.62 + 0.003, m)), S.rod(a, plus(b, n, d * 1.3), d * 0.48, m, 10)), rond: [vers(a, neg(n), bague(d * 1.05, d * 0.52, 0, 0.003, m, 'y', [0, 0, 0], 18)), vers(b, n, bague(d * 1.05, d * 0.52, 0, 0.003, m, 'y', [0, 0, 0], 18))], ecrou: fondre(vers(b, n, hexa(d * 1.5, 0.003, d * 0.86 + 0.003, m))) }; }
/** Joint plat annulaire. */
export const jointPlat = (p, d, R, r, t = 0.0016, m = 'charcoal') => fondre(vers(p, d, bague(R, r, 0, t, m, 'y', [0, 0, 0], 40)));
/** Points de passage d'un boyau court et raide : courbe de flexion régulière qui sort droit des deux embouts (k : portée). */
export function flexion(A, B, r, k = 0.4, dep = 4.2) {
  const a = A.p.clone().addScaledVector(A.d, r * dep), b = B.p.clone().addScaledVector(B.d, r * dep);
  const c = new THREE.CubicBezierCurve3(a, a.clone().addScaledVector(A.d, k), b.clone().addScaledVector(B.d, k), b);
  return c.getSpacedPoints(8).slice(1, -1).map((p) => p.toArray());
}
/** Boyau branché aux deux bouts ; en feuille, gaine plus finement découpée que l'outil commun (gros diamètre, courbe serrée). */
export function brancher(A, B, r, o = {}) {
  const g = brancherC(A, B, r, o);
  if (!ETAT.leger) for (const m of g.children) {
    const q = m.geometry?.parameters; if (!q?.path || q.radius !== r) continue;
    const e = m.geometry.userData.edgeAngle; m.geometry = new THREE.TubeGeometry(q.path, Math.round(q.path.getLength() / (r * 0.45)), r, q.radialSegments, false); m.geometry.userData.edgeAngle = e;
  }
  return g;
}
