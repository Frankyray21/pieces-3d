// Blocs de soupapes : sélecteurs, électrovannes 3 voies, réductrice, équilibrage double, décharge. Repère local d'un bloc : dos en z = 0, face avant vers +Z,
// X la largeur, Y vers le haut. Échelle tirée des raccords (hexagone 11/16 du droit SAE-6, écart de moins de 5 % entre feuilles).
import { S, G, T, V, M, PI, bloc, tz, tx, conge, rr, orifice, vers, J, atelier, base, DROIT, etat, D, C, CT, TT, R, S42, LT, mamelon, visser, noye, marque, versAxe, soud } from './base.js';
void versAxe;
const ALU = M.alu, B = 0.00635, BAS = [0, -1, 0], HAUT = [0, 1, 0];
const loge = (a, p, d) => vers(orifice(J[a]), p, d);
const add = (p, q) => p.map((v, i) => v + q[i]);

/** Prise DIN carrée ouverte (la fiche n'est pas à la liste) : cadre et trois lames, vers d. */
const socle = (p, d, a = 0.026) => { const g = [tz(rr(a, a, 0.004, 3), 0.018, M.bobine, { z: 0.009, trous: [rr(a - 0.007, a - 0.007, 0.002, 3)] }), bloc(-a / 2 + 0.002, a / 2 - 0.002, -a / 2 + 0.002, a / 2 - 0.002, 0, 0.006, M.bobine)]; if (!etat.leger) for (const [x, y] of [[-0.005, 0.003], [0.005, 0.003], [0, -0.005]]) g.push(bloc(x - 0.0025, x + 0.0025, y - 0.0005, y + 0.0005, 0.006, 0.014, 'zinc', 0)); const o = G(g); o.lookAt(V(d)); return T(G(o), p); };
/** Corps d'aluminium à deux entailles ou trous de vis. */
const corps = (w, h, e, r = 0.0012) => bloc(-w / 2, w / 2, -h / 2, h / 2, 0, e, ALU, r);

