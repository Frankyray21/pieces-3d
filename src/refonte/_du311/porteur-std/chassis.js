// Châssis soudés avant (CX012801) et arrière (CX010061) et ailes, dans le repère de la machine. Cotes : base.js (P296, P298, P302).
import { S, G, T, V, PI, XE, YE, XP, ZP, XC, YC, XB, YB, REP, fondre, tole, bloc, rr, conge, hss, miroir, soud, tuyau, cylE, vis, trousC, ov, cercle, THREE } from './base.js';
import { pliage } from '../outils.js';
const R = 'rougeMRI';
const plaq = (pts, y, t, trous = []) => tole('y', pts, y, t, R, trous);
const deux = (f) => [f(1), f(-1)];
/** Contour symétrique en z : moitié z > 0, donnée [x, z, r]. */
const sym = (l) => [...l, ...l.slice().reverse().filter((p) => Math.abs(p[1]) > 1e-6).map((p) => [p[0], -p[1], p[2]])];

// ------------------------------------------------------------ avant
/** Plaques d'articulation avant (dessus, sous-dessus, bas) : bord arrière en pointe arrondie autour de l'axe. */
const [XA] = REP.art, RN = 0.116;
function plaqueAv(z0, x0, creux, e) {
  const n = [], a0 = 0.93; for (let i = 0; i <= (e ? 5 : 12); i++) { const a = -PI / 2 - a0 + (a0 * i) / (e ? 5 : 12); n.push([XA + Math.cos(a - PI / 2 + PI / 2 - 0) * 0, 0]); }
  const arcN = Array.from({ length: e ? 6 : 13 }, (_, i) => { const a = PI - 0.95 + (0.95 * i) / (e ? 5 : 12); return [XA + Math.cos(a) * RN, Math.sin(a) * RN]; });
  const ext = [[x0, z0], [0.236, z0, 0.02], [0.163, z0 - 0.112, 0.03], [0.17, 0.33, 0.02], ...arcN];
  const o = sym(ext);
  if (!creux) return o;
  // échancrure ouverte vers l'avant : contour intérieur parcouru en retour
  const [zi, xb, zb] = creux, int = [[x0, zi], [x0 - 0.06, zi, 0.03], [xb, zb, 0.05]];
  const mo = [...ext.slice(1), ...ext.slice(1).reverse().filter((p) => Math.abs(p[1]) > 1e-6).map((p) => [p[0], -p[1], p[2]])];
  return [[x0, z0], ...mo, [x0, -z0], ...int.map(([x, z, r]) => [x, -z, r]), ...int.slice().reverse()];
}
export function chassisAv(e) {
  const o = [], n = e ? 2 : 5, yh = REP.dessusAv;
  // plaque avant de 2 po : échancrure en U pour le tuyau et le pont, 12 trous, deux tourillons
  const f = conge([[-0.537, 0.316, 0.01], [0.537, 0.316, 0.01], [0.537, yh, 0.012], [0.262, yh, 0.02], [0.235, 0.905, 0.03], [0.15, 0.868, 0.05], [0.062, 0.6, 0.045], [-0.062, 0.586, 0.045], [-0.102, 0.888, 0.02], [-0.236, 0.888, 0.01], [-0.255, yh, 0.015], [-0.537, yh, 0.012]], 0, n);
  const x1 = XP(439), x0 = XP(453);
  o.push(tole('x', f, (x0 + x1) / 2, x1 - x0, R, e ? [] : [-0.455, -0.157, 0.157, 0.455].flatMap((z) => [0.45, 0.63, 0.812].map((y) => [z, y, 0.0135]))));
  if (e) for (const z of [-0.455, -0.157, 0.157, 0.455]) for (const y of [0.45, 0.63]) o.push(S.cyl(0.0135, 0.0015, 'black', { axis: 'x', seg: 8, pos: [x1, y, z] }));
  for (const s of [-1, 1]) {
    o.push(S.lathe([[0, x0 - 0.012], [0.038, x0 - 0.012], [0.038, XP(420) - 0.004], [0.034, XP(418)], [0, XP(418)]], R, { axis: 'x', seg: e ? 20 : 40, pos: [0, 0.812, s * 0.337] }), e ? null : S.weldRing(0.039, 0.01, R, { axis: 'x', pos: [x1 + 0.003, 0.812, s * 0.337] }));
    // flanc de 1 po : relevé sur l'essieu, marche du passage de tuyau, coffre d'articulation
    const fl = conge([[x0, 0.335], [1.9, 0.345, 0.02], [1.79, 0.47, 0.03], [1.755, 0.655, 0.04], [1.46, 0.655, 0.05], [1.167, 0.506, 0.05], [0.734, 0.374, 0.03], [0.24, 0.374], [0.24, 0.934], [0.598, 0.934], [0.598, 0.762, 0.055], [0.917, 0.762, 0.055], [0.917, yh], [x0, yh]], 0, n);
    o.push(tole('z', fl, s * 0.4985, 0.0254, R, e ? [] : [[1.605, 0.86, 0.03]]));
    // caisson du longeron : âme intérieure, dessus, cale percée, fond du passage de tuyau
    o.push(tole('z', conge([[x0, 0.62], [1.05, 0.62, 0.02], [0.917, 0.735], [0.917, yh - 0.012], [x0, yh - 0.012]], 0, n), s * 0.384, 0.0127, R, e ? [] : [[XP(640), 0.86, 0.029]]));
    o.push(bloc(0.917, x0, yh - 0.0127, yh, s * 0.378, s * 0.511, R, 0.003), bloc(XP(486), XP(466), yh, yh + 0.006, s * 0.39, s * 0.5, R, 0.002));
    o.push(bloc(0.917, 0.93, 0.76, yh - 0.012, s * 0.39, s * 0.487, R), bloc(0.62, 0.905, 0.75, 0.7625, s * 0.378, s * 0.488, R));
    o.push(vis([[XP(698), yh + 0.001, s * 0.444], [XP(725), yh + 0.001, s * 0.444]], 0.0095, { len: 0.001, m: R, rondelle: false }));
    if (!e) o.push(soud([[x0 - 0.004, 0.37, s * 0.514], [x0 - 0.004, 0.95, s * 0.514]], 0.011), soud([[0.94, yh - 0.004, s * 0.375], [1.93, yh - 0.004, s * 0.375]], 0.008), soud([[0.25, 0.381, s * 0.513], [0.72, 0.381, s * 0.513]], 0.009));
    // selle de l'essieu : deux profils en U qui sortent du flanc, platine percée, ailettes
    for (const x of [XP(501), XP(589)]) { o.push(bloc(x - 0.018, x + 0.018, 0.66, 0.672, s * 0.51, s * 0.667, R), bloc(x - 0.018, x - 0.010, 0.672, 0.71, s * 0.51, s * 0.667, R), bloc(x + 0.010, x + 0.018, 0.672, 0.71, s * 0.51, s * 0.667, R)); }
    o.push(plaq([[XP(496), s * 0.49], [XP(594), s * 0.49], [XP(594), s * 0.7], [XP(496), s * 0.7]].map((p) => p), 0.6465, 0.0254, e ? [] : AXE_AV.filter((p) => p[2] * s > 0).map((p) => [p[0], p[2], 0.0135])));
    // coffre d'articulation : cloison arrière, âmes, barre d'entretoise, attache du vérin de direction
    o.push(bloc(0.24, 0.253, 0.38, 0.934, s * 0.3, s * 0.488, R), bloc(0.245, 0.345, 0.835, 0.931, s * 0.13, s * 0.36, R), bloc(0.19, 0.29, 0.38, 0.482, s * 0.02, s * 0.4, R));
    const [vx, , vz] = REP.dirAv;
    for (const y of [0.625 + 0.046, 0.625 - 0.046]) o.push(plaq(conge([[0.29, s * 0.4], [0.17, s * 0.375, 0.02], [vx - 0.062, s * (vz + 0.03), 0.055], [vx - 0.055, s * (vz - 0.045), 0.055], [vx + 0.05, s * (vz - 0.07), 0.03], [0.29, s * 0.17]], 0, n), y, 0.0318, e ? [] : [[vx, s * vz, 0.0262]]));
    o.push(tole('x', conge([[s * 0.17, 0.485], [s * 0.41, 0.485], [s * 0.41, 0.8], [s * 0.17, 0.8]], 0.01), 0.297, 0.0127, R));
  }
  // quatre plaques d'articulation, moyeux des axes
  const zc = 0.521, cr = [0.372, 0.337, 0.165];
  o.push(plaq(conge(plaqueAv(zc, 0.598, cr, e), 0, n), 0.947, 0.0254, e ? [] : [[XA, 0, 0.047], ...deux((s) => [[0.49, s * 0.424, 0.009], [0.45, s * 0.485, 0.009], [0.334, s * 0.424, 0.009], [0.322, s * 0.485, 0.009]]).flat()]));
  const p2 = plaqueAv(0.486, 0.5, [0.33, 0.3, 0.165], e), p3 = plaqueAv(0.486, 0.56, null, e);
  o.push(plaq(conge(p2, 0, n), 0.813, 0.0254, [[XA, 0, 0.047]]), plaq(conge(p3, 0, n), 0.4965, 0.0254, [[XA, 0, 0.047]]), plaq(conge(plaqueAv(zc, 0.734, null, e), 0, n), 0.362, 0.0254, [[XA, 0, 0.047]]));
  for (const y of [0.947, 0.813, 0.4965, 0.362]) o.push(S.ring(0.066, 0.0475, 0.03, R, { seg: e ? 24 : 40, pos: [XA, y, 0] }));
  // platine centrale percée (dessus du pont, y = 0,748) et son échancrure du frein
  const dk = conge([[0.962, 0.378], [0.962, -0.378], [0.655, -0.378], [0.655, -0.27, 0.01], [0.558, -0.27, 0.02], [0.558, -0.1], [0.684, -0.1, 0.012], [0.684, 0.1, 0.012], [0.558, 0.1], [0.558, 0.27, 0.02], [0.655, 0.27, 0.01], [0.655, 0.378]], 0, n);
  o.push(plaq(dk, 0.735, 0.0254, e ? [] : deux((s) => [[0.931, s * 0.18, 0.007], [0.913, s * 0.18, 0.007], [0.9, s * 0.16, 0.007], [0.615, s * 0.18, 0.007], [0.6, s * 0.18, 0.007], [0.59, s * 0.16, 0.007]]).flat()));
  // cornière en U du flanc intérieur droit (support du refroidisseur), nervure du dessous avant
  o.push(T(S.extrude(pliage([[0.03, 0.045], [0.03, 0], [-0.03, 0], [-0.03, 0.03]], 0.0065, 0.006), XP(560) - XP(658), R), [(XP(560) + XP(658)) / 2, 0.775, 0.34], [0, PI / 2, 0]));
  o.push(bloc(XP(466), x0, 0.316, 0.35, -0.3, 0.3, R), T(S.extrude(pliage([[0, 0], [0.05, 0], [0.05, 0.026]], 0.0065, 0.006), 0.4, R), [XP(462), 0.83, 0.05], [0, 0, 0]));
  // flanc gauche : plaque vissée à six vis ; flanc droit : ergots de la barre de verrouillage, étrier, tablette
  o.push(bloc(XP(882), XP(740), 0.42, 0.565, -0.534, -0.511, R, 0.003), vis([0.45, 0.8].flatMap((x) => [0.45, 0.535].map((y) => [x, y, -0.5345])), 0.0127, { axis: '-z', len: 0.001 }));
  for (const x of [XB(807), XB(892.5)]) o.push(tole('z', conge([[x - 0.04, 0.392], [x + 0.04, 0.392], [x + 0.04, 0.455, 0.039], [x + 0.04, 0.497, 0.039], [x - 0.04, 0.497, 0.039], [x - 0.04, 0.455, 0.039]], 0, n), 0.5215, 0.022, R, [[x, 0.462, 0.0215]]));
  o.push(plaq(conge([[XB(710), 0.511], [XB(905), 0.511], [XB(905), 0.607, 0.012], [XB(710), 0.607, 0.045]], 0, n), 0.3845, 0.0222, [[XP(816), 0.558, 0.017], [XP(901), 0.558, 0.017]]));
  o.push(T(tuyau([[XB(740), 0.394, 0], [XB(740), 0.503, 0], [XB(790), 0.503, 0], [XB(790), 0.394, 0]], 0.009, R, { rc: 0.03, radial: 8 }), [0, 0, 0.56]));
  return fondre(o);
}
/** Boulons d'essieu avant (1 po × 12 po) : centre de la tête, dessous de l'étrier. */
export const AXE_AV = [-1, 1].flatMap((s) => [XP(520), XP(571)].flatMap((x) => [0.585, 0.65].map((z) => [x, 0.43, s * z])));

