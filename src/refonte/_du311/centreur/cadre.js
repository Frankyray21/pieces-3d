// Corps des centreurs : ouvrant V30 (P102, P098, P092), pied de mât (P116), butées (P096), centreur fixe des roues (P032, P034).
import { S, PI, M, G, T, cylE, bague, disque, tourne, tz, tx, ty, bloc, fondre, poser, axeY, hss, repete } from '../outils.js';
import { S0, C, liste, vers, visH, visF, visCreuse, rond, ecrouH, jic, patte, demiTour, incline, conge, arc, rr } from './base.js';
import { verinMors, verinCales, axeChape, raccordsMors, CALES } from './mors.js';

const R = M.rouge, U = M.acier;
const { H, ep, YT, xp, zp, zb, yv, xf, zf, zJ } = C;
const mz = (pts) => pts.map(([a, b]) => [a, -b]).reverse();
const V3 = (a, b, c) => [a, b, c];

// ------------------------------------------------ glissières des plaques à cales (côté +Z)
function glissieres() {
  const g = [];
  for (const s of [-1, 1]) {
    const x = (v) => s * v, o = (p) => (s > 0 ? p : p.slice().reverse());
    // coulisse basse en L, puis retenue pliée qui coiffe la plaque
    g.push(tz(o([[x(0.1255), H], [x(0.163), H], [x(0.163), H + 0.04], [x(0.155), H + 0.0495], [x(0.128), H + 0.0495], [x(0.1125), H + 0.043], [x(0.1125), H + 0.031], [x(0.1255), H + 0.031]]), 0.28, R, { z: 0.141, bevel: 0.0006 }));
    const y = H + 0.0495, t = 0.0165;
    const pl = [[x(0.143), y], [x(0.143), y + 0.03], [x(0.139), y + 0.041], [x(0.128), y + 0.0465], [x(0.0625), y + 0.0465], [x(0.0625), y + 0.0465 - t], [x(0.122), y + 0.0465 - t], [x(0.1265), y + 0.027], [x(0.1265), y]];
    // bouts de la retenue coupés en biais (trapèze de P102)
    const ret = tz(o(pl), 0.283, R, { z: 0.2235 }); ret.updateMatrixWorld(true);
    ret.traverse((m) => { if (!m.isMesh) return; m.geometry = m.geometry.clone(); const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const q = Math.abs(p.getX(i)), k = Math.max(0, (0.122 - q) / 0.0595) * 0.044; p.setZ(i, p.getZ(i) - Math.sign(p.getZ(i)) * k); } p.needsUpdate = true; m.geometry.computeVertexNormals(); if (S.creaseNormals) m.geometry = S.creaseNormals(m.geometry, 0.5) || m.geometry; });
    g.push(ret, S0([[x(0.1645), H, 0.01], [x(0.1645), H, 0.275]], 0.007, R), S0([[x(0.1445), y, 0.09], [x(0.1445), y, 0.355]], 0.006, R));
  }
  return g;
}

