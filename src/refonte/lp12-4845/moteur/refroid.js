// P039, P041, P043 et P045 : radiateur, vase d'expansion et leurs durites (pages 14 à 20). Vu du moteur, les orifices
// d'eau du radiateur sont du côté -Z, ceux de l'air de suralimentation en haut des deux côtés, tous tournés vers le moteur.
import { C, S, G, T, V, PI, tx, ty, bloc, conge, fondre, geoDe, tourne, imprime, pliage, arc, soud, sous, tuyau, gaine, cordePesante } from '../commun.js';
import { visH, rond, ecrou, serie, collier, collierT, cannele, queue, surBout, souple, trace, tube, durite, dresse, manchon, chemin } from './base.js';
import { PRISES } from './prises.js';

const P0 = [-2.5, 1.56, 0], VASE = [-1.9, 1.99, -0.05], ZW = -0.365, ZA = 0.33;
// ---------------------------------------------------------------- P041 : vase d'expansion
export function P041(api) {
  const { part } = api, N = C.noir, L = 0.36;
  const g = [T(tx(conge([[-0.107, 0.012], [0.107, 0.012], [0.107, 0.17, 0.018], [-0.107, 0.17, 0.018]], 0, 5), 0.712, N), [0, 0, 0])];
  // Joues à pied plié et percé (dessin), cordons, goulot, douilles des orifices, tubulure d'appoint.
  for (const s of [-1, 1]) g.push(tx(conge([[-0.115, 0], [0.115, 0], [0.115, 0.176, 0.02], [-0.115, 0.176, 0.02]], 0), 0.0045, N, { x: s * (L - 0.0022) }), bloc(s > 0 ? 0.302 : -0.36, s > 0 ? 0.36 : -0.302, 0, 0.0045, -0.115, 0.115, N), soud([[s * 0.3545, 0.015, -0.1085], [s * 0.3545, 0.16, -0.1085]], 0.006, N));
  const trous = [[0.332, 0.137], [0.332, 0.06], [0.279, 0.137], [-0.268, 0.137], [-0.326, 0.137]];
  for (const [x, y] of trous) g.push(T(tourne([[0.0062, 0], [0.0125, 0], [0.0125, 0.0075], [0.0062, 0.0075]], N, 'z', undefined, 18), [x, y, -0.1065], [0, PI, 0]));
  g.push(T(tourne([[0, 0], [0.034, 0], [0.034, 0.012], [0, 0.012]], N, 'z', undefined, 26), [0.171, 0.115, -0.106], [0, PI, 0]));
  g.push(T(tourne([[0, 0], [0.0145, 0], [0.0145, 0.031], [0.0095, 0.031], [0.0095, 0.002], [0, 0.002]], N, 'z', undefined, 20), [-0.249, 0.032, -0.1065], [0, PI, 0]), tourne([[0, 0.17], [0.027, 0.17], [0.027, 0.1755], [0, 0.1755]], N, 'y', [0, 0, 0], 26));
  const o = fondre(...g);
  // Étiquette rouge du liquide de refroidissement (photo).
  o.add(T(imprime('coolant', 0.125, 0.05, (c, W, H) => {
    c.strokeStyle = '#f3efe8'; c.lineWidth = H * 0.05; c.strokeRect(H * 0.08, H * 0.08, W - H * 0.16, H - H * 0.16);
    c.beginPath(); c.arc(W * 0.18, H * 0.54, H * 0.24, 0, 7); c.stroke(); c.strokeRect(W * 0.18 - H * 0.12, H * 0.2, H * 0.24, H * 0.1);
    c.fillStyle = '#f3efe8'; c.textAlign = 'center'; c.font = `700 ${H * 0.17}px Arial`; ['ENGINE', 'COOLANT', '50/50', 'WATER/GLYCOL'].forEach((t, i) => c.fillText(t, W * 0.64, H * (0.27 + i * 0.2)));
  }, { fond: '#b51f22' }), [0.045, 0.085, -0.1075], [0, PI, 0]));
  part('1', o, [0, 0, 0]);
  // Voyant 1 1/2 NPT : gros six-pans zingué, verre et niveau vert.
  part('2', T(fondre(T(S.lathe([[0.017, 0], [0.0265, 0], [0.0285, 0.003], [0.0285, 0.015], [0.0255, 0.018], [0.017, 0.018]], 'zinc', { seg: 6, axis: 'z' })), tourne([[0, 0.008], [0.018, 0.008], [0.018, 0.0095], [0, 0.0095]], 'chrome', 'z', undefined, 26), T(S.extrude(arc(0, 0, 0.0168, 195, 345, 12), 0.001, 'green'), [0, 0, 0.0099])), [0.171, 0.115, -0.118], [0, PI, 0]), [0, 0, -0.12]);
  part('3', fondre(tourne([[0, 0.1755], [0.0335, 0.1755], [0.0345, 0.178], [0.0345, 0.185], [0.031, 0.188], [0.022, 0.189], [0.02, 0.1915], [0, 0.1915]], 'zinc', 'y', undefined, 30), T(S.box(0.085, 0.0018, 0.014, 'zinc'), [0, 0.1885, 0], [0, 0.35, 0])), [0, 0.12, 0]);
  serie(api, '4', trous.slice(1).map(([x, y]) => T(tourne([[0, 0], [0.0062, 0], [0.0062, 0.005], [0.0042, 0.005], [0.0042, 0.003], [0, 0.003]], 'zinc', 'z', undefined, 14), [x, y, -0.113], [0, PI, 0])), [0, 0, -0.1]);
  return { view: { dir: [0.45, 0.5, -1] } };
}

