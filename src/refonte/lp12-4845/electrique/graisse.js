// P161 à P173 : graissage automatique du porteur (manuel p. 136 à 149) : pompe 24 V 8 L, répartiteur huit points.
import { enrouler, dosPapier } from '../commun.js';
import { S, G, T, V, fondre, tz, ty, tx, bloc, rr, conge, circ, PI, E, tuyau, tourne, poser, modele, sous, prise, brancher, raccordMale, coudeMale, passe, imprime, tubeE, matE, THREE, alleger, manchonFil } from './rep.js';
import { relier } from '../roulage/acheminement.js';

/** Cadran découpé en rond dans son image. */
const rond = (m) => { m.traverse((o) => { if (o.isMesh) o.geometry = new THREE.CircleGeometry(0.0262, 32); }); return m; };
const AX = 0.147;   // axe du réservoir, distance à la plaque de fixation
const noirP = () => matE('carterPompe', { color: 0x222427, roughness: 0.5 });
const clair = () => matE('reservoirClair', { color: 0xcfd3cc, roughness: 0.22, transparent: true, opacity: 0.42, depthWrite: false });
const graisseM = () => matE('graisseEP', { color: 0x7a4a1a, roughness: 0.4 });

export function P169(api, { leger = false } = {}) {
  const { part } = api, N = noirP(), ax = (o) => T(G(o), [0, 0, AX]), P = (ref, o, e, x) => part(ref, G(o), e, x);
  // 16 carter moulé : corps rond à pans, plaque de fixation à quatre trous, cinq bossages
  const c = [tourne([[0.104, -0.076], [0.106, -0.06], [0.108, 0.06], [0.1155, 0.066], [0.1155, 0.092], [0.108, 0.092], [0.105, 0.07], [0.1, 0.06], [0.098, -0.074]], N, 'y', [0, 0, AX], 48)];
  c.push(tz(conge([[-0.112, -0.076], [0.112, -0.076], [0.112, 0.09], [-0.112, 0.09]], 0.008), 0.009, N, { z: 0.0045, trous: [[-0.095, -0.055], [0.095, -0.055], [-0.095, 0.07], [0.095, 0.07]].map(([a, b]) => circ(0.0045, a, b, 14)) }));
  for (const s of [-1, 1]) c.push(bloc(s * 0.1 - 0.004, s * 0.1 + 0.004, -0.075, 0.088, 0.008, AX, N), bloc(Math.min(s * 0.05, s * 0.098), Math.max(s * 0.05, s * 0.098), -0.074, 0.02, AX + 0.045, AX + 0.088, N, 0.004));
  c.push(bloc(-0.04, 0.04, -0.074, 0.018, AX + 0.07, AX + 0.106, N, 0.005));
  for (const [x, z, d] of [[-0.03, 0.2445, [0, 0, 1]], [-0.108, 0.157, [-1, 0, 0]], [0.107, AX, [1, 0, 0]]]) c.push(poser(T(S.ring(0.0175, 0.0122, 0.012, N, { axis: 'y', seg: 24 }), [0, 0, 0]), [x, 0.045, z], d));
  P('16', fondre(...c), [0, 0, 0]);
  // 29 couvercle du carter, 23 dix vis, 30 évent
  P('29', fondre(ty(conge([[-0.1, 0.012], [0.1, 0.012], [0.112, 0.1], [0.1, 0.2], [0.05, 0.249], [-0.05, 0.249], [-0.1, 0.2], [-0.112, 0.1]], 0.02, 5), 0.007, N, { y: -0.0795 }), ...[[-0.06, 0.05], [0.06, 0.05], [0, 0.215]].map(([x, z]) => T(S.cyl(0.0095, 0.018, N, { seg: 18 }), [x, -0.091, z]))), [0, -0.16, 0]);
  const vs = [[-0.071, 0.02], [0, 0.02], [0.071, 0.02], [0.098, 0.045], [0.102, 0.096], [0.1, 0.149], [0.092, 0.19], [0.066, 0.224], [0.036, 0.239], [-0.036, 0.239]];
  if (!leger) vs.forEach(([x, z], i) => P('23', T(modele('v23', () => fondre(T(S.cyl(0.0048, 0.005, 'zinc', { seg: 14 }), [0, -0.0855, 0]), T(S.cyl(0.0024, 0.03, 'zinc', { seg: 10 }), [0, -0.068, 0]), T(S.nut(0.004, 0.0008, E.trou), [0, -0.0882, 0]))), [x, 0, z]), [0, -0.24, 0], { noLabel: i > 0 }));
  P('30', tuyau([[0, -0.083, AX], [0, -0.173, AX]], 0.0075, E.noir, { radial: 14 }), [0, -0.3, 0]);
  // 1 réservoir clair et sa graisse, 38 couvercle, 41 bague, 40 joint
  const y1 = 0.116, res = tourne([[0.1175, y1], [0.1175, y1 + 0.02], [0.1125, y1 + 0.024], [0.1125, 0.33], [0.106, 0.345], [0.097, 0.35], [0.097, 0.356], [0.094, 0.356], [0.094, 0.349], [0.1035, 0.342], [0.1098, 0.328], [0.1098, y1]], clair(), 'y', [0, 0, AX], 48); res.renderOrder = 3;
  P('1', G(res, ax(tourne([[0, 0.121], [0.1085, 0.121], [0.1085, 0.262], [0.08, 0.268], [0.02, 0.262], [0, 0.262]], graisseM(), 'y', null, 40)), T(dosPapier(enrouler(imprime('pompe-graisse', 0.05, 0.09, (g, W, H) => { g.fillStyle = '#17181a'; g.textAlign = 'center'; g.font = `800 ${H * 0.13}px Arial`; g.fillText('8 L', W / 2, H * 0.2); g.font = `700 ${H * 0.075}px Arial`; ['24 V', 'GREASE', 'PUMP'].forEach((t, i) => g.fillText(t, W / 2, H * (0.4 + i * 0.12))); g.strokeRect(3, 3, W - 6, H - 6); for (let i = 0; i < 6; i++) g.fillRect(W * 0.82, H * (0.12 + i * 0.13), W * 0.12, 2); }), 0.1138)), [0.0, 0.215, AX + 0.1138])), [0, 0.34, 0]);
  P('38', ax(fondre(tourne([[0, 0.36], [0.0975, 0.36], [0.0975, 0.3405], [0.1005, 0.3405], [0.108, 0.342], [0.108, 0.352], [0.1005, 0.354], [0.1005, 0.384], [0.096, 0.389], [0.078, 0.39], [0.074, 0.385], [0.03, 0.385], [0.027, 0.39], [0, 0.39]], N, 'y', null, 44), ...Array.from({ length: 12 }, (_, i) => T(S.box(0.005, 0.03, 0.009, N, { r: 0.0015 }), [0.1015 * Math.cos(i * 0.5236), 0.369, 0.1015 * Math.sin(i * 0.5236)], [0, -i * 0.5236, 0])))), [0, 0.62, 0]);
  P('41', ax(fondre(tourne([[0.1185, 0.074], [0.1215, 0.078], [0.1215, 0.112], [0.119, 0.116], [0.1125, 0.116], [0.1125, 0.098], [0.1165, 0.094], [0.1165, 0.074]], N, 'y', null, 48), ...(leger ? [] : [0.083, 0.09, 0.097, 0.104].map((y) => S.ring(0.1223, 0.12, 0.0025, N, { axis: 'y', seg: 40, pos: [0, y, 0] }))))), [0, 0.24, 0]);
  // Extérieurs : bouchons, graisseur, capot de minuterie, cordon, élément de pompe, soupape
  const bouchon = fondre(T(S.nut(0.022, 0.009, 'zinc'), [0, 0.0055, 0]), T(S.cyl(0.0118, 0.018, 'zinc', { seg: 18 }), [0, -0.006, 0]), S.ring(0.0142, 0.011, 0.002, 'copper', { axis: 'y', seg: 20 }));
  P('17', poser(bouchon.clone(), [-0.03, 0.045, 0.2525], [0, 0, 1]), [0, 0, 0.2]); P('17', poser(bouchon.clone(), [-0.116, 0.045, 0.157], [-1, 0, 0]), [-0.2, 0, 0], { noLabel: true });
  P('24', T(fondre(T(S.nut(0.0095, 0.0055, 'zinc', { axis: 'z' }), [0, 0, 0.003]), S.lathe([[0.0032, 0.005], [0.0032, 0.008], [0.0022, 0.0095], [0.0032, 0.0115], [0.0022, 0.0145], [0, 0.0148]], 'zinc', { axis: 'z', seg: 14 })), [0.03, 0.045, 0.2525]), [0, 0, 0.25]);
  P('21', T(fondre(tourne([[0.0225, 0], [0.0225, 0.004], [0.02, 0.007], [0, 0.007]], N, 'z', null, 28), bloc(-0.0135, 0.0135, -0.0028, 0.0028, 0.0065, 0.0095, N), bloc(-0.0028, 0.0028, -0.0135, 0.0135, 0.0065, 0.0095, N), T(S.cyl(0.019, 0.016, N, { axis: 'z', seg: 24 }), [0, 0, -0.006])), [0, -0.025, 0.2535]), [0, 0, 0.32]);
  P('18', fondre(T(tourne([[0.0125, 0], [0.0145, 0.002], [0.0145, 0.018], [0.0125, 0.02]], E.noir, 'x', null, 24), [-0.137, -0.018, 0.117]), ...Array.from({ length: 10 }, (_, i) => T(S.box(0.014, 0.0016, 0.004, E.noir), [-0.127, -0.018 + 0.0148 * Math.cos(i * 0.628), 0.117 + 0.0148 * Math.sin(i * 0.628)], [i * 0.628, 0, 0])), bloc(-0.1535, -0.1355, -0.05, -0.005, 0.106, 0.128, E.noir, 0.004), tourne([[0.0095, -0.066], [0.0095, -0.05]], E.noir, 'y', [-0.144, 0, 0.117], 18), T(S.nut(0.017, 0.01, E.noir), [-0.144, -0.062, 0.117]), tuyau([[-0.144, -0.064, 0.117], [-0.144, -0.15, 0.117]], 0.0036, E.cableN, { radial: 10 })), [-0.25, 0, 0]);
  P('32', fondre(T(S.nut(0.027, 0.016, 'zinc', { axis: 'x' }), [0.122, 0.045, AX]), T(S.cyl(0.0112, 0.03, 'zinc', { axis: 'x', seg: 18 }), [0.1, 0.045, AX]), T(S.cyl(0.0058, 0.066, 'steel', { axis: 'x', seg: 14 }), [0.058, 0.045, AX]), ...(leger ? [] : [T(S.spring(0.0085, 0.001, 0.034, 6, 'steel', { axis: 'x' }), [0.052, 0.045, AX])])), [0.24, 0, 0]);
  P('22', fondre(T(S.nut(0.0143, 0.007, 'zinc', { axis: 'x' }), [0.1345, 0.045, AX]), T(S.cyl(0.0055, 0.016, 'zinc', { axis: 'x', seg: 14 }), [0.142, 0.045, AX])), [0.36, 0, 0]);
  P('34', fondre(bloc(0.146, 0.168, 0.034, 0.056, AX - 0.011, AX + 0.011, 'zinc', 0.002), T(S.cyl(0.0085, 0.03, 'zinc', { axis: 'x', seg: 16 }), [0.176, 0.045, AX]), T(S.nut(0.022, 0.016, 'zinc'), [0.19, 0.062, AX]), tourne([[0.0085, 0.066], [0.0098, 0.07], [0.0098, 0.09], [0.0075, 0.097], [0, 0.097]], E.noir, 'y', [0.19, 0, AX], 20), T(S.cyl(0.0042, 0.03, 'zinc', { axis: 'x', seg: 12 }), [0.21, 0.082, AX], [0, 0, 0.2]), T(S.nut(0.02, 0.02, 'zinc'), [0.19, 0.033, AX])), [0.46, 0, 0]);
  P('36', T(tourne([[0.0078, 0], [0.0078, 0.006], [0.006, 0.0085], [0, 0.009]], E.rougeP, 'z', null, 18), [0.19, 0.035, AX + 0.01]), [0.46, 0, 0.12]);
  P('37', fondre(T(S.nut(0.0205, 0.014, 'zinc'), [0.19, 0.0145, AX]), tourne([[0.0072, -0.004], [0.0078, -0.001], [0.0078, 0.009]], 'zinc', 'y', [0.19, 0, AX], 16)), [0.46, -0.1, 0]);
  if (leger) return { view: { dir: [0.5, 0.4, 1] } };
  // ---- intérieur, dans l'ordre de l'éclaté (axe vertical)
  P('28', G(ax(fondre(tourne([[0, -0.078], [0.045, -0.078], [0.049, -0.07], [0.049, -0.034], [0.044, -0.026], [0.018, -0.024], [0.016, -0.014], [0.0065, -0.014], [0.0065, 0.17], [0.005, 0.177], [0, 0.177]], 'castAlu', 'y', null, 30), ...[0, 2.09, 4.19].map((a) => T(S.cyl(0.0068, 0.05, 'castAlu', { seg: 14 }), [0.061 * Math.sin(a), -0.047, 0.065 * Math.cos(a)])))), fondre(T(S.cyl(0.0285, 0.086, 'zinc', { axis: 'z', seg: 28 }), [0.024, -0.05, 0.055]), T(S.cyl(0.0265, 0.006, E.noir, { axis: 'z', seg: 28 }), [0.024, -0.05, 0.0095]))), [0, -0.52, 0]);
  P('35', T(fondre(bloc(-0.006, 0.006, -0.005, 0.005, -0.007, 0.007, E.blanc, 0.001), T(S.cyl(0.0018, 0.03, E.cableR, { axis: 'z', seg: 7 }), [-0.0025, 0, -0.02]), T(S.cyl(0.0018, 0.03, E.cableN, { axis: 'z', seg: 7 }), [0.0025, 0, -0.02])), [-0.041, -0.058, 0.211]), [-0.12, -0.5, 0.06]);
  P('26', T(tz(circ(0.0066, 0, 0, 20).filter(([, y]) => y <= 0.0001), 0.003, 'steel'), [0.0058, 0.005, AX], [0, PI / 2, 0]), [0.1, -0.42, 0]);
  P('27', ax(S.ring(0.014, 0.0068, 0.004, 'rubber', { axis: 'y', seg: 26, pos: [0, -0.02, 0] })), [0, -0.38, 0]);
  const pile = [['5', 0.034, 0.016, 0.0068, 0.0035, 'steel', 0.02], ['10', 0.0605, 0.0155, 0.0135, 0.0011, 'steel', 0.065], ['11', 0.069, 0.016, 0.0125, 0.0075, 'steel', 0.085], ['10', 0.0775, 0.0155, 0.0135, 0.0011, 'steel', 0.105], ['9', 0.081, 0.014, 0.007, 0.0015, 'zinc', 0.12], ['6', 0.108, 0.019, 0.0068, 0.008, 'steel', 0.17], ['5', 0.117, 0.016, 0.0068, 0.0035, 'steel', 0.185], ['4', 0.122, 0.012, 0.0068, 0.0015, 'zinc', 0.2]];
  const deja = {}; for (const [ref, y, R, r, h, m, e] of pile) { P(ref, ax(ref === '6' ? T(S.bearing(R, r, h, m, { axis: 'y' }), [0, y, 0]) : S.ring(R, r, h, m, { axis: 'y', seg: 28, pos: [0, y, 0] })), [0, e, 0], { noLabel: !!deja[ref] }); deja[ref] = 1; }
  P('12', ax(fondre(T(S.ring(0.0195, 0.0068, 0.017, 'steel', { axis: 'y', seg: 32 }), [0.004, 0.047, 0]))), [0, 0.045, 0]);
  for (const y of [0.0865, 0.1]) P('7', ax(S.torus(0.0965, 0.0022, 'rubber', { axis: 'y', pos: [0, y, 0] })), [0, y > 0.09 ? 0.16 : 0.13, 0], { noLabel: y > 0.09 });
  P('8', ax(fondre(ty(circ(0.0962, 0, 0, 48), 0.0055, 'castAlu', { y: 0.09, trous: [circ(0.0195, 0, 0, 24), ...Array.from({ length: 12 }, (_, i) => circ(0.0095, 0.066 * Math.cos(i * 0.5236), 0.066 * Math.sin(i * 0.5236), 12)), ...Array.from({ length: 8 }, (_, i) => circ(0.0065, 0.038 * Math.cos(i * 0.7854), 0.038 * Math.sin(i * 0.7854), 10))] }), S.ring(0.0962, 0.0905, 0.011, 'castAlu', { axis: 'y', seg: 44, pos: [0, 0.0935, 0] }), S.ring(0.0245, 0.0195, 0.011, 'castAlu', { axis: 'y', seg: 28, pos: [0, 0.0935, 0] }))), [0, 0.145, 0]);
  [[0, 0.07], [-0.0605, -0.035], [0.0605, -0.035]].forEach(([x, z], i) => { P('13', T(fondre(T(S.cyl(0.0048, 0.005, 'zinc', { seg: 16 }), [0, 0.1023, 0]), T(S.nut(0.004, 0.0008, E.trou), [0, 0.105, 0]), T(S.cyl(0.0025, 0.032, 'zinc', { seg: 12 }), [0, 0.085, 0])), [x, 0, AX + z]), [0, 0.29, 0], { noLabel: i > 0 }); P('14', S.ring(0.0055, 0.0027, 0.0012, 'zinc', { axis: 'y', seg: 18, pos: [x, 0.0991, AX + z] }), [0, 0.265, 0], { noLabel: i > 0 }); P('15', S.torus(0.0036, 0.0009, 'rubber', { axis: 'y', pos: [x, 0.0978, AX + z] }), [0, 0.25, 0], { noLabel: i > 0 }); });
  P('40', ax(S.torus(0.115, 0.0022, 'rubber', { axis: 'y', pos: [0, 0.1175, 0] })), [0, 0.285, 0]);
  P('2', T(bloc(-0.006, 0.006, -0.055, 0.055, -0.002, 0.002, E.blanc, 0.0008), [-0.07, 0.24, AX + 0.0925], [0, -0.65, 0]), [-0.2, 0.34, 0.1]);
  P('3', ax(fondre(S.ring(0.012, 0.0068, 0.012, 'steel', { axis: 'y', seg: 22, pos: [0, 0.131, 0] }), T(tz(conge([[0.006, 0.124], [0.1, 0.13], [0.106, 0.14], [0.106, 0.3], [0.098, 0.3], [0.098, 0.146], [0.006, 0.138]], 0.006, 4), 0.0035, 'steel'), null, [0, 0.12, 0]), T(S.box(0.03, 0.012, 0.0025, 'steel'), [-0.02, 0.131, 0], [0.6, 0, 0]))), [0, 0.31, 0]);
  P('39', fondre(tx([[AX + 0.0, 0.347], [AX + 0.024, 0.347], [AX + 0.024, 0.25], [AX + 0.012, 0.24], [AX + 0.012, 0.155], [AX + 0.002, 0.165]], 0.003, 'steel', { x: -0.03 }), T(S.ring(0.0925, 0.086, 0.003, 'steel', { axis: 'y', seg: 40 }), [0, 0.347, AX])), [0, 0.5, 0]);
  P('42', T(S.torus(0.0195, 0.0014, 'rubber', { axis: 'z' }), [0, -0.025, 0.2475]), [0, 0, 0.26]);
  const pcb = [bloc(-0.038, 0.038, -0.054, 0.01, 0.2345, 0.2361, matE('circuitVert', { color: 0x1d6b3a, roughness: 0.4 }))]; for (const [x, y, w, h, d, m] of [[-0.022, -0.012, 0.014, 0.014, 0.008, 'noir'], [0.0, -0.012, 0.018, 0.014, 0.005, 'noir'], [0.024, -0.01, 0.009, 0.016, 0.01, 'bleu'], [-0.018, -0.04, 0.026, 0.009, 0.008, 'blanc'], [0.018, -0.038, 0.016, 0.012, 0.006, 'noir']]) pcb.push(T(S.box(w, h, d, E[m], { r: 0.001 }), [x, y, 0.2361 + d / 2])); for (const x of [-0.008, 0.008]) pcb.push(T(S.cyl(0.0052, 0.004, E.blanc, { axis: 'z', seg: 16 }), [x, -0.026, 0.2385]), T(S.box(0.007, 0.0012, 0.001, E.noir), [x, -0.026, 0.241], [0, 0, 0.7])); pcb.push(...Array.from({ length: 6 }, (_, i) => T(S.cyl(0.0015, 0.004, 'brass', { axis: 'z', seg: 8 }), [-0.03 + i * 0.012, 0.004, 0.238])));
  P('25', fondre(...pcb), [0, -0.05, 0.2]);
  P('33', T(S.ring(0.0145, 0.0112, 0.002, 'copper', { axis: 'x', seg: 26 }), [0.114, 0.045, AX]), [0.17, 0, 0]);
  // 46 : trousse de joints de l'élément de pompe (bague et joint torique de rechange, posés à l'élément)
  P('46', G(S.ring(0.0142, 0.0112, 0.002, 'copper', { axis: 'x', seg: 24, pos: [0.1165, 0.045, AX] }), S.torus(0.0128, 0.001, 'rubber', { axis: 'x', pos: [0.119, 0.045, AX] })), [0.2, 0, 0]);
  P('31', fondre(T(S.cyl(0.0042, 0.006, 'steel', { axis: 'x', seg: 14 }), [0.121, 0.045, AX]), T(S.spring(0.0036, 0.0006, 0.01, 4, 'steel', { axis: 'x' }), [0.128, 0.045, AX])), [0.31, 0, 0]);
  return { view: { dir: [0.5, 0.4, 1] } };
}

