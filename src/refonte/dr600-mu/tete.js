// Pages 18 à 23 : unité de rotation XHS, mandrin et serre-tiges Boyles 12HH, transmission Fairfield à deux vitesses.
import { teinte, S, THREE, PI, JAUNE, NOIR, fus, pose, arrondi, rect, cercle, tole, boite, cylE, tour, bague, disque, rosace, trousC, visCreuse, boulon, boulons, axeY, roulement, torique, circlip, cannele, pignon, couronneInt, gerotor, chaine, ovale } from './outils.js';
import { prise, raccord, gaine } from '../_commun/raccords.js';

const U = 'steel', D = 'darkSteel', F = 'castIron';
const visser = (api, r, caches = []) => { const n = {}; return (ref, o, d) => { if (caches.includes(ref)) return; n[ref] = (n[ref] || 0) + 1; return r(ref, o, d, { noLabel: n[ref] > 1 }); }; };

// ================================================ mécanisme Boyles 12HH commun (axe Y, cote d depuis le côté hydraulique)
const RB = 0.127; // cercle des vis extérieures
function boyles(p, k) {
  // k : repères du mandrin (page 19) ou du serre-tiges (page 20)
  const P = NOIR;
  // cylindre et piston annulaire
  p(k.cyl, [tour([[0.1115, 0.022], [0.139, 0.022], [0.139, 0.086], [0.128, 0.09], [0.1, 0.09], [0.1, 0.078], [0.1115, 0.076], [0.1115, 0.022]], P, 'y', [0, 0, 0], 72), disque(0.0065, 0, 0.004, 'black', 'x', [0.1365, 0.055, 0], 16)], 0.075);
  p(k.piston, [tour([[0.071, 0.03], [0.108, 0.03], [0.11, 0.034], [0.11, 0.038], [0.106, 0.04], [0.106, 0.046], [0.11, 0.048], [0.11, 0.054], [0.106, 0.058], [0.0985, 0.06], [0.0985, 0.092], [0.071, 0.092], [0.071, 0.03]], U, 'y', [0, 0, 0], 72)], 0.0);
  p(k.uG, torique(0.108, 0.0028, 0.0435), -0.055); p(k.wG, bague(0.1112, 0.1065, 0.05, 0.053, 'cream'), -0.03);
  p(k.uP, torique(0.1005, 0.0024, 0.083), 0.11); p(k.wP, bague(0.1015, 0.0985, 0.0785, 0.0805, 'cream'), 0.135);
  // corps : fourreau lisse, bride et moyeu creux
  p(k.corps, [tour([[0.06, 0.045], [0.0675, 0.045], [0.0675, 0.09], [0.136, 0.09], [0.139, 0.093], [0.139, 0.202], [0.136, 0.205], [0.1235, 0.205], [0.1235, 0.104], [0.06, 0.104], [0.06, 0.045]], P, 'y', [0, 0, 0], 72), S.torus(0.1392, 0.0015, D, { axis: 'y', pos: [0, 0.099, 0] }), k.plus || []], 0.16);
  p(k.graisseur, axeY([S.cyl(0.0055, 0.006, U, { seg: 6 }), cylE('y', 0.003, 0.011, 0.0028, 0, 0, 'brass', 10), S.torus(0.0028, 0.0011, 'brass', { axis: 'y', pos: [0, 0.01, 0] })], 'z', [0, 0.15, 0.142]), 0.16, 0.06);
  // 18 ressorts, entretoises et joints
  for (let i = 0; i < 18; i++) { const a = (i / 18) * 2 * PI; p(k.ressort, S.spring(0.0098, 0.0024, 0.082, 10, U, { pos: [Math.cos(a) * 0.109, 0.109, Math.sin(a) * 0.109], perTurn: 12, radial: 5 }), 0.29); }
  for (let i = 0; i < 9; i++) { const a = ((i + 0.5) / 9) * 2 * PI, x = Math.cos(a) * 0.0835, z = Math.sin(a) * 0.0835; p(k.entB, bague(0.0095, 0.0066, 0.107, 0.137, U, 'y', [x, 0, z], 20), 0.235); p(k.joint, bague(0.0125, 0.0068, 0.092, 0.097, 'rubber', 'y', [x, 0, z], 20), 0.205); }
  // cuvette conique, entretoises hautes et vis longues
  p(k.cuve, [tour([[0.052, 0.115], [0.0705, 0.115], [0.0705, 0.13], [0.068, 0.131], [0.068, 0.134], [0.0705, 0.135], [0.0705, 0.176], [0.087, 0.18], [0.0905, 0.184], [0.0905, 0.188], [0.08, 0.192], [0.074, 0.192], [0.052, 0.115]], U, 'y', [0, 0, 0], 64), rosace(9, 0.0815, ([x, z]) => S.cyl(0.0062, 0.001, 'black', { pos: [x, 0.1915, z], seg: 14 }))], 0.36);
  for (let i = 0; i < 9; i++) { const a = ((i + 0.5) / 9) * 2 * PI, x = Math.cos(a) * 0.0835, z = Math.sin(a) * 0.0835, l = i % 3 === 0; p(l ? k.v8 : k.v65, S.at(S.bolt(0.0125, l ? 0.12 : 0.09, D), [x, l ? 0.214 : 0.189, z]), l ? 0.52 : 0.47); if (l) p(k.entH, bague(0.0095, 0.0066, 0.189, 0.214, U, 'y', [x, 0, z], 20), 0.42); }
  // couvercle, trois vis de 1/2 en couronne, adaptateur porte-mors
  p(k.couv, [tour([[0.064, 0.206], [0.136, 0.206], [0.14, 0.209], [0.14, 0.222], [0.137, 0.225], [0.115, 0.227], [0.105, 0.233], [0.064, 0.233], [0.064, 0.206]], P, 'y', [0, 0, 0], 72), rosace(9, 0.14, ([x, z], a) => S.at(S.box(0.004, 0.012, 0.02, 'black'), [x * 0.99, 0.2155, z * 0.99], [0, -a, 0]))], 0.56);
  for (let i = 0; i < 9; i++) { const a = ((i + 0.25) / 9) * 2 * PI; p(k.v225, S.at(S.bolt(0.0127, 0.055, 'zinc'), [Math.cos(a) * RB, 0.2245, Math.sin(a) * RB]), 0.63); }
  // mors : segments séparés par de fines fentes sombres
  const fm = [tour([[0.03, 0.155], [0.047, 0.155], [0.062, 0.232], [0.03, 0.232], [0.03, 0.155]], U, 'y', [0, 0, 0], 48), ...rosace(6, 0, (q, a) => S.at(tole('z', [[0.03, 0.1545], [0.0474, 0.1545], [0.0624, 0.2315], [0.03, 0.2315]], 0, 0.0025, 'black'), [0, 0, 0], [0, -a, 0])), ...rosace(6, 0.0555, ([x, z], a) => S.at(S.group(axeY(S.cyl(0.004, 0.002, 'black', { seg: 12, pos: [0, 0, 0] }), 'x')), [x * 0.985, 0.2, z * 0.985], [0, -a, 0]), PI / 6)];
  p(k.adap, [tour([[0.042, 0.234], [0.105, 0.234], [0.105, 0.248], [0.102, 0.251], [0.042, 0.251], [0.042, 0.234]], P, 'y', [0, 0, 0], 64), bague(0.056, 0.042, 0.251, 0.256, P), rosace(3, 0.072, ([x, z], a) => S.at(S.box(0.03, 0.02, 0.045, U, { r: 0.003 }), [x * 0.9, 0.225, z * 0.9], [0, -a, 0]), PI / 3), fm, k.bague || []], 0.78); // les mors et la bague, dessinés sans repère, suivent l'adaptateur qui les tient
  for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * PI; p(k.v15, S.at(S.bolt(0.019, 0.038, 'zinc'), [Math.cos(a) * 0.08, 0.251, Math.sin(a) * 0.08]), 0.86); }
}

