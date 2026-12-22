// P172 (TVK) = P174 (roues) : actionneur rotatif à deux crémaillères, 360°. Cotes lues sur les coupes P172 (16,3 px/po : vis de 5/8,
// 3/4 et 1 po, alésage de 5 po). Origine : axe de rotation, à la face qui porte la plaque du mât (P024, P156) ; tubes selon Y,
// axe selon X, crémaillères à ±Z. Tout est tracé autour du centre du carter, à x = -0,357.
import { PO } from '../outils.js';
import { F, ecr6, cube, S, G, T, V, PI, bague, disque, tourne, cylE, pr, coude90, orifice, geoVis, geoRond, geoEcrou, poses, graisseur, cartouche, M, tz, tx, tole, bloc } from './commun.js';

export const XC = -0.357;             // centre du carter par rapport à la face d'appui
const R = M.fonteR, K = 0.0254 / 16.3;
const RC = 0.177, YT = 0.0907;        // rayon des brides ; axe des tubes (±Z)
const carre = (w, h, r = 0.004) => { const o = []; for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) for (let i = 0; i <= 3; i++) { const a = ((a0 + 30 * i) * PI) / 180; o.push([sx * (w / 2 - r) + r * Math.cos(a), sy * (h / 2 - r) + r * Math.sin(a)]); } return o; };
const cercleX = (n, r, x, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * 2 * PI; return [x, Math.cos(a) * r, Math.sin(a) * r]; });
const demi = (rExt, rInt, x0, x1, s, m = R) => { // demi-bague d'axe X, côté s de z
  const n = 24, a = Array.from({ length: n + 1 }, (_, i) => -PI / 2 + (PI * i) / n), e = 0.0008;
  return tx([...a.map((t) => [s * (e + Math.cos(t) * rExt), Math.sin(t) * rExt]), ...a.reverse().map((t) => [s * (e + Math.cos(t) * rInt), Math.sin(t) * rInt])], x1 - x0, m, { x: (x0 + x1) / 2 });
};