export function P167(api, { sansPompe = false, leger = false } = {}) {
  const { part } = api;
  if (!sansPompe) part('1', sous(api, 'P169', [0, 0, 0], null, { leger: true }), [0, 0, 0]);
  part('2', fondre(tz(conge([[0.066, 0.068], [0.13, 0.068], [0.13, 0.096], [0.1, 0.17], [0.066, 0.17]], 0.006), 0.006, 'zinc', { z: 0.016, trous: [circ(0.0085, 0.092, 0.12, 18)] }), bloc(0.066, 0.13, 0.068, 0.074, 0.014, 0.055, 'zinc'), ...[0.078, 0.118].map((x) => T(S.nut(0.0111, 0.005, 'zinc'), [x, 0.0765, 0.04]))), [0.12, 0, -0.05]);
  part('3', fondre(T(S.cyl(0.0082, 0.05, 'zinc', { axis: 'z', seg: 18 }), [0.092, 0.12, 0.035]), T(S.nut(0.022, 0.005, 'zinc', { axis: 'z' }), [0.092, 0.12, 0.0222]), T(S.nut(0.022, 0.005, 'zinc', { axis: 'z' }), [0.092, 0.12, 0.01]), T(S.cyl(0.0085, 0.006, E.orange, { axis: 'z', seg: 18 }), [0.092, 0.12, 0.0615]), bloc(0.0845, 0.0995, 0.111, 0.129, 0.0015, 0.0085, E.noir, 0.002), tubeE([[0.092, 0.126, 0.0045], [0.092, 0.15, 0.0045], [0.092, 0.172, 0.0045]], 0.0028, E.cableN, { radial: 8 }), manchonFil([0.092, 0.172, 0.0045], [0, 1, 0], 0.0028),
    bloc(0.084, 0.1, 0.17, 0.192, -0.003, 0.019, E.noir, 0.003), bloc(0.087, 0.097, 0.19, 0.2, 0.001, 0.013, E.noir, 0.002)   /* coude moulé et connecteur posé sur le bord de l'équerre */), [0.2, 0.06, 0]);
  part('4', fondre(bloc(0.147, 0.167, 0.035, 0.055, AX - 0.01, AX + 0.013, 'zinc', 0.002), T(S.nut(0.0175, 0.012, 'zinc', { axis: 'z' }), [0.157, 0.045, AX + 0.018])), [0.1, 0, 0.1]);
  part('5', T(G(fondre(tourne([[0, -0.03], [0.0068, -0.03], [0.0068, -0.012], [0.026, -0.008], [0.0315, -0.004], [0.0315, 0.014], [0.029, 0.017], [0.0265, 0.017], [0.0265, 0.011], [0, 0.011]], E.noir, 'z', null, 36), T(tz([[-0.0012, -0.007], [0.0012, -0.007], [0.0004, 0.02], [-0.0004, 0.02]], 0.0008, E.rougeP), [0, 0, 0.0128], [0, 0, 0.75]), T(S.cyl(0.0026, 0.003, E.noir, { axis: 'z', seg: 12 }), [0, 0, 0.013])), T(rond(imprime('mano5000', 0.053, 0.053, (g, W, H) => {
    g.translate(W / 2, H / 2); g.strokeStyle = g.fillStyle = '#17181a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = W * 0.012; g.beginPath(); g.arc(0, 0, W * 0.4, PI * 0.75, PI * 2.25); g.stroke();
    for (let i = 0; i <= 50; i++) { const a = PI * (0.75 + 1.5 * i / 50), q = i % 10 ? 0.37 : 0.33; g.lineWidth = W * (i % 10 ? 0.005 : 0.012); g.beginPath(); g.moveTo(W * 0.4 * Math.cos(a), W * 0.4 * Math.sin(a)); g.lineTo(W * q * Math.cos(a), W * q * Math.sin(a)); g.stroke(); }
    g.font = `700 ${W * 0.075}px Arial`; for (let i = 0; i <= 5; i++) { const a = PI * (0.75 + 1.5 * i / 5); g.fillText(String(i * 1000), W * 0.26 * Math.cos(a), W * 0.26 * Math.sin(a)); } g.fillText('PSI', 0, W * 0.3);
  })), [0, 0, 0.0115])), [0.157, 0.045, 0.188]), [0.05, 0, 0.3]);
  part('6', fondre(T(S.nut(0.019, 0.012, 'zinc'), [0.19, -0.013, AX]), tourne([[0.0062, -0.031], [0.0078, -0.027], [0.0078, -0.004]], 'zinc', 'y', [0.19, 0, AX], 16)), [0.1, -0.08, 0]);
  part('7', fondre(T(S.nut(0.0225, 0.016, 'zinc'), [0.19, -0.037, AX]), tourne([[0.0102, -0.078], [0.0102, -0.045]], 'zinc', 'y', [0.19, 0, AX], 20), T(S.nut(0.0225, 0.016, 'zinc'), [0.19, -0.086, AX]), tourne([[0, -0.102], [0.0062, -0.102], [0.0072, -0.1], [0.0072, -0.094]], 'zinc', 'y', [0.19, 0, AX], 16)), [0.1, -0.16, 0]);
  return { view: { dir: [0.5, 0.4, 1] } };
}
export function P165(api, { leger = false } = {}) {
  api.part('1', sous(api, 'P167', [0, 0, 0], null, { sansPompe: true }), [0.2, 0, 0.05]);
  api.part('2', sous(api, 'P169', [0, 0, 0], null, { leger }), [0, 0, 0]);
  return { view: { dir: [0.5, 0.4, 1] } };
}

