// Vérins de la glissière et de la plaque de mât. Repère commun : X de l'axe du pied (origine) vers la tige, Z = axe des yeux.
// opts.ext : sortie de tige (m) ; rentré par défaut. Cotes tirées des coupes P028, P158, P176, P178 (alésage et course connus).
import { PO, torique } from '../outils.js';
import { F, ecr6, cube, S, G, T, V, bague, disque, tourne, cylE, tuyau, pr, droit, coude90, bouchon, graisseur, cartouche, orifice, arcs, geoVis, poses, M, tz, tole, bloc } from './commun.js';

const R = M.rouge;
/** Œil plat : contour arrondi autour de (x, 0), raccordé à une base en x1 de demi-hauteur h1. */
const oeil = (x, r, x1, h1, z0, z1, al, m = R) => {
  const s = Math.sign(x1 - x), a = arcs(0, 0, r, 90, 270, 20).map(([u, v]) => [x + u * s, v]);
  return tz([...a, [x1, -h1], [x1, h1]], Math.abs(z1 - z0), m, { z: (z0 + z1) / 2, trous: [[x, 0, al]] });
};
const tube = (x0, x1, re, ri, m = R) => bague(re, ri, x0, x1, m, 'x', [0, 0, 0], 40);
const plein = (x0, x1, r, m = R, seg = 40) => disque(r, x0, x1, m, 'x', [0, 0, 0], seg);
const jt = (x, r, w, h, m = M.joint) => bague(r, r - h, x - w / 2, x + w / 2, m, 'x', [0, 0, 0], 36);