/** Aile avant (CX012648 droite, CX012649 gauche) : tôle pliée, flanc intérieur, semelle boulonnée à l'essieu, deux goussets. */
export function aileAv(s, e) {
  const n = e ? 2 : 6, y1 = YB(841), zi = 0.684, ze = ZP(1017), x0 = XB(476), xr = XB(636);
  const pr = [[x0, y1], [xr, y1], [XB(690), YB(948)]];
  const o = [T(S.extrude(pliage([[xr + 0.06, y1], ...pr.slice(1)], 0.0065, 0.05), ze - zi, R), [0, 0, (s * (zi + ze)) / 2])];
  o.push(tole('y', conge([[xr + 0.0598, s * zi], [x0, s * zi], [x0 + 0.02, s * ze, 0.12], [xr + 0.0598, s * ze]], 0, e ? 4 : 10), y1, 0.0065, R)); // dessus, coin extérieur avant arrondi
  o.push(tole('z', conge([[x0 - 0.0, y1 - 0.003], [xr - 0.02, y1 - 0.003], [XB(690) + 0.004, YB(948)], [XB(690) + 0.003, YB(973), 0.03], [XB(640), YB(985)], [XP(577), 0.69], [XP(513), 0.69], [x0, 0.77]], 0, n), s * zi, 0.0065, R));
  o.push(bloc(XP(578), XP(512), 0.6765, 0.6892, s * 0.563, s * 0.69, R, 0.003));
  for (const x of [XP(533), XP(555)]) o.push(tole('x', conge([[s * 0.578, 0.689], [s * zi, 0.689], [s * zi, 1.1], [s * (zi - 0.022), 1.1, 0.012]], 0, n), x, 0.0095, R));
  if (!e) o.push(soud([[x0 - 0.02, y1 - 0.008, s * (zi - 0.004)], [xr + 0.03, y1 - 0.008, s * (zi - 0.004)]], 0.006));
  for (const z of [0.72, 0.755]) o.push(S.box(0.026, 0.0012, 0.008, 'black', { pos: [x0 - 0.035, y1 + 0.0036, s * z] }));
  return fondre(o);
}

