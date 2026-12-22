// Bancs montés : le distributeur (sa feuille, posée telle quelle), ses adaptateurs JIC et ses quatre vis de fixation.
import { G, T, S, M, PI, V, tz, tx, ty, conge, pliage, bloc, soud, atelier, base, etat, D, C, CT, S42, LT, visser, vis, fondre, rr, marque } from './base.js';
import { or, fixations, POSE, distributeur } from './pvg.js';
import { navette } from './blocs.js';
void distributeur;
const AV = [0, 0, -1], PO_ = [1, 0, 0], H = 0.007938;
/** Écrit les prises et rend les objets d'une liste de raccords nommés. */
const serie = (A, l) => l.map(([nom, r]) => { if (nom) A.q(nom, r.q); return r.o; });
const quatre = (A, n, rv, rw, L) => { const v = fixations(n).map((p) => visser(H, L, [p[0] - 0.0065, p[1], p[2]], [-1, 0, 0])); A.n(rv, v.map((x) => x.v), [-0.09, 0, 0]); A.n(rw, v.map((x) => x.w), [-0.06, 0, 0]); };

/** P214 : banc de translation. Raccords droits puis coudes tournants, courts côté B, longs côté A ; tout sort vers l'avant de la machine. */
export function P214(api, o = {}) {
  const A = atelier(api, o, POSE.translation), n = 7;
  A.sub('1', 'P216');
  const e6 = [0, 0.05, 0], d6 = [], d12 = [], c6 = [], c12 = [], l6 = [], l12 = [];
  const fil = { droit: [], court: [], long: [] }; void fil;
  for (let i = 0; i < n; i++) {
    const g = i === 4 || i === 5, b = g ? 12 : 6, a = D(10, b, or.A(n, i).p, PO_), z = D(10, b, or.B(n, i).p, PO_);
    (g ? d12 : d6).push(a.o, z.o);
    const La = CT(b, a.q, AV, g ? 0.119 : 0.083), Cb = CT(b, z.q, AV);
    (g ? l12 : l6).push(La.o); (g ? c12 : c6).push(Cb.o);
    A.q(`A${i + 1}`, La.q); A.q(`B${i + 1}`, Cb.q);
  }
  const p = D(12, 12, or.P(n).p, PO_), t = D(12, 12, or.T(n).p, PO_), Lp = CT(12, p.q, AV, 0.119), Ct = CT(12, t.q, AV); l12.push(Lp.o); c12.push(Ct.o); A.q('P', Lp.q); A.q('T', Ct.q);
  const ls = D(5, 6, or.LS(n).p, AV); A.q('LS', ls.q);
  A.n('7', d6, [0.06, 0, 0]); A.n('8', d12, [0.06, 0, 0]); A.n('9', [p.o, t.o], [0.06, 0, 0]);
  A.n('2', c6, [0.12, 0, 0]); A.n('3', c12, [0.12, 0, 0]); A.n('4', l6, [0.16, 0, 0]); A.n('5', l12, [0.16, 0, 0]);
  A('6', ls.o, [0, 0, -0.08]); void e6;
  A.q('jauge', or.jauge(n));
  quatre(A, n, '10', '11', 0.0159);
  return A.vue([1, 0.8, 0.7]);
}
/** P398 : banc de mise en place, dix tranches. */
export function P398(api, o = {}) {
  const A = atelier(api, o, POSE.coffreG), n = 10; A.sub('1', 'P400');
  A.n('3', serie(A, Array.from({ length: 20 }, (_, k) => { const i = k >> 1, c = k % 2 ? 'B' : 'A'; return [`${c}${i + 1}`, D(10, 6, or[c](n, i).p, PO_)]; })), [0.07, 0, 0]);
  A.n('4', serie(A, ['P', 'T'].map((k) => [k, D(12, 12, or[k](n).p, PO_)])), [0.07, 0, 0]);
  A.n('2', serie(A, ['LS', 'LX'].map((k) => [k, C(5, 6, or[k](n).p, AV, PO_)])), [0, 0, -0.08]);
  A.q('jauge', or.jauge(n)); quatre(A, n, '5', '6', 0.0191);
  return A.vue([0.6, 0.6, 1]);
}
/** P394 : banc d'avance, une tranche à détection de charge. */
export function P394(api, o = {}) {
  const A = atelier(api, o, POSE.coffreD), n = 1; A.sub('1', 'P396');
  A.n('5', serie(A, ['P', 'T'].map((k) => [k, D(12, 12, or[k](n).p, PO_)])), [0.07, 0, 0]);
  A.n('4', serie(A, ['A', 'B'].map((k) => [`${k}1`, D(10, 12, or[k](n, 0).p, PO_)])), [0.07, 0, 0]);
  const g = C(5, 6, or.jauge(n).p, [0, 0, 1], PO_); A.q('jauge', g.q); A('2', g.o, [0, 0, 0.07]);
  A.n('3', serie(A, [['LS', D(5, 6, or.LS(n).p, AV)], ['LSA1', D(5, 6, or.LSA(n, 0).p, [-1, 0, 0])], ['LSB1', D(5, 6, or.LSB(n, 0).p, [-1, 0, 0])]]), (i) => (i ? [-0.07, 0, 0] : [0, 0, -0.07]));
  quatre(A, n, '6', '7', 0.0191);
  return A.vue([-0.6, 0.7, -1]);
}
/** P402 : banc de forage, six tranches, sélecteur de circuit sur la prise LS. */
export function P402(api, o = {}) {
  const A = atelier(api, o, POSE.coffreD), n = 6; A.sub('2', 'P404');
  A.n('9', serie(A, ['P', 'T'].map((k) => [k, D(12, 12, or[k](n).p, PO_)])), [0.07, 0, 0]);
  A.n('8', serie(A, ['A', 'B'].map((k) => [`${k}1`, D(10, 12, or[k](n, 0).p, PO_)])), [0.07, 0, 0]);
  A.n('7', serie(A, Array.from({ length: 10 }, (_, k) => { const i = 1 + (k >> 1), c = k % 2 ? 'B' : 'A'; return [`${c}${i + 1}`, D(10, 8, or[c](n, i).p, PO_)]; })), [0.07, 0, 0]);
  const g = C(5, 6, or.jauge(n).p, [0, 0, 1], PO_), ls = C(5, 6, or.LS(n).p, AV, PO_), lx = C(5, 6, or.LX(n).p, AV, PO_);
  A.q('jauge', g.q); A.q('LX', lx.q); A.n('5', [g.o, ls.o, lx.o], (i) => [0, 0, i ? -0.08 : 0.08]);
  A.n('6', serie(A, ['LSA', 'LSB'].map((k) => [`${k}1`, D(5, 6, or[k](n, 0).p, [-1, 0, 0])])), [-0.07, 0, 0]);
  // Le raccord tournant (4) coiffe le coude LS ; le sélecteur (1) est à son bout ; deux coudes à 45 degrés sur ses entrées.
  const L = LT(4, 6), q = ls.q.p, c = [q.x - J6 + L, q.y, q.z];
  A('4', S42(4, 6, c, [-1, 0, 0]).o, [0.08, 0, -0.08]);
  const s = navette([c[0], c[1], c[2]], [-1, 0, 0], [0, 0.72, 0.69]);
  A('1', s.o, [0.13, 0, -0.08]);
  const e = s.bouts.map((b, i) => { const k = C(4, 6, b.p, b.d, PO_, 45); A.q(i ? 'LS2' : 'LS1', k.q); return k.o; }); A.n('3', e, [0.18, 0, -0.08]);
  quatre(A, n, '10', '11', 0.0191);
  return A.vue([0.6, 0.6, -1]);
}
const J6 = 0.0071 * 1.3;