// ---------------------------------------------------------------- P043 : radiateur, carénage, anneau et grille
export function P043(api) {
  const { part } = api, N = C.noir, g = [];
  // Faisceau : ailettes en lamelles des deux faces, collecteurs latéraux à trois étages, retour des tôles.
  g.push(bloc(0.0, 0.085, -0.325, 0.325, -0.315, 0.315, 'darkSteel'));
  for (let i = 0; i < 40; i++) { const y = -0.317 + (i * 0.634) / 39; g.push(T(S.box(0.09, 0.0035, 0.628, N), [0.0425, y, 0])); }
  for (const y of [-1, 1]) g.push(bloc(-0.016, 0.095, y > 0 ? 0.33 : -0.338, y > 0 ? 0.338 : -0.33, -0.32, 0.32, N), bloc(-0.017, -0.011, y > 0 ? 0.305 : -0.345, y > 0 ? 0.345 : -0.305, -0.32, 0.32, N), bloc(0.089, 0.095, y > 0 ? 0.3 : -0.345, y > 0 ? 0.345 : -0.3, -0.32, 0.32, N));
  for (const s of [-1, 1]) {
    const t = (y0, y1, z1, x0, x1) => { g.push(T(ty(conge([[x0, s * 0.316], [x1, s * 0.316], [x1, s * z1, 0.022], [x0, s * z1, 0.022]], 0), y1 - y0, N, { bevel: 0.002 }), [0, (y0 + y1) / 2, 0])); };
    t(0.135, 0.348, 0.42, -0.015, 0.088); t(-0.13, 0.135, 0.4, 0.0, 0.07); t(-0.348, -0.13, 0.42, -0.015, 0.088);
    for (const y of [0.135, -0.13, -0.346]) g.push(T(ty(conge([[-0.02, s * 0.316], [0.094, s * 0.316], [0.094, s * 0.4245, 0.022], [-0.02, s * 0.4245, 0.022]], 0), 0.005, N), [0, y, 0]));
    g.push(tube([[0.08, 0.26, s * ZA], [0.17, 0.26, s * ZA]], 0.0318, N, { bords: [false, true] }), T(tourne([[0.032, 0], [0.043, 0], [0.034, 0.008]], N, 'x', undefined, 24), [0.088, 0.26, s * ZA]));
    for (const y of [0.165, -0.32]) g.push(visH([0.089, y, s * 0.395], [1, 0, 0], 0.014, 0.004));
  }
  // Entrée d'eau à mi-hauteur, sortie en bas avec son petit piquage d'appoint, côté -Z.
  g.push(tube([[0.065, -0.07, ZW], [0.165, -0.07, ZW]], 0.0255, N, { bords: [false, true] }), tube([[0.08, -0.297, ZW], [0.185, -0.297, ZW]], 0.0255, N, { bords: [false, true] }));
  g.push(tube([[0.118, -0.285, ZW], [0.151, -0.235, ZW - 0.012]], 0.0125, N, { bords: [false, true], radial: 14 }));
  part('1', fondre(...g), [0, 0, 0]);
  // Carénage : caisson de tôle ouvert au cercle de l'anneau.
  const cerc = (R, n = 40) => Array.from({ length: n }, (_, i) => [Math.cos((-i * 2 * PI) / n) * R, Math.sin((-i * 2 * PI) / n) * R]);
  part('2', fondre(tx([[-0.317, -0.317], [0.317, -0.317], [0.317, 0.317], [-0.317, 0.317]], 0.003, N, { x: 0.1485, trous: [cerc(0.297)] }), ...[-1, 1].flatMap((s) => [bloc(0.09, 0.15, s > 0 ? 0.314 : -0.317, s > 0 ? 0.317 : -0.314, -0.317, 0.317, N), bloc(0.09, 0.15, -0.317, 0.317, s > 0 ? 0.314 : -0.317, s > 0 ? 0.317 : -0.314, N)])), [0.15, 0, 0]);
  // Anneau : plaque octogonale à boutonnières, virole autour des pales.
  const oct = [[-0.31, -0.2], [-0.2, -0.31], [0.2, -0.31], [0.31, -0.2], [0.31, 0.2], [0.2, 0.31], [-0.2, 0.31], [-0.31, 0.2]], fente = (z, y, v) => { const [a, b] = v ? [0.005, 0.022] : [0.022, 0.005]; return [[z - a, y - b], [z - a, y + b], [z + a, y + b], [z + a, y - b]]; };
  part('3', fondre(tx(oct, 0.004, N, { x: 0.152, trous: [cerc(0.291), ...[-1, 1].flatMap((s) => [fente(s * 0.285, 0.15, 1), fente(s * 0.285, -0.15, 1), fente(0.14, s * 0.3, 0), fente(-0.14, s * 0.3, 0)])] }), tourne([[0.287, 0.15], [0.291, 0.15], [0.291, 0.218], [0.296, 0.224], [0.292, 0.226], [0.287, 0.219], [0.287, 0.15]], N, 'x', undefined, 56)), [0.3, 0, 0]);
  part('4', grille(N), [0.45, 0, 0]);
  // Huit vis de l'anneau sur les flancs du radiateur, seize autour de la grille et de l'anneau.
  const v5 = [-1, 1].flatMap((s) => [-0.21, -0.07, 0.07, 0.21].map((y) => [y, s]));
  serie(api, '6', [...v5.map(([y, s]) => rond([0.12, y, s * 0.317], [0, 0, s], 0.0102, 0.002, 0.0052)), ...a16().map(([y, z]) => rond([0.154, y, z], [1, 0, 0], 0.0102, 0.002, 0.0052))], (i) => (i < 8 ? [0.15, 0, v5[i][1] * 0.12] : [0.5, 0, 0]));
  serie(api, '5', v5.map(([y, s]) => visH([0.12, y, s * 0.319], [0, 0, s], 0.0095, 0.019)), (i) => [0.15, 0, v5[i][1] * 0.16]);
  serie(api, '7', a16().map(([y, z]) => visH([0.156, y, z], [1, 0, 0], 0.0095, 0.021)), [0.56, 0, 0]);
  return { view: { dir: [1, 0.55, -0.75] } };
}
const a16 = () => Array.from({ length: 16 }, (_, i) => { const a = ((i + 0.5) * PI) / 8; return [Math.cos(a) * 0.303, Math.sin(a) * 0.303]; });
/** Grille de fil : couronnes ouvertes en U vers le bas (moyeu et courroies), rayons et pattes percées. */
function grille(m) {
  const o = [], w = 0.125, x = (r) => 0.2275 + 0.018 * Math.sqrt(Math.max(0, 1 - (r / 0.3) ** 2));
  const n = 13;
  for (let i = 0; i < n; i++) {
    const r = 0.132 + (i * 0.158) / (n - 1), a0 = Math.asin(Math.min(1, w / r)), pts = [];
    const k = 40; for (let j = 0; j <= k; j++) { const a = -PI + a0 + ((2 * PI - 2 * a0) * j) / k; pts.push(V([x(r), Math.cos(a) * r, Math.sin(a) * r])); }
    o.push(manchon(pts, i === n - 1 ? 0.0032 : 0.0021, m, { radial: 5 }));
  }
  for (const s of [-1, 1]) o.push(S.rod([x(0.14) - 0.003, -0.05, s * w], [x(0.28) - 0.002, -0.262, s * w], 0.003, m, 7));
  for (let i = 0; i < 9; i++) { const a = (-132 + i * 33) * (PI / 180), p = (r, d = 0) => [x(r) - 0.004 - d, Math.cos(a) * r, Math.sin(a) * r]; o.push(S.rod(p(0.13), p(0.292), 0.0026, m, 6)); }
  for (let i = 0; i < 16; i += 2) { const a = ((i + 0.5) * PI) / 8, c = Math.cos(a), s = Math.sin(a); o.push(S.rod([0.222, c * 0.29, s * 0.29], [0.158, c * 0.3, s * 0.3], 0.0028, m, 6)); }
  return fondre(...o);
}

