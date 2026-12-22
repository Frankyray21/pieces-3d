// Ligne de transmission et organes mécaniques : vérin de direction P306, frein P308, moteur P310, boîte, arbres, essieux.
import { S, THREE, G, T, V, PI, YE, ZE, J, fondre, tole, conge, rr, bague, disque, cylE, cannele, torique, circlip, rosace, trousC, cercle, soud, prise, PF, orifice, bouchon, bouchonNoye, axeY, miroir, visCreuse, hss } from './base.js';
import { ZV } from './roues.js';

// ------------------------------------------------------------ P306 vérin 3 × 15 po
/** Axe +X ; origine à l'œil du fût, axe des œils selon Y ; orifices vers +Z (retourner autour de X pour l'autre côté). course 0 à 0,381. */
export const FERME = 0.865;
export const verinPrises = (c) => ({ fond: prise([0.129, 0, 0.0665], [0, 0, 1]), tige: prise([0.672, 0, 0.0665], [0, 0, 1]) });
const patte = (R, x1, w, ep, m) => { // œil en goutte, plan XZ
  const c = []; for (let i = 0; i <= 18; i++) { const a = 1.25 + (i / 18) * (2 * PI - 2.5); c.push([Math.cos(a) * R, Math.sin(a) * R]); }
  c.push([x1, -w], [x1, w]); return tole('y', c, 0, ep, m, [[0, 0, 0.0402]]);
};
export function P306(api, { ensemble: e = false, course = 0.19 } = {}) {
  const R = 'rougeMRI', X = FERME + course, xh = 0.736, r = 0.0254, { part } = api;
  const rot = (o) => { o.rotation.y = 0; return o; };
  // rotule : bague extérieure et noix
  const bille = () => fondre(S.ring(0.0402, 0.0352, 0.036, 'steel', { seg: 28 }), S.lathe([[0.0256, -0.024], [0.031, -0.024], [0.0352, -0.012], [0.0358, 0], [0.0352, 0.012], [0.031, 0.024], [0.0256, 0.024], [0.0256, -0.024]], 'steel', { seg: 28 }));
  part('14.1', T(S.ring(0.0445, 0.0381, xh - 0.1, R, { axis: 'x', seg: 36 }), [(xh + 0.1) / 2, 0, 0]), [0, 0, 0]);
  part('14.2', fondre(S.lathe([[0, 0.076], [0.04, 0.076], [0.0445, 0.082], [0.0445, 0.0985], [0.0376, 0.1005], [0.0376, 0.107], [0, 0.107]], R, { axis: 'x' })), [-0.12, 0, 0]);
  part('14.3', fondre(patte(0.0635, 0.078, 0.04, 0.05, R), e ? null : S.weldRing(0.041, 0.007, R, { axis: 'x', pos: [0.077, 0, 0] })), [-0.26, 0, 0]);
  const vp = verinPrises(course);
  for (const [i, q] of [vp.fond, vp.tige].entries()) part('14.4', fondre(T(G(S.lathe([[0, -0.024], [0.0158, -0.024], [0.0158, -0.002], [0.0145, 0], [0.0088, 0], [0.0078, -0.004], [0, -0.004]], R, { seg: 20 }), e ? null : S.weldRing(0.0165, 0.005, R, { pos: [0, -0.021, 0] })), q.p.toArray(), [PI / 2, 0, 0])), [0, 0, 0.12], { noLabel: i > 0 });
  part('1', fondre(S.lathe([[r + 0.001, xh - 0.055], [0.0376, xh - 0.055], [0.0376, xh], [0.0445, xh], [0.0445, xh + 0.01], [0.043, xh + 0.012], [r + 0.001, xh + 0.012], [r + 0.001, xh - 0.055]], 'steel', { axis: 'x' }), rosace(2, 0.036, ([a, b]) => S.cyl(0.004, 0.0012, 'black', { axis: 'x', seg: 10, pos: [xh + 0.012, a, b] }))), [0.2, 0, 0]);
  const xt = X - 0.0955;
  part('12.1', fondre(cylE('x', 0.18 + course, xt, r, 0, 0, 'chrome', 28), e ? null : [cylE('x', 0.115 + course, 0.18 + course, 0.017, 0, 0, 'steel', 20), S.nut(0.052, 0.026, 'steel', { axis: 'x', pos: [0.128 + course, 0, 0] })]), [0.42, 0, 0]);
  part('12.2', fondre(T(patte(0.0635, 0.1, 0.029, 0.05, 'rougeMRI'), [X, 0, 0], [0, PI, 0]), null), [0.62, 0, 0]);
  // 12 et 14 : la tige et le fût mécanosoudés, montrés par le cordon qui réunit leurs pièces
  part('12', S.weldRing(r + 0.003, 0.007, R, { axis: 'x', pos: [xt - 0.002, 0, 0] }), [0.5, 0, 0]); part('14', S.weldRing(0.0445, 0.007, R, { axis: 'x', pos: [0.1, 0, 0] }), [-0.06, 0, 0]);
  part('13', bille(), [-0.26, 0.12, 0]); part('13', T(bille(), [X, 0, 0]), [0.62, 0.12, 0], { noLabel: true });
  // graisseurs des deux œils (repère 16 du dessin)
  const gr = () => fondre(S.nut(0.011, 0.006, 'zinc', { pos: [0, 0.003, 0] }), S.lathe([[0, 0], [0.003, 0], [0.003, 0.011], [0.0042, 0.0125], [0.0034, 0.0155], [0, 0.0165]], 'zinc', { seg: 12 }));
  part('16', T(gr(), [0, 0, -0.0632], [-PI / 2, 0, 0]), [-0.26, 0, -0.08]); part('16', T(gr(), [X, 0, -0.0632], [-PI / 2, 0, 0]), [0.62, 0, -0.08], { noLabel: true });
  if (!e) {
    const xp = 0.145 + course, tq = (R2, q, x, m) => S.torus(R2, q, m, { axis: 'x', pos: [x, 0, 0] });
    part('7', fondre(S.lathe([[0.0172, xp], [0.0378, xp], [0.0378, xp + 0.042], [0.0172, xp + 0.042], [0.0172, xp]], 'steel', { axis: 'x' })), [0.1, 0.16, 0]);
    part('17.1', tq(0.0366, 0.0016, xh - 0.046, 'rubber'), [0.06, 0.2, 0]); part('17.2', S.ring(0.038, 0.0355, 0.0016, 'white', { axis: 'x', pos: [xh - 0.041, 0, 0] }), [0.1, 0.2, 0]);
    part('17.3', S.ring(0.031, r, 0.007, 'polyurethane' in S ? 'white' : 'white', { axis: 'x', pos: [xh - 0.012, 0, 0] }), [0.16, 0.2, 0]); part('17.4', S.ring(0.03, r, 0.006, 'rubber', { axis: 'x', pos: [xh + 0.008, 0, 0] }), [0.22, 0.2, 0]);
    part('17.5', S.ring(0.028, r, 0.016, 'white', { axis: 'x', pos: [xh - 0.034, 0, 0] }), [0.13, 0.24, 0]); part('17.6', S.ring(0.0381, 0.034, 0.006, 'white', { axis: 'x', pos: [xp + 0.021, 0, 0] }), [0.16, 0.22, 0]);
    part('17.7', S.ring(0.0381, 0.035, 0.012, 'white', { axis: 'x', pos: [xp + 0.035, 0, 0] }), [0.2, 0.22, 0]); part('17.8', tq(0.0185, 0.0014, xp + 0.021, 'rubber'), [0.24, 0.22, 0]);
  }
  void rot;
  return { view: { dir: [0.35, 0.5, 1], prises: { ...verinPrises(course), oeil_fut: prise([0, 0, 0], [0, 1, 0]), oeil_tige: prise([X, 0, 0], [0, 1, 0]) } } };
}

