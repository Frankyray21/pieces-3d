// Pages 5, 6 à 12 : châssis « buggy », réducteur de roue Brevini, roue jumelée, patte de coin.
import { JAUNE_CHASSIS, JAUNE_AILES, teinte, S, THREE, PI, PO, V, JAUNE, NOIR, GOMME, fus, pose, miroir, arrondi, rect, cercle, tole, boite, cylE, tour, bague, disque, rosace, trousC, visCreuse, boulons,
  roulement, axeY, torique, circlip, cannele, pignon, couronneInt, gerotor, poignee, copie } from './outils.js';

// Cotes relevées (RELEVE.md) : pneu 7.00-15 de 740 mm, empattement 1,377 m, face extérieure des pneus à 0,78 m.
export const EMP = 1.377, RP = 0.37, ZR = 0.78, ZC = 0.365;

// ---------------------------------------------------------------- P006 réducteur Brevini
// Axe Y du modèle : 0 = face de bride côté châssis, + vers l'extérieur de la roue.
export function P006(api, { ext = false } = {}) {
  const p = (r, o, dy, dx = 0, dz = 0, opt) => api.part(r, fus(o), [dx, dy, dz], opt);
  const F = 'castIron', U = 'steel', D = 'darkSteel';
  // 1 fusée : bride à 12 trous (gorge du dessin), portée des roulements, manchon à denture intérieure
  const f = [tole('y', cercle(0, 0, 0.152, 72), 0.012, 0.024, F, [...trousC(12, 0.134, 0.0085), [0, 0, 0.075]]),
    tour([[0.075, 0.012], [0.112, 0.024], [0.112, 0.034], [0.1, 0.036], [0.1, 0.046], [0.0705, 0.048], [0.0705, 0.128], [0.0675, 0.13], [0.0675, 0.15], [0.066, 0.152], [0.05, 0.152], [0.05, 0.05], [0.075, 0.045], [0.075, 0.012]], U, 'y', [0, 0, 0], 64)];
  p('1', f, 0.5);
  // 3 moyeu : bride percée, corps cylindrique lisse, deux couronnes intérieures
  p('3', [tole('y', cercle(0, 0, 0.158, 72), 0.054, 0.02, F, [...trousC(12, 0.142, 0.008, 0.13), [0, 0, 0.112]]),
    tour([[0.113, 0.04], [0.12, 0.044], [0.122, 0.064], [0.122, 0.222], [0.119, 0.226], [0.106, 0.226], [0.106, 0.214], [0.1, 0.214], [0.1, 0.132], [0.0975, 0.132], [0.0975, 0.056], [0.113, 0.056], [0.113, 0.04]], F, 'y', [0, 0, 0], 64),
    couronneInt(0.1005, 0.0985, 0.15, 0.182, 60, U), couronneInt(0.1005, 0.0985, 0.187, 0.208, 66, U)], 1.35);
  p('6', [tour([[0, 0.212], [0.105, 0.212], [0.105, 0.222], [0.098, 0.227], [0.085, 0.227], [0.08, 0.232], [0.045, 0.234], [0.043, 0.226], [0.03, 0.226], [0.03, 0.222], [0, 0.222]], F),
    pose(S.box(0.02, 0.0025, 0.026, U), [0.07, 0.233, 0.0])], 1.95);
  p('31', circlip(0.1065, 0.006, 0.2285, 0.004, { m: D }), 2.25);
  p('4', [disque(0.032, 0.226, 0.231, U), ...rosace(1, 0, () => bague(0.012, 0.007, 0.231, 0.232, D))], 2.15);
  for (let i = 0; i < 3; i++) { const a = 0.5 + (i * 2 * PI) / 3; api.part('37', S.at(fus(visCreuse(0.006, 0.012)), [Math.cos(a) * 0.025, 0.231, Math.sin(a) * 0.025]), [0, 2.3, 0], { noLabel: i > 0 }); }
  for (const [i, s] of [[0, 1], [1, -1]]) {
    api.part('42', S.at(fus([S.cyl(0.013, 0.007, U, { seg: 6, pos: [0, 0.0035, 0] }), S.cyl(0.0082, 0.012, U, { pos: [0, -0.006, 0] })]), [0, 0.2345, s * 0.064]), [0.1, 2.25, s * 0.04], { noLabel: i > 0 });
    api.part('48', S.at(fus(bague(0.0115, 0.0083, 0, 0.0015, 'castAlu')), [0, 0.233, s * 0.064]), [0.1, 2.17, s * 0.04], { noLabel: i > 0 });
  }
  if (ext) return {}; // vue d'ensemble : seules les pièces visibles
  p('5', [0, 1].map((k) => tole('y', [...cercle(0, 0, 0.1055, 26, k * PI + 0.02, (k + 1) * PI - 0.02), ...cercle(0, 0, 0.097, 26, k * PI + 0.02, (k + 1) * PI - 0.02).reverse()], 0.0925, 0.012, U)), 0.95, 0.26);
  const Rl = () => fus(roulement(0.0975, 0.07, 0, 0.029, { rouleaux: true }));
  api.part('21', S.at(Rl(), [0, 0.1, 0]), [0, 1.08, 0]);
  api.part('21', S.at(Rl(), [0, 0.056, 0]), [0, 0.86, 0], { noLabel: true });
  p('20', [bague(0.112, 0.103, 0.036, 0.045, U), bague(0.111, 0.104, 0.0455, 0.0545, U), torique(0.114, 0.003, 0.04), torique(0.114, 0.003, 0.05)], 0.72);
  p('41', torique(0.101, 0.0025, 0.0475), 0.79);
  p('10', bague(0.08, 0.0708, 0.0485, 0.0555, U), 0.82);
  const fr = cercle(0, 0, 0.086, 72); // écrou à encoches
  p('9', tole('y', fr.map(([x, y], i) => (i % 18 < 3 ? [x * 0.93, y * 0.93] : [x, y])), 0.138, 0.013, D, [[0, 0, 0.0676]]), 1.2);
  const train = (R, y0, y1, n, np, rs, rp, central) => {
    const o = [disque(R * 0.93, y0, y0 + 0.006, D), bague(R * 0.93, rs * 1.2, y1 - 0.005, y1, D)];
    o.push(rosace(np, R - rp, ([x, z]) => [pignon(rp, y0 + 0.007, y1 - 0.006, n, rp * 0.45, U, [x, 0, z]), S.cyl(rp * 0.42, y1 - y0 + 0.004, U, { pos: [x, (y0 + y1) / 2 + 0.002, z], seg: 20 })]));
    if (central) o.push(pignon(rs, y0 + 0.004, y1 + central, 15, rs * 0.4, U));
    else o.push(couronneInt(rs * 1.35, rs, y1 - 0.004, y1 + 0.002, 16, U));
    return o;
  };
  p('A', train(0.0945, 0.186, 0.208, 24, 3, 0.021, 0.0365, 0.004), 1.75);
  p('B', train(0.0945, 0.15, 0.182, 20, 4, 0.03, 0.032, 0.003), 1.5, 0.22);
  p('B1', train(0.09, 0.152, 0.18, 20, 4, 0.03, 0.03, 0), 1.5, -0.22); // variante i = 7-9 : même place que B
  const arbre = (r, y0, y1) => [cylE('y', y0 + 0.03, y1 - 0.03, r * 0.82, 0, 0, U), cannele(r, y0, y0 + 0.03, 16), cannele(r, y1 - 0.03, y1, 16), bague(r * 1.25, r * 0.6, (y0 + y1) / 2 + 0.02, (y0 + y1) / 2 + 0.028, U)];
  p('8', arbre(0.0145, 0.03, 0.222), 1.62, 0.42);
  p('110', arbre(0.0125, 0.05, 0.2), 1.62, 0.56);
  p('108', disque(0.004, 0.19, 0.223, U), 1.75, 0.56);
  p('19', S.spring(0.011, 0.0018, 0.022, 6, D, { pos: [0, 0.02, 0] }), 1.4, 0.42);
  p('12', disque(0.0045, 0.2, 0.226, U), 2.05, 0, 0);
  p('44', torique(0.006, 0.0014, 0.222), 2.1, 0.06);
  p('7', [bague(0.0215, 0.012, 0.208, 0.219, 'brass'), bague(0.0175, 0.012, 0.219, 0.225, 'brass')], 2.07, 0, 0.0);
  p('45', torique(0.0225, 0.0018, 0.217), 2.05, 0, 0.1);
  p('27', circlip(0.016, 0.0035, 0.207, 0.0015, { ext: true }), 1.88, 0.1);
  p('59', torique(0.1045, 0.0016, 0.215), 1.88);
  // Frein à disques et entrée, côté moteur : vers le bas
  p('64', [cannele(0.029, 0.018, 0.046, 18), cylE('y', -0.03, 0.018, 0.03, 0, 0, U), bague(0.034, 0.02, 0.004, 0.012, U), couronneInt(0.0295, 0.0185, -0.045, -0.03, 14, U)], -0.95);
  p('16', tour([[0.03, 0.0], [0.05, 0.0], [0.05, 0.036], [0.054, 0.036], [0.054, 0.042], [0.047, 0.042], [0.047, 0.006], [0.03, 0.006], [0.03, 0]], 'castIron'), -0.62);
  const r103 = () => fus(roulement(0.0475, 0.03, 0, 0.01));
  api.part('103', S.at(r103(), [0, 0.008, 0]), [0, -0.78, 0]);
  api.part('103', S.at(r103(), [0, -0.024, 0]), [0, -1.15, 0], { noLabel: true });
  p('36', disque(0.014, 0.012, 0.019, 'rubber'), -1.06);
  p('109', circlip(0.0475, 0.006, -0.027, 0.003), -1.25);
  p('26', circlip(0.0635, 0.007, -0.033, 0.0035), -1.35);
  p('66', [bague(0.0635, 0.049, -0.046, -0.036, 'castIron'), bague(0.0615, 0.05, -0.036, -0.031, 'castIron')], -1.46);
  p('69', torique(0.0585, 0.0016, -0.041), -1.56);
  p('70', torique(0.05, 0.0016, -0.044), -1.65);
  for (let i = 0; i < 7; i++) p('49', tole('y', cercle(0, 0, 0.074, 48), 0.0135 + i * 0.0032, 0.0014, U, [cercle(0, 0, 0.057, 60).map(([x, y], k) => (k % 3 ? [x, y] : [x * 0.95, y * 0.95]))]), -0.08 - i * 0.03, -0.32, 0, { noLabel: i > 0 });
  for (let i = 0; i < 6; i++) p('50', tole('y', cercle(0, 0, 0.0735, 72).map(([x, y], k) => (k % 3 ? [x, y] : [x * 0.95, y * 0.95])), 0.0151 + i * 0.0032, 0.0014, 'brass', [[0, 0, 0.0585]]), -0.08 - i * 0.03, -0.52, 0, { noLabel: i > 0 });
  p('34', circlip(0.075, 0.007, 0.0375, 0.003), 0.05, -0.42);
  p('15', tour([[0.052, -0.022], [0.074, -0.022], [0.074, -0.008], [0.066, -0.008], [0.066, 0.008], [0.056, 0.008], [0.056, -0.004], [0.052, -0.004], [0.052, -0.022]], U), -0.42, -0.42);
  for (let i = 0; i < 12; i++) { const a = (i * PI) / 6; api.part('17', S.spring(0.0035, 0.0009, 0.016, 6, D, { pos: [Math.cos(a) * 0.062, -0.029, Math.sin(a) * 0.062], perTurn: 12, radial: 5 }), [-0.42, -0.55, 0], { noLabel: i > 0 }); }
  p('23', torique(0.0725, 0.0017, -0.016), -0.62, -0.42); p('25', bague(0.0742, 0.071, -0.013, -0.0115, 'cream'), -0.68, -0.42);
  p('24', torique(0.0645, 0.0017, -0.003), -0.24, -0.42); p('28', bague(0.0665, 0.0635, 0.0, 0.0015, 'cream'), -0.18, -0.42);
  for (const [i, s] of [[0, 1], [1, -1]]) {
    api.part('33', S.at(fus(disque(0.0015, 0, 0.012, U, 'y', [0, 0, 0], 10)), [s * 0.118, 0.021, 0.02]), [s * 0.12, 0.62, 0.1], { noLabel: i > 0 });
    api.part('40', S.at(fus(axeY(disque(0.005, 0, 0.008, 'brass', 'y', [0, 0, 0], 16), 'x')), [s * 0.147, 0.012, 0]).rotateY(s < 0 ? PI : 0), [s * 0.2, 0.42, 0], { noLabel: i > 0 });
  }
  api.part('43', S.at(fus([disque(0.0058, -0.01, 0, 'plastic', 'y', [0, 0, 0], 16), disque(0.0085, 0, 0.003, 'plastic', 'y', [0, 0, 0], 16)]), [0.09, 0.035, 0.09]), [0.15, 0.68, 0.15]);
  return { view: { dir: [1, 0.3, 0.75], section: { axis: 'z' } } };
}