/** Électrovanne 3 voies 2 positions (CP001057) : bloc 57 × 76 × 32, bobine carrée dessus. s : côté du port 3 (−1 : à gauche). Ports 1 dessous, 2 et 3 sur les flancs. */
export function ev3(s = 1, cote = [0, 0, 1], haut3 = true) {
  const w = 0.057, h = 0.076, e = 0.032, o = [corps(w, h, e)], y = h / 2, z = e / 2;
  o.push(S.nut(0.022, 0.004, 'zinc', { pos: [0, y + 0.002, z] }), bloc(-0.019, 0.019, y + 0.004, y + 0.038, z - 0.019, z + 0.019, M.bobine, 0.0035), S.cyl(0.0125, 0.002, 'zinc', { pos: [0, y + 0.0385, z] }), S.nut(0.0205, 0.0075, 'zinc', { pos: [0, y + 0.0425, z] }), socle([cote[0] * 0.019, y + 0.019, z + cote[2] * 0.019], cote));
  const pt = { 1: { p: [0, -y, z], d: BAS }, 2: { p: [-s * w / 2, 0.012, z], d: [-s, 0, 0] }, 3: { p: [s * w / 2, 0.012, z], d: [s, 0, 0] } };
  for (const q of Object.values(pt)) o.push(loge(6, q.p, q.d));
  o.push(marque('1', 0.01, [0, -y + 0.009, e + 0.0004]), marque('2', 0.01, [-s * 0.021, haut3 ? 0.024 : 0.012, e + 0.0004]), marque('3', 0.01, [s * 0.021, haut3 ? 0.012 : 0.024, e + 0.0004]));
  return { o: G(o), pt, e, vis: [[-s * 0.0215, haut3 ? -0.024 : 0.03, e], [s * 0.0215, haut3 ? 0.03 : -0.024, e]] };
}
/** Sélecteur (CP17148) : bobine ronde à fiche coudée sur un bloc 50 × 62 × 44, vis dans deux entailles basses. Ports 1 dessous, 2 et 3 sur les flancs. */
export function selecteur() {
  const w = 0.05, h = 0.062, e = 0.044, o = [], y = h / 2, z = e / 2, f = (x) => x * (w / 2);
  o.push(tz([[-w / 2, -y], [w / 2, -y], [w / 2, -0.026], [w / 2 - 0.0125, -0.026], [w / 2 - 0.0125, -0.0185], [w / 2, -0.0185], [w / 2, y], [-w / 2, y], [-w / 2, -0.0185], [-w / 2 + 0.0125, -0.0185], [-w / 2 + 0.0125, -0.026], [-w / 2, -0.026]], etat.leger ? e : e - 0.0016, ALU, { z, bevel: etat.leger ? 0 : 0.0008 }));
  o.push(S.lathe([[0, 0], [0.0165, 0], [0.0165, 0.006], [0.0225, 0.0062], [0.0225, 0.05], [0.0165, 0.053], [0.0165, 0.068], [0.0152, 0.07], [0.006, 0.07], [0.006, 0.0675], [0, 0.0675]], M.bobine, { seg: 30, pos: [0, y, z] }), S.nut(0.0065, 0.0012, 'zinc', { pos: [0, y + 0.0682, z] }));
  o.push(bloc(0.014, 0.03, y + 0.012, y + 0.044, z - 0.015, z + 0.015, M.bobine, 0.002), bloc(0.03, 0.058, y + 0.014, y + 0.043, z - 0.0145, z + 0.0145, M.polymere, 0.003), S.lathe([[0, 0], [0.0095, 0], [0.0095, -0.016], [0.0082, -0.018], [0.0082, -0.026], [0.004, -0.026], [0.004, -0.02], [0, -0.02]], M.polymere, { seg: 20, pos: [0.045, y + 0.015, z] }), S.cyl(0.0024, 0.0025, 'zinc', { axis: 'x', pos: [0.0585, y + 0.034, z] }));
  const pt = { 1: { p: [0, -y, z], d: BAS }, 2: { p: [f(-1), 0.006, z], d: [-1, 0, 0] }, 3: { p: [f(1), 0.006, z], d: [1, 0, 0] } };
  for (const q of Object.values(pt)) o.push(loge(6, q.p, q.d));
  return { o: G(o), pt, e, vis: [[-0.0185, -0.0223, e], [0.0185, -0.0223, e]] };
}
/** Électrovanne de verrouillage (CP001055) : grosse bobine carrée, bloc 50 × 58 × 44. Ports 1 dessous, 2 sur le flanc s. */
export function verrou(s = -1) {
  const w = 0.05, h = 0.058, e = 0.044, o = [corps(w, h, e)], y = h / 2, z = e / 2;
  o.push(S.nut(0.026, 0.005, 'zinc', { pos: [0, y + 0.0025, z] }), bloc(-0.0245, 0.0245, y + 0.005, y + 0.055, z - 0.0245, z + 0.0245, M.bobine, 0.003), S.cyl(0.013, 0.002, 'zinc', { pos: [0, y + 0.056, z] }), S.nut(0.02, 0.008, 'zinc', { pos: [0, y + 0.0605, z] }), T(bloc(-0.012, 0.012, -0.015, 0.015, 0, 0.016, M.bobine, 0.002), [-s * 0.0245, y + 0.024, z], [0, -s * PI / 2, 0]));
  const pt = { 1: { p: [0, -y, z], d: BAS }, 2: { p: [s * w / 2, 0.004, z], d: [s, 0, 0] } };
  for (const q of Object.values(pt)) o.push(loge(6, q.p, q.d));
  return { o: G(o), pt, e, vis: [[-s * 0.0175, -0.014, e], [s * 0.0175, 0.02, e]] };
}
/** Sélecteur de circuit à cartouche (CP001374) : bloc 60 × 80 × 38, gros six-pans dessus. Ports 1 et 3 sur les flancs, 2 dessous. */
export function selecteurHP() {
  const w = 0.056, h = 0.08, e = 0.036, y = h / 2, z = e / 2, o = [corps(w, h, e), S.cyl(0.0142, 0.0022, 'zinc', { pos: [0, y + 0.0011, z] }), S.nut(0.0238, 0.0115, 'zinc', { pos: [0, y + 0.008, z] }), S.lathe([[0.0118, y + 0.0135], [0.0105, y + 0.015], [0, y + 0.015]], 'zinc', { seg: 24, pos: [0, 0, z] })];
  const pt = { 1: { p: [-w / 2, 0.0, z], d: [-1, 0, 0] }, 3: { p: [w / 2, 0.012, z], d: [1, 0, 0] }, 2: { p: [0, -y, z], d: BAS } };
  for (const q of Object.values(pt)) o.push(loge(6, q.p, q.d));
  return { o: G(o), pt, e, vis: [[0.0205, 0.03, e], [0.0205, -0.029, e]] };
}
/** Soupape de décharge haute pression (CP001054) : bloc 55 × 58 × 55 et grand fût de réglage vers le bas. Ports 8 dessus et sur le flanc +X. */
export function decharge() {
  const w = 0.055, h = 0.058, e = 0.055, y = h / 2, z = e / 2;
  const o = [corps(w, h, e), S.lathe([[0, -y], [0.0165, -y], [0.0165, -y - 0.01], [0.0215, -y - 0.012], [0.0232, -y - 0.017], [0.0232, -y - 0.196], [0.0205, -y - 0.201], [0.0175, -y - 0.202], [0, -y - 0.202]], 'zinc', { seg: 34, pos: [0, 0, z] }), S.nut(0.026, 0.008, 'zinc', { pos: [0, -y - 0.205, z] }), S.lathe([[0, -y - 0.209], [0.0064, -y - 0.209], [0.0058, -y - 0.236], [0.0044, -y - 0.238], [0, -y - 0.238]], 'steel', { seg: 18, pos: [0, 0, z] })];
  if (!etat.leger) o.push(bloc(w / 2 - 0.0006, w / 2 + 0.0002, 0.0205, 0.0225, 0, e, 'darkSteel', 0));
  const pt = { haut: { p: [0, y, z], d: HAUT }, flanc: { p: [w / 2, 0.0, z], d: [1, 0, 0] } };
  for (const q of Object.values(pt)) o.push(loge(8, q.p, q.d));
  return { o: G(o), pt, e, vis: [[-0.02, 0.0215, e], [0.02, -0.0215, e]] };
}
/** Petit sélecteur de circuit (CP17024, 1/4 NPT) : corps de 26 mm, deux bouts à six pans le long de n, sortie commune au point p vers s. */
export function navette(p, s, n, trou = true) {
  const S0 = V(s), N = V(n), a = 0.0125, c = V(p).addScaledVector(S0, -a), W = S0.clone().cross(N);
  const m = base(W.toArray(), N.toArray(), S0.toArray()), g = G(S.box(0.0245, 0.032, 2 * a, 'zinc', { r: 0.0012 }), [-1, 1].map((k) => S.nut(0.0205, 0.0105, 'zinc', { pos: [0, k * 0.021, 0] })), trou ? T(orifice(J[4]), [0, 0, a], [PI / 2, 0, 0]) : null);
  g.applyMatrix4(m); g.position.add(c);
  return { o: G(g), c: c.toArray(), bouts: [-1, 1].map((k) => ({ p: c.clone().addScaledVector(N, k * 0.0262).toArray(), d: N.clone().multiplyScalar(k).toArray() })), dos: { p: c.clone().addScaledVector(S0, -a).toArray(), d: S0.clone().negate().toArray() } };
}
/** Pose un bloc (ports, vis) par une matrice : tout revient dans le repère du parent. */
export function placer(b, m) {
  const o = G(b.o); o.applyMatrix4(m); const f = ({ p, d }) => ({ p: V(p).applyMatrix4(m).toArray(), d: V(d).transformDirection(m).toArray() });
  return { o: G(o), pt: Object.fromEntries(Object.entries(b.pt).map(([k, q]) => [k, f(q)])), vis: b.vis.map((p) => f({ p, d: [0, 0, 1] })), e: b.e };
}
export const mp = (x, y, z, p) => { const m = base(x, y, z); m.setPosition(...p); return m; };

