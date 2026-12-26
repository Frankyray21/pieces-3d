// F13 : toit (charpente en tubes 2 × 2, trois tôles), planche de manomètres, filtres haute pression.
import { S, THREE, M, G, T, P, PI, rad, fondre, rr, arc, conge, tz, tx, ty, bloc, hss, pliage, vis, visDir, tourne, soud, tuyau, texte } from './outils.js';
import { cadran } from './reservoir.js';

const Y = 1.625, W = 0.0508, YT = 1.6502;
const FIL = [[-0.17, 0.3], [-0.07, 0.375]];            // axes des deux filtres (x, z), sur la platine inclinée de 35°
export const FILTRES = FIL;

function charpente() {
  const m = 'red', t = (a, b, o = {}) => hss(a, b, W, W, m, { t: 0.0048, ...o });
  const za = -0.443, zb = 0.453, zc = -0.21, g = G();
  // cadre : grand côté droit, côté gauche décalé au-dessus du compresseur, quatre traverses
  g.add(t([-1.72, Y, zb], [0.5, Y, zb]), t([-1.72, Y, za], [-0.915, Y, za]), t([-0.94, Y, za + 0.0254], [-0.94, Y, zc - 0.0254]), t([-0.965, Y, zc], [-0.265, Y, zc]), t([-0.29, Y, zc - 0.0254], [-0.29, Y, za + 0.0254]), t([-0.315, Y, za], [0.5, Y, za]));
  g.add(t([-1.647, Y, za + 0.0254], [-1.647, Y, zb - 0.0254]), t([-0.33, Y, zc + 0.0254], [-0.33, Y, zb - 0.0254]), t([0.447, Y, za + 0.0254], [0.447, Y, zb - 0.0254]));
  for (const z of [za, zb]) {
    // jambe avant inclinée et sa platine à deux trous ; patte arrière pliée vers le réservoir
    g.add(t([0.492, 1.635, z], [0.614, 1.065, z], { haut: [1, 0, 0] }), t([-1.7, 1.628, z], [-1.778, 1.502, z], { haut: [1, 0, 0] }));
    const pl = (l, h) => tx(rr(l, h, 0.004, 1), 0.0095, m, { trous: [[-l * 0.35, 0, 0.0085], [l * 0.35, 0, 0.0085]] });
    g.add(T(pl(0.128, 0.076), [0.62, 1.055, z], [0, 0, -0.48]), T(pl(0.05, 0.13), [-1.78, 1.502, z], [0, 0, 0.42]));
    g.add(visDir([[0.627, 1.057, z - 0.045], [0.627, 1.057, z + 0.045]], [0.88, -0.46, 0], 0.0143), soud([[0.475, 1.6, z - 0.027], [0.475, 1.6, z + 0.027]], 0.007), soud([[0.473, 1.6, z - 0.0264], [0.52, 1.6, z - 0.0264]], 0.007), soud([[0.473, 1.6, z + 0.0264], [0.52, 1.6, z + 0.0264]], 0.007));
  }
  // montant central, platine boulonnée au plancher ; montant de la planche de manomètres
  g.add(t([-0.32, 0.838, 0.006], [-0.32, 1.6, 0.006]), T(ty(rr(0.077, 0.178, 0.004, 1), 0.0095, m, { trous: [[0, 0.066, 0.008], [0, -0.066, 0.008]] }), [-0.32, 0.8475, 0.006]), vis([[-0.32, 0.852, -0.06], [-0.32, 0.852, 0.072]], 0.0143), soud([[-0.346, 0.853, -0.02], [-0.294, 0.853, -0.02], [-0.294, 0.853, 0.032], [-0.346, 0.853, 0.032], [-0.346, 0.853, -0.02]], 0.007));
  g.add(t([0.49, 0.939, zb], [0.49, 1.6, zb]));
  // crochet arrière, gousset du bloc 5, platine inclinée des filtres
  g.add(tz(pliage([[-1.7, 1.6], [-1.7, 1.49], [-1.735, 1.465]], 0.006, 0.01), 0.075, m, { z: 0.5 }));
  g.add(tx([[0.43, 1.225], [0.33, 1.225], [0.43, 1.326]], 0.006, m, { x: 0.491 }));
  g.add(ty(conge([[-0.32, 0.275], [-0.24, 0.2], [0.02, 0.385], [-0.03, 0.44], [-0.32, 0.44]], 0.006).reverse(), 0.008, m, { y: 1.602 }));
  for (const [x, z] of [[-1.62, za], [-1.62, zb], [-0.93, zc], [-0.36, zb], [-0.24, zb], [-0.24, za], [0.44, za], [0.44, zb]]) g.add(T(S.cyl(0.0063, 0.03, 'zinc', { seg: 12 }), [x, 1.662, z]));
  return g;
}
/** Tôle à bords rabattus : contour (x, z) et bords pliés à 45° vers le bas. */
function tole(c, bords, trous = [], ecrous = []) {
  const g = G(ty(c.slice().reverse(), 0.003, 'black', { y: YT + 0.0018, trous }));
  for (const [[x0, z0], [x1, z1], [nx, nz]] of bords) {
    const L = Math.hypot(x1 - x0, z1 - z0), o = T(S.box(L, 0.003, 0.034, 'black'), [0, 0, 0.0165]);
    const q = T(G(o), null, [rad(42), 0, 0]), p = T(G(q), [(x0 + x1) / 2, YT + 0.0018, (z0 + z1) / 2], [0, Math.atan2(nx, nz), 0]); g.add(p);
  }
  for (const [x, z] of ecrous) g.add(T(S.ring(0.013, 0.0062, 0.002, 'zinc'), [x, YT + 0.0045, z]), T(S.nut(0.019, 0.011, 'zinc'), [x, YT + 0.011, z]));
  return g;
}
function filtreHP() {
  const m = 'blackCast';
  return G(T(S.box(0.094, 0.062, 0.094, m, { r: 0.008 }), [0, 1.567, 0]), tourne([[0, 1.284], [0.022, 1.284], [0.042, 1.288], [0.047, 1.3], [0.049, 1.466], [0.054, 1.468], [0.058, 1.474], [0.058, 1.53], [0.05, 1.54], [0, 1.54]], m, 'y', undefined, 44), T(S.nut(0.028, 0.014, m), [0, 1.279, 0]),
    ...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 2 * PI; return T(S.box(0.006, 0.05, 0.012, m, { r: 0.002 }), [Math.cos(a) * 0.057, 1.5, Math.sin(a) * 0.057], [0, -a, 0]); }),
    ...[-1, 1].map((s) => G(T(S.nut(0.044, 0.018, 'zinc', { axis: 'x' }), [s * 0.056, 1.567, 0]), T(S.cyl(0.0165, 0.02, 'zinc', { axis: 'x', seg: 18 }), [s * 0.073, 1.567, 0]))), T(S.nameplate(0.055, 0.03), [0, 1.57, 0.0478]));
}
const element = () => { const n = 26, c = Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * 2 * PI, r = i % 2 ? 0.03 : 0.0345; return [r * Math.cos(a), r * Math.sin(a)]; }); return G(T(ty(c, 0.19, 'cream', { trous: [[0, 0, 0.018]] }), [0, 1.405, 0]), ...[1.304, 1.506].map((y) => T(S.ring(0.0355, 0.015, 0.012, 'zinc'), [0, y, 0]))); };