/** P372 : garde du banc de translation. Origine : dessous des pattes, au centre ; façade vers l'arrière (−X), feux et toit en haut. */
export function P372(api, o = {}) {
  const A = atelier(api, o), R = M.rouge, W = 0.23, X0 = -0.13, X1 = 0.085, Hh = 0.366, e = 0.0048, f = etat.leger;
  const cote = (s) => { const z = s * W, g = [];
    g.push(tz(conge([[X0, 0.0], [X1, 0], [X1, Hh - 0.003], [X0 + 0.004, Hh - 0.003], [X0 + 0.004, 0.31], [X0, 0.3], [X0, 0.1, 0.004]], 0.006), e, R, { z, trous: [[X1 - 0.02, 0.09, 0.0036], [X1 - 0.02, 0.33, 0.0036]] }));
    g.push(tx(conge([[z, 0.102], [z, 0.3], [z - s * 0.026, 0.296], [z - s * 0.026, 0.106]].map((p) => [...p, 0.004])), e, R, { x: X0 + e / 2, trous: [0.125, 0.182, 0.222, 0.278].map((y) => [z - s * 0.014, y, 0.0036]) }));
    g.push(ty(conge([[X0 + 0.004, z], [X1, z], [X1, z - s * 0.052], [X0 + 0.004, z - s * 0.052]].map((p, i) => [...p, i > 1 ? 0.012 : 0])), 0.0064, R, { y: 0.0032, trous: [[X0 + 0.05, z - s * 0.03, 0.0072], [X1 - 0.035, z - s * 0.03, 0.0072]] }));
    if (!f) g.push(soud([[X0 + 0.01, 0.0064, z - s * 0.003], [X1 - 0.006, 0.0064, z - s * 0.003]], 0.005), soud([[X0 + 0.02, Hh - 0.004, z - s * 0.003], [X1 - 0.006, Hh - 0.004, z - s * 0.003]], 0.004)); return g; };
  const toit = tz(pliage([[X0 - 0.052, Hh - 0.028], [X0 - 0.018, Hh], [X1 + 0.028, Hh], [X1 + 0.05, Hh - 0.02]], e, 0.01), 0.53, R);
  A('2', [cote(1), cote(-1), toit], [0, 0.0, 0]);
  const plaque = (y0, y1, trous) => tx(conge([[-W - 0.0, y0], [W, y0], [W, y1], [-W, y1]].map((p) => [...p, 0.006])), 0.003, R, { x: X0 - 0.0022, trous });
  const t3 = [[-0.17, 0.262], [-0.17, 0.236]].map(([z, y]) => [z, y, 0.0034]);
  A('3', [plaque(0.202, 0.303, [...t3, rr(0.014, 0.034, 0.0065, 4, -0.143, 0.25), [-0.08, 0.255, 0.014], [0.07, 0.255, 0.011]]), etat.leger ? null : marque('LF JACK   RF JACK   LR JACK   RR JACK   LEFT TRAM   RIGHT TRAM', 0.011, [X0 - 0.0042, 0.209, 0], [0, -PI / 2, 0], '#f1f1ec')], [-0.16, 0.03, 0]);
  A('4', plaque(0.099, 0.2, []), [-0.16, -0.03, 0]);
  const fv = [[0.278, 1], [0.278, -1], [0.222, 1], [0.222, -1], [0.182, 1], [0.182, -1], [0.125, 1], [0.125, -1]].map(([y, s]) => [X0 - 0.0038, y, s * (W - 0.014)]), a = fv.map((p) => visser(0.00635, 0.0254, p, [-1, 0, 0]));
  A.n('6', a.map((x) => x.v), [-0.24, 0, 0]);
  const lat = [[X1 - 0.02, 0.09], [X1 - 0.02, 0.33], [X0 + 0.045, 0.33], [X0 + 0.045, 0.12]].flatMap(([x, y]) => [-1, 1].map((s) => [[x, y, s * (W + e / 2)], [0, 0, s]])), b = lat.map(([p, d]) => visser(0.00635, 0.019, p, d));
  A.n('5', b.map((x) => x.v), (i) => [0, 0, i % 2 ? 0.1 : -0.1]);
  const ec = fv.slice(0, 4).map((p) => [X0 + e + 0.0018, p[1], p[2]]);
  if (!f) { A.n('10', ec.map((p) => fondre(T(S.nut(0.0111, 0.0056, 'zinc', { axis: 'x' }), [p[0] + 0.003, p[1], p[2]]))), [0.06, 0, 0]);
    A.n('8', [...a.map((x) => x.w), ...b.map((x) => x.w), ...ec.map((p) => S.washer(0.0072, 0.0034, 0.0017, 'zinc', { axis: 'x', pos: [p[0] - 0.0009, p[1], p[2]] }))], (i) => (i < 8 ? [-0.2, 0, 0] : i < 16 ? [0, 0, i % 2 ? 0.07 : -0.07] : [0.04, 0, 0])); }
  const pied = [-1, 1].flatMap((s) => [X0 + 0.05, X1 - 0.035].map((x) => [x, 0.0064, s * (W - 0.03)])), c = pied.map((p) => visser(0.0127, 0.0318, p, [0, 1, 0], 0.0025));
  A.n('7', c.map((x) => x.v), [0, 0.09, 0]); A.n('9', c.map((x) => x.w), [0, 0.06, 0]);
  // Gyrophare orange : embase à trois lobes, lentille striée.
  const y = Hh + e / 2, lobes = [0, 1, 2].map((k) => { const t = (k * 2 * PI) / 3; return T(S.cyl(0.0135, 0.012, M.polymere, { seg: 18 }), [Math.cos(t) * 0.03, 0.006, Math.sin(t) * 0.03]); });
  A('1', T(G(lobes, S.lathe([[0, 0], [0.036, 0], [0.036, 0.01], [0.027, 0.024], [0.025, 0.028], [0, 0.028]], M.polymere, { seg: 30 }), S.lathe([[0, 0.028], [0.0235, 0.028], ...(f ? [] : Array.from({ length: 7 }, (_, k) => [0.0235 - (k % 2) * 0.0009 - k * 0.0002, 0.031 + k * 0.003])), [0.0215, 0.05], [0.017, 0.058], [0.008, 0.062], [0, 0.063]], 'lampAmber', { seg: 30 }), lobes.map((q) => T(S.nut(0.008, 0.004, 'zinc'), [q.position.x, 0.014, q.position.z]))), [X1 - 0.03, y, -W + 0.035]), [0, 0.12, 0]);
  void base; void V; void vis; void bloc;
  return A.vue([-1, 0.6, 0.9]);
}