// ---------------------------------------------------------------- P045 : boyaux du vase d'expansion
export function P045(api) {
  const { part } = api, dz = [0, 0, -1], pv = PRISES.P041;
  const vers = (p) => p.clone().add(V(VASE));
  // Évent : du vase au piquage du connecteur 11 ; passe le toit par une rondelle de caoutchouc.
  const e = vers(pv.event.p), pe = e.toArray(), ce = [pe[0], pe[1], pe[2] - 0.026];
  const pc = [-2.28, 1.934, -0.172], cc = [-2.28, 1.9545, -0.172];
  const mam = (p, d) => dresse(mamelon(), 'brass', p, d);
  serie(api, '6', [mam(pe, dz), mam(pc, [0, 1, 0])], [0, 0.08, -0.15]);
  serie(api, '5', [cannele([pe[0], pe[1], pe[2] - 0.0195], dz, 0.0092, 'brass'), cannele([pc[0], pc[1] + 0.0195, pc[2]], [0, 1, 0], 0.0092, 'brass')], [0, 0.12, -0.22]);
  const A = queue([pe[0], pe[1], pe[2] - 0.0195], dz), B = queue([pc[0], pc[1] + 0.0195, pc[2]], [0, 1, 0]);
  const cais = [-2.262, -1.538, 1.985, 2.172, -0.17, 0.07], prec = [-2.09, -1.81, 1.86, 2.11, -0.92, -0.64];
  const guide = G(T(tourne([[0.0135, -0.007], [0.026, -0.007], [0.026, -0.002], [0.021, 0], [0.026, 0.002], [0.026, 0.007], [0.0135, 0.007]], 'rubber', 'y', undefined, 24), [-2.28, 1.99, -0.172]));
  // Pendu devant le vase, puis descente arrondie à travers le toit jusqu'au connecteur.
  // Départ : quart de tour souple devant le vase (rayon d'environ 60 mm), le boyau revient ensuite contre la tôle.
  const q0 = A.p.clone().addScaledVector(A.d, 0.012), q1 = q0.clone().addScaledVector(A.d, 0.078), q2 = q1.clone().add(V([-0.082, 0.004, 0]));
  const depart = [A.p, ...new QuadraticBezierCurve3(q0, q1, q2).getPoints(7)];
  const M = [-2.13, 2.12, -0.21], pend = cordePesante({ p: q2, d: V([-1, 0.05, 0]) }, { p: V(M), d: V([1, 0.05, 0]) }, 0.0132, { sol: false, mou: 1.0, tours: 70, courbe: 8, boites: [cais, prec], via: [[-1.8, 2.14, -0.25], [-1.95, 2.13, -0.225]] });
  const fin = chemin([M, [-2.28, 2.113, -0.196], B.p.toArray()], 0.085, 0.02).slice(1);
  part('1', G(gaine([...depart, ...pend.slice(1), ...fin], 0.0132, 'hose', { radial: 12, pas: 2.6 }), guide), [0, 0.2, -0.2]);
  serie(api, '4', [A, B].map((q) => collier(surBout(q), q.d, 0.0137, { w: 0.011, a: 2 })), [0, 0.16, -0.25]);
  void ce; void cc;
  // Appoint : tubulure basse du vase vers le petit piquage de la sortie basse du radiateur.
  const a = vers(pv.appoint.p).toArray(), h1 = [a[0], a[1], a[2] - 0.045];
  part('8', fondre(dresse(S.lathe([[0, -0.006], [0.0095, -0.006], [0.0095, 0], [0.0175, 0.001], [0.0175, 0.014], [0.0135, 0.016], [0.0135, 0.022], [0, 0.022]], 'zinc', { seg: 6 }), 'zinc', a, dz)), [0, 0, -0.12]);
  part('7', cannele([a[0], a[1], a[2] - 0.021], dz, 0.0125), [0, 0, -0.2]);
  const D = queue([a[0], a[1], a[2] - 0.021], dz), f = V(P0).add(V([0.151, -0.235, ZW - 0.012])), df = V([0.033, 0.05, -0.012]).normalize(), E = { p: f.clone().addScaledVector(df, -0.022), d: df };
  part('2', G(dresse(S.lathe([[0, 0.02], [0.0125, 0.02], [0.0125, 0], [0.0172, 0]], 'rubber', { seg: 12 }), 'rubber', E.p, E.d), trace(D, E, 0.0172, { ref: 'P045/2', sol: false, mou: 1.0, m: 'rubber', tours: 160, courbe: 5, via: [[-2.15, 1.98, -0.277], [-2.158, 1.9, -0.345], [-2.19, 1.72, -0.425], [-2.2, 1.52, -0.425], [-2.24, 1.41, -0.4]], colliers: [[-2.185, 1.75, -0.425]], boites: [[-2.45, -2.255, 1.2, 1.9, -0.335, 0.34]] })), [0, 0, -0.25]);
  serie(api, '3', [D, E].map((q) => collier(surBout(q), q.d, 0.0177, { a: 1 })), [0, 0, -0.3]);
  return { view: { dir: [0.7, 0.45, -1] } };
}
let mg; const mamelon = () => (mg ||= geoDe(S.lathe([[0, -0.006], [0.0068, -0.006], [0.0068, 0], [0.0105, 0.001], [0.0105, 0.009], [0.0072, 0.01], [0.0072, 0.021], [0, 0.021]], "zinc", { seg: 6 })));