// ---------------------------------------------------------------- P178 : Ø 3 1/4 × 30 po (coulissement)
const L178 = 39.5 * PO, RT = 0.0481, RA = 1.625 * PO, RTI = 0.0222;
const verin178 = (std) => (api, { ext = 0, ensemble = false, monte = false } = {}) => {
  const p = (r, o, e, q) => api.part(r, o, e, q), xt = L178 + ext, xf = L178 - 0.0616, leger = ensemble;
  // Fût, fond soudé et œil du pied, bloc de soupapes soudé sur le dessus
  const b = [oeil(0, 0.0386, 0.052, 0.0386, -0.0145, 0.0145, 0.0191), plein(0.0511, 0.0725, RT), bague(RT - 0.004, 0.03, 0.0725, 0.0775, R, 'x'), tube(0.0775, xf - 0.012, RT, RA), S.weldRing(RT - 0.004, 0.006, R, { axis: 'x', pos: [0.075, 0, 0] })];
  const bx0 = 0.1087, bx1 = 0.224, by = 0.0996, bz = 0.051;
  b.push(bloc(bx0, bx1, 0.03, by, -bz, bz, R, 0.0025), S.weld([[bx0, 0.0385, 0.029], [bx1, 0.0385, 0.029]], 0.006, R), S.weld([[bx0, 0.0385, -0.029], [bx1, 0.0385, -0.029]], 0.006, R));
  b.push(orifice([xf - 0.045, RT - 0.001, 0.016], [0, 1, 0], 0.0075, 0.007));
  b.push(tuyau([[bx0 + 0.004, 0.068, 0.018], [bx0 - 0.016, 0.068, 0.018], [bx0 - 0.016, RT - 0.006, 0.018]], 0.0055, R, { rc: 0.012, radial: 10 }));
  const E2 = [bx0 + 0.045, by, 0.0175], R2 = [bx0 + 0.073, by, -0.0175], E1 = [bx0 + 0.038, 0.066, bz], R1 = [bx0 + 0.072, 0.066, -bz];
  if (std && !monte) for (const [q, d] of [[E2, [0, 1, 0]], [R2, [0, 1, 0]], [E1, [0, 0, 1]], [R1, [0, 0, -1]]]) p('14', bouchon(q, d, 0.0078), V(d).multiplyScalar(0.12).toArray());
  else { b.push(orifice(E2, [0, 1, 0], 0.0078, 0.0015), orifice(R2, [0, 1, 0], 0.0078, 0.0015)); for (const [q, d] of [[E1, [0, 0, 1]], [R1, [0, 0, -1]]]) std && !ensemble ? p('14', bouchon(q, d, 0.0078), V(d).multiplyScalar(0.12).toArray()) : b.push(bouchon(q, d, 0.0078)); }
  // La liste de la version à roues ne donne pas le fût (repère 14 = bouchons) : il est montré sans repère.
  if (std) api.add(F(b)); else p('14', F(b), [0, 0, 0]);
  // Conduite rigide du bloc à la tête
  const j = [bx1, 0.068, -0.0165], h = [xf - 0.045, RT + 0.006, 0.016], hy = 0.072;
  const l = coude90(h, [0, 1, 0], [-1, 0, 0], 0.0058), x1 = bx1 + 0.028;
  const lig = [l.o, T(G(ecr6(0.0155, 0.014, 'zinc', { axis: 'x' })), [l.q.p.x - 0.004, l.q.p.y, l.q.p.z]), T(G(ecr6(0.0155, 0.014, 'zinc', { axis: 'x' })), [x1 - 0.004, j[1], j[2]]),
    tuyau([[x1, j[1], j[2]], [x1 + 0.09, j[1], j[2]], [x1 + 0.15, 0.056, 0.004], [xf - 0.2, 0.056, 0.016], [xf - 0.14, l.q.p.y, l.q.p.z], [l.q.p.x - 0.008, l.q.p.y, l.q.p.z]], 0.0048, std ? 'zinc' : R, { rc: 0.03, radial: 10 })];
  const mj = droit(j, [1, 0, 0], 0.0058);
  if (std) { p('17', F(lig), [0, 0.16, 0]); p('15', G(mj.o), [0.03, 0.1, 0]); } else p('18', F(lig, mj.o), [0, 0.16, 0]);
  // Soupapes d'équilibrage, une à chaque bout du bloc
  p(std ? '18' : '19', cartouche([bx0, 0.066, -0.0175], [-1, 0, 0], 0.0095), [-0.12, 0.03, 0]);
  p(std ? '18' : '19', cartouche([bx1, 0.066, 0.0195], [1, 0, 0], 0.0095), [0.12, 0.03, 0], { noLabel: true });
  // Tête vissée, tige, œil à rotule
  p('1', F(tourne([[RTI + 0.0004, xf - 0.05], [RA - 0.001, xf - 0.05], [RA - 0.001, xf - 0.012], [RT, xf - 0.012], [RT, xf - 0.002], [RT - 0.002, xf], [RTI + 0.0004, xf], [RTI + 0.0004, xf - 0.05]], R, 'x', undefined, 40), [0.8, 2.4, 4, 5.5].map((a) => cylE('x', xf - 0.004, xf + 0.0004, 0.004, Math.cos(a) * 0.034, Math.sin(a) * 0.034, 'black', 12))), [0.28, 0, 0]);
  const xp = 0.0775 + ext;
  p('12', F(cylE('x', leger ? xf - 0.03 : xp + 0.008, xt - 0.044, RTI, 0, 0, 'chrome', 32), tourne([[0, xt - 0.046], [0.0145, xt - 0.046], [0.0145, xt - 0.034], [0, xt - 0.034]], 'steel', 'x', undefined, 28), oeil(xt, 0.0386, xt - 0.0365, 0.036, -0.0225, 0.0225, 0.0265)), [0.5, 0, 0]);
  p('13', F(bague(0.0265, 0.0215, -0.0175, 0.0175, 'steel', 'z', [xt, 0, 0], 30), bague(0.0212, 0.0175, -0.0205, 0.0205, 'chrome', 'z', [xt, 0, 0], 30)), [0.5, 0, 0.12]);
  p('16', bague(0.0191, 0.0159, -0.0142, 0.0142, 'brass', 'z', [0, 0, 0], 26), [0, 0, 0.1]);
  if (std) p('19', graisseur([xt, 0.0386, 0], [0, 1, 0]), [0.5, 0.08, 0]);
  if (!leger) {
    p('6', tourne([[0.0195, xp + 0.02], [RA - 0.003, xp + 0.02], [RA - 0.0005, xp + 0.022], [RA - 0.0005, xp + 0.05], [RA - 0.003, xp + 0.052], [0.0195, xp + 0.052], [0.0195, xp + 0.02]], 'steel', 'x', undefined, 40), [-0.16, 0.14, 0]);
    p('10', bague(RA - 0.004, 0.0195, xp, xp + 0.018, 'steel', 'x'), [-0.24, 0.14, 0]);
    if (std) {
      p('11', G(T(S.cyl(0.0047, 0.0127, 'blackOxide', { axis: 'x', seg: 12 }), [xp + 0.009, 0.029, 0])), [-0.3, 0.14, 0]);
      const e = [0.28, 0.14, 0];
      p('2*', jt(xf - 0.018, RA, 0.004, 0.003), e); p('3*', jt(xf - 0.018, RTI + 0.005, 0.008, 0.005), e); p('4*', jt(xf - 0.005, RTI + 0.0045, 0.006, 0.0045, 'rubber'), e); p('5*', jt(xf - 0.036, RTI + 0.003, 0.013, 0.003, M.polymere), e);
      p('7*', jt(xp + 0.044, RA + 0.0003, 0.006, 0.005, 'rubber'), [-0.16, -0.14, 0]); p('8*', jt(xp + 0.031, RA + 0.0003, 0.009, 0.003, M.polymere), [-0.16, -0.14, 0]); p('9*', jt(xp + 0.05, 0.0225, 0.003, 0.003), [-0.16, -0.14, 0]);
    }
  }
  return { view: { dir: [0.5, 0.45, 0.8], prises: { sortie: pr(E2, [0, 1, 0]), rentree: pr(R2, [0, 1, 0]), sortie1: pr(E1, [0, 0, 1]), rentree1: pr(R1, [0, 0, -1]) } } };
};
export const P178tvk = verin178(false), P178std = verin178(true);