// ------------------------------------------------ P102 : corps ouvrant, deux moitiés articulées sur les axes Ø2 po
const TROU = 0.112;
function demiCorps(s, leger) {
  const g = [], f = (p) => (s > 0 ? p : mz(p)), n = leger ? 12 : 26, a0 = 0.6;
  const cercle = arc(0, 0, TROU, 0.8, 172, n);
  // tôle haute et tôle basse (contour de P102, vue de dessus)
  const ct = [[0.2725, 0.0012], [0.2725, 0.1735], [0.143, 0.337], [-0.378, 0.337], [-0.378, 0.25], [-0.318, 0.25], ...arc(-0.19, 0.09, 0.03, 45, -5, 4).map(([a, b]) => [a - 0.012, b + 0.0]), [-0.166, 0.05], [-0.172, 0.012], [-0.16, 0.0012], [-0.118, 0.0012], ...cercle.slice().reverse()];
    const lum = (x, z, l) => rr(0.014, l, 0.001, 1, x, s * z);
  const fente = [[0.137, 0.085, 0.022], [0.137, 0.26, 0.05], [-0.137, 0.1, 0.044], [-0.137, 0.292, 0.044]];
  const extra = s > 0 ? [[0.219, 0.03, 0.0146], [0.206, 0.0815, 0.0122]] : [];
  for (const [y, tr] of [[H - ep / 2, [...(s < 0 ? fente.map((q) => lum(...q)) : []), ...extra]], [ep / 2, []]]) g.push(ty(f(ct), ep, R, { y, trous: tr }));
  // bras : tôles pliées qui descendent vers les moyeux, âme verticale le long du bord intérieur, bout plat
  const z0 = s > 0 ? 0.25 : -0.337, lz = 0.087, zc = z0 + lz / 2;
  g.push(tz([[-0.377, H - ep], [-0.377, H], [-0.45, 0.1165], [-0.5, 0.1165], [-0.5, 0.0975], [-0.443, 0.0975]].reverse(), lz, R, { z: zc }), tz([[-0.377, 0], [-0.377, ep], [-0.45, 0.0455], [-0.5, 0.0455], [-0.5, 0.0265], [-0.445, 0.0265]], lz, R, { z: zc }));
  g.push(tz([[-0.31, ep - 0.001], [-0.377, ep - 0.001], [-0.45, 0.044], [-0.498, 0.044], [-0.498, 0.099], [-0.445, 0.099], [-0.378, H - ep + 0.001], [-0.31, H - ep + 0.001]].reverse(), 0.012, R, { z: s * 0.2445 }));
  g.push(ty(f([[-0.3145, 0.2505], [-0.3225, 0.2425], [-0.182, 0.1], [-0.166, 0.1], [-0.166, 0.106]]), H - 2 * ep + 0.002, R, { y: H / 2 }), bloc(-0.178, -0.166, ep - 0.001, H - ep + 0.001, s * 0.004, s * 0.104, R));
  // parois du guide des tubes porte-mors et blocs du verrou
  for (const x of [-1, 1]) g.push(bloc(x * 0.1315, x * 0.1435, ep - 0.001, H - ep + 0.001, s * 0.125, s * 0.338, R));
  g.push(s > 0 ? bloc(0.1625, 0.2685, 0.066, 0.1165, 0.0015, 0.068, U, 0.002) : bloc(0.1625, 0.2685, 0.022, 0.0655, -0.05, -0.0015, U, 0.002));
  if (s < 0) g.push(bloc(0.185, 0.255, 0.022, 0.0655, -0.002, 0.058, U, 0.002)); else g.push(bloc(0.175, 0.263, 0.116, H - ep, 0.002, 0.062, R));
  g.push(bloc(0.232, 0.244, ep, H - ep, s * 0.07, s * 0.2, R));
  // flanc : fenêtre du tube, longue lumière sous le bras, talon du moyeu bas (profil lu sur P092 et P098)
  const flanc = conge([[0.19, -0.012, 0.01], [0.19, s > 0 ? 0.2 : H - 0.002, 0.008], [0.145, s > 0 ? 0.2 : H - 0.002, 0.008], ...(s > 0 ? [[0.13, H + 0.006, 0.006]] : []), [-0.378, H - 0.004, 0.01], [-0.45, 0.1125, 0.01], [-0.51, 0.1125, 0], [-0.51, 0.03, 0], [-0.455, 0.03, 0.01], [-0.38, 0.003, 0.02], [-0.232, 0.003, 0.02], [-0.205, -0.045, 0.04], [-0.27, -0.112, 0.03], [-0.488, -0.112, 0.01], [-0.505, -0.098, 0], [-0.51, -0.19, 0], [-0.21, -0.19, 0.03], [-0.095, -0.194, 0.02], [-0.06, -0.176, 0.02], [-0.06, -0.13, 0.02], [0.0, -0.09, 0.03], [0.09, -0.07, 0.03], [0.165, -0.03, 0.03]], 0, 4).reverse();
  const xz = s * 0.347;
  g.push(tz(flanc, 0.02, R, { z: xz, trous: [rr(0.266, 0.108, 0.02, 4, 0, YT), rr(0.036, 0.016, 0.001, 1, -0.115, -0.118), rr(0.036, 0.016, 0.001, 1, -0.115, -0.152)] }));
  // moyeux : tube 4 po, chape du vérin en dehors, patte et bloc de butée en dedans
  for (const [y0, y1] of [[-0.0085, 0.1215], [-0.192, -0.059]]) { g.push(T(G(bague(0.0513, 0.0286, y0, y1, R, 'y', [0, 0, 0], leger ? 28 : 52)), [xp, 0, s * zp])); }
  for (const y of [0.09, 0.02]) g.push(T(vers(S.cyl(0.0036, 0.001, 'black', { seg: 12 }), [0, 0, 0], [0.35, 0, s]), [xp + 0.0172, y, s * (zp + 0.0484)]), T(vers(S.cyl(0.0036, 0.001, 'black', { seg: 12 }), [0, 0, 0], [0.35, 0, s]), [xp + 0.0172, y - 0.19, s * (zp + 0.0484)]));
  const lug = [...arc(xp, zb, 0.0285, -90, 90, 10), [xp + 0.0385, 0.36], [xp + 0.046, 0.33], [xp + 0.046, zp + 0.02], [xp - 0.03, zp + 0.034], [xp - 0.0285, zb]];
  const ded = [[xp + 0.03, zp - 0.035], [xp + 0.128, 0.24], [xp + 0.045, 0.158], [xp + 0.018, 0.156], [xp + 0.012, 0.2], [xp + 0.01, zp - 0.045]];
  for (const y of [-0.109, -0.167]) g.push(ty(f(lug), 0.0195, R, { y, trous: [[xp, s * zb, 0.013]] }), ty(f(ded), 0.0195, R, { y }));
  g.push(bloc(xp, xp + 0.0195, -0.169, -0.107, s * 0.1605, s * 0.2005, U, 0.0015));
  g.push(T(G(bague(0.0205, 0.0129, -0.194, -0.177, R, 'y', [0, 0, 0], 26)), [xp, 0, s * zb]));
  if (!leger) for (const y of [-0.0085, 0.1125]) g.push(T(S.weldRing ? S.weldRing(0.052, 0.006, R) : G(), [xp, y, s * zp]));
  g.push(S0([[0.12, H + 0.0005, s * 0.3365], [-0.37, H + 0.0005, s * 0.3365]], 0.006, R));
  return g;
}
export function P102(api, opts = {}) {
  const p = liste(api, opts, ['1','2','3']), L = opts.ensemble;
  p('4', [demiCorps(-1, L), demiCorps(1, L), glissieres()]);
  const y = [[0.0960, 1], [0.0165, 1], [-0.0850, -1], [-0.1665, -1]];
  p.n('1', [-1, 1].flatMap((s) => y.map(([a]) => T(G(bague(0.0285, 0.0256, a - 0.0254, a + 0.0254, M.laiton, 'y', [0, 0, 0], L ? 20 : 40)), [xp, 0, s * zp]))), (i) => [0, i % 4 < 2 ? 0.2 - (i % 4) * 0.08 : -0.12 - (i % 4 - 2) * 0.08, 0]);
  p.n('3', [-1, 1].flatMap((s) => [0.0563, -0.1257].map((a) => T(G(bague(0.0283, 0.0266, a - 0.0142, a + 0.0142, 'zinc', 'y', [0, 0, 0], L ? 16 : 36)), [xp, 0, s * zp]))), (i) => [0, i % 2 ? -0.16 : 0.16, 0]);
  p.n('2', [[0.071, 0.1115], [0.025, 0.062]].map(([a, b]) => T(G(bague(0.0246, 0.0204, a, b, M.acier, 'y', [0, 0, 0], 32)), [0.219, 0, 0.03])), (i) => [0, i ? 0.17 : 0.24, 0]);
  return { view: { dir: [-0.75, 0.7, 0.9] } };
}

