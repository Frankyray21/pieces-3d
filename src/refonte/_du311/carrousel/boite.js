// P150 : boîte de jonction des soupapes du carrousel. Repère : X à droite et Y en haut de la vue de face, Z vers la porte ; origine au centre
// du dos. Cotes : 0,7876 mm/px. Posée seule, la porte est ouverte pour montrer l'intérieur (vue interne de la feuille) ; dans le banc, fermée.
import { S, G, T, V, PI, poseur, arc, rad, tz, bague, disque, ori } from './base.js';
import { conge, bloc, M, tuyau, rr, imprime, texte, fondre } from '../outils.js';
import { prise } from '../../_commun/raccords.js';
const k = 7.9e-4, X = (px) => (px - 787) * k, Y = (py) => (1513 - py) * k, HX = 0.1505, HY = 0.173, P = 0.14;
const GL = [0, 1].flatMap((r) => Array.from({ length: 6 }, (_, i) => [-0.0693 + i * 0.0375, 0.083 - r * 0.037])), GG = [-0.1182, 0.065];

/** Tôle inox pliée d'un seul tenant, pattes au dos, joints à vis de la porte. */
function coffret(e, ouverte) {
  const m = M.grisElec, t = 0.0019, o = [], n = e ? 0 : 0.001;
  o.push(bloc(-HX, HX, -HY, HY, 0, t, m, n), bloc(-HX, -HX + t, -HY, HY, 0, P, m, n), bloc(HX - t, HX, -HY, HY, 0, P, m, n), bloc(-HX, HX, HY - t, HY, 0, P, m, n));
  // fond percé pour les treize presse-étoupe
  o.push(T(G(tz([[-HX, 0], [HX, 0], [HX, P], [-HX, P]], t, m, { trous: e ? [] : [...GL.map(([x, z]) => [x, z, 0.0092]), [...GG, 0.0142]] })), [0, -HY + t / 2, 0], [PI / 2, 0, 0]));
  if (!e) o.push(tz(rr(2 * HX + 0.011, 2 * HY + 0.011, 0.004), 0.0016, m, { z: P - 0.004, trous: [rr(2 * HX - 0.018, 2 * HY - 0.018, 0.004)] }));
  for (const s of [-1, 1]) for (const v of [-1, 1]) o.push(tz(conge([[s * 0.1185 - 0.0185, v * 0.165], [s * 0.1185 + 0.0185, v * 0.165], [s * 0.1185 + 0.0185, v * 0.196, 0.008], [s * 0.1185 - 0.0185, v * 0.196, 0.008]].map(([a, b, r]) => [a, b, r || 0]), 0, 4), 0.0016, m, { z: 0.0008, trous: e ? [] : [[s * 0.1185, v * 0.185, 0.0036]] }));
  // platine intérieure
  if (!e) o.push(bloc(-0.135, 0.135, -0.158, 0.16, 0.006, 0.0078, 'galva', 0.0005), ...[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => S.cyl(0.0045, 0.0016, 'zinc', { axis: 'z', seg: 14, pos: [a * 0.128, b * 0.151, 0.0086] })));
  // porte à rebord, joint, serre-porte
  const px = 0.1535, py = 0.1775, z0 = P + 0.0004, z1 = P + 0.0135, d = [bloc(-px, px, -py, py, z1 - 0.0016, z1, m, n), bloc(-px, -px + 0.0016, -py, py, z0, z1, m, 0), bloc(px - 0.0016, px, -py, py, z0, z1, m, 0), bloc(-px, px, py - 0.0016, py, z0, z1, m, 0), bloc(-px, px, -py, -py + 0.0016, z0, z1, m, 0)];
  if (!e) d.push(tz(rr(2 * px - 0.005, 2 * py - 0.005, 0.004), 0.006, 'rubber', { z: z1 - 0.0048, trous: [rr(2 * px - 0.028, 2 * py - 0.028, 0.004)] }));
  o.push(porte(G(d), ouverte));
  const cl = [[0, HY, PI / 2], [0, -HY, -PI / 2], ...[0.098, -0.0985].flatMap((y) => [[-HX, y, PI], [HX, y, 0]])];
  if (!(ouverte && e)) for (const [x, y, a] of cl) { const g = G(tz(conge([[0, 0], [0.0055, 0], [0.0055, 0.0004]], 0), 0.0001, 'inox')); g.clear(); g.add(T(bloc(0, 0.0014, -0.012, 0.012, P - 0.034, P - 0.004, 'inox', 0)), T(bloc(0.001, 0.0095, -0.012, 0.012, P - 0.0055, P - 0.004, 'inox', 0), [0, 0, 0.002])); if (!ouverte) g.add(T(bloc(-0.007, 0.0095, -0.012, 0.012, P + 0.0136, P + 0.0148, 'inox', 0)), T(bloc(0.0083, 0.0095, -0.012, 0.012, P - 0.012, P + 0.0148, 'inox', 0))); g.add(ori([T(S.nut(0.0085, 0.003, 'zinc'), [0, 0.0015, 0]), S.cyl(0.0024, 0.024, 'zinc', { seg: e ? 6 : 10, pos: [0, -0.01, 0] })], [0.0115, 0, P - 0.01], [0.75, 0, 0.66])); o.push(T(g, [x, y, 0], [0, 0, a])); }
  return o;
}
/** Porte tournée autour de son bord gauche. */
const AX = [-0.158, 0, P + 0.002], porte = (g, ouverte) => (ouverte ? T(G(T(g, AX.map((v) => -v))), AX, [0, rad(-118), 0]) : g);
/** Presse-étoupe le long de −Y : corps, six-pans, dôme ; r : rayon du dôme. */
const pe = (r, m, e) => { const n = e ? 9 : 26; return G(S.cyl(r * 1.08, r * 0.36, m, { seg: n, pos: [0, r * 0.18, 0] }), S.nut(r * 2.26, r * 0.62, m, { pos: [0, r * 0.66, 0] }), S.nut(r * 2.05, r * 0.62, m, { pos: [0, r * 1.3, 0] }), S.lathe([[r * 0.98, r * 1.58], [r * 0.98, r * 1.95], [r * 0.72, r * 2.32], [r * 0.4, r * 2.38], [r * 0.4, r * 1.9], [0, r * 1.9]], m, { seg: n })); };
/** Connecteur Deutsch DT à douze voies : corps couleur, joint orange de fils, loquets. Face d'accouplement z = 0, fils vers +Z. */
const dt12 = (c) => { const m = { noir: M.bobine, gris: M.polymereBlanc, vert: M.jointVert, brun: M.chenille }[c]; return G(tz(rr(0.036, 0.0205, 0.004), 0.021, m, { z: 0.0105 }), tz(rr(0.0375, 0.022, 0.004), 0.003, m, { z: 0.0225 }), tz(rr(0.032, 0.0165, 0.004), 0.0012, 'rubber', { z: 0.0245 }), bloc(-0.0215, -0.0175, -0.004, 0.004, 0.0, 0.016, m, 0.0008), bloc(0.0175, 0.0215, -0.004, 0.004, 0.0, 0.016, m, 0.0008)); };
const VOIES = Array.from({ length: 12 }, (_, i) => [-0.0125 + (i % 6) * 0.005, i < 6 ? 0.0035 : -0.0035]);

