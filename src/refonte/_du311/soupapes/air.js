// Électrovannes d'air et d'eau à bobine noyée (P226, P228 = P354, P230, P352, P360, P464) et collecteur de translation P260.
// Cotes : conduit de 3/8 po (Ø 15,8 mm) = 55 px sur P228, soit 3,5 px/mm ; raccords JIC-6 sur P226, 1,9 px/mm.
import { S, G, T, V, M, PI, THREE, rad, bloc, tz, tx, ty, rr, conge, pliage, vers, orifice, J, atelier, base, etat, C, S42, visser, marque, noye, tourne } from './base.js';
import { navette } from './blocs.js';
void THREE; void tx; void tourne;
const LAITON = 'brass', ALU = M.alu, BAS = [0, -1, 0];

/** Conduit annelé le long de points (tube à gorges, ou lisse dans la vue d'ensemble). */
function annele(pts, r) {
  const c = new THREE.CatmullRomCurve3(pts.map(V), false, 'centripetal'), L = c.getLength();
  if (etat.leger) return new THREE.Mesh(new THREE.TubeGeometry(c, 12, r * 0.95, 7, false), S.box(1, 1, 1, M.polymere).material);
  const n = Math.round(L / 0.0011), g = new THREE.TubeGeometry(c, n, r, 14, false), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), k = i % 4 < 2 ? 1 : 0.86; for (let j = 0; j <= 14; j++) { const q = i * 15 + j; v.fromBufferAttribute(p, q).sub(o).multiplyScalar(k).add(o); p.setXYZ(q, v.x, v.y, v.z); } }
  g.computeVertexNormals(); g.userData.edgeAngle = 80;
  return new THREE.Mesh(g, S.box(1, 1, 1, M.polymere).material);
}
/** Départ de câble d'une bobine, au point p, vers d : joint (3), adaptateur (2), conduit de 12 po (4), gaine thermo (7), connecteur (5), broches (6). Le conduit pend. */
function depart(A, p, d, ecl = 0.05) {
  const D = V(d).normalize(), at = (k) => V(p).addScaledVector(D, k), e = (k) => D.clone().multiplyScalar(ecl * k).toArray(), pl = [M.polymere];
  A('3', vers(S.lathe([[0.0095, 0], [0.0172, 0], [0.0178, 0.0008], [0.0178, 0.0042], [0.0172, 0.005], [0.0095, 0.005]], M.joint, { seg: 28 }), p, d), e(1));
  const cr = etat.leger ? [] : Array.from({ length: 6 }, (_, k) => { const a = (k * PI) / 3; return T(S.box(0.0035, 0.0145, 0.0035, pl[0], { r: 0.0006 }), [Math.cos(a) * 0.0138, 0.0135, Math.sin(a) * 0.0138], [0, -a, 0]); });
  A('2', vers(G(S.cyl(0.0163, 0.0022, pl[0], { seg: 26, pos: [0, 0.0061, 0] }), S.cyl(0.0128, 0.0145, pl[0], { seg: 22, pos: [0, 0.0135, 0] }), cr, S.lathe([[0, 0.02], [0.0145, 0.02], [0.0158, 0.0218], [0.0158, 0.0385], [0.0152, 0.0395], [0.0085, 0.0395]], pl[0], { seg: 28 }), [-1, 1].map((s) => bloc(-0.0055, 0.0055, 0.0235, 0.0365, s * 0.0158 - 0.0008, s * 0.0158 + 0.0008, pl[0], 0.0004))), p, d), e(2));
  // conduit : part dans l'axe, puis retombe à la verticale
  const L = 0.255, pts = [], n = 10; let q = at(0.036), w = D.clone();
  for (let i = 0; i <= n; i++) { pts.push(q.clone()); w = w.clone().lerp(new THREE.Vector3(0, -1, 0), i < 2 ? 0 : 0.28).normalize(); q = q.clone().addScaledVector(w, L / n); }
  A('4', annele(pts, 0.0079), e(3));
  const f = pts[n], fd = f.clone().sub(pts[n - 1]).normalize(), fe = (k) => fd.clone().multiplyScalar(ecl * k).toArray();
  A('7', vers(S.lathe([[0, -0.014], [0.0086, -0.014], [0.0088, 0.03], [0.007, 0.042], [0.0066, 0.05], [0, 0.05]], 'rubber', { seg: 20 }), f.toArray(), fd.toArray()), fe(4.2));
  A('5', vers(G(S.cyl(0.0078, 0.004, M.polymere, { seg: 18, pos: [0, 0.0475, 0] }), S.box(0.0125, 0.022, 0.012, M.polymere, { r: 0.0012, pos: [0, 0.0605, 0] }), S.box(0.0175, 0.02, 0.0145, M.polymere, { r: 0.0015, pos: [0, 0.081, 0] }), S.box(0.006, 0.02, 0.003, M.polymere, { r: 0.0006, pos: [0, 0.082, 0.0085] }), S.box(0.0128, 0.0006, 0.0098, 'black', { pos: [0, 0.0912, 0] })), f.toArray(), fd.toArray()), fe(5.4));
  A.n('6', [-1, 1].map((s) => vers(G(S.cyl(0.0012, 0.018, LAITON, { seg: 10, pos: [s * 0.003, 0.0835, 0] })), f.toArray(), fd.toArray())), fe(7));
}
/** Boîtier de bobine en écusson (axe Z), dos à z0, centré en c, départ de câble vers l'angle a (depuis +X). Rend l'objet et le bout du moyeu. */
function ecusson(c, z0, a) {
  const pr = conge([[-0.0245, 0.0215], [0.0245, 0.0215], [0.0225, 0.001, 0.02], [0.0135, -0.0225, 0.006], [-0.0135, -0.0225, 0.006], [-0.0225, 0.001, 0.02]].map((p) => [p[0], p[1], p[2] ?? 0.003]), 0, 6), o = tz(pr.reverse(), 0.033, M.bobine, { z: 0.0175, bevel: etat.leger ? 0 : 0.001 });
  const g = G(o, S.cyl(0.0152, 0.028, M.bobine, { seg: 26, pos: [0, -0.033, 0.0175] }), S.cyl(0.0078, 0.005, 'zinc', { axis: 'z', seg: 22, pos: [0, 0.002, 0.0372] }), bloc(-0.0085, 0.0085, -0.001, 0.005, 0.035, 0.0394, 'zinc', 0.0008), etat.leger ? null : marque('24 VDC', 0.0055, [0, -0.0145, 0.0357], null, '#c9ccca'));
  const m = new THREE.Matrix4().makeRotationZ(a + PI / 2).setPosition(c[0], c[1], z0); g.applyMatrix4(m);
  return { o: G(g), p: [c[0] + Math.cos(a) * 0.047, c[1] + Math.sin(a) * 0.047, z0 + 0.0175], d: [Math.cos(a), Math.sin(a), 0] };
}
/** Vanne 3 voies 1/4 NPT (CP18015) : fût vertical, deux bossages de fixation en haut, E et P à droite, A à gauche ; bobine vers +Z. */
export const V3 = { E: [[0.033, -0.026, 0], [1, 0, 0]], P: [[0.033, -0.061, 0], [1, 0, 0]], A: [[-0.035, -0.05, 0], [-1, 0, 0]], bas: [[0, -0.0795, 0], BAS], vis: [[-0.013, 0, 0], [0.013, 0, 0]], cz: 0.0305 };
const pose228 = (mat4) => mat4 ?? base([0, 0, -1], [0, 1, 0], [1, 0, 0]);
function vanne3(api, opts, mat4) {
  const A = atelier(api, opts, mat4), Q = V3, o = [], b = (q, r, r2) => { const L = Math.abs(q[0][0]); o.push(vers(S.lathe([[0, -L], [r, -L], [r, -0.011], [r2, -0.0095], [r2, -0.0006], [r2 - 0.0006, 0], [0, 0]], ALU, { seg: 24 }), q[0], q[1]), vers(orifice(J[4] * 1.15), q[0], q[1])); };
  o.push(S.lathe([[0, -0.079], [0.0172, -0.079], [0.0178, -0.078], [0.0178, -0.0685], [0.0165, -0.067], [0.0165, -0.036], [0.0135, -0.031], [0.0135, -0.018], [0, -0.018]], ALU, { seg: 30 }));
  o.push(bloc(-0.0205, 0.0205, -0.0685, -0.0785, -0.0205, 0.0205, ALU, 0.004));
  o.push(bloc(-0.0135, 0.0135, -0.037, -0.0095, -0.024, 0.0235, ALU, 0.004));
  for (const [x] of Q.vis) o.push(S.lathe([[0, -0.03], [0.0068, -0.03], [0.0068, -0.0006], [0.0062, 0], [0.0034, 0], [0.0032, -0.002], [0, -0.002]], ALU, { seg: 20, pos: [x, 0, 0] }));
  b(Q.E, 0.0125, 0.0112); b(Q.P, 0.0125, 0.0112); b(Q.A, 0.0125, 0.0112);
  o.push(S.nut(0.0245, 0.0062, LAITON, { axis: 'z', pos: [0, -0.0235, 0.0266] }), S.lathe([[0, 0], [0.0128, 0], [0.0128, 0.0025], [0.0118, 0.003], [0, 0.003]], 'zinc', { seg: 24, pos: [0, -0.0795, 0] }));
  if (!etat.leger) { o.push(bloc(-0.0085, 0.0085, -0.0828, -0.0825, -0.0011, 0.0011, 'black', 0), S.cyl(0.0032, 0.0012, 'zinc', { axis: 'z', pos: [0.0095, -0.014, 0.0238] })); for (const [k, x, y] of [['E', 0.022, -0.026], ['P', 0.022, -0.061], ['A', -0.024, -0.05]]) o.push(marque(k, 0.006, [x, y, 0.0128])); }
  const c = ecusson([-0.012, -0.027], Q.cz, rad(-62));
  A('1', [o, c.o]); depart(A, c.p, c.d);
  for (const k of ['E', 'P', 'A']) A.q(k, { p: Q[k][0], d: Q[k][1] });
  return A.vue([1, 0.5, 0.8]);
}
/** P228 (= P354 des roues) et P230. Origine : plan des deux bossages de fixation (haut), à l'aplomb du fût ; bobine vers +X, conduit pendant. */
export const P228 = (api, o = {}) => vanne3(api, o, pose228());
export const P230 = P228;