export const F13 = (api) => {
  const pt = (ref, o, e, opt) => api.part(ref, fondre(o), e, opt);
  pt(1, charpente(), [0, 0, 0], { labelAt: [-1.3, 1.63, 0.46] });
  // 2 : grande tôle arrière, découpée à gauche ; bouchon d'accès de la remplisseuse
  const xa = -1.71, xm = -0.905, xb = -0.313, za = -0.466, zb = 0.48, zm = -0.197, cx = [-1.506, 0.275];
  pt(2, G(tole([[xa, za], [xm, za], [xm, zm], [xb, zm], [xb, zb], [xa, zb]], [[[xa, zb], [xb, zb], [0, 1]], [[xa, za], [xm, za], [0, -1]]], [[...cx, 0.09]], [[-1.62, -0.443], [-1.62, 0.453], [-0.93, -0.21], [-0.36, 0.453]]),
    T(G(S.cyl(0.099, 0.006, M.tolePercee, { seg: 48 }), T(S.box(0.04, 0.018, 0.012, M.tolePercee, { r: 0.003 }), [0, 0.011, 0]), ...[1, -1].map((s) => G(T(S.cyl(0.013, 0.006, M.tolePercee, { seg: 16 }), [s * 0.108, 0, 0]), T(S.nut(0.013, 0.007, 'zinc'), [s * 0.108, 0.0065, 0])))), [cx[0], YT + 0.0065, cx[1]], [0, 0.72, 0])), [-0.15, 0.35, 0]);
  // 3 : portillon sur charnières au-dessus du compresseur ; 4 : tôle avant
  pt(3, G(tole([[xm + 0.003, za], [xb - 0.003, za], [xb - 0.003, zm - 0.003], [xm + 0.003, zm - 0.003]], [[[xm + 0.003, za], [xb - 0.003, za], [0, -1]]]), ...[-0.78, -0.44].map((x) => G(T(S.cyl(0.0055, 0.05, 'zinc', { axis: 'x', seg: 12 }), [x, YT + 0.007, zm]), T(S.box(0.05, 0.002, 0.05, 'zinc'), [x, YT + 0.0045, zm])))), [0, 0.6, -0.25]);
  pt(4, tole([[xb + 0.003, za], [0.492, za], [0.492, zb], [xb + 0.003, zb]], [[[xb + 0.003, zb], [0.492, zb], [0, 1]], [[xb + 0.003, za], [0.492, za], [0, -1]], [[0.492, za], [0.492, zb], [1, 0]]], [], [[-0.24, 0.453], [-0.24, -0.443], [0.44, -0.443], [0.44, 0.453]]), [0.2, 0.45, 0]);
  // 5 à 8 : bloc des transmetteurs, raccord, sélecteur, soupape de décharge automatique
  pt(5, G(bloc(0.468, 0.536, 1.156, 1.224, 0.173, 0.427, 'red', 0.003), ...[0.21, 0.26, 0.31, 0.36, 0.4].flatMap((z, i) => [T(S.nut(0.019, 0.01, 'zinc'), [0.5, 1.151, z]), i === 3 ? T(S.nut(0.016, 0.012, 'darkSteel'), [0.5, 1.14, z]) : T(S.cyl(0.0061, 0.02, 'zinc', { seg: 12 }), [0.5, 1.138, z]), ...(i % 2 ? [] : [T(S.nut(0.02, 0.009, 'zinc', { axis: 'x' }), [0.54, 1.19, z])])])), [0.3, 0, 0]);
  pt(8, T(G(T(S.nut(0.036, 0.02, 'brass'), [0, 1.236, 0]), T(S.cyl(0.011, 0.05, 'brass', { seg: 18 }), [0, 1.26, 0]), T(S.box(0.042, 0.05, 0.042, 'brass', { r: 0.005 }), [0, 1.3, 0]), T(S.cyl(0.017, 0.02, 'brass', { seg: 22 }), [0, 1.334, 0]), T(S.nut(0.022, 0.016, 'zinc'), [0, 1.35, 0]), T(S.cyl(0.005, 0.02, 'zinc', { seg: 10 }), [0, 1.365, 0])), [0.5, 0, 0.217]), [0.35, 0.18, 0]);
  pt(6, G(T(S.nut(0.02, 0.014, 'zinc', { axis: 'z' }), [0.5, 1.304, 0.189]), T(S.cyl(0.006, 0.03, 'zinc', { axis: 'z', seg: 12 }), [0.5, 1.304, 0.172]), T(S.nut(0.0135, 0.009, 'zinc', { axis: 'z' }), [0.5, 1.304, 0.16]),
    tuyau([[0.5, 1.304, 0.158], [0.5, 1.304, 0.138], [0.5345, 1.272, 0.138], [0.5345, 1.241, 0.158], [0.5345, 1.241, 0.246], [0.5, 1.241, 0.258], [0.5, 1.241, 0.272]], 0.0042, 'zinc', { rc: 0.014 }), T(S.nut(0.0135, 0.009, 'zinc', { axis: 'z' }), [0.5, 1.241, 0.269])), [0.35, 0.18, -0.15]);   // tube : soupape 8 vers le sélecteur 7 (F21, 5 vers 3)
  pt(7, G(T(S.box(0.03, 0.03, 0.05, 'zinc', { r: 0.003 }), [0.5, 1.241, 0.31]), T(S.nut(0.018, 0.012, 'zinc', { axis: 'z' }), [0.5, 1.241, 0.341]), T(S.nut(0.018, 0.012, 'zinc', { axis: 'z' }), [0.5, 1.241, 0.279]), T(S.nut(0.016, 0.012, 'zinc'), [0.5, 1.261, 0.31])), [0.35, 0.18, 0.15]);
  // 9 : planche de manomètres, 10 à 15 les six manomètres, 16 la valve de couple au sommet
  const zp = 0.4835, xp = 0.405, xs = 0.428, ys = [1.545, 1.454, 1.366, 1.277, 1.188, 1.1, 1.012];
  pt(9, G(tz(rr(0.178, 0.66, 0.004, 1, xs, 1.269), 0.0048, 'grey', { z: zp, trous: ys.map((y, i) => [xp, y, i ? 0.031 : 0.013]) }), vis([1.55, 1.274, 0.99].map((y) => [0.494, y, zp + 0.0025]), 0.0095, { axis: 'z' })), [0, 0, 0.35]);
  const MAN = [[11, 4000, 'PUMP #1', 0.55], [10, 4000, 'PUMP #2', 0.42], [12, 600, 'HYD.', 0.3], [13, 600, 'DRILL AIR', 0.5], [14, 300, 'AIR MINE', 0.34], [15, 300, 'COMP. OIL', 0.2]];
  MAN.forEach(([ref, max, nom, v], i) => pt(ref, T(G(tourne([[0, -0.03], [0.0285, -0.03], [0.0305, -0.026], [0.0305, 0.0025], [0.036, 0.003], [0.036, 0.0065], [0.031, 0.009], [0.028, 0.009], [0.027, 0.0055], [0, 0.0055]], 'chrome', 'z', undefined, 40), T(cadran(0.0275, max, 5, 'psi', v), [0, 0, 0.0062]), T(S.cyl(0.007, 0.022, 'brass', { axis: 'z', seg: 12 }), [0, 0, -0.04]), T(S.nut(0.014, 0.01, 'brass', { axis: 'z' }), [0, 0, -0.054]), T(texte(nom, 0.052, 0.0095, { cadre: false }), [0.0, -0.0425, 0.0029])), [xp, ys[i + 1], zp]), [0, 0, 0.55], { noLabel: false }));
  pt(16, T(G(T(S.box(0.045, 0.05, 0.05, 'zinc', { r: 0.004 }), [0, 0, -0.03]), T(S.nut(0.03, 0.012, 'zinc', { axis: 'z' }), [0, 0, 0.008]), T(S.cyl(0.011, 0.02, 'zinc', { axis: 'z', seg: 18 }), [0, 0, 0.02]), tourne([[0, 0.026], [0.018, 0.026], [0.021, 0.029], [0.021, 0.05], [0.018, 0.053], [0, 0.053]], 'plastic', 'z', undefined, 28), T(S.nut(0.018, 0.012, 'zinc'), [0, 0.03, -0.03]), T(S.nut(0.018, 0.012, 'zinc'), [0, -0.03, -0.03])), [xp, ys[0], zp]), [0, 0.05, 0.6]);
  FIL.forEach(([x, z], i) => { const r = [0, rad(55), 0]; pt(17, T(filtreHP(), [x, 0, z], r), [0.25, -0.1 - i * 0.02, i ? 0.1 : -0.15], { noLabel: i > 0 }); pt(18, T(element(), [x, 0, z], r), [0.25, -0.45, i ? 0.1 : -0.15], { noLabel: i > 0 }); });
  return { view: { dir: [0.85, 0.45, 1.05] } };
};
