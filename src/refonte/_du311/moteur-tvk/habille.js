// P256 (feuilles P256 et P258) : moteur habillé, et P242 (feuilles P242 et P244) : moteur monté avec sa pompe, son
// refroidisseur, le réservoir, la caisse de batteries et le panneau. Même origine que P260 : axe du vilebrequin sur la face
// du carter de volant (Z vers la droite de la machine, X vers l'avant).
import { S, G, T, PI, rr, conge, tz, tx, ty, tuyau, tourne, vis, atelier, dir, hexa, plein6, cylD, rond, vis1, rondelle, ecrou, coudeJ, collierT } from './commun.js';
import { arc, bloc, V, hss, prisesDe, soud } from '../outils.js';
import { prise } from '../../_commun/raccords.js';
import { POT } from './moteur.js';
import { AIR, plaqueFiltres } from './circuits.js';
import { batterie, BATT } from './caisses.js';
const pave = (x0, x1, y0, y1, z0, z1, m, r = 0.003) => bloc(x0, x1, y0, y1, z0, z1, m, r);

/** Axes des quatre isolateurs, dessus de l'isolateur (P242 : pieds à ±0,294 m, entraxe 0,674 m). */
export const PIEDS = [[0.294, -0.112, 0.036], [-0.294, -0.112, 0.036], [0.294, -0.112, 0.706], [-0.294, -0.112, 0.706]];
/** Refroidisseur d'huile hydraulique : cœur et boîtes, ventilateur vers -X. */
export const REF = { x0: -0.485, x1: -0.395, y0: 0.36, y1: 0.93, z0: 0.215, z1: 0.735, yv: 0.655, zv: 0.475, rv: 0.215 };

/** Patte d'isolateur : tôle verticale, deux goussets, langue ronde percée. Repère : dos en z = 0, langue vers +Z, dessous y = 0. */
const patte = () => G(tz(conge([[-0.045, 0], [0.045, 0], [0.045, 0.14, 0.01], [-0.045, 0.14, 0.01]], 0, 3), 0.008, 'rougeMRI', { z: 0.004, trous: [[0.018, 0.045, 0.0072], [0.018, 0.108, 0.0072]].map(([x, y, r]) => [x - 0.018, y, r]) }),
  ty([[-0.04, 0.004], [0.04, 0.004], [0.038, 0.048], ...arc(0, 0.048, 0.038, 5, 175, 10), [-0.038, 0.048]].reverse(), 0.008, 'rougeMRI', { y: 0.004, trous: [[0, 0.048, 0.0072]] }),
  ...[1, -1].map((s) => tx(conge([[0.006, 0], [0.06, 0], [0.058, 0.02, 0.006], [0.018, 0.138, 0.01], [0.006, 0.138]].reverse(), 0, 3), 0.006, 'rougeMRI', { x: s * 0.044 })), ...[1, -1].map((s) => T(S.weld([[s * 0.04, 0.0085, 0.01], [s * 0.04, 0.0085, 0.055]], 0.005, 'rougeMRI'))));