// ------------------------------------------------------------ joints de cardan, série 1410
const D = 'blackCast';
/** Fourche femelle à brides de palier : centre du croisillon à l'origine, moyeu vers -X, longueur L. */
export function fourche(L, e, rm = 0.036) {
  const o = [S.lathe([[0, -L], [rm, -L], [rm, -0.042], [0.028, -0.034], [0, -0.034]], D, { axis: 'x', seg: 24 })];
  for (const s of [-1, 1]) {
    o.push(tole('z', conge([[-0.046, s * 0.012], [-0.02, s * 0.03], [0.004, s * 0.034], [0.004, s * 0.066], [-0.018, s * 0.068], [-0.052, s * 0.034]].map(([x, y]) => [x, y]), 0.004, 3), 0, 0.044, D));
  }
  return o;
}
/** Croisillon et ses deux étriers de palier (CP000908) ; axe de la paire bridée selon Y. */
const croix = (e) => [cylE('y', -0.054, 0.054, 0.013, 0, 0, 'steel', 16), cylE('z', -0.054, 0.054, 0.013, 0, 0, 'steel', 16), ...[-1, 1].flatMap((s) => [cylE('y', s * 0.034, s * 0.058, 0.0178, 0, 0, 'steel', 20), cylE('z', s * 0.034, s * 0.058, 0.0178, 0, 0, 'steel', 20)])];
export function etriers(e) {
  const o = [];
  for (const s of [-1, 1]) {
    const c = []; for (let i = 0; i <= 8; i++) { const a = -PI / 2 + (PI * i) / 8; c.push([0.004 + Math.cos(a) * 0.0205, Math.sin(a) * 0.0205]); } for (let i = 8; i >= 0; i--) { const a = -PI / 2 + (PI * i) / 8; c.push([0.004 + Math.cos(a) * 0.0175, Math.sin(a) * 0.0175]); }
    o.push(tole('y', c, s * 0.046, 0.012, 'zinc'), ...[-1, 1].flatMap((k) => [S.box(0.005, 0.012, 0.016, 'zinc', { pos: [0.0055, s * 0.046, k * 0.0285] }), S.bolt(0.0095, 0, 'zinc', { axis: 'x', pos: [0.008, s * 0.046, k * 0.03] })]));
  }
  return fondre(o);
}
/** Arbre à coulisse entre deux centres de croisillon (deux points x, y dans le plan z = 0). gros : bout du tube (0 : premier). */
export function arbre(A, B, e, tubeAuDebut = true) {
  const a = V(A), b = V(B), L = a.distanceTo(b), g = [];
  const chape = (x, s) => [...[-1, 1].map((k) => tole('y', conge([[0, -0.0235], [0.026, -0.02], [0.07, -0.028], [0.07, 0.028], [0.026, 0.02], [0, 0.0235], [-0.022, 0.014], [-0.022, -0.014]].map(([u, w]) => [x + s * u, w]), 0.006, 3), 0, 0.02, D)).map((q, i) => T(G(q), [0, (i ? 1 : -1) * 0.046, 0])), S.lathe([[0, x + s * 0.052], [0.056, x + s * 0.052], [0.045, x + s * 0.085], [0, x + s * 0.085]].map((q) => q), D, { axis: 'x', seg: 24 })];
  // plan de la fourche soudée : perpendiculaire aux étriers (axe Z du croisillon)
  const f = (x, s) => T(G(chape(0, s)), [x, 0, 0], [PI / 2, 0, 0]);
  const t0 = 0.08, t1 = L - 0.08, mi = tubeAuDebut ? L * 0.6 : L * 0.4;
  const gros = tubeAuDebut ? [t0, mi] : [mi, t1], fin = tubeAuDebut ? [mi, t1] : [t0, mi];
  g.push(f(0, 1), f(L, -1), cylE('x', gros[0], gros[1], 0.0415, 0, 0, D, 28), cylE('x', fin[0], fin[1], 0.0245, 0, 0, 'steel', 22));
  const s = tubeAuDebut ? 1 : -1, xj = mi;
  g.push(S.lathe(s > 0 ? [[0.0245, xj + 0.035], [0.034, xj + 0.03], [0.0415, xj - 0.002], [0, xj - 0.002]] : [[0, xj + 0.002], [0.0415, xj + 0.002], [0.034, xj - 0.03], [0.0245, xj - 0.035]], D, { axis: 'x', seg: 28 }));
  const xm = tubeAuDebut ? L - 0.08 : 0.08; g.push(cylE('x', Math.min(xm, xm - s * 0.12), Math.max(xm, xm - s * 0.12), 0.0335, 0, 0, D, 24));
  for (const x of [0, L]) g.push(T(G(croix(e)), [x, 0, 0]));
  const o = G(fondre(g)); o.position.copy(a); o.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
  return G(o);
}

