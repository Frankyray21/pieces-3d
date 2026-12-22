// P288 : toit FOPS sur son caisson. Origine : milieu du dessous de la semelle ; X vers l'avant de la machine, Z vers la droite.
// P286 : la cabine soudée et son toit, dans le repère de la machine (sol, milieu des essieux).
import { S, G, T, P, V, PI, THREE, fondre, mat, tole, conge, arrondi, rect, cylE, soud, bloc, disque, bague, lot, boulon, rond, poser, prisesDe, collecte, mem, hss, oreille, repere, pose } from './base.js';
import { caisse } from './caisse.js';

export const TOIT = [-0.771, 1.534, 0.885]; // place dans la machine
export const BAISSE = 0.076;               // montants rentrés d'un cran (P010) ; le dessin P288 les montre sortis
const R = 'rougeMRI', XM = 0.225;
export const VERIN = { bas: [XM, 0.103, 0], haut: [XM, 0.613 - BAISSE, 0] };

/** Coque du toit : dessus cintré selon X, bords et angles roulés, jupe ; contour convexe [x, z] (sens direct). */
function coque(pts, haut, bas, ro, n) {
  const ay = pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? pts : pts.slice().reverse();
  const xs = Array.from({ length: n.bandes - 1 }, (_, i) => -0.362 + ((i + 1) * 1.012) / n.bandes);
  const retrait = (d) => { // contour rentré de d, coins arrondis, sommets ajoutés à chaque bande
    const L = ay.map((p, i) => { const q = ay[(i + 1) % ay.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return { p: [p[0] - u[1] * d, p[1] + u[0] * d], u }; });
    return arrondi(L.map((b, i) => { const a = L[(i + L.length - 1) % L.length], det = a.u[0] * b.u[1] - a.u[1] * b.u[0], t = ((b.p[0] - a.p[0]) * b.u[1] - (b.p[1] - a.p[1]) * b.u[0]) / det; return [a.p[0] + a.u[0] * t, a.p[1] + a.u[1] * t]; }), Math.max(0.045 - d, 0.004), n.coin);
  };
  const N0 = retrait(0).length, anneaux = [];
  anneaux.push([retrait(0), (x) => bas(x)]);
  for (let i = 0; i <= n.arc; i++) { const a = (i / n.arc) * (PI / 2); anneaux.push([retrait(ro * (1 - Math.cos(a))), (x) => haut(x) - ro * (1 - Math.sin(a))]); }
  const pos = [], tri = (a, b, c) => pos.push(...a, ...b, ...c);
  const A = anneaux.map(([c, f]) => c.map(([x, z]) => [x, f(x), z]));
  for (let k = 0; k + 1 < A.length; k++) for (let i = 0; i < N0; i++) {
    // les longs côtés suivent la courbure : on les coupe aux bandes
    const j = (i + 1) % N0, a = A[k][i], b = A[k][j], c = A[k + 1][j], d = A[k + 1][i], m = Math.max(1, Math.round(Math.abs(b[0] - a[0]) / 0.09));
    const mi = (p, q, t, f) => { const x = p[0] + (q[0] - p[0]) * t; return [x, f(x), p[2] + (q[2] - p[2]) * t]; };
    for (let s = 0; s < m; s++) { const p1 = mi(a, b, s / m, anneaux[k][1]), p2 = mi(a, b, (s + 1) / m, anneaux[k][1]), p3 = mi(d, c, (s + 1) / m, anneaux[k + 1][1]), p4 = mi(d, c, s / m, anneaux[k + 1][1]); tri(p1, p3, p2); tri(p1, p4, p3); }
  }
  const nDessus = pos.length / 3;
  // dessus par bandes en x
  const T0 = retrait(ro - 0.0015), coupe = (x) => { const v = []; T0.forEach((p, i) => { const q = T0[(i + 1) % T0.length]; if ((p[0] - x) * (q[0] - x) <= 0 && p[0] !== q[0]) v.push(p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0])); }); return [Math.min(...v), Math.max(...v)]; };
  const xmin = Math.min(...T0.map((p) => p[0])) + 1e-5, xmax = Math.max(...T0.map((p) => p[0])) - 1e-5;
  const st = [xmin, xmin + 0.012, xmin + 0.03, ...xs.filter((x) => x > xmin + 0.04 && x < xmax - 0.04), xmax - 0.03, xmax - 0.012, xmax];
  for (const p of T0) if (!st.some((x) => Math.abs(x - p[0]) < 0.004)) st.push(p[0]); st.sort((a, b) => a - b);
  for (let i = 0; i + 1 < st.length; i++) { const [a, b] = [st[i], st[i + 1]], [z0, z1] = coupe(a), [w0, w1] = coupe(b), ya = haut(a), yb = haut(b); tri([a, ya, z0], [a, ya, z1], [b, yb, w1]); tri([a, ya, z0], [b, yb, w1], [b, yb, w0]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.userData.dessus = [nDessus, haut];
  return g;
}
/** Épaisseur : la même peau, rentrée et retournée. */
// Le dessus garde sa propre normale (celle de la courbe) : lissée avec les bords roulés, la tôle paraissait gonflée comme un coussin.
function peau(g, m) {
  const [n0, haut] = g.userData.dessus || [], h = S.creaseNormals(g, 0.6);
  if (n0) { const P = h.attributes.position, N = h.attributes.normal; for (let i = n0; i < P.count; i++) { const x = P.getX(i), d = (haut(x + 0.002) - haut(x - 0.002)) / 0.004, l = Math.hypot(d, 1), s = N.getY(i) < 0 ? -1 : 1; N.setXYZ(i, (-d / l) * s, s / l, 0); } }
  return new THREE.Mesh(h, mat(m));
}
function interieur(g, m) {
  const p = g.attributes.position.array.slice(); for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(p, 3)); q.userData.dessus = g.userData.dessus; return peau(q, m);
}