/** P256. opts.monte : dans P242 (câble d'accélérateur et jauge d'huile, que P242 ne montre pas, laissés à P256). */
export const P256 = (api, opts = {}) => {
  const pt = atelier(api, opts), ens = !!opts.ensemble, O = { cache: true }, sub = (id, o = {}) => api.sub(id, { ensemble: opts.ensemble, monte: true, ...o });
  const m6 = sub('P260', { habille: true }); api.part(6, m6, [0, 0, 0], { labelAt: [0.14, -0.05, 0.3] });
  api.part(10, sub('P262'), [-0.3, -0.05, -0.3]);
  api.part(11, sub('P266'), [0.12, 0.05, -0.5]);
  api.part(13, sub('P268'), [0, 0.45, 0]);
  // bandage d'échappement autour de l'adaptateur
  { const pr = [[0.0266, 0.166]]; for (let i = 0; i < 5; i++) pr.push([0.0292, 0.1665 + i * 0.0066], [0.0298, 0.1725 + i * 0.0066]); pr.push([0.0266, 0.2], [0.0266, 0.166]); pt(3, tourne(pr, 'cream', 'z', [POT.sx, POT.sy, 0], ens ? 18 : 32), [0.2, 0.1, -0.2]); }
  // plaque des filtres sur le carter, quatre M10x20
  pt(8, plaqueFiltres(), [-0.1, 0.16, -0.16]);
  [[0.07, 0.03], [0.096, 0.058], [-0.07, 0.03], [-0.096, 0.058]].forEach(([x, z], i) => { pt(29, rondelle([x, 0.2388, z], [0, 1, 0], 0.01), [-0.05, 0.24, -0.05], { ...O, noLabel: i > 0 }); pt(1, vis1([x, 0.241, z], [0, 1, 0], 0.01, 0.02), [-0.05, 0.3, -0.05], { noLabel: i > 0 }); });
  // support du filtre à air : plaque découpée, deux montants à équerre
  const xp = 0.1265, ZA = [0.268, 0.419], YA = [AIR.y - 0.06, AIR.y + 0.06];
  pt(15, G(tx(conge([[0.135, 0.6], [0.515, 0.6], [0.515, 0.7, 0.01], [0.445, 0.715, 0.01], [0.445, 0.82, 0.012], [0.235, 0.82, 0.012], [0.235, 0.665, 0.006], [0.135, 0.665, 0.004]].reverse(), 0.003, 4), 0.007, 'rougeMRI', { x: xp, trous: ZA.flatMap((z) => YA.map((y) => [z, y, 0.005])) }),
    ...[[0.14, 0.205], [0.53, 0.421]].map(([z, y], i) => G(hss([0.111, y, z], [0.111, 0.655, z], 0.03, 0.018, 'rougeMRI', { r: 0.002 }), pave(0.12, 0.125, 0.605, 0.655, z - 0.014, z + 0.014, 'rougeMRI', 0.001), i ? pave(0.085, 0.122, y, y + 0.007, z - 0.018, z + 0.03, 'rougeMRI', 0.001) : pave(0.1, 0.122, 0.225, 0.262, z - 0.019, z + 0.01, 'rougeMRI', 0.001), vis([[0.13, 0.618, z], [0.13, 0.642, z]], 0.0095, { axis: 'x' })))), [0.24, 0.22, 0]);
  [[0.121, 0.244, 0.133, [1, 0, 0]], [0.096, 0.4285, 0.552, [0, 1, 0]]].forEach(([x, y, z, d], i) => { pt(29, rondelle([x + (i ? 0 : 0.0015), y, z], d, 0.01), [0.3 * (i ? 0.5 : 1), 0.1, 0], { ...O, noLabel: true }); pt(2, vis1([x + (i ? 0 : 0.0035), y + (i ? 0.002 : 0), z], d, 0.01, 0.025), [0.35 * (i ? 0.5 : 1), 0.12, 0], { noLabel: i > 0 }); });
  ZA.flatMap((z) => YA.map((y) => [z, y])).forEach(([z, y], i) => { pt(24, vis1([xp + 0.0036, y, z], [1, 0, 0], 0.0095, 0.0318), [0.4, 0.3, 0], { noLabel: i > 0 }); pt(31, rondelle([0.119, y, z], [-1, 0, 0], 0.0095), [0.16, 0.36, 0], { ...O, noLabel: i > 0 }); pt(34, ecrou([0.117, y, z], [-1, 0, 0], 0.0095), [0.12, 0.36, 0], { ...O, noLabel: i > 0 }); });
  // plaque avant échancrée et pattes d'isolateurs
  const zp = 0.7495, av = [[-0.302, -0.105], [-0.302, 0.03, 0.006], [-0.262, 0.045, 0.008], [-0.2, 0.045, 0.01], [-0.165, 0.0, 0.02], [-0.1, -0.075, 0.05], [0, -0.098, 0.05], [0.1, -0.075, 0.05], [0.165, 0.0, 0.02], [0.2, 0.045, 0.01], [0.262, 0.045, 0.008], [0.302, 0.03, 0.006], [0.302, -0.105], [0.15, -0.105, 0.03], [0.1, -0.16, 0.03], [-0.1, -0.16, 0.03], [-0.15, -0.105, 0.03]].reverse();
  pt(18, G(tz(conge(av, 0.002, 5), 0.009, 'rougeMRI', { z: zp, trous: [1, -1].flatMap((s) => [[s * 0.273, -0.059, 0.0072], [s * 0.273, 0.004, 0.0072], [s * 0.232, -0.059, 0.0072], [s * 0.232, 0.004, 0.0072]]) }), ...[[0.12, -0.12], [-0.12, -0.12], [0.13, -0.05], [-0.13, -0.05]].map(([x, y]) => G(T(S.shell(0.013, 0.006, 0.034, 'zinc', { axis: 'z' }), [x, y, 0.7285]), vis1([x, y, zp + 0.005], [0, 0, 1], 0.012, 0.03)))), [0, -0.12, 0.22]);
  const y0 = -0.112, poses = [[[0.2465, y0, 0.036], PI / 2], [[-0.2465, y0, 0.036], -PI / 2], [[0.294, y0, zp - 0.0046], PI], [[-0.294, y0, zp - 0.0046], PI]];
  poses.forEach(([p, r], i) => pt(17, T(patte(), p, [0, r, 0]), i < 2 ? [Math.sign(p[0]) * 0.2, -0.05, 0] : [Math.sign(p[0]) * 0.1, -0.12, 0.12], { noLabel: i > 0 }));
  // deux boulons 1/2 x 1 3/4 par patte avant ; les pattes arrière sont tenues par les vis du carter (rondelles)
  [1, -1].flatMap((s) => [0.045, 0.108].map((h) => [s * 0.294, y0 + h])).forEach(([x, y], i) => {
    const X = x; pt(30, rondelle([X, y, zp - 0.0126], [0, 0, -1], 0.0127), [0, -0.12, 0.06], { ...O, noLabel: i > 0 }); pt(25, vis1([X, y, zp - 0.0152], [0, 0, -1], 0.0127, 0.0445), [0, -0.12, 0.02], { noLabel: i > 0 });
    pt(30, rondelle([X, y, zp + 0.0045], [0, 0, 1], 0.0127), [0, -0.12, 0.27], { ...O, noLabel: true }); pt(35, ecrou([X, y, zp + 0.007], [0, 0, 1], 0.0127), [0, -0.12, 0.31], { noLabel: i > 0 });
  });
  [1, -1].flatMap((s) => [0.045, 0.108].map((h) => [s, y0 + h])).forEach(([s, y], i) => pt(30, G(rondelle([s * 0.2546, y, 0.036], [s, 0, 0], 0.0127), hexa([s * 0.2572, y, 0.036], [s, 0, 0], 0.019, 0.0085)), [s * 0.3, -0.05, 0], { noLabel: true }));
  // refroidisseur d'huile hydraulique à ventilateur
  const c = REF, xm = (c.x0 + c.x1) / 2, al = 'castAlu', go = [], na = ens ? 14 : 34;
  go.push(pave(c.x0, c.x1, c.y1 - 0.045, c.y1, c.z0, c.z1, al, 0.006), pave(c.x0, c.x1, c.y0, c.y0 + 0.045, c.z0, c.z1, al, 0.006), ...[c.z0 + 0.005, c.z1 - 0.005].map((z) => pave(c.x0, c.x1, c.y0, c.y1, z - 0.005, z + 0.005, al, 0.002)), pave(c.x0 + 0.02, c.x1 - 0.012, c.y0 + 0.04, c.y1 - 0.04, c.z0, c.z1, 'black', 0.001));
  for (let i = 0; i < na; i++) { const z = c.z0 + 0.016 + ((c.z1 - c.z0 - 0.032) * i) / (na - 1); go.push(pave(c.x0 + 0.006, c.x1, c.y0 + 0.04, c.y1 - 0.04, z - 0.0022, z + 0.0022, al, 0.0008)); }
  for (const s of [c.z0, c.z1]) { const q = s === c.z0 ? -1 : 1; go.push(pave(c.x1 - 0.026, c.x1 - 0.022, c.y0 + 0.02, c.y1 - 0.02, s, s + q * 0.026, al, 0.001), vis([c.y0 + 0.08, c.yv, c.y1 - 0.08].map((y) => [c.x1 - 0.021, y, s + q * 0.015]), 0.0095, { axis: 'x' })); }
  // buse, grille, moteur et hélice du ventilateur
  const vx = c.x0 - 0.004, W = 'black';
  go.push(tx(rr(c.z1 - c.z0 - 0.006, c.y1 - c.y0 - 0.09, 0.01, 3, c.zv, (c.y0 + c.y1) / 2), 0.0025, W, { x: vx + 0.001, trous: [[c.zv, c.yv, c.rv - 0.008]] }));
  go.push(tourne([[c.rv - 0.01, -0.03], [c.rv + 0.004, -0.03], [c.rv + 0.006, -0.027], [c.rv + 0.006, 0], [c.rv - 0.004, 0], [c.rv - 0.004, -0.025], [c.rv - 0.01, -0.03]], W, 'x', [vx, c.yv, c.zv], ens ? 40 : 72));
  const ng = ens ? 7 : 15;
  for (let i = 0; i < ng; i++) { const R = 0.07 + ((c.rv - 0.012 - 0.07) * i) / (ng - 1); go.push(tourne([[R, -0.0325], [R + 0.0026, -0.0325], [R + 0.0026, -0.0299], [R, -0.0299], [R, -0.0325]], W, 'x', [vx, c.yv, c.zv], ens ? 32 : 56)); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, ca = Math.cos(a), sa = Math.sin(a), sw = 0.45; go.push(S.rod([vx - 0.0335, c.yv + 0.062 * Math.cos(a + sw), c.zv + 0.062 * Math.sin(a + sw)], [vx - 0.03, c.yv + (c.rv - 0.002) * ca, c.zv + (c.rv - 0.002) * sa], 0.0027, W, 6)); }
  go.push(tourne([[0, -0.062], [0.046, -0.062], [0.052, -0.056], [0.052, -0.034], [0.064, -0.032], [0.064, -0.028], [0, -0.028]], W, 'x', [vx, c.yv, c.zv], 36), tourne([[0, -0.024], [0.062, -0.024], [0.066, -0.019], [0.066, 0.002], [0, 0.002]], 'plastic', 'x', [vx, c.yv, c.zv], 32));
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 2 * PI + 0.2; go.push(T(G(T(S.box(0.003, 0.142, 0.05, 'plastic', { r: 0.001 }), [0, 0.132, 0], [0, 0.55, 0])), [vx - 0.011, c.yv, c.zv], [a, 0, 0])); }
  go.push(tuyau([[vx - 0.05, c.yv + 0.03, c.zv + 0.03], [vx - 0.045, c.yv + 0.09, c.zv + 0.11], [vx - 0.037, c.yv + 0.12, c.zv + 0.2]], 0.004, 'rubber', { rc: 0.03, radial: 8 }));
  const pH = [xm, c.y1, c.z1 - 0.075], pB = [xm, c.y0, c.z0 + 0.07];
  for (const [p, d] of [[pH, 1], [pB, -1]]) go.push(rond([p[0], p[1] - d * 0.004, p[2]], [0, d, 0], [[0.014, 0], [0.0275, 0], [0.0275, 0.03], [0.026, 0.032], [0.014, 0.032]], al, 28));
  pt(7, G(go), [-0.4, 0.1, 0]);
  const eH = coudeJ([pH[0], pH[1] + 0.028, pH[2]], [0, 1, 0], [0.75, 0, -0.66], 0.0165), eB = coudeJ([pB[0], pB[1] - 0.028, pB[2]], [0, -1, 0], [0.4, 0, -0.9], 0.0165);
  pt(20, eH.o, [-0.4, 0.2, 0]); pt(20, eB.o, [-0.4, 0, 0], { noLabel: true });
  // équerre de commande sur la tôle d'air et câble d'accélérateur jusqu'au levier du régulateur
  const xc = -0.287;
  pt(16, G(ty(conge([[-0.165, 0.162], [-0.165, 0.202], [xc - 0.012, 0.215], [xc - 0.012, 0.18]], 0.006, 3), 0.004, 'zinc', { y: 0.4325, trous: [[xc, 0.198, 0.0055]] }), pave(xc - 0.013, xc - 0.009, 0.4, 0.434, 0.182, 0.214, 'zinc', 0.001), vis([[-0.178, 0.4345, 0.178], [-0.198, 0.4345, 0.188]], 0.008)), [-0.12, 0.12, 0], { cache: !!opts.monte });
  if (!opts.monte) {
    const y1 = 1.12;
    pt(19, G(cylD([xc, 0.45, 0.198], [0, 1, 0], 0.0045, y1 - 0.45, 'black', 12), hexa([xc, 0.4345, 0.198], [0, 1, 0], 0.014, 0.006), hexa([xc, 0.4305, 0.198], [0, -1, 0], 0.014, 0.006), cylD([xc, 0.4, 0.198], [0, 1, 0], 0.004, 0.055, 'zinc', 12), tuyau([[xc, 0.4, 0.198], [xc, 0.3, 0.22], [xc, 0.16, 0.36], [xc + 0.02, 0.122, 0.375]], 0.0035, 'zinc', { rc: 0.05, radial: 8 }), pave(-0.273, -0.265, 0.108, 0.138, 0.367, 0.383, 'zinc', 0.002),
      rond([xc, y1, 0.198], [0, 1, 0], [[0, 0], [0.007, 0], [0.007, 0.028], [0.0115, 0.03], [0.0115, 0.036], [0.007, 0.038], [0.007, 0.06], [0.004, 0.061], [0.004, 0.085], [0.017, 0.088], [0.019, 0.094], [0.019, 0.106], [0.015, 0.112], [0, 0.113]], 'black', 24), hexa([xc, y1 + 0.005, 0.198], [0, 1, 0], 0.022, 0.007)), [-0.12, 0.3, 0]);
    // jauge d'huile de 3 pi, ses deux supports et leur visserie
    const J = [[-0.13, -0.02, 0.165], [-0.2, 0.05, 0.165], [-0.212, 0.22, 0.142], [-0.218, 0.42, 0.138], [-0.235, 0.83, 0.13]];
    pt(9, G(tuyau(J, 0.005, 'zinc', { rc: 0.06, radial: 10 }), hexa([-0.13, -0.02, 0.165], [-0.7, 0.7, 0], 0.016, 0.012), rond([-0.235, 0.83, 0.13], [-0.03, 1, -0.02], [[0, 0], [0.0085, 0], [0.0085, 0.03], [0.012, 0.034], [0.012, 0.048], [0.004, 0.052], [0.004, 0.066], [0, 0.066]], 'black', 18), pave(-0.265, -0.209, 0.893, 0.901, 0.124, 0.134, 'zinc', 0.003)), [-0.25, 0.2, -0.1]);
    pt(14, G(tz(conge([[-0.225, 0.3], [-0.152, 0.3], [-0.152, 0.322], [-0.225, 0.322]], 0.004, 3), 0.004, 'zinc', { z: 0.146 }), T(S.shell(0.0085, 0.0052, 0.022, 'zinc'), [-0.2145, 0.311, 0.14])), [-0.18, 0.05, -0.08]);
    pt(5, rondelle([-0.166, 0.311, 0.144], [0, 0, -1], 0.008), [-0.18, 0.05, -0.12]); pt(4, vis1([-0.166, 0.311, 0.1423], [0, 0, -1], 0.008, 0.02), [-0.18, 0.05, -0.17]);
    pt(12, G(tz(conge([[-0.262, 0.5], [-0.152, 0.5], [-0.152, 0.522], [-0.262, 0.522]], 0.004, 3), 0.004, 'zinc', { z: 0.152 }), pave(-0.156, -0.152, 0.43, 0.522, 0.15, 0.175, 'zinc', 0.001), pave(-0.18, -0.15, 0.434, 0.438, 0.152, 0.176, 'zinc', 0.001), T(S.shell(0.0085, 0.0052, 0.022, 'zinc'), [-0.2215, 0.511, 0.1385])), [-0.22, 0.12, -0.06]);
    [[-0.2, 0.0254, 21], [-0.248, 0.0508, 22]].forEach(([x, L, r], i) => { pt(28, rondelle([x, 0.511, 0.15], [0, 0, -1], 0.00635), [-0.22, 0.12, -0.12], { noLabel: i > 0 }); pt(r, vis1([x, 0.511, 0.1484], [0, 0, -1], 0.00635, L), [-0.22, 0.12, -0.18]); pt(32, ecrou([x, 0.511, 0.154], [0, 0, 1], 0.00635), [-0.22, 0.12, 0.02], { noLabel: i > 0 }); });
    const b = [-0.167, 0, 0.164]; pt(23, vis1([b[0], 0.4396, b[2]], [0, 1, 0], 0.0079, 0.0445), [-0.2, 0.32, -0.06]); pt(26, rondelle([b[0], 0.438, b[2]], [0, 1, 0], 0.0079), [-0.2, 0.26, -0.06]); pt(26, rondelle([b[0], 0.4305, b[2]], [0, -1, 0], 0.0079), [-0.2, 0.06, -0.06], { noLabel: true }); pt(27, rondelle([b[0], 0.4285, b[2]], [0, -1, 0], 0.0079), [-0.2, 0.03, -0.06]); pt(33, ecrou([b[0], 0.4268, b[2]], [0, -1, 0], 0.0079), [-0.2, 0.0, -0.06]);
  }
  const p = prisesDe(m6), o = (q) => prise(q.p.toArray(), q.d.toArray());
  return { view: { dir: [1, 0.6, -0.9], prises: { refroidisseurHaut: o(eH), refroidisseurBas: o(eB), carburantAlimentation: o(p.carburantAlimentation), carburantRetour: o(p.carburantRetour), prisePompe: o(p.prisePompe), pied1: prise(PIEDS[0], [0, -1, 0]), sortieGaz: prise([POT.sx, 0.735, -0.335], [0, 1, 0]) } } };
};

