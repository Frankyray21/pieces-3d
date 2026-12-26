// F18 : tête de rotation. Repère du mât ; axe de forage selon Y à X = 0,522.
import { S, THREE, M, G, T, P, PI, rad, fondre, geoDe, repete, rr, arc, conge, tz, tx, ty, bloc, vis, tourne, tuyau, versAxe, soud } from './outils.js';

export const AXE = 0.522;
/** Orifices des moteurs de rotation (point, direction) pour les boyaux. */
export const PM = [];
const X = AXE, tour = (p, m, seg = 56) => tourne(p, m, 'y', [X, 0, 0], seg);
// contour du carter (z, x) d'un côté : semelle, col, épaule du moteur, lobe supérieur
const demi = [[0.0, 0.337], [0.132, 0.337], [0.132, 0.372, 0.03], [0.148, 0.415, 0.02], [0.262, 0.432, 0.018], [0.275, 0.445, 0.02], [0.275, 0.588, 0.022], [0.175, 0.592, 0.02], [0.152, 0.628, 0.02], [0.15, 0.688, 0.014], [0.108, 0.692, 0.02]];
function carter() {
  const m = 'red', g = G();
  const haut = arc(0, X, 0.203, 60, 120, 12);
  const c = conge([...demi, ...haut.map((p) => [...p]), ...demi.slice(1).reverse().map(([z, x, r]) => [-z, x, r])], 0).map(([z, x]) => [x, z]);
  g.add(ty(c, 0.2, m, { y: 1.64, bevel: 0.007 }));
  g.add(tour([[0, 1.448], [0.155, 1.448], [0.165, 1.455], [0.165, 1.505], [0.1615, 1.508], [0.1615, 1.515], [0.165, 1.518], [0.165, 1.545], [0, 1.545]], m), tour([[0, 1.735], [0.137, 1.735], [0.137, 1.768], [0.13, 1.777], [0.052, 1.777], [0.05, 1.77], [0, 1.77]], m));
  // semelle percée, nervures
  g.add(bloc(0.3118, 0.3375, 1.5, 1.775, -0.212, 0.212, m, 0.003), ...[1, -1].flatMap((s) => [ty([[0.336, s * 0.13], [0.336, s * 0.195], [0.375, s * 0.13]], 0.012, m, { y: 1.51 }), ty([[0.336, s * 0.13], [0.336, s * 0.195], [0.375, s * 0.13]], 0.012, m, { y: 1.766 }), soud([[0.338, 1.52, s * 0.134], [0.338, 1.755, s * 0.134]], 0.007)]));
  // bouchons, vis de flasque, plaque
  g.add(vis(arc(X, 0, 0.12, 15, 345, 11).map(([x, z]) => [x, 1.774, z]), 0.0095, { m: 'red', rondelle: false }), T(S.nut(0.024, 0.012, 'zinc', { axis: 'x' }), [0.728, 1.6, 0.05]), T(S.nut(0.024, 0.012, 'zinc', { axis: 'x' }), [0.728, 1.68, -0.05]), T(S.nameplate(0.09, 0.05), [0.6005, 1.64, 0.225], [0, PI / 2, 0]));
  return g;
}
function moteur() {
  const m = 'blackCast';
  return G(tourne([[0, 0.012], [0.05, 0.012], [0.05, 0.05], [0.06, 0.056], [0.0625, 0.062], [0.0625, 0.148], [0.056, 0.16], [0.03, 0.166], [0, 0.167]], m, 'y', undefined, 40), ty(conge([[-0.076, 0, 0.015], [0, 0.058, 0.04], [0.076, 0, 0.015], [0, -0.058, 0.04]]), 0.014, m, { y: 0.007 }), vis([[0.061, 0.014, 0], [-0.061, 0.014, 0]], 0.0127),
    T(S.box(0.036, 0.034, 0.1, m, { r: 0.01 }), [0.046, 0.036, 0]), ...[1, -1].map((s) => T(G(T(S.cyl(0.017, 0.012, m, { axis: 'x', seg: 22 }), [0, 0, 0]), T(S.nut(0.029, 0.014, 'zinc', { axis: 'x' }), [0.012, 0, 0]), T(S.cyl(0.0105, 0.012, 'zinc', { axis: 'x', seg: 16 }), [0.024, 0, 0])), [0.067, 0.036, s * 0.027])), T(S.cyl(0.0125, 0.03, 'steel', { seg: 18 }), [0, -0.015, 0]), T(S.nut(0.016, 0.01, 'zinc'), [0, 0.17, 0]));
}
for (const s of [1, -1]) for (const k of [1, -1]) PM.push({ p: [0.512 + 0.097, 1.776, s * 0.205 + k * 0.027], d: [1, 0, 0] });