/** P226 : les deux électrovannes sous la traverse du portique. Origine : plan de pose, entre les deux vannes ; vannes alignées selon Z, bobines vers +X. */
export function P226(api, o = {}) {
  const A = atelier(api, o, pose228()), dx = 0.079, inv = pose228().clone().invert(), cd = [], sil = [], vv = [];
  A.sub('3', 'P228', new THREE.Matrix4().makeTranslation(0, 0, dx), [-0.07, 0, 0]); A.sub('4', 'P230', new THREE.Matrix4().makeTranslation(0, 0, -dx), [0.07, 0, 0]); void inv;
  const at = (q, s) => [[q[0][0] + s * dx, q[0][1], q[0][2]], q[1]], ecl = [];
  for (const [s, nom] of [[-1, 'v1'], [1, 'v2']]) {
    const [pe, de] = at(V3.E, s), [pp, dp] = at(V3.P, s), [pa, da] = at(V3.A, s), a = C(4, 6, pp, dp, BAS), b = C(4, 6, pa, da, BAS);
    sil.push(vers(S.lathe([[0, 0], [0.0065, 0], [0.0065, 0.005], [0.0095, 0.005], [0.0095, 0.008], [0.0108, 0.009], [0.0108, 0.037], [0.0098, 0.0385], [0, 0.0385]], LAITON, { seg: 24 }), pe, de));
    cd.push(a.o, b.o); ecl.push([s * 0.07 + 0.05, 0, 0], [s * 0.07 - 0.05, 0, 0]); A.q(`${nom}_P`, a.q); if (s < 0) A.q(`${nom}_A`, b.q);
    else {
      // Sélecteur (2) pendu au coude A par le raccord tournant (6) ; coudes sur ses deux autres orifices.
      const r = 0.0071 * 1.3, q = b.q.p, c0 = [q.x, q.y + r - 0.0232, q.z], f = S42(4, 6, c0, [0, 1, 0]);
      A('6', f.o, [0.02, -0.05, 0]);
      const n = navette([c0[0], c0[1] - 0.0157 - 0.0105, c0[2] + 0.0125], [0, 0, 1], [0, 1, 0]); A('2', n.o, [0.02, -0.09, 0]);
      const u = C(4, 6, n.dos.p, n.dos.d, [1, 0, 0]), w = C(4, 6, V3.bas[0].map((v, i) => v + (i ? 0 : dx)), BAS, [0, 0, -1]); cd.push(u.o); ecl.push([0.02, -0.09, -0.06]);
      const x = C(4, 6, n.c.map((v, i) => v + (i === 2 ? 0.0125 : 0)), [0, 0, 1], [1, 0, 0]); cd.push(x.o); ecl.push([0.02, -0.09, 0.06]); void w;
      A.q('navette_1', u.q); A.q('navette_2', x.q);
    }
    for (const p of V3.vis) vv.push(visser(0.00635, 0.0159, [p[0] + s * dx, 0.0065, 0], [0, 1, 0]));
  }
  A.n('5', cd, (i) => ecl[i]); A.n('1', sil, (i) => [(i ? 0.07 : -0.07) + 0.06, 0, 0]);
  A.n('7', vv.map((v) => v.v), [0, 0.07, 0]); A.n('8', vv.map((v) => v.w), [0, 0.05, 0]);
  return A.vue([1, 0.5, 0.7]);
}
/** P352 (roues) : cornière sous le longeron et son électrovanne. Origine : milieu du dos de l'aile verticale (face −X), dessous de l'aile horizontale. */
export function P352(api, o = {}) {
  const A = atelier(api, o, pose228()), e = 0.0048, W = 0.2, zv = 0.036, xv = 0.01, R = M.rouge;
  const cor = T(tz(pliage([[0, -0.0585], [0, e / 2], [0.0635, e / 2]], e, 0.006), 2 * W, R), [e / 2, 0, 0], [0, -PI / 2, 0]);
  A('1', [cor, etat.leger ? null : [-0.123, -0.097, 0.137, 0.163].map((x) => S.cyl(0.0036, 0.0003, 'black', { pos: [x, e + 0.0001, zv] }))]);
  A.sub('2', 'P354', new THREE.Matrix4().makeTranslation(zv, 0, -xv), [0, -0.08, 0]);
  const at = (q) => [q[0][0] + xv, q[0][1], q[0][2] + zv], a = C(4, 6, at(V3.A), V3.A[1], BAS), p = C(4, 6, at(V3.P), V3.P[1], BAS);
  A.n('3', [a.o, p.o], (i) => [i ? 0.06 : -0.06, -0.08, 0]); A.q('A', a.q); A.q('P', p.q); A.q('E', { p: at(V3.E), d: V3.E[1] });
  const v = [...V3.vis.map((q) => visser(0.00635, 0.0159, [q[0] + xv, e, zv], [0, 1, 0])), visser(0.00635, 0.0159, [-0.12, -0.03, e], [0, 0, 1]), visser(0.00635, 0.0159, [0.091, -0.03, e], [0, 0, 1])];
  A.n('4', v.map((x) => x.v), (i) => (i < 2 ? [0, 0.07, 0] : [0, 0, 0.08])); A.n('5', v.map((x) => x.w), (i) => (i < 2 ? [0, 0.05, 0] : [0, 0, 0.06]));
  return A.vue([1, 0.5, 0.6]);
}
/** P360 (roues) : distributeur d'air 4 voies. Origine : centre de la face arrière (−X), orifices CYLA et CYLB vers +Z, bobine et conduit vers +X. */
export function P360(api, o = {}) {
  const A = atelier(api, o), h = 0.032, z = 0.0175, cyl = [[[0.0135, 0.0085, z + 0.0012], 'CYLA'], [[0.0135, -0.0145, z + 0.0012], 'CYLB']], g = [];
  g.push(bloc(0, 0.0285, -h, h, -z, z, ALU, 0.002), bloc(0.0285, 0.034, -h, h, -z, z, ALU, 0.0012), tz(rr(0.0225, 0.041, 0.003, 3, 0.0122, -0.004), 0.0014, ALU, { z: z + 0.0005 }), S.cyl(0.0105, 0.006, ALU, { seg: 26, pos: [0.0115, h + 0.003, 0] }));
  for (const [p, n] of cyl) { g.push(vers(orifice(J[4] * 1.15), p, [0, 0, 1]), vers(S.torus(0.0108, 0.0007, ALU, { axis: 'y' }), p, [0, 0, 1])); g.push(marque(n, 0.0032, [0.0035, p[1], z + 0.0014], [0, 0, -PI / 2])); }
  const P1 = [[0.0115, h + 0.006, 0], [0, 1, 0]], E1 = [[0.0135, -0.004, -z], [0, 0, -1]];
  g.push(vers(orifice(J[4] * 1.15), ...P1), vers(orifice(J[4] * 1.15), ...E1));
  for (const y of [0.0245, -0.0035]) for (const s of [-1, 1]) g.push(T(S.cyl(0.003, 0.0025, 'zinc', { axis: 'x' }), [0.0348, y, s * 0.012]));
  g.push(bloc(0.0357, 0.085, -0.0035, 0.0265, -0.0155, 0.0155, M.bobine, 0.0025), bloc(0.0347, 0.0665, -0.0225, -0.0042, -0.0155, 0.0155, M.bobine, 0.002), S.cyl(0.0077, 0.0045, 'zinc', { pos: [0.0515, 0.0287, 0] }), S.cyl(0.003, 0.0015, 'zinc', { pos: [0.0425, 0.0268, 0.009] }), T(S.cyl(0.0024, 0.0015, 'zinc', { axis: 'x' }), [0.067, -0.0165, 0.006]));
  A('1', g); depart(A, [0.085, 0.0115, 0], [1, 0, 0]);
  for (const [p, n] of cyl) A.q(n, { p, d: [0, 0, 1] }); A.q('P', { p: P1[0], d: P1[1] }); A.q('E', { p: E1[0], d: E1[1] });
  return A.vue([0.7, 0.5, 1]);
}
/** P464 (roues) : électrovanne d'eau à membrane, 3/4 po. Origine : centre du passage ; tuyauterie selon Z (entrée −Z, sortie +Z), membrane vers +X, bobine en haut. */
export function P464(api, o = {}) {
  const A = atelier(api, o), B = 'brass', g = [], Lz = 0.041;
  g.push(S.cyl(0.0215, 2 * Lz - 0.016, B, { axis: 'z', seg: 32 }), [-1, 1].map((s) => [S.nut(0.0405, 0.0145, B, { axis: 'z', pos: [0, 0, s * (Lz - 0.0072)] }), vers(S.lathe([[0.0165, -0.002], [0.0165, 0.0009], [0.0134, 0.0009], [0.0128, -0.012], [0, -0.012]], B, { seg: 28 }), [0, 0, s * Lz], [0, 0, s]), S.cyl(0.0128, 0.0004, 'black', { axis: 'z', seg: 24, pos: [0, 0, s * (Lz - 0.002)] })]));
  g.push(S.lathe([[0, 0.002], [0.027, 0.002], [0.036, 0.012], [0.0375, 0.0215], [0, 0.0215]], B, { axis: 'x', seg: 36 }), S.cyl(0.0445, 0.0098, B, { axis: 'x', seg: 44, pos: [0.0264, 0, 0] }), S.cyl(0.0445, 0.0098, B, { axis: 'x', seg: 44, pos: [0.0368, 0, 0] }), S.cyl(0.0442, 0.0012, M.joint, { axis: 'x', seg: 44, pos: [0.0316, 0, 0] }), S.lathe([[0, 0.0415], [0.033, 0.0415], [0.029, 0.049], [0.0145, 0.052], [0.0145, 0.0575], [0, 0.0578]], B, { axis: 'x', seg: 36 }));
  for (let k = 0; k < 6; k++) { const a = (k * PI) / 3 + PI / 6; g.push(vers(S.bolt(0.0062, 0, 'zinc'), [0.0417, Math.cos(a) * 0.0375, Math.sin(a) * 0.0375], [1, 0, 0])); }
  g.push(S.lathe([[0, 0.02], [0.0125, 0.02], [0.0125, 0.052], [0.0165, 0.053], [0.0165, 0.0545], [0, 0.0545]], B, { seg: 26, pos: [0.014, 0, 0] }), T(S.cyl(0.0135, 0.034, B, { axis: 'x', seg: 24 }), [0.0215, 0.0365, 0]), S.nut(0.029, 0.006, 'zinc', { pos: [0.014, 0.0572, 0] }), S.cyl(0.0068, 0.012, B, { axis: 'x', seg: 18, pos: [-0.026, 0, 0] }));
  const c = ecusson([0, 0], 0, 0), m = new THREE.Matrix4().makeBasis(V([1, 0, 0]), V([0, 0, -1]), V([0, 1, 0])).setPosition(0.014, 0.0605, 0), k = G(c.o); k.applyMatrix4(m);
  A('1', [g, G(k)]); depart(A, V(c.p).applyMatrix4(m).toArray(), [1, 0, 0]);
  A.q('entree', { p: [0, 0, -Lz], d: [0, 0, -1] }); A.q('sortie', { p: [0, 0, Lz], d: [0, 0, 1] });
  return A.vue([0.8, 0.5, 1]);
}