// ---------------------------------------------------------------- P011 roue jumelée (axe Z, extérieur +Z)
const LP = 0.19;
let PNEU = null;
/** Bandage plein 7.00-15 : flancs lisses, entailles d'épaulement en quinconce, d'après les dessins des pages 5 et 11. */
function pneu() {
  if (PNEU) return PNEU;
  const h = LP / 2, n = 22;
  const prof = [[0.196, -h * 0.84], [0.214, -h * 0.9], [0.228, -h * 0.95], [0.25, -h * 0.975], [0.3, -h], [0.334, -h * 0.985], [0.352, -h * 0.92], [0.364, -h * 0.8], [0.3685, -h * 0.72], [0.37, -h * 0.37], [0.37, -h * 0.35]];
  const tout = [...prof, ...prof.slice().reverse().map(([r, z]) => [r, -z])];
  const pas = (2 * PI) / n, cols = [];
  for (let i = 0; i < n; i++) for (const d of [0, 0.5]) { const a = (i + d) * pas; for (const [k, e] of [[-0.105, 0], [-0.095, 1], [0.095, 1], [0.105, 0]]) cols.push([a + k * pas * 2 * 0.6, e ? (d ? 1 : -1) : 0]); }
  cols.push([cols[0][0] + 2 * PI, 0]);
  const P = [];
  const R = (r, z, e) => (e && Math.sign(z) === e && r > 0.335 && Math.abs(z) > h * 0.36 ? Math.min(r, 0.349 - Math.max(0, Math.abs(z) / h - 0.85) * 0.05) : r);
  const pt = ([a, e], [r, z]) => { const q = R(r, z, e); return [Math.cos(a) * q, Math.sin(a) * q, z]; };
  // Rang du bord intérieur de l'entaille : paroi droite vers la bande de roulement centrale.
  const pr = []; tout.forEach((q, i) => { pr.push(q); });
  for (let i = 0; i < cols.length - 1; i++) for (let j = 0; j < pr.length - 1; j++) {
    const A = pt(cols[i], pr[j]), B = pt(cols[i + 1], pr[j]), C = pt(cols[i + 1], pr[j + 1]), D = pt(cols[i], pr[j + 1]);
    P.push(...A, ...B, ...C, ...A, ...C, ...D);
  }
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
  g = S.creaseNormals(g, 0.55);
  const m = new THREE.Mesh(g, GOMME);
  m.userData.usureProfil = { pneu: true, neuve: true };
  // Filets moulés des flancs.
  const f = fus([-1, 1].map((s) => [bague(0.2405, 0.2385, s > 0 ? h * 0.95 : -h * 0.985, s > 0 ? h * 0.985 : -h * 0.95, GOMME, 'z'), bague(0.327, 0.325, s > 0 ? h * 0.98 : -h * 1.005, s > 0 ? h * 1.005 : -h * 0.98, GOMME, 'z')]));
  PNEU = S.group(m, f);
  return PNEU;
}
const VOILE = NOIR;
let JX = null, JI = null;
/** Jante : base à gorge, rebord soudé d'un côté, anneau et jonc de verrouillage de l'autre ; voile en couronne. */
function jante(exterieure) {
  if (exterieure ? JX : JI) return exterieure ? JX : JI;
  const s = exterieure ? 1 : -1, z = (v) => v * s, M = JAUNE;
  const pr = [[0.186, -0.082], [0.198, -0.084], [0.212, -0.083], [0.214, -0.079], [0.205, -0.0745], [0.1945, -0.072], [0.1915, -0.05], [0.188, 0.02], [0.1915, 0.062], [0.1965, 0.066], [0.2, 0.071], [0.213, 0.074], [0.2145, 0.079], [0.209, 0.084], [0.194, 0.084], [0.186, 0.08], [0.1815, 0.05], [0.18, -0.03], [0.1815, -0.06], [0.186, -0.082]];
  const o = [tour(s > 0 ? pr : pr.map(([r, y]) => [r, -y]).reverse(), M, 'z', [0, 0, 0], 72)];
  o.push(bague(0.2, 0.1945, s > 0 ? 0.0765 : -0.0835, s > 0 ? 0.0835 : -0.0765, 'darkSteel', 'z', [0, 0, 0], 64)); // jonc
  // Voile boulonné sur la bride du moyeu, percé de lumières (jante extérieure) : 8 pattes et 8 écrous.
  const zv = z(-0.074), R = [];
  if (exterieure) {
    const c = [], N = 8;
    for (let i = 0; i < N; i++) for (const [k, r] of [[-0.3, 0.126], [0.3, 0.126], [0.36, 0.152], [0.64, 0.152]]) { const a = ((i + k) / N) * 2 * PI; c.push([Math.cos(a) * r, Math.sin(a) * r]); }
    R.push(tole('z', cercle(0, 0, 0.183, 72), zv, 0.012, VOILE, [arrondi(c, 0.006, 3), ...trousC(8, 0.1425, 0.008)]));
    R.push(S.at(S.group(rosace(8, 0.1425, ([x, y]) => S.stud(0.0135, 0.026, 'zinc', { axis: 'z', pos: [x, y, zv + 0.006] })))));
  } else R.push(tole('z', cercle(0, 0, 0.183, 72), zv, 0.012, VOILE, [[0, 0, 0.126], ...trousC(8, 0.1425, 0.008)]));
  R.push(S.weldRing(0.1805, 0.007, VOILE, { axis: 'z', pos: [0, 0, zv + s * 0.007] }));
  R.push(axeY(S.cyl(0.004, 0.034, 'brass', { seg: 10 }), 'x', [0.168, 0.0, z(0.05)])); // valve de gonflage
  const g = fus(o, R);
  if (exterieure) JX = g; else JI = g;
  return g;
}
export function P011(api, { dz = 0.2 } = {}) {
  api.part('12-01', S.at(copie(pneu()), [0, 0, dz / 2]), [0, 0, 0.62]);
  api.part('12-02', S.at(copie(jante(true)), [0, 0, dz / 2]), [0, 0, 0.3]);
  api.part('12-03', S.at(copie(jante(false)), [0, 0, -dz / 2]), [0, 0, -0.1]);
  api.part('12-01', S.at(copie(pneu()), [0, 0, -dz / 2]), [0, 0, -0.45], { noLabel: true });
  return { view: { dir: [0.75, 0.35, 1.1], section: { axis: 'x' } } };
}