// ---------------------------------------------------------------- P039 : installation du radiateur
/** Ventilateur aspirant 22 po : moyeu d'aluminium, six pales vrillées. */
function ventilateur() {
  const o = [T(tourne([[0, -2.332], [0.04, -2.332], [0.075, -2.326], [0.098, -2.31], [0.104, -2.29], [0.09, -2.28], [0, -2.279]], C.noir, 'x', undefined, 40), [0, 1.56, 0])];
  for (let i = 0; i < 6; i++) {
    const p = conge([[-0.052, 0.085], [0.052, 0.085], [0.078, 0.262, 0.02], [0.045, 0.274], [-0.05, 0.271], [-0.072, 0.25, 0.02]], 0);
    const b = T(ty(p.map(([a, r]) => [a, r]), 0.004, C.noir, { bevel: 0.0008 }), [0, 0, 0], null);
    // Pale : plan (x, z) incliné autour de son axe radial.
    const q = G(G(b)); q.children[0].rotation.set(PI / 2, 0, 0); const r = G(q); q.rotation.set(0, PI / 2 - 0.52, 0); const u = G(r); u.rotation.x = (i * PI) / 3 + 0.2; o.push(T(G(u), [-2.303, 1.56, 0]));
  }
  o.push(...arc(1.56, 0, 0.044, 0, 288, 4).map(([y, z]) => visH([-2.3318, y, z], [-1, 0, 0], 0.01, 0.01)));
  return fondre(...o);
}
/** Durite bosselée (« hump hose ») : deux manches et une bosse. */
const bosse = (a, b, r) => { const A = V(a), B = V(b), L = A.distanceTo(B), d = B.clone().sub(A).normalize(); const o = S.lathe([[r * 0.8, 0], [r, 0], [r, L * 0.34], [r + 0.004, L * 0.4], [r + 0.007, L * 0.5], [r + 0.004, L * 0.6], [r, L * 0.66], [r, L], [r * 0.8, L]], 'rubber', { seg: 30 }); return dresse(o, 'rubber', A, d); };
export { bosse };

