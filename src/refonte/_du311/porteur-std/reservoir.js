// P224 réservoir de carburant de 32 gal, P226 joint de la jauge. Échelle de la vue de dessus : 504 px/m (tube de remplissage Ø 2 po).
import { S, THREE, G, T, V, PI, fondre, tole, conge, rr, bague, rosace, trousC, soud, prise, PF, bouchonNoye, poser, pastilles, M as MM, lot, boulon, rond } from './base.js';
import { visCreuse, tz } from '../outils.js';
// Origine : milieu du dessous. Long selon Z (0,73), large selon X (0,573) ; cote « remplissage » en haut du dessin : z négatif.
export const RZ = { L: 0.73, l: 0.573, h: 0.307, pose: [-1.6, 0.785, -0.037] };
const E = 504, xx = (p) => (p - 411.5) / E, zz = (p) => (p - 1431) / E, H = RZ.h;
const JA = [xx(315), zz(1279.5)];
/** P226 : disque de caoutchouc percé, cinq douilles taraudées noyées. Ø 0,112, épaisseur 0,0255. */
export function P226(api, { ensemble: e = false } = {}) {
  const R = 0.056, t = 0.0255, k = R / 165, sg = e ? 24 : 56; // 165 px : rayon sur la feuille
  const six = rosace(6, 137 * k, ([a, b]) => [a, b, 0.0036], PI / 6 + PI / 3), cinq = rosace(5, 82 * k, ([a, b]) => [a, b, 0.0042], PI);
  const c = Array.from({ length: sg }, (_, i) => [Math.cos((i / sg) * 2 * PI) * R, Math.sin((i / sg) * 2 * PI) * R]);
  api.part('1', fondre(tole('y', c, t * 0.34, t * 0.68, MM.joint, [[0, 0, 59 * k], ...six, ...cinq]), tole('y', c, t * 0.84, t * 0.32, MM.joint, [[0, 0, 59 * k], ...six.map(([a, b]) => [a, b, 0.0063]), ...cinq])), [0, 0, 0]);
  if (e) return {};
  cinq.forEach(([a, b], i) => api.part('2', fondre(bague(0.0042, 0.0021, 0.008, t, 'brass', 'y', [a, 0, b], 18), bague(0.0052, 0.0021, t, t + 0.0008, 'brass', 'y', [a, 0, b], 18)), [0, 0.05, 0], { noLabel: i > 0 }));
  return { view: { dir: [0.5, 0.8, 0.7] } };
}
const boss = (r, h, m = 'rougeMRI') => S.lathe([[0, 0], [r * 1.42, 0], [r * 1.42, h - 0.002], [r * 1.36, h], [r, h], [r * 0.96, h - Math.min(0.006, h * 0.5)], [0, h - Math.min(0.006, h * 0.5)]], m, { seg: 26 });
export function P224(api, opts = {}) {
  const { part } = api, e = !!opts.ensemble, o = [], R = 'rougeMRI', L = RZ.L, l = RZ.l;
  // enveloppe pliée (dessus et longs côtés, plis à rayon), bouts rapportés et soudés, équerres de fixation aux deux bouts
  const sec = conge([[-l / 2, 0, 0.004], [l / 2, 0, 0.004], [l / 2, H, 0.014], [-l / 2, H, 0.014]], 0, e ? 2 : 5);
  o.push(tole('z', sec, 0, L - 0.012, R));
  for (const s of [-1, 1]) {
    o.push(tole('z', sec.map(([a, b]) => [a * 0.985, H / 2 + (b - H / 2) * 0.985]), s * (L / 2 - 0.003), 0.006, R), soud([[-l / 2 + 0.012, H - 0.004, s * (L / 2 - 0.004)], [l / 2 - 0.012, H - 0.004, s * (L / 2 - 0.004)]], 0.005), soud([[-l / 2 + 0.003, 0.02, s * (L / 2 - 0.004)], [-l / 2 + 0.003, H - 0.02, s * (L / 2 - 0.004)]], 0.005), soud([[l / 2 - 0.003, 0.02, s * (L / 2 - 0.004)], [l / 2 - 0.003, H - 0.02, s * (L / 2 - 0.004)]], 0.005));
    const w = l * 0.485, z0 = s * (L / 2 + 0.003), z1 = s * (L / 2 + 0.056);
    o.push(tole('z', conge([[-w, 0], [w, 0], [w, 0.05], [-w, 0.05]], 0), z0, 0.006, R), tole('y', conge([[-w, z0], [w, z0], [w, z1, 0.012], [-w, z1, 0.012]], 0), 0.003, 0.006, R, [-1, 1].map((k) => [k * 0.252, s * 0.4005, 0.0055])));
  }
  // cordons de la chicane intérieure, visibles sur le dessus
  for (const [a, b] of [[1316, 1342], [1521, 1547]]) o.push(soud([[xx(431), H, zz(a)], [xx(431), H, zz(b)]], 0.006));
  // col de remplissage 2 po, évent, brides soudées de la jauge et du regard, bossages NPT
  o.push(T(S.ring(0.0258, 0.0228, 0.055, R, { seg: 28 }), [xx(506.5), H + 0.0275, zz(1273)]), T(S.ring(0.0048, 0.003, 0.05, R, { seg: 12 }), [xx(506.5), H + 0.025, zz(1302)]));
  o.push(T(S.ring(0.0475, 0.03, 0.006, R, { seg: 40 }), [JA[0], H + 0.003, JA[1]]), T(S.ring(0.0915, 0.0725, 0.007, R, { seg: 48 }), [xx(431), H + 0.0035, zz(1431)]));
  o.push(T(boss(0.0207, 0.012), [xx(291), H - 0.001, zz(1396.5)]));
  o.push(PF(boss(0.0166, 0.018), [l / 2, H * 0.53, 0], [1, 0, 0]), PF(boss(0.0166, 0.018), [-l / 2, H * 0.53, 0], [-1, 0, 0]));
  o.push(PF(boss(0.0166, 0.014), [xx(412), 0, zz(1393)], [0, -1, 0]), PF(boss(0.0166, 0.003), [xx(412), 0, zz(1431)], [0, -1, 0]));
  part('10', fondre(o), [0, 0, 0]);
  // jauge : joint inférieur, joint épais P226, tube, tête à deux bornes
  const jy = H + 0.006, at = (y) => [JA[0], y, JA[1]];
  part('8', T(tole('y', Array.from({ length: 40 }, (_, i) => [Math.cos(i * PI / 20) * 0.056, Math.sin(i * PI / 20) * 0.056]), 0.0008, 0.0016, MM.joint, [[0, 0, 0.0205], ...rosace(6, 0.0465, ([a, b]) => [a, b, 0.0036], PI / 2)]), at(jy)), [0, 0.12, 0]);
  part('9', poser(api, 'P226', at(jy + 0.0016), null, opts), [0, 0.2, 0]);
  const yj = jy + 0.0271;
  part('2', T(fondre(S.lathe([[0, -0.012], [0.019, -0.012], [0.019, 0], [0.0345, 0], [0.0345, 0.003], [0.021, 0.0035], [0.02, 0.008], [0, 0.008]], 'zinc', { seg: 36 }), e ? null : S.cyl(0.0115, 0.27, 'zinc', { seg: 20, pos: [0, -0.146, 0] }), ...[-1, 1].map((s) => G(S.cyl(0.0024, 0.013, 'brass', { seg: 10, pos: [s * 0.0085, 0.0145, 0] }), S.nut(0.0065, 0.003, 'brass', { pos: [s * 0.0085, 0.0098, 0] }), S.box(0.007, 0.0012, 0.018, 'zinc', { pos: [s * 0.0085, 0.012, 0.007] })))), at(yj)), [0, 0.42, 0]);
  const cinq = rosace(5, 0.0278, ([a, b]) => [[JA[0] + a, yj + 0.003, JA[1] + b], [0, 1, 0]], PI), sixv = rosace(6, 0.0465, ([a, b]) => [[JA[0] + a, yj - 0.0085, JA[1] + b], [0, 1, 0]], PI / 2);
  lot(api, '3', cinq, rond(0.0048), [0, 0.5, 0], { e, fin: true });
  lot(api, '4', long2(cinq, 0.001), () => G(S.lathe([[0, 0.003], [0.0028, 0.0029], [0.0046, 0.0012], [0.0046, 0], [0.0024, 0], [0.0024, -0.012], [0, -0.012]], 'zinc', { seg: 14 }), S.box(0.005, 0.0004, 0.001, 'black', { pos: [0, 0.0031, 0] }), S.box(0.001, 0.0004, 0.005, 'black', { pos: [0, 0.0031, 0] })), [0, 0.55, 0], { e });
  lot(api, '16', sixv, () => visCreuse(0.00635, e ? 0.002 : 0.0254), [0, 0.3, 0], { e, m: 'blackOxide' });
  // regard : joint, couvercle, huit vis
  const c8 = rosace(8, 0.0825, ([a, b]) => [a, b, 0.0035]), rd = Array.from({ length: e ? 28 : 56 }, (_, i) => { const a = (i / (e ? 28 : 56)) * 2 * PI; return [Math.cos(a) * 0.0915, Math.sin(a) * 0.0915]; }), rg = [xx(431), H + 0.007, zz(1431)];
  part('11', T(tole('y', rd, 0.0012, 0.0024, MM.joint, [[0, 0, 0.0725], ...(e ? [] : c8)]), rg), [0, 0.1, 0]);
  part('12', T(tole('y', rd, 0.0056, 0.0064, R, e ? [] : c8), rg), [0, 0.18, 0]);
  const vis = c8.map(([a, b]) => [[rg[0] + a, rg[1] + 0.0088, rg[2] + b], [0, 1, 0]]);
  lot(api, '17', vis, rond(0.00635), [0, 0.24, 0], { e, fin: true });
  lot(api, '15', long2(vis, 0.0011), boulon(0.00635, 0.0127, e), [0, 0.28, 0], { e });
  // bouchons coulés à six pans creux : orifice du réchauffeur, bossage du dessus
  const bou = (r) => fondre(S.lathe([[0, -0.014], [r * 0.95, -0.014], [r, 0.003], [r * 0.93, 0.005], [r * 0.52, 0.005], [r * 0.52, -0.006], [0, -0.006]], 'castIron', { seg: 22 }));
  part('13', PF(bou(0.0166), [-l / 2 - 0.018, H * 0.53, 0], [-1, 0, 0]), [-0.12, 0, 0]);
  part('14', T(bou(0.0207), [xx(291), H + 0.011, zz(1396.5)]), [0, 0.1, 0]);
  // bouchon de remplissage, boyau de 2 po et boyau d'évent (non dessinés : la note 1 de la feuille le dit)
  const rx = xx(506.5), rzz = zz(1273), col = H + 0.055;
  part('6', T(fondre(S.ring(0.0315, 0.026, 0.15, 'hose', { seg: 30 }), ...[0.018, 0.128].map((y) => T(G(S.ring(0.0332, 0.0312, 0.012, 'zinc', { seg: 30 }), S.box(0.012, 0.012, 0.012, 'zinc', { r: 0.002, pos: [0.038, 0, 0] }), S.nut(0.008, 0.006, 'zinc', { axis: 'z', pos: [0.039, 0, 0.009] })), [0, y - 0.075, 0]))), [rx, H + 0.012 + 0.075, rzz]), [0, 0.2, 0]);
  part('1', T(fondre(S.ring(0.03, 0.0245, 0.05, 'zinc', { seg: 30, pos: [0, -0.02, 0] }), S.lathe([[0.034, 0], [0.04, 0.002], [0.04, 0.02], [0.034, 0.026], [0, 0.028]], 'castAlu', { seg: 30 }), S.box(0.018, 0.008, 0.03, 'castAlu', { r: 0.002, pos: [0.043, 0.016, 0] }), S.box(0.052, 0.012, 0.012, 'castAlu', { r: 0.004, pos: [0, 0.033, 0] })), [rx, H + 0.182, rzz]), [0, 0.4, 0]);
  const ev = [[rx, H + 0.03, zz(1302)], [rx, H + 0.13, zz(1302)], [rx + 0.008, H + 0.178, zz(1302) + 0.02], [rx + 0.02, H + 0.196, zz(1302) + 0.062], [rx + 0.03, H + 0.172, zz(1302) + 0.105], [rx + 0.034, H + 0.11, zz(1302) + 0.128], [rx + 0.034, H + 0.052, zz(1302) + 0.15], [rx + 0.03, H + 0.018, zz(1302) + 0.2], [rx + 0.026, H + 0.009, zz(1302) + 0.26], [rx + 0.02, H + 0.009, zz(1302) + 0.42]];
  part('7', fondre(S.tube(ev, 0.0082, 'hose', { seg: e ? 24 : 70, radial: e ? 7 : 12 }), T(S.ring(0.0092, 0.008, 0.008, 'zinc', { seg: 16 }), [rx, H + 0.042, zz(1302)])), [0.1, 0.24, 0]);
  // trois robinets à bille 1/2 po, montés par le monteur sur les départs : posés sur le dessus comme au dessin
  const rob = () => fondre(T(G(S.nut(0.029, 0.012, 'brass', { axis: 'x', pos: [-0.024, 0, 0] }), S.nut(0.029, 0.012, 'brass', { axis: 'x', pos: [0.024, 0, 0] }), S.lathe([[0, -0.02], [0.013, -0.02], [0.0175, -0.008], [0.0175, 0.008], [0.013, 0.02], [0, 0.02]], 'brass', { axis: 'x', seg: 20 }), S.cyl(0.0055, 0.014, 'brass', { seg: 10, pos: [0, 0.021, 0] }), S.nut(0.009, 0.004, 'zinc', { pos: [0, 0.03, 0] }), T(S.box(0.085, 0.0025, 0.012, 'zinc', { r: 0.001 }), [0.036, 0.0285, 0], [0, 0, 0.12]), T(S.box(0.058, 0.0055, 0.0145, 'plastic', { r: 0.002 }), [0.064, 0.0318, 0], [0, 0, 0.12])), [0, 0, 0]));
  for (let i = 0; i < 3; i++) part('5', T(rob(), [xx(360) - 0.03, H + 0.0175, zz(1500) + i * 0.065]), [0, 0.3, 0], { noLabel: i > 0 });
  const pr = { remplissage: prise([rx, col, rzz], [0, 1, 0]), event: prise([rx, H + 0.05, zz(1302)], [0, 1, 0]), retour: prise([l / 2 + 0.018, H * 0.53, 0], [1, 0, 0]), rechauffeur: prise([-l / 2 - 0.023, H * 0.53, 0], [-1, 0, 0]), vidange: prise([xx(412), -0.014, zz(1393)], [0, -1, 0]), aspiration: prise([xx(412), -0.003, zz(1431)], [0, -1, 0]), jauge: prise([JA[0], yj + 0.02, JA[1]], [0, 1, 0]) };
  return { view: { dir: [0.8, 0.75, -0.75], prises: pr } };
}
function long2(l, k) { return l.map(([p, d]) => [V(p).addScaledVector(V(d), k).toArray(), d]); }
void [THREE, trousC, rr, bouchonNoye, pastilles, tz];