// Vue d'ensemble : les pièces enfermées dans les corps ne sont pas construites (elles le sont sur leur propre page).
const CACHE19 = ['16', '23', '26', '25', '24', '28', '18', '22', '11', '6', '5', '17', '19', '21', '31', '20', '15', '27', '29', '8'];
const CACHE20 = ['24', '15', '18', '17', '16', '19', '13', '14', '11', '4', '5', '12', '30', '29', '28', '8'];
const CACHE18 = ['16', '18', '17', '15', '14', '13', '11', '39', '40', '41', '43', '26', '25', '27', '35'];
export function P019(api, { ext = false } = {}) {
  const avant = teinte(null);
  const g = (o) => S.at(fus(o), [0, 0, 0], [PI, 0, 0]);
  const p0 = visser(api, (ref, o, d, opt) => (ref === null ? api.add(g(o), [0, -d, 0], opt) : api.part(ref, g(o), [Array.isArray(d) ? d[0] : 0, Array.isArray(d) ? -d[1] : -d, Array.isArray(d) ? d[2] || 0 : 0], opt)), ext ? CACHE19 : []);
  boyles(p0, { bague: tour([[0.031, 0.25], [0.041, 0.25], [0.041, 0.2565], [0.053, 0.2565], [0.053, 0.264], [0.05, 0.267], [0.031, 0.267], [0.031, 0.25]], 'brass', 'y', [0, 0, 0], 56), cyl: '13', piston: '16', uG: '23', wG: '26', uP: '25', wP: '24', corps: '12', graisseur: '30', ressort: '28', entB: '18', joint: '22', cuve: '11', v8: '6', v65: '5', entH: '17', couv: '9', v225: '3', adap: '10', v15: '7' });
  // 14 adaptateur : bride percée à dix trous, trois rainures de clavette
  p0('14', [tole('y', cercle(0, 0, 0.163, 80), 0.0075, 0.015, NOIR, [[0, 0, 0.0625], ...trousC(10, 0.126, 0.0068, 0.1)]), tour([[0.0625, 0.0145], [0.139, 0.0145], [0.139, 0.021], [0.1108, 0.021], [0.1108, 0.029], [0.0625, 0.029], [0.0625, 0.0145]], NOIR, 'y', [0, 0, 0], 72), rosace(3, 0.074, ([x, z], a) => S.at(S.box(0.022, 0.0012, 0.0135, 'black'), [x, -0.0004, z], [0, -a, 0]))], -0.12);
  for (let i = 0; i < 10; i++) { const a = 0.1 + (i / 10) * 2 * PI, x = Math.cos(a), z = Math.sin(a); p0('1', S.nut(0.019, 0.011, 'zinc', { pos: [x * 0.126, -0.0055, z * 0.126] }), -0.17); p0('4', S.at(S.bolt(0.0127, 0.1143, 'zinc', { axis: 'y' }), [x * 0.126, 0.1042, z * 0.126]), 0.1); }
  p0('19', S.torus(0.0605, 0.0016, 'steel', { axis: 'y', pos: [0, 0.02, 0] }), -0.22);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * PI; p0('21', S.at(fus([boite(-0.0065, 0.0065, -0.06, 0.028, -0.0063, 0.0063, U, 0.0015), boite(0.002, 0.0095, 0.012, 0.028, -0.0063, 0.0063, U, 0.001)]), [Math.cos(a) * 0.0605, 0.02, Math.sin(a) * 0.0605], [0, -a, 0]), -0.26); }
  for (let i = 0; i < 4; i++) { const a = 0.4 + (i / 4) * 2 * PI; p0('31', bague(0.0048, 0.0028, 0.024, 0.066, D, 'y', [Math.cos(a) * 0.09, 0, Math.sin(a) * 0.09], 16), -0.08); }
  p0('20', circlip(0.0705, 0.004, 0.089, 0.0025), 0.03); p0('15', bague(0.0705, 0.0615, 0.0775, 0.0865, U), 0.05);
  p0('27', [bague(0.1, 0.092, 0.0895, 0.0925, 'rubber'), bague(0.106, 0.1, 0.0912, 0.0925, 'rubber')], 0.155);
  p0('29', [bague(0.0705, 0.0595, 0.063, 0.068, U), bague(0.0705, 0.0595, 0.0715, 0.0765, U), rosace(30, 0.065, ([x, z]) => S.cyl(0.0024, 0.003, 'chrome', { seg: 8, pos: [x, 0.0698, z] }))], 0.17);
  p0('8', [tour([[0.0505, 0.07], [0.0592, 0.07], [0.0592, 0.128], [0.071, 0.128], [0.074, 0.131], [0.074, 0.139], [0.071, 0.142], [0.0505, 0.142], [0.0505, 0.07]], U, 'y', [0, 0, 0], 64), S.torus(0.0592, 0.0012, D, { axis: 'y', pos: [0, 0.079, 0] })], 0.21);
  for (let i = 0; i < 3; i++) { const a = 1 + (i / 3) * 2 * PI; p0('2', S.at(S.bolt(0.0127, 0.032, 'zinc'), [Math.cos(a) * 0.0585, 0.2565, Math.sin(a) * 0.0585]), 0.96); }
  teinte(avant);
  return { view: { dir: [1, 0.25, 0.9], section: { axis: 'z' } } };
}