// ------------------------------------------------ petites feuilles
const vissage = (A, b, rv, rw, L, e) => { const v = b.vis.map((q) => visser(B, L, q.p, q.d)); A.n(rv, v.map((x) => x.v), e); A.n(rw, v.map((x) => x.w), e.map((k) => k * 0.7)); };
/** P252 (TVK) : sélecteur des freins. Origine : centre de la face de pose du bloc (dos) ; corps vers +Z, bobine en haut. */
export function P252(api, o = {}) {
  const A = atelier(api, o), b = placer(selecteur(), DROIT); A('1', b.o);
  const g = C(6, 6, b.pt[2].p, b.pt[2].d, BAS), d = C(6, 6, b.pt[3].p, b.pt[3].d, BAS), f = D(6, 6, b.pt[1].p, BAS), t = TT(6, g.q, [-1, 0, 0]);
  A.n('3', [g.o, d.o], (i) => [i ? 0.06 : -0.06, 0, 0]); A('4', f.o, [0, -0.06, 0]); A('2', t.o, [-0.06, -0.07, 0]);
  A.q('2a', t.droit); A.q('2b', t.cote); A.q('3', d.q); A.q('1', f.q);
  vissage(A, b, '5', '6', 0.0445, [0, 0, 0.08]);
  return A.vue([0.8, 0.6, 1]);
}
/** P362 (roues) : électrovanne de détection de charge. Origine : centre de la face de pose ; corps vers +Z. */
export function P362std(api, o = {}) {
  const A = atelier(api, o), b = placer(ev3(-1, [1, 0, 0], false), DROIT); A('1', b.o);
  const g = C(6, 6, b.pt[3].p, b.pt[3].d, BAS), d = C(6, 6, b.pt[2].p, b.pt[2].d, BAS), f = C(6, 6, b.pt[1].p, BAS, [-0.75, 0, 0.6], 45);
  A.n('3', [g.o, d.o], (i) => [i ? 0.06 : -0.06, 0, 0]); A('2', f.o, [0, -0.06, 0]);
  A.q('3', g.q); A.q('2', d.q); A.q('1', f.q); vissage(A, b, '4', '5', 0.0445, [0, 0, 0.08]);
  return A.vue([0.7, 0.6, 1]);
}
/** P408 (roues) : sélecteur de circuit LS. Origine : centre de la face de pose ; corps vers +Z. */
export function P408(api, o = {}) {
  const A = atelier(api, o), b = placer(selecteurHP(), DROIT); A('1', b.o);
  const g = C(6, 6, b.pt[1].p, b.pt[1].d, BAS), d = C(6, 6, b.pt[3].p, b.pt[3].d, BAS), f = C(6, 6, b.pt[2].p, BAS, [1, 0, 0]);
  A.n('2', [g.o, d.o, f.o], (i) => [[-0.06, 0, 0], [0.06, 0, 0], [0, -0.06, 0]][i]); A.q('1', g.q); A.q('3', d.q); A.q('2', f.q);
  const v = b.vis.map((q) => visser(0.0079, 0.0445, q.p, q.d)); A.n('3', v.map((x) => x.v), [0, 0, 0.08]); A.n('4', v.map((x) => x.w), [0, 0, 0.055]);
  return A.vue([-0.6, 0.7, 1]);
}
/** P374 (TVK) : réductrice de pression des freins. Origine : centre de la face de pose ; corps vers +Z, chapeau de réglage en haut. */
export function P374(api, o = {}) {
  const A = atelier(api, o), w = 0.05, h = 0.086, e = 0.044, y = h / 2, z = e / 2, pt = { 3: { p: [-w / 2, 0.0, z], d: [-1, 0, 0] }, 2: { p: [w / 2, 0.008, z], d: [1, 0, 0] }, 1: { p: [w / 2, -0.022, z], d: [1, 0, 0] } };
  A('1', [corps(w, h, e), S.cyl(0.0165, 0.002, 'zinc', { pos: [0, y + 0.001, z] }), S.nut(0.0286, 0.02, 'zinc', { pos: [0, y + 0.012, z] }), S.lathe([[0, y + 0.022], [0.0142, y + 0.022], [0.0145, y + 0.024], [0.0145, y + 0.062], [0.013, y + 0.064], [0, y + 0.0643]], M.polymere, { seg: 28, pos: [0, 0, z] }), noye(0.009, [0, -y, z], BAS), Object.values(pt).map((q) => loge(6, q.p, q.d)), bloc(w / 2 - 0.0004, w / 2 + 0.0002, -0.036, -0.0345, 0, e, 'darkSteel', 0)]);
  const g = C(6, 6, pt[3].p, pt[3].d, BAS), d = C(6, 6, pt[1].p, pt[1].d, BAS), f = D(6, 6, pt[2].p, pt[2].d), t = TT(6, f.q, BAS);
  A.n('3', [g.o, d.o], (i) => [i ? 0.05 : -0.05, i ? -0.03 : 0, 0]); A('4', f.o, [0.05, 0.02, 0]); A('2', t.o, [0.1, 0.02, 0]);
  A.q('3', g.q); A.q('1', d.q); A.q('2a', t.droit); A.q('2b', t.cote);
  const v = [[-0.019, 0.033, e], [0.019, -0.033, e]].map((p) => visser(B, 0.0508, p, [0, 0, 1])); A.n('5', v.map((x) => x.v), [0, 0, 0.09]); A.n('6', v.map((x) => x.w), [0, 0, 0.065]);
  return A.vue([0.8, 0.6, 1]);
}
/** Bloc d'équilibrage double (CP000305) : 116 × 80 × 38, deux cartouches réglables dessus, V1 et V2 aux bouts, C1 et C2 dessous (tous SAE 12). */
function equilibrage(A) {
  const w = 0.12, h = 0.084, e = 0.038, y = h / 2, z = e / 2, o = [], n = 0.0065, yb = -0.0165;
  o.push(tz([[-w / 2, -y], [w / 2, -y], [w / 2, yb - n], [w / 2 - 0.014, yb - n], [w / 2 - 0.014, yb], [w / 2, yb], [w / 2, y], [-w / 2, y], [-w / 2, yb], [-w / 2 + 0.014, yb], [-w / 2 + 0.014, yb - n], [-w / 2, yb - n]].map(([a, b]) => [a, b - (Math.abs(b) < 0.03 ? 0.006 : 0)]), etat.leger ? e : e - 0.002, ALU, { z, bevel: etat.leger ? 0 : 0.001 }));
  for (const x of [-0.021, 0.021]) o.push(S.cyl(0.0165, 0.002, 'zinc', { pos: [x, y + 0.001, z] }), S.nut(0.0286, 0.02, 'zinc', { pos: [x, y + 0.012, z] }), S.lathe([[0, y + 0.021], [0.0125, y + 0.021], [0.0105, y + 0.027], [0, y + 0.027]], 'zinc', { seg: 24, pos: [x, 0, z] }), S.nut(0.0143, 0.006, 'zinc', { pos: [x, y + 0.03, z] }), S.cyl(0.004, 0.01, 'steel', { seg: 14, pos: [x, y + 0.036, z] }));
  const pt = { V1: { p: [-w / 2, 0.012, z], d: [-1, 0, 0] }, V2: { p: [w / 2, 0.012, z], d: [1, 0, 0] }, C1: { p: [-0.021, -y, z], d: BAS }, C2: { p: [0.021, -y, z], d: BAS } };
  for (const q of Object.values(pt)) o.push(loge(12, q.p, q.d));
  o.push(marque('V2', 0.009, [w / 2 - 0.012, 0.033, e + 0.0004]), marque('V1', 0.009, [-w / 2 + 0.012, 0.033, e + 0.0004]), marque('C1', 0.009, [-0.021, -y + 0.008, e + 0.0004]), marque('C2', 0.009, [0.021, -y + 0.008, e + 0.0004]));
  A('1', o);
  return pt;
}
/** P362 (TVK), côté droit. Origine : centre de la face de pose contre le flanc droit du châssis ; corps vers −Z, cartouches en haut. */
export function P362tvk(api, o = {}) {
  const A = atelier(api, o, base([-1, 0, 0], HAUT, [0, 0, -1])), pt = equilibrage(A);
  const c = [D(12, 12, pt.C1.p, BAS), D(12, 12, pt.C2.p, BAS)], g = C(12, 12, pt.V1.p, pt.V1.d, [0, 0, 1]), d = C(12, 12, pt.V2.p, pt.V2.d, HAUT);
  A.n('6', c.map((x) => x.o), [0, -0.09, 0]); A.n('5', [g.o, d.o], (i) => [i ? 0.08 : -0.08, 0, 0]); A.q('C1', c[0].q); A.q('C2', c[1].q);
  const t2 = TT(12, d.q, [1, 0, 0]), r2 = R(12, 6, t2.cote), k = CT(12, g.q, HAUT), t1 = TT(12, k.q, [0, 0, 1]), r1 = R(12, 6, t1.cote);
  A('2', k.o, [-0.11, 0.02, 0.06]); A.n('4', [t1.o, t2.o], (i) => [i ? 0.08 : -0.11, 0.1, i ? 0 : 0.06]); A.n('3', [r1.o, r2.o], (i) => [i ? 0.16 : -0.11, 0.1, i ? 0 : 0.13]);
  A.q('V1', t1.droit); A.q('V2', t2.droit); A.q('pilote1', r1.q); A.q('pilote2', r2.q);
  return A.vue([0.8, 0.6, -1]);
}
/** P364 (TVK), côté gauche. Même origine, corps vers +Z. */
export function P364(api, o = {}) {
  const A = atelier(api, o), pt = equilibrage(A), avant = [0, 0.35, 1];
  const c = [D(12, 12, pt.C1.p, BAS), D(12, 12, pt.C2.p, BAS)], g = C(12, 12, pt.V1.p, pt.V1.d, avant), d = C(12, 12, pt.V2.p, pt.V2.d, avant);
  A.n('5', c.map((x) => x.o), [0, -0.09, 0]); A.n('4', [g.o, d.o], (i) => [i ? 0.08 : -0.08, 0, 0]); A.q('C1', c[0].q); A.q('C2', c[1].q);
  const t1 = TT(12, g.q, [-1, 0, 0]), t2 = TT(12, d.q, [1, 0, 0]), r = [R(12, 6, t1.cote), R(12, 6, t2.cote)];
  A.n('3', [t1.o, t2.o], (i) => [i ? 0.08 : -0.08, 0.02, 0.09]); A.n('2', r.map((x) => x.o), (i) => [i ? 0.16 : -0.16, 0.02, 0.09]);
  A.q('V1', t1.droit); A.q('V2', t2.droit); A.q('pilote1', r[0].q); A.q('pilote2', r[1].q);
  return A.vue([0.8, 0.7, 1]);
}
/** P358 (TVK) : trois sélecteurs de circuit en chaîne. Origine : point bas du raccord inférieur, au milieu ; chaîne selon Z, quatre entrées, une sortie. */
export function P358(api, o = {}) {
  const Lm = 0.026, y = 0.052, A = atelier(api, o), av = [1, 0, 0];
  const n0 = navette([0, y + 0.0125, 0], HAUT, [0, 0, 1]), s = [], m = [], e = [];
  n0.bouts.forEach((b, i) => { m.push(mamelon(J[4], Lm, b.p, b.d)); const p = add(b.p, b.d.map((v) => v * Lm)), v = navette(p, b.d.map((k) => -k), [0, 1, 0]); s.push(v); v.bouts.forEach((q, k) => { const c = C(4, 6, q.p, q.d, av); e.push(c.o); A.q(`entree${i * 2 + k + 1}`, c.q); }); });
  const h = C(4, 6, [0, y + 0.0125, 0], HAUT, av), t = TT(6, h.q, HAUT); e.push(h.o);
  A.n('1', [n0.o, ...s.map((v) => v.o)], (i) => [0, 0, i ? (i === 1 ? -0.09 : 0.09) : 0]); A.n('4', m, (i) => [0, 0, i ? 0.045 : -0.045]);
  A.n('3', e, (i) => (i > 3 ? [0, 0.05, 0] : [0, i % 2 ? 0.05 : -0.05, i > 1 ? 0.09 : -0.09])); A('2', t.o, [0.06, 0.05, 0]);
  A.q('sortie1', t.droit); A.q('sortie2', t.cote);
  return A.vue([1, 0.6, 0.7]);
}
/** P386 (TVK) : sélecteur de circuit LS. Origine : dessous du corps ; écrou tournant (à visser sur la prise LS du banc de forage) vers +X. */
export function P386(api, o = {}) {
  const A = atelier(api, o), v = navette([0.0, 0.0125, 0.0125], [0, 0, 1], [1, 0, 0], false);
  A('1', v.o); const f = S42(4, 6, v.bouts[1].p, v.bouts[1].d), g = C(4, 6, v.bouts[0].p, v.bouts[0].d, [0, 0.25, 1]);
  const k = C(4, 6, v.dos.p, v.dos.d, [0.8, -0.0, 0], 45);
  A('4', f.o, [0.07, 0, 0]); A('3', g.o, [-0.07, 0, 0]); A('2', k.o, [0, 0, -0.07]);
  A.q('LS_forage', f.q); A.q('LS_translation', g.q); A.q('sortie', k.q);
  return A.vue([1, 0.8, 0.9]);
}

