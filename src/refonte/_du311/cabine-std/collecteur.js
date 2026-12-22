// P284 : collecteur d'huile hydraulique, 10 gallons. Origine : centre du réservoir ; longueur selon X (couvercle vers +X, l'avant
// de la machine), brides vers +Z (sous le siège), marchepied vers -Z. Échelle : 429 px/m (10 gal, brides SAE 2 po).
import { S, G, T, V, PI, fondre, tole, conge, rect, bloc, lot, boulon, rond, droit, boutDroit, bouchon, bouchonNoye, brideSAE, collecte, monte, mem, soud, pan, J, repere, pose, prise, disque, visse } from './base.js';
const R = 'rougeMRI', L = 0.36, Hh = 0.17, D = 0.1025;
/** Prises : nom, repère, grosseur, place x ; nom = service écrit sur la feuille. */
const HAUT = [['8', 'drain_moteur', 16, -0.0295, 0.0385], ['8', 'retour_filtre', 16, -0.109, 0.0385], ['8', 'drain_pompe', 16, -0.186, 0.0385], ['7', 'drain_accu_frein', 12, 0.009, -0.0256], ['6', 'desaeration', 6, -0.07, -0.0256], ['8', 'drain_pompe_60cc', 16, -0.2526, -0.0256]];
export function P284(api, { ensemble: e = false } = {}) {
  const c = collecte(api, e), t = 0.0064, prises = {}, seg = e ? 14 : 28, y0 = Hh + 0.034;
  const g = G(), A = (...o) => g.add(...o.flat(9)), n = e ? 2 : 5;
  const coque = conge([[-L, -D], [0.309, -D], [L, D], [-L, D]], 0.014, n);
  A(tole('y', coque, 0, 2 * Hh, R, []));
  // tôles de dessus et de dessous un peu débordantes, cordons
  for (const s of [-1, 1]) A(tole('y', conge([[-L - 0.003, -D - 0.003], [0.312, -D - 0.003], [L + 0.003, D + 0.003], [-L - 0.003, D + 0.003]], 0.012, n), s * (Hh - t / 2), t, R));
  if (!e) for (const s of [-1, 1]) A(soud([[-L, s * (Hh - 0.008), -D - 0.002], [0.30, s * (Hh - 0.008), -D - 0.002]], 0.006), soud([[-L, s * (Hh - 0.008), D + 0.002], [0.35, s * (Hh - 0.008), D + 0.002]], 0.006));
  // plaques de fixation à quatre oreilles
  const plaque = (x0, x1, h, l, z, ht, hb, trou) => { const w = l, bord = [[x0, -h, w / 2], [x0 + w, -h, w / 2], [x0 + w, -hb, 0.03], [x1 - w, -hb, 0.03], [x1 - w, -h, w / 2], [x1, -h, w / 2], [x1, h, w / 2], [x1 - w, h, w / 2], [x1 - w, ht, 0.045], [x0 + w, ht, 0.045], [x0 + w, h, w / 2], [x0, h, w / 2]]; return tole('z', conge(bord, 0, n + 1), z, 0.0095, R, [...(trou || []), ...[-1, 1].flatMap((s) => [x0 + w / 2, x1 - w / 2].map((x) => [x, s * (h - w / 2), 0.0068]))]); };
  A(plaque(-0.34, 0.251, 0.213, 0.08, D + 0.0078, 0.03, 0.15));
  A(plaque(-0.317, 0.077, 0.237, 0.078, -D - 0.0078, 0.155, 0.155, [[-0.112, 0.004, 0.125]]));
  A(tole('z', rect(-0.317, -0.14, 0.077, 0.14), -D - 0.0015, 0.003, R));
  // bloc des trois brides et bossage du retour au réservoir
  A(tole('z', conge([[-0.205, 0.056], [0.053, 0.056], [0.053, 0.157], [-0.205, 0.157]], 0.012, n), D + 0.02, 0.04, R), S.cyl(0.024, 0.034, R, { axis: 'z', seg, pos: [0.094, 0.108, D + 0.017] }));
  // bossages du dessus (le bossage de la sonde, 1 1/4 po NPT) et de la vidange
  for (const [x, z, r] of [...HAUT.map(([, , a, x, z]) => [x, z, J[a] * 1.42]), [0.05, 0.0385, 0.024], [-0.147, -0.0256, 0.019], [0.091, -0.0256, 0.027]]) A(S.cyl(r, 0.034, R, { seg, pos: [x, Hh + 0.017, z] }));
  A(S.cyl(0.024, 0.034, R, { seg, pos: [0.0365, -Hh - 0.017, 0] }));
  // cadre biais du couvercle
  const p0 = [0.309, -D], p1 = [L, D], u = V([p1[0] - p0[0], 0, p1[1] - p0[1]]), Lp = u.length(); u.normalize(); const nx = [u.z, 0, -u.x], mi = [(p0[0] + p1[0]) / 2, 0, (p0[1] + p1[1]) / 2];
  const dec = (d) => [[p0[0] + nx[0] * d, p0[1] + nx[2] * d], [p1[0] + nx[0] * d, p1[1] + nx[2] * d]];
  const cad = (d, ep, k, m, tr = []) => { const [a, b] = dec(d); return pan(a, b, conge([[-k, -0.147], [Lp + k, -0.147], [Lp + k, 0.147], [-k, 0.147]], 0.018, n), ep, m, tr); };
  A(cad(0.008, 0.016, -0.004, R));
  api.part('4', fondre(g), [0, 0, 0]);
  api.part('3', cad(0.0176, 0.0032, -0.004, 'rubber'), nx.map((v) => v * 0.09));
  api.part('5', cad(0.024, 0.0095, -0.004, R), nx.map((v) => v * 0.16));
  // 24 vis de 3/8 po : huit par côté, quatre par bout
  const pt = (s, y) => [mi[0] + u.x * s + nx[0] * 0.0288, y, mi[2] + u.z * s + nx[2] * 0.0288], sx = Lp / 2 - 0.012;
  const b24 = [...[-1, 1].flatMap((k) => Array.from({ length: 8 }, (_, i) => pt(k * sx, -0.115 + (0.23 * i) / 7))), ...[-1, 1].flatMap((k) => [-0.058, -0.0195, 0.0195, 0.058].map((s) => pt(s, k * 0.135)))].map((p) => [p, nx]);
  lot(api, '18', b24, rond(0.0095, 0.0024, 0.85), 0.2, { e, fin: true }); lot(api, '17', b24.map(([p, d]) => [V(p).addScaledVector(V(d), 0.0024).toArray(), d]), boulon(0.0095, 0.0254, e), 0.26, { e });
  c.mets('16', pose(G(mem('bn16', () => [bouchonNoye(0.0167, 'darkSteel')])), repere([mi[0] + nx[0] * 0.0288, 0.05, mi[2] + nx[2] * 0.0288], nx)), nx.map((v) => v * 0.3));
  // raccords du dessus
  for (const [ref, nom, a, x, z] of HAUT) [prises[nom]] = monte(c, ref, `d${a}`, () => [droit(a, a)], [x, y0, z], [0, 1, 0], [1, 0, 0], [0, 0.12, 0], [[[0, boutDroit(a, a), 0], [0, 1, 0]]]);
  [prises.reservoir] = monte(c, '8', 'd16', () => [droit(16, 16)], [0.094, 0.108, D + 0.034], [0, 0, 1], [1, 0, 0], [0, 0, 0.14], [[[0, boutDroit(16, 16), 0], [0, 1, 0]]]);
  monte(c, '11', 'b12', () => [bouchon(12)], [-0.147, y0, -0.0256], [0, 1, 0], null, [0, 0.12, 0]);
  monte(c, '12', 'b16', () => [bouchon(16)], [0.05, y0, 0.0385], [0, 1, 0], null, [0, 0.12, 0]); monte(c, '12', 'b16', () => [bouchon(16)], [0.0365, -Hh - 0.034, 0], [0, -1, 0], null, [0, -0.12, 0]);
  // 1 : sonde de niveau et de température, connecteur coudé DIN
  c.mets('1', T(fondre(S.nut(0.046, 0.016, 'zinc', { pos: [0, 0.012, 0] }), S.cyl(0.0205, 0.006, 'zinc', { seg, pos: [0, 0.002, 0] }), S.cyl(0.017, 0.022, 'zinc', { seg, pos: [0, 0.03, 0] }), S.nut(0.028, 0.008, 'zinc', { pos: [0, 0.044, 0] }), S.box(0.03, 0.034, 0.028, 'plastic', { r: 0.003, pos: [0.001, 0.066, 0] }), S.cyl(0.0085, 0.022, 'plastic', { axis: 'x', seg: 14, pos: [0.026, 0.07, 0] }), S.nut(0.018, 0.008, 'plastic', { axis: 'x', pos: [0.036, 0.07, 0] }), e ? null : S.rod([0, -0.12, 0], [0, 0, 0], 0.006, 'inox', 10)), [0.091, y0, -0.0256]), [0, 0.18, 0]);
  prises.sonde = prise([0.131, y0 + 0.07, -0.0256], [1, 0, 0]);
  // brides : adaptateurs 9 (1 po), 10 (1 1/4 po à 45 degrés), 2 (coude cannelé de 2 po) ; demi-brides 13, 14, 15
  const zb = D + 0.04;
  for (const [ref, k, x, rr] of [['13', 'f1', 0.014, 0.0167], ['14', 'f125', -0.065, 0.0206], ['15', 'f2', -0.151, 0.028]]) monte(c, ref, k + e, () => [brideSAE(rr, e, rr > 0.025 ? 0.0127 : 0.0111)], [x, 0.108, zb], [0, 0, 1], [0, 1, 0], [0, 0, 0.08]);
  const male = (r, y) => S.lathe([[0, y], [r * 0.86, y], [r * 0.86, y + r * 0.35], [r, y + r * 0.45], [r, y + r * 1.25], [r * 0.6, y + r * 1.8], [r * 0.42, y + r * 1.8], [r * 0.42, y + r * 0.9], [0, y + r * 0.9]], 'zinc', { seg });
  [prises.pompe_ventilateur] = monte(c, '9', 'a9', () => [S.cyl(0.0165, 0.04, 'zinc', { seg, pos: [0, 0.02, 0] }), S.nut(0.0385, 0.011, 'zinc', { pos: [0, 0.041, 0] }), male(0.0167, 0.045)], [0.014, 0.108, zb], [0, 0, 1], [1, 0, 0], [0, 0, 0.17], [[[0, 0.045 + 0.0167 * 1.8, 0], [0, 1, 0]]]);
  const s45 = Math.SQRT1_2, q = 0.0206, b0 = [0.022, 0.058, 0];
  [prises.pompe_charge] = monte(c, '10', 'a10', () => [S.tube([[0, 0, 0], [0, 0.026, 0], [0.005, 0.042, 0], b0], 0.019, 'zinc', { seg: e ? 10 : 24, tension: 0.4 }), T(G(S.nut(0.047, 0.012, 'zinc', { pos: [0, 0.006, 0] }), male(q, 0.01)), b0, [0, 0, -PI / 4])], [-0.065, 0.108, zb], [0, 0, 1], [0.35, -0.94, 0], [0, 0, 0.17], [[[b0[0] + s45 * (0.01 + q * 1.8), b0[1] + s45 * (0.01 + q * 1.8), 0], [s45, s45, 0]]]);
  const Rc = 0.075, pr = []; for (let i = 0; i <= 10; i++) { const a = ((i / 10) * 84 * PI) / 180; pr.push([Rc * (1 - Math.cos(a)), 0.03 + Rc * Math.sin(a), 0]); }
  const fin = pr.at(-1), an = (84 * PI) / 180, dr = [Math.sin(an), Math.cos(an), 0], ou = (l) => [fin[0] + dr[0] * l, fin[1] + dr[1] * l, 0];
  [prises.pompe_60cc] = monte(c, '2', 'a2', () => [S.tube([[0, 0, 0], ...pr, ou(0.02)], 0.027, 'zinc', { seg: e ? 14 : 40, radial: e ? 12 : 20 }), T(S.lathe([[0.02, 0], [0.0255, 0], ...[0, 1, 2, 3, 4].flatMap((i) => [[0.0275, i * 0.011 + 0.002], [0.0252, i * 0.011 + 0.011]]), [0.024, 0.058], [0.0205, 0.058], [0.0205, 0.03], [0, 0.03]], 'zinc', { seg }), ou(0.015), [0, 0, -an])], [-0.151, 0.108, zb], [0, 0, 1], [-0.97, 0.24, 0], [0, 0, 0.17], [[ou(0.073), dr]]);
  c.fin();
  return { view: { dir: [0.55, 0.55, 1], prises } };
}
void [bloc, disque, visse, tole];
