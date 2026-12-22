// P220 porteur motorisé et P214 protections de dessous, dans le repère de la machine.
import { S, G, V, PI, XE, REP, fondre, tole, conge, ov, prise, prisesDe, brancher, sousOuBoite, lot, boulon, rond, soud, long } from './base.js';
import { RZ } from './reservoir.js';
/** Encombrements des ensembles des autres familles (boîte grise tant que leur feuille manque) : [x0, x1, y0, y1, z0, z1]. */
export const PLACES = { P228: [0.72, 1.9, 0.96, 1.62, -0.42, 0.42], P326: [0.2, 0.66, 0.96, 1.62, -0.36, 0.36], P234: [-1.18, -0.2, 0.36, 1.45, 0.67, 0.98], P240: [-2.66, -1.13, 1.62, 2.09, -0.98, 0.98], P246: [-2.05, -1.15, 1.51, 1.6, -0.3, 0.35], P278: [-1.1, -0.2, 1.12, 2.5, -0.98, 0.5] };
/** Orifices attendus de P246 pour les quatre boyaux de 1 po ; ceux-ci servent tant que la feuille manque, sur deux blocs gris (pompe, filtre). */
const BLOCS = { pompe: [-1.76, -1.5, 1.16, 1.42, -0.5, -0.16], filtre: [-2.4, -2.18, 1.3, 1.56, -0.5, -0.38] };
export const ATTENDUS = { pompe_A: prise([-1.545, 1.27, -0.16], [0, 0, 1]), pompe_B: prise([-1.6, 1.375, -0.16], [0, 0, 1]), pompe_C: prise([-1.63, 1.35, -0.5], [0, 0, -1]), filtre_C: prise([-2.29, 1.37, -0.5], [0, 0, -1]), pompe_D: prise([-1.7, 1.42, -0.40], [0, 1, 0]), filtre_D: prise([-2.18, 1.514, -0.40], [1, 0, 0]) };
export function P220(api, opts = {}) {
  const e = !!opts.ensemble, { part } = api, bo = (id) => { const [a, b, c, d, f, g] = PLACES[id]; return sousOuBoite(api, id, [0, 0, 0], null, opts, [b - a, d - c, g - f], [(a + b) / 2, (c + d) / 2, (f + g) / 2]); };
  const pc = sousOuBoite(api, 'P292', [0, 0, 0], null, opts, [1, 1, 1]), mo = bo('P246');
  part('7', pc, [0, 0, 0]);
  part('1', sousOuBoite(api, 'P224', RZ.pose, null, opts, [RZ.l, RZ.h, RZ.L], [0, RZ.h / 2, 0]), [-0.9, 0.35, 0]);
  part('2', bo('P228'), [0.5, 0.6, 0]); part('12', bo('P326'), [0.1, 0.8, 0]); part('3', bo('P234'), [0, 0, 1.0]); part('4', bo('P240'), [-0.3, 1.5, 0]); part('5', mo, [-0.3, 0.8, 0]); part('6', bo('P278'), [0.3, 1.2, -0.3]);
  // P512 : 8 (CX030934) part de l'orifice B du moteur, 9 (CX030935) de l'orifice A
  // boyaux n° 16 : moteur de translation vers la pompe (8, 9) ; pompe vers le filtre (10, 11)
  const pp = prisesDe(pc), pm = prisesDe(mo), manque = [], q = (n) => { if (pm[n]) return pm[n]; manque.push(ATTENDUS[n]); return ATTENDUS[n]; };
  const br = (o) => ({ p: V(o.p).addScaledVector(V(o.d), 0.0145), d: V(o.d) }), A = br(pp.moteur_A), B = br(pp.moteur_B);
  // traverses, pont et poteaux arrière : le boyau passe au-dessus et entre eux
  const boites = [[-2.1, -1.12, 0.3, 0.83, -0.6, 0.6], [-1.31, -1.19, 0.8, 1.5, -0.27, -0.14], [-1.31, -1.19, 0.8, 1.5, 0.19, 0.33], [-2.2, -1.0, 0.8, 1.29, -0.98, -0.62]];
  const o = { sol: false, tours: e ? 120 : 260, mou: 1.0, boites };
  const tuy = [
    ['8', B, q('pompe_A'), { ...o, versA: [-1, 0.5, 0], versB: [-1, 0, 0], via: [[-0.98, 0.92, 0.1], [-1.25, 0.97, 0.06], [-1.6, 0.92, -0.05], [-1.84, 1.02, -0.05], [-1.86, 1.2, -0.05]] }],
    ['9', A, q('pompe_B'), { ...o, versA: [-1, 0.5, 0], versB: [-1, 0, 0], via: [[-0.98, 0.92, -0.08], [-1.25, 0.9, -0.06], [-1.62, 0.87, 0.06], [-1.86, 1.1, 0.01]] }],
    ['10', q('pompe_C'), q('filtre_C'), { ...o, via: [[-1.75, 1.36, -0.8], [-1.96, 1.36, -0.86], [-2.17, 1.36, -0.8]] }], ['11', q('pompe_D'), q('filtre_D'), { ...o, versA: [-1, 0, 0] }],
  ];
  for (const [r, a, b, k] of tuy) part(r, brancher(a, b, 0.019, k), [0, 0.45, 0]);
  if (manque.length) mo.add(...Object.values(BLOCS).map(([x0, x1, y0, y1, z0, z1]) => S.box(x1 - x0, y1 - y0, z1 - z0, 'grey', { r: 0.004, pos: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2] })));
  return { view: { dir: [0.75, 0.45, 0.85], prises: pp } };
}