/** Pompe à pistons axiaux de 74 cm³, bride SAE C à deux boulons ; axe Z, bride en z = 0, corps vers -Z. */
const pompe = (ens) => { const m = 'blackCast', z = (p) => tourne(p, m, 'z', undefined, ens ? 28 : 48); return G(
  tz(conge([[-0.107, 0.024, 0.02], [-0.05, 0.072, 0.03], [0.05, 0.072, 0.03], [0.107, 0.024, 0.02], [0.107, -0.024, 0.02], [0.05, -0.072, 0.03], [-0.05, -0.072, 0.03], [-0.107, -0.024, 0.02]].reverse()), 0.02, m, { z: -0.01, bevel: 0.002 }), z([[0, 0.012], [0.0635, 0.012], [0.0635, 0], [0, 0]].reverse()), tourne([[0, 0.055], [0.0155, 0.055], [0.016, 0.053], [0.016, 0], [0, 0]].reverse(), 'steel', 'z', undefined, 16),
  z([[0, -0.018], [0.066, -0.018], [0.07, -0.03], [0.082, -0.07], [0.0845, -0.12], [0.0845, -0.15], [0.078, -0.166], [0, -0.166]].reverse()), ...[0.5, 1.4, 2.2, -0.6, -1.5, -2.4].map((a) => T(G(pave(-0.006, 0.006, 0.066, 0.088, -0.16, -0.02, m, 0.003)), [0, 0, 0], [0, 0, a])),
  // culasse à plaque de distribution : aspiration à bride SAE (-X), refoulement (+X), couvercle rond au bout
  tz(conge([[-0.086, 0.052, 0.022], [-0.05, 0.086, 0.022], [0.05, 0.086, 0.022], [0.086, 0.052, 0.022], [0.09, -0.04, 0.022], [0.06, -0.084, 0.022], [-0.06, -0.084, 0.022], [-0.09, -0.04, 0.022]].reverse()), 0.084, m, { z: -0.208, bevel: 0.003 }),
  pave(-0.098, -0.08, -0.05, 0.05, -0.25, -0.168, m, 0.005), pave(0.08, 0.094, -0.036, 0.036, -0.243, -0.173, m, 0.004), T(S.cyl(0.024, 0.004, 'rubber', { axis: 'x', seg: 28 }), [-0.0975, 0, -0.209]), vis([[-0.0985, 0.036, -0.228], [-0.0985, 0.036, -0.19], [-0.0985, -0.036, -0.228], [-0.0985, -0.036, -0.19]], 0.0127, { axis: '-x', m: 'blackOxide' }),
  z([[0, -0.274], [0.05, -0.274], [0.056, -0.27], [0.056, -0.252], [0, -0.252]].reverse()), tourne([[0.051, -0.2755], [0.056, -0.2755], [0.056, -0.274], [0.051, -0.274], [0.051, -0.2755]].reverse(), 'zinc', 'z', undefined, 32), vis([[0.026, 0.026, -0.274], [-0.026, 0.026, -0.274], [0.026, -0.026, -0.274], [-0.026, -0.026, -0.274]], 0.0127, { axis: '-z', m: 'zinc' }), vis([[0.066, 0.062, -0.2505], [-0.066, 0.062, -0.2505], [0.068, -0.058, -0.2505], [-0.068, -0.058, -0.2505]], 0.0159, { axis: '-z', m: 'blackOxide' }),
  // régulateur de pression et de débit sur le dessus
  pave(-0.03, 0.036, 0.078, 0.108, -0.24, -0.1, m, 0.005), pave(-0.024, 0.03, 0.106, 0.15, -0.235, -0.12, m, 0.005), ...[-0.01, 0.017].map((x) => G(hexa([x, 0.13, -0.235], [0, 0, -1], 0.022, 0.012), cylD([x, 0.13, -0.245], [0, 0, -1], 0.006, 0.026, 'zinc', 12), hexa([x, 0.13, -0.254], [0, 0, -1], 0.013, 0.007))), plein6([0.003, 0.15, -0.16], [0, 1, 0], 0.019, 0.01), plein6([-0.045, 0.08, -0.07], [-0.5, 1, 0], 0.027, 0.012), vis([[0.015, 0.15, -0.205], [-0.012, 0.15, -0.13]], 0.008, { m: 'blackOxide' })); };