// ------------------------------------------------------------ arrière
export const PROFIL_AR = [[XB(1275), YB(903)], [XB(1324), YB(816)], [XB(1335), YB(808)], [XB(1520), YB(808)], [XB(1528), YB(815)], [XB(1548), YB(855)], [XB(1560), YB(862)], [XB(1709), YB(862)]];
export function chassisAr(e) {
  const o = [], n = e ? 2 : 5, yf = REP.flancAr, zf = 0.5315, xq = XB(1709), xav = XP(1052);
  // plaque arrière de 1 1/4 po
  const ar = conge([[-0.56, 0.497, 0.012], [0.56, 0.497, 0.012], [0.82, 1.0, 0.03], [0.82, 1.098, 0.012], [0.53, 1.098, 0.02], [0.505, 1.0, 0.03], [0.47, 0.935, 0.03], [-0.47, 0.935, 0.03], [-0.505, 1.0, 0.03], [-0.53, 1.098, 0.02], [-0.82, 1.098, 0.012], [-0.82, 1.0, 0.03]], 0, n);
  o.push(tole('x', ar, xq - 0.016, 0.032, R, [conge([[-0.27, 0.6, 0.03], [-0.02, 0.6, 0.03], [0.03, 0.72, 0.05], [0.02, 0.895, 0.03], [-0.25, 0.895, 0.05], [-0.27, 0.8, 0.05]], 0, n), ov(-0.385, 0.6, 0.065, 0.034, 0.033, n), ov(0.36, 0.6, 0.065, 0.034, 0.033, n), ...(e ? [] : [-0.7, -0.5, -0.12, 0.12, 0.5, 0.7].flatMap((z) => (Math.abs(z) > 0.6 ? [[z, 1.04, 0.0105]] : [[z, Math.abs(z) < 0.2 ? 0.55 : 0.865, 0.0105], [z, 0.55, 0.0105]])).filter((q, i, l) => l.findIndex((w) => w[0] === q[0] && w[1] === q[1]) === i))]));
  for (const s of [-1, 1]) o.push(S.lathe([[0, xq], [0.038, xq], [0.038, XP(1737)], [0.033, XP(1742)], [0, XP(1742)]].map(([r, x]) => [r, x]).reverse(), R, { axis: 'x', seg: e ? 20 : 40, pos: [0, 0.812, s * 0.32] }));
  for (const s of [-1, 1]) {
    // flanc de 1 po : lumière ronde de passage, ouverture arrière, trou rond
    const fl = conge([[xq, 0.5], [XB(1580), YB(1037), 0.1], [XB(1268), YB(1066), 0.05], [xav, 0.355, 0.015], [xav, yf, 0.015], [xq, yf]], 0, n);
    const lum = ov((XB(1089) + XB(1219)) / 2, (YB(938) + YB(1010)) / 2, 0.232, 0.128, 0.1, e ? 3 : 8), lar = ov(XB(1575), 0.685, 0.115, 0.125, 0.06, e ? 3 : 6);
    o.push(tole('z', fl, s * zf, 0.0254, R, [lum, lar, [XB(1255), YB(1048), 0.02], ...(e ? [] : [[XB(1085), YB(962), 0.008], [XB(1085), YB(1044), 0.008], [XB(1226), YB(962), 0.008], [XB(1226), YB(1044), 0.008]])]));
    if (!e) o.push(T(tuyau([...lum, lum[0], lum[1]].filter((_, i) => i % 2 === 0).map(([a, b]) => [a, b, 0]), 0.008, R, { rc: 0.01, radial: 6 }), [0, 0, s * (zf - 0.005)])); // bourrelet de lumière
    // semelle plate en haut du flanc et paroi verticale de l'aile, avec sa lumière fermée par la plaque 47
    o.push(bloc(xq, XB(1262), yf - 0.0095, yf, s * 0.5, s * 0.625, R));
    const pa = conge([[XB(1262), yf], [XB(1275), YB(903)], [-1.219, 1.205], [-2.007, 1.205], [XB(1553), YB(866)], [xq, 1.087], [xq, yf]], 0, n);
    o.push(tole('z', pa, s * 0.62, 0.0065, R, [ov((XB(1372) + XB(1478)) / 2, 1.055, 0.18, 0.082, 0.08, e ? 3 : 8), ...(s < 0 ? [conge([[-2.52, 0.96], [-2.32, 0.96], [-2.26, 1.05], [-2.52, 1.05]], 0.02, n)] : [])]));
    // dessus de l'aile : tôle pliée suivant le profil ; pan coupé intérieur au-dessus de la roue
    const zi = 0.737, ze = ZP(1015);
    o.push(T(S.extrude(pliage(PROFIL_AR, 0.0065, 0.018), ze - zi, R), [0, 0, (s * (zi + ze)) / 2]));
    const bande = (l) => T(S.extrude(pliage(l, 0.0065, 0.018), zi - 0.62 + 0.004, R), [0, 0, s * (zi + 0.62) / 2]);
    o.push(bande([[XB(1275), YB(903)], [-1.219, 1.205]]), bande([[-2.007, 1.205], [XB(1548), YB(855)], [XB(1560), YB(862)], [XB(1709), YB(862)]]));
    const xa = -1.219, xb = -2.007, pan = [[xa, 1.205, 0.62], [xb, 1.205, 0.62], [-1.955, 1.2835, zi], [-1.287, 1.2835, zi]], g = new THREE.BufferGeometry(), P3 = [];
    const tri = (...l) => { const q = l.map((p) => [p[0], p[1], s * p[2]]); P3.push(...q[0], ...q[1], ...q[2], ...q[0].map((v, k) => (k === 1 ? v - 0.004 : v)), ...q[2].map((v, k) => (k === 1 ? v - 0.004 : v)), ...q[1].map((v, k) => (k === 1 ? v - 0.004 : v)), ...q[0], ...q[2], ...q[1]); };
    tri(pan[0], pan[1], pan[2]); tri(pan[0], pan[2], pan[3]);
    for (const [A, m, B] of [[pan[0], [-1.25, 1.2575, zi], pan[3]], [pan[1], [-1.985, 1.262, zi], pan[2]]]) { tri(A, [A[0], A[1], zi], m); tri(A, m, B); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); g.computeVertexNormals(); o.push(new THREE.Mesh(g, S.box(1, 1, 1, R).material));
    if (!e) { o.push(soud([[-1.23, 1.205, s * 0.617], [-2.0, 1.205, s * 0.617]], 0.006), soud([[XB(1280), yf + 0.003, s * 0.616], [xq + 0.02, yf + 0.003, s * 0.616]], 0.006), soud([[XP(1070), yf - 0.005, s * 0.543], [XB(1262), yf - 0.005, s * 0.543]], 0.007)); }
    for (const [x, z] of [[1580, 519], [1580, 554], [1661, 519], [1661, 554], [1693, 521], [1693, 558], [1705, 521], [1705, 558]]) o.push(S.cyl(0.0065, 0.0012, 'black', { seg: 8, pos: [XP(x), YB(862) + 0.0036, s * Math.abs(ZP(z))] }));
  }
  // langues d'articulation de 2 po (haut et bas) : fer à cheval, nez rond autour de l'axe
  const fer = (trou) => { const nez = Array.from({ length: e ? 6 : 13 }, (_, i) => { const a = 0.98 - (0.98 * i) / (e ? 5 : 12); return [XA + Math.cos(a) * RN, Math.sin(a) * RN]; });
    const ext = [[XP(1137), 0.518], [XP(1052), 0.5445, 0.01], [XP(1046), 0.53, 0.01], ...nez], m = [...ext, ...ext.slice().reverse().filter((p) => p[1] > 1e-6).map((p) => [p[0], -p[1], p[2]])];
    const int = [[XP(1137), 0.455], [XP(1085), 0.36, 0.08], [XP(1047), 0.2, 0.1], [XP(1047), 0]]; const it = [...int.map(([x, z, r]) => [x, -z, r]), ...int.slice(0, -1).reverse()]; void trou; return conge([...m, ...it], 0, e ? 3 : 8); };
  for (const y of [0.8765, 0.429]) o.push(plaq(fer(), y, 0.0508, [[XA, 0, 0.0635], ...(e ? [] : trousC(8, 0.088, 0.0068, PI / 8, XA, 0))]));
  for (const s of [-1, 1]) o.push(bloc(XP(1054), XP(1066), 0.455, 0.852, s * 0.47, s * 0.519, R), tole('z', conge([[XP(1050), 0.453], [XP(1137), 0.453], [XP(1108), 0.853], [XP(1050), 0.853]], 0.01), s * 0.44, 0.0127, R));
  // support de la boîte : deux consoles et cloison sous la langue haute
  for (const s of [-1, 1]) o.push(bloc(XC(1100), XC(1035), 0.66, 0.852, s * 0.128, s * 0.148, R), bloc(-0.402, -0.374, 0.63, 0.75, s * 0.128, s * 0.18, R));
  // traverse des attaches arrière des vérins de direction (deux plaques) et support des distributeurs
  for (const y of [0.672, 0.578]) o.push(plaq(conge(sym([[XP(1230), 0.518], [XP(1230), 0.34, 0.03], [XP(1250), 0.2, 0.06], [XP(1250), 0.0]].map((p) => p)).concat([[XP(1281), -0.518], [XP(1270), -0.18, 0.1], [XP(1270), 0.18, 0.1], [XP(1281), 0.518]]), 0, n), y, 0.0318, e ? [] : deux((s) => [REP.dirAr[0], s * REP.dirAr[2], 0.0262])));
  o.push(bloc(XP(1281), XP(1256), 0.59, 0.66, -0.5, 0.5, R));
  // tôle pliée de fermeture devant l'essieu, deux traverses en tôle pliée formée, selles de tourillon, bosse du butoir
  const travers = (pts, z0, z1, t = 0.0095, r = 0.02) => T(S.extrude(pliage(pts, t, r), z1 - z0, R), [0, 0, (z0 + z1) / 2]);
  o.push(travers([[-1.05, 0.905], [-1.052, 0.808], [-1.245, 0.808]], -0.518, 0.518, 0.008));
  for (const [a, b] of [[XC(1311), XC(1353)], [XC(1462), XC(1505)]]) {
    o.push(travers([[a, 0.70], [a, 0.80], [b, 0.80], [b, 0.70]], -0.518, 0.518, 0.0127, 0.028));
    const m = (a + b) / 2; o.push(bloc(b + 0.012, a - 0.012, 0.69, 0.716, -0.24, 0.24, R), bloc(b + 0.02, a - 0.02, 0.648, 0.69, -0.18, 0.18, R, 0.004)); void m;
    if (!e) o.push(...deux((s) => vis([[XP(a > -1.5 ? 1356 : 1497), 0.8055, s * 0.41]], 0.012, { len: 0.001, m: R, rondelle: false })));
  }
  // bosse formée au-dessus de l'essieu, qui reçoit les deux butoirs
  for (const s of [-1, 1]) o.push(T(S.extrude(pliage([[XC(1373), 0.715], [XC(1376), 0.822], [XC(1449), 0.822], [XC(1452), 0.715]], 0.0127, 0.03), 0.16, R), [0, 0, s * 0.43]));
  // quatre poteaux carrés de 4 po à tête percée, reliés deux à deux ; ceux de droite montent plus haut
  const { x: px, z: pz, y: ph } = REP.poteaux;
  px.forEach((x) => { pz.forEach((z, j) => {
    const h = ph[j]; o.push(hss([x, 0.79, z], [x, h - 0.0165, z], 0.1016, 0.1016, R, { t: 0.0064, r: 0.014 }), tole('y', rr(0.108, 0.108, 0.004, 2, x, z), h - 0.008, 0.016, R, [[x, z, 0.0385], ...(e ? [] : [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [x + a * 0.042, z + b * 0.042, 0.0055]))]));
    o.push(tole('y', conge([[x - 0.055, z - 0.095], [x + 0.055, z - 0.06], [x + 0.055, z + 0.06], [x - 0.055, z + 0.095]].map(([a, b]) => [x > -1.5 ? a : 2 * x - a, b]), 0.015, 3), 0.8, 0.0127, R));
    // échancrure ronde sous la tête (passage du boulon du support de moteur)
    const s2 = x > -1.5 ? 1 : -1; if (!e) o.push(T(S.extrude(conge([[-0.03, 0], [0.03, 0], [0.03, -0.04, 0.028], [-0.03, -0.04, 0.028]], 0, 5), 0.0012, 'black'), [x + s2 * 0.0512, h - 0.017, z], [0, PI / 2, 0]));
  });
  o.push(hss([x, 1.14, pz[0] + 0.05], [x, 1.14, pz[1] - 0.05], 0.0508, 0.0508, R)); });
  o.push(hss([px[1] + 0.05, 1.05, pz[0] - 0.0], [px[1] + 0.09, 1.05, pz[0]], 0.03, 0.03, R));
  // poutre des stabilisateurs (6 × 6 po) qui traverse les flancs, tubes ronds de passage
  o.push(hss([REP.stab[0], 0.656, -0.772], [REP.stab[0], 0.656, 0.772], 0.152, 0.16, R, { t: 0.0095, r: 0.024, creux: !e }));
  for (const s of [-1, 1]) o.push(tole('x', conge([[s * 0.545, 0.90], [s * 0.76, 0.745], [s * 0.545, 0.745]], 0.01), REP.stab[0], 0.0127, R));
  // tube de traverse bas à l'avant de l'essieu, plaque à deux trous
  o.push(hss([XC(1276), 0.33 + 0.115, -0.5], [XC(1276), 0.445, 0.5], 0.066, 0.076, R));
  // attaches de la cabine et du compartiment : oreilles rondes, extérieures aux flancs
  const oreille = (x, z0, z1, h, zt = (z0 + z1) / 2) => tole('x', conge([[z0, yf - 0.065], [z1, yf - 0.065], [zt + Math.sign(z0) * 0.043, h - 0.05], [zt + Math.sign(z0) * 0.043, h, 0.042], [zt - Math.sign(z0) * 0.043, h, 0.042], [zt - Math.sign(z0) * 0.043, h - 0.05]].map((p) => p), 0, n), x, 0.0222, R, [[zt, h - 0.046, 0.0205]]);
  for (const x of [XP(1102), XP(1128.5), XP(1246), XP(1275.5)]) o.push(oreille(x, -0.49, -0.655, 1.099, -0.542)); // trous sur les pivots de P278 (y 1,053)
  o.push(oreille(XP(1246), 0.468, 0.655, 1.099, 0.515));
  { const x = XP(1270), t = 0.0222, z = 0.605; o.push(tole('x', conge([[0.468, 0.855], [0.655, 0.855], [0.655, 1.13], [0.468, 1.13]], 0), x, t, R, [[0.515, 1.053, 0.0205]]), T(S.extrude([[-t / 2, 0], [t / 2, 0], [t / 2 - 0.036, 0.1], [-t / 2 - 0.036, 0.1]], 0.12, R), [x, 1.13, 0.595]), tole('x', conge([[0.535, 1.23], [0.655, 1.23], [0.65, 1.364, 0.045], [0.56, 1.364, 0.045]], 0, n), x - 0.036, t, R, [[z, 1.315, 0.0205]])); }
  for (const x of [XP(1115), XP(1260)]) o.push(cylE('x', x - 0.016, x + 0.016, 0.02, 0.96, -0.6, R, 16));
  // coin avant droit : boîte ouverte et oreille de levage ; patte d'arrimage plate de chaque côté en bas
  o.push(tole('z', conge([[XP(1108), 0.9], [XP(1053), 0.9], [XP(1053), 0.965], [-0.345, 1.09, 0.05], [-0.435, 1.09, 0.05], [-0.445, 0.98]], 0, n), 0.527, 0.0222, R, [[-0.392, 1.035, 0.021]]), bloc(XP(1108), XP(1053), 0.896, 0.905, 0.32, 0.53, R), bloc(XP(1108), XP(1053), 0.905, 0.965, 0.318, 0.327, R), bloc(XP(1056), XP(1053), 0.905, 0.965, 0.327, 0.516, R));
  o.push(plaq(conge([[XP(1055), 0.54], [XP(1140), 0.54], [XP(1086), 0.647, 0.03], [XP(1056), 0.65, 0.03]], 0, n), 0.372, 0.0254, [[XP(1073), ZP(917), 0.021]]));
  // rebord avant gauche en équerre, cadre bas soudé
  o.push(bloc(XP(1137), XP(1058), 0.905, 0.93, -0.519, -0.44, R, 0.003));
  if (!e) o.push(...deux((s) => soud([[XP(1130), 0.853, s * 0.517], [XP(1060), 0.853, s * 0.517]], 0.011)));
  return fondre(o);
}
void [XE, YE, YC, ZP, V, G, cercle, miroir];