export const F18 = (api, { leger = false } = {}) => {
  const pt = (ref, o, e, opt) => api.part(ref, fondre(o), e, opt);
  pt(3, carter(), [0, 0, 0], { labelAt: [0.72, 1.64, 0] });
  // raccord d'usure à huit pans, filetage mâle vers le haut, alésage
  const p8 = (r) => Array.from({ length: 8 }, (_, i) => [X + r * Math.cos(((i + 0.5) * PI) / 4), r * Math.sin(((i + 0.5) * PI) / 4)]);
  pt(1, G(ty(p8(0.078), 0.06, 'gunmetal', { y: 1.392, bevel: 0.003, trous: [[X, 0, 0.044]] }), tour([[0.04, 1.42], [0.071, 1.42], [0.0735, 1.424], [0.0735, 1.441], [0.06, 1.442], ...Array.from({ length: 9 }, (_, i) => [[0.0585 - i * 0.0006, 1.446 + i * 0.006], [0.0555 - i * 0.0006, 1.449 + i * 0.006]]).flat(), [0.04, 1.5]], 'gunmetal'), tour([[0.044, 1.3622], [0.044, 1.3622], [0.036, 1.42], [0.0, 1.421]].reverse(), 'darkSteel')), [0, -0.42, 0]);
  pt(2, tour([[0.079, 1.4425], [0.163, 1.4425], [0.165, 1.4435], [0.165, 1.4465], [0.12, 1.4478], [0.079, 1.4478], [0.079, 1.4425]], 'red'), [0, -0.2, 0]);
  for (const s of [1, -1]) pt(4, T(moteur(), [0.512, 1.74, s * 0.205]), [0, 0.32, s * 0.06], { noLabel: s < 0 });
  // raccord tournant d'eau et d'air : corps, méplats, vis de presse-étoupe, carré percé
  pt(6, G(tour([[0, 1.77], [0.048, 1.77], [0.048, 1.79], [0.076, 1.792], [0.081, 1.797], [0.081, 1.94], [0.076, 1.946], [0.05, 1.947], [0.046, 1.957], [0, 1.957]], 'red'), T(S.box(0.066, 0.13, 0.066, 'red', { r: 0.007 }), [X, 2.015, 0]), vis(arc(X, 0, 0.064, 0, 315, 7).map(([x, z]) => [x, 1.946, z]), 0.0095, { m: 'zinc', rondelle: false }), ...[0, 1, 2, 3].map((k) => { const a = (k * PI) / 2 + PI / 4; return T(S.box(0.004, 0.05, 0.05, 'steel', { r: 0.001 }), [X + Math.cos(a) * 0.0795, 1.83, Math.sin(a) * 0.0795], [0, -a, 0]); }), T(S.cyl(0.0125, 0.0014, 'darkSteel', { axis: 'x', seg: 18 }), [X + 0.0336, 2.0, 0])), [0, 0.45, 0]);
  pt(7, T(G(T(S.nut(0.06, 0.02, 'zinc', { axis: 'z' }), [0, 0, 0]), T(S.cyl(0.0225, 0.03, 'zinc', { axis: 'z', seg: 24 }), [0, 0, 0.024]), T(S.cyl(0.024, 0.014, 'zinc', { axis: 'z', seg: 24 }), [0, 0, -0.014])), [X, 2.035, -0.044], [0, PI, 0]), [0, 0.5, -0.18]);
  pt(5, T(G(T(S.nut(0.024, 0.014, 'zinc'), [0, 0.007, 0]), tuyau([[0, 0.012, 0], [0, 0.03, 0], [0, 0.03, -0.034]], 0.0085, 'zinc', { rc: 0.012 }), T(S.nut(0.02, 0.01, 'zinc', { axis: 'z' }), [0, 0.03, -0.03]), T(S.cyl(0.0061, 0.016, 'zinc', { axis: 'z', seg: 12 }), [0, 0.03, -0.042])), [X, 2.08, 0]), [0, 0.62, 0]);
  const b = [], r = []; for (const s of [1, -1]) for (const y of [1.525, 1.58, 1.6375, 1.695, 1.75]) { r.push(versAxe([0.3375, y, s * 0.185], [1, 0, 0])); b.push(versAxe([0.342, y, s * 0.185], [1, 0, 0])); }
  repete(api, 9, geoDe(S.bolt(0.0191, 0.0635, 'zinc', { washer: false })), M.boulon, b, [0.3, 0, 0], { leger });
  repete(api, 8, geoDe(T(S.ring(0.0165, 0.0101, 0.004, 'zinc', { seg: 24 }), [0, 0.002, 0])), M.boulon, r, [0.2, 0, 0], { leger });
  return { view: { dir: [1, 0.55, 0.85] } };
};