// ------------------------------------------------ P098 : centreur ouvrant équipé
const coquille = (a0, da, pl, L) => {
  const pr = [[0.128, 0], [0.163, 0], [0.163, -0.1105], [0.133, -0.1105], [0.133, -0.0995], [0.1535, -0.0995], [0.1535, -0.0605], [0.136, -0.0605], [0.136, -0.0515], [0.1535, -0.0515], [0.1535, -0.0095], [0.128, -0.0095]].reverse();
  const g = [demiTour(pr, R, a0, da, L ? 14 : 36)];
  for (const a of pl) g.push(T(G(ty(conge([[0.155, -0.026], [0.178, -0.02], [0.194, 0], [0.178, 0.02], [0.155, 0.026]], 0.012), 0.0095, R, { y: -0.0048, trous: [[0.18, 0, 0.007]] })), [0, 0, 0], [0, -a, 0]));
  return g;
};
/** Goulotte conique avec sortie latérale côté s ; y0 : dessus de la collerette. */
function goulotte(s, { y0, rb, y1, rf, ys, zs, or = 0.072 }) {
  const m = R, e = 0.0095, prof = [[0.108, y0], [rf, y0], [rf, y0 - 0.0125], [0.117, y0 - 0.0125], [0.12, y0 - 0.02], [rb, y1], [rb - e * 1.05, y1], [0.108, y0 - 0.03], [0.108, y0]];
  const g = [tourne(prof, m, 'y', undefined, 72)], rc = 0.12 + ((rb - 0.12) * (y0 - 0.02 - ys)) / (y0 - 0.02 - y1);
  const b = [[or - 0.0085, 0], [or, 0], [or, 0.012], [or, zs - 0.017], [or + 0.0035, zs - 0.013], [or + 0.0035, zs - 0.004], [or, zs], [or - 0.0085, zs], [or - 0.0085, 0]];
  g.push(T(axeY(tourne(b, m, 'y', undefined, 48), s > 0 ? 'z' : '-z'), [0, ys, 0]));
  // cordon à la rencontre du cône et du tube
  const c = []; for (let i = 0; i <= 28; i++) { const a = (i / 28) * 2 * PI, x = Math.cos(a) * (or + 0.002), y = ys + Math.sin(a) * (or + 0.002), r = 0.12 + ((rb - 0.12) * (y0 - 0.02 - y)) / (y0 - 0.02 - y1); c.push([x, y, s * Math.sqrt(Math.max(0.0004, r * r - x * x))]); }
  g.push(S0(c, 0.009, m));
  return { g, sortie: { p: [0, ys, s * zs], d: [0, 0, s] } };
}
export function P098(api, opts = {}) {
  const p = liste(api, opts, ['6','22','24','23','17']), L = opts.ensemble, o = { ...opts };
  api.part('8', poser(api, 'P102', [0, 0, 0], null, o));
  const vm = [verinMors(-1, L), verinMors(1, L)], vc = [verinCales(-1, L), verinCales(1, L)];
  [-1, 1].forEach((s) => api.part('9', poser(api, 'P104', [0, 0, 0], s > 0 ? null : [0, PI, 0], o), [0, 0, s * 0.45], { noLabel: s > 0 }));
  api.part('10', poser(api, 'P110', [0, YT, -zJ], null, o), [0, 0, -0.75]); api.part('11', poser(api, 'P112', [0, YT, zJ], null, o), [0, 0, 0.75]);
  p.n('4', vm.map((v) => v.g), (i) => [0, 0, i ? 0.62 : -0.62]);
  p.n('12', vc.map((v) => v.g), [0, 0.22, 0.5]);
  const ax = [-1, 1].map((s) => axeChape(s, CALES.z, CALES.y, CALES.x));
  p.n('5', ax.map((a) => a.axe), [0.12, 0.22, 0.5]); p.n('21', ax.map((a) => a.vis), [0.17, 0.22, 0.5]);
  p('2', coquille(-PI / 2 + 0.005, PI - 0.01, [-0.5, 1.1], L), [0.25, -0.2, 0]); p('3', coquille(PI / 2 + 0.005, PI - 0.01, [PI - 0.7, PI + 0.95], L), [-0.25, -0.2, 0]);
  const gl = goulotte(-1, { y0: -0.0845, rb: 0.216, y1: -0.36, rf: 0.1495, ys: -0.205, zs: 0.25 });
  p('1', gl.g, [0, -0.55, 0]);
  const v = [-0.5, 1.1, PI - 0.7, PI + 0.95].map((a) => [0.18 * Math.cos(a), -0.0096, 0.18 * Math.sin(a)]);
  p.n('24', v.map((q) => vers(rond(0.0127, 0.0024), q, [0, -1, 0])), (i) => [i < 2 ? 0.25 : -0.25, -0.24, 0]); p.n('19', v.map((q) => vers(visH(0.0127, 0.0254), [q[0], q[1] - 0.0024, q[2]], [0, -1, 0])), (i) => [i < 2 ? 0.25 : -0.25, -0.28, 0]);
  // verrou : vérin P114 sous le corps, tige sortie dans les deux bagues
  const X = 0.219, Z = 0.03;
  api.part('13', poser(api, 'P114', [X, 0, Z], null, { ...o, sortie: 0.0476 }), [0, -0.3, 0]);
  const ve = [0, 1, 2, 3].map((i) => { const a = PI / 4 + (i * PI) / 2; return [X + 0.0505 * Math.cos(a), -0.013, Z + 0.0505 * Math.sin(a)]; });
  p.n('23', ve.map((q) => vers(rond(0.0095, 0.0022, 0, { k: 1.75 }), q, [0, -1, 0])), [0, -0.36, 0]); p.n('20', ve.map((q) => vers(visCreuse(0.0095, 0.03), [q[0], q[1] - 0.0022, q[2]], [0, -1, 0])), [0, -0.4, 0]);
  const pv = L ? { fond: { p: [X, -0.105, Z + 0.0547], d: [0, 0, 1] }, tige: { p: [X, -0.0356, Z + 0.0547], d: [0, 0, 1] } } : { fond: { p: [X, -0.105, Z + 0.0547], d: [0, 0, 1] }, tige: { p: [X, -0.0356, Z + 0.0547], d: [0, 0, 1] } };
  const jv = [jic(pv.fond.p, [0, 0, 1]), jic(pv.tige.p, [0, 0, 1])];
  p.n('16', jv.map((j) => j.o), [0, -0.3, 0.07]);
  p('17', T(G(S.cyl(0.0117, 0.012, 'blackOxide', { seg: 24 }), S.cyl(0.0055, 0.0008, 'black', { seg: 6, pos: [0, 0.0062, 0] })), [0.206, H - 0.007, 0.0815]), [0, 0.12, 0]);
  const q = raccordsMors(p, { coude: '14', droit: '15' }, vm, vc);
  // axes de chape du vérin d'ouverture
  p.n('7', [-1, 1].map((s) => T(G(disque(0.0126, -0.199, -0.0865, 'zinc', 'y', [0, 0, 0], 24)), [xp, 0, s * zb])), [0, -0.28, 0]);
  p.n('6', [-1, 1].flatMap((s) => [-0.1212, -0.1548].map((y) => T(G(bague(0.0175, 0.013, y - 0.0025, y + 0.0025, U, 'y', [0, 0, 0], 24)), [xp, 0, s * zb]))), (i) => [-0.12, i % 2 ? -0.03 : 0.03, 0]);
  const D = [-1, 1].map((s) => [xp, -0.1855, s * zb]);
  p.n('18', D.map((c) => vers(visH(0.00635, 0.0572), [c[0] + 0.0225, c[1], c[2]], [1, 0, 0])), [0.14, 0, 0]);
  p.n('22', D.flatMap((c) => [1, -1].map((k) => vers(rond(0.00635, 0.0016), [c[0] + k * 0.0208, c[1], c[2]], [k, 0, 0]))), (i) => [i % 2 ? -0.07 : 0.1, 0, 0]);
  p.n('25', D.map((c) => vers(ecrouH(0.00635, 0, { nylon: true }), [c[0] - 0.0224, c[1], c[2]], [-1, 0, 0])), [-0.12, 0, 0]);
  if (!opts.sansCales) { api.part('A', poser(api, 'P044', [0, 0, 0], null, o), [0, 0.3, 0.35]); api.part('B', poser(api, 'P146', [0, 0, 0], null, o), [0, -0.33, 0]); } // montés à part dans l'avance (P032)
  return { view: { dir: [-0.75, 0.75, 0.9], prises: { ...q, verrouFond: jv[0].q, verrouTige: jv[1].q, sortieDebris: gl.sortie } } };
}