/** Places dans le repère du moteur, lues sur les deux vues opposées de P242 (388 px/m). */
export const PLACES = { reservoir: [1.027, -0.736, 0.192], batteries: [-1.334, -0.28, -0.394], panneau: [-1.613, 0.147, -0.358], selecteur: [-1.548, -0.08, -0.235], remplissage: [0.4, -0.5, 0.7] };

/** P242 : l'ensemble moteur. */
export const P242 = (api, opts = {}) => {
  const pt = atelier(api, opts), ens = !!opts.ensemble, L = PLACES, m = 'rougeMRI', sub = (id, pos, o = {}) => { const g = api.sub(id, { ensemble: opts.ensemble, monte: true, ...o }); g.position.set(...pos); return g; };
  const mo = sub('P256', [0, 0, 0]); api.part(11, mo, [0, 0, 0], { labelAt: [0.1, 0.05, 0.8] });
  PIEDS.forEach((p, i) => { const g = sub('P248', p); api.part(5, g, [0, -0.22, 0], { noLabel: i > 0 }); });
  // pompe sur le disque d'entraînement ; té code 61 au refoulement (+X), deux clapets, coudes et brides fendues
  const zP = -0.013, zR = zP - 0.209; pt(1, T(pompe(ens), [0, 0, zP]), [0, 0, -0.32]);
  const xt = 0.094, u = 0.032, cote = 0.06, C = [xt + 0.012 + cote / 2, 0, zR];
  pt(2, G(pave(xt, xt + 0.013, -0.036, 0.036, zR - 0.034, zR + 0.034, 'zinc', 0.003), pave(xt + 0.012, xt + 0.012 + cote, -u, u, zR - u, zR + u, 'zinc', 0.003), vis([[xt + 0.013, 0.027, zR + 0.026], [xt + 0.013, -0.027, zR + 0.026], [xt + 0.013, 0.027, zR - 0.026], [xt + 0.013, -0.027, zR - 0.026]].map((p) => p), 0.0095, { axis: 'x', m: 'blackOxide' })), [0.16, 0, -0.32]);
  const xb = xt + 0.012 + cote, br = [];
  // k = 0 : branche +X ; k = 1 : branche -Z (vers l'arrière du moteur, dégagée du carter)
  [[[1, 0, 0], [xb, 0, zR], [0, -0.8, 0.6]], [[0, 0, -1], [C[0], 0, zR - u], [0.25, -0.97, 0]]].forEach(([d, p, e], k) => {
    const D = V(d), P = V(p), at = (l) => P.clone().addScaledVector(D, l), ec = [0.16 + 0.12 * d[0], 0, -0.32 + 0.12 * d[2]], E2 = [0.16 + 0.24 * d[0], 0, -0.32 + 0.24 * d[2]], N = { noLabel: k > 0 };
    const cl = dir(at(0), d, pave(-0.032, 0.032, 0, 0.05, -0.032, 0.032, 'zinc', 0.004)); pt(3, G(cl), ec, N);
    const l = at(0.05), axe = k ? 'x' : 'z';
    // bride tournante, coude 90° à bout JIC 37°, deux demi-brides et leurs quatre vis
    const cj = coudeJ(l.clone().addScaledVector(D, 0.016).toArray(), d, e, 0.0165, { h: 2.3 });
    pt(13, G(rond(l, d, [[0, 0], [0.022, 0], [0.022, 0.008], [0.017, 0.01], [0.017, 0.02], [0, 0.02]], 'zinc', 26), cj.o), E2, N); br.push(cj);
    const demi = (s) => { const g = ty([...arc(0, 0, 0.0185, -80, 80, 8), [0.004, 0.036], [0.026, 0.038], [0.034, 0.03], [0.034, -0.03], [0.026, -0.038], [0.004, -0.036]].reverse(), 0.015, 'zinc', { y: 0.0165 }); const o = G(g); if (s < 0) o.rotation.y = PI; const w = G(o); return dir(l, d, w); };
    pt(14, G(demi(1), demi(-1), ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => { const g = dir(l, d, T(S.bolt(0.0095, 0.03, 'blackOxide'), [a * 0.0215, 0.024, b * 0.0275])); return g; })), [ (ec[0] + E2[0]) / 2, 0.06, (ec[2] + E2[2]) / 2], N);
  });
  // joues du refroidisseur : deux tôles pliées à trois ouïes, traverse
  const c = REF, x0 = -0.565, x1 = -0.372, yb = c.y0 - 0.02, yt = c.y1 + 0.012;
  const joue = (z, s) => G(tz(conge([[x0, yb], [x1, yb], [x1, yt], [x0, yt, 0.014]].reverse(), 0.004, 4), 0.005, m, { z, trous: [[x0 + 0.018, yt - 0.05, 0.0055], [x0 + 0.018, (yb + yt) / 2, 0.0055], [x0 + 0.018, yb + 0.05, 0.0055], ...[0.13, 0.31, 0.49].map((h) => conge([[x1 - 0.055, yb + h], [x1 - 0.012, yb + h - 0.012], [x1 - 0.012, yb + h + 0.018], [x1 - 0.045, yb + h + 0.022]], 0.009, 3))] }), pave(x1 - 0.004, x1, yb, yt, Math.min(z, z - s * 0.024), Math.max(z, z - s * 0.024), m, 0.001), vis([0.1, 0.27, 0.47].map((h) => [x1 + 0.0002, yb + h, z - s * 0.014]), 0.0095, { axis: 'x' }));
  pt(10, G(joue(c.z0 - 0.0285, -1), joue(c.z1 + 0.0285, 1), pave(x1 - 0.1, x1, yt - 0.005, yt, c.z0 - 0.0285, c.z1 - 0.13, m, 0.001), pave(x1 - 0.1, x1, yb, yb + 0.005, c.z0 + 0.12, c.z1 + 0.0285, m, 0.001)), [-0.3, 0.2, 0]);
  // réservoir, caisse de batteries, batteries, panneau, plaque pliée, sélecteur de frein
  const res = sub('P250', L.reservoir, { bouche: L.remplissage.map((v, i) => v - L.reservoir[i]) });
  api.part(7, res, [0.35, -0.15, 0]);
  const bat = sub('P246', L.batteries); api.part(4, bat, [-0.2, 0, -0.1]);
  BATT.forEach((x, i) => pt(15, T(batterie(), [L.batteries[0] + x, L.batteries[1] + 0.0045, L.batteries[2]]), [-0.2, 0.42, -0.1], { noLabel: i > 0, cache: i > 0 }));
  const pan = sub('P254', L.panneau); api.part(9, pan, [-0.3, 0.35, 0]);
  const [px, py, pz] = L.panneau, zb = L.batteries[2] + 0.1095;
  pt(6, G(ty(rr(0.17, 0.29, 0.004, 3, px, pz), 0.005, m, { y: py - 0.0028 }), pave(px + 0.0, px + 0.1, L.batteries[1] + 0.17, py - 0.004, zb, zb + 0.005, m, 0.001), pave(px + 0.0, px + 0.1, L.batteries[1] + 0.17, L.batteries[1] + 0.175, zb, zb + 0.09, m, 0.001), vis([[px + 0.03, 0.09, zb + 0.005], [px + 0.075, 0.09, zb + 0.005]], 0.0095, { axis: 'z' })), [-0.25, 0.15, 0.2]);
  let sel; const boite = () => G(pave(-0.028, 0.028, -0.025, 0.025, -0.02, 0.03, 'zinc'), hexa([0, 0.025, 0.005], [0, 1, 0], 0.024, 0.014), pave(-0.018, 0.018, 0.038, 0.074, -0.014, 0.024, 'plastic'), hexa([0, 0.074, 0.005], [0, 1, 0], 0.014, 0.006), hexa([-0.028, 0, 0.005], [-1, 0, 0], 0.02, 0.012), hexa([0.028, 0, 0.005], [1, 0, 0], 0.02, 0.012));
  try { sel = api.sub('P252', { ensemble: opts.ensemble }); } catch { sel = boite(); }
  sel.position.set(...L.selecteur); api.part(8, sel, [-0.1, 0.1, 0.3]);
  // support de la bouche de remplissage : berceau, bride et pied plié
  const [rx, ry, rz] = L.remplissage;
  pt(12, G(T(S.shell(0.0355, 0.0318, 0.05, m, { axis: 'z', seg: 30 }), [rx, ry, rz - 0.05]), pave(rx - 0.02, rx + 0.02, ry - 0.095, ry - 0.034, rz - 0.053, rz - 0.047, m, 0.001), ty(conge([[rx - 0.03, rz - 0.05], [rx + 0.03, rz - 0.05], [rx + 0.03, rz + 0.06, 0.012], [rx - 0.03, rz + 0.06, 0.012]], 0, 3), 0.006, m, { y: ry - 0.095, trous: [[rx - 0.014, rz + 0.035, 0.0055], [rx + 0.014, rz + 0.035, 0.0055]] }), vis([[rx + 0.0375, ry + 0.004, rz - 0.05]], 0.008, { axis: 'x' })), [0, -0.1, 0.25]);
  const P = prisesDe(mo), R = prisesDe(res), o = (q) => prise(q.p.toArray(), q.d.toArray());
  return { view: { dir: [1, 0.7, 1], prises: {
    pompeAspiration: prise([-0.0985, 0, zR], [-1, 0, 0]), pompeRefoulement1: o(br[0]), pompeRefoulement2: o(br[1]), refroidisseurHaut: P.refroidisseurHaut, refroidisseurBas: P.refroidisseurBas,
    carburantAlimentation: P.carburantAlimentation, carburantRetour: P.carburantRetour, reservoirAspiration: R.aspiration, reservoirRetour: R.retour, reservoirRemplissage: R.remplissage, sortieGaz: P.sortieGaz,
    cablesPanneau: prise([px, py, pz + 0.02], [0, 0, 1]),
  } } };
};
