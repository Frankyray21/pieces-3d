// P332 (TVK) ; P194, P316, P318, P320, P322, P324 (roues).
import { S, THREE, M, PI, G, T as pos, P, fondre, tz, tx, ty, rr, conge, bloc, cylE, tourne, soud, bague, disque, rad, poser, prisesDe, vis, visDir, geoDe, repete, m4, versAxe, hss, V } from '../outils.js';
import { prise } from '../../_commun/raccords.js';
import { RT, LT, FIX, T0, DEC, PAS, HP, LP, HD, EPP, trousPlaque, fut, visArret, rondArret, graisseurFut, piedCoulisse, blocFore, bouchon, cartouche, hexa, rect, oring, vers, tigeCreuse, pistonP } from './jambe.js';

const tourneP = (p, d, a) => { const m = new THREE.Matrix4().makeRotationY(a); return prise(V(p).applyMatrix4(m), V(d).transformDirection(m)); };

// ------------------------------------------------ P332 : stabilisateur de la TVK
// Origine : axe du tube, sol (bas des crampons, jambe sortie de COURSE_SOL). Jambe DROITE (plaque vers −Z, face d'appui à
// z = −0,073) ; à gauche, la même pièce tournée d'un demi-tour. course : sortie en m, 0 à 0,395 ; le châssis ne bouge pas.
export const COURSE_SOL = 0.39;
export function P332(api, { ensemble: ens = false, course = COURSE_SOL } = {}) {
  const { part } = api, T = T0 + COURSE_SOL, b = COURSE_SOL - course, ri = 0.0508, H = 0.112, rot = rad(18);
  const yb = T + DEC, W = (o) => P(o, [0, yb, 0], [0, rot, 0]); // bloc tourné de 18° comme sur P010
  const d18 = (x, y, z) => { const c = Math.cos(rot), s = Math.sin(rot); return [x * c + z * s, y, -x * s + z * c]; };
  const ht = b + HD + EPP + LT + 0.0; // dessus du tube coulissant
  const ports = [[-0.012, 0.071, 0.0085], [-0.012, 0.029, 0.0085]];
  part('32', fut(T, { ens, g1: 0.35, g2: 0.35, lisse: 0.0522 }), [0, 0, 0]);
  part('38', piedCoulisse(b, ht, ri, { ens, phi: rad(30) }), [0, -0.62, 0]);
  part('25', visArret(T), [0, 0, 0.16]);
  part('26', rondArret(T), [0, 0, 0.1]);
  part('33', graisseurFut(T), [0, 0, 0.09]);
  part('6', W(blocFore(H, ports, { ens })), [0, 1.06, 0]);
  const xv = -0.024, plug = pos(fondre(S.nut(0.019, 0.007, 'zinc', { pos: [0, 0.0035, 0] }), tourne([[0.0112, 0], [0.0112, 0.0008]], 'steel'), ens ? null : tourne([[0.0065, -0.015], [0.0088, -0.014], [0.0085, 0]], 'steel')), [xv, H, 0.004]);
  part('1', W(plug), [0, 1.42, 0]);
  // Bouchons creux affleurants : 9 en haut du côté opposé, cinq 5 (deux dessous, deux sur la joue −X, un derrière)
  const bo = (p, r) => pos(G(bouchon(0.0072, 0.0055, 'zinc', ens)), p, r);
  part('9', W(bo([0.0381, H - 0.013, 0.0], [0, 0, -PI / 2])), d18(0.1, 1.06, 0));
  const cinq = [[[-0.0381, 0.029, 0.012], [0, 0, PI / 2], [-0.1, 1.06, 0]], [[-0.0381, 0.015, -0.006], [0, 0, PI / 2], [-0.1, 1.06, 0]], [[-0.029, -0.0002, 0.029], [PI, 0, 0], [0, 0.98, 0]], [[-0.03, -0.0002, -0.029], [PI, 0, 0], [0, 0.98, 0]], [[-0.02, 0.05, -0.0381], [-PI / 2, 0, 0], [0, 1.06, -0.1]]];
  if (!ens) cinq.forEach(([p, r, e], i) => part('5', W(bo(p, r)), d18(...e), { noLabel: i > 0 }));
  else part('5', W(G(...cinq.slice(0, 2).map(([p, r]) => bo(p, r)))), [-0.1, 1.06, 0]);
  if (!ens) {
    // Cartouche à clapets, à la verticale dans le bloc, sous le bouchon de retenue
    const X = 0.2, clapet = (y) => W(fondre(tourne([[0.0035, y - 0.019], [0.0072, y - 0.019], [0.008, y - 0.017], [0.008, y - 0.011], [0.0068, y - 0.0105], [0.0068, y - 0.0075], [0.0084, y - 0.007], [0.0084, y + 0.008], [0.0074, y + 0.009], [0.0074, y + 0.015], [0.0082, y + 0.0155], [0.0082, y + 0.018], [0.0045, y + 0.019], [0.0035, y + 0.0215], [0, y + 0.0215]], 'steel', 'y', [xv, 0, 0.004], 26), [0, 1, 2, 3, 4, 5].map((i) => S.cyl(0.0012, 0.0005, 'black', { axis: 'x', seg: 8, pos: [xv + 0.0074, y + 0.012, 0.004] }))));
    part('2', clapet(0.067), d18(-X, 1.2, 0)); part('2', clapet(0.027), d18(-X, 1.08, 0), { noLabel: true });
    part('7', W(pos(oring(0.0083, 0.0011, 0.1), [xv, 0, 0.004])), d18(-X, 1.32, 0)); part('7', W(pos(oring(0.0083, 0.0011, 0.05), [xv, 0, 0.004])), d18(-X, 1.18, 0), { noLabel: true });
    part('8', W(pos(rect(0.0095, 0.0074, 0.0016, 0.0975), [xv, 0, 0.004])), d18(-X, 1.31, 0)); part('8', W(pos(rect(0.0095, 0.0074, 0.0016, 0.0475), [xv, 0, 0.004])), d18(-X, 1.17, 0), { noLabel: true });
    part('3', W(pos(S.spring(0.0028, 0.0007, 0.011, 6, 'steel', { axis: 'x' }), [xv - 0.005, 0.015, -0.006])), d18(-0.17, 1.06, 0));
    part('4', W(pos(fondre(tourne([[0, 0], [0.0032, 0], [0.0032, 0.007], [0.0012, 0.0105], [0, 0.0108]], 'steel', 'x', undefined, 18)), [xv + 0.003, 0.015, -0.006])), d18(-0.12, 1.06, 0));
    // Tige et piston fixes ; culasse portée par le tube coulissant. Cotes tirées de la coupe P332.
    const y0 = T - LT + 0.0, y1 = T + DEC + 0.062, yp = y0 + 0.032, yh = ht - 0.041;
    part('16', tigeCreuse(y0, y1), [0, 0.62 - 0.0, 0]);
    const A = T + 0.045; // pièces enfilées au-dessus du tube, de bas en haut
    part('21', pistonP(yp, 0.055, 0.0443), vers(yp, A));
    part('19', rect(0.0443, 0.0405, 0.017, yp - 0.01), vers(yp - 0.01, A + 0.055));
    part('18', rect(0.0443, 0.0387, 0.0075, yp + 0.0148, M.jointVert), vers(yp + 0.0148, A + 0.078));
    part('35', rect(0.0254, 0.0232, 0.0018, yp + 0.004), vers(yp + 0.004, A + 0.098)); part('34', oring(0.0243, 0.0014, yp + 0.0068), vers(yp + 0.0068, A + 0.106)); part('35', rect(0.0254, 0.0232, 0.0018, yp + 0.0096), vers(yp + 0.0096, A + 0.114), { noLabel: true });
    part('20', fondre(bague(0.0265, 0.0233, yp - 0.0295, yp - 0.0275, 'darkSteel')), vers(yp - 0.028, A - 0.045));
    part('36', pos(S.ball(0.0035, M.polymereBlanc), [0.0265, yp - 0.018, 0]), vers(yp - 0.018, A - 0.012, 0.055));
    part('37', pos(fondre(tourne([[0, 0], [0.0045, 0], [0.0045, 0.012], [0.0022, 0.012], [0.0022, 0.007], [0, 0.007]], 'blackOxide', 'x', undefined, 14)), [0.03, yp - 0.018, 0]), vers(yp - 0.018, A - 0.012, 0.075));
    const C = T + 0.2;
    part('31', fondre(tourne([[0.0257, yh - 0.032], [0.044, yh - 0.032], [0.0443, yh - 0.03], [0.0443, yh - 0.004], [0.0418, yh - 0.004], [0.0418, yh + 0.002], [0.0443, yh + 0.002], [0.0443, yh + 0.031], [0.043, yh + 0.032], [0.0305, yh + 0.032], [0.0305, yh + 0.024], [0.0257, yh + 0.024], [0.0257, yh - 0.032]], M.fonte, 'y', undefined, 48)), vers(yh, C + 0.035));
    part('30', rect(0.0443, 0.0419, 0.0018, yh - 0.0028), vers(yh, C + 0.082)); part('29', oring(0.0431, 0.0014, yh), vers(yh, C + 0.092));
    part('15', rect(0.0305, 0.0255, 0.007, yh + 0.015, M.jointVert), vers(yh + 0.015, C + 0.108)); part('28', rect(0.0305, 0.0255, 0.007, yh + 0.028, M.joint), vers(yh + 0.028, C + 0.122));
    part('14', rect(0.0462, 0.0424, 0.002, yh + 0.0335, 'darkSteel'), vers(yh + 0.0335, C + 0.138));
    part('27', fondre(ty(Array.from({ length: 48 }, (_, i) => [Math.cos(i * PI / 24) * 0.0435, Math.sin(i * PI / 24) * 0.0435]), 0.004, 'steel', { y: yh + 0.0365, trous: [[0, 0, 0.0262], ...[0, 1, 2, 3].map((k) => [Math.cos(k * PI / 2 + 0.78) * 0.0365, Math.sin(k * PI / 2 + 0.78) * 0.0365, 0.0033])] })), vers(yh + 0.0365, C + 0.155));
    for (let k = 0; k < 4; k++) part('13', pos(G(S.bolt(0.006, 0.022, 'zinc')), [Math.cos(k * PI / 2 + 0.78) * 0.0365, yh + 0.0385, Math.sin(k * PI / 2 + 0.78) * 0.0365]), vers(yh + 0.0385, C + 0.182), { noLabel: k > 0 });
    for (const [k, y] of [[0, T - LT + 0.02], [1, T - LT + 0.08]]) part('17', rect(0.0573, 0.051, 0.026, y), vers(y, T - LT - 0.03 - (1 - k) * 0.035), { noLabel: !!k });
    part('12', oring(0.0268, 0.0014, T + 0.002), vers(T, C + 0.24)); part('24', rect(0.0285, 0.0255, 0.0016, T + 0.0085, 'darkSteel'), vers(T + 0.0085, C + 0.255));
    part('10', oring(0.0268, 0.0014, yb + 0.012), vers(yb + 0.012, C + 0.4)); part('11', rect(0.0282, 0.0255, 0.0016, yb + 0.0095), vers(yb + 0.0095, C + 0.392));
    part('23', rect(0.0232, 0.0212, 0.0016, yb + 0.05), vers(yb + 0.05, C + 0.44)); part('22', oring(0.0222, 0.0013, yb + 0.0525), vers(yb + 0.0525, C + 0.45)); part('23', rect(0.0232, 0.0212, 0.0016, yb + 0.055), vers(yb + 0.055, C + 0.46), { noLabel: true });
  }
  const q = (i) => tourneP([ports[i][0], yb + ports[i][1], 0.0381], [0, 0, 1], rot);
  return { view: { dir: [0.75, 0.45, 0.65], prises: { E: q(0), R: q(1), fixation: prise([0, T + 0.072 - HP / 2, -FIX], [0, 0, -1]) }, course: { sol: COURSE_SOL, max: 0.395 } } };
}