// ------------------------------------------------ P116 : pied de mât
const YH = -0.0715, YB = -0.205, EB = 0.0205; // dessus de la tôle haute et de la tôle basse
export const PIED = { y: YH + 0.0095, vis: [[-0.513, 0.144], [-0.513, -0.144], [-0.691, 0.144], [-0.691, -0.144]] };
export function P116(api, opts = {}) {
  const p = liste(api, opts, ['2','3','9','10','11','8']), L = opts.ensemble, g = [];
  // tôle haute : fourche avant, pli léger, queue à deux paliers (contour relevé sur P092)
  const demiA = conge([[-0.722, 0], [-0.692, 0.0], [-0.682, 0.03, 0.02], [-0.652, 0.064, 0.012], [-0.55, 0.066, 0.006], [-0.541, 0.053, 0.004], [-0.47, 0.053, 0.006], [-0.462, 0.09, 0.02], [-0.462, 0.17, 0.03], [-0.505, 0.196, 0.03], [-0.722, 0.177, 0]], 0, 4);
  const queue = conge([[-0.792, 0], [-0.792, 0.1775, 0], [-0.82, 0.178, 0], [-0.835, 0.18, 0.004], [-0.842, 0.22, 0.008], [-0.905, 0.224, 0.008], [-0.912, 0.19, 0.012], [-0.955, 0.183, 0.012], [-0.99, 0.152, 0.02], [-0.998, 0.1, 0.01], [-0.998, 0.062, 0.008], [-0.862, 0.06, 0.035], [-0.838, 0.0, 0]], 0, 5);
  const s1 = 0.33;
  for (const s of [-1, 1]) {
    const f = (q) => (s > 0 ? q : mz(q));
    g.push(ty(f(demiA), 0.0165, R, { y: YH - 0.00825, trous: [0, 2].map((i) => [PIED.vis[i][0], s * 0.144, 0.0098]) }));
    // queue plus basse de 23 mm, reliée par un pli
    const yq = YH - 0.00825 - 0.07 * s1;
    g.push(ty(f(queue), 0.0165, R, { y: yq, trous: [rr(0.05, 0.012, 0.001, 1, -0.935, s * 0.077)] }), tz([[-0.7215, YH], [-0.7925, YH - 0.07 * s1], [-0.7925, YH - 0.07 * s1 - 0.0165], [-0.7215, YH - 0.0165]], 0.1775, R, { z: s * 0.08875 }));
    // semelles d'appui du mât, avec pions
    g.push(ty(conge([[-0.47, s * 0.066], [-0.545, s * 0.066], [-0.545, s * 0.168], [-0.47, s * 0.168]].slice()[s > 0 ? 'reverse' : 'slice'](), 0.012), 0.0095, U, { y: YH + 0.00475, trous: [[-0.513, s * 0.144, 0.0098]] }), ty(conge([[-0.663, s * 0.066], [-0.72, s * 0.066], [-0.72, s * 0.168], [-0.663, s * 0.168]].slice()[s > 0 ? 'reverse' : 'slice'](), 0.012), 0.0095, U, { y: YH + 0.00475, trous: [[-0.691, s * 0.144, 0.0098], [-0.691, s * 0.083, 0.0048]] }));
    // âmes verticales entre les deux tôles, trous des butées
    g.push(tz([[-0.497, YB], [-0.497, YH - 0.016], [-0.73, YH - 0.016], [-0.79, YH - 0.036], [-0.965, YH - 0.036], [-0.965, YB]].reverse().reverse(), 0.0125, R, { z: s * 0.0875, trous: TB96.map(([a, b]) => [a, b, 0.0068]) }));
    g.push(bloc(-0.985, -0.972, YB, YH - 0.036, s * 0.06, s * 0.094, R));
    // palier du vérin d'ouverture : collier haut, moyeu étagé bas
    const c = (o) => T(G(o), [xf, 0, s * zf]);
    g.push(c(bague(0.0205, 0.0129, YH - 0.024, YH + 0.0015, R, 'y', [0, 0, 0], 28)), c(bague(0.036, 0.0129, YB - 0.001, YB + 0.0225, R, 'y', [0, 0, 0], 32)), c(bague(0.0285, 0.0129, YB + 0.0225, YB + 0.0475, R, 'y', [0, 0, 0], 30)), c(bague(0.03, 0.0129, YH - 0.0555, YH - 0.036, R, 'y', [0, 0, 0], 30)));
    // moyeu du pivot : collerette au-dessus, tube percé au-dessous
    const k = (o) => T(G(o), [xp, 0, s * zp]);
    g.push(k(bague(0.0515, 0.0258, YB - 0.001, YB + 0.0095, R, 'y', [0, 0, 0], L ? 28 : 44)), k(bague(0.0515, 0.0258, YB - EB - 0.027, YB - EB + 0.001, R, 'y', [0, 0, 0], L ? 28 : 44)), k(bague(0.0435, 0.0258, YB - EB - 0.057, YB - EB - 0.026, R, 'y', [0, 0, 0], L ? 28 : 44)));
  }
  // tôle basse : grande tôle à deux oreilles, amincie vers l'arrière
  const bas = conge([[-0.988, 0, 0], [-0.988, 0.15, 0.04], [-0.955, 0.186, 0.035], [-0.68, 0.262, 0.04], [-0.605, 0.318, 0.05], [-0.555, 0.356, 0.05], [-0.49, 0.335, 0.05], [-0.478, 0.27, 0.05], [-0.452, 0.2, 0.05], [-0.452, 0, 0]], 0, 6);
  g.push(ty([...bas, ...mz(bas)].filter((q, i, l) => i === 0 || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 1e-6), EB, R, { y: YB - EB / 2, trous: [[xp, zp, 0.0258], [xp, -zp, 0.0258], [-0.503, 0.135, 0.0165], [-0.503, -0.135, 0.0165], [-0.691, 0.135, 0.0165], [-0.691, -0.135, 0.0165], [-0.905, 0, 0.0165], [xf, zf, 0.0129], [xf, -zf, 0.0129]] }));
  // caisson sous la tôle : blocs percés où se boulonne le déflecteur
  const c0 = YB - EB, c1 = c0 - 0.0775;
  for (const s of [-1, 1]) g.push(bloc(-0.482, -0.462, c1, c0, s * 0.003, s * 0.2, R, 0.002), hss([-0.472, (c0 + c1) / 2, s * 0.19], [-0.775, (c0 + c1) / 2, s * 0.19], 0.0125, c0 - c1, R, { r: 0.002 }), ...[[0.055, -0.02], [0.112, -0.05]].map(([z, y]) => S.cyl(0.0068, 0.001, 'black', { axis: 'x', seg: 14, pos: [-0.4615, c0 + y, s * z] })));
  g.push(bloc(-0.782, -0.77, c1, c0, -0.19, 0.19, R, 0.002));
  if (!L) for (const s of [-1, 1]) g.push(S0([[-0.5, YB, s * 0.0945], [-0.96, YB, s * 0.0945]], 0.008, R), S0([[-0.5, YH - 0.0165, s * 0.0945], [-0.72, YH - 0.0165, s * 0.0945]], 0.007, R));
  p('4', g);
  // axes Ø2 po à tête méplate
  p.n('1', [-1, 1].map((s) => T(G(disque(0.0254, -0.28, 0.1535, 'zinc', 'y', [0, 0, 0], L ? 24 : 40), ty([...arc(0, 0, 0.038, 118, 422, 28)], 0.0185, 'zinc', { y: 0.1627, trous: [[0, 0, 0.0155]] }), S.cyl(0.0155, 0.001, 'black', { seg: 20, pos: [0, 0.1536, 0] })), [xp, 0, s * zp], [0, s > 0 ? 0.5 : PI - 0.5, 0])), [0, 0.5, 0]);
  p.n('7', [-1, 1].map((s) => vers(visH(0.0095, 0.0889), [xp + 0.0465, YB - EB - 0.043, s * zp], [1, 0, 0])), [0.16, 0, 0]);
  p.n('10', [-1, 1].flatMap((s) => [1, -1].map((k) => vers(rond(0.0095, 0.002), [xp + k * 0.0438, YB - EB - 0.043, s * zp], [k, 0, 0]))), (i) => [i % 2 ? -0.08 : 0.1, 0, 0]);
  p.n('13', [-1, 1].map((s) => vers(ecrouH(0.0095, 0, { nylon: true }), [xp - 0.0458, YB - EB - 0.043, s * zp], [-1, 0, 0])), [-0.13, 0, 0]);
  p.n('5', [-1, 1].map((s) => T(G(disque(0.0126, YH - 0.036 + 0.0365 - 0.1588 - 0.0, YH - 0.0025, 'zinc', 'y', [0, 0, 0], 24)), [xf, 0, s * zf])), [0, 0.25, 0]);
  p.n('2', [-1, 1].flatMap((s) => [-0.1212, -0.1548].map((y) => T(G(bague(0.0175, 0.013, y - 0.0025, y + 0.0025, U, 'y', [0, 0, 0], 24)), [xf, 0, s * zf]))), (i) => [-0.12, i % 2 ? -0.02 : 0.02, 0]);
  const e = [-1, 1].map((s) => [xf, YH - 0.0095, s * zf]);
  p.n('6', e.map((c, i) => vers(visH(0.00635, 0.0572), [c[0], c[1], c[2] + (i ? 1 : -1) * 0.0225], [0, 0, i ? 1 : -1])), (i) => [0, 0, i ? 0.1 : -0.1]);
  p.n('9', e.flatMap((c, i) => [1, -1].map((k) => vers(rond(0.00635, 0.0016), [c[0], c[1], c[2] + (i ? k : -k) * 0.0208], [0, 0, i ? k : -k]))), (i) => [0, 0, (i < 2 ? -1 : 1) * (i % 2 ? -0.05 : 0.06)]);
  p.n('12', e.map((c, i) => vers(ecrouH(0.00635, 0, { nylon: true }), [c[0], c[1], c[2] - (i ? 1 : -1) * 0.0224], [0, 0, i ? -1 : 1])), (i) => [0, 0, i ? -0.08 : 0.08]);
  // vis de fixation du mât, montées par dessous, et pions
  const vm = PIED.vis;
  p.n('8', vm.map(([x, z]) => vers(visH(0.01905, 0.0445), [x, YH - 0.02, z], [0, -1, 0])), [0, -0.05, 0]); p.n('11', vm.map(([x, z]) => vers(rond(0.01905, 0.0035), [x, YH - 0.0165, z], [0, -1, 0])), [0, -0.025, 0]);
  p.n('3', [-1, 1].map((s) => T(G(disque(0.0047, YH - 0.004, YH + 0.0155, U, 'y', [0, 0, 0], 16)), [-0.691, 0, s * 0.083])), [0, 0.1, 0]);
  return { view: { dir: [-0.75, 0.75, 0.9] } };
}