// ------------------------------------------------------------ P214 protections de dessous
const X = (p) => XE - (p - 254) / 129; // vue de dessous de P214 : 129 px/m sur la planche de relevé
export function P214(api, { ensemble: e = false } = {}) {
  const { part } = api, R = 'rougeMRI', n = e ? 3 : 6, yb = 0.349 - 0.0127, t = 0.0127, h9 = [], h8 = [], h10 = [], d = [0, -1, 0];
  const plq = (c, y, tr = []) => tole('y', conge(c, 0, n), y - t / 2, t, R, e ? tr.filter((q) => !(q.length === 3 && q[2] < 0.02)) : tr);
  const b = (l, y, dans) => { l.forEach(([x, z]) => dans.push([[x, y - t, z], d])); return l.map(([x, z]) => [x, z, 0.0072]); };
  const y0 = yb + t, sym = (l) => [...l, ...l.slice().reverse().map(([x, z, r]) => [x, -z, r])];
  // 3 avant : pentagone, sous le coffre d'articulation ; lumière fermée par le couvercle 6
  const obl = (x0, x1, w) => ov((x0 + x1) / 2, 0, Math.abs(x0 - x1) / 2, w, w - 0.002, e ? 4 : 10);
  part('3', plq(sym([[X(333), 0.465, 0.01], [X(372), 0.465, 0.02], [X(378), 0.42, 0.02], [X(425), 0.19, 0.02]]), y0, [obl(X(353), X(408), 0.125), ...b([[X(340), 0.44], [X(340), -0.44], [X(396), 0.32], [X(396), -0.32], [X(421), 0.127], [X(421), -0.127]], y0, h9)]), [0, -0.25, 0]);
  part('6', fondre(plq(obl(X(347), X(414), 0.165), y0 - t, [[X(382), 0, 0.083], ...b([[X(350), 0], [X(373), 0.145], [X(373), -0.145]], y0 - t, h8)]), e ? null : S.weldRing(0.084, 0.004, R, { pos: [X(382), y0 - 2 * t, 0] })), [0, -0.45, 0]);
  part('2', plq(sym([[X(218), 0.256, 0.01], [X(341), 0.256, 0.01]]), y0 - t, [[X(305), 0, 0.1], ...b([-0.225, 0, 0.225].flatMap((z) => [[X(221), z], [X(337), z]]), y0 - t, h9)]), [0.15, -0.6, 0]);
  // 1 arrière : bord avant en arc ; 5 son couvercle ; 7 sous l'essieu ; 4 plaque échancrée derrière
  const arc = Array.from({ length: e ? 7 : 15 }, (_, i) => { const a = (i / (e ? 6 : 14)) * (PI / 2) * 0.94; return [X(560) + Math.cos(a) * (X(483) - X(560)), Math.sin(a) * 0.46]; }).reverse();
  part('1', plq([[X(612), 0.485, 0.01], [X(548), 0.485, 0.01], ...arc, ...arc.slice(0, -1).reverse().map(([x, z]) => [x, -z]), [X(548), -0.485, 0.01], [X(612), -0.485, 0.01]], y0, [obl(X(504), X(590), 0.125), ...b([[X(486.5), 0], [X(492), 0.24], [X(492), -0.24], [X(515), 0.405], [X(515), -0.405]], y0, h9), ...b([[X(607), 0.46], [X(607), -0.46]], y0, h9).slice(0, 2)]), [0, -0.25, 0]);
  part('5', fondre(plq(obl(X(497), X(598), 0.165), y0 - t, [[X(519), 0, 0.083], ...b([[X(500), 0], [X(515), 0.145], [X(515), -0.145]], y0 - t, h8)]), e ? null : S.weldRing(0.084, 0.004, R, { pos: [X(519), y0 - 2 * t, 0] })), [0, -0.45, 0]);
  part('7', plq(sym([[X(604), 0.256, 0.01], [X(727), 0.256, 0.01]]), y0 - t, [[X(634), 0, 0.1], ...b([-0.155, 0, 0.155].map((z) => [X(608), z]), y0 - t, h10), ...b([-0.205, 0, 0.205].map((z) => [X(723), z]), y0 - t, h9)]), [-0.15, -0.6, 0]);
  part('4', fondre(plq(sym([[X(700), 0.505, 0.01], [X(745), 0.505, 0.01], [X(745), 0.47, 0.06], [X(729), 0.39, 0.06]]).concat([]), y0), ...[-1, 1].map((s) => tole('z', conge([[X(700), y0 - 0.002], [X(745), y0 - 0.002], [X(745), y0 + 0.14], [X(700), y0 + 0.14]], 0.01), s * 0.4985, t, R, [[X(710), y0 + 0.105, 0.0088], [X(736), y0 + 0.105, 0.0088]])), e ? null : [-1, 1].map((s) => soud([[X(702), y0 + 0.002, s * 0.49], [X(743), y0 + 0.002, s * 0.49]], 0.007))), [-0.3, -0.25, 0]);
  const h11 = [-1, 1].flatMap((s) => [710, 736].map((p) => [[X(p), y0 + 0.105, s * 0.492], [0, 0, -s]]));
  h9.length = Math.min(h9.length, 20);
  const p12 = [...h9, ...h8, ...h10], z = { e };
  lot(api, '12', p12, rond(0.0127), [0, -0.75, 0], { ...z, fin: true }); lot(api, '14', long(p12, 0.0022), rond(0.0127, 0.003, 0.85), [0, -0.8, 0], { ...z, fin: true });
  lot(api, '9', long(h9, 0.0052), boulon(0.0127, 0.0381, e), [0, -0.86, 0], z); lot(api, '8', long(h8, 0.0052), boulon(0.0127, 0.0254, e), [0, -0.86, 0], z); lot(api, '10', long(h10, 0.0052), boulon(0.0127, 0.0508, e), [0, -0.86, 0], z);
  lot(api, '13', h11, rond(0.0159), 0.06, { ...z, fin: true }); lot(api, '15', long(h11, 0.0028), rond(0.0159, 0.004, 0.85), 0.09, { ...z, fin: true }); lot(api, '11', long(h11, 0.0068), boulon(0.0159, 0.057, e), 0.14, z);
  return { view: { dir: [0.6, -0.8, 0.7] } };
}
void REP;
