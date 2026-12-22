// P198, P200, P202 : dévidoir de câble. Origine : axe du dévidoir, plan de la jante extérieure (gauche) ; moyeu selon Z, coffret vers +Z,
// pivot du bras vers l'arrière (-X). Le guide-câble (P202) est à sa place sur le marchepied, 1,45 m derrière le moyeu.
import { S, THREE, M, G, T, P, PI, rad, fondre, tz, tx, ty, bloc, hss, vis, visDir, soud, barre, bague, disque, cylE, conge, rr, arc, poser, visCreuse, torique, geoDe, m4, axeY } from '../outils.js';
import { mat } from '../../../viewer/materials.js';
import { vers, hexa, cylY } from './pieces.js';

export const PIVOT = [-0.61, -0.41, 0.5];
const JANTE = 0.66, ZA = 0.247; // jante Ø 1,35 m, écart des flasques (mesurés)

function flasque(n, z, prof, larg, a0, sens, leger) {
  const g = G(), geo = geoDe(leger ? S.box(JANTE - 0.075, larg, prof, 'galva')
    : S.extrude([[-larg / 2, -prof / 2], [larg / 2, -prof / 2], [larg / 2, prof / 2], [larg / 2 - 0.0045, prof / 2], [larg / 2 - 0.0045, -prof / 2 + 0.0045], [-larg / 2 + 0.0045, -prof / 2 + 0.0045], [-larg / 2 + 0.0045, prof / 2], [-larg / 2, prof / 2]], JANTE - 0.075, 'galva'));
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * 2 * PI, o = new THREE.Mesh(geo, mat('galva')), b = G(o);
    if (!leger) { o.rotation.set(0, PI / 2, 0); if (sens > 0) o.rotation.set(0, PI / 2, PI); const w = G(o); w.rotation.x = sens > 0 ? -PI / 2 : PI / 2; b.add(w); }
    b.position.set(Math.cos(a) * (JANTE + 0.075) / 2, Math.sin(a) * (JANTE + 0.075) / 2, z); b.rotation.z = a; g.add(b);
  }
  g.add(T(new THREE.Mesh(new THREE.TorusGeometry(JANTE, 0.0135, leger ? 8 : 14, leger ? 56 : 96), mat('galva')), [0, 0, z]));
  return g;
}
function touret(leger) {
  const g = G(), rt = 0.375, seg = leger ? 40 : 80;
  g.add(flasque(12, 0, 0.026, 0.042, rad(90), 1, leger), flasque(12, ZA, 0.018, 0.05, rad(105), -1, leger));
  // tambour et joues
  g.add(S.lathe([[0.1, 0.018], [rt, 0.018], [rt + 0.008, 0.02], [rt + 0.008, 0.03], [rt, 0.032], [rt, ZA - 0.032], [rt + 0.008, ZA - 0.03], [rt + 0.008, ZA - 0.018], [0.1, ZA - 0.018]], 'galva', { axis: 'z', seg }));
  // moyeu : flasque boulonnée, palier, bouchon
  g.add(S.lathe([[0.034, -0.03], [0.05, -0.034], [0.056, -0.034], [0.056, -0.026], [0.085, -0.026], [0.095, -0.022], [0.095, -0.012], [0.034, -0.012], [0.034, -0.03]], 'darkSteel', { axis: 'z', seg: leger ? 24 : 48 }), cylE('z', -0.02, 0.3, 0.034, 0, 0, 'steel', 24));
  // câble électrique enroulé : spires du dessus en relief, bout arrêté dans le tambour
  const rc = 0.02, n = 5, p = [[rt, 0.034], [rt + 0.105, 0.034]];
  for (let i = 0; i < n; i++) { const z = 0.036 + rc + i * 0.0405 * 0.86; for (let k = 0; k <= (leger ? 3 : 7); k++) { const a = PI - (PI * k) / (leger ? 3 : 7); p.push([rt + 0.1 + (i % 2 ? 0.006 : 0) + Math.sin(a) * rc, z - Math.cos(PI - a) * -rc * 0.9]); } }
  p.push([rt + 0.105, ZA - 0.034], [rt, ZA - 0.034]);
  g.add(S.lathe(p, 'plastic', { axis: 'z', seg }));
  if (leger) return g;
  const bh = [];
  for (let i = 0; i < 12; i++) { const a = rad(90) + (i / 12) * 2 * PI; bh.push([Math.cos(a) * 0.115, Math.sin(a) * 0.115, -0.013], [Math.cos(a) * 0.31, Math.sin(a) * 0.31, -0.013]); }
  g.add(vis(bh, 0.0127, { axis: '-z' }), vis([0, 1, 2, 3].map((i) => [Math.cos(i * PI / 2 + 0.6) * 0.07, Math.sin(i * PI / 2 + 0.6) * 0.07, -0.026]), 0.008, { axis: '-z' }));
  // pattes d'arrêt du câble sur deux rayons, réglette du tambour
  for (const [a, r] of [[rad(180), 0.33], [rad(-90), 0.42]]) g.add(P(G(tz([[-0.03, 0], [0.03, 0], [0.012, 0.045], [-0.008, 0.045]], 0.006, 'galva', { z: -0.02, trous: [[0.002, 0.026, 0.006]] })), [Math.cos(a) * r, Math.sin(a) * r, 0], [0, 0, a - PI / 2]));
  for (const x of [0, 2, 4, 6, 8, 10]) { const a = rad(90 + 30 * x + 15); g.add(barre([Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0.014], [Math.cos(a) * 0.36, Math.sin(a) * 0.36, ZA - 0.014], 0.008, 'galva', 8)); }
  return g;
}
/** Coffret du mécanisme : corps fixe et couvercle à joint oblique (45°), grenouillères, coude de câble annelé. */
function coffret(leger) {
  const g = G(), m = 'grey', x0 = -0.25, x1 = 0.43, xm = (x0 + x1) / 2, L = x1 - x0, zA = 0.3, zB = 0.5, h = 0.365, b = -0.165, t = 0.003;
  const joues = [x0 + t / 2, x1 - t / 2];
  // corps : fond, face avant (moyeu), joues coupées en biais
  const corps = [[zA, b], [zB, b], [zB, -0.03], [zA, 0.3]];
  for (const x of joues) g.add(tx(corps, t, m, { x }));
  g.add(bloc(x0, x1, b, 0.3, zA, zA + t, m, 0.001), bloc(x0, x1, b, b + t, zA, zB, m, 0.001), bloc(x0, x1, b, -0.03, zB - t, zB, m, 0.001));
  // couvercle : pan avant court, dessus à croix emboutie, face arrière
  const couv = conge([[zA - 0.012, 0.318], [zB + 0.012, -0.024], [zB + 0.012, h - 0.004, 0.015], [zA - 0.012, h - 0.004, 0.015]], 0, 4);
  for (const x of [x0 - 0.012, x1 + 0.012]) g.add(tx(couv, t, m, { x }));
  const pr = [[zA - 0.012, 0.318], ...conge([[zA - 0.012, 0.3], [zA - 0.012, h, 0.016], [zB + 0.012, h, 0.016], [zB + 0.012, -0.02]], 0, 5).slice(1, -1), [zB + 0.012, -0.024]];
  const ri = pr.map(([z, y], i) => { const a = pr[Math.max(0, i - 1)], c = pr[Math.min(pr.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [z + ((c[1] - a[1]) / l) * t, y - ((c[0] - a[0]) / l) * t]; });
  g.add(tx([...pr, ...ri.reverse()].reverse(), L + 0.024, m, { x: xm }));
  const X = (x, z) => [x, h + 0.0005, z], c0 = X(x0 + 0.03, zA + 0.03), c1 = X(x1 - 0.03, zB - 0.03), c2 = X(x0 + 0.03, zB - 0.03), c3 = X(x1 - 0.03, zA + 0.03);
  if (!leger) for (const [a, c] of [[c0, c1], [c2, c3]]) g.add(barre(a, c, 0.0022, m, 6));
  // lèvre du joint oblique : gouttière, joint, cornière
  for (const x of [x0 - 0.007, x1 + 0.007]) for (const [d, w, mm] of [[0, 0.008, m], [-0.011, 0.005, 'rubber'], [-0.02, 0.007, m]]) g.add(barre([x, 0.309 + d, zA - 0.006], [x, -0.027 + d, zB + 0.008], w / 2, mm, 6));
  for (const [d, w, mm] of [[0, 0.008, m], [-0.011, 0.005, 'rubber'], [-0.02, 0.007, m]]) g.add(barre([x0 - 0.01, 0.309 + d, zA - 0.006], [x1 + 0.01, 0.309 + d, zA - 0.006], w / 2, mm, 6));
  // châssis : deux profilés et pattes sur la platine du bras
  for (const z of [0.36, 0.58]) g.add(hss([-0.45, b - 0.03, z], [0.57, b - 0.03, z], 0.04, 0.06, 'black'));
  for (const x of [0.32, 0.54]) for (const z of [0.36, 0.58]) g.add(hss([x, b - 0.06, z], [x, PIVOT[1] + 0.045, z], 0.05, 0.05, 'black'));
  g.add(bloc(0.29, 0.57, PIVOT[1] + 0.036, PIVOT[1] + 0.045, 0.32, 0.62, 'black', 0.002));
  // coude du câble d'alimentation : bride, coude, gaine annelée fermée par un presse-étoupe
  const q = [x0, -0.035, 0.4];
  g.add(cylE('x', x0 - 0.008, x0, 0.056, q[1], q[2], 'black', 28), S.tube([[x0 - 0.005, q[1], q[2]], [x0 - 0.05, q[1], q[2]], [x0 - 0.085, q[1], q[2] + 0.03], [x0 - 0.09, q[1] + 0.004, q[2] + 0.08]], 0.036, 'black', { seg: 24, ends: 'none' }));
  for (let i = 0; i < 8; i++) g.add(cylE('z', q[2] + 0.08 + i * 0.0125, q[2] + 0.0885 + i * 0.0125, 0.033 - i * 0.0016, x0 - 0.09, q[1] + 0.004, 'plastic', 20));
  g.add(cylE('z', q[2] + 0.075, q[2] + 0.182, 0.02, x0 - 0.09, q[1] + 0.004, 'plastic', 16));
  if (leger) return g;
  g.add(vis([0.5, 2.1, 3.6, 5.2].map((a) => [x0 - 0.008, q[1] + Math.cos(a) * 0.047, q[2] + Math.sin(a) * 0.047]), 0.008, { axis: '-x' }));
  // grenouillère sur la face du moyeu, charnière à l'arrière
  for (const x of [-0.38, 0.06]) g.add(bloc(x - 0.018, x + 0.018, 0.318, 0.35, zA - 0.019, zA - 0.013, 'inox', 0.002), bloc(x - 0.013, x + 0.013, 0.262, 0.32, zA - 0.026, zA - 0.018, 'inox', 0.003), cylE('x', x - 0.02, x + 0.02, 0.005, 0.318, zA - 0.022, 'zinc', 10));
  g.add(cylE('x', x0 + 0.06, x1 - 0.06, 0.006, -0.034, zB + 0.016, 'inox', 10), vis([[x0 + 0.08, 0.18, zA - 0.0005], [x0 + 0.08, 0.06, zA - 0.0005], [x1 - 0.08, 0.18, zA - 0.0005]], 0.006, { axis: '-z' }));
  return g;
}
/** Bras : platine boulonnée, profilé, fourreau du pivot, patte percée et manivelle de blocage. */
function bras(leger) {
  const [px, py, pz] = PIVOT, g = G(), xc = 0.43, yp = py + 0.03;
  g.add(ty(conge([[xc - 0.14, pz - 0.18], [xc + 0.14, pz - 0.18], [xc + 0.14, pz + 0.1], [xc - 0.14, pz + 0.1]], 0.006), 0.016, 'rougeMRI', { y: yp - 0.002, trous: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [xc + a * 0.115, pz - 0.04 + b * 0.115, 0.007]) }));
  g.add(hss([px + 0.03, py - 0.022, pz], [xc + 0.1, py - 0.022, pz], 0.1, 0.09, 'rougeMRI'), S.shell(0.043, 0.0335, 0.19, 'rougeMRI', { seg: 32, pos: [px, py, pz] }));
  g.add(tx([[pz - 0.05, py + 0.02], [pz - 0.15, py + 0.02], [pz - 0.05, py - 0.06]], 0.01, 'rougeMRI', { x: xc - 0.1 }));
  g.add(bloc(px + 0.25, px + 0.31, py + 0.023, py + 0.043, pz - 0.075, pz - 0.015, 'rougeMRI', 0.003));
  // vis de blocage à manivelle, vissée dans le flanc du bras
  const xv = px + 0.13; g.add(cylE('z', pz - 0.34, pz - 0.045, 0.0085, xv, py - 0.022, 'zinc', 12), T(S.nut(0.03, 0.014, 'zinc', { axis: 'z' }), [xv, py - 0.022, pz - 0.057]), S.tube([[xv, py - 0.022, pz - 0.33], [xv, py - 0.022, pz - 0.36], [xv - 0.01, py - 0.05, pz - 0.375], [xv - 0.01, py - 0.06, pz - 0.42], [xv - 0.01, py - 0.06, pz - 0.49]], 0.011, 'zinc', { seg: 24 }));
  if (!leger) { for (const s of [-1, 1]) g.add(soud([[px + 0.038, py - 0.06, pz + s * 0.045], [px + 0.038, py + 0.02, pz + s * 0.045]], 0.007)); g.add(soud([[xc - 0.13, yp - 0.011, pz - 0.05], [xc + 0.1, yp - 0.011, pz - 0.05]], 0.007)); }
  return g;
}
export const P200 = (api, o = {}) => {
  const l = !!o.ensemble, [px, py, pz] = PIVOT;
  if (!l) {
    for (const s of [1, -1]) api.part('1', bague(0.054, 0.0275, py + s * 0.0975 - 0.0025, py + s * 0.0975 + 0.0025, 'steel', 'y', [px, 0, pz]), [0, s * 0.25, 0]);
    api.part('3', bague(0.0332, 0.0262, py - 0.094, py + 0.094, 'brass', 'y', [px, 0, pz]), [0, 0.38, 0]);
    api.part('4', fondre(tz(conge([[-0.06, -0.06], [0.06, -0.06], [0.06, 0.06], [-0.06, 0.06]], 0.008), 0.004, 'galva', { trous: [[0, 0, 0.011], [-0.045, -0.045, 0.005], [0.045, -0.045, 0.005], [0.045, 0.045, 0.005], [-0.045, 0.045, 0.005]] })).translateX(-0.15).translateY(0.1).translateZ(0.312), [0.55, 0.5, -0.45]);
    api.part('8', fondre(G(barre([px - 0.045, py - 0.126, pz], [px + 0.045, py - 0.126, pz], 0.0024, 'zinc', 10), T(S.torus(0.005, 0.0016, 'zinc', { axis: 'z' }), [px - 0.05, py - 0.126, pz]), barre([px + 0.044, py - 0.126, pz], [px + 0.056, py - 0.138, pz], 0.0015, 'zinc', 8))), [-0.3, -0.1, 0]);
  }
  api.part('2', fondre(G(cylE('y', py - 0.135, py + 0.114, 0.026, px, pz, 'steel', 28), disque(0.05, py + 0.114, py + 0.124, 'steel', 'y', [px, 0, pz], 32), disque(0.03, py + 0.124, py + 0.128, 'steel', 'y', [px, 0, pz], 28), T(S.nut(0.012, 0.006, 'zinc'), [px, py + 0.13, pz]))), [0, 0.6, 0]);
  api.part('5', fondre(bras(l)), [0, -0.45, 0]);
  api.part('6', fondre(G(touret(l), coffret(l))), [0, 0.12, 0], { labelAt: [0, 0.45, 0] });
  api.part('7', poser(api, 'P202', [-1.31, -0.02, 0.14], null, o), [-0.2, 0, 0]);
  return { view: { ancres: { pivot: PIVOT } } };
};
export const P198 = (api, o = {}) => {
  const [px, py, pz] = PIVOT, g = G();
  // plaque à souder sur le châssis, deux chapes percées autour du fourreau
  g.add(bloc(px - 0.125, px + 0.055, py - 0.5, py + 0.34, pz + 0.05, pz + 0.07, 'rougeMRI', 0.002));
  for (const s of [-1, 1]) g.add(ty([[px - 0.05, pz + 0.051], [px - 0.05, pz], ...arc(px, pz, 0.05, 180, 360, 14), [px + 0.05, pz + 0.051]], 0.022, 'rougeMRI', { y: py + s * (s > 0 ? 0.1015 : 0.1115) , trous: [[px, pz, 0.0265]] }), o.ensemble ? G() : soud([[px - 0.05, py + s * 0.114, pz + 0.05], [px + 0.005, py + s * 0.114, pz + 0.05]], 0.008));
  api.part('1', fondre(g), [0, 0, 0.35]);
  api.part('2', poser(api, 'P200', [0, 0, 0], null, o), [0, 0, 0]);
  return { view: { ancres: { pivot: PIVOT } } };
};
// P202 : origine au centre de la plaque du guide-câble ; grand axe selon Z, rouleaux lisses vers l'arrière (-X), poulies vers le dévidoir (+X).
export const P202 = (api, o = {}) => {
  const l = !!o.ensemble, L = 0.332, H = 0.232, e = 0.0095, Y4 = [0.072, -0.072];
  const f = G(bloc(-e / 2, e / 2, -H / 2, H / 2, -L / 2 + e, L / 2 - e, 'rougeMRI', 0.002));
  for (const s of [-1, 1]) f.add(tz(conge([[-0.02, -H / 2], [0.045, -H / 2], [0.115, -H / 2 + 0.05], [0.115, H / 2 - 0.05], [0.045, H / 2], [-0.02, H / 2]], 0.004).slice(), e, 'rougeMRI', { z: s * (L / 2 - e / 2), trous: [[0.022, H / 2 - 0.03, 0.0085], [0.022, -H / 2 + 0.03, 0.0085], [0.092, 0, 0.0085]] }));
  for (const s of [-1, 1]) f.add(ty(conge([[0.004, -L / 2 + e], [0.105, -L / 2 + e], [0.105, L / 2 - e], [0.004, L / 2 - e]], 0.004), 0.008, 'rougeMRI', { y: s * 0.092, trous: Y4.map((z) => [0.055, z, 0.01]) }));
  api.part('10', fondre(f), [0, 0, 0]);
  const c = G();
  for (const s of [-1, 1]) c.add(tz(conge([[0, 0], [0.008, 0], [0.008, 0.05, 0.008], [0.09, 0.05], [0.09, 0.058], [0, 0.058, 0.014]].map(([x, y, r]) => [-e / 2 - x, y - 0.05, r]), 0, 4).reverse(), 0.009, 'rougeMRI'));
  const corn = (s) => { const g = G(ty(conge([[-0.004, -0.112], [-0.055, -0.112], [-0.092, -0.08], [-0.092, 0.08], [-0.055, 0.112], [-0.004, 0.112]], 0.004).reverse(), 0.008, 'rougeMRI', { y: s * 0.071, trous: Y4.map((z) => [-0.052, z, 0.0068]) }), bloc(-0.013, -0.005, s * 0.071, s * 0.112, -0.112, 0.112, 'rougeMRI', 0.002)); return g; };
  api.part('9', fondre(G(corn(1), corn(-1))), [-0.16, 0, 0]);
  Y4.forEach((z, i) => {
    api.part('3', S.lathe([[0.0165, -0.066], [0.02, -0.066], [0.02, -0.0625], [0.0275, -0.0625], [0.0292, -0.061], [0.0292, 0.061], [0.0275, 0.0625], [0.02, 0.0625], [0.02, 0.066], [0.0165, 0.066], [0.0165, -0.066]], 'steel', { seg: 30, pos: [-0.052, 0, z] }), [-0.32, 0, 0]);
    api.part('1', S.lathe([[0.0098, -0.043], [0.046, -0.043], [0.05, -0.04], [0.05, -0.036], ...Array.from({ length: 9 }, (_, k) => { const a = ((k + 1) / 10) * PI; return [0.05 - Math.sin(a) * 0.026, -0.036 * Math.cos(a)]; }), [0.05, 0.036], [0.05, 0.04], [0.046, 0.043], [0.0098, 0.043], [0.0098, -0.043]], M.polymere, { seg: 36, pos: [0.055, 0, z] }), [0.28, 0, 0]);
    api.part('4', T(fondre(visCreuse(0.0191, 0.18, 'blackOxide'), hexa(0.024, -0.198, -0.196)), [0.055, 0.0965, z]), [0.28, 0.3, 0]);
    if (l) return;
    api.part('2', S.lathe([[0, -0.102], [0.0055, -0.102], [0.0063, -0.1], [0.0063, -0.076], [0.0115, -0.067], [0.0158, -0.0665], [0.0158, 0.0665], [0.0115, 0.067], [0.0063, 0.076], [0.0063, 0.1], [0.0055, 0.102], [0, 0.102]], 'steel', { seg: 24, pos: [-0.052, 0, z] }), [-0.32, -0.28, 0]);
    for (const s of [1, -1]) api.part('7', bague(0.0185, 0.01, s * 0.0855 - 0.0015, s * 0.0855 + 0.0015, 'zinc', 'y', [0.055, 0, z]), [0.28, s * 0.12, 0], { noLabel: i > 0 });
    api.part('8', bague(0.0165, 0.0083, -0.099, -0.0965, 'zinc', 'y', [0.055, 0, z]), [0.28, -0.22, 0]);
    api.part('11', T(S.nut(0.0238, 0.0135, 'zinc'), [0.055, -0.107, z]), [0.28, -0.28, 0]);
    for (const s of [1, -1]) {
      api.part('6', bague(0.0105, 0.0067, s * 0.0765 - 0.0015, s * 0.0765 + 0.0015, 'zinc', 'y', [-0.052, 0, z]), [-0.32, s * 0.12, 0], { noLabel: i > 0 || s < 0 });
      api.part('5', T(S.nut(0.019, 0.011, 'zinc'), [-0.052, s * 0.084, z]), [-0.32, s * 0.17, 0], { noLabel: i > 0 || s < 0 });
    }
  });
  if (l) api.part('5', fondre(G(Y4.flatMap((z) => [1, -1].map((s) => T(S.nut(0.019, 0.011, 'zinc'), [-0.052, s * 0.084, z]))))), [0, 0, 0]);
  const tr = [[0.094, 0.098], [0.094, -0.098], [-0.094, 0.098], [-0.094, -0.098]];
  if (l) api.part('12', vis(tr.map(([y, z]) => [-0.013, y, z]), 0.0127, { axis: '-x', rondelle: false }), [0, 0, 0]);
  else tr.forEach(([y, z], i) => {
    api.part('12', T(S.bolt(0.0127, 0.034, 'zinc', { axis: '-x' }), [-0.013, y, z]), [-0.42, 0, 0], { noLabel: i > 0 });
    api.part('6', bague(0.0105, 0.0067, e / 2, e / 2 + 0.003, 'zinc', 'x', [0, y, z]), [0.12, 0, 0], { noLabel: true });
    api.part('5', T(S.nut(0.019, 0.011, 'zinc', { axis: 'x' }), [e / 2 + 0.0086, y, z]), [0.18, 0, 0], { noLabel: true });
  });
};