// ------------------------------------------------ P096 : butée réglable du centreur, boulonnée sur l'âme du pied de mât
const TB96 = [[-0.632, -0.118], [-0.632, -0.172], [-0.676, -0.107], [-0.676, -0.147], [-0.71, -0.13]];
/** Origine : axe du trou, dessous du corps ; butée du côté +Z, en place (P092 la tourne pour l'autre côté). */
export function P096(api, opts = {}) {
  const p = liste(api, opts, ['3']), z = 0.094, e = 0.0127, z1 = 0.208, x0 = -0.5475, g = [];
  const y0 = -0.196, y1 = -0.092;
  g.push(ty([[x0, z], [x0, z1], [x0 - e, z1], [x0 - e, z + e + 0.022], ...arc(x0 - e - 0.022, z + e + 0.022, 0.022, 0, -90, 5).slice(1), [-0.735, z + e], [-0.735, z]], y1 - y0, R, { y: (y0 + y1) / 2 }));
  for (const y of [y0 + 0.0055, y1 - 0.0055]) g.push(ty(conge([[x0 - e + 0.002, z + e - 0.001], [x0 - e + 0.002, z1 - 0.012, 0.012], [x0 - e - 0.02, z1 - 0.004, 0.02], [-0.728, z + e + 0.012, 0.012], [-0.728, z + e - 0.001]], 0).reverse(), 0.0095, R, { y }));
  p('1', g);
  const v = TB96.map(([a, b]) => [a, Math.max(y0 + 0.024, Math.min(y1 - 0.024, b))]);
  p.n('2', v.map(([a, b]) => vers(visH(0.0127, 0.0445), [a, b, z + e + 0.0024], [0, 0, 1])), [0, 0, 0.16]);
  p.n('3', v.flatMap(([a, b]) => [vers(rond(0.0127, 0.0024), [a, b, z + e], [0, 0, 1]), vers(rond(0.0127, 0.0024), [a, b, 0.0812], [0, 0, -1])]), (i) => [0, 0, i % 2 ? -0.06 : 0.09]);
  p.n('4', v.map(([a, b]) => vers(ecrouH(0.0127), [a, b, 0.0788], [0, 0, -1])), [0, 0, -0.12]);
  return { view: { dir: [-0.8, 0.6, 1] } };
}