export function P020(api, { ext = false } = {}) {
  const avant = teinte(null);
  const p0 = visser(api, (ref, o, d, opt) => { const v = Array.isArray(d) ? d : [0, d, 0]; return ref === null ? api.add(fus(o), v, opt) : api.part(ref, fus(o), v, opt); }, ext ? CACHE20 : []);
  const p = (ref, o, d, dz) => p0(ref, o, dz ? [0, d, dz] : d);
  // Poignée et bossages du corps de serre-tiges (repère 22)
  const plus = [S.tube([[-0.055, 0.125, 0.134], [-0.055, 0.128, 0.165], [-0.04, 0.13, 0.178], [0.04, 0.13, 0.178], [0.055, 0.128, 0.165], [0.055, 0.125, 0.134]], 0.0075, NOIR, { seg: 48, ends: 'none' }), ...[-1, 1].map((s) => boite(s * 0.055 - 0.013, s * 0.055 + 0.013, 0.108, 0.142, 0.128, 0.146, NOIR, 0.004)),
    ...[[0.03, 0.115], [0.03, 0.18], [-0.03, 0.115], [-0.03, 0.18]].map(([x, y]) => boite(x - 0.013, x + 0.013, y - 0.013, y + 0.013, -0.158, -0.13, NOIR, 0.004))];
  boyles(p, { plus, bague: tour([[0.034, 0.25], [0.0418, 0.25], [0.0418, 0.2565], [0.0445, 0.2565], [0.0445, 0.284], [0.034, 0.284], [0.034, 0.25]], 'brass', 'y', [0, 0, 0], 56), cyl: '23', piston: '24', uG: '15', wG: '18', uP: '17', wP: '16', corps: '22', graisseur: '20', ressort: '19', entB: '13', joint: '14', cuve: '11', v8: '4', v65: '5', entH: '12', couv: '9', v225: '3', adap: '10', v15: '2' });
  p('26', [tole('y', cercle(0, 0, 0.139, 72), 0.0065, 0.013, NOIR, [[0, 0, 0.062], ...trousC(9, RB, 0.0068)]), tour([[0.062, 0.012], [0.111, 0.012], [0.111, 0.029], [0.09, 0.029], [0.085, 0.024], [0.0585, 0.024], [0.062, 0.012]], NOIR, 'y', [0, 0, 0], 72), bague(0.139, 0.112, 0.013, 0.0215, NOIR)], -0.14);
  p('30', torique(0.1122, 0.0016, 0.021), -0.1); p('29', torique(0.128, 0.0016, 0.0895), 0.145); p('28', torique(0.0665, 0.0016, 0.05), 0.15);
  p('25', [tole('y', cercle(0, 0, 0.058, 56), -0.004, 0.009, U, [[0, 0, 0.034], ...trousC(4, 0.049, 0.0045, PI / 4)])], -0.24);
  for (let i = 0; i < 4; i++) { const a = PI / 4 + (i * PI) / 2, x = Math.cos(a) * 0.049, z = Math.sin(a) * 0.049; p('32', bague(0.0068, 0.0042, -0.0105, -0.0086, 'zinc', 'y', [x, 0, z], 18), -0.29); p('6', axeY(visCreuse(0.008, 0.0254), '-y', [x, -0.0106, z]), -0.33); }
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI, x = Math.cos(a) * RB, z = Math.sin(a) * RB; p('33', bague(0.0107, 0.0066, -0.0028, 0, 'zinc', 'y', [x, 0, z], 20), -0.19); p('7', axeY(visCreuse(0.0127, 0.0508), '-y', [x, -0.003, z]), -0.24); p('8', axeY(visCreuse(0.0122, 0.09), 'y', [Math.cos(a + 0.35) * 0.104, 0.095, Math.sin(a + 0.35) * 0.104]), 0.05); }
  [-1, 1].forEach((s) => p0('27', axeY(bague(0.0145, 0.009, 0, 0.022, U), '-z', [s * 0.052, 0.147, -0.136]), [s * 0.05, 0.16, -0.14]));
  p0('31', [axeY(S.cyl(0.0085, 0.02, 'zinc', { seg: 6 }), 'x', [0.147, 0.055, 0]), boite(0.153, 0.171, 0.047, 0.065, -0.009, 0.009, 'zinc', 0.003), cylE('y', 0.063, 0.084, 0.0072, 0.162, 0, 'zinc', 18), S.cyl(0.0098, 0.007, 'zinc', { seg: 6, pos: [0.162, 0.07, 0] })], [0.12, 0.075, 0]);
  // Côté tiges : roulement 6018, circlip, plaque de bague d'usure ouverte, bagues dessinées sans repère
  p('35', roulement(0.07, 0.045, 0.2585, 0.2825, { etanche: true }), 1.02); p('34', circlip(0.0452, 0.0035, 0.2835, 0.002, { ext: true }), 0.96);
  const pc = []; for (let i = 0; i < 72; i++) { const a = (i / 72) * 2 * PI, cr = Math.cos(a) > 0.72 ? (i % 4 < 2 ? 0.123 : 0.116) : 0.125; pc.push([Math.cos(a) * cr, Math.sin(a) * cr]); }
  const oeil = (a0) => { const o = []; for (let i = 0; i <= 8; i++) { const a = a0 - 0.28 + (0.56 * i) / 8; o.push([Math.cos(a) * 0.108, Math.sin(a) * 0.108]); } for (let i = 8; i >= 0; i--) { const a = a0 - 0.28 + (0.56 * i) / 8; o.push([Math.cos(a) * 0.084, Math.sin(a) * 0.084]); } return arrondi(o, 0.005, 2); };
  p('36', [tole('y', pc, 0.292, 0.018, U, [[0, 0, 0.055], oeil(PI / 2), oeil(-PI / 2), oeil(PI), [0.097, 0.03, 0.0068], [-0.07, 0.077, 0.0068]]), bague(0.0765, 0.0702, 0.262, 0.283, U), tour([[0.032, 0.262], [0.0435, 0.262], [0.0435, 0.303], [0.049, 0.303], [0.049, 0.318], [0.046, 0.321], [0.032, 0.321], [0.032, 0.262]], 'brass', 'y', [0, 0, 0], 56)], 1.1);
  [[0.092, 0.04], [-0.07, 0.077]].forEach(([x, z]) => p('1', S.at(S.bolt(0.0127, 0.032, 'zinc'), [x, 0.301, z]), 1.17));
  teinte(avant);
  return { view: { dir: [1, 0.35, 0.9], section: { axis: 'z' } } };
}