/** Sorties du répartiteur (repère de P173) : rang 1 (entrée) à 4, côté -1 ou +1. */
export const RANGS = [0.0525, 0.0175, -0.0175, -0.0525];
export function P173(api) {
  const { part } = api, Z = 'zinc', trou = (x, y) => circ(0.0036, x, y, 14);
  const txt = (t, w, h, y, z) => T(imprime(`rep-${t}`, w, h, (g, W, H) => { g.fillStyle = '#17181a'; g.textAlign = 'center'; g.textBaseline = 'middle'; const l = t.split('/'); g.font = `700 ${H * (l.length > 1 ? 0.27 : 0.72)}px Arial`; l.forEach((m, i) => g.fillText(m, W / 2, H * (l.length > 1 ? 0.3 + i * 0.42 : 0.52))); }, { fond: '#c3c7c9' }), [0, y, z]);
  part('1', G(fondre(tz(conge([[-0.026, 0.07], [0.026, 0.07], [0.026, 0.107], [-0.026, 0.107]], 0.0025), 0.026, Z, { z: 0.0125, trous: [trou(-0.017, 0.0875), trou(0.017, 0.0875)] }), T(S.nut(0.019, 0.004, Z), [0, 0.1088, 0.0125])), txt('INLET/SECTION', 0.022, 0.012, 0.08, 0.0258)), [0, 0.12, 0]);
  part('2', G(fondre(tz(conge([[-0.026, -0.106], [0.026, -0.106], [0.026, -0.07], [-0.026, -0.07]], 0.0025), 0.026, Z, { z: 0.0125, trous: [trou(-0.017, -0.0875), trou(0.017, -0.0875)] })), txt('END/SECTION', 0.022, 0.012, -0.096, 0.0258)), [0, -0.12, 0]);
  RANGS.forEach((y, i) => {
    const e = (1.5 - i) * 0.04, no = { noLabel: i > 0 };
    part('3', fondre(bloc(-0.028, 0.028, y - 0.0174, y + 0.0174, 0, 0.0248, Z, 0.0015), ...[-1, 1].map((s) => S.ring(0.0088, 0.0052, 0.0016, Z, { axis: 'x', seg: 20, pos: [s * 0.0285, y, 0.0125] })), ...[-1, 1].map((s) => T(S.cyl(0.005, 0.002, E.trou, { axis: 'x', seg: 16 }), [s * 0.028, y, 0.0125]))), [0, e, 0], no);
    const t = i === 0 || i === 3 ? '15T' : '10T';
    part(t === '15T' ? '4' : '5', G(fondre(bloc(-0.029, 0.029, y - 0.0163, y + 0.0163, 0.0248, 0.055, 'steel', 0.002), ...[-1, 1].flatMap((s) => [T(S.nut(0.0135, 0.004, 'steel', { axis: 'x' }), [s * 0.0305, y, 0.04]), T(S.cyl(0.0046, 0.003, Z, { axis: 'z', seg: 16 }), [s * 0.0215, y + 0.008 * s, 0.0563]), T(S.nut(0.0045, 0.001, E.trou, { axis: 'z' }), [s * 0.0215, y + 0.008 * s, 0.0579])])), txt(t, 0.02, 0.011, y, 0.0553)), [0, e, 0.09], { noLabel: i === 3 || i === 2 });
    for (const s of [-1, 1]) {
      part('6', fondre(T(S.nut(0.0127, 0.0075, Z, { axis: 'x' }), [s * 0.0325, y + 0.0055, 0.0135 - 0.0005]), T(S.cyl(0.0042, 0.014, Z, { axis: 'x', seg: 14 }), [s * 0.043, y + 0.0055, 0.013]), T(S.cyl(0.0022, 0.006, E.rougeP, { axis: 'x', seg: 10 }), [s * 0.0515, y + 0.0055, 0.013])), [s * 0.09, e, 0], { noLabel: i > 0 || s > 0 });
      part('7', T(fondre(T(S.nut(0.0095, 0.005, 'brass', { axis: 'z' }), [0, 0, 0.0145]), S.lathe([[0.0032, 0.017], [0.0032, 0.0225], [0.0021, 0.0245], [0.0031, 0.0275], [0.0021, 0.032], [0, 0.0325]], 'brass', { axis: 'z', seg: 14 }), T(S.cyl(0.0036, 0.008, 'brass', { axis: 'z', seg: 12 }), [0, 0, 0.011])), [s * 0.04, y - 0.0005, 0.004]), [s * 0.13, e, 0.05], { noLabel: i > 0 || s > 0 });
    }
  });
  return { view: { dir: [0.35, 0.3, 1] } };
}