export function P288(api, { ensemble: e = false } = {}) {
  const c = collecte(api, e), d = BAISSE, t = 0.0095, n = e ? 2 : 5;
  // 2 : caisson ; deux fourreaux, voile bas percé, voile arqué derrière la tête, semelle à trois trous
  const g = G(), W = 0.3, D = 0.079, I = 0.15;
  const trous = [-0.127, 0.127].flatMap((x) => [0.165, 0.317].map((y) => [x, y, 0.052]));
  const arcH = (k) => Array.from({ length: k + 1 }, (_, i) => { const u = i / k; return [-I + 2 * I * u, 0.742 - 0.05 * u * u]; });
  const face = (z, haut) => tole('z', [[-W, 0.0127], [W, 0.0127], [W, 0.9], [I, 0.9], ...(haut ? arcH(n * 2).reverse() : [[I, 0.395], [-I, 0.395]]), [-I, 0.9], [-W, 0.9]], z, t, R, [...trous, [-XM, 0.103, 0.0135], [XM, 0.103, 0.0135], [-XM, 0.695, 0.0165], [XM, 0.695, 0.0165]]);
  g.add(face(-D + t / 2, true), face(D - t / 2, false));
  for (const s of [-1, 1]) {
    g.add(tole('x', rect(-D + t, 0.0127, D - t, 0.9), s * (W - t / 2), t, R, [[0, 0.225, 0.033], [-0.022, 0.077, 0.0145], [0.022, 0.077, 0.0145], [-0.022, 0.37, 0.0145], [0.022, 0.37, 0.0145]]), tole('x', rect(-D + t, 0.395, D - t, 0.9), s * (I + t / 2), t, R));
    // collier de renfort du haut du fourreau
    const xc = s * XM, a = 0.075, b = D, q = 0.0125;
    g.add(tole('y', conge([[xc - a - q, -b - q], [xc + a + q, -b - q], [xc + a + q, b + q], [xc - a - q, b + q]], 0.008), 0.8625, 0.053, R, [rect(xc - a - 0.0006, -b - 0.0006, xc + a + 0.0006, b + 0.0006)]));
    // butées d'épaule sur les flancs
    g.add(tole('z', conge([[s * W, 0.415], [s * (W + 0.03), 0.43], [s * (W + 0.03), 0.462], [s * (W + 0.012), 0.462], [s * W, 0.44]], 0), 0.045, 0.05, R));
    if (!e) g.add(soud([[s * W, 0.013, -D], [s * W, 0.9, -D]], 0.006), soud([[s * W, 0.013, D], [s * W, 0.9, D]], 0.006));
  }
  g.add(tole('z', rect(-I, 0.385, I, 0.395), 0, 2 * D - 2 * t, R));
  g.add(tole('y', conge([[-W - 0.006, D + 0.004], [W + 0.006, D + 0.004], [W + 0.006, -0.145, 0.02], [-W - 0.006, -0.145, 0.02]], 0), 0.00635, 0.0127, R, [-0.265, 0, 0.265].map((x) => [x, -0.112, 0.0138])));
  if (!e) g.add(soud([[-W, 0.0127, -D], [W, 0.0127, -D]], 0.008), soud([[-W, 0.0127, D], [W, 0.0127, D]], 0.008));
  api.part('2', fondre(g), [0, -0.35, 0]);

  // 3 : montants, tube carré à cales d'usure, platine à goussets, patte arrière à deux trous
  const yp = 1.093 - d;
  for (const s of [-1, 1]) {
    const m = G(hss([s * XM, 0.56 - d, 0], [s * XM, yp - 0.0127, 0], 0.13, 0.133, R, { t: 0.0095, creux: true }));
    m.add(tole('y', conge([[s * XM - 0.105, -0.095], [s * XM + 0.105, -0.095], [s * XM + 0.105, 0.085], [s * XM - 0.105, 0.085]], 0.006), yp - 0.00635, 0.0127, R));
    for (const k of [-1, 1]) for (const a of [-0.034, 0.034]) m.add(bloc(s * XM + a - 0.009, s * XM + a + 0.009, 0.62 - d, 1.06 - d, k * 0.0665, k * 0.0695, 'darkSteel', 0.001), bloc(s * XM + k * 0.065, s * XM + k * 0.068, 0.62 - d, 1.06 - d, a - 0.009, a + 0.009, 'darkSteel', 0.001));
    for (const k of [-1, 1]) m.add(tole('z', [[s * XM + k * 0.065, yp - 0.0127], [s * XM + k * 0.103, yp - 0.0127], [s * XM + k * 0.103, yp - 0.03], [s * XM + k * 0.065, yp - 0.085]], 0.055, 0.0095, R));
    m.add(tole('z', conge([[s * XM - 0.1, yp], [s * XM + 0.1, yp], [s * XM + 0.1, yp - 0.05, 0.006], [s * XM + 0.055, yp - 0.085, 0.01], [s * XM - 0.055, yp - 0.085, 0.01], [s * XM - 0.1, yp - 0.05, 0.006]], 0), 0.089, 0.0127, R, [[s * XM - 0.034, yp - 0.043, 0.0138], [s * XM + 0.034, yp - 0.043, 0.0138]]));
    api.part('3', fondre(m), [0, 0.2, 0], { noLabel: s > 0 });
  }
  // 4 : toit cintré (contour P288, pan coupé côté avant droit)
  const H = 1.272 - d, haut = (x) => H - 0.112 * Math.pow(Math.max(0, (x + 0.16) / 0.81), 1.75), bas = (x) => H - 0.169 - 0.045 * Math.pow(Math.max(0, (x - 0.05) / 0.6), 1.1);
  const cont = [[-0.362, -1.175], [0.65, -1.175], [0.65, -0.132], [0.366, 0.125], [-0.362, 0.125]];
  const geo = coque(cont, haut, bas, 0.02, { bandes: e ? 8 : 16, coin: e ? 3 : 6, arc: e ? 3 : 6 });
  const rentre = (k) => cont.map(([x, z]) => [0.144 + (x - 0.144) * k, -0.525 + (z + 0.525) * k]);
  const geo2 = coque(rentre(0.984), (x) => haut(x) - 0.0095, bas, 0.016, { bandes: e ? 6 : 14, coin: e ? 2 : 5, arc: e ? 2 : 5 });
  const toit = G(peau(geo, R), interieur(geo2, R));
  // semelle qui reçoit les montants, échancrée sur le toit, et longerons du dessous
  toit.add(tole('y', conge([[-0.35, 0.115], [0.37, 0.115], [0.42, 0.06], [0.42, -0.14, 0.09], [-0.35, -0.14, 0.09]], 0), yp + 0.0055, 0.011, R, [[0, 0, 0.06]]));
  for (const x of [-0.348, 0.44]) toit.add(tole('x', [[-1.165, bas(x) + 0.001], [-0.12, bas(x) + 0.001], [-0.12, yp + 0.06], [-1.165, haut(x) - 0.05]], x + (x < 0 ? 0.004 : 0), 0.008, R));
  // tranche du bord : fer plat du tour
  for (let i = 0; i < cont.length; i++) { const a = cont[i], b = cont[(i + 1) % cont.length], q = (p) => { const k = 0.992; return [0.144 + (p[0] - 0.144) * k, bas(p[0]) + 0.004, -0.525 + (p[1] + 0.525) * k]; }; toit.add(hss(q(a), q(b), 0.011, 0.008, R, { r: 0.002 })); }
  for (const [x, z, s] of [[0.57, -1.175, -1], [-0.33, -1.175, -1], [0.33, 0.125, 1], [-0.33, 0.125, 1]]) toit.add(tole('x', conge([[z - s * 0.012, bas(x) + 0.005], [z - s * 0.012, bas(x) + 0.085], [z + s * 0.02, bas(x) + 0.078, 0.01], [z + s * 0.062, bas(x) + 0.04, 0.026], [z + s * 0.05, bas(x) + 0.002, 0.026]], 0, 5), x, 0.0127, R, [[z + s * 0.034, bas(x) + 0.032, 0.0135]]));
  api.part('4', fondre(toit), [0, 0.42, 0]);

  // 12, 14 : douze boulons de 3/4 po des platines ; 13, 15 : quatre de 1 po dans les pattes
  const b12 = [-1, 1].flatMap((s) => [-0.086, 0, 0.086].flatMap((x) => [-0.081, 0.073].map((z) => [[s * XM + x, yp - 0.0127, z], [0, -1, 0]])));
  lot(api, '12', b12.map(([p, q]) => [[p[0], p[1] - 0.0095, p[2]], q]), boulon(0.019, 0.05, e), [0, -0.09, 0], { e }); lot(api, '14', b12, rond(0.019, 0.0095, 0.78), [0, -0.04, 0], { e, fin: true });
  const b13 = [-1, 1].flatMap((s) => [-0.034, 0.034].map((x) => [[s * XM + x, yp - 0.043, 0.0955], [0, 0, 1]]));
  lot(api, '13', b13.map(([p, q]) => [[p[0], p[1], p[2] + 0.0064], q]), boulon(0.0254, 0.058, e), [0, 0, 0.12], { e }); lot(api, '15', b13, rond(0.0254, 0.0064, 0.78), [0, 0, 0.07], { e, fin: true });
  // 9 : broches en L de 1 1/4 po, rabattues sur le côté ; 1 : goupilles doubles ; 11 : épingles
  for (const s of [-1, 1]) {
    const y = 0.695, x = s * XM;
    c.mets('9', fondre(cylE('z', -0.105, 0.092, 0.0159, x, y, 'zinc', 18), S.tube([[x, y, -0.1], [x + s * 0.03, y, -0.103], [x + s * 0.1, y, -0.103], [x + s * 0.112, y, -0.09]], 0.0075, 'zinc', { seg: 14 }), S.cyl(0.0125, 0.03, 'zinc', { axis: 'z', seg: 14, pos: [x + s * 0.112, y, -0.08] })), [0, 0, -0.25]);
    c.mets('1', fondre(S.tube([[x + s * 0.13, y, -0.078], [x + s * 0.1, y, -0.078]], 0.0035, 'zinc', { seg: 4 }), T(S.torus(0.012, 0.0022, 'zinc', { axis: 'z' }), [x + s * 0.114, y + 0.024, -0.078]), S.rod([x + s * 0.114, y - 0.02, -0.078], [x + s * 0.114, y + 0.013, -0.078], 0.0022, 'zinc', 8)), [s * 0.12, 0, -0.25]);
    c.mets('11', fondre(epingle([x, y, 0.086])), [0, 0, 0.14]);
    // 5 : axes de pied des vérins (6 po) ; 6 : axes de tête (4,94 po)
    c.mets('5', fondre(cylE('z', -0.087, 0.0655, 0.0127, s * XM, 0.103, 'zinc', 18), tole('z', conge([[s * XM - 0.017, 0.086], [s * XM + 0.017, 0.086], [s * XM + 0.015, 0.142], [s * XM - 0.015, 0.142]], 0.014), -0.083, 0.0064, 'zinc', [[s * XM, 0.129, 0.0055]]), S.bolt(0.0095, 0, 'zinc', { axis: '-z', pos: [s * XM, 0.129, -0.0862] })), [0, 0, -0.2]);
    if (!e) c.mets('6', disqueZ(0.0127, -0.0627, 0.0627, s * XM, 0.613 - d), [0, 0.2, -0.16]);
    // 7, 8 : cales de 1/16 et 1/8 po entre le caisson et la cabine
    if (!e) for (const [r, k, ep, y0] of [['8', 0, 0.0032, 0.37], ['7', 1, 0.0016, 0.077]]) { void k; c.mets(r, tole('x', conge([[-0.047, y0 - 0.028], [0.047, y0 - 0.028], [0.047, y0 + 0.028], [-0.047, y0 + 0.028]], 0.01), s * (W + ep / 2), ep, 'steel', [[-0.022, y0, 0.0145], [0.022, y0, 0.0145]]), [s * 0.1, 0, 0]); }
    // 10 : cales de guidage soudées en haut du fourreau
    if (!e) c.mets('10', fondre([-1, 1].map((k) => [bloc(s * XM + k * 0.0695, s * XM + k * 0.0642, 0.846, 0.898, -0.045, 0.045, 'steel', 0.001), bloc(s * XM - 0.045, s * XM + 0.045, 0.846, 0.898, k * 0.0675, k * 0.0697, 'steel', 0.0005)])), [0, 0.09, 0]);
  }
  c.fin();
  return { view: { dir: [0.75, 0.35, -0.85], prises: {} } };
}
const disqueZ = (r, a, b, x, y) => T(disque(r, a, b, 'zinc', 'z', [0, 0, 0], 20), [x, y, 0]);
/** Épingle fendue 3/16 × 4 3/16 po, tige passée selon Y. */
export function epingle(p, dir = null) {
  const g = mem('epingle', () => [S.tube([[0, -0.045, 0], [0, 0.028, 0], [0.004, 0.044, 0], [0.016, 0.05, 0], [0.026, 0.042, 0], [0.024, 0.03, 0], [0.014, 0.022, 0], [0.0125, 0.008, 0], [0.017, -0.004, 0], [0.0125, -0.018, 0], [0.018, -0.045, 0]], 0.0024, 'zinc', { seg: 44 })]);
  return pose(G(g), repere(p, dir ? dir[0] : [0, 1, 0], dir ? dir[1] : [1, 0, 0]));
}