// ------------------------------------------------ P092 : centreur ouvrant sur son pied de mât
export function P092(api, opts = {}) {
  const p = liste(api, opts), o = { ...opts }, L = Math.hypot(xp - xf, zb - zf), a = Math.atan2(zb - zf, xp - xf), q = {}, c = [];
  api.part('3', poser(api, 'P098', [0, 0, 0], null, o), [0.55, 0, 0]);
  api.part('4', poser(api, 'P116', [0, 0, 0], null, o));
  [-1, 1].forEach((s) => {
    // orifices tournés vers l'arrière et l'extérieur (P092)
    const n = [0, 0, 1], v = poser(api, 'P094', [xf, yv, s * zf], [0, -s * a, 0], { ...o, L, orif: s > 0 ? n : [0, 0, -1], raccorde: true });
    api.part('1', v, [-0.35, 0, s * 0.35], { noLabel: s > 0 });
    api.part('2', s > 0 ? poser(api, 'P096', [0, 0, 0], null, o) : poser(api, 'P096', [0, 2 * -0.144, 0], [PI, 0, 0], o), [0, 0, s * 0.25], { noLabel: s > 0 });
    const M4 = [Math.cos(a), Math.sin(a)], pt = (x, w) => [xf + x * M4[0] - w * M4[1], yv, s * (zf + x * M4[1] + w * M4[0])], d = [-M4[1], 0, s * M4[0]];
    for (const [nom, x] of [['fond', 0.0635], ['tige', 0.2405]]) { const r = jic(pt(x, 0.0615), d, { sort: [0, 1, 0] }); c.push(r.o); q[`ouverture${s > 0 ? 'D' : 'G'}${nom}`] = r.q; }
  });
  p.n('5', c, (i) => [-0.42, 0, (i < 2 ? -1 : 1) * 0.42]);
  const pr = {}; const vue = api.vues;   return { view: { dir: [-0.75, 0.75, 0.85], prises: { ...prisesP098(), ...q, ...pr } } };
}
/** Prises de P098, calculées sans le rebâtir (mêmes positions : même origine). */
export function prisesP098() {
  const p = Object.assign(() => {}, { n: () => {} }), vm = [verinMors(-1, true), verinMors(1, true)], vc = [verinCales(-1, true), verinCales(1, true)];
  const q = raccordsMors(p, {}, vm, vc), X = 0.219, Z = 0.03;
  return { ...q, verrouFond: jic([X, -0.105, Z + 0.0547], [0, 0, 1]).q, verrouTige: jic([X, -0.0356, Z + 0.0547], [0, 0, 1]).q, sortieDebris: { p: [0, -0.205, -0.25], d: [0, 0, -1] } };
}

// ------------------------------------------------ P034 (roues) : boîte du racleur et goulotte à tiroir
/** Origine : axe du trou, dessus de la tôle haute (dessous du corps). 1000 px/m sur la feuille. Tiroir vers +X, sortie vers +Z. */
export function P034std(api, opts = {}) {
  const p = liste(api, opts, ['6','7']), Y = (px) => -(px - 964) * 0.000625, g = [], L = opts.ensemble, A = 0.2005, XF = 0.196;
  const fer = (r, x) => [[x, -r], [x, r], ...arc(0, 0, r, 90, 270, L ? 20 : 40)].reverse();
  // tôle haute et tôle basse en fer à cheval, glissières du tiroir
  g.push(ty(fer(A, XF), 0.009, R, { y: Y(971), trous: [[0, 0, 0.1035], ...[45, 135, 225, 315].map((a) => [0.137 * Math.cos((a * PI) / 180), 0.137 * Math.sin((a * PI) / 180), 0.0066])] }));
  const u = (ri, re) => { const i = arc(0, 0, ri, 90, 270, 24), e = arc(0, 0, re, 90, 270, 30); return [[XF, re], ...e, [XF, -re], [XF, -ri], ...i.slice().reverse(), [XF, ri]].reverse(); };
  g.push(ty(u(0.104, 0.193), 0.009, R, { y: Y(1043) }), ty(u(0.121, A), 0.009, R, { y: Y(1102) }), ty(u(0.1705, 0.1795), Math.abs(Y(1036) - Y(978)) + 0.001, R, { y: Y(1007) }), ty(u(0.143, 0.149), Math.abs(Y(1095) - Y(1050)) + 0.001, R, { y: Y(1072) }));
  for (const s of [-1, 1]) g.push(bloc(XF - 0.024, XF, Y(1095), Y(1037), s * A, s * (A + 0.027), R, 0.002), S.cyl(0.0062, 0.0008, 'black', { seg: 14, pos: [XF - 0.012, Y(1036.6), s * (A + 0.0135)] }), tx([[s * (A - 0.0005), Y(1110)], [s * (A - 0.0095), Y(1110)], [s * (A - 0.0095), Y(978)], [s * (A - 0.0005), Y(978)]][s > 0 ? 'reverse' : 'slice'](), 0.04, R, { x: XF - 0.02 }));
  p('1', g);
  // couvercle : tôle de face, deux ailes de retenue, poignée
  const cv = [bloc(XF + 0.0005, XF + 0.0065, Y(1108), Y(966), -0.229, 0.229, R, 0.001), S.tube([[XF + 0.006, Y(1030), -0.06], [XF + 0.032, Y(1030), -0.06], [XF + 0.045, Y(1030), -0.047], [XF + 0.045, Y(1030), 0.047], [XF + 0.032, Y(1030), 0.06], [XF + 0.006, Y(1030), 0.06]], 0.0062, R, { seg: 40, tension: 0.2, ends: 'none' })];
  for (const s of [-1, 1]) cv.push(ty([[XF + 0.001, s * 0.19], [XF + 0.001, s * 0.1], [XF - 0.05, s * 0.145], [XF - 0.05, s * 0.155]][s > 0 ? 'slice' : 'reverse'](), 0.006, R, { y: Y(1000) }), bloc(XF + 0.006, XF + 0.012, Y(1096), Y(1038), s * 0.2, s * 0.227, R, 0.001));
  p('2', cv, [0.35, 0, 0]);
  const gl = goulotte(1, { y0: Y(1076), rb: 0.2015, y1: Y(1470), rf: 0.14, ys: Y(1285), zs: 0.239 }), t = [];
  for (const s of [-1, 1]) t.push(axeY([], 'y'));   p('3', [gl.g, ...[-1, 1].map((s) => S.cyl(0.006, 0.012, 'zinc', { seg: 14, pos: [0, Y(1076) + 0.003, s * 0.13] }))], [0.1, -0.4, 0]);
  p.n('4', [-1, 1].map((s) => T(G(S.cyl(0.0063, 0.1016, 'zinc', { seg: 18, pos: [0, Y(1040), 0] }), S.ball(0.0032, 'chrome', { pos: [0.0055, Y(1112), 0] }), S.torus(0.0185, 0.0014, 'steel', { axis: 'z', pos: [0, Y(962) + 0.0145, 0] })), [XF - 0.012, 0, s * (A + 0.0135)], [0, s * 0.35, 0])), (i) => [0.05, 0.12, i ? 0.03 : -0.03]);
  const bt = (s) => [ty(rr(0.115, 0.036, 0.017, 6, -0.03, 0), 0.009, R, { y: Y(1116.5) }), bloc(-0.083, -0.02, Y(1123) - 0.013, Y(1123), -0.005, 0.005, R, 0.001), ...[0, 0.0235].map((x) => vers(visH(0.008, 0.02), [x, Y(1124), 0], [0, -1, 0]))].map((o) => T(G(o), [0, 0, s * 0.166]));
  p.n('5', [-1, 1].map((s) => bt(s)), [0, -0.12, 0]);
  // 6 et 7 : le racleur haut, en deux lignes de la liste (dessiné sous le repère 6)
  p('6', S.lathe([[0.1035, Y(1031)], [0.139, Y(1031)], [0.139, Y(1022)], [0.112, Y(1022)], [0.1035, Y(1026)], [0.1035, Y(1031)]], M.caoutchouc, { seg: 48 }), [0, 0.12, 0]);
  p('7', S.lathe([[0.1035, Y(1020)], [0.139, Y(1020)], [0.139, Y(1011)], [0.112, Y(1011)], [0.1035, Y(1015)], [0.1035, Y(1020)]], M.caoutchouc, { seg: 48 }), [0, 0.17, 0]);
  return { view: { dir: [1, -0.5, 0.9], prises: { sortieDebris: gl.sortie } } };
}