// ---------------------------------------------------------------- P176 : Ø 6 × 23,13 po (bascule de la TVK)
const L176 = 0.998, RB = 0.0858, RBI = 3 * PO, RO = 0.069;
/** Corps commun des vérins de bascule ; L : longueur rentrée, xf : bout du fût. */
export function P176(api, { ext = 0, ensemble = false } = {}) {
  const p = api.part, xt = L176 + ext, xf = L176 - 0.1025, xa = 0.0892, xb = 0.152;
  const c = Math.cos(0.6), s = Math.sin(0.6);
  p('5', F(oeil(0, RO, xa + 0.004, RO, -0.0323, 0.0323, 0.049), plein(xa, xb, RB), bague(RB - 0.006, 0.06, xb, xb + 0.008, R, 'x'), tube(xb + 0.006, xf - 0.008, RB, RBI), S.weldRing(RB - 0.005, 0.009, R, { axis: 'x', pos: [xb + 0.004, 0, 0] }), S.weld([[xa, RO, -0.03], [xa, RO, 0.03]], 0.01, R), S.weld([[xa, -RO, -0.03], [xa, -RO, 0.03]], 0.01, R),
    orifice([xf - 0.07, c * RB, s * RB], [0, c, s], 0.0085, 0.008), orifice([0.121, RB - 0.001, -0.012], [0, 1, 0], 0.0085, 0.003), orifice([0.121, -RB + 0.001, 0.012], [0, -1, 0], 0.0085, 0.003)), [0, 0, 0]);
  for (const [i, z] of [1, -1].entries()) p('1', cartouche([0.108 + i * 0.026, -0.022 + i * 0.03, z * (RB - 0.006)], [0, 0, z], 0.0125), [0, 0, z * 0.14], { noLabel: i > 0 });
  p('3', bouchon([0.134, -0.034, RB * 0.92], [0, 0, 1], 0.0065), [0, -0.03, 0.14]);
  const q = coude90([0.121, c * RB, s * RB], [0, c, s], [1, 0, 0], 0.0062), t = coude90([xf - 0.07, c * (RB + 0.007), s * (RB + 0.007)], [0, c, s], [-1, 0, 0], 0.0062);
  p('8', G(q.o), [0, 0.12, 0.08]);
  const h = (d) => [c * (RB + d), s * (RB + d)], A = q.q.p, B = t.q.p;
  p('7', F(t.o, T(G(ecr6(0.016, 0.013, 'zinc', { axis: 'x' })), [A.x + 0.003, A.y, A.z]), T(G(ecr6(0.016, 0.013, 'zinc', { axis: 'x' })), [B.x - 0.003, B.y, B.z]), tuyau([[A.x + 0.006, A.y, A.z], [A.x + 0.05, A.y, A.z], [A.x + 0.09, ...h(0.007)], [B.x - 0.09, ...h(0.007)], [B.x - 0.05, B.y, B.z], [B.x - 0.006, B.y, B.z]], 0.0055, 'zinc', { rc: 0.025, radial: 10 })), [0, 0.2, 0.13]);
  p('12', F(tourne([[0.0322, xf - 0.062], [RBI - 0.001, xf - 0.062], [RBI - 0.001, xf - 0.008], [RB, xf - 0.008], [RB, xf - 0.002], [RB - 0.003, xf], [0.0322, xf], [0.0322, xf - 0.062]], R, 'x', undefined, 44), [0.7, 3.84].map((a) => cylE('x', xf - 0.006, xf + 0.0004, 0.0065, Math.cos(a) * 0.056, Math.sin(a) * 0.056, 'black', 14))), [0.26, 0, 0]);
  const xp = 0.153 + ext;
  p('6', F(cylE('x', ensemble ? xf - 0.03 : xp, xt - 0.0885, 1.25 * PO, 0, 0, 'chrome', 36), cylE('x', xt - 0.09, xt - 0.074, 0.02, 0, 0, 'steel', 28), oeil(xt, RO, xt - 0.0752, 0.036, -0.0323, 0.0323, 0.049), S.weldRing(0.022, 0.008, R, { axis: 'x', pos: [xt - 0.0755, 0, 0] })), [0.52, 0, 0]);
  for (const [i, x] of [0, xt].entries()) {
    const e = [i ? 0.52 : 0, 0, 0.16];
    p('4', F(bague(0.049, 0.043, -0.028, 0.028, 'steel', 'z', [x, 0, 0], 36), bague(0.0425, 0.0318, -0.029, 0.029, 'chrome', 'z', [x, 0, 0], 36)), e, { noLabel: i > 0 });
    p('2', bague(0.0505, 0.0455, 0.0285, 0.031, 'darkSteel', 'z', [x, 0, 0], 32), [e[0], 0, 0.24], { noLabel: i > 0 });
    p('9', graisseur([x, RO - 0.001, 0], [0, 1, 0]), [e[0], 0.09, 0], { noLabel: i > 0 });
  }
  if (!ensemble) {
    p('11', tourne([[0.0275, xp + 0.02], [RBI - 0.003, xp + 0.02], [RBI - 0.0005, xp + 0.023], [RBI - 0.0005, xp + 0.074], [RBI - 0.003, xp + 0.076], [0.0275, xp + 0.076], [0.0275, xp + 0.02]], 'steel', 'x', undefined, 44), [-0.2, 0.26, 0]);
    p('13', bague(RBI - 0.004, 0.0275, xp, xp + 0.018, 'steel', 'x'), [-0.3, 0.26, 0]);
    p('10', G(T(S.cyl(0.0047, 0.0127, 'blackOxide', { axis: 'x', seg: 12 }), [xp + 0.009, 0.045, 0])), [-0.38, 0.26, 0]);
    p('14', F([[xf - 0.022, 0.0415, 0.009, 0.0095], [xf - 0.045, 0.036, 0.016, 0.004], [xf - 0.006, 0.037, 0.006, 0.005], [xf - 0.05, RBI, 0.005, 0.004], [xp + 0.035, RBI, 0.012, 0.004], [xp + 0.058, RBI, 0.008, 0.007]].map(([x, r, w, h2], i) => jt(x, r, w, h2, i === 1 || i === 4 ? M.polymere : M.joint))), [0.2, -0.24, 0]);
  }
  return { view: { dir: [0.4, 0.5, 0.8], prises: { A: pr([0.121, -RB - 0.002, 0.012], [0, -1, 0]), B: pr([0.121, RB + 0.002, -0.012], [0, 1, 0]) } } };
}
/** Vérin de bascule de la version à roues (repère 3 de P168, vendu entier) : œil rond à la tige, tête bridée, ligne et coudes. */
export function bascule(a, b, { ensemble = false } = {}) {
  const L = V(a).distanceTo(V(b)), xf = 0.86, r = 0.081, c = Math.cos(0.5), s = Math.sin(0.5);
  const q = coude90([0.13, c * r, s * r], [0, c, s], [1, 0, 0], 0.0062), t = coude90([xf - 0.06, c * r, s * r], [0, c, s], [-1, 0, 0], 0.0062);
  const o = [oeil(0, 0.062, 0.095, 0.062, -0.034, 0.034, 0.043), bloc(0.08, 0.165, -0.074, 0.074, -0.074, 0.074, R, 0.008), plein(0.16, 0.176, 0.0835), tube(0.17, xf - 0.028, r, 0.07), tourne([[0.032, xf - 0.028], [0.092, xf - 0.028], [0.092, xf - 0.003], [0.089, xf], [0.032, xf], [0.032, xf - 0.028]], R, 'x', undefined, 44),
    [0, 1, 2, 3].map((i) => cylE('x', xf - 0.004, xf + 0.0005, 0.007, Math.cos(i * 1.571 + 0.4) * 0.062, Math.sin(i * 1.571 + 0.4) * 0.062, 'black', 14)),
    cylE('x', xf - 0.02, L - 0.055, 0.0318, 0, 0, 'chrome', 36), bague(0.07, 0.043, -0.037, 0.037, R, 'z', [L, 0, 0], 44), S.weldRing(0.033, 0.009, R, { axis: 'x', pos: [L - 0.062, 0, 0] }),
    bague(0.043, 0.0318, -0.036, 0.036, 'chrome', 'z', [L, 0, 0], 36), bague(0.043, 0.0318, -0.033, 0.033, 'chrome', 'z', [0, 0, 0], 36), graisseur([L, 0.069, 0], [0, 1, 0]), graisseur([0, 0.061, 0], [-0.3, 1, 0]),
    q.o, t.o, tuyau([[q.q.p.x, q.q.p.y, q.q.p.z], [q.q.p.x + 0.06, q.q.p.y, q.q.p.z], [q.q.p.x + 0.1, c * (r + 0.008), s * (r + 0.008)], [t.q.p.x - 0.1, c * (r + 0.008), s * (r + 0.008)], [t.q.p.x - 0.06, t.q.p.y, t.q.p.z], [t.q.p.x, t.q.p.y, t.q.p.z]], 0.0055, 'zinc', { rc: 0.025, radial: 10 }),
    [1, -1].map((k) => cartouche([0.105 + (k > 0 ? 0 : 0.03), -0.02, k * 0.073], [0, 0, k], 0.012)), orifice([0.105, -0.0735, 0], [0, -1, 0], 0.0085, 0.003), orifice([0.143, -0.0735, 0], [0, -1, 0], 0.0085, 0.003)];
  const C = [coude90([0.105, -0.0765, 0], [0, -1, 0], [-1, 0, 0], 0.0062), coude90([0.143, -0.0765, 0], [0, -1, 0], [1, 0, 0], 0.0062)];
  return { corps: F(o), coudes: C, pts: [a, b] };
}