// ------------------------------------------------ rampe d'avance P204
/** P204 / P206 : console en T, sélecteurs, verrou et deux décharges. Origine : dos de la grande tôle (face −Z), à l'aplomb de la tôle perpendiculaire, mi-hauteur. */
export function P204(api, o = {}) {
  const A = atelier(api, o), e = 0.0064, Hh = 0.076, Zp = 0.262, X0 = -0.125, X1 = 0.366;
  A('8', [tz(conge([[X0, -Hh], [X1, -Hh, 0.012], [X1, Hh, 0.012], [X0, Hh]].map((p) => [p[0], p[1], p[2] ?? 0.004])), e, M.rouge, { z: e / 2, trous: [[-0.066, 0.058, 0.0055], [0.105, 0.058, 0.0055], [0.27, 0.058, 0.0055], [0.27, -0.04, 0.0055]] }),
    tx(conge([[e, -Hh], [Zp, -Hh, 0.012], [Zp, Hh, 0.012], [e, Hh]].map((p) => [p[0], p[1], p[2] ?? 0])), e, M.rouge, { x: 0 }), etat.leger ? null : [soud([[e / 2 + 0.001, -Hh + 0.004, e], [e / 2 + 0.001, Hh - 0.004, e]], 0.006), soud([[-e / 2 - 0.001, -Hh + 0.004, e], [-e / 2 - 0.001, Hh - 0.004, e]], 0.006)]]);
  const xf = e / 2, R0 = [0, 0, -1], cale = 0.0065;
  // Repère d'un bloc sur la tôle perpendiculaire : face avant vers ±X, port 3 vers l'extérieur (+Z).
  const av = (x, y, z) => mp([0, 0, -1], HAUT, [1, 0, 0], [x, y, z]), ar = (x, y, z) => mp([0, 0, 1], HAUT, [-1, 0, 0], [x, y, z]);
  const v1 = placer(ev3(-1, [-1, 0, 0]), av(xf, -0.046, 0.095)), v2 = placer(ev3(-1, [-1, 0, 0]), av(xf, -0.046, 0.205)), v3 = placer(ev3(-1, [-1, 0, 0]), av(xf + 0.032 + cale, -0.046, 0.205)), v4 = placer(ev3(1, [1, 0, 0]), ar(-xf, -0.046, 0.2));
  const noms = ['selecteur_LS', 'selecteur', 'verrou_retenue', 'forage_inverse'], ev = [v1, v2, v3, v4], c = [], d = [];
  A.n('3', ev.map((b) => b.o), (i) => [i === 3 ? -0.1 : i === 2 ? 0.2 : 0.1, 0, 0]);
  ev.forEach((b, i) => { for (const k of [2, 3]) { const r = C(6, 6, b.pt[k].p, b.pt[k].d, BAS); c.push([r.o, [i === 3 ? -0.1 : 0.1, 0, b.pt[k].d[2] * 0.05]]); A.q(`${noms[i]}_${k}`, r.q); } const r = D(6, 6, b.pt[1].p, BAS); d.push([r.o, [i === 3 ? -0.1 : 0.1, -0.06, 0]]); A.q(`${noms[i]}_1`, r.q); });
  A('7', tx(rr(0.057, 0.076, 0.002, 2, 0.205, -0.046), cale, ALU, { x: xf + 0.032 + cale / 2 }), [0.15, 0, 0]);
  const dv = placer(verrou(-1), mp([1, 0, 0], HAUT, [0, 0, 1], [-0.094, -0.046, e])); A('2', dv.o, [0, 0, 0.1]);
  { const r = C(6, 6, dv.pt[2].p, dv.pt[2].d, BAS), s = D(6, 6, dv.pt[1].p, BAS); c.push([r.o, [-0.05, 0, 0.1]]); d.push([s.o, [0, -0.06, 0.1]]); A.q('avance_rapide_2', r.q); A.q('avance_rapide_1', s.q); }
  const sh = placer(selecteurHP(), mp([1, 0, 0], HAUT, [0, 0, 1], [0.098, -0.04, e])); A('4', sh.o, [0, 0, 0.1]);
  for (const k of [1, 3]) { const r = C(6, 6, sh.pt[k].p, sh.pt[k].d, BAS); c.push([r.o, [k === 1 ? -0.05 : 0.05, 0, 0.1]]); A.q(`navette_${k}`, r.q); } { const r = D(6, 6, sh.pt[2].p, BAS); d.push([r.o, [0, -0.06, 0.1]]); A.q('navette_2', r.q); }
  const sl = placer(selecteur(), mp([1, 0, 0], HAUT, [0, 0, 1], [0.332, -0.026, e])); A('5', sl.o, [0, 0, 0.1]);
  for (const k of [2, 3]) { const r = C(6, 6, sl.pt[k].p, sl.pt[k].d, BAS); c.push([r.o, [k === 2 ? -0.05 : 0.05, 0, 0.1]]); A.q(`selecteur_pompe_${k}`, r.q); } { const r = D(6, 6, sl.pt[1].p, BAS); d.push([r.o, [0, -0.06, 0.1]]); A.q('selecteur_pompe_1', r.q); }
  // Deux décharges l'une devant l'autre, vissées ensemble à travers la cale (6).
  const ec = 0.011, xD = 0.2, yD = 0.022, r1 = placer(decharge(), mp([1, 0, 0], HAUT, [0, 0, 1], [xD, yD, e + ec])), r2 = placer(decharge(), mp([1, 0, 0], HAUT, [0, 0, 1], [xD, yD, e + ec + 0.0555]));
  A('6', tz(rr(0.055, 0.058, 0.002, 2, xD, yD), ec, ALU, { z: e + ec / 2 }), [0, 0, 0.06]); A.n('1', [r1.o, r2.o], (i) => [0, 0, i ? 0.24 : 0.12]);
  const h = [r1, r2].map((b, i) => C(8, 6, b.pt.haut.p, HAUT, [-1, 0, 0])), f = [r1, r2].map((b) => C(8, 6, b.pt.flanc.p, b.pt.flanc.d, BAS));
  A.n('11', [...h, ...f].map((x) => x.o), (i) => [i > 1 ? 0.06 : 0, i > 1 ? 0 : 0.06, i % 2 ? 0.24 : 0.12]);
  const t1 = TT(6, f[1].q, [0.8, 0, 0.55]), t2 = TT(6, t1.cote, BAS); A.n('9', [t1.o, t2.o], (i) => [0.08 + i * 0.05, -0.06, 0.24]);
  A.q('tirage_haut', h[0].q); A.q('retenue_haut', h[1].q); A.q('tirage_flanc', f[0].q); A.q('retenue_te1', t1.droit); A.q('retenue_te2', t2.droit); A.q('retenue_te3', t2.cote);
  A.n('10', c.map((x) => x[0]), (i) => c[i][1]); A.n('12', d.map((x) => x[0]), (i) => d[i][1]);
  const w = [], bl = (r, b, L, ecl) => { const v = b.vis.map((q) => visser(B, L, q.p, q.d)); v.forEach((x) => w.push([x.w, ecl])); return v.map((x) => [x.v, ecl]); };
  const n = (r, l) => A.n(r, l.map((x) => x[0]), (i) => l[i][1].map((k) => k * 1.35));
  n('13', [...bl('13', v1, 0.0381, [0.13, 0, 0]), ...bl('13', v4, 0.0381, [-0.13, 0, 0])]); n('15', bl('15', v3, 0.0762, [0.22, 0, 0])); n('14', [dv, sh, sl].flatMap((b) => bl('14', b, 0.0445, [0, 0, 0.13]))); n('16', bl('16', r2, 0.127, [0, 0, 0.28]));
  A.n('17', w.map((x) => x[0]), (i) => w[i][1]); void R0; void CT; void LT; void DROIT;
  return A.vue([0.8, 0.7, 1]);
}