export function P150(api, o = {}) {
  const p = poseur(api, o), e = p.e, ouv = !e && !o.monte, dz = (z) => [0, 0, z];
  p('1', coffret(e, ouv));
  if (!e) {
    const zp = 0.0078;
    // 2 : module multiplexeur, boîtier noir à pans, douze vis, embases et bornes
    const mx = X(787), my = Y(1414), B2 = [conge([[-0.12, -0.055], [-0.085, -0.079], [0.085, -0.079], [0.12, -0.055], [0.12, 0.055], [0.085, 0.079], [-0.085, 0.079], [-0.12, 0.055]].map((q) => [...q, 0.008]), 0, 4)][0], q = [T(G(tz(B2, 0.02, M.bobine, { z: 0.01 }), tz(B2.map(([a, b]) => [a * 0.93, b * 0.92]), 0.014, M.bobine, { z: 0.027 })), [mx, my, zp])];
    for (const s of [-1, 1]) for (const v of [-1, 1]) q.push(tz(conge([[mx + s * 0.095, my + v * 0.05], [mx + s * 0.121, my + v * 0.05], [mx + s * 0.121, my + v * 0.08, 0.01], [mx + s * 0.095, my + v * 0.08]].map(([a, b, r]) => [a, b, r || 0]), 0, 3), 0.008, M.bobine, { z: zp + 0.004, trous: [[mx + s * 0.111, my + v * 0.07, 0.003]] }));
    for (const [x, y] of [[-0.114, 0.039], [-0.114, -0.039], [0.114, 0.039], [0.114, -0.039], [-0.045, 0.074], [0.045, 0.074], [-0.045, -0.074], [0.045, -0.074]]) q.push(S.cyl(0.0032, 0.002, 'zinc', { axis: 'z', seg: 12, pos: [mx + x, my + y, zp + 0.0205] }));
    q.push(T(texte('VMM1615', 0.026, 0.012, { cadre: false }), [X(767), Y(1484), zp + 0.0346]), T(texte('MULTIPLEX', 0.026, 0.012, { cadre: false }), [X(807), Y(1484), zp + 0.0346]), tz(rr(0.05, 0.12, 0.003), 0.002, M.polymere, { z: zp + 0.035 }).translateX(X(874)).translateY(Y(1414)));
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) q.push(S.cyl(0.002, 0.0006, 'safety', { axis: 'z', seg: 8, pos: [X(858 + j * 10), Y(1400 + i * 12.5), zp + 0.0364] }));
    const bus = [[660, 1387], [660, 1439]].map(([a, b]) => [X(a), Y(b)]); for (const [x, y] of bus) q.push(S.cyl(0.0095, 0.012, M.bobine, { axis: 'z', seg: 22, pos: [x, y, zp + 0.038] }));
    const J = { 5: ['vert', 729, 1397], '5b': ['brun', 801, 1397], 4: ['noir', 729, 1430], 3: ['gris', 801, 1430] }, pj = Object.fromEntries(Object.entries(J).map(([a, [, x, y]]) => [a, [X(x), Y(y), zp + 0.041]]));
    for (const [x, y, z] of Object.values(pj)) q.push(tz(rr(0.04, 0.025, 0.004), 0.0075, M.bobine, { z: z - 0.0038 }).translateX(x).translateY(y));
    p('2', q, dz(0.1));
    // 20 : capteur d'angle, sa prise noire en haut ; 4, 5, 3 : fiches
    const sa = [X(908), Y(1651), zp]; p('20', [bloc(sa[0] - 0.0335, sa[0] + 0.0335, sa[1] - 0.031, sa[1] + 0.031, zp, zp + 0.02, M.bobine, 0.002), T(texte('AI955', 0.045, 0.018, { cadre: false, fond: '#d9d9d4' }), [sa[0], sa[1], zp + 0.0204], [0, 0, PI / 2]), ...[-0.026, 0.026].map((x) => S.cyl(0.0055, 0.003, 'zinc', { axis: 'z', seg: 14, pos: [sa[0] + x, sa[1], zp + 0.0212] })), bloc(sa[0] - 0.017, sa[0] + 0.017, sa[1] + 0.03, sa[1] + 0.037, zp + 0.002, zp + 0.019, M.bobine, 0.001)], dz(0.12));
    const haut4 = (g) => T(G(g), [sa[0], sa[1] + 0.037, zp + 0.0105], [-PI / 2, 0, 0]), en = (a, g) => T(G(g), pj[a]);
    p('3', en('3', dt12('gris')), dz(0.17)); p('4', en('4', dt12('noir')), dz(0.17)); p('4', haut4(dt12('noir')), [0, 0.05, 0.12], { noLabel: true }); p('5', [en('5', dt12('vert')), en('5b', dt12('brun'))], dz(0.17));
    const cinq = [...['3', '4', '5', '5b'].map((a) => (g) => en(a, g)), haut4], cale = tz(rr(0.028, 0.011, 0.002), 0.004, 'safety');
    p.n('7', cinq.map((f) => f(T(G(cale.clone()), [0, 0, 0.0018]))), (i) => (i < 4 ? dz(0.14) : [0, 0.02, 0.12]));
    // 8, 9 : trente-huit contacts et vingt-deux bouchons dans les cinq fiches ; le reste dans la fiche à six voies et les raccords en Y
    const ct = () => S.lathe([[0, 0.004], [0.0011, 0.004], [0.0011, 0.016], [0.0014, 0.018], [0.0014, 0.0235], [0, 0.0235]], 'brass', { seg: 8, axis: 'z' }), bo = () => S.cyl(0.0014, 0.006, M.polymereBlanc, { axis: 'z', seg: 8, pos: [0, 0, 0.0245] });
    const tout = cinq.flatMap((f, i) => VOIES.map((v) => [f, v, i])), cs = tout.filter((_, i) => i % 30 < 19), bs = tout.filter((_, i) => i % 30 >= 19);
    const cv = [X(949), Y(1509), zp], y6 = [cv[0], Y(1556), zp + 0.014];
    const y3 = [-0.06, -0.012, 0.036].map((x) => [x, Y(1690), zp + 0.01]);
    const reste = [...Array.from({ length: 6 }, (_, i) => T(ct(), [y6[0] + (i % 3 - 1) * 0.005, y6[1] + 0.006, y6[2] + (i < 3 ? 0.003 : -0.003)], [PI / 2, 0, 0])), ...y3.flatMap((q, j) => Array.from({ length: j < 2 ? 5 : 4 }, (_, i) => T(ct(), [q[0] + (i % 3 - 1) * 0.0045, q[1] - 0.004, q[2] + (i < 3 ? 0.002 : -0.003)], [PI / 2, 0, 0])))];
    p.n('8', [...cs.map(([f, [x, y]]) => f(T(ct(), [x, y, 0.0]))), ...reste], (i) => (i < 38 ? (cs[i][2] < 4 ? dz(0.21) : [0, 0.09, 0.12]) : [0, -0.03, 0.12])); p.n('9', bs.map(([f, [x, y]]) => f(T(bo(), [x, y, 0]))), (i) => (bs[i][2] < 4 ? dz(0.23) : [0, 0.11, 0.12]));
    // 10, 11 : fiches des barres d'alimentation
    p.n('10', bus.map(([x, y]) => T(G(S.lathe([[0.0035, 0.045], [0.0088, 0.045], [0.0088, 0.058], [0.006, 0.061], [0.006, 0.072], [0.0035, 0.072]], M.bobine, { seg: 20, axis: 'z' }), bloc(-0.002, 0.002, 0.008, 0.012, 0.045, 0.057, M.bobine, 0.0005)), [x, y, zp])), dz(0.17));
    p.n('11', bus.map(([x, y]) => T(S.lathe([[0, 0.04], [0.0032, 0.04], [0.0032, 0.068], [0, 0.068]], 'brass', { seg: 12, axis: 'z' }), [x, y, zp])), dz(0.24));
    // rail et bornes
    const yr = Y(1604), rail = zp + 0.0075, borne = (x, l, h, m, n) => G(bloc(x - l / 2 + 0.0002, x + l / 2 - 0.0002, yr - h / 2, yr + h / 2, rail, rail + 0.03, m, 0), bloc(x - l / 2 + 0.0002, x + l / 2 - 0.0002, yr - h * 0.3, yr + h * 0.3, rail + 0.03, rail + 0.044, m, 0), ...Array.from({ length: n }, (_, i) => { const s = i % 2 ? 1 : -1, r = Math.floor(i / 2); return S.cyl(Math.min(l * 0.36, 0.0032), 0.0008, 'zinc', { axis: 'z', seg: 10, pos: [x, yr + s * h * (0.22 + r * 0.2 - (n > 2 ? 0.02 : 0)), rail + (r ? 0.0302 : 0.0442)] }); }));
    const g45 = [632, 642, 652, 662].map((a) => X(a)), x15 = (i) => X(670.5 + i * 6.02);
    p.n('12', g45.map((x) => borne(x, 0.0079, 0.047, M.grisElec, 4)), dz(0.1));
    p.n('15', Array.from({ length: 28 }, (_, i) => (i < 27 ? borne(x15(i), 0.00475, 0.064, M.grisElec, 4) : G(borne(x15(i), 0.00475, 0.064, M.grisElec, 4), bloc(x15(27) + 0.0024, x15(27) + 0.0038, yr - 0.032, yr + 0.032, rail, rail + 0.031, M.grisElec, 0)))), dz(0.13));
    p('13', bloc(g45[3] + 0.0041, g45[3] + 0.0053, yr - 0.0235, yr + 0.0235, rail, rail + 0.044, M.grisElec, 0), dz(0.16));
    p('14', [bloc(g45[0] - 0.003, g45[3] + 0.003, yr - 0.0016, yr + 0.0016, rail + 0.0435, rail + 0.0455, 'brass', 0), ...g45.map((x) => S.cyl(0.0026, 0.002, 'zinc', { axis: 'z', seg: 10, pos: [x, yr, rail + 0.0462] }))], dz(0.2));
    p('17', [bloc(x15(0) - 0.002, x15(9) + 0.002, yr - 0.0014, yr + 0.0014, rail + 0.0435, rail + 0.0453, 'safety', 0)], dz(0.2));
    p.n('18', [X(622), X(848)].map((x) => G(bloc(x - 0.0036, x + 0.0036, yr - 0.024, yr + 0.024, rail - 0.002, rail + 0.03, M.grisElec, 0.0008), S.cyl(0.0024, 0.001, 'zinc', { axis: 'z', seg: 10, pos: [x, yr, rail + 0.0305] }))), (i) => [i ? 0.03 : -0.03, 0, 0.08]);
    p('31', T(G(S.cyl(0.0026, 0.0095, 'black', { axis: 'x', seg: 14 }), S.cyl(0.00265, 0.0014, 'inox', { axis: 'x', seg: 14, pos: [0.003, 0, 0] }), tuyau([[0.004, 0, 0], [0.0095, 0, 0], [0.0095, -0.012, -0.004]], 0.0006, 'inox', { rc: 0.002, radial: 6 }), tuyau([[-0.004, 0, 0], [-0.0065, 0, 0], [-0.0065, -0.012, -0.004]], 0.0006, 'inox', { rc: 0.002, radial: 6 })), [X(638), yr + 0.0355, rail + 0.034]), dz(0.12));
    // 32, 33, 34 : convertisseur, fiche à six voies et sa cale ; 38 à 41 : raccords en Y du bus, cales
    p('32', [bloc(cv[0] - 0.0135, cv[0] + 0.0115, Y(1540), Y(1473), zp, zp + 0.028, M.bobine, 0.0025), bloc(cv[0] - 0.016, cv[0] + 0.0125, Y(1546), Y(1540), zp, zp + 0.028, M.bobine, 0.001)], dz(0.12));
    p('33', bloc(cv[0] - 0.0095, cv[0] + 0.0095, Y(1569), Y(1546) - 0.0004, zp + 0.005, zp + 0.023, M.polymereBlanc, 0.0015), [0, -0.04, 0.12]);
    p('34', bloc(cv[0] - 0.006, cv[0] + 0.006, Y(1569) - 0.001, Y(1569) + 0.0004, zp + 0.01, zp + 0.018, 'safety', 0.0003), [0, -0.06, 0.12]);
    p.n('38', y3.map(([x, y, z]) => fondre(bloc(x - 0.0085, x + 0.0085, y - 0.004, y + 0.012, z - 0.006, z + 0.006, M.bobine, 0.002), ...[-0.0105, 0.0105].map((d) => T(bloc(-0.0075, 0.0075, -0.012, 0.0, -0.006, 0.006, M.bobine, 0.0015), [x + d, y - 0.004, z])))), dz(0.1));
    p('39', T(G(bloc(-0.0065, 0.0065, -0.02, 0, -0.0052, 0.0052, M.polymereBlanc, 0.0015), S.cyl(0.003, 0.009, M.chenille, { axis: 'x', seg: 12, pos: [0, -0.022, 0] })), [y3[2][0] + 0.0105, y3[2][1] - 0.0162, y3[2][2]]), [0, -0.05, 0.1]);
    p.n('40', y3.map(([x, y, z]) => bloc(x - 0.0055, x + 0.0055, y + 0.0118, y + 0.0132, z - 0.0035, z + 0.0035, 'safety', 0)), [0, 0.04, 0.1]);
    p.n('41', [[0, -1], [0, 1], [1, -1], [1, 1], [2, -1]].map(([i, s]) => { const [x, y, z] = y3[i]; return bloc(x + s * 0.0105 - 0.005, x + s * 0.0105 + 0.005, y - 0.0174, y - 0.0158, z - 0.0035, z + 0.0035, M.moteurBleu, 0); }), [0, -0.04, 0.1]);
    // écrous et joints des presse-étoupe, à l'intérieur
    const anneau = (q, r, h, y, m, six) => T(six ? S.nut(r * 2.2, h, m) : bague(r * 1.05, r * 0.72, -h / 2, h / 2, m), [q[0], y, q[1]]);
    p.n('27', GL.map((q) => anneau(q, 0.0092, 0.004, -HY + 0.004, M.bobine, true)), [0, 0.03, 0]); p('30', anneau(GG, 0.0142, 0.006, -HY + 0.005, M.bobine, true), [0, 0.03, 0]); p('29', anneau(GG, 0.0165, 0.0018, -HY - 0.0009, 'rubber'), [0, -0.02, 0]);
  }
  p.n('25', GL.map(([x, z]) => ori(G(e ? null : bague(0.0118, 0.0085, 0, 0.0012, 'rubber', 'y'), T(pe(0.0106, M.bobine, e), [0, 0.0012, 0])), [x, -HY, z], [0, -1, 0])), [0, -0.05, 0]);
  p('28', ori(pe(0.0162, M.bobine, e), [GG[0], -HY - (e ? 0 : 0.0018), GG[1]], [0, -1, 0]), [0, -0.05, 0]);
  if (!e) p.n('37', GL.filter((_, i) => i % 6 > 1).map(([x, z]) => S.cyl(0.0041, 0.012, 'white', { seg: 14, pos: [x, -HY - 0.026, z] })), [0, -0.09, 0]);
  p('19', porte(T(imprime('cvjb', 0.087, 0.0375, (g, W, H) => { g.strokeStyle = '#111'; g.lineWidth = H * 0.02; g.strokeRect(H * 0.03, H * 0.03, W - H * 0.06, H - H * 0.06); g.fillStyle = '#111'; g.textAlign = 'center'; g.font = `400 ${H * 0.21}px Arial`; g.fillText('CVJB', W / 2, H * 0.27); g.fillRect(W * 0.23, H * 0.37, W * 0.54, H * 0.015); g.fillText('CAROUSEL VALVE', W / 2, H * 0.62); g.fillText('JUNCTION BOX', W / 2, H * 0.87); }, { fond: '#f4f4f0' }), [0, 0.044, P + 0.0139]), ouv), ouv ? [-0.05, 0, 0.02] : dz(0.05));
  // 23, 24, 21, 22 : câble de 20 po, manchon, prise à quatorze broches
  const c0 = [GG[0], -HY - 0.036, GG[1]], bas = !ouv, bout = bas ? [c0[0], c0[1] - 0.05, -0.2] : [c0[0], c0[1] - 0.24, c0[2]], d = bas ? [0, 0, -1] : [0, -1, 0], av = (l) => V(bout).addScaledVector(V(d), l).toArray();
  p('23', tuyau(bas ? [[c0[0], c0[1], c0[2]], [c0[0], c0[1] - 0.05, c0[2]], bout] : [c0, bout], 0.009, M.bobine, { rc: 0.045, radial: e ? 8 : 18 }), d.map((v) => v * 0.08));
  p('24', ori(S.lathe([[0.0092, -0.004], [0.0108, 0], [0.0108, 0.026], [0.0195, 0.036], [0.0195, 0.062], [0.0168, 0.074], [0.0168, 0.076], [0, 0.076]], 'rubber', { seg: e ? 12 : 32 }), bout, d), d.map((v) => v * 0.14));
  p('21', ori(G(S.lathe([[0, 0.076], [0.0185, 0.076], [0.0185, 0.0885], [0.0205, 0.0885], [0.0205, 0.0915], [0.0178, 0.0915], ...(e ? [] : Array.from({ length: 5 }, (_, i) => [[0.0178, 0.0925 + i * 0.0024], [0.0186, 0.0934 + i * 0.0024], [0.0186, 0.094 + i * 0.0024], [0.0178, 0.0949 + i * 0.0024]]).flat()), [0.0178, 0.105], [0.0172, 0.105], [0.0172, 0.119], [0.0158, 0.119], [0.0158, 0.108], [0, 0.108]], 'castAlu', { seg: e ? 14 : 40 })), bout, d), d.map((v) => v * 0.2));
  if (!e) p.n('22', Array.from({ length: 14 }, (_, i) => { const [r, m, j] = i < 4 ? [0.004, 4, i] : [0.0108, 10, i - 4], a = (j / m) * 2 * PI; return ori(S.cyl(0.0008, 0.009, 'brass', { seg: 8, pos: [Math.cos(a) * r, 0.1115, Math.sin(a) * r] }), bout, d); }), d.map((v) => v * 0.26));
  void disque; void arc;
  return { view: { dir: bas ? [0.6, 0.6, 1] : [0.5, 0.35, 1], prises: { cable: prise(av(0.119), d) } } };
}