// ---------------------------------------------------------------- P012 patte de coin
// Axe Y ; bride carrée à l'origine. Fût 0,56 m au-dessus, tige rentrée au transport.
export function P012(api, { sortie = 0.055 } = {}) {
  const fut = [tour([[0, 0.02], [0.057, 0.02], [0.057, 0.605], [0.054, 0.61], [0, 0.61]], NOIR, 'y', [0, 0, 0], 56),
    tole('y', arrondi([[-0.083, -0.083], [0.083, -0.083], [0.083, 0.083], [-0.083, 0.083]], 0.006), 0.0095, 0.019, NOIR, [...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a * 0.064, b * 0.064, 0.0105]), [0, 0, 0.036]]),
    S.weldRing(0.059, 0.009, NOIR, { pos: [0, 0.021, 0] }),
    bague(0.05, 0.0345, -0.012, 0.0, NOIR),
    cylE('y', -sortie - 0.02, 0.3, 0.034, 0, 0, 'chrome', 40), tour([[0, -sortie - 0.075], [0.024, -sortie - 0.075], [0.0255, -sortie - 0.072], [0.0255, -sortie - 0.02], [0, -sortie - 0.02]], 'steel')];
  for (const y of [0.06, 0.55]) fut.push(axeY([S.cyl(0.017, 0.022, NOIR, { pos: [0, 0.066, 0], seg: 24 }), S.cyl(0.013, 0.008, 'steel', { pos: [0, 0.08, 0], seg: 6 })], 'x', [0, y, 0]));
  api.part('07-01', fus(fut), [0, 0.28, 0]);
  const y0 = -sortie - 0.115; // dessous du patin
  const pied = [tour([[0, y0], [0.092, y0], [0.096, y0 + 0.004], [0.096, y0 + 0.016], [0.092, y0 + 0.02], [0.0385, y0 + 0.024], [0.0385, y0 + 0.088], [0.036, y0 + 0.091], [0.0262, y0 + 0.091], [0.0262, y0 + 0.03], [0, y0 + 0.03]], NOIR, 'y', [0, 0, 0], 56)];
  for (let i = 0; i < 4; i++) pied.push(S.at(tole('z', arrondi([[0.036, y0 + 0.018], [0.09, y0 + 0.018], [0.088, y0 + 0.032], [0.056, y0 + 0.05], [0.046, y0 + 0.078], [0.036, y0 + 0.08]], 0.006, 3), 0, 0.011, NOIR), [0, 0, 0], [0, (i * PI) / 2 + PI / 4, 0]));
  for (let i = 0; i < 4; i++) pied.push(S.box(0.014, 0.012, 0.014, NOIR, { pos: [Math.cos(i * PI / 2 + 0.4) * 0.075, y0 - 0.005, Math.sin(i * PI / 2 + 0.4) * 0.075] }));
  pied.push(axeY([S.cyl(0.0085, 0.081, 'steel', { seg: 16 })], 'x', [0, y0 + 0.062, 0]));
  api.part('07-02', fus(pied), [0, -0.28, 0]);
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b], i) => {
    const q = [a * 0.064, 0, b * 0.064], o = { noLabel: i > 0 };
    api.part('07-03', S.at(S.bolt(0.75 * PO, 2.25 * PO, 'zinc'), [q[0], 0.019, q[2]]), [0, 0.12, 0], o);
    api.part('07-04', S.washer(0.0186, 0.0105, 0.0034, 'zinc', { pos: [q[0], -0.0125 - 0.0017, q[2]] }), [0, -0.06, 0], o);
    api.part('07-05', S.nut(1.125 * PO, 0.0163, 'zinc', { pos: [q[0], -0.0245, q[2]] }), [0, -0.12, 0], o);
  });
  return { view: { dir: [0.9, 0.45, 1] } };
}