// ================================================ P021 transmission Fairfield, tracée sur la coupe T2A5C43S (page 22)
const E = 0.000434, q = (px, py) => [(688 - py) * E, (px - 235) * E], T = (l, m = U, seg = 64) => tour(l.map(([x, y]) => q(x, y)), m, 'y', [0, 0, 0], seg);
export function P021(api, { ext = false } = {}) {
  const avant = teinte(null);
  const A = JAUNE; // carter peint comme la tête
  const p = visser(api, (ref, o, d, opt) => api.part(ref, fus(o), Array.isArray(d) ? d : [0, d, 0], opt));
  const y = (px) => (px - 235) * E, an = (px0, px1, r0, r1, m = U, seg = 48) => bague(r1 * E, r0 * E, y(px0), y(px1), m, 'y', [0, 0, 0], seg);
  // 1D carter à bride quatre trous sur 9 po
  p('1D', [tole('y', cercle(0, 0, 0.13335, 80), 0.0087, 0.0175, A, [[0, 0, 0.07], ...trousC(4, 0.1143, 0.0104, PI / 4)]),
    T([[275, 512], [275, 458], [492, 458], [492, 505], [370, 505], [368, 530], [285, 530], [285, 590], [276, 597], [235, 597], [235, 607], [205, 607], [205, 513], [275, 512]], A, 72),
    ...[1.75, 1.35].map((a) => S.at(S.box(0.013, 0.02, 0.026, A, { r: 0.004 }), [Math.cos(a) * 0.1, y(346), Math.sin(a) * 0.1], [0, -a, 0]))], -0.05);
  p('4', [couronneInt(0.0998, 0.0685, y(494), y(620), 60, F), bague(0.0998, 0.0955, y(494), y(620), F)], 0.14);
  p('12', [T([[612, 452], [676, 452], [676, 507], [710, 507], [710, 540], [692, 542], [678, 560], [676, 642], [651, 642], [651, 610], [657, 600], [657, 545], [622, 505], [612, 505], [612, 452]], A, 72), rosace(4, 0.089, ([x, z], a) => S.at(S.box(0.03, 0.0275, 0.012, A, { r: 0.003 }), [x * 0.97, y(644), z * 0.97], [0, -a, 0]), 0.5)], 0.32);
  for (let i = 0; i < 4; i++) { const a = PI / 4 + (i * PI) / 2 + 0.2, x = Math.cos(a) * 0.0895, z = Math.sin(a) * 0.0895; p('16', bague(0.0083, 0.0049, y(676), y(676) + 0.0024, 'zinc', 'y', [x, 0, z], 18), 0.38); p('14', S.at(boulon(0.0095, 0.0445), [x, y(676) + 0.0025, z]), 0.43); }
  p('1A', [cannele(0.0208, y(62), y(136), 13, U, 0.14), cylE('y', y(136), y(195), 38 * E, 0, 0, U), cylE('y', y(195), y(236), 62 * E, 0, 0, U), cylE('y', y(236), y(282), 57.6 * E, 0, 0, U), cylE('y', y(282), y(350), 43 * E, 0, 0, U), cannele(44 * E, y(350), y(516), 20, U)], -0.3);
  for (const a of [1.75, 1.35]) p('1G', S.at(axeY([S.cyl(0.0088, 0.004, 'black', { pos: [0, 0.002, 0] }), S.cyl(0.0065, 0.01, 'black', { pos: [0, -0.004, 0] })], 'x'), [Math.cos(a) * 0.1065, y(346), Math.sin(a) * 0.1065], [0, -a, 0]), [Math.cos(a) * 0.1, -0.05, Math.sin(a) * 0.1]);
  for (const [a] of [[0.05], [1.35], [4.5]]) p('10', S.at(axeY(fus([S.cyl(0.0068, 0.011, D, { seg: 20 }), S.cyl(0.0042, 0.0012, 'black', { seg: 4, pos: [0, 0.0057, 0] })]), 'x'), [Math.cos(a) * 0.1005, y(648), Math.sin(a) * 0.1005], [0, -a, 0]), [Math.cos(a) * 0.08, 0.32, Math.sin(a) * 0.08]);
  p('7', S.at(S.nameplate(0.05, 0.028), [0.0705, y(420), 0.0712], [0, PI / 4, 0]), [0.07, -0.05, 0.07]);
  for (const s of [-1, 1]) p('8', S.at(axeY(S.cyl(0.0018, 0.0015, U, { seg: 10 }), 'z'), [0.0712 - s * 0.0155, y(420), 0.0717 + s * 0.0155], [0, PI / 4, 0]), [0.1, -0.05, 0.1]);
  for (let i = 0; i < 12; i++) { const a = 0.262 + (i / 12) * 2 * PI, o = axeY(visCreuse(0.0095, 0.1135, 'blackOxide'), '-y', [Math.cos(a) * 0.0894, y(263), Math.sin(a) * 0.0894]); p('6', o, -0.13); }
  if (ext) return {};
  // Roulement, joint et anneaux d'arbre
  p('1C', roulement(91 * E, 58 * E, y(236), y(272)), -0.2); p('1B', [an(208, 232, 63, 90, 'rubber'), an(207, 211, 80, 91, U)], -0.24);
  p('1F', circlip(95 * E, 0.0045, y(275), 0.0015), -0.16); p('1E', circlip(57 * E, 0.004, y(276), 0.0015, { ext: true }), -0.18);
  // Baladeur : piston, roulement, colliers, ressort, joncs
  p('3A', T([[345, 558], [345, 530], [418, 530], [418, 508], [456, 508], [456, 527], [522, 530], [537, 545], [520, 553], [490, 560], [430, 560], [345, 558]]), 0.02);
  p('3B', roulement(131 * E, 86 * E, y(379), y(427)), -0.02);
  for (const [i, px] of [[0, 376], [1, 431]]) { p('3C', circlip(135 * E, 0.005, y(px), 0.0018), i ? 0.0 : -0.04); p('3D', circlip(85 * E, 0.0045, y(px), 0.0018, { ext: true }), i ? 0.01 : -0.05); }
  p('3J', T([[342, 604], [385, 604], [388, 601], [420, 601], [423, 604], [455, 604], [455, 613], [430, 613], [430, 618], [380, 618], [380, 613], [342, 613], [342, 604]]), -0.075);
  p('3L', S.spring(57 * E, 0.0016, y(438) - y(360), 6, D, { pos: [0, y(360), 0] }), -0.1);
  p('3K', [T([[343, 629], [470, 629], [470, 622], [540, 622], [540, 643], [343, 643], [343, 629]]), couronneInt(60 * E, 45.5 * E, y(345), y(538), 20, U), pignon(76 * E, y(478), y(540), 30, 64 * E, U)], 0.05);
  for (const [i, px] of [[0, 349], [1, 449]]) { p('3M', circlip(76 * E, 0.004, y(px), 0.0016), i ? -0.085 : -0.125); p('3P', an(px + (i ? -9 : 7) - 3, px + (i ? -9 : 7) + 3, 60, 73, U), i ? -0.09 : -0.115); }
  p('3N', circlip(59.5 * E, 0.0035, y(352), 0.0014, { ext: true }), -0.135);
  const tor = (ref, px, r, e, d, m) => p(ref, torique(r * E, e, y(px), m), d);
  tor('3E', 361, 157, 0.0018, -0.06); p('3Q', an(352, 356, 154, 160, 'cream'), -0.07); tor('3F', 521, 157, 0.0018, 0.06); p('3H', an(527, 531, 154, 160, 'cream'), 0.07); tor('3G', 440, 181, 0.0026, 0.035); tor('9', 491, 186, 0.0013, 0.09); tor('15', 618, 180, 0.0013, 0.26);
  // Porte-satellites, trois satellites sur aiguilles, soleil et rondelles
  p('2A', [T([[466, 598], [466, 590], [500, 590], [518, 565], [545, 548], [552, 548], [552, 612], [540, 612], [530, 606], [466, 606], [466, 598]]), T([[614, 545], [648, 545], [648, 618], [630, 618], [630, 625], [614, 625], [614, 545]]), rosace(3, 0.0525, ([x, z], a) => S.at(S.box(0.02, y(616) - y(550), 0.02, U, { r: 0.003 }), [x, y(583), z], [0, -a, 0]), PI / 3)], 0.17);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * 2 * PI, x = Math.cos(a) * 111 * E, z = Math.sin(a) * 111 * E, dx = [Math.cos(a) * 0.09, 0.17, Math.sin(a) * 0.09], at = (o, dy = 0) => [o, [dx[0] * (1 + dy), 0.17, dx[2] * (1 + dy)]];
    p('2D', ...at(S.at(disque(20 * E, y(521), y(630), U), [x, 0, z]), 1.2));
    p('2E', ...at(pignon(40 * E, y(554), y(611), 18, 27 * E, U, [x, 0, z])));
    for (let k = 0; k < 21; k++) { const b = (k / 21) * 2 * PI; p('2C', ...at(S.cyl(0.0014, 0.025, 'chrome', { seg: 8, pos: [x + Math.cos(b) * 23.4 * E, y(582), z + Math.sin(b) * 23.4 * E] }), 0.6)); }
    for (const px of [549, 552, 613, 616]) p('2B', ...at(S.at(an(px - 1.2, px + 1.2, 20.5, 38, 'brass', 28), [x, 0, z]), px < 580 ? 0.35 : 0.45));
    p('2F', S.at(S.cyl(0.0019, 0.0155, D, { seg: 10 }), [Math.cos(a) * 0.049, y(630), Math.sin(a) * 0.049], [0, -a, PI / 2]), [dx[0] * 1.9, 0.17, dx[2] * 1.9]);
  }
  p('5', [pignon(57 * E, y(543), y(612), 24, 40 * E, U), bague(55 * E, 40 * E, y(612), y(636), U), couronneInt(41 * E, 34 * E, y(585), y(636), 14, U), bague(43 * E, 23 * E, y(517), y(570), U)], 0.22);
  p('2G', an(619, 622.5, 56, 72, 'brass'), 0.25); p('2G', an(624, 627.5, 56, 72, 'brass'), 0.262); p('11', an(638, 641.5, 58, 80, U), 0.275); p('13', an(644, 650, 48, 78, 'brass'), 0.29);
  teinte(avant);
  return { view: { dir: [1, 0.35, 0.9], section: { axis: 'z' } } };
}