/** P260 (roues) : collecteur de translation à cartouches, 13 × 7,7 × 7,7 po (0,62 po cotés = 18,6 px). Origine : centre du bloc, dans le sens de la feuille : cartouches de réglage en haut, soupapes en façade (+Z), quatre brides dessous. */
export function P260(api, o = {}) {
  const A = atelier(api, o), k = 1 / 1654, X = 0.165, Y = 0.0977, Zz = 0.0979;
  // Repères des cinq vues de la feuille, en pixels de relevé.
  const F = (x, y) => ({ p: [(x - 865) * k, (748.5 - y) * k, Zz], d: [0, 0, 1] }), H = (x, y) => ({ p: [(x - 865) * k, Y, (y - 219) * k], d: [0, 1, 0] }), L = (x, y) => ({ p: [-X, (748.5 - y) * k, (x - 190) * k], d: [-1, 0, 0] }), Rr = (x, y) => ({ p: [X, (748.5 - y) * k, (1530 - x) * k], d: [1, 0, 0] }), Bb = (x, y) => ({ p: [(x - 865) * k, -Y, (1250 - y) * k], d: [0, -1, 0] });
  const met = (f, q) => vers(f, q.p, q.d);
  const brides = { '1A': Bb(807, 1194), '1B': Bb(924, 1194), A: Bb(807, 1341), B: Bb(924, 1341) }, pr = { DRAIN: H(657, 272), PILOTE: H(657, 355), P1: Bb(865, 1119), P2: H(1071, 324), P3: Rr(1561, 656), '2A': Bb(688, 1149), '2B': Bb(1042, 1149) };
  const g = [bloc(-X, X, -Y, Y, -Zz, Zz, ALU, 0.0018)];
  for (const [n, q] of Object.entries(brides)) {
    g.push(met(S.lathe([[0.0185, 0.0002], [0.0185, 0.0006], [0.012, 0.0006], [0.012, 0.0001]], 'steel', { seg: 28 }), q), met(S.cyl(0.0122, 0.0008, 'black', { seg: 26 }), q)); A.q(n, { ...q, bride: '1 po code 62' });
    if (!etat.leger) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.push(S.cyl(0.0058, 0.0008, 'black', { seg: 18, pos: [q.p[0] + a * 0.0133, -Y, q.p[2] + b * 0.0275] }));
  }
  for (const [n, q] of Object.entries(pr)) { g.push(met(orifice(J[8]), q)); A.q(n, q); }
  if (!etat.leger) { const m = (t, q, dx, dz) => g.push(q.d[1] > 0 ? marque(t, 0.0055, [q.p[0] + dx, Y + 0.0005, q.p[2] + dz], [-PI / 2, 0, 0]) : marque(t, 0.0075, [q.p[0] + dx, -Y - 0.0005, q.p[2] + dz], [PI / 2, 0, 0])); for (const [n, dx, dz] of [['1A', 0, 0.045], ['1B', 0, 0.045], ['A', -0.038, 0.02], ['B', 0.038, 0.02]]) m(n, brides[n], dx, dz); for (const n of ['2A', '2B', 'P1']) m(n, pr[n], 0.018, 0.012); m('DRAIN', pr.DRAIN, 0.026, -0.004); m('PILOT', pr.PILOTE, 0.026, 0.004); m('P2', pr.P2, 0, 0.02); }
  A('1', g);
  const hexa = (s, h) => (h0 = 0) => G(S.cyl(s * 0.6, 0.0022, 'zinc', { seg: 28, pos: [0, h0 + 0.0011, 0] }), S.nut(s, h, 'zinc', { pos: [0, h0 + 0.0022 + h / 2, 0] }), S.lathe([[0, h0 + h + 0.002], [s * 0.42, h0 + h + 0.002], [s * 0.36, h0 + h + 0.0035], [0, h0 + h + 0.0035]], 'zinc', { seg: 22 }));
  const regl = (s, h1, h2) => G(S.cyl(s * 0.6, 0.002, 'zinc', { seg: 24, pos: [0, 0.001, 0] }), S.nut(s, h1, 'zinc', { pos: [0, 0.002 + h1 / 2, 0] }), S.cyl(s * 0.37, h2, 'zinc', { seg: 20, pos: [0, 0.002 + h1 + h2 / 2, 0] }), S.nut(0.0143, 0.006, 'zinc', { pos: [0, 0.005 + h1 + h2, 0] }), S.cyl(0.004, 0.014, 'steel', { seg: 12, pos: [0, 0.014 + h1 + h2, 0] }));
  const n = (r, l, f, e) => A.n(r, l.map((q) => met(f(), q)), (i) => l[i].d.map((v) => v * e));
  n('2', [L(149, 785), Rr(1570, 785)], () => hexa(0.0318, 0.0135)(), 0.09); n('6', [F(807, 804), F(924, 804)], () => hexa(0.0318, 0.0165)(), 0.09); n('9', [Rr(1621, 637)], () => hexa(0.0222, 0.0015)(), 0.07);
  n('4', [H(713, 165), H(1023, 247)], () => regl(0.0191, 0.019, 0.016), 0.09); n('5', [H(865, 281)], () => regl(0.0222, 0.021, 0.02), 0.09); n('13', [F(707, 753), F(1023, 749)], () => regl(0.0222, 0.011, 0.008), 0.09);
  n('7', [F(865, 729)], () => hexa(0.0191, 0.0125)(), 0.07); n('8', [F(1071, 655)], () => hexa(0.0222, 0.007)(), 0.07);
  A('3', met(G(S.nut(0.0254, 0.013, 'zinc', { pos: [0, 0.0065, 0] }), S.cyl(0.0182, 0.049, M.bobine, { seg: 30, pos: [0, 0.0395, 0] }), S.nut(0.0285, 0.0185, M.polymere, { pos: [0, 0.0735, 0] }), S.cyl(0.0118, 0.02, M.polymere, { seg: 8, pos: [0, 0.074, 0] }), bloc(-0.008, 0.008, 0.018, 0.05, -0.034, -0.016, M.bobine, 0.0018), bloc(-0.0055, 0.0055, 0.03, 0.044, -0.0365, -0.033, M.bobine, 0.001)), F(657, 636)), [0, 0, 0.13]);
  const bo = (r) => () => noye(r, [0, 0, 0], [0, 1, 0]);
  n('10', [H(1033, 127), H(1023, 175), L(157, 637), L(214, 740)], bo(0.0095), 0.05);
  n('11', [F(707, 652), F(865, 655), F(655, 695), F(1075, 695), F(865, 770), L(57, 695), L(243, 616), L(288, 695), Rr(1393, 656), Rr(1459, 616), Rr(1664, 695), H(655, 317), Bb(655, 1288), Bb(1075, 1288)], bo(0.0072), 0.05);
  n('12', [F(620, 616), F(807, 616), F(1109, 616), H(707, 348), H(775, 324), H(807, 350), H(871, 356), H(893, 324), Bb(620, 1335), Bb(1109, 1335)], bo(0.0056), 0.05);
  return A.vue([0.7, 0.6, 1]);
}
void ty;