// ---------------------------------------------------------------- P005 buggy (repère de la machine : +X vers la tête)
export const Yh = 0.835; // dessus des longerons
export function P005(api) {
  teinte(JAUNE_CHASSIS);
  const { part, sub } = api;
  const T = 0.016, X0 = -0.62, X1 = 1.93;
  // Longerons découpés : passages des moteurs de roue, bas relevé aux bouts, oreilles rondes à l'avant (couverture).
  const long = arrondi([[X0, 0.33, 0.03], [X0 + 0.1, 0.235, 0.03], [X1 - 0.12, 0.235, 0.03], [X1, 0.36, 0.03], [X1, Yh, 0.012], [X0, Yh, 0.012]]);
  const trous = [];
  for (const x of [0, EMP]) { trous.push([x, RP, 0.074]); for (const q of trousC(12, 0.134, 0.0085, 0, x, RP)) trous.push(q); }
  const lg = [tole('z', long, ZC - T / 2, T, JAUNE, trous)];
  // Oreilles d'arrimage à deux trous, au bout avant.
  lg.push(tole('z', arrondi([[1.88, 0.42], [2.0, 0.42, 0.06], [2.085, 0.5, 0.08], [2.02, 0.6, 0.04], [2.085, 0.7, 0.08], [2.0, 0.79, 0.06], [1.88, 0.79]], 0.02, 6), ZC - T * 1.5, T, JAUNE, [[2.02, 0.515, 0.021], [2.02, 0.69, 0.021]]));
  lg.push(boite(X0 + 0.02, X1 - 0.02, Yh - 0.012, Yh, ZC - 0.07, ZC - 0.01)); // semelle du dessus
  const ch = [lg, miroir(S.group(...lg.map(copie)))];
  // Traverse arrière percée (page 5) : passage des pompes du compartiment, boulons des supports PA055-G / PA069.
  ch.push(tole('x', rect(-ZC, 0.33, ZC, Yh), X0 + 0.006, 0.012, JAUNE, [arrondi([[-0.29, 0.52], [-0.04, 0.52], [-0.04, 0.76], [-0.25, 0.76], [-0.29, 0.72]], 0.02, 4), arrondi([[0.02, 0.45], [0.28, 0.45], [0.28, 0.78], [0.02, 0.78]], 0.025, 4)]));
  // Traverse avant : trappe d'accès (13), petite lumière, perçages.
  ch.push(tole('x', rect(-ZC, 0.34, ZC, 0.72, 0.004), X1 - 0.02, 0.012, JAUNE, [rect(-0.21, 0.42, 0.12, 0.64, 0.02), rect(0.17, 0.55, 0.27, 0.63, 0.006)]));
  ch.push(pose(boulons([[0, 0.38, -0.3], [0, 0.38, 0.3], [0, 0.5, 0.3], [0, 0.5, -0.3], [0, 0.45, 0.22], [0, 0.38, 0.22]], 0.012, 'x'), [X1 - 0.014, 0, 0]));
  // Plateau de la table (avant) percé, fosse arrière avec trappes rondes.
  const XT = EMP + 0.02;
  ch.push(tole('y', rect(0.86, -ZC + T, X1 - 0.03, ZC - T), 0.73, 0.014, JAUNE, [[XT, 0, 0.2], ...trousC(24, 0.235, 0.008, 0, XT, 0), [XT + 0.29, 0.2, 0.075]]));
  ch.push(tole('y', rect(X0 + 0.02, -ZC + T, 0.86, ZC - T), 0.4, 0.012, JAUNE, [[0.55, -0.16, 0.1], [0.3, 0.2, 0.035], [0.62, 0.2, 0.05]]), bague(0.112, 0.1, 0.405, 0.414, 'steel', 'y', [0.55, 0, -0.16]), boite(0.854, 0.866, 0.4, 0.73, -ZC + T, ZC - T));
  ch.push(S.weld([[0.862, 0.737, -ZC + T], [0.862, 0.737, ZC - T]], 0.008, JAUNE), S.weld([[0.86, 0.737, ZC - T], [X1 - 0.03, 0.737, ZC - T]], 0.008, JAUNE));
  // Coffre latéral +Z (rangement, sous le couvercle 3) : côtés échancrés autour des pneus.
  const boiteLat = (s) => {
    const x0 = 0.3, x1 = 1.075, y0 = 0.25, y1 = 0.822;
    const flanc = arrondi([[x0 + 0.13, y0, 0.02], [x1 - 0.13, y0, 0.02], [x1 - 0.12, 0.5, 0.05], [x1, 0.63, 0.03], [x1, y1], [x0, y1], [x0, 0.63, 0.03], [x0 + 0.12, 0.5, 0.05]]);
    const z0 = ZC, z1 = 0.76, o = [tole('z', flanc, z1 - 0.004, 0.008)];
    const c = [...flanc]; // enveloppe : bande pliée qui suit le contour (sauf le dessus)
    for (let i = 0; i < c.length; i++) { const a = c[i], b = c[(i + 1) % c.length]; if (Math.abs(a[1] - y1) < 1e-6 && Math.abs(b[1] - y1) < 1e-6) continue; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-5) continue; o.push(S.at(S.box(l + 0.002, 0.006, z1 - z0 - 0.004, JAUNE), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (z0 + z1) / 2 - 0.002], [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])])); }
    return s > 0 ? o : [miroir(S.group(...o))];
  };
  ch.push(boiteLat(1));
  part('1', fus(ch), [0, 0, 0]);
  const res = [boiteLat(-1), boite(0.29, 1.085, 0.822, 0.832, -0.77, -ZC), pose(S.group(bague(0.05, 0.03, 0, 0.012, NOIR), disque(0.047, 0.012, 0.034, NOIR), ...rosace(10, 0.047, ([x, z]) => S.box(0.006, 0.02, 0.006, NOIR, { pos: [x, 0.023, z] }))), [0.68, 0.832, -0.57]),
    pose(S.group(...poignee(0.16)), [0.68, 0.62, -0.761], [0, PI, 0]), boulons([[0.31, 0.832, -0.75], [1.065, 0.832, -0.75], [0.31, 0.832, -0.39], [1.065, 0.832, -0.39]], 0.009)];
  part('14', fus(res), [0, 0.25, -0.75]);
  part('3', fus([boite(0.29, 1.085, 0.823, 0.831, ZC + 0.004, 0.77, JAUNE), boite(0.29, 1.085, 0.803, 0.823, 0.764, 0.77, JAUNE), boulons([[0.31, 0.831, 0.75], [1.065, 0.831, 0.75], [0.31, 0.831, 0.39], [1.065, 0.831, 0.39]], 0.009)]), [0, 0.45, 0.35]);
  // 11 : supports de cales de roue, deux étriers en fer plat boutés au coffre (couverture).
  for (const [i, x] of [[0, 0.54], [1, 0.84]]) {
    const L = 0.125, h = 0.07;
    part('11', S.at(fus([S.box(2 * L - 0.02, 0.028, 0.008, NOIR, { pos: [0, 0, h] }), ...[-1, 1].map((s) => [S.box(0.008, 0.028, h, NOIR, { pos: [s * (L - 0.008), 0, h / 2] }), S.box(0.034, 0.036, 0.008, NOIR, { r: 0.002, pos: [s * (L + 0.006), 0.004, 0.004] }), S.bolt(0.009, 0, 'zinc', { axis: 'z', pos: [s * (L + 0.008), 0.004, 0.008] })])]), [x, 0.6, 0.76]), [0, 0, 0.5], { noLabel: i > 0 });
  }
  part('13', fus([tole('x', rect(-0.235, 0.4, 0.145, 0.66, 0.012), X1 - 0.008, 0.008, JAUNE, [arrondi([[-0.085, 0.535], [-0.005, 0.535], [-0.005, 0.56], [-0.085, 0.56]], 0.0124, 5)]), boulons([[X1 - 0.004, 0.42, -0.215], [X1 - 0.004, 0.64, -0.215], [X1 - 0.004, 0.42, 0.125], [X1 - 0.004, 0.64, 0.125]], 0.01, 'x')]), [0.55, 0, 0]);
  // 2 : slew drive HB-018, couronne à deux rangs de vis, carter en goutte, moteur vertical (15).
  const Y2 = 0.739, sl = [];
  sl.push(tole('y', cercle(XT, 0, 0.262, 72), Y2 + 0.032, 0.056, NOIR, [[XT, 0, 0.172]]));
  sl.push(tole('y', arrondi([[XT - 0.02, 0.255], [XT + 0.24, 0.12], [XT + 0.345, 0.17, 0.08], [XT + 0.345, 0.27, 0.08], [XT + 0.24, 0.29, 0.08]], 0.03, 6), Y2 + 0.032, 0.054, NOIR));
  sl.push(pose(S.group(bague(0.258, 0.206, 0.06, 0.096, 'darkSteel', 'y', [0, 0, 0], 80), bague(0.204, 0.17, 0.056, 0.088, 'steel', 'y', [0, 0, 0], 80), S.boltSet(rosace(24, 0.234, ([x, z]) => [x, 0.096, z]), 0.014, 0.005, 'blackOxide', { washer: false }), S.boltSet(rosace(24, 0.187, ([x, z]) => [x, 0.088, z]), 0.012, 0.005, 'zinc', { washer: false })), [XT, Y2, 0]));
  sl.push(pose(S.group(tour([[0, -0.15], [0.055, -0.15], [0.07, -0.14], [0.07, -0.1], [0.064, -0.095], [0.064, -0.07], [0.074, -0.06], [0.074, -0.0], [0.06, 0.006], [0, 0.006]], NOIR), ...rosace(8, 0.062, ([x, z]) => S.cyl(0.005, 0.01, 'zinc', { seg: 6, pos: [x, -0.153, z] }))), [XT + 0.27, Y2, 0.2]));
  part('2', fus(sl), [0, 0.65, 0]);
  part('15', S.at(fus(pose(gerotor(0.15, 0.045, NOIR, 0.03), [0, 0, 0])), [XT + 0.27, Y2 - 0.152, 0.2]), [0.1, 0.32, 0.55]);
  teinte(null); // les pièces suivantes ont leur propre repère
  // Réducteurs, moteurs, roues
  const rot = (s) => [s * PI / 2, 0, 0];
  let k = 0;
  for (const x of [0, EMP]) for (const s of [1, -1]) {
    const o = { noLabel: k++ > 0 };
    part('9', S.at(sub('P006', { ext: true, quality: 0.6 }), [x, RP, s * ZC], rot(s)), [0, 0, s * 0.36], o);
    part('10', S.at(copie(MOT()), [x, RP, s * ZC], rot(s)), [0, 0, s * 0.22], o);
    const a = 0.35 + k * 0.9;
    part('12-A', S.at(S.group(copie(pneu()), copie(jante(true))), [x, RP, s * (ZR - LP / 2)], [s < 0 ? PI : 0, 0, a]), [0, 0, s * 1.15], o);
    part('12-B', S.at(S.group(copie(pneu()), copie(jante(false))), [x, RP, s * (ZR - LP * 1.5 - 0.012)], [s < 0 ? PI : 0, 0, a + 0.4]), [0, 0, s * 0.75], o);
  }
  // Ailes : flasque en arc boulonné au longeron, tôle roulée au-dessus du pneu, plus longue vers le bas d'un côté.
  teinte(JAUNE_AILES);
  const aile = (sens) => {
    const R = 0.425, a0 = sens > 0 ? 0.12 : 0.42, a1 = sens > 0 ? PI - 0.42 : PI - 0.12, n = 30, o = [], z0 = ZC + 0.002, z1 = ZR + 0.012;
    o.push(tole('z', [...cercle(0, 0, R, n, a0 + 0.12, a1 - 0.12), ...cercle(0, 0, R - 0.052, n, a0 + 0.25, a1 - 0.25).reverse()], z0 + 0.003, 0.006));
    const ext = cercle(0, 0, R, n, a0, a1), int = cercle(0, 0, R - 0.005, n, a0, a1).reverse();
    o.push(tole('z', [...ext, ...int], (z0 + z1) / 2, z1 - z0));
    o.push(boulons([0.75, 1.25, 1.75, 2.35].map((a) => [Math.cos(a) * (R - 0.026), Math.sin(a) * (R - 0.026), z0 + 0.006]), 0.011, 'z', 'zinc', 0.01));
    return fus(o);
  };
  const A5 = aile(1), A6 = aile(-1), A5m = miroir(copie(A6)), A6m = miroir(copie(A5));
  teinte(null);
  part('5', S.at(A5, [EMP, RP, 0]), [0, 0.12, 1.5]); part('6', S.at(A6, [0, RP, 0]), [0, 0.12, 1.5]);
  part('5', S.at(A5m, [0, RP, 0]), [0, 0.12, -1.5], { noLabel: true }); part('6', S.at(A6m, [EMP, RP, 0]), [0, 0.12, -1.5], { noLabel: true });
  // Supports de pattes : platine boulonnée au longeron, deux goussets percés, plancher en équerre.
  const ZJ = 0.665, XJ = [-0.5, 1.815];
  const support = (av) => {
    const w = 0.092, o = [tole('z', rect(-w - 0.012, 0.3, w + 0.012, 0.79, 0.008), ZC + 0.007, 0.014)];
    const g = arrondi([[ZC + 0.01, 0.31], [ZJ - 0.02, 0.295, 0.02], [ZJ + 0.085, 0.295, 0.03], [ZJ + 0.085, 0.4, 0.045], [ZC + 0.08, 0.78], [ZC + 0.01, 0.78]], 0.008);
    for (const s of [-1, 1]) o.push(tole('x', g, s * w, 0.014, JAUNE, [[ZJ + 0.045, 0.365, 0.021]]), S.weld([[s * (w - 0.01), 0.32, ZC + 0.016], [s * (w - 0.01), 0.76, ZC + 0.016]], 0.008, JAUNE));
    o.push(tole('y', rect(-w, ZC + 0.014, w, ZJ + 0.075), 0.302, 0.014, JAUNE, [[0, ZJ, 0.062]]));
    o.push(boulons([[-w - 0.0, 0.7, ZC + 0.014], [w - 0.03, 0.7, ZC + 0.014], [-w + 0.03, 0.52, ZC + 0.014], [w - 0.03, 0.52, ZC + 0.014], [-w + 0.03, 0.7, ZC + 0.014]], 0.016, 'z'));
    return fus(o);
  };
  const SA = support(true), SB = miroir(copie(SA));
  k = 0;
  for (const [ref, x] of [['4', XJ[0]], ['8', XJ[1]]]) for (const s of [1, -1]) {
    part(ref, S.at(copie(s > 0 ? SA : SB), [x, 0, 0]), [x < 0 ? -0.35 : 0.35, 0.05, s * 0.45], { noLabel: s < 0 });
    part('7', S.at(sub('P012', { quality: 0.8 }), [x, 0.309, s * ZJ]), [x < 0 ? -0.4 : 0.4, 0.3, s * 0.85], { noLabel: k++ > 0 });
  }
  teinte(null);
  return { view: { dir: [-0.62, 0.62, 1] } };
}
let MO = null;
const MOT = () => (MO ||= gerotor(0.235, 0.057, NOIR, 0.02));