export function P286(api, opts = {}) {
  const e = !!opts.ensemble;
  api.part('2', caisse(e), [0, -0.35, 0]);
  api.part('1', poser(api, 'P288', TOIT, null, opts), [0, 0.45, 0]);
  const [x, y, z] = TOIT, k = 0.0025;
  const b4 = [-1, 1].flatMap((s) => [0.077, 0.37].flatMap((h) => [-0.022, 0.022].map((q) => [[x + s * (0.3 + 0.0032 + 0.0191), y + h, z + q], [s, 0, 0]])));
  const b3 = [-0.265, 0, 0.265].map((q) => [[x + q, y + 0.0127, z - 0.112], [0, 1, 0]]), av = (l, d) => l.map(([p, v]) => [V(p).addScaledVector(V(v), d).toArray(), v]);
  lot(api, '3', av(b3, k + 0.004), boulon(0.0254, 0.0508, e), [0, 0.22, 0], { e }); lot(api, '4', av(b4, k + 0.004), boulon(0.0254, 0.0889, e), 0.2, { e }); lot(api, '5', [...b3, ...b4], rond(0.0254, 0.0064, 0.82), 0.1, { e, fin: true });
  return { view: { dir: [0.9, 0.55, 0.6], prises: {} } };
}
void [P, bague, prisesDe];