export function P039(api) {
  const { part } = api, J = 'rubber', Y = 1.908, rE = 0.0295;
  part('21', sous(api, 'P043', P0), [-0.4, 0, 0]);
  part('20', sous(api, 'P041', VASE), [0, 0.4, 0]);
  part('31', sous(api, 'P045'), [0, 0.2, -0.3]);
  part('24', ventilateur(), [0.1, 0, 0]);
  // Sellette du bas et étrier du haut : plats pliés, silentblocs de part et d'autre.
  part('5', fondre(T(tx(pliage([[-0.56, 1.079], [-0.462, 1.079], [-0.44, 1.1765], [0.44, 1.1765], [0.462, 1.079], [0.56, 1.079]], 0.0105, 0.022), 0.15, C.noir), [-2.45, 0, 0])), [-0.4, -0.25, 0]);
  part('4', fondre(T(tx(pliage([[-0.42, 1.943], [-0.285, 1.943], [-0.225, 1.969], [0.225, 1.969], [0.285, 1.943], [0.42, 1.943]], 0.0095, 0.02), 0.11, C.noir), [-2.45, 0, 0])), [-0.4, 0.25, 0]);
  const coins = [-2.475, -2.425].flatMap((x) => [-0.34, 0.34].map((z) => [x, z]));
  const sb = (y) => T(tourne([[0.0068, 0], [0.018, 0], [0.021, 0.004], [0.021, 0.018], [0.018, 0.022], [0.0068, 0.022]], 'rubber', 'y', undefined, 22), y);
  serie(api, '26', [...coins.map(([x, z]) => sb([x, 1.913, z])), ...coins.map(([x, z]) => sb([x, 1.185, z]))], (i) => [-0.4, i < 4 ? 0.14 : -0.14, 0]);
  serie(api, '30', coins.flatMap(([x, z]) => [rond([x, 1.9105, z], [0, 1, 0], 0.023, 0.0025, 0.007), rond([x, 1.948, z], [0, 1, 0], 0.023, 0.0025, 0.007)]).concat(coins.flatMap(([x, z]) => [rond([x, 1.2095, z], [0, -1, 0], 0.023, 0.0025, 0.007), rond([x, 1.171, z], [0, -1, 0], 0.023, 0.0025, 0.007)])), (i) => [-0.4, i < 8 ? (i % 2 ? 0.32 : 0.1) : i % 2 ? -0.32 : -0.1, 0]);
  serie(api, '18', coins.map(([x, z]) => visH([x, 1.9505, z], [0, 1, 0], 0.0127, 0.0635)), [-0.4, 0.38, 0]);
  const toit = [-2.48, -2.42].flatMap((x) => [-0.1, 0.1].map((z) => [x, z])), pied = [-2.49, -2.41].flatMap((x) => [-0.515, 0.515].map((z) => [x, z]));
  serie(api, '17', [...toit.map(([x, z]) => visH([x, 1.9945, z], [0, 1, 0], 0.0127, 0.051)), ...pied.map(([x, z]) => visH([x, 1.0868, z], [0, 1, 0], 0.0127, 0.051)), ...coins.map(([x, z]) => visH([x, 1.1685, z], [0, -1, 0], 0.0127, 0.051))], (i) => [-0.4, i < 4 ? 0.45 : i < 8 ? -0.18 : -0.4, 0]);
  serie(api, '13', [...toit.flatMap(([x, z]) => [rond([x, 1.992, z], [0, 1, 0], 0.013, 0.0025, 0.0067), rond([x, 1.9642, z], [0, -1, 0], 0.013, 0.0025, 0.0067)]), ...pied.map(([x, z]) => rond([x, 1.0843, z], [0, 1, 0], 0.013, 0.0025, 0.0067))], (i) => [-0.4, i < 8 ? (i % 2 ? 0.2 : 0.42) : -0.2, 0]);
  serie(api, '15', toit.map(([x, z]) => ecrou([x, 1.9617, z], [0, -1, 0], 0.0127)), [-0.4, 0.16, 0]);
  // ---- Eau, du thermostat au radiateur : 3, connecteur 11 (évent), 6, connecteur 12, 7.
  part('3', durite([[-2.205, 1.843, 0], [-2.205, Y, 0], [-2.28, Y, -0.06], [-2.28, Y, -0.148]], rE, { rc: 0.052 }), [0.05, 0.12, 0.05]);
  part('11', fondre(tube([[-2.28, Y, -0.118], [-2.28, Y, -0.226]], 0.0255, C.noir), T(S.cyl(0.0095, 0.02, C.noir, { seg: 14 }), [-2.28, 1.9315, -0.172])), [0.05, 0.12, 0]);
  part('6', durite([[-2.28, Y, -0.196], [-2.28, 1.902, -0.396], [-2.28, 1.695, -0.4]], rE, { rc: 0.085 }), [0.05, 0.12, -0.12]);
  const c12a = [[-2.28, 1.72, -0.4], [-2.28, 1.6, -0.4]];
  part('7', durite([[-2.28, 1.625, -0.4], [-2.28, 1.49, -0.392], [-2.362, 1.49, ZW]], rE, { rc: 0.062 }), [0.05, 0, -0.12]);
  // Retour, du bas du radiateur à la pompe : 8, connecteur 12, 10.
  part('8', durite([[-2.342, 1.263, ZW], [-2.262, 1.258, ZW], [-2.285, 1.195, -0.27], [-2.285, 1.192, -0.032]], rE, { rc: 0.058 }), [0.05, -0.12, -0.05]);
  serie(api, '12', [tube(c12a, 0.0255, C.noir), tube([[-2.285, 1.192, -0.058], [-2.285, 1.19, 0.058]], 0.0255, C.noir)], (i) => (i ? [0.05, -0.16, 0] : [0.05, 0.02, -0.12]));
  part('10', durite([[-2.285, 1.19, 0.032], [-2.28, 1.187, 0.388], [-2.28, 1.413, 0.388]], rE, { rc: 0.07 }), [0.05, -0.12, 0.05]);
  const X = [1, 0, 0], Yv = [0, 1, 0], Zv = [0, 0, 1], q = rE + 0.0004;
  serie(api, '28', [collier([-2.205, 1.858, 0], Yv, q, { a: 1.2 }), collier([-2.28, Y, -0.138], Zv, q, { a: -0.5 }), collier([-2.28, Y, -0.206], Zv, q, { a: -0.5 }), collier([-2.28, 1.706, -0.4], Yv, q, { a: -0.8 }), collier([-2.28, 1.612, -0.4], Yv, q, { a: -0.8 }), collier([-2.28, 1.66, -0.4], Yv, 0.0262, { a: 0.6 }),
    collier([-2.35, 1.49, ZW], X, q, { a: 0.8 }), collier([-2.33, 1.2628, ZW], X, q, { a: 0.8 }), collier([-2.285, 1.192, -0.043], Zv, q, { a: 0.9 }), collier([-2.285, 1.19, 0.043], Zv, q, { a: 0.9 })], [0.1, 0.02, -0.05]);
  part('27', collier([-2.28, 1.401, 0.388], Yv, q, { a: 1.5 }), [0.05, 0.06, 0.08]);
  // ---- Air de suralimentation : turbo, connecteur 2, tuyau 9, bosse 23 ; bosse 23, tuyau 1, coude 25, collecteur.
  const y9 = 1.921, za = 1.82;
  part('9', fondre(tube([[-1.652, 1.772, -0.2], [-1.652, y9, -0.2], [-2.105, y9, -0.2], [-2.17, za, -ZA], [-2.29, za, -ZA]], 0.0255, C.noir, { rc: 0.065 })), [0.12, 0.2, 0]);
  part('2', durite([[-1.652, 1.722, -0.2125], [-1.652, 1.745, -0.2], [-1.652, 1.808, -0.2]], 0.0285, { rc: 0.03 }), [0.12, 0.12, 0]);
  serie(api, '22', [collier([-1.652, 1.736, -0.2055], [0, 1, 0.5], 0.0289, { a: 3.4 }), collier([-1.652, 1.796, -0.2], Yv, 0.0289, { a: 3.4 })], [0.12, 0.14, -0.06]);
  part('1', fondre(tube([[-2.29, za, ZA], [-2.2, za, ZA], [-2.05, 1.86, 0.27], [-1.8, 1.945, 0.2], [-1.695, 1.945, 0.19]], 0.0285, C.noir, { rc: 0.09 })), [0.12, 0.2, 0.05]);
  part('25', manchon(chemin([[-1.735, 1.945, 0.192], [-1.6, 1.945, 0.185], [-1.6, 1.873, 0.185]], 0.052, 0.008), (s, a) => 0.0322 + 0.0045 * Math.exp(-(((s - 0.085) / 0.032) ** 2)), J, { radial: 22 }), [0.12, 0.26, 0.05]);
  serie(api, '34', [collierT([-1.72, 1.945, 0.1915], X, 0.0324, { w: 0.014, a: 1.3 }), collierT([-1.6, 1.884, 0.185], Yv, 0.0324, { w: 0.014, a: 0.2 })], [0.12, 0.3, 0.08]);
  serie(api, '23', [bosse([-2.373, za, ZA], [-2.253, za, ZA], 0.0355), bosse([-2.373, za, -ZA], [-2.253, za, -ZA], 0.0355)], (i) => [0, 0.1, i ? -0.1 : 0.1]);
  serie(api, '19', [ZA, -ZA].flatMap((z) => [-2.358, -2.268].map((x) => collierT([x, za, z], X, 0.0358, { w: 0.016, a: z > 0 ? 1.4 : 1.4 }))), (i) => [0.05, 0.14, i < 2 ? 0.12 : -0.12]);
  // Patte perforée du connecteur 12 vers la paroi de la cabine, deux vis (16) et écrous (33).
  part('32', patte([-2.28, 1.66, -0.4265], [-2.28, 1.672, -0.452], [-2.28, 1.75, -0.466], 3), [0.05, 0.02, -0.2]);
  const h32 = [1.709, 1.736].map((y) => [-2.28, y, -0.4588 - (y - 1.709) * 0.18]), n = [0, 0.18, 0.98];
  const fix = [-1.571, -2.229].flatMap((x) => [-0.127, 0.027].map((z) => [x, z]));
  serie(api, '16', [...h32.map((p) => visH([p[0], p[1], p[2] + 0.0043], n, 0.0095, 0.026)), ...fix.map(([x, z]) => visH([x, 1.9965, z], Yv, 0.0095, 0.026))], (i) => (i < 2 ? [0.05, 0.02, -0.14] : [0, 0.5, 0]));
  serie(api, '14', [...h32.flatMap((p) => [rond([p[0], p[1], p[2] + 0.0023], n, 0.0102, 0.002, 0.0052), rond([p[0], p[1] - 0.0015, p[2] - 0.0098], n.map((v) => -v), 0.0102, 0.002, 0.0052)]), ...fix.map(([x, z]) => rond([x, 1.9945, z], Yv, 0.0102, 0.002, 0.0052))], (i) => (i < 4 ? [0.05, 0.02, i % 2 ? -0.24 : -0.16] : [0, 0.46, 0]));
  serie(api, '33', h32.map((p) => ecrou([p[0], p[1] - 0.002, p[2] - 0.0118], n.map((v) => -v), 0.0095)), [0.05, 0.02, -0.28]);
  // 29 : liquide de refroidissement (28 L), le niveau se voit au voyant du vase.
  part('29', bloc(-1.735, -1.723, 2.09, 2.098, -0.1702, -0.1698, 'green'), [0, 0.4, -0.05]);
  return { view: { dir: [1, 0.4, -0.55] } };
}
/** Patte de suspension 1005918 : plat plié et perforé, oreille serrée par le collier. a : collier, b : pli, c : bout haut. */
export function patte(a, b, c, trous = 6, m = C.noir) {
  const A = V(a), B = V(b), D = V(c), u = D.clone().sub(B), L = u.length(), e = u.clone().normalize();
  const w = 0.026, t = 0.0045, larg = new THREEV(e, A.clone().sub(B));
  const o = [plat(A, B, larg.x, w, t, m, []), plat(B, D, larg.x, w, t, m, Array.from({ length: trous }, (_, i) => L * ((i + 1) / (trous + 0.6))))];
  return fondre(...o);
}
class THREEV { constructor(e, f) { this.x = V(e).cross(V(f)).normalize(); } }
function plat(p, q, wv, w, t, m, trous) {
  const d = V(q).sub(p), L = d.length(), y = d.normalize(), x = V(wv).clone().addScaledVector(y, -V(wv).dot(y)).normalize(), z = x.clone().cross(y);
  const o = S.extrude([[-w / 2, 0], [w / 2, 0], [w / 2, L - 0.006], [w / 2 - 0.006, L], [-w / 2 + 0.006, L], [-w / 2, L - 0.006]], t, m, { holes: trous.map((s) => Array.from({ length: 10 }, (_, i) => [0.0055 * Math.cos((-i * PI) / 5), s + 0.0055 * Math.sin((-i * PI) / 5)])) });
  const g = G(o); g.quaternion.setFromRotationMatrix(V([0, 0, 0]).constructor && matr(x, y, z)); g.position.copy(p); return g;
}
import { Matrix4, QuadraticBezierCurve3 } from 'three';
const matr = (x, y, z) => new Matrix4().makeBasis(x, y, z);
void bloc; void tuyau;