// ------------------------------------------------ P032 (roues) : centreur fixe
/** Hauteur des quatre entretoises entre le corps fixe et la boîte du racleur (relevée sur la vue assemblée de P032). */
export const CALE = 0.03;
const PF = { y: -0.0125, x: [-0.283, -0.461], z: 0.144 };
export const PIED_FIXE = { y: PF.y, vis: PF.x.flatMap((x) => [[x, PF.z], [x, -PF.z]]) };
function corpsFixe(leger) {
  const g = [], X0 = -0.17, X1 = 0.182, ZB = 0.337, n = 40;
  // caisson : dessus percé, dessous découpé, face avant à cinq trous
  const lum = [[0.155, -0.27], [-0.14, -0.27], [0.155, 0.295], [-0.14, 0.295]].map(([x, z]) => rr(0.012, 0.048, 0.001, 1, x, z));
  g.push(ty([[X0, -ZB], [X1 - 0.02, -ZB], [X1, -ZB + 0.04], [X1, ZB - 0.04], [X1 - 0.02, ZB], [X0, ZB]], ep, R, { y: H - ep / 2, trous: [[0, 0, TROU], ...lum] }));
  g.push(ty([[X0, -ZB], [X1 - 0.02, -ZB], [X1, -ZB + 0.04], [X1, ZB - 0.04], [X1 - 0.02, ZB], [X0, ZB]], ep, R, { y: ep / 2, trous: [[0, 0, TROU], ...[45, 135, 225, 315].map((a) => [0.137 * Math.cos((a * PI) / 180), 0.137 * Math.sin((a * PI) / 180), 0.0065])] }));
  const jour = [-0.262, -0.131, 0, 0.131, 0.262].map((z) => [z, YT, 0.031]);
  g.push(tx([[-ZB, ep - 0.001], [ZB, ep - 0.001], [ZB, H - ep + 0.001], [-ZB, H - ep + 0.001]], 0.0125, R, { x: 0.152, trous: jour }), bloc(X0 + 0.02, X0 + 0.0325, ep - 0.001, H - ep + 0.001, -ZB, ZB, R));
  for (const s of [-1, 1]) {
    // flanc : talon en pointe vers le bas (profil de P032, vue du haut)
    const fl = conge([[0.19, 0.0, 0.015], [0.19, H - 0.002, 0.015], ...(s > 0 ? [[0.19, 0.196, 0.012], [0.145, 0.196, 0.012], [0.128, H + 0.004, 0.006]] : []), [-0.185, H - 0.004, 0.008], [-0.2, 0.115, 0.012], [-0.262, 0.112, 0], [-0.262, 0.012, 0], [-0.19, 0.006, 0.015], [-0.12, -0.055, 0.02], [-0.02, -0.1, 0.02], [0.03, -0.1, 0.02], [0.1, -0.055, 0.02]], 0, 4).filter((q, i, l) => i === 0 || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 1e-5);
    g.push(tz(fl.reverse(), 0.02, R, { z: s * 0.347, trous: [rr(0.266, 0.108, 0.02, 4, 0, YT), rr(0.016, 0.022, 0.001, 1, -0.215, 0.09), rr(0.016, 0.022, 0.001, 1, -0.215, 0.035)] }));
    // moyeux des axes de 2 po et leurs goussets
    g.push(T(G(bague(0.0513, 0.0256, 0.004, 0.1305, R, 'y', [0, 0, 0], leger ? 28 : 52)), [C.xpf, 0, s * zp]));
    for (const y of [0.108, 0.022]) { const c = conge([[X0 + 0.004, 0.18], [X0 + 0.004, 0.336], [-0.262, 0.336], [-0.29, 0.336, 0.01], [-0.3, 0.245], [-0.262, 0.236, 0.02], [-0.225, 0.2, 0.02]], 0, 3); g.push(ty(s > 0 ? c : mz(c), 0.0165, R, { y })); }
    g.push(bloc(-0.268, -0.256, 0.03, 0.1, s * 0.25, s * 0.336, R), T(vers(S.cyl(0.0068, 0.001, 'black', { seg: 14 }), [0, 0, 0], [1, 0, 0]), [C.xpf + 0.0513, 0.04, s * zp]));
  }
  for (const a of [45, 135, 225, 315]) g.push(T(G(bague(0.0165, 0.0066, -CALE, 0.001, R, 'y', [0, 0, 0], 24)), [0.137 * Math.cos((a * PI) / 180), 0, 0.137 * Math.sin((a * PI) / 180)]));
  g.push(glissieres());
  // semelle du pied de mât, jambes et cornière basse
  const sem = conge([[-0.245, 0.195, 0.02], [-0.47, 0.195, 0.045], [-0.507, 0.165, 0.03], [-0.507, 0, 0]], 0, 6), y0 = PF.y - 0.0085, t = 0.0165, demi = [[-0.36, 0], [-0.36, 0.03], [-0.345, 0.066], [-0.262, 0.07], [-0.24, 0.062], [-0.168, 0.062], [-0.168, 0.195], ...sem];
  g.push(ty(demi, t, R, { y: y0 - t / 2, trous: PF.x.map((x) => [x, PF.z, 0.0098]) }), ty(mz(demi), t, R, { y: y0 - t / 2, trous: PF.x.map((x) => [x, -PF.z, 0.0098]) }));
  for (const x of PF.x) for (const s of [-1, 1]) g.push(ty(rr(0.05, 0.105, 0.012, 4, x, s * 0.119), 0.0085, U, { y: y0 + 0.00425, trous: [[x, s * PF.z, 0.0098]] }));
  g.push(bloc(-0.1755, X0 + 0.021, y0 - t, 0.03, -0.195, 0.195, R));
  const yc = -0.247, z1 = 0.23;
  g.push(tz(conge([[-0.503, yc - 0.07], [-0.503, yc, 0.012], [-0.248, yc, 0.012], [-0.248, yc - 0.07], [-0.2605, yc - 0.064], [-0.2605, yc - 0.0125, 0.006], [-0.4905, yc - 0.0125, 0.006], [-0.4905, yc - 0.064]], 0).reverse(), 2 * z1, R));
  const zz = [[-0.155, y0 - t], [0.155, y0 - t], [0.198, yc], [0.075, yc], [0.022, y0 - 0.075], [-0.022, y0 - 0.075], [-0.075, yc], [-0.198, yc]];
  g.push(tx(conge(zz.map((q, i) => [q[0], q[1], i > 3 && i < 6 ? 0.018 : 0]), 0).reverse(), 0.0125, R, { x: -0.478 }));
  for (const s of [-1, 1]) { const f = conge([[-0.49, y0 - t], [-0.262, y0 - t], [-0.262, yc], [-0.29, yc], [-0.355, y0 - 0.07, 0.02], [-0.395, y0 - 0.07, 0.02], [-0.44, yc], [-0.49, yc]], 0); const o = tz(f, 0.0125, R); g.push(P0(o, s)); }
    return g;
}
/** Jambe latérale inclinée : pied écarté de 40 mm par rapport à la semelle. */
const P0 = (o, s) => { o.updateMatrixWorld(true); const out = []; o.traverse((m) => { if (!m.isMesh) return; const ge = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrixWorld), a = ge.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, a.getZ(i) + s * (0.15 - (a.getY(i) + 0.037) * 0.21)); ge.computeVertexNormals(); out.push(new m.constructor(ge, m.material)); }); return G(out); };
export function P032std(api, opts = {}) {
  const p = liste(api, opts, ['16','17','15']), L = opts.ensemble, o = { ...opts };
  p('4', corpsFixe(L));
  api.part('1', poser(api, 'P034', [0, -CALE, 0], null, o), [0, -0.35, 0]);
  const vm = [verinMors(-1, L), verinMors(1, L)], vc = [verinCales(-1, L), verinCales(1, L)];
  p.n('2', vm.map((v) => v.g), (i) => [0, 0, i ? 0.62 : -0.62]);
  const ax = [-1, 1].map((s) => axeChape(s, CALES.z, CALES.y, CALES.x));
  p.n('3', ax.map((a) => a.axe), [0.12, 0.22, 0.5]); p.n('14', ax.map((a) => a.vis), [0.17, 0.22, 0.5]);
  p.n('5', [-1, 1].map((s) => T(G(S.lathe([[0, -0.053], [0.022, -0.053], [0.0254, -0.0495], [0.0254, 0.1785], [0.022, 0.182], [0, 0.182]], 'zinc', { seg: L ? 24 : 40 })), [C.xpf, 0, s * zp])), [0, 0.3, 0]);
  [-1, 1].forEach((s) => api.part('6', poser(api, 'P036', [0, 0, 0], s > 0 ? null : [0, PI, 0], o), [0, 0, s * 0.45], { noLabel: s > 0 }));
  api.part('7', poser(api, 'P042', [0, YT, -zJ], null, o), [0, 0, -0.75]); api.part('8', poser(api, 'P044', [0, YT, zJ], null, o), [0, 0, 0.75]);
  p.n('9', vc.map((v) => v.g), [0, 0.22, 0.5]);
  const q = raccordsMors(p, { coude: '10', droit: '11' }, vm, vc);
  const b = [-1, 1].map((s) => [C.xpf, 0.04, s * zp]);
  p.n('16', b.map((c) => vers(rond(0.0127, 0.0024), [c[0] - 0.0513, c[1], c[2]], [-1, 0, 0])), [-0.12, 0, 0]); p.n('12', b.map((c) => vers(visH(0.0127, 0.108), [c[0] - 0.0537, c[1], c[2]], [-1, 0, 0])), [-0.2, 0, 0]);
  const y0 = PF.y - 0.025;
  p.n('17', PIED_FIXE.vis.map(([x, z]) => vers(rond(0.01905, 0.0035), [x, y0, z], [0, -1, 0])), [0, -0.04, 0]); p.n('13', PIED_FIXE.vis.map(([x, z]) => vers(visH(0.01905, 0.0445), [x, y0 - 0.0035, z], [0, -1, 0])), [0, -0.08, 0]);
  p.n('15', [45, 135, 225, 315].map((a) => vers(visF(0.0127, 0.0254), [0.137 * Math.cos((a * PI) / 180), -0.009 - CALE, 0.137 * Math.sin((a * PI) / 180)], [0, -1, 0])), [0, -0.42, 0]);
  return { view: { dir: [-0.75, 0.7, 0.9], prises: { ...q, sortieDebris: { p: [0, -0.2006 - CALE, 0.239], d: [0, 0, 1] } } } };
}