// ------------------------------------------------------------ P308 frein à disques MICO, desserrage hydraulique
/** Origine : milieu du frein, sur l'axe de l'arbre (selon X) ; pattes vers le bas, à l'arrière. */
export const FREIN = { av: 0.182, ar: -0.182, port: prise([0.012, 0.0935, 0.0935], [0, 1, 1]) };
export function P308(api, { ensemble: e = false } = {}) {
  const { part } = api, R = 0.123, sg = e ? 36 : 64;
  const c = [S.lathe([[0, -0.056], [0.052, -0.056], [0.052, -0.044], [R - 0.004, -0.044], [R, -0.04], [R, -0.0035], [R - 0.0025, -0.0015], [R - 0.0025, 0.0015], [R, 0.0035], [R, 0.058], [R - 0.004, 0.062], [0.075, 0.062], [0.075, 0.068], [0, 0.068]], 'blackCast', { axis: 'x', seg: sg })];
  // pattes : semelles inclinées percées, talon fondu sur la demi-coquille arrière
  for (const s of [-1, 1]) {
    c.push(tole('x', conge([[s * 0.085, -0.045], [s * 0.112, -0.05], [s * 0.128, -0.079], [s * 0.176, -0.079], [s * 0.176, -0.1], [s * 0.112, -0.1], [s * 0.07, -0.088]], 0.004, 3), -0.028, 0.03, 'blackCast'));
    c.push(tole('y', rr(0.112, 0.056, 0.005, 3).map(([a, b]) => [a - 0.069, b + s * 0.148]), -0.0895, 0.021, 'blackCast', [[-0.105, s * 0.156, 0.0088], [-0.035, s * 0.156, 0.0088]]));
  }
  c.push(rosace(6, 0.103, ([a, b]) => S.bolt(0.0127, 0, 'zinc', { axis: '-x', pos: [-0.044, a, b] }), PI / 6));
  c.push(PF(G(S.lathe([[0, -0.03], [0.017, -0.03], [0.017, 0], [0.01, 0], [0.0095, -0.004], [0, -0.004]], 'blackCast', { seg: 20 })), FREIN.port.p, FREIN.port.d));
  c.push(PF(bouchon(4), [0.012, 0.086, -0.086], [0, 1, -1]));
  c.push(cannele(0.0222, 0, 0.001, 20));
  part('1', fondre(c, T(G(cannele(0.0222, 0.06, 0.082, 20)), [0, 0, 0], [0, 0, -PI / 2]), T(G(cannele(0.0222, 0.05, 0.072, 20)), [0, 0, 0], [0, 0, PI / 2])), [0, 0, 0]);
  const L = 0.098;
  part('2', T(fondre(fourche(L, e, 0.0365)), [FREIN.av, 0, 0]), [0.2, 0, 0]);
  part('2', T(fondre(fourche(L, e, 0.0365)), [FREIN.ar, 0, 0], [0, PI, 0]), [-0.2, 0, 0], { noLabel: true });
  const rd = (x, r1, r0, t) => S.ring(r1, r0, t, 'zinc', { axis: 'x', seg: 28, pos: [x, 0, 0] });
  part('4', rd(0.0815, 0.0349, 0.0224, 0.00635), [0.1, 0, 0]); part('4', rd(-0.0815, 0.0349, 0.0224, 0.00635), [-0.1, 0, 0], { noLabel: true });
  if (e) return { view: { prises: { ouverture: FREIN.port, arbre_av: prise([FREIN.av, 0, 0], [1, 0, 0]), arbre_ar: prise([FREIN.ar, 0, 0], [-1, 0, 0]) } } };
  part('5', rd(-0.1465, 0.027, 0.0131, 0.0048), [-0.3, 0, 0]);
  part('3', T(S.nut(0.038, 0.014, 'zinc', { axis: 'x' }), [-0.156, 0, 0]), [-0.36, 0, 0]);
  part('6', rd(0.1465, 0.027, 0.0083, 0.0048), [0.3, 0, 0]); part('8', rd(0.1505, 0.0135, 0.0083, 0.004), [0.35, 0, 0]);
  part('7', T(S.bolt(0.0159, 0.044, 'zinc', { axis: 'x' }), [0.1525, 0, 0]), [0.42, 0, 0]);
  return { view: { dir: [-0.8, 0.5, 0.75], prises: { ouverture: FREIN.port, arbre_av: prise([FREIN.av, 0, 0], [1, 0, 0]), arbre_ar: prise([FREIN.ar, 0, 0], [-1, 0, 0]) } } };
}