// ---------------------------------------------------------------- P028 : Ø 3 × 54 po (extension du mât, TVK)
const L028 = 1.72;
export function P028(api, { ext = 0, ensemble = false } = {}) {
  const p = api.part, xt = L028 + ext, xf = L028 - 0.1047, x0 = 0.0523, r = 1.75 * PO, ri = 1.5 * PO;
  const chape = (x, x1, s) => { // deux joues autour de l'œil de l'autre pièce, talon plein ; axe Z
    const a = arcs(0, 0, 0.0254, 90, 270, 16).map(([u, v]) => [x - u * s, v]);
    return [-1, 1].map((k) => tz([...a, [x1, -0.0254], [x1, 0.0254]], 0.011, R, { z: k * 0.0199, trous: [[x, 0, 0.0128]] }));
  };
  const xg = x0 + 0.021, tubeO = [tube(xg, xf - 0.012, r, ri), S.weldRing(r - 0.003, 0.007, R, { axis: 'x', pos: [xg - 0.0025, 0, 0] })];
  p('14', F(tubeO), [0, 0, 0]);
  p('15', F(plein(x0, x0 + 0.018, r), bague(r - 0.005, 0.02, x0 + 0.018, xg, R, 'x')), [-0.08, 0, 0]);
  p('16', F(chape(0, x0 + 0.003, -1).map((o) => o), bloc(0.034, x0 + 0.002, -0.0254, 0.0254, -0.0254, 0.0254, R, 0.002)), [-0.16, 0, 0]);
  const O = [[x0 + 0.031, 'fond'], [xf - 0.0586, 'tige']], prises = {};
  O.forEach(([x, n], i) => {
    p('17', F(bague(0.0108, 0.0062, r - 0.003, r + 0.016, R, 'y', [x, 0, 0], 22), S.weldRing(0.0112, 0.004, R, { axis: 'y', pos: [x, r, 0] }), disque(0.0063, r, r + 0.009, 'black', 'y', [x, 0, 0], 12)), [0, 0.05, 0], { noLabel: i > 0 });
    if (!ensemble) p('18', F(cylE('y', r + 0.006, r + 0.02, 0.0062, x, 0, 'yellow', 14), cylE('y', r + 0.0165, r + 0.0205, 0.0095, x, 0, 'yellow', 16)), [0, 0.12, 0], { noLabel: i > 0 });
    prises[n] = pr([x, r + 0.016, 0], [0, 1, 0]);
  });
  p('1', F(tourne([[0.0224, xf - 0.058], [ri - 0.001, xf - 0.058], [ri - 0.001, xf - 0.0125], [r, xf - 0.0125], [r, xf - 0.002], [r - 0.002, xf], [0.0224, xf], [0.0224, xf - 0.058]], R, 'x', undefined, 36), [0.6, 2.7, 4.8].map((a) => cylE('x', xf - 0.004, xf + 0.0004, 0.004, Math.cos(a) * 0.032, Math.sin(a) * 0.032, 'black', 12))), [0.24, 0, 0]);
  const xp = x0 + 0.045 + ext;
  p('12', F(cylE('x', ensemble ? xf - 0.03 : xp + 0.03, xt - 0.082, 0.0222, 0, 0, 'chrome', 30)), [0.44, 0, 0]);
  p('13', F(chape(xt, xt - 0.042, 1), bloc(xt - 0.082, xt - 0.036, -0.0254, 0.0254, -0.0254, 0.0254, R, 0.002), S.weldRing(0.022, 0.006, R, { axis: 'x', pos: [xt - 0.083, 0, 0] })), [0.6, 0, 0]);
  if (!ensemble) {
    p('10', G(T(ecr6(0.0333, 0.0165, 'zinc', { axis: 'x' }), [xp - 0.006, 0, 0])), [-0.3, 0.16, 0]);
    p('7', bague(ri - 0.0008, 0.0115, xp + 0.004, xp + 0.03, 'steel', 'x'), [-0.22, 0.16, 0]);
    p('11', bague(0.0285, 0.0224, xp + 0.031, xp + 0.082, 'steel', 'x'), [-0.1, 0.16, 0]);
    p('8', jt(xp + 0.019, ri + 0.0002, 0.012, 0.005, M.polymere), [-0.22, -0.13, 0]); p('9', jt(xp + 0.029, 0.0145, 0.003, 0.003), [-0.16, -0.13, 0]);
    const e = [0.24, 0.13, 0];
    p('2', jt(xf - 0.0525, ri + 0.0002, 0.0035, 0.003), e); p('3', jt(xf - 0.049, ri + 0.0002, 0.002, 0.003, M.polymere), [0.24, 0.17, 0]); p('4', jt(xf - 0.018, 0.0277, 0.009, 0.0055), [0.24, 0.21, 0]); p('5', jt(xf - 0.004, 0.0275, 0.007, 0.005, 'rubber'), [0.3, 0.21, 0]); p('6', jt(xf - 0.045, 0.0256, 0.012, 0.003, M.polymere), [0.18, 0.21, 0]);
  }
  return { view: { dir: [0.5, 0.5, 0.75], prises } };
}