export const actionneur = (std) => (api, { ensemble = false } = {}) => {
  const seg = ensemble ? 28 : 48;
  const p = (ref, o, e, q) => api.part(ref, T(G(o), [XC, 0, 0]), e, q);
  const dec = (l) => l.map(([q, d]) => [[q[0] + XC, q[1], q[2]], d]);
  const vp = (ref, geo, m, l, e, o) => poses(api, ref, geo, m, dec(l), e, { leger: ensemble, ...o });
  // ---- carter
  const boss = [1, -1].map((s) => bague(0.105, 0.02, s > 0 ? 0.1735 : -0.184, s > 0 ? 0.184 : -0.1735, 'steel', 'z', [0, 0, 0], seg));
  const tr = []; for (const [y, x] of [[0.0557, 0.13], [0.13, 0.0427]]) for (const a of [1, -1]) for (const b of [1, -1]) tr.push([a * x, b * y, 0.0082]);
  const flanc = [1, -1].map((s) => tz(carre(0.301, 0.358, 0.005), 0.02, R, { z: s * 0.1665, trous: [...tr, [0.108, 0.109, 0.0255]] }));
  const corps = [flanc, boss, [1, -1].map((s) => bloc(-0.1505, 0.1505, s * 0.128, s * 0.179, -0.157, 0.157, R, 0.003)), bague(0.166, 0.128, -0.151, 0.1535, R, 'x', [0, 0, 0], seg), [1, -1].map((s) => cylE('z', s * 0.12, s * 0.16, 0.026, 0.108, 0.109, 'black', 20))];
  if (ensemble) corps.push(disque(0.1, -0.14, 0.14, R, 'x', [0, 0, 0], 12));
  p('6', F(corps), [0, 0, 0]);
  // ---- tubes, brides, fonds ; quatre bouts (sy : haut, bas ; sz : droite, gauche)
  const bouts = [[1, 1], [1, -1], [-1, 1], [-1, -1]], prises = {}, vB = [], coudes = [], bride = (y, sy, sz) => {
    const z = sz * YT, h = 0.0385;
    return F(T(S.extrude(carre(0.203, 0.1735, 0.003), h, R, { holes: [[0, 0, 0.0735]] }), [0, y, z], [PI / 2, 0, 0]));
  };
  const visB = (z) => [[0.086, 0.066], [0.086, 0.022], [0.086, -0.022], [0.086, -0.066], [-0.086, 0.066], [-0.086, 0.022], [-0.086, -0.022], [-0.086, -0.066]].map(([x, dz]) => [x, z + dz]);
  bouts.forEach(([sy, sz], i) => {
    const z = sz * YT, q = { noLabel: i > 0 }, e = [0, sy * 0.3, sz * 0.05];
    p('11', F(bague(0.0725, 2.5 * PO, sy > 0 ? 0.147 : -0.734, sy > 0 ? 0.734 : -0.147, R, 'y', [0, 0, z], seg)), e, q);
    p('12', bride(sy * 0.1985, sy, sz), [0, sy * 0.13, sz * 0.03], q);
    p('12', bride(sy * 0.7035, sy, sz), [0, sy * 0.44, sz * 0.05], { noLabel: true });
    for (const [y, d] of [[0.218, 1], [0.684, -1]]) for (const [x, zz] of visB(z)) vB.push([[x, sy * y, zz], [0, sy * d, 0]]);
    // Fond : bloc à encoche de soupape ; à droite ou à gauche selon le côté
    const y0 = 0.7235, y1 = 0.771, n = 0.026, w = 0.102, a = sz * 0.0015, b = sz * 0.1765, c = sz * 0.146;
    const ct = [[-w, a], [w, a], [w, b], [n, b], [n, c], [-n, c], [-n, b], [-w, b]];
    p(sy * sz > 0 ? '13' : '14', F(tole('y', ct, sy * (y0 + y1) / 2, y1 - y0, R), disque(0.0625, sy > 0 ? 0.712 : -0.7245, sy > 0 ? 0.7245 : -0.712, 'steel', 'y', [0, 0, z], seg),
      [0.1, 0.137].map((k) => orifice([w - 0.0005, sy * 0.7525, sz * k], [1, 0, 0], 0.0082, 0.0012))), [0, sy * 0.62, sz * 0.05], { noLabel: i > 1 });
    p('23', cartouche([0, sy * 0.752, sz * 0.146], [0, 0, sz], 0.0128), [0, sy * 0.62, sz * 0.24], q);
    [0.1, 0.137].forEach((k, j) => {
      const nom = `${sy > 0 ? 'haut' : 'bas'}${sz > 0 ? 'D' : 'G'}${j + 1}`, pt = [w + XC + 0.001, sy * 0.7525, sz * k];
      if (std) { if (!ensemble) api.part('24', cylE('x', pt[0] - 0.016, pt[0] - 0.006, 0.0052, pt[1], pt[2], 'steel', 14), [0.1, sy * 0.62, 0], { noLabel: i + j > 0 }); const l = coude90(pt, [1, 0, 0], [0, -1, 0], 0.0058); coudes.push(l.o); prises[nom] = l.q; } else prises[nom] = pr(pt, [1, 0, 0]);
    });
  });
  coudes.forEach((o, i) => api.part('35', G(o), [0.16, i < 4 ? 0.62 : -0.62, 0], { noLabel: i > 0 }));
  const TP = std ? ['40', '41'] : ['34', '40'], VC = cercleX(12, 0.153, -0.1705, PI / 12);
  if (!ensemble) vp(TP[1], geoRond(0.0159, 0.0028), 'steel', [...vB, ...VC.map((q) => [q.with(0, -0.168), [-1, 0, 0]])], 0.05);
  vp(TP[0], geoVis(0.0159, ensemble ? 0.004 : 0.0445, ensemble ? 'cy' : '12p'), 'steel', [...vB, ...VC.map((q) => [q.with(0, -0.168), [-1, 0, 0]])], 0.1, { recul: 0.0028 });
  // ---- couvercle fermé, couvercle ouvert, collier en deux moitiés
  p('16', F(tourne([[0, -0.168], [RC - 0.002, -0.168], [RC, -0.166], [RC, -0.151], [0.128, -0.151], [0.128, -0.1462], [0.116, -0.1462], [0.116, -0.154], [0, -0.154]], R, 'x', undefined, seg)), [-0.3, 0, 0]);
  p('4', F(T(ecr6(0.0143, 0.006, 'brass', { axis: 'x' }), [-0.171, 0, 0]), disque(0.005, -0.18, -0.174, 'brass', 'x', [0, 0, 0], 12)), [-0.4, 0, 0]);
  p('3', graisseur([-0.168, 0.09, 0.028], [-1, 0, 0]), [-0.4, 0.03, 0]);
  p('3', graisseur([0.06, 0.179, 0.12], [0, 1, 0]), [0, 0.1, 0], { noLabel: true }); p('3', graisseur([0.21, 0.09, 0.09], [0, 0.707, 0.707]), [0, 0.1, 0.1], { noLabel: true }); p('3', graisseur([0.21, -0.09, 0.09], [0, -0.707, 0.707]), [0, -0.1, 0.1], { noLabel: true });
  p('17', bague(RC, 0.1055, 0.1575, 0.1715, R, 'x', [0, 0, 0], seg), [0.08, 0, 0]);
  const collier = (s, filete) => F(demi(RC, 0.1055, 0.1722, 0.19, s), demi(0.127, 0.1055, 0.19, 0.2595, s), demi(RC, 0.1185, 0.2595, 0.2715, s), demi(RC, 0.104, 0.2715, 0.2985, s),
    [1, -1].map((k) => cylE('y', k * 0.118, k * 0.1605, 0.0145, 0.279, s * 0.02, 'black', 14)).filter(() => !filete && !ensemble));
  p(std ? '32' : '31', collier(1, true), [0.16, 0, 0.26]); p(std ? '33' : '32', collier(-1, false), [0.16, 0, -0.26]);
  const VC2 = cercleX(12, 0.152, 0.19, PI / 12), B2 = std ? ['37', '44'] : ['35', '43'];
  vp(B2[1], geoRond(0.0159), 'zinc', VC2.map((q) => [q, [1, 0, 0]]), 0.2); vp(B2[0], geoVis(0.0159, ensemble ? 0.004 : 0.057), 'zinc', VC2.map((q) => [q, [1, 0, 0]]), 0.26, { recul: 0.0025 });
  const SC = [1, -1].map((k) => [[0.279, k * 0.14, -0.037], [0, 0, -1]]), B3 = std ? ['38', '42'] : ['38', '41'];
  vp(B3[1], geoRond(0.019), 'steel', SC, [0.16, 0, -0.4]); vp(B3[0], geoVis(0.019, 0.05, 'cy'), 'blackOxide', SC, [0.16, 0, -0.5], { recul: 0.003 });
  // ---- plateau de sortie, retenue, vis du mât et de l'arbre
  const trB = cercleX(12, 0.153, 0).map(([, y, z]) => [z, y, 0.0098]);
  p(std ? '31' : '30', F(tx(cercleX(ensemble ? 40 : 64, RC, 0).map(([, y, z]) => [z, y]), 0.032, R, { x: 0.341, trous: [...(ensemble ? [] : trB), [0, 0, 0.0535]] }), tourne([[0.0634, 0.179], [0.1035, 0.179], [0.1035, 0.268], [0.117, 0.268], [0.117, 0.2865], [0.1035, 0.2865], [0.1035, 0.313], [0.118, 0.3252], [0.0535, 0.3252], [0.0634, 0.179]], 'steel', 'x', undefined, seg), bague(0.086, 0.0535, 0.355, 0.3625, 'steel', 'x', [0, 0, 0], seg)), [0.5, 0, 0]);
  p('18', F(disque(0.0764, 0.3632, 0.3785, 'steel', 'x', [0, 0, 0], seg)), [0.72, 0, 0]);
  const S1 = cercleX(3, 0.0325, 0.3785, 0.5), B4 = std ? ['39', '43'] : ['39', '42'];
  vp(B4[1], geoRond(0.0254, 0.004), 'steel', S1.map((q) => [q, [1, 0, 0]]), [0.8, 0, 0]); vp(B4[0], geoVis(0.0254, ensemble ? 0.006 : 0.05, 'cy'), 'blackOxide', S1.map((q) => [q, [1, 0, 0]]), [0.9, 0, 0], { recul: 0.004 });
  const FB = cercleX(12, 0.153, 0.325).map((q) => [q, [-1, 0, 0]]), B5 = std ? ['36', '45'] : ['37', '44'];
  vp(B5[1], geoRond(0.019), 'zinc', FB, [0.4, 0, 0]); vp(B5[0], geoVis(0.019, 0.0635), 'zinc', FB, [0.34, 0, 0], { recul: 0.003 });
  // ---- réglage des paliers de crémaillère, trois par côté
  const aj = []; for (const s of [1, -1]) for (const y of [-0.0642, 0, 0.0642]) aj.push([[0, y, s * 0.184], [0, 0, s]]);
  vp(std ? '46' : '36', geoEcrou(0.019, 0.0095), 'zinc', aj, 0.1, { recul: 0.004 }); vp('1', geoRond(0.021, 0.004, 0.85), 'steel', aj, 0.05);
  vp('5', memoAj(), 'steel', aj, 0.17);
  if (ensemble) return { view: { prises } };
  vp('2', geoRond(0.0205, 0.0026, 0.92), M.joint, aj, 0.02, { recul: -0.004 });
  // ---- intérieur : arbre à pignon, roulements coniques, crémaillères, pistons
  const dent = 0.019 * 0.92, cr = (s) => { // crémaillère : dents vers le pignon
    const n = 42, L = 0.794, o = [[-L / 2, 0.129], [-L / 2, 0.0634]]; const y0 = -(n * dent) / 2;
    for (let i = 0; i < n; i++) { const y = y0 + i * dent; if (Math.abs(y + dent / 2) < 0.31) o.push([y + dent * 0.08, 0.0725], [y + dent * 0.3, 0.0634], [y + dent * 0.7, 0.0634], [y + dent * 0.92, 0.0725]); }
    o.push([L / 2, 0.0634], [L / 2, 0.129]);
    return T(S.extrude(o.map(([y, z]) => [z * s, y]), 0.1, M.guide), [0, 0, 0], [0, 0, 0], null);
  };
  const vue = (o) => { const g = G(o); g.rotation.y = -PI / 2; return G(g); }; // (x, y) du profil → (z, y)
  for (const [i, s] of [1, -1].entries()) {
    const e = [-0.45, 0, s * 0.35];
    p('8', F(vue(cr(s))), e, { noLabel: i > 0 });
    p('9', F(bloc(-0.038, 0.038, -0.084, 0.084, s * 0.1295, s * 0.146, 'brass', 0.004)), [-0.45, 0, s * 0.5], { noLabel: i > 0 });
  }
  bouts.forEach(([sy, sz], i) => {
    const z = sz * YT, q = { noLabel: i > 0 }, e = [-0.45, sy * 0.22, sz * 0.35], y0 = 0.3974, y1 = 0.4753, o = (a, b) => (sy > 0 ? [a, b] : [-b, -a]);
    p('10', F(disque(2.5 * PO - 0.0006, ...o(y0, y1), 'steel', 'y', [0, 0, z], 40), cylE('y', sy * 0.375, sy * y0, 0.016, 0, z, 'steel', 20)), e, q);
    p(std ? '30' : '29', cylE('z', z - 0.028, z + 0.028, 0.0032, 0, sy * 0.388, 'steel', 10), [-0.45, sy * 0.1, sz * 0.35], q);
    p('22', bague(2.5 * PO, 0.0585, ...o(0.4313, 0.4425), 'rubber', 'y', [0, 0, z], 36), [-0.6, sy * 0.3, sz * 0.35], q);
    for (const [k, a] of [0.402, 0.4525].entries()) p(std ? '26' : '25', bague(2.5 * PO, 0.0605, ...o(a, a + 0.0165), M.polymere, 'y', [0, 0, z], 36), [-0.6, sy * (k ? 0.36 : 0.24), sz * 0.35], { noLabel: i > 0 || k > 0 });
    for (const [k, y] of [0.1815, 0.7195].entries()) {
      p('15', bague(0.0758, 0.0705, ...o(y - 0.003, y + 0.003), 'steel', 'y', [0, 0, z], 30), [0.3, sy * (k ? 0.5 : 0.18), sz * 0.05], { noLabel: i > 0 || k > 0 });
      p(std ? '28' : '27', S.torus(0.0735, 0.0018, M.joint, { axis: 'y', pos: [0, sy * (y + (k ? 0.006 : -0.008)), z] }), [0.38, sy * (k ? 0.52 : 0.16), sz * 0.05], { noLabel: i > 0 || k > 0 });
    }
  });
  const ax = (d) => [-0.42 - d, 0, 0];
  p('7', F(tourne([[0, -0.1475], [0.0615, -0.1475], [0.0633, -0.1455], [0.0633, 0.175], [0.0524, 0.354], [0.05, 0.356], [0, 0.356]], M.guide, 'x', undefined, 40), T(S.gear(0.067, 0.0765, 24, 0.11, M.guide, { axis: 'x' }), [0, 0, 0])), ax(0));
  p(std ? '34' : '33', T(cube(0.1333, 0.0318, 0.0318, 'steel', { r: 0.002 }), [0.262, 0.053, 0]), [-0.42, 0.14, 0]);
  const cone = (x, s) => F(tourne(s > 0 ? [[0.0636, x], [0.098, x], [0.082, x + 0.055], [0.0636, x + 0.06], [0.0636, x]] : [[0.0636, x - 0.06], [0.082, x - 0.055], [0.098, x], [0.0636, x], [0.0636, x - 0.06]], 'steel', 'x', undefined, 40),
    Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * 2 * PI, o = S.cyl(0.0085, 0.042, 'chrome', { axis: 'x', seg: 8 }); const g = G(o); g.position.set(x + s * 0.03, 0.098, 0); g.rotation.z = -s * 0.24; const h = G(g); h.rotation.x = a; return h; }));
  const coupe = (x, s) => tourne(s > 0 ? [[0.1155, x], [0.128, x], [0.128, x + 0.045], [0.1035, x + 0.045], [0.1155, x]] : [[0.1035, x - 0.045], [0.128, x - 0.045], [0.128, x], [0.1155, x], [0.1035, x - 0.045]], 'steel', 'x', undefined, 40);
  const RK = std ? ['25', '29', '27'] : ['24', '28', '26'];
  p(RK[0], cone(0.093, 1), [-0.2, 0.32, 0]); p(RK[0], cone(-0.087, -1), [-0.75, 0, 0], { noLabel: true });
  p(RK[1], coupe(0.104, 1), [-0.1, 0.45, 0]); p(RK[1], coupe(-0.1, -1), [-0.85, 0, 0], { noLabel: true });
  p('19', bague(0.0805, 0.0635, 0.154, 0.176, 'steel', 'x'), [0.04, 0.38, 0]); p(RK[2], bague(0.0925, 0.0807, 0.158, 0.17, 'rubber', 'x'), [0.1, 0.45, 0]);
  p('20', bague(0.088, 0.0635, 0.0625, 0.0715, 'steel', 'x'), [-0.28, 0.3, 0]); p('20', bague(0.088, 0.0635, -0.0715, -0.0625, 'steel', 'x'), [-0.66, 0, 0], { noLabel: true });
  for (let i = 0; i < 3; i++) p('21', bague(RC, 0.129, 0.1537 + i * 0.0012, 0.1545 + i * 0.0012, 'brass', 'x', [0, 0, 0], 40), [0.02 + i * 0.02, 0, 0], { noLabel: i > 0 });
  return { view: { dir: [0.7, 0.45, 0.6], prises } };
};
let _aj; const memoAj = () => (_aj ||= (() => { const g = S.lathe([[0, -0.036], [0.0065, -0.036], [0.0065, -0.024], [0.0095, -0.022], [0.0095, 0.017], [0.0085, 0.019], [0, 0.019]], 'steel', { seg: 14 }), c = cube(0.011, 0.009, 0.011, 'steel', { pos: [0, 0.0225, 0] }); return F(g, c).children[0].geometry; })());
