// F11 : réservoir hydraulique et ses accessoires ; F12 : pompe à eau et son moteur. Repère de la machine.
import { S, cordonRond, THREE, M, G, T, P, PI, rad, V, fondre, rr, arc, conge, tz, tx, ty, bloc, pliage, vis, visDir, tourne, soud, tuyau, boyauPts, vanne, coude, versAxe, barre, autocollant } from './outils.js';
import { mat } from '../../viewer/materials.js';
import { collier } from './chassis.js';

// Pan incliné du réservoir : de (-1,82 ; 1,58) à (-1,50 ; 0,87)
const H = [-1.822, 1.58], B = [-1.503, 0.872], Lp = Math.hypot(B[0] - H[0], B[1] - H[1]), aP = Math.atan2(B[1] - H[1], B[0] - H[0]);
/** Repère du pan : X descend la pente, Y sort du réservoir. */
const pan = (o, u, z, n = 0) => T(G(o), [H[0] + u * Math.cos(aP) - n * Math.sin(aP), H[1] + u * Math.sin(aP) + n * Math.cos(aP), z], [0, 0, aP]);
const contour = [[-2.352, 1.58, 0.03], [H[0], H[1], 0.02], [B[0], B[1], 0.02], [-1.503, 0.822, 0.012], [-2.15, 0.822], [-2.352, 0.87, 0.03]];

function cuve() {
  const m = 'red', c = conge(contour, 0, 6);
  const g = G(tz(c.slice().reverse(), 0.988, m, { z: -0.006 }), ...[-0.503, 0.49].map((z) => tz(conge(contour.map(([x, y, r]) => [x + (x < -1.9 ? -0.006 : 0.006), y + (y > 1.2 ? 0.005 : -0.003), r ?? 0]), 0, 6).slice().reverse(), 0.0064, m, { z })));
  // couvercle à bords rabattus et boulonné
  g.add(bloc(-2.37, -1.805, 1.579, 1.586, -0.515, 0.503, m, 0.003), bloc(-2.372, -2.366, 1.553, 1.585, -0.515, 0.503, m, 0.002));
  g.add(vis([-0.485, 0.47].flatMap((z) => [-2.33, -2.21, -2.09, -1.97, -1.85].map((x) => [x, 1.586, z])), 0.0095), vis([-0.24, 0.0, 0.24].map((z) => [-2.345, 1.586, z]), 0.0095));
  // étriers des phares, plats soudés du dessus, renforts horizontaux des flancs
  for (const z of [-0.41, 0.4]) g.add(T(tx(pliage([[-0.0475, 0], [-0.0475, 0.082], [0.0475, 0.082], [0.0475, 0]], 0.006, 0.012), 0.085, m), [-1.923, 1.586, z]), soud([[-1.965, 1.587, z - 0.05], [-1.88, 1.587, z - 0.05]], 0.006), soud([[-1.965, 1.587, z + 0.05], [-1.88, 1.587, z + 0.05]], 0.006));
  for (const y of [0.93, 1.47]) g.add(bloc(-2.352, -1.98, y - 0.028, y + 0.028, 0.493, 0.502, m, 0.002));
  // tubes carrés du flanc gauche : appuis des colliers et des filtres
  for (const [x, y] of [[-2.335, 1.49], [-1.845, 1.49]]) g.add(T(S.box(0.07, 0.075, 0.13, m, { r: 0.007 }), [x, y - 0.0, -0.565]));
  for (const x of [-2.09, -1.69]) g.add(T(S.box(0.055, 0.06, 0.028, m, { r: 0.004 }), [x, 0.875, -0.52]));
  // panneaux de visite et cornières du pan incliné
  for (const [u, z, l, h] of [[0.1, -0.35, 0.05, 0.13], [0.1, 0.45, 0.05, 0.13], [0.14, -0.13, 0.05, 0.12]]) g.add(pan(T(S.box(l, 0.006, h, m, { r: 0.002 }), [0, 0.003, 0]), u, z), pan(vis([[0, 0.006, -h * 0.36], [0, 0.006, h * 0.36]], 0.0095), u, z));
  for (const [u, z] of [[0.17, -0.36], [0.36, -0.1], [0.46, -0.36], [0.72, -0.1]]) g.add(pan(G(T(S.box(0.04, 0.006, 0.12, m, { r: 0.002 }), [0, 0.003, 0]), vis([[0, 0.006, -0.04], [0, 0.006, 0.04]], 0.008)), u, z));
  // tablette de la pompe à eau : plat, gousset, patte percée ; et support de la vanne
  g.add(bloc(-1.745, -1.478, 1.398, 1.405, 0.02, 0.44, m, 0.002), tz([[-1.735, 1.398], [-1.672, 1.262], [-1.655, 1.262], [-1.5, 1.398]], 0.007, m, { z: 0.415 }), tz([[-1.735, 1.398], [-1.672, 1.262], [-1.655, 1.262], [-1.5, 1.398]], 0.007, m, { z: 0.035 }),
    tx([[0.31, 1.4], [0.36, 1.4], [0.36, 1.335], ...arc(0.335, 1.335, 0.025, 0, -180, 8), [0.31, 1.335]], 0.007, m, { x: -1.504, trous: [[0.335, 1.335, 0.01]] }));
  g.add(pan(T(S.box(0.05, 0.03, 0.006, m), [0, 0.015, 0]), 0.4, 0.3), pan(T(S.box(0.05, 0.03, 0.006, m), [0, 0.015, 0]), 0.4, 0.382));
  // manchons soudés des aspirations, retours et vidange ; anneaux d'arrimage
  for (const [x, y, r] of [[-1.955, 0.937, 0.036], [-1.79, 0.937, 0.036], [-1.6, 1.06, 0.022], [-1.84, 1.1, 0.026], [-1.865, 1.22, 0.022]]) g.add(T(S.shell(r, r * 0.76, 0.035, m, { axis: 'z', seg: 28 }), [x, y, 0.508]), P(cordonRond(r, 0.004, m, { axis: 'z' }), [x, y, 0.497]));
  for (const y of [1.17, 1.32]) g.add(T(S.cyl(0.022, 0.02, m, { axis: 'z', seg: 24 }), [-1.76, y, 0.505]));
  // pattes d'assise boulonnées au plancher et vidange
  g.add(tx(pliage([[-0.02, 0.818], [-0.24, 0.818]], 0.008), 0.05, m, { x: -1.6 }), bloc(-1.565, -1.555, 0.742, 0.822, 0.13, 0.35, m, 0.002), vis([[-1.555, 0.775, 0.19], [-1.555, 0.775, 0.3]], 0.0143, { axis: 'x' }), T(S.nut(0.04, 0.022, 'zinc'), [-1.955, 0.812, 0]));
  g.add(vis([[-1.95, 1.592, 0.02]], 0.0127), T(tourne([[0, 0], [0.036, 0], [0.036, 0.012], [0.03, 0.016], [0, 0.018]], 'black', 'y', undefined, 28), [-1.86, 1.586, 0.17]));
  return g;
}
/** Filtre à air comprimé : tête à deux brides taraudées, cuve conique nervurée. */
function filtre(m, yb, repere) {
  const yt = 1.428, g = G(
    T(tourne([[0, yb], [0.045, yb], [0.052, yb + 0.008], [0.06, yb + 0.1], [0.07, yt - 0.02], [0.074, yt - 0.018], [0.074, yt + 0.0], [0.077, yt + 0.002], [0.077, yt + 0.022], [0.072, yt + 0.045], [0.062, yt + 0.085], [0.046, yt + 0.115], [0.028, yt + 0.125], [0, yt + 0.126]], m, 'y', undefined, 44)),
    T(S.box(0.1, 0.076, 0.082, m, { r: 0.014 }), [0, 1.49, 0]), ...[-1, 1].map((s) => T(S.shell(0.047, 0.026, 0.034, m, { axis: 'x', seg: 36 }), [s * 0.066, 1.49, 0])),
    ...Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 2 * PI + 0.3; return barre([Math.cos(a) * 0.05, yb + 0.02, Math.sin(a) * 0.05], [Math.cos(a) * 0.0705, yt - 0.02, Math.sin(a) * 0.0705], 0.0035, m, 8); }),
    T(S.nut(0.03, 0.014, 'brass'), [0, yb - 0.004, 0]),
  );
  if (repere) g.add(T(S.box(0.044, 0.032, 0.036, m, { r: 0.005 }), [0, 1.57, 0])); else g.add(T(S.cyl(0.02, 0.012, m, { seg: 20 }), [0, 1.558, 0]));
  return g;
}
const cartouche = (y0, y1) => { const n = 30; const c = Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * 2 * PI, r = i % 2 ? 0.035 : 0.04; return [r * Math.cos(a), r * Math.sin(a)]; }); return G(T(ty(c, y1 - y0 - 0.03, 'cream'), [0, (y0 + y1) / 2, 0]), ...[y0 + 0.007, y1 - 0.007].map((y) => T(S.cyl(0.041, 0.014, M.nylon, { seg: 30 }), [0, y, 0])), T(S.nut(0.022, 0.014, 'brass'), [0, y0 - 0.006, 0]), T(S.cyl(0.02, 0.012, M.nylon, { seg: 20 }), [0, y1 + 0.005, 0])); };