// ================================================ P018 unité de rotation (axe de la broche = Y, avant = +Z)
/** Moteur hydraulique à cylindrée variable Rexroth, 80 cm³ : bride deux trous à l'origine, corps vers +Y. */
function moteurVariable() {
  const M = NOIR, o = [];
  o.push(tole('y', arrondi([[-0.105, -0.032], [-0.03, -0.078], [0.03, -0.078], [0.105, -0.032], [0.105, 0.032], [0.03, 0.078], [-0.03, 0.078], [-0.105, 0.032]], 0.02, 6), 0.012, 0.024, M, [[-0.0905, 0, 0.0104], [0.0905, 0, 0.0104]]), disque(0.0635, -0.0115, 0, U), cannele(0.0155, -0.052, -0.01, 14, U));
  o.push(tour([[0, 0.02], [0.062, 0.02], [0.067, 0.04], [0.067, 0.128], [0.0605, 0.142], [0, 0.142]], M, 'y', [0, 0, 0], 56));
  for (const a of [0.5, 1.6, 2.7, 3.8, 5.3]) o.push(S.at(S.box(0.014, 0.075, 0.018, M, { r: 0.004 }), [Math.cos(a) * 0.066, 0.075, Math.sin(a) * 0.066], [0, -a, 0]));
  // plateau de raccordement incliné, bloc de réglage et valve
  o.push(S.at(S.group(boite(-0.066, 0.066, 0, 0.062, -0.058, 0.058, M, 0.01), boite(-0.05, 0.05, 0.055, 0.078, -0.045, 0.05, M, 0.008), ...[-1, 1].map((s) => axeY([bague(0.0215, 0.0145, 0, 0.004, U, 'y', [0, 0, 0], 28), disque(0.0145, 0, 0.0015, 'black'), boulons([[0.019, 0.002, 0.024], [-0.019, 0.002, 0.024], [0.019, 0.002, -0.024], [-0.019, 0.002, -0.024]], 0.007, 'y', D, 0.003)], 'z', [s * 0.031, 0.032, 0.058]))), [0, 0.136, 0], [0.1, 0, 0]));
  o.push(S.at(S.group(boite(-0.034, 0.034, 0, 0.085, -0.028, 0.012, M, 0.008), axeY([disque(0.029, 0, 0.022, M), disque(0.024, 0.022, 0.027, M), boulons(rosace(5, 0.02, ([a, b]) => [a, 0.027, b]), 0.006, 'y', D, 0.003)], '-z', [0, 0.055, -0.026]), S.cyl(0.009, 0.03, 'zinc', { pos: [0, 0.098, -0.008], seg: 6 }), S.cyl(0.0055, 0.05, 'zinc', { pos: [0, 0.115, -0.008] })), [0, 0.12, -0.062]));
  o.push(axeY([disque(0.0135, 0, 0.009, 'zinc', 'y', [0, 0, 0], 24), S.cyl(0.007, 0.003, D, { seg: 6, pos: [0, 0.01, 0] })], 'x', [0.065, 0.055, 0]), S.at(S.nameplate(0.045, 0.028), [0.0005, 0.09, 0.0675]));
  return fus(o);
}
/** Boyau court entre deux prises : courbe douce qui quitte les douilles dans l'axe ; bombe : écart au milieu (mou). */
function boyauCourt(A, B, r, { versA = null, versB = null, ka = 0.4, kb = 0.4, bombe = [0, 0, 0] } = {}) {
  const a = raccord(A, r, { vers: versA }), b = raccord(B, r, { vers: versB }), d = a.p.distanceTo(b.p), w = new THREE.Vector3(...bombe);
  const u = a.p.clone().addScaledVector(a.d, r), v = b.p.clone().addScaledVector(b.d, r);
  const c = new THREE.CubicBezierCurve3(u, u.clone().addScaledVector(a.d, d * ka), v.clone().addScaledVector(b.d, d * kb), v);
  return [gaine([a.p, ...c.getPoints(26).map((p, i) => { const t = i / 26; return p.addScaledVector(w, 16 * t * t * (1 - t) * (1 - t)); }), b.p], r), a.objet, b.objet];
}
export function P018(api, { ensemble = false } = {}) {
  const avant = teinte(null);
  const { sub } = api, J = JAUNE, XE = -0.25, YC = 0.012;
  const p = visser(api, (ref, o, d, opt) => api.part(ref, fus(o), Array.isArray(d) ? d : [0, d, 0], opt), ensemble ? CACHE18 : []);
  // Carter de la tête (sans repère sur la page) : caisson, semelle arrière à talons, plaque avant à losange
  const bx = [-0.365, 0.165], c = [], th = [[0, 0, 0.123], [XE, 0, 0.064]];
  const plan = rect(bx[0], -0.25, bx[1], 0.15);
  c.push(tole('y', plan, 0.082, 0.016, J, th), tole('y', plan, -0.082, 0.016, J, [[0, 0, 0.123], [XE, 0, 0.0605]]));
  c.push(boite(bx[0], bx[0] + 0.012, -0.075, 0.075, -0.25, 0.15), boite(bx[1] - 0.012, bx[1], -0.075, 0.075, -0.25, 0.15), boite(bx[0], bx[1], -0.09, 0.09, -0.262, -0.25), boite(-0.2, 0.2, -0.11, 0.11, -0.272, -0.26, J, 0.003));
  for (const s of [-1, 1]) for (const k of [-1, 1]) c.push(boite(s * 0.14 - 0.024, s * 0.14 + 0.024, k > 0 ? 0.1 : -0.14, k > 0 ? 0.14 : -0.1, -0.272, -0.245, J, 0.01));
  c.push(S.weld([[bx[0], 0.0905, -0.245], [bx[0], 0.0905, 0.145]], 0.005, J), S.weld([[bx[1], 0.0905, -0.245], [bx[1], 0.0905, 0.145]], 0.005, J));
  api.add(fus(c));
  const fx = (bx[0] + bx[1]) / 2, av = [tole('z', rect(bx[0], -0.09, bx[1], 0.09, 0.003), 0.154, 0.007, J)];
  av.push(S.boltSet([-0.35, -0.235, -0.1, 0.035, 0.15].flatMap((x) => [[x, -0.078, 0.1575], [x, 0.078, 0.1575]]), 0.007, 0.003, 'zinc', { axis: 'z', head: 'button' }));
  av.push(axeY([bague(0.017, 0.011, 0, 0.004, 'zinc', 'y', [0, 0, 0], 28), disque(0.011, 0, 0.0025, 'glass')], 'z', [0.11, 0.025, 0.1575]));
  { // losange en saillie : pyramide à quatre facettes et écusson
    const zz = 0.158, a = [fx - 0.065, 0, zz], b = [fx, -0.052, zz], d = [fx + 0.065, 0, zz], e = [fx, 0.052, zz], s = [fx + 0.012, 0, zz + 0.017], P = [];
    for (const [u, v] of [[a, b], [b, d], [d, e], [e, a]]) P.push(...u, ...v, ...s);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
    av.push(new THREE.Mesh(g, NOIR), tole('z', arrondi([[fx - 0.07, -0.02], [fx - 0.045, -0.045], [fx - 0.025, -0.045], [fx - 0.06, 0], [fx - 0.025, 0.045], [fx - 0.045, 0.045], [fx - 0.07, 0.02]], 0.003, 2), 0.1585, 0.004, NOIR));
  }
  api.add(fus(av), [0, 0, 0.4]);
  // 37 broche creuse filetée aux deux bouts
  const fil = (y0, y1, r) => Array.from({ length: Math.round((y1 - y0) / 0.0042) }, (_, i) => [[r - 0.0018, y0 + i * 0.0042], [r, y0 + i * 0.0042 + 0.0014], [r, y0 + i * 0.0042 + 0.0024]]).flat();
  p('37', tour([[0.0475, -0.205], [0.052, -0.205], ...fil(-0.2, -0.128, 0.0545), [0.055, -0.127], [0.055, -0.034], [0.068, -0.033], [0.068, 0.05], [0.0598, 0.051], [0.0598, 0.125], ...fil(0.127, 0.215, 0.0595), [0.057, 0.218], [0.0475, 0.218], [0.0475, -0.205]], U, 'y', [0, 0, 0], 56), 0);
  // Étage supérieur
  p('16', S.box(0.0125, 0.07, 0.0125, U, { r: 0.004, pos: [0.0685, YC, 0] }), [0.08, 0.08, 0]); p('16', S.box(0.0125, 0.07, 0.0125, U, { r: 0.004, pos: [-0.0685, YC, 0] }), [-0.02, 0.08, 0.1]);
  p('18', [...[-1, 1].map((s) => S.gear(0.0865, 0.0985, 23, 0.0142, D, { axis: 'y', hole: 0.0685, pos: [0, YC + s * 0.0146, 0] })), bague(0.082, 0.0685, YC - 0.036, YC + 0.04, D)], 0.28);
  p('17', S.at(chaine(ovale(0, 0.0933, XE, 0.0451, 26), 0.0254, 0.0293, 2), [0, YC, 0]), [-0.12, 0.28, 0]);
  p('15', torique(0.0615, 0.0018, 0.0555), 0.36); p('14', bague(0.069, 0.0602, 0.0525, 0.0595, U), 0.39);
  p('13', [bague(0.09, 0.0835, 0.06, 0.106, U), bague(0.0665, 0.06, 0.06, 0.106, U), ...[0.0715, 0.0945].map((y) => [rosace(22, 0.075, ([x, z]) => S.cyl(0.0078, 0.017, 'chrome', { seg: 10, pos: [x, y, z] })), bague(0.0775, 0.0725, y + (y < 0.08 ? -0.0105 : 0.0095), y + (y < 0.08 ? -0.0095 : 0.0105), 'brass')])], 0.44);
  p('11', bague(0.08, 0.0702, 0.1075, 0.1165, 'rubber'), 0.49);
  p('12', [tole('y', cercle(0, 0, 0.122, 60).map(([x, z]) => [Math.max(x, -0.113), z]), 0.0965, 0.013, F, [[0, 0, 0.0905], ...trousC(8, 0.112, 0.0068, 0.3)]), tour([[0.0905, 0.056], [0.1, 0.056], [0.1, 0.1], [0.101, 0.103], [0.099, 0.122], [0.095, 0.1255], [0.0805, 0.1255], [0.0805, 0.107], [0.0905, 0.1065], [0.0905, 0.056]], F, 'y', [0, 0, 0], 60), axeY([S.cyl(0.008, 0.014, 'zinc', { seg: 6 }), cylE('y', 0.005, 0.022, 0.006, 0, 0, 'zinc', 16)], 'z', [0, 0.114, 0.1])], 0.54);
  p('11', bague(0.08, 0.0702, 0.118, 0.1265, 'rubber'), 0.61); p('10', bague(0.07, 0.0602, 0.107, 0.1345, U), 0.65);
  p('7', [tole('y', cercle(0, 0, 0.082, 60), 0.142, 0.014, U, [[0, 0, 0.0602], ...trousC(7, 0.0735, 0.004)]), S.box(0.014, 0.012, 0.014, U, { pos: [0.082, 0.142, 0] })], 0.71);
  p('6', [tour([[0.0602, 0.1495], [0.08, 0.1495], [0.083, 0.152], [0.083, 0.171], [0.08, 0.1735], [0.0602, 0.1735], [0.0602, 0.1495]], U, 'y', [0, 0, 0], 56), rosace(3, 0.083, ([x, z], a) => S.at(S.box(0.006, 0.025, 0.012, 'black'), [x, 0.1615, z], [0, -a, 0]), 0.5)], 0.8);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI; p('5', S.at(fus(tour([[0, -0.007], [0.0055, -0.007], [0.0078, -0.005], [0.0078, 0.0055], [0.004, 0.0055], [0.004, 0.001], [0, 0.001]], 'blackOxide', 'y', [0, 0, 0], 18)), [Math.cos(a) * 0.0712, 0.1685, Math.sin(a) * 0.0712]), 0.87); }
  p('4', [tour([[0.0602, 0.177], [0.0755, 0.177], [0.078, 0.179], [0.078, 0.195], [0.0755, 0.197], [0.0602, 0.197], [0.0602, 0.177]], U, 'y', [0, 0, 0], 56), rosace(4, 0.078, ([x, z], a) => S.at(S.box(0.006, 0.0205, 0.01, 'black'), [x, 0.187, z], [0, -a, 0]))], 0.94);
  p('3', tour([[0.034, 0.196], [0.047, 0.196], [0.047, 0.2185], [0.0535, 0.2185], [0.0535, 0.228], [0.034, 0.228], [0.034, 0.196]], 'brass', 'y', [0, 0, 0], 48), 1.0);
  p('2', [tole('y', cercle(0, 0, 0.0755, 56), 0.209, 0.022, U, [[0, 0, 0.0605], ...trousC(6, 0.068, 0.0045)]), tour([[0.04, 0.22], [0.0755, 0.22], [0.0755, 0.227], [0.073, 0.23], [0.056, 0.23], [0.04, 0.2285], [0.04, 0.22]], U, 'y', [0, 0, 0], 56)], 1.07);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI; p('1', S.at(visCreuse(0.0079, 0.038), [Math.cos(a) * 0.0665, 0.2295, Math.sin(a) * 0.0665]), 1.14); }
  // Couvercle supérieur : 7 vis 8 et leurs rondelles ; la huitième rondelle est sous la vis du support de capteur
  for (let i = 0; i < 8; i++) { const a = 0.3 + (i / 8) * 2 * PI, x = Math.cos(a) * 0.112, z = Math.sin(a) * 0.112; p('9', bague(0.0107, 0.0066, 0.103, 0.1058, 'zinc', 'y', [x, 0, z], 20), 0.6); if (i !== 2) p('8', S.at(boulon(0.0127, 0.032), [x, 0.1059, z]), 0.66); }
  // Étage inférieur
  p('15', torique(0.0565, 0.0018, -0.0315), -0.14);
  p('38', [bague(0.1225, 0.1005, -0.09, -0.032, F, 'y', [0, 0, 0], 60), tole('y', cercle(0, 0, 0.142, 60), -0.096, 0.012, F, [[0, 0, 0.1005], ...trousC(8, 0.131, 0.0068, 0.2)])], -0.19);
  p('39', bague(0.066, 0.0552, -0.04, -0.034, U), -0.23);
  p('40', [bague(0.1, 0.0885, -0.1105, -0.0405, U), bague(0.067, 0.055, -0.1105, -0.0405, U), ...[-0.0585, -0.0925].map((y) => rosace(16, 0.0778, ([x, z]) => S.at(new THREE.Mesh(new THREE.SphereGeometry(0.0125, 12, 8), S.box(1, 1, 1, 'chrome').material), [x, y, z])))], -0.29);
  p('41', bague(0.082, 0.0665, -0.1205, -0.112, 'rubber'), -0.35);
  p('42', [tole('y', cercle(0, 0, 0.142, 60), -0.1085, 0.013, F, [[0, 0, 0.1002], ...trousC(8, 0.131, 0.0068, 0.2)]), tour([[0.0825, -0.13], [0.108, -0.13], [0.11, -0.127], [0.11, -0.1145], [0.1005, -0.1115], [0.0825, -0.1115], [0.0825, -0.13]], F, 'y', [0, 0, 0], 60)], -0.41);
  for (let i = 0; i < 8; i++) { const a = 0.2 + (i / 8) * 2 * PI; p('49', S.at(fus(axeY(visCreuse(0.0127, 0.0762), '-y')), [Math.cos(a) * 0.131, -0.115, Math.sin(a) * 0.131]), -0.48); }
  p('41', bague(0.082, 0.0665, -0.1295, -0.1215, 'rubber'), -0.55); p('43', bague(0.066, 0.0552, -0.1315, -0.111, U), -0.6);
  api.part('44', S.at(sub('P019', { quality: 0.7, ext: ensemble }), [0, -0.145, 0]), [0, -0.72, 0]);
  // Arbre d'entraînement : broche 26, roulements 25 et 27, couvercles 24 et 28, transmission, moteur
  const e = (o) => pose(fus(o), [XE, 0, 0]), dE = (v) => [-0.12, v, 0];
  p('26', e([tour([[0, -0.078], [0.0325, -0.078], [0.0325, -0.052], [0.04, -0.051], [0.04, -0.046], [0.03, -0.044], [0.03, -0.018], [0.036, -0.017], [0.036, 0.042], [0.0398, 0.05], [0.0398, 0.076], [0.0398, 0.101], [0.022, 0.101], [0.022, 0.0], [0, 0.0]], U), couronneInt(0.0225, 0.0208, 0.05, 0.1, 13, U), ...[-1, 1].map((s) => S.gear(0.039, 0.0505, 11, 0.0142, D, { axis: 'y', hole: 0.036, pos: [0, YC + s * 0.0146, 0] }))]), dE(0.28));
  p('25', e(roulement(0.0625, 0.04, 0.0755, 0.0975)), dE(0.4));
  p('24', e([tole('y', arrondi([[-0.062, -0.134], [0.062, -0.134], [0.116, -0.07], [0.116, 0.07], [0.062, 0.134], [-0.062, 0.134], [-0.116, 0.07], [-0.116, -0.07]], 0.03, 5), 0.101, 0.022, F, [[0, 0, 0.0632], ...trousC(4, 0.1143, 0.0098, PI / 4), ...trousC(7, 0.086, 0.0068)]), bague(0.0725, 0.0632, 0.072, 0.0905, F)]), dE(0.52));
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 2 * PI; p('23', e(S.at(fus(visCreuse(0.0127, 0.0254)), [Math.cos(a) * 0.086, 0.1, Math.sin(a) * 0.086])), dE(0.6)); }
  api.part('22', S.at(sub('P021', { quality: 0.75, ext: true }), [XE, 0.1255, 0]), dE(0.76));
  for (let i = 0; i < 4; i++) { const a = PI / 4 + (i * PI) / 2; p('21', e(S.at(fus(S.bolt(0.019, 0.045, 'zinc')), [Math.cos(a) * 0.1143, 0.143, Math.sin(a) * 0.1143])), dE(0.92)); }
  const y5 = 0.1255 + 0.2062;
  p('50', e([tole('y', arrondi([[-0.092, -0.092], [0.092, -0.092], [0.092, 0.092], [-0.092, 0.092]].map(([a, b]) => [(a + b) * 0.707, (b - a) * 0.707]), 0.022, 5), y5 + 0.008, 0.016, F, [[0, 0, 0.03], ...trousC(4, 0.1, 0.007)]), tour([[0.03, y5 + 0.015], [0.078, y5 + 0.015], [0.078, y5 + 0.029], [0.0637, y5 + 0.029], [0.0637, y5 + 0.017], [0.03, y5 + 0.017], [0.03, y5 + 0.015]], F, 'y', [0, 0, 0], 56), boite(-0.108, 0.108, y5 + 0.012, y5 + 0.029, -0.03, 0.03, F, 0.004)]), dE(1.06));
  p('20', e(S.at(moteurVariable(), [0, y5 + 0.0295, 0])), dE(1.18));
  for (const s of [-1, 1]) p('19', e(S.at(fus(S.bolt(0.019, 0.044, 'zinc')), [s * 0.0905, y5 + 0.054, 0])), dE(1.38));
  p('27', e(roulement(0.06, 0.0325, -0.0775, -0.0545)), dE(-0.3));
  p('28', e([tour([[0.02, -0.108], [0.076, -0.108], [0.08, -0.105], [0.08, -0.0905], [0.06, -0.0905], [0.06, -0.079], [0.045, -0.079], [0.045, -0.092], [0.02, -0.092], [0.02, -0.108]], F, 'y', [0, 0, 0], 56)]), dE(-0.38));
  for (let i = 0; i < 8; i++) { const a = 0.39 + (i / 8) * 2 * PI, x = XE + Math.cos(a) * 0.07, z = Math.sin(a) * 0.07; p('29', bague(0.0085, 0.005, -0.1101, -0.108, 'zinc', 'y', [x, 0, z], 18), dE(-0.45)); p('30', S.at(boulon(0.0095, 0.032, '-y'), [x, -0.1102, z]), dE(-0.5)); }
  p('31', e([tole('y', arrondi([[-0.036, -0.036], [0.036, -0.036], [0.036, 0.036], [-0.036, 0.036]], 0.014), -0.1135, 0.011, F, trousC(4, 0.0375, 0.0042, PI / 4)), disque(0.0315, -0.158, -0.1185, 'castAlu'), disque(0.034, -0.142, -0.134, 'castAlu'), disque(0.0315, -0.176, -0.159, 'castAlu'), ...[-1, 1].map((s) => axeY([bague(0.0115, 0.007, 0, 0.006, U, 'y', [0, 0, 0], 20), disque(0.007, 0, 0.002, 'black')], s > 0 ? 'z' : '-z', [0, -0.147, s * 0.0305]))]), dE(-0.58));
  for (let i = 0; i < 4; i++) { const a = PI / 4 + (i * PI) / 2, x = XE + Math.cos(a) * 0.0375, z = Math.sin(a) * 0.0375; p('32', bague(0.0068, 0.0042, -0.1212, -0.1192, 'zinc', 'y', [x, 0, z], 18), dE(-0.66)); p('33', S.at(boulon(0.0079, 0.019, '-y'), [x, -0.1213, z]), dE(-0.71)); }
  // Filtration : valve 36, tête de filtre 34 et son élément 35, contre la face inférieure du carter
  const xf = -0.33, zf = 0.115;
  p('36', [boite(xf - 0.026, xf + 0.026, -0.148, -0.0905, zf - 0.024, zf + 0.028, 'zinc', 0.004), axeY([S.cyl(0.0135, 0.012, 'zinc', { seg: 6 }), cylE('y', 0.005, 0.022, 0.007, 0, 0, U, 18), S.at(S.box(0.052, 0.006, 0.012, 'black', { r: 0.002 }), [0.014, 0.024, 0])], 'z', [xf, -0.12, zf + 0.03]), axeY(S.cyl(0.0125, 0.016, 'zinc', { seg: 6 }), 'x', [xf + 0.03, -0.12, zf]), boulons([[xf - 0.018, -0.14, zf + 0.028], [xf + 0.018, -0.14, zf + 0.028]], 0.006, 'z')], [-0.2, -0.12, 0.25]);
  p('34', [cylE('y', -0.175, -0.1495, 0.0115, xf, zf, 'zinc', 6), boite(xf - 0.032, xf + 0.032, -0.212, -0.172, zf - 0.03, zf + 0.03, 'castAlu', 0.008), axeY(S.cyl(0.0125, 0.02, 'zinc', { seg: 6 }), 'z', [xf, -0.192, zf + 0.036]), tour([[0, -0.292], [0.018, -0.292], [0.024, -0.286], [0.0265, -0.274], [0.0265, -0.214], [0.03, -0.212], [0, -0.212]], 'castAlu', 'y', [xf, 0, zf], 40), S.cyl(0.011, 0.01, 'castAlu', { seg: 6, pos: [xf, -0.296, zf] })], [-0.2, -0.24, 0.25]);
  p('35', [bague(0.02, 0.009, -0.282, -0.222, 'cream', 'y', [xf, 0, zf], 32), bague(0.0215, 0.009, -0.225, -0.219, 'black', 'y', [xf, 0, zf], 32), disque(0.0215, -0.285, -0.28, 'black', 'y', [xf, 0, zf], 32), rosace(24, 0.0205, ([x, z], a) => S.at(S.box(0.002, 0.052, 0.0012, 'cream'), [xf + x, -0.252, zf + z], [0, -a, 0]))], [-0.2, -0.42, 0.25]);
  // Graissage (page 16, rep. 4, et couverture) : haut de la transmission → té sur la cage du roulement supérieur, puis du té,
  // par-dessus le bord de la plaque avant, au raccord coudé de cette plaque.
  const te = [axeY([S.cyl(0.0105, 0.012, 'zinc', { seg: 6, pos: [0, 0.006, 0] }), S.cyl(0.0085, 0.036, 'zinc', { seg: 20, pos: [0, 0.026, 0] })], 'z', [0, 0.114, 0.115]), axeY(S.cyl(0.0082, 0.02, 'zinc', { seg: 20, pos: [0, 0.009, 0] }), 'y', [0, 0, 0])];
  const dt = new THREE.Vector3(-0.72, 0.69, 0).normalize(), t0 = new THREE.Vector3(0, 0.114, 0.148);
  te[1].position.copy(t0); te[1].quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dt);
  api.add(fus(te,
    boyauCourt(prise([XE, 0.315, 0.1015], [0, 0, 1]), prise(t0.clone().addScaledVector(dt, 0.018).toArray(), dt.toArray()), 0.007, { versA: [0.62, -0.78, 0], bombe: [-0.012, 0, 0.022] }),
    boyauCourt(prise([0, 0.114, 0.158], [0, 0, 1]), prise([-0.237, 0, 0.1575], [0, 0, 1]), 0.007, { versA: [-1, 0.1, 1], versB: [0, 1, 0], ka: 0.55, kb: 0.5 })), [-0.1, 0.55, 0.45]);
  // Capteur de rotation : support 47 (tige, noix et réglette), équerre 45, capteur 46
  const a2 = 0.3 + (2 / 8) * 2 * PI, xs = Math.cos(a2) * 0.112, zs = Math.sin(a2) * 0.112;
  p('47', [tole('y', arrondi([[xs - 0.013, zs - 0.012], [xs + 0.013, zs - 0.012], [xs + 0.013, zs + 0.036], [xs - 0.013, zs + 0.036]], 0.012), 0.1085, 0.005, U, [[xs, zs, 0.007], arrondi([[xs - 0.004, zs + 0.012], [xs + 0.004, zs + 0.012], [xs + 0.004, zs + 0.028], [xs - 0.004, zs + 0.028]], 0.0038, 4)]), cylE('y', 0.111, 0.215, 0.006, xs, zs + 0.02, U, 20), boite(xs - 0.012, xs + 0.012, 0.176, 0.2, zs + 0.006, zs + 0.032, 'zinc', 0.004), S.cyl(0.0055, 0.022, 'zinc', { axis: 'x', seg: 6, pos: [xs + 0.02, 0.188, zs + 0.02] }), S.at(boulon(0.0127, 0.03), [xs, 0.111, zs])], [0.05, 0.7, 0.3]);
  p('45', [tole('y', arrondi([[xs - 0.02, zs - 0.055], [xs + 0.02, zs - 0.055], [xs + 0.02, zs + 0.034], [xs - 0.02, zs + 0.034]], 0.006), 0.202, 0.004, U, [[xs, zs + 0.02, 0.0063], [xs, zs - 0.0435, 0.0063]]), boite(xs + 0.018, xs + 0.021, 0.202, 0.224, zs - 0.04, zs + 0.03, U)], [0.05, 0.82, 0.3]);
  p('46', S.group(cylE('y', 0.188, 0.232, 0.006, xs, zs - 0.0435, U, 20), S.cyl(0.0105, 0.004, 'zinc', { seg: 6, pos: [xs, 0.2065, zs - 0.0435] }), S.cyl(0.0105, 0.004, 'zinc', { seg: 6, pos: [xs, 0.1975, zs - 0.0435] }), cylE('y', 0.232, 0.25, 0.0072, xs, zs - 0.0435, 'black', 18)), [0.05, 0.92, 0.25]);
  teinte(avant);
  return { view: { dir: [-0.7, 0.35, 1], section: { axis: 'z' } } };
}
