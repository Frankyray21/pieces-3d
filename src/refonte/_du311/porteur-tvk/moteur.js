// P338 réducteur à deux trains et moteur hydraulique à frein intégré. Origine : centre de la bride boulonnée au longeron de
// chenille ; axe Z, tambour et barbotin vers +Z (l'extérieur, côté droit), moteur vers -Z.
import { S, THREE, M, G, T, PI, V, fondre, tole, bague, disque, roulement, visCreuse, cannele, pignon, circlip, axeY, rosace, prise, geoDe, orifice, PF } from './base.js';

import { mat } from '../../../viewer/materials.js';
const tour = (prof, m, axe, pos, seg = 48) => S.lathe(prof, m, { axis: axe, pos, seg });
export const RM = { zb: 0.105, Rbride: 0.186, Rb: 0.166, Rt: 0.142, zc: 0.232 };
const cz = (o) => axeY(o, 'z');
/** Orifices du moteur : deux grands (code 62, 3/4 po), un drain, deux de frein et pilotage, sur la face du bout. */
export const ORM = { A: [0.032, 0.026, -0.118], B: [-0.032, 0.026, -0.118], drain: [0.0, -0.055, -0.118], pilote: [0.045, -0.045, -0.118], frein: [-0.045, -0.045, -0.118] };
export const P338 = (api, opts = {}) => {
  const e = !!opts.ensemble, seg = e ? 32 : 56;
  const N = 24, k = (i) => (i < 0 ? i * 0.075 : i * 0.075); // éclatement : rang le long de l'axe
  const part = (r, o, rang, o2) => api.part(r, o, [0, 0, k(rang)], o2);
  const { zb, Rbride, Rt, zc } = RM;
  // Carter tournant à bride percée de 18 trous
  part('2', fondre(cz(tour([[0.118, zb - 0.02], [Rbride - 0.002, zb - 0.02], [Rbride, zb - 0.018], [Rbride, zb - 0.002], [Rbride - 0.002, zb], [0.152, zb], [0.146, zb + 0.006], [Rt, zb + 0.03], [Rt, zc - 0.004], [Rt - 0.003, zc], [0.118, zc], [0.118, zb - 0.02]], 'black', 'y', [0, 0, 0], seg)),
    e ? null : rosace(18, RM.Rb, ([x, y]) => S.cyl(0.0085, 0.0012, 'darkSteel', { axis: 'z', seg: 14, pos: [x, y, zb + 0.0004] }))), 7);
  // Couvercle avant : lobes entre les dix vis, moyeu, marquage en creux
  part('1', fondre(
    cz(tour([[0.048, zc], [0.139, zc], [0.14, zc + 0.002], [0.139, zc + 0.012], [0.128, zc + 0.016], [0.112, zc + 0.024], [0.06, zc + 0.03], [0.056, zc + 0.034], [0.048, zc + 0.034], [0.048, zc]], 'black', 'y', [0, 0, 0], seg)),
    [0.62, 2.62, 4.72].map((a) => T(S.box(0.036, 0.03, 0.007, 'black', { r: 0.003 }), [Math.cos(a) * 0.084, Math.sin(a) * 0.084, zc + 0.0265], [0, 0, a - PI / 2])),
    rosace(10, 0.128, ([x, y]) => S.cyl(0.0115, 0.009, 'black', { axis: 'z', seg: 14, pos: [x, y, zc + 0.0125] }))), 11);
  const visZ = (d, L, m) => (e ? S.cyl(d * 0.75, d, m, { axis: 'z', seg: 10, pos: [0, 0, d / 2] }) : cz(visCreuse(d, L, m)));
  const g47 = geoDe(visZ(0.008, 0.025, 'blackOxide'));
  rosace(10, 0.128, ([x, y], a, i) => part('47', T(new THREE.Mesh(g47, mat('blackOxide')), [x, y, zc + 0.017]), 13, { noLabel: i > 0 }));
  part('35', cz(tour([[0, zc + 0.012], [0.047, zc + 0.012], [0.047, zc + 0.036], [0.05, zc + 0.036], [0.05, zc + 0.04], [0.024, zc + 0.042], [0.022, zc + 0.036], [0, zc + 0.036]], 'black', 'y', [0, 0, 0], 32)), 15);
  part('40', cz(tour([[0, zc + 0.036], [0.021, zc + 0.036], [0.021, zc + 0.041], [0.019, zc + 0.043], [0, zc + 0.043]], 'zinc', 'y', [0, 0, 0], 26)), 19);
  const g50 = geoDe(visZ(0.006, 0.02, 'zinc'));
  rosace(3, 0.0145, ([x, y], a, i) => part('50', T(new THREE.Mesh(g50, mat('zinc')), [x, y, zc + 0.043]), 21, { noLabel: i > 0 }));
  for (const s of [-1, 1]) part('46', T(cz([tour([[0, -0.01], [0.007, -0.01], [0.007, 0], [0.0115, 0], [0.0115, 0.005], [0.0045, 0.006], [0.0045, 0.002], [0, 0.002]], 'zinc', 'y', [0, 0, 0], 16)]), [s * 0.093, -0.03, zc + 0.0265]), 12.4, { noLabel: s > 0 });
  // Moteur à pistons, bride fixe de 20 trous, boîte à orifices
  const carreM = [[-0.066, -0.075], [0.066, -0.075], [0.07, -0.07], [0.07, 0.05], [0.05, 0.068], [-0.05, 0.068], [-0.07, 0.05], [-0.07, -0.07]];
  part('51', fondre(
    cz(tour([[0, 0], [0.183, 0], [0.185, 0.002], [0.185, 0.02], [0.183, 0.022], [0.132, 0.022], [0.128, 0.026], [0.108, 0.03], [0.108, e ? 0.04 : 0.055], [0.06, e ? 0.04 : 0.055], [0.06, 0.03], [0, 0.03]], 'black', 'y', [0, 0, 0], seg)),
    cz(tour([[0, -0.045], [0.088, -0.045], [0.1, -0.03], [0.112, 0], [0, 0]], 'black', 'y', [0, 0, 0], 36)),
    tole('z', carreM, -0.08, 0.076, 'black'),
    rosace(e ? 0 : 20, 0.165, ([x, y]) => S.cyl(0.0075, 0.0012, 'darkSteel', { axis: 'z', seg: 12, pos: [x, y, -0.0004] })),
    ['A', 'B'].flatMap((n) => { const [x, y, z] = ORM[n]; return [S.cyl(0.0215, 0.0015, 'steel', { axis: 'z', seg: 22, pos: [x, y, z] }), S.cyl(0.0125, 0.002, 'black', { axis: 'z', seg: 18, pos: [x, y, z] })]; }),
    ['drain', 'pilote', 'frein'].map((n) => PF(orifice(n === 'drain' ? 0.0095 : 0.006), ORM[n], [0, 0, -1])),
    [[0.058, 0.055], [-0.058, 0.055], [0.06, -0.066], [-0.06, -0.066]].map(([x, y]) => T(S.cyl(0.0065, 0.008, 'zinc', { axis: 'z', seg: 12 }), [x * 0.86, y * 0.9, -0.121])),
    T(S.cyl(0.009, 0.05, 'black', { axis: 'x', seg: 14 }), [0, -0.05, -0.06]), [-1, 1].map((s) => T(S.nut(0.02, 0.008, 'zinc', { axis: 'x' }), [s * 0.073, -0.03, -0.07])),
    T(S.box(0.045, 0.002, 0.03, 'zinc'), [0, 0.069, -0.08]),
  ), -13);
  if (!e) {
    const o = (r, obj, rang, i = 0) => part(r, obj, rang, { noLabel: i > 0 });
    const Y1 = (l, z, rang, r) => o(r, T(cz(l), [0, 0, z]), rang);
    const tri = (r, R, f, rang, a0 = PI / 2) => rosace(3, R, ([x, y], a, i) => o(r, T(cz(f()), [x, y, 0]), rang, i), a0);
    // Joints et bagues, du couvercle au moteur
    Y1(S.torus(0.045, 0.0016, 'rubber', { axis: 'y' }), zc + 0.02, 14, '23');
    Y1(S.torus(0.008, 0.0012, 'rubber', { axis: 'y' }), zc + 0.034, 16.5, '26');
    Y1(tour([[0, -0.015], [0.005, -0.014], [0.005, 0.014], [0, 0.015]], 'steel', 'y', [0, 0, 0], 14), zc + 0.02, 17.6, '45');
    Y1(S.torus(0.1265, 0.0022, 'rubber', { axis: 'y' }), zc - 0.002, 9, '25');
    for (const s of [-1, 1]) o('44', S.cyl(0.004, 0.02, 'steel', { axis: 'z', seg: 12, pos: [s * 0.123, 0.03, zc]}), 9.7, s + 1);
    o('16', T(S.box(0.05, 0.022, 0.0012, 'zinc'), [0, 0.09, zc + 0.031]), 13.5);
    for (const s of [-1, 1]) o('42', S.cyl(0.0018, 0.004, 'brass', { axis: 'z', seg: 10, pos: [s * 0.021, 0.09, zc + 0.032] }), 14.2, s + 1);
    // Premier train (rapide) : satellites 14, porte-satellites 9, arbre 36
    const sat = (r, h, al, z, n) => pignon(r, z, z + h, n, al, 'steel');
    tri('14', 0.066, () => sat(0.046, 0.024, 0.021, zc - 0.034, 30), 5.4);
    tri('30', 0.066, () => roulement(0.0208, 0.013, zc - 0.034, zc - 0.01, { rouleaux: true }), 4.6);
    tri('18', 0.066, () => circlip(0.013, 0.0022, zc - 0.007, 0.0014, { ext: true, m: 'darkSteel' }), 6.2);
    Y1([tole('y', trefle(0.1, 0.078), 0.186, 0.012, 'steel', [[0, 0, 0.032]]), rosace(3, 0.066, ([x, z]) => S.cyl(0.0125, 0.046, 'steel', { seg: 18, pos: [x, 0.21, z] }), -PI / 2)], 0, 2.6, '9');
    Y1(circlip(0.036, 0.004, 0, 0.002, { ext: true }), 0.176, 3.4, '22');
    Y1(bague(0.024, 0.013, 0, 0.003, 'steel'), 0.196, 3.8, '41');
    Y1(pignon(0.02, 0, 0.03, 14, 0.009, 'steel'), 0.196, 4.2, '38');
    Y1([cannele(0.0085, -0.07, 0.07, 12), S.cyl(0.0078, 0.03, 'steel', { pos: [0, 0.08, 0] })], 0.14, 1.9, '36');
    Y1(bague(0.021, 0.0125, 0, 0.003, 'steel'), 0.172, 1.4, '32');
    Y1([pignon(0.034, 0, 0.03, 22, 0.018), S.shell(0.028, 0.018, 0.02, 'steel', { pos: [0, -0.008, 0] })], 0.148, 0.9, '7');
    // Deuxième train
    tri('13', 0.07, () => sat(0.05, 0.026, 0.025, 0.146, 30), 0.0);
    tri('29', 0.07, () => roulement(0.0248, 0.016, 0.146, 0.172, { rouleaux: true }), -0.7);
    tri('19', 0.07, () => circlip(0.016, 0.0024, 0.175, 0.0015, { ext: true }), 0.6);
    Y1(S.torus(0.04, 0.0016, 'rubber', { axis: 'y' }), 0.142, -1.0, '20');
    Y1([tole('y', trefle(0.112, 0.09), 0.13, 0.016, 'steel', [[0, 0, 0.034]]), rosace(3, 0.07, ([x, z]) => S.cyl(0.0155, 0.04, 'steel', { seg: 18, pos: [x, 0.155, z] }), -PI / 2)], 0, -1.6, '8');
    Y1(circlip(0.0175, 0.0026, 0, 0.0016, { ext: true }), 0.124, -2.1, '21');
    Y1(bague(0.021, 0.0125, 0, 0.005, 'brass'), 0.118, -2.4, '39');
    Y1(S.spring(0.0165, 0.0026, 0.04, 7, 'steel'), 0.09, -2.9, '33');
    Y1([S.shell(0.03, 0.02, 0.05, 'steel'), pignon(0.0295, 0.025, 0.045, 20, 0.02, 'steel')], 0.08, -3.7, '37');
    // Flasque 4, vis M16, grands satellites 12 à rouleaux libres
    rosace(3, 0.062, ([x, y], a, i) => o('48', T(cz(visCreuse(0.016, 0.08, 'blackOxide')), [x, y, 0.118]), -4.4, i), PI / 6);
    Y1([tole('y', trefle(0.105, 0.105), 0.1, 0.016, 'steel', [[0, 0, 0.036], ...rosace(3, 0.062, ([x, z]) => [x, z, 0.0085], -PI / 6)]), rosace(3, 0.074, ([x, z]) => S.cyl(0.018, 0.045, 'steel', { seg: 20, pos: [x, 0.075, z] }), -PI / 6)], 0, -5.3, '4');
    rosace(3, 0.074, ([x, y], a, i) => o('17', T(S.shell(0.0125, 0.0088, 0.016, 'steel', { axis: 'z', seg: 18 }), [x, y, 0.092]), -5.9, i), PI / 6);
    tri('12', 0.072, () => sat(0.052, 0.04, 0.0295, 0.044, 28), -8.0);
    tri('11', 0.072, () => bague(0.029, 0.0205, 0.085, 0.087, 'steel'), -6.6);
    const g43 = geoDe(S.cyl(0.003, 0.018, 'chrome', { axis: 'z', seg: 8 }));
    for (let i = 0; i < 114; i++) { const p = i % 3, q = Math.floor(i / 3), rg = q % 2, c = PI / 2 + (p * 2 * PI) / 3, t = (Math.floor(q / 2) / 19) * 2 * PI; o('43', T(new THREE.Mesh(g43, mat('chrome')), [Math.cos(c) * 0.072 + Math.cos(t) * 0.0255, Math.sin(c) * 0.072 + Math.sin(t) * 0.0255, 0.054 + rg * 0.02]), -7.2, i); }
    tri('6', 0.072, () => tour([[0, 0.03], [0.012, 0.03], [0.014, 0.034], [0.021, 0.034], [0.021, 0.092], [0.014, 0.092], [0.012, 0.098], [0, 0.098]], 'steel', 'y', [0, 0, 0], 20), -9.0);
    rosace(3, 1, (_, a, i) => { const t = PI / 2 + (i * 2 * PI) / 3; o('10', T(cz(bague(0.026, 0.0125, 0, 0.0025, 'steel')), [Math.cos(t) * 0.072, Math.sin(t) * 0.072, 0.0335]), -9.4, i); });
    rosace(3, 1, (_, a, i) => { const t = PI / 2 + (i * 2 * PI) / 3; o('10', T(cz(bague(0.026, 0.0125, 0, 0.0025, 'steel')), [Math.cos(t) * 0.072, Math.sin(t) * 0.072, 0.0935]), -6.2, i + 3); });
    // Roulements principaux, entretoises, joints
    [[0.078, -10], [0.05, -11.4]].forEach(([z, r], i) => o('31', cz(roulement(0.118, 0.094, z, z + 0.022, { rouleaux: false })), r, i));
    Y1(bague(0.1175, 0.109, 0, 0.004, 'steel'), 0.0735, -10.5, '3');
    Y1(bague(0.101, 0.0945, 0, 0.004, 'steel'), 0.0735, -10.9, '15');
    Y1(S.torus(0.125, 0.002, 'rubber', { axis: 'y' }), 0.084, -11.7, '24');
    Y1(tole('y', rond(0.15, 48), 0, 0.0012, 'rubber', [[0, 0, 0.12], ...rosace(24, 0.14, ([x, z]) => [x, z, 0.0034])]), 0.0842, -12.0, '5');
    Y1(bague(0.15, 0.12, 0, 0.018, 'black'), 0.0655, -12.4, '34');
    const g49 = geoDe(cz(visCreuse(0.006, 0.03, 'blackOxide')));
    rosace(24, 0.14, ([x, y], a, i) => { const m = new THREE.Mesh(g49, mat('blackOxide')); m.rotation.y = PI; o('49', T(G(m), [x, y, 0.0655]), -12.8, i); });
    Y1(S.torus(0.132, 0.003, 'rubber', { axis: 'y' }), 0.05, -13.2, '28');
    Y1([bague(0.13, 0.112, 0, 0.008, 'steel'), bague(0.13, 0.112, 0.0085, 0.0165, 'steel'), S.torus(0.127, 0.003, 'rubber', { axis: 'y', pos: [0, 0.004, 0] })], 0.036, -13.0, '27');
  }
  return { view: { dir: [0.75, 0.42, 1], prises: Object.fromEntries(Object.entries(ORM).map(([n, p]) => [n, prise(p, [0, 0, -1])])) } };
};
const rond = (r, n = 48) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 2 * PI) * r, Math.sin((i / n) * 2 * PI) * r]);
/** Plaque à trois lobes. */
const trefle = (r, c) => Array.from({ length: 72 }, (_, i) => { const a = (i / 72) * 2 * PI, q = c + (r - c) * (0.5 + 0.5 * Math.cos(3 * (a + PI / 2))); return [Math.cos(a) * q, Math.sin(a) * q]; });