export const ASPI = { a: [-1.5865, 0.937, 0.7], b: [-1.588, 0.937, 0.565] };   // face de sortie des vannes 1 et 31, vers les pompes

/** Point et direction du repère d'une pièce posée sur le pan incliné (u, hauteur, z), dans la machine. */
export const pointPan = ([u, n, z], [a, c, e]) => [[H[0] + u * Math.cos(aP) - n * Math.sin(aP), H[1] + u * Math.sin(aP) + n * Math.cos(aP), z], [a * Math.cos(aP) - c * Math.sin(aP), a * Math.sin(aP) + c * Math.cos(aP), e]];

export const F11 = (api) => {
  const pt = (ref, o, e, opt) => api.part(ref, fondre(o), e, opt);
  pt(36, cuve(), [0, 0, 0], { labelAt: [-1.95, 1.6, 0.25] });
  // ---- air comprimé, flanc gauche
  const zf = -0.7;
  pt(7, T(filtre('red', 1.036, true), [-1.985, 0, zf]), [0.15, 0, -0.45]);
  pt(3, T(filtre('blackCast', 1.126, false), [-2.207, 0, zf]), [-0.15, 0, -0.45]);
  pt(9, T(cartouche(1.12, 1.42), [-1.985, 0, zf]), [0.15, 0.6, -0.45]);
  pt(4, T(cartouche(1.2, 1.42), [-2.207, 0, zf]), [-0.15, 0.6, -0.45]);
  pt(5, T(G(T(S.nut(0.07, 0.022, 'zinc', { axis: 'x' }), [-0.006, 0, 0]), T(S.cyl(0.029, 0.03, 'zinc', { axis: 'x', seg: 24 }), [-0.022, 0, 0]), T(S.ring(0.031, 0.02, 0.006, 'zinc', { axis: 'x' }), [0.008, 0, 0])), [-2.106, 1.49, zf]), [-0.03, 0.25, -0.45]);
  pt(6, T(G(T(S.nut(0.078, 0.026, 'zinc', { axis: 'x' }), [0, 0, 0]), T(S.cyl(0.029, 0.03, 'zinc', { axis: 'x', seg: 24 }), [0.018, 0, 0])), [-2.08, 1.49, zf]), [0.03, 0.4, -0.45]);
  for (const [i, x] of [-2.335, -1.845].entries()) pt(2, G(T(collier(0.026, 0.125, 0.05, 'blue'), [x, 1.49, zf]), i ? tuyau([[-1.905, 1.49, zf], [-1.7, 1.49, zf], [-1.672, 1.42, zf + 0.01]], 0.0255, 'black', { rc: 0.075, radial: 18 }) : null), [i ? 0.5 : -0.4, 0.05, -0.45], { noLabel: i > 0 });
  pt(1, G(T(vanne(0.052, { angle: 0 }), [-2.45, 1.49, zf], [0, PI, 0]), T(S.cyl(0.026, 0.13, 'black', { axis: 'x', seg: 24 }), [-2.345, 1.49, zf])), [-0.75, 0.1, -0.45]);
  for (const [i, [x, y]] of [[-1.985, 1.036], [-2.207, 1.126]].entries()) pt(8, T(G(T(vanne(0.0127, { angle: 0.0 }), null, [0, 0, -PI / 2]), T(S.nut(0.02, 0.014, 'brass'), [0, 0.02, 0])), [x, y - 0.03, zf]), [i ? -0.15 : 0.15, -0.35, -0.5], { noLabel: i > 0 });
  // ---- arrivée d'eau au bas du flanc gauche
  const ze = -0.56, ye = 0.875;
  pt(10, T(G(T(S.cyl(0.02, 0.075, 'castAlu', { axis: 'x', seg: 20 }), [0, 0, 0]), T(S.nut(0.044, 0.016, 'castAlu', { axis: 'x' }), [-0.037, 0, 0]), T(S.nut(0.044, 0.016, 'castAlu', { axis: 'x' }), [0.037, 0, 0]), tourne([[0, 0], [0.036, 0.012], [0.041, 0.018], [0.041, 0.026], [0.032, 0.032], [0.028, 0.04], [0.02, 0.092], [0.014, 0.102], [0, 0.104]], 'castAlu', 'y', undefined, 32), T(S.cyl(0.016, 0.05, 'castAlu', { axis: 'z', seg: 18 }), [0.01, -0.012, -0.03], [0.6, 0, 0]), T(S.nut(0.018, 0.01, 'zinc'), [0, 0.107, 0]), vis(arc(0, 0, 0.036, 0, 300, 5).map(([x, z]) => [x, 0.026, z]), 0.005, { rondelle: false })), [-1.866, ye, ze]), [0, 0.1, -0.35]);
  pt(13, T(collier(0.0165, 0.075, 0.04, 'blue'), [-2.09, ye, ze]), [-0.05, 0, -0.35]);
  pt(13, G(T(collier(0.0165, 0.075, 0.04, 'blue'), [-1.69, ye, ze]), T(S.cyl(0.0165, 0.215, 'black', { axis: 'x', seg: 18 }), [-1.725, ye, ze]), T(S.cyl(0.0165, 0.18, 'black', { axis: 'x', seg: 18 }), [-1.995, ye, ze]), T(S.nut(0.042, 0.02, 'zinc', { axis: 'x' }), [-1.622, ye, ze])), [0.08, 0, -0.35], { noLabel: true });
  pt(14, G(T(vanne(0.0254), [-2.27, ye, ze - 0.055], [-0.7, PI, 0]), tuyau([[-2.08, ye, ze], [-2.12, ye, ze], [-2.16, ye, ze - 0.055], [-2.25, ye, ze - 0.055]], 0.0165, 'black', { rc: 0.03 })), [-0.4, 0, -0.35]);
  pt(14, G(T(vanne(0.0254), [-2.27, ye + 0.095, ze - 0.055], [-0.7, PI, 0]), tuyau([[-2.18, ye + 0.0, ze - 0.055], [-2.18, ye + 0.095, ze - 0.055], [-2.25, ye + 0.095, ze - 0.055]], 0.0165, 'black', { rc: 0.045 })), [-0.4, 0.15, -0.35], { noLabel: true });
  // ---- boîtes de sortie, sonde de niveau
  const boite = () => G(tourne([[0.056, 0.0], [0.061, 0.0], [0.061, 0.074], [0.057, 0.078], [0, 0.078]], 'castAlu', 'y', undefined, 44), T(S.nut(0.03, 0.012, 'zinc'), [0, 0.082, 0]), T(S.cyl(0.0095, 0.022, 'black', { seg: 14 }), [0, 0.096, 0]), S.ring(0.063, 0.05, 0.006, 'castAlu', { axis: 'y' }), vis([[0.044, 0.078, 0], [-0.044, 0.078, 0]], 0.005, { rondelle: false }));
  pt(11, T(boite(), [-1.75, 1.14, -0.507], [-PI / 2, 0, 0]), [0.25, 0, -0.35]);
  pt(11, pan(boite(), 0.135, 0.0, 0.0), [0.35, 0.35, -0.1], { noLabel: true });
  pt(12, T(G(T(S.cyl(0.011, 0.06, 'zinc', { seg: 16 }), [0, -0.03, 0]), T(S.nut(0.034, 0.014, 'zinc'), [0, 0.006, 0]), T(S.cyl(0.013, 0.034, 'plastic', { seg: 18 }), [0, 0.03, 0]), T(S.cyl(0.003, 0.03, 'black', { seg: 8 }), [0, 0.055, 0])), [-1.75, 1.14, -0.508], [-PI / 2, 0, 0]), [0.25, 0, -0.15]);
  // ---- dessus : phares, distributeur de translation, toit de protection
  for (const [i, z] of [-0.41, 0.4].entries()) pt(15, T(G(
    tourne([[0, -0.062], [0.012, -0.062], [0.03, -0.05], [0.045, -0.022], [0.0465, 0], [0.043, 0.004], [0, 0.004]], 'black', 'x', undefined, 36), T(tourne([[0, 0.004], [0.041, 0.004], [0.038, 0.009], [0.02, 0.014], [0, 0.0155]], 'lamp', 'x', undefined, 36)), T(S.torus(0.0445, 0.0035, 'chrome', { axis: 'x' }), [0.003, 0, 0]),
    T(tx(pliage([[-0.052, 0.0], [-0.052, -0.05], [0.052, -0.05], [0.052, 0.0]], 0.004, 0.02), 0.022, 'black'), [-0.022, 0, 0]), T(S.bolt(0.008, 0.02, 'zinc'), [-0.022, -0.046, 0]), ...Array.from({ length: 5 }, (_, k) => T(S.ring(0.038 - k * 0.0045, 0.02 - k * 0.002, 0.0022, 'black', { axis: 'x' }), [-0.034 - k * 0.006, 0, 0]))), [-1.885, 1.7225, z]), [0.15, 0.35, i ? 0.1 : -0.1], { noLabel: i > 0 });
  pt(16, translation(), [-0.45, 0.35, 0]);
  const toit = G();
  toit.add(tz(pliage([[-2.281, 1.803], [-2.281, 1.829], [-2.074, 1.829]], 0.006, 0.008), 0.554, 'red', { z: -0.168 }));
  for (const z of [-0.402, 0.062]) toit.add(bloc(-2.205, -2.148, 1.594, 1.827, z - 0.005, z + 0.005, 'red', 0.002), bloc(-2.205, -2.199, 1.594, 1.827, z - 0.02, z + 0.02, 'red', 0.002), bloc(-2.225, -2.125, 1.586, 1.595, z - 0.045, z + 0.045, 'red', 0.003), vis([[-2.21, 1.595, z - 0.032], [-2.14, 1.595, z + 0.032]], 0.0127), soud([[-2.205, 1.596, z - 0.006], [-2.148, 1.596, z - 0.006]], 0.007));
  for (const z of [-0.402, 0.062]) toit.add(tuyau([[-2.15, 1.66, z], [-2.27, 1.66, z], [-2.27, 1.826, z]], 0.0065, 'red', { rc: 0.02 }));
  pt(17, toit, [-0.05, 0.75, 0]);
  // ---- arrière : panneau électrique, transformateur (faces nues au manuel ; autocollant, voyants et boutons des photos)
  pt(18, panneau(), [-0.65, 0, 0], { labelAt: [-2.33, 1.5, -0.4] });
  pt(19, G(T(S.box(0.127, 0.2, 0.127, 'lightGrey', { r: 0.006 }), [-2.418, 1.05, 0.32]), T(S.box(0.1, 0.17, 0.003, 'lightGrey'), [-2.418, 1.05, 0.385]), ...[0, 1, 2, 3, 4].map((k) => bloc(-2.483, -2.481, 1.0 + k * 0.018, 1.006 + k * 0.018, 0.275, 0.365, 'rubber')), vis([[-2.4815, 1.13, 0.27], [-2.4815, 1.13, 0.37], [-2.4815, 0.97, 0.27], [-2.4815, 0.97, 0.37]], 0.006, { axis: '-x', rondelle: false }), T(S.cyl(0.011, 0.04, 'black', { seg: 14 }), [-2.418, 0.935, 0.32])), [-0.65, -0.1, 0.25]);
  // ---- réservoir d'huile du marteau (flanc droit) et sa pompe
  pt(26, G(bloc(-2.343, -1.968, 1.068, 1.514, 0.512, 0.687, 'black', 0.012), bloc(-2.343, -1.968, 1.021, 1.558, 0.503, 0.51, 'black', 0.002), vis([[-2.29, 1.536, 0.51], [-2.02, 1.536, 0.51], [-2.29, 1.043, 0.51], [-2.02, 1.043, 0.51]], 0.0127, { axis: 'z' }), T(S.shell(0.045, 0.034, 0.012, 'black', { seg: 32 }), [-2.265, 1.519, 0.61]), T(S.box(0.09, 0.01, 0.09, 'black', { r: 0.003 }), [-2.012, 1.518, 0.637]), T(autocollant(0.13), [-2.155, 1.3, 0.6885])), [0, 0, 0.45]);
  pt(22, T(G(tourne([[0, 0], [0.034, 0], [0.034, 0.012], [0.041, 0.014], [0.041, 0.022], [0.046, 0.024], [0.046, 0.058], [0.04, 0.066], [0, 0.068]], 'plastic', 'y', undefined, 36), ...Array.from({ length: 18 }, (_, k) => { const a = (k / 18) * 2 * PI; return T(S.box(0.006, 0.032, 0.008, 'plastic'), [Math.cos(a) * 0.047, 0.041, Math.sin(a) * 0.047], [0, -a, 0]); }), T(S.shell(0.028, 0.026, 0.09, 'zinc', { seg: 24 }), [0, -0.045, 0])), [-2.265, 1.52, 0.61]), [-0.15, 0.3, 0.45]);
  const px = -2.012, pz = 0.637;
  pt(20, T(G(T(S.cyl(0.016, 0.42, 'zinc', { seg: 20 }), [0, 1.33, 0]), T(S.cyl(0.02, 0.05, 'zinc', { seg: 20 }), [0, 1.12, 0]), T(S.box(0.06, 0.05, 0.05, 'castAlu', { r: 0.006 }), [0, 1.55, 0]), T(S.nut(0.03, 0.02, 'zinc', { axis: 'x' }), [0.04, 1.55, 0]), T(S.nut(0.05, 0.022, 'zinc'), [0, 1.586, 0]),
    tourne([[0.0, 1.6], [0.026, 1.6], [0.026, 1.605], [0.0275, 1.608], [0.0275, 1.722], [0.026, 1.725], [0, 1.725]], 'castAlu', 'y', undefined, 32), T(S.box(0.074, 0.018, 0.074, 'castAlu', { r: 0.005 }), [0, 1.6, 0]), T(S.box(0.074, 0.02, 0.074, 'castAlu', { r: 0.005 }), [0, 1.73, 0]), T(S.box(0.062, 0.062, 0.062, 'castAlu', { r: 0.008 }), [0, 1.77, 0]), tourne([[0, 1.8], [0.017, 1.8], [0.017, 1.815], [0.009, 1.828], [0.009, 1.842], [0.005, 1.848], [0, 1.848]], 'zinc', 'y', undefined, 20),
    ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].flatMap(([a, b]) => [T(S.cyl(0.0042, 0.16, 'zinc', { seg: 10 }), [a * 0.03, 1.665, b * 0.03]), T(S.nut(0.012, 0.007, 'zinc'), [a * 0.03, 1.744, b * 0.03])]),
    T(S.nut(0.026, 0.016, 'zinc', { axis: 'x' }), [0.04, 1.775, 0]), tuyau([[-0.03, 1.77, -0.01], [-0.052, 1.77, -0.012], [-0.056, 1.775, -0.0125]], 0.008, 'zinc'), T(S.torus(0.011, 0.003, 'zinc', { axis: 'x' }), [0, 1.858, 0])), [px, 0, pz]), [0.1, 0.4, 0.45]);
  pt(21, T(G(tourne([[0, 0], [0.018, 0], [0.018, 0.018], [0.027, 0.02], [0.027, 0.046], [0.034, 0.05], [0.034, 0.092], [0.028, 0.098], [0, 0.1]], 'castAlu', 'y', undefined, 32), T(S.cyl(0.011, 0.085, 'castAlu', { axis: 'x', seg: 18 }), [0.012, 0.034, 0]), T(S.nut(0.026, 0.014, 'zinc', { axis: 'x' }), [0.052, 0.034, 0]), T(S.cyl(0.006, 0.03, 'zinc', { seg: 12 }), [0, -0.014, 0])), [-2.112, 1.7, 0.64]), [-0.1, 0.55, 0.45]);
  pt(23, T(G(tourne([[0, 0], [0.026, 0], [0.028, 0.004], [0.028, 0.022], [0.025, 0.024], [0, 0.024]], 'black', 'z', undefined, 32), T(cadran(0.0245, 100, 5), [0, 0, 0.0245]), T(S.cyl(0.005, 0.02, 'brass', { axis: '-z', seg: 10 }), [0, 0, -0.008])), [-2.112, 1.738, 0.672]), [-0.1, 0.55, 0.65]);
  pt(24, T(G(T(S.box(0.013, 0.285, 0.022, 'zinc', { r: 0.002 }), [-0.006, 0, 0]), T(S.box(0.004, 0.21, 0.01, 'glass'), [-0.0135, 0, 0]), T(S.box(0.003, 0.12, 0.0085, 'lampAmber'), [-0.0137, -0.04, 0]), vis([[-0.0125, 0.127, 0], [-0.0125, -0.127, 0]], 0.0095, { axis: '-x', rondelle: false })), [-2.343, 1.29, 0.588]), [-0.3, 0, 0.45]);
  pt(25, T(G(T(vanne(0.019), null, [0, PI / 2, -PI / 2]), T(S.nut(0.03, 0.016, 'brass'), [0, 0.03, 0])), [-2.08, 1.02, 0.6]), [0, -0.35, 0.45]);
  pt(27, G(T(S.nut(0.024, 0.07, 'black'), [-1.945, 1.45, 0.637]), T(S.nut(0.018, 0.012, 'zinc'), [-1.945, 1.41, 0.637]), T(S.nut(0.018, 0.014, 'zinc'), [-1.945, 1.492, 0.637]), tuyau([[-1.965, 1.55, 0.637], [-1.945, 1.55, 0.637], [-1.945, 1.485, 0.637]], 0.007, 'zinc', { rc: 0.012 })), [0.28, 0.25, 0.45]);
  // ---- flanc droit : niveau d'huile, filtre et collecteur de retour, aspirations
  const zs = 0.497;
  pt(28, T(G(T(S.box(0.026, 0.16, 0.012, 'plastic', { r: 0.005 }), [0, 0, 0.006]), T(S.box(0.013, 0.1, 0.004, 'glass', { r: 0.0015 }), [0, 0, 0.0125]), vis([[0, 0.066, 0.012], [0, -0.066, 0.012]], 0.0095, { axis: 'z', rondelle: false }), T(S.box(0.002, 0.07, 0.002, 'red'), [0, 0, 0.0125])), [-1.928, 1.394, zs]), [0, 0, 0.35]);
  pt(29, T(G(tourne([[0, 0], [0.046, 0], [0.048, 0.004], [0.048, 0.02], [0.03, 0.026], [0.024, 0.048], [0, 0.05]], 'castAlu', 'y', undefined, 36), T(S.cyl(0.02, 0.1, 'castAlu', { axis: 'x', seg: 22 }), [0, 0.024, 0]), T(S.nut(0.044, 0.018, 'castAlu', { axis: 'x' }), [0.045, 0.024, 0]), T(S.nut(0.044, 0.018, 'castAlu', { axis: 'x' }), [-0.045, 0.024, 0]), T(S.cyl(0.019, 0.05, 'zinc', { axis: 'z', seg: 20 }), [0, 0.024, -0.03]), T(S.nut(0.024, 0.02, 'zinc', { axis: 'x' }), [0.066, 0.024, 0])), [-1.722, 1.412, 0.536]), [0.1, 0.25, 0.4]);
  pt(30, T(G(tourne([[0, -0.148], [0.02, -0.148], [0.036, -0.14], [0.0445, -0.122], [0.045, -0.115], [0.045, -0.006], [0.043, 0], [0, 0]], 'white', 'y', undefined, 40), T(S.ring(0.0455, 0.04, 0.012, 'white'), [0, -0.006, 0])), [-1.722, 1.41, 0.536]), [0.1, -0.05, 0.45]);
  // collecteur de retour : bloc rectangulaire noir ; raccords sous le bloc (photos)
  pt(32, G(bloc(-1.66, -1.335, 1.205, 1.265, 0.525, 0.585, 'blackCast', 0.004), T(S.nut(0.042, 0.03, 'zinc', { axis: 'x' }), [-1.672, 1.235, 0.555]), tuyau([[-1.685, 1.235, 0.555], [-1.76, 1.235, 0.555], [-1.76, 1.235, 0.5]], 0.017, 'zinc', { rc: 0.03 }), ...Array.from({ length: 6 }, (_, k) => G(T(S.nut(0.022, 0.012, 'zinc'), [-1.62 + k * 0.048, 1.199, 0.555]), T(S.cyl(0.008, 0.018, 'zinc', { seg: 12 }), [-1.62 + k * 0.048, 1.186, 0.555])))), [0.35, -0.05, 0.45]);
  pt(1, G(tuyau([[-1.955, 0.937, 0.5], [-1.955, 0.937, 0.7], [-1.69, 0.937, 0.7]], 0.0255, 'black', { rc: 0.05, radial: 18 }), T(vanne(0.05, { angle: 0.0 }), [-1.645, 0.937, 0.7], [PI / 2, 0, 0])), [0, -0.05, 0.5]);
  pt(31, G(tuyau([[-1.79, 0.937, 0.5], [-1.79, 0.937, 0.565], [-1.68, 0.937, 0.565]], 0.0255, 'black', { rc: 0.045, radial: 18 }), T(vanne(0.04, { angle: 0.0 }), [-1.635, 0.937, 0.565], [PI / 2, 0, 0])), [0.25, -0.15, 0.35]);
  // ---- pan incliné : refroidisseur, vanne ASCO, pompe à eau
  pt(34, pan(refroidisseur(), 0.56, 0.146, 0.0), [0.5, 0.05, 0]);
  pt(33, T(G(T(S.box(0.026, 0.024, 0.026, 'brass', { r: 0.003 }), [0, 0, 0]), T(S.nut(0.02, 0.012, 'brass', { axis: 'z' }), [0, 0, 0.018]), T(S.nut(0.02, 0.012, 'brass', { axis: 'z' }), [0, 0, -0.018]), T(S.cyl(0.018, 0.034, M.vert, { seg: 22 }), [0, 0.028, 0]), T(S.box(0.024, 0.02, 0.022, M.vert, { r: 0.003 }), [0.022, 0.028, 0]), T(S.nut(0.012, 0.006, 'zinc'), [0, 0.048, 0]), T(S.nut(0.016, 0.02, 'zinc', { axis: 'z' }), [0, 0, 0.032])), [-1.605, 1.232, 0.34], [0, 0, aP + PI / 2]), [0.4, 0, 0.15]);
  api.part(35, api.sub('F12'), [0.45, 0.35, 0.2], { labelAt: [-1.6, 1.6, 0.33] });
  return { view: { dir: [0.95, 0.6, 1.0] } };
};
/** Distributeur de translation à trois tranches et deux leviers. */
function translation() {
  const g = G(), m = 'blackCast', y0 = 1.586;
  g.add(bloc(-2.33, -2.13, y0, y0 + 0.012, -0.325, -0.155, m, 0.003));
  for (let k = 0; k < 3; k++) { const z = -0.29 + k * 0.05; g.add(bloc(-2.335, -2.19, y0 + 0.012, y0 + 0.078, z - 0.0235, z + 0.0235, m, 0.004), tz(conge([[-2.19, y0 + 0.014], [-2.075, y0 + 0.014, 0.004], [-2.065, y0 + 0.03, 0.004], [-2.065, y0 + 0.052, 0.004], [-2.11, y0 + 0.094, 0.005], [-2.19, y0 + 0.094, 0.004]]), 0.045, M.nylon, { z }), T(S.cyl(0.013, 0.03, m, { seg: 16 }), [-2.235, y0 + 0.09, z]), T(S.nut(0.02, 0.01, 'zinc'), [-2.235, y0 + 0.11, z]), T(S.nut(0.022, 0.012, 'zinc'), [-2.29, y0 + 0.084, z]), ...(k < 2 ? [T(S.cyl(0.0078, 0.057, 'zinc', { seg: 12 }), [-2.29, y0 + 0.1155, z]), T(S.nut(0.018, 0.012, 'zinc'), [-2.29, y0 + 0.124, z])] : [])); }   // rallonges : le second boyau passe au-dessus du premier
  g.add(bloc(-2.33, -2.19, y0 + 0.012, y0 + 0.088, -0.163, -0.15, m, 0.003), T(S.nut(0.03, 0.02, 'zinc', { axis: 'z' }), [-2.26, y0 + 0.05, -0.14]));
  for (const z of [-0.29, -0.24]) g.add(T(S.box(0.03, 0.035, 0.03, m, { r: 0.004 }), [-2.345, y0 + 0.05, z]), barre([-2.35, y0 + 0.06, z], [-2.405, y0 + 0.125, z], 0.0045, 'zinc', 10), P(tourne([[0, 0], [0.007, 0], [0.0095, 0.01], [0.011, 0.045], [0.008, 0.056], [0, 0.057]], 'plastic', 'y', undefined, 16), [-2.39, y0 + 0.107, z], [0, 0, 0.7]));
  return g;
}
/** Panneau électrique principal : coffret, porte, poignée, charnières ; autocollant et voyants des photos. */
function panneau() {
  const x1 = -2.355, x0 = -2.575, y0 = 0.776, y1 = 1.523, z0 = -0.451, z1 = 0.158, ym = (y0 + y1) / 2, zm = (z0 + z1) / 2;
  const g = G(bloc(x0 + 0.02, x1, y0, y1, z0, z1, 'lightGrey', 0.012), T(S.box(0.022, y1 - y0 - 0.012, z1 - z0 - 0.012, 'lightGrey', { r: 0.008 }), [x0 + 0.012, ym, zm]), T(S.box(0.004, y1 - y0 - 0.02, z1 - z0 - 0.02, 'rubber'), [x0 + 0.0245, ym, zm]));
  for (const y of [y0 + 0.1, y1 - 0.1]) g.add(T(S.cyl(0.007, 0.06, 'zinc', { seg: 14 }), [x0 + 0.018, y, z1 + 0.004]));
  g.add(T(S.box(0.014, 0.11, 0.024, 'black', { r: 0.004 }), [x0 - 0.004, ym + 0.02, z0 + 0.045]), T(S.cyl(0.011, 0.01, 'zinc', { axis: 'x', seg: 18 }), [x0 - 0.012, ym - 0.015, z0 + 0.045]));
  g.add(T(autocollant(0.24), [x0 - 0.0003, y1 - 0.15, zm], [0, -PI / 2, 0]));
  for (let i = 0; i < 2; i++) for (let k = 0; k < 5; k++) { const z = zm - 0.15 + k * 0.075, y = ym - 0.1 - i * 0.085; g.add(T(S.cyl(0.0145, 0.006, 'black', { axis: 'x', seg: 24 }), [x0 - 0.002, y, z]), T(S.cyl(0.0095, 0.014, i ? (k === 4 ? 'red' : 'plastic') : 'green', { axis: 'x', seg: 20 }), [x0 - 0.007, y, z])); }
  for (let k = 0; k < 4; k++) g.add(T(G(T(S.nut(0.036, 0.014, 'black'), [0, 0, 0]), T(S.cyl(0.013, 0.03, 'black', { seg: 14 }), [0, -0.016, 0])), [-2.45, y0 - 0.006, z0 + 0.12 + k * 0.12]));
  return g;
}
/** Manomètre imprimé : cadran blanc, arc rouge en fin d'échelle, aiguille. */
export function cadran(r, max, pas, unite = 'psi', v = 0.25) {
  const cle = `cad:${max}:${unite}:${v}`;
  return cadranImp(cle, r, (g, W) => {
    g.translate(W / 2, W / 2); const R = W / 2; g.fillStyle = '#16171a'; g.strokeStyle = '#16171a'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const ang = (t) => (135 + 270 * t) * PI / 180;
    g.lineWidth = R * 0.07; g.strokeStyle = '#b32018'; g.beginPath(); g.arc(0, 0, R * 0.8, ang(0.8), ang(1)); g.stroke(); g.strokeStyle = '#16171a';
    for (let i = 0; i <= 40; i++) { const a = ang(i / 40), l = i % 8 === 0 ? 0.2 : 0.09; g.lineWidth = R * (i % 8 === 0 ? 0.035 : 0.018); g.beginPath(); g.moveTo(Math.cos(a) * R * 0.86, Math.sin(a) * R * 0.86); g.lineTo(Math.cos(a) * R * (0.86 - l), Math.sin(a) * R * (0.86 - l)); g.stroke(); }
    g.font = `700 ${R * 0.17}px Arial, sans-serif`; for (let i = 0; i <= 5; i++) { const a = ang(i / 5); g.fillText(String(Math.round((max * i) / 5)), Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5); }
    g.font = `700 ${R * 0.18}px Arial, sans-serif`; g.fillText(unite, 0, R * 0.72);
    g.strokeStyle = '#111'; g.lineWidth = R * 0.05; const a = ang(v); g.beginPath(); g.moveTo(-Math.cos(a) * R * 0.18, -Math.sin(a) * R * 0.18); g.lineTo(Math.cos(a) * R * 0.74, Math.sin(a) * R * 0.74); g.stroke(); g.beginPath(); g.arc(0, 0, R * 0.09, 0, 7); g.fill();
  });
}
const cads = new Map();
function cadranImp(cle, r, dessin) {
  let m = cads.get(cle);
  if (!m) {
    if (typeof document === 'undefined') m = mat('white');
    else { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#f4f4ee'; g.fillRect(0, 0, 256, 256); dessin(g, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.35 }); m.name = cle; }
    cads.set(cle, m);
  }
  const o = new THREE.Mesh(new THREE.CircleGeometry(r, 36), m); o.userData.imprime = true; return o;
}
/** Échangeur tubulaire : calandre, deux culasses à pattes, raccords coudés blancs. */
function refroidisseur() {
  const m = 'black', L = 0.4, g = G(T(S.cyl(0.0375, L - 0.05, m, { axis: 'x', seg: 36 }), [0, 0.085, 0]));
  for (const s of [-1, 1]) {
    g.add(T(tourne([[0, -0.022], [0.048, -0.022], [0.05, -0.018], [0.05, 0.012], [0.044, 0.022], [0.03, 0.028], [0, 0.028]], m, 'x', undefined, 36), [s * (L / 2 - 0.02), 0.085, 0], [0, s < 0 ? PI : 0, 0]));
    g.add(T(S.box(0.03, 0.05, 0.05, m, { r: 0.004 }), [s * (L / 2 - 0.02), 0.03, 0]), T(S.box(0.045, 0.008, 0.125, m, { r: 0.003 }), [s * (L / 2 - 0.02), 0.004, 0]), vis([[s * (L / 2 - 0.02), 0.008, 0.048], [s * (L / 2 - 0.02), 0.008, -0.048]], 0.0111));
    g.add(vis(arc(0, 0, 0.041, 20, 340, 5).map(([a, b]) => [s * (L / 2 + 0.002), 0.085 + a, b]), 0.006, { axis: s > 0 ? 'x' : '-x', rondelle: false }));
    const x = s * (L / 2 - 0.085); g.add(T(S.nut(0.04, 0.016, 'zinc'), [x, 0.126, 0]), tuyau([[x, 0.12, 0], [x, 0.158, 0], [x, 0.158, 0.055]], 0.0135, 'zinc', { rc: 0.022 }), T(S.nut(0.034, 0.018, 'zinc', { axis: 'z' }), [x, 0.158, 0.05]));
  }
  g.add(T(S.nameplate(0.09, 0.035), [0.02, 0.085, 0.0382]));
  return g;
}

// ============================================================ F12
export const F12 = (api) => {
  const pt = (ref, o, e, opt) => api.part(ref, fondre(o), e, opt);
  const x = -1.65, y = 1.49, b = 'blue';
  // Carter à pans, moyeux de vilebrequin, trois plongeurs entretoisés, culasse
  const prof = conge([[-1.732, 1.44, 0.012], [-1.722, 1.52, 0.03], [-1.695, 1.562, 0.012], [-1.56, 1.555, 0.02], [-1.5, 1.533, 0.01], [-1.452, 1.521, 0.004], [-1.452, 1.452, 0.004], [-1.5, 1.43, 0.004], [-1.718, 1.43, 0.012]]);
  const pompe = G(tz(prof.slice().reverse(), 0.156, b, { z: 0.333, bevel: 0.004 }), tz(conge([[-1.506, 1.532], [-1.45, 1.52], [-1.45, 1.453], [-1.506, 1.436]]).reverse(), 0.166, b, { z: 0.333 }),
    tourne([[0, 0.247], [0.044, 0.247], [0.046, 0.25], [0.046, 0.256], [0.052, 0.26], [0.052, 0.406], [0.046, 0.412], [0.046, 0.42], [0.044, 0.424], [0.026, 0.426], [0.022, 0.43], [0.019, 0.492], [0.017, 0.495], [0, 0.495]], b, 'z', [x, y, 0], 36), T(S.cyl(0.0125, 0.04, 'steel', { axis: 'z', seg: 20 }), [x, y, 0.232]),
    T(S.cyl(0.019, 0.012, b, { seg: 24 }), [-1.6, 1.56, 0.333]), ...[-1.695, -1.535].flatMap((a) => [0.272, 0.394].map((z) => T(S.box(0.032, 0.026, 0.03, b, { r: 0.003 }), [a, 1.4185, z]))), vis([-1.695, -1.535].flatMap((a) => [0.252, 0.414].map((z) => [a, 1.4055, z])).map(([a, q, z]) => [a, q + 0.002, z]), 0.0095),
    ...[-0.044, 0, 0.044].flatMap((d) => [T(S.cyl(0.0175, 0.085, b, { axis: 'x', seg: 26 }), [-1.415, 1.486, 0.333 + d]), T(S.cyl(0.02, 0.03, b, { axis: 'x', seg: 26 }), [-1.435, 1.486, 0.333 + d])]),
    bloc(-1.374, -1.334, 1.456, 1.516, 0.258, 0.408, b, 0.006), bloc(-1.383, -1.374, 1.45, 1.522, 0.252, 0.414, 'zinc', 0.003));
  for (const [a, c] of [[1.519, 0.257], [1.519, 0.409], [1.453, 0.257], [1.453, 0.409]]) pompe.add(barre([-1.455, a, c], [-1.33, a, c], 0.0062, 'zinc', 14), T(S.nut(0.017, 0.012, 'zinc', { axis: 'x' }), [-1.327, a, c]));
  pompe.add(T(S.nut(0.024, 0.014, 'brass', { axis: 'x' }), [-1.327, 1.484, 0.4]), T(tourne([[0, 0], [0.01, 0], [0.008, 0.01], [0, 0.014]], 'brass', 'x', undefined, 16), [-1.32, 1.484, 0.4]));
  for (const d of [-0.044, 0, 0.044]) pompe.add(T(S.nut(0.022, 0.01, b), [-1.354, 1.52, 0.333 + d]));
  pompe.add(T(S.nameplate(0.05, 0.028), [-1.56, 1.5, 0.4165]));
  pt(8, pompe, [0, 0, 0]);
  pt(7, T(G(S.cyl(0.021, 0.022, 'brass', { seg: 28 }), T(S.nut(0.026, 0.01, 'brass'), [0, 0.014, 0])), [-1.6, 1.573, 0.333]), [0, 0.25, 0]);
  // Accouplement à griffes, moteur, équerre, capot
  const demi = (z0, s, r0) => G(T(S.shell(0.028, 0.012, 0.026, 'castAlu', { axis: 'z', seg: 32 }), [x, y, z0]), ...[0, 1, 2].map((k) => T(tz([...arc(0, 0, 0.028, k * 120 + r0, k * 120 + r0 + 46, 6), ...arc(0, 0, 0.014, k * 120 + r0 + 46, k * 120 + r0, 6)], 0.018, 'castAlu', { z: 0 }), [x, y, z0 + s * 0.022])), T(S.cyl(0.003, 0.002, 'darkSteel', { seg: 8 }), [x, y + 0.028, z0]));
  pt(6, demi(0.214, -1, 60), [-0.02, 0.06, -0.12]);
  pt(5, G(T(S.ring(0.013, 0.007, 0.014, 'rubber', { axis: 'z' }), [x, y, 0.183]), ...Array.from({ length: 6 }, (_, k) => T(tz([...arc(0, 0, 0.027, k * 60 + 48, k * 60 + 58, 3), ...arc(0, 0, 0.011, k * 60 + 58, k * 60 + 48, 3)], 0.014, 'rubber'), [x, y, 0.183]))), [-0.02, 0.06, -0.19]);
  pt(4, demi(0.152, 1, 0), [-0.02, 0.06, -0.27]);
  pt(3, G(tz([[x - 0.045, 1.405], [x + 0.045, 1.405], [x + 0.045, y], ...arc(x, y, 0.045, 0, 180, 16).slice(1)], 0.008, 'red', { z: 0.128, trous: [[x, y, 0.0222], [x - 0.034, y, 0.0048], [x + 0.034, y, 0.0048]] }), bloc(x - 0.045, x + 0.045, 1.405, 1.413, 0.035, 0.13, 'red', 0.002), vis([[x - 0.028, 1.413, 0.06], [x + 0.028, 1.413, 0.06]], 0.0095), vis([[x - 0.037, y, 0.132], [x + 0.037, y, 0.132]], 0.0095, { axis: 'z' })), [-0.04, 0.1, -0.42]);
  pt(2, G(tourne([[0, -0.012], [0.032, -0.012], [0.036, -0.008], [0.036, 0.055], [0, 0.055]], 'blackCast', 'z', [x, y, 0], 36), T(S.box(0.07, 0.068, 0.045, 'blackCast', { r: 0.01 }), [x, y, 0.077]), tourne([[0, 0.098], [0.036, 0.098], [0.036, 0.112], [0.0215, 0.113], [0.0215, 0.123], [0, 0.123]], 'blackCast', 'z', [x, y, 0], 32), tz(conge([[-0.053, 0, 0.012], [0, 0.04, 0.03], [0.053, 0, 0.012], [0, -0.04, 0.03]]).map(([a, c]) => [x + a, y + c]).reverse(), 0.012, 'blackCast', { z: 0.117 }), T(S.cyl(0.0118, 0.045, 'steel', { axis: 'z', seg: 18 }), [x, y, 0.143]), ...[-1, 1].map((s) => G(T(S.nut(0.026, 0.016, 'zinc', { axis: 'x' }), [x + 0.043, y + s * 0.017, 0.077 + s * 0.008])))), [-0.04, 0.12, -0.66]);
  pt(1, G(T(tz(pliage([[-0.075, 1.407], [-0.056, 1.407], [-0.056, 1.525], [-0.03, 1.552], [0.03, 1.552], [0.056, 1.525], [0.056, 1.407], [0.075, 1.407]], 0.002, 0.004), 0.09, 'black'), [x, 0, 0.182])), [-0.05, 0.4, -0.2]);
  // Soupape de décharge, vanne à pointeau, clapet, vanne ASCO et sa bobine
  const zr = 0.29;
  pt(9, G(T(S.cyl(0.015, 0.095, 'brass', { axis: 'x', seg: 24 }), [-1.272, 1.49, zr]), T(S.cyl(0.0125, 0.05, 'brass', { axis: 'x', seg: 24 }), [-1.21, 1.49, zr]), T(S.nut(0.034, 0.014, 'brass', { axis: 'x' }), [-1.318, 1.49, zr]), T(S.cyl(0.0125, 0.03, 'brass', { seg: 20 }), [-1.275, 1.47, zr]), T(S.nut(0.028, 0.01, 'brass'), [-1.275, 1.454, zr]), T(S.cyl(0.004, 0.018, 'zinc', { axis: 'x', seg: 10 }), [-1.178, 1.49, zr]), T(S.cyl(0.0022, 0.034, 'zinc', { axis: 'z', seg: 8 }), [-1.173, 1.49, zr])), [0.3, 0.12, -0.05]);
  const xn = -1.252, zn = 0.385;
  pt(10, G(T(S.nut(0.026, 0.02, 'zinc', { axis: 'x' }), [-1.312, 1.484, zn]), tuyau([[-1.32, 1.484, zn], [xn, 1.484, zn], [xn, 1.44, zn]], 0.0085, 'zinc', { rc: 0.014 }), T(S.nut(0.022, 0.014, 'zinc'), [xn, 1.455, zn]), T(S.box(0.027, 0.045, 0.027, 'black', { r: 0.004 }), [xn, 1.424, zn]), T(S.nut(0.025, 0.026, 'zinc', { axis: 'z' }), [xn, 1.424, zn + 0.026]), T(S.nut(0.018, 0.016, 'zinc', { axis: 'z' }), [xn, 1.424, zn + 0.046]), T(S.cyl(0.004, 0.04, 'zinc', { axis: 'z', seg: 10 }), [xn, 1.424, zn + 0.072]), T(G(...[0, PI / 2].map((a) => T(tz(conge([[-0.03, -0.007, 0.005], [0.03, -0.007, 0.005], [0.03, 0.007, 0.005], [-0.03, 0.007, 0.005]]), 0.011, 'castAlu', { bevel: 0.002 }), null, [0, 0, a + 0.3])), T(S.nut(0.011, 0.006, 'brass', { axis: 'z' }), [0, 0, 0.008])), [xn, 1.424, zn + 0.094])), [0.45, 0, 0.15]);
  pt(11, G(T(S.nut(0.0265, 0.055, 'black'), [xn, 1.355, zn]), T(S.nut(0.02, 0.012, 'zinc'), [xn, 1.393, zn]), T(S.cyl(0.0085, 0.02, 'zinc', { seg: 14 }), [xn, 1.402, zn])), [0.45, -0.25, 0.15]);
  const xe = -1.354, ze = 0.3, ya = 1.385;
  pt(12, G(T(S.nut(0.028, 0.012, 'zinc'), [xe, 1.449, ze]), T(S.nut(0.026, 0.014, 'zinc'), [xe, 1.436, ze]), T(S.nut(0.034, 0.016, 'brass'), [xe, 1.42, ze]), T(S.cyl(0.0145, 0.075, 'brass', { seg: 22 }), [xe, ya, ze]), T(S.nut(0.034, 0.016, 'brass'), [xe, 1.35, ze]), T(tourne([[0, 0], [0.034, 0], [0.036, 0.003], [0.036, 0.008], [0.033, 0.011], [0.033, 0.015], [0.024, 0.021], [0, 0.025]], 'brass', 'x', undefined, 32), [xe + 0.012, ya, ze]), T(S.box(0.022, 0.05, 0.05, 'brass', { r: 0.007 }), [xe + 0.002, ya, ze]), visDir([[0.026, 0.026], [0.026, -0.026], [-0.026, 0.026], [-0.026, -0.026]].map(([a, c]) => [xe + 0.022, ya + a, ze + c]), [1, 0, 0], 0.006, 'zinc')), [0.25, -0.3, -0.05]);
  pt(13, G(T(S.box(0.03, 0.032, 0.026, 'white', { r: 0.004 }), [xe + 0.004, ya - 0.004, ze - 0.05]), T(S.cyl(0.0045, 0.022, 'brass', { axis: 'z', seg: 12 }), [xe + 0.004, ya - 0.004, ze - 0.032]), T(S.cyl(0.0035, 0.002, 'darkSteel', { axis: 'x', seg: 10 }), [xe + 0.0195, ya - 0.004, ze - 0.05])), [0.25, -0.3, -0.22]);
  return { view: { dir: [0.9, 0.7, 1.1] } };
};