const PP = [-2.262, 0.585, -0.5475], PR = [-1.91, 0.95, -0.55], r4 = 0.007;
/** Sortie i (0 à 3), côté s, dans le repère de la machine : x locaux -> +Z, y locaux -> -X, z locaux -> +Y. */
const sortie = (i, s) => [[PR[0] - RANGS[i], PR[1] + 0.0125, PR[2] + s * 0.0293], [0, 0, s]];
export function P163(api) {
  const { part } = api, n = {}, pt = (ref, o, e) => { part(ref, G(o), e, { noLabel: !!n[ref] }); n[ref] = 1; };
  pt('1', sous(api, 'P165', PP, null, { leger: true }), [0, 0, 0]);
  pt('2', sous(api, 'P173', PR, [-PI / 2, 0, PI / 2]), [0, 0.25, 0]);
  // quatre vis 1/4 x 1 3/4 à travers les plaques de bout et la tablette (dessus y = 0,95, dessous 0,94)
  for (const y of [0.0875, -0.0875]) for (const s of [-1, 1]) {
    const x = PR[0] - y, z = PR[2] + s * 0.017;
    pt('6', S.ring(0.0088, 0.0034, 0.0016, 'zinc', { axis: 'y', seg: 18, pos: [x, 0.9765, z] }), [0, 0.34, 0]); pt('4', T(fondre(T(S.nut(0.0111, 0.0043, 'zinc'), [0, 0.9795, 0]), T(S.cyl(0.00315, 0.046, 'zinc', { seg: 12 }), [0, 0.955, 0])), [x, 0, z]), [0, 0.4, 0]);
    pt('6', S.ring(0.0088, 0.0034, 0.0016, 'zinc', { axis: 'y', seg: 18, pos: [x, 0.9392, z] }), [0, -0.06, 0]); pt('5', T(fondre(T(S.nut(0.0111, 0.0065, 'zinc'), [0, 0, 0]), S.lathe([[0.0034, -0.0055], [0.0045, -0.0055], [0.005, 0.003]], E.bleu, { seg: 12 })), [x, 0.935, z]), [0, -0.12, 0]);
  }
  const boy = (A, B, o, circuit) => alleger(relier(A, B, r4, { raccordA: { adapt: false }, raccordB: { adapt: false }, sol: false, groupe: 'electrique', ref: `P163/${circuit}`, circuit: [`graisse-${circuit}`, 'Graissage automatique', 'répartiteur 8 points', circuit], ...o }), r4);
  const dep = coudeMale(r4, [PP[0] + 0.19, PP[1] - 0.112, PP[2] + AX], [1, 0, 0.4], [0, 1, 0]); pt('9', dep.objet, [0, -0.1, 0]);
  const ent = raccordMale(r4, [PR[0] - 0.1095, PR[1] + 0.0125, PR[2]], [-1, 0, 0]); pt('3', ent.objet, [-0.06, 0.2, 0]);
  const s = [0, 1, 2, 3].flatMap((i) => [-1, 1].map((k) => { const [p, d] = sortie(i, k), m = raccordMale(r4 * 0.92, p, d); pt('7', m.objet, [0, 0.2, k * 0.08]); return [i, k, prise(m.prise.p, m.prise.d)]; }));
  const S1 = (i, k) => s.find((q) => q[0] === i && q[1] === k)[2];
  // Arrivées : dessus des axes des yeux de tige (OEIL_AV) des vérins de direction, pivots d'articulation
  const but = [[[0.1346, 0.754, -0.259], [-1, 0, 0]], [[0.1346, 0.754, 0.259], [-1, 0, 0]], [[-0.083, 1.0, -0.039], [0, 0, -1]], [[-0.089, 0.503, -0.0305], [-1, 0, -0.8]]].map(([p, d], i) => { const m = coudeMale(r4, i < 2 ? [p[0], p[1] + 0.012, p[2]] : p, d, i === 2 ? [0, -1, 0] : i === 3 ? [1, 0, 0] : [0, -1, 0]); pt('8', m.objet, [0.05, 0.05, 0]); return m.prise; });
  const L = (y, z) => [[-1.72, y, z], [-1.45, y, z], [-1.15, y, z], [-1.0, y + 0.03, -0.45], [-0.88, 1.04, -0.34]], k1 = (y, z) => [[-1.6, y, z], [-1.2, y, z]];
  const g = G(
    boy(dep.prise, ent.prise, { via: [[-2.072, 0.5, -0.31], [-2.11, 0.55, -0.24], [-2.12, 0.75, -0.23], [-2.12, 0.95, -0.24], [-2.13, 1.02, -0.4], [-2.12, 1.0, -0.52]], versB: [0, 0, 1], mou: 1.03 }, 'pompe'),
    boy(S1(3, 1), but[0], { versA: [1, 0, 0], via: [...L(0.958, -0.442), [-0.5, 1.02, -0.13], [-0.24, 1.04, -0.2], [-0.13, 1.02, -0.27], [-0.06, 0.86, -0.27], [0.0, 0.785, -0.259]], colliers: [...k1(0.958, -0.442), [-0.88, 1.03, -0.34], [-0.45, 1.012, -0.12]], mou: 1.03 }, 'vérin gauche, œil de tige'),
    boy(S1(2, 1), but[2], { versA: [0, 1, 0.6], via: [...L(0.974, -0.446), [-0.5, 1.03, -0.09], [-0.22, 1.04, -0.07], [-0.12, 1.03, -0.12]], colliers: [...k1(0.974, -0.446), [-0.88, 1.046, -0.33], [-0.45, 1.012, -0.09]], mou: 1.02 }, 'pivot supérieur'),
    boy(S1(3, -1), but[1], { versA: [1, 0, 0], passe: [[-1.16, 0.75, -0.335]], via: [[-1.76, 0.97, -0.6], [-1.68, 0.96, -0.48], ...L(0.958, -0.462).slice(1), [-0.5, 1.02, -0.05], [-0.3, 1.03, 0.1], [-0.22, 1.04, 0.2], [-0.13, 1.02, 0.27], [-0.06, 0.86, 0.27], [0.0, 0.785, 0.259]], colliers: [[-1.55, 0.958, -0.462], [-1.2, 0.958, -0.462], [-0.88, 1.03, -0.36], [-0.45, 1.012, -0.055]], mou: 1.03 }, 'vérin droit, œil de tige'),
    boy(S1(2, -1), but[3], { versA: [0, 1, 0], via: [[-1.86, 1.02, -0.64], [-1.75, 1.0, -0.55], [-1.65, 0.975, -0.47], ...L(0.974, -0.466).slice(1), [-0.6, 1.02, -0.2], [-0.52, 0.9, -0.12], [-0.4, 0.55, -0.1], [-0.18, 0.47, -0.1]], colliers: [[-1.55, 0.974, -0.466], [-1.2, 0.974, -0.466], [-0.88, 1.046, -0.35], [-0.53, 0.95, -0.14]], mou: 1.03 }, 'pivot inférieur'),
    Object.assign(passe([-1.1552, 0.75, -0.335], [1, 0, 0], r4), { userData: { suit: true } }),
    ...[-1.6, -1.2].map((x) => fondre(bloc(x - 0.007, x + 0.007, 0.9665, 0.983, -0.4745, -0.4335, E.noir, 0.003).translateY(0.0), bloc(x - 0.007, x + 0.007, 0.95, 0.952, -0.48, -0.43, 'zinc'))),
  );
  pt('11', g, [0, 0.1, 0]);
  // 10 cartouches de graisse EP1 couchées sur la tablette, près du répartiteur
  const cart = () => modele('cartouche', () => G(fondre(tourne([[0, 0], [0.0262, 0], [0.0262, 0.004], [0.0255, 0.005], [0.0255, 0.216], [0.0262, 0.217], [0.0262, 0.224], [0.02, 0.226], [0.0095, 0.226], [0.0095, 0.237], [0, 0.237]], matE('carton', { color: 0xd9d3bd, roughness: 0.75 }), 'x', null, 16), tourne([[0.0102, 0.226], [0.0102, 0.236], [0.008, 0.238], [0, 0.238]], E.rougeP, 'x', null, 18)), T(new THREE.Mesh(new THREE.CylinderGeometry(0.0258, 0.0258, 0.15, 28, 1, true), imprime('ep1', 0.162, 0.15, (g, W, H) => { g.fillStyle = '#1d4c8f'; g.fillRect(0, 0, W, H); g.fillStyle = '#e8b417'; g.fillRect(0, H * 0.62, W, H * 0.12); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `900 ${H * 0.2}px Arial`; for (const x of [0.25, 0.75]) { g.fillText('EP 1', W * x, H * 0.32); g.font = `700 ${H * 0.085}px Arial`; g.fillText('PRECISION', W * x, H * 0.45); g.fillText('GREASE', W * x, H * 0.55); g.font = `900 ${H * 0.2}px Arial`; } }).material), [0.11, 0, 0], [0, 0, PI / 2])));
  for (let i = 0; i < 4; i++) pt('10', T(cart(), [-2.255, 0.9762, -0.219 - i * 0.055]), [0, 0.25, 0.1 * (1.5 - i)]);
  return { view: { dir: [0.6, 0.7, 1] } };
}
export function P161(api) { api.part('1', sous(api, 'P163'), [0, 0, 0]); return { view: { dir: [0.6, 0.7, 1] } }; }