// ------------------------------------------------ jambes des roues
const HB = 0.0826;
// Orifices du bloc double (jambe droite, face +Z) : R et E ; cartouches sur les joues ±X ; bouchons dessus.
const PR = [[-0.0205, HB - 0.0155, 0.0085], [0.0155, HB - 0.0155, 0.0085]];
const CART = [[[0.0381, HB - 0.02, -0.009], -PI / 2], [[-0.0381, HB - 0.02, 0.009], PI / 2]];
const BO6 = [[-0.019, HB, -0.012], [0.019, HB, 0.004]], BO4 = [[-0.012, 0.03, -0.0381], [0.014, 0.03, -0.0381]];

/** P318 : trousse de clapets d'équilibrage. À part : posée comme sur la feuille ; monte : à sa place dans le bloc. */
export function P318(api, { ensemble: ens = false, monte = false } = {}) {
  const { part } = api;
  if (monte) {
    CART.forEach(([p, a], i) => part('1', P(cartouche(ens), p, [0, 0, a]), [i ? -0.09 : 0.09, 0, 0], { noLabel: i > 0 }));
    BO6.forEach((p, i) => part('2', pos(G(bouchon(0.0105, 0.0085, 'zinc', ens)), p), [0, 0.07, 0], { noLabel: i > 0 }));
    if (!ens) BO4.forEach((p, i) => part('3', P(bouchon(0.0085, 0.0066), p, [-PI / 2, 0, 0]), [0, 0, -0.06], { noLabel: i > 0 }));
    return { view: {} };
  }
  const c = (x, z) => pos(G(cartouche()), [x, 0.0128, z], [0, 0, -PI / 2]);
  part('1', c(0.05, 0.03), [0.04, 0, 0.02]); part('1', c(0.05, -0.02), [0.04, 0, -0.02], { noLabel: true });
  // Bouchons couchés, tête vers la droite, comme sur la feuille
  const b = (x, z, rt, rf) => pos(G(bouchon(rt, rf)), [x, rt, z], [0, 0, -PI / 2]);
  part('2', b(-0.03, 0.035, 0.0105, 0.0085), [-0.02, 0, 0.02]); part('2', b(-0.03, -0.005, 0.0105, 0.0085), [-0.02, 0, 0], { noLabel: true });
  part('3', b(-0.062, 0.02, 0.0085, 0.0066), [-0.05, 0, 0]); part('3', b(-0.062, -0.018, 0.0085, 0.0066), [-0.05, 0, -0.02], { noLabel: true });
  return { view: { dir: [0.7, 0.55, 0.75] } };
}
/** P320 : bloc à deux clapets et ses joints. Origine : axe, dessous du bloc. */
export function P320(api, { ensemble: ens = false } = {}) {
  const { part } = api, o = [blocFore(HB, PR, { ens })];
  if (!ens) {
    // Lamages des cartouches et lettres R, E frappées sous les orifices
    for (const [p, a] of CART) o.push(P(tourne([[0.0172, -0.0004], [0.0165, 0.0004], [0.0125, 0.0004]], 'darkSteel', 'y', undefined, 26), p, [0, 0, a]));
    const L = { R: [[0, 0, 0, 2], [0, 2, 1, 2], [1, 2, 1, 1], [0, 1, 1, 1], [0.3, 1, 1, 0]], E: [[0, 0, 0, 2], [0, 2, 1, 2], [0, 1, 0.8, 1], [0, 0, 1, 0]] };
    const e = 0.0042; Object.entries(L).forEach(([k, l], i) => l.forEach(([a, b, c, d]) => o.push(S.rod([PR[i][0] - e / 2 + a * e, 0.036 + b * e, 0.0381], [PR[i][0] - e / 2 + c * e, 0.036 + d * e, 0.0382], 0.0006, 'black', 6))));
  }
  part('1', fondre(o), [0, 0.02, 0]);
  if (!ens) {
    part('3', rect(0.0252, 0.0215, 0.0014, 0.046), [0, -0.1, 0]); part('5', oring(0.0234, 0.00177, 0.0432), [0, -0.108, 0]); part('3', rect(0.0252, 0.0215, 0.0014, 0.0404), [0, -0.116, 0], { noLabel: true });
    part('6', oring(0.0258, 0.00177, 0.0078), [0, -0.1, 0]); part('4', rect(0.0276, 0.024, 0.0014, 0.0048), [0, -0.108, 0]);
    part('2', rect(0.0293, 0.0252, 0.0016, -0.0022, 'darkSteel'), [0, -0.12, 0]); part('7', oring(0.0288, 0.00177, -0.0088), [0, -0.13, 0]);
  }
  return { view: { dir: [0.7, 0.45, 0.75], prises: { R: prise([PR[0][0], PR[0][1], 0.0381], [0, 0, 1]), E: prise([PR[1][0], PR[1][1], 0.0381], [0, 0, 1]) } } };
}
/** P322 : jambe et trousse de joints (la jambe, dessinée en coupe sur la feuille, porte les joints de la liste). cote : 1 droite, −1 gauche. */
export function P322(api, { ensemble: ens = false, course = 0, cote = 1 } = {}) {
  const { part } = api, T = T0, b = -course, ri = 0.0572, ht = b + HD + EPP + LT - 0.02;
  const g = G(fut(T, { ens, capteur: true, g1: 0.337, g2: 0.242 }), piedCoulisse(b, ht, ri, { ens }), visArret(T), rondArret(T), graisseurFut(T));
  const y0 = T - LT + 0.006, y1 = T + DEC + 0.055, yp = y0 + 0.036, yh = ht - 0.042;
  if (!ens) g.add(tigeCreuse(y0, y1), pistonP(yp, 0.062, 0.0507), fondre(bague(0.0506, 0.0257, yh - 0.039, yh + 0.034, M.fonte)));
  if (cote < 0) g.scale.z = -1;
  api.add(cote < 0 ? fondre(g) : g);
  if (!ens) {
    const c = T + 0.12, e = (y, yc, r, q, s = 1) => part(r, q, vers(y, yc), { noLabel: s < 0 }), yb = T + DEC;
    e(yb + 0.0405, c + 0.142, '2', rect(0.0235, 0.0212, 0.0014, yb + 0.0405)); e(yb + 0.0432, c + 0.15, '1', oring(0.0224, 0.0014, yb + 0.0432)); e(yb + 0.046, c + 0.158, '2', rect(0.0235, 0.0212, 0.0014, yb + 0.046), -1);
    e(yb + 0.0078, c + 0.128, '3', oring(0.0268, 0.0014, yb + 0.0078)); e(yb + 0.0048, c + 0.12, '4', rect(0.0278, 0.0255, 0.0014, yb + 0.0048));
    e(T + 0.0075, c + 0.106, '5', rect(0.0283, 0.0254, 0.0016, T + 0.0075, 'darkSteel')); e(T, c + 0.096, '6', oring(0.0268, 0.0014, T));
    e(yh + 0.0355, c + 0.08, '7', rect(0.0515, 0.0475, 0.002, yh + 0.0355, 'darkSteel')); e(yh + 0.03, c + 0.066, '8', rect(0.0305, 0.0255, 0.006, yh + 0.03)); e(yh + 0.014, c + 0.052, '9', rect(0.0308, 0.0255, 0.007, yh + 0.014, M.jointVert));
    e(yh - 0.018, c + 0.036, '11', rect(0.0507, 0.0483, 0.0016, yh - 0.018)); e(yh - 0.0205, c + 0.028, '10', oring(0.0494, 0.0014, yh - 0.0205));
    for (const [k, y] of [[0, T - LT + 0.02], [1, T - LT + 0.115]]) e(y, -0.05 - 0.04 * k - course, '12', rect(0.0589, 0.0573, 0.028, y), k ? -1 : 1);
    e(yp + 0.0165, c - 0.002, '13', rect(0.0507, 0.0448, 0.008, yp + 0.0165, M.jointVert)); e(yp + 0.0025, c - 0.02, '15', rect(0.0254, 0.0233, 0.0014, yp + 0.0025)); e(yp + 0.0052, c - 0.028, '14', oring(0.0244, 0.0013, yp + 0.0052)); e(yp + 0.008, c - 0.036, '15', rect(0.0254, 0.0233, 0.0014, yp + 0.008), -1);
    e(yp - 0.011, c - 0.056, '16', rect(0.0507, 0.0468, 0.019, yp - 0.011));
    part('17', pos(S.ball(0.0035, M.polymereBlanc), [-0.028, yp - 0.014, 0]), vers(yp - 0.014, c - 0.08, -0.05)); part('18', pos(fondre(tourne([[0, 0], [0.0045, 0], [0.0045, 0.013], [0.0022, 0.013], [0.0022, 0.007], [0, 0.007]], 'blackOxide', 'x', undefined, 14)), [-0.0315, yp - 0.014, 0], [0, PI, 0]), vers(yp - 0.014, c - 0.08, -0.075));
  }
  return { view: { dir: [0.7, 0.4, 0.75] } };
}
// P324 (droite) et P316 (gauche). Origine : axe du tube, bas des crampons JAMBE RENTRÉE (dessin de P316 et de P010) ; face
// d'appui du châssis à z = −0,073 (droite), +0,073 (gauche). course : sortie en m (0 à 0,41), le pied descend sous y = 0.
// orient : angle du bloc (rad) ; 0 comme sur P316 et P324, ±72° à l'avant (P194).
const jambe = (cote) => function (api, { ensemble = false, course = 0, orient = 0 } = {}) {
  const { part } = api, a = (cote < 0 ? PI : 0) + orient, y = T0 + DEC;
  part('3', poser(api, 'P322', [0, 0, 0], null, { ensemble, course, cote }), [0, 0, 0]);
  part('2', poser(api, 'P320', [0, y, 0], [0, a, 0], { ensemble }), [0, 0.16, 0]);
  part('1', poser(api, 'P318', [0, y, 0], [0, a, 0], { ensemble, monte: true }), [0, 0.3, 0]);
  const q = (i) => tourneP([PR[i][0], y + PR[i][1], 0.0381], [0, 0, 1], a);
  return { view: { dir: [0.7, 0.4, 0.75 * cote], prises: { R: q(0), E: q(1), capteur: prise([RT + 0.0092, T0 - 0.051, 0], [1, 0, 0]), fixation: prise([0, T0 + 0.072 - HP / 2, -FIX * cote], [0, 0, -cote]) } } };
};
export const P324 = jambe(1), P316 = jambe(-1);