// ---------------------------------------------------------------- P158 : Ø 4 × 54 po (extension de l'avance, version à roues)
const L158 = 69.25 * PO;
export function P158(api, { ext = 0, ensemble = false } = {}) {
  const p = api.part, xt = L158 + ext, xf = L158 - 0.121, r = 0.0613, ri = 2 * PO, xb = 0.15;
  p('1', F(oeil(0, 0.058, 0.066, 0.0575, -0.0215, 0.0215, 0.0318), bloc(0.056, 0.074, -0.0575, 0.0575, -0.0215, 0.0215, R, 0.006), plein(0.066, xb, r - 0.002), bague(r - 0.005, 0.03, xb, xb + 0.006, R, 'x'), tube(xb + 0.005, xf - 0.013, r, ri), S.weldRing(r - 0.004, 0.007, R, { axis: 'x', pos: [xb + 0.003, 0, 0] }), S.torus(r, 0.0015, R, { axis: 'x', pos: [xf - 0.1, 0, 0] }),
    orifice([xf - 0.0666, 0, -r + 0.001], [0, 0, -1], 0.0085, 0.006), orifice([0.107, 0, -r + 0.003], [0, 0, -1], 0.0085, 0.004), orifice([0.1, r - 0.003, 0.012], [0, 1, 0], 0.0085, 0.003), orifice([0.122, -r + 0.003, 0.012], [0, -1, 0], 0.0085, 0.003)), [0, 0, 0]);
  // Ligne de la soupape à la tête : té, tube, coude
  const z0 = -r - 0.003, zt = z0 - 0.0062 * 2.6, te = [0.107, 0, zt];
  const e = coude90([xf - 0.0666, 0, z0 - 0.002], [0, 0, -1], [-1, 0, 0], 0.0062);
  p('21', G(e.o), [0, 0.02, -0.14]);
  p('20', F(T(ecr6(0.0168, 0.006, 'zinc', { axis: 'z' }), [0.107, 0, z0 - 0.003]), cylE('z', z0, zt, 0.006, 0.107, 0, 'zinc', 12), cube(0.0128, 0.0128, 0.0128, 'zinc', { r: 0.002, pos: te }), cylE('x', 0.107 - 0.018, 0.107 + 0.018, 0.0059, 0, zt, 'zinc', 14)), [0, 0.02, -0.14]);
  p('14', F(T(ecr6(0.016, 0.013, 'zinc', { axis: 'x' }), [0.083, 0, zt]), cylE('x', 0.073, 0.077, 0.0062, 0, zt, 'zinc', 14)), [-0.08, 0.02, -0.14]);
  const bx = e.q.p.x;
  p('19', F(T(ecr6(0.016, 0.013, 'zinc', { axis: 'x' }), [0.13, 0, zt]), T(ecr6(0.016, 0.013, 'zinc', { axis: 'x' }), [bx - 0.004, 0, e.q.p.z]), tuyau([[0.128, 0, zt], [0.2, 0, zt], [0.25, 0, -r - 0.0065], [bx - 0.12, 0, -r - 0.0065], [bx - 0.07, 0, e.q.p.z], [bx - 0.006, 0, e.q.p.z]], 0.0055, 'zinc', { rc: 0.03, radial: 10 })), [0, 0.02, -0.22]);
  for (const [i, y] of [0.019, -0.021].entries()) p('17', cartouche([0.092 + i * 0.028, y, -Math.sqrt((r - 0.002) ** 2 - y * y) + 0.004], [0, 0, -1], 0.0105), [0, 0, -0.2], { noLabel: i > 0 });
  p('4', F(tourne([[0.0288, xf - 0.062], [ri - 0.001, xf - 0.062], [ri - 0.001, xf - 0.013], [r, xf - 0.013], [r, xf - 0.002], [r - 0.002, xf], [0.0288, xf], [0.0288, xf - 0.062]], R, 'x', undefined, 40), [0.7, 2.3, 3.8, 5.4].map((a) => cylE('x', xf - 0.004, xf + 0.0004, 0.0042, Math.cos(a) * 0.045, Math.sin(a) * 0.045, 'black', 12))), [0.26, 0, 0]);
  const xp = xb + 0.008 + ext;
  p('2', F(cylE('x', ensemble ? xf - 0.03 : xp, xt - 0.075, 1.125 * PO, 0, 0, 'chrome', 34), oeil(xt, 0.07, xt - 0.09, 0.054, -0.0215, 0.0215, 0.0405), S.weldRing(0.0288, 0.008, R, { axis: 'x', pos: [xt - 0.09, 0, 0] })), [0.5, 0, 0]);
  p('16', F(bague(0.0405, 0.0345, -0.017, 0.017, 'steel', 'z', [xt, 0, 0], 34), bague(0.034, 0.0255, -0.02, 0.02, 'chrome', 'z', [xt, 0, 0], 34)), [0.5, 0, 0.13]);
  p('5', bague(0.0318, 0.0254, -0.0212, 0.0212, 'brass', 'z', [0, 0, 0], 30), [0, 0, 0.12]);
  if (!ensemble) {
    p('3', bague(ri - 0.0005, 0.026, xp + 0.012, xp + 0.052, 'steel', 'x'), [-0.22, 0.2, 0]);
    p('6', bague(ri - 0.004, 0.026, xp - 0.002, xp + 0.01, 'steel', 'x'), [-0.3, 0.2, 0]);
    p('18', G(T(S.cyl(0.0047, 0.0095, 'blackOxide', { axis: 'x', seg: 12 }), [xp + 0.004, 0.037, 0])), [-0.36, 0.2, 0]);
    p('22', F([[xf - 0.03, 0.0342, 0.009, 0.0055], [xf - 0.006, 0.0336, 0.007, 0.005], [xf - 0.05, 0.0316, 0.012, 0.003], [xf - 0.052, ri, 0.005, 0.004], [xp + 0.02, ri, 0.012, 0.003], [xp + 0.042, ri, 0.01, 0.006]].map(([x, ro, w, h], i) => jt(x, ro, w, h, i === 2 || i === 4 ? M.polymere : M.joint))), [0.2, -0.2, 0]);
  }
  return { view: { dir: [0.45, 0.5, -0.8], prises: { fond: pr([0.1, r, 0.012], [0, 1, 0]), tige: pr([0.122, -r, 0.012], [0, -1, 0]) } } };
}