// ------------------------------------------------------------ P310 moteur hydraulique à axe brisé
/** Origine : milieu de la face de bride, arbre vers +X, corps vers -X. Orifices A et B (1 1/4 po code 62) sur les flancs. */
export const MOT = { A: prise([-0.318, 0.05, -0.0975], [0, 0, -1]), B: prise([-0.318, 0.05, 0.0975], [0, 0, 1]), drain: prise([-0.21, 0.1185, 0], [0, 1, 0]), pilote: prise([-0.361, -0.062, 0.03], [-0.97, -0.24, 0]), regul: prise([-0.361, -0.062, -0.03], [-0.97, -0.24, 0]) };
export function P310(api, { ensemble: e = false } = {}) {
  const { part } = api, N = 'blackCast', o = [], sg = e ? 28 : 56, k = Math.tan(0.22);
  // bride carrée à quatre trous, centrage, arbre lisse
  o.push(tole('x', rr(0.198, 0.198, 0.024, 5), -0.013, 0.026, N, trousC(4, 0.113, 0.0088, PI / 4)));
  o.push(disque(0.08, 0, 0.008, 'steel', 'x', [0, 0, 0], sg), bague(0.052, 0.03, 0.008, 0.012, N, 'x', [0, 0, 0], sg), cylE('x', 0.008, 0.085, 0.0225, 0, 0, 'steel', 28));
  // carter : fût rond puis corps pentagonal qui monte vers l'arrière (axe brisé)
  o.push(S.lathe([[0, -0.15], [0.087, -0.15], [0.089, -0.1], [0.094, -0.06], [0.098, -0.026], [0, -0.026]], N, { axis: 'x', seg: sg }));
  const sec = [[-0.07, -0.088], [0.07, -0.088], [0.096, -0.03], [0.094, 0.05], [0.055, 0.1], [-0.055, 0.1], [-0.094, 0.05], [-0.096, -0.03]];
  const lofte = (S1, x1, d1, S2, x2, d2) => { // tronc entre deux sections (z, y) ; x décalé avec la hauteur (face inclinée)
    const P = [], n = S1.length, q = (s, x, d, i) => [x + s[i % n][1] * d, s[i % n][1], s[i % n][0]];
    for (let i = 0; i < n; i++) { const A = q(S1, x1, d1, i), B = q(S1, x1, d1, i + 1), C = q(S2, x2, d2, i + 1), E = q(S2, x2, d2, i); P.push(...A, ...B, ...C, ...A, ...C, ...E); }
    for (let i = 1; i < n - 1; i++) { P.push(...q(S2, x2, d2, 0), ...q(S2, x2, d2, i), ...q(S2, x2, d2, i + 1)); P.push(...q(S1, x1, d1, 0), ...q(S1, x1, d1, i + 1), ...q(S1, x1, d1, i)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return new THREE.Mesh(g, S.box(1, 1, 1, N).material);
  };
  const gr = (f, h) => conge(sec.map(([z, y]) => [z * f, y * f + h]), 0.018, e ? 1 : 3);
  o.push(lofte(gr(0.93, 0.004), -0.12, 0, gr(1.0, 0.012), -0.235, -k), lofte(gr(1.06, 0.014), -0.235, -k, gr(1.06, 0.014), -0.27, -k), lofte(gr(1.0, 0.016), -0.27, -k, gr(1.02, 0.02), -0.355, -k));
  // bossages des orifices A et B, plaque de régulation derrière, bloc de commande dessus
  for (const s of [-1, 1]) o.push(T(S.box(0.092, 0.108, 0.03, N, { r: 0.006 }), [-0.318, 0.05, s * 0.0825]), PF(G(S.ring(0.0315, 0.0158, 0.001, 'steel', { seg: 22 }), S.cyl(0.0158, 0.0012, 'black', { seg: 20 })), [-0.318, 0.05, s * 0.0976], [0, 0, s]));
  const inc = (x, h) => x - (h + 0.0) * k;
  o.push(T(S.box(0.05, 0.075, 0.104, N, { r: 0.006 }), [inc(-0.372, 0.1), 0.125, 0], [0, 0, 0.22]), T(S.box(0.085, 0.046, 0.1, N, { r: 0.005 }), [-0.335, 0.153, 0], [0, 0, 0.22]));
  o.push(T(S.boltSet([[-0.03, 0.023, 0.036], [0.03, 0.023, 0.036], [-0.03, 0.023, -0.036], [0.03, 0.023, -0.036]], 0.008, 0.001, 'blackOxide', { head: 'socket', washer: false }), [-0.335, 0.153, 0], [0, 0, 0.22]));
  o.push(T(S.box(0.04, 0.05, 0.1, N, { r: 0.006 }), [-0.338, -0.074, 0], [0, 0, 0.22]), T(S.nut(0.022, 0.014, 'zinc', { axis: 'z' }), [-0.345, -0.08, 0.057]), T(S.cyl(0.006, 0.02, 'zinc', { axis: 'z', seg: 12 }), [-0.345, -0.08, 0.068]));
  o.push(PF(orifice(0.0065, N), MOT.pilote.p, MOT.pilote.d), PF(orifice(0.0065, N), MOT.regul.p, MOT.regul.d));
  // bossage de drain, capteur de vitesse à connecteur coudé
  o.push(S.lathe([[0, 0.085], [0.021, 0.085], [0.021, 0.1175], [0.0135, 0.1185], [0.013, 0.112], [0, 0.112]], N, { seg: 24, pos: [-0.21, 0, 0] }));
  o.push(T(S.box(0.045, 0.006, 0.026, 'steel', { r: 0.002 }), [-0.125, 0.0925, 0.02]), S.cyl(0.0105, 0.032, 'plastic', { seg: 16, pos: [-0.125, 0.11, 0.02] }), T(S.cyl(0.0085, 0.03, 'plastic', { axis: 'x', seg: 16 }), [-0.142, 0.122, 0.02]));
  part('1', fondre(o), [0, 0, 0]);
  // 2 : bouchon à six pans creux modifié, sur le fût près de la bride
  part('2', PF(fondre(S.lathe([[0, -0.012], [0.012, -0.012], [0.012, 0], [0.0185, 0], [0.0185, 0.006], [0.0165, 0.0085], [0.007, 0.0085], [0.007, 0.002], [0, 0.002]], 'zinc', { seg: 24 })), [-0.062, 0.0935, 0], [0, 1, 0]), [0, 0.12, 0]);
  return { view: { dir: [0.9, 0.55, 0.9], prises: MOT } };
}

// ------------------------------------------------------------ boîte à une vitesse, essieux
/** Boîte CP000397, origine sur l'axe des arbres, au milieu ; entrée du moteur à 0,178 au-dessus. */
export const HB = 0.178;
export function boite(e) {
  const F = 'blackCast', o = [], c = [];
  for (let i = 0; i <= 12; i++) { const a = (i / 12) * PI; c.push([Math.cos(a) * 0.118, HB + Math.sin(a) * 0.102]); }
  for (let i = 0; i <= 12; i++) { const a = PI + (i / 12) * PI; c.push([Math.cos(a) * 0.128, Math.sin(a) * 0.13]); }
  o.push(tole('x', c, 0.012, 0.062, F), tole('x', c.map(([z, y]) => [z * 1.07, (y - 0.06) * 1.05 + 0.06]), -0.022, 0.014, F), tole('x', c.map(([z, y]) => [z * 1.07, (y - 0.06) * 1.05 + 0.06]), -0.0385, 0.017, F));
  o.push(S.lathe([[0, -0.075], [0.056, -0.075], [0.062, -0.055], [0.072, -0.045], [0, -0.045]], F, { axis: 'x' }), S.lathe([[0, 0.042], [0.072, 0.042], [0.062, 0.054], [0.056, 0.075], [0, 0.075]], F, { axis: 'x' }));
  o.push(disque(0.066, 0.042, 0.054, F, 'x', [0, HB, 0]), T(S.boltSet(rosace(6, 0.054, ([a, b]) => [0.054, a, b]), 0.0095, 0.001, 'zinc', { axis: 'x' }), [0, HB, 0]));
  // boulons de joint de carter, reniflard, niveau et vidange
  if (!e) for (const i of [0, 3, 6, 9, 12, 13, 16, 19, 22, 25]) { const [z, y] = c[i]; o.push(S.bolt(0.0095, 0, 'zinc', { axis: 'x', pos: [-0.015, (y - 0.06) * 0.99 + 0.06, z * 1.01] })); }
  o.push(tole('x', rr(0.2, 0.2, 0.024, 4, 0, HB), -0.053, 0.014, F), T(G(S.nut(0.02, 0.012, 'brass'), S.cyl(0.008, 0.024, 'brass', { seg: 12, pos: [0, 0.012, 0] })), [0.01, HB + 0.103, 0.03]), PF(bouchon(12), [0.012, 0.01, 0.127], [0, 0, 1]), PF(bouchon(12), [0.012, -0.129, 0], [0, -1, 0]));
  // pattes de fixation boulonnées au châssis (quatre 9/16 po)
  for (const s of [-1, 1]) o.push(tole('x', conge([[s * 0.1, 0.11], [s * 0.165, 0.1], [s * 0.165, 0.02], [s * 0.115, 0.0]], 0.012, 3), 0.012, 0.03, F, [[s * 0.147, 0.08, 0.008], [s * 0.147, 0.042, 0.008]]));
  // fourches de sortie
  o.push(T(G(fourche(0.062, e)), [0.137, 0, 0]), T(G(fourche(0.062, e)), [-0.137, 0, 0], [0, PI, 0]));
  return fondre(o);
}
export const PORTS_ESSIEU = [[-0.02, 0.166, 0.196], [0.02, 0.166, -0.196]];
/** Essieu Spicer : pont central, tambours de freins à bain d'huile nervurés, trompettes, moyeux. sens : côté du nez (+1 : avant). */
export function essieu(sens, { e = false, tourillon = false } = {}) {
  const F = 'blackCast', o = [], sg = e ? 28 : 56;
  // pont : carter galbé, nez vers la transmission
  o.push(S.lathe([[0, -0.118], [0.1, -0.118], [0.146, -0.095], [0.162, -0.05], [0.162, 0.05], [0.146, 0.095], [0.1, 0.118], [0, 0.118]], F, { axis: 'z', seg: sg }));
  o.push(S.lathe([[0, 0.1], [0.128, 0.1], [0.12, 0.15], [0.098, 0.2], [0.078, 0.215], [0.072, 0.285], [0.05, 0.292], [0.05, 0.3], [0, 0.3]].map(([r, x]) => [r, x]), F, { axis: 'x', seg: sg }));
  o.push(T(S.boltSet(rosace(e ? 4 : 8, 0.113, ([a, b]) => [0.158, a, b]), 0.0095, 0.001, 'zinc', { axis: 'x' }), [0, 0, 0]));
  o.push(T(G(fourche(0.05, e)), [0.345, 0, 0]));
  o.push(S.lathe([[0, -0.166], [0.088, -0.166], [0.1, -0.15], [0.1, -0.12], [0, -0.12]], F, { axis: 'x', seg: 40 }));
  for (const s of [-1, 1]) {
    const pr = [[0.118, 0.166]];
    if (e) pr.push([0.3, 0.166]); else for (let i = 0; i < 6; i++) { const z = 0.128 + i * 0.026; pr.push([z, 0.158], [z + 0.004, 0.166], [z + 0.013, 0.166], [z + 0.017, 0.158]); }
    pr.push([0.3, 0.166], [0.304, 0.172], [0.32, 0.172], [0.324, 0.166], [0.336, 0.15], [0.365, 0.12], [0.41, 0.094], [0.45, 0.087]);
    o.push(S.lathe([[0, s * 0.118], ...pr.map(([z, r]) => [r, s * z]), [0, s * 0.45]].sort((a, b) => (s > 0 ? 0 : 0)), F, { axis: 'z', seg: sg }));
    o.push(T(S.boltSet(rosace(e ? 6 : 12, 0.154, ([a, b]) => [a, b, s * 0.323]), 0.0095, 0.001, 'zinc', { axis: s > 0 ? 'z' : '-z' }), [0, 0, 0]));
    // trompette : poutre à coins ronds sous la bride du châssis, puis bride de moyeu
    o.push(hss([0, 0, s * 0.42], [0, 0, s * 0.7], 0.165, 0.172, F, { r: 0.04 }));
    o.push(S.lathe([[0, s * 0.7], [0.1, s * 0.7], [0.1, s * 0.72], [0.14, s * 0.735], [0.19, s * 0.745], [0.19, s * 0.775], [0.15, s * 0.785], [0.135, s * (ZE + ZV - 0.028)], [0, s * (ZE + ZV - 0.028)]], F, { axis: 'z', seg: sg }));
    for (const dx of [-0.02, 0.02]) o.push(PF(S.lathe([[0, -0.02], [0.013, -0.02], [0.013, 0], [0.0075, 0], [0.007, -0.003], [0, -0.003]], F, { seg: 16 }), [dx, 0.166, s * 0.196], [0, 1, 0]));
  }
  // bouchons de remplissage et de niveau
  o.push(PF(bouchon(12), [-0.166, 0.02, 0.04], [-1, 0, 0]), PF(bouchon(12), [0, -0.162, 0], [0, -1, 0]));
  if (tourillon) for (const [x, r] of [[0.268, 0.1], [-0.262, 0.1]]) { // paliers du tourillon, deux trous de vis de 1 po
    o.push(tole('x', conge([[-0.172, 0.142], [0.172, 0.142], [0.172, 0.085], [0.12, 0.05], [0.1, -0.06], [0.055, -0.11], [-0.055, -0.11], [-0.1, -0.06], [-0.12, 0.05], [-0.172, 0.085]], 0.018, 4), x, 0.082, F));
    o.push(S.ring(r, r * 0.7, 0.1, 'steel', { axis: 'x', seg: 36, pos: [x, 0, 0] }), cylE('x', Math.min(0, x) + (x < 0 ? -0.03 : 0), Math.max(0, x), 0.07, 0, 0, F, 28));
  }
  const g = fondre(o); if (sens < 0) return g; const h = G(g); h.rotation.y = PI; return fondre(h);
}
void [torique, circlip, visCreuse, miroir, soud, cercle, axeY, bouchonNoye, J, YE];