// ------------------------------------------------ P194 : les deux stabilisateurs avant
// Origine : milieu de la machine, bas des crampons jambes rentrées, aplomb des axes des tubes. ecart : demi-distance des axes
// (relevé sur P010 et P164). Les vis du châssis entrent dans la plaque de la glissière.
export const ZJ = 0.9;
export function P194(api, { ensemble: ens = false, course = 0, ecart = ZJ } = {}) {
  const { part } = api, R = M.rouge, prises = {}, T = T0, zi = -FIX + 0.0095; // face intérieure de la plaque (jambe droite)
  const pose = (o, s) => pos(G(o), [0, 0, s * ecart]);
  const geoV = ens ? geoDe(hexa(0.0238, 0.0033, 0.0132)) : geoDe(S.nut(0.0238, 0.0099, 'zinc', { pos: [0, 0.0083, 0] }), S.cyl(0.0079, 0.0381 + 0.0033, 'zinc', { seg: 12, pos: [0, -0.0174, 0] })), geoR = ens ? geoDe(S.lathe([[0.0165, 0], [0.0165, 0.0033], [0.008, 0.0033]], 'zinc', { seg: 12 })) : geoDe(bague(0.0165, 0.0088, 0, 0.0033, 'zinc', 'y', undefined, ens ? 14 : 22));
  const mv = [], mr = [], ev = [];
  for (const s of [-1, 1]) {
    const j = poser(api, s < 0 ? 'P316' : 'P324', [0, 0, s * ecart], null, { ensemble: ens, course, orient: s * rad(72) });
    part(s < 0 ? '5' : '6', j, [0, 0, 0]);
    const pr = prisesDe(j), n = s < 0 ? 'gauche' : 'droit', mir = (o) => (s < 0 ? fondre(P(o, null, null, [1, 1, -1])) : o);
    // 7 : adaptateurs droits ORB-JIC n° 6 dans R et E
    for (const k of ['R', 'E']) {
      const q = pr[k], o = fondre(S.nut(0.0175, 0.008, 'zinc', { pos: [0, 0.0045, 0] }), tourne([[0.0085, -0.009], [0.0085, 0.0008], [0.0106, 0.0008]], 'zinc', 'y', undefined, 16), tourne([[0.0076, 0.008], [0.0076, 0.0092], [0.0068, 0.0096], [0.0068, 0.0165], [0.0052, 0.0195], [0.0035, 0.0195], [0.0035, 0.012]], 'zinc', 'y', undefined, 16));
      versAxe(q.p, q.d).decompose(o.position, o.quaternion, o.scale);
      part('7', o, q.d.clone().multiplyScalar(0.12).toArray(), { noLabel: k === 'E' || s < 0 });
      prises[`${k} ${n}`] = prise(q.p.clone().addScaledVector(q.d, 0.0085), q.d);
    }
    prises[`fixation ${n}`] = pr.fixation;
    // 3, 4 : protection du capteur, sur la rangée avant (+X), vis des rangs 0 et 3
    const yh = trousPlaque(T).slice(7).map((v) => v[1]), t = 0.0048, zo = zi + 0.12, x1 = 0.162, yt = yh[0] - 0.03, yl = yt - 0.105;
    const ecran = [
      tz(conge([[0.079, yh[0] + 0.02], [0.112, yh[0] + 0.02], [0.112, yh[0] - 0.02, 0], [0.13, yh[0] - 0.03, 0], [x1, yh[0] - 0.03, 0], [x1, yl, 0], [0.128, yl, 0.006], [0.112, yh[3] + 0.024, 0.01], [0.112, yh[3] - 0.02], [0.079, yh[3] - 0.02], [0.079, yh[3] + 0.024], [0.112, yl + 0.004, 0], [0.112, yh[0] - 0.03, 0], [0.079, yh[0] - 0.02]], 0.006, 3), t, R, { z: zi + t / 2, trous: ens ? [] : [[0.09525, yh[0], 0.0087], [0.09525, yh[3], 0.0087]] }),
      tx(conge([[zi, yl], [zo, yl], [zo, yt], [zi, yt]], 0.0035, 3), t, R, { x: x1 - t / 2 }),
      tz(conge([[0.084, yl], [x1, yl], [x1, yt], [0.084, yt]], 0.004, 3), t, R, { z: zo - t / 2, trous: [rr(0.0155, 0.07, 0.0075, 6, 0.108, (yl + yt) / 2)] }),
      ty(conge([[0.084, zi], [x1, zi], [x1, zo], [0.084, zo]], 0.006, 3), t, R, { y: yt - t / 2 }),
    ];
    part(s < 0 ? '3' : '4', pose(mir(fondre(ecran)), s), [0.2, 0.08, 0]);
    // 1, 2 : support de projecteur, rangée arrière (−X), vis des rangs 5 et 6
    const yb = yh[6] - 0.0, a = [
      tz(conge([[-0.115, yb - 0.017], [-0.079, yb - 0.017], [-0.079, yh[5] + 0.02], [-0.115, yh[5] + 0.02]], 0.004, 2), t, R, { z: zi + t / 2, trous: ens ? [] : [[-0.09525, yh[5], 0.0087], [-0.09525, yh[6], 0.0087]] }),
      ty(conge([[-0.079, zi], [-0.181, zi], [-0.181, zi + 0.107, 0.014], [-0.152, zi + 0.107, 0.014], [-0.079, zi + 0.031]], 0.003, 4), t, R, { y: yh[5] + 0.02 - t / 2, trous: ens ? [] : [[-0.1655, zi + 0.092, 0.0068]] }),
      tz(conge([[-0.181, yh[5] - 0.012], [-0.079, yh[5] - 0.012], [-0.079, yh[5] + 0.02], [-0.181, yh[5] + 0.02]], 0.004, 2), t, R, { z: zi + t / 2, trous: ens ? [] : [[-0.09525, yh[5], 0.0087]] }),
    ];
    part(s < 0 ? '1' : '2', pose(mir(fondre(a)), s), [-0.2, 0.04, 0]);
    prises[`projecteur ${n}`] = prise([-0.1655, yh[5] + 0.02, s * (ecart + zi + 0.092)], [0, 1, 0]);
    // 8, 9 : vis 5/8 et rondelles, têtes vers l'extérieur
    trousPlaque(T).forEach(([x, y], i) => {
      const k = i % 7, ep = (i > 6 && (k === 0 || k === 3)) || (i < 7 && k > 4) ? t : 0;
      const p = [x, y, s * (ecart + zi + ep)];
      mv.push(versAxe(p, [0, 0, s])); mr.push(versAxe(p, [0, 0, s])); ev.push(s);
    });
  }
  repete(api, '8', geoV, 'zinc', mv, (i) => [0, 0, ev[i] * 0.3], { leger: ens });
  repete(api, '9', geoR, 'zinc', mr, (i) => [0, 0, ev[i] * 0.22], { leger: ens });
  return { view: { dir: [-0.75, 0.45, -0.6], prises } };
}
